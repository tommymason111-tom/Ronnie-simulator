# A MAN'S LONG TROUSERS AND WHAT HE WEARS OVER THEM (whole.py calls dress() here: how='trousered' in his wears_<who>.py). First made for Lewis.
# The trousers: his original's are one coarse skin, a single web from the crotch half way to the knee, creased where the game bends them. They're made again as real ones are: a hip part from the crotch to the
# waist and two whole legs, every place on them where the original's outline is, wearing the original's picture place by place; only the insides of the thighs, which it never had, are new.
# The top: his own trunk's skin moved out to the original's top below the arms and laid on his shoulders above (as Chloe's: chloe.py), tucked into his waistband or hanging over it; sleeves set in (dress.py sleeve()).
from whole import *
from chloe import laid_flat, two_halves, wavy
from scipy.ndimage import gaussian_filter1d, gaussian_filter, median_filter
def lines(L, soft=3.):
    """[(degrees round from the front, + to his left, how high)] -> how high at any angle, its corners softened over so many degrees"""
    d = np.arange(-180, 180.); k = np.array(L, float); v = gaussian_filter1d(np.interp(d, k[:, 0], k[:, 1], period=360), soft, mode='wrap'); return lambda a: np.interp(np.degrees(a), d, v, period=360)
middling = lambda R, z: median_filter(np.pad(R, ((0, 0), (6, 6)), 'wrap'), z, mode='nearest')[:, 6:-6]      # (each number the middle one of those round it)
def slice_(P, F, y):
    """what a level cut through a surface looks like from above: its short lines, n x 2 x 2 (across, forward)"""
    s = P[:, 1] - y + 1e-9; f = F[(s[F].min(1) < 0) & (s[F].max(1) > 0)]; o = []
    for t in f:
        q = [P[a] + (P[b] - P[a]) * s[a] / (s[a] - s[b]) for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])) if s[a] * s[b] < 0]
        if len(q) == 2: o.append((q[0][[0, 2]], q[1][[0, 2]]))
    return np.array(o).reshape(-1, 2, 2)
def far(seg, c, d):
    """from c, how far out along each direction d the furthest of those lines is (nan: none)"""
    if not len(seg): return np.full(len(d), np.nan)
    a = seg[:, 0] - c; e = seg[:, 1] - seg[:, 0]; den = d[:, None, 0] * e[None, :, 1] - d[:, None, 1] * e[None, :, 0]; den = np.where(np.abs(den) < 1e-12, 1e-12, den); t = (a[None, :, 0] * e[None, :, 1] - a[None, :, 1] * e[None, :, 0]) / den; u = (a[None, :, 0] * d[:, None, 1] - a[None, :, 1] * d[:, None, 0]) / den; t = np.where((u >= -1e-4) & (u <= 1 + 1e-4) & (t > .01), t, -1).max(1); return np.where(t > 0, t, np.nan)
def patched(R):
    """holes in a table of distances (rows: heights, columns: round) filled from round about; then its small bumps off"""
    for r in R:
        g = np.isnan(r)
        if g.any() and not g.all(): i = np.arange(len(r)); r[g] = np.interp(i[g], i[~g], r[~g], period=len(r))
    return R
class Shelves:
    """dress.py's Sheets, its pieces side by side on shelves, so both garments' pictures find room in his own"""
    def __init__(s, dots, wide=1500): s.dots, s.wide, s.x, s.y, s.high, s.im = dots, wide, 0, 0, 0, []
    def add(s, w, h, paint):
        W, H = int(w * s.dots) + 16, int(h * s.dots) + 16; u, v = np.meshgrid(np.clip((np.arange(W) + .5 - 8) / s.dots, 0, w), np.clip((np.arange(H) + .5 - 8) / s.dots, 0, h))
        if s.x + W > s.wide: s.y += s.high; s.x = s.high = 0
        s.high = max(s.high, H)
        s.im.append([s.y, s.x, paint(u.ravel(), v.ravel()).reshape(H, W, 3)]); o = np.array([(s.x + 8) / s.dots, (s.y + 8) / s.dots]); s.x += W; return o
    def whole(s): o = np.full((s.y + s.high, max(x + i.shape[1] for _, x, i in s.im), 3), 200.); [o.__setitem__((slice(y, y + i.shape[0]), slice(x, x + i.shape[1])), i) for y, x, i in s.im]; return o.clip(0, 255).astype(np.uint8)
dirs = lambda a: np.stack([np.sin(a), np.cos(a)], 1)
def evenly(p, n):
    """n points evenly along a line of points"""
    l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; t = np.linspace(0, l[-1], n); return np.stack([np.interp(t, l, p[:, k]) for k in range(p.shape[1])], 1)
