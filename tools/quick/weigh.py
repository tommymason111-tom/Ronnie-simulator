#!/usr/bin/env python3
"""weigh.py <file.glb> ... [-t 60000] [-k 6144]   what each model weighs: KB, triangles, bones, pictures; against the live game's own of the same name; and which are over the limit (-t triangles, -k KB)."""
import struct, sys
from q import *
a = sys.argv[1:]
def opt(k):
    if k in a: i = a.index(k); v = float(a[i + 1]); del a[i:i + 2]; return v
    return None
T, K = opt('-t'), opt('-k')
if not a: sys.exit(__doc__)
def read(b):
    if b[:4] != b'glTF': return None
    j = json.loads(b[20:20 + struct.unpack('<I', b[12:16])[0]]); A = j.get('accessors', []); t = sum((A[p['indices']]['count'] if 'indices' in p else A[p['attributes']['POSITION']]['count']) // 3 for m in j.get('meshes', []) for p in m['primitives']); return len(b) // 1024, t, max([len(s['joints']) for s in j.get('skins', [])] or [0]), len(j.get('images', []))
for f in a:
    n = read(open(f, 'rb').read()); p = subprocess.run(['git', 'show', f'{OL}:{os.path.relpath(f, ROOT)}'], cwd=ROOT, capture_output=True).stdout; o = read(p) if p else None
    if not n: print(f'{f}: not a model'); continue
    print(f"{os.path.basename(f)}: {n[0]} KB, {n[1]:,} triangles, {n[2]} bones, {n[3]} pictures" + (' (live: the same)' if o == n else f' (live: {o[0]} KB, {o[1]:,})' if o else ' (not live)') + (' OVER' if T and n[1] > T or K and n[0] > K else ''))
