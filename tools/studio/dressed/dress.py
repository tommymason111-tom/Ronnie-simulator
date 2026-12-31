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
#   (his own clothes' size, however slim the body in them: as deep as they were, as wide as they were at the hem; only up beside his elbows, where his arms hang, narrower)
SHAPE = np.array([[.84, .217, .162, -.156], [.90, .216, .162, -.155], [1.00, .189, .158, -.150], [1.08, .169, .152, -.143], [1.17, .161, .141, -.132], [1.22, .161, .137, -.126]])
BOXY = np.array([[.84, .203, .158, -.150], [.90, .203, .158, -.149], [1.00, .196, .155, -.145], [1.08, .184, .149, -.139], [1.17, .171, .140, -.131], [1.22, .167, .137, -.126]])      # (on his arms as they are in the photo, longer: the elbows hang lower, so it falls straight, as it does there)
def outline_new(shape=SHAPE, n=2.35):
    from scipy.interpolate import PchipInterpolator as Pc
    a, f, b = (Pc(shape[:, 0], shape[:, i])(YS)[:, None] for i in (1, 2, 3)); s, c = np.sin(AN)[None], np.cos(AN)[None]; d = np.where(c > 0, f, -b); mid = 0; return smoothed((np.abs(s / a) ** n + np.abs(c / d) ** n) ** (-1 / n), 1, 3)
class Trunk:
    """from the original's outline to the new one, along the cloth: the same distance along it from the middle of his front, and from the middle of his back"""
    def __init__(s, O, shape=SHAPE):
        s.old, s.new = outline_old(O), outline_new(shape); s.so, s.sn = s.along(s.old), s.along(s.new); s.TEE = .86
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
    x = np.abs(P[:, 0] - CX); u = 1 - ease((P[:, 1] - 1.20) / .12); top = P - [CX, 0, 0]; top[:, 1] -= .024 * ease((x - .07) / .06) * ease((P[:, 1] - 1.28) / .06); G = W_ * u[:, None] + top * (1 - u[:, None])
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

# ---------------------------------------------------------------- the picture: what colour a face is, and a face that borrows its neighbour's piece of it
class Picture:
    def __init__(s, glb):
        import io; from PIL import Image; s.a = np.array(Image.open(io.BytesIO(skin.load_glb(glb)['images'][1])).convert('RGB')).astype(float)
    def of(s, m): b = np.array([[2, 2, 2], [4, 1, 1], [1, 4, 1], [1, 1, 4]]) / 6; h, w, _ = s.a.shape; return np.mean([s.a[np.clip((p[:, 1] * h).astype(int), 0, h - 1), np.clip((p[:, 0] * w).astype(int), 0, w - 1)] for p in (np.einsum('fkc,k->fc', m['uv'], q) for q in b)], 0)
def borrow(m, bad):
    """bad faces wear the piece of picture on the good face next to them"""
    P, F, uv = m['P'], m['F'], m['uv'].copy(); good = np.where(~bad)[0]; c = P[F].mean(1); big = np.linalg.norm(np.cross(P[F[good, 1]] - P[F[good, 0]], P[F[good, 2]] - P[F[good, 0]]), axis=1); good = good[big > np.percentile(big, 20)]; _, i = cKDTree(c[good]).query(c[bad])
    for f, g in zip(np.where(bad)[0], good[i]):
        a, b, d = P[F[g]]; e = np.stack([b - a, d - a], 1); k = np.linalg.lstsq(e, (P[F[f]] - a).T, rcond=None)[0].T; k = np.clip(k, .03, .94); t = k.sum(1); k = np.where((t > .97)[:, None], k * (.97 / np.maximum(t, 1e-9))[:, None], k); uv[f] = uv[g][0] + k @ np.stack([uv[g][1] - uv[g][0], uv[g][2] - uv[g][0]])
    return dict(m, uv=uv)
