# ANYBODY'S OWN CLOTHES, TAKEN FROM WHERE THE GAME STANDS THEM: python3 dress.py <body.glb> <work folder> <who> <who_stands.json (tools/rig/body/original.mjs)>
# Their original model is one skin, clothes and all. Its clothes are cut off it by their colour, left where the game shows them (so their outline is the original's), and the new body is stood
# exactly as the original stands and put inside them. Then: small bunches ironed out, edges even, nothing of the body through them, edges turned in, a dark lining up each sleeve, and how they
# follow the bones. Tommy's are made in dress.py (his overshirt is open and over a T-shirt); what's shared is there too.
from dress import *
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
# what each person wears. kind(b - r of the picture there, brightness, where: n x 3) -> which piece each triangle is (0: them)
def ronnie(blue, light, c): y = c[:, 1]; o = np.where(blue > 17, 1, np.where(blue < -14, 0, np.where(y < .95, 2, 1))); o = np.where((y < .58) & (o == 1), 2, o); o = np.where((y < .45) | (np.abs(c[:, 0]) > .40), 0, o); return o
def chloe(blue, light, c): y = c[:, 1]; o = np.where((blue > 14) & (y > .09) & (y < 1.10), 2, np.where((blue > -24) & (y > .99), 1, 0)); return np.where(np.abs(c[:, 0]) > .30, 0, o)
WEARS = dict(ronnie=dict(cloth=lambda c: (c.mean(1) > 88) & (np.abs(c[:, 2] - c[:, 0] - 2) < 13), glb='assets/squad/ronnie.glb', kind=ronnie, pieces=dict(shirt=1, shorts=2), waist=.99, arms=3.5, chest=1.28, collar=.030, armhole=(.205, 1.275), cuff=(.74, .062, .050, .072, -.002), held=(1.375, -.035)),
    chloe=dict(how='chloe', glb='assets/squad/chloe.glb', kind=chloe, least=60, only=V3(0, .5, 0), pieces=dict(shirt=1, shorts=2), back=.0155, arms=3.5, chest=1.24, armhole=(.165, 1.27), cuff=(.25, .072, .040, .070, -.005), held=(1.375, -.035)))      # (how: her own file does it; only: the part of the original that's cut, the one with this place on it; back: how much further back the original's put than its hips and head say; arms: how many degrees further out than bare, round the shirt; collar: how wide; armhole: how far out, and how low, on the shirt held straight out; cuff: how far down the upper arm, then its size as sleeve() takes it; held: the middle of the held-out sleeve, up and forward)
# somebody new gets a file of their own beside this one, wears_<who>.py, with PERSON = dict(kind=..., pieces=..., ...) in it (as Ronnie's above), so two people can be dressed at once
import re as _re, importlib as _im
for _f in sorted(os.listdir(HERE)):
    _m = _re.fullmatch(r'wears_(\w+)\.py', _f)
    if _m: WEARS[_m[1]] = _im.import_module(_f[:-3]).PERSON
class Original:
    """their original model as the game stands it, facing us, feet on the floor"""
    def __init__(s, path):
        d = json.load(open(path)); P, M = np.array(d['stands']).reshape(-1, 3), np.array(d['made']).reshape(-1, 3); F = np.array(d['f']).reshape(-1, 3); J = {k: np.array(v['stands']) for k, v in d['joints'].items()}; low = P[:, 1].min()
        if J['thigh_l'][0] < 0: P, J = P * [-1, 1, -1], {k: v * [-1, 1, -1] for k, v in J.items()}
        s.M, G, inv, ok, ix = skin.weld(M, F); s.Q = P[ix] - [0, low, 0]; s.F = G[ok]; s.uv = np.array(d['uv']).reshape(-1, 2)[F][ok]; s.J = {k: v - [0, low, 0] for k, v in J.items()}; s.JM = {k: np.array(v['made']) for k, v in d['joints'].items()}
def cut(o, pic, kind, least=220):
    """which piece every triangle is: by its colour, evened with its neighbours', small islands (lettering, folds) with what's round them"""
    n = len(o.F); E = np.sort(np.r_[o.F[:, [0, 1]], o.F[:, [1, 2]], o.F[:, [2, 0]]], 1); own = np.tile(np.arange(n), 3); k = np.lexsort((E[:, 1], E[:, 0])); E, own = E[k], own[k]; same = (E[1:] == E[:-1]).all(1); a, b = own[:-1][same], own[1:][same]; A = coo_matrix((np.ones(2 * len(a)), (np.r_[a, b], np.r_[b, a])), shape=(n, n)).tocsr(); deg = np.maximum(np.asarray(A.sum(1)).ravel(), 1); col = pic.of(dict(uv=o.uv)); d = np.c_[col[:, 2] - col[:, 0], col.mean(1)]
    for _ in range(2): d = .5 * d + .5 * (A @ d) / deg[:, None]
    lab = kind(d[:, 0], d[:, 1], o.Q[o.F].mean(1))
    for _ in range(4):
        m = lab[a] == lab[b]; _, q = connected_components(coo_matrix((np.ones(m.sum()), (a[m], b[m])), shape=(n, n)), directed=False); small = np.bincount(q)[q] < least; v = np.zeros((q.max() + 1, 8))
        for x, y in ((a[~m], b[~m]), (b[~m], a[~m])): np.add.at(v, (q[x], lab[y]), 1)
        go = small & (v[q].sum(1) > 0); lab[go] = v[q[go]].argmax(1)
    return lab
def edges_of(F, n, least=9):
    """its open edges, each a ring of points in order"""
    u, c = skin.edge_count(F); e = u[c == 1].tolist(); left = {i for q in e for i in q}; o = []
    while left: r = path(e, min(left)); left -= set(r); o.append(np.array(r))
    return [r for r in o if len(r) >= least]
def even_edges(x, F, wide=.032, soft=12, which=lambda p: True, along=0, keep=None):
    """every open edge an even curve, the cloth beside it with it (keep: how much each point stays: the point of a V)"""
    D = np.zeros_like(x); on = np.zeros(len(x), bool)
    for r in [r for r in edges_of(F, len(x)) if which(x[r])]: p = x[r]; g = np.linalg.norm(np.roll(p, -1, 0) - p, axis=1); l = np.r_[0, np.cumsum(g)[:-1]]; d = np.abs(l[:, None] - l); d = np.minimum(d, g.sum() - d); w = np.exp(-(d / wide) ** 2 / 2) * (g + np.roll(g, 1)); w = w / w.sum(1, keepdims=True); v = w @ p; v = v + along * (v - w @ v) - p; t = unit(np.roll(p, -1, 0) - np.roll(p, 1, 0)); D[r] = (v - (1 - along) * t * (v * t).sum(1, keepdims=True)) * (1 if keep is None else 1 - keep[r][:, None]); on[r] = 1
    A = around(F, len(x)); E = D.copy()
    for _ in range(soft): E = np.where(on[:, None], D, .9 * (A @ E))
    return x + E
