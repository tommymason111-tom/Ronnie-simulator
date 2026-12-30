# TOMMY'S BODY: his own head and neck, forearms and hands, lower legs, socks and shoes (his scan as the game finishes it, export.mjs) and
# between them a real human shape (MakeHuman's base mesh, CC0), fitted to his joints and girths, as one closed skin. numpy and scipy only.
import json, numpy as np, skin
from scipy.interpolate import PchipInterpolator as Pch
from scipy.sparse import coo_matrix, diags, eye, vstack
from scipy.sparse.linalg import splu, spsolve
from scipy.spatial import cKDTree
V3 = lambda *a: np.array(a, float); unit = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
def rot(axis, deg): a = unit(np.array(axis, float)); t = np.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
def turn(a, b): a, b = unit(a), unit(b); c = np.cross(a, b); s = np.linalg.norm(c); return np.eye(3) if s < 1e-9 else rot(c, np.degrees(np.arctan2(s, a @ b)))
smooth = lambda x: (lambda t: t * t * t * (t * (6 * t - 15) + 10))(np.clip(x, 0, 1))
mir = V3(-1, 1, 1)

# ---- the numbers. Metres, y up, he faces +z. (his scan's own joints: tools/rig/chars.json; the arm's middle line and the knee are read off his skin)
OUT = 41.      # (the arms' angle out from straight down when it's bound: MakeHuman's own, part way down)
A = dict(name='A', shoulder=V3(.169, 1.335, -.008), upper=.193, fore=.213, hip=V3(.095, .800, .000), knee_y=.455, thigh=.345, leg=1.0, hand=1.0)
SCAN = dict(elbow=V3(.370, 1.338, -.0255), wrist=V3(.580, 1.3345, -.008), cx=.010, knee=V3(.110, .455, -.010), ankle=V3(.133, .100, -.036), neck=V3(.0115, 1.434, -.001))
CUT_ARM, CUT_LEG, NECK_TILT = .398, .496, 21.      # (where his own skin starts: x of the forearm, y of the leg; the slant of the neck's cut)

def tris(quads): return np.array([[q[0], q[1], q[2]] for q in quads] + [[q[0], q[2], q[3]] for q in quads if len(q) == 4])
MUSCLE, WEIGHT = .62, .32      # (how far from MakeHuman's average young man towards its muscular and its heavy one)
MORE = {'torso-muscle-pectoral-incr': .35, 'torso-muscle-dorsi-incr': .30, 'stomach-tone-incr': .25, 'l-upperarm-shoulder-muscle-incr': .15, 'r-upperarm-shoulder-muscle-incr': .15}
def mh(folder):
    """MakeHuman's young man, solid and natural, 1.68 m, standing on the floor: points, quads, joints, the weights by bone. folder: its base mesh; folder2: its shape files"""
    V, UV, quads, qt, gr = skin.load_mh(folder); skin.target(folder, 'caucasian-male-young', V); y = 'universal-male-young-'; more = folder.rstrip('/') + '2'; t, u = MUSCLE, WEIGHT; skin.target(folder, y + 'averagemuscle-averageweight', V, (1 - t) * (1 - u))
    for n, k in ((y + 'maxmuscle-averageweight', t * (1 - u)), (y + 'averagemuscle-maxweight', (1 - t) * u), (y + 'maxmuscle-maxweight', t * u), *MORE.items()): skin.target(more, n, V, k)
    b = np.unique(np.concatenate(quads)); s = 1.68 / np.ptp(V[b, 1]); V = (V - [0, V[b, 1].min(), 0]) * s; k = json.load(open(folder + '/default.mhskel')); J = {n: (V[k['joints'][q['head']]].mean(0), V[k['joints'][q['tail']]].mean(0)) for n, q in k['bones'].items()}
    w = json.load(open(folder + '/default_weights.mhw'))['weights']; W = {}
    for n, l in w.items():
        a = np.zeros(len(V)); i = np.array([x[0] for x in l], int); a[i] = [x[1] for x in l]; W[n] = a
    tot = sum(W.values()); W = {n: a / np.maximum(tot, 1e-9) for n, a in W.items()}; V, quads, W = finer(V, quads, W); b = np.unique(np.array(quads)); return V, quads, J, W, b
ARM = ('upperarm01', 'upperarm02'); FORE = ('lowerarm01', 'lowerarm02', 'wrist', 'finger', 'metacarpal'); LEG = ('upperleg01', 'upperleg02'); SHIN = ('lowerleg01', 'lowerleg02', 'foot', 'toe')
def finer(V, quads, W):
    """each quad made four, on a smooth surface (Catmull and Clark's rule); the weights with it"""
    Q = np.array([q if len(q) == 4 else [*q, q[2]] for q in quads]); used = np.unique(Q); n = len(V); names = list(W); X = np.c_[V, np.stack([W[k] for k in names], 1)]; fp = X[Q].mean(1); E = np.sort(np.r_[Q[:, [0, 1]], Q[:, [1, 2]], Q[:, [2, 3]], Q[:, [3, 0]]], 1); u, inv = np.unique(E, axis=0, return_inverse=True); inv = inv.ravel(); nq = len(Q)
    c = np.bincount(inv, minlength=len(u)); fs = np.zeros((len(u), X.shape[1])); np.add.at(fs, inv, np.tile(fp, (4, 1))); mid = X[u].mean(1); ep = np.where((c == 2)[:, None], (X[u].sum(1) + fs) / 4, mid)
    val = np.zeros(n); np.add.at(val, u.ravel(), 1); fa = np.zeros_like(X); np.add.at(fa, Q.ravel(), np.repeat(fp, 4, 0)); nf = np.zeros(n); np.add.at(nf, Q.ravel(), 1); ea = np.zeros_like(X); np.add.at(ea, u[:, 0], mid); np.add.at(ea, u[:, 1], mid); v = np.maximum(val, 1)[:, None]; Y = X.copy(); inner = np.zeros(n, bool); inner[used] = 1; inner[np.unique(u[c == 1])] = 0
    Y[inner] = ((fa / np.maximum(nf, 1)[:, None] + 2 * ea / v + (v - 3) * X) / v)[inner]; Z = np.r_[Y, ep, fp]; e = n + inv.reshape(4, nq); f = n + len(u) + np.arange(nq); q2 = np.concatenate([np.stack([Q[:, k], e[k], f, e[k - 1]], 1) for k in range(4)]); return Z[:, :3], [list(q) for q in q2], {k: Z[:, 3 + i] for i, k in enumerate(names)}
def group(W, heads, side): return sum((a for n, a in W.items() if n.endswith(side) and n.startswith(heads)), np.zeros(len(next(iter(W.values())))))

def fit(M, C, G):
    """MakeHuman's man put on his joints: the trunk by height, each arm and leg along its own bones, run into each other by the skin's own weights"""
    V, quads, J, W, body = M; S, E, H = J['upperarm01.L'][0], J['lowerarm01.L'][0], J['wrist.L'][0]; P, K, N = J['upperleg01.L'][0], J['lowerleg01.L'][0], J['foot.L'][0]
    f = heights(C, P, S)
    y = f(V[:, 1]); T = np.c_[V[:, 0] * G['wide'](y), y, (V[:, 2] - G['mz'](y)) * G['deep'](y) + G['cz'](y)]; out = T.copy(); wa = np.zeros(len(V))
    a = V3(np.sin(np.radians(OUT)), -np.cos(np.radians(OUT)), 0)
    for q, sd in ((1, '.L'), (-1, '.R')):
        m = np.array([q, 1, 1]); U = V * m; wu, wf, wl, ws = group(W, ARM, sd), group(W, FORE, sd), group(W, LEG, sd), group(W, SHIN, sd)
        def seg(U, A0, A1, B0, d, L, rad, off=0):      # (a length of limb: from bone A0-A1 to one from B0 along d, L long, its thickness times rad(how far along))
            R = turn(A1 - A0, d); r = (U - A0) @ R.T; t = r @ d; k = L / np.linalg.norm(A1 - A0); s = rad(t * k + off)[:, None]; return B0 + d * (t * k)[:, None] + (r - t[:, None] * d) * s
        sh = C['shoulder']; el = sh + a * C['upper']; up = seg(U, S, E, sh, a, C['upper'], G['arm']); fo = seg(U, E, H, el, a, C['fore'], G['arm'], C['upper'])
        kn = C['hip'] + (V3(C['knee_x'], C['knee_y'], SCAN['knee'][2]) - C['hip']); d = unit(kn - C['hip']); L = np.linalg.norm(kn - C['hip']); th = seg(U, P, K, C['hip'], d, L, G['leg']); d2 = unit(C['ankle'] - kn); si = seg(U, K, N, kn, d2, np.linalg.norm(C['ankle'] - kn), G['leg'], L)
        out += (wu[:, None] * (up * m - T) + wf[:, None] * (fo * m - T) + wl[:, None] * (th * m - T) + ws[:, None] * (si * m - T)); wa += wu + wf
    return out, wa

