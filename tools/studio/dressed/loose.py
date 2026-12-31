# TOMMY'S OVERSHIRT, CUT LOOSE AND SEWN FROM ITS OWN PIECES (dress.py calls loose(); the owner, 2026-12-31: "his clothes should be bigger ... like the picture"). Two front panels, a back, two wide sleeves
# to just above the elbow and an open collar. Each is shaped on him first (the front and the back hang straight from what holds them up: his chest, shoulders and shoulder blades), then laid flat with
# its threads straight, and that flat piece is what the check is drawn on: so the squares are all one size, and straight, whatever the cloth does. Then the pieces, sewn together, settle on him with
# next to no stretch (Sewn). Everything's worked out once: a still shape, and how it follows his bones.
from cloth import *
import os, skin
from scipy.spatial import Delaunay
from scipy.ndimage import gaussian_filter1d, gaussian_filter, distance_transform_edt, map_coordinates
from scipy.interpolate import PchipInterpolator as Pc
#   how it hangs: height, half as wide, forwards, back, how square. (Beside his arms it's as wide as they leave it: they brush it as he walks.)
HANG = np.array([[.90, .206, .158, -.150, 2.5], [.95, .202, .155, -.146, 2.5], [1.00, .196, .151, -.141, 2.6], [1.05, .188, .147, -.138, 2.7], [1.10, .182, .144, -.136, 2.8], [1.17, .176, .138, -.134, 2.9], [1.225, .174, .131, -.133, 2.9]])
OPEN = np.array([[.90, .066], [1.00, .060], [1.15, .053], [1.30, .047], [1.37, .046], [1.42, .046]])      # (height, and how far each front edge is from the middle)
WIDER = float(os.environ.get('WIDER', .011))      # (his shoulder joints went this much further out: tools/rig/body/tommy.py SQUARER; the seams over his shoulders go with them, all else is cut as it was. 0: the shirt as it was first approved)
YA, HEM, TIP, PITCH = 1.225, .917, .208 + WIDER, .0115      # (the bottom of the armholes; the hem; how far out the shoulder seam ends, a little down his arm; the size of a triangle)
AIR, REACH = dict(out=.040, into=.008, deep=.030), .026      # (the cuff: this much further from his arm than its skin, outside, inside, front and back; and how far above the elbow it ends)
CHECK = .0150      # (one light and one dark stripe of the check, metres: the original's is 12 to 13 mm, the picture's a little bigger)
class Hang:
    """the outline of the shirt below his arms, all round, at any height: a (radians from straight ahead, + to his left), y -> x, z"""
    def __init__(s):
        s.a = np.linspace(-np.pi, np.pi, 721); s.y = np.linspace(.88, YA, 50); w, f, b, n = (Pc(HANG[:, 0], HANG[:, i])(s.y)[:, None] for i in (1, 2, 3, 4)); S, C = np.sin(s.a)[None], np.cos(s.a)[None]; s.R = (np.abs(S / w) ** n + np.abs(C / np.where(C > 0, f, -b)) ** n) ** (-1 / n)
        down = ease((YA - .03 - s.y) / .22)[:, None]; k = lambda at, wide, q: np.exp(-((((s.a - at) * q + np.pi) % (2 * np.pi) - np.pi) / wide) ** 2 / 2)      # (a few soft folds that grow towards the hem)
        s.R = s.R + down * sum(h * k(at, wide, 1) for at, wide, h in ((-1.02, .10, .0040), (-.72, .09, -.0025), (.92, .11, .0045), (.62, .08, -.0020), (2.35, .12, .0045), (2.75, .10, -.0035), (-2.45, .11, .0050), (-2.05, .10, -.0030), (-2.86, .10, -.0030), (3.10, .13, .0030)))
        p = np.stack([S * s.R, C * s.R], -1); l = np.c_[np.zeros(len(s.y)), np.cumsum(np.linalg.norm(np.diff(p, axis=1), axis=2), 1)]; s.L = l - l[:, [360]]
    def at(s, y, a):
        i = np.clip((y - s.y[0]) / (s.y[-1] - s.y[0]) * (len(s.y) - 1), 0, len(s.y) - 1); r = map_coordinates(s.R, [i, (a + np.pi) / (2 * np.pi) * 720], order=1); return np.sin(a) * r, np.cos(a) * r
    def angle(s, y, l):
        """the angle that far round the cloth from the middle of the front (to his left +)"""
        i = np.clip((np.asarray(y, float) - s.y[0]) / (s.y[-1] - s.y[0]) * (len(s.y) - 1), 0, len(s.y) - 1); g = np.linspace(-1, 1, 1); lo, hi = np.full(np.shape(l), -np.pi), np.full(np.shape(l), np.pi)
        for _ in range(26): m = (lo + hi) / 2; v = map_coordinates(s.L, [np.broadcast_to(i, np.shape(l)), (m + np.pi) / (2 * np.pi) * 720], order=1); lo, hi = np.where(v < l, m, lo), np.where(v < l, hi, m)
        return lo
def over(P, front, back, clear=.008):
    """a cloth pulled taut over him from front to back, in one upright slice: (z, y) of it from the front point up and over to the back one"""
    from scipy.spatial import ConvexHull
    t = np.linspace(0, 2 * np.pi, 13)[:-1]; q = (P[:, None] + clear * np.stack([np.cos(t), np.sin(t)], 1)).reshape(-1, 2); q = q[q[:, 1] > front[1]]; q = np.r_[q, [front, back]]; h = q[ConvexHull(q).vertices]; i = int(np.argmin(np.linalg.norm(h - front, axis=1))); h = np.roll(h, -i, 0); j = int(np.argmin(np.linalg.norm(h - back, axis=1))); up, dn = h[:j + 1], np.r_[h[j:], h[:1]][::-1]; return up if up[:, 1].max() > dn[:, 1].max() else dn
