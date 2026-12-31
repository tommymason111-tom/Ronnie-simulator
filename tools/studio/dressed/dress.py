# TOMMY'S OWN CLOTHES ON HIS NEW BODY: python3 dress.py <body.glb> <work folder>
# The original model's overshirt, T-shirt and shorts (assets/tommy.glb), the same cloth and the same picture. A tailor's way: the original is wider than he is, so a strip is
# taken out of the overshirt down each side and under each sleeve (where his arms hang) and closed up; what's in front and behind keeps its checks at their own size. Then the sleeves are
# turned down with his arms and each piece settled on him (cloth.py). Everything here is worked out once: what's written is a still shape and how it follows his bones.
from cloth import *
import json, pickle
import importlib.util as iu; _s = iu.spec_from_file_location("rig_clothes", HERE + "/../../rig/body/clothes.py"); K = iu.module_from_spec(_s); _s.loader.exec_module(K)
import body as BD
from body import take, join, split, section, mesh
from glb import load
from scipy.spatial import ConvexHull
ROOT = os.path.abspath(HERE + '/../../..'); CX = .006      # (the middle of the original clothes)
def rz(d): a = np.radians(d); return np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1.]])
# ---------------------------------------------------------------- his body, and how he stands while he's dressed
class Man:
    def __init__(s, path):
        from scipy.spatial.transform import Rotation as Ro
        s.g = g = load(path); s.names, s.J, s.par = g['names'], g['J'], g['par']; s.W = np.zeros((len(g['P']), len(s.names))); np.add.at(s.W, (np.arange(len(g['P']))[:, None], g['Jo']), g['W'] / g['W'].sum(1, keepdims=True)); s.P, s.F = g['P'], g['F']; s.loc = {k: Ro.from_quat(v).as_matrix() for k, v in g['still'].items()}
        u, one, inv = np.unique(np.round(s.P, 5), axis=0, return_index=True, return_inverse=True); s.one, s.inv = one, inv.ravel(); s.Fw = s.inv[s.F]; s.Fw = s.Fw[(s.Fw[:, 0] != s.Fw[:, 1]) & (s.Fw[:, 1] != s.Fw[:, 2]) & (s.Fw[:, 0] != s.Fw[:, 2])]; s.at = {k: i for i, k in enumerate(s.names)}
        col = lambda f: [i for i, k in enumerate(s.names) if f(k)]; s.arms = col(lambda k: k.startswith(('upperarm', 'forearm', 'hand', 'thumb', 'index', 'middle', 'ring', 'little'))); s.legs = {q: col(lambda k: k.startswith(('thigh', 'shin', 'foot', 'toe')) and k.endswith(q)) for q in ('_l', '_r')}
    def stand(s, arms=0., legs=0.):
        """every bone (n x 3 x 4: its turn, its joint's place), standing as the body was made to, the arms and the legs this many degrees further out"""
        D, X = {}, {}
        def go(k):
            if k in D: return
            p = s.par[k]
            if p is None: D[k], X[k] = s.loc[k], s.J[k].copy()
            else: go(p); D[k] = D[p] @ s.loc[k]; X[k] = X[p] + D[p] @ (s.J[k] - s.J[p])
            for q, m in (('_l', 1), ('_r', -1)):
                if k == 'upperarm' + q or k == 'upperarm_twist' + q: D[k] = rz(arms * m) @ D[k]
                if k == 'thigh' + q or k == 'thigh_twist' + q: D[k] = rz(legs * m) @ D[k]
        [go(k) for k in s.names]; return np.array([np.c_[D[k], X[k]] for k in s.names])
    def full(s, M): B = np.array([s.J[k] for k in s.names]); return np.concatenate([M[:, :, :3], (M[:, :, 3] - np.einsum('bij,bj->bi', M[:, :, :3], B))[:, :, None]], 2)
    def wear(s, P, W, M): A = np.einsum('vb,bij->vij', W, s.full(M)); return np.einsum('vij,vj->vi', A[:, :, :3], P) + A[:, :, 3]
    def bare(s, Q, W, M): A = np.einsum('vb,bij->vij', W, s.full(M)); return np.linalg.solve(A[:, :, :3], (Q - A[:, :, 3])[..., None])[..., 0]
# ---------------------------------------------------------------- his trunk's outline at each height: the original clothes' and the new one
Y0, Y1, NY, NA = .84, 1.22, 39, 361; YS = np.linspace(Y0, Y1, NY); AN = np.linspace(-np.pi, np.pi, NA)      # (angles from straight ahead, + to his left)
def smoothed(R, ky, ka):
    from scipy.ndimage import gaussian_filter1d
    R = gaussian_filter1d(np.pad(R, ((ky * 3, ky * 3), (0, 0)), 'edge'), ky, axis=0)[ky * 3:-ky * 3]; q = np.pad(R[:, :-1], ((0, 0), (ka * 4, ka * 4)), 'wrap'); q = gaussian_filter1d(q, ka, axis=1)[:, ka * 4:-ka * 4]; return np.c_[q, q[:, :1]]
def outline_old(O):
    R = np.zeros((NY, NA))
    for i, y in enumerate(YS):
        q = np.concatenate([section(O[k]['P'], O[k]['F'], V3(0, yy, 0), V3(0, 1, 0)) for k, yy in (('shirt', max(y, .955)), ('tee', max(y, .86)))]); q = q[np.abs(q[:, 0]) < .262][:, [0, 2]] - [CX, 0]; h = q[ConvexHull(q).vertices]; e = np.roll(h, -1, 0) - h
        for j, a in enumerate(AN): d = V3(np.sin(a), np.cos(a), 0)[:2]; den = d[0] * e[:, 1] - d[1] * e[:, 0]; den = np.where(np.abs(den) < 1e-12, 1e-12, den); t = (h[:, 0] * e[:, 1] - h[:, 1] * e[:, 0]) / den; u = (h[:, 0] * d[1] - h[:, 1] * d[0]) / den; R[i, j] = t[(u >= -1e-6) & (u <= 1 + 1e-6)].max()
    return smoothed(R, 2, 5)
#   height, half as wide, forwards, back: how the clothes hang on him
#   (the photo's, tools/studio/photo: 44 cm across, straight down from under his arms: boxy)
SHAPE = np.array([[.84, .222, .160, -.156], [.92, .221, .160, -.155], [1.00, .216, .158, -.152], [1.08, .210, .155, -.148], [1.17, .205, .147, -.140], [1.22, .203, .143, -.134]])
def outline_new(shape=SHAPE, n=2.35):
    from scipy.interpolate import PchipInterpolator as Pc
    a, f, b = (Pc(shape[:, 0], shape[:, i])(YS)[:, None] for i in (1, 2, 3)); s, c = np.sin(AN)[None], np.cos(AN)[None]; d = np.where(c > 0, f, -b); mid = 0; return smoothed((np.abs(s / a) ** n + np.abs(c / d) ** n) ** (-1 / n), 1, 3)