# ---- a mesh here: P points, F faces on them, uv and col by corner (faces x 3), W weights by point (over BONES), tag by face. Seams in the picture are no
#      seams in the skin that way: points are split only as the file's written.
FACE = []
def bones_of(names):
    s = []; [s.extend((f'{b}_l', f'{b}_r')) for b in ('clavicle', 'upperarm_twist', 'upperarm', 'forearm', 'forearm_twist', 'hand', 'thigh_twist', 'thigh', 'shin', 'foot', 'toe')]
    for d in ('thumb', 'index', 'middle', 'ring', 'little'):
        for sd in 'lr': s += [f'{d}_0{k}_{sd}' for k in (1, 2, 3)] + [f'{d}_j{k}_{sd}' for k in (1, 2, 3)]
    face = sorted({n for n in names if n.startswith(('jaw', 'chin', 'lip', 'mouth', 'nos', 'cheek', 'lid', 'brow', 'forehead', 'temple', 'ear'))}); return ['hips', 'spine_01', 'spine_02', 'chest', 'neck', 'head'] + s + face
def mesh(P, F, uv=None, col=None, W=None, tag=''):
    n = len(F); return dict(P=np.asarray(P, float), F=np.asarray(F, int), uv=np.zeros((n, 3, 2)) if uv is None else uv, col=np.ones((n, 3, 3)) if col is None else col, W=W, tag=np.array([tag] * n, object) if isinstance(tag, str) else tag)
def take(m, keep):
    F = m['F'][keep]; u, inv = np.unique(F, return_inverse=True); return dict(P=m['P'][u], F=inv.reshape(-1, 3), uv=m['uv'][keep], col=m['col'][keep], W=None if m['W'] is None else m['W'][u], tag=m['tag'][keep])
def join(ms):
    o = 0; F = []
    for m in ms: F.append(m['F'] + o); o += len(m['P'])
    return dict(P=np.concatenate([m['P'] for m in ms]), F=np.concatenate(F), uv=np.concatenate([m['uv'] for m in ms]), col=np.concatenate([m['col'] for m in ms]), W=np.concatenate([m['W'] for m in ms]) if ms[0]['W'] is not None else None, tag=np.concatenate([m['tag'] for m in ms]))
def split(m, f, snap=.06):
    """every face cut where f (a number at each point) passes 0: (the mesh with its new points, f at them). Points near the line are moved onto it, so no slivers"""
    P, F, f = m['P'].copy(), m['F'], f.astype(float).copy(); E = np.unique(np.sort(np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1), axis=0); a, b = E.T; m0 = f[a] * f[b] < 0; t = np.zeros(len(E)); t[m0] = f[a[m0]] / (f[a[m0]] - f[b[m0]])
    mv = {}
    for e in np.where(m0)[0]:
        for v, tt in ((a[e], t[e]), (b[e], 1 - t[e])):
            if tt < snap and (v not in mv or tt < mv[v][0]): mv[v] = (tt, b[e] if v == a[e] else a[e])
    for v, (tt, o) in mv.items(): P[v] = P[v] + (P[o] - P[v]) * tt; f[v] = 0
    f[np.abs(f) < 1e-12] = 0; new = {}; Pn, Wn, Fo, Uo, Co, To = [], [], [], [], [], []; n = len(P); W = m['W']
    def cut(i, j):
        k = (i, j) if i < j else (j, i)
        if k not in new: tt = f[k[0]] / (f[k[0]] - f[k[1]]); new[k] = n + len(Pn); Pn.append(P[k[0]] + (P[k[1]] - P[k[0]]) * tt); Wn.append(W[k[0]] * (1 - tt) + W[k[1]] * tt if W is not None else 0)
        return new[k]
    s = np.sign(f); fs = s[F]; whole = ~((fs.max(1) > 0) & (fs.min(1) < 0))
    for q in np.where(~whole)[0]:
        v, u, c = F[q], m['uv'][q], m['col'][q]; poly = []
        for k in range(3):
            i, j = v[k], v[(k + 1) % 3]; poly.append((i, u[k], c[k]))
            if f[i] * f[j] < 0: tt = f[i] / (f[i] - f[j]); poly.append((cut(i, j), u[k] + (u[(k + 1) % 3] - u[k]) * tt, c[k] + (c[(k + 1) % 3] - c[k]) * tt))
        for side in (1, -1):
            r = [x for x in poly if (x[0] >= n) or s[x[0]] * side >= 0]
            for k in range(1, len(r) - 1): Fo.append([r[0][0], r[k][0], r[k + 1][0]]); Uo.append([r[0][1], r[k][1], r[k + 1][1]]); Co.append([r[0][2], r[k][2], r[k + 1][2]]); To.append(m['tag'][q])
    if not Fo: return dict(m, P=P), f
    out = dict(P=np.r_[P, np.array(Pn).reshape(-1, 3)], F=np.r_[F[whole], np.array(Fo)], uv=np.r_[m['uv'][whole], np.array(Uo)], col=np.r_[m['col'][whole], np.array(Co)], W=None if W is None else np.r_[W, np.array(Wn).reshape(-1, W.shape[1])], tag=np.r_[m['tag'][whole], np.array(To, object)])
    return out, np.r_[f, np.zeros(len(Pn))]
def keep_side(m, f, side=1):
    m, f = split(m, f); g = f[m['F']] * side; return take(m, g.sum(1) > 0)
def lap(n, F, P=None):
    """the skin's own smoothness (cotangents if P)"""
    if P is None: E = np.unique(np.sort(np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1), axis=0); w = np.ones(len(E)); i, j = E.T
    else:
        i, j, w = [], [], []
        for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)): u, v = P[F[:, a]] - P[F[:, c]], P[F[:, b]] - P[F[:, c]]; w.append(np.clip((u * v).sum(1) / (np.linalg.norm(np.cross(u, v), axis=1) + 1e-12), .02, 8) / 2); i.append(F[:, a]); j.append(F[:, b])
        i, j, w = map(np.concatenate, (i, j, w))
    A = coo_matrix((np.r_[w, w], (np.r_[i, j], np.r_[j, i])), shape=(n, n)).tocsr(); d = np.asarray(A.sum(1)).ravel(); return diags(1 / np.maximum(d, 1e-9)) @ A - eye(n)
def spread(n, F, P, fixed, val, order=2):
    """val at the fixed points carried smoothly over the rest (order 2: no crease where they meet)"""
    L = lap(n, F, P); K = L if order == 1 else L @ L; free = np.setdiff1d(np.arange(n), fixed); X = np.zeros((n, val.shape[1])); X[fixed] = val; K = K.tocsc(); X[free] = splu(K[free][:, free]).solve(-(K[free][:, fixed] @ val)); return X
def hits(o, d, P, F):
    """from each o along d: how far to the outermost skin (nan: none)"""
    a = P[F[:, 0]]; e1, e2 = P[F[:, 1]] - a, P[F[:, 2]] - a; out = np.full(len(o), np.nan)
    for i in range(len(o)):
        h = np.cross(d[i], e2); de = (e1 * h).sum(1); ok = np.abs(de) > 1e-14; iv = np.where(ok, 1 / np.where(ok, de, 1), 0); s = o[i] - a; u = (s * h).sum(1) * iv; q = np.cross(s, e1); v = (q @ d[i]) * iv; t = (e2 * q).sum(1) * iv; k = ok & (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6) & (t > 1e-4)
        if k.any(): out[i] = t[k].max()
    return out
def ringloop(m):
    """the open edge(s) of a mesh, each as a list of points"""
    return [np.array(c[:-1] if c[0] == c[-1] else c) for c in skin.loops(m['F'])]
def zip_rings(m, la, lb, o, axis, white, colour):
    """two open rings round the same axis joined by a band of triangles; colour(point) is the skin's own there"""
    P = m['P']; ax = unit(axis); u = unit(np.cross(ax, [0.31, .2, .93])); v = np.cross(ax, u); an = lambda l: np.arctan2((P[l] - o) @ v, (P[l] - o) @ u)
    def order(l): t = an(l); s = np.sign(np.sum((np.diff(np.r_[t, t[0]]) + np.pi) % (2 * np.pi) - np.pi)); l = l if s > 0 else l[::-1]; return np.roll(l, -int(np.argmin(an(l))))
    A_, B_ = order(la), order(lb); ta, tb = np.unwrap(an(A_)), np.unwrap(an(B_)); tb += 2 * np.pi * np.round((ta[0] - tb[0]) / (2 * np.pi)); ta = np.r_[ta, ta[0] + 2 * np.pi]; tb = np.r_[tb, tb[0] + 2 * np.pi]; A_ = np.r_[A_, A_[0]]; B_ = np.r_[B_, B_[0]]; i = j = 0; T = []
    while i < len(A_) - 1 or j < len(B_) - 1:
        da = np.linalg.norm(P[A_[i + 1]] - P[B_[j]]) if i < len(A_) - 1 else 1e9; db = np.linalg.norm(P[B_[j + 1]] - P[A_[i]]) if j < len(B_) - 1 else 1e9
        if i < len(A_) - 1 and (j == len(B_) - 1 or (ta[i + 1] - tb[j + 1] < 0 if abs(ta[i + 1] - tb[j + 1]) > .12 else da < db)): T.append([A_[i], A_[i + 1], B_[j]]); i += 1
        else: T.append([A_[i], B_[j + 1], B_[j]]); j += 1
    T = np.array(T); c = P[T].mean(1); n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); r = c - o; r -= (r @ ax)[:, None] * ax
    if ((n * r).sum(1)).sum() < 0: T = T[:, [0, 2, 1]]
    k = len(T); return dict(m, F=np.r_[m['F'], T], uv=np.r_[m['uv'], np.tile(white, (k, 3, 1))], col=np.r_[m['col'], colour[T]], tag=np.r_[m['tag'], np.array(['join'] * k, object)])
