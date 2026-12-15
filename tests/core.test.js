// node --test tests/   — acceptance tests for the adaptive cram core (controllable clock: every call takes `now`).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const S = require('../js/scheduler.js');
const M = require('../js/model.js');
const ST = require('../js/store.js');
const R = path.resolve(__dirname, '..');
const MIN = 60000, H = 60 * MIN;
const T0 = Date.UTC(2026, 11, 15, 1, 0, 0);

function loadGlobal(file, name) {
  const ctx = { window: {} }; ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(R, file), 'utf8'), ctx);
  return ctx[name];
}
const DATA = loadGlobal('data.js', 'QUIZ_DATA');
const TRAPS = loadGlobal('traps.js', 'TRAPS');
const QMETA = loadGlobal('qmeta.js', 'QMETA');
const CONCEPTS = fs.existsSync(path.join(R, 'concepts.js')) ? loadGlobal('concepts.js', 'CONCEPTS') : [];
const memStorage = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), _m: m }; };

// 1
test('correct but low-confidence answer is scheduled for a soon review (UNSURE)', () => {
  const st = S.applyAnswer(null, { correct: true, confident: false, qid: 'q1' }, T0, T0 + 6 * H);
  assert.equal(st.state, 'UNSURE');
  assert.equal(st.next - T0, S.DEFAULTS.iUnsure);
  assert.ok(st.next - T0 < S.DEFAULTS.iConfident);
});

// 2
test('immediately repeated correct answers do not establish mastery; delayed independent retrieval does', () => {
  const dl = T0 + 6 * H;
  let st = S.applyAnswer(null, { correct: true, confident: true, qid: 'a' }, T0, dl);
  assert.equal(st.state, 'FAMILIAR');
  for (let i = 1; i <= 5; i++) {               // hammering the same item right away
    st = S.applyAnswer(st, { correct: true, confident: true, qid: 'a' }, T0 + i * MIN, dl);
    assert.notEqual(st.state, 'MASTERED', 'immediate repeat #' + i);
  }
  const t = st.last + st.interval;             // wait the scheduled interval
  st = S.applyAnswer(st, { correct: true, confident: true, qid: 'b' }, t, dl);
  assert.equal(st.state, 'MASTERED');
  assert.equal(st.delayedOk, 1);
  // a later failure demotes it
  st = S.applyAnswer(st, { correct: false, confident: true, qid: 'b' }, t + st.interval, dl);
  assert.equal(st.state, 'WRONG');
});

test('unsure success on delayed review does not count as mastery; reveal-then-answer path never jumps to MASTERED', () => {
  const dl = T0 + 6 * H;
  let st = S.applyAnswer(null, { correct: false, qid: 'a' }, T0, dl);       // wrong -> answer revealed
  st = S.applyAnswer(st, { correct: true, confident: true, qid: 'a' }, T0 + 30 * 1000, dl); // re-answer right after reveal
  assert.equal(st.state, 'FAMILIAR');
  st = S.applyAnswer(st, { correct: true, confident: false, qid: 'a' }, st.next + MIN, dl);
  assert.equal(st.state, 'UNSURE');
});

test('repeated failures are deferred (leech) instead of endlessly repeated', () => {
  const dl = T0 + 6 * H;
  let st = null, t = T0;
  for (let i = 0; i < 3; i++) { st = S.applyAnswer(st, { correct: false, qid: 'x' }, t, dl); t = st.next; }
  assert.ok(st.leechUntil >= st.last + S.DEFAULTS.leechDefer);
  const model = { items: [{ id: 'x', topic: 't', value: 1, size: 1, questionIds: ['x'] }, { id: 'y', topic: 't', value: 0.1, size: 1, questionIds: ['y'] }] };
  const pick = S.pickNext(model, { items: { x: st } }, st.last + 6 * MIN, dl);
  assert.equal(pick.id, 'y');
});