class Trunk:
    """from the original's outline to the new one, along the cloth: the same distance along it from the middle of his front, and from the middle of his back"""
    def __init__(s, O, shape=SHAPE):
        s.old, s.new = outline_old(O), outline_new(shape); s.so, s.sn = s.along(s.old), s.along(s.new); s.TEE = 1.
    def along(s, R):
        """how far round from the middle of the front, each way (- to his right)"""
        p = np.stack([np.sin(AN) * R, np.cos(AN) * R], -1); l = np.r_['1', np.zeros((NY, 1)), np.cumsum(np.linalg.norm(np.diff(p, axis=1), axis=2), 1)]; return l - l[:, [NA // 2]]
    def look(s, T, y, a):
        i = np.clip((y - Y0) / (Y1 - Y0) * (NY - 1), 0, NY - 1.001); j = np.clip((a + np.pi) / (2 * np.pi) * (NA - 1), 0, NA - 1.001); i0, j0 = i.astype(int), j.astype(int); u, v = i - i0, j - j0; return (T[i0, j0] * (1 - u) + T[i0 + 1, j0] * u) * (1 - v) + (T[i0, j0 + 1] * (1 - u) + T[i0 + 1, j0 + 1] * u) * v
    def where(s, P):
        """(angle, distance along, how far out from the outline, half way round)"""
        x, z = P[:, 0] - CX, P[:, 2]; a = np.arctan2(x, z); y = np.clip(P[:, 1], Y0, Y1); q = np.sign(a); return a, np.abs(s.look(s.so, y, a)), np.hypot(x, z) - s.look(s.old, y, a), np.abs(s.look(s.so, y, q * np.pi * .99999)), np.abs(s.look(s.sn, y, q * np.pi * .99999))
    def side(s, P, z=-.030):
        """how far along the side seam is, at each point's height (his own left or right)"""
        y = np.clip(P[:, 1], Y0, Y1); q = np.where(P[:, 0] > CX, 1, -1); lo, hi = np.full(len(P), .9), np.full(len(P), 2.4)
        for _ in range(30): m = (lo + hi) / 2; zz = np.cos(m) * s.look(s.old, y, m * q); lo = np.where(zz > z, m, lo); hi = np.where(zz > z, hi, m)
        return np.abs(s.look(s.so, y, q * lo))
    def put(s, P, sn, out, q):
        """the place on the new outline: sn along it from the front, out from it"""
        y = np.clip(P[:, 1], Y0, Y1); lo, hi = np.zeros(len(P)), np.full(len(P), np.pi)
        for _ in range(34): m = (lo + hi) / 2; v = np.abs(s.look(s.sn, y, m * q)); lo = np.where(v < sn, m, lo); hi = np.where(v < sn, hi, m)
        a = lo * q; f = lambda a: (lambda R: np.stack([np.sin(a) * R, np.cos(a) * R], -1))(s.look(s.new, y, a)); t = unit(f(a + .02) - f(a - .02)); return np.c_[f(a)[:, 0] - t[:, 1] * out, P[:, 1], f(a)[:, 1] + t[:, 0] * out] * [1, 1, 1] + [CX * 0, 0, 0]
    def strip(s, v): return np.minimum(v, .105) * s.TEE + np.maximum(v - .105, 0)      # (the white strip down his front goes narrower by as much as he does)
S0 = V3(.169, 1.335, -.020)      # (the original's shoulder joint, in the middle of its sleeve)
def down(P, w, man, M, room=0.):
    """the sleeves turned down with his arms: w = 1 for the sleeve, 0 for the trunk"""
    out = np.zeros_like(P)
    for q, k in ((1, '_l'), (-1, '_r')):
        i = np.where((P[:, 0] - CX) * q > 0)[0]; j, e = M[man.at['upperarm' + k], :, 3], M[man.at['forearm' + k], :, 3]; d = unit(e - j); a = np.degrees(np.arctan2(d[1], d[0] * q)); r = P[i] - [CX, 0, 0] - S0 * [q, 1, 1]; t = np.radians(a * w[i]) * q; c, s = np.cos(t), np.sin(t); z = r[:, 2] + w[i] * r[:, 0] * q * d[2]; out[i] = np.c_[c * r[:, 0] - s * r[:, 1], s * r[:, 0] + c * r[:, 1], z] + S0 * [q, 1, 1] + w[i, None] * (j - S0 * [q, 1, 1]) * [1, 1, 1]
    return out
def shirt_cut(m, T):
    """the strips taken out: (what's left, the two edges of each cut to be joined, which way is out from the seam)"""
    P = m['P']; x, y, z = np.abs(P[:, 0] - CX), P[:, 1], P[:, 2]; a, s, _, H, Hn = T.where(P); c = np.maximum(H - .105 * (1 - T.TEE) - Hn, .024); side = T.side(P); f1 = np.abs(s - side) - c / 2
    r = np.hypot(y - 1.33, z + .032); f2 = np.abs(np.arctan2(z + .032, 1.33 - y)) * np.minimum(r, .11) - np.interp(x, [.21, .25, .285, .312], [.053, .040, .016, -.004]); b = ease((y - 1.185) / .05); f = f1 * (1 - b) + f2 * b; f = np.where((x < .12), .1, f)
    n0 = len(P); k, f = split(dict(m, W=None), f, .12); on = f[k['F']].sum(1) > 0; k0 = k; k = take(k, on); keep = np.unique(k0['F'][on]); return k, np.abs(f[keep]) < 1e-9
def chains(k, seam, T):
    """the cut's two edges on each side of him, both from the hem to under the sleeve: [(front points, back points)], each in order"""
    from scipy.sparse.csgraph import dijkstra
    P, F = k['P'], k['F']; o = []; u, c = skin.edge_count(F); e = u[c == 1]; e = e[seam[e].all(1)]; n = len(P); pc = skin.pieces(n, np.c_[e, e[:, 1]]); e = e[np.bincount(pc[e[:, 0]], minlength=n)[pc[e[:, 0]]] > 30]; l = np.linalg.norm(P[e[:, 0]] - P[e[:, 1]], axis=1); side = np.where(P[:, 1] < 1.2, T.where(P)[1] < T.side(P), P[:, 2] > -.032)
    for q in (1, -1):
        pr = []
        for f in (True, False):
            j = (side[e] == f).all(1) & ((P[e, 0] - CX) * q > 0).all(1); v = np.unique(e[j]); a = v[P[v, 1].argmin()]; d = dijkstra(coo_matrix((l[j], (e[j, 0], e[j, 1])), shape=(n, n)).tocsr(), directed=False, indices=a); v = v[np.isfinite(d[v])]; v = v[np.argsort(d[v])]; t = d[v]; m = np.interp(1.2, np.maximum.accumulate(P[v, 1]), t); pr.append((v, np.where(t < m, .6 * t / m, .6 + .4 * (t - m) / (t.max() - m)))); print('   ', len(v), 'edge points, %.3f to under the arm, %.3f on along the sleeve' % (m, t.max() - m), P[v[0]].round(3), P[v[-1]].round(3))
        (A, ta), (B, tb) = pr; y = [round(100 * float(np.interp(h, ta, P[A, 2]) - np.interp(h, tb, P[B, 2])), 1) for h in (0, .2, .4, .6, .8, 1)]; print('strip taken out on his', 'left' if q > 0 else 'right', 'cm, from the hem up to under the sleeve:', y); o.append((A, B, ta, tb))
    return o
def sew(k, pairs):
    """the two edges of a cut joined by the thinnest strip of cloth, and what holds them together"""
    P = k['P']; Fn, Un, I, J, T_, J2 = [], [], [], [], [], []; uv = {}
    for f, u in zip(k['F'], k['uv']):
        for v, w in zip(f, u): uv[int(v)] = w
    for A, B, ta, tb in pairs:
        ta = ta + np.arange(len(ta)) * 1e-7; tb = tb + np.arange(len(tb)) * 1e-7
        for X, tx, Y, ty in ((A, ta, B, tb), (B, tb, A, ta)):
            for v, t in zip(X, tx): i = int(np.clip(np.searchsorted(ty, t) - 1, 0, len(Y) - 2)); u = np.clip((t - ty[i]) / (ty[i + 1] - ty[i]), 0, 1); (v not in (Y[i], Y[i + 1])) and [l.append(w) for l, w in zip((I, J, T_, J2), (v, Y[i], u, Y[i + 1]))]
        i = j = 0; q = 1 if P[A[0], 0] > CX else -1
        while i < len(A) - 1 or j < len(B) - 1:
            a = i < len(A) - 1 and (j == len(B) - 1 or ta[i + 1] <= tb[j + 1]); t = (A[i], A[i + 1], B[j]) if a else (A[i], B[j + 1], B[j]); c = uv[int(A[i])]
            if len(set(map(int, t))) == 3: Fn.append(t if q > 0 else t[::-1]); Un.append([uv[int(v)] if v in A else c for v in (t if q > 0 else t[::-1])])
            i, j = (i + 1, j) if a else (i, j + 1)
    s = mesh(P, np.array(Fn), np.array(Un), tag='seam'); o = dict(k, F=np.r_[k['F'], s['F']], uv=np.r_[k['uv'], s['uv']], col=np.r_[k['col'], s['col']], tag=np.r_[k['tag'], s['tag']]); return o, tuple(np.array(v) for v in (I, J, T_, J2))
def shirt_guess(k, T, man, M):
    """where each point of the overshirt goes before it's settled, and how much it's sleeve (1) or trunk (0)"""
    P, F = k['P'], k['F'][k['tag'] != 'seam']; n = len(P); a, s, out, H, Hn = T.where(P); q = np.where(P[:, 0] > CX, 1, -1); front = s < T.side(P); side = T.side(P); c = np.maximum(H - .105 * (1 - T.TEE) - Hn, .024); kn = Hn / (T.strip(side - c / 2) + H - side - c / 2); sn = np.where(front, T.strip(s) * kn, Hn - (H - s) * kn); W_ = T.put(P, np.clip(sn, 0, Hn), np.maximum(out, -.03) * .8, q)
    x = np.abs(P[:, 0] - CX); u = 1 - ease((P[:, 1] - 1.20) / .12); top = P - [CX, 0, 0]; G = W_ * u[:, None] + top * (1 - u[:, None]); G[:, 1] -= .024 * np.maximum(ease((x - .07) / .06), 1 - ease((P[:, 1] - 1.29) / .08)) * ease((P[:, 1] - 1.05) / .27)      # (his shoulders are a little lower than the original's)
    f1 = (x > .275) & (P[:, 1] > 1.15); f0 = (x < .15) | (P[:, 1] < 1.17); fx = np.where(f0 | f1)[0]; w = np.clip(BD.spread(n, k['F'], P, fx, f1[fx, None].astype(float), 1)[:, 0], 0, 1); w = ease(w); return G * (1 - w[:, None]) + down(P, w, man, M) * w[:, None], w
def level(k, pairs):
    """the hem brought level where the two halves meet at the sides"""
    P = k['P'].copy()
    for A, B, _, _ in pairs:
        d = (P[B[0], 1] - P[A[0], 1]) / 2; q = np.sign(P[A[0], 0] - CX)
        for X, s in ((A, 1), (B, -1)):
            z0 = P[X[0], 2]; far = np.abs(P[:, 2] - z0); on = (P[:, 0] - CX) * q > .10; side_ = (P[:, 2] - (P[A[0], 2] + P[B[0], 2]) / 2) * s > 0; P[:, 1] += np.where(on & side_, s * d * (1 - ease(far / .11)) * (1 - ease((P[:, 1] - .93) / .16)), 0)
    return dict(k, P=P)
def evened(P, F, n, w=None):
    """the same cloth with its small creases ironed out (what sets its size where it was bunched up)"""
    A = around(F, len(P)); e = rim(F, len(P)); w = np.where(e, 0, 1. if w is None else w)[:, None]; Q = P.copy()
    for _ in range(n): Q = Q + .55 * w * (A @ Q - Q); Q = Q - .565 * w * (A @ Q - Q)
    return Q
class Folk:
    """his body as something to lie on: the trunk and the arms apart"""
    def __init__(s, man, Q, M):
        s.man, s.M = man, M; q = Q[man.one]; W = man.W[man.one]; a = W[:, man.arms].sum(1); fa = a[man.Fw]; s.trunk = Solid(q, man.Fw[fa.max(1) < .55]); s.arm = Solid(q, man.Fw[fa.min(1) > .45]); s.all = Solid(q, man.Fw)
def cuff_shape(P, G, w, M, man, last=.065):
    """the last of each sleeve hangs straight on from what's above it (no flare): (how much each point is part of it, where it goes)"""
    G = G.copy(); on = np.zeros(len(P))
    for q, k in ((1, '_l'), (-1, '_r')):
        i = np.where((G[:, 0] * q > 0) & (w > .5))[0]; o, e = M[man.at['upperarm' + k], :, 3], M[man.at['forearm' + k], :, 3]; d = unit(e - o); r = G[i] - o; t = r @ d; r = r - t[:, None] * d; a = unit(V3(q, 0, 0) - d[0] * q * d); b = np.cross(d, a); f = np.arctan2(r @ b, r @ a); R = np.linalg.norm(r, axis=1); x = (P[i, 0] - CX) * q; g = np.linspace(-np.pi, np.pi, 73); L = np.zeros(73); X = np.zeros(73)
        for j, u in enumerate(g):      # (how wide the sleeve is just above there, all round)
            h = np.exp(-((((f - u + np.pi) % (2 * np.pi)) - np.pi) / .22) ** 2 / 2); X[j] = x[h > .5].max(); z = h * np.exp(-((X[j] - last - .012 - x) / .012) ** 2 / 2); L[j] = (z * R).sum() / z.sum()
        X = np.convolve(np.pad(X[:-1], 6, 'wrap'), np.ones(5) / 5, 'same')[6:-6]; X = np.r_[X, X[0]]; v = ease((x - np.interp(f, g, X) + last) / (last * .6)); on[i] = v; Rn = R * (1 - v) + np.minimum(R, np.interp(f, g, L) * 1.0) * v; G[i] = G[i] + (r / R[:, None]) * (Rn - R)[:, None]
    return on, G
def settle_shirt(k, G, w, sp, folk, say=20, trunk=.009, arm=.005, more=()):
    P, F = k['P'], k['F']; real = k['tag'] != 'seam'; Fr = F[real]; n = len(P); x = np.abs(P[:, 0] - CX); rest = evened(P, Fr, 30, ease((x - .13) / .06) * ease((P[:, 1] - 1.12) / .1)); keep = np.unique(Fr); assert len(keep) == n
    neck = 1 - ease((np.hypot(P[:, 0] - CX, P[:, 2] + .02) - .085) / .05); neck = neck * ease((P[:, 1] - 1.36) / .02); body_ = 1 - ease((P[:, 1] - 1.12) / .14); body_ = body_ * (1 - ease(w * 6)); chest = (1 - ease((x - .125) / .05)) * (1 - ease(w * 20)); pull = 4000 * neck + 900 * body_ + 350 * chest + 3.
    end, C = cuff_shape(P, G, w, folk.M, folk.man); pull = pull + 2500 * end; G = C
    pit = ease((w - .02) / .1) * ease((.98 - w) / .1) * (1 - ease((P[:, 1] - 1.27) / .06)); s = Sheet(G, Fr, rest, lo=(.86 - .36 * pit)[Fr].mean(1), hi=1.02, bend=.007 + .010 * ease(w * 5) + .012 * pit); s.tie(sp[0], sp[1], sp[2], sp[3], 3e2 * np.mean(s.A) * 4e3); curl = np.maximum(np.maximum(neck, body_), .7 * chest) * .9
    def hits(x_):
        o = [folk.trunk.hit(x_, neck < .6, np.where(w > .5, .008, trunk)), folk.arm.hit(x_, np.ones(n, bool), np.where(w < .3, .010, arm)), folk.trunk.hit(x_, neck >= .6, .002)]
        return o + [h(x_, w) for h in more]
    s.solve(140, pull, G, hits, g=.02, curl=curl, say=say); return s

def SIDE(x, w, sp, wide=.040): at = np.unique(np.r_[sp[0], sp[1], sp[3]]); at = at[x[at, 1] < 1.20]; d = cKDTree(x[at]).query(x)[0]; return np.exp(-(d / wide) ** 4) * (1 - ease((x[:, 1] - 1.10) / .09)) * (w < .05)
def beside(x, y, w, sp):
    """the cloth along the side seams, under the arms, as even as what's either side of it: no ridge and no pointed corner"""
    g = SIDE(x, w, sp); a, r = np.arctan2(x[:, 0], x[:, 2] + .01), np.hypot(x[:, 0], x[:, 2] + .01); src = np.where((g < .10) & (w < .05) & (x[:, 1] < 1.22))[0]; y = y.copy()
    for j in np.where(g > .004)[0]:
        t = (a[src] - a[j] + np.pi) % (2 * np.pi) - np.pi; h = x[src, 1] - x[j, 1]; k = np.exp(-(t / .22) ** 2 / 2 - (h / .035) ** 2 / 2); i = k > .004; X = np.c_[np.ones(i.sum()), t[i], h[i], t[i] ** 2]; f = np.linalg.solve((X * k[i, None]).T @ X + 1e-6 * np.eye(4), (X * k[i, None]).T @ r[src][i])[0]; y[j] = x[j] * (1 - g[j]) + g[j] * np.array([np.sin(a[j]) * f, x[j, 1], np.cos(a[j]) * f - .01])
    return y
def ironed(k, x, w, sp, times=14, deep=8):
    """its front edges and hem smooth lines (the two front corners stay corners), and the cloth just inside them with them"""
    F = k['F']; n = len(x); u, c = skin.edge_count(F); e = u[c == 1]; P = k['P']; e = e[(w[e].max(1) < .05) & (x[e, 1].max(1) < 1.43)]; v = np.unique(e); B = coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr(); deg = np.asarray(B.sum(1)).ravel(); B = diags(1 / np.maximum(deg, 1)) @ B; fix = np.zeros(n, bool); fix[v[(deg[v] != 2) & (x[v, 1] > 1.1)]] = 1
    for q in (1, -1): i = v[(x[v, 0] * q > 0) & (x[v, 2] > .05) & (x[v, 1] < 1.)]; fix[i[np.argmax(-x[i, 1] * 1.2 - x[i, 0] * q)]] = 1
    on = np.zeros(n, bool); on[v] = 1; on &= ~fix; A = around(F, n); y = x.copy(); at = np.unique(np.r_[sp[0], sp[1], sp[3]]); at = at[x[at, 1] < 1.16]; d = cKDTree(x[at]).query(x)[0]; ws = (np.exp(-(d / .028) ** 2) * (1 - ease((x[:, 1] - .99) / .14)) * (w < .05))[:, None]
    for _ in range(24): m = np.where(on[:, None], B @ y, A @ y); y = np.where(fix[:, None], y, y + .55 * ws * (m - y))      # (the side seams' lower ends, no ridge)
    y = beside(x, y, w, sp); side = y - x; ws = np.maximum(ws, SIDE(x, w, sp)[:, None]); a = np.arctan2(x[:, 0], x[:, 2]); q = np.sign(x[:, 0]); c = {k_: np.where(fix & (x[:, 1] < 1.) & (q == k_))[0][0] for k_ in (1, -1)}; ca = np.where(q > 0, abs(a[c[1]]), abs(a[c[-1]])); low = np.zeros(n, bool); low[v] = 1; low &= (x[:, 1] < 1.0) & (np.abs(a) > ca + .01); i = np.where(low)[0]; g = 1 - .97 * np.exp(-(d[i] / .045) ** 2); r = np.hypot(x[i, 0], x[i, 2])
    for j in i:      # (the hem one even line all round: what it does near the side seams doesn't count)
        t = (a[i] - a[j] + np.pi) % (2 * np.pi) - np.pi; k_ = g * np.exp(-(t / .20) ** 2 / 2) * ((q[i] == q[j]) | (np.abs(a[i]) > 2)); X_ = np.c_[np.ones(len(t)), t]; f = np.linalg.solve((X_ * k_[:, None]).T @ X_ + 1e-9 * np.eye(2), (X_ * k_[:, None]).T @ np.c_[x[i, 1], r])[0]; y[j] = [np.sin(a[j]) * f[1], f[0], np.cos(a[j]) * f[1]]
    for q_ in (1, -1):      # (each front edge one even line, from the hem's corner up)
        i = v[(q[v] == q_) & (np.abs(a[v]) < ca[v] + .02) & (x[v, 1] < 1.33) & (x[v, 2] > 0)]; b = i[np.argsort(x[i, 1])]
        for j in b: K_ = np.exp(-((x[b, 1] - x[j, 1]) / .035) ** 2 / 2) * ease((1.35 - x[j, 1]) / .05); X_ = np.c_[np.ones(len(b)), x[b, 1] - x[j, 1]]; f = np.linalg.solve((X_ * K_[:, None]).T @ X_ + 1e-9 * np.eye(2), (X_ * K_[:, None]).T @ x[b][:, [0, 2]])[0]; m_ = ease((1.33 - x[j, 1]) / .06); y[j, [0, 2]] = x[j, [0, 2]] * (1 - m_) + f * m_
    fix &= x[:, 1] > 1.1; on |= fix & (x[:, 1] < 1.1)
    for _ in range(times): y = np.where(on[:, None], y + .5 * (B @ y - y), y); y = np.where(on[:, None], y - .52 * (B @ y - y) * (_ % 2), y)
    D = np.where(on[:, None], y - x, 0); E = D.copy(); edge = np.zeros(n, bool); edge[v] = 1
    for _ in range(deep): E = np.where(edge[:, None], D, .92 * (A @ E))
    E = np.where(edge[:, None], E, E * (1 - ws) + side * ws)
    print('edges ironed: moved by at most %.1f mm' % (1000 * np.linalg.norm(D, axis=1).max())); return x + E
# ---------------------------------------------------------------- the picture: what colour a face is, and a face that borrows its neighbour's piece of it
class Picture:
    def __init__(s, glb):
        import io; from PIL import Image; s.a = np.array(Image.open(io.BytesIO(skin.load_glb(glb)['images'][1])).convert('RGB')).astype(float)
    def of(s, m): b = np.array([[2, 2, 2], [4, 1, 1], [1, 4, 1], [1, 1, 4]]) / 6; h, w, _ = s.a.shape; return np.mean([s.a[np.clip((p[:, 1] * h).astype(int), 0, h - 1), np.clip((p[:, 0] * w).astype(int), 0, w - 1)] for p in (np.einsum('fkc,k->fc', m['uv'], q) for q in b)], 0)
    def tri(s, q): r = np.array([(i / 5, j / 5) for i in range(6) for j in range(6 - i)]); p = q[0] + r @ np.stack([q[1] - q[0], q[2] - q[0]]); h, w, _ = s.a.shape; return s.a[np.clip((p[:, 1] * h).astype(int), 0, h - 1), np.clip((p[:, 0] * w).astype(int), 0, w - 1)].astype(float)
def borrow(m, bad, pic=None):
    """bad faces wear a piece of the picture beside what the good faces next to them wear, carried on in the same direction; where that's no good either, a copy from a few checks further in"""
    P, F, uv = m['P'], m['F'], m['uv'].copy(); good = np.where(~bad)[0]; c = P[F].mean(1); big = np.linalg.norm(np.cross(P[F[good, 1]] - P[F[good, 0]], P[F[good, 2]] - P[F[good, 0]]), axis=1); good = good[big > np.percentile(big, 20)]; _, i = cKDTree(c[good]).query(c[bad], k=40)
    for f, gs in zip(np.where(bad)[0], good[i]):
        best = None
        for g in gs:
            a, b, d = P[F[g]]; e = np.stack([b - a, d - a], 1); k = np.linalg.lstsq(e, (P[F[f]] - P[F[f]].mean(0) + P[F[g]].mean(0) - a).T, rcond=None)[0].T if best is not None or g != gs[0] else np.linalg.lstsq(e, (P[F[f]] - a).T, rcond=None)[0].T; q = uv[g][0] + k @ np.stack([uv[g][1] - uv[g][0], uv[g][2] - uv[g][0]])
            if pic is None: break
            t = pic.tri(q); off = float(((t[:, 0] - t[:, 1] < 12) & (t.max(1) < 205)).mean() + (t[:, 1] > t[:, 2] * 1.02).mean() * 1. + (t.max(1) < 60).mean()); best = (off, q) if best is None or off < best[0] - .02 else best; q = best[1]
            if off < .03: break
        uv[f] = q
    return dict(m, uv=uv)
def rims(F, n):
    """the open edges, each a set of points joined up: (which one each point is on, -1: none)"""
    u, c = skin.edge_count(F); e = u[c == 1]; l = skin.pieces(n, np.c_[e, e[:, 1]]); o = np.full(n, -1); v = np.unique(e); o[v] = l[v]; return o
def outer(m, at, keep=None, k=.0):
    """without the faces that look inwards (hems and edges turned in: a second layer that shows through the first). at: the middle each face should look away from"""
    f = m['P'][m['F']]; c = f.mean(1); n = unit(np.cross(f[:, 1] - f[:, 0], f[:, 2] - f[:, 0])); on = (n * unit(c - at(c))).sum(1) > k; on = on if keep is None else on | keep(c); q = take(m, on); l = skin.pieces(len(q['P']), q['F'])[q['F'][:, 0]]; q = take(q, l == np.argmax(np.bincount(l))); print('  %d turned-in faces left out' % (len(on) - len(q['F']))); return dict(m, **q)
def trimmed(s):
    """the overshirt's front edges and its hem cut clean, just inside where the cloth is turned in"""
    big = lambda k: (lambda l: take(k, l == np.argmax(np.bincount(l))))(skin.pieces(len(k['P']), k['F'])[k['F'][:, 0]]); P = s['P']; x, y, z = P[:, 0] - CX, P[:, 1], P[:, 2]; from scipy.ndimage import gaussian_filter1d; a = np.arctan2(x, z); g = np.linspace(-np.pi, np.pi, 145); L = np.array([min([1.] + y[(np.abs((a - u + np.pi) % (2 * np.pi) - np.pi) < .045) & (y < 1.) & (np.abs(x) < .24)].tolist()) for u in g]); has = (L < .99).astype(float); ok = np.where(has > 0)[0]; mid = np.where((has == 0) & (np.abs(g) < 1.2))[0]; L[mid[0] - 4:mid[0]] = L[mid[0] - 5]; L[mid[-1] + 1:mid[-1] + 5] = L[mid[-1] + 5]; L = gaussian_filter1d(L * has, 2., mode='wrap') / np.maximum(gaussian_filter1d(has, 2., mode='wrap'), 1e-6); L = np.interp(g, g[has > 0], L[has > 0]); f = np.where((y < 1.) & (np.abs(x) < .26), y - np.interp(a, g, L) - .0065, .1); s, f = split(s, f, .12); s = take(s, f[s['F']].sum(1) > 0)
    for q, top in ((1, 1.350), (-1, 1.362)):
        P = s['P']; x, y, z = (P[:, 0] - CX) * q, P[:, 1], P[:, 2]; g = np.arange(.91, 1.40, .006); on = (z > .02) & (x < .2) & (x > .012); E = np.array([x[on & (np.abs(y - u) < .011)].min() if (on & (np.abs(y - u) < .011)).any() else np.nan for u in g]); E = np.interp(g, g[~np.isnan(E)], E[~np.isnan(E)]); E = gaussian_filter1d(E, 4.); f = np.where((z > .0) & (x < .2) & (x > .0), x - np.interp(y, g, E) - .0050 + .02 * ease((y - top) / .02), .1); s, f = split(s, f, .12); s = take(s, f[s['F']].sum(1) > 0)
    n = len(s['F']); s = big(s); print('overshirt trimmed: %d turned-in faces gone' % (n - len(s['F']))); return s
def filled(s, most=14):
    """small tears in it closed"""
    F = s['F']; u, c = skin.edge_count(F); S = {tuple(e) for e in u[c == 1].tolist()}; nx = {}; uv = {}
    for f, w in zip(F.tolist(), s['uv']):
        for i in range(3):
            if tuple(sorted((f[i], f[(i + 1) % 3]))) in S: nx.setdefault(f[(i + 1) % 3], []).append(f[i]); uv[f[i]], uv[f[(i + 1) % 3]] = w[i], w[(i + 1) % 3]
    done, Fn, Un, k = set(), [], [], 0
    for v in list(nx):
        if v in done: continue
        l = [v]
        while len(l) <= most and nx.get(l[-1]) and nx[l[-1]][0] != v and nx[l[-1]][0] not in l: l.append(nx[l[-1]][0])
        done.update(l)
        if 3 <= len(l) <= most and nx.get(l[-1], [None])[0] == v: k += 1; [(Fn.append([l[0], l[i], l[i + 1]]), Un.append([uv[l[0]]] * 3)) for i in range(1, len(l) - 1)]
    if not Fn: return s
    m = mesh(s['P'], np.array(Fn), np.array(Un), tag='shirt'); print('%d small tears closed' % k); n = len(F); s = dict(s, F=np.r_[F, m['F']], uv=np.r_[s['uv'], m['uv']], col=np.r_[s['col'], m['col']], tag=np.r_[s['tag'], m['tag']]); return borrow(s, np.arange(len(s['F'])) >= n)
def own_tee(t, pic):
    """the T-shirt that shows: its sides trimmed back a little (the overshirt's shadow is printed along them), a clean neckline, nothing printed on it but itself"""
    big = lambda k: (lambda l: take(k, l == np.argmax(np.bincount(l))))(skin.pieces(len(k['P']), k['F'])[k['F'][:, 0]]); c = pic.of(t); k = big(take(t, ~(c[:, 0] > c[:, 2] * 1.22))); P = k['P']; r = rims(k['F'], len(P)); lows = {i: P[r == i, 1].mean() for i in set(r) - {-1} if (r == i).sum() > 40}; hem = min(lows, key=lows.get); top = (P[:, 1] > 1.374) & (np.abs(P[:, 0] - .012) < .046); e = (r >= 0) & np.isin(r, list(lows)) & (r != hem) & ~top; d = cKDTree(P[e]).query(P)[0]
    yn = np.median(P[(r >= 0) & top, 1]); f = np.minimum(d - .0055, np.interp(np.abs(P[:, 0] - .012), [0, .03, .06], [yn - .003, yn - .001, yn + .008]) - P[:, 1]); k, f = split(k, f, .1); k = big(take(k, f[k['F']].sum(1) > 0)); c = pic.of(k); off = (c.min(1) < 150) | (c[:, 0] > 1.08 * c[:, 2]); i = np.argmin(np.linalg.norm(k['P'][k['F']].mean(1) - [.02, 1.02, .16], axis=1)); k['white'] = k['uv'][i].mean(0); k['neck'] = yn; k['uv'] = np.where(off[:, None, None], k['white'], k['uv']); print('T-shirt: %d faces with something else printed on them; its neck %.3f up' % (off.sum(), yn)); k = outer(k, lambda c: np.c_[c[:, 0] * .5, c[:, 1], c[:, 2] * 0 - .0]); return k
def own_pieces(O, pic):
    """the three garments made ready: no lining with his arm printed on it, straight cuffs, the skin at the T-shirt's neck gone, no pale line down the overshirt's front edges"""
    s, t = K.unlined(O['shirt']), O['tee']; tee = own_tee(t, pic)
    for q in (1, -1):      # (each cuff cut straight, just inside its frayed edge)
        r = rim(s['F'], len(s['P'])) & ((s['P'][:, 0] - CX) * q > .29); e = s['P'][r]; g = np.c_[np.ones(len(e)), e[:, 1] - 1.335, e[:, 2] + .03]; v = (e[:, 0] - CX) * q; w = np.linalg.lstsq(g, v, rcond=None)[0]
        for _ in range(8): d = v - g @ w; h = 1 / (np.abs(d) + .003); w = np.linalg.lstsq(g * h[:, None], v * h, rcond=None)[0]
        print('cuff', q, 'reaches %.3f, slant %.2f %.2f, frayed by %.1f mm' % (w[0], w[1], w[2], 1000 * np.abs(v - g @ w).max())); P = s['P']; f = w[0] + w[1] * (P[:, 1] - 1.335) + w[2] * (P[:, 2] + .03) - .007 - (P[:, 0] - CX) * q; f = np.where(((P[:, 0] - CX) * q > .26) & (P[:, 1] > 1.17), f, 1.); s, f = split(s, f, .1); s = take(s, f[s['F']].sum(1) > 0)
    l = skin.pieces(len(s['P']), s['F'])[s['F'][:, 0]]; s = take(s, l == np.argmax(np.bincount(l))); s = filled(trimmed(outer(s, lambda c: np.c_[np.clip(c[:, 0], -.10, .10), c[:, 1] * 1., c[:, 2] * 0 - .01], keep=lambda c: (c[:, 1] > 1.22) | (c[:, 2] < .02), k=-.05))); c = pic.of(s); mid = s['P'][s['F']].mean(1); r = rim(s['F'], len(s['P'])); A = around(s['F'], len(r)); near = r.astype(float)
    for _ in range(3): near = np.maximum(near, (A @ near > 0).astype(float))
    pale = (c[:, 2] > c[:, 0] * .95) & (c[:, 1] > 95) & (mid[:, 2] > .0) & (np.abs(mid[:, 0]) < .15) & (near[s['F']].min(1) > 0); skin_ = ((c[:, 0] > 1.3 * c[:, 1]) & (c[:, 1] > c[:, 2] * 1.04)) | ((np.abs(mid[:, 0]) > .28) & (c[:, 1] > c[:, 2] * .97) & (c[:, 0] > 1.12 * c[:, 1])); print('overshirt: faces with the T-shirt or his skin printed on them', pale.sum(), skin_.sum()); grey = np.array([(lambda t: ((t[:, 0] - t[:, 1] < 12) & (t.max(1) < 205)).mean())(pic.tri(q)) for q in s['uv']]) > .55; button = (mid[:, 2] > .03) & (np.abs(mid[:, 0]) < .13) & (mid[:, 1] < 1.32); s['pale'] = (grey | (pale & (c[:, 2] > c[:, 0]))) & ~button; print('grey or pale faces', s['pale'].sum()); return borrow(s, skin_ | s['pale'], pic), tee
# ---------------------------------------------------------------- the sleeves: as much longer as his arms are
SEAM = .190      # (where the sleeve is sewn on, a little down the arm: the overshirt's shoulders are dropped)
def sleeve_seam(s):
    """the sleeves' faces marked, cut clean along the seam"""
    P = s['P']; x = np.abs(P[:, 0] - CX); f = np.where(P[:, 1] > 1.19, x - SEAM - .6 * np.maximum(1.295 - P[:, 1], 0), -.1); s, f = split(s, f, .15); on = f[s['F']].sum(1) > 0; t = s['tag'].copy(); t[on] = 'sleeve'; return dict(s, tag=t)
def longer(k, grow, wide=.16):
    """the sleeve made longer from its seam down, so that shoulder to cuff is `grow` times what it was"""
    P = k['P'].copy(); x = np.abs(P[:, 0] - CX); r = (P[:, 1] > 1.19) & (x > SEAM); end = .360; g = ((end - S0[0]) * grow + S0[0] - SEAM) / (end - SEAM); P[r, 0] = CX + np.sign(P[r, 0] - CX) * (SEAM + (x[r] - SEAM) * g); u = ease((x[r] - SEAM + .01) / (end - SEAM)) * wide; P[r, 1] = 1.335 + (P[r, 1] - 1.335) * (1 + u * np.where(P[r, 1] < 1.335, 1.25, .5)); P[r, 2] = -.03 + (P[r, 2] + .03) * (1 + u); print('sleeves %.0f mm longer' % (1000 * (end - SEAM) * (g - 1))); return dict(k, P=P)
def fitted(X, y, k, ridge=1e-7): A = X * k[:, None]; return np.linalg.solve(A.T @ X + ridge * k.sum() * np.eye(X.shape[1]), A.T @ y)      # (a smooth surface through what's near)
def skirted(k, x, w, sp, top=1.17, cols=74, rows=12):
    """the overshirt below his arms made again as one even piece where the settled one lies: from its front edge round his back to the other, straight edges, an even hem, and nothing left of the strips taken out at the sides"""
    c = V3(0, 0, -.01); wrap = lambda d: (d + np.pi) % (2 * np.pi) - np.pi; ang = lambda p: np.arctan2(p[..., 0], p[..., 2] - c[2]); n0 = len(x); a, r = ang(x), np.hypot(x[:, 0], x[:, 2] - c[2]); R_ = rim(k['F'], n0); low = w < .05; sa = a[(z_ := np.r_[sp[0], sp[1]])[x[z_, 1] < top]]; side = {q: np.median(sa[np.sign(sa) == q]) for q in (1, -1)}; near = lambda t: np.exp(-(np.abs(wrap(t[..., None] - np.array([side[1], side[-1]]))).min(-1) / .22) ** 4)
    hem = np.where(R_ & low & (x[:, 1] < 1.0) & (np.abs(a) > .5))[0]; edge = {q: np.where(R_ & low & (a * q > 0) & (np.abs(a) < 1.) & (x[:, 1] > 1.) & (x[:, 1] < 1.27) & (x[:, 2] > 0))[0] for q in (1, -1)}
    def side_at(q, y): e = edge[q]; o = []; [o.append(fitted(np.c_[np.ones(len(e)), x[e, 1] - h], a[e], np.exp(-((x[e, 1] - h) / .035) ** 2 / 2) + 1e-5)[0]) for h in np.ravel(y)]; return np.array(o).reshape(np.shape(y))
    def hem_at(t): o = [fitted(np.c_[np.ones(len(hem)), d := wrap(a[hem] - v)], x[hem, 1], np.exp(-(d / .22) ** 2 / 2) * (1 - .97 * near(a[hem])) + 1e-6)[0] for v in np.ravel(t)]; return np.array(o).reshape(np.shape(t))
    src = np.where(low & (x[:, 1] < top + .05) & ~R_)[0]; ks = 1 - .985 * near(a[src])
    def out_at(t, y):
        o = []
        for v, h in zip(np.ravel(t), np.ravel(y)): d, e = wrap(a[src] - v), x[src, 1] - h; b = .075 + .15 * near(np.array(v)); g = np.exp(-(d / b) ** 2 / 2 - (e / .03) ** 2 / 2) * ks; i = g > 1e-4; o.append(fitted(np.c_[np.ones(i.sum()), d[i], e[i], d[i] ** 2], r[src][i], g[i], 1e-5)[0])
        return np.array(o).reshape(np.shape(t))
    m, f = split(dict(k, P=x, W=np.c_[w, np.arange(n0)]), np.where(w > .3, 1., x[:, 1] - top), .12); up = f[m['F']].sum(1) > 0; F = m['F'][up]; keep = np.unique(F); ren = np.full(len(m['P']), -1); ren[keep] = np.arange(len(keep)); q = take(m, up); X, wu = q['P'], q['W'][:, 0]; f = f[keep]
    u, n = skin.edge_count(q['F']); e = u[n == 1]; e = e[(np.abs(f[e]) < 1e-9).all(1)]; J = {}; [(J.setdefault(i, []).append(j), J.setdefault(j, []).append(i)) for i, j in e.tolist()]; ends = [i for i, z in J.items() if len(z) == 1]; assert len(ends) == 2, 'the cut round him is in %d pieces' % (len(ends) // 2); ch = [min(ends, key=lambda i: X[i, 0])]; seen = {ch[0]}
    while (z := [j for j in J[ch[-1]] if j not in seen]): ch.append(z[0]); seen.add(z[0])
    ch = np.array(ch); tt = np.linspace(0, 1, cols + 1); span = lambda y: (side_at(-1, y), side_at(1, y) - 2 * np.pi); L0, L1 = span(np.array(top)); ca = ang(X[ch]); ca = np.where(ca > L0 + .3, ca - 2 * np.pi, ca); tc = np.maximum.accumulate((ca - L0) / (L1 - L0)); tc[0], tc[-1] = 0, 1; rc = np.hypot(X[ch, 0], X[ch, 2] - c[2]); v = np.arange(1, rows + 1) / rows; Y = np.zeros((rows, cols + 1)); A = Y.copy()
    ah = L0 + tt * (L1 - L0)
    for _ in range(3): h = hem_at(ah); e0, e1 = span(h); ah = e0 + tt * (e1 - e0)
    Y = top - .010 + (h - top + .010) * ((v[:, None] - v[0]) / (1 - v[0])); e0, e1 = span(Y); A = e0 + tt * (e1 - e0); off = np.interp(tt, tc, rc) - out_at(L0 + tt * (L1 - L0), np.full(cols + 1, top)); O = out_at(A, Y) + off * np.exp(-((top - Y) / .03) ** 2); G = np.stack([O * np.sin(A), Y, c[2] + O * np.cos(A)], -1); nu = len(X); at = lambda i, j: nu + i * (cols + 1) + j; Fo = []
    i = j = 0
    while i < len(ch) - 1 or j < cols:      # (the join: from the points round the cut to the first even row)
        if j == cols or (i < len(ch) - 1 and tc[i + 1] < tt[j + 1]): Fo.append((ch[i], ch[i + 1], at(0, j), tc[i])); i += 1
        else: Fo.append((ch[i], at(0, j + 1), at(0, j), tt[j])); j += 1
    for i in range(rows - 1):
        for j in range(cols): Fo += [(at(i, j), at(i, j + 1), at(i + 1, j + 1), tt[j]), (at(i, j), at(i + 1, j + 1), at(i + 1, j), tt[j])]
    Fn = np.array([z[:3] for z in Fo]); mid = tt[np.array([np.searchsorted(tt, z[3], 'right') - 1 for z in Fo])] + .5 / cols; an = L0 + mid * (L1 - L0); P = np.r_[X, G.reshape(-1, 3)]; g = P[Fn]; o = np.cross(g[:, 1] - g[:, 0], g[:, 2] - g[:, 0]); turn = np.median((o * (g.mean(1) - c) * [1, 0, 1]).sum(1)) < 0; Fn = Fn[:, ::-1] if turn else Fn; tag = np.where((an > side[-1]) | (an < side[1] - 2 * np.pi), 'front', 'back').astype(object); h_ = mesh(P, Fn)
    b = lambda i: np.where(i < n0, ren[np.minimum(i, len(ren) - 1)], -1); I, J1, T, J2 = sp; I, J1, J2 = b(I), b(J1), b(J2); ok = (I >= 0) & (J1 >= 0) & (J2 >= 0); print('overshirt below his arms made again: %d points round the cut, %d triangles there; hem %.3f to %.3f up' % (len(ch), len(Fn), h.min(), h.max()))
    return dict(k, P=P, F=np.r_[q['F'], Fn], uv=np.r_[q['uv'], h_['uv']], col=np.r_[q['col'], h_['col']], tag=np.r_[q['tag'], tag], W=None), P, np.r_[wu, np.zeros(G.shape[0] * G.shape[1])], (I[ok], J1[ok], T[ok], J2[ok])
def cuffed(k, x, w, M, man, deep=.045):
    """the last of each sleeve carried on as it comes down, to an even cuff: nothing flares or frays"""
    x = x.copy(); R_ = rim(k['F'], len(x))
    for q, b in ((1, '_l'), (-1, '_r')):
        o, e = M[man.at['upperarm' + b], :, 3], M[man.at['forearm' + b], :, 3]; d = unit(e - o); u = unit(np.cross(d, V3(0, 0, 1))); v = np.cross(d, u); i = np.where((w > .85) & (x[:, 0] * q > 0))[0]; p = x[i] - o; t = p @ d; c = (p[t > t.max() - .09]); c = c - np.outer(c @ d, d); c = c.mean(0); p = p - c; r = np.hypot(p @ u, p @ v); a = np.arctan2(p @ v, p @ u); m = R_[i] & (t > t.max() - .06); H = lambda a: np.c_[np.ones(len(a)), np.cos(a), np.sin(a)]; E = H(a) @ fitted(H(a[m]), t[m], np.ones(m.sum())); s = (t > E - .10) & (t < E - .022) & ~m; off = E - t; j = np.where(off < deep)[0]; y = p.copy()
        for z in j: dd = (a[s] - a[z] + np.pi) % (2 * np.pi) - np.pi; g = np.exp(-(dd / .30) ** 2 / 2) * np.exp(-((off[s] - off[z]) / .05) ** 2); f = fitted(np.c_[np.ones(len(dd)), dd, off[s] - off[z]], r[s], g + 1e-6, 2e-4)[0]; l = 1 - ease((off[z] - .012) / (deep - .012)); rr = r[z] + (f - r[z]) * l; tz = E[z] if m[z] else min(t[z], E[z] - .001); y[z] = d * tz + (u * np.cos(a[z]) + v * np.sin(a[z])) * rr
        x[i] = o + c + y
    return x
PER = .0134      # (one repeat of his check, metres)
def panels(s):
    """cut where a shirt is sewn, clean: front, back, sleeves, collar"""
    P = s['P']; s, v = split(s, P[:, 2] + .030 + .10 * np.maximum(P[:, 1] - 1.37, 0), .12); t = s['tag'].copy(); on = v[s['F']].sum(1) > 0; m = t != 'sleeve'; t[on & m] = 'front'; t[~on & m] = 'back'; s = dict(s, tag=t); P = s['P']; z = P[:, 2]
    s, v = split(s, np.minimum(P[:, 1] - 1.372 - .17 * (.07 - z), .092 + .32 * np.maximum(z, 0) - np.abs(P[:, 0] - CX)), .12); t = s['tag'].copy(); t[(v[s['F']].sum(1) > 0) & (t != 'sleeve')] = 'collar'; return dict(s, tag=t)
def unroll(P, F, up):
    """a panel laid flat with its threads straight (as tools/studio/photo/hang.py unroll): each face corner's place on the cloth, metres"""
    u, f = np.unique(F, return_inverse=True); f = f.reshape(-1, 3); V = P[u]; a, b, c = V[f[:, 0]], V[f[:, 1]], V[f[:, 2]]; n = np.cross(b - a, c - a); A = np.linalg.norm(n, axis=1); n = n / np.maximum(A, 1e-12)[:, None]; d = np.broadcast_to(up, n.shape); d = unit(d - n * (d * n).sum(1)[:, None]); e = np.cross(d, n); m = len(V); R = np.arange(len(f)); G = [np.cross(n, x) / np.maximum(A, 1e-9)[:, None] for x in (c - b, a - c, b - a)]; w = np.sqrt(A); out = []
    for fld in (e, d):
        M = coo_matrix((np.concatenate([G[j][:, k] * w for k in range(3) for j in range(3)]), (np.concatenate([R + k * len(f) for k in range(3) for _ in range(3)]), np.concatenate([f[:, j] for k in range(3) for j in range(3)]))), shape=(3 * len(f), m)).tocsr(); out.append(splu((M.T @ M + 1e-9 * eye(m)).tocsc()).solve(M.T @ np.concatenate([fld[:, k] * w for k in range(3)])))
    return np.stack(out, 1)[f]
def threads(k, x, w, man, M):
    """where every face of the overshirt is on the woven cloth, panel by panel; the thin seams wear what's beside them"""
    F, t = k['F'], k['tag']; sv = np.zeros((len(F), 3, 2)); xs = evened(x, F, 12, np.where(w > .3, 1., ease((x[:, 1] - 1.185) / .04))); side = np.sign(x[F].mean(1)[:, 0])
    def opened(on, up):      # (a sleeve is one piece sewn under the arm: opened there)
        G = F[on]; u = np.unique(G); c = xs[u].mean(0); a = unit(up); o = unit(V3(0, 1, 0) - a * a[1]); s_ = np.cross(a, o); th = lambda p: np.arctan2((p - c) @ s_, (p - c) @ o); v = th(xs); f = th(xs[G].mean(1)); G = G.copy(); far = (np.abs(v[G]) > 2.) & (f > 0)[:, None]; Y = np.r_[xs, xs]; G[far] += len(xs); return Y, G
    for on, up in ((t == 'front', V3(0, 1, -.55)), (t == 'back', V3(0, 1, .55)), (t == 'collar', V3(0, 1, 0))) + tuple(((t == 'sleeve') & (side == q), unit(M[man.at['upperarm' + b], :, 3] - M[man.at['forearm' + b], :, 3])) for q, b in ((1, '_l'), (-1, '_r'))):
        if on.any(): sv[on] = unroll(*(opened(on, up) if t[on][0] == 'sleeve' else (xs, F[on])), up)
    st = unroll_stretch(xs, F, sv, t != 'seam'); print('check: a square is at most this much longer or shorter than woven (half, nine tenths, 99 of 100): %.2f %.2f %.2f' % tuple(np.percentile(np.abs(st - 1), (50, 90, 99)))); at = {}
    for f in np.where(t != 'seam')[0]:
        for c in range(3): at.setdefault(int(F[f, c]), sv[f, c])
    for f in np.where(t == 'seam')[0]: sv[f] = at[int(F[f, 0])]
    return sv
def unroll_stretch(P, F, sv, on):
    e1, e2 = P[F[on, 1]] - P[F[on, 0]], P[F[on, 2]] - P[F[on, 0]]; a = np.linalg.norm(np.cross(e1, e2), axis=1); u, v = sv[on][:, 1] - sv[on][:, 0], sv[on][:, 2] - sv[on][:, 0]; return np.sqrt(np.abs(u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]) / np.maximum(a, 1e-12))
def turned_in(k, x, W, w, deep=.010):
    """front edges, hem and cuffs turned in, so the cloth has a thickness"""
    F = k['F']; n = len(x); N = skin.normals(x, F); u, c = skin.edge_count(F); S = {tuple(e) for e in u[c == 1].tolist()}; D = np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]; e = np.array([d for d in D.tolist() if tuple(sorted(d)) in S and max(x[d[0], 1], x[d[1], 1]) < 1.318]); v = np.unique(e); at = {int(a): i for i, a in enumerate(v)}; o = np.zeros((n, 3)); t = unit(x[e[:, 1]] - x[e[:, 0]]); q = np.cross(N[e].mean(1), t); [np.add.at(o, e[:, i], q) for i in (0, 1)]; into = unit(o[v]); g = Solid(x, F, k=4); p = x[v] + into * deep; h, nn, _ = g.near(p); R = [x[v] - N[v] * .0016, p - nn * (h + .0030)[:, None]]; m = len(v); ix = lambda a, r: a if r == 0 else n + (r - 1) * m + at[int(a)]; uv, mid = {}, {}
    for f, z in zip(F, k['sv']):
        for a, b in zip(f, z): uv.setdefault(int(a), b); mid.setdefault(int(a), []).append(z.mean(0))
    Fn, Sn = [], []; go = {int(a): unit(np.mean([q_ for q_ in mid[int(a)] if np.linalg.norm(q_ - uv[int(a)]) < .06] or [uv[int(a)] + [0, .001]], 0) - uv[int(a)]) for a in v}; d = lambda a, r: uv[a] + go[a] * (0, .002, deep)[r]
    for a, b in e.tolist():
        for r in (0, 1): Fn += [[ix(b, r), ix(a, r), ix(a, r + 1)], [ix(b, r), ix(a, r + 1), ix(b, r + 1)]]; near = np.linalg.norm(uv[a] - uv[b]) < .06; B = b if near else a; Sn += [[d(B, r), d(a, r), d(a, r + 1)], [d(B, r), d(a, r + 1), d(B, r + 1)]]
    h = mesh(np.r_[x, R[0], R[1]], np.array(Fn), None, tag='hem'); return dict(k, P=np.r_[k['P'], k['P'][v], k['P'][v]], F=np.r_[F, h['F']], uv=np.r_[k['uv'], h['uv']], col=np.r_[k['col'], h['col']], tag=np.r_[k['tag'], h['tag']], sv=np.r_[k['sv'], np.array(Sn)], of=np.r_[np.arange(n), v, v]), h['P'], np.r_[W, W[v], W[v]], np.r_[w, w[v], w[v]]
def buttons(k, x, W, w, many=6, r=.0055, sides=10):
    """small round buttons down his right front edge, part of the overshirt"""
    F, n0 = k['F'], len(x); f = F[k['tag'] != 'hem']; N = skin.normals(x, f); u, c = skin.edge_count(f); e = np.unique(u[c == 1]); e = e[(x[e, 0] < 0) & (x[e, 2] > .04) & (np.abs(x[e, 0]) < .14) & (x[e, 1] < 1.33)]; Pn, Fo, own = [], [], []; cand = np.unique(f)
    for h, y in enumerate(np.linspace(1.30, x[e, 1].min() + .05, many)):
        j = e[np.argmin(np.abs(x[e, 1] - y))]; to = x[j] + [-.014, 0, .003]; _, b_, p, _ = SURF(x, f, to[None]); j = cand[np.argmin(np.linalg.norm(x[cand] - p[0], axis=1))]; nn = N[j]; a = unit(np.cross(nn, V3(0, 1, 0))); b = np.cross(nn, a); t = np.linspace(0, 2 * np.pi, sides, endpoint=False)[:, None]; ring = a * np.cos(t) + b * np.sin(t); m = n0 + h * 3 * sides
        Pn.append(np.r_[p[0] + nn * .0026 + ring * r * .5, p[0] + nn * .0030 + ring * r, p[0] + nn * .0004 + ring * r * 1.03]); own += [j] * (3 * sides)
        for q in range(sides): z = (q + 1) % sides; Fo += [[m, m + q, m + z]] * (0 < q < sides - 1) + [[m + q, m + sides + q, m + sides + z], [m + q, m + sides + z, m + z], [m + sides + q, m + 2 * sides + q, m + 2 * sides + z], [m + sides + q, m + 2 * sides + z, m + sides + z]]
    x = np.r_[x, np.concatenate(Pn)]; Fo = np.array(Fo); t = x[Fo]; g = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); o = N[np.array(own)[Fo[:, 0] - n0]]; turn = (g * o).sum(1) < -1e-12; Fo[turn] = Fo[turn][:, ::-1]; own = np.array(own); h = mesh(x, Fo, None, tag='button'); pale = np.full((len(Fo), 3, 2), PER * .51); return dict(k, P=np.r_[k['P'], k['P'][own]], F=np.r_[F, Fo], uv=np.r_[k['uv'], h['uv']], col=np.r_[k['col'], h['col']], tag=np.r_[k['tag'], h['tag']], sv=np.r_[k['sv'], pale], of=np.r_[k['of'], own]), x, np.r_[W, W[own]], np.r_[w, w[own]]