def legs_of(w, P, F, crotch):
    """each leg's outline, level by level, from its hem to the crotch: the original's, with an inside of its own where it had none -> {1, -1: (heights, middles, directions, distances, which are new)}"""
    web, o = w['web'], {}
    for b in (1, -1):
        T = P * [b, 1, 1]; ys = np.arange(w['hems'][b][0] - .012, crotch + .0041, .004); th = np.radians(np.arange(0, 360, 3.)); R, C, N = [], [], []; Fb = F[(T[F][:, :, 0] > -.10).all(1)]      # (directions: 0 the front, 90 the outside, 270 the inside)
        for y in ys:
            s = slice_(T, Fb, max(y, max(v[1] for v in w['hems'][b][1]) + .003)); s = s[s[:, :, 0].max(1) > 0]; gap = float(np.interp(y, *zip(*w['gap']))); new = y > web; lo, hi = (gap if new else max(s[:, :, 0].min(), 0)), s[:, :, 0].max(); mid = np.array([(lo + hi) / 2, (s[:, :, 1].min() + s[:, :, 1].max()) / 2]); C.append(mid); R.append((s, gap, new))
        C = gaussian_filter1d(np.array(C), 6, axis=0, mode='nearest'); d = dirs(th); T_ = []
        for (s, gap, new), c in zip(R, C):
            r = far(s, c, d); wall = np.where(d[:, 0] < -1e-6, (gap - c[0]) / np.minimum(d[:, 0], -1e-6), 9.); n = (r > wall) | np.isnan(r); r = np.where(n & (d[:, 0] < 0), wall, r) if new else r; N.append(n & new & (d[:, 0] < 0)); T_.append(r)
        T_ = patched(np.array(T_)); N = np.array(N); k = ease((ys - web + .06) / .06)[:, None] * ease((np.cos(th - np.radians(270)) - .35) / .3)[None]; S_ = gaussian_filter(np.pad(T_, ((9, 9), (0, 0)), 'edge'), (3, 5), mode=('nearest', 'wrap'))[9:-9]; T_ = middling(T_, (3, 3)); T_ = gaussian_filter(T_, (1., .8), mode=('nearest', 'wrap')); T_ = T_ * (1 - k) + S_ * k; o[b] = (ys, C, th, T_, N)
    return o
