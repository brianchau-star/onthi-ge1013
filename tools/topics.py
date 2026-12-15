#!/usr/bin/env python3
"""Phân loại chủ đề sơ bộ (chỉ để chia việc; worker phải tự kiểm tra lại)."""
import json, re
from collections import Counter
from pathlib import Path
R = Path(__file__).resolve().parent.parent
D = json.loads((R/'data.js').read_text()[len('window.QUIZ_DATA = '):].rstrip().rstrip(';'))
T = {
 'geophysics': r'\b(waves?|seismic|earthquakes?|richter|magnitude|epicent|hypocent|plates?|boundar|subduct|trench|ridge|spreading|crust|mantle|core|lithosphere|asthenosphere|tsunami|wegener|pangaea|continental drift|hot ?spot|island arc|moho|tectonic|himalaya|everest|mariana|hai van|red river|convergen|divergen|transform|intensity)',
 'mineralogy': r'\b(minerals?|mohs|hardness|cleavage|luster|lustre|streak|crystal|quartz|calcite|feldspar|orthoclase|plagioclase|biotite|olivine|pyroxene|amphibole|talc|apatite|topaz|corundum|diamond|graphite|granite|basalt|andesite|rhyolite|gabbro|obsidian|igneous|magma|lava|felsic|mafic|textur|phaneritic|aphanitic|porphyritic|glassy|metamorph|marble|schist|gneiss|slate|quartzite|rock cycle|viscosity|volcan|ore|economic grade|abundance|aragonite|dolomite|halite|hematite|bauxite|laterite)',
 'surface': r'\b(weathering|erosion|sediment|river|stream|delta|terrace|oxbow|meander|floodplain|groundwater|karst|aquifer|aquitard|porosity|permeab|landslide|mass movement|slide|debris|strike|dip|folds?|faults?|anticline|syncline|superposition|relative age|absolute age|fossil|stratigraph|unconformit|era|period|eon|cenozoic|mesozoic|paleozoic|precambrian|triassic|jurassic|cretaceous|cross-?cutting|deposit|cementation|compaction|lithification|lateral continuity|original horizontality|sorting|clastic|limestone|sandstone|shale|conglomerate|cross-bedding|stress)',
 'atmosphere': r'\b(atmospher|troposphere|stratosphere|mesosphere|thermosphere|ozone|greenhouse|climate|clouds?|winds?|coriolis|storm|typhoon|hurricane|cyclone|water cycle|condensation|evaporation|precipitation|oxygen|photosynthesis|circular economy|linear economy|recycl|reuse|waste|resources?|renewable|vac\b|coal|fossil fuel|pollution|emission|carbon dioxide|co2|weather|humidity|air pressure)',
}
def topic(q):
    text = (q['stem'] + ' ' + ' '.join(o['text'] for o in q['options'])).lower()
    sc = {k: len(re.findall(v, text)) for k, v in T.items()}
    sc['geophysics'] += 0
    best = max(sc, key=sc.get)
    return best if sc[best] > 0 else 'other'
out = {}
for q in D:
    t = topic(q)
    out.setdefault(t, []).append({'id': q['id'], 'group': q['group'], 'stem': q['stem'], 'options': [o['text'] for o in q['options']],
        'correct': q['correct'], 'deduced': q.get('deduced', False), 'byScore': q.get('byScore', False), 'seen': q['seen'],
        'sources': q['sources'], 'note': q.get('note', ''), 'diffAnswer': q.get('diffAnswer', []), 'eliminated': q.get('eliminated', [])})
(R/'work/topics').mkdir(parents=True, exist_ok=True)
for t, lst in out.items():
    lst.sort(key=lambda x: (x['group'], x['id']))
    (R/'work/topics'/f'{t}.json').write_text(json.dumps(lst, ensure_ascii=False, indent=1))
    print(t, len(lst), 'q', len({x['group'] for x in lst}), 'groups', 'seen-sum', sum(x['seen'] for x in lst))
