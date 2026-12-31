# TOMMY'S OWN CLOTHES ON HIS NEW BODY: python3 dress.py <body.glb> <work folder>
# The original model's overshirt, T-shirt and shorts (assets/tommy.glb), the same cloth and the same picture, at the size the game shows them on him: within a centimetre of its outline, front, side
# and back (SHAPE, TEE and OLD hold it). The overshirt's chest, shoulders, back and collar are the original's own cloth, settled on him (cloth.py). Below his arms it's one even piece on that outline,
# with a clean hem and front edges, and the sleeves are set in at the shoulder, to a clean cuff: overshirt(). The original's picture is laid on both place by place. Everything here is worked out
# once: what's written is a still shape and how it follows his bones.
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
    def like(s, J, arms=None):
        """standing as somebody else does (J: where their joints are): each leg bone pointing as theirs, each arm reaching for their elbow and wrist (arms: or hanging as their own do, that many degrees further out)"""
        legs = {a + q: unit(J[b + q] - J[a + q]) for q in ('_l', '_r') for a, b in (('thigh', 'shin'), ('shin', 'foot'))}; return s.stand(arms, way=legs) if arms is not None else s.stand(way={**legs, **{a + q: lambda x, b=b + q: unit(J[b] - x) for q in ('_l', '_r') for a, b in (('upperarm', 'forearm'), ('forearm', 'hand'))}})
    def stand(s, arms=0., legs=0., way={}):
        """every bone (n x 3 x 4: its turn, its joint's place), standing as the body was made to, the arms and the legs this many degrees further out (way: or each pointing that way)"""
        flat = s.stand() if way else None; next_ = dict(upperarm='forearm', forearm='hand', thigh='shin', shin='foot')
        D, X = {}, {}
        def go(k):
            if k in D: return
            p = s.par[k]
            if p is None: D[k], X[k] = s.loc[k], s.J[k].copy()
            else: go(p); D[k] = D[p] @ s.loc[k]; X[k] = X[p] + D[p] @ (s.J[k] - s.J[p])
            for q, m in (('_l', 1), ('_r', -1)):
                if k == 'upperarm' + q or k == 'upperarm_twist' + q: D[k] = rz(arms * m) @ D[k]
                if k == 'thigh' + q or k == 'thigh_twist' + q: D[k] = rz(legs * m) @ D[k]
                b = k[:-2].replace('_twist', ''); on = way.get(b + q) if k.endswith(q) and b != 'forearm' or k == 'forearm' + q else None
                if on is not None: on = on(X[k]) if callable(on) else on; D[k] = BD.turn(D[k] @ (s.J[next_[b] + q] - s.J[b + q]), on) @ D[k]
                if way and k == 'foot' + q: D[k] = flat[s.at[k], :, :3]      # (his feet flat)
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
#   (the game's own model as he stands in it, assets/tommy.glb with his arms down: every width within a centimetre)
SHAPE = np.array([[.84, .180, .150, -.121], [.92, .174, .147, -.127], [1.00, .168, .142, -.121], [1.08, .158, .139, -.117], [1.17, .163, .136, -.115], [1.22, .167, .132, -.117]])
TEE = np.array([[.84, .184, .155, -.103], [.88, .190, .152, -.109], [.92, .178, .149, -.112], [1.00, .162, .144, -.112], [1.08, .152, .137, -.108], [1.17, .157, .130, -.107], [1.22, .160, .126, -.109]])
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
def evened(P, F, n, w=None):
    """the same cloth with its small creases ironed out (what sets its size where it was bunched up)"""
    A = around(F, len(P)); e = rim(F, len(P)); w = np.where(e, 0, 1. if w is None else w)[:, None]; Q = P.copy()
    for _ in range(n): Q = Q + .55 * w * (A @ Q - Q); Q = Q - .565 * w * (A @ Q - Q)
    return Q
class Folk:
    """his body as something to lie on: the trunk and the arms apart"""
    def __init__(s, man, Q, M):
        s.man, s.M = man, M; q = Q[man.one]; W = man.W[man.one]; a = W[:, man.arms].sum(1); fa = a[man.Fw]; s.trunk = Solid(q, man.Fw[fa.max(1) < .55]); s.arm = Solid(q, man.Fw[fa.min(1) > .45]); s.all = Solid(q, man.Fw)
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
# ---------------------------------------------------------------- the overshirt, made as a real one is
def fitted(X, y, k, ridge=1e-7): A = X * k[:, None]; return np.linalg.solve(A.T @ X + ridge * k.sum() * np.eye(X.shape[1]), A.T @ y)      # (a smooth surface through what's near)
def turned_in(k, x, W, w, deep=.010, below=1.318):
    """front edges, hem and cuffs turned in, so the cloth has a thickness; what's turned in wears the picture beside it"""
    F = k['F']; n = len(x); N = skin.normals(x, F); u, c = skin.edge_count(F); S = {tuple(e) for e in u[c == 1].tolist()}; D = np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]; own = np.tile(np.arange(len(F)), 3); g = np.array([tuple(sorted(d)) in S and max(x[d[0], 1], x[d[1], 1]) < below for d in D.tolist()]); e, own = D[g], own[g]; v = np.unique(e); at = {int(a): i for i, a in enumerate(v)}; o = np.zeros((n, 3)); t = unit(x[e[:, 1]] - x[e[:, 0]]); q = np.cross(N[e].mean(1), t); [np.add.at(o, e[:, i], q) for i in (0, 1)]; into = unit(o[v]); g = Solid(x, F, k=4); p = x[v] + into * deep; h, nn, _ = g.near(p); R = [x[v] - N[v] * .0016, p - nn * (h + .0030)[:, None]]; m = len(v); ix = lambda a, r: a if r == 0 else n + (r - 1) * m + at[int(a)]; Fn, Un, Sn = [], [], []
    for (a, b), f in zip(e.tolist(), own):
        A = x[F[f]]; E = np.linalg.pinv(np.stack([A[1] - A[0], A[2] - A[0]], 1))
        for r in (0, 1):
            for T in ((ix(b, r), ix(a, r), ix(a, r + 1)), (ix(b, r), ix(a, r + 1), ix(b, r + 1))):
                pl = np.array([x[c_] + into[at[c_]] * (0, .002, deep)[z] for c_, z in (((b, r), (a, r), (a, r + 1)) if len(Fn) % 2 == 0 else ((b, r), (a, r + 1), (b, r + 1)))]); st = (pl - A[0]) @ E.T; Fn.append(T); [l.append(z[f][0] + st @ np.stack([z[f][1] - z[f][0], z[f][2] - z[f][0]])) for l, z in ((Un, k['uv']), (Sn, k['sv']))]
    h = mesh(np.r_[x, R[0], R[1]], np.array(Fn), np.array(Un), tag='hem'); return dict(k, P=np.r_[k['P'], k['P'][v], k['P'][v]], F=np.r_[F, h['F']], uv=np.r_[k['uv'], h['uv']], col=np.r_[k['col'], h['col']], tag=np.r_[k['tag'], h['tag']], sv=np.r_[k['sv'], np.array(Sn)], of=np.r_[np.arange(n), v, v]), h['P'], np.r_[W, W[v], W[v]], np.r_[w, w[v], w[v]]
