#!/usr/bin/env python3
"""known.py                        what's known to fail on the live game too, a line a test
known.py <test> "<a failure's words>" "<why it's not a fault>"     one more (only when you've SEEN it on live, or know it's the slow machine)
known.py -d <test>               that test's taken off (it's been mended)"""
import sys
from q import *
a = sys.argv[1:]
if not a:
    for t, L in load(KNOWN, {}).items(): print(f"{t}: {len(L)}, from {L[0]['v']}. " + cut(next((x['why'] for x in L if x.get('why')), L[0]['ex']), 110))
elif a[0] == '-d': k = load(KNOWN, {}); k.pop(a[1], None); save(KNOWN, k)
else: print(learn(a[0], [a[1]], ver(OL), a[2] if len(a) > 2 else ''), 'added')