def made_again(w, s, crotch, m=34, k=11, step=.0145):
    """the trousers' points, in rows -> (hip part: rows x (2m) round from the front middle to his left, each leg: rows x (m + k) from the front of its inside, round its outside, to the back, and along the inside)"""
    P, F = s['P'], s['F']; top = lines(w['waist']); ys = np.arange(crotch - .012, max(v[1] for v in w['waist']) + .004, .004); th = np.linspace(0, 2 * np.pi, 145)[:-1]; R = np.array([far(slice_(P, F, y), np.zeros(2), dirs(th)) for y in ys])      # (above his waistline there's none of it: carried straight up)
    for j in range(len(th)): g = np.isnan(R[:, j]) | (ys > top(th[j]) - .003); R[:, j] = np.interp(ys, ys[~g], R[~g, j])
    R = gaussian_filter(middling(R, (1, 3)), (.7, .7), mode=('nearest', 'wrap')); R = np.c_[R, R[:, :1]]; T = np.r_[th, 2 * np.pi]
    def trunk(y, a): return grid_at(R[..., None], np.clip((y - ys[0]) / .004, 0, len(ys) - 1), (a % (2 * np.pi)) / (2 * np.pi) * 144)[:, 0]
    side = lambda y, b: (lambda a: np.stack([np.sin(a) * trunk(y + 0 * a, a), np.cos(a) * trunk(y + 0 * a, a)], 1))(np.linspace(0, np.pi, 91) * b)      # (one side at one height, front to back)
    belt = np.array(w.get('belt', (0, .008, .016, .024))); hip = []; deep = np.array([top(a) for a in th]); y1 = deep.min() - belt[-1]; rows = np.linspace(0, 1, int(np.ceil((y1 - crotch) / step)) + 1)
    for t in rows:      # (level at the crotch, along his waistband at the top)
        l, r = (evenly(side(crotch + t * (y1 - crotch), b), m + 1) for b in (1, -1)); p = np.r_[l, r[::-1][1:-1]]; a = np.arctan2(p[:, 0], p[:, 1]); y = crotch + t * (top(a) - belt[-1] - crotch); d = trunk(y, a); hip.append(np.stack([np.sin(a) * d, y, np.cos(a) * d], 1))
    for z in belt[::-1][1:]: y = top(a) - z; d = trunk(y, a); hip.append(np.stack([np.sin(a) * d, y, np.cos(a) * d], 1))
    hip = np.array(hip); L = legs_of(w, P, F, crotch); legs = {}; new = {}
    for b in (1, -1):
        yy, C, th_, D, N = L[b]; hem = lines(w['hems'][b][1], 7.); low = w['hems'][b][0]; n = int(np.ceil((crotch - low) / step)); o, fresh = [], []; D2 = np.c_[D, D[:, :1]]; N2 = np.c_[N, N[:, :1]] * 1.; z0 = hip[0][0], hip[0][m]
        for i in range(n + 1):
            y = crotch - (crotch - low) * i / n; j = np.clip((y - yy[0]) / .004, 0, len(yy) - 1); c = np.array([np.interp(j, np.arange(len(yy)), C[:, q]) for q in (0, 1)]); at = lambda a, y_=y: (lambda r: np.stack([c[0] + np.sin(a) * r, c[1] + np.cos(a) * r], 1))(grid_at(D2[..., None], np.clip((y_ - yy[0]) / .004, 0, len(yy) - 1) + 0 * a, (a % (2 * np.pi)) / (2 * np.pi) * 120)[:, 0])
            if i == 0: out = hip[0][:m + 1] if b > 0 else hip[0][np.r_[0, np.arange(2 * m - 1, m - 1, -1)]]; a0, a1 = (np.arctan2((q[0] * b - c[0]), q[2] - c[1]) for q in z0); a0, a1 = a0 % (2 * np.pi) - 2 * np.pi, a1 % (2 * np.pi); A0, A1 = a0, a1; z = np.linspace(0, 1, k + 2)[1:-1]; inn = z0[1] + (z0[0] - z0[1]) * z[:, None] - np.outer(.016 * np.sin(np.pi * z) ** .7, [0, 1, 0]); o.append(np.r_[out, inn]); fresh.append(np.r_[np.zeros(m + 1), np.ones(k)]); continue
            f = ease(i / 14); a0, a1 = A0 * (1 - f) + np.radians(-52) * f, A1 * (1 - f) + np.radians(232) * f; q = evenly(at(np.linspace(a0, a1, 120)), m + 1); r = evenly(at(np.linspace(a1, a0 + 2 * np.pi, 60)), k + 2)[1:-1]; q = np.r_[q, r]; a = np.arctan2(q[:, 0] - c[0], q[:, 1] - c[1]); y_ = y + (hem(a * b) - low) * ease((i / n - .55) / .45); q = at(a, y_) if i > .5 * n else q; dip = .016 * (1 - ease(i / 7)) * np.r_[np.zeros(m + 1), np.sin(np.pi * np.linspace(0, 1, k + 2)[1:-1]) ** .7]
            o.append(np.stack([q[:, 0] * b, y_ + 0 * a - dip, q[:, 1]], 1)); fresh.append(grid_at(N2[..., None], np.clip((y - yy[0]) / .004, 0, len(yy) - 1) + 0 * a, (a % (2 * np.pi)) / (2 * np.pi) * 120)[:, 0])
        legs[b], new[b] = np.array(o), np.array(fresh)
    return hip, legs, new
def sewn_up(hip, legs, m, k):
    """rows of points -> one piece: (points, triangles, each triangle's three places as (part, row, column), and where each row's points are in it)"""
    n, q = len(hip), 2 * m; P = [hip.reshape(-1, 3)]; at = {'hip': np.arange(n * q).reshape(n, q)}; N = n * q; seam = np.arange(N, N + k); P.append((legs[1][0][m + 1:] + legs[-1][0][m + 1:]) / 2); N += k
    for b in (1, -1): r = len(legs[b]) - 1; out = at['hip'][0][:m + 1] if b > 0 else at['hip'][0][np.r_[0, np.arange(q - 1, m - 1, -1)]]; at[b] = np.r_[[np.r_[out, seam]], np.arange(N, N + r * (m + 1 + k)).reshape(r, -1)]; P.append(legs[b][1:].reshape(-1, 3)); N += r * (m + 1 + k)
    F, V = [], []
    for name, up in (('hip', 1), (1, -1), (-1, 1)):
        g = at[name]; c = g.shape[1]; i, j = np.meshgrid(np.arange(len(g) - 1), np.arange(c), indexing='ij'); i, j = i.ravel(), j.ravel(); j2 = (j + 1) % c; a = [(i, j), (i, j2), (i + 1, j2), (i + 1, j)]; e = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]; T = ((0, 1, 2), (0, 2, 3)) if up > 0 else ((0, 2, 1), (0, 3, 2))
        for t in T: F.append(np.stack([g[a[z][0], a[z][1]] for z in t], 1)); V += [[(name, e[z][0][r], e[z][1][r]) for z in t] for r in range(len(i))]
    return np.concatenate(P), np.concatenate(F), V, at