XA, YB, YU, LIFT = .155, 1.200, 1.245, .015; FRONT, BACK = ((1.20, 1.25, 1.35, 1.42), (.92, .90, .82, .92)), ((1.20, 1.25, 1.35, 1.42), (.90, .86, .86, .92))      # (where the sleeves are set in; where the piece below his arms starts, and how high it goes under them; how much thinner through the chest the game stands him than the file has him)
def lined(k, x, W, w):
    """a dark lining across each sleeve, a little way up it round his arm, so nobody sees up it"""
    for ring, c in k['lining']: n = len(x); r = np.array(ring); m = len(r); p = c + (x[r] - c) * k.get('lining_in', .985); F = np.array([(n + i, n + (i + 1) % m, n + m) for i in range(m)]); h = mesh(np.r_[x, p, [c]], F, None, tag='hem'); near = W[r].mean(0); k = dict(k, P=np.r_[k['P'], p, [c]], F=np.r_[k['F'], h['F']], uv=np.r_[k['uv'], h['uv']], col=np.r_[k['col'], h['col']], tag=np.r_[k['tag'], h['tag']], sv=np.r_[k['sv'], np.tile(k['dark'], (m, 3, 1))], of=np.r_[k['of'], r, r[:1]]); x = h['P']; W = np.r_[W, W[r], [near]]; w = np.r_[w, np.ones(m + 1)]
    return k, x, W, w
def path(e, start):
    """edges joined up in order, from the point `start`"""
    J = {}; [(J.setdefault(i, []).append(j), J.setdefault(j, []).append(i)) for i, j in e]; o = [start]; seen = {start}
    while (z := [j for j in J.get(o[-1], []) if j not in seen]): o.append(z[0]); seen.add(z[0])
    return o
def colours(pic, k, tr, p):
    """the original's colour at the place on some of its faces nearest each point"""
    from scipy.ndimage import map_coordinates; from finish import nearest; h, w = pic.a.shape[:2]; o = np.zeros((len(p), 3))
    for i in range(0, len(p), 60000): f, b, _, _ = nearest(k['P'], k['F'][tr], p[i:i + 60000]); uv = (k['uv'][tr[f]] * b[..., None]).sum(1); o[i:i + 60000] = np.stack([map_coordinates(pic.a[..., c], [uv[:, 1] * h - .5, uv[:, 0] * w - .5], order=1, mode='nearest') for c in range(3)], -1)
    return o
def grid_at(A, i, j): from scipy.ndimage import map_coordinates; return np.stack([map_coordinates(A[..., c], [i, j], order=1, mode='nearest') for c in range(A.shape[-1])], -1)
class Sheets:      # (pieces of picture put together on one, a little apart)
    def __init__(s, dots): s.dots, s.at, s.im = dots, 8, []
    def add(s, w, h, paint):
        """a piece w by h metres: paint(across, down) gives its colours. -> where its corner is, metres"""
        W, H = int(w * s.dots) + 16, int(h * s.dots) + 16; u, v = np.meshgrid(np.clip((np.arange(W) + .5 - 8) / s.dots, 0, w), np.clip((np.arange(H) + .5 - 8) / s.dots, 0, h)); s.im.append((s.at, paint(u.ravel(), v.ravel()).reshape(H, W, 3))); y = s.at + 8; s.at += H; return np.array([8 / s.dots, y / s.dots])
    def whole(s): W = max(i.shape[1] for _, i in s.im); o = np.full((s.at, W, 3), 200.); [o.__setitem__((slice(y, y + i.shape[0]), slice(0, i.shape[1])), i) for y, i in s.im]; return o.clip(0, 255).astype(np.uint8)
def chest(k, folk, under):
    """what's kept of the original's own overshirt: its chest, shoulders, back and collar, as far as the sleeves and down to under the arms. (the piece, where it goes, its place in the file)"""
    s = dict(k, P=k['P'] - [CX, 0, 0], W=None); s, f = split(s, XA - np.abs(s['P'][:, 0]), .15); s = take(s, f[s['F']].sum(1) > 0); s, f = split(s, np.where(np.abs(s['P'][:, 0]) < .3, s['P'][:, 1] - YB, 1), 0.); s = take(s, f[s['F']].sum(1) > 0); l = skin.pieces(len(s['P']), s['F'])[s['F'][:, 0]]; s = take(s, l == np.argmax(np.bincount(l))); P = s['P']; n = len(P); x = np.abs(P[:, 0]); G = P.copy(); G[:, 2] = (P[:, 2] + .02) * np.where(P[:, 2] > -.02, np.interp(P[:, 1], *FRONT), np.interp(P[:, 1], *BACK)) - .02; e = rim(s['F'], n); G = evened(G, s['F'], 14, ease((x - .06) / .05) * (P[:, 1] < 1.44)); neck = np.hypot(P[:, 0], P[:, 2] + .02) < .10
    G = settle_plain(s, G, lambda q: [folk.trunk.hit(q, ~neck, .009), folk.trunk.hit(q, neck, .002), under.hit(q, q[:, 1] < 1.37, .005)], 600., bend=.010, lo=.9, hi=1.08, times=80); G[:, 1] += LIFT * ease((np.abs(G[:, 0]) - .055) / .05) * ease((G[:, 1] - 1.33) / .07); return s, G, P
