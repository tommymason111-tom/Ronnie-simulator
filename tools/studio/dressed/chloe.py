# CHLOE'S OWN CLOTHES (whole.py calls dress() here): her white T-shirt, her jeans, the band on her right wrist and the bracelet on her left.
# Her original's T-shirt is crumpled and slit along the shoulders, where the game brings its raised arms down. It's one plain colour, so it's made anew: the skin of her own trunk moved out to the
# original's T-shirt below her arms, laid on her shoulders above, drawn tight over every hollow, cut along the original's neck and hem, and its picture laid on place by place. Her jeans are the
# original's own cloth, as Ronnie's shorts are. The band and the bracelet are made anew to fit her new wrists, wearing the original's picture, and each is stiff: it turns with her wrist.
from whole import *
from scipy.sparse.linalg import spsolve, splu
from scipy.sparse import identity
from scipy.ndimage import median_filter
WHITE = .93      # (her T-shirt a little off white, or it can't be told from the film's white background)
def wavy(th, y, order=2, w=None): B = lambda a: np.stack([np.ones_like(a)] + [g(i * a) for i in range(1, order + 1) for g in (np.cos, np.sin)], 1); w = np.ones(len(th)) if w is None else w; q = np.linalg.lstsq(B(th) * w[:, None], y * w, rcond=None)[0]; return lambda a: B(a) @ q
def laid_flat(P, F):
    """a piece of cloth laid flat, every corner as true as can be: where each of its points goes, metres"""
    u, k = np.unique(F, return_inverse=True); k = k.reshape(-1, 3); T = P[F]; a, b = T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]; l = np.linalg.norm(a, axis=1); e = a / l[:, None]; n = unit(np.cross(a, b)); x, y = (b * e).sum(1), (b * np.cross(n, e)).sum(1); ar = l * y / 2; z = np.stack([0 * l, l + 0j, x + 1j * y], 1); W = np.stack([z[:, 2] - z[:, 1], z[:, 0] - z[:, 2], z[:, 1] - z[:, 0]], 1) / np.sqrt(2 * np.maximum(ar, 1e-12))[:, None]; r = np.repeat(np.arange(len(F)), 3); n = len(u); m = len(F); C = coo_matrix((W.ravel(), (r, k.ravel())), shape=(m, n)).tocsc(); Y = P[u]; p = [int(np.argmin(Y[:, 1])), int(np.argmax(Y[:, 1]))]; d = np.linalg.norm(Y[p[1]] - Y[p[0]]); fix = np.array([0, 1j * d]); free = np.setdiff1d(np.arange(n), p); A = C[:, free]; s = spsolve((A.conj().T @ A).tocsc(), -(A.conj().T @ (C[:, p] @ fix))); o = np.zeros(n, complex); o[free] = s; o[p] = fix; q = np.stack([o.real, o.imag], 1); t = q[k]; u_, v_ = t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]; big = np.abs(u_[:, 0] * v_[:, 1] - u_[:, 1] * v_[:, 0]).sum() / 2; q = (q - q.min(0)) * np.sqrt(ar.sum() / big); out = np.zeros((len(P), 2)); out[u] = q; return out
def two_halves(F, on):
    """which triangles are in one half and which in the other, each half in one piece"""
    on = on.copy(); n = len(F); E = np.sort(np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1); own = np.tile(np.arange(n), 3); k = np.lexsort((E[:, 1], E[:, 0])); E, own = E[k], own[k]; e = (E[1:] == E[:-1]).all(1); a, b = own[:-1][e], own[1:][e]      # (side by side: sharing an edge)
    for _ in range(6): m = on[a] == on[b]; _, l = connected_components(coo_matrix((np.ones(m.sum()), (a[m], b[m])), shape=(n, n)), directed=False); c = np.bincount(l); big = [np.argmax(np.where(np.bincount(l, on == h) > 0, c, 0)) for h in (True, False)]; go = ~np.isin(l, big); on[go] = ~on[go]
    return on
def finer(m, most):
    """no edge of its triangles longer than this"""
    P, F, uv, tag, col = m['P'], m['F'], m['uv'], m['tag'], m['col']
    for _ in range(6):
        E = np.sort(np.stack([F, np.roll(F, -1, 1)], 2), 2); L = np.linalg.norm(P[E[:, :, 0]] - P[E[:, :, 1]], axis=2)
        if L.max() < most: break
        u, k = np.unique(E.reshape(-1, 2), axis=0, return_inverse=True); k = k.reshape(-1, 3); long = np.linalg.norm(P[u[:, 0]] - P[u[:, 1]], axis=1) > most; new = np.cumsum(long) - 1 + len(P); P = np.r_[P, P[u[long]].mean(1)]; Fo, Uo, of = [], [], []
        for f in range(len(F)):
            c = long[k[f]]; s = c.sum(); v = F[f]; w = uv[f]; i = int(np.argmax(c)) if s == 1 else int(np.argmin(c)) + 1 if s == 2 else 0; v, w, e, on = np.roll(v, -i), np.roll(w, -i, 0), np.roll(new[k[f]], -i), np.roll(c, -i); h = (w + np.roll(w, -1, 0)) / 2
            t = [(v, w)] if s == 0 else [((v[0], e[0], v[2]), (w[0], h[0], w[2])), ((e[0], v[1], v[2]), (h[0], w[1], w[2]))] if s == 1 else [((e[0], v[1], e[1]), (h[0], w[1], h[1])), ((v[0], e[0], e[1]), (w[0], h[0], h[1])), ((v[0], e[1], v[2]), (w[0], h[1], w[2]))] if s == 2 else [((v[0], e[0], e[2]), (w[0], h[0], h[2])), ((e[0], v[1], e[1]), (h[0], w[1], h[1])), ((e[2], e[1], v[2]), (h[2], h[1], w[2])), (tuple(e), tuple(h))]
            for a, b in t: Fo.append(a); Uo.append(b); of.append(f)
        F, uv, tag, col = np.array(Fo), np.array(Uo), tag[of], col[of]
    return dict(m, P=P, F=F, uv=uv, tag=tag, col=col)