def SURF(P, F, x):
    from finish import nearest; return nearest(P, F, x)
# ---------------------------------------------------------------- the T-shirt and the shorts
def roomy(s, down=.042, wide=.13):
    """the shorts as they sit in the photo: 4 cm lower (his belt's where it was, under the T-shirt), their legs wider to the hem"""
    P = s['P'].copy(); y0 = P[:, 1].copy(); P[:, 1] -= down * ease((.93 - y0) / .20); hem = y0.min(); u = ease((.76 - y0) / (.76 - hem - .03))
    for q in (1, -1): i = (P[:, 0] - CX) * q > 0; m = i & (y0 < hem + .06); c = [(P[m, 0].min() + P[m, 0].max()) / 2, (P[m, 2].min() + P[m, 2].max()) / 2]; r = P[i, 0] - c[0]; P[i, 0] = c[0] + r * (1 + wide * u[i] * np.where(r * q > 0, 1.25, .25)); P[i, 2] = c[1] + (P[i, 2] - c[1]) * (1 + wide * .8 * u[i])
    return dict(s, P=P)
def denim(s, pic, y=.832):
    """the denim the T-shirt always hid has no picture of its own: each face up there wears the picture of the denim mirrored below that height (as tools/studio/photo/still.py)"""
    P, F, uv = s['P'], s['F'], s['uv'].copy(); f = P[F]; blue = lambda q: np.array([(lambda t: ((t[:, 2] - t[:, 0] > 18) & (t[:, 0] < 200)).mean() > .97)(pic.tri(t_)) for t_ in q]); bad = np.ptp(uv, axis=1).max(1) > .05; hi = np.where((f[..., 1].max(1) >= y) | bad)[0]; lo = np.where((f[..., 1].max(1) < y) & (f[..., 1].min(1) > .70) & ~bad)[0]; lo = lo[blue(uv[lo])]; big = np.linalg.norm(np.cross(f[lo, 1] - f[lo, 0], f[lo, 2] - f[lo, 0]), axis=1); lo = lo[big > np.percentile(big, 25)]
    m = f[hi].copy(); up = m[..., 1].max(1) >= y; m[up, :, 1] = 2 * y - m[up, :, 1]; _, near = cKDTree(f[lo].mean(1)).query(m.mean(1), k=12); left = np.arange(len(hi))
    for g in range(12):
        src = lo[near[left, g]]; a, e = f[src, 0], np.stack([f[src, 1] - f[src, 0], f[src, 2] - f[src, 0]], 2); k = np.clip(np.linalg.pinv(e) @ np.swapaxes(m[left] - a[:, None], 1, 2), -4, 5); q = uv[src, 0][:, None] + np.swapaxes(k, 1, 2) @ np.stack([s['uv'][src, 1] - s['uv'][src, 0], s['uv'][src, 2] - s['uv'][src, 0]], 1); uv[hi[left]] = q; left = left[~blue(q)]
        if not len(left): break
    uv[hi[left]] = s['uv'][lo[near[left, 0]]]; print('shorts: %d faces the T-shirt used to hide wear the denim below, %d of them a plain piece of it' % (len(hi), len(left))); return dict(s, uv=uv)
