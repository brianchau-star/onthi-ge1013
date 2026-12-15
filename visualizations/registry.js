/* Visualization registry — OWNED BY LEAD (t5g). Workers: do not edit.
 *
 * Contract: each module file calls VIZ.register(def) for every visualization.
 * def = {
 *   id: 'seismic-wave-comparison',        // stable, kebab-case, unique
 *   topic: 'geophysics'|'mineralogy'|'surface'|'atmosphere'|'other',
 *   title: 'P-wave vs S-wave',             // English title (exam terms)
 *   titleVi: 'Sóng P và sóng S',
 *   conceptIds: ['geo.s-wave-no-liquid'],  // proposed semantic ids "<topic-prefix>.<slug>" (lead reconciles)
 *   questionIds: ['3624e5cc1dd7', ...],    // REAL ids from data.js whose answer this viz teaches (never invent)
 *   type: 'comparison'|'model'|'recall',
 *   estimatedStudySeconds: 10,
 *   supportsRecall: true,                  // has an assessable recall mode
 *   leaksAnswers: true,                    // study mode shows facts that answer questionIds (lead only shows it AFTER an attempt)
 *   mount(el, ctx) -> { destroy() }        // render into el; ctx below
 * }
 * ctx = {
 *   mode: 'study' | 'recall',              // study = teaching (may show answers); recall = assessment (must NOT show answers until the learner responds)
 *   reducedMotion: boolean,
 *   onRecall(result)                       // recall mode only: call ONCE per assessed attempt:
 *                                          //   { vizId, correct: boolean, conceptIds: [...], detail: 'short text' }
 * }
 * Rules: no localStorage, no global state, no network, no external images. Clean up every listener / timer / rAF in destroy().
 * Inject CSS once per module via VIZ.css(moduleName, cssText); scope all selectors under .viz-<module>.
 */
(function () {
  const defs = new Map();
  const cssDone = new Set();
  const VIZ = {
    register(def) {
      const req = ['id', 'topic', 'title', 'type', 'mount'];
      for (const k of req) if (!def[k]) { console.error('[VIZ] missing', k, def && def.id); return; }
      if (defs.has(def.id)) { console.error('[VIZ] duplicate id', def.id); return; }
      def.conceptIds = def.conceptIds || []; def.questionIds = def.questionIds || [];
      def.estimatedStudySeconds = def.estimatedStudySeconds || 15;
      def.leaksAnswers = def.leaksAnswers !== false;
      defs.set(def.id, def);
    },
    css(module, text) {
      if (cssDone.has(module)) return;
      cssDone.add(module);
      const s = document.createElement('style'); s.dataset.viz = module; s.textContent = text; document.head.appendChild(s);
    },
    list() { return [...defs.values()]; },
    get(id) { return defs.get(id); },
    forQuestion(qid) { return VIZ.list().filter(d => d.questionIds.includes(qid)); },
    forConcept(cid) { return VIZ.list().filter(d => d.conceptIds.includes(cid)); },
    // mount helper with safety: returns handle; guarantees destroy is callable once
    mount(id, el, ctx) {
      const d = defs.get(id); if (!d) return { destroy() {} };
      el.innerHTML = ''; el.classList.add('viz-host');
      let h; try { h = d.mount(el, Object.assign({ mode: 'study', reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, onRecall() {} }, ctx)); }
      catch (e) { console.error('[VIZ] mount failed', id, e); el.textContent = 'Visualization error: ' + id; return { destroy() {} }; }
      let done = false;
      return { destroy() { if (done) return; done = true; try { h && h.destroy && h.destroy(); } catch (e) { console.error(e); } el.innerHTML = ''; } };
    },
  };
  window.VIZ = VIZ;
})();