def trousers(w, all_, man, Q, folk, pic, q, nq):
    P, M_ = all_['P'], all_['made']; F = all_['F']; top = lines(w['waist']); a = man.W[man.one][:, man.arms].sum(1); ang = np.arctan2(M_[:, 0], M_[:, 2]); near = np.abs(M_[:, 0]) < .32; f = np.where(near, top(ang) - M_[:, 1], -1.)
    for b in (1, -1): c = w['hem_mid']; k = (M_[:, 0] * b > 0) & (M_[:, 1] < .2); f = np.where(k, M_[:, 1] - lines(w['hems'][b][1], 7.)(np.arctan2(M_[:, 0] - c[0] * b, M_[:, 2] - c[1])) - .0015, f)
    s, f = split(dict(all_, W=None), f, .15); s = take(s, f[s['F']].sum(1) > 1e-9); l = skin.pieces(len(s['P']), s['F'])[s['F'][:, 0]]; s = take(s, l == np.argmax(np.bincount(l)))
    m, k = 34, 11; hip, legs, new = made_again(w, s, w['crotch'], m, k); X, T, V, at = sewn_up(hip, legs, m, k); print('trousers: %d triangles; made of rows %d (hips) and %d, %d (legs)' % (len(T), len(hip), len(legs[1]), len(legs[-1])))
    # what it wears: the original's picture, place by place; the insides of the thighs: plain cloth of the same leg
    sh = Shelves(w.get('dots', 1150.), 1700); full = dict(P=s['P'], F=s['F'], uv=s['uv']); al = np.arange(len(s['F'])); bad = ~w['cloth'](pic.of(full)); al = al[~bad]; pl = {}
    for name, G, fresh in ((1, legs[1], new[1]), (-1, legs[-1], new[-1]), ('hip', hip, None)):
        G2 = np.concatenate([G, G[:, :1]], 1); r = len(G) // 2 if name != 'hip' else len(G) // 2; u_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G2, axis=1), axis=2).mean(0))]; v_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G2, axis=0), axis=2).mean(1))]
        def paint(u, v):
            i, j = np.interp(v, v_, np.arange(len(v_))), np.interp(u, u_, np.arange(len(u_))); c = colours(pic, full, al, grid_at(G2, i, j))
            if fresh is None: return c
            Z = np.c_[fresh, fresh[:, :1]]; Z = gaussian_filter(np.maximum(Z, w.get('dull', lambda i, j: 0 * i)(*np.meshgrid(np.arange(Z.shape[0]) / (Z.shape[0] - 1), np.arange(Z.shape[1]), indexing='ij'))), (1.5, 1.)); z = np.clip(grid_at(Z[..., None], i, j) * 1.6, 0, 1); i2 = np.clip(i, 0, len(v_) - 1); on = np.where(z[:, 0] > .003)[0]
            if not len(on): return c
            j_ = np.where(j > m + (k + 1) / 2, m + k + 1 - j, j); src = w.get('plain', (3., 7.)); d = np.where(j[on] > m + (k + 1) / 2, m + k + 1 - j[on], j[on] - m); lo, hi = src; back = m - (lo + d * (hi - lo) / ((k + 1) / 2)); front = lo + d * (hi - lo) / ((k + 1) / 2); jj = np.where(j[on] > m + (k + 1) / 2, front, back); c2 = colours(pic, full, al, grid_at(G2, i2[on], jj))      # (folded back over each edge of it: the cloth beside it, so it runs on without a line)
            half = np.where(j[on] > m + (k + 1) / 2, j[on], j[on]); c[on] = c[on] * (1 - z[on]) + c2 * z[on]; return c
        pl[name] = (u_, v_, sh.add(u_[-1], v_[-1], paint))
    sv = np.array([[pl[p[0]][2] + [pl[p[0]][0][p[2]], pl[p[0]][1][p[1]]] for p in t] for t in V])
    # clear of him, even
    one = np.ones(len(X), bool); x = eased_out(X, T, [(folk.trunk, one, .0045)]); b_ = (a < .3) & (q[:, 1] > w['hems'][1][0] + .02); x = cleared(x, T, q[b_], nq[b_]); d = np.linalg.norm(x - X, axis=1); print('   moved to clear him by at most %.0f mm, half of it by under %.1f' % (1000 * d.max(), 1000 * np.median(d)))
    s = dict(mesh(x, T, None, tag='shorts'), W=None, sv=sv); W = follow_trousers(man, Q, T, x, w); s, x, W, _ = turned_in(s, x, W, np.zeros(len(x)), deep=.012, below=.3)
    return dict(s, img=sh.whole(), img_at=(0., 0., sh.dots)), x, W