# ---------------------------------------------------------------- the T-shirt
def round_it(t, z0):
    """how far out the original's T-shirt is from the line up through her middle, at each height (below her arms) and angle"""
    from scipy.ndimage import gaussian_filter; ys = np.arange(1.02, 1.351, .01); th = np.linspace(-np.pi, np.pi, 97)[:-1]; f = t['F'][(np.abs(t['made'][t['F']][:, :, 0]) < .175).all(1)]; R = rays(t['P'], f, th, np.repeat(ys[:, None], 96, 1), V3(0, 0, z0))
    for j in range(96): g = ~np.isnan(R[:, j]); R[:, j] = np.interp(ys, ys[g], R[g, j])
    R = np.pad(R, ((4, 4), (0, 0)), 'edge'); R = gaussian_filter(median_filter(R, (3, 5), mode='wrap'), 1.5, mode='wrap')[4:-4]; R = np.c_[R, R[:, :1]]; return lambda p: grid_at(R[..., None], (p[:, 1] - 1.02) / .01, (np.arctan2(p[:, 0], p[:, 2] - z0) + np.pi) / (2 * np.pi) * 96)[:, 0]
def shell(t, neck, folk, a, q, F):
    """the T-shirt's body: (the piece, how it hangs), her skin moved out, as far as her arms and up to the original's neck edge"""
    N = t['P'][neck]; mid = N.mean(0); ang = lambda p: np.arctan2(p[:, 0] - mid[0], p[:, 2] - mid[2]); top = wavy(ang(N), N[:, 1], 1); g = ease((q[:, 1] - 1.33) / .03) * ease((1.49 - q[:, 1]) / .03) * ease((.13 - np.abs(q[:, 0])) / .03) * (a < .5); A = around(F, len(q)); b = q.copy()
    for _ in range(30): b = b + .5 * g[:, None] * (A @ b - b)      # (her neck's own creases aren't the shirt's)
    under = Solid(b, F[(a[F].max(1) < .55) & ~her_hair(q)[F].any(1)]); low = t['P'][:, 1].min() - .07; f = np.minimum(np.minimum(.5 - a, (q[:, 1] - low) * 8), np.where((np.abs(q[:, 0]) < .13) & (q[:, 1] > 1.3), (top(ang(q)) - q[:, 1]) * 8, np.where(q[:, 1] > 1.46, -1, 1))); k, g = split(dict(mesh(b, F), W=None), f, .3); k = take(k, g[k['F']].sum(1) > 1e-9); l = skin.pieces(len(k['P']), k['F'])[k['F'][:, 0]]; k = take(k, l == np.argmax(np.bincount(l))); b = k['P']; n = len(b); F = k['F']; A = around(F, n)
    R = edges_of(F, n); collar = max(R, key=lambda r: b[r, 1].mean()); arms = [r for r in R if np.abs(b[r, 0].mean()) > .1]; old = Solid(t['P'], t['F'], k=4); D = skin.normals(b, F); z0 = .015; far = round_it(t, z0)
    for _ in range(30): D = unit(D + A @ D)
    x = b + D * .008; h, m, _ = folk.trunk.near(x[collar]); y = x[collar] + unit(m * [1, 0, 1]) * (.0055 - h)[:, None]
    for _ in range(12): y = .5 * y + .25 * (np.roll(y, 1, 0) + np.roll(y, -1, 0)); h, m, _ = folk.trunk.near(y); y += unit(m * [1, 0, 1]) * np.clip(.0055 - h, -.003, .01)[:, None]
    y[:, 1] = top(ang(y)); p1 = 1 - ease((b[:, 1] - 1.20 - .08 * ease((b[:, 2] - .02) / .05)) / .07); p2 = ease((b[:, 1] - 1.24) / .06) * (1 - ease((np.abs(b[:, 0]) - .02) / .05))      # (over her shoulders the original's is bunched up: there it lies on her)
    for i in range(160):
        x = x + .5 * (A @ x - x); v = x - [0, 0, z0]; v[:, 1] = 0; r = np.linalg.norm(v, axis=1); v = v / r[:, None]; n_ = skin.normals(x, F); c = np.maximum((n_ * v).sum(1), 0); x = x + n_ * (np.clip((far(x) - r) * c, -.02, .02) * .5 * p1)[:, None]      # (in or out only, so its points stay spread)
       
        if i % 2: h, m, d = old.near(x); x = x - m * (np.clip(h, -.02, .02) * .6 * p2 * (d < .035))[:, None]
        h, m, d = under.near(x); x = x + m * np.clip(.0075 - h, 0, .02)[:, None]; x[collar] = y
        for r in arms: z = x[r]; z = .4 * z + .3 * (np.roll(z, 1, 0) + np.roll(z, -1, 0)); h, m, _ = folk.all.near(z); x[r] = z + m * np.clip(.008 - h, -.002, .01)[:, None]
    g = ease((x[:, 1] - 1.28) / .05)[:, None]
    for i in range(60): x = x + .5 * g * (A @ x - x); h, m, d = under.near(x); x = x + m * np.clip(.0075 - h, 0, .02)[:, None]; x[collar] = y; [x.__setitem__(r, .4 * x[r] + .3 * (np.roll(x[r], 1, 0) + np.roll(x[r], -1, 0))) for r in arms]      # (drawn tight over the hollow of her neck)
    return k, x, arms, collar