def fill(m, white, colour, tag='fill'):
    """every hole closed: each ring of open edges gets its own lid (a point in the middle for the larger ones)"""
    for _ in range(4):
        F = m['F']; E = np.sort(np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1); D = np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]; u, inv, c = np.unique(E, axis=0, return_inverse=True, return_counts=True); odd = c % 2 == 1; inv = inv.ravel()
        if not odd.any(): break
        near = {}
        for a, b in D[odd[inv]] if False else u[odd]: near.setdefault(int(a), set()).add(int(b)); near.setdefault(int(b), set()).add(int(a))
        dirn = {(int(a), int(b)) for a, b in D}; T = []; Pn = []; Wn = []; Cn = []; n = len(m['P'])
        while near:
            a = next(iter(near)); ch = [a]; at = {a: 0}
            while True:
                x = ch[-1]; b = near[x].pop(); near[b].discard(x)
                for q in (x, b):
                    if q in near and not near[q]: del near[q]
                if b in at:      # (a ring closed: lid it and go on from there)
                    r = ch[at[b]:]; ch = ch[:at[b] + 1]
                    for q in r[1:]: at.pop(q, None)
                    if (r[0], r[1]) in dirn: r = r[::-1]
                    if len(r) == 3: T.append(r)
                    elif len(r) > 3:
                        c0 = n + len(Pn); Pn.append(m['P'][r].mean(0)); Wn.append(m['W'][r].mean(0)); Cn.append(colour[r].mean(0)); T += [[r[k], r[(k + 1) % len(r)], c0] for k in range(len(r))]
                    if b not in near: break
                else: ch.append(b); at[b] = len(ch) - 1
                if ch[-1] not in near: break
        T = np.array(T); k = len(T); colour = np.r_[colour, np.array(Cn).reshape(-1, 3)]
        m = dict(P=np.r_[m['P'], np.array(Pn).reshape(-1, 3)], F=np.r_[F, T], uv=np.r_[m['uv'], np.tile(white, (k, 3, 1))], col=np.r_[m['col'], colour[T]], W=np.r_[m['W'], np.array(Wn).reshape(-1, m['W'].shape[1])], tag=np.r_[m['tag'], np.array([tag] * k, object)])
    return m, colour