def rims(F, n):
    """the open edges, each a set of points joined up: (which one each point is on, -1: none)"""
    u, c = skin.edge_count(F); e = u[c == 1]; l = skin.pieces(n, np.c_[e, e[:, 1]]); o = np.full(n, -1); v = np.unique(e); o[v] = l[v]; return o
def outer(m, at, keep=None, k=.0):
    """without the faces that look inwards (hems and edges turned in: a second layer that shows through the first). at: the middle each face should look away from"""
    f = m['P'][m['F']]; c = f.mean(1); n = unit(np.cross(f[:, 1] - f[:, 0], f[:, 2] - f[:, 0])); on = (n * unit(c - at(c))).sum(1) > k; on = on if keep is None else on | keep(c); q = take(m, on); l = skin.pieces(len(q['P']), q['F'])[q['F'][:, 0]]; q = take(q, l == np.argmax(np.bincount(l))); print('  %d turned-in faces left out' % (len(on) - len(q['F']))); return dict(m, **q)
def own_tee(t, pic):
    """the T-shirt that shows: its sides trimmed back a little (the overshirt's shadow is printed along them), a clean neckline, nothing printed on it but itself"""
    big = lambda k: (lambda l: take(k, l == np.argmax(np.bincount(l))))(skin.pieces(len(k['P']), k['F'])[k['F'][:, 0]]); c = pic.of(t); k = big(take(t, ~(c[:, 0] > c[:, 2] * 1.22))); P = k['P']; r = rims(k['F'], len(P)); lows = {i: P[r == i, 1].mean() for i in set(r) - {-1} if (r == i).sum() > 40}; hem = min(lows, key=lows.get); top = (P[:, 1] > 1.374) & (np.abs(P[:, 0] - .012) < .046); e = (r >= 0) & np.isin(r, list(lows)) & (r != hem) & ~top; d = cKDTree(P[e]).query(P)[0]
    yn = np.median(P[(r >= 0) & top, 1]); f = np.minimum(d - .0055, np.interp(np.abs(P[:, 0] - .012), [0, .03, .06], [yn - .003, yn - .001, yn + .008]) - P[:, 1]); k, f = split(k, f, .1); k = big(take(k, f[k['F']].sum(1) > 0)); c = pic.of(k); off = (c.min(1) < 150) | (c[:, 0] > 1.08 * c[:, 2]); i = np.argmin(np.linalg.norm(k['P'][k['F']].mean(1) - [.02, 1.02, .16], axis=1)); k['white'] = k['uv'][i].mean(0); k['uv'] = np.where(off[:, None, None], k['white'], k['uv']); print('T-shirt: %d faces with something else printed on them; its neck %.3f up' % (off.sum(), yn)); k = outer(k, lambda c: np.c_[c[:, 0] * .5, c[:, 1], c[:, 2] * 0 - .0]); return k