def hem_of(t, x):
    """how low the original's T-shirt hangs, all the way round"""
    p = t['P'][np.unique(t['F'])]; p = p[p[:, 1] < 1.12]; mid = np.array([0, 0, (p[:, 2].min() + p[:, 2].max()) / 2]); an = lambda p: np.arctan2(p[:, 0], p[:, 2] - mid[2]); a = an(p); c = np.linspace(-np.pi, np.pi, 49)[:-1]; gap = np.abs((c[:, None] - a + np.pi) % (2 * np.pi) - np.pi); low = np.where(gap < .12, p[:, 1], 9).min(1); return wavy(c, low, 2, 1. * (low < 2)), an
def down_to(low, an, j, over=-.003):
    """her T-shirt's hem down to just above the waistband of her jeans (j), wherever it hung higher"""
    j = j[j[:, 1] > .98]; a = an(j); c = np.linspace(-np.pi, np.pi, 73)[:-1]; gap = np.abs((c[:, None] - a + np.pi) % (2 * np.pi) - np.pi); top = np.array([np.sort(j[g < .13, 1])[-6:].mean() for g in gap]); y = np.minimum(low(c), np.min([np.roll(top, i) for i in (-1, 0, 1)], 0) - over); return wavy(c, y, 5)
def her_hair(q): return (q[:, 1] > 1.40) & (q[:, 1] < 1.475) & (((q[:, 2] > .027) & (np.abs(q[:, 0]) > .035)) | ((q[:, 2] > -.005) & (np.abs(q[:, 0]) > .060) & (q[:, 1] > 1.42)))      # (the two strands hanging in front of her shoulders: they lie on the shirt, it isn't laid on them)
def shirt(w, t, man, M, Q, folk, pants, pic, q, nq):
    P, F = t['made'], t['F']; R = edges_of(F, len(P)); neck = max((r for r in R if len(r) > 60 and abs(P[r, 0].mean()) < .03), key=lambda r: P[r, 1].mean()); cuffs = {(1 if P[r, 0].mean() > 0 else -1): np.abs(P[r, 0]) for r in R if np.abs(P[r, 0].mean()) > .18}; a = man.W[man.one][:, man.arms].sum(1)
    k, x, arms, collar = shell(t, neck, folk, a, q, man.Fw); F = k['F']; low, an = hem_of(t, x); low = down_to(low, an, pants[0]); print('her hem, every 45 degrees from behind:', low(np.linspace(-np.pi, np.pi, 9)).round(3).tolist(), 'her shirt starts at', x[:, 1].min().round(3)); z0 = .015; th = np.linspace(-np.pi, np.pi, 97)[:-1]; ys = np.arange(1.00, 1.0901, .005); Y = np.repeat(ys[:, None], 96, 1); hang = low(an(np.stack([np.sin(th), 0 * th, z0 + np.cos(th)], 1))) - .003; R = rays(*pants, th, Y, V3(0, 0, z0)); R = np.nanmax(np.where(np.isnan(R) | (Y < hang + .001), 0, R), 0); own = np.nanmedian(np.where(np.abs(Y - hang) < .012, rays(x, F, th, Y, V3(0, 0, z0)), np.nan), 0); own = np.where(np.isnan(own), 0, own); R = np.maximum(R, own - .0045); R = wavy(th, np.min([np.roll(R, i) for i in range(-3, 4)], 0), 6); v = (x - [0, 0, z0]) * [1, 0, 1]; r = np.linalg.norm(v, axis=1); x = x + v / r[:, None] * (np.clip(R(np.arctan2(v[:, 0], v[:, 2])) + .0045 - r, 0, .02) * ease((1.125 - x[:, 1]) / .035))[:, None]      # (its hem outside her jeans, evenly)
    off = cKDTree(x[collar]).query(x)[0] > .022; body = (q[:, 1] > .95) & (a < .5) & ~her_hair(q) & (cKDTree(x[collar]).query(q)[0] > .03); x = eased_out(x, F, [(folk.trunk, off, .0065)], soft=14); x = cleared(x, F, q[body], nq[body]); c = x[collar]; x = calmed(x, F, 6); A = around(F, len(x)); g = (1 - ease((cKDTree(c).query(x)[0] - .05) / .03))[:, None]
    for i in range(40): x = x + .5 * g * (A @ x - x); x[collar] = c      # (where her neck meets her shoulders)
    x = eased_out(x, F, [(folk.trunk, off, .004)], 6, 14); x[collar] = c; f = x[:, 1] - low(an(x)) + .003 * ease((.02 - x[:, 2]) / .06); k, x, _ = cut_at(k, k['P'], x, np.clip(f * 8, -1, 1)); F = k['F']; old = Solid(t['P'], t['F'], k=4); h, _, d = old.near(x); lo = x[:, 1] < 1.25; print('T-shirt: %d triangles; below her arms %.0f to %.0f mm outside the original\'s, half of it within %.1f' % (len(F), *(1000 * np.percentile(h[lo], (2, 98))), 1000 * np.median(np.abs(h[lo]))))
    sh = Sheets(1400.); dark = sh.add(.01, .01, lambda a, b: np.tile([DARK], (len(a), 1))) + .005; N = skin.normals(x, F); front = N[F].sum(1)[:, 2] > 0; front = np.where(np.abs(N[F].sum(1)[:, 2]) < .6, x[F].mean(1)[:, 2] > -.03, front); front = two_halves(F, front); St = np.zeros((len(F), 3, 2)); was = dict(P=t['P'], F=t['F'], uv=t['uv'])
    from finish import nearest; ok = lambda c: (c[:, 2] - c[:, 0] > -7) & (c[:, 2] - c[:, 0] < 15) & (c.mean(1) > 118); white = np.where([ok(pic.tri(z)).mean() > .985 for z in t['uv']])[0]; worn = lambda p: colours(pic, was, white, p); fold = lambda p: np.maximum(ease((p[:, 1] - 1.25) / .06), ease((np.abs(p[:, 0]) - .10) / .03) * ease((p[:, 1] - 1.20) / .05))
    for on in (front, ~front):
        f = F[on]; flat = laid_flat(x, f); W_, H_ = flat[f].max((0, 1))
        def paint(u, v): f_, b, _, _ = nearest(np.c_[flat, 0 * flat[:, 0]], f, np.c_[u, v, 0 * u]); p = (x[f[f_]] * b[..., None]).sum(1); return ironed(worn, p, fold(p), .06)
        St[on] = flat[f] + sh.add(W_, H_, paint); y_, im = sh.im[-1]; sh.im[-1] = (y_, median_filter(im, (5, 5, 1)))      # (specks out)
    n0 = len(x); x, w_, Fo, Sl, lining = with_sleeves(w, x, np.zeros(len(x)), [r for r in edges_of(F, len(x)) if np.abs(x[r, 0].mean()) > .1], dict(P=P, F=t['F'][white], uv=t['uv'][white]), cuffs, man, M, folk, pic, sh); h = mesh(x, np.r_[F, np.array(Fo)], None, tag='sleeve'); from longs import rounded; x = rounded(x, h['F'], np.concatenate([r for r in edges_of(F, n0) if np.abs(x[r, 0].mean()) > .1]), folk, 0, .028, 40, .0065, False); h['P'] = x; return dict(h, W=None, sv=np.r_[St, np.array(Sl)], img=(sh.whole() * WHITE).astype(np.uint8), img_at=(0., 0., 1400.), cuts=[(y_, *i_.shape[:2]) for y_, i_ in sh.im], lining=lining, lining_in=.82, dark=dark), x, w_
