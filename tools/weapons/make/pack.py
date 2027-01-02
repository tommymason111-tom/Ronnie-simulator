# ONE SMALL FILE A GUN (js/weapons/baked.js reads it): pack.py <gun> <work folder> <tier> <out file> [colour quality] [slope quality]
# 'RSG1', the header's length, the header (JSON), then: the shapes (places, slopes and picture spots as whole numbers, each told as how far
# it is from a guess, gzipped), the colour picture, the two slopes as one grey picture, and how rough, how shut-in, how much metal as another, half size
import sys, os, io, gzip, json, struct; import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import common, importlib
GUN, OUT, TIER, DST = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]; QC, QN, QM = (int(sys.argv[5]), int(sys.argv[6]), int(sys.argv[7]) if len(sys.argv) > 7 else 30 if int(sys.argv[3]) == 0 else 36) if len(sys.argv) > 6 else (48, 45, 42)
g = np.load(f'{OUT}/geo{TIER}.npz'); m = np.load(f'{OUT}/maps{TIER}.npz'); L = importlib.import_module(GUN + '_look'); META = common.list_of(GUN); m = dict(m); SIZE = m['col'].shape[0]
if TIER and SIZE > 512:      # (everybody else's: worked out finer than it's kept, and averaged down, or a groove thinner than its dots comes out as specks)
    k = SIZE // 512; av = lambda a: a.reshape(512, k, 512, k, -1).mean((1, 3)).reshape((512, 512) + a.shape[2:]); m['col'] = np.round(255 * av((m['col'].astype(np.float32) / 255) ** 2.2) ** (1 / 2.2)).astype(np.uint8); SIZE = 512
    for c in ('nx', 'ny', 'rough', 'ao', 'metal'): m[c] = np.round(av(m[c].astype(np.float32))).astype(np.uint8)
kind = {k: v[0] for k, v in L.TABLE.items()}; DET = {'anodised': 3, 'satin': 3, 'phosphate': 3, 'moulded': 1, 'rubber': 1, 'steel': 0, 'brass': 0, 'copper': 0, 'coated': 0, 'blued': 2, 'wood': 4, 'paint': 0, 'fabric': 6}
L.BONES.update({b: {} for b in dict.fromkeys(common.apart_of(GUN).values())}); bones = list(L.BONES); P, N, UV, PI, Q = g['P'], g['N'], g['UV'], g['piece'], g['q']; lo, hi = P.reshape(-1, 3).min(0), P.reshape(-1, 3).max(0)
EXT = float((hi - lo).max()); PQ, UQ = 16383, 4095
def order(F):
    """the triangles edge to edge, each turned so the edge it shares with the one before comes first: the graphics chip likes it, and its far corner can be guessed from that one's"""
    from collections import defaultdict
    E = defaultdict(list); [E[(t[k], t[(k + 1) % 3])].append((i, k)) for i, t in enumerate(F) for k in range(3)]; done = np.zeros(len(F), bool); out = []
    for s in range(len(F)):
        st = [(s, 0)]
        while st:
            i, k = st.pop()
            if done[i]: continue
            done[i] = True; t = [int(F[i][(k + j) % 3]) for j in range(3)]; out.append(t); [st.append(o) for j in (1, 2, 0) for o in E.get((t[(j + 1) % 3], t[j]), []) if not done[o[0]]]
    return out
meshes = []; blob = bytearray()
def put(a):
    """a list of small whole numbers, either side of nothing: low bytes, then high"""
    a = np.asarray(a, np.int64); z = np.where(a >= 0, a * 2, -a * 2 - 1); assert z.size == 0 or z.max() < 65536; blob.extend((z & 255).astype(np.uint8).tobytes()); blob.extend((z >> 8).astype(np.uint8).tobytes())