def own_pieces(O, pic):
    """the three garments made ready: no lining with his arm printed on it, straight cuffs, the skin at the T-shirt's neck gone, no pale line down the overshirt's front edges"""
    s, t = K.unlined(O['shirt']), O['tee']; tee = own_tee(t, pic)
    for q in (1, -1):      # (each cuff cut straight, just inside its frayed edge)
        r = rim(s['F'], len(s['P'])) & ((s['P'][:, 0] - CX) * q > .29); e = s['P'][r]; g = np.c_[np.ones(len(e)), e[:, 1] - 1.335, e[:, 2] + .03]; v = (e[:, 0] - CX) * q; w = np.linalg.lstsq(g, v, rcond=None)[0]
        for _ in range(8): d = v - g @ w; h = 1 / (np.abs(d) + .003); w = np.linalg.lstsq(g * h[:, None], v * h, rcond=None)[0]
        print('cuff', q, 'reaches %.3f, slant %.2f %.2f, frayed by %.1f mm' % (w[0], w[1], w[2], 1000 * np.abs(v - g @ w).max())); P = s['P']; f = w[0] + w[1] * (P[:, 1] - 1.335) + w[2] * (P[:, 2] + .03) - .007 - (P[:, 0] - CX) * q; f = np.where(((P[:, 0] - CX) * q > .26) & (P[:, 1] > 1.17), f, 1.); s, f = split(s, f, .1); s = take(s, f[s['F']].sum(1) > 0)
    l = skin.pieces(len(s['P']), s['F'])[s['F'][:, 0]]; s = take(s, l == np.argmax(np.bincount(l))); c = pic.of(s); mid = s['P'][s['F']].mean(1); r = rim(s['F'], len(s['P'])); A = around(s['F'], len(r)); near = r.astype(float)
    for _ in range(3): near = np.maximum(near, (A @ near > 0).astype(float))
    pale = (c[:, 2] > c[:, 0] * .95) & (c[:, 1] > 95) & (mid[:, 2] > .0) & (np.abs(mid[:, 0]) < .15) & (near[s['F']].min(1) > 0); skin_ = ((c[:, 0] > 1.3 * c[:, 1]) & (c[:, 1] > c[:, 2] * 1.04)) | ((np.abs(mid[:, 0]) > .28) & (c[:, 1] > c[:, 2] * .97) & (c[:, 0] > 1.12 * c[:, 1])); print('overshirt: faces with the T-shirt or his skin printed on them', pale.sum(), skin_.sum()); s = borrow(s, pale | skin_); return outer(s, lambda c: np.c_[np.clip(c[:, 0], -.10, .10), c[:, 1] * 1., c[:, 2] * 0 - .01], keep=lambda c: (c[:, 1] > 1.22) | (c[:, 2] < .02), k=-.05), tee
# ---------------------------------------------------------------- the sleeves: as much longer as his arms are
SEAM = .207      # (where the sleeve is sewn on, a little down the arm: the overshirt's shoulders are dropped)
def sleeve_seam(s):
    """the sleeves' faces marked, cut clean along the seam"""
    P = s['P']; x = np.abs(P[:, 0] - CX); f = np.where(P[:, 1] > 1.19, x - SEAM - .35 * np.maximum(1.27 - P[:, 1], 0), -.1); s, f = split(s, f, .15); on = f[s['F']].sum(1) > 0; t = s['tag'].copy(); t[on] = 'sleeve'; return dict(s, tag=t)
def longer(k, grow):
    """the sleeve made longer from its seam down, so that shoulder to cuff is `grow` times what it was"""
    P = k['P'].copy(); x = np.abs(P[:, 0] - CX); r = (P[:, 1] > 1.19) & (x > SEAM); end = .360; g = ((end - S0[0]) * grow + S0[0] - SEAM) / (end - SEAM); P[r, 0] = CX + np.sign(P[r, 0] - CX) * (SEAM + (x[r] - SEAM) * g); print('sleeves %.0f mm longer' % (1000 * (end - SEAM) * (g - 1))); return dict(k, P=P)