# ---------------------------------------------------------------- the jeans
def levelled(x, F, under, soft=10):
    """the hems lower than this each cut straight across"""
    D = np.zeros(len(x)); on = np.zeros(len(x), bool)
    for r in edges_of(F, len(x)):
        if x[r, 1].mean() < under: p = x[r]; B = np.c_[np.ones(len(r)), p[:, 0] - p[:, 0].mean(), p[:, 2] - p[:, 2].mean()]; D[r] = B @ (np.linalg.lstsq(B, p[:, 1], rcond=None)[0] * [1, .3, .5]) - p[:, 1]; on[r] = 1
    A = around(F, len(x)); E = D.copy()
    for _ in range(soft): E = np.where(on, D, .85 * (A @ E))
    return x + np.outer(E, [0, 1, 0])
def loops_flat(x, folk):
    """the tops of her belt loops, at her sides and behind, no further off her than her waistband, so her T-shirt hangs over them"""
    a = np.arctan2(x[:, 0], x[:, 2] - .015); k = x[:, 1] > 1.0; c = np.linspace(-np.pi, np.pi, 73)[:-1]; gap = np.abs((c[:, None] - a + np.pi) % (2 * np.pi) - np.pi); top = wavy(c, np.array([x[k & (g < .10), 1].max() for g in gap]), 3)(a); h, n, _ = folk.trunk.near(x); return x - n * (np.clip(h - .0075, 0, .02) * ease((x[:, 1] - top + .032) / .014) * ease((.07 - x[:, 2]) / .03))[:, None]
def jeans(s, man, Q, folk, q, nq, a, shoes):
    for sd in (1, -1): r = [r for r in edges_of(s['F'], len(s['P'])) if s['P'][r, 1].mean() < .3 and s['P'][r, 0].mean() * sd > 0][0]; s, _, _ = trimmed(s, s['P'], s['P'], r, 0, .004)
    s = finer(filled(s, s['P']), .024); G = levelled(unfolded(even_edges(s['P'], s['F'], .02), s['F']), s['F'], .3); x = eased_out(G, s['F'], [(folk.trunk, np.ones(len(G), bool), .0045)]); b = (a < .3) & (q[:, 1] < 1.12) & ~shoes; x = cleared(x, s['F'], q[b], nq[b]); d = np.linalg.norm(x - s['P'], axis=1); x = eased_out(loops_flat(x, folk), s['F'], [(folk.trunk, np.ones(len(G), bool), .0045)], 6); print('jeans: %d triangles, moved by at most %.0f mm, half of them by under %.1f' % (len(s['F']), 1000 * d.max(), 1000 * np.median(d))); return dict(s, sv=np.full((len(s['F']), 3, 2), np.nan)), x