# ---- his scan, piece by piece
LIN = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
SRGB = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 0) ** (1 / 2.4) - .055)
class Pic:
    """his picture (linear), with a small plain white square in an unused corner of it for the skin and cloth that has no picture of its own"""
    def __init__(s, path, normal, uv, F, size=48):
        from PIL import Image, ImageDraw
        s.im = Image.open(path).convert('RGB'); s.nm = Image.open(normal).convert('RGB'); w, h = s.im.size; k = Image.new('L', (w // 4, h // 4)); d = ImageDraw.Draw(k)
        for t in uv[F] * [w / 4, h / 4]: d.polygon([tuple(p) for p in t], fill=255, outline=255)
        a = np.array(k) > 0; c = np.cumsum(np.cumsum(np.pad(a, ((1, 0), (1, 0))).astype(int), 0), 1); q = size // 4 + 4; bx = c[q:, q:] - c[:-q, q:] - c[q:, :-q] + c[:-q, :-q]; i = np.argwhere(bx == 0)
        y, x = i[len(i) // 2] * 4 + 8; s.im.paste((255, 255, 255), (int(x), int(y), int(x) + size, int(y) + size)); W, H = s.nm.size; r = W / w; s.nm.paste((128, 128, 255), (int(x * r), int(y * r), int((x + size) * r), int((y + size) * r)))
        s.white = np.array([(x + size / 2) / w, (y + size / 2) / h]); s.a = LIN(np.array(s.im).astype(float) / 255); s.free = len(i)
        from scipy.ndimage import uniform_filter; s.soft = np.dstack([uniform_filter(s.a[..., k], 9) for k in range(3)])
    def at(s, uv, soft=True): h, w, _ = s.a.shape; u = np.clip((uv[..., 0] * w).astype(int), 0, w - 1); v = np.clip((uv[..., 1] * h).astype(int), 0, h - 1); return (s.soft if soft else s.a)[v, u]
def scan(path):
    """his skin as the game finishes it, points in one place made one: {name: mesh}, the bones, the finger joints"""
    s = skin.load_skin(path); P, G, inv, ok, ix = skin.weld(s['P'], s['F']); BN = bones_of(s['names']); at = {b: i for i, b in enumerate(BN)}; col = s['extra'].get('color')
    import re
    def home(n):
        if n in at: return n
        sd = n[-1] if n.endswith(('_l', '_r')) else None; m = re.match(r'(.*)_([lr])_\d', n); sd = m[2] if m else sd; k = m[1] if m else n
        if re.match(r'(index|middle|ring|little|thumb)_0\d_pad', n): return re.sub('_pad', '', n)
        for a, b in (('forearm', 'forearm'), ('elbow', 'forearm'), ('upperarm', 'upperarm'), ('hand', 'hand'), ('palm', 'hand'), ('wrist', 'hand'), ('thigh', 'thigh'), ('hip', 'thigh'), ('knee', 'shin'), ('shin', 'shin'), ('foot', 'foot'), ('heel', 'foot'), ('toe', 'toe')):
            if k.startswith(a) and sd: return f'{b}_{sd}'
        return 'neck' if n.startswith('neck') else 'head' if n.startswith('skull') else 'chest'
    mp = np.array([at[home(n)] for n in s['names']]); W0 = np.zeros((len(s['P']), len(BN))); [np.add.at(W0, (np.arange(len(W0)), mp[s['si'][:, k]]), s['sw'][:, k]) for k in range(4)]; W0 /= W0.sum(1, keepdims=True); W = W0[ix]
    F0 = s['F'][ok]; m = mesh(P, G[ok], s['uv'][F0], np.ones((len(F0), 3, 3)) if col is None else np.asarray(col, float)[F0][..., :3], W); l = skin.pieces(len(P), m['F'])[m['F'][:, 0]]; cnt = np.bincount(l); o = [k for k in np.argsort(-cnt) if cnt[k] > 20]
    lo = {k: P[np.unique(m['F'][l == k])].min(0) for k in o}; hi = {k: P[np.unique(m['F'][l == k])].max(0) for k in o}; big = o[:16]; pk = lambda f, tag: dict(take(m, np.isin(l, [k for k in o if f(k)])), tag=np.array([tag] * int(np.isin(l, [k for k in o if f(k)]).sum()), object))
    r = {'head': pk(lambda k: k == o[0], 'head')}
    for sd, q in (('l', 1), ('r', -1)):
        w = (lambda k: lo[k][0]) if q > 0 else (lambda k: -hi[k][0]); r['arm_' + sd] = pk(lambda k: w(k) > .30 and lo[k][1] > 1.29 and (cnt[k] > 2000 or w(k) > .6), 'arm'); r['leg_' + sd] = pk(lambda k: w(k) > .02 and hi[k][1] < .56 and hi[k][1] > .5, 'leg')
        r['sock_' + sd] = pk(lambda k: w(k) > .02 and .19 < hi[k][1] < .21, 'sock'); r['shoe_' + sd] = pk(lambda k: w(k) > .02 and hi[k][1] < .19, 'shoe')
    return r, BN, s, m

# ---- his skin's one tone, and each point's colour
TONE = V3(.68, .30, .21)
def colours(m, pic):
    """each point's own colour (the mean over its corners)"""
    c = pic.at(m['uv']) * m['col']; o = np.zeros_like(m['P']); n = np.zeros(len(o)); np.add.at(o, m['F'].ravel(), c.reshape(-1, 3)); np.add.at(n, m['F'].ravel(), 1); return o / np.maximum(n, 1)[:, None]
def even(m, pic, share, reach=160, k=.85, near=None):
    """broad differences in tone taken out (the scan's light and shade, a pinker hand on a browner arm), the fine detail left: share, by point"""
    c = colours(m, pic); L = lap(len(c), m['F']); b = c.copy()
    for _ in range(reach): b = b + .6 * (L @ b)
    if near is not None:
        q = c.copy()
        for _ in range(6): q = q + .6 * (L @ q)
        b = b * (1 - near[:, None]) + q * near[:, None]
    g = 1 + ((TONE / np.maximum(b, .02)) ** k - 1) * share[:, None]; m['col'] = m['col'] * np.clip(g, .4, 2.5)[m['F']]; return m
def attach(b, sc, o, d, mask, white, cb, cs, reach=.07, over=.015, gap=.004):
    """one of his own parts joined on: the human shape run into it (its own skin past the line o, d is met exactly, and the change carried smoothly back over
    `reach`), both cut across, and the two edges joined. b: the body so far; sc: his part; mask: the body's points this can reach"""
    d = unit(d); sc2 = keep_side(sc, (sc['P'] - o) @ d); cs2 = None
    t = (b['P'] - o) @ d; u = unit(np.cross(d, [.2, .1, 1.])); use = mask & (t > -reach * 1.6) & (t < over * 1.8); keep = use[b['F']].all(1); sub = take(b, keep); idx = np.unique(b['F'][keep]); p = sub['P']; ts = t[idx]
    ring = lambda P, F: section(P, F, o, d); mid = lambda q: (q.min(0) + q.max(0)) / 2
    def centre(q):      # (the middle of a ring in the plane, by its own width and depth)
        v = np.cross(d, u); a, b_ = (q - o) @ u, (q - o) @ v; return o + u * (a.min() + a.max()) / 2 + v * (b_.min() + b_.max()) / 2
    cs_, cb_ = centre(ring(sc['P'], sc['F'])), centre(ring(p, sub['F'])); band = np.where((ts > -.0005) & (ts < over))[0]; q = p[band] - cb_; tb = q @ d; e = q - tb[:, None] * d; r0 = np.linalg.norm(e, axis=1); e = e / r0[:, None]; h = hits(cs_ + tb[:, None] * d, e, sc['P'], sc['F']); ok = ~np.isnan(h)
    want = cs_ + tb[:, None] * d + e * h[:, None] - p[band]; far = np.where(ts < -reach)[0]; edge = np.setdiff1d(np.unique(np.r_[skin.edge_count(sub['F'])[0][skin.edge_count(sub['F'])[1] == 1].ravel()]), band); edge = edge[ts[edge] < over]; fx = np.unique(np.r_[band[ok], far, edge]); val = np.zeros((len(fx), 3)); val[np.searchsorted(fx, band[ok])] = want[ok]
    beyond = np.where(ts >= over)[0]; free_ok = np.setdiff1d(np.arange(len(p)), fx); D = spread(len(p), sub['F'], p, fx, val); b = dict(b, P=b['P'].copy()); b['P'][idx] += D; info = dict(moved=float(np.abs(val).max()), girth=[girth(ring(sc['P'], sc['F']), d), girth(ring(p, sub['F']), d)])
    t = (b['P'] - o) @ d; t = np.where(mask, t, -1.); b2 = keep_side(b, t + gap, -1); return b2, sc2, info
def section(P, F, o, d):
    a = P[F]; s = (a - o) @ d; out = []
    for i, j in ((0, 1), (1, 2), (2, 0)): m = s[:, i] * s[:, j] < 0; k = s[m, i] / (s[m, i] - s[m, j]); out.append(a[m, i] + (a[m, j] - a[m, i]) * k[:, None])
    return np.concatenate(out)
def girth(q, d):
    from scipy.spatial import ConvexHull
    u = unit(np.cross(d, [.2, .1, 1.])); v = np.cross(d, u); return float(ConvexHull(np.c_[q @ u, q @ v]).area)

def along(L, kf, kh):
    """his arm, from the elbow along x: the forearm kf times as long, the hand kh times as large, run into each other at the wrist"""
    x = L[:, 0]; mid = SCAN['wrist'] - SCAN['elbow']; wr = mid[0]; w = smooth((x - wr + .035) / .05); ax = x * kf * (1 - w) + (wr * kf + (x - wr) * kh) * w; g = 1 - w + kh * w; c = np.clip(x / wr, 0, 1)
    return np.c_[ax, mid[1] * c + (L[:, 1] - mid[1] * c) * g, mid[2] * c + (L[:, 2] - mid[2] * c) * g], ax
def relax(m, n, w=None, k=.5):
    """the scan's small bumps and flats taken off, its size kept (smoothed and let back out, turn about)"""
    F = m['F']; P = m['P'].copy(); L = lap(len(P), F); u, c = skin.edge_count(F); e = np.unique(u[c == 1]); w = np.ones(len(P)) if w is None else w.copy(); w[e] = 0
    for _ in range(n): P += (k * w)[:, None] * (L @ P); P -= (k * 1.04 * w)[:, None] * (L @ P)
    return dict(m, P=P)
# ---- the whole body, as it's bound (arms part way down, elbows straight)
def mhweights(W, BN, n):
    o = np.zeros((n, len(BN))); at = {b: i for i, b in enumerate(BN)}
    for b, a in W.items():
        sd = '_l' if b.endswith('.L') else '_r' if b.endswith('.R') else ''; k = b.split('.')[0]
        t = {'root': 'hips', 'pelvis': 'hips', 'spine05': 'hips', 'spine04': 'spine_01', 'spine03': 'spine_01', 'spine02': 'spine_02', 'spine01': 'chest', 'breast': 'chest', 'neck01': 'neck', 'neck02': 'neck', 'neck03': 'neck'}.get(k) or ('clavicle' + sd if k in ('clavicle', 'shoulder01') else 'upperarm_twist' + sd if k == 'upperarm01' else 'upperarm' + sd if k == 'upperarm02' else 'forearm' + sd if k == 'lowerarm01' else 'forearm_twist' + sd if k == 'lowerarm02' else 'hand' + sd if k.startswith(('wrist', 'finger', 'metacarpal')) else 'thigh_twist' + sd if k == 'upperleg01' else 'thigh' + sd if k == 'upperleg02' else 'shin' + sd if k.startswith('lowerleg') else 'foot' + sd if k.startswith(('foot', 'toe')) else 'head')
        o[:, at[t]] += a[:n]
    return o / np.maximum(o.sum(1, keepdims=True), 1e-9)
# (his build, at his own lengths: half the width, how far forward, how far back, by height. The coordinator's numbers for the owner: waist 29 to 30 cm, chest under the
#  armpits about 31, hips 30 to 31, chest 21 to 22 deep, waist about 20. His overshirt is loose: its size says nothing about the body in it)
BUILD = np.array([(.70, .172, .103, -.084), (.78, .172, .106, -.107), (.86, .1580, .112, -.102), (.93, .1490, .1165, -.087), (1.00, .1450, .1145, -.0795), (1.07, .1465, .1115, -.083), (1.14, .1540, .1145, -.094), (1.20, .1625, .1165, -.101), (1.26, .1690, .110, -.103), (1.30, .1690, .098, -.102)])
# (the line from his neck out over the shoulder and down the arm, standing, 44 cm across: how far out, how high. Past 10 cm out it's drawn in or out to C['across'])
SHOULDERS = np.array([(.056, 1.4380), (.062, 1.4275), (.072, 1.4200), (.085, 1.4155), (.10, 1.4100), (.12, 1.4025), (.14, 1.3940), (.16, 1.3835), (.18, 1.3690), (.195, 1.3525), (.208, 1.3320), (.2165, 1.3050), (.2195, 1.2780), (.2200, 1.2500)])
def outline(C): f = (C['across'] / 2 - .10) / .12; x = SHOULDERS[:, 0]; return np.c_[np.where(x > .10, .10 + (x - .10) * f, x), SHOULDERS[:, 1]], .10 + .03 * f
def widths(C, M, wa):
    """how much wider and deeper the human shape has to be, height by height, to have that build"""
    V, P = M[0], M[2]['upperleg01.L'][0]; S = M[2]['upperarm01.L'][0]; y0, y1 = C['hip'][1], C['shoulder'][1]; F = tris(M[1]); F = F[(wa[F] < .5).all(1)]; f = heights(C, P, S); Y, H = [], []
    for y in np.arange(.74, 1.345, .02): q = section(V, F, V3(0, y, 0), V3(0, 1, 0)); Y.append(float(f(y))); H.append([np.abs(q[:, 0]).max(), q[np.abs(q[:, 0]) < .07][:, 2].max(), q[:, 2].min()])
    Y, H = np.array(Y), np.array(H); own = .80 + (Y - y0) * (1.35 - .80) / (y1 - y0); own = np.where(Y < y0, .80 + Y - y0, own); B = Pch(BUILD[:, 0], BUILD[:, 1:])(np.clip(own, .70, 1.30)); kx = B[:, 0] / H[:, 0]; kz = (B[:, 1] - B[:, 2]) / (H[:, 1] - H[:, 2]); mz = (H[:, 1] + H[:, 2]) / 2; cz = (B[:, 1] + B[:, 2]) / 2
    top = own > 1.27; low = own < .74; keep = ~top & ~low; yy = np.r_[Y[keep], y1, y1 + .07, 2.]; ext = lambda v, a, b, c: (lambda q: (lambda t: np.interp(t, yy, np.r_[v[keep], a, b, c]))(np.clip(q, Y[keep][0], 1.99)))
    sm = lambda g: (lambda q: sum(g(q + d) for d in np.linspace(-.03, .03, 7)) / 7); return dict(wide=sm(ext(kx, C['shoulder'][0] / S[0], .84, .84)), deep=sm(ext(kz, .96, .86, .86)), mz=sm(ext(mz, .015, .03, .03)), cz=sm(ext(cz, -.016, -.012, 0.)), arm=lambda t: .93 - .01 * smooth(t / C['upper']), leg=lambda t: Pch([-.2, 0, .07, .15, .24, .33, .8], [1.03, 1.02, .985, .955, .99, 1.03, 1.03])(np.clip(t * .345 / C['thigh'], -.2, .8)))
def heights(C, P, S): return Pch([0, .70, P[1], S[1], 1.45, 1.8], [C['hip'][1] - P[1], C['hip'][1] - (P[1] - .70) * 1.02, C['hip'][1], C['shoulder'][1], 1.424 + C['rise'], 1.77 + C['rise']])
def squared(m, P, C):
    """his shoulders: the outline from neck to arm brought to SHOULDERS, everything within it along with it in proportion, measured from the middle of the shoulder; his own neck and head stay as they are"""
    low = P[:, 1].min(); line, mx = outline(C); mid = V3(mx, 1.29 + C['rise'] + low, 0); P = P.copy(); t = line + [0, C['rise'] + low] - mid[:2]; ta, tr = np.arctan2(t[:, 1], t[:, 0]), np.hypot(*t.T); o = np.argsort(ta); want = Pch(ta[o], tr[o]); F = m['F'][np.isin(m['tag'], ['body', 'join', 'arm'])]; E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0); bins = np.radians(np.arange(-20, 113, 4.))
    off = smooth(cKDTree(P[np.unique(m['F'][m['tag'] == 'head'])]).query(P)[0] / .035)
    for _ in range(3):
        for q in (1, -1):
            D = np.concatenate([P[E[:, 0]], P[E[:, 1]], (P[E[:, 0]] + P[E[:, 1]]) / 2])[:, :2] * [q, 1]; ok = D[:, 0] > .064; D = D - mid[:2]; A, r = np.arctan2(D[:, 1], D[:, 0]), np.hypot(*D.T); ok &= r < .18; k = np.digitize(A[ok], bins) - 1; now = np.array([r[ok][k == i].max() for i in range(len(bins) - 1)]); c = (bins[1:] + bins[:-1]) / 2; s = want(np.clip(c, ta.min(), ta.max())) / now - 1; s = np.convolve(np.pad(s, 2, 'edge'), [.1, .2, .4, .2, .1], 'valid')
            D = P[:, :2] * [q, 1] - mid[:2]; A, r = np.arctan2(D[:, 1], D[:, 0]), np.hypot(*D.T); g = np.interp(A, c, s) * smooth((A + 1.15) / 1.05) * (1 - smooth((A - 1.98) / .28)) * off * (1 - smooth((r - .17) / .04)) * (P[:, 0] * q > 0) * (1 - smooth((P[:, 2] - .01) / .04) * smooth((P[:, 1] - low - C['rise'] - 1.40) / .04)); P[:, :2] += g[:, None] * D * [q, 1]
    xs = np.arange(.066, .131, .008); F = m['F'][np.isin(m['tag'], ['body', 'join'])]      # (and the slope from the side of the neck into it: lifted straight up, then eased)
    d = np.mean([[np.interp(x, *line.T) + C['rise'] + low - section(P, F, V3(q * x, 0, 0), V3(1, 0, 0))[:, 1].max() for x in xs] for q in (1, -1)], 0); d = np.convolve(np.pad(d, 1, 'edge'), [.25, .5, .25], 'valid'); a, y = np.abs(P[:, 0]), P[:, 1] - low - C['rise']
    P[:, 1] += np.interp(a, np.r_[.045, xs, .155], np.r_[0, d, 0]) * smooth((y - 1.28) / .12) * off * (1 - smooth((P[:, 2] + .02) / .06)); hd = np.zeros(len(P), bool); hd[np.unique(m['F'][m['tag'] == 'head'])] = 1; w = (.5 * smooth((y - 1.36) / .03) * (1 - smooth((y - 1.49) / .03)) * (1 - smooth((a - .11) / .05)) * ~hd)[:, None]; L = lap(len(P), m['F'])
    for _ in range(5): P += w * (smooth((.02 - P[:, 2:3]) / .04)) * (L @ P)
    return P
# What the big shape leaves too soft to see, drawn on it: lines along the skin (across, up; his left, the right the same), how far out (mm, minus: in) and how wide (mm).
FRONT = [([(.016, 1.371), (.06, 1.379), (.105, 1.390), (.135, 1.391)], 8.5, 7.5), ([(.040, 1.400), (.07, 1.407), (.100, 1.412)], -7.5, 10), ([(.075, 1.358), (.13, 1.364), (.165, 1.338), (.172, 1.29)], -2.6, 15), ([(0, 1.386), (0, 1.380)], -6.5, 11), ([(.012, 1.385), (.028, 1.425), (.046, 1.478)], 4.0, 9),
    ([(0, 1.35), (0, 1.25), (0, 1.19)], -.8, 11), ([(.02, 1.200), (.06, 1.186), (.105, 1.194), (.145, 1.225)], -3.0, 11), ([(.05, 1.222), (.10, 1.224)], 2.2, 18), ([(.018, 1.160), (.045, 1.120), (.085, 1.078), (.125, 1.045)], 1.1, 14), ([(.03, 1.105), (.075, 1.050), (.11, 1.02)], -.8, 15),
    ([(0, 1.155), (0, 1.06), (0, .965)], -.6, 10), ([(.066, 1.06), (.070, .99), (.060, .92)], -1.0, 14), ([(0, .961), (0, .949)], -3.8, 6.5), ([(.030, .945), (.032, .99)], 1.5, 18), ([(.150, 1.16), (.158, 1.10)], 1.6, 12), ([(.135, .925), (.10, .895)], -2.0, 13)]
BACK = [([(0, 1.38), (0, 1.25), (0, 1.05), (0, .92)], -2.6, 12), ([(.034, 1.22), (.037, 1.08), (.033, .95)], 2.8, 15), ([(.066, 1.325), (.070, 1.26), (.090, 1.200)], 3.2, 14), ([(.046, 1.30), (.052, 1.24), (.068, 1.18)], -1.5, 15), ([(.070, 1.338), (.11, 1.354), (.165, 1.376)], 2.8, 13), ([(.09, 1.305), (.13, 1.320)], -1.8, 15), ([(.10, 1.19), (.135, 1.225)], -2.0, 15), ([(.045, .925), (.045, .915)], -2.5, 11)]
def denser(m, on, longest):
    """more points where `on` (by point) and an edge is longer than that, set on the curve of the skin between its two ends; nothing opened"""
    for _ in range(4):
        P, F = m['P'], m['F']; N = facing(m, P); D = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); E, inv, ct = np.unique(D, axis=0, return_inverse=True, return_counts=True); inv = inv.ravel(); body = np.zeros(len(E), int); np.add.at(body, inv, np.tile(m['tag'] == 'body', 3)); d = P[E[:, 1]] - P[E[:, 0]]; cut = (ct == 2) & (body == 2) & on[E].all(1) & (np.linalg.norm(d, axis=1) > longest)
        if not cut.any(): break
        n = len(P); at = np.full(len(E), -1); at[cut] = n + np.arange(cut.sum()); e = E[cut]; d = d[cut]; n0, n1 = N[e[:, 0]], N[e[:, 1]]; mid = P[e].mean(1) + ((d * n1).sum(1)[:, None] * n1 - (d * n0).sum(1)[:, None] * n0) / 8; k = len(F); c = at[inv].reshape(3, k).T; out, src, bc = [], [], []; I3 = np.eye(3); H = np.array([(I3[0] + I3[1]) / 2, (I3[1] + I3[2]) / 2, (I3[2] + I3[0]) / 2])      # (each face cut by how many of its edges are)
        cnt = (c >= 0).sum(1); f0 = cnt == 0; out.append(F[f0]); src.append(np.where(f0)[0]); bc.append(np.tile(I3, (f0.sum(), 1, 1)))
        def give(ix, tri, b): out.append(np.stack(tri, 1)); src.append(ix); bc.append(np.tile(np.array(b), (len(ix), 1, 1)))
        for r in range(3):
            a, b, z = r, (r + 1) % 3, (r + 2) % 3; ix = np.where((cnt == 1) & (c[:, a] >= 0))[0]; f, g = F[ix], c[ix]; give(ix, [f[:, a], g[:, a], f[:, z]], [I3[a], H[a], I3[z]]); give(ix, [g[:, a], f[:, b], f[:, z]], [H[a], I3[b], I3[z]])
            ix = np.where((cnt == 2) & (c[:, z] < 0))[0]; f, g = F[ix], c[ix]; give(ix, [g[:, a], f[:, b], g[:, b]], [H[a], I3[b], H[b]]); give(ix, [f[:, a], g[:, a], g[:, b]], [I3[a], H[a], H[b]]); give(ix, [f[:, a], g[:, b], f[:, z]], [I3[a], H[b], I3[z]])
        ix = np.where(cnt == 3)[0]; f, g = F[ix], c[ix]; [give(ix, [f[:, r], g[:, r], g[:, (r + 2) % 3]], [I3[r], H[r], H[(r + 2) % 3]]) for r in range(3)]; give(ix, [g[:, 0], g[:, 1], g[:, 2]], list(H))
        s = np.concatenate(src); b = np.concatenate(bc); m = dict(m, P=np.r_[P, mid], F=np.concatenate(out), uv=np.einsum('nij,njk->nik', b, m['uv'][s]), col=np.einsum('nij,njk->nik', b, m['col'][s]), W=np.r_[m['W'], m['W'][e].mean(1)], tag=m['tag'][s]); on = np.r_[on, np.ones(len(mid), bool)]
    return m
def plain(m, P, C):
    """a plain chest: on each side the small round of skin where the shape's points crowd together is drawn again from what's round it; then the ripples (not the forms) taken out of the new skin"""
    P = P.copy(); y = P[:, 1] - P[:, 1].min() - C['shoulder'][1] + 1.35; F = m['F']; E = skin.edge_count(F)[0]; l = np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1); n = np.bincount(E.ravel(), minlength=len(P)); fine = np.bincount(E.ravel(), np.repeat(l, 2), len(P)) / np.maximum(n, 1)
    for q in (1, -1):
        on = np.where((P[:, 0] * q > .05) & (P[:, 0] * q < .14) & (y > 1.15) & (y < 1.27) & (P[:, 2] > .05))[0]; c = np.median(P[on[np.argsort(fine[on])[:24]]], 0); dd = np.linalg.norm(P - c, axis=1); near = dd < .10; f2 = F[near[F].all(1)]; idx, inv = np.unique(f2, return_inverse=True); fx = np.where(dd[idx] > PLAIN)[0]; tri = inv.reshape(-1, 3); P[idx] = spread(len(idx), tri, None, fx, P[idx][fx], 2)
        nn = unit(facing(m, P)[(dd > .03) & (dd < .06) & (P[:, 2] > .04)].mean(0)); u = unit(np.cross([0, 1, 0], nn)); v = np.cross(nn, u); r = P[idx] - c; h = np.c_[r @ u, r @ v] / .05; fit_ = (dd[idx] > PLAIN) & (dd[idx] < PLAIN + .028); poly = np.stack([h[:, 0] ** i * h[:, 1] ** j for i in range(5) for j in range(5 - i)], 1); k = np.linalg.lstsq(poly[fit_], (r @ nn)[fit_], rcond=None)[0]; t = 1 - smooth((np.linalg.norm(h, axis=1) * .05 - PLAIN * .75) / (PLAIN * .45)); P[idx] += (t * (poly @ k - r @ nn))[:, None] * nn      # (one smooth curve through what's round it: no crease however the points lie)
    isb = np.zeros(len(P), bool); isb[np.unique(F[m['tag'] == 'body'])] = 1; isb[np.unique(F[~np.isin(m['tag'], ['body', 'join'])])] = 0; w = (isb * (y > .93))[:, None]; L = lap(len(P), F)
    for _ in range(16): P = P + .5 * w * (L @ P); P = P - .52 * w * (L @ P)
    w = w * (smooth((y - 1.22) / .06) * (1 - smooth((y - 1.44) / .03)) * smooth((-P[:, 2] - .02) / .05))[:, None]
    for _ in range(40): P = P + .5 * w * (L @ P)
    return P