def sleeve_cloth(k):
    """each sleeve face's place on the plain check, in metres: (across: round the arm from the top of it, down: along it). Measured along the cloth, so the check is square and the size it was"""
    P = evened(k['P'], k['F'][k['tag'] != 'seam'], 40); on = k['tag'] == 'sleeve'; sv = np.full((len(on), 3, 2), np.nan); c = np.array([1.332, -.030]); g = np.linspace(-np.pi, np.pi, 61); wrap = lambda d: (d + np.pi) % (2 * np.pi) - np.pi
    for q in (1, -1):
        f = np.where(on & ((P[k['F']][:, :, 0].mean(1) - CX) * q > 0))[0]; v = np.unique(k['F'][f]); x = (P[v, 0] - CX) * q; a = np.arctan2(P[v, 2] - c[1], P[v, 1] - c[0]); r = np.hypot(P[v, 2] - c[1], P[v, 1] - c[0]); xs = np.linspace(x.min() + .01, x.max() - .01, 9); L = []
        for u in xs: h = np.exp(-((x - u) / .02) ** 2 / 2)[None] * np.exp(-(wrap(a[None] - g[:, None]) / .16) ** 2 / 2); R = (h * r).sum(1) / np.maximum(h.sum(1), 1e-9); d = np.hypot(np.gradient(R, g), R); l = np.r_[0, np.cumsum((d[1:] + d[:-1]) / 2 * np.diff(g))]; L.append(l - l[30])
        L = np.array(L); m = {int(i): j for j, i in enumerate(v)}; T = np.array([[m[int(i)] for i in t] for t in k['F'][f]]); A = a[T]; A = A[:, :1] + wrap(A - A[:, :1]); A = A - 2 * np.pi * (A.mean(1, keepdims=True) > np.pi) + 2 * np.pi * (A.mean(1, keepdims=True) < -np.pi); i = np.clip((x[T] - xs[0]) / (xs[1] - xs[0]), 0, 7.999); i0 = i.astype(int); w = i - i0; full = L[:, -1] - L[:, 0]
        j = (np.clip(A, -np.pi, np.pi) + np.pi) / (2 * np.pi) * 60; j0 = np.minimum(j.astype(int), 59); y = j - j0; look = lambda i_: L[i_, j0] * (1 - y) + L[i_, j0 + 1] * y; over = A - np.clip(A, -np.pi, np.pi); rad = (full[i0] / (2 * np.pi)); sv[f, :, 0] = look(i0) * (1 - w) + look(np.minimum(i0 + 1, 8)) * w + over * rad; sv[f, :, 1] = x[T] - SEAM
    return sv
def hem_in(k, x, W, w, M, man, deep=.012):
    """the sleeves' edge turned in, so it has a thickness"""
    F = k['F']; n = len(x); N = skin.normals(x, F); u, c = skin.edge_count(F); S = {tuple(e) for e in u[c == 1].tolist()}; D = np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]; e = np.array([d for d in D.tolist() if tuple(sorted(d)) in S and w[d[0]] > .97 and w[d[1]] > .97]); v = np.unique(e); at = {int(a): i for i, a in enumerate(v)}; up = np.zeros((len(v), 3)); inn = np.zeros((len(v), 3)); x = x.copy(); ea = np.array([[at[int(a)], at[int(b)]] for a, b in e]); nb = coo_matrix((np.ones(2 * len(ea)), (np.r_[ea[:, 0], ea[:, 1]], np.r_[ea[:, 1], ea[:, 0]])), shape=(len(v),) * 2).tocsr(); nb = diags(1 / np.asarray(nb.sum(1)).ravel()) @ nb
    for _ in range(6): x[v] = x[v] + .5 * (nb @ x[v] - x[v])
    for q, b in ((1, '_l'), (-1, '_r')): i = x[v, 0] * q > 0; o = M[man.at['upperarm' + b], :, 3]; up[i] = unit(o - M[man.at['forearm' + b], :, 3]); r = x[v][i] - x[v][i].mean(0); inn[i] = -unit(r - (r @ up[i][0])[:, None] * up[i][0])
    R = [x[v] + inn * .002, x[v] + inn * .0035 + up * deep]; m = len(v); ix = lambda a, r: a if r == 0 else n + (r - 1) * m + at[int(a)]; ends = {}
    for f in np.where(k['tag'] == 'sleeve')[0]:
        for c_ in range(3): ends[int(F[f, c_])] = k['sv'][f, c_]
    Fn, Sn = [], []
    for a, b in e.tolist():
        for r in (0, 1): sa, sb = ends.get(a, np.zeros(2)), ends.get(b, np.zeros(2)); d = lambda z, i: z + [0, -deep * (i == 2) + .001 * (i == 1)]; Fn += [[ix(b, r), ix(a, r), ix(a, r + 1)], [ix(b, r), ix(a, r + 1), ix(b, r + 1)]]; Sn += [[d(sb, r), d(sa, r), d(sa, r + 1)], [d(sb, r), d(sa, r + 1), d(sb, r + 1)]]
    h = mesh(np.r_[x, R[0], R[1]], np.array(Fn), None, tag='hem'); return dict(k, P=np.r_[k['P'], k['P'][v], k['P'][v]], F=np.r_[F, h['F']], uv=np.r_[k['uv'], h['uv']], col=np.r_[k['col'], h['col']], tag=np.r_[k['tag'], h['tag']], sv=np.r_[k['sv'], np.array(Sn)]), h['P'], np.r_[W, W[v], W[v]], np.r_[w, w[v], w[v]]