def follow_jeans(man, Q, m, x):
    """as her skin does, shins and all; her feet don't take the hems with them"""
    a = man.W[man.one][:, man.arms].sum(1); W = near_share(man, Q, x, a < .2, 16, .03); A = around(m['F'], len(x)); W[:, man.arms] = 0
    for sd in ('_l', '_r'): ft = [i for i, n in enumerate(man.names) if n in ('foot' + sd, 'toe' + sd)]; W[:, man.at['shin' + sd]] += W[:, ft].sum(1); W[:, ft] = 0
    W /= W.sum(1, keepdims=True)
    for _ in range(25): W = W + .5 * (A @ W - W)
    return W
def flush(x, F, W, y, n, g, ws, low, crotch):
    """the insides brought up under the jeans' cut edge all round, and moving with it there, so there's no step and no gap: (points, shares, the edge, the triangle of cloth beside each place on it)"""
    from finish import nearest
    lap_ = lambda n, F: around(F, n) - identity(n)
    def spread(n, F, P, fixed, val, order=1): L = lap_(n, F).tocsr(); free = np.setdiff1d(np.unique(F), fixed); X = np.zeros((n, val.shape[1])); X[fixed] = val; X[free] = splu(L[free][:, free].tocsc()).solve(-(L[free][:, fixed] @ val)); return X
    e, c = skin.edge_count(F); e = e[c == 1]; m = x[e].mean(1); e = e[(np.abs(m[:, 0]) < .05) & (m[:, 1] > low - .03) & (m[:, 1] < crotch + .04)]; rim = np.concatenate([x[e[:, 0]] * (1 - t) + x[e[:, 1]] * t for t in (0, .25, .5, .75)])
    K = F[(np.abs(x[F].mean(1)[:, 0]) < .12) & (x[F].mean(1)[:, 1] > low - .15) & (x[F].mean(1)[:, 1] < crotch + .15)]; f, z, p, d = nearest(x, K, y + n * .006); de = cKDTree(rim).query(p)[0]; up = ((p - y) * n).sum(1); over = np.linalg.norm(p - y - n * up[:, None], axis=1) < .0025; cov = over & (de > .0015)      # (under the cloth)
    dr, ir = cKDTree(rim).query(y); fr, zr, pr, _ = nearest(y, g, rim); hr = ((rim - pr) * unit((n[g[fr]] * zr[..., None]).sum(1))).sum(1); near = (dr < .004 + np.abs(hr[ir])) & ~cov; lift = np.where(cov, up - .0004 - .003 * ease((de - .004) / .012), hr[ir] - .0004); fix = np.where(cov | near)[0]; inn = np.where(~(cov | near) & (dr > .026))[0]
    on = np.unique(g); fix = np.intersect1d(fix, on); a = spread(len(y), g, y, fix, np.clip(lift[fix], -.004, .022)[:, None], 1); print('  the insides under the edge: %d points fast to it, up by %.1f to %.1f mm; between, %.1f to %.1f mm' % (len(fix), *(1000 * np.percentile(lift[fix], (2, 98))), *(1000 * np.percentile(np.delete(a, fix), (2, 98)))))
    w = ws.copy(); w[fix] = (W[K[f[fix]]] * z[fix][..., None]).sum(1); hold = np.unique(np.r_[fix, inn]); w = np.clip(spread(len(y), g, y, hold, w[hold], 1), 0, None); w /= w.sum(1, keepdims=True); ce = x[K].mean(1); return y + n * np.maximum(a, .002 * (dr > .012)[:, None]), w, rim, (np.where((np.abs(x[F].mean(1)[:, 0]) < .12) & (x[F].mean(1)[:, 1] > low - .15) & (x[F].mean(1)[:, 1] < crotch + .15))[0])[cKDTree(ce).query(rim)[1]]