def sleeve(L, b, under, middle, o, e, folk, cuff, size, src, colour, along=10):
    """a sleeve from an armhole down to a clean cuff, hanging round his arm.
    L: the armhole's points in order (over the shoulder to the back, then under the arm, `under` the middle of that); b: 1 his left, -1 his right; middle: the armhole's; o, e: his shoulder and elbow; cuff: how high it ends;
    size: the cuff out from the bone, in towards him, front and back, and how far it sits forward. src: the original's sleeve, held straight out (P, F; y, z: its middle; from `armhole` to `cuff` out, good for `round` radians each way from the top; slant: how much shorter it is underneath); colour(places on it, its triangles, where on the new one, how far down) -> colours"""
    n = len(L); d = unit(e - o); c = o + d * ((o[1] - cuff) / -d[1]); psi = np.unwrap(np.arctan2(L[:, 2] - middle[2], L[:, 1] - middle[1])); outw = unit(V3(b, 0, 0) - d * (d[0] * b)); fwd = np.cross(outw, d) * b; fwd = fwd if fwd[2] > 0 else -fwd; end = c + outw * (np.where(np.cos(psi) > 0, size[0], size[1]) * np.cos(psi))[:, None] + fwd * (size[2] * np.sin(psi) + size[3])[:, None]; dist = np.linalg.norm(end - L, axis=1); t0 = unit(np.c_[np.full(n, b * 1.), -.30 * np.maximum(np.cos(psi), 0) - .5 * np.maximum(-np.cos(psi), 0), .25 * np.sin(psi)]); k1, k2 = .42 * dist, .40 * dist; t = np.linspace(0, 1, along + 1)[:, None, None]; S = (1 - t) ** 3 * L + 3 * (1 - t) ** 2 * t * (L + t0 * k1[:, None]) + 3 * (1 - t) * t ** 2 * (end - d * k2[:, None]) + t ** 3 * end
    for q in range(10):      # (clear of his arm, and even again)
        for r in range(2, along + 1): h, nn, _ = folk.all.near(S[r]); S[r] = S[r] + nn * np.where((np.cos(psi) > -.55) & (h < .006), .006 - h, 0)[:, None]
        Z = S.copy(); Z[1:-1] = .5 * S[1:-1] + .125 * (S[:-2] + S[2:] + np.roll(S, 1, 1)[1:-1] + np.roll(S, -1, 1)[1:-1]); Z[-1] = .6 * S[-1] + .2 * (np.roll(S[-1], 1, 0) + np.roll(S[-1], -1, 0)); S = Z if q < 9 else S
    print('sleeve', 'left' if b > 0 else 'right', 'round, row by row, cm:', [round(100 * float(np.linalg.norm(np.diff(np.r_[z, z[:1]], axis=0), axis=1).sum())) for z in S], 'long', (100 * np.percentile(np.linalg.norm(np.diff(S, axis=0), axis=2).sum(0), (2, 50, 98))).round(1))
    # its picture: the original's sleeve: as far up from the cuff, and as far round from the top (to the front and to the back, meeting under his arm)
    mid = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[S[along // 2], S[along // 2][:1]], axis=0), axis=1))]; ln = np.concatenate([np.zeros((1, n)), np.cumsum(np.linalg.norm(np.diff(S, axis=0), axis=2), 0)]); long = ln.max(1); up = ln[-1] - ln; cum = np.c_[np.zeros(along + 1), np.cumsum(np.linalg.norm(np.roll(S, -1, 1) - S, axis=2), 1)]; j0 = int(np.argmin(np.abs((psi + np.pi) % (2 * np.pi) - np.pi))); rnd = cum - cum[:, [j0]]; rnd[:, under:] -= cum[:, [-1]]; fw = 1 if np.sin(psi[max(j0 - 3, 0)]) > 0 else -1
    P, F, y0, z0, A, R_ = src['P'], src['F'], src['y'], src['z'], src['armhole'], src['round']; th = np.linspace(-np.pi, np.pi, 121); xs = np.linspace(A, src['far'], 40); sl = np.where((P[F][:, :, 0] * b > A - .03).all(1) & (P[F][:, :, 1].min(1) > src['low']))[0]; Rf = rays(np.c_[P[:, 2] - z0, P[:, 0] * b, P[:, 1] - y0], F[sl], th[:-1], np.repeat(xs[:, None], 120, 1), V3(0, 0, 0)); Rf = np.where(np.isnan(Rf), np.nanmedian(Rf), Rf); Rf = np.c_[Rf, Rf[:, :1]]; Rm = np.convolve(np.pad(Rf[:, np.abs(th) < 1.7].mean(1), 4, 'edge'), np.ones(9) / 9, 'valid')
    def paint(u, v):
        j = np.interp(u, mid, np.arange(n + 1)); i = np.interp(v, long, np.arange(along + 1)); g = grid_at(np.stack([np.c_[up, up[:, :1]], rnd], -1), i, j); q = src['cuff'] - g[:, 0] * (src['cuff'] - A) / up.max(); w = -fw * g[:, 1] / np.interp(q, xs, Rm); w = np.abs((w - R_) % (4 * R_) - 2 * R_) - R_; q = q - (q - A) * src.get('slant', 0) / (src['cuff'] - A) * (1 - np.cos(w)) / 2; r = grid_at(Rf[..., None], np.interp(q, xs, np.arange(40)), (w + np.pi) / (2 * np.pi) * 120)[:, 0]
        return colour(np.c_[b * q, y0 + r * np.cos(w), z0 + r * np.sin(w)], sl, grid_at(np.concatenate([S, S[:, :1]], 1), i, j), i)
    return dict(S=S, mid=mid, long=long, paint=paint, d=d)
def sewn(q, ring, at, o):
    """a sleeve's triangles, their places in the picture (o: its corner there), and how much each new point is the arm's. ring: the armhole's points; at: the number of its first new one"""
    n = len(ring); along = len(q['S']) - 1; mid, L = q['mid'], q['long']; ix = lambda r, j: ring[j % n] if r == 0 else at + (r - 1) * n + j % n; F, V = [], []
    for r in range(along):
        for j in range(n): a, b, c, d = (mid[j], L[r]), (mid[j + 1], L[r]), (mid[j + 1], L[r + 1]), (mid[j], L[r + 1]); F += [(ix(r, j), ix(r, j + 1), ix(r + 1, j + 1)), (ix(r, j), ix(r + 1, j + 1), ix(r + 1, j))]; V += [np.array((a, b, c)) + o, np.array((a, c, d)) + o]
    return F, V, np.repeat(ease((np.arange(1, along + 1) / along - .05) / .65), n)
def overshirt(k, T, man, M, folk, under, pic, cuff, cols=76, rows=13, along=10, dots=1700.):
    """the overshirt: the original's chest and collar; one even piece below his arms, on the outline the game shows; sleeves set in at the shoulder and hanging to a clean cuff. The original's picture lies on it place by place, its checks at their own size"""
    top, G, P0 = chest(k, folk, under); n = len(G); u, c = skin.edge_count(top['F']); e = u[c == 1]; lo, ho = np.abs(P0[:, 1] - YB) < 1e-7, np.abs(np.abs(P0[:, 0]) - XA) < 1e-7; el = e[lo[e].all(1)]; q = np.sign(P0[:, 0]); ends = np.bincount(el.ravel(), minlength=n) == 1; z = P0[:, 2]; front = {b: next(i for i in np.where(ends & (q == b) & (z > 0) & ~ho)[0]) for b in (1, -1)}; fr = {b: path(el.tolist(), front[b]) for b in (1, -1)}; bk = path(el.tolist(), next(i for i in np.where(ends & (q == -1) & (z < 0) & ho)[0])); arm = {b: path(e[(ho & (q == b))[e].all(1)].tolist(), fr[b][-1]) for b in (1, -1)}; assert arm[1][-1] == bk[-1] and arm[-1][-1] == bk[0], 'the armholes do not meet the back'
    D = np.zeros((n, 3)); on = np.zeros(n, bool)
    for b in (1, -1):      # (each armhole an even curve, the cloth beside it with it)
        i = np.array(arm[b]); q_ = G[i].copy(); l_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P0[i], axis=0), axis=1))]
        for h_ in range(len(i)): K_ = np.exp(-((l_ - l_[h_]) / .030) ** 2 / 2); q_[h_] = fitted(np.c_[np.ones(len(l_)), l_ - l_[h_], (l_ - l_[h_]) ** 2], G[i], K_)[0]
        D[i[1:-1]] = (q_ - G[i])[1:-1]; on[i] = 1
    for b in (1, -1):      # (and each front edge, from his collar down)
        i = np.array(path(e[~(lo | ho)[e].any(1) | np.isin(e, fr[b][0]).any(1) & ~lo[e].all(1)].tolist(), fr[b][0])); i = i[: int(np.argmax(G[i, 1] > 1.37)) or len(i)]; y_ = G[i, 1]; f_ = 1 - ease((y_ - 1.31) / .05); q_ = G[i].copy()
        for h_ in range(len(i)): K_ = np.exp(-((y_ - y_[h_]) / .045) ** 2 / 2); q_[h_] = fitted(np.c_[np.ones(len(y_)), y_ - y_[h_]], G[i], K_)[0]
        q_[:, 1] = y_; D[i] = (q_ - G[i]) * f_[:, None]; on[i] = 1; print('front edge', b, 'evened by at most %.0f mm over %d points' % (1000 * np.linalg.norm(D[i], axis=1).max(), len(i)))
    As = around(top['F'], n); E_ = D.copy()
    for _ in range(10): E_ = np.where(on[:, None], D, .93 * (As @ E_))
    G = G + E_
    ang = lambda p: np.arctan2(p[..., 0], p[..., 2]); new = lambda y, a: T.look(T.new, np.clip(y, Y0, Y1), (a + np.pi) % (2 * np.pi) - np.pi)
    # under each arm: new points from the chest round to the back, a little higher in the middle
    X = [G]; count = n; arc = {}; m_ = 13
    for b in (1, -1):
        i, j = fr[b][-1], (bk[-1] if b > 0 else bk[0]); a0, a1 = ang(G[i]), ang(G[j]); a1 = a1 if a1 * b > 0 else a1 + 2 * np.pi * b; t = np.linspace(0, 1, m_ + 2)[1:-1]; a = a0 + (a1 - a0) * t; ri, rj = np.hypot(*G[i, [0, 2]]) - new(YB, a0), np.hypot(*G[j, [0, 2]]) - new(YB, a1); r = new(np.full(m_, YB), a) + ri * (1 - ease(t / .3)) + rj * ease((t - .7) / .3); y = YB + (YU - YB) * np.sin(np.pi * t) ** .7; X.append(np.c_[np.sin(a) * r, y, np.cos(a) * r]); arc[b] = list(range(count, count + m_)); count += m_
    ch = np.array(fr[-1] + arc[-1] + bk + arc[1][::-1] + fr[1][::-1]); X = np.concatenate(X); C = X[ch]; ca = np.unwrap(ang(C)); ca = ca if ca[-1] < ca[0] else ca - 0; nr = len(ch)
    # the piece below: its front edges and its hem as the original's, moved with the cloth
    F0, Pk = k['F'], k['P'] - [CX, 0, 0]; R_ = rim(F0, len(Pk)); ak, sk, out, Hk, Hn = T.where(k['P']); e_ = {b: np.where(R_ & (ak * b > 0) & (np.abs(ak) < 1.1) & (Pk[:, 1] > .96) & (Pk[:, 1] < 1.26) & (Pk[:, 2] > .05))[0] for b in (1, -1)}; hm = np.where(R_ & (Pk[:, 1] < .99) & (np.abs(Pk[:, 0]) < .27) & (sk > .13))[0]
    def new_angle(sn, y, b):      # (the angle that far round the new outline from the front)
        lo_, hi_ = np.zeros(np.shape(sn)), np.full(np.shape(sn), np.pi)
        for _ in range(30): m = (lo_ + hi_) / 2; v = np.abs(T.look(T.sn, np.clip(y, Y0, Y1), m * b)); lo_, hi_ = np.where(v < sn, m, lo_), np.where(v < sn, hi_, m)
        return lo_ * b
    line = lambda xs, ys, at, wide: np.array([fitted(np.c_[np.ones(len(xs)), xs - h], ys, np.exp(-((xs - h) / wide) ** 2 / 2) + 1e-6)[0] for h in np.ravel(at)]).reshape(np.shape(at)); yy = np.linspace(.88, YB, 40); ea = {b: new_angle(T.strip(line(Pk[e_[b], 1], sk[e_[b]], yy, .07)), yy, b) for b in (1, -1)}; fade = lambda y, w=.07: np.exp(-(np.maximum(YB - y, 0) / w) ** 2); edge = lambda b, y: np.interp(y, yy, ea[b]) + (ang(G[fr[b][0]]) - ea[b][-1]) * fade(y)
    hs = np.where(sk[hm] < T.side(k['P'][hm]), T.strip(sk[hm]), Hn[hm] - (Hk[hm] - sk[hm])) * np.sign(ak[hm]); ha = np.array([new_angle(np.array(abs(v)), np.array(.92), np.sign(v)) for v in hs]); hx = np.r_[ha - 2 * np.pi, ha, ha + 2 * np.pi]; hy = np.tile(Pk[hm, 1], 3); hem = lambda a: line(hx, hy, a, .16)
    tt = np.linspace(0, 1, cols + 1); span = lambda y: (edge(-1, y), edge(1, y) - 2 * np.pi); tc = (ca - ca[0]) / (ca[-1] - ca[0]); tc = np.maximum.accumulate(tc + np.arange(nr) * 1e-9); ah = -.6 - tt * (2 * np.pi - 1.2)
    for _ in range(4): h = hem(ah); a0, a1 = span(h); ah = a0 + tt * (a1 - a0)
    yc = np.interp(tt, tc, C[:, 1]); v = ((np.arange(rows) + 1) / rows); Y = yc - .010 + (h - yc + .010) * ((v[:, None] - v[0]) / (1 - v[0])); a0, a1 = span(Y); A = a0 + tt * (a1 - a0); up = A * 0 + np.interp(tt, tc, ca); g_ = np.exp(-((yc - Y) / .05) ** 2); A = A * (1 - g_) + up * g_; R = new(Y, A); off = np.interp(tt, tc, np.hypot(C[:, 0], C[:, 2])) - new(np.full(cols + 1, YB), np.interp(tt, tc, ca)); R = R + off * np.exp(-((yc - Y) / .04) ** 2)
    R0 = R.copy()
    for _ in range(6):      # (over him and his T-shirt, evenly)
        p = np.stack([R * np.sin(A), Y, R * np.cos(A)], -1).reshape(-1, 3); D = np.max([np.where((q_ := o_.near(p))[2] < .035, np.clip(m_ - q_[0], 0, .010), 0) for o_, m_ in ((folk.trunk, .009), (under, .005))], 0).reshape(R.shape); Z = D.copy()
        for _ in range(16): z_ = np.pad(Z, 1, 'edge'); Z = np.maximum(D, (z_[:-2, 1:-1] + z_[2:, 1:-1] + z_[1:-1, :-2] + z_[1:-1, 2:]) / 4)
        R = R + Z
    print('below his arms: angles', A[:, 0].round(2)[[0, -1]], A[:, -1].round(2)[[0, -1]], 'pushed out at most %.0f mm' % (1000 * (R - R0).max()), 'half width', [round(100 * float(np.abs(R[i] * np.sin(A[i])).max()), 1) for i in range(rows)], 'front/back', [(round(100 * float((R[i] * np.cos(A[i])).max()), 1), round(100 * float((R[i] * np.cos(A[i])).min()), 1)) for i in range(rows)])
    B = np.stack([R * np.sin(A), Y, R * np.cos(A)], -1); nb = len(X); at = lambda i, j: nb + i * (cols + 1) + j; Fo, St = [], []; i = j = 0
    top_ = np.stack([np.interp(tt, tc, C[:, c_]) for c_ in range(3)], -1); full = np.concatenate([top_[None], B]); V = np.r_[0, np.cumsum(np.linalg.norm(np.diff(full, axis=0), axis=2).mean(1))]; L = np.linalg.norm(np.diff(B[rows // 2], axis=0), axis=1).sum(); sh = Sheets(dots)
    # its picture: how far round the cloth each place is, and the original's own cloth that far round from its front, or from its back
    ga = np.concatenate([np.interp(tt, tc, ca)[None], A]); gy = full[..., 1]; wr = (ga + np.pi) % (2 * np.pi) - np.pi; sg = np.abs(T.look(T.sn, np.clip(gy, Y0, Y1), wr)); Hg = np.abs(T.look(T.sn, np.clip(gy, Y0, Y1), np.sign(wr) * np.pi * .99999)); Hf = np.abs(T.look(T.so, np.clip(gy, Y0, Y1), np.sign(wr) * np.pi * .99999)); e105 = .105 * T.TEE; fro = np.where(sg < e105, sg / T.TEE, sg - e105 + .105); bac = Hf - (Hg - sg); isf = np.cos(wr) * T.look(T.new, np.clip(gy, Y0, Y1), wr) > -.012
    own = lambda i: sk_top[i]; at_, sk_top, _, _, _ = T.where(top['P'] + [CX, 0, 0]); cs = np.array([sk_top[i] if i < n else np.nan for i in ch]); cf = np.array([i < n for i in ch]); fix = np.where(cf, cs, 0); fg = np.interp(tc, tt, np.where(isf[0], fro[0], bac[0])); dl = np.interp(tt, tc[cf], (cs - fg)[cf]); fall = np.exp(-((gy[0] - gy) / .06) ** 2); fro, bac = fro + dl * fall * isf[0], bac + dl * fall * ~isf[0]
    trunk = np.where((np.abs(Pk[F0][:, :, 0]).max(1) < .262))[0]
    ta, ty = np.linspace(-np.pi, np.pi, 361), np.linspace(.88, 1.26, 77); Rt = rays(Pk, F0[trunk], ta[:-1], np.repeat(ty[:, None], 360, 1), V3(0, 0, 0)); ro = T.look(T.old, np.clip(np.repeat(ty[:, None], 360, 1), Y0, Y1), np.repeat(ta[None, :-1], 77, 0)); low = np.where(np.isnan(Rt[:30]), ty[:30, None], 0).max(0) + .008; low = np.array([np.take(low, range(q - 4, q + 5), mode='wrap').max() for q in range(361)]); Rt = np.where(np.isnan(Rt) | (np.abs(Rt - ro) > .03), ro, Rt); Rt = np.c_[Rt, Rt[:, :1]]
    def file_at(s_, y, b):      # (the file's place: the ray at the angle that far round its outline)
        lo_, hi_ = np.zeros(len(s_)), np.full(len(s_), np.pi)
        for _ in range(26): m = (lo_ + hi_) / 2; v_ = np.abs(T.look(T.so, np.clip(y, Y0, Y1), m * b)); lo_, hi_ = np.where(v_ < s_, m, lo_), np.where(v_ < s_, hi_, m)
        l_ = np.interp(lo_ * b, ta, low); y = np.where(y < l_, 2 * l_ - y, y); r = grid_at(Rt[..., None], (y - ty[0]) / (ty[1] - ty[0]), (lo_ * b + np.pi) / (2 * np.pi) * 360)[:, 0]; return np.c_[np.sin(lo_) * b * r + CX, y, np.cos(lo_) * r]
    lft = ga > -np.pi; Hs = lambda y, b: np.abs(T.look(T.so, np.clip(y, Y0, Y1), b * np.pi * .99999)); mid_ = lambda d: np.where(lft, d - Hs(gy, -1), Hs(gy, 1) - d)      # (measured from the middle of his back, so it runs on across it)
    def paint(u_, v_): i_, j_ = np.interp(v_, V, np.arange(rows + 1)), u_ / L * cols; q_ = grid_at(np.stack([mid_(fro), mid_(bac), gy, isf.astype(float)], -1), i_, j_); m = np.where(q_[:, 3] > .5, q_[:, 0], q_[:, 1]); b = np.where(m < 0, -1, 1); return colours(pic, k, trunk, file_at(Hs(q_[:, 2], b) - np.abs(m), q_[:, 2], b))
    o1 = sh.add(L, V[-1], paint); i = j = 0; ts = tc * L; tg = tt * L
    while i < nr - 1 or j < cols:
        if j == cols or (i < nr - 1 and tc[i + 1] < tt[j + 1]): Fo.append((ch[i], ch[i + 1], at(0, j))); St.append(((ts[i], 0), (ts[i + 1], 0), (tg[j], V[1]))); i += 1
        else: Fo.append((ch[i], at(0, j + 1), at(0, j))); St.append(((ts[i], 0), (tg[j + 1], V[1]), (tg[j], V[1]))); j += 1
    for i in range(rows - 1):
        for j in range(cols): a_, b_, c_, d_ = (tg[j], V[i + 1]), (tg[j + 1], V[i + 1]), (tg[j + 1], V[i + 2]), (tg[j], V[i + 2]); Fo += [(at(i, j), at(i, j + 1), at(i + 1, j + 1)), (at(i, j), at(i + 1, j + 1), at(i + 1, j))]; St += [(a_, b_, c_), (a_, c_, d_)]
    X = np.r_[X, B.reshape(-1, 3)]; w = np.zeros(len(X)); body_n = len(Fo); St = [np.array(z_) + o1 for z_ in St]
    def flat(p, b, i):      # (in front of his armpit and behind it the cloth is his chest's, not the sleeve's: which points, and where that is in the file)
        a = np.arctan2(p[:, 0], p[:, 2]); y = np.clip(p[:, 1], Y0, Y1); sg = np.abs(T.look(T.sn, y, a)); e_ = .105 * T.TEE; q_ = np.sign(a); f_ = np.where(sg < e_, sg / T.TEE, sg - e_ + .105); g_ = Hs(y, b) - (np.abs(T.look(T.sn, y, q_ * np.pi * .99999)) - sg); return (p[:, 1] < 1.262) & (p[:, 0] * b < XA + .05) & (i < .62 * along), file_at(np.where(np.cos(a) > 0, f_, g_), np.minimum(p[:, 1], 1.258), q_)
    # the sleeves, set into the armholes
    lining = []
    src = dict(P=Pk, F=F0, y=1.335, z=-.03, low=1.16, armhole=XA, cuff=CUFF_AT, far=.345, round=ROUND)
    for b, sd in ((1, '_l'), (-1, '_r')):
        ring = arm[b] + arc[b][::-1]; q_ = sleeve(X[ring], b, len(arm[b]) + len(arc[b]) // 2, V3(b * XA, 1.325, -.02), M[man.at['upperarm' + sd], :, 3], M[man.at['forearm' + sd], :, 3], folk, cuff, (CUFF_OUT, CUFF_IN, CUFF_DEEP, CUFF_BACK), src, lambda p, sl, at, i: np.where((z_ := flat(at, b, i))[0][:, None], colours(pic, k, trunk, z_[1]), colours(pic, k, sl, p + [CX, 0, 0])), along)
        F_, S_, w_ = sewn(q_, ring, len(X), sh.add(q_['mid'][-1], q_['long'][-1], q_['paint'])); lining.append(([len(X) + (along - 5) * len(ring) + j for j in range(len(ring))], q_['S'][along - 4].mean(0) + q_['d'] * .012)); X = np.r_[X, q_['S'][1:].reshape(-1, 3)]; w = np.r_[w, w_]; Fo += F_; St += S_
    o3 = sh.add(.01, .01, lambda u_, v_: np.tile([[52., 26., 38.]], (len(u_), 1))) + .005
    Fo, St = np.array(Fo), np.array(St); g = X[Fo]; nn = np.cross(g[:, 1] - g[:, 0], g[:, 2] - g[:, 0]); m = g.mean(1)
    for lo_, hi_ in ((0, body_n), (body_n, (body_n + len(Fo)) // 2), ((body_n + len(Fo)) // 2, len(Fo))):      # (every piece the right way out)
        c_ = m[lo_:hi_].mean(0) * ([0, 1, 0] if lo_ == 0 else 1); turn = np.median(((m[lo_:hi_] - c_) * [1, 0, 1] * nn[lo_:hi_]).sum(1)) < 0
        if turn: Fo[lo_:hi_] = Fo[lo_:hi_][:, ::-1]; St[lo_:hi_] = St[lo_:hi_][:, ::-1]
    new_ = mesh(X, Fo, None, tag='body'); new_['tag'][body_n:] = 'sleeve'; print('overshirt made: %d of the original\'s own triangles, %d below his arms, %d in the sleeves; hem %.3f to %.3f up; picture %d by %d' % (len(top['F']), body_n, len(Fo) - body_n, h.min(), h.max(), *sh.whole().shape[1::-1]))
    return dict(P=X, F=np.r_[top['F'], Fo], uv=np.r_[top['uv'], new_['uv']], col=np.r_[top['col'], new_['col']], tag=np.r_[top['tag'], new_['tag']], W=None, sv=np.r_[np.full((len(top['F']), 3, 2), np.nan), St], img=sh.whole(), img_at=(0., 0., dots), cuts=[(y_, *i_.shape[:2]) for y_, i_ in sh.im], lining=lining, dark=o3), X, w
CUFF_OUT, CUFF_IN, CUFF_DEEP, CUFF_BACK, CUFF_AT, ROUND = .053, .050, .070, -.004, .338, 1.9      # (the cuff round his arm: out from the bone, in towards him, front and back; how far out the file has a clean cuff; how far round its sleeve's picture is good)
# ---------------------------------------------------------------- the T-shirt and the shorts
OLD = np.array([[.50, .92, 1., 1.], [.55, .918, .99, .945], [.65, .90, 1.01, .93], [.75, .865, .93, 1.04], [.82, .857, .97, .88], [.86, .847, .945, .82]])      # (height, and how much of the file's width, front and back the game shows)
def own_size(s): P = s['P'].copy(); y = P[:, 1]; a, f, b = (np.interp(y, OLD[:, 0], OLD[:, i]) for i in (1, 2, 3)); P[:, 0] = CX + (P[:, 0] - CX) * a; g = ease((P[:, 2] + .02) / .04); P[:, 2] *= f * g + b * (1 - g); return dict(s, P=P)
def leg_cloth(s, pic, flat=5.):
    """no plain dark patch inside the legs: what the original never showed there wears the denim from further round the same leg"""
    P, F, uv = s['P'], s['F'], s['uv'].copy(); f = P[F]; c = f.mean(1); a = np.linalg.norm(np.cross(f[:, 1] - f[:, 0], f[:, 2] - f[:, 0]), axis=1); rough = np.array([pic.tri(q).mean(1).std() for q in s['uv']]); A = around(F, len(P)); v = np.zeros(len(P)); k = np.zeros(len(P)); [(np.add.at(v, F[:, i], rough), np.add.at(k, F[:, i], 1)) for i in range(3)]; v /= np.maximum(k, 1)
    for _ in range(4): v = .5 * v + .5 * (A @ v)
    bad = (v[F].mean(1) < flat) & (c[:, 1] < .78) & (c[:, 1] > c[:, 1].min() + .02); good = np.where(~bad & (rough > flat * 1.3) & (a > np.percentile(a, 30)))[0]; tree = cKDTree(c[good]); n = 0
    for q in (1, -1):
        on = np.where(bad & ((c[:, 0] - CX) * q > 0))[0]; o = V3(CX + q * .10, 0, 0)
        if not len(on): continue
        best = None
        for d in (60, 80, 100, 120, -60, -80, -100, -120):      # (turned round the leg till it's all on real denim)
            t = np.radians(d); R = np.array([[np.cos(t), 0, np.sin(t)], [0, 1, 0], [-np.sin(t), 0, np.cos(t)]]); m = (f[on] - o) @ R.T + o; r, i = tree.query(m.mean(1)); src = good[i]; w = r.mean(); best = (w, m, src) if best is None or w < best[0] else best
        _, m, src = best; g, e = f[src, 0], np.stack([f[src, 1] - f[src, 0], f[src, 2] - f[src, 0]], 2); k = np.clip(np.linalg.pinv(e) @ np.swapaxes(m - g[:, None], 1, 2), -4, 5); uv[on] = s['uv'][src, 0][:, None] + np.swapaxes(k, 1, 2) @ np.stack([s['uv'][src, 1] - s['uv'][src, 0], s['uv'][src, 2] - s['uv'][src, 0]], 1); n += len(on)
    print('shorts: %d plain faces inside the legs wear real denim' % n); return dict(s, uv=uv)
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
    for it in range(3): Y = np.r_[hem + low[:, None] * (mid - hem), mid + high[:, None] * (yn - mid)]; R = rays(x, good, th, Y, c); xx = np.abs(np.where(np.isnan(R[-1]), .1, R[-1]) * np.sin(th)); lo = np.fmax(np.nan_to_num(rays(*body, th, Y, c)) + .005, np.nan_to_num(rays(*shorts, th, Y, c)) + .0045); xx = np.abs(np.maximum(lo[-1], .05) * np.sin(th)); yn = neck - .010 + .090 - np.sqrt(.090 ** 2 - np.minimum(xx, .050) ** 2) - np.interp(xx, [0, .050, .058, .073], [0, 0, .022, .064])      # (a round neck as the original's: part of a ring 18 cm across, his collar over the rest)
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
def waist(m, x, folk, top, rings=6, fast=1.15):
    """the shorts carried up from where the original's stop (under the T-shirt) to his belly button, on denim from just below, turned over"""
    F = m['F']; n = len(x); u, c = skin.edge_count(F); S = {tuple(e) for e in u[c == 1].tolist()}; D = np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]; hi = x[:, 1].max(); e = np.array([d for d in D.tolist() if tuple(sorted(d)) in S and min(x[d[0], 1], x[d[1], 1]) > hi - .045]); v = np.unique(e); at = {int(a): i for i, a in enumerate(v)}; k = len(v); R = []; mid = x[F].mean(1); fc = cKDTree(mid); y0 = x[v, 1]
    body = folk.trunk
    for i in range(1, rings + 1):
        f = i / rings; p = x[v].copy(); p[:, 1] = y0 + (top - y0) * f
        for _ in range(3): h, nn, _d = body.near(p); nn = unit(nn * [1, 0, 1]); want = np.maximum(.006, (1 - ease(f * fast)) * .05); p = p - nn * np.maximum(h - want, 0)[:, None] + nn * np.maximum(.006 - h, 0)[:, None]; p[:, 1] = y0 + (top - y0) * f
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
def follow_shirt(man, Q, m, x, w, lap=.55, chest=1.22):      # (lap: how much its hem, that lies on his thighs, goes with them; chest: how high the shirt starts going with his shoulders)
    a = man.W[man.one][:, man.arms].sum(1); up = ease((x[:, 1] - chest) / .10)[:, None]; body_ = near_share(man, Q, x, a < .5); body_[:, man.arms] *= .6; L = [i for q in man.legs.values() for i in q]; body_[:, L] = 0; body_ /= body_.sum(1, keepdims=True); W = height_share(man, x[:, 1]) * (1 - up) + body_ * up; s = near_share(man, Q, x, a > .5); t = w[:, None]; l = lap * ease((.96 - x[:, 1]) / .10) * (1 - w); q = ease((x[:, 0] + .05) / .10); W *= 1 - l[:, None]; W[:, man.at['thigh_l']] += l * q; W[:, man.at['thigh_r']] += l * (1 - q); W = W * (1 - t) + s * t; A = around(m['F'], len(x)); r = rim(m['F'], len(x))
    for _ in range(25): W = W + .5 * (A @ W - W)
    return W
def follow_shorts(man, Q, m, x):
    a = man.W[man.one][:, man.arms].sum(1); W = near_share(man, Q, x, a < .2, 16, .03); A = around(m['F'], len(x)); T = height_share(man, x[:, 1]); u = ease((x[:, 1] - .86) / .05)[:, None]; W[:, man.arms] = 0; W /= W.sum(1, keepdims=True); W = W * (1 - u) + T * u
    for _ in range(40): W = W + .5 * (A @ W - W)
    for sd in '_l_r'.split('_')[1:]: W[:, man.at['thigh_' + sd]] += W[:, man.at['shin_' + sd]]; W[:, man.at['shin_' + sd]] = 0
    return W      # (they end above his knee, so they go with his thighs alone: what's above a bending knee and goes with the shin swings the other way, into his leg)
def four(W): i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w /= w.sum(1, keepdims=True); o = np.zeros_like(W); np.put_along_axis(o, i, w, 1); return o
def dress(body, say=20):
    man = Man(body); M = man.stand(ARMS_OUT, LEGS_OUT); Q = man.wear(man.P, man.W, M); folk = Folk(man, Q, M); O = K.original(ROOT + '/assets/tommy.glb'); pic = Picture(ROOT + '/assets/tommy.glb'); T, Tt = Trunk(O), Trunk(O, TEE); shirt, tee = own_pieces(O, pic); out = {}
    # the shorts: as they were in the game, their legs over his
    s = own_size(leg_cloth(O['shorts'], pic)); G = s['P'] - [CX, 0, 0]; one = lambda n: np.ones(n, bool); x = settle_plain(s, G, lambda x: [folk.trunk.hit(x, one(len(x)), .005)], 1500.); print('shorts moved by at most %.0f mm' % (1000 * np.linalg.norm(x - G, axis=1).max())); s, x = waist(s, x, folk, WAIST); x = x + np.c_[np.sign(x[:, 0]) * np.interp(x[:, 1], (.50, .56, .66, .80), (.016, .015, .013, 0)) * ease((np.abs(x[:, 0]) - .085) / .07), 0 * x[:, 1:]]; out['shorts'] = dict(s, x=x, W=four(follow_shorts(man, Q, s, x)))
    # the T-shirt
    pants = Solid(x, s['F']); G = tee_guess(tee, Tt); x = settle_plain(tee, G, lambda x: [folk.trunk.hit(x, one(len(x)), .004), pants.hit(x, x[:, 1] < WAIST + .02, .004)], 900.); print('T-shirt moved by at most %.0f mm' % (1000 * np.linalg.norm(x - G, axis=1).max())); tx = x
    # the overshirt
    under = Solid(tx, tee['F']); T.TEE = .87; k, sx, w = overshirt(shirt, T, man, M, folk, under, pic, CUFF); body_f = k['F'][w[k['F']].max(1) < .4]; q = Q[man.one]; ar = man.W[man.one][:, man.arms].sum(1); tee, x = tube(tee, tx, pic, (q, man.Fw[ar[man.Fw].max(1) < .5]), (out['shorts']['x'], out['shorts']['F']), (sx, body_f), tee['neck']); out['tee'] = dict(tee, x=x, W=four(follow_shirt(man, Q, tee, x, np.zeros(len(x)))))
    k, hx, hW, w = lined(*turned_in(k, sx, follow_shirt(man, Q, k, sx, w), w)); out['shirt'] = dict(k, x=hx, w=w, W=four(hW)); return man, M, Q, folk, out
ARMS_OUT, LEGS_OUT, WAIST, CUFF = 0., 3., 1.0, 1.258
def bind(man, M, o):
    """a piece as it's kept in the file: its points as the bones are bound, and which way they face"""
    F = o['F']; N = skin.normals(o['x'], F); A = np.einsum('vb,bij->vij', o['W'], man.full(M))[:, :, :3]; return dict(o, B=man.bare(o['x'], o['W'], M), NB=unit(np.linalg.solve(A, N[..., None])[..., 0]))
def slim4(W): i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); return i, w / w.sum(1, keepdims=True)
if __name__ == '__main__':
    body, X = sys.argv[1:3]
    if len(sys.argv) > 3: import whole; man, M, Q, folk, out = whole.dress_whole(body, *sys.argv[3:5])      # (anybody else)
    else: man, M, Q, folk, out = dress(body, 0)
    out = {k: bind(man, M, o) for k, o in out.items()}; pickle.dump(dict(out=out, M=M, Q=Q), open(X + '/clothes.pkl', 'wb')); P, F, J, W, n = [], [], [], [], 0
    for k, o in [q for q in out.items() if 'stiff' not in q[1]]: f = o['F'] if k != 'shirt' else o['F'][o['w'][o['F']].max(1) < .25]; c = o['x'][f]; q = c.mean(1) * [1, 0, 1]; f = f[(unit(np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0])) * unit(q)).sum(1) > .4]; i, w = slim4(o['W']); P.append(o['B']); F.append(f + n); J.append(i); W.append(w); n += len(i)
    np.savez(X + '/clothes.npz', P=np.concatenate(P), F=np.concatenate(F), Jo=np.concatenate(J), W=np.concatenate(W)); print({k: len(o['F']) for k, o in out.items()}, 'triangles')
