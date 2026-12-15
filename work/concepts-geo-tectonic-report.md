# Concepts — PART geo-tectonic

Output: `concepts/geo-tectonic.json`. The validator passes:
`python3 tools/check-concepts.py concepts/geo-tectonic.json work/parts/geo-tectonic.json`
→ 69 concepts, 384/384 questions attached, 0 missing, 0 outside the part, sizes min/median/max 1/5/14.

## Counts
- Questions: 384 in 330 dedupe groups. Each group was attached as a unit, since a group shares meaning and answer.
- Concepts: 69. By prefix: geo 61, min 6, surf 2, atm 1. (The atm and surf ones are stray questions that landed in this part.)
- Largest concepts: earth-main-layers 14, magma-source-upper-mantle 14, ocean-ocean-convergence 14, mariana-trench-subduction 13, himalayas-india-eurasia-collision 13.
- `diffAnswer` is empty for every question in this part, and no key is `deduced`. There are no near-identical LMS inconsistencies to report.
- Positional (2): `9711509ee101` ("All of the above": plate-tectonics evidence) and `8639aa4b017a` ("All of the above": continental-drift evidence).
  - Not positional: `efd35ab3d640` and `ad72201a5865`. Their option "All three: ocean–continent, ocean–ocean, continent–continent" spells out its own content.

## LMS conflicts (2), in `geo.vietnam-mountains-convergent`
- `fad55181d95d`: "meandering course of the Red River along major fault zones". LMS key: convergence/compression.
- `ffd6fd539bd1`: "meandering course of the Red River … reflects which tectonic activity". LMS key: convergent (compressional) activity.

Science: the Red River Fault is mainly a strike-slip shear zone (left-lateral, now right-lateral), caused indirectly by the India–Eurasia collision. The option "Transform (strike-slip) movement" is arguably the better scientific answer. The course frames it as compression, and the item notes already say so.

The keys are unchanged. The student should still pick the LMS key in the exam.

`2c3252550e6e` (alternating ranges and valleys → compression) is in the same concept but is not flagged, because compression explains it.

## Ambiguous groupings (and why)
- **Himalaya split into two concepts.** `geo.himalayas-subduction-answer` (5 questions) holds items whose LMS key is "Subduction". Their options have no "collision" choice: volcanic eruption, seafloor spreading or meteorite.
  `geo.himalayas-india-eurasia-collision` holds items whose key is collision, the C–C boundary, the Indian×Eurasian plates, "still rising", or "not volcanic".
  - `7a3d89db4a4c` offers both "Subduction of an oceanic plate" and "Collision Indo-Australian–Eurasian", and its key is collision. That is why these are two concepts with a test-taking rule, not one.
  - "Subduction" is not listed as a conflict: oceanic Tethys subduction did come before the collision.
- **Plate count vs. largest plate.** `639f5e3155d6`, `b1776f8786f5`, `a0df6c9064a2` and `94a5366ab68a` combine "only 3/5 plates" with a wrong "largest plate" claim. Either rule alone makes them false. I attached them to `geo.seven-major-plates` (the count is the first clause), and `geo.pacific-largest-plate` is marked related.
  - `c062c46206af` and `4290786b3a9a` ("only three plates, and Pacific is largest") are false only because of the count, so they belong in seven-major-plates.
- **Mid-ocean ridge bucket.** Ridge = divergent, new oceanic crust at ridges, seafloor spreading at divergent boundaries, and basalt at divergent boundaries (`4ddc3563560c`) are one rule chain, so they form one concept of 11.
  - Seafloor age vs. distance from the ridge (Hess) and ridge thermal uplift (`1435de81b8e1`, `4fec5fd89dfd`) are separate concepts.
- **Island arcs.** O–O convergence landforms (trench, arc, Aleutians, "what is an island arc called") are in `geo.ocean-ocean-convergence`.
  - The definition "chain of volcanic islands along a trench" is `geo.island-arc-definition`.
  - The location "at active plate boundaries" (island and volcanic arcs) is `geo.arcs-at-plate-boundaries`.
- **Magma location.** "Forms mainly in the mantle", "located mainly in the upper mantle" and "can form in the upper mantle and crust" are merged into one rule (`geo.magma-source-upper-mantle`). Their option sets never contradict each other: "Mantle" and "Upper mantle" are never offered together.
- **Earth layers.** "Crust–mantle–core" items (main layers, order, the layer between crust and outer core, the outermost layer) are separate from "lithosphere–mantle–core" structure-order items.
  - The two option sets differ, and the student has to recognize which framing the question uses.
- **Plate definition vs. "identical" statements.** `e39ae4af94fc` keys "Lithosphere (~100 km thick)" as the definition of a plate, but the statements "plate and lithosphere are completely identical" are keyed False.
  - Both are kept, in `geo.tectonic-plate-definition` and `geo.plate-vs-lithosphere-not-identical`. They are related, and the rule text explains that a plate is a piece of the lithosphere.
- **Stray non-tectonic items in this part.** These were given their own prefixes:
  - `min.*`: aluminum 8%, sedimentary 5%, coal, metamorphism, dynamothermal metamorphism, bedding planes, earth-resources definition.
  - `surf.*`: weathering crust, geologic time scale.
  - `atm.*`: deserts along the Tropics.
  - Other parts may have concepts with the same meaning. The lead may want to merge `min.bedding-planes` and `surf.geologic-time-scale` with similar ids from min-rocks/surf.

## Questions I was unsure about
- `0c37913da11b` and `f677345b3616`: "Hawaiian Islands … formed by plate tectonic activity" → LMS False. Course framing: a hotspot is unrelated to plate boundaries. A geologist might say the hotspot track does involve plate motion.
  - I kept them in `geo.hotspot-intraplate`, not flagged as conflicts: within the course they are consistent.
- `a98b662232ee`: "crust is rigid, so only brittle deformation can occur" → False. The main characteristic is still "rigid and brittle" (`geo.crust-rigid-brittle`).
  - These two concepts are separate on purpose and cross-linked as related.
- `44259fe9e0f0` (deserts) and `1ca1ca352dc3` (geologic time scale): singletons with no partner in this part. Possible merge targets in the atm-other and surf parts.
- `2c3252550e6e`: kept in the Vietnam convergent concept, not flagged (see LMS conflicts).