def parted(s, x, W, man, q, nq, pic, crotch=.785, low=.60):
    """the insides of her thighs. The original's trousers are one web there, front to back, from the crotch nearly to the knee, and it stretches when she walks: cut out, and each thigh given an inside of its own, her own skin's shape, under the edges of the cut"""
    n = len(x); wide = lambda y: np.interp(y, (.60, .63, .72, .75), (.018, .018, .018, .011)); f = np.maximum(np.maximum(np.abs(x[:, 0]) - wide(x[:, 1]), x[:, 1] - crotch), low - x[:, 1]); m, f = split(dict(P=x, F=s['F'], uv=s['uv'], col=s['col'], tag=s['tag'], W=W), f, .3); F = m['F']; keep = f[F].sum(1) > 1e-9; i = np.where(keep)[0]; u, k = np.unique(F[i], return_inverse=True); l = skin.pieces(len(u), k.reshape(-1, 3))[k.reshape(-1, 3)[:, 0]]; keep[i[np.bincount(l)[l] < 300]] = 0; F = F[keep]; x, W = m['P'].copy(), m['W']; w = (1 - ease((np.abs(x[:, 0]) - .012) / .04)) * ease((crotch + .035 - x[:, 1]) / .035) * ease((x[:, 1] - low + .13) / .13); A = around(F, len(x)); legs = [Solid(q, man.Fw[(q[man.Fw][:, :, 0] * b > -.002).all(1) & (q[man.Fw][:, :, 1].min(1) > .4) & (q[man.Fw][:, :, 1].max(1) < .95)], k=4) for b in (1, -1)]
    for it in range(12):
        for b, leg in zip((1, -1), legs): k = np.where((x[:, 0] * b > 0) & (w > 0))[0]; h, d, _ = leg.near(x[k]); x[k] -= d * (np.clip(h - .0045, -.02, .02) * .5 * w[k])[:, None]
        x = x + .3 * w[:, None] * (A @ x - x)
    x = even_edges(x, F, .02, 6, lambda p: abs(p[:, 0].mean()) < .05 and .55 < p[:, 1].mean() < .85, .5)
    for b, leg in zip((1, -1), legs): k = np.where((x[:, 0] * b > 0) & (w > 0))[0]; h, d, _ = leg.near(x[k]); x[k] += d * (np.clip(.0045 - h, 0, .02) * w[k])[:, None]
    c = q[man.Fw].mean(1); fn = nq[man.Fw].mean(1); a = man.W[man.one][:, man.arms].sum(1)[man.Fw].max(1); g = man.Fw[(np.abs(c[:, 0]) < .050) & (c[:, 1] > low - .055) & (c[:, 1] < crotch + .05) & (a < .1) & ((np.abs(fn[:, 0]) > .45) | (fn[:, 1] < -.2))]; u, g = np.unique(g, return_inverse=True); g = g.reshape(-1, 3); y = q[u]; Ag = around(g, len(y)); k_ = (ease((y[:, 1] - low + .045) / .02) * ease((low + .05 - y[:, 1]) / .025))[:, None]
    for _ in range(20): y = y + .5 * k_ * (Ag @ y - y)
    y, ws, rim, beside = flush(x, F, W, y, nq[u], g, man.W[man.one][u], low, crotch)
    flat = np.stack([y[:, 2] + .15, y[:, 1] - low + .07], 1); side = np.sign(y[g].mean(1)[:, 0]); blue = lambda c: (c[:, 2] - c[:, 0] > 14) & (c.mean(1) > 120); T = x[F]; fr = np.where((np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])[:, 2] > 0) & (np.abs(T.mean(1)[:, 0]) > .04) & (T.mean(1)[:, 1] > .4) & (T.mean(1)[:, 1] < .95))[0]; uv = m['uv'][keep]; fr = fr[[blue(pic.tri(z)).mean() > .97 for z in uv[fr]]]
    sh = Sheets(700.); wh = flat.max(0) + .01; sv = np.full((len(F) + len(g), 3, 2), np.nan)
    ce = T.mean(1); near = np.where((np.abs(ce[:, 0]) < .055) & (ce[:, 1] > low - .05) & (ce[:, 1] < crotch))[0]; col = pic.of(dict(uv=uv[near])); ok = blue(col); line = lambda y, c: np.linalg.lstsq(np.c_[np.ones(len(y)), y - .7], c, rcond=None)[0]; rimmed = line(ce[near][ok, 1], col[ok])      # (as blue as the cloth beside it, higher and lower)
    for b in (1, -1):
        some = lambda u_, v_: colours(pic, dict(P=x * [1, 1, 0], F=F, uv=uv), fr[ce[fr][:, 0] * b > 0], np.stack([b * (.095 + .5 * (u_ - .15)), v_ + low - .07, 0 * u_], 1))
        def paint(u_, v_): c = some(u_, v_); h = np.c_[np.ones(len(v_)), v_ + low - .07 - .7]; return c * (h @ rimmed) / (h @ line(v_ + low - .07, c))
        e = rim[:, 0] * b > 0; at_ = np.stack([rim[e, 2] + .15, rim[e, 1] - low + .07], 1); bc = pic.of(dict(uv=uv[beside[e]])); good = blue(bc); at_, off = at_[good], bc[good]; off = off - paint(*at_.T)      # (at its edge the very colour of the cloth beside it, fading in from there)
        def whole_(u_, v_, paint=paint, at_=at_, off=off):
            o = paint(u_, v_)
            for i in range(0, len(u_), 40000): d2 = ((np.stack([u_, v_], 1)[i:i + 40000, None] - at_) ** 2).sum(-1); w = 1 / (d2 + .006 ** 2) ** 1.5; o[i:i + 40000] += (w[..., None] * off).sum(1) / w.sum(1, keepdims=True) * np.exp(-np.sqrt(d2.min(1)) / .05)[:, None]
            return o
        o = sh.add(*wh, whole_); k = side == b if b > 0 else side <= 0; sv[len(F):][k] = flat[g[k]] + o
    N = len(x); print('her thighs parted: %d triangles of the web out, %d of the insides in' % ((~keep).sum(), len(g))); X = np.r_[x, y]; X[np.setdiff1d(np.arange(N), F)] = x[F[0, 0]]; return dict(s, P=X, F=np.r_[F, g + N], uv=np.r_[uv, np.zeros((len(g), 3, 2))], col=np.r_[m['col'][keep], np.zeros((len(g),) + m['col'].shape[1:])], tag=np.r_[m['tag'][keep], np.full(len(g), 'inside')], sv=sv, of=np.r_[s['of'], np.arange(n, len(X))], img=sh.whole(), img_at=(0., 0., 700.)), X, np.r_[W, ws]
# ---------------------------------------------------------------- the band on her right wrist and the bracelet on her left
def wrist(o, h, index, little, b):
    """a wrist's own directions (across to its outer side, along to the hand, across to the index finger's side), from the hand's joint"""
    e = unit(h - o); f = index - little; f = unit(f - e * (f @ e)); return h, np.stack([-np.cross(e, f) * b, e, f], 1)