def trimmed(k, made, X, r, order, by, up=False):
    """an open edge (r: its points) cut off clean, along the smooth curve that fits it best, `by` in from it. made: the shape it's cut on; X: where its points are now -> (the piece, made, X)"""
    p = made[r]; c = p.mean(0); u, _, v = np.linalg.svd(p - c, full_matrices=False); n = v[2]; e1, e2 = v[0], v[1]; near = np.linalg.norm(made - c, axis=1) < 1.35 * np.linalg.norm(p - c, axis=1).max(); n = n if (n[1] if up else ((made[near] - c) @ n).mean()) > 0 else -n      # (n: into the cloth, which is upwards on a leg)
    ang = lambda x: np.arctan2((x - c) @ e2, (x - c) @ e1); wave = lambda a: np.stack([np.ones_like(a)] + [g(i * a) for i in range(1, order + 1) for g in (np.cos, np.sin)], 1); d = (p - c) @ n; w = np.ones(len(r))
    for _ in range(6): q = np.linalg.lstsq(wave(ang(p)) * w[:, None], d * w, rcond=None)[0]; g = wave(ang(p)) @ q - d; w = 1 / (1 + (g / .008) ** 2)
    hill = lambda a: wave(a) @ q
    if not order:      # (order 0: the lowest the cloth hangs, all the way round, wherever its edge is turned up inside)
        near &= (made[:, 0] * c[0] > 0) | (abs(c[0]) < .05); T = made[k['F']]; g = T.mean(1) - c; up = g @ n; g -= up[:, None] * n; inside = near[k['F']].all(1) & (np.abs(up) < .045) & (np.sum(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]) * g, 1) < 0); k, X, _ = cut_at(dict(k, F=k['F'][~inside], uv=k['uv'][~inside], col=k['col'][~inside], tag=k['tag'][~inside]), made, np.c_[X, near], np.ones(len(made))); X, near = X[:, :3], X[:, 3] > .5; made = k['P']; o = np.where(near & (np.abs((made - c) @ n) < .06))[0]; a_, h_ = ang(made[o]), (made[o] - c) @ n; t = np.linspace(-np.pi, np.pi, 73)[:-1]; gap = lambda a, b: np.abs((a[:, None] - b + np.pi) % (2 * np.pi) - np.pi); low = np.where(gap(t, a_) < .30, h_, 9.).min(1); hill = lambda a: (lambda k: k @ low / k.sum(1))(np.exp(-(gap(a, t) / .22) ** 2 / 2))
    f = np.where(near, (made - c) @ n - hill(ang(made)) - by, 1.); m, X, g = cut_at(k, made, X, f); return m, m['P'], X
def cut_at(k, made, X, f):
    """what's left of a piece where f (a number at each point) is over 0, its biggest part -> (the piece, its P as made, where its points are now, f)"""
    m, g = split(dict(k, P=made), f, .3); n = len(made); X = np.r_[X, np.zeros((len(m['P']) - n, X.shape[1]))]; go = np.r_[np.where(np.abs(m['P'][:n] - made).max(1) > 1e-9)[0], np.arange(n, len(X))].astype(int); X[go] = placed(made, X[:n].copy(), k['F'], m['P'][go]) if len(go) else 0; keep = g[m['F']].sum(1) > 1e-9; u = np.unique(m['F'][keep]); m = take(m, keep); l = skin.pieces(len(u), m['F'])[m['F'][:, 0]]; big = l == np.argmax(np.bincount(l)); v = np.unique(m['F'][big]); return take(m, big), X[u[v]], g[u[v]]
def fatter(x, F, least, only, times=12):
    """long thin triangles made at least this high: as he stands one can tip over backwards, and shows as a dark tick on his chest"""
    x = x.copy(); f = np.where(only)[0]
    for _ in range(times):
        T = x[F[f]]; L = np.linalg.norm(T[:, [1, 2, 0]] - T, axis=2); i = L.argmax(1); n = np.arange(len(f)); a, b, c = T[n, i], T[n, (i + 1) % 3], T[n, (i + 2) % 3]; d = unit(b - a); h = c - a - ((c - a) * d).sum(1)[:, None] * d; high = np.linalg.norm(h, axis=1); k = (high < least) & (high > 1e-5) & (L.max(1) > .030)
        if not k.any(): break
        np.add.at(x, F[f[k], (i[k] + 2) % 3], .5 * h[k] / high[k][:, None] * (least - high[k])[:, None])
    return x
def unfolded(x, F, times=60, least=.35, only=None):
    """creases folded over themselves opened out: a triangle that faces another way than the cloth round it gets its corners evened (along the edge, on an edge)"""
    x = x.copy(); A = around(F, len(x)); R = edges_of(F, len(x)); on = np.zeros(len(x), bool); [on.__setitem__(r, True) for r in R]; bad = np.zeros(len(F), bool)
    for q in range(times):
        T = x[F]; g = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); N = np.zeros_like(x); [np.add.at(N, F[:, c], g) for c in range(3)]; N = unit(N)
        for _ in range(5): N = unit(N + A @ N)
        bad = (unit(g) * unit(N[F].sum(1))).sum(1) < least
        if q == 0: first = int(bad.sum())
        if not bad.any() or q == times - 1: break
        m = np.zeros(len(x)); m[F[bad].ravel()] = 1; m = np.maximum(m, .6 * (A @ m)); m = m if only is None else m * only(x); y = A @ x
        for r in R: y[r] = (np.roll(x[r], 1, 0) + np.roll(x[r], -1, 0)) / 2
        x = x + .6 * np.minimum(m, 1)[:, None] * (y - x)
    print('   folded over: %d triangles, now %d' % (first, bad.sum()), x[F[bad]].mean(1).round(2)[:8].tolist()); return x
def calmed(x, F, times=5, w=1.):
    """small waves ironed out, straight in or out only, so what's printed on it stays its shape"""
    A = around(F, len(x)); e = rim(F, len(x)); x = x.copy(); w = np.where(e, 0, w)
    for _ in range(times):
        for k in (.55, -.565): N = skin.normals(x, F); d = A @ x - x; x = x + k * (w * (d * N).sum(1))[:, None] * N
    return x
def combed(x, F, low, high, wide=.085):
    """the torn cloth between the legs (from low to high up, wide each side of the middle) drawn again, smooth, from what's round it"""
    e = rim(F, len(x)); on = (np.abs(x[:, 0]) < wide) & (x[:, 1] > low) & (x[:, 1] < high) & ~e; u, G = np.unique(F, return_inverse=True); G = G.reshape(-1, 3); fx = np.where(~on[u])[0]; y = x.copy(); y[u] = BD.spread(len(u), G, None, fx, x[u][fx], 2); A = around(F, len(x))
    for _ in range(12): y = y + .5 * on[:, None] * (A @ y - y); y = y - .5 * on[:, None] * (A @ y - y)
    print('   between the legs: drawn again, moved by at most %.0f mm' % (1000 * np.linalg.norm(y - x, axis=1).max())); return y
