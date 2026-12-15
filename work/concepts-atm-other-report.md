# Concepts report — PART=atm-other

Validator: `python3 tools/check-concepts.py concepts/atm-other.json work/parts/atm-other.json` → **PASS**
(87 concepts, 335/335 questions attached, 0 missing, sizes min/median/max 1/3/13).

## Counts by prefix
| prefix | concepts | notes |
|---|---|---|
| atm.* (atmosphere + climate/energy + circular economy, topic `atmosphere`/`other`) | 41 | circular economy (CE) uses `atm.ce-*`, topic `other` |
| surf.* (weathering, groundwater, topo maps/elevation) | 23 | |
| geo.* (deformation, tectonics, depth, geologic time) | 9 | |
| min.* (foliation, recrystallization, coal, rare earths) | 4 | |
| gen.* (course admin + 2 course-intro facts) | 12 | |

Largest: atm.ce-core-goals (13), atm.ce-butterfly-biological-cycle (13), atm.renewable-vs-nonrenewable-resources (12).
Singletons (19) are genuinely distinct facts (e.g. ozone layer, Coriolis, C-14 is 2 q, cross-cutting, PRO Vietnam is 3 q…).

## Possible id collisions with other parts
This part contains off-topic questions (weathering, deformation, foliation, geologic time, coal). I used topic-appropriate
prefixes, so these ids may clash or overlap with concepts from surf / geo-tectonic / min-rocks parts — merge on integration:
`surf.weathering-definition`, `surf.weathering-causes`, `surf.chemical-weathering-three-processes`, `surf.mechanical-weathering`,
`surf.mechanical-weathering-climate`, `surf.weathering-hot-humid`, `surf.weathering-factors`, `surf.cementation`,
`surf.hydraulic-gradient`, `geo.deformation-types`, `geo.deformation-tectonic`, `geo.continents-still-moving`,
`geo.depth-temperature-pressure`, `geo.cross-cutting`, `geo.geologic-time-scale`, `geo.c14-half-life`, `min.foliation`,
`min.recrystallization`, `min.coal-forms-oxygen-poor`.

## Ambiguous groupings (and why)
- **atm.climate-change-natural-and-human** merges "entirely caused by humans" (F) and "only occurred recently since fossil fuels" (F):
  one rule (climate changed throughout Earth history from natural causes) answers both. UNFCCC Art. 1 definition kept separate
  (specific recall item; its distractors are "entirely human/natural").
- **atm.ce-vs-linear-characteristics** is one comparison table (CE: service-oriented, maximize environmental benefit & resource
  value, long-term; linear: product-centered, short-term profit, *reducing environmental impacts*). Kept as one unit because the
  trap is exactly the contrast: in 169ddddfa8fd / 3610af104723 / 786cb58b37f0 / ac88eec05509 the option "Reducing/Minimizing
  environmental impacts" is wrong per LMS (it is the linear-economy row of the course table), which is counter-intuitive.
- **atm.ce-core-goals** includes the single-use-products statements (7a8781e72f80, fce2b7c7c78f) since they contradict "extend product life".
  The price/competition negation questions (NOT a goal / NOT a success condition) are split out as **atm.ce-price-not-goal**.
- **atm.ce-vac-first-model**: "first intentional CE model in VN" + "VAC is an example of CE in agriculture" + "Rice–Fish was first (F)".
- **atm.ce-design-first**: "design before recycling" + "why design matters (determines recyclability/reusability)".
- **Butterfly diagram** split into biological cycle (13) and technical cycle + "two cycles" (4).
- **atm.renewable-vs-nonrenewable-resources** joins "petroleum is non-renewable" and "solar & wind are renewable" (opposite polarity, same rule).
  Kept separate from atm.ce-renewable-energy (CE prioritizes renewables) and atm.renewable-energy-reduces-ghg.
- **atm.plant-gas-exchange** joins O₂ via photosynthesis (0da4c219c103) and CO₂ via respiration + decomposition (c171bdf4203e); one rule pair, photosynthesis is the distractor in both.
- **atm.cloud-types-by-altitude** joins the Cirrus definition with the two altitude True/False items.
- **geo.deformation-types** groups elastic / ductile / fracture definitions (one classification; questions contrast them).
- **min.foliation** joins mechanism (recrystallization with preferred orientation) and "degree depends on depth".
- **surf.hydraulic-gradient** joins "nature = gravity" and "flows from high to low gradient".

## LMS conflicts (listed in lmsConflicts)
| id | concept | issue |
|---|---|---|
| 3a5be57c1908 | atm.cloud-types-by-altitude | "St, Sc, Ns mainly at low altitudes" — LMS key **False**; Tarbuck-style classification puts all three low (True). Partial excuse: WMO classes Ns as middle-level, so LMS may be following that. Exam: answer False. |
| 4d82e725aa26 | surf.oxygen-in-weathering-lms | "Oxygen does not participate in all weathering processes" — LMS key **False**; scientifically True (mechanical weathering/dissolution need no O₂). |
| 56853949ee24 | surf.oxygen-in-weathering-lms | same statement, same issue. |

## Unsure / worth a human glance (NOT listed as conflicts)
- **108ab32f015a** "Degree of foliation mainly depends on: Pressure/Temperature/Human/Depth" — key Depth. Defensible (depth ⇒ P & T), but a science teacher might say directed pressure. Left as normal.
- **2b3068a4a70e** "Water flows from high hydraulic gradient to low" — loose wording (correct physics: high → low hydraulic *head*), but it is the only sensible option; not a conflict.
- **7502b59fb58d** stem asks fieldwork %, note text says "thi cuối kỳ"; key 30% is right either way (both are 30%). Attached to gen.grade-field-trip-30.
- **780366f61e62** note says "(Dự đoán AI)" — final exam 30%, consistent with the other 4 recorded variants.
- **90aca2ead0c0** (mechanical weathering max in arid with day–night swings) vs **b79db3d97ecf** (max in cold freeze–thaw): consistent because each question's options exclude the other climate; one concept.
- 169ddddfa8fd / 3610af104723 (CE characteristic = service-oriented, with "Reducing environmental impacts" as a wrong option) — see ambiguity note above; treat as LMS-table recall.
- No `diffAnswer` entries exist in this part, so no intra-group key contradictions were found.

## Positional answers
- dfca28bdb98f (energy efficiency — "All of the above") → atm.energy-efficiency-benefits
- 9756d1140584 (rockfall prevention — "All of the above") → surf.rockfall-prevention
("Most complete answer" items such as c171bdf4203e and the energy-efficiency variants list the full text, so they're not positional.)
