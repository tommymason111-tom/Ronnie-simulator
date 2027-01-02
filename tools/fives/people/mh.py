# mh.py: MakeHuman's base body, read and mixed with plain numpy (none of its own code is used or run). Its base mesh, shape
# targets, skins, hair and clothes are CC0 (LICENSE.md and LICENSE.ASSETS.md in github.com/makehumancommunity/makehuman).
#   MH    that repository's makehuman/data (base mesh, targets, eyes, skeleton and weights)
#   MHX   the full-size skins, hair and clothes that go with it (the same project's bundled data, as Ubuntu's makehuman-data packs it)
# Its units are 10 cm, y up, facing +z, their left is +x: kept here, and turned into metres at the very end.
import os, json, itertools
import numpy as np
MH, MHX = os.environ['MH'], os.environ['MHX']
_T = {}
def target(name):
    """a shape target: which points move, and by how much"""
    if name not in _T:
        ix, d = [], []
        with open(f'{MH}/targets/{name}.target') as f:
            for l in f:
                if l[0] in '#"\n': continue
                p = l.split()
                if len(p) == 4: ix.append(int(p[0])); d.append([float(q) for q in p[1:]])
        _T[name] = (np.array(ix, int), np.array(d, float).reshape(-1, 3))
    return _T[name]

class Base:
    """the base mesh: points, texture points, and its faces by group"""
    def __init__(s):
        V, VT, s.groups, g = [], [], {}, None
        with open(f'{MH}/3dobjs/base.obj') as f:
            for l in f:
                p = l.split()
                if not p: continue
                if p[0] == 'v': V.append([float(q) for q in p[1:4]])
                elif p[0] == 'vt': VT.append([float(q) for q in p[1:3]])
                elif p[0] == 'g': g = s.groups.setdefault(p[1], [])
                elif p[0] == 'f': g.append([tuple(int(q) - 1 for q in c.split('/')[:2]) for c in p[1:]])
        s.V, s.VT = np.array(V), np.array(VT)
    def faces(s, g):
        F = s.groups[g]; return np.array([[c[0] for c in f] + [f[0][0]] * (4 - len(f)) for f in F]), np.array([[c[1] for c in f] + [f[0][1]] * (4 - len(f)) for f in F])

def three(v): return {'max': max(0., v * 2 - 1), 'min': max(0., 1 - v * 2), 'average': 1 - abs(v * 2 - 1)}
def mix(base, p):
    """a body: p = gender (0 woman, 1 man), age (0.5 = 25 or so, 1 = 90), muscle, weight, height, proportions (all 0 to 1, 0.5 the middle), race {african, asian, caucasian}, and
    detail {target name: how much}"""
    V = base.V.copy()
    def add(name, w):
        if abs(w) < 1e-4: return
        i, d = target(name); V[i] += d * w
    G = {'male': p['gender'], 'female': 1 - p['gender']}; old = max(0., p['age'] * 2 - 1); kid = max(0., (.5 - p['age']) / .3125); A = {'child': kid, 'young': 1 - old - kid, 'old': old}      # (a child: .19 is about ten)
    M, W, H, PR = three(p['muscle']), three(p['weight']), three(p['height']), three(p.get('prop', 0.5)); s = sum(p['race'].values())
    for g, a in itertools.product(G, A):
        ga = G[g] * A[a]
        if ga < 1e-4: continue
        for r, rv in p['race'].items(): add(f'macrodetails/{r}-{g}-{a}', ga * rv / s)
        for m, w in itertools.product(M, W):
            k = ga * M[m] * W[w]
            if k < 1e-4: continue
            add(f'macrodetails/universal-{g}-{a}-{m}muscle-{w}weight', k)
            for h in ('max', 'min'): add(f'macrodetails/height/{g}-{a}-{m}muscle-{w}weight-{h}height', k * H[h])
            for q, nm in (('max', 'idealproportions'), ('min', 'uncommonproportions')): add(f'macrodetails/proportions/{g}-{a}-{m}muscle-{w}weight-{nm}', k * PR[q])
            if g == 'female':      # (the chest: how big, how firm)
                C, Fm = three(p.get('cup', 0.5)), three(p.get('firm', 0.6))
                for c, f in itertools.product(C, Fm):
                    if c == 'average' and f == 'average': continue
                    add(f'breast/female-{a}-{m}muscle-{w}weight-{c}cup-{f}firmness', k * C[c] * Fm[f])
    for n, w in p.get('detail', {}).items():
        if n.startswith('expression/units/'):
            n2 = n[len('expression/units/'):]
            for r, rv in p['race'].items(): add(f'expression/units/{r}/{n2}', w * rv / s)
        elif '/*-' in n:      # (both sides: eyes/*-eye-...)
            for sd in 'lr': add(n.replace('*', sd), w)
        else: add(n, w)
    return V