def filled(m, x, most=8, also=None):
    """the pinholes closed: a triangle or a few across each, wearing what's beside it"""
    F, uv, sv = m['F'], m['uv'], m.get('sv'); n = 0; Fn, Un, Sn, of = [], [], [], []
    for r in edges_of(F, len(x), 3):
        if len(r) > most and not (also and also(x[r].mean(0)) and len(r) < 60): continue      # (also: a bigger one too, if its middle's in this place)
        f = np.where((F == r[0]).any(1))[0][0]; A = x[F[f]]; E = np.linalg.pinv(np.stack([A[1] - A[0], A[2] - A[0]], 1)); d = {(int(a), int(b)) for t in F[(np.isin(F, r)).sum(1) > 1] for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0]))}; r = r[::-1] if (int(r[0]), int(r[1])) in d else r; n += 1
        for i in range(1, len(r) - 1): T = [r[0], r[i], r[i + 1]]; st = np.clip((x[T] - A[0]) @ E.T, -.2, 1.2); Fn.append(T); of.append(f); [l.append(z[f][0] + st @ np.stack([z[f][1] - z[f][0], z[f][2] - z[f][0]])) for l, z in ((Un, uv), (Sn, sv)) if z is not None]
    print('   pinholes closed:', n)
    if not n: return m
    return dict(m, F=np.r_[F, np.array(Fn)], uv=np.r_[uv, np.array(Un)], col=np.r_[m['col'], m['col'][of]], tag=np.r_[m['tag'], m['tag'][of]], **({} if sv is None else dict(sv=np.r_[sv, np.array(Sn)])))
def clean(m, bad, pic, ok):
    """triangles that wear something else (skin, a shadow painted in) wear the cloth nearest to them that's all cloth. ok(colours) -> which are cloth"""
    P, F, uv = m['P'], m['F'], m['uv'].copy(); T = P[F]; c = T.mean(1); big = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); good = np.where(~bad & (big > np.percentile(big, 30)))[0]; _, i = cKDTree(c[good]).query(c[bad], k=80); left = 0
    for f, gs in zip(np.where(bad)[0], good[i]):
        best = (9., None)
        for g in gs:
            a, b, d = T[g]; k = (T[f] - c[f] + c[g] - a) @ np.linalg.pinv(np.stack([b - a, d - a], 1)).T; q = uv[g][0] + k @ np.stack([uv[g][1] - uv[g][0], uv[g][2] - uv[g][0]]); off = 1 - float(ok(pic.tri(q)).mean()); best = (off, q) if off < best[0] - .02 else best
            if off < .02: break
        uv[f] = best[1]; left += best[0] > .1
    print('   wearing cloth instead: %d triangles, %d of them not all cloth' % (bad.sum(), left)); return dict(m, uv=uv)
def eased_out(x, F, hits, times=12, soft=8):
    """the cloth moved out, smoothly, only where what's under it would come through. hits: (what's under it, which of the cloth's points, how far off it)"""
    A = around(F, len(x)); x = x.copy()
    for _ in range(times):
        V, most = np.zeros_like(x), np.zeros(len(x))
        for o, on, off in hits: h, n, d = o.near(x); g = np.where(on & (d < .06) & (d * d - h * h < .015 ** 2), np.clip(off - h, 0, .012), 0); V = np.where((g > most)[:, None], n * g[:, None], V); most = np.maximum(most, g)
        U = V.copy()
        for _ in range(soft): U = np.where((most > 0)[:, None], V, .88 * (A @ U))
        x = x + U
        if most.max() < .0005: break
    return x
def cleared(x, F, q, nq, times=4, room=.003):
    """and out where a point of the body (q, facing nq) stands through the middle of one of its triangles"""
    from finish import poke; A = around(F, len(x)); x = x.copy()
    for _ in range(times):
        N = skin.normals(x, F); h, j, _w = poke(x, F, N, q, nq, reach=.05, side=.004); g = np.zeros(len(x)); i = np.where(np.nan_to_num(h, nan=-1) > -room)[0]; most = float(np.nanmax(h)) if np.isfinite(h).any() else -1
        if not len(i): break
        D = np.zeros_like(x)
        for c in range(3): np.maximum.at(g, F[j[i], c], h[i] + room); np.add.at(D, F[j[i], c], nq[i])
        n = g.copy(); D = unit(D + 1e-3 * N)      # (out the way the body faces there)
        for _k in range(6): D = unit(D + .5 * (A @ D))
        for _k in range(6): g = np.maximum(n, .5 * g + .5 * (A @ g)) if _k < 3 else .5 * g + .5 * (A @ g)
        x = x + D * np.minimum(g, .02)[:, None]
    print('   the body stood out of it by %.1f mm at most, before the last time' % (1000 * most)); return x
def laid(x, folk):
    """the shoulders of a shirt laid on their own: no higher than a centimetre off them"""
    A = lambda x: ease((x[:, 1] - 1.33) / .09)
    for _ in range(6): h, n, d = folk.all.near(x); x = x - n * (np.clip(h - .010, 0, .03) * A(x) * (d < .12))[:, None]
    return x
def collar_of(x, made, r, P, X0, neck, folk, src, off=.005, rows=5, waves=3, over=None):
    """a collar set on the shirt's cut edge (r), up to where the original's ends (neck: its edge's points on the shirt P as made, X0 where they stand), lying on his own neck -> as sleeve() gives it. src(places on the shirt as made) -> colours; over(those, the places, how far up from its seam): its stripes drawn clean"""
    c = P[neck].mean(0); u, _, v = np.linalg.svd(P[neck] - c, full_matrices=False); e1, e2 = v[0], v[1]; ang = lambda p: np.arctan2((p - c) @ e2, (p - c) @ e1); wave = lambda a: np.stack([np.ones_like(a)] + [g(i * a) for i in range(1, waves + 1) for g in (np.cos, np.sin)], 1); a = ang(P[neck]); th = ang(made[r]); fit = lambda Z: np.linalg.lstsq(wave(a), Z, rcond=None)[0]
    th = np.unwrap(th); top, topm = wave(th) @ fit(X0[neck]), wave(th) @ fit(P[neck])
    for _ in range(12):      # (its edge just off his neck, all the way round)
        h, n, _d = folk.trunk.near(top); n = unit(n * [1, .2, 1]); top = top - n * np.clip(h - off, -.01, .01)[:, None]; top = .5 * top + .25 * (np.roll(top, 1, 0) + np.roll(top, -1, 0))
    t = np.linspace(0, 1, rows + 1)[:, None, None]; L = x[r]; S = (1 - t) * L + t * top
    for q in range(8):
        for i in range(1, rows): h, n, _d = folk.trunk.near(S[i]); S[i] = S[i] + n * np.clip(.006 - h, 0, .02)[:, None]
        Z = S.copy(); Z[1:-1] = .4 * S[1:-1] + .2 * (S[:-2] + S[2:]) + .1 * (np.roll(S, 1, 1) + np.roll(S, -1, 1))[1:-1]; S = Z if q < 7 else S
    Sm = (1 - t) * made[r] + t * topm; Sm = np.concatenate([Sm, Sm[:, :1]], 1); mid = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[S[2], S[2][:1]], axis=0), axis=1))]; long = np.r_[0, np.cumsum(np.linalg.norm(np.diff(S, axis=0), axis=2).mean(1))]
    h, _, _ = folk.trunk.near(S[-1]); print('collar: %.0f cm round, %.1f wide, %.0f to %.0f mm off his neck' % (100 * np.linalg.norm(np.diff(S[-1], axis=0), axis=1).sum(), 100 * long[-1], 1000 * h.min(), 1000 * h.max()))
    return dict(S=S, mid=mid, long=long, paint=lambda u, v: (lambda p: over(src(p), p, v) if over else src(p))(grid_at(Sm, np.interp(v, long, np.arange(rows + 1)), np.interp(u, mid, np.arange(len(r) + 1)))))
