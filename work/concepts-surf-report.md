# Concepts report — PART=surf

`python3 tools/check-concepts.py concepts/surf.json work/parts/surf.json` → **PASS**
(100 concepts, 281/281 questions attached, 0 missing, 0 outside the part; sizes min/median/max = 1/2/12; 31 singletons.)

Topics: surface 92 · mineralogy 3 · geophysics 3 · atmosphere 1 · other 1.
Largest concepts: `surf.superposition` (12), `surf.cross-cutting-relationships` (11), `surf.low-energy-environment` (11), `surf.karst-chemical-weathering` (7), `surf.unconformity-gap` (7).

## ⚠ Ids shared with other parts (merge needed)
Other workers had already written concepts for the same rule under these ids, so I **reused their ids on purpose** so the lead can merge by id. The global check (no args) will report duplicate ids until these are merged. Their questionIds lists are separate (no question appears twice):

| id | also in | what my copy adds |
|---|---|---|
| surf.cross-cutting-relationships | min-rocks | 11 fault/fracture-younger questions |
| surf.relative-vs-absolute-dating | min-rocks | 6 (relative = order only; principles never give absolute age; works for all rock types) |
| surf.lateral-continuity | min-minerals | 3 (incl. ef5433: lateral continuity does NOT order layers) |
| surf.weathering-causes | atm-other | 43eb3d |
| surf.mechanical-weathering | atm-other | ae4ebb |
| surf.mechanical-weathering-climate | atm-other | b064dc |
| surf.chemical-weathering-three-processes | atm-other | 4 (dissolution–oxidation–hydrolysis) |
| surf.weathering-hot-humid | atm-other | 4 (incl. laterite 1f1266, 4791bf) |
| surf.weathering-stages-zonation | min-minerals | 61d110, 9043ca |
| surf.weathering-time-new-minerals | min-minerals | 4074c9, abf4f7 |
| surf.weathering-factors | atm-other | de1232, eb1e70 (rates differ by rock type) |
| surf.weathering-crust | atm-other, geo-tectonic | fb80f1 |
| surf.aquifer-vs-aquitard | min-rocks | d5fcd8, f3bb42 |
| surf.hydraulic-gradient | atm-other | 67b419, ecab35 (gravity-driven, slow) |
| surf.low-energy-environment | geo-seismic | 11 grain size vs energy questions |
| surf.saturated-soil-landslide | atm-other | 3 |
| geo.continental-drift-evidence | geo-tectonic | 58609a, 7d55db |
| min.limestone-chemical-sedimentary | min-rocks | 4 (Ha Long, Phong Nha) |
| min.limestone-caco3 | min-minerals | e38205 |
| min.marble-from-limestone | min-rocks | 948407 |

Close but kept separate (the rule is different): my `surf.unconformity-gap`/`surf.unconformity-types` vs min-rocks `surf.unconformity`; `surf.groundwater-storage-classes` vs min-minerals `surf.groundwater-classification`; `surf.permeability-grain-size` vs `surf.aquifer-vs-aquitard`; `surf.slope-stability-factors` vs geo-seismic `surf.landslide-triggers`; `geo.vn-northwest-collision-uplift` vs geo-tectonic `geo.continental-collision-fold-mountains`. All of these are linked through `related`.

## LMS conflicts (2)
- **96bb15** "Which weathering is the main cause of *spheroidal* exfoliation?" key = Mechanical. **ac7ba0** "Spheroidal exfoliation is chemical… T/F" key = False. In standard textbooks spheroidal weathering is driven by chemical weathering (sheeting/unloading exfoliation is mechanical). The course groups both under mechanical. The data's own note already says "Khoá LMS". Both are attached to `surf.exfoliation-mechanical` and listed in its lmsConflicts. The non-spheroidal exfoliation questions (1eae76, 206561, 94093d) are not conflicts.

## Positional (3)
- 4c173a "All of the above" (mass-movement factors) — `surf.slope-stability-factors`
- 7d55db "All of the above: continental fit…, fossils, paleoclimate" — `geo.continental-drift-evidence`
- 547373 has a "B and C" option (the key is not that option) — `surf.field-notes-basis`

