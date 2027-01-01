# ONE SMALL FILE A GUN (js/weapons/baked.js reads it): pack.py <gun> <work folder> <tier> <out file> [colour quality] [slope quality]
# 'RSG1', the header's length, the header (JSON), then: the shapes (16-bit places, slopes and picture spots, each told as the step from the
# last, gzipped), the colour picture, the two slopes as one grey picture, and how rough, how shut-in, how much metal as another, half size
import sys, os, io, gzip, json, struct; import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import common, importlib
GUN, OUT, TIER, DST = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]; QC, QN, QM = (int(sys.argv[5]), int(sys.argv[6]), 72) if len(sys.argv) > 6 else (84, 84, 72)
g = np.load(f'{OUT}/geo{TIER}.npz'); m = np.load(f'{OUT}/maps{TIER}.npz'); L = importlib.import_module(GUN + '_look'); META = common.list_of(GUN); SIZE = m['col'].shape[0]
kind = {k: v[0] for k, v in L.TABLE.items()}; DET = {'anodised': 3, 'satin': 3, 'phosphate': 3, 'moulded': 1, 'rubber': 1, 'steel': 0, 'brass': 0, 'copper': 0, 'coated': 0, 'blued': 2, 'wood': 4, 'paint': 0, 'fabric': 6}
bones = list(L.BONES); P, N, UV, PI, Q = g['P'], g['N'], g['UV'], g['piece'], g['q']; lo, hi = P.reshape(-1, 3).min(0), P.reshape(-1, 3).max(0)
q16 = lambda v, a, b: np.round((v - a) / (b - a) * 65535).astype(np.int64)
def order(F):
    """the triangles in an order the graphics chip likes: each near the last, so corners are shared while they're still at hand"""
    from collections import defaultdict
    at = defaultdict(list); [at[v].append(i) for i, t in enumerate(F) for v in t]; done = np.zeros(len(F), bool); out = []; stack = []
    for s in range(len(F)):
        if done[s]: continue
        stack = [s]
        while stack:
            i = stack.pop()
            if done[i]: continue
            done[i] = True; out.append(i)
            for v in F[i][::-1]: stack += [j for j in at[v] if not done[j]]
    return out
meshes = []; blob = bytearray()
def put(a):
    """a list of whole numbers as the step from each to the next, low bytes then high"""
    a = np.asarray(a, np.int64); d = np.diff(a, prepend=0) & 0xffff; z = np.where(d < 32768, d * 2, (65536 - d) * 2 - 1) & 0xffff; blob.extend((z & 255).astype(np.uint8).tobytes()); blob.extend((z >> 8).astype(np.uint8).tobytes())
colour = (m['col'].reshape(-1, 3).astype(np.float32) / 255) ** 2.2; cen = UV.mean(1); cx = np.clip((cen * SIZE).astype(int), 0, SIZE - 1); tc = colour[cx[:, 1] * SIZE + cx[:, 0]]
for q in np.unique(Q):
    for part in ('body', 'mag', 'spin'):
        own = lambda b: b if b in ('mag', 'spin') else 'body'; w = np.where((Q == q) & np.array([own(META[i][3]) == part for i in PI]))[0]
        if not len(w): continue
        cols = np.zeros((len(w), 3)); 
        for i in np.unique(PI[w]): k = PI[w] == i; cols[k] = np.median(tc[w][k], axis=0)
        key = np.concatenate([q16(P[w].reshape(-1, 3), lo, hi), np.round(N[w].reshape(-1, 3) * 1023).astype(np.int64), np.round(np.clip(UV[w].reshape(-1, 2), 0, 1) * 65535).astype(np.int64), np.repeat(PI[w], 3)[:, None]], 1)
        V, F = np.unique(key, axis=0, return_inverse=True); F = F.reshape(-1, 3); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; F = F[order(F)]; seen = {}; 
        for v in F.ravel(): seen.setdefault(v, len(seen))
        V = V[list(seen)]; F = np.array([[seen[v] for v in t] for t in F]); runs = []; pc = V[:, 8]; ch = np.r_[0, np.where(np.diff(pc))[0] + 1, len(pc)]
        pieceCol = {i: cols[PI[w] == i][0] for i in np.unique(PI[w])}
        for a, b in zip(ch[:-1], ch[1:]):
            i = pc[a]; name, mat, bone = META[i][0], META[i][1], META[i][3]; k = kind[mat]; hard = k in ('steel', 'brass', 'copper', 'coated'); none = k in ('rubber', 'coated')
            runs.append([int(b - a), bones.index(bone) if part == 'body' else 0, 10 if none else 128, 255 if hard else 0, 255, DET[k] * 32, *[int(round(min(1, c) * 255)) for c in pieceCol[i]]])
        meshes.append(dict(q=int(q), part=part, nv=len(V), nt=len(F), runs=runs)); [put(V[:, c]) for c in range(8)]; f = F.ravel(); top = np.r_[0, np.maximum.accumulate(f)[:-1] + 1]; put(top - f); print(f'  quality {q} {part}: {len(F)} triangles, {len(V)} corners')
def webp(a, q, **k): b = io.BytesIO(); Image.fromarray(a).save(b, 'WEBP', quality=q, method=6, **k); return b.getvalue()
half = lambda a: np.asarray(Image.fromarray(a).resize((SIZE // 2, SIZE // 2), Image.BOX)); parts = dict(geo=gzip.compress(bytes(blob), 9), col=webp(m['col'], QC), slope=webp(np.concatenate([m['nx'], m['ny']]), QN), rest=webp(np.concatenate([half(m['rough']), half(m['ao']), half(m['metal'])]), QM))
head = dict(gun=GUN, tier=TIER, size=SIZE, perUV=1 / float(g['perM']), lo=[float(v) for v in lo], hi=[float(v) for v in hi], bones=[dict(name=b, at=[round(float(v), 5) for v in L.BONES[b].get('at', (0, 0, 0))], on=L.BONES[b].get('on')) for b in bones], meshes=meshes, mats=sorted(set(kind.values())), at={})
o = 0
for k, v in parts.items(): head['at'][k] = [o, len(v)]; o += len(v)
H = json.dumps(head, separators=(',', ':')).encode(); H += b' ' * (-len(H) % 4); os.makedirs(os.path.dirname(DST), exist_ok=True); open(DST, 'wb').write(b'RSG1' + struct.pack('<I', len(H)) + H + b''.join(parts.values())); print('  ', DST, f'{os.path.getsize(DST) / 1024:.0f} KB:', {k: f'{len(v) / 1024:.0f}' for k, v in parts.items()})