def on_wrist(sd, all_, old, pic, man, M, q, a, middle, rows, knot=None, dots=4000.):
    """something round a wrist. middle(angle): how far along the arm its middle is, from the hand's joint (angle: 0 at the index finger's side, 90 degrees outside); rows: its section, (along, out from her skin, where across it that wears the picture); knot: a lump on it (angles from, to; along from, to; how high)"""
    b = 1 if sd == '_l' else -1; at = {n: M[i, :, 3] for n, i in man.at.items()}; J = ('forearm', 'hand', 'index_01', 'little_01'); h0, R0 = wrist(*(old[k + sd] for k in J), b); h1, R1 = wrist(*(at[k + sd] for k in J), b); L = (all_['made'] - h0) @ R0; q_ = (q - h1) @ R1; fo = all_['F']; tr = np.where((L[fo][:, :, 1].max(1) > -.05) & (L[fo][:, :, 1].min(1) < .02) & (np.hypot(L[fo][:, :, 0], L[fo][:, :, 2]).max(1) < .09))[0]; fn = man.Fw[(a[man.Fw].min(1) > .5) & (np.abs(q_[man.Fw][:, 0, 1]) < .07) & (np.linalg.norm(q_[man.Fw][:, 0], axis=1) < .12)]
    def middle_of(P, F): c = section(P, F, V3(0, -.03, 0), V3(0, 1, 0)); c = (c.min(0) + c.max(0)) / 2; return V3(c[0], 0, c[2])
    c0, c1 = middle_of(L, fo[tr]), middle_of(q_, fn); th = np.linspace(-np.pi, np.pi, 97)[:-1]; ts = np.arange(-.045, .0101, .0025); Ro, Rn = (rays(P, F, th, np.repeat(ts[:, None], 96, 1), c) for P, F, c in ((L, fo[tr], c0), (q_, fn, c1))); Ro, Rn = (np.where(np.isnan(R), np.nanmedian(R, 1, keepdims=True), R) for R in (Ro, Rn)); near = lambda R, t, th_: grid_at(np.c_[R, R[:, :1]][..., None], (t + .045) / .0025, (th_ + np.pi) / (2 * np.pi) * 96)[:, 0]
    lo, hi = min(r[0] for r in rows), max(r[0] for r in rows); skin_ = np.max([near(Rn, middle(th) + t, th) for t in np.linspace(lo, hi, 7)], 0); skin_ = wavy(th, skin_, 4); more = max(0, np.max([near(Rn, middle(th) + t, th) - skin_(th) for t in np.linspace(lo, hi, 7)])); place = lambda t, r, th_: np.stack([r * np.sin(th_), t, r * np.cos(th_)], -1); worn = lambda t, th_: colours(pic, dict(P=L, F=fo, uv=all_['uv']), tr, c0 + place(t, near(Ro, t, th_), th_)); rows = np.array(rows); n = 96; X = [place(middle(th) + r[0], skin_(th) + more + r[1], th) for r in rows]; sh = Sheets(dots); th2 = np.r_[th, np.pi]; r_ = float(skin_(th).mean()); F, V = [], []; up = np.r_[0, np.cumsum(np.hypot(*np.diff(rows[:, :2], axis=0).T))]
    paint = lambda u, v: worn(middle(u / r_ - np.pi) + np.interp(v, up, rows[:, 2]), u / r_ - np.pi); o = sh.add(2 * np.pi * r_, up[-1], paint)
    for i in range(len(rows) - 1):
        for j in range(n): k = (j + 1) % n; p, u = [(i, j), (i, k), (i + 1, k), (i + 1, j)], [(j, i), (j + 1, i), (j + 1, i + 1), (j, i + 1)]; I = [y * n + x for y, x in p]; U = [np.array([(th2[x] + np.pi) * r_, up[y]]) + o for x, y in u]; F += [(I[0], I[1], I[2]), (I[0], I[2], I[3])]; V += [(U[0], U[1], U[2]), (U[0], U[2], U[3])]
    X = np.concatenate(X)
    if knot:
        a0, a1, t0, t1, high = knot; m, k = 13, 19; A_, T_ = np.meshgrid(np.linspace(a0, a1, k), np.linspace(t0, t1, m)); u, v = (A_ - a0) / (a1 - a0) * 2 - 1, (T_ - t0) / (t1 - t0) * 2 - 1; g = np.sqrt(1 - np.minimum(np.maximum(np.abs(u), np.abs(v)), 1) ** 2 * .999); s = np.maximum(np.abs(u), np.abs(v)) / np.maximum(np.hypot(u, v), 1e-9); u, v = u * s, v * s; A2, T2 = a0 + (u + 1) / 2 * (a1 - a0), t0 + (v + 1) / 2 * (t1 - t0); c = worn(T2.ravel(), A2.ravel()).mean(1).reshape(m, k); hgt = high * g ** .7 + .0012 * (c - c.mean()) / 60 * (g > .4); Y = place(T2.ravel(), (skin_(A2.ravel()) + more + hgt.ravel()), A2.ravel()); w_, h_ = (a1 - a0) * r_, t1 - t0; o = sh.add(w_, h_, lambda x, y: worn(t0 + y, a0 + x / r_)); n0 = len(X); X = np.r_[X, Y]; U = np.stack([(A2 - a0) * r_, T2 - t0], -1).reshape(-1, 2) + o
        for i in range(m - 1):
            for j in range(k - 1): I = [i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j]; F += [(n0 + I[0], n0 + I[1], n0 + I[2]), (n0 + I[0], n0 + I[2], n0 + I[3])]; V += [U[[I[0], I[1], I[2]]], U[[I[0], I[2], I[3]]]]
    F, V = np.array(F), np.array(V); T = X[F]; out = (np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]) * (T.mean(1) * [1, 0, 1])).sum(1); bad = np.median(out[:1]) < 0; F, V = (F[:, [0, 2, 1]], V[:, [0, 2, 1]]) if bad else (F, V); F = F[:, [0, 2, 1]] if np.linalg.det(R1) < 0 else F; V = V[:, [0, 2, 1]] if np.linalg.det(R1) < 0 else V; x = h1 + (X + c1) @ R1.T; W = man.W[man.one][(a > .5) & (np.abs(q_[:, 1] - middle(0)) < .012) & (np.linalg.norm(q_, axis=1) < .07)].mean(0)
    print('on her %s wrist: %.1f cm round, %d triangles' % ('left' if b > 0 else 'right', 200 * np.pi * (r_ + rows[:, 1].max()), len(F))); return dict(mesh(x, F, None, tag='stiff'), x=x, W=four(np.tile(W, (len(x), 1))), sv=V, img=sh.whole(), img_at=(0., 0., dots), stiff=True)
