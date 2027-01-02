#!/usr/bin/env python3
"""guns.py <who,who> <gun,gun> <out folder> [shots: fp,right,left,under,front]   somebody's hands on each gun, from the newest bodies, two browsers at once, and one sheet for each person. Guns: ketchup brown mustard cheese beans monstor baguette sausage gravy rpg flamer xbow."""
import sys
from concurrent.futures import ThreadPoolExecutor
from q import *
if len(sys.argv) < 4: sys.exit(__doc__)
W, G, out = sys.argv[1].split(','), sys.argv[2].split(','), os.path.abspath(sys.argv[3]); V = (sys.argv[4] if len(sys.argv) > 4 else 'fp,right,left').split(','); os.makedirs(out, exist_ok=True)
def one(j):
    with lock(): o, c = spawn(['node', 'tools/weapons/hands.mjs', out], ROOT, {'WHO': j[0], 'G': ','.join(j[1])}, 75 + 45 * len(j[1]))
    e = [l for l in o.split('\n') if re.search('ERR|Error', l)]; return f"{j[0]} {','.join(j[1])}: " + ('ran out of time' if c else cut(e[0], 200) if e else 'done')
with ThreadPoolExecutor(2) as ex: print('\n'.join(ex.map(one, [(w, G[i:i + 2]) for w in W for i in range(0, len(G), 2)])))
for w in W:
    P = [f'{out}/{w}_{g}_{v}.jpg={g} {v}' for g in G for v in V if os.path.exists(f'{out}/{w}_{g}_{v}.jpg')]
    if P: print(sh(sys.executable, os.path.join(HERE, 'sheet.py'), f'{out}/{w}.jpg', *P, '-c', str(len(V)), '-w', '420'))