# ---- the skeleton, to stand them with their arms straight out
class Rig:
    def __init__(s):
        s.d = json.load(open(f'{MH}/rigs/default.mhskel')); s.w = json.load(open(f'{MH}/rigs/default_weights.mhw'))['weights']
        s.names = []; todo = list(s.d['bones'])
        while todo:
            for b in list(todo):
                pr = s.d['bones'][b]['parent']
                if pr is None or pr in s.names: s.names.append(b); todo.remove(b)
    def joint(s, V, n): return V[s.d['joints'][n]].mean(0)
    def ends(s, V, b): B = s.d['bones'][b]; return s.joint(V, B['head']), s.joint(V, B['tail'])
    def weights(s, nv):
        W = np.zeros((nv, len(s.names)))
        for j, b in enumerate(s.names):
            for i, w in s.w.get(b, []):
                if i < nv: W[i, j] += w
        t = W.sum(1); W[t < 1e-6, 0] = 1; return W / W.sum(1, keepdims=True)
    def pose(s, V, turn):
        """turn: {bone: a 3x3 turn about its own head}, in the world's axes, before its parents' turns. -> each bone's 4x4"""
        out = {}
        for b in s.names:
            pr = s.d['bones'][b]['parent']; P = out[pr] if pr else np.eye(4); R = turn.get(b)
            if R is None: out[b] = P; continue
            h = s.ends(V, b)[0]; M = np.eye(4); M[:3, :3] = R; M[:3, 3] = h - R @ h; out[b] = P @ M
        return np.stack([out[b] for b in s.names])
def rot(axis, a):
    x, y, z = np.array(axis, float) / np.linalg.norm(axis); c, sn, t = np.cos(a), np.sin(a), 1 - np.cos(a)
    return np.array([[t * x * x + c, t * x * y - sn * z, t * x * z + sn * y], [t * x * y + sn * z, t * y * y + c, t * y * z - sn * x], [t * x * z - sn * y, t * y * z + sn * x, t * z * z + c]])
def between(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); x = np.cross(a, b); n = np.linalg.norm(x)
    return np.eye(3) if n < 1e-8 else rot(x, np.arctan2(n, a @ b))
def apply(V, W, M): return np.einsum('nj,jab,nb->na', W, M[:, :3, :3], V) + W @ M[:, :3, 3]

# ---- clothes, hair, eyes: made to fit any body (each point hangs off three of the body's)
class Proxy:
    def __init__(s, path, data=None):
        data = data or MHX; s.path = f'{data}/{path}'; s.dir = os.path.dirname(s.path); s.scale = {}; ref, on = [], False; s.hide = []; gone = False
        for l in open(s.path):
            p = l.split()
            if not p or p[0][0] == '#': continue
            if p[0] == 'verts': on = True; continue
            if p[0] == 'delete_verts': on = False; gone = True; continue
            if gone:      # (the skin it covers)
                q = l.replace('-', ' - ').split(); i = 0
                while i < len(q) and q[i].isdigit(): j = int(q[i + 2]) if i + 2 < len(q) and q[i + 1] == '-' else int(q[i]); s.hide += range(int(q[i]), j + 1); i += 3 if j != int(q[i]) or (i + 1 < len(q) and q[i + 1] == '-') else 1
                continue
            if p[0] in ('x_scale', 'y_scale', 'z_scale'): s.scale[p[0][0]] = (int(p[1]), int(p[2]), float(p[3])); continue
            if on and p[0].isdigit() or on and p[0][0] == '-':
                q = [float(v) for v in p]; ref.append([q[0]] * 3 + [1, 0, 0, 0, 0, 0] if len(q) == 1 else q + [0] * (9 - len(q)))
        r = np.array(ref); s.ref = r[:, :3].astype(int); s.bw = r[:, 3:6]; s.off = r[:, 6:9]
        f = s.path.replace('.mhclo', '.npz')
        if os.path.exists(f): d = np.load(f, allow_pickle=False); s.F, s.FT, s.VT = d['fvert'].astype(int), d['fuvs'].astype(int), d['texco'].astype(float)
        else:      # (an .obj)
            VT, F, FT = [], [], []
            for l in open(s.path.replace('.mhclo', '.obj')):
                p = l.split()
                if not p: continue
                if p[0] == 'vt': VT.append([float(p[1]), float(p[2])])
                elif p[0] == 'f': c = [q.split('/') for q in p[1:]]; c += [c[0]] * (4 - len(c)); F.append([int(q[0]) - 1 for q in c]); FT.append([int(q[1]) - 1 for q in c])
            s.F, s.FT, s.VT = np.array(F), np.array(FT), np.array(VT)
    def gone(s, n): g = np.zeros(n, bool); g[[i for i in s.hide if i < n]] = True; return g
    def fit(s, V):
        k = np.ones(3)
        for i, a in enumerate('xyz'):
            if a in s.scale: v1, v2, d = s.scale[a]; k[i] = abs(V[v1, i] - V[v2, i]) / d
        return np.einsum('nk,nkd->nd', s.bw, V[s.ref]) + s.off * k
    def weights(s, W): r = np.einsum('nk,nkj->nj', np.clip(s.bw, 0, 1), W[s.ref]); return r / r.sum(1, keepdims=True)