def over_back(x, F, body, times):
    """the back of a shirt an even slope from his shoulders down, where the original's hunch leaves a corner across his shoulder blades"""
    A = around(F, len(x)); e = rim(F, len(x)); w = np.where(e, 0, body * ease((x[:, 1] - 1.08) / .12) * ease((1.47 - x[:, 1]) / .06) * ease((-.01 - x[:, 2]) / .05))[:, None]
    for _ in range(times): x = x + .55 * w * (A @ x - x)
    return x
def rounded(x, F, ys, out, wide=(.13, .20)):
    """the back of a shirt standing as far back as the original's does under his hunch (ys: heights, out: how much further back than laid flat on him; all of it to wide[0] from the middle, none by wide[1])"""
    n = skin.normals(x, F); g = ease((wide[1] - np.abs(x[:, 0])) / (wide[1] - wide[0])) * ease((-.02 - x[:, 2]) / .05); v = np.interp(x[:, 1], ys, out) * g; A = around(F, len(x)); e = rim(F, len(x)); v = np.where(e, 0, v)
    for _ in range(4): v = np.where(e, 0, .5 * v + .5 * (A @ v))
    return x - v[:, None] * [0, 0, 1]
def only_cloth(c, ok=None):
    """a collar's colours: what isn't its cloth (his skin, a dark line at its edge) wears the cloth's own"""
    if ok is None: return c
    g = ok(c)[:, None]; return c * g + np.median(c[g[:, 0] > .9], 0) * (1 - g)      # (ok: how much each is, 0 to 1)
def hung(own, t, o, pic, dark=150, out=.028, more=5.):
    """something stiff that hangs on a shirt (own: which places on the shirt as made are its, 0 to 1): the original's very own, lifted off it whole and put where the cloth round it went, sunk in it until it stands this far out. t: the original's shirt; o: the new one; dark: what's brighter is a scrap of shirt that came with it; more: leant this many degrees more, so its low end isn't in the cloth"""
    made, X, x = o['from']; c = made[own(made) > .5].mean(0); near = (own(made) < .02) & (np.linalg.norm(made - c, axis=1) < .11) & (made[:, 2] > c[2] - .09); a, b = X[near], x[:len(X)][near]; u, _, v = np.linalg.svd((a - a.mean(0)).T @ (b - b.mean(0))); R = v.T @ np.diag([1, 1, np.sign(np.linalg.det(v.T @ u.T))]) @ u.T
    k = own(t['made'][t['F']].mean(1)) > .5; k[k] = [(pic.tri(q).mean(1) < dark).mean() > .10 for q in t['uv'][k]]; m = take(t, k); P = (m['P'] - a.mean(0)) @ R.T + b.mean(0); s = Solid(o['x'], o['F']); h = s.near(P)[0]; y = P[:, 1]; lo, hi = y < np.percentile(y, 35), y > np.percentile(y, 65); lie = np.arctan2(np.percentile(h[hi], 88) - np.percentile(h[lo], 88), y[hi].mean() - y[lo].mean()) + np.radians(more); c = P.mean(0); co, si = np.cos(lie), np.sin(lie); P = (P - c) @ np.array([[1, 0, 0], [0, co, -si], [0, si, co]]) + c; h = s.near(P)[0]      # (leant to lie along the slope of his chest)
    front = R @ unit(skin.normals(m['P'], m['F']).mean(0)); P = P + front * (out - np.percentile(h, 92))
    W = o['W'][np.argsort(np.linalg.norm(o['x'] - P.mean(0), axis=1))[:40]].mean(0); i = np.argsort(-W)[:4]; w = np.zeros(len(W)); w[i] = W[i] / W[i].sum(); print('   hung on it: %d triangles, turned %.0f and leant %.0f degrees, %.0f mm proud of the shirt at most' % (len(m['F']), np.degrees(np.arccos((np.trace(R) - 1) / 2)), np.degrees(lie), 1000 * s.near(P)[0].max()))
    return dict(m, P=P, x=P, W=np.tile(w, (len(P), 1)), sv=np.full((len(m['F']), 3, 2), np.nan), stiff=1)
def dropped(x, F, r):
    """a hem that hangs straight down from the cloth just above it"""
    A = around(F, len(x)); on = np.zeros(len(x)); on[r] = 1; x = x.copy(); k = A[r] @ (1 - on)
    for _ in range(3): y = (A[r] @ (x * (1 - on)[:, None])) / np.maximum(k, 1e-9)[:, None]; g = np.where(k > 0, .7, 0)[:, None] * [1, 0, 1]; x[r] += g * (y - x[r])
    return x
def beside(x, F, man, Q, room=.010):
    """its sides pressed in where an arm hangs against them"""
    q = Q[man.one]; a = man.W[man.one][:, man.arms].sum(1) > .5; x = x.copy(); ys = np.linspace(.84, 1.34, 26); A = around(F, len(x))
    for b in (1, -1):
        p = q[a & (q[:, 0] * b > 0)]; T = np.array([(v[:, 0].__mul__(b).min(), v[:, 2].min(), v[:, 2].max()) if len(v := p[np.abs(p[:, 1] - y) < .012]) > 8 else (9., 0, 0) for y in ys]); k = np.where(x[:, 0] * b > .05)[0]; lim, lo, hi = (np.interp(x[k, 1], ys, T[:, c]) for c in range(3)); over = x[k, 0] * b - (lim - room); g = ease((x[k, 2] - lo + .035) / .035) * ease((hi + .035 - x[k, 2]) / .035) * ease((1.36 - x[k, 1]) / .04) * ease((x[k, 1] - .84) / .06); v = np.zeros(len(x)); v[k] = np.where((over > 0) & (over < .12), over * .95, 0) * g; n = v.copy()
        for i in range(14): v = np.maximum(n, .4 * v + .6 * (A @ v)) if i < 7 else .4 * v + .6 * (A @ v)
        x[:, 0] -= b * v
    return x
def ironed(f, p, w, r=.022, dots=3000):
    """colours f(places) with the creases painted in them ironed out where w is 1: the middle of a patch round each place"""
    o = f(p); k = np.where(w > .01)[0]
    if not len(k): return o
    rng = np.random.default_rng(1); q = p[k]; pick = rng.choice(len(q), min(dots, len(q)), replace=False); near = np.array([f(q[pick] + d) for d in [V3(0, 0, 0)] + [V3(*x) for x in rng.normal(0, r, (24, 3))]]); c = np.median(near, 0); d, i = cKDTree(q[pick]).query(q, k=12); g = np.exp(-(d / .012) ** 2 / 2) + 1e-9; o[k] += ((c[i] * g[..., None]).sum(1) / g.sum(1, keepdims=True) - o[k]) * w[k, None]; return o