def follow_trousers(man, Q, F, x, w):
    """as his skin does, shins and all (his feet don't take the hems with them); the waistband all round as his hips and belly go, by height"""
    a = man.W[man.one][:, man.arms].sum(1); W = near_share(man, Q, x, a < .2, 24, .04); A = around(F, len(x)); W[:, man.arms] = 0
    for sd in ('_l', '_r'): ft = [man.at[n + sd] for n in ('foot', 'toe')]; W[:, man.at['shin' + sd]] += W[:, ft].sum(1); W[:, ft] = 0
    W /= W.sum(1, keepdims=True)
    for _ in range(40): W = W + .5 * (A @ W - W)
    u = ease((x[:, 1] - w['belt_from']) / .07)[:, None]; return W * (1 - u) + height_share(man, x[:, 1]) * u
# ---------------------------------------------------------------- the top
def outline(P, F, ys, cz):
    """how far out from the upright line through the middle of him a surface is, at each height and angle, its small folds off"""
    th = np.linspace(-np.pi, np.pi, 97)[:-1]; R = np.array([far(slice_(P, F, y), np.array([0, cz]), dirs(th)) for y in ys])
    for j in range(96): g = ~np.isnan(R[:, j]); R[:, j] = np.interp(ys, ys[g], R[g, j])
    R = gaussian_filter(middling(np.pad(R, ((4, 4), (0, 0)), 'edge'), (3, 3)), 1.2, mode=('nearest', 'wrap'))[4:-4]; R = np.c_[R, R[:, :1]]; dy = ys[1] - ys[0]; return lambda p: grid_at(R[..., None], np.clip((p[:, 1] - ys[0]) / dy, 0, len(ys) - 1), (np.arctan2(p[:, 0], p[:, 2] - cz) + np.pi) / (2 * np.pi) * 96)[:, 0]
def shell(w, t, folk, a, q, F, sy, low):
    """the top's body: (the piece, how it hangs, its armholes, its collar): his skin moved out, from `low` as far as his arms and up to the original's neck edge"""
    mid = V3(0, 0, w['neck_mid']); ang = lambda p: np.arctan2(p[:, 0], p[:, 2] - mid[2]); top = lambda a_: lines(w['neck'], 16.)(a_); g = ease((q[:, 1] - sy + .01) / .03) * ease((sy + .16 - q[:, 1]) / .03) * ease((.14 - np.abs(q[:, 0])) / .03) * (a < .5); A = around(F, len(q)); b = q.copy(); cz = w.get('mid', .015)
    for _ in range(30): b = b + .5 * g[:, None] * (A @ b - b)      # (his neck's own creases aren't the shirt's)
    under = Solid(b, F[a[F].max(1) < .55]); f = np.minimum(np.minimum(.5 - a, (q[:, 1] - low + .01) * 8), np.where((np.abs(q[:, 0]) < .14) & (q[:, 1] > sy - .02), (top(ang(q)) - q[:, 1]) * 8, np.where(q[:, 1] > sy + .12, -1, 1))); k, g = split(dict(mesh(b, F), W=None), f, .3); k = take(k, g[k['F']].sum(1) > 1e-9); l = skin.pieces(len(k['P']), k['F'])[k['F'][:, 0]]; k = take(k, l == np.argmax(np.bincount(l))); b = k['P']; n = len(b); F = k['F']; A = around(F, n)
    R = edges_of(F, n); collar = max(R, key=lambda r: b[r, 1].mean()); arms = [r for r in R if np.abs(b[r, 0].mean()) > .1]; old = Solid(t['P'], t['F'], k=4); D = skin.normals(b, F); far_ = outline(t['made'], t['F'][(np.abs(t['made'][t['F']][:, :, 0]) < w['armhole'][0] - .005).all(1)], np.arange(low, sy + .001, .01), cz); far0 = far_; la = w.get('sides', (0., 1.18, 1.36)); far_ = lambda p: far0(p) + la[0] * ease((p[:, 1] - la[1]) / (la[2] - la[1])) * np.abs(np.sin(np.arctan2(p[:, 0], p[:, 2] - cz))); off = w.get('collar_off', .0055)      # (sides: a broad man's back: his top that much wider under the arms than the original's, from nothing at the one height to all of it at the other)
    for _ in range(30): D = unit(D + A @ D)
    x = b + D * .008; h, m, _ = folk.trunk.near(x[collar]); y = x[collar] + unit(m * [1, 0, 1]) * (off - h)[:, None]
    for _ in range(12): y = .5 * y + .25 * (np.roll(y, 1, 0) + np.roll(y, -1, 0)); h, m, _ = folk.trunk.near(y); y += unit(m * [1, 0, 1]) * np.clip(off - h, -.003, .01)[:, None]
    y[:, 1] = top(ang(y)); p1 = 1 - ease((b[:, 1] - sy + .15 - .08 * ease((b[:, 2] - .02) / .05)) / .07); p2 = ease((b[:, 1] - sy + .11) / .06) * (1 - ease((np.abs(b[:, 0]) - .03) / .06)); hem = min(R, key=lambda r: b[r, 1].mean()); tuck = w.get('tuck')
    for i in range(160):
        x = x + .5 * (A @ x - x); v = x - [0, 0, cz]; v[:, 1] = 0; r = np.linalg.norm(v, axis=1); v = v / r[:, None]; n_ = skin.normals(x, F); c = np.maximum((n_ * v).sum(1), 0); to = far_(x) if tuck is None else np.where(x[:, 1] < tuck[0](np.arctan2(x[:, 0], x[:, 2])) + .001, np.minimum(tuck[1](x), far_(x)), far_(x)); x = x + n_ * (np.clip((to - r) * c, -.02, .02) * .5 * p1)[:, None]      # (in or out only, so its points stay spread)
        if i % 2: h, m, d = old.near(x); x = x - m * (np.clip(h, -.02, .02) * .6 * p2 * (d < .035))[:, None]
        h, m, d = under.near(x); x = x + m * np.clip(.0070 - h, 0, .02)[:, None]; x[collar] = y
        for r in arms: z = x[r]; z = .4 * z + .3 * (np.roll(z, 1, 0) + np.roll(z, -1, 0)); h, m, _ = folk.all.near(z); x[r] = z + m * np.clip(.008 - h, -.002, .01)[:, None]
    g = ease((x[:, 1] - sy + .06) / .05)[:, None]
    for i in range(60): x = x + .5 * g * (A @ x - x); h, m, d = under.near(x); x = x + m * np.clip(.0070 - h, 0, .02)[:, None]; x[collar] = y; [x.__setitem__(r, .4 * x[r] + .3 * (np.roll(x[r], 1, 0) + np.roll(x[r], -1, 0))) for r in arms]      # (drawn tight over the hollow of his neck)
    return k, x, arms, collar, far_
