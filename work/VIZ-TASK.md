# Visualization worker task (GE1013 adaptive cram app)

Repo: /Users/mac/KHTD/onthi-ge1013 (static site, vanilla JS, GitHub Pages). Lead/orchestrator = t5g.
Student: Vietnamese, ~6 hours before an English-language Earth Science MCQ exam. Goal: retained knowledge per minute.
Visuals are NOT decorative: each must explain a mechanism, separate confusable concepts, compress many questions
into one mental model, expose a misconception, enable active recall, or improve transfer to re-worded questions.
Do NOT make one picture per question. Fewer, accurate, high-impact visuals beat many weak ones.

## You own exactly ONE file: visualizations/<YOUR_MODULE>.js  (create/replace it)
Never edit index.html, data.js, registry.js, shared.css, preview.html, js/*, concepts*, or another worker's module.
Do not commit or push (lead integrates). Do not start other agents.

## Contract (read visualizations/registry.js header carefully)
- Call VIZ.register({...}) per visualization: id, topic, title (English exam terms), titleVi, conceptIds (proposed
  "<prefix>.<kebab-slug>", prefixes geo/min/surf/atm), questionIds (REAL ids from data.js — the questions whose answer
  this visual teaches; validate by reading them, never keyword-match blindly), type comparison|model|recall,
  estimatedStudySeconds, supportsRecall, leaksAnswers, mount(el, ctx) -> {destroy()}.
- ctx.mode 'study' = teaching. ctx.mode 'recall' = assessment: hide the answer-bearing labels/outcomes, give an
  assessable interaction (choices / click a layer / pick the boundary...), then call ctx.onRecall({vizId, correct,
  conceptIds, detail}) exactly once and only then reveal. No answer leakage in labels, captions, title attributes,
  aria-labels or CSS in recall mode before the response.
- CSS: VIZ.css('<module>', css) once; scope every selector under .viz-<module>; use shared.css variables
  (--v-ink --v-mute --v-line --v-a --v-b --v-ok --v-bad --v-crust --v-mantle --v-core --v-magma --v-water ...).
- Inline SVG + HTML/CSS + vanilla JS only. No libraries, no network, no images, no localStorage, no globals.
  Responsive (works at 360px wide, no horizontal overflow), light+dark, keyboard operable, prefers-reduced-motion
  respected (ctx.reducedMotion), lazy (do work inside mount), destroy() removes all listeners/timers/rAF.
- Text: English technical terms + concise Vietnamese causal statements ("Slow cooling → large crystals → Phaneritic").
  Highlight the 1–2 differences that decide the answer. Simplified/qualitative models must say so ("mô hình định tính").

## Data
Your topic's questions: work/topics/<TOPIC>.json (id, group, stem, options, correct, note, seen = historical
frequency across ~230 mock attempts, diffAnswer = near-identical questions with DIFFERENT LMS key).
Topic split is a rough keyword guess — also search data.js for relevant questions outside it.
Prioritize by (#questions × frequency) and how confusable the concept is. Use `seen` to rank.

## Scientific accuracy & LMS integrity
Some recorded LMS keys are scientifically wrong (e.g. some S-wave/tsunami true/false variants). Visuals teach the
science; never encode a wrong LMS key as science; never edit data.js. List any inconsistencies you find in your report.
Avoid overgeneralizations (not every convergent boundary makes the same landforms; Mohs is ORDINAL, not linear).

## Validate before reporting
1. node tools/check-viz.js visualizations/<YOUR_MODULE>.js   (must pass: real ids, metadata)
2. Headless render of the preview page (no errors, check layout):
   "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --user-data-dir=/private/tmp/viz-<YOUR_MODULE> --window-size=1000,4000 --screenshot=/private/tmp/viz-<YOUR_MODULE>.png "file:///Users/mac/KHTD/onthi-ge1013/visualizations/preview.html"
   Look at the PNG. Also try --window-size=390,5000. Optionally add --enable-logging=stderr --v=0 to see console errors.
3. Report with: hc send t5g "VIZ <module> done: <n> visuals; report at work/viz-report-<module>.md"
   The report lists per visual: id, conceptIds, questionIds count, learning objective, modes, assumptions/limits,
   dataset inconsistencies found, validation done.
Deliver incrementally: after your first 2–3 highest-value visuals pass validation, send a short progress hc message, then continue.
Time box: ~60 minutes.