def band(*a): return on_wrist('_r', *a, lambda t: -.0145 - .005 * np.cos(t) + .001 * np.sin(t), [(-.0150, .0006, -.0115), (-.0155, .0022, -.0115), (-.0145, .0036, -.0110), (-.0080, .0040, -.0072), (0, .0041, 0), (.0080, .0040, .0072), (.0145, .0036, .0110), (.0155, .0022, .0115), (.0150, .0006, .0115)])
def bracelet(*a): return on_wrist('_l', *a, lambda t: -.0100 - .0065 * np.cos(t) + .0042 * np.sin(t), [(-.0027, .0002, -.0024), (-.0024, .0014, -.0022), (-.0012, .0024, -.0012), (0, .0027, 0), (.0012, .0024, .0012), (.0024, .0014, .0022), (.0027, .0002, .0024)], (np.radians(-41), np.radians(12), -.0265, -.0075, .0052))
def dress(w, piece, all_, old, man, M, Q, folk, pic, q, nq):
    a = man.W[man.one][:, man.arms].sum(1); out = {}; l = skin.pieces(len(q), man.Fw); shoes = l != np.argmax(np.bincount(l)); hair = (her_hair(q) | shoes)[man.Fw].any(1); folk.trunk, folk.all = Solid(q, man.Fw[(a[man.Fw].max(1) < .55) & ~hair]), Solid(q, man.Fw[~hair]); s, x = jeans(piece['shorts'], man, Q, folk, q, nq, a, shoes); top = x[:, 1].max(); gap = (x[x[:, 1] > .98][:, 1].min(), top); s, x, W, _ = turned_in(s, x, follow_jeans(man, Q, s, x), np.zeros(len(x)), deep=.008, below=9.); c = x[s['F']].mean(1); blue = lambda c: c[:, 2] - c[:, 0] > 9; g = (c[:, 1] > .98) & ((np.abs(c[:, 0]) > .03) | (s['tag'] == 'hem')); g[g] = [blue(pic.tri(z)).mean() < .7 for z in s['uv'][g]]; s = clean(dict(s, P=x), g, pic, blue); s, x, W = parted(s, x, W, man, q, nq, pic); out['shorts'] = dict(s, x=x, W=four(W), apart=True, shows=(.99, 1.13), bare=(214, 160, 138))      # (bare: the sliver between top and waistband wears the colour of her arms, as it did in her original, not the plain vest's)
   
    t, x, w_ = shirt(w, piece['shirt'], man, M, Q, folk, (x, s['F']), pic, q, nq); r = max(edges_of(t['F'], len(x)), key=lambda r: x[r, 1].mean()); p = x[r]; v = np.linalg.svd(p - p.mean(0))[2][2]
    W = follow_shirt(man, Q, t, x, w_, chest=w['chest']); low = near_share(man, Q, x, (a < .2) & ~shoes, 16, .03); low[:, man.arms] = 0; low /= low.sum(1, keepdims=True); f = ease((1.17 - x[:, 1]) / .09)[:, None] * (1 - w_[:, None]); W = W * (1 - f) + low * f; i = np.where((x[:, 1] > 1.34) & (np.abs(x[:, 0]) < .14))[0]; d, j = cKDTree(x).query(x[i], k=90); g = np.exp(-(d / .012) ** 2 / 2); g = g / g.sum(1, keepdims=True); f = (ease((x[i, 1] - 1.34) / .03) * ease((.14 - np.abs(x[i, 0])) / .02))[:, None]; W[i] = W[i] * (1 - f) + (W[j] * g[..., None]).sum(1) * f      # (no sudden step where her neck's skin meets her shoulders')
    t, x, W, w_ = lined(*turned_in(t, x, W, w_, below=9.)); out['shirt'] = dict(t, x=x, w=w_, W=four(W), collar=(p.mean(0), v * np.sign(v[1])), over=her_hair(q) | shoes, up=.014); out['band'], out['bracelet'] = (f(all_, old, pic, man, M, q, a) for f in (band, bracelet)); return out