SLIM = .86
def drawn(m, P, C, k=1.):
    """FRONT and BACK pressed into the skin as he stands (heights by his own: the lines from his hips to his shoulders)"""
    N = facing(m, P); low = P[:, 1].min(); y = P[:, 1] - low; hy, sy = C['hip'][1], C['shoulder'][1]; y = np.where(y > sy, 1.35 + y - sy, .80 + (y - hy) * (1.35 - .80) / (sy - hy)); q = np.c_[np.abs(P[:, 0]) / SLIM, y]; d = np.zeros(len(P))
    for L_, sd in ((FRONT, 1), (BACK, -1)):
        f = smooth((N[:, 2] * sd - .02) / .35)
        for line, h, w in L_:
            l = np.array(line); a, e = l[:-1], l[1:] - l[:-1]; t = np.clip(((q[:, None] - a) * e).sum(2) / (e * e).sum(1), 0, 1); r = np.linalg.norm(q[:, None] - a - t[..., None] * e, axis=2).min(1); d += f * h / 1000 * np.exp(-.5 * (r / (w / 1000)) ** 2)
    on = np.zeros(len(P), bool); on[np.unique(m['F'][np.isin(m['tag'], ['body', 'join', 'head'])])] = 1; arm = m['W'][:, [i for i, b in enumerate(C['BN']) if b.startswith(('forearm', 'hand'))]].sum(1) if 'BN' in C else 0; return P + (k * d * on * (y < 1.50) * (1 - smooth((y - 1.45) / .05)))[:, None] * N