class Panels:
    """the front and the back of the shirt over him, one side of him at a time: a point u round the cloth from the middle (front or back) and v up it from the bottom of the armholes -> its place"""
    def __init__(s, hang, body, side):
        s.h, s.b = hang, side; s.P = body * [side, 1, 1]; y = YA - 1e-6; full = hang.L[-1, -1] if side > 0 else -hang.L[-1, 0]; s.half = full; zs = -.02; a = np.linspace(.8, 2.4, 400); x, z = hang.at(np.full(400, y), a * side); s.seam = float(np.abs(np.interp(np.interp(-zs, -z, a) * side, hang.a, hang.L[-1])))      # (how far round the side seam is)
        s.U = np.arange(0, .262, .004); nq = 41; s.G = {}; s.len = {}
        A = {'front': hang.angle(np.full(len(s.U), y), s.U * side), 'back': hang.angle(np.full(len(s.U), y), (full - s.U) * side)}; B = {k: np.stack(hang.at(np.full(len(s.U), y), v), 1) * [side, 1] for k, v in A.items()}; F_, K_ = [], []
        for i, u in enumerate(s.U):      # (each thread up the front and down the back, in the slanting slice its two ends and the shoulder make)
            xt = TIP * np.minimum(u / UT, 1.12); xb = (B['front'][i, 0] + B['back'][i, 0]) / 2; yt = np.interp(xt, (0, .07, .12 + .5 * WIDER, .15 + .8 * WIDER, .18 + WIDER, .208 + WIDER, .24 + WIDER), (1.43, 1.435, 1.427 + .3 * WIDER, 1.415 + .4 * WIDER, 1.391 + .5 * WIDER, 1.353 + .4 * WIDER, 1.29)); f = (s.P[:, 1] - YA) / (yt - YA); xx = xb + (xt - xb) * np.clip(f, 0, 1.1); on = (np.abs(s.P[:, 0] - xx) < .005) & (s.P[:, 1] > YA - .01); c = over(s.P[on][:, [2, 1]], np.array([B['front'][i, 1], YA]), np.array([B['back'][i, 1], YA])); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; zt = np.interp(u, (.06, .22), (-.026, -.016)); top = int(np.argmax(c[:, 1])); at = np.interp(-zt, -c[max(top - 60, 0):, 0], l[max(top - 60, 0):])
            for lst, rng in ((F_, np.linspace(0, at, nq)), (K_, np.linspace(l[-1], at, nq))): z_, y_ = np.interp(rng, l, c[:, 0]), np.interp(rng, l, c[:, 1]); f = np.clip((y_ - YA) / (yt - YA), 0, 1.1); lst.append(np.stack([xb + (xt - xb) * f, y_, z_], 1))
        for k, g in (('front', F_), ('back', K_)):
            g = np.array(g); g = gaussian_filter1d(np.pad(g, ((8, 8), (0, 0), (0, 0)), 'reflect', reflect_type='odd'), 2.2, axis=0)[8:-8]; e = np.interp(np.linspace(0, 1, nq), (0, .3), (1, 0))[:, None]; d = np.c_[B[k][:, 0], np.full(len(s.U), YA), B[k][:, 1]] - g[:, 0]; g = g + d[:, None] * e; s.G[k] = g
        m = (s.G['front'][:, -1] + s.G['back'][:, -1]) / 2; r = ease(np.linspace(0, 1, nq) / 1.)[:, None]
        for k in s.G: s.G[k] = s.G[k] + (m - s.G[k][:, -1])[:, None] * r; s.len[k] = np.linalg.norm(np.diff(s.G[k], axis=1), axis=2).sum(1)
    def put(s, k, u, v):
        """v: metres up (below 0: down) from the armholes' bottom"""
        o = np.zeros((len(u), 3)); lo = v <= 0; y = YA + v; l = (u if k == 'front' else s.half - u); 
        if lo.any(): kk = np.array([s.h.L[int(round(np.clip((yy - .88) / (YA - .88), 0, 1) * 49)), -1 if s.b > 0 else 0] for yy in y[lo]]); r = np.abs(kk) / s.half; ll = np.where(k == 'front', u[lo] * r, np.abs(kk) - u[lo] * r); r_ = np.interp(u[lo], (0, .07), (0, 1)); ll = ll if k == 'back' else u[lo] + (ll - u[lo]) * r_; a = s.h.angle(y[lo], ll * s.b); x, z = s.h.at(y[lo], a); o[lo] = np.c_[x * s.b, y[lo], z]
        hi = ~lo; i = np.clip(u[hi] / .004, 0, len(s.U) - 1); q = np.clip(v[hi] / np.interp(u[hi], s.U, s.len[k]), 0, 1) * 40
        if hi.any(): o[hi] = np.stack([map_coordinates(s.G[k][..., c], [i, q], order=1, mode='nearest') for c in range(3)], 1)
        return o * [s.b, 1, 1]
    def top(s, k, u): return np.interp(u, s.U, s.len[k])
# ---------------------------------------------------------------- the pieces: cut, filled with triangles, laid flat
def along(p, n):
    """n steps of equal length along a line of points"""
    l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; t = np.linspace(0, l[-1], n + 1); return np.stack([np.interp(t, l, p[:, c]) for c in range(p.shape[1])], 1)
def filled(sides, pitch=PITCH):
    """a flat piece filled with even triangles. sides: its edges in order, each a line of points, the end of one the start of the next -> (points, triangles, which points each side is)"""
    from matplotlib.path import Path
    B, ix, n = [], [], 0
    for e in sides: ix.append(np.arange(n, n + len(e))); B.append(e[:-1]); n += len(e) - 1
    ix[-1][-1] = 0; B = np.concatenate(B); lo, hi = B.min(0), B.max(0); h = pitch * np.sqrt(3) / 2; ny = int(np.ceil((hi[1] - lo[1]) / h)) + 1; nx = int(np.ceil((hi[0] - lo[0]) / pitch)) + 2; c = (lo + hi) / 2; g = np.array([(c[0] + (i - nx / 2 + .5 * (j % 2)) * pitch, c[1] + (j - ny / 2) * h) for j in range(ny + 1) for i in range(nx + 1)]); path = Path(np.r_[B, B[:1]]); d = cKDTree(np.concatenate([along(np.array([a, b]), 3)[:-1] for a, b in zip(B, np.roll(B, -1, 0))])).query(g)[0]; g = g[path.contains_points(g) & (d > pitch * .55)]; P = np.r_[B, g]; F = Delaunay(P).simplices; m = P[F].mean(1); e1, e2 = P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]; A = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]; F = np.where((A < 0)[:, None], F[:, ::-1], F); F = unslivered(P, F[path.contains_points(m) & (np.abs(A) > pitch ** 2 * 1e-7)], pitch)
    inside = P.copy(); A_ = around(F, len(P)); free = np.arange(len(P)) >= len(B)
    for _ in range(12): q = A_ @ inside; inside[free] = q[free]
    return inside, F, ix