# ---------------------------------------------------------------- the T-shirt and the shorts
def tee_guess(t, T):
    P = t['P']; a, s, out, H, Hn = T.where(P); q = np.where(a > 0, 1, -1); e = .105; sn = np.where(s < e, s * T.TEE, e * T.TEE + (s - e) * (Hn - e * T.TEE) / (H - e)); G = T.put(P, np.clip(sn, 0, Hn), out, q); u = 1 - ease((P[:, 1] - 1.20) / .12); return G * u[:, None] + (P - [CX, 0, 0]) * (1 - u[:, None])
def settle_plain(m, G, hits, pull, bend=.012, curl=.95, lo=.8, hi=1.15, times=60, g=.01, say=None):
    s = Sheet(G, m['F'], G, lo=lo, hi=hi, bend=bend); return s.solve(times, np.broadcast_to(pull, len(G)), G, hits, g=g, curl=np.full(len(G), curl), say=say)
def beyond(m, x, solid, white, on, steps=4, step=.012, sink=.4, off=.004, over=None, below=None):
    """a piece carried on past its edge (on: which edge points), along the body under what's worn over it, in plain cloth"""
    F = m['F']; n = len(x); N = skin.normals(x, F); u, c = skin.edge_count(F); S = {tuple(e) for e in u[c == 1].tolist()}; D = np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]; e = np.array([d for d in D.tolist() if tuple(sorted(d)) in S and on[d[0]] and on[d[1]]]); v = np.unique(e); at = {int(a): i for i, a in enumerate(v)}; out = np.zeros((n, 3)); t = unit(x[e[:, 1]] - x[e[:, 0]]); o = np.cross(t, N[e].mean(1)); [np.add.at(out, e[:, k], o) for k in (0, 1)]; d = unit(out[v])
    nb = coo_matrix((np.ones(2 * len(e)), (np.r_[[at[int(a)] for a in e[:, 0]], [at[int(a)] for a in e[:, 1]]], np.r_[[at[int(a)] for a in e[:, 1]], [at[int(a)] for a in e[:, 0]]])), shape=(len(v),) * 2).tocsr(); nb = diags(1 / np.asarray(nb.sum(1)).ravel()) @ nb
    for _ in range(6): d = unit(.5 * d + .5 * (nb @ d))
    R = [x[v]]; h0 = solid.near(x[v])[0]
    for i in range(1, steps + 1): p = R[-1] + d * step; h, nn, _ = solid.near(p); w = np.maximum(off, h0 - np.where(p[:, 1] < .97, 0, sink * step * i + .003)); p = p + nn * (w - h)[:, None]; p = .6 * p + .4 * (nb @ p); h, nn, _ = over.near(p); p = p + nn * np.where((p[:, 1] < WAIST) & (h > -.05), np.maximum(.004 - h, 0), 0)[:, None]; h, nn, far = below.near(p); p = p - nn * np.where((np.abs(h) < .03) & (far < .035), np.maximum(h + .0045, 0), 0)[:, None]; d = unit(p - R[-1]); R.append(p)
    k = len(v); ix = lambda a, r: a if r == 0 else n + (r - 1) * k + at[int(a)]; Fn = [t for a, b in e.tolist() for r in range(steps) for t in ([ix(b, r), ix(a, r), ix(a, r + 1)], [ix(b, r), ix(a, r + 1), ix(b, r + 1)])]
    h = mesh(np.r_[x, np.concatenate(R[1:])], np.array(Fn), np.tile(white, (len(Fn), 3, 1)), tag='under'); return dict(m, P=h['P'], F=np.r_[F, h['F']], uv=np.r_[m['uv'], h['uv']], col=np.r_[m['col'], h['col']], tag=np.r_[m['tag'], h['tag']]), h['P']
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
def follow_shirt(man, Q, m, x, w, say=0):
    a = man.W[man.one][:, man.arms].sum(1); up = ease((x[:, 1] - 1.22) / .10)[:, None]; body_ = near_share(man, Q, x, a < .5); body_[:, man.arms] *= .6; L = [i for q in man.legs.values() for i in q]; body_[:, L] = 0; body_ /= body_.sum(1, keepdims=True); W = height_share(man, x[:, 1]) * (1 - up) + body_ * up; s = near_share(man, Q, x, a > .5); t = w[:, None]; W = W * (1 - t) + s * t; A = around(m['F'], len(x)); r = rim(m['F'], len(x))
    for _ in range(25): W = W + .5 * (A @ W - W)
    return W