def along_skin(P, F, start):
    """how far each point is from the start points, going along the skin"""
    from scipy.sparse.csgraph import dijkstra
    E = skin.edge_count(F)[0]; g = coo_matrix((np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1), (E[:, 0], E[:, 1])), shape=(len(P),) * 2); return np.minimum(dijkstra(g, directed=False, indices=start, min_only=True), 9.)
PLAINGREY = V3(.60, .575, .555)
def shade(m, P, pic, rays=72, far=.22):
    """the new skin's colour from its own shape: darker and redder where it folds away from the light, a touch lighter on what stands out, a warmer tone at the chest, shoulders and elbows, and never quite even"""
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    N = facing(m, P); new = np.isin(m['tag'], ['body', 'join']); u = np.unique(m['F'][new]); T_ = BVHTree.FromPolygons(P.tolist(), m['F'].tolist()); rnd = np.random.default_rng(3); g = rnd.normal(size=(rays, 3)); g /= np.linalg.norm(g, axis=1)[:, None]; ao = np.ones(len(P))
    for i in u:
        d = g + N[i] * 1.02; d /= np.linalg.norm(d, axis=1)[:, None]; o = Vector((P[i] + N[i] * .0025).tolist()); s_ = 0.
        for v in d: h = T_.ray_cast(o, Vector(v.tolist()), far); s_ += 1. if h[0] is None else (h[3] / far) ** .7
        ao[i] = s_ / rays
    L = lap(len(P), m['F'])
    for _ in range(2): ao += .5 * (L @ ao)
    s1 = P.copy()
    for _ in range(7): s1 = s1 + .6 * (L @ s1)
    cv = ((P - s1) * N).sum(1) * 1000; [cv.__iadd__(.5 * (L @ cv)) for _ in range(2)]; cv = np.clip(cv, -1.4, 1.0)
    low = P[:, 1].min(); q = np.c_[np.abs(P[:, 0]) / .88, P[:, 1] - low, P[:, 2]]; warm = np.zeros(len(P))
    for c, r, k in (((0, 1.385, .05), .065, .7), ((.07, 1.30, .10), .07, .35), ((.215, 1.38, -.01), .055, .75), ((.245, 1.15, -.05), .035, .8), ((.05, 1.43, -.06), .06, .45), ((.085, 1.20, .12), .035, .35), ((0, .955, .12), .02, .5), ((.10, .62, .08), .06, .25)): warm += k * np.exp(-.5 * (((q - c) ** 2).sum(1) / r ** 2))
    n = np.zeros(len(P)); ph = rnd.uniform(0, 6.28, (14, 1)); kk = rnd.normal(size=(14, 3)); kk = kk / np.linalg.norm(kk, axis=1)[:, None] * rnd.uniform(60, 190, (14, 1))
    for i in range(14): n += np.sin(P @ kk[i] + ph[i])
    n /= 3.; other = np.unique(m['F'][~new]); D_ = along_skin(P, m['F'][new], np.intersect1d(np.unique(m['F'][new]), other)); fade = smooth(D_ / .05); a = 1 - .62 * (1 - ao); c = np.stack([a ** .75, a ** 1.10, a ** 1.18], 1) * (1 + .05 * cv)[:, None] * (1 + warm[:, None] * [.05, -.075, -.085]) * (1 + .012 * n[:, None] * [.6, 1.2, 1.3]) * 1.03
    sk = np.isin(m['tag'], ['body', 'join']); m = dict(m, col=m['col'].copy()); mul = 1 + fade[:, None] * (c - 1); m['col'][sk] *= mul[m['F'][sk]]
    g = PLAINGREY * ((1 - .85 * (1 - ao)) * (1 + .12 * cv))[:, None]; t = smooth((D_ - .002) / .115)[:, None]; m['grey'] = m['col'].copy(); f = m['F'][sk]; m['grey'][sk] = m['col'][sk] * (1 - t[f]) + g[f] * t[f]; return m      # (for the pictures: plain grey where clothes always cover him)