def tee_guess(t, T):
    P = t['P']; a, s, out, H, Hn = T.where(P); q = np.where(a > 0, 1, -1); e = .105; sn = np.where(s < e, s * T.TEE, e * T.TEE + (s - e) * (Hn - e * T.TEE) / (H - e)); G = T.put(P, np.clip(sn, 0, Hn), out, q); u = 1 - ease((P[:, 1] - 1.20) / .12); return G * u[:, None] + (P - [CX, 0, 0]) * (1 - u[:, None])
def settle_plain(m, G, hits, pull, bend=.012, curl=.95, lo=.8, hi=1.15, times=60, g=.01, say=None):
    s = Sheet(G, m['F'], G, lo=lo, hi=hi, bend=bend); return s.solve(times, np.broadcast_to(pull, len(G)), G, hits, g=g, curl=np.full(len(G), curl), say=say)
def rays(P, F, th, Y, c, inner=False):
    """how far out from the upright line through c a surface is, straight out at each angle (columns) and height (rows): the furthest of it, nan where there's none"""
    R = np.full(Y.shape, np.nan)
    for j, a in enumerate(th):
        d, n = V3(np.sin(a), 0, np.cos(a)), V3(np.cos(a), 0, -np.sin(a)); s = (P - c) @ n + 1e-9; f = F[(s[F].min(1) < 0) & (s[F].max(1) > 0)]; q = []
        for i, k in ((0, 1), (1, 2), (2, 0)): u, v = s[f[:, i]], s[f[:, k]]; m = u * v < 0; t = np.where(m, u / np.where(m, u - v, 1), 0)[:, None]; q.append(np.where(m[:, None], P[f[:, i]] * (1 - t) + P[f[:, k]] * t, np.nan))
        if not len(f): continue
        q = np.stack(q, 1); q = q[~np.isnan(q[..., 0])].reshape(-1, 2, 3) - c * [1, 0, 1]; r, y = q @ d, q[..., 1]; t = (Y[:, j, None] - y[:, 0]) / np.where(np.abs(y[:, 1] - y[:, 0]) < 1e-9, 1e-9, y[:, 1] - y[:, 0]); h = r[:, 0] + t * (r[:, 1] - r[:, 0]); ok = (t >= 0) & (t <= 1) & (h > .02); m = np.where(ok, h, 9).min(1) if inner else np.where(ok, h, -1).max(1); R[:, j] = np.where((m > 0) & (m < 9), m, np.nan)
    return R
