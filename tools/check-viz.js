// node tools/check-viz.js [module.js ...] — static validation of visualization modules (no DOM needed at load time)
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.resolve(__dirname, '..');
const data = fs.readFileSync(path.join(R, 'data.js'), 'utf8');
const ctx = { console, window: {}, document: { createElement: () => ({ dataset: {} }), head: { appendChild() {} } }, matchMedia: () => ({ matches: false }) };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(data, ctx); vm.runInContext(fs.readFileSync(path.join(R, 'visualizations/registry.js'), 'utf8'), ctx);
const ids = new Set(ctx.QUIZ_DATA.map(q => q.id));
const files = process.argv.slice(2).length ? process.argv.slice(2) : ['geophysics', 'mineralogy', 'surface-processes', 'atmosphere-environment'].map(f => `visualizations/${f}.js`);
let bad = 0;
for (const f of files) {
  const before = ctx.VIZ.list().length;
  try { vm.runInContext(fs.readFileSync(path.resolve(R, f), 'utf8'), ctx, { filename: f }); } catch (e) { console.log('LOAD ERROR', f, e.message); bad++; continue; }
  const added = ctx.VIZ.list().slice(before);
  console.log(`${f}: ${added.length} visualizations`);
  for (const d of added) {
    const inv = d.questionIds.filter(i => !ids.has(i));
    const probs = [];
    if (inv.length) probs.push('invalid questionIds ' + inv.join(','));
    if (!d.titleVi) probs.push('no titleVi');
    if (!d.conceptIds.length) probs.push('no conceptIds');
    if (!d.questionIds.length) probs.push('no questionIds');
    if (!['comparison', 'model', 'recall'].includes(d.type)) probs.push('bad type');
    if (typeof d.mount !== 'function') probs.push('no mount');
    if (probs.length) bad++;
    console.log(`  ${probs.length ? '✗' : '✓'} ${d.id} [${d.type}${d.supportsRecall ? '+recall' : ''}] ${d.questionIds.length}q ${probs.join('; ')}`);
  }
}
process.exit(bad ? 1 : 0);