def follow_shorts(man, Q, m, x):
    a = man.W[man.one][:, man.arms].sum(1); W = near_share(man, Q, x, a < .2, 16, .03); A = around(m['F'], len(x)); T = height_share(man, x[:, 1]); u = ease((x[:, 1] - .86) / .05)[:, None]; W[:, man.arms] = 0; W /= W.sum(1, keepdims=True); W = W * (1 - u) + T * u
    for _ in range(40): W = W + .5 * (A @ W - W)
    return W
def four(W): i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w /= w.sum(1, keepdims=True); o = np.zeros_like(W); np.put_along_axis(o, i, w, 1); return o
def dress(body, say=20):
    man = Man(body); up_ = np.linalg.norm(man.J['forearm_l'] - man.J['upperarm_l']); long_ = up_ > .22; grow = up_ / .193 if long_ else 1.; M = man.stand(ARMS_OUT, LEGS_OUT); Q = man.wear(man.P, man.W, M); folk = Folk(man, Q, M); O = K.original(ROOT + '/assets/tommy.glb'); pic = Picture(ROOT + '/assets/tommy.glb'); T = Trunk(O, BOXY if long_ else SHAPE); shirt, tee = own_pieces(O, pic); shirt = sleeve_seam(shirt); out = {}
    # the shorts: as they were, their legs over his
    s = O['shorts']; G = s['P'] - [CX, 0, 0]; one = lambda n: np.ones(n, bool); x = settle_plain(s, G, lambda x: [folk.trunk.hit(x, one(len(x)), .006)], 1500.); print('shorts moved by at most %.0f mm' % (1000 * np.linalg.norm(x - G, axis=1).max())); s, x = waist(s, x, folk, WAIST); out['shorts'] = dict(s, x=x, W=four(follow_shorts(man, Q, s, x)))
    # the T-shirt
    pants = Solid(x, s['F']); G = tee_guess(tee, T); x = settle_plain(tee, G, lambda x: [folk.trunk.hit(x, one(len(x)), .004), pants.hit(x, x[:, 1] < WAIST + .02, .004)], 900.); print('T-shirt moved by at most %.0f mm' % (1000 * np.linalg.norm(x - G, axis=1).max())); tx = x
    # the overshirt
    k, seam = shirt_cut(shirt, T); k = longer(k, grow); k = risen(k, HEM_UP if long_ else 0.); pr = chains(k, seam, T); k = level(k, pr); k = dict(k, W=None); k, sp = sew(k, pr); G, w = shirt_guess(k, T, man, M); under = Solid(tx, tee['F'])
    sh = settle_shirt(k, G, w, sp, folk, say=say, more=[lambda x, w: under.hit(x, (w < .5) & (x[:, 1] < 1.37), .005)]); real = k['tag'] != 'seam'; body_f = k['F'][real & (w[k['F']].max(1) < .4)]; U, Si, V = np.linalg.svd(np.stack([g @ sh.x for g in sh.G], 2), full_matrices=False); A = sh.A; st = lambda v, p: np.interp(p, np.cumsum(A[np.argsort(v)]) / A.sum(), np.sort(v)); print('overshirt: a check is at most this much longer (half, nine tenths, 99 of 100): %.2f %.2f %.2f; shorter: %.2f %.2f %.2f' % tuple([st(Si[:, 0], p) for p in (.5, .9, .99)] + [st(Si[:, 1], p) for p in (.5, .1, .01)]))
    P = tee['P']; r = rims(tee['F'], len(P)); lows = {i: P[r == i, 1].mean() for i in set(r) - {-1} if (r == i).sum() > 40}; print('T-shirt edges:', {round(float(v), 3): int((r == i).sum()) for i, v in lows.items()}); on = (r >= 0) & (r != min(lows, key=lows.get)) & (P[:, 1] < 1.36) & (np.bincount(r + 1)[r + 1] > 60); tee, x = beyond(tee, tx, folk.trunk, tee['white'], on, over=pants, below=Solid(sh.x, body_f)); out['tee'] = dict(tee, x=x, W=four(follow_shirt(man, Q, tee, x, np.zeros(len(x)))))
    k['sv'] = sleeve_cloth(k); k, hx, hW, w = hem_in(k, sh.x, follow_shirt(man, Q, k, sh.x, w), w, M, man); out['shirt'] = dict(k, x=hx, w=w, sew=sp, W=four(hW)); return man, M, Q, folk, out