def tube(t, x, pic, body, shorts, shirt, neck, dots=800.):
    """the T-shirt made again as one clean piece where the settled one lies: all round him from its hem to a little way up under the overshirt, and his front up to the neck. Its picture is the original's,
    laid on it place by place (plain where the overshirt covered it). body, shorts, shirt: (points, faces) it lies over and under"""
    c = V3(0, 0, -.01); front = np.radians(np.arange(-66, 66.1, 2.75)); back = np.radians(np.linspace(66, 294, 49)[1:-1]); th = np.r_[front, back]; nf, nt = len(front), len(th); wrap = lambda d: (d + np.pi) % (2 * np.pi) - np.pi; F = t['F']; r = rims(F, len(x)); lows = {i: x[r == i, 1].mean() for i in set(r) - {-1} if (r == i).sum() > 40}; e = np.where(r == min(lows, key=lows.get))[0]; a = np.arctan2(x[e, 0], x[e, 2] - c[2]); g = np.exp(-(wrap(a[None] - th[:, None]) / .30) ** 2 / 2); hem = (g * x[e, 1]).sum(1) / g.sum(1) - .001
    low, high = np.array([0, .3, .62, 1.]), np.linspace(0, 1, 32)[1:]; mid = .985; rim_ = r >= 0; good = F[~rim_[F].any(1)]; yn = np.full(nt, neck)
    for it in range(3): Y = np.r_[hem + low[:, None] * (mid - hem), mid + high[:, None] * (yn - mid)]; R = rays(x, good, th, Y, c); xx = np.abs(np.where(np.isnan(R[-1]), .1, R[-1]) * np.sin(th)); lo = np.fmax(np.nan_to_num(rays(*body, th, Y, c)) + .005, np.nan_to_num(rays(*shorts, th, Y, c)) + .0045); xx = np.abs(np.maximum(lo[-1], .05) * np.sin(th)); yn = neck - .024 + .060 - np.sqrt(.060 ** 2 - np.minimum(xx, .050) ** 2) - np.interp(xx, [0, .050, .058, .073], [0, 0, .022, .064])      # (a round neck: part of a ring 12 cm across, his collar over the rest)
    hi = rays(*shirt, th, Y, c, True) - .005; floor = np.nan_to_num(rays(*body, th, Y, c)) + .0015; hi = np.where(np.isnan(hi), np.inf, hi); known = ~np.isnan(R); R = np.where(known, R, np.nan); live = np.ones(R.shape, bool); live[4:, nf:] = 0; Z = np.where(known, R, np.where(np.isfinite(hi), np.minimum(lo + .006, hi), lo + .004))
    def nb(Z): w = np.pad(live, 1).astype(float); w[:, 0], w[:, -1] = w[:, -2], w[:, 1]; q = np.pad(np.where(live, Z, 0), 1); q[:, 0], q[:, -1] = q[:, -2], q[:, 1]; s_ = lambda q: q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:]; return s_(q) / np.maximum(s_(w), 1)
    for it in range(400): Z = np.where(known & live, Z, nb(Z)); Z = np.minimum(np.maximum(Z, lo), np.maximum(hi, floor))
    for it in range(4): Z = .6 * Z + .4 * nb(Z); Z = np.minimum(np.maximum(Z, lo), np.maximum(hi, floor))
    pt = lambda R, d=0: np.stack([c[0] + (R + d) * np.sin(th), Y, c[2] + (R + d) * np.cos(th)], -1); G = pt(Z); nr = len(Y); at = lambda i, j: i * nt + j % nt; Fo, sv = [], []; w = np.linalg.norm(np.roll(G[2], -1, 0) - G[2], axis=1); w[nf - 1:] = np.linalg.norm(np.roll(G[2], -1, 0) - G[2], axis=1)[nf - 1:]; U = np.r_[0, np.cumsum(w)]; V = np.r_[0, np.cumsum(np.linalg.norm(G[1:, nf // 2] - G[:-1, nf // 2], axis=1))]; tag = []
    def quad(a, b, c_, d, ua, ub, va, vb, k): Fo.extend([[a, b, c_], [a, c_, d]]); sv.extend([[[ua, va], [ub, va], [ub, vb]], [[ua, va], [ub, vb], [ua, vb]]]); tag.extend([k, k])
    for i in range(nr - 1):
        for j in range(nt if i < 3 else nf - 1): quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), U[j], U[j + 1], V[i], V[i + 1], 'tee')
    n = nr * nt; ex = [G[0] + (pt(Z, -.0022) - G)[0], G[0] + (pt(Z, -.0036) - G)[0] + [0, .012, 0]]; up = [G[-1, :nf] + (pt(Z, -.0020) - G)[-1, :nf] - [0, .0004, 0], G[-1, :nf] + (pt(Z, -.0030) - G)[-1, :nf] - [0, .008, 0]]; m = n + 2 * nt
    for j in range(nt): quad(n + (j + 1) % nt, n + j, j, (j + 1) % nt, U[j + 1], U[j], .002, 0, 'hem'), quad(n + nt + (j + 1) % nt, n + nt + j, n + j, n + (j + 1) % nt, U[j + 1], U[j], .012, .002, 'hem')
    for j in range(nf - 1): q = at(nr - 1, 0); quad(q + j, q + j + 1, m + j + 1, m + j, U[j], U[j + 1], V[-1], V[-1] - .002, 'hem'), quad(m + j, m + j + 1, m + nf + j + 1, m + nf + j, U[j], U[j + 1], V[-1] - .002, V[-1] - .01, 'hem')
    P = np.concatenate([G.reshape(-1, 3), *ex, *up]); Fo = np.array(Fo); f = P[Fo[0]]; keep = np.unique(Fo); ren = np.full(len(P), -1); ren[keep] = np.arange(len(keep)); P, Fo = P[keep], ren[Fo]; of = ren[np.r_[np.arange(n), np.arange(nt), np.arange(nt), at(nr - 1, 0) + np.arange(nf), at(nr - 1, 0) + np.arange(nf)][keep]]
    # its picture: each dot's place on it, the nearest place on the settled one, and the original's colour there
    pad = 8; W_, H_ = int(np.ceil(U[-1] * dots)) + 2 * pad, int(np.ceil(V[-1] * dots)) + 2 * pad; uu, vv = np.clip((np.arange(W_) + .5 - pad) / dots, 0, U[-1]), np.clip((np.arange(H_) + .5 - pad) / dots, 0, V[-1]); j = np.interp(uu, U, np.arange(nt + 1)); i = np.interp(vv, V, np.arange(nr)); Gw = np.concatenate([G, G[:, :1]], 1); from scipy.ndimage import map_coordinates, gaussian_filter; I, J_ = np.meshgrid(i, j, indexing='ij'); q = np.stack([map_coordinates(Gw[..., k], [I, J_], order=1) for k in range(3)], -1); on = (I < 3.02) | (J_ < nf - .98); from finish import nearest
    f, b, _, d = nearest(x, F, q[on]); uv = (t['uv'][f] * b[..., None]).sum(1); h, w_ = pic.a.shape[:2]; col = np.stack([map_coordinates(pic.a[..., k], [uv[:, 1] * h - .5, uv[:, 0] * w_ - .5], order=1, mode='nearest') for k in range(3)], -1); plain = np.abs(t['uv'][f] - t['white']).max((1, 2)) < 1e-6; ok = (d < .008) & ~plain & (col.min(1) > 165) & (col[:, 0] < 1.06 * col[:, 2]) & ~rim_[F[f]].any(1); base = np.median(col[ok], 0); C = np.zeros((H_, W_, 3)); M = np.zeros((H_, W_)); C[on] = col * ok[:, None]; M[on] = ok; M = (gaussian_filter(M, 2.5) > .97) * M; blur = lambda s_: np.stack([gaussian_filter(C[..., k] * M, s_) for k in range(3)], -1); s1 = gaussian_filter(M, 14.); fill = (blur(14.) + base * .02) / (s1 + .02)[..., None]; m_ = gaussian_filter(M, 4.) * M; m_ = np.clip((m_ - .5) * 2, 0, 1)[..., None]; img = C * m_ + fill * (1 - m_)
    far = V[-1] - vv[:, None]; band = np.exp(-((far - .0185) / .0009) ** 2) * .17 + np.where(far < .0185, .025 + .025 * np.cos(2 * np.pi * uu[None] / .0021), 0); img = img * (1 - band * (np.interp(uu, U, np.r_[0:nt + 1.]) < nf - 1)[None])[..., None]      # (the ribbed band at the neck, and its seam)
    print('T-shirt made again: %d points, %d triangles, hem %.3f to %.3f up, %.0f%% of its picture the original' % (len(P), len(Fo), hem.min(), hem.max(), 100 * ok.mean()) + ', the rest plain (%d %d %d)' % tuple(base)); o = mesh(P, Fo, np.zeros((len(Fo), 3, 2)), tag='tee'); return dict(o, tag=np.array(tag), sv=np.array(sv), img=img.clip(0, 255).astype(np.uint8), img_at=(pad / dots, pad / dots, dots), of=of), P
def waist(m, x, folk, top, rings=6):
    """the shorts carried up from where the original's stop (under the T-shirt) to his belly button, on denim from just below, turned over"""
    F = m['F']; n = len(x); u, c = skin.edge_count(F); S = {tuple(e) for e in u[c == 1].tolist()}; D = np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]; hi = x[:, 1].max(); e = np.array([d for d in D.tolist() if tuple(sorted(d)) in S and min(x[d[0], 1], x[d[1], 1]) > hi - .045]); v = np.unique(e); at = {int(a): i for i, a in enumerate(v)}; k = len(v); R = []; mid = x[F].mean(1); fc = cKDTree(mid); y0 = x[v, 1]
    body = folk.trunk
    for i in range(1, rings + 1):
        f = i / rings; p = x[v].copy(); p[:, 1] = y0 + (top - y0) * f
        for _ in range(3): h, nn, _d = body.near(p); nn = unit(nn * [1, 0, 1]); want = np.maximum(.006, (1 - ease(f * 1.15)) * .05); p = p - nn * np.maximum(h - want, 0)[:, None] + nn * np.maximum(.006 - h, 0)[:, None]; p[:, 1] = y0 + (top - y0) * f
        R.append(p)
    ix = lambda a, r: a if r == 0 else n + (r - 1) * k + at[int(a)]; Fn = [t for a, b in e.tolist() for r in range(rings) for t in ([ix(b, r), ix(a, r), ix(a, r + 1)], [ix(b, r), ix(a, r + 1), ix(b, r + 1)])]; X = np.r_[x, np.concatenate(R)]; Un = []
    for t in Fn:      # (each new face wears the denim as far below the edge as it is above it)
        p = X[t].copy(); p[:, 1] = 2 * hi - .02 - p[:, 1]; g = fc.query(p.mean(0))[1]; a, b, d = x[F[g]]; q = np.linalg.lstsq(np.stack([b - a, d - a], 1), (p - a).T, rcond=None)[0].T; q = np.clip(q, 0, 1); q = q / np.maximum(q.sum(1, keepdims=True), 1); w = m['uv'][g]; Un.append(w[0] + q @ np.stack([w[1] - w[0], w[2] - w[0]]))
    h = mesh(X, np.array(Fn), np.array(Un), tag='waist'); return dict(m, P=X, F=np.r_[F, h['F']], uv=np.r_[m['uv'], h['uv']], col=np.r_[m['col'], h['col']], tag=np.r_[m['tag'], h['tag']]), X
# ---------------------------------------------------------------- how each piece follows his bones
def height_share(man, y):
    J = man.J; st = lambda a, w: ease((y - J[a][1] + w) / (2 * w)); a, c, d = st('spine_01', .07), st('spine_02', .075), st('chest', .09); W = np.zeros((len(y), len(man.names))); W[:, man.at['hips']] = 1 - a; W[:, man.at['spine_01']] = a - np.minimum(a, c); W[:, man.at['spine_02']] = np.minimum(a, c) - np.minimum(c, d); W[:, man.at['chest']] = np.minimum(c, d); return W
def near_share(man, Q, x, on, k=10, soft=.015):
    q = Q[man.one]; W = man.W[man.one]; i = np.where(on)[0]; d, j = cKDTree(q[i]).query(x, k=k); g = 1 / (d + soft) ** 2; g /= g.sum(1, keepdims=True); return (W[i][j] * g[..., None]).sum(1)
def follow_shirt(man, Q, m, x, w, lap=.55):      # (lap: how much its hem, that lies on his thighs, goes with them)
    a = man.W[man.one][:, man.arms].sum(1); up = ease((x[:, 1] - 1.22) / .10)[:, None]; body_ = near_share(man, Q, x, a < .5); body_[:, man.arms] *= .6; L = [i for q in man.legs.values() for i in q]; body_[:, L] = 0; body_ /= body_.sum(1, keepdims=True); W = height_share(man, x[:, 1]) * (1 - up) + body_ * up; s = near_share(man, Q, x, a > .5); t = w[:, None]; l = lap * ease((.96 - x[:, 1]) / .10) * (1 - w); q = ease((x[:, 0] + .05) / .10); W *= 1 - l[:, None]; W[:, man.at['thigh_l']] += l * q; W[:, man.at['thigh_r']] += l * (1 - q); W = W * (1 - t) + s * t; A = around(m['F'], len(x)); r = rim(m['F'], len(x))
    for _ in range(25): W = W + .5 * (A @ W - W)
    return W
def follow_shorts(man, Q, m, x, lift=.25):
    a = man.W[man.one][:, man.arms].sum(1); W = near_share(man, Q, x, a < .2, 16, .03); A = around(m['F'], len(x)); T = height_share(man, x[:, 1]); u = ease((x[:, 1] - .86) / .05)[:, None]; W[:, man.arms] = 0; W /= W.sum(1, keepdims=True); W = W * (1 - u) + T * u
    for _ in range(40): W = W + .5 * (A @ W - W)
    hem = x[:, 1].min(); l = lift * ease((hem + .075 - x[:, 1]) / .065) * ease((.02 - x[:, 2]) / .06); W *= 1 - l[:, None]; q = x[:, 0] > 0; W[q, man.at['shin_l']] += l[q]; W[~q, man.at['shin_r']] += l[~q]; return W      # (the back of each hem rides up a little on his calf when his knee bends)
def four(W): i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w /= w.sum(1, keepdims=True); o = np.zeros_like(W); np.put_along_axis(o, i, w, 1); return o
def dress(body, say=20):
    man = Man(body); up_ = np.linalg.norm(man.J['forearm_l'] - man.J['upperarm_l']); long_ = up_ > .22; grow = up_ / .193 if long_ else 1.; M = man.stand(ARMS_OUT, LEGS_OUT); Q = man.wear(man.P, man.W, M); folk = Folk(man, Q, M); O = K.original(ROOT + '/assets/tommy.glb'); pic = Picture(ROOT + '/assets/tommy.glb'); T = Trunk(O); shirt, tee = own_pieces(O, pic); shirt = panels(sleeve_seam(shirt)); out = {}
    # the shorts: as they were, their legs over his
    s = roomy(denim(O['shorts'], pic)); G = s['P'] - [CX, 0, 0]; one = lambda n: np.ones(n, bool); x = settle_plain(s, G, lambda x: [folk.trunk.hit(x, one(len(x)), .006)], 1500.); print('shorts moved by at most %.0f mm' % (1000 * np.linalg.norm(x - G, axis=1).max())); s, x = waist(s, x, folk, WAIST); out['shorts'] = dict(s, x=x, W=four(follow_shorts(man, Q, s, x)))
    # the T-shirt
    pants = Solid(x, s['F']); G = tee_guess(tee, T); x = settle_plain(tee, G, lambda x: [folk.trunk.hit(x, one(len(x)), .004), pants.hit(x, x[:, 1] < WAIST + .02, .004)], 900.); print('T-shirt moved by at most %.0f mm' % (1000 * np.linalg.norm(x - G, axis=1).max())); tx = x
    # the overshirt
    k, seam = shirt_cut(shirt, T); k = longer(k, grow); k = risen(k, HEM_UP if long_ else 0.); pr = chains(k, seam, T); k = level(k, pr); k = dict(k, W=None); k, sp = sew(k, pr); G, w = shirt_guess(k, T, man, M); under = Solid(tx, tee['F'])
    sh = settle_shirt(k, G, w, sp, folk, say=say, more=[lambda x, w: under.hit(x, (w < .5) & (x[:, 1] < 1.37), .005)]); sh.x = ironed(k, sh.x, w, sp); I, J, T_, J2 = sp; gap = lambda x: np.linalg.norm(x[J] * (1 - T_)[:, None] + x[J2] * T_[:, None] - x[I], axis=1); g0 = gap(sh.x).max()
    for _ in range(12): d = sh.x[J] * (1 - T_)[:, None] + sh.x[J2] * T_[:, None] - sh.x[I]; sh.x[I] += .45 * d      # (the seams closed)
    print('seams: at most %.1f mm open, now %.2f' % (1000 * g0, 1000 * gap(sh.x).max())); real = k['tag'] != 'seam'; U, Si, V = np.linalg.svd(np.stack([g @ sh.x for g in sh.G], 2), full_matrices=False); A = sh.A; st = lambda v, p: np.interp(p, np.cumsum(A[np.argsort(v)]) / A.sum(), np.sort(v)); print('overshirt: a check is at most this much longer (half, nine tenths, 99 of 100): %.2f %.2f %.2f; shorter: %.2f %.2f %.2f' % tuple([st(Si[:, 0], p) for p in (.5, .9, .99)] + [st(Si[:, 1], p) for p in (.5, .1, .01)]))
    k, sx, w, sp = skirted(k, cuffed(k, sh.x, w, M, man), w, sp); body_f = k['F'][(k['tag'] != 'seam') & (w[k['F']].max(1) < .4)]
    q = Q[man.one]; ar = man.W[man.one][:, man.arms].sum(1); tee, x = tube(tee, tx, pic, (q, man.Fw[ar[man.Fw].max(1) < .5]), (out['shorts']['x'], out['shorts']['F']), (sx, body_f), tee['neck']); out['tee'] = dict(tee, x=x, W=four(follow_shirt(man, Q, tee, x, np.zeros(len(x)))))
    k['sv'] = threads(k, sx, w, man, M); k, hx, hW, w = turned_in(k, sx, follow_shirt(man, Q, k, sx, w), w); k, hx, hW, w = buttons(k, hx, hW, w); out['shirt'] = dict(k, x=hx, w=w, sew=sp, W=four(hW)); return man, M, Q, folk, out
ARMS_OUT, LEGS_OUT, WAIST, HEM_UP = 20., 3., 1.0, .018
def risen(k, up): P = k['P'].copy(); P[:, 1] += up * ease((1.24 - P[:, 1]) / .30) * (np.abs(P[:, 0] - CX) < .26); return dict(k, P=P)      # (the hem a hand above the T-shirt's, as it is in the photo)
def bind(man, M, o):
    """a piece as it's kept in the file: its points as the bones are bound, and which way they face"""
    F = o['F']; N = skin.normals(o['x'], F); A = np.einsum('vb,bij->vij', o['W'], man.full(M))[:, :, :3]; return dict(o, B=man.bare(o['x'], o['W'], M), NB=unit(np.linalg.solve(A, N[..., None])[..., 0]))
def slim4(W): i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); return i, w / w.sum(1, keepdims=True)
if __name__ == '__main__':
    body, X = sys.argv[1:3]; man, M, Q, folk, out = dress(body, 0); out = {k: bind(man, M, o) for k, o in out.items()}; pickle.dump(dict(out=out, M=M, Q=Q), open(X + '/clothes.pkl', 'wb')); P, F, J, W, n = [], [], [], [], 0
    for k, o in out.items(): f = o['F'] if k != 'shirt' else o['F'][o['w'][o['F']].max(1) < .25]; c = o['x'][f]; q = c.mean(1) * [1, 0, 1]; f = f[(unit(np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0])) * unit(q)).sum(1) > .4]; i, w = slim4(o['W']); P.append(o['B']); F.append(f + n); J.append(i); W.append(w); n += len(i)
    np.savez(X + '/clothes.npz', P=np.concatenate(P), F=np.concatenate(F), Jo=np.concatenate(J), W=np.concatenate(W)); print({k: len(o['F']) for k, o in out.items()}, 'triangles')