def unslivered(P, F, pitch):
    """no needle-thin triangles along an edge: each turned the other way with the one beside it"""
    F = [tuple(f) for f in F.tolist()]; area = lambda f: (lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]))(*P[list(f)]); bad = []
    for i, f in enumerate(F): e = [np.linalg.norm(P[f[(k + 1) % 3]] - P[f[k]]) for k in range(3)]; bad += [(i, int(np.argmax(e)))] if area(f) / max(e) < .14 * pitch else []
    for i, k in bad:
        f = F[i]; a, c, b = f[k], f[(k + 1) % 3], f[(k + 2) % 3]; j = next((j for j, g in enumerate(F) if g is not None and j != i and a in g and c in g), None)
        if j is None: F[i] = None; continue
        d = next(v for v in F[j] if v not in (a, c)); F[i], F[j] = (a, d, b), (d, c, b)
    return np.array([f for f in F if f is not None])
def laid_flat(X, F, up, times=40):
    """a piece laid flat, its threads as straight up (up) as they'll go and every triangle as near its own size as can be: a place on the cloth for each of its points"""
    u, f = np.unique(F, return_inverse=True); f = f.reshape(-1, 3); V = X[u]; a, b, c = V[f[:, 0]], V[f[:, 1]], V[f[:, 2]]; n = np.cross(b - a, c - a); A = np.linalg.norm(n, axis=1); n = n / np.maximum(A, 1e-12)[:, None]; d = np.broadcast_to(up, n.shape); d = unit(d - n * (d * n).sum(1)[:, None]); e = np.cross(d, n); m, R = len(V), np.arange(len(f)); G = np.stack([np.cross(n, x) / np.maximum(A, 1e-12)[:, None] for x in (c - b, a - c, b - a)], 1)      # (how fast each corner's share changes over the triangle)
    D = np.stack([np.einsum('fkc,fc->fk', G, e), np.einsum('fkc,fc->fk', G, d)], 1); g = [coo_matrix((D[:, k].ravel(), (np.repeat(R, 3), f.ravel())), shape=(len(f), m)).tocsr() for k in (0, 1)]; w = diags(A); K = sum(q.T @ w @ q for q in g); lu = splu((K + 1e-9 * eye(m)).tocsc()); T = np.tile(np.eye(2), (len(f), 1, 1)); 
    for i in range(times):
        s = np.stack([lu.solve(sum(g[k].T @ (A * T[:, j, k]) for k in (0, 1))) for j in (0, 1)], 1); J = np.stack([np.stack([g[k] @ s[:, j] for k in (0, 1)], 1) for j in (0, 1)], 1); U, S, W = np.linalg.svd(J); W = W.copy(); bad = np.linalg.det(U @ W) < 0; W[bad, 1] *= -1; T = U @ W
    T_ = T[:, :, :].mean(0); al = np.arctan2(T_[1, 0] - T_[0, 1], T_[0, 0] + T_[1, 1]); s = s @ np.array([[np.cos(al), -np.sin(al)], [np.sin(al), np.cos(al)]]); o = np.zeros((len(X), 2)); o[u] = s - s.mean(0); return o, S
class Sewn(Sheet):
    """flat pieces sewn together. sv: each triangle's corners on the flat cloth: what sets its size"""
    def __init__(s, x, F, sv, lo=.97, hi=1.03, bend=.004): super().__init__(x, F, x, lo, hi, bend); q = np.c_[sv.reshape(-1, 2), np.zeros(3 * len(F))]; s.D, s.A = flat(q, np.arange(3 * len(F)).reshape(-1, 3)); s.a = np.bincount(F.ravel(), np.repeat(s.A / 3, 3), s.n); m = len(F); r = np.arange(m); s.G = [coo_matrix((s.D[:, k].ravel(), (np.repeat(r, 3), F.ravel())), shape=(m, s.n)).tocsr() for k in (0, 1)]; s.K = sum(g.T @ diags(s.A) @ g for g in s.G)
    def settle(s, times, pull, to, hits, g=.05, say=None):
        """with next to no stretch, in the shape it was cut for (to), each point held to its place there that hard (pull), g heavy"""
        B0 = s.B @ to
        for it in range(times):
            E = np.stack([q @ s.x for q in s.G], 2); U, S, V = np.linalg.svd(E, full_matrices=False); T = (U * np.clip(S, s.lo, s.hi)[:, None]) @ V; b = 40. * sum(q.T @ (s.A[:, None] * T[:, :, k]) for k, q in enumerate(s.G)) + 40. * B0; d = pull * s.a; b = b + d[:, None] * to; b[:, 1] -= g * s.a; d = d + 30. * s.a; b = b + (30. * s.a)[:, None] * s.x
            for i, p, k in hits(s.x): w = np.bincount(i, k * s.a[i], s.n); d = d + w; b = b + np.stack([np.bincount(i, k * s.a[i] * p[:, c], s.n) for c in range(3)], 1)
            x = splu((40. * (s.K + s.B) + diags(d + 1e-9)).tocsc(), permc_spec='MMD_AT_PLUS_A', diag_pivot_thresh=0., options=dict(SymmetricMode=True)).solve(b); mv = np.linalg.norm(x - s.x, axis=1).max(); s.x = x
            if say and it % say == say - 1: print('   %d moved %.2f mm, stretch %s' % (it + 1, 1000 * mv, np.percentile(S, (0, 1, 50, 99, 100)).round(3)), flush=True)
            if mv < 5e-5: break
        return s.x