def marled(P, F, uv, pic, box, side=1., cell=.0008, n=320):
    """the marl of someone's own cloth, without its folds: read off his picture in a square of it (box: x0, x1, y0, y1 on the front of the shape P) and made again as an endless piece with the same grain, never the same twice (its waves kept, where they start shuffled) -> f(places, which way each faces) -> how much lighter or darker"""
    from scipy.ndimage import gaussian_filter as blur, map_coordinates; T = P[F]; c = T.mean(1); fr = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])[:, 2] > 0; k = np.where((c[:, 0] > box[0] - .02) & (c[:, 0] < box[1] + .02) & (c[:, 1] > box[2] - .02) & (c[:, 1] < box[3] + .02) & (c[:, 2] > np.median(P[:, 2])) & fr)[0]
    a = np.linalg.norm(np.cross(T[k, 1] - T[k, 0], T[k, 2] - T[k, 0]), axis=1) / 2; rng = np.random.default_rng(1); f = np.repeat(k, np.ceil(4 * a / cell ** 2).astype(int) + 1); r = rng.random((len(f), 2)); q = np.sqrt(r[:, 0]); b = np.stack([1 - q, q * (1 - r[:, 1]), q * r[:, 1]], 1); p = np.einsum('nk,nkj->nj', b, T[f]); u = np.einsum('nk,nkj->nj', b, uv[f]); h, w, _ = pic.a.shape; col = pic.a[np.clip((u[:, 1] * h).astype(int), 0, h - 1), np.clip((u[:, 0] * w).astype(int), 0, w - 1)].mean(1)
    nx, ny = int((box[1] - box[0]) / cell), int((box[3] - box[2]) / cell); i, j = ((p[:, 1] - box[2]) / cell).astype(int), ((p[:, 0] - box[0]) / cell).astype(int); m = (i >= 0) & (i < ny) & (j >= 0) & (j < nx); g, z = np.zeros((ny, nx)), np.zeros((ny, nx)); np.add.at(g, (i[m], j[m]), col[m]); np.add.at(z, (i[m], j[m]), 1); s = .010 / cell; g = np.where(z > 0, g / np.maximum(z, 1), 0); on = (z > 0).astype(float); g -= blur(g, s) / np.maximum(blur(on, s), 1e-3); g *= on; g = np.clip(g, *np.percentile(g[z > 0], [1, 99])); sd = g[z > 0].std()
    win = np.outer(np.hanning(ny), np.hanning(nx)); amp = np.abs(np.fft.fft2(g * win, (n, n))); o = np.real(np.fft.ifft2(amp * np.exp(1j * np.angle(np.fft.fft2(rng.normal(size=(n, n))))))); o *= side * sd / o.std(); print('   marl: %.1f either way, from %d by %d dots of his own' % (sd, nx, ny))
    at = lambda a, b: map_coordinates(o, [b / cell, a / cell], order=1, mode='grid-wrap')
    def f(p, nn): e = np.abs(nn[:, [0, 2]]) ** 3 + 1e-6; e /= np.sqrt((e ** 2).sum(1, keepdims=True)); return at(p[:, 2] + .13, p[:, 1]) * e[:, 0] + at(p[:, 0], p[:, 1]) * e[:, 1]
    return f
def mended(F, uv, x, pic, ok, sh, plain=None, new=0, here=None, good_=None, drawn=None, marl=None):
    """triangles whose picture isn't all cloth (torn, a shadow or skin painted in, baked white) given pictures of their own on the sheet sh: what is cloth there kept, dot by dot, the rest the smooth middle of the good cloth round it. ok(colours) -> how much each is cloth, 0 to 1; plain(places) -> how much a place is to be plain cloth whatever its picture shows; new: this many at the end have no picture of theirs; here(colours, places): the same by place too; good_: which colours the smooth middle's taken from; drawn(places) -> colours, how much: something fine drawn again on top; marl: marled()'s, on what's made. -> their places on the sheet (nan: as they were)"""
    from scipy.ndimage import map_coordinates; ht, wd = pic.a.shape[:2]; look = lambda q: np.stack([map_coordinates(pic.a[..., c], [q[:, 1] * ht - .5, q[:, 0] * wd - .5], order=1, mode='nearest') for c in range(3)], -1).astype(float)
    b = np.array([(i / 8, j / 8) for i in range(9) for j in range(9 - i)]); b = np.c_[1 - b.sum(1), b] * .94 + .02; T = x[F]; c = look((b @ uv).reshape(-1, 2)); p = (b @ T).reshape(-1, 3); g = ok(c) * (1 - plain(p) if plain else 1) * (here(c, p) if here else 1); g[len(g) - new * len(b):] = 0; good = np.where((g > .9) & (good_(c) if good_ else True))[0]; g = g if not drawn else np.where(drawn(p)[1] > 0, 0, g); good = np.random.default_rng(1).choice(good, min(6000, len(good)), replace=False); k = np.where(g.reshape(len(F), -1).mean(1) < .985)[0]; sv = np.full((len(F), 3, 2), np.nan)
    if not len(k): return sv
    tree, C = cKDTree(p[good]), c[good]; T, U = T[k], uv[k]; e1 = unit(T[:, 1] - T[:, 0]); n = unit(np.cross(e1, T[:, 2] - T[:, 0])); e2 = np.cross(n, e1); q = np.stack([((T - T[:, :1]) * e[:, None]).sum(-1) for e in (e1, e2)], -1); lo, gap = q.min(1), .003; sz = np.ptp(q, 1) + 2 * gap; order = np.argsort(-sz[:, 1]); wide = max(.5, sz[:, 0].max()); at_, shelf, y0, x0 = np.zeros((len(k), 2)), [], 0., 9.; inv = np.linalg.pinv(np.stack([q[:, 1], q[:, 2]], 1))
    for t in order:      # (in rows, the tallest first: each takes only its own size)
        if x0 + sz[t, 0] > wide: y0 += 0 if not shelf else sz[shelf[-1][1][0], 1]; shelf.append((y0, [])); x0 = 0.
        at_[t] = x0, y0; shelf[-1][1].append(t); x0 += sz[t, 0]
    tops = np.array([a for a, _ in shelf]); high = y0 + sz[shelf[-1][1][0], 1]
    def paint(u, v): return np.concatenate([some(u[a:a + 20000], v[a:a + 20000]) for a in range(0, len(u), 20000)])      # (a few at a time: all at once took over a gigabyte)
    def some(u, v):
        j = np.clip(np.searchsorted(tops, v, 'right') - 1, 0, len(tops) - 1); t = np.zeros(len(u), int); o = np.full((len(u), 3), np.median(C, 0))
        for l in np.unique(j): m = j == l; L = np.array(shelf[l][1]); t[m] = L[np.clip(np.searchsorted(at_[L, 0], u[m], 'right') - 1, 0, len(L) - 1)]
        h = (np.c_[u, v] - at_[t] < sz[t] + .001).all(1); t = t[h]; a = np.c_[u[h], v[h]] - at_[t] - gap + lo[t]; P = T[t, 0] + e1[t] * a[:, :1] + e2[t] * a[:, 1:]
        if not len(t): return o
        def his(a): w_ = np.einsum('ni,nij->nj', a, inv[t]); w_ = np.clip(np.c_[1 - w_.sum(1), w_], 0, 1); w_ /= w_.sum(1, keepdims=True); return look((U[t] * w_[..., None]).sum(1))
        c0 = his(a); keep = np.min([ok(e_) * (here(e_, P) if here else 1) for e_ in (his(a + d) for d in ((0, 0), (.002, 0), (-.002, 0), (0, .002), (0, -.002)))], 0) * (1 - plain(P) if plain else 1) * (k[t] < len(F) - new); d, f = tree.query(P, k=40); r = np.maximum(.012, .7 * d[:, -1:]); w_ = np.exp(-(d / r) ** 2) + 1e-9; m = (C[f] * w_[..., None]).sum(1) / w_.sum(1, keepdims=True); v_ = c0 * keep[:, None] + (m if not marl else m + marl(P, n[t])[:, None]) * (1 - keep[:, None])
        if drawn: dc, da = drawn(P); v_ = v_ + (dc - v_) * da[:, None]
        o[h] = v_; return o
    at = sh.add(wide, high, paint); sv[k] = at + at_[:, None] + gap + q - lo[:, None]; print('   mended: %d triangles on %.0f by %.0f cm, %.0f%% of what they show was cloth' % (len(k), 100 * wide, 100 * high, 100 * g.reshape(len(F), -1)[k].mean())); return sv
