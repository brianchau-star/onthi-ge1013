/* Persistence, schema migration, export/import. Storage is injected (localStorage in browser, a Map in tests). */
(function (root) {
  const KEY = 'ge1013_cram_v2';
  const LEGACY_KEY = 'onthi_v1';
  const VERSION = 2;
  const MIN = 60 * 1000;

  function blank(now) {
    return {
      v: VERSION, createdAt: now,
      settings: { shuffle: true, stemFirst: false, showViz: true },
      session: { deadline: 0, startedAt: 0, length: 0, current: null, recent: [], pickHistory: [] },
      items: {},   // itemId -> item state (scheduler)
      q: {},       // qid -> question stats
      ov: {},      // answer overrides from legacy app (never applied to LMS keys automatically)
      flags: {},   // qid -> true
      log: [],     // [{t, item, qid, ok, conf, skip, lat, delayed, mode}]  (capped)
      exams: [],   // mock exam summaries
      migratedFrom: null,
    };
  }

  /** Convert legacy onthi_v1 progress into v2 (conservative: legacy streaks are NOT mastery). */
  function migrateLegacy(legacy, model, now) {
    const st = blank(now);
    if (!legacy || typeof legacy !== 'object') return st;
    st.migratedFrom = LEGACY_KEY;
    st.ov = Object.assign({}, legacy.ov || {});
    const p = legacy.p || {};
    for (const [qid, v] of Object.entries(p)) {
      if (!v) continue;
      if (v.flag) st.flags[qid] = true;
      const a = (v.r || 0) + (v.w || 0);
      if (!a) continue;
      st.q[qid] = { a, c: v.r || 0, w: v.w || 0, conf: 0, unsure: 0, skip: 0, lat: [], last: v.t || now, legacy: true };
      const itemId = model && model.qToItem[qid];
      if (!itemId) continue;
      const cur = st.items[itemId];
      const wrongish = (v.w || 0) > 0 && !(v.s >= 1);
      const s = {
        state: wrongish ? 'WRONG' : 'FAMILIAR', attempts: a, correct: v.r || 0, wrong: v.w || 0,
        last: v.t || now, interval: wrongish ? 5 * MIN : 10 * MIN, next: now, lapses: wrongish ? 1 : 0,
        delayedOk: 0, delayedFail: 0, variants: [qid], firstResult: null, leechUntil: 0, legacy: true,
      };
      // merge multiple legacy questions of one item: WRONG dominates, counts add up
      if (cur) {
        cur.attempts += s.attempts; cur.correct += s.correct; cur.wrong += s.wrong;
        if (!cur.variants.includes(qid)) cur.variants.push(qid);
        if (s.state === 'WRONG') { cur.state = 'WRONG'; cur.lapses = 1; cur.interval = 5 * MIN; }
      } else st.items[itemId] = s;
    }
    return st;
  }

  function upgrade(obj, now) {
    const st = Object.assign(blank(now), obj || {});
    st.settings = Object.assign(blank(now).settings, (obj && obj.settings) || {});
    st.session = Object.assign(blank(now).session, (obj && obj.session) || {});
    st.v = VERSION;
    return st;
  }

  function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return String(h); }

  function load(storage, model, now) {
    let raw = null, legRaw = null;
    try { raw = storage.getItem(KEY); legRaw = storage.getItem(LEGACY_KEY); } catch (e) {}
    let legacy = null;
    try { legacy = JSON.parse(legRaw || 'null'); } catch (e) {}
    if (raw) {
      try {
        const st = upgrade(JSON.parse(raw), now);
        // legacy app used again since last migration -> merge questions not yet known to v2 (never overwrite v2 records)
        if (legRaw && st.legacyHash !== hash(legRaw) && model) {
          const m = migrateLegacy(legacy, model, now);
          for (const [k, v] of Object.entries(m.q)) if (!st.q[k]) st.q[k] = v;
          for (const [k, v] of Object.entries(m.items)) if (!st.items[k]) st.items[k] = v;
          for (const [k, v] of Object.entries(m.ov)) if (!(k in st.ov)) st.ov[k] = v;
          Object.assign(st.flags, m.flags);
          st.migratedFrom = st.migratedFrom || LEGACY_KEY;
          st.legacyHash = hash(legRaw);
        }
        return st;
      } catch (e) { /* corrupted: keep a backup, start from legacy */ try { storage.setItem(KEY + '_corrupt_' + now, raw); } catch (e2) {} }
    }
    const st = migrateLegacy(legacy, model, now);
    if (legRaw) st.legacyHash = hash(legRaw);
    return st;
  }

  function save(storage, st) {
    if (st.log.length > 3000) st.log = st.log.slice(-3000);
    try { storage.setItem(KEY, JSON.stringify(st)); return true; } catch (e) { return false; }
  }

  function exportJSON(st) { return JSON.stringify({ app: 'ge1013-cram', exportedAt: Date.now(), state: st }); }

  /** Import: keeps, per item/question, whichever record was updated last. */
  function importJSON(st, text, now) {
    const obj = JSON.parse(text);
    const incoming = upgrade(obj.state || obj, now);
    const out = upgrade(st, now);
    for (const [k, v] of Object.entries(incoming.items)) if (!out.items[k] || (v.last || 0) > (out.items[k].last || 0)) out.items[k] = v;
    for (const [k, v] of Object.entries(incoming.q)) if (!out.q[k] || (v.last || 0) > (out.q[k].last || 0)) out.q[k] = v;
    Object.assign(out.ov, incoming.ov); Object.assign(out.flags, incoming.flags);
    out.log = out.log.concat(incoming.log).sort((a, b) => a.t - b.t).slice(-3000);
    if ((incoming.session.deadline || 0) > (out.session.deadline || 0)) out.session.deadline = incoming.session.deadline;
    return out;
  }

  /** Fresh start: empty v2 state; remembers the current legacy data as already handled so it is not re-imported. */
  function reset(storage, now) {
    const st = blank(now);
    try { const leg = storage.getItem(LEGACY_KEY); if (leg) st.legacyHash = hash(leg); } catch (e) {}
    save(storage, st);
    return st;
  }

  const API = { KEY, LEGACY_KEY, VERSION, blank, reset, migrateLegacy, upgrade, load, save, exportJSON, importJSON };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.GE = root.GE || {}; root.GE.Store = API;
})(typeof window !== 'undefined' ? window : globalThis);