def build(C, r, BN, M, pic, log=print):
    """C: the joints. Returns the mesh (bound), the joints it's bound to"""
    a = V3(np.sin(np.radians(OUT)), -np.cos(np.radians(OUT)), 0); F = tris(M[1]); wa0 = sum(group(M[3], ARM + FORE, sd) for sd in ('.L', '.R')); Pb, wa = fit(M, C, widths(C, M, wa0)); n = len(Pb); W = mhweights(M[3], BN, n)
    b = mesh(Pb, F, W=W, tag='body'); b = take(b, np.ones(len(F), bool)); u = np.unique(F); b['aux'] = None; wa = wa[u]; info = {}
    parts = {k: dict(v) for k, v in r.items()}; el = C['shoulder'] + a * C['upper']; R = turn(V3(1, 0, 0), a); mids, maps = {}, {}
    h = parts['head']; h['P'] = h['P'] * C['hand_head'] if C.get('hand_head') else h['P'] + V3(-SCAN['neck'][0], C['rise'], 0); nk = V3(0, SCAN['neck'][1] + C['rise'], SCAN['neck'][2]); nd = V3(0, np.cos(np.radians(NECK_TILT)), np.sin(np.radians(NECK_TILT)))
    parts['head'] = even(h, pic, 1 - smooth(((h['P'] - nk) @ nd - .012) / .045), 60, .8)
    h = parts['head']; sc = V3(.062, 1.498, -.018) + [-SCAN['neck'][0], C['rise'], 0]; dd = np.linalg.norm(h['P'] - sc, axis=1); h, _ = fill(h, pic.white, colours(h, pic)) if False else (h, 0); parts['head'] = h
    joins = [('head', nk, nd, lambda P: (P[:, 1] > C['shoulder'][1] + .03) & (np.abs(P[:, 0]) < .125), .085)]
    for sd, q in (('l', 1), ('r', -1)):
        m = V3(q, 1, 1); s = parts['arm_' + sd]; kf, kh = C['fore'] / .213, C.get('handk', 1.); to = (lambda m: lambda Q: along(np.atleast_2d(Q) * m - SCAN['elbow'], kf, kh)[0] @ R.T + el)(m); maps[sd] = to; ax = along(s['P'] * m - SCAN['elbow'], kf, kh)[1]
        s['P'] = to(s['P']) * m; parts['arm_' + sd] = even(relax(s, 6), pic, np.ones(len(ax)), 160, .95, 1 - smooth((ax / kf - .03) / .05)); s = parts['arm_' + sd]
        far = smooth((ax - .10 * kf) / (.09 * kf)); W2 = np.zeros_like(s['W']); at = {k: i for i, k in enumerate(BN)}; hw = s['W'][:, [i for i, k in enumerate(BN) if k.startswith(('hand', 'thumb', 'index', 'middle', 'ring', 'little'))]].sum(1); W2 = s['W'].copy()
        for k in ('forearm_' + sd, 'upperarm_' + sd, 'forearm_twist_' + sd): W2[:, at[k]] = 0
        W2[:, at['forearm_' + sd]] = (1 - hw) * (1 - far); W2[:, at['forearm_twist_' + sd]] = (1 - hw) * far; s['W'] = W2
        o = (el + a * ((CUT_ARM - .37) * kf)) * m; joins.append(('arm_' + sd, o, a * m, (lambda q: lambda P: (P[:, 0] * q > C['shoulder'][0] + .03) & (((P * [q, 1, 1] - C['shoulder']) @ a) > .06))(q), .115))
        s = parts['leg_' + sd]; g = parts['sock_' + sd]; ye = .19; k = (C['knee_y'] - C['ankle'][1]) / (.455 - .10); lift = C['ankle'][1] - .10
        s['P'] = s['P'] * [1, 1, 1]; yy = s['P'][:, 1]; s['P'][:, 1] = .10 + lift + (yy - .10) * k if k != 1 or lift else yy
        for z in (g,): z['P'] = z['P'].copy(); z['P'][:, 1] = .10 + lift + (z['P'][:, 1] - .10) * np.where(z['P'][:, 1] > .10, k, 1)
        s = relax(s, 30, smooth((s['P'][:, 1] - .22 - lift) / .06)); parts['leg_' + sd] = even(s, pic, np.ones(len(yy)), 160, .85, smooth((yy - .44) / .05)); o = V3(q * .108, .10 + lift + (CUT_LEG - .10) * k, 0)
        joins.append(('leg_' + sd, o, V3(0, -1, 0), (lambda q, o: lambda P: (P[:, 0] * q > 0) & (P[:, 1] < o[1] + .16) & (P[:, 0] * q < .24))(q, o), .10))
    white = pic.white; colB = None
    for name, o, d, mk, reach in joins:
        b0 = dict(b); mask = mk(b['P']); b, s, i = attach(b0, parts[name], o, d, mask, white, None, None, reach); info[name] = i; nb = len(b['P']); lo = [l for l in ringloop(s) if np.abs((s['P'][l] - o) @ d).max() < 1e-6]; lb = max(lo, key=len); la = max([l for l in ringloop(b) if np.abs((b['P'][l] - o) @ d + .004).max() < 1e-6], key=len)
        mids[name] = (o, d); cs = colours(s, pic); m = join([b, s]); col = np.r_[np.tile(TONE, (nb, 1)), cs]; m = zip_rings(m, la, lb + nb, o, d, white, col)
        near = np.zeros(len(m['P'])); t = np.abs((m['P'] - o) @ d); reachable = np.r_[mk(b['P']), np.ones(len(s['P']), bool)] & (np.linalg.norm(m['P'] - o, axis=1) < .16); w = np.where(reachable, np.clip(1 - t / .014, 0, 1), 0); L = lap(len(w), m['F'])
        for _ in range(6): m['P'] = m['P'] + (.5 * w)[:, None] * (L @ m['P'])
        w = np.where(reachable, np.clip(1 - t / .04, 0, 1), 0)
        for _ in range(12): m['W'] = m['W'] + (.6 * w)[:, None] * (L @ m['W'])
        b = m; log(name, 'moved %.1f mm' % (i['moved'] * 1000), 'girth his %.1f, the shape before %.1f cm' % tuple(100 * x for x in i['girth']))
    # (the new skin's colour: his own at each join, his one tone a hand's width away)
    new = np.isin(b['tag'], ['body', 'join']); isb = b['tag'] == 'body'; nb = np.unique(b['F'][isb]); c = colours(b, pic); jn = np.unique(b['F'][b['tag'] == 'join']); ring = np.setdiff1d(jn, nb); E = skin.edge_count(b['F'])[0]
    from scipy.sparse.csgraph import dijkstra
    g = coo_matrix((np.linalg.norm(b['P'][E[:, 0]] - b['P'][E[:, 1]], axis=1), (E[:, 0], E[:, 1])), shape=(len(b['P']),) * 2); dist = dijkstra(g, directed=False, indices=ring, min_only=True); far = np.intersect1d(nb, np.where(dist > .11)[0]); fc = b['F'][new]; idx, inv = np.unique(fc, return_inverse=True); fx = np.r_[ring, far]; k = np.searchsorted(idx, fx)
    for _ in range(3): pass
    X = spread(len(idx), inv.reshape(-1, 3), b['P'][idx], k, np.r_[c[ring], np.tile(TONE, (len(far), 1))], 1); c[idx] = X; b['uv'][new] = white; b['col'][new] = c[b['F'][new]]
    return b, dict(maps=maps, joins=mids, info=info, elbow=el, arm=a, dist=dist, nk=nk, nd=nd, colour=c), parts

# ---- the seat and front, plain as a shop dummy's
PLAIN, GRAIN = .034, .0104
def dummy(b, C, I):
    """from the waist to the thighs: drawn taut over the hollows, as fitted cloth would lie, and nothing else; the same closed skin straight on, no edge and no step"""
    P = b['P'].copy(); F = b['F']; hy = C['hip'][1]; arm = b['W'][:, I['armcols']].sum(1); isb = np.zeros(len(P), bool); isb[np.unique(F[b['tag'] == 'body'])] = 1; f = np.where((arm > .3) | ~isb, -1., np.minimum(hy + .10 - P[:, 1], P[:, 1] - (hy - C['thigh'] * .55))); vs = np.where(f > 0)[0]; keep = np.isin(F, vs).any(1); use = np.unique(F[keep]); sub = np.searchsorted(use, F[keep]); L = lap(len(use), sub); free = smooth(f[use] / .045); p = P[use].copy(); N0 = skin.normals(p, sub); p0 = p.copy(); back = smooth((-p[:, 2] - .01) / .05); w = free * (.006 + .994 * (1 - smooth((np.abs(p[:, 0]) - (.03 + .035 * back)) / (.05 + .03 * back))))
    for i in range(260): p = p + (.5 * w)[:, None] * (L @ p); o = ((p - p0) * N0).sum(1); p = p - np.minimum(o, 0)[:, None] * N0      # (it may only move outwards)
    for i in range(25): p = p + (.5 * free)[:, None] * (L @ p); p = p - (.52 * free)[:, None] * (L @ p)
    y = p[:, 1] - hy; at = np.arange(-.12, .14, .02); e = np.array([np.median(p[(np.abs(np.abs(p[:, 0]) - .052) < .012) & (np.abs(y - t) < .016) & (p[:, 2] < -.02), 2]) for t in at]); a = np.abs(p[:, 0]); w = smooth((.060 - a) / .035) * smooth((y + .115) / .05) * (1 - smooth((y - .05) / .06)) * (p[:, 2] < -.01); p[:, 2] += .85 * w * np.minimum(np.interp(y, at, e) + .001 - p[:, 2], 0)      # (the seat bridged across the middle)
    w = (free * smooth((y + .16) / .05) * (1 - smooth((y - .03) / .06)))[:, None]
    for i in range(30): p = p + .5 * w * (L @ p)
    P[use] = p; return dict(b, P=P)
def finish(b, parts, C, I, pic):
    """the legs joined to the socks, every hole closed"""
    out = [b]; lift = C['ankle'][1] - .10; white = pic.white; m = b
    for sd, q in (('l', 1), ('r', -1)):
        ye = .10 + lift + .102 * (C['knee_y'] - C['ankle'][1]) / .355; leg = (m['tag'] == 'leg') ; at = np.zeros(len(m['P']), bool); at[np.unique(m['F'][leg])] = 1; f = np.where(at & (m['P'][:, 0] * q > 0), m['P'][:, 1] - ye, 1.); m = keep_side(m, f); sk = relax(parts['sock_' + sd], 14); top = max(ringloop(sk), key=lambda l: sk['P'][l][:, 1].mean() + .001 * len(l)); la = max([l for l in ringloop(m) if np.abs(m['P'][l][:, 1] - ye).max() < 1e-6 and (m['P'][l][:, 0] * q > 0).all()], key=len)
        n = len(m['P']); j = join([m, sk]); c = np.r_[colours(m, pic), colours(sk, pic)]; c[la] = np.median(c[top + n], 0); m = zip_rings(j, la, top + n, np.r_[j['P'][la].mean(0)], V3(0, 1, 0), white, c); m['tag'][m['tag'] == 'join'] = np.where(np.arange((m['tag'] == 'join').sum()) >= 0, 'join', '')
    m = join([m] + [dict(parts['shoe_' + sd], P=parts['shoe_' + sd]['P'] + [0, 0, 0]) for sd in 'lr']); m, _ = fill(m, white, colours(m, pic)); return m

