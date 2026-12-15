# Concepts report — PART=min-minerals

Output: `concepts/min-minerals.json` — validator passes:
`53 concepts, 303 questions attached, missing 0, outside-part 0, sizes min/med/max 1/5/29`

## Counts
- 303 questions (239 dedupe groups) → 53 concepts
- Topics: mineralogy 45, surface 6, geophysics 1, other (gen) 1 (several out-of-topic strays live in this part: weathering, groundwater, paleomagnetism, lateral continuity, museum visit)
- lmsConflicts: 1 · positional: 2 (`bc0d7c0fa67c` "All of the above", `93666478656e` "All listed properties")
- Singletons (distinct facts with no siblings): limestone-caco3, cooling-rate-crystal-size, weathering-stages-zonation, groundwater-classification, groundwater-crystalline-water, lateral-continuity, luc-yen-ruby

## LMS conflicts
| qid | concept | recorded key | science |
|---|---|---|---|
| `eaa58efffcc5` | min.diamond-graphite-crystal-structure | "Graphite is formed from elements other than carbon" (deduced=true, diffAnswer with `3e11bd3e4ab3`) | Carbon atoms are arranged differently in the crystal structures (graphite is pure C). Its 4 near-identical variants all key the crystal-structure answer. |

## Groupings that need a judgement call
- **min.mohs-ordinal-not-ratio (29 Qs, above the ~25 guideline).** Six statements ("diamond 10× talc", "diamond 5× quartz", "quartz 4× talc", "apatite 7× talc", "calcite 3× quartz", "topaz 1.68× apatite"), each in ~5 wordings, all keyed FALSE. One rule answers all of them: Mohs is ordinal, not a ratio scale. Splitting it would cut one fact into several pieces, so I kept it whole. Note that "calcite 3× quartz" is also false by direction (calcite is softer).
- **min.acid-test-calcite.** Merges "which mineral fizzes in acid → calcite" with "halite has H=7 and fizzes → FALSE". Both follow from one fact: carbonates fizz and halite does not. The halite statement is also false on hardness (≈2.5), which the rule mentions.
- **min.trace-impurities-color.** Merges ruby/sapphire (corundum) with amethyst/quartz. The rule is the same: same composition, different colour from trace impurities.
- **min.streak-reflects-composition** (why streak is reliable + what affects streak) vs **min.streak-identification** (distinguishes similar colours, best in heterogeneous samples). The first is a cause, the second is how it's used. They are kept apart but listed as related.
- **min.cleavage-definition** merges the definition with "how cleavage helps identification". "Depends on crystal structure", "mica 1 direction" and "calcite 3 directions" are separate concepts.
- **Mineral-definition family split by criterion:** full definition / not liquid-gas / not lab-made / examples (coal vs quartz+gypsum) / cleavage not required / crystal structure / opal amorphous. The NOT questions each test a different criterion, so each one stays with the criterion it tests.
- **Mohs values:** endpoints (talc 1, diamond 10), mid values plus "compare with standard minerals" (quartz 7, topaz 8), and cutting glass (glass ≈5.5) are kept apart.
- **Diamond:** diamond-graphite-carbon (which element), diamond-graphite-crystal-structure (why hardness differs), diamond-hardest-bonding (bonding → hardest natural mineral), diamond-uses, graphite-layers-soft.
- **surf.mechanical-weathering-crystal-growth** merges "crystal growth → mechanical, not chemical" with "mechanical weathering only changes size/shape". The rule is that mechanical weathering is physical breakup.
- **gen.geology-museum-visit** groups 4 course-administration museum questions (halls, mission, objective, lesson) as one course-content unit.
- Polymorphs: calcite/aragonite is its own concept, related to diamond/graphite. Calcite/dolomite is a separate concept because the difference there is composition (Mg), not polymorphism.

## Questions I was unsure about (no change to keys)
- `f997132b22f1` "Directed pressure forms **massive** rocks, and minerals realign perpendicular… creating foliation" — keyed TRUE. Strictly, foliated rocks are not "massive" (massive = non-foliated). The realign-perpendicular part is correct, so I did not list it as a conflict. Worth a caution note.
- Topaz/quartz statements (`e83c68de72f3` and others) say topaz is SiO₂. That is wrong: topaz is Al₂SiO₄(F,OH)₂. The FALSE key is still right, because age doesn't make two minerals different. The `vi` text and the rule mention this.
- Calcite vs dolomite key "Different chemical structures": the real difference is composition (CaMg(CO₃)₂). The answer is acceptable as worded, so not a conflict.
- Economic grade = "average abundance in the Earth's crust" (concentration factor relative to the crustal Clarke). This is consistent with the course, so not a conflict.
- `9fd78301eaa0` "Weathering processes have: stages and zonation" and weathering-time items `e9f7e7c295fc`, `7216e5f8bcb5` ("eroded to form new minerals" vs "recrystallized"). The wording is close, so students should memorise the exact key text.
- Related ids that point to other parts (guessed): geo.richter-magnitude, geo.seafloor-spreading, surf.superposition.