## Ambiguous groupings (and why)
- **Downstream energy**: ba39b8 (meanders caused by *reduced* stream energy) and 3e9de9 (deposition strongest downstream) share one rule, "energy drops downstream". Oxbow-location questions (5) and meanders-mid-and-lower (4d5518, 882b64) are separate concepts because they need different facts.
- **Velocity chain**: `surf.flow-velocity-controls` has d97c93 (steeper → faster), 213b86 (erosion) and 70dee1 (transport capacity). Turbulent vs laminar flow (884d78) is a separate singleton.
- **Cut bank / point bar**: 523891 (erosional side = highest velocity) and d646f0 (depositional side = lowest) are near-identical stems with opposite answers. Both keys are correct, so they share one concept. 31c394 (deepest part = fastest, deduced key) is also here.
- **Sediment trends**: `surf.downstream-fining` (656d17, 568419 "coarse *cannot* occur" = False, c00326 "finer *and poorer sorting*" = False) is kept separate from `surf.transport-distance-maturity` (rounding/sorting with distance: 1df057, 6bc62d, 8d8443).
- **Relative vs absolute**: 22c8c0 (lateral continuity → absolute age? False) and 8c470f (cross-cutting → absolute age? False) are placed in `surf.relative-vs-absolute-dating`, not in the principle concepts, because the deciding fact is "no stratigraphic principle gives a numeric age". ef5433 ("lateral continuity orders layers" = False) is in `surf.lateral-continuity`.
- **Period → era**: split by era (mesozoic 4 / cenozoic 6 / paleozoic 1). "Quaternary is NOT Paleozoic" (8a0a81, f549f9) and 459a2b are in `surf.cenozoic-periods`.
- **Unconformity**: formation, causes ("NOT human") and conformity (d139ac) are grouped as the "gap in the record" rule. Types and signs (angular, nonconformity, paraconformity c2c8ce, bd05fd) are a separate concept.
- **Limestone**: composition (e38205 → min.limestone-caco3), Ha Long/Phong Nha origin (→ min.limestone-chemical-sedimentary), carbonic-acid dissolution (3) and karst = chemical weathering (7) are four separate concepts.
- **Out-of-topic items in this part**: 14bdba (atmosphere phenomena) → `atm.weather-occurs-in-atmosphere`; Earth layers by mechanical properties (6) → `geo.earth-layers-mechanical`; c66379 → `geo.vn-northwest-collision-uplift`. These may overlap concepts in atm/geo parts that use different ids.

## Questions I was unsure about (keys kept, not flagged as conflicts)
- **068c9f** Faults result from "Fracture deformation" (key). "Brittle deformation" is also offered and is scientifically just as right. The course term is "fracture". The rule says fracture (brittle), and students should answer with the course wording.
- **64c205, bdb4bc** "Which period belongs to the Cenozoic?" key = Quaternary, but **Tertiary** (also Cenozoic, now an informal term) is among the options. These questions may have two correct options. Students should choose Quaternary.
- **c75b4a** "Principle commonly used to determine the sequence of geologic events" → cross-cutting (LMS). Superposition is not among the options, so the answer is safe.
- **547373** Field notes "mainly based on geological reports". The key was deduced, and scientifically field notes come from direct observation. None of the options is clean. Kept as a course-key singleton.
- **619b0a** "Rock falls occur *only* on steep cliffs" (LMS key; "only" is too strong, but the other options are wrong). Grouped with 89a2d1 in `surf.rock-fall`.
- **f86b6e** Vegetation "may reduce or increase landslides depending on season" (course key).
- **c4fb0d, d23b53** "Sedimentary environment indicates → Sorting" (course key; odd but consistent).
- **23786c / 68d0f6 group / d29dc3** Earth layers "mainly classified by mechanical properties". Compositional classification is equally standard, but the key is consistent across all 6 variants.
- **3ae886** has garbled options ("Era hundreds millions"). The answer is clear from 3efea6.
- **31c394** key deduced (deepest part = highest velocity). It is scientifically correct.

## Negation / polarity items checked
Statements with NOT, only, always, cannot or no relationship: 14bdba, 597a2a, 7f0542, 8a0a81, f549f9 (NOT); 35e3f0, 4d5518, ea49c0, 24ad3d, 619b0a, c1f23c (only); cb8ee2 (always); 568419 (cannot); c01729 (no relationship); d74f8a (absolutely no). All the keys agree with their concept rules.