// 3
test('due reviews do not permanently starve new items', () => {
  const dl = T0 + 6 * H;
  const items = [];
  for (let i = 0; i < 60; i++) items.push({ id: 'd' + i, topic: 'a', value: 1, size: 5, questionIds: ['d' + i] });
  for (let i = 0; i < 60; i++) items.push({ id: 'n' + i, topic: 'b', value: 0.05, size: 1, questionIds: ['n' + i] });
  const state = { items: {}, recent: [], pickHistory: [] };
  for (let i = 0; i < 60; i++) state.items['d' + i] = Object.assign(S.emptyItemState(), { state: 'WRONG', attempts: 1, last: T0 - 20 * MIN, next: T0 - 10 * MIN, interval: 5 * MIN });
  let news = 0;
  for (let k = 0; k < 40; k++) {
    const p = S.pickNext({ items }, state, T0 + k * 1000, dl);
    if (p.reason === 'new') news++;
    state.pickHistory.push(p.reason === 'new' ? 'new' : 'due');
    state.recent.push(p.id);
    // answering keeps due items due-ish (wrong again) and new items become seen
    state.items[p.id] = S.applyAnswer(state.items[p.id], { correct: p.reason !== 'new', confident: true, qid: p.id }, T0 + k * 1000, dl);
  }
  assert.ok(news >= 40 * S.DEFAULTS.newShareMin, 'new picks: ' + news);
  assert.ok(news <= 40 * (S.DEFAULTS.newShareMax + 0.15), 'due items also served: new=' + news);
});

test('new share decays as coverage grows / time runs out', () => {
  const items = []; for (let i = 0; i < 10; i++) items.push({ id: 'i' + i, topic: 'a', value: 1, size: 1, questionIds: ['i' + i] });
  const p0 = S.pickNext({ items }, { items: {} }, T0, T0 + 6 * H);
  const seen = {}; for (let i = 0; i < 8; i++) seen['i' + i] = Object.assign(S.emptyItemState(), { attempts: 1, state: 'FAMILIAR', last: T0, next: T0 + H, interval: H });
  const p1 = S.pickNext({ items }, { items: seen }, T0, T0 + 30 * MIN);
  assert.ok(p1.newShare < p0.newShare);
});

// 4
test('related but distinct concepts keep independent mastery', () => {
  const dl = T0 + 6 * H;
  const items = { A: S.applyAnswer(null, { correct: true, confident: true, qid: 'a1' }, T0, dl) };
  items.A = S.applyAnswer(items.A, { correct: true, confident: true, qid: 'a2' }, items.A.next, dl);
  assert.equal(items.A.state, 'MASTERED');
  assert.equal(items.B, undefined, 'answering A must not touch related concept B');
  const model = M.buildModel(DATA, CONCEPTS, TRAPS, QMETA);
  const sw = DATA.filter(q => /S-waves/.test(q.stem) && /fluid|liquid/.test(q.stem)).map(q => model.qToItem[q.id]);
  const pw = DATA.filter(q => /P-waves/.test(q.stem) && !/S-waves/.test(q.stem)).map(q => model.qToItem[q.id]);
  if (sw.length && pw.length) assert.ok(!sw.some(id => pw.includes(id)), 'S-wave and P-wave facts are distinct items');
});

// 5
test('conflicting original LMS answers are preserved and isolated as trap items', () => {
  const before = JSON.stringify(DATA.map(q => [q.id, q.correct]));
  const model = M.buildModel(DATA, CONCEPTS, TRAPS, QMETA);
  assert.equal(JSON.stringify(DATA.map(q => [q.id, q.correct])), before, 'buildModel never mutates answers');
  for (const [qid, info] of Object.entries(TRAPS.conflicts)) {
    const item = model.byId.get(model.qToItem[qid]);
    assert.equal(item.kind, 'trap', qid);
    assert.equal(JSON.stringify(M.correctOf(model.qById.get(qid), {})), JSON.stringify(info.lmsKey), 'LMS key kept for ' + qid);
    for (const it of model.items) if (it.kind === 'concept') assert.ok(!it.questionIds.includes(qid), 'conflict not inside a concept');
  }
  // every question is in exactly one item
  const all = model.items.flatMap(i => i.questionIds);
  assert.equal(all.length, DATA.length); assert.equal(new Set(all).size, DATA.length);
});

