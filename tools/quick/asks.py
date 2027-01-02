#!/usr/bin/env python3
"""asks.py                          what the owner's been asked and hasn't answered, and what they've asked for that isn't live (docs/wiki/asks.json), a line each
asks.py q "question"             one more question for them
asks.py want "their words"       one more thing they want
asks.py done <number> ["answer"]  answered, or live"""
import datetime, sys
from q import *
P = ROOT + '/docs/wiki/asks.json'; A = load(P, []); a = sys.argv[1:]; d = datetime.date.today().isoformat()
if a and a[0] in ('q', 'want'): A.append({'id': max([x['id'] for x in A] or [0]) + 1, 'k': a[0], 't': a[1], 'on': d}); save(P, A)
elif a and a[0] == 'done': x = next(x for x in A if x['id'] == int(a[1])); x['done'] = d; x['a'] = a[2] if len(a) > 2 else ''; save(P, A)
elif a: sys.exit(__doc__)
for k, t in (('q', 'Waiting for their answer'), ('want', 'Asked for, not live yet')):
    L = [x for x in A if x['k'] == k and not x.get('done')]; print(f'{t} ({len(L)}):' + ''.join(f"\n  {x['id']}. {x['t']} ({x['on'][5:]})" for x in L))