def one_sheet(a, b):
    """what's painted for a second piece put under the first's on the same sheet"""
    A, B_ = a['img'], b['img']; W = max(A.shape[1], B_.shape[1]); o = np.full((len(A) + len(B_), W, 3), 200, np.uint8); o[:len(A), :A.shape[1]] = A; o[len(A):, :B_.shape[1]] = B_; a['img'] = b['img'] = o; b['img_at'] = (0., len(A) / a['img_at'][2], a['img_at'][2]); b['cuts'] = a['cuts']
def low_mended(s, x, pic, ok, plain=None, marl=None): sh = Sheets(1400.); sv = mended(s['F'], s['uv'], x, pic, ok, sh, plain, marl=marled(x, s['F'], s['uv'], pic, *marl) if marl else None); return dict(s, sv=sv, img=sh.whole(), img_at=(0., 0., 1400.)) if sh.im else s
def banded(paint, end, bands):
    """a cuff's stripes drawn clean where the original's are only a few dots wide. bands: (from, to, colour), measured up from its edge"""
    def f(u, v):
        o = paint(u, v); d = end - v
        for a, b, c in bands: o = o + (V3(*c) - o) * np.clip(np.minimum(d - a, b - d) / .0008 + .5, 0, 1)[:, None]
        return o
    return f