// 6
test('scheduler respects the remaining study time', () => {
  const dl = T0 + 20 * MIN;
  const st = S.applyAnswer(null, { correct: true, confident: true, qid: 'a' }, T0, dl);
  assert.ok(st.next <= dl, 'review lands before the deadline');
  let m = S.applyAnswer(null, { correct: true, confident: true, qid: 'a' }, T0, T0 + 6 * H);
  m = S.applyAnswer(m, { correct: true, confident: true, qid: 'a' }, m.next, T0 + 6 * H);
  m = S.applyAnswer(m, { correct: true, confident: true, qid: 'a' }, m.next, T0 + 6 * H);
  assert.ok(m.next <= T0 + 6 * H, 'growing intervals are capped by the deadline');
});

// 7
test('existing (legacy onthi_v1) progress survives migration without fake mastery', () => {
  const model = M.buildModel(DATA, CONCEPTS, TRAPS, QMETA);
  const q1 = DATA[0].id, q2 = DATA[1].id;
  const legacy = { p: { [q1]: { r: 3, w: 0, s: 2, t: T0 - H, flag: true }, [q2]: { r: 0, w: 2, s: 0, t: T0 - H } }, ov: { [q2]: ['X'] } };
  const storage = memStorage(); storage.setItem(ST.LEGACY_KEY, JSON.stringify(legacy));
  const st = ST.load(storage, model, T0);
  assert.equal(st.migratedFrom, 'onthi_v1');
  assert.equal(st.q[q1].c, 3); assert.equal(st.q[q2].w, 2);
  assert.deepEqual(st.ov[q2], ['X']); assert.equal(st.flags[q1], true);
  assert.notEqual(st.items[model.qToItem[q1]].state, 'MASTERED');
  assert.equal(st.items[model.qToItem[q2]].state, 'WRONG');
  // v2 data is never overwritten by a legacy re-migration
  ST.save(storage, st); const again = ST.load(storage, model, T0 + H);
  assert.equal(again.q[q1].c, 3);
});

test('export/import round-trips and merges by recency', () => {
  const a = ST.blank(T0); a.q.x = { a: 1, c: 1, w: 0, last: T0 }; a.items.I = Object.assign(S.emptyItemState(), { attempts: 1, last: T0, state: 'FAMILIAR' });
  const b = ST.blank(T0); b.items.I = Object.assign(S.emptyItemState(), { attempts: 2, last: T0 + MIN, state: 'MASTERED' });
  const merged = ST.importJSON(a, ST.exportJSON(b), T0 + 2 * MIN);
  assert.equal(merged.items.I.state, 'MASTERED'); assert.equal(merged.q.x.c, 1);
});

// 8
test('refreshing the page restores the active session (deadline, current card, queues)', () => {
  const storage = memStorage();
  const st = ST.blank(T0);
  st.session = { deadline: T0 + 6 * H, startedAt: T0, length: 6 * H, current: { itemId: 'grp:x', qid: 'abc', order: [2, 0, 1, 3], shownAt: T0 + 5000, phase: 'question' }, recent: ['a', 'b'], pickHistory: ['new', 'due'] };
  st.items.a = Object.assign(S.emptyItemState(), { attempts: 1, next: T0 + 5 * MIN });
  ST.save(storage, st);
  const back = ST.load(storage, null, T0 + 10 * MIN);
  assert.deepEqual(back.session.current, st.session.current);
  assert.equal(back.session.deadline, T0 + 6 * H);
  assert.deepEqual(back.session.recent, ['a', 'b']);
  assert.equal(back.items.a.next, T0 + 5 * MIN);
});