def top_of(w, t, man, M, Q, folk, pants, pic, q, nq):
    a = man.W[man.one][:, man.arms].sum(1); sy = M[man.at['upperarm_l'], 1, 3]; line = lines(w['waist']); xp, Fp = pants; tr = outline(xp, Fp[(xp[Fp][:, :, 1] > w['crotch']).all(1)], np.arange(w['crotch'] + .06, max(v[1] for v in w['waist']) - .001, .006), .0); low = min(v[1] for v in w['waist']) - .035; cz = w.get('mid', .015)
    def inside(x): u = np.arctan2(x[:, 0], x[:, 2]); r = tr(np.c_[x[:, 0], np.minimum(x[:, 1], line(u) - .004), x[:, 2]]) - .0045; p = np.stack([np.sin(u) * r, np.cos(u) * r - cz], 1); return np.linalg.norm(p, axis=1)      # (just inside his waistband, measured from the top's own middle)
    k, x, arms, collar, far_ = shell(dict(w, tuck=(line, inside)), t, folk, a, q, man.Fw, sy, low); F = k['F']; off = cKDTree(x[collar]).query(x)[0] > .022; body = (q[:, 1] > low) & (a < .5) & (cKDTree(x[collar]).query(q)[0] > .03); x = eased_out(x, F, [(folk.trunk, off, .006)], soft=14); x = cleared(x, F, q[body], nq[body]); c = x[collar]; x = calmed(x, F, 6); A = around(F, len(x)); g = (1 - ease((cKDTree(c).query(x)[0] - .05) / .03))[:, None]
    for i in range(40): x = x + .5 * g * (A @ x - x); x[collar] = c      # (where his neck meets his shoulders)
    x = eased_out(x, F, [(folk.trunk, off, .004)], 6, 14); x[collar] = c; lo = (x[:, 1] < sy - .16) & (x[:, 1] > line(np.arctan2(x[:, 0], x[:, 2])) + .01); r = np.hypot(x[lo, 0], x[lo, 2] - cz) - far_(x[lo]); print('top: %d triangles; below his arms %.0f to %.0f mm outside the original\'s, half of it within %.1f' % (len(F), *(1000 * np.percentile(r, (2, 98))), 1000 * np.median(np.abs(r))))
    # its picture
    sh = Shelves(w.get('top_dots', 1150.), 1560); N = skin.normals(x, F); nz = N[F].sum(1)[:, 2]; front = two_halves(F, np.where(np.abs(nz) < .6, x[F].mean(1)[:, 2] > -.03, nz > 0)); St = np.zeros((len(F), 3, 2)); was = dict(P=t['P'], F=t['F'], uv=t['uv']); from finish import nearest; T = t['P'][t['F']]; over = (T[:, :, 1] - line(np.arctan2(T[:, :, 0], T[:, :, 2]))).min(1) > .004; good = np.where([o and w['top_cloth'](pic.tri(z)).mean() > .985 for z, o in zip(t['uv'], over)])[0]; worn = lambda p: colours(pic, was, good, p); fold = lambda p: np.maximum(ease((p[:, 1] - sy + .09) / .06), ease((np.abs(p[:, 0]) - .12) / .03) * ease((p[:, 1] - sy + .14) / .05))
    for on in (front, ~front):
        f = F[on]; flat = laid_flat(x, f); W_, H_ = flat[f].max((0, 1))
        def paint(u, v): f_, b, _, _ = nearest(np.c_[flat, 0 * flat[:, 0]], f, np.c_[u, v, 0 * u]); p = (x[f[f_]] * b[..., None]).sum(1); return ironed(worn, p, fold(p), .06)
        St[on] = flat[f] + sh.add(W_, H_, paint); sh.im[-1][2] = median_filter(sh.im[-1][2], (3, 3, 1))
    Pm = t['made']; cuffs = {b: np.array([v[0] for v in w['cuffs'][b]]) for b in (1, -1)}; x, w_, Fo, Sl, lining = with_sleeves(w, x, np.zeros(len(x)), [r for r in edges_of(F, len(x)) if np.abs(x[r, 0].mean()) > .1], dict(P=Pm, F=t['F'][good], uv=t['uv'][good]), cuffs, man, M, folk, pic, sh); r_ = np.concatenate([r for r in edges_of(F, len(x)) if np.abs(x[r, 0].mean()) > .1]); FA = np.r_[F, np.array(Fo)]; A_ = around(FA, len(x)); d_ = cKDTree(x[r_]).query(x)[0]; g = ((1 - ease((d_ - .018) / .022)) * ease((x[:, 1] - sy + .10) / .06))[:, None]
    for i in range(w.get('seam_soft', 14)): x = x + .5 * g * (A_ @ x - x); hh, m, _ = folk.all.near(x); x = x + g * m * np.clip(.0060 - hh, 0, .01)[:, None]      # (no corner where sleeve meets shoulder)
    h = mesh(x, np.r_[F, np.array(Fo)], None, tag='sleeve')
    dark = sh.add(.01, .01, lambda a, b: np.tile([w.get('dark', DARK)], (len(a), 1))) + .005
    s = dict(h, W=None, sv=np.r_[St, np.array(Sl)], img=sh.whole(), img_at=(0., 0., sh.dots), lining=lining, lining_in=.9, dark=dark); W = follow_shirt(man, Q, s, x, w_, lap=0, chest=sy - .125); r = max(edges_of(s['F'], len(x)), key=lambda r: x[r, 1].mean()); p = x[r]; v = np.linalg.svd(p - p.mean(0))[2][2]; nb = len(np.unique(F)); f = ease((x[:, 1] - sy) / .03) * ease((.15 - np.abs(x[:, 0])) / .02); i = np.where(f > 0)[0]; d, j = cKDTree(x).query(x[i], k=90); g = np.exp(-(d / .012) ** 2 / 2); g = g / g.sum(1, keepdims=True); W[i] = W[i] * (1 - f[i, None]) + (W[j] * g[..., None]).sum(1) * f[i, None]
    s, x, W, w_ = lined(*turned_in(s, x, W, w_, below=9.)); u = line(np.arctan2(x[:, 0], x[:, 2])); return dict(s, x=x, w=w_, W=four(W), collar=(p.mean(0), v * np.sign(v[1])), tucked=np.where((x[:, 1] < u - .004) & (w_ < .01))[0])
