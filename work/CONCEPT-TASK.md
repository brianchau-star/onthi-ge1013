# Concept extraction task (GE1013 adaptive cram app) — lead/orchestrator = t5g

Repo: /Users/mac/KHTD/onthi-ge1013. Student: Vietnamese, ~6h before an English Earth Science MCQ exam.
Input: work/parts/<PART>.json — your questions (id, group = dedupe cluster, stem, options, correct = recorded LMS key,
seen = historical frequency, note = Vietnamese explanation, diffAnswer = near-identical questions whose LMS key differs).
Output (you own ONLY these two files): concepts/<PART>.json and work/concepts-<PART>-report.md. Do not edit anything else,
do not commit, do not start agents.

## What a concept is
An ATOMIC knowledge unit: one rule/fact that is SUFFICIENT to derive the answer of every question attached to it.
Group questions only when the same knowledge unit answers them. Do NOT group merely by shared keywords, same topic,
same answer letter/text, or because they are linked in a similarity graph. Opposite-polarity statements derived from the
same rule belong together (e.g. "M5 releases 10× more than M6" and "M6 releases 10× more than M5" → rule: each magnitude
step ≈ 32× energy). Distinct facts stay separate even if similarly worded (e.g. "S-waves cannot pass liquids" vs
"P-waves pass solids and liquids").

## Output schema: concepts/<PART>.json = JSON array of
{
 "id": "<prefix>.<kebab-slug>",          // prefix geo / min / surf / atm / gen ; stable, descriptive, unique
 "topic": "geophysics|mineralogy|surface|atmosphere|other",
 "title": "English concept title (exam terminology)",
 "vi": "Giải thích ngắn tiếng Việt (1–2 câu), giữ nguyên thuật ngữ tiếng Anh",
 "rule": "Core rule/fact, short, English terms (+ Vietnamese ok) — e.g. 'S-waves: transverse → cannot travel through liquids/gases'",
 "questionIds": ["..."],                  // PRIMARY attachment; every question in your part appears in exactly ONE concept
 "related": ["other.concept-ids"],        // confusable / prerequisite concepts (may reference other parts' likely ids)
 "misconceptions": ["common wrong belief, short"],
 "diagram": "earth-structure|seismic-waves|plate-boundaries|rock-cycle|igneous-texture|mohs|weathering|relative-age|atmosphere-layers|river-profile|none",
 "lmsConflicts": ["question ids whose recorded LMS key contradicts the rule (scientifically wrong key)"],
 "positional": ["question ids whose options refer to positions/others: 'Both B and C', 'All of the above'"]
}
Preserve every question; never change answers. If the recorded key looks scientifically wrong, still attach the question to
the scientific concept but list it in lmsConflicts (the app shows "LMS key" vs "science" separately and does not count it as
mastery evidence). Course-administration facts (course code, grade %) go to "gen.*" concepts.
Audit while you go: negation (NOT/EXCEPT/ONLY/ALWAYS, can/cannot), numeric differences, positional answers, LMS inconsistencies
between near-identical variants (diffAnswer). Typical concept size: 1–15 questions; avoid giant buckets (>25) and avoid
splitting one fact into many singletons.

## Validate (must pass) then report
python3 tools/check-concepts.py concepts/<PART>.json work/parts/<PART>.json
Report file: counts, ambiguous groupings (and why), LMS conflicts list, questions you were unsure about.
Then: hc send t5g "CONCEPTS <PART> done: <n> concepts, <m> questions, <k> conflicts — work/concepts-<PART>-report.md"
Time box ~45 minutes. Write the JSON incrementally (valid JSON at all times).