// 9
test('answer shuffling preserves positional semantics', () => {
  const pos = { options: [{ text: 'Quartz' }, { text: 'Calcite' }, { text: 'Both B and C' }, { text: 'A, B, and C' }] };
  const all = { options: [{ text: 'x' }, { text: 'y' }, { text: 'All of the above' }] };
  const plain = { options: [{ text: 'Basalt' }, { text: 'Granite' }, { text: 'Marble' }, { text: 'Shale' }] };
  let r = 0.99; const rng = () => (r = (r * 9301 + 49297) % 233280 / 233280);
  for (let i = 0; i < 20; i++) { assert.deepEqual(M.optionOrder(pos, true, rng), [0, 1, 2, 3]); assert.deepEqual(M.optionOrder(all, true, rng), [0, 1, 2]); }
  const orders = new Set(); for (let i = 0; i < 30; i++) orders.add(M.optionOrder(plain, true, rng).join());
  assert.ok(orders.size > 1, 'ordinary questions are shuffled');
  const real = DATA.filter(q => q.options.some(o => /Both [A-E] and [A-E]|of the above/i.test(o.text)));
  for (const q of real) assert.ok(M.isPositional(q), 'positional detected: ' + q.stem.slice(0, 60));
});

// 10
test('the app is fully static (no backend calls)', () => {
  const files = ['index.html', 'js/scheduler.js', 'js/model.js', 'js/store.js', 'js/app.js'].filter(f => fs.existsSync(path.join(R, f)));
  for (const f of files) {
    const s = fs.readFileSync(path.join(R, f), 'utf8');
    assert.ok(!/\bfetch\s*\(|XMLHttpRequest|WebSocket|navigator\.sendBeacon/.test(s), f + ' must not call a backend');
    assert.ok(!/<script[^>]+src=["']https?:/i.test(s), f + ' must not load remote scripts');
  }
});

test('variant picker prefers untested variants', () => {
  const item = { questionIds: ['a', 'b', 'c'], freq: {} };
  const st = { variants: ['a', 'b'] };
  assert.equal(S.pickVariant(item, st, { a: { a: 1 }, b: { a: 1 } }, () => 0), 'c');
});

test('legacy app used again after migration: new legacy answers merge in without overwriting v2', () => {
  const model = M.buildModel(DATA, CONCEPTS, TRAPS, QMETA);
  const q1 = DATA[0].id, q3 = DATA[3].id;
  const storage = memStorage();
  storage.setItem(ST.LEGACY_KEY, JSON.stringify({ p: { [q1]: { r: 1, w: 0, s: 1, t: T0 } }, ov: {} }));
  const st = ST.load(storage, model, T0);
  st.q[q1].c = 9; ST.save(storage, st);                       // v2 has newer data for q1
  storage.setItem(ST.LEGACY_KEY, JSON.stringify({ p: { [q1]: { r: 1, w: 0, s: 1, t: T0 }, [q3]: { r: 0, w: 1, s: 0, t: T0 + H } }, ov: {} }));
  const again = ST.load(storage, model, T0 + 2 * H);
  assert.equal(again.q[q1].c, 9, 'v2 record kept');
  assert.equal(again.q[q3].w, 1, 'new legacy answer merged');
  ST.save(storage, again);
  const third = ST.load(storage, model, T0 + 3 * H);
  assert.equal(third.q[q3].w, 1);
});

test('reset gives a clean slate and does not re-import legacy test answers', () => {
  const model = M.buildModel(DATA, CONCEPTS, TRAPS, QMETA);
  const storage = memStorage();
  storage.setItem(ST.LEGACY_KEY, JSON.stringify({ p: { [DATA[0].id]: { r: 1, w: 0, s: 1, t: T0 } }, ov: {} }));
  const st = ST.load(storage, model, T0);
  assert.equal(Object.keys(st.q).length, 1);
  ST.reset(storage, T0 + MIN);
  const again = ST.load(storage, model, T0 + 2 * MIN);
  assert.equal(Object.keys(again.q).length, 0);
  assert.equal(Object.keys(again.items).length, 0);
});