def with_sleeves(w, x, w_, rings, was, cuffs, man, M, folk, pic, sh):
    """a sleeve set in at each armhole of a shirt's body x (rings: its armholes' points), hanging to where the original's ends on the arm, wearing the original's (was: that shirt held straight out; cuffs: how far out each of its cuffs' points is) -> x, how much each point is the arm's, their triangles, those' places in the pictures sh, where a lining goes"""
    P, F, A, Fo, St, lining = was['P'], was['F'], w['armhole'][0], [], [], []; al = w.get('along', 10)      # (al: how many rows to a sleeve)
    for r in rings:
        b = 1 if x[r, 0].mean() > 0 else -1; sd = '_l' if b > 0 else '_r'; c = x[r].mean(0) * [1, 1, 1]; a = np.arctan2(x[r, 2] - c[2], x[r, 1] - c[1]); r = np.roll(r, -int(np.argmin(np.abs(np.abs(a) - np.pi)))); a = np.unwrap(np.arctan2(x[r, 2] - c[2], x[r, 1] - c[1])); r = r[::-1] if a[-1] > a[0] else r; k = len(r) // 8; r = np.roll(r, -k); o, e = M[man.at['upperarm' + sd], :, 3], M[man.at['forearm' + sd], :, 3]; cuff = o[1] + (e[1] - o[1]) * w['cuff'][0]      # (from the bottom of its front, over the shoulder, to the back and under his arm)
        s = sleeve(x[r], b, len(r) - k, c, o, e, folk, cuff, w['cuff'][1:5], dict(P=P, F=F, y=w['held'][0], z=w['held'][1], low=1.2, armhole=A + .01, cuff=cuffs[b].max() - w.get('cuff_in', .006), slant=np.ptp(cuffs[b]) + .004, far=cuffs[b].max(), round=w.get('round', 1.9), **({'seam': 1} if 'neat' in w else {})), lambda p, sl, at, i: ironed(lambda p: only_cloth(colours(pic, was, sl, p), w.get('sleeve_ok') if 'sleeve_at' not in w else lambda c: w['sleeve_ok'](c) * w['sleeve_at'](c, p)), p, ease((w.get('iron', 4.5) - i * 10 / al) / 3)), al); s = s if 'bands' not in w else dict(s, paint=banded(s['paint'], s['long'][-1], w['bands'])); F_, S_, W_ = sewn(s, r, len(x), sh.add(s['mid'][-1], s['long'][-1], s['paint'])); g = np.array(F_[: len(F_) // 2]); y = np.r_[x, s['S'][1:].reshape(-1, 3)]; T = y[g]; out = np.sum(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]) * (T.mean(1) - (o + (e - o) * .4)), 1); F_, S_ = (F_, S_) if np.median(out) > 0 else ([(a_, c_, b_) for a_, b_, c_ in F_], [v[[0, 2, 1]] for v in S_])
        lining.append(([len(x) + al // 2 * len(r) + i for i in range(len(r))], s['S'][al // 2 + 1].mean(0) + s['d'] * .012)); x = y; w_ = np.r_[w_, W_]; Fo += F_; St += S_
    return x, w_, Fo, St, lining
def tee_of(w, t, man, M, Q, folk, pants, pic, q, nq):
    """a T-shirt: the original's own body and collar, as far as the armholes, its shoulders smooth; sleeves set in, hanging to where the original's end on the arm"""
    A, low = w['armhole']; P, F = t['made'], t['F']; R = edges_of(F, len(P)); y = [P[r, 1].mean() for r in R]; hem, neck = R[int(np.argmin(y))], R[int(np.argmax(y))]; cuffs = {(1 if P[r, 0].mean() > 0 else -1): np.abs(P[r, 0]) for r in R if np.abs(P[r, 0].mean()) > .2}; full = dict(P=P, F=F, uv=t['uv'])
    f = .015 * np.logaddexp((A - np.abs(P[:, 0])) / .015, (low - P[:, 1]) / .015); m, X, _ = cut_at(t, P, t['P'], np.clip(f, -.5, .5)); made = m['P']      # (cut on the shirt held straight out)
    r = min(edges_of(m['F'], len(made)), key=lambda r: abs(made[r].mean(0) - P[hem].mean(0)).sum()); m, made, X = trimmed(m, made, X, r, 3, .013); m, X, _ = cut_at(m, made, X, np.minimum(cKDTree(P[neck]).query(made)[0] - (w['collar'](made) if callable(w['collar']) else w['collar']), .3)); made = m['P']      # (its collar off too: made again below)
    X0 = X; X = dropped(X, m['F'], min(edges_of(m['F'], len(X)), key=lambda r: X[r, 1].mean())); m = filled(m if 'mend' in w else clean(m, w['stain'](pic.of(m), made[m['F']].mean(1)) if 'stain' in w else pic.of(m).mean(1) < 95, pic, w.get('plain', lambda c: c.mean(1) > 112)), X, w.get('holes', 8)); X = X - [0, .022, 0] * ease((1.05 - X[:, 1:2]) / .18); ax = np.abs(made[:, 0])      # (its hem back down where it was)
    vee = w['vee'](made) if 'vee' in w else None
    G = laid(X, folk); G = evened(G, m['F'], 26, np.maximum(ease((made[:, 1] - 1.26) / .08) * ease((ax - .165) / .03), ease((made[:, 1] - 1.43) / .03))); G = even_edges(G, m['F'], .045, 16, lambda p: p[:, 1].mean() > 1.2, 1, vee); G = evened(G, m['F'], 30, ease((ax - .165) / .025) * ease((made[:, 1] - 1.27) / .05)); G = unfolded(G, m['F']); G = calmed(G, m['F'], 6); G = G if 'blades' not in w else over_back(G, m['F'], ease((A - .015 - ax) / .03), w['blades']); G = G if 'round_back' not in w else rounded(G, m['F'], *w['round_back']); G = beside(G, m['F'], man, Q, w.get('room', .010)); G = even_edges(G, m['F'], .03, 10, keep=vee); one = np.ones(len(G), bool)
    x = eased_out(G, m['F'], [(folk.trunk, one, .007), (pants, G[:, 1] < w['waist'] + .02, .004)], soft=14); x = unfolded(calmed(x, m['F'], 4), m['F'], 90, .6); body = (q[:, 1] > .8) & (man.W[man.one][:, man.arms].sum(1) < .5); 
    for _ in range(2): x = cleared(x, m['F'], q[body], nq[body]); x = unfolded(x, m['F'], 60, .55)
    top = lambda p: p[:, 1].mean() > 1.43; r = max((r for r in edges_of(m['F'], len(x)) if len(r) > 9), key=lambda r: x[r, 1].mean()); g = 1 - ease((cKDTree(x[r]).query(x)[0] - .03) / .03)      # (round the collar: laid flat again, even, and just clear of him)
    for _ in range(3): x = x + g[:, None] * (laid(x, folk) - x); x = even_edges(evened(x, m['F'], 8, g), m['F'], .03, 16, top, 1, vee); x = eased_out(x, m['F'], [(folk.trunk, g > .01, .006)], 6)
    x = x if vee is None else even_edges(x, m['F'], .009, 6, top, 1)      # (a V's edge: only its teeth)
    x = cleared(x, m['F'], q[body], nq[body], 2); d = np.linalg.norm(x - X, axis=1); print('T-shirt: %d of its own triangles, moved by at most %.0f mm, half of it by under %.1f; below his chest at most %.0f' % (len(m['F']), 1000 * d.max(), 1000 * np.median(d), 1000 * d[(made[:, 1] < 1.2)].max()))
    came = (made, X0, x)
    n0 = len(m['F']); sh = Sheets(1400.); w_ = np.zeros(len(x)); rings = [r for r in edges_of(m['F'], len(x)) if np.abs(x[r, 0].mean()) > .12]; dark = sh.add(.01, .01, lambda a, b: np.tile([w.get('dark', DARK)], (len(a), 1))) + .005
    x, w_, Fo, St, lining = with_sleeves(w, x, w_, rings, dict(P=P, F=F, uv=t['uv']), cuffs, man, M, folk, pic, sh)
    r = max((r for r in edges_of(m['F'], len(G)) if len(r) > 9), key=lambda r: x[r, 1].mean()); near = np.where(cKDTree(P[neck]).query(P[F].mean(1))[0] < .07)[0]; s = collar_of(x, made, r, P, t['P'], neck, folk, lambda p: only_cloth(colours(pic, full, near, p), w.get('collar_ok')), waves=w.get('waves', 3), over=w.get('collar_drawn')); F_, S_, W_ = sewn(s, r, len(x), sh.add(s['mid'][-1], s['long'][-1], s['paint'])); y = np.r_[x, s['S'][1:].reshape(-1, 3)]; T = y[np.array(F_)]; out = np.sum(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]) * ((T.mean(1) - s['S'].mean((0, 1))) * [1, .5, 1]), 1); F_, S_ = (F_, S_) if np.median(out) > 0 else ([(a_, c_, b_) for a_, b_, c_ in F_], [v[[0, 2, 1]] for v in S_]); x = y; w_ = np.r_[w_, 0 * W_]; Fo += F_; St += S_
    h = mesh(x, np.array(Fo), None, tag='sleeve'); nb = n0 + len(Fo); o = filled(dict(P=x, F=np.r_[m['F'], h['F']], uv=np.r_[m['uv'], h['uv']], col=np.r_[m['col'], h['col']], tag=np.r_[m['tag'], h['tag']], W=None, sv=np.r_[np.full((n0, 3, 2), np.nan), np.array(St)], img=sh.whole(), img_at=(0., 0., 1400.), cuts=[(y_, *i_.shape[:2]) for y_, i_ in sh.im], lining=lining, lining_in=.82, dark=dark, **({'from': came} if 'hung' in w else {})), x, w.get('holes', 8))
    for c, r in w.get('flat', ()): x = evened(x, o['F'], 40, ease((r - np.linalg.norm(x - c, axis=1)) / (.6 * r)))      # (a small crease folded flat on itself)
    if 'mend' in w: own = np.r_[np.arange(n0), np.arange(nb, len(o['F']))]; sv = o['sv'].copy(); sv[own] = mended(o['F'][own], o['uv'][own], x, pic, w['mend'], sh, None, len(o['F']) - nb, w.get('mend_here'), w.get('mend_from'), w.get('drawn')); o = dict(o, sv=sv, img=sh.whole(), cuts=[(y_, *i_.shape[:2]) for y_, i_ in sh.im])      # (what closed a hole has no picture)
    if 'thin' in w: c = x[o['F']].mean(1); x = fatter(x, o['F'], .009, (o['tag'] == '') & (np.linalg.norm(c - w['thin'], axis=1) < .02))
    return o, unfolded(x, o['F'], 60, .5, lambda x: ease((np.abs(x[:, 0]) - .15) / .03)), w_
def no_flaps(k, x):
    """a hem's loose ears let go: a triangle hanging by one side, folded back on the cloth it hangs from"""
    while True:
        F = k['F']; T = x[F]; N = unit(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])); many = np.bincount(F.ravel(), minlength=len(x)); ears = np.where((many[F] == 1).any(1))[0]; off = np.zeros(len(F), bool)
        for f in ears: a = F[f][many[F[f]] > 1]; g = np.where((np.isin(F, a).sum(1) == 2) & (np.arange(len(F)) != f))[0] if len(a) == 2 else []; off[f] = len(g) == 1 and N[f] @ N[g[0]] < .2
        if not off.any(): return k
        print('   loose ears let go:', int(off.sum())); k = dict(k, **{q: k[q][~off] for q in ('F', 'uv', 'col', 'tag', 'sv') if q in k})
def placed(P, X, F, p):
    """where new points p of the shape P go in X, the same shape elsewhere"""
    from finish import nearest
    f, b, _, _ = nearest(P, F, p); return (X[F[f]] * b[..., None]).sum(1)
DARK = [38., 44., 54.]
def dress_whole(body, who, stands):
    """(tall: somebody a good deal shorter or taller than Ronnie is dressed at his height and the clothes made their size again, because every height below is for a man of 1.8 m)"""
    k = 1.8 / WEARS[who]['tall'] if 'tall' in WEARS[who] else 1; man, M, Q, folk, out = dressed_at(body, who, stands, k)
    if k != 1:
        man.P = man.P / k; man.J = {n: v / k for n, v in man.J.items()}; M = M.copy(); M[:, :, 3] /= k; Q = Q / k
        for o in out.values(): o.update({n: o[n] / k for n in ('P', 'x') if n in o}); o.update(collar=(o['collar'][0] / k, o['collar'][1])) if 'collar' in o else None
    return man, M, Q, folk, out
def dressed_at(body, who, stands, k):
    w = WEARS[who]; man = Man(body); o = Original(stands)
    if k != 1: man.P = man.P * k; man.J = {n: v * k for n, v in man.J.items()}; o.M = o.M * k; o.Q = o.Q * k; o.J = {n: v * k for n, v in o.J.items()}; o.JM = {n: v * k for n, v in o.JM.items()}
    pic = Picture(ROOT + '/' + w['glb']); lab = cut(o, pic, w['kind'], w.get('least', 220)); flat = man.stand(); off = np.mean([o.J[k] - flat[man.at[k], :, 3] for k in ('thigh_l', 'head')], 0) * [0, 0, 1] + V3(w.get('aside', 0), 0, w.get('back', 0));
    if 'here' in w: off = w['here']      # (made where his original stands: only this much aside)
    if 'only' in w: l = skin.pieces(len(o.M), o.F)[o.F[:, 0]]; lab = np.where(l == l[np.argmin(np.abs(o.M[o.F].mean(1) - w['only']).sum(1))], lab, 0)
    print('the original stands %.1f cm further forward: moved back' % (100 * off[2])); at = {k: v - off for k, v in o.J.items()}
    M = man.stand(w['arms']) if w.get('as_made') else man.like(at, arms=w['arms'], **({'reach': True} if 'reach' in w else {})); Q = man.wear(man.P, man.W, M); folk = Folk(man, Q, M); q = Q[man.one]; nq = skin.normals(q, man.Fw); a = man.W[man.one][:, man.arms].sum(1); all_ = mesh(o.Q - off, o.F, o.uv); piece = {k: dict(take(all_, lab == i), made=o.M[np.unique(o.F[lab == i])] - (off if 'here' in w else 0)) for k, i in w['pieces'].items()}; out = {}; one = lambda n: np.ones(n, bool)
    for k, m in piece.items(): print(k, len(m['F']), 'triangles; its edges:', [(len(r), (m['P'][r].mean(0)).round(2).tolist()) for r in edges_of(m['F'], len(m['P']))])
    if w.get('how'): from importlib import import_module as im; return man, M, Q, folk, im(w['how']).dress(w, piece, dict(all_, made=o.M - (off if 'here' in w else 0)), o.JM, man, M, Q, folk, pic, q, nq)
    from importlib import import_module as im
    # the shorts
    s = piece['shorts']; c = pic.of(s); y = s['P'][s['F']].mean(1); g = (np.abs(y[:, 0]) < .11) & (y[:, 1] < .84); g[g] = [w['cloth'](pic.tri(q)).mean() < .97 for q in s['uv'][g]]; s = s if 'mend_low' in w else clean(s, g | (~w['cloth'](c) & (np.abs(y[:, 0]) < .10) & (y[:, 1] < .84)), pic, w['cloth'])
    for sd in (1, -1): r = [r for r in edges_of(s['F'], len(s['P'])) if s['P'][r, 1].mean() < .7 and s['P'][r, 0].mean() * sd > 0][0]; s, _, _ = trimmed(s, s['P'], s['P'], r, 0, .012, 'neat' in w)
    s = filled(dict(s, P=s['P'] - [0, .012, 0] * ease((.68 - s['P'][:, 1:2]) / .10)), s['P'], w.get('holes', 8), w.get('torn')); s = im('chloe').finer(s, .030) if 'fork' in w else s; G = even_edges(s['P'], s['F']); G = combed(G, s['F'], *w['fork']) if 'fork' in w else G; G = unfolded(G, s['F']); x = eased_out(G, s['F'], [(folk.trunk, one(len(G)), .005)]); x = cleared(x, s['F'], q[a < .3], nq[a < .3]); x = x if 'calm' not in w else evened(x, s['F'], 25, ease((.060 - np.hypot(x[:, 0], x[:, 1] - w['calm'])) / .03)); d = np.linalg.norm(x - s['P'], axis=1); print('shorts moved by at most %.0f mm, half of them by under %.1f' % (1000 * d.max(), 1000 * np.median(d))); s, x = waist(s, x, folk, w['waist'], fast=1.2); g = x[s['F']][:, :, 1].max(1) > .83; g[g] = [w['cloth'](pic.tri(q)).mean() < .97 for q in s['uv'][g]]; s = dict(s, P=x) if 'mend_low' in w else clean(dict(s, P=x), g, pic, w['cloth']); s = dict(s, sv=np.full((len(s['F']), 3, 2), np.nan)); s = low_mended(s, x, pic, w['mend_low'], w.get('plain_low'), w.get('marl')) if 'mend_low' in w else s; s = no_flaps(s, x) if 'neat' in w else s; s, x, W, _ = turned_in(s, x, follow_shorts(man, Q, s, x, w.get('shin', 0.)), np.zeros(len(x)), below=.75); out['shorts'] = dict(s, x=x, W=four(W), **({'spread': 3} if 'fork' in w else {}))
    # the T-shirt
    t, x, w_ = tee_of(w, piece['shirt'], man, M, Q, folk, Solid(out['shorts']['x'], out['shorts']['F']), pic, q, nq); r = max((r for r in edges_of(t['F'], len(x)) if len(r) > 9), key=lambda r: x[r, 1].mean()); p = x[r]; v = np.linalg.svd(p - p.mean(0))[2][2]
    t, x, W, w_ = lined(*turned_in(t, x, follow_shirt(man, Q, t, x, w_, chest=w['chest']), w_, below=9.)); out['shirt'] = dict(t, x=x, w=w_, W=four(W), collar=(p.mean(0), v * np.sign(v[1])), **({'spread': w['spread']} if 'spread' in w else {}))      # (spread: how smoothly it's let out)
    if 'mend_low' in w and 'img' in out['shorts']: one_sheet(out['shirt'], out['shorts'])
    for n, f in w.get('hung', {}).items(): out[n] = hung(f, piece['shirt'], out['shirt'], pic)
    for n, f in w.get('more', {}).items(): out[n] = f(dict(all_, made=o.M), o.JM, pic, man, M, q, a)      # (what else they wear: a band, a watch; each made by a function of theirs, as chloe.py's band() is)
    return man, M, Q, folk, out