def sleeve(ring, top, b, o, e, arm, rows=15):
    """a wide sleeve, from its armhole (ring: the points in order round it, `top` the number of the one at the shoulder seam) straight down to an open cuff round his arm. b: 1 his left, -1 his right; o, e: his shoulder and elbow; arm: his arm's own points"""
    n = len(ring); d = unit(e - o); out_ = unit(V3(b, 0, 0) - d * (d[0] * b)); fwd = np.cross(out_, d) * b; fwd = fwd if fwd[2] > 0 else -fwd; far = np.linalg.norm(e - o) - REACH; t = (arm - o) @ d; q = arm[np.abs(t - far) < .008] - o - d * far; x, z = q @ out_, q @ fwd; hx = ((x.max() + AIR['out']) - (x.min() - AIR['into'])) / 2; cx = ((x.max() + AIR['out']) + (x.min() - AIR['into'])) / 2; hz = (np.ptp(z)) / 2 + AIR['deep']; cz = (z.max() + z.min()) / 2
    print('sleeve', 'left' if b > 0 else 'right', 'arm there %.1f by %.1f cm, its cuff %.1f by %.1f (%.2f and %.2f times), %.3f up' % (100 * np.ptp(x), 100 * np.ptp(z), 200 * hx, 200 * hz, 2 * hx / np.ptp(x), 2 * hz / np.ptp(z), (o + d * far)[1]))
    R = np.roll(ring, -top, 0); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[R, R[:1]], axis=0), axis=1))]; g = np.linspace(-np.pi, np.pi, 721); r = (np.abs(np.cos(g) / hx) ** 2.3 + np.abs(np.sin(g) / hz) ** 2.3) ** (-1 / 2.3); el = np.stack([np.cos(g) * r, np.sin(g) * r], 1); el = el[360:]; el = np.r_[el, el[1:] * [1, -1]] if 0 else el; L_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(el, axis=0), axis=1))]      # (half the cuff, from outside round the front to the inside)
    low = int(np.argmin(R[:, 1])); fwd_first = R[max(2, n // 8), 2] > R[-max(2, n // 8), 2]; f = np.where(np.arange(n) <= low, l[:-1] / l[low], 1 + (l[:-1] - l[low]) / (l[-1] - l[low]))      # (0 the shoulder seam, 1 under the arm, 2 the shoulder seam again)
    h = np.where(f <= 1, f, 2 - f) * L_[-1]; X_, Z_ = np.interp(h, L_, el[:, 0]), np.interp(h, L_, el[:, 1]) * np.where((f <= 1) == fwd_first, 1, -1); end = o + d * far + out_ * (cx + X_)[:, None] + fwd * (cz + Z_)[:, None]
    c = np.cos(np.pi * f); out0 = unit(out_ * np.maximum(c, .25)[:, None] + d * (.62 + .50 * np.maximum(c, 0) + .5 * np.maximum(-c, 0))[:, None] + fwd * (.35 * np.sin(np.pi * f) * (1 if fwd_first else -1))[:, None]); D = np.linalg.norm(end - R, axis=1)[:, None]; t = np.linspace(0, 1, rows + 1)[:, None, None]; S = (1 - t) ** 3 * R + 3 * (1 - t) ** 2 * t * (R + out0 * D * .30) + 3 * (1 - t) * t ** 2 * (end - unit(d + out_ * np.maximum(c, 0)[:, None] * .18) * D * .33) + t ** 3 * end; return np.roll(S, top, 1), dict(d=d, end=o + d * far, out=out_, fwd=fwd)
UT, UN, FRONT_U, BACK_U = .213 + WIDER, .073, .199 + .6 * WIDER, .206 + .6 * WIDER      # (along the shoulder from the middle: where its seam ends and where the neck starts; how far in the armholes go, front and back)
def cut(body, hang):
    """the front panels and the back cut out where they hang on him: (points, each piece's triangles, their names, the numbers along each edge, how round the back is)"""
    pan = {b: Panels(hang, body, b) for b in (1, -1)}; seam, half = pan[1].seam, pan[1].half; bs = half - seam; long = lambda q: np.linalg.norm(np.diff(q, axis=0), axis=1).sum(); steps = lambda q: int(round(long(q) / PITCH)); hem = lambda u, w: HEM - YA + .006 * ease((u - (w - .12)) / .12); X, F, T, E_, n = [], [], [], {}, 0; t = np.linspace(0, 1, 60); hole = lambda u0, us: u0 + (us - u0) * np.clip(1 - t / .52, 0, 1) ** 2.3 + (UT - u0) * ease((t - .30) / .70)
    side = lambda u: np.array([[u, 0], [u, hem(u, u)]]); ns = steps(side(seam)); us = np.linspace(UN, UT, int(round((UT - UN) * 1.06 / PITCH)) + 1)
    for b in (1, -1):
        p = pan[b]; v = np.linspace(0, p.top('front', .046), 200); v1 = v[np.argmax(p.put('front', np.full(200, .046), v)[:, 1] > 1.385)]; ys = np.linspace(HEM, YA, 40); vv = np.linspace(0, v1, 20)[1:]; o = lambda y: np.interp(y, OPEN[:, 0], OPEN[:, 1]); edge = np.r_[np.c_[o(ys), ys - YA], np.c_[o(p.put('front', np.full(19, .046), vv)[:, 1]), vv]]; w = np.linspace(0, np.pi / 2, 40); neck = np.c_[edge[-1, 0] + (UN - edge[-1, 0]) * np.sin(w), v1 + (p.top('front', UN) - v1) * (1 - np.cos(w))]
        ub = np.linspace(seam, edge[0, 0], 50); low = np.c_[ub, hem(ub, seam)]; E = [(along(edge, steps(edge)), 'edge'), (along(neck, steps(neck)), 'neck'), (np.c_[us, p.top('front', us)], 'shoulder'), (lambda a: (along(a, steps(a)), 'hole'))(np.c_[hole(FRONT_U, seam), t * p.top('front', UT)][::-1]), (along(side(seam), ns), 'side'), (along(low, steps(low)), 'hem')]
        P, Fo, ix = filled([q for q, _ in E]); X.append(p.put('front', P[:, 0], P[:, 1])); F.append((Fo if b > 0 else Fo[:, ::-1]) + n); T.append('front'); E_[b] = {k: i + n for (_, k), i in zip(E, ix)}; n += len(P)
    p = pan[1]; u = np.linspace(0, UN, 30); neck = np.c_[u, p.top('back', u) - .046 * np.sqrt(np.clip(1 - (u / UN) ** 2, 0, 1))]; ub = np.linspace(bs, 0, 50); low = np.c_[ub, hem(ub, bs)]; h_ = np.c_[hole(BACK_U, bs), t * p.top('back', UT)][::-1]; E = [(along(neck, steps(neck)), 'neck'), (np.c_[us, p.top('back', us)], 'shoulder'), (along(h_, steps(h_)), 'hole'), (along(side(bs), ns), 'side'), (along(low, steps(low)), 'hem')]; E = E + [(q[::-1] * [-1, 1], k + '-') for q, k in E[::-1]]; P, Fo, ix = filled([q for q, _ in E]); x = np.zeros((len(P), 3))
    for b in (1, -1): g = P[:, 0] * b >= -1e-9; x[g] = pan[b].put('back', np.abs(P[g, 0]), P[g, 1])
    X.append(x); F.append(Fo[:, ::-1] + n); T.append('back'); K = {k: i + n for (_, k), i in zip(E, ix)}; E_[0] = {(k.rstrip('-'), -1 if k.endswith('-') else 1): (i[::-1] if k.endswith('-') else i) for k, i in K.items()}; return np.concatenate(X), F, T, E_
def loose(man, M, folk, under, say=print):
    """the whole shirt on him, before its hems and its picture: (points, triangles, each one's corners on the flat cloth, which piece it is, edges)"""
    q = folk.all.P; arm = folk.arm.P; body = q[(q[:, 1] < 1.44) & (q[:, 1] > 1.15) & ~((np.hypot(q[:, 0], q[:, 2] + .02) < .074) & (q[:, 1] > 1.415)) & ~((q[:, 2] > .05) & (q[:, 1] > 1.39) & (np.abs(q[:, 0]) < .09))]
    X, F, T, E = cut(body, Hang()); one = np.arange(len(X)); same = lambda a, b: one.__setitem__(b, one[a])      # (sewn: the points of two edges become one)
    for b in (1, -1): X[E[b]['shoulder']] = X[E[0]['shoulder', b]] = (X[E[b]['shoulder']] + X[E[0]['shoulder', b]]) / 2; X[E[0]['side', b]] = X[E[b]['side']]; same(E[b]['shoulder'], E[0]['shoulder', b]); same(E[b]['side'], E[0]['side', b])
    P, Fs, Vs, tag = [X], [], [], []; n = len(X); rings = {}
    for f, t in zip(F, T): s, st = laid_flat(X, f, V3(0, 1, 0)); Fs.append(one[f]); Vs.append(s[f]); tag += [t] * len(f); say('  %s: %d triangles, laid flat within %.1f%% (99 in 100)' % (t, len(f), 100 * np.percentile(np.abs(st - 1), 99)))
    for b, sd in ((1, '_l'), (-1, '_r')):
        ring = np.r_[E[b]['hole'][:-1], one[E[0]['hole', b][::-1]][:-1]]; ring = np.array([one[i] for i in ring]); k = len(ring); S, at = sleeve(X[ring], 0, b, M[man.at['upperarm' + sd], :, 3], M[man.at['forearm' + sd], :, 3], arm[arm[:, 0] * b > 0]); r = len(S) - 1; ix = np.r_[[ring], n + np.arange(r * k).reshape(r, k)]; under_ = int(np.argmin(X[ring][:, 1])); P.append(S[1:].reshape(-1, 3)); n += r * k; c = np.r_[ix, ix][:, 0] * 0; f = []
        for i in range(r):
            for j in range(k): a_, b_, c_, d_ = ix[i, j], ix[i, (j + 1) % k], ix[i + 1, (j + 1) % k], ix[i + 1, j]; f += [(a_, b_, c_), (a_, c_, d_)] if (i + j) % 2 else [(a_, b_, d_), (b_, c_, d_)]
        f = np.array(f); Y = np.concatenate(P); m = Y[f].mean(1); nn = np.cross(Y[f[:, 1]] - Y[f[:, 0]], Y[f[:, 2]] - Y[f[:, 0]]); f = f if np.median((nn * (m - at['end'] - at['d'] * ((m - at['end']) @ at['d'])[:, None])).sum(1)) > 0 else f[:, ::-1]
        g = f.copy(); cutl = set(ix[:, under_].tolist()); right = np.repeat([(j - under_) % k < k / 2 for _ in range(r) for j in range(k)], 2); move_ = {int(a): len(Y) + i for i, a in enumerate(ix[:, under_])}; g = np.array([[move_.get(int(a), a) if rt else a for a in t_] for t_, rt in zip(f, right)]); Z = np.r_[Y, Y[ix[:, under_]]]      # (opened under his arm to be laid flat)
        s, st = laid_flat(Z, g, -at['d']); s = s - s[ix[-1, 0]] * [1, 0]; Fs.append(f); Vs.append(s[g]); tag += ['sleeve'] * len(f); say('  sleeve: %d triangles, laid flat within %.1f%%' % (len(f), 100 * np.percentile(np.abs(st - 1), 99))); rings[b] = ix
    x0 = np.concatenate(P); F = np.concatenate(Fs); sv = np.concatenate(Vs); used, F = np.unique(F, return_inverse=True); F = F.reshape(-1, 3); new = np.full(len(x0), -1); new[used] = np.arange(len(used)); x0 = x0[used]; to = lambda i: new[one[i] if np.max(i) < len(one) else i]; E = {k: ({q: new[one[i]] for q, i in v.items()}) for k, v in E.items()}; rings = {b: np.where(ix < len(one), new[one[np.minimum(ix, len(one) - 1)]], new[ix]) for b, ix in rings.items()}
    w = np.zeros(len(x0)); [w.__setitem__(ix[1:], ease((np.arange(1, len(ix)) / (len(ix) - 1) - .05) / .65)[:, None]) for ix in rings.values()]; return x0, F, sv, np.array(tag, object), w, E, rings
def settled(x0, F, sv, w, E, folk, under, times=60, say=print):
    s = Sewn(x0, F, sv); n = len(x0); neck = np.zeros(n, bool); neck[np.r_[E[1]['neck'], E[-1]['neck'], E[0]['neck', 1], E[0]['neck', -1]]] = 1; near = np.exp(-(cKDTree(x0[neck]).query(x0)[0] / .02) ** 2); pull = 25 + 1500 * near; edge = np.r_[E[1]['edge'], E[-1]['edge']]; pull = pull + 250 * np.exp(-(cKDTree(x0[edge]).query(x0)[0] / .02) ** 2); on = np.ones(n, bool); body = w < .3
    top = x0[:, 1] > 1.31; hits = lambda x: [folk.trunk.hit(x, body, .007, 3e4), folk.arm.hit(x, (body & top) | (w >= .3), .006, 3e4), under.hit(x, body & (x[:, 1] < 1.36), .005, 3e4)]
    x = s.settle(times, pull, x0, hits, g=.05, say=20); E_ = np.stack([g @ x for g in s.G], 2); S = np.linalg.svd(E_, compute_uv=False); say('settled: moved %.1f mm (half), %.1f (most); its threads longer or shorter by %.1f%% (half), %.1f%% (99 in 100)' % (*(1000 * np.percentile(np.linalg.norm(x - x0, axis=1), (50, 100))), *(100 * np.percentile(np.abs(S - 1), (50, 99))))); return x
STAND, FALL, POINT = (.034, .024), (.047, .058, .082), .16      # (the collar: how high it stands at the back and at the front ends; how wide it lies at the back, beside his neck and at its points; how far forward the points go)
def collar(x, F, E, folk, say=print):
    """the collar: a band standing up round his neck from the neckline, folded over and lying open and flat on the shirt, to a point each side. (new points, triangles, which way is up it on each)"""
    ring = np.r_[E[1]['neck'], E[0]['neck', 1][::-1][1:], E[0]['neck', -1][1:], E[-1]['neck'][::-1][1:]]; R = x[ring]; n = len(ring); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(R, axis=0), axis=1))]; s = 2 * l / l[-1] - 1; a = np.abs(s); sm = lambda p, k: np.stack([gaussian_filter1d(np.pad(p[:, c], 12, 'reflect', reflect_type='odd'), k)[12:-12] for c in range(3)], 1); R_ = sm(R, 1.5); t = unit(np.gradient(R_, axis=0)); up = V3(0, 1, 0); o = unit(np.cross(t, up)); o = o * np.sign((o * (R - [0, 0, -.02]) * [1, 0, 1]).sum(1))[:, None]; fw = t * np.where(s < 0, -1, 1)[:, None]      # (fw: along the neckline towards the front)
    hs = np.interp(a, (0, .45, 1), (STAND[0], STAND[0] * .97, STAND[1])); lean = np.interp(a, (0, .5, .8, 1), (-.010, -.009, -.003, .003)); T = R + up * hs[:, None] + o * lean[:, None]
    for _ in range(4): h, nn, _ = folk.trunk.near(T); T = T + nn * np.maximum(.006 - h, 0)[:, None]
    T = sm(T, 1.2); st = [R + (T - R) * f + o * (.0015 * np.sin(np.pi * f)) for f in (.33, .67)] + [T]; wide = np.interp(a, (0, .45, .80, 1), (FALL[0], FALL[1], FALL[1] * 1.12, FALL[2])); be = POINT * ease((a - .66) / .34); h = unit(o + fw * be[:, None]); top = Solid(x, F, k=5)
    p = T + up * .0042 + h * .0038; rows = [p]; g = unit(h * .55 - up); d = g.copy(); m = 28; keep = [4, 8, 12, 16, 20, 24, 28]; stand_ = np.concatenate([R, *st]); far = [T]
    for i in range(1, m + 1):      # (down from the fold, a little at a time, resting on the shirt or against its own band)
        q = p + unit(d * .75 + g * .35) * (wide / m)[:, None]; hh, nn, dd = top.near(q); room = .0042; q = q + nn * np.where((dd < .04) & (hh < room), room - hh, 0)[:, None]; out_ = ((q - R) * o).sum(1); low = q[:, 1] < T[:, 1] + .001; need = lean * np.clip((q[:, 1] - R[:, 1]) / hs, 0, 1) + .0045; q = q + o * np.where(low & (q[:, 1] > R[:, 1] - .004), np.maximum(need - out_, 0), 0)[:, None]; q = q * .7 + sm(q, .8) * .3; d = unit(q - p); p = q
        if i in keep: rows.append(q)
    rows[0] = T + up * .0040 + h * .0010; al = st + rows; k = len(al); X = np.concatenate(al); N = len(x); ix = np.r_[[ring], N + np.arange(k * n).reshape(k, n)]; f = []
    for i in range(k):
        for j in range(n - 1): a_, b_, c_, d_ = ix[i, j], ix[i, j + 1], ix[i + 1, j + 1], ix[i + 1, j]; f += [(a_, b_, c_), (a_, c_, d_)] if (j < n // 2) == (i >= 3) else [(a_, b_, d_), (b_, c_, d_)]
    f = np.array(f); Y = np.r_[x, X]; row = np.repeat(np.arange(k), 2 * (n - 1)); nn = np.cross(Y[f[:, 1]] - Y[f[:, 0]], Y[f[:, 2]] - Y[f[:, 0]]); mm = Y[f].mean(1); fall = row > 4
    if np.median((nn[fall] * (mm[fall] - [0, 1.36, -.02])).sum(1)) < 0: f = f[:, ::-1]
    wayup = np.zeros((len(f), 3)); v = np.concatenate([np.gradient(np.stack([R] + al), axis=0)]); v = v[np.minimum(row, k - 1), np.tile(np.repeat(np.arange(n - 1), 2), k)]; s_, stch = laid_flat(Y, f, -v); say('  collar: %.1f cm round, %.1f across from point to point, points %.3f up; laid flat within %.0f%%' % (100 * l[-1], 100 * abs(al[-1][0, 0] - al[-1][-1, 0]), al[-1][0, 1], 100 * np.percentile(np.abs(stch - 1), 95))); return Y, f, s_[f], ix
# ---------------------------------------------------------------- soft folds, and the check
#   (each a line on him, x to his left and y up, its height and half its width in metres: the front's, the back's; then the sleeves', which start this far round from the top, forward +, and go down it)
FOLDS = dict(front=[((.150, 1.30), (.105, .99), .0092, .016), ((.128, 1.315), (.074, 1.06), -.0055, .014), ((-.146, 1.29), (-.118, .96), .0092, .016), ((-.120, 1.32), (-.090, 1.08), -.0052, .014), ((.170, 1.17), (.150, .93), -.0064, .015), ((-.168, 1.16), (-.150, .93), -.0064, .015)], back=[((.150, 1.29), (.085, .96), .0101, .019), ((.120, 1.30), (.050, .98), -.0064, .016), ((-.152, 1.30), (-.105, .94), .0101, .019), ((-.118, 1.29), (-.060, 1.00), -.0064, .016), ((.010, 1.27), (.018, .93), .0074, .020)], sleeve=[(.95, 1.10, .0067, .22), (1.45, 1.30, -.0053, .18), (-1.05, -.85, .0067, .24), (-1.55, -1.40, -.0053, .18), (.25, .10, -.0037, .22)])
def folded(x, F, w, tag, rings):
    """a few soft folds where a loose shirt has them: from his armpits down the front and the back, and down each sleeve"""
    N = skin.normals(x, F); g = np.zeros(len(x)); V = {t: np.unique(F[tag == t]) for t in ('front', 'back')}
    for t, v in V.items():
        for a, b, h, wd in FOLDS[t]: a, b = np.array(a), np.array(b); d = b - a; L = np.linalg.norm(d); d = d / L; q = x[v][:, :2] - a; u = q @ d / L; side = q @ [d[1], -d[0]]; side = side - .006 * np.sin(np.pi * u); g[v] += h * np.exp(-(side / wd) ** 2) * ease(u / .35) * ease((1.12 - u) / .25) * (w[v] < .02)
    for b, ix in rings.items():
        r, k = ix.shape; top = int(np.argmax(x[ix[0], 1])); under = int(np.argmin(x[ix[0], 1])); p = (np.arange(k) - top) % k; z = (under - top) % k; psi = np.where(p <= z, np.pi * p / z, np.pi * (p - k) / (k - z)); psi = psi * (1 if x[ix[0, (top + 3) % k], 2] > x[ix[0, top - 3], 2] else -1); f = np.arange(r)[:, None] / (r - 1)
        for a, c, h, wd in FOLDS['sleeve']: m = a + (c - a) * f; g[ix[1:]] += (h * np.exp(-(((psi - m + np.pi) % (2 * np.pi) - np.pi) / wd) ** 2) * ease(f / .4) * (1 - .35 * ease((f - .8) / .2)))[1:]
    A = around(F, len(x)); g = .5 * g + .5 * (A @ g); return x + N * g[:, None]
def open_sky(x, N, solids, rays_=56, far=.22):
    """how much light gets to each point: 1 in the open, 0 shut in"""
    import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
    P = np.concatenate([p for p, _ in solids]); o = np.cumsum([0] + [len(p) for p, _ in solids[:-1]]); F = np.concatenate([f + k for (_, f), k in zip(solids, o)]); T = BVHTree.FromPolygons([Vector(p) for p in P.tolist()], F.tolist()); i = np.arange(rays_) + .5; r = np.sqrt(i / rays_); th = i * 2.399963; loc = np.stack([r * np.cos(th), r * np.sin(th), np.sqrt(1 - r * r)], 1); a = unit(np.cross(N, np.where(np.abs(N[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]))); b = np.cross(N, a); c = np.zeros(len(x))
    for j in range(len(x)): D = loc[:, :1] * a[j] + loc[:, 1:2] * b[j] + loc[:, 2:] * N[j]; p = Vector(x[j] + N[j] * .0035); hit = [T.ray_cast(p, Vector(d), far)[3] for d in D.tolist()]; c[j] = np.mean([1. if h is None else min(1., h / far) ** 1.2 for h in hit])
    return c
DARK, MIXED, PALE = np.array([122., 30., 62.]), np.array([192., 121., 145.]), np.array([246., 238., 244.])
def check(u, v, seed):
    """the woven check at places on the cloth (metres, a grid of them): dark and light threads each way"""
    rg = np.random.default_rng(seed); f = lambda t: (lambda q: ease((.25 - np.abs(q - .5)) * CHECK / .0007 + .5))((t / CHECK) % 1.); yarn = lambda t: rg.normal(0, 1, 9000)[(np.floor(t / .00042).astype(int)) % 9000]; a, b = f(u[0]), f(v[:, 0]); c = np.zeros((*u.shape, 3)); A, B = a[None, :, None], b[:, None, None]; c = PALE * (1 - A) * (1 - B) + MIXED * (A * (1 - B) + B * (1 - A)) + DARK * A * B; n = .016 * yarn(u[0])[None] + .016 * yarn(v[:, 0])[:, None] + .012 * rg.normal(0, 1, u.shape); return c * (1 + n)[..., None]
class Cloth:
    """every piece laid out on one picture: add() them, then paint()"""
    def __init__(s, dots=2000., wide=1.13): s.dots, s.W, s.got = dots, wide, []
    def add(s, **k): s.got.append(k)
    def paint(s):
        """each piece: sv (its triangles' corners), v (their points), light (how much gets to each of its points), at (a place on it where the squares start), lines [(points in a row, how far in from them the stitches are, how dark the seam itself is)], dim, buttons -> (the picture, each piece's corners on it, metres)"""
        pad, x, y, row = .006, .006, .006, 0; put = []
        for i in sorted(range(len(s.got)), key=lambda i: -np.ptp(s.got[i]['sv'][..., 1])):
            k = s.got[i]; w, h = np.ptp(k['sv'].reshape(-1, 2), axis=0); 
            if x + w + pad > s.W: x, y, row = pad, y + row + pad, 0
            put.append((i, x, y)); x += w + pad; row = max(row, h)
        H = int((y + row + pad) * s.dots) + 1; W = int(s.W * s.dots); im = np.full((H, W, 3), 205.); out = [None] * len(s.got)
        for i, x, y in put:
            k = s.got[i]; q = k['sv'].reshape(-1, 2); lo, hi = q.min(0), q.max(0); m = .5 * pad; w, h = hi - lo; o = np.array([x - lo[0], y + hi[1]]); to = lambda p: np.stack([p[..., 0] + o[0], o[1] - p[..., 1]], -1); out[i] = to(k['sv']); x0, x1, y0, y1 = (int(t * s.dots) for t in (x - m, x + w + m, y - m, y + h + m)); u, v = np.meshgrid((np.arange(x0, x1) + .5) / s.dots - o[0], o[1] - (np.arange(y0, y1) + .5) / s.dots); c = check(u - k['at'][0], v - k['at'][1], i); uvp = {}; [uvp.setdefault(int(a), b) for a, b in zip(k['v'].ravel(), q)]; ids = np.array(list(uvp)); pt = np.array(list(uvp.values()))
            st = 8; from scipy.interpolate import LinearNDInterpolator as Li, NearestNDInterpolator as Ne; gu, gv = u[::st, ::st], v[::st, ::st]; L = Li(pt, k['light'][ids])(gu, gv); L = np.where(np.isnan(L), Ne(pt, k['light'][ids])(gu, gv), L); L = gaussian_filter(L, .8); L = map_coordinates(L, np.meshgrid(np.arange(c.shape[0]) / st, np.arange(c.shape[1]) / st, indexing='ij'), order=1, mode='nearest'); c = c * L[..., None]
            for pts, ins, dark in k.get('lines', []):
                from PIL import Image, ImageDraw; e = np.array([uvp[int(a)] for a in pts if int(a) in uvp]); g = Image.new('L', (c.shape[1], c.shape[0])); p = [((a + o[0]) * s.dots - x0, (o[1] - b) * s.dots - y0) for a, b in e]; dr = ImageDraw.Draw(g); [dr.line([a, b], fill=255, width=1) for a, b in zip(p, p[1:]) if np.hypot(a[0] - b[0], a[1] - b[1]) < .03 * s.dots]; d = distance_transform_edt(np.array(g) == 0) / s.dots; al = (u + v) % .0032 < .0022
                if dark: c = c * (1 - dark * np.exp(-(d / .0009) ** 2) - .10 * np.exp(-(d / .0035) ** 2))[..., None]
                for z in ins: c = c * (1 - (.30 * al + .10) * np.exp(-((d - z) / .00045) ** 2) - .05 * np.exp(-((d - z) / .0018) ** 2))[..., None]
            for a, b in k.get('buttons', []): d = np.hypot(u - a, v - b); r = .0052; f = ease((r - d) / .0006); sh = ease((r + .0012 - d) / .0012); face = np.array([240., 234., 238.]) * (1 - .16 * np.exp(-((d - r * .72) / .0007) ** 2) + .05 * (v - b) / r)[..., None]; holes = sum(np.exp(-(np.hypot(u - a - i_ * .0010, v - b - j_ * .0010) / .00055) ** 2) for i_ in (1, -1) for j_ in (1, -1)); face = face * (1 - .55 * np.minimum(holes, 1))[..., None]; c = c * (1 - .35 * sh)[..., None]; c = c * (1 - f)[..., None] + face * f[..., None]
            im[y0:y1, x0:x1] = c * k.get('dim', 1.)
        return im.clip(0, 255).astype(np.uint8), out
def overshirt(man, M, folk, under, others, mesh, turned_in, say=print):
    """the overshirt on him: (the piece as finish.py takes it, its points, how much of each is his arm's). others: what else keeps the light off it, [(points, triangles)]"""
    x0, F, sv, tag, w, E, rings = loose(man, M, folk, under, say); x = settled(folded(x0, F, w, tag, rings), F, sv, w, E, folk, under, say=say); X, f, s, ix = collar(x, F, E, folk, say); n = len(x); m = len(F); F = np.r_[F, f]; sv = np.r_[sv, s]; tag = np.r_[tag, np.full(len(f), 'collar', object)]; w = np.r_[w, np.zeros(len(X) - n)]
    own = np.r_[np.repeat([0, 1, 2], [(tag == 'front').sum() // 2] * 2 + [(tag == 'back').sum()]) if 0 else np.zeros(0, int)]; mid = X[F].mean(1)[:, 0]; piece = np.where(tag == 'front', np.where(mid > 0, 0, 1), np.where(tag == 'back', 2, np.where(tag == 'sleeve', np.where(mid > 0, 3, 4), 5))); N = skin.normals(X, F); sky = open_sky(X, N, [(X, F)] + others); A = around(F, len(X)); sky = .5 * sky + .5 * (A @ sky); base = np.percentile(sky[:n], 85); light = .56 + .44 * np.clip(sky / base, 0, 1.03); flat_ = N.copy()
    for _ in range(26): flat_ = .4 * flat_ + .6 * (A @ flat_)
    flat_ = unit(flat_); aside = unit(np.cross(V3(0, 1, 0), flat_)); key = unit(aside * .8 + V3(0, .45, 0)); light = light * (1 + np.clip(.75 * ((N - flat_) * key).sum(1), -.20, .10)); say('light on it: %s' % np.percentile(light, (1, 10, 50, 90)).round(2))
    c = Cloth(); uv = lambda pc, i: sv[piece == pc][F[piece == pc] == i][0]; r = {b: rings[b] for b in rings}
    for pc in range(6):
        on = piece == pc; k = dict(sv=sv[on], v=F[on], light=light)
        if pc < 2: b = (1, -1)[pc]; e = E[b]['edge']; k.update(at=uv(pc, e[len(e) // 3]), lines=[(e, (.0035, .030), 0), (E[b]['hem'], (.0065,), 0), (E[b]['hole'], (.0065,), .30), (E[b]['shoulder'], (.0050,), .26), (E[b]['side'], (), .22), (E[b]['neck'], (), .30)])
        if pc == 1: y_ = X[e, 1]; p = [uv(pc, e[int(np.argmin(np.abs(y_ - h)))]) for h in np.linspace(1.325, 1.00, 5)]; into = unit(sv[on].reshape(-1, 2).mean(0) - p[2]) * [1, 0]; k['buttons'] = [tuple(q + np.sign(into) * [.0150, 0]) for q in p]
        if pc == 2: j = int(np.argmin(np.linalg.norm(X[:n] - [0, 1.10, -.13], axis=1))); k.update(at=uv(pc, j) + [CHECK * .25, 0], lines=[(np.r_[E[0]['hem', 1], E[0]['hem', -1][::-1][1:]], (.0065,), 0)] + [(E[0][q, b], (), .28) for q in ('hole', 'shoulder', 'side', 'neck') for b in (1, -1)])
        if pc in (3, 4): b = (1, -1)[pc - 3]; q = r[b]; j = int(np.argmax(X[q[0], 1])); k.update(at=uv(pc, q[-1, j]) + [CHECK * .25, 0], lines=[(q[-1], (.0230,), 0), (np.r_[q[0], q[0][:1]], (), .32)])
        if pc == 5: k.update(at=uv(pc, ix[-1, ix.shape[1] // 2]), lines=[(np.r_[ix[3:, 0][::-1], ix[-1], ix[3:, -1]], (.0055,), 0)])
        c.add(**k)
    for pc in (3, 4): on = piece == pc; g = c.got[pc]; c.add(sv=sv[on], v=F[on], light=np.full(len(X), 1.), at=g['at'], dim=.50)      # (the inside of the sleeves: the same check, in the shade)
    img, at = c.paint(); q = np.zeros_like(sv); [q.__setitem__(piece == pc, at[pc]) for pc in range(6)]; k = mesh(X, F, None, tag='body'); k = dict(k, tag=tag.copy(), sv=q, W=None); ln = [(F[piece == pc], at[pc + 3]) for pc in (3, 4)]; k['sleeve_in'] = ln; k.update(img=img, img_at=(0., 0., c.dots), cuts=[(0, *img.shape[:2])], wide=True, ends={b: rings[b][-1] for b in rings}); say('its picture: %d by %d dots' % img.shape[1::-1]); return k, X, w
def lined(k, x, W, w, mesh, deep=.0036):
    """the sleeves' insides: the same cloth a hair further in, darker"""
    n = len(x); N = skin.normals(x[:len(x)], k['F'][~np.isin(k['tag'], ['hem'])])
    for F, sv in k.pop('sleeve_in'): v, g = np.unique(F, return_inverse=True); g = g.reshape(-1, 3); n = len(x); y = x[v] - N[v] * deep; h = mesh(np.r_[x, y], n + g[:, ::-1], None, tag='hem'); k = dict(k, P=np.r_[k['P'], y], F=np.r_[k['F'], h['F']], uv=np.r_[k['uv'], h['uv']], col=np.r_[k['col'], h['col']], tag=np.r_[k['tag'], h['tag']], sv=np.r_[k['sv'], sv[:, ::-1]], of=np.r_[k['of'], v]); x = h['P']; W = np.r_[W, W[v]]; w = np.r_[w, w[v]]
    return k, x, W, w
