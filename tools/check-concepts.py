#!/usr/bin/env python3
"""Validate a concepts file against its part (or all concepts against data.js when called with no args)."""
import json, re, sys
from pathlib import Path
R = Path(__file__).resolve().parent.parent
D = {q['id']: q for q in json.loads((R/'data.js').read_text()[len('window.QUIZ_DATA = '):].rstrip().rstrip(';'))}
def check(cfile, pfile=None):
    C = json.loads(Path(cfile).read_text())
    want = {q['id'] for q in json.loads(Path(pfile).read_text())} if pfile else set(D)
    errs, seen, ids = [], {}, set()
    for c in C:
        for k in ['id', 'topic', 'title', 'vi', 'rule', 'questionIds']:
            if not c.get(k): errs.append(f"{c.get('id')}: missing {k}")
        if not re.match(r'^(geo|min|surf|atm|gen)\.[a-z0-9-]+$', c.get('id', '')): errs.append(f"bad id {c.get('id')}")
        if c['id'] in ids: errs.append(f"duplicate concept id {c['id']}")
        ids.add(c['id'])
        for q in c.get('questionIds', []):
            if q not in D: errs.append(f"{c['id']}: unknown question {q}")
            elif q in seen: errs.append(f"{q} in both {seen[q]} and {c['id']}")
            else: seen[q] = c['id']
        for k in ['lmsConflicts', 'positional']:
            for q in c.get(k, []):
                if q not in c.get('questionIds', []): errs.append(f"{c['id']}: {k} id {q} not in its questionIds")
    missing = want - set(seen)
    extra = set(seen) - want
    sizes = sorted(len(c['questionIds']) for c in C)
    print(f"{cfile}: {len(C)} concepts, {len(seen)} questions attached, missing {len(missing)}, outside-part {len(extra)}, sizes min/med/max {sizes[0] if sizes else 0}/{sizes[len(sizes)//2] if sizes else 0}/{sizes[-1] if sizes else 0}")
    for e in errs[:40]: print('  ERR', e)
    if missing: print('  MISSING (first 20):', sorted(missing)[:20])
    return not errs and not missing
ok = check(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None) if len(sys.argv) > 1 else True
sys.exit(0 if ok else 1)
