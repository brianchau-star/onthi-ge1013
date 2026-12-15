/* GE1013 adaptive cram scheduler — pure logic, no DOM, clock injected (testable with node).
 *
 * Units:
 *  - "item"  = a concept (from concepts.js) or, until concepts exist, a dedupe group. Scheduling + mastery live here.
 *  - "trap:<qid>" items = questions whose recorded LMS key conflicts with science. Practised for the exam answer,
 *    tracked separately, never counted as scientific concept mastery.
 *  - question-level stats are tracked independently of item state.
 *
 * All intervals / weights are configurable HEURISTICS (DEFAULTS below), not claims of optimal parameters.
 */
(function (root) {
  const MIN = 60 * 1000;
  const STATES = ['NEW', 'WRONG', 'UNSURE', 'FAMILIAR', 'MASTERED'];

  const DEFAULTS = {
    iWrong: 5 * MIN,          // incorrect / don't know
    iUnsure: 10 * MIN,        // correct but unsure
    iConfident: 45 * MIN,     // correct and confident (first time)
    growth: 2.5,              // multiplier after a successful delayed retrieval
    minDelayed: 4 * MIN,      // an attempt counts as "delayed/independent" only if at least this long after the last attempt…
    delayedFraction: 0.6,     // …and at least this fraction of the scheduled interval has elapsed
    leechFails: 3,            // consecutive failures before deferring
    leechDefer: 30 * MIN,
    finalBuffer: 15 * MIN,    // keep last reviews before the deadline
    newShareMax: 0.7,         // share of picks reserved for new items at the start
    newShareMin: 0.2,         // …and late in the session
    recentAvoid: 2,           // do not repeat one of the last N items if anything else is available
    wFreq: 1.0, wSize: 0.6, wUrgency: 1.2, wTopic: 0.5, wNear: 0.4,
  };

  function settings(s) { return Object.assign({}, DEFAULTS, s || {}); }

  function emptyItemState() {
    return { state: 'NEW', attempts: 0, correct: 0, wrong: 0, last: 0, next: 0, interval: 0, lapses: 0,
      delayedOk: 0, delayedFail: 0, variants: [], firstResult: null, leechUntil: 0 };
  }

  function emptyQState() { return { a: 0, c: 0, w: 0, conf: 0, unsure: 0, skip: 0, lat: [], last: 0 }; }

  /** Interval capped so that reviews still fit before the deadline. */
  function capInterval(ms, now, deadline, S) {
    if (!deadline) return ms;
    const remain = deadline - now;
    if (remain <= 0) return Math.min(ms, 5 * MIN);
    // never schedule past (deadline - buffer); with little time left, compress proportionally
    const latest = Math.max(remain - S.finalBuffer, Math.min(remain * 0.5, 5 * MIN));
    return Math.max(Math.min(ms, latest, remain * 0.5 + 2 * MIN), Math.min(ms, 2 * MIN));
  }

  /** Was this attempt delayed enough to count as an independent retrieval? */
  function isDelayed(st, now, S) {
    if (!st.last) return false;
    const gap = now - st.last;
    return gap >= S.minDelayed && gap >= (st.interval || 0) * S.delayedFraction;
  }

  /**
   * Apply one response to an item. Returns a NEW item-state object (does not mutate input).
   * r = { correct: bool, confident: bool, skipped: bool, qid, countsForMastery: bool (default true) }
   */
  function applyAnswer(prev, r, now, deadline, s) {
    const S = settings(s);
    const st = Object.assign(emptyItemState(), prev || {});
    st.variants = (st.variants || []).slice();
    const delayed = isDelayed(st, now, S);
    const wasState = st.state;
    st.attempts++;
    if (r.qid && !st.variants.includes(r.qid)) st.variants.push(r.qid);
    const ok = !!r.correct && !r.skipped;
    if (st.firstResult === null) st.firstResult = ok && r.confident ? 'confident' : ok ? 'unsure' : 'wrong';
    let interval;
    if (!ok) {
      st.wrong++; st.lapses++;
      if (delayed && (wasState === 'FAMILIAR' || wasState === 'MASTERED')) st.delayedFail++;
      st.state = 'WRONG';
      interval = S.iWrong;
      if (st.lapses >= S.leechFails) { interval = Math.max(interval, S.leechDefer); st.leechUntil = now + S.leechDefer; }
    } else {
      st.correct++; st.lapses = 0;
      if (!r.confident) {
        st.state = 'UNSURE';
        interval = S.iUnsure;
      } else if (delayed && (wasState === 'FAMILIAR' || wasState === 'MASTERED') && r.countsForMastery !== false) {
        // independent delayed retrieval of something already known -> verified mastery
        st.delayedOk++;
        st.state = 'MASTERED';
        interval = Math.max(S.iConfident, (st.interval || S.iConfident) * S.growth);
      } else {
        // first confident success, an immediate repeat, or a recovery from WRONG/UNSURE: familiar, not mastered
        st.state = (wasState === 'MASTERED' && !delayed) ? 'MASTERED' : 'FAMILIAR';
        interval = wasState === 'MASTERED' ? (st.interval || S.iConfident) : S.iConfident;
      }
      if (r.countsForMastery === false && st.state === 'MASTERED') st.state = 'FAMILIAR';
    }
    interval = capInterval(interval, now, deadline, S);
    st.interval = interval;
    st.last = now;
    st.next = now + interval;
    st.lastDelayed = delayed;
    return st;
  }

  function applyQuestion(prev, r, now) {
    const q = Object.assign(emptyQState(), prev || {});
    q.lat = (q.lat || []).slice(-9);
    q.a++;
    if (r.skipped) { q.skip++; q.w++; }
    else if (r.correct) { q.c++; if (r.confident) q.conf++; else q.unsure++; }
    else q.w++;
    if (r.latencyMs > 0 && r.latencyMs < 10 * MIN) q.lat.push(Math.round(r.latencyMs));
    q.last = now;
    return q;
  }

  /**
   * Choose the next item.
   * model: { items: [{id, topic, value (0..1), size, questionIds, trap?}], byId }
   * state: { items: {id: itemState}, recent: [ids] }
   * Returns { id, reason } or null.
   */
  function pickNext(model, state, now, deadline, s, opts) {
    const S = settings(s);
    const st = state.items || {};
    const recent = (state.recent || []).slice(-S.recentAvoid);
    const total = model.items.length || 1;
    let seenCount = 0;
    const topicSeen = {}, topicTotal = {};
    for (const it of model.items) {
      topicTotal[it.topic] = (topicTotal[it.topic] || 0) + 1;
      if (st[it.id] && st[it.id].attempts) { seenCount++; topicSeen[it.topic] = (topicSeen[it.topic] || 0) + 1; }
    }
    const coverage = seenCount / total;
    const remainFrac = deadline ? Math.max(0, Math.min(1, (deadline - now) / (opts && opts.sessionLength || 6 * 60 * MIN))) : 1;
    // new share: high early, decays with coverage and with time running out
    const newShare = Math.max(S.newShareMin, Math.min(S.newShareMax, S.newShareMax * (1 - coverage) * (0.4 + 0.6 * remainFrac) + S.newShareMin * coverage));

    const due = [], fresh = [];
    for (const it of model.items) {
      if (opts && opts.filter && !opts.filter(it)) continue;
      const x = st[it.id];
      if (!x || !x.attempts) { fresh.push(it); continue; }
      if (x.leechUntil && x.leechUntil > now) continue;
      if (x.next <= now) due.push(it);
    }
    const notRecent = a => { const f = a.filter(it => !recent.includes(it.id)); return f.length ? f : a; };

    const stateW = { WRONG: 1.0, UNSURE: 0.9, FAMILIAR: 0.75, MASTERED: 0.45 };
    const scoreDue = it => {
      const x = st[it.id];
      const overdue = (now - x.next) / Math.max(x.interval || S.iWrong, MIN);
      const near = (x.state === 'UNSURE' || x.state === 'FAMILIAR') ? S.wNear : 0;
      return (stateW[x.state] || 0.5) * (S.wFreq * it.value + S.wSize * Math.log1p(it.size) / 3) + S.wUrgency * Math.min(overdue, 3) / 3 + near
        - 0.15 * (x.lapses || 0);
    };
    const scoreNew = it => {
      const tcov = (topicSeen[it.topic] || 0) / (topicTotal[it.topic] || 1);
      return S.wFreq * it.value + S.wSize * Math.log1p(it.size) / 3 + S.wTopic * (1 - tcov) - (it.trap ? 0.3 : 0);
    };

    // decide pool: keep the realised share of new picks near newShare (prevents starvation either way)
    const hist = (state.pickHistory || []).slice(-20);
    const realisedNew = hist.length ? hist.filter(h => h === 'new').length / hist.length : 0;
    let pool = null, reason = '';
    if (due.length && fresh.length) {
      pool = realisedNew < newShare ? 'new' : 'due';
      // a strongly overdue WRONG item jumps the queue, but only while it doesn't starve new items completely
      const urgentWrong = due.some(it => st[it.id].state === 'WRONG' && now - st[it.id].next > 2 * MIN);
      if (urgentWrong && realisedNew >= S.newShareMin) pool = 'due';
    } else if (due.length) pool = 'due';
    else if (fresh.length) pool = 'new';
    if (pool === 'due') {
      const c = notRecent(due);
      c.sort((a, b) => scoreDue(b) - scoreDue(a));
      return { id: c[0].id, reason: 'due', newShare, coverage };
    }
    if (pool === 'new') {
      const c = notRecent(fresh);
      c.sort((a, b) => scoreNew(b) - scoreNew(a));
      return { id: c[0].id, reason: 'new', newShare, coverage };
    }
    // nothing due and nothing new: earliest upcoming (early review; will not count as delayed if too soon)
    const upcoming = model.items.filter(it => st[it.id] && st[it.id].attempts && !(st[it.id].leechUntil > now) && (!opts || !opts.filter || opts.filter(it)));
    if (!upcoming.length) return null;
    upcoming.sort((a, b) => st[a.id].next - st[b.id].next);
    const c = notRecent(upcoming);
    reason = 'early';
    return { id: c[0].id, reason, newShare, coverage, waitMs: st[c[0].id].next - now };
  }

  /** Pick which question variant of an item to show: prefer untested variants, never conflict ones for concept items. */
  function pickVariant(item, itemState, qStats, rng) {
    const r = rng || Math.random;
    const tested = new Set((itemState && itemState.variants) || []);
    const pool = item.questionIds.filter(id => !(item.excluded || []).includes(id));
    const base = pool.length ? pool : item.questionIds;
    const untested = base.filter(id => !tested.has(id));
    const cands = untested.length ? untested : base;
    // among candidates prefer the least-attempted, then weight by frequency
    let best = null, bestScore = -1;
    for (const id of cands) {
      const a = (qStats[id] && qStats[id].a) || 0;
      const sc = 1 / (1 + a) + (item.freq && item.freq[id] || 0) * 0.3 + r() * 0.15;
      if (sc > bestScore) { bestScore = sc; best = id; }
    }
    return best;
  }

  const API = { MIN, STATES, DEFAULTS, settings, emptyItemState, emptyQState, applyAnswer, applyQuestion, pickNext, pickVariant, isDelayed, capInterval };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.GE = root.GE || {}; root.GE.Scheduler = API;
})(typeof window !== 'undefined' ? window : globalThis);