colour = (m['col'].reshape(-1, 3).astype(np.float32) / 255) ** 2.2; cen = UV.mean(1); cx = np.clip((cen * SIZE).astype(int), 0, SIZE - 1); tc = colour[cx[:, 1] * SIZE + cx[:, 0]]
for q in np.unique(Q):
    for part in ('body', 'mag'):
        own = lambda b: b if b == 'mag' else 'body'; w = np.where((Q == q) & np.array([own(META[i][3]) == part for i in PI]))[0]
        if not len(w): continue
        cols = np.zeros((len(w), 3)); 
        for i in np.unique(PI[w]): k = PI[w] == i; cols[k] = np.median(tc[w][k], axis=0)
        key = np.concatenate([np.round((P[w].reshape(-1, 3) - lo) / EXT * PQ).astype(np.int64), common.oct8(N[w].reshape(-1, 3)), np.round(np.clip(UV[w].reshape(-1, 2), 0, 1) * UQ).astype(np.int64), np.repeat(PI[w], 3)[:, None]], 1)
        V, F = np.unique(key, axis=0, return_inverse=True); F = F.reshape(-1, 3); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; seen = {}; place = {}; far = {}; idx, ref, dp, dn, du, pc = [], [], [], [], [], []; last = [0] * 7
        # every corner's told as how far it is from a guess: across the shared edge from the triangle before, or the last corner there was; a place that's been said is only pointed at
        for t in order(F):
            for j, v in enumerate(t):
                if v in seen: idx.append(len(seen) - seen[v]); continue
                idx.append(0); x = V[v].tolist(); o = far.get((t[1], t[0])) if j == 2 else None
                if o is not None: a, b, c = V[t[0]].tolist(), V[t[1]].tolist(), V[o].tolist(); g_ = [a[k] + b[k] - c[k] for k in range(7)]; g_[3], g_[4] = (a[3] + b[3]) >> 1, (a[4] + b[4]) >> 1
                else: g_ = last
                at = tuple(x[:3]); n = place.get(at)
                if n is None: ref.append(0); place[at] = len(place); dp.append([x[k] - g_[k] for k in range(3)])
                else: ref.append(len(place) - n)
                dn.append([x[3] - g_[3], x[4] - g_[4]]); du.append([x[5] - g_[5], x[6] - g_[6]]); last = x[:7]; seen[v] = len(seen); pc.append(x[7])
            for j in range(3): far[(t[j], t[(j + 1) % 3])] = t[(j + 2) % 3]
        pc = np.array(pc); runs = []; ch = np.r_[0, np.where(np.diff(pc))[0] + 1, len(pc)]
        pieceCol = {i: cols[PI[w] == i][0] for i in np.unique(PI[w])}
        for a, b in zip(ch[:-1], ch[1:]):
            i = pc[a]; name, mat, bone = META[i][0], META[i][1], META[i][3]; k = kind[mat]; hard = k in ('steel', 'brass', 'copper', 'coated'); none = k in ('rubber', 'coated')
            runs.append([int(b - a), bones.index(bone) if part == 'body' else 0, 10 if none else 128, 255 if hard else 0, 255, DET[k] * 32, *[int(round(min(1, c) * 255)) for c in pieceCol[i]]])
        meshes.append(dict(q=int(q), part=part, nv=len(pc), nt=len(idx) // 3, np=len(dp), runs=runs)); put(idx); put(ref); [put(np.array(a)[:, k]) for a in (dp, dn, du) for k in range(len(a[0]))]; print(f'  quality {q} {part}: {len(idx) // 3} triangles, {len(pc)} corners')
def pic(a, q): b = io.BytesIO(); Image.fromarray(a).save(b, 'AVIF', quality=q, speed=2, max_threads=1); return b.getvalue()      # (AVIF: a third smaller than WebP for the same picture, and every browser that can unzip a file by itself (DecompressionStream) shows it)
half = lambda a: np.asarray(Image.fromarray(a).resize((SIZE // 2, SIZE // 2), Image.BOX)); from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(4) as pool: col, slope, rest = pool.map(lambda x: pic(*x), ((m['col'], QC), (np.concatenate([m['nx'], m['ny']]), QN), (np.concatenate([half(m['rough']), half(m['ao']), half(m['metal'])]), QM)))
try: import zopfli.gzip; zip_ = lambda b: zopfli.gzip.compress(b, numiterations=15)      # (the same kind of file, packed harder: a twentieth smaller)
except ImportError: zip_ = lambda b: gzip.compress(b, 9)
parts = dict(geo=zip_(bytes(blob)), col=col, slope=slope, rest=rest)
head = dict(gun=GUN, tier=TIER, size=SIZE, perUV=1 / float(g['perM']), lo=[float(v) for v in lo], step=EXT / PQ, bones=[dict(name=b, at=[round(float(v), 5) for v in L.BONES[b].get('at', (0, 0, 0))], on=L.BONES[b].get('on')) for b in bones], meshes=meshes, mats=sorted(set(kind.values())), at={})
o = 0
for k, v in parts.items(): head['at'][k] = [o, len(v)]; o += len(v)
H = json.dumps(head, separators=(',', ':')).encode(); H += b' ' * (-len(H) % 4); os.makedirs(os.path.dirname(DST), exist_ok=True); open(DST, 'wb').write(b'RSG1' + struct.pack('<I', len(H)) + H + b''.join(parts.values())); print('  ', DST, f'{os.path.getsize(DST) / 1024:.0f} KB:', {k: f'{len(v) / 1024:.0f}' for k, v in parts.items()})