def dial(sd, strap, all_, old, pic, man, M, look, w_, h_, high, t0, a0, turn=0., dots=4000., up=0., p=4.5):
    """a watch's face, on its strap (chloe.py on_wrist()): a flat plate w_ round the wrist by h_ along it, rounded at the corners, `high` off the strap. a0, t0: the angle round his wrist and how far along it the face's middle is; look: (angles from, to; along from, to) of the original's picture it wears; up: how much further up the arm all of it is; p: 2 a round face, more a squarer one"""
    from chloe import wrist; up = V3(0, up, 0)
    b = 1 if sd == '_l' else -1; h0, R0 = wrist(*(old[k + sd] for k in ('forearm', 'hand', 'index_01', 'little_01')), b); L = (all_['made'] - h0) @ R0 + up; fo = all_['F']; tr = np.where((L[fo][:, :, 1].max(1) > -.05) & (L[fo][:, :, 1].min(1) < .04) & (np.hypot(L[fo][:, :, 0], L[fo][:, :, 2]).max(1) < .09))[0]; c = section(L, fo[tr], V3(0, -.03, 0), V3(0, 1, 0)); c = (c.min(0) + c.max(0)) / 2 * [1, 0, 1]
    at = {n: M[i, :, 3] for n, i in man.at.items()}; h1, R1 = wrist(*(at[k + sd] for k in ('forearm', 'hand', 'index_01', 'little_01')), b); z = (strap['x'] - h1) @ R1 + up; m = z.mean(0) * [1, 0, 1]; a0 = np.radians(a0); out, e, side = V3(np.sin(a0), 0, np.cos(a0)), V3(0, 1, 0), V3(np.cos(a0), 0, -np.sin(a0)); r = ((z - m) @ out).max(); g = np.radians(turn); u, v = side * np.cos(g) + e * np.sin(g), e * np.cos(g) - side * np.sin(g)
    n = 40; th = np.linspace(0, 2 * np.pi, n + 1)[:-1]; q = np.stack([np.sign(np.cos(th)) * np.abs(np.cos(th)) ** (2 / p), np.sign(np.sin(th)) * np.abs(np.sin(th)) ** (2 / p)], 1) / 2 * [w_, h_]; R = [(1., -.012), (1., high - .0022), (.965, high - .0006), (.90, high), (.86, high - .0006), (.80, high - .0006), (.45, high - .0003), (.12, high - .0002)]      # (its section: up its side, over the rim, down to the glass)
    X = np.concatenate([m + out * (r + d) + (q * k) @ np.stack([u, v]) + e * t0 for k, d in R]); w0, w1, l0, l1 = look; sh = Sheets(dots)
    def paint(x, y): A, T = np.radians(w0 + (w1 - w0) * x / w_), l0 + (l1 - l0) * y / h_; f = rays(L, fo[tr], np.linspace(-np.pi, np.pi, 91)[:-1], np.repeat(np.linspace(-.04, .035, 26)[:, None], 90, 1), c); f = np.where(np.isnan(f), np.nanmedian(f), f); f = np.c_[f, f[:, :1]]; r_ = grid_at(f[..., None], (T + .04) / .003, (A + np.pi) / (2 * np.pi) * 90)[:, 0]; k = (np.abs(2 * x / w_ - 1) ** p + np.abs(2 * y / h_ - 1) ** p) ** (1 / p); return colours(pic, dict(P=L, F=fo, uv=all_['uv']), tr, c + np.stack([r_ * np.sin(A), T, r_ * np.cos(A)], 1)) * (1 - .72 * np.exp(-((k - .84) / .035) ** 2))[:, None]      # (the dark line round the glass)
    o = sh.add(w_, h_, paint); sh.im[0] = (sh.im[0][0], median_filter(sh.im[0][1], (3, 3, 1))); F, V = [], []; uv = np.concatenate([q * k + [w_ / 2, h_ / 2] for k, _ in R]) + o
    for i in range(len(R) - 1):
        for j in range(n): k = (j + 1) % n; F += [(i * n + j, i * n + k, (i + 1) * n + k), (i * n + j, (i + 1) * n + k, (i + 1) * n + j)]
    F += [((len(R) - 1) * n, (len(R) - 1) * n + j, (len(R) - 1) * n + j + 1) for j in range(1, n - 1)]; F = np.array(F); T = X[F]; bad = np.median((np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])[-20:] @ out)) < 0; x = h1 + (X - up) @ R1.T; F = F[:, [0, 2, 1]] if bad != (np.linalg.det(R1) < 0) else F; return dict(mesh(x, F, None, tag='stiff'), x=x, W=np.tile(strap['W'][0], (len(x), 1)), sv=uv[F], img=sh.whole(), img_at=(0., 0., dots), stiff=True)
