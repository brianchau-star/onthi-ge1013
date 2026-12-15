# Concepts report — PART=min-rocks

Validation: `python3 tools/check-concepts.py concepts/min-rocks.json work/parts/min-rocks.json` →
**58 concepts, 193 questions attached, missing 0, outside-part 0, sizes min/med/max 1/3/12** (pass).

## Counts by topic
| topic | concepts | questions |
|---|---|---|
| mineralogy (min.*) | 46 | 167 |
| surface (surf.*) | 7 | 16 |
| geophysics (geo.*) | 4 | 9 |
| atmosphere (atm.*) | 1 | 1 |
| course admin (gen.*) | 0 | 0 |

Biggest concepts: `min.intrusive-vs-extrusive` (12), `min.limestone-calcite` (9), `min.magma-vs-lava` (7), `min.bowen-sequence` (7).
Singletons (11) are facts that no other question shares: isochemical metamorphism, pressure types, Lục Yên ruby, Bạch Hổ reservoir,
hot springs, relative vs absolute dating, unconformity, island arc, Vietnam faults, diamond hardness, climate change → sea level.

## LMS conflicts
**None listed in `lmsConflicts`.** I found no recorded key that is clearly wrong scientifically. 89636a883be7's note says "Khoá LMS: SAI",
but the key is `False`, which matches the science (gas expands when pressure *decreases*) and its twin b200448d5c22.
The keys below are debatable. I kept them as non-conflicts because they match what the course teaches; the lead may want to flag them:
- **3a0b4ed7f9c4, f748580508b6** (`min.temperature-viscosity`): "Why does lower-T magma have higher viscosity?" The key is "contains more SiO₂".
  Physically the direct cause is option D, "atoms move more slowly and attract more strongly". The key reflects the course's link
  between low T and felsic magma (correlation, not cause). This is the strongest candidate for an lmsConflict.
- **554974d289ec, 75d4bc687356, 8cb28afd5ca8** (`min.felsic-cone-volcano`): felsic → "cone volcano". Textbooks often say felsic → lava *dome*
  (75d4bc687356 even offers "Dome volcano"), and composite cones are more often intermediate. The course answer is consistent, so I kept it.
- **68ce34139ed9 + 4 variants** (`min.mantle-magma-basaltic`): "magma in the mantle mainly derived from basalt". Strictly, partial melting of
  mantle *peridotite* produces *basaltic* magma. The intended rule is "mantle magma is basaltic", and I wrote it that way.

## Positional answers
- `min.metamorphism-definition`: 7f547bb06883, a296d22b418d, ae2e5db8635e ("Both B and C" = texture change + mineral change).
  In a296d22b418d a literal option "Mineral and texture changes" also exists and was eliminated by the LMS. Students must pick "Both B and C".
- `surf.unconformity`: 8b7ba9c7d316 ("Both A and B"; the original A/B letters are lost to shuffling. Probably A = tilted layers under/over, B = igneous/metamorphic below sedimentary).

## Ambiguous groupings (and why)
- `min.intrusive-vs-extrusive` (12) combines *where* the rock forms (the "extrusive forms deep underground → False" items) with *cooling/texture*.
  One rule (intrusive = underground/slow/coarse, extrusive = surface/fast/fine-glassy) answers all of them, so I kept it as one unit and did not split it.
- aa1b6b84b578 ("why intrusive rocks have large crystals → slow cooling underground") could also sit in `min.cooling-rate-crystal-size`.
  I put it in intrusive-vs-extrusive because the stem asks about intrusive rocks.
- `min.cooling-rate-crystal-size` vs `min.phaneritic-texture`: the first is about how phaneritic forms (slow cooling); the second is the definition (visible to the naked eye). They are separate facts.
- `min.porphyritic-vs-pyroclastic` is kept apart from `min.porphyritic-texture`. Its items test that "crystallizing at different T/rates" means porphyritic,
  not pyroclastic, and that the two are not identical. That is a contrast rule, not the definition.
- `min.metamorphic-textures` combines "foliation is characteristic", "foliated/non-foliated", the three-way classification (be0ed686402a) and "phaneritic
  is metamorphic → False" (2a0de79f942d). The shared rule is: metamorphic textures are foliated/weakly foliated/non-foliated; phaneritic is igneous.
- `min.igneous-classification-pairs` holds the andesite items (intermediate + extrusive) together with the granite↔rhyolite and gabbro↔basalt pairs. All of them come from the same composition × setting table.
- `min.bowen-sequence` holds olivine-first, olivine→pyroxene and quartz-last as one ordered sequence. `min.felsic-magma-no-olivine-first`
  (889812a9a854, b5efe4dd0ef2) is separate because the trap there is the magma type, not the order.
- `min.silica-viscosity` includes the "Mafic magmas are runny because Mg/Fe are reducing metals → False" items (1be892232697, b7dc2d1266dc).
  The correct reasoning is low SiO₂.
- `min.metamorphism-temperature` combines "T is the most important" (True), "P is the most important" (False) and "T causes recrystallization".
- `min.oceanic-crust-basalt` combines "oceanic crust = basalt" with "magma at divergent boundaries → basalt" (same knowledge: ridges make basaltic oceanic crust).
- `min.limestone-chemical-sedimentary` holds the Phong Nha "formed from basaltic magma → False" item (085186b92ca6) and the Hạ Long precipitation item.

## Questions outside this part's topic
These were assigned to min-rocks by the keyword topic script, and I attached them to concepts with the proper prefix:
- relative age (`surf.cross-cutting-relationships`, `surf.principle-of-inclusions`, `surf.relative-vs-absolute-dating`, `surf.unconformity`): the surf part may create the **same ids**, so merge when combining.
- `geo.hotspot-mantle-plume`, `geo.volcanic-island-arc`, `geo.mantle-classified-by-viscosity`, `geo.vietnam-faults-tectonic`: these may duplicate geo-tectonic concepts.
- `surf.laterite-groundwater-leaching`, `surf.aquifer-vs-aquitard`, `surf.hot-spring-volcanic-heat`; `min.diamond-covalent-hardness` (may duplicate min-minerals); `atm.climate-change-sea-level-rise`.
- `related` contains ids I expect other parts to create: `geo.plate-boundaries`, `geo.earth-structure`, `surf.weathering`, `min.mohs-hardness`, `atm.greenhouse-effect`.

## Questions I was unsure about
- 3a0b4ed7f9c4 / f748580508b6: see LMS conflicts above.
- 8b7ba9c7d316: the positional key can't be checked because the original letter order is unknown.
- 4b9956bec00c: the key was deduced by score (`byScore: true`), but its variants d3fe03ec7b3e, da14856aef80 and e65c047d801f agree.
- 869e88b7ab72: `byScore: true`; "Gabbro and basalt" is correct scientifically.