ARMS_OUT, LEGS_OUT, WAIST, HEM_UP = 14., 3., 1.0, .018
def risen(k, up): P = k['P'].copy(); P[:, 1] += up * ease((1.24 - P[:, 1]) / .30) * (np.abs(P[:, 0] - CX) < .26); return dict(k, P=P)      # (the hem a hand above the T-shirt's, as it is in the photo)
def bind(man, M, o):
    """a piece as it's kept in the file: its points as the bones are bound, and which way they face"""
    F = o['F']; N = skin.normals(o['x'], F); A = np.einsum('vb,bij->vij', o['W'], man.full(M))[:, :, :3]; return dict(o, B=man.bare(o['x'], o['W'], M), NB=unit(np.linalg.solve(A, N[..., None])[..., 0]))
def slim4(W): i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); return i, w / w.sum(1, keepdims=True)
if __name__ == '__main__':
    body, X = sys.argv[1:3]; man, M, Q, folk, out = dress(body, 0); out = {k: bind(man, M, o) for k, o in out.items()}; pickle.dump(dict(out=out, M=M, Q=Q), open(X + '/clothes.pkl', 'wb')); P, F, J, W, n = [], [], [], [], 0
    for k, o in out.items(): f = o['F'] if k != 'shirt' else o['F'][o['w'][o['F']].max(1) < .25]; c = o['x'][f]; q = c.mean(1) * [1, 0, 1]; f = f[(unit(np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0])) * unit(q)).sum(1) > .4]; i, w = slim4(o['W']); P.append(o['B']); F.append(f + n); J.append(i); W.append(w); n += len(i)
    np.savez(X + '/clothes.npz', P=np.concatenate(P), F=np.concatenate(F), Jo=np.concatenate(J), W=np.concatenate(W)); print({k: len(o['F']) for k, o in out.items()}, 'triangles')