def together(out, names):
    """their garments' pictures as one of its own beside his (finish.py: cuts), each garment knowing where its part of it is"""
    I = [out[n]['img'] for n in names]; big = np.full((max(i.shape[0] for i in I), sum(i.shape[1] for i in I), 3), 60, np.uint8); x = 0
    for n, i in zip(names, I): big[:i.shape[0], x:x + i.shape[1]] = i; d = out[n]['img_at'][2]; out[n].update(img_at=(x / d, 0., d), cuts=[1]); x += i.shape[1]
    for n in names: out[n]['img'] = big
def dress(w, piece, all_, old, man, M, Q, folk, pic, q, nq):
    s, x, W = trousers(w, all_, man, Q, folk, pic, q, nq); out = {'shorts': dict(s, x=x, W=four(W))}; out['shirt'] = top_of(w, piece['shirt'], man, M, Q, folk, (x, s['F']), pic, q, nq); together(out, ('shorts', 'shirt')); [out.update({n: f(dict(all_, made=all_['made'] + w['here']), old, pic, man, M, q, man.W[man.one][:, man.arms].sum(1))}) for n, f in w.get('more', {}).items()]; [out.update({n: f(out, dict(all_, made=all_['made'] + w['here']), old, pic, man, M)}) for n, f in w.get('then', {}).items()]; return out
