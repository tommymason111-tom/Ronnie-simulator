#!/usr/bin/env python3
"""newest.py   is anything still using the OLD people? Every computer's branch (is what's live joined in?), and every script or test here that asks for an old body (<who>_rig.glb, rs_newbody 0) without saying it's for a comparison."""
from q import *
fetch(); v = ver(OL); print(f'live is {v}'); 
for n, c in computers().items():
    b = 'origin/' + c['branch']
    if not git('rev-parse', '-q', '--verify', b): continue
    if run(['git', 'merge-base', '--is-ancestor', OL, b])[0]: r = ver(b); print(f"  {n}: has {r}, {'the OLD people' if num(r) < num('2.31.548') else 'the new people, not the newest game'}")
W = '|'.join('ronnie tommy chloe lewis harry aidano? aidanw noah oliver dylan connor ethan ian alfie ben joe'.split()); o = git('grep', '-n', '-I', '-E', rf"(({W})|\}}|who|\+ ?')_rig\.glb|rs_newbody'?,? ?'0'", '--', 'tools', 'tests', ':!tools/quick'); L = [x for x in o.split('\n') if x]; print(f'{len(L)} lines here name an old body:')
for l in L[:14]: f, n, t = l.split(':', 2); m = re.search(r"_rig\.glb|rs_newbody", t); print(f'  {f}:{n} …{t[max(0, m.start() - 50):m.start() + 50].strip()}…')
