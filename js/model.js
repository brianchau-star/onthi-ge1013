/* Builds the learning model (items) from data.js (+ concepts.js, traps.js, qmeta.js when present). Pure; node-testable. */
(function (root) {
  // options that refer to positions / other options -> never shuffle
  const POS_RE = /\b(both|all|none|neither)\b.*\b(above|of these|of the above|a and b|b and c|a and c|a, b|of them)\b|^\s*(both|only)?\s*[a-e]\s*(,|and|&|và)\s*[a-e]\b|\b(cả|tất cả|không có)\b.*\b(trên|đều)\b|\ball of the (above|following)\b|\bnone of the (above|following)\b|\b[A-E], [A-E],? (and|&) [A-E]\b|\bBoth [A-E] and [A-E]\b/i;
  function isPositional(q) { return q.options.some(o => POS_RE.test(o.text)); }

  function optionOrder(q, shuffle, rng) {
    const idx = q.options.map((_, i) => i);
    if (!shuffle || isPositional(q)) return idx;
    const r = rng || Math.random;
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    return idx;
  }

  /**
   * data: QUIZ_DATA; concepts: CONCEPTS array (optional); traps: TRAPS {conflicts:{qid:{...}}} (optional); qmeta: {qid: topic}
   */
  function buildModel(data, concepts, traps, qmeta) {
    const qById = new Map(data.map(q => [q.id, q]));
    const conflicts = Object.assign({}, (traps && traps.conflicts) || {});
    (concepts || []).forEach(c => (c.lmsConflicts || []).forEach(id => { if (!conflicts[id]) conflicts[id] = { concept: c.id, reason: 'concept rule conflict' }; }));
    const maxSeen = Math.max(1, ...data.map(q => q.seen || 1));
    const items = [];
    const qToItem = {};
    const assigned = new Set();
    const topicOf = id => (qmeta && qmeta[id]) || 'other';
    const mk = (id, kind, topic, qids, extra) => {
      const freq = {};
      let sum = 0;
      qids.forEach(q => { const s = (qById.get(q) || {}).seen || 1; freq[q] = s / maxSeen; sum += s; });
      const it = Object.assign({ id, kind, topic, questionIds: qids, size: qids.length, freqSum: sum, freq }, extra || {});
      items.push(it);
      qids.forEach(q => { qToItem[q] = it.id; });
      return it;
    };
    for (const c of (concepts || [])) {
      const qids = (c.questionIds || []).filter(id => qById.has(id) && !assigned.has(id));
      const sci = qids.filter(id => !conflicts[id]);
      qids.forEach(id => assigned.add(id));
      if (sci.length) mk(c.id, 'concept', c.topic || topicOf(sci[0]), sci, { concept: c });
      qids.filter(id => conflicts[id]).forEach(id => mk('trap:' + id, 'trap', c.topic || topicOf(id), [id], { trap: true, concept: c }));
    }
    // fallback: dedupe groups for anything not covered by concepts
    const groups = new Map();
    for (const q of data) {
      if (assigned.has(q.id)) continue;
      if (conflicts[q.id]) { mk('trap:' + q.id, 'trap', topicOf(q.id), [q.id], { trap: true }); assigned.add(q.id); continue; }
      const g = q.group || q.id;
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(q.id);
    }
    for (const [g, qids] of groups) { mk('grp:' + g, 'group', topicOf(qids[0]), qids); qids.forEach(id => assigned.add(id)); }
    // value: sqrt-normalised historical frequency (evidence, not a probability)
    const maxSum = Math.max(1, ...items.map(i => i.freqSum));
    items.forEach(i => { i.value = Math.sqrt(i.freqSum / maxSum); });
    const byId = new Map(items.map(i => [i.id, i]));
    return { items, byId, qById, qToItem, conflicts, maxSeen };
  }

  function correctOf(q, overrides) {
    const ov = overrides && overrides[q.id];
    if (ov && ov.length) return ov;
    return (q.correct && q.correct.length) ? q.correct : (q.ai || []);
  }

  /** word-level diff marking tokens of a that are not in b (for trap contrasts) */
  function diffWords(a, b) {
    const tok = s => s.split(/(\s+)/);
    const bset = new Set(b.toLowerCase().replace(/[^\w\s'-]/g, ' ').split(/\s+/).filter(Boolean));
    return tok(a).map(t => {
      const k = t.toLowerCase().replace(/[^\w'-]/g, '');
      return { t, diff: !!k && !bset.has(k) };
    });
  }

  const KEY_WORDS = /\b(not|except|only|always|never|cannot|can't|can|increase[sd]?|decrease[sd]?|more|less|higher|lower|larger|smaller|first|last|most|least|all|none|both)\b|\d+(?:[.,]\d+)?/gi;

  const API = { POS_RE, isPositional, optionOrder, buildModel, correctOf, diffWords, KEY_WORDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.GE = root.GE || {}; root.GE.Model = API;
})(typeof window !== 'undefined' ? window : globalThis);