# ---- standing
def joints(C, I, digits):
    J = {}; PA = {}; hy, sy = C['hip'][1], C['shoulder'][1]; k = (sy - hy)
    for n, p, par in (('hips', V3(0, hy, .0), None), ('spine_01', V3(0, hy + .24 * k, .0), 'hips'), ('spine_02', V3(0, hy + .48 * k, .0), 'spine_01'), ('chest', V3(0, hy + .72 * k, -.012), 'spine_02'), ('neck', V3(0, sy + .055, -.028), 'chest'), ('head', V3(0, sy + .125, .0), 'neck')): J[n] = p; PA[n] = par
    for sd, q in (('l', 1), ('r', -1)):
        m = V3(q, 1, 1); el, a = I['elbow'], I['arm']; wr = I['maps'][sd](SCAN['wrist'] * m)[0]; hip, kn, an = C['hip'], V3(C['knee_x'], C['knee_y'], -.004), C['ankle']; d = digits['lArm' + sd.upper()]
        for n, p, par in (('clavicle', V3(.022, sy + .030, .012), 'chest'), ('upperarm_twist', C['shoulder'], 'clavicle'), ('upperarm', C['shoulder'], 'clavicle'), ('forearm', el, 'upperarm'), ('forearm_twist', el, 'forearm'), ('hand', wr, 'forearm'), ('thigh_twist', hip, 'hips'), ('thigh', hip, 'hips'), ('shin', kn, 'thigh'), ('foot', an, 'shin'), ('toe', V3(an[0] + .024, an[1] - .065, an[2] + .137), 'foot')): J[f'{n}_{sd}'] = p * m; PA[f'{n}_{sd}'] = par if par in ('chest', 'hips') else f'{par}_{sd}'
        for dn in ('thumb', 'index', 'middle', 'ring', 'little'):
            D = d['thumb'] if dn == 'thumb' else d['fingers'][dn]; pr = f'hand_{sd}'
            for i, kk in enumerate(('cmc', 'mcp', 'ip') if dn == 'thumb' else ('mcp', 'pip', 'dip')): n = f'{dn}_0{i + 1}_{sd}'; J[n] = I['maps'][sd](np.array(D[kk]))[0] * m; PA[n] = pr; J[f'{dn}_j{i + 1}_{sd}'] = J[n]; PA[f'{dn}_j{i + 1}_{sd}'] = pr; pr = n
    return J, PA
SPREAD, CLAV = -1., 1.
def stand(J, PA, C, I, digits, out=7., bend=15.):
    """each bone's turn, about its own joint: arms by his sides, elbows a little bent, palms to his thighs, fingers easy, feet under his hips"""
    Q = {}; RA = turn(V3(1, 0, 0), I['arm'])
    for sd, q in (('l', 1), ('r', -1)):
        mirror = lambda R: np.diag([q, 1., 1.]) @ R @ np.diag([q, 1., 1.]); Z = lambda d: rot([0, 0, 1], d); Q['clavicle_' + sd] = mirror(Z(-CLAV)); hang = Z(-(OUT - out)); down = hang @ I['arm']
        Q['upperarm_' + sd] = Q['upperarm_twist_' + sd] = mirror(rot([1, 0, 0], 3) @ Z(-(OUT - out - CLAV))); tw = rot(I['arm'], -12.)      # (the arm turned a little inwards: the palm faces the thigh, a touch back)
        bendax = V3(1, 0, 0) @ Z(-(OUT - out)); Q['forearm_' + sd] = mirror(rot(bendax, -bend)); Q['forearm_twist_' + sd] = mirror(rot(I['arm'], -6.)); Q['hand_' + sd] = mirror(rot(I['arm'], -12.) @ rot(bendax, 3.)); m = np.diag([q, 1., 1.])
        for dn, t in (('index', (16, 22, 10)), ('middle', (21, 26, 12)), ('ring', (25, 29, 13)), ('little', (27, 30, 14)), ('thumb', (8, 14, 16))):
            D = digits['lArm' + sd.upper()]; D = D['thumb'] if dn == 'thumb' else D['fingers'][dn]; ax = RA @ (np.array(D['fx'])) * 1.
            ax = np.array(D['fx']); ax = (RA @ ax) if q > 0 else np.diag([-1., 1, 1]) @ (RA @ (np.diag([-1., 1, 1]) @ ax))
            pn = (RA @ np.array(digits['lArmL']['frame']['palm'])) * [q, 1, 1]; spread_ = rot(pn, q * {'index': 4, 'middle': 1, 'ring': -4, 'little': -9, 'thumb': 31}[dn] * SPREAD)
            for i, g in enumerate(t): Q[f'{dn}_0{i + 1}_{sd}'] = (spread_ if i == 0 else np.eye(3)) @ rot(ax, g); Q[f'{dn}_j{i + 1}_{sd}'] = (rot(pn, q * {'index': 4, 'middle': 1, 'ring': -4, 'little': -9, 'thumb': 31}[dn] * SPREAD / 2) if i == 0 else np.eye(3)) @ rot(ax, g / 2)
        inw = C.get('feet', 2.2); Q['thigh_' + sd] = Q['thigh_twist_' + sd] = mirror(Z(-inw)); Q['foot_' + sd] = mirror(Z(inw))
    M = {}; done = lambda n: M[n] if n in M else M.setdefault(n, (done(PA[n]) if PA[n] else np.eye(4)) @ about(J[n], Q.get(n, np.eye(3)))); return {n: done(n) for n in J}
def about(p, R): M = np.eye(4); M[:3, :3] = R; M[:3, 3] = p - R @ p; return M
def posed(m, BN, M, dq=False):
    A_ = np.array([M.get(b, M['head']) for b in BN]); H = np.c_[m['P'], np.ones(len(m['P']))]; return np.einsum('vb,bij,vj->vi', m['W'], A_, H)[:, :3]

def facing(m, P):
    """each point's direction from the skin round it (not from the lids over old holes)"""
    k = m['tag'] != 'fill'; N = skin.normals(P, m['F'][k]); z = np.linalg.norm(N, axis=1) < .5; N[z] = skin.normals(P, m['F'])[z]; return N
def heal(m, pic, at, r):
    """a scratch in the scan smoothed away: its bumps, and its colour (the colour round it)"""
    d = np.linalg.norm(m['P'] - at, axis=1); w = 1 - smooth((d - .5 * r) / (.5 * r)); L = lap(len(d), m['F']); c = colours(m, pic); on = w > 0
    for _ in range(60): m['P'] = m['P'] + (.6 * w)[:, None] * (L @ m['P'])
    ring = on & (d > .8 * r); k = np.where(on & ~ring)[0]; g = c.copy(); g[k] = c[ring].mean(0)
    for _ in range(300): g[k] = (g + .6 * (L @ g))[k]
    f = (w[m['F']] > .35).all(1); m['uv'][f] = pic.white; m['col'][f] = g[m['F'][f]]; return m

def ease(m, P, BN, n=6):
    """the shoulders as he stands: what turning the arm down bunches up over the joint and in the armpit, eased out along the skin (then carried back to how he's bound, so the bones give exactly this)"""
    at = {b: i for i, b in enumerate(BN)}; W = m['W']; w = np.zeros(len(P))
    for sd in 'lr': arm = W[:, at['upperarm_' + sd]] + W[:, at['upperarm_twist_' + sd]] + W[:, at['forearm_' + sd]] + W[:, at['forearm_twist_' + sd]] + W[:, [at[k] for k in BN if k.endswith('_' + sd) and k.startswith(('hand', 'thumb', 'index', 'middle', 'ring', 'little'))]].sum(1); w = np.maximum(w, 4 * arm * (1 - arm))
    w = smooth(w * 1.6); L = lap(len(P), m['F']); Q = P.copy()
    for _ in range(n): Q += (.6 * w)[:, None] * (L @ Q)
    return Q
def unpose(m, BN, M, Q):
    A_ = np.einsum('vb,bij->vij', m['W'], np.array([M.get(b, M['head']) for b in BN])); return np.linalg.solve(A_[:, :3, :3], (Q - A_[:, :3, 3])[..., None])[..., 0]

def own(across=.44): return dict(name='A', rise=0., across=across, shoulder=V3(across / 2 - .0525, 1.350, -.010), upper=.193, fore=.213, hip=V3(.092, .800, .000), knee_x=.112, knee_y=.455, thigh=.345, ankle=V3(.133, .100, -.036))      # (his own lengths: the owner's choice)
OWN = own()
def whole(C, src, log=print):
    """his body to one set of lengths: everything about it, bound and standing. src: what sources() read"""
    r, BN, M, pic, dg = src; r = {k: dict(v, P=v['P'].copy(), uv=v['uv'].copy(), col=v['col'].copy(), W=v['W'].copy()) for k, v in r.items()}; b, I, parts = build(C, r, BN, M, pic, log); I['armcols'] = [i for i, k in enumerate(BN) if k.startswith(('upperarm', 'forearm', 'hand', 'thumb', 'index', 'middle', 'ring', 'little'))]
    b = finish(dummy(b, C, I), parts, C, I, pic); b = heal(b, pic, V3(.0505, 1.498 + C['rise'], -.018), .016); y = b['P'][:, 1]; b = denser(b, y > .2, GRAIN); J, PA = joints(C, I, dg); T = stand(J, PA, C, I, dg, 8.); Q = ease(b, posed(b, BN, T), BN); Q = drawn(b, plain(b, squared(b, Q, C), C), C); b = shade(b, Q, pic); b['P'] = unpose(b, BN, T, Q); return dict(m=b, Q=Q, J=J, PA=PA, T=T, I=I, C=C)
def sources(X, mhfolder):
    r, BN, s, m = scan(X + '/skin.json'); pic = Pic(X + '/orig_1.jpg', X + '/orig_0.jpg', s['uv'], s['F']); return r, BN, mh(mhfolder), pic, json.load(open(X + '/skin.json'))['digits']
