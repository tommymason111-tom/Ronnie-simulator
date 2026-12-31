# LONG SLEEVES AND LONG TROUSERS, FOR ANYBODY (whole.py calls dress() here when a person's wears_<who>.py says how='longs'): Ian, Aidan, Ben, Joe.
# The original is one skin, clothes and all, held arms straight out; the game brings its arms down and the shoulders bunch up. So, off the original as it was MADE:
#   the top    its own cloth, untouched, as far as the armholes, with the shoulders let down onto his own; a sleeve set in at each armhole: the original's own sleeve, its folds, size and picture
#              read all round the arm and every few millimetres along it, hung down his arm, bent at his elbow, its cuff drawn in to his wrist
#   trousers   read the same way round each leg, off the original as it stands, into two closed legs with an inside each (the original is one web there) and a seat that goes on up under the top
# What nobody could see on the original (the insides of the thighs, the seat under the top) wears the same cloth from round the other side, in the shade of what's beside it.
from whole import *
from chloe import follow_jeans, wavy
from scipy.ndimage import gaussian_filter, gaussian_filter1d, median_filter, minimum_filter1d
TAU = 2 * np.pi; DOTS = 1150.
def lerp(a, b, t): return a + (b - a) * t
def ring(m): return np.concatenate([m, m[:, :1]], 1)      # (a grid that goes all the way round: its first column again at the end)
def mended(R):
    """gaps in what was read filled from either side, all the way round"""
    R = R.copy()
    for r in R:
        g = np.where(~np.isnan(r))[0]
        if len(g) and len(g) < len(r): n = len(r); r[:] = np.interp(np.arange(n), np.r_[g - n, g, g + n], np.r_[r[g], r[g], r[g]])
    k = np.isnan(R).all(1)
    if k.any(): g = np.where(~k)[0]; R[k] = R[g[np.abs(np.where(k)[0][:, None] - g).argmin(1)]]
    return R
def evenly(R): return median_filter(np.pad(np.pad(R, ((0, 0), (2, 2)), 'wrap'), ((2, 2), (0, 0)), 'edge'), 3)[2:-2, 2:-2]      # (single wrong readings out)
def look_up(R, i, a):
    """R (row, angle: from -pi, all the way round) at row i, angle a"""
    n = R.shape[1]; j = (np.asarray(a) + np.pi) / TAU * n % n; return grid_at(ring(R)[..., None], i, j)[:, 0]
# ---------------------------------------------------------------- where the top ends and the trousers start
def hem_line(P, F, y0, y1, z0, fixed=None):
    """how low the top hangs, all the way round: where, going down, the cloth steps in. -> a function of the angle (0 in front, + to his left)"""
    if fixed is not None: t = np.radians([d for d, _ in fixed]); v = [h for _, h in fixed]; q = np.r_[t - TAU, t, t + TAU]; from scipy.interpolate import PchipInterpolator as Pc; f = Pc(q, v * 3); return lambda a: f((np.asarray(a) + np.pi) % TAU - np.pi)
    ys = np.arange(y0, y1, .004); th = np.linspace(-np.pi, np.pi, 73)[:-1]; R = mended(rays(P, F, th, np.repeat(ys[:, None], 72, 1), V3(0, 0, z0))); R = gaussian_filter1d(R, 1.2, axis=0); D = np.diff(R, axis=0); i = D.argmax(0); y = (ys[:-1] + ys[1:])[i] / 2; w = np.clip(D.max(0) / .004, 0, 2)
    for _ in range(8): f = wavy(th, y, 4, w); w = np.clip(D.max(0) / .004, 0, 2) / (1 + ((f(th) - y) / .008) ** 2)
    print('the top\'s hem, every 45 degrees from behind:', f(th[::9]).round(3).tolist(), 'steps in by, mm:', (1000 * D.max(0)[::9]).round(1).tolist()); return f
# ---------------------------------------------------------------- the picture of a grid of cloth
def painted_grid(sh, S, SM, bad, SM2, look, soft=.045, shade=None):
    """a grid's picture laid on the sheets sh. S: where its points are (rows x around); SM: where on the original each of them is seen; bad (0 to 1): seen there it's something else, so it wears SM2 instead, in the shade of what's round it; shade: how much lighter each point is made. -> each point's place in the sheets"""
    r, n = S.shape[:2]; u = np.r_[0, np.cumsum(np.median(np.linalg.norm(np.diff(ring(S), axis=1), axis=2), 0))]; v = np.r_[0, np.cumsum(np.median(np.linalg.norm(np.diff(S, axis=0), axis=2), 1))]; A, B, G = ring(SM), ring(SM2), ring(bad)
    def paint(x, y):
        j, i = np.interp(x, u, np.arange(n + 1)), np.interp(y, v, np.arange(r)); g = grid_at(G[..., None], i, j)[:, 0]; H = len(np.unique(y)); c0 = look(grid_at(A, i, j)) * (1. if shade is None else grid_at(ring(shade), i, j)); on = g > .01
        if not on.any(): return c0
        c1 = c0.copy(); c1[:] = look(grid_at(B, i, j)); shape = (-1, len(np.unique(x))) if False else None; W_ = int(u[-1] * sh.dots) + 16; q = lambda c: c.reshape(-1, W_, c.shape[-1]); k = soft * sh.dots; ok = q((g < .02).astype(float)[:, None]); wd = ('nearest', 'wrap', 'nearest'); s = (k, k, 0); L0 = np.zeros(q(c0).shape); wt = np.zeros(ok.shape)
        for f in (1., 3.): a, b = gaussian_filter(q(c0) * ok, (k * f, k * f, 0), mode=wd), gaussian_filter(ok, (k * f, k * f, 0), mode=wd); t = 1. if f == 1. else .02; L0 += a * t; wt += b * t
        L1 = gaussian_filter(q(c1), s, mode=wd); fill = np.clip(q(c1) * L0 / np.maximum(wt, 1e-6) / np.maximum(L1, 4.), 0, 255); g = ease(g)[:, None]; return c0 * (1 - g) + fill.reshape(-1, 3) * g
    o = sh.add(u[-1], v[-1], paint); return np.stack(np.broadcast_arrays(u[None, :], v[:, None]), -1) + o
def dots_of(pic, q, n=26):
    """the picture's colours all over a triangle, its edges too"""
    i, j = np.meshgrid(np.arange(n + 1), np.arange(n + 1)); k = i + j <= n; r = np.stack([i[k], j[k]], 1) / n; p = q[0] + r @ np.stack([q[1] - q[0], q[2] - q[0]]); h, w, _ = pic.a.shape; return pic.a[np.clip((p[:, 1] * h).astype(int), 0, h - 1), np.clip((p[:, 0] * w).astype(int), 0, w - 1)].astype(float)
def quads(ix, uv, F, V, flip=False):
    """two triangles for each square of a grid: ix its points' numbers, uv their places in the picture (both with the first column again at the end where it goes round)"""
    for i in range(ix.shape[0] - 1):
        for j in range(ix.shape[1] - 1):
            a, b, c, d = (i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)
            for t in ((a, b, c), (a, c, d)): t = t[::-1] if flip else t; F.append([ix[k] for k in t]); V.append([uv[k] for k in t])
def pd_down(R):
    """each gap filled from below it, and where there's nothing below from above"""
    R = R.copy()
    for i in range(1, len(R)): k = np.isnan(R[i]); R[i, k] = R[i - 1, k]
    for i in range(len(R) - 2, -1, -1): k = np.isnan(R[i]); R[i, k] = R[i + 1, k]
    return R
def knees(R, me, th, ys, y0, much):
    """no ledge under a knee: the originals stand with theirs bent, their cloth full over it and falling in at once below; here it comes in over a hand's breadth or two, wrinkles kept (the owner's side, 31 December 2026). knee=(how high it is, how much of it)"""
    d = np.stack([np.sin(th), np.cos(th)], 1); p = me[:, None] + R[..., None] * d; low = lambda s: gaussian_filter1d(p, s, axis=0, mode='nearest'); t = ys - y0; w = ease((t + .27) / .10) * ease((.17 - t) / .10); return R + much * w[:, None] * (.7 + .3 * np.cos(th)) * ((low(11) - low(1.5)) * d).sum(2)
# ---------------------------------------------------------------- the trousers (fresh: below here the picture is the cloth just above, for a hem that has his shoe's tongue and black creases painted in)
def stepped(t, T, yc, low):
    """shorts over leggings (legs' `step`: the height of the shorts' hem): two rows set close together there, so the hem is an edge and not a slope"""
    if 'step' not in T: return t
    t = t.copy(); a, b = ((yc - (T['step'] + d)) / (yc - low) for d in (.004, -.004)); i = int(np.clip(np.argmin(np.abs(t - (a + b) / 2)), 2, len(t) - 3)); i -= t[i] > (a + b) / 2; t[i], t[i + 1] = a, b; return t
def legs(w, P, F, hem, folk, pic, uv, sh, cols=(46, 16), rows=54, seat=14):
    """P, F: the original as it stands (its middle at 0), all but its head; hem: where the top ends. -> the trousers, where they hang, and which columns are inside"""
    T = w['legs']; yc, top = T['crotch'], T['top']; no, ni = cols; Pn, Fo, sv = [], [], []; n0 = 0; ys = np.arange(.03, top + .03, .005); out = {}; z0 = .0; tag = []; mids = {}
    for b in (1, -1):
        Q = P * [b, 1, 1]; own = F[(Q[F][:, :, 0].max(1) > 0) & (Q[F][:, :, 1].min(1) < top + .06) & (np.abs(Q[F][:, :, 0]).max(1) < .30)]; bt = np.r_[[T['hems'][k] for k in ('out', 'front', 'in', 'back')]]; from scipy.interpolate import PchipInterpolator as Pc; hf = Pc(np.radians([-180, -90, 0, 90, 180]), bt[[3, 2, 1, 0, 3]]); foot = lambda a: hf((np.asarray(a) + np.pi) % TAU - np.pi)      # (how low each leg hangs, all round)
        sec = [section(Q, own, V3(0, y, 0), V3(0, 1, 0)) for y in ys]; sec = [s[s[:, 0] > .003] for s in sec]; yb = bt.max() + .012; me = np.array([((max(s[:, 0].min(), .004) + s[:, 0].max()) / 2, (s[:, 2].min() + s[:, 2].max()) / 2) for s in sec]); k = ys < yb; me[k] = me[np.argmin(np.abs(ys - yb))]; k = ys > w['trunk_low'] - .01; me[k] = me[np.argmin(np.abs(ys - w['trunk_low'] + .01))]; me = gaussian_filter1d(me, 5, axis=0, mode='nearest'); mid = lambda y: np.stack([np.interp(y, ys, me[:, 0]), 0 * y, np.interp(y, ys, me[:, 1])], -1); mids[b] = me
        th = np.linspace(-np.pi, np.pi, 145)[:-1]; R = rays(Q - mid(Q[:, 1]), own, th, np.repeat(ys[:, None], 144, 1), V3(0, 0, 0)); R0 = rays(Q - mid(Q[:, 1]) * [0, 1, 1], F[(np.abs(Q[F][:, :, 0]) < .2).all(1)], np.array([0., np.pi]), np.repeat(ys[:, None], 2, 1), V3(0, 0, 0))      # (R0: the cloth in the middle of him, front and back. gap: how far each inside is from the middle: they touch at the top)
        xm = np.interp(ys, ys, me[:, 0])[:, None]; gap = np.where(ys < yc, -.003 + .017 * ease((T.get('open', (yc - .08, .24))[0] - ys) / T.get('open', (yc - .08, .24))[1]), 0.)[:, None]; s = np.sin(th)[None]; lim = np.where(s < -1e-3, (xm - gap) / np.maximum(-s, 1e-3), 9.); seen = np.where(R > lim + .002, np.nan, R); R = mended(np.where(np.isnan(R), lim, np.minimum(R, lim))); R = np.where(R > 1, np.nan, R); R = evenly(mended(R)); web = np.repeat(np.isnan(seen)[..., None], 1, 2)[..., 0] | (((xm + R * s) < np.where(ys < .5, T.get('inside', .062), .045)[:, None]) & (ys[:, None] > T.get('gap', .36)) & (ys[:, None] < yc - .015))
        soft = gaussian_filter(R, (1.5, 3), mode=('nearest', 'wrap')); g = gaussian_filter(web.astype(float), (2, 5), mode=('nearest', 'wrap')); R = lerp(R, soft, np.clip(1.6 * g, 0, 1)); R = np.minimum(R, lim); Rp = R
        if T.get('down'):      # (down: the last of each leg, this far up from its hem, hangs straight on from the cloth above it: there the original's cloth and his shoe are one skin)
            for j, a_ in enumerate(th): i = int(np.ceil((float(foot(a_)) + T['down'] - ys[0]) / .005)); R[:i, j] = R[i, j]
            R = np.where(ys[:, None] < bt.max() + T['down'], gaussian_filter(R, (1, 2), mode=('nearest', 'wrap')), R); Rp = R
        if T.get('own'):      # (own: the picture is read off the trousers alone, not at the depth of whatever hangs or stands over them)
            blue = w['trouser'](pic.of(dict(uv=uv)), P[F].mean(1)); it = F[blue & (Q[F][:, :, 0].max(1) > 0) & (Q[F][:, :, 1].min(1) < top + .06) & (np.abs(Q[F][:, :, 0]).max(1) < .30)]; Rt = rays(Q - mid(Q[:, 1]), it, th, np.repeat(ys[:, None], 144, 1), V3(0, 0, 0)); Rt = np.where(Rt < .03, np.nan, Rt); k = np.isnan(Rt) | web; up = pd_down(np.where(k, np.nan, Rt)); Rp = np.where(web, R, np.where(np.isnan(up), R, np.minimum(up, R + .004)))
        out[b] = dict(R=knees(R, me, th, ys, *T.get('knee', (.47, 0. if 'step' in T else 1.))), Rp=Rp, web=web, me=me, foot=foot, R0=R0)
    zf, zb = (np.nanmean([out[b]['R0'][:, i] for b in (1, -1)], 0) for i in (0, 1)); good = ~np.isnan(zf) & ~np.isnan(zb) & (ys > yc - .16); zm = np.mean([mids[b][:, 1] for b in (1, -1)], 0); zf, zb = (gaussian_filter1d(np.interp(ys, ys[good], q[good]), 3) for q in (zf, zb)); hem_at = lambda x, z: hem(np.arctan2(x, z - w['hem_mid']))
    ring_ = {}
    for b in (1, -1):
        o = out[b]; R, me = o['R'], o['me']; at = lambda y: (y - ys[0]) / .005; xm, zc = (lambda y: np.interp(y, ys, me[:, 0])), (lambda y: np.interp(y, ys, me[:, 1])); af = lambda y: np.arctan2(-xm(y), np.interp(y, ys, zm + zf) - zc(y)); ab = lambda y: np.arctan2(-xm(y), np.interp(y, ys, zm - zb) - zc(y)) + TAU; t0, t1 = -np.radians(48), np.radians(228)
        y_ = np.r_[np.linspace(top, yc, seat, endpoint=False), np.full(rows + 1, yc)]; t_ = np.r_[np.zeros(seat), stepped(np.linspace(0, 1, rows + 1), T, yc, float(o['foot'](0.)))]; S, SM, SM2, bad = [], [], [], []; an = []
        for y, t in zip(y_, t_):
            yy = np.full(no + ni, y)
            for _ in range(3): k = ease((yc - yy) / .20); a0, a1 = lerp(af(yy), t0, k), lerp(ab(yy), t1, k); i = np.arange(no + ni); a = np.where(i <= no, a0 + (a1 - a0) * i / no, a1 + (a0 + TAU - a1) * (i - no) / ni); yy = lerp(yc, o['foot'](a), t) if t > 0 else yy
            r = look_up(R, at(yy), a); p = np.stack([xm(yy) + r * np.sin(a), yy, zc(yy) + r * np.cos(a)], 1)
            if t == 0:      # (the seat: its front and back middle on the middle of him; and the crotch, straight across from one to the other)
                p[0] = V3(0, y, np.interp(y, ys, zm + zf)); p[no] = V3(0, y, np.interp(y, ys, zm - zb)); q = np.arange(1, ni) / ni; p[no + 1:] = np.stack([0 * q, y - .010 * np.sin(np.pi * q), lerp(p[no, 2], p[0, 2], q)], 1)
            hy = hem_at(p[:, 0] * b, p[:, 2]); ysrc = np.where(p[:, 1] > hy - .006, 2 * (hy - .006) - p[:, 1], p[:, 1]); ao = a % TAU; fr = o['foot'](a) + T['down'] + .004 if T.get('down') else T.get('fresh', 0); ysrc = np.where(ysrc < fr, 2 * fr - ysrc, ysrc); a2 = np.where(ao > 1.5 * np.pi, .55 * (TAU - ao), np.where(ao > np.pi, np.pi - .55 * (ao - np.pi), a)); f = lambda a_, y_: (lambda r_: np.stack([(xm(y_) + r_ * np.sin(a_)) * b, y_, zc(y_) + r_ * np.cos(a_)], 1))(look_up(o['Rp'], at(y_), a_)); SM.append(f(a, ysrc)); SM2.append(f(a2, ysrc)); bad.append(np.clip(1.5 * look_up(gaussian_filter(o['web'].astype(float), (1, 1.5), mode=('nearest', 'wrap')), at(ysrc), a), 0, 1)); S.append(p); an.append(a)
        S, SM, SM2, bad = map(np.array, (S, SM, SM2, bad))
        for j_, on in ((0, np.arange(0, 13)), (no, np.arange(no, no - 13, -1))): d = SM[:seat, j_].copy() - np.stack([np.zeros(seat), SM[:seat, j_, 1], np.interp(SM[:seat, j_, 1], ys, zm + zf if j_ == 0 else zm - zb)], 1); SM[:seat, on] -= d[:, None] * (1 - ease(np.arange(13) / 12.))[None, :, None]      # (the two halves' pictures meet on the middle of him)
        bad[:seat + 1, no + 1:] = 1; bad[:seat, :no + 1] *= 'plain' not in T; ring_[b] = dict(S=S * [b, 1, 1], SM=SM, SM2=SM2, bad=bad)
    tr = np.where((P[F][:, :, 1].min(1) < top + .02) & (np.abs(P[F][:, :, 0]).max(1) < .30) & w['trouser'](pic.of(dict(uv=uv)), P[F].mean(1)))[0]; tr = tr[~((np.abs(P[F[tr]][:, :, 0]).max(1) < .05) & (P[F[tr]][:, :, 1].min(1) > T.get('gap', .36)) & (P[F[tr]][:, :, 1].max(1) < yc))]; tr = tr[[not w['spot'](dots_of(pic, uv[i], 8)).any() for i in tr]] if 'spot' in w else tr; tr = tr[[w['blot'](dots_of(pic, uv[i], 12), P[F[i]].mean(0)).mean() < .02 for i in tr]] if 'blot' in w else tr; was = dict(P=P, F=F, uv=uv); look = lambda p: colours(pic, was, tr, p)
    if 'plain' in T:      # (plain: (this far either side of the middle, from here up, the waistband from here up): the front wears the cloth from beside it, turned over from each side and faded into one another)
        hx, y0_, y1_ = T['plain']; beside_ = look
        def look(p):
            front = p[:, 2] > np.interp(p[:, 1], ys, zm); p = np.where((front & (p[:, 1] > y1_))[:, None], p * [1, -1, 1] + [0, 2 * y1_, 0], p); o = beside_(p); k = np.where(front & (np.abs(p[:, 0]) < hx) & (p[:, 1] > y0_))[0]
            if len(k): q = p[k]; x_ = q[:, :1]; g = ease((x_ + hx) / (2 * hx)); o[k] = lerp(o[k], beside_(np.c_[2 * hx - x_, q[:, 1:]]) * g + beside_(np.c_[-2 * hx - x_, q[:, 1:]]) * (1 - g), ease((q[:, 1:2] - y0_) / .025))
            return o
        flat_ = look; look = lambda p: ironed(flat_, p, .9 * (p[:, 2] > np.interp(p[:, 1], ys, zm)) * ease((.13 - np.abs(p[:, 0])) / .04) * ease((.055 - np.abs(p[:, 1] - T['plain'][1])) / .03), .022)      # (and no dark patch where the legs begin)
        for x0, x1, y0, y1 in T.get('iron', ()):      # (and any other: from, to, out from the middle; from, to, up)
            def look(p, was_=look, x0=x0, x1=x1, y0=y0, y1=y1): e = np.minimum.reduce([np.abs(p[:, 0]) - x0, x1 - np.abs(p[:, 0]), p[:, 1] - y0, y1 - p[:, 1]]); return ironed(was_, p, ease(e / .015) * (p[:, 2] > np.interp(p[:, 1], ys, zm)), .036)
    if T.get('down'): seen_ = look; look = lambda p: ironed(seen_, p, .85 * ease((.215 - p[:, 1]) / .05), .022)      # (the dark creases bunched on his shoes, painted in, ironed out)
    A, B = ring_[1]['S'], ring_[-1]['S']; m_ = (A[:seat + 1] * [0, 1, 1] + B[:seat + 1] * [0, 1, 1]) / 2; share = [0, no]; A[:seat + 1, share], B[:seat + 1, share] = m_[:, share], m_[:, share]; A[seat, no:] = B[seat, no:] = m_[seat, no:]
    n = no + ni; num = {}; X = []; k0 = 0
    for b in (1, -1):
        ix = np.full((seat + rows + 1, n), -1)
        for i in range(seat + rows + 1):
            for j in range(n):
                if i < seat and j > no: continue
                if b < 0 and (i <= seat and j in share or i == seat and j >= no): ix[i, j] = num[1][i, j]; continue
                ix[i, j] = len(X); X.append(ring_[b]['S'][i, j])
        num[b] = ix
    for b in (1, -1):
        o = ring_[b]; V = painted_grid(sh, o['S'], o['SM'], o['bad'], o['SM2'], look); ix = num[b]; Fb, Vb = [], []; quads(ix[:seat + 1, :no + 1], V[:seat + 1, :no + 1], Fb, Vb, b < 0); quads(ring(ix[seat:]), V[seat:], Fb, Vb, b < 0); Fo += Fb; sv += Vb
    X, Fo, sv = np.array(X), np.array(Fo), np.array(sv); T_ = X[Fo]; g = np.cross(T_[:, 1] - T_[:, 0], T_[:, 2] - T_[:, 0]); c = T_.mean(1); xq = np.where(c[:, 0] > 0, 1, -1); side = (g * np.c_[c[:, 0] - xq * .10, 0 * xq, c[:, 2] - np.interp(c[:, 1], ys, zm)]).sum(1) * (c[:, 1] < yc - .03)
    if np.median(side[side != 0]) < 0: Fo, sv = Fo[:, ::-1], sv[:, ::-1]
    s = mesh(X, Fo, None, tag='shorts'); s['sv'] = sv; inner = np.zeros(len(X), bool); [inner.__setitem__(num[b][seat:, no + 1:][num[b][seat:, no + 1:] >= 0], True) for b in (1, -1)]; hems = [num[b][-1] for b in (1, -1)]; return s, X, inner, hems
def trousers(w, P, F, uv, hem, man, Q, folk, pic, q, nq, sh):
    s, x0, inner, hems = legs(w, P, F, hem, folk, pic, uv, sh); f = s['F']; a = man.W[man.one][:, man.arms].sum(1); feet = q[:, 1] < .16; x = x0.copy(); A = around(f, len(x)); hy = hem(np.arctan2(x[:, 0], x[:, 2] - w['hem_mid'])); up = ease((x[:, 1] - hy + w.get('seat_in', .015)) / .04)      # (seat_in: how far under the hem it starts to be drawn in; minus: above it, so no notch shows at the back)
    for _ in range(6): h, n, _d = folk.trunk.near(x); n = unit(n * [1, 0, 1]); x = x - n * (np.clip(h - .012, 0, .02) * up)[:, None]      # (the seat drawn in under the top)
    x = x + (.5 * up)[:, None] * (A @ x - x); x = calmed(x, f, 2); one = np.ones(len(x), bool); inner &= x[:, 1] > .30; N = skin.normals(x, f); x = x + N * (.0035 * ease((.16 - x[:, 1]) / .06))[:, None]; x = eased_out(x, f, [(folk.trunk, one & ~inner, .006), (folk.trunk, inner, .0015)], 8, 8); x = unfolded(x, f, 40, .3)
    if w['legs'].get('down'):      # (each hem one even ring)
        for r in hems: x[r] = .15 * x[r] + .85 * gaussian_filter1d(x[r], 1.6, axis=0, mode='wrap')
    d = np.linalg.norm(x - x0, axis=1); show = x0[:, 1] < hy; print('trousers: %d triangles, moved from the original by at most %.0f mm where they show, half of them by under %.1f; round each hem %s cm' % (len(f), 1000 * d[show].max(), 1000 * np.median(d[show]), [round(100 * float(np.linalg.norm(np.diff(np.r_[x[r], x[r[:1]]], axis=0), axis=1).sum()), 1) for r in hems]))
    return s, x, hems
def follow_trousers(man, Q, s, x, rides=None):
    """rides: (how low, how high, how much) each leg's end goes with his foot, not his shin: a hem lying on a shoe is taken along when the foot bends"""
    W = follow_jeans(man, Q, s, x); A = around(s['F'], len(x))
    for _ in range(18): W = W + .5 * (A @ W - W)
    if rides:
        lo, hi, k = rides; k = k * (1 - ease((x[:, 1] - lo) / (hi - lo)))
        for sd in ('_l', '_r'): i, j = man.at['shin' + sd], man.at['foot' + sd]; g = W[:, i] * k; W[:, i] -= g; W[:, j] += g
    return W
# ---------------------------------------------------------------- a sleeve
def arm_read(P, F, b, xs, n=120):
    """the original's sleeve, held straight out: how far out it is from its own middle, at each place along (xs) and angle (0: on top, + to the front), and that middle"""
    Q = P * [b, 1, 1]; f = F[(Q[F][:, :, 0].min(1) > xs[0] - .03) & (Q[F][:, :, 0].max(1) < xs[-1] + .05)]; me = []
    for x in xs: s = section(Q, f, V3(x, 0, 0), V3(1, 0, 0)); me.append(((s[:, 1].min() + s[:, 1].max()) / 2, (s[:, 2].min() + s[:, 2].max()) / 2) if len(s) > 8 else (np.nan, np.nan))
    me = np.array(me); g = ~np.isnan(me[:, 0]); me = np.stack([np.interp(xs, xs[g], me[g, i]) for i in (0, 1)], 1); me = gaussian_filter1d(me, 6, axis=0, mode='nearest'); yz = lambda x: np.stack([np.interp(x, xs, me[:, i]) for i in (0, 1)], -1); L = Q[:, :]; c = yz(L[:, 0]); th = np.linspace(-np.pi, np.pi, n + 1)[:-1]; R = rays(np.c_[L[:, 2] - c[:, 1], L[:, 0], L[:, 1] - c[:, 0]], f, th, np.repeat(xs[:, None], n, 1), V3(0, 0, 0)); R = evenly(mended(R)); return R, yz
def spine(o, e, h, s, bend=.055):
    """the line down the middle of an arm, rounded at the elbow: the place s along it from the shoulder joint, and which way it goes there"""
    L = np.linalg.norm(e - o); u, v = unit(e - o), unit(h - e); fine = np.linspace(-.06, L + np.linalg.norm(h - e) + .08, 600); t = ((fine - L) / bend).clip(-1, 1); k = (t + 1) / 2; d = unit(u * (1 - ease(k))[:, None] + v * ease(k)[:, None]); st = np.diff(fine)[:, None]; p = np.r_[np.zeros((1, 3)), np.cumsum((d[1:] + d[:-1]) / 2 * st, 0)]; i = np.argmin(np.abs(fine)); p = p - p[i] + o; j = np.argmin(np.abs(fine - L)); p += (e - p[j]) * ease(fine / L)[:, None] * .5; return np.stack([np.interp(s, fine, p[:, c]) for c in range(3)], -1), unit(np.stack([np.interp(s, fine, d[:, c]) for c in range(3)], -1))
def sleeve_long(w, L, src_, b, mid, made, F, uv, pic, man, M, folk, sh, cloth):
    """a sleeve set in at an armhole. L: its points in order, from in front, over the top to the back, then under; mid: its middle; made, F, uv: the original, held straight out -> its rows of points, their places in the picture"""
    A_ = w['arm']; sd = '_l' if b > 0 else '_r'; o, e, h = (M[man.at[k + sd], :, 3] for k in ('upperarm', 'forearm', 'hand')); long = np.linalg.norm(e - o) + np.linalg.norm(h - e); end = long + A_.get('past', .010); xe = A_['cuff']; x0 = w['armhole'][0] - .01; xs = np.arange(x0, xe + .0001, .004); R, yz = arm_read(made, F, b, xs); n = len(L); psi = np.unwrap(np.arctan2(L[:, 2] - mid[2], L[:, 1] - mid[1])); turn_ = np.sign(psi[-1] - psi[0]); j0 = int(np.argmin(np.abs((psi + np.pi) % TAU - np.pi))); even = psi[j0] + turn_ * (np.arange(n) - j0) / n * TAU
    s1 = A_.get('from', .15); step = .0115; sr = np.linspace(s1, end, int((end - s1) / step) + 1); G = []; Rn = []
    for s in sr:
        x = xe - (end - s); k = ease((s - s1) / .12); a = lerp(lerp(psi, even, .5), even, k); r = look_up(R, np.full(n, (x - xs[0]) / .004), a); r = r * lerp(A_.get('slim', .88), 1., ease((s - s1) / A_.get('slim_to', .14))); c, d = spine(o, e, h, np.array([s])); c, d = c[0], d[0]; U = unit(V3(b, 0, 0) - d * d[0] * b); Fw = np.cross(U, d) * b; Fw = Fw if Fw[2] > 0 else -Fw; co = np.cos(a); inn = A_.get('inner', .050); lim = np.where(co < -.05, inn / np.maximum(-co, .05), 9.); r = np.where(r > lim, lerp(r, lim, .85), r); r = gaussian_filter1d(r, .7, mode='wrap'); G.append(c + U * (r * co)[:, None] + Fw * (r * np.sin(a))[:, None]); Rn.append(a)
    G, Rn = np.array(G), np.array(Rn); c1, d1 = spine(o, e, h, np.array([s1])); d1 = d1[0]; top = G[0]; along = A_.get('cap', 9); dist = np.linalg.norm(top - L, axis=1); co, si = np.cos(psi), np.sin(psi); t0 = unit(np.c_[np.full(n, b * 1.), -.35 * np.maximum(co, 0) - .6 * np.maximum(-co, 0), .20 * si]); t = np.linspace(0, 1, along + 1)[:, None, None]; C = (1 - t) ** 3 * L + 3 * (1 - t) ** 2 * t * (L + t0 * (.42 * dist)[:, None]) + 3 * (1 - t) * t ** 2 * (top - d1 * (.40 * dist)[:, None]) + t ** 3 * top; S = np.r_[C[:-1], G]
    fixed = ease((np.arange(len(S)) - along - 1) / 5.); fixed[0] = 1
    for q in range(16):      # (the shoulder of it clear of his arm and even; the rest as the original's)
        Z = S.copy(); Z[1:-1] = .5 * S[1:-1] + .125 * (S[:-2] + S[2:] + np.roll(S, 1, 1)[1:-1] + np.roll(S, -1, 1)[1:-1]); S = S + (1 - fixed)[:, None, None] * (Z - S)
        if q < 14:
            for r in range(1, along + 5): hh, nn, _ = folk.all.near(S[r]); S[r] = S[r] + nn * np.where((co > -.55) & (hh < .010), .010 - hh, 0)[:, None]
    sl = np.r_[np.zeros(along), sr]; cuff = A_.get('rib', .040); gap = lambda s: np.interp(s, (end - cuff - .03, end - cuff, end - cuff + .008, end), A_.get('gap', (.05, .020, .0075, .0055)))      # (gap: how far off his arm it may stand there: a rolled sleeve is looser)
    for q in range(8):      # (its cuff drawn in to his wrist)
        for r in np.where(sl > end - cuff - .03)[0]: hh, nn, _ = folk.arm.near(S[r]); dd = -np.clip(hh - gap(sl[r]), 0, .02) + np.clip(.005 - hh, 0, .02); S[r] = S[r] + .7 * nn * dd[:, None]; S[r] = .6 * S[r] + .2 * (np.roll(S[r], 1, 0) + np.roll(S[r], -1, 0)) if q < 7 else S[r]
    up = np.concatenate([np.cumsum(np.linalg.norm(np.diff(S, axis=0), axis=2)[::-1], 0)[::-1], np.zeros((1, n))]); full = np.median(up[0][co > .5]); xq = np.where(np.arange(len(S))[:, None] >= along, xe - (end - sl)[:, None], 0.) * np.ones((1, n)); xq[:along] = (xe - (end - s1)) - (up[:along] - up[along]) * ((xe - (end - s1)) - x0 - .012) / (full - np.median(up[along])); xq = np.maximum(xq, x0 + .004); an = np.concatenate([np.repeat(psi[None], along, 0), Rn]); rr = look_up(R, (xq.ravel() - xs[0]) / .004, an.ravel()); yz_ = yz(xq.ravel()); SM = np.stack([xq.ravel() * b, yz_[:, 0] + rr * np.cos(an.ravel()), yz_[:, 1] + rr * np.sin(an.ravel())], 1).reshape(S.shape)
    tr = np.where((made[F][:, :, 0] * b > x0 - .03).all(1) & cloth(pic.of(dict(uv=uv)), made[F].mean(1)))[0]; end_ = np.abs(made[F[tr]][:, :, 0]).max(1) > xe - .05; tr = np.r_[tr[~end_], [i for i in tr[end_] if cloth(pic.tri(uv[i]), None).mean() > .97]].astype(int); was = dict(P=made, F=F, uv=uv); near_ = np.where((np.abs(made[F]).min(1)[:, 0] < x0 + .02) & (made[F][:, :, 1].min(1) > 1.1))[0]; blurred = lambda c: gaussian_filter1d(c, len(c) / 26., axis=0, mode='wrap'); i0, i1 = A_.get('iron', (.16, .26)); fl = lambda p: ironed(lambda q: colours(pic, was, tr, q), p, 1 - ease((np.abs(p[:, 0]) - x0 - i0) / (i1 - i0)), A_.get('iron_r', .03)) if i1 else colours(pic, was, tr, p); ct = colours(pic, was, near_, src_); ct = np.where(w['field_'][0](L)[:, None], w['field_'][1](L), ct) if 'field_' in w else ct; ct = blurred(ct); cs = blurred(fl(SM[0])); fade = 1 - ease((np.concatenate([[0], np.cumsum(np.median(np.linalg.norm(np.diff(S, axis=0), axis=2), 1))]) - .01) / A_.get('fade', .09)); V = painted_grid(sh, S, SM, np.zeros(S.shape[:2]), SM, fl, shade=1 + (np.clip(ct / np.maximum(cs, 5.), .6, 1.6) - 1)[None] * fade[:, None, None]); g = lambda z: round(100 * float(np.linalg.norm(np.diff(np.r_[z, z[:1]], axis=0), axis=1).sum()))
    print('sleeve', 'left' if b > 0 else 'right', 'round every 4 cm or so:', [g(z) for z in S[::4]], 'at its end', g(S[-1]), '| the bone %.1f degrees out' % np.degrees(np.arctan2((e - o)[0] * b, -(e - o)[1]))); return S, V, sl, end
# ---------------------------------------------------------------- the top
def dropped_shoulders(X, made, q, a, w):
    """the shoulders let down onto his: how far, by how far out; nothing at the neck (a hood keeps its place)"""
    ax = np.abs(X[:, 0]); A = w['armhole'][0]; us = np.linspace(.04, A, 24); ridge = np.array([X[(np.abs(ax - u) < .012), 1].max() for u in us]); his = np.array([q[(np.abs(np.abs(q[:, 0]) - u) < .012) & (q[:, 1] > 1.2) & (q[:, 1] < w.get('neck_top', 1.52)), 1].max() for u in us]); want = his + w.get('thick', .014); lo = w.get('squash', 1.24); dr = np.maximum(ridge - want, 0) * ease((us - w.get('hood', (.05, .16))[0]) / np.ptp(w.get('hood', (.05, .16)))); dr = gaussian_filter1d(dr, 2.5, mode='nearest'); rd = gaussian_filter1d(ridge, 2, mode='nearest'); d, r = np.interp(ax, us, dr), np.interp(ax, us, rd); print('shoulders let down, cm, from 4 cm out to the armhole:', (100 * dr[::4]).round(1).tolist()); y = X[:, 1] - d * np.clip((X[:, 1] - lo) / (r - lo), 0, 1.1); return np.c_[X[:, 0], y, X[:, 2]]
def top_of(w, P, made, F, uv, hem, man, M, Q, folk, pants, pic, q, nq, sh):
    a = man.W[man.one][:, man.arms].sum(1); A, low = w['armhole']; ax = np.abs(made[:, 0]); m0 = dict(mesh(P, F, uv), W=None); hy = hem(np.arctan2(P[:, 0], P[:, 2] - w['hem_mid'])); own = w.get('open')      # (open: a jacket open over something else has no one hem to cut along: what isn't the trousers' colour is the top, and its edges stay as they are)
    if own: fc = P[F].mean(1); upto = lambda c: np.maximum(hem(np.arctan2(c[:, 0], c[:, 2] - w['hem_mid'])) + .012, np.where(np.abs(np.arctan2(c[:, 0], c[:, 2] - w['hem_mid'])) < 1.25, w.get('open_to', 0), 0)); lowf = np.where((fc[:, 1] < upto(fc)) & (np.abs(made[F][:, :, 0]).max(1) < .33))[0]; part = np.zeros(len(F)); part[lowf] = [own(dots_of(pic, uv[i], 8)).mean() for i in lowf]; F, uv = F[part < .5], uv[part < .5]; l_ = skin.pieces(len(P), F)[F[:, 0]]; big_ = np.bincount(l_)[l_] > 200; F, uv = F[big_], uv[big_]; m0 = dict(mesh(P, F, uv), W=None)
    f = np.minimum(.015 * np.logaddexp((A - ax) / .015, (low - made[:, 1]) / .015), P[:, 1] - hy + (.012 if own else -.005)); m, X, _ = cut_at(m0, made, P, np.clip(f, -.5, .5)); md = m['P']; Fm = m['F']; R = edges_of(Fm, len(X)); neck = max((r for r in R if X[r, 1].mean() > 1.3 and abs(X[r, 0].mean()) < .1), key=len); bottom = max((r for r in R if X[r, 1].mean() < w['hem_y'][1] + .03), key=len); print('the top:', len(Fm), 'triangles; edges', [(len(r), X[r].mean(0).round(2).tolist()) for r in R])
    X = dropped_shoulders(X, md, q[a < .7], a, w); hems_ = lambda p: p[:, 1].mean() < 1.0; la = w.get('sides', (0., 1.05, 1.20)); X = X + np.c_[np.sign(X[:, 0]) * la[0] * ease((X[:, 1] - la[1]) / (la[2] - la[1])) * ease((np.abs(X[:, 0]) - .06) / .10), 0 * X[:, 0], 0 * X[:, 0]]      # (sides: that much wider under the arms, from nothing at the one height, for a broad man's back)
    if 'narrow' in w:      # (narrow: (from, to, where the armhole's seam comes to stand, lowest, all of it from): the seam brought in to his own shoulders, everything on the front between drawn in with it by one share, so a pocket stays whole)
        u0, u1, u2, v0, v1 = w['narrow']; ax_ = np.abs(X[:, 0]); g = np.where(ax_ < u0, ax_, u0 + (ax_ - u0) * (u2 - u0) / (u1 - u0)); X = np.c_[X[:, 0] + np.sign(X[:, 0]) * (g - ax_) * ease((X[:, 1] - v0) / (v1 - v0)), X[:, 1:]]
    K = w['keep'](md) if 'keep' in w else np.zeros(len(X))      # (keep: what's sewn on, such as a pocket: moved, never evened)
    if own:
        if 'open_to' in w:      # (what lies inside, between the hem and him: a shelf closing the original from below, cut into strips that stuck out through the trousers; and at his sides and back the hem's own turned-in fold, which came out through the cloth over it)
            fc = X[Fm].mean(1); t_ = np.arctan2(fc[:, 0], fc[:, 2] - w['hem_mid']); r_ = np.hypot(fc[:, 0], fc[:, 2] - w['hem_mid']); by = np.round(t_ / TAU * 36).astype(int) % 36; up_ = (fc[:, 1] > w['open_to'] - .015) & (fc[:, 1] < w['open_to'] + .04) & (np.abs(md[Fm][:, :, 0]).max(1) < .33); out_ = np.array([np.percentile(np.r_[r_[up_ & (by == i)], 0.], 90) for i in range(36)]); out_ = np.minimum.reduce([out_, np.roll(out_, 1), np.roll(out_, -1)]); T_ = X[Fm]; n_ = unit(np.cross(T_[:, 1] - T_[:, 0], T_[:, 2] - T_[:, 0])); flat_ = np.abs(n_[:, 1]) > .6; turned_ = (n_[:, 0] * np.sin(t_) + n_[:, 2] * np.cos(t_) < -.3) & (np.abs(t_) > 1.05) & (np.abs(md[Fm][:, :, 0]).max(1) < .33); o3_ = np.where((n_[:, 0] * np.sin(t_) + n_[:, 2] * np.cos(t_) > .3) & (fc[:, 1] < w['open_to'] + .06) & (np.abs(md[Fm][:, :, 0]).max(1) < .33))[0]; rr_ = rays(X, Fm[o3_], np.radians(np.arange(-180, 180, 3.)), np.repeat(np.arange(.84, w['open_to'] + .03, .006)[:, None], 120, 1), V3(0, 0, w['hem_mid'])); rr_ = rr_[np.clip(((fc[:, 1] - .84) / .006).round().astype(int), 0, len(rr_) - 1), (np.degrees(t_) / 3 + 60).round().astype(int) % 120]      # (rr_: how far out the cloth's outside is there)
            inside_ = (fc[:, 1] < w['open_to']) & (np.abs(fc[:, 0]) < w.get('open_round', .16)) & ((r_ < out_[by] - .045) | flat_ & (r_ < out_[by] - .006)) | turned_ & (fc[:, 1] < w['open_to'] + .02) & ((r_ < rr_ - .004) | (fc[:, 1] < hem(t_) + .004)); l_ = skin.pieces(len(X), Fm[~inside_])[Fm[~inside_][:, 0]]; k_ = np.where(~inside_)[0][np.bincount(l_)[l_] > 60]; print('   a shelf inside: %d triangles out' % (len(Fm) - len(k_))); Fm = Fm[k_]; m = dict(m, F=Fm, **{q_: m[q_][k_] for q_ in ('uv', 'col', 'tag')}); R = edges_of(Fm, len(X)); neck = max((r for r in R if X[r, 1].mean() > 1.3 and abs(X[r, 0].mean()) < .1), key=len); bottom = max((r for r in R if X[r, 1].mean() < w['hem_y'][1] + .03), key=len)
        if 'panel' in w:      # (panel: what's under an open jacket ends in a piece of its own, new, straight: dict(cut: from here down the old one goes, end: how low the new one hangs, round: from and to, degrees, white: its colour))
            pn = w['panel']; fc = X[Fm].mean(1); g = np.where((fc[:, 1] < pn['cut'] + .10) & (fc[:, 2] > 0) & (np.abs(md[Fm][:, :, 0]).max(1) < .33))[0]; sh_ = np.array([pn['white'](dots_of(pic, m['uv'][i], 8)).mean() for i in g]); tee_ = np.zeros(len(Fm), bool); tee_[g] = sh_ > .5; T_ = X[Fm[tee_]]; th_ = np.radians(np.linspace(*pn['round'], 41)); z_ = V3(0, 0, w['hem_mid']); ya = np.array([pn['cut'] + .022, pn['cut'] + .012, pn['cut'] + .004]); ro = lambda f_: rays(X, Fm[f_], th_, np.repeat(ya[:, None], 41, 1), z_)
            rt = np.nanmedian(ro(tee_), 0); ok_ = np.where(~np.isnan(rt))[0]; rt = gaussian_filter1d(np.interp(np.arange(41), ok_, rt[ok_]), 1.2, mode='nearest'); yb = np.r_[pn['cut'] + .060, pn['cut'] + .030, np.linspace(pn['cut'] + .002, pn['end'], 6)]; panel_ = (th_, yb, np.clip(np.arange(41), ok_[0] + 1, ok_[-1] - 1), rt, z_)
            k_ = np.where(~(tee_ & (fc[:, 1] < pn['cut'])))[0]; l_ = skin.pieces(len(X), Fm[k_])[Fm[k_][:, 0]]; k_ = k_[np.bincount(l_)[l_] > 60]; tee_uv = dict(P=X.copy(), F=Fm[tee_ & (fc[:, 1] > pn['cut'] - .01)], uv=m['uv'][tee_ & (fc[:, 1] > pn['cut'] - .01)]); Fm = Fm[k_]; m = dict(m, F=Fm, **{q_: m[q_][k_] for q_ in ('uv', 'col', 'tag')}); R = edges_of(Fm, len(X)); neck = max((r for r in R if X[r, 1].mean() > 1.3 and abs(X[r, 0].mean()) < .1), key=len); bottom = max((r for r in R if X[r, 1].mean() < w['hem_y'][1] + .03), key=len)
        X = even_edges(X, Fm, .007, 4, hems_); lv = w.get('level')
        if lv:      # (level: how low what's under the jacket hangs, and its colour: it ends in one straight hem)
            fc = X[Fm].mean(1); g = np.where((fc[:, 1] < lv[0] + .035) & (fc[:, 2] > 0))[0]; un = np.zeros(len(Fm), bool); sh_ = np.array([lv[1](dots_of(pic, m['uv'][i], 8)).mean() for i in g]); un[g] = sh_ > .3; own_ = np.ones(len(X), bool); jk = np.ones(len(Fm), bool); jk[g] = sh_ < .05; own_[Fm[jk & (fc[:, 1] < lv[0] + .03)]] = False; mine = np.zeros(len(X), bool); mine[Fm[un]] = True; mine &= own_; e_ = np.zeros(len(X), bool); [e_.__setitem__(r, True) for r in R if hems_(X[r])]; k = mine & (e_ & (X[:, 1] < lv[0] + (lv[2] if len(lv) > 2 else .010)) | (X[:, 1] < lv[0])); X[k, 1] = lv[0]; X = dropped(X, Fm, np.where(k & e_)[0]); print('   under the jacket: %d points on one straight hem' % k.sum())
    else: X = even_edges(X, Fm, .02, 10, hems_); X = combed(X, Fm, bottom, w['hem_mid']); X[bottom, 1] = hem(np.arctan2(X[bottom, 0], X[bottom, 2] - w['hem_mid'])) - .001; X = dropped(X, Fm, bottom)
    G = X; arm_ = lambda p: np.abs(p[:, 0].mean()) > .12 and p[:, 1].mean() > 1.1; G = even_edges(G, Fm, .035, 14, arm_, 1); e0, e1 = w.get('even_in', (.05, .035)); near = ease((np.abs(md[:, 0]) - A + e0) / e1) * ease((md[:, 1] - low + .05) / .05) * (1 - K); G = evened(G, Fm, 16, near); ce = w.get('collar_even', 0); G = evened(even_edges(G, Fm, .02, ce, lambda p: p[:, 1].mean() > w['armhole'][1] + .1 and abs(p[:, 0].mean()) < .1), Fm, ce, .7 * (1 - ease((cKDTree(G[neck]).query(G)[0] - .015) / .03))) if ce else G; G = unfolded(G, Fm, 40, .3, lambda x: 1 - K); G = beside(G, Fm, man, Q, w.get('beside', .0)); one = np.ones(len(G), bool)
    neckish = cKDTree(G[neck]).query(G)[0] > .03; x = eased_out(G, Fm, [(folk.trunk, neckish, .008), (folk.all, (G[:, 1] > 1.32) & neckish, .008), (pants, G[:, 1] < w['legs']['top'] + .02, .004)], soft=12); x = calmed(x, Fm, 2, near * .8 + .2 * (md[:, 1] < 1.3) * (1 - K)); x = x if own else even_edges(x, Fm, .025, 12, hems_); d = np.linalg.norm(x - P_at(m0, md, P), axis=1); lowb = md[:, 1] < 1.2; print('the top moved from the original by at most %.0f mm, half of it by under %.1f; below his chest, away from his arms, half by under %.1f' % (1000 * d.max(), 1000 * np.median(d), 1000 * np.median(d[lowb])))
    bad = np.zeros(len(Fm), bool); c = x[Fm].mean(1); k = np.where((c[:, 1] < w.get('spot_top', 1.42)) & w.get('spots', lambda c, p: np.zeros(len(p), bool))(pic.of(dict(uv=m['uv'])), c))[0]; bad[k] = [w['spot'](dots_of(pic, q)).mean() > .006 for q in m['uv'][k]]
    fr_ = w['fresh_top'](c) if 'fresh_top' in w else np.zeros(len(Fm), bool)
    if fr_.any():      # (its colour: the plain cloth round about, smoothly from one side to the other)
        k = np.where(~bad & ~fr_ & (c[:, 2] < .04) & (c[:, 1] > w['armhole'][1] - .15))[0]; q_ = [dots_of(pic, m['uv'][i], 8) for i in k]; g_ = np.array([w['plain'](v).mean() for v in q_]) > .98; l_ = np.array([v.mean(0) for v in q_]); g_ &= l_.sum(1) > np.percentile(l_[g_].sum(1), 25); T2 = cKDTree(c[k[g_]][:, :2]); l_ = l_[g_]
        def field(p, r=.035): d, i = T2.query(p[:, :2], k=60); g = np.exp(-(d / r) ** 2 / 2) + 1e-9; return (l_[i] * g[..., None]).sum(1) / g.sum(1, keepdims=True)
        w = dict(w, field_=(w['fresh_top'], field)); fresh_uv = np.zeros((len(Fm), 3, 2))
        for b in (1, -1): k = np.where(fr_ & (c[:, 0] * b > 0))[0]; T = x[Fm[k]][:, :, :2]; a0, a1 = T.min((0, 1)), T.max((0, 1)); o = sh.add(*(a1 - a0), lambda u, v: field(np.c_[a0[0] + u, a1[1] - v])); fresh_uv[k] = np.stack([T[..., 0] - a0[0], a1[1] - T[..., 1]], -1) + o
    bad |= fr_      # (fresh_top: which of it wears the plain cloth near it: where the original's arm bunched it, deep folds painted in)
    if own: k = np.where(c[:, 1] < upto(c))[0]; bad[k] |= np.array([own(dots_of(pic, q)).mean() > .01 for q in m['uv'][k]], bool)
    m = clean(dict(m, P=x), bad, pic, w.get('plain', lambda c: w['cloth_'](c, None) & ~w.get('spot', lambda c: np.zeros(len(c), bool))(c))) if bad.any() else m; n0 = len(Fm); rings = [r for r in edges_of(Fm, len(x)) if arm_(x[r])]; Fo, Sv, lining, w_ = [], [], [], np.zeros(len(x)); W_add = []
    if 'cuffs' in w:      # (short sleeves: whole.py's own way)
        good = np.where((np.abs(made[F][:, :, 0]).min(1) > A - .03) & w['cloth_'](pic.of(dict(uv=uv)), made[F].mean(1)))[0]; good = np.array([i for i in good if w['cloth_'](pic.tri(uv[i]), None).mean() > .985]); x, w_, fs, vs, lining = with_sleeves(w, x, w_, rings, dict(P=made, F=F[good], uv=uv[good]), {b: np.array([v[0] for v in w['cuffs'][b]]) for b in (1, -1)}, man, M, folk, pic, sh); Fo, Sv = [np.array(fs)], [np.array(vs)]
    for r in ([] if 'cuffs' in w else rings):
        b = 1 if x[r, 0].mean() > 0 else -1; c = x[r].mean(0); an = np.arctan2(x[r, 2] - c[2], x[r, 1] - c[1]); r = np.roll(r, -int(np.argmin(np.abs(np.abs(an) - np.pi)))); an = np.unwrap(np.arctan2(x[r, 2] - c[2], x[r, 1] - c[1])); r = r[::-1] if an[-1] > an[0] else r; S, V, sl, end = sleeve_long(w, x[r], md[r] - [b * .006, 0, 0], b, c, made, F, uv, pic, man, M, folk, sh, w['cloth_']); n = len(r); at = len(x); ix = np.arange(at - n, at - n + S.shape[0] * n).reshape(S.shape[:2]); ix[0] = r; x = np.r_[x, S[1:].reshape(-1, 3)]; Fs, Vs = [], []; quads(ring(ix), V, Fs, Vs); Fs, Vs = np.array(Fs), np.array(Vs); T = x[Fs]; o, e = M[man.at['upperarm' + ('_l' if b > 0 else '_r')], :, 3], M[man.at['forearm' + ('_l' if b > 0 else '_r')], :, 3]; k = np.repeat(np.arange(S.shape[0] - 1), 2 * n) == 14; ce = S[14:16].mean((0, 1)); out = (np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]) * (T.mean(1) - ce)).sum(1)[k]; Fs, Vs = (Fs, Vs) if np.median(out) > 0 else (Fs[:, ::-1], Vs[:, ::-1]); Fo.append(Fs); Sv.append(Vs); ln = np.r_[0, np.cumsum(np.median(np.linalg.norm(np.diff(S, axis=0), axis=2), 1))]; w_ = np.r_[w_, np.repeat(ease((ln[1:] - .004) / .15), n)]; li = S.shape[0] - 3; lining.append((ix[li].tolist(), S[li].mean(0)))
    if own and 'panel' in w:
        th_, yb, at_, rt, z_ = panel_; at = lambda r, a, y: np.stack([z_[0] + r * np.sin(a), y, z_[2] + r * np.cos(a)], -1); y0_ = w['panel']['cut']; rows_ = lambda F_, P_: rays(P_, F_, th_, np.repeat(yb[:, None], 41, 1), z_); jf = Fm[~np.isin(Fm.view([('', Fm.dtype)] * 3).ravel(), np.ascontiguousarray(tee_uv['F']).view([('', tee_uv['F'].dtype)] * 3).ravel())]; jf = jf[(x[jf][:, :, 1].min(1) < y0_ + .09) & (np.abs(md[jf][:, :, 0]).max(1) < .33)]
        rt_, rj_, rp_ = rows_(tee_uv['F'], x), rows_(jf, x), rows_(pants.F if hasattr(pants, 'F') else jf[:0], pants.P if hasattr(pants, 'P') else x); full = lambda r: np.interp(np.arange(41), np.where(~np.isnan(r))[0], r[~np.isnan(r)]) if (~np.isnan(r)).sum() > 3 else np.full(41, np.nan); rt_ = np.array([full(r) for r in rt_]); 
        for k in range(1, len(yb)): rt_[k] = np.where(np.isnan(rt_[k]) | (yb[k] < y0_ + .004), np.fmin(rt_[k - 1], np.where(np.isnan(rt_[k]), 9., rt_[k])), rt_[k])      # (straight down from where the old one's cut)
        r_ = gaussian_filter1d(rt_, 1., axis=1, mode='nearest') - .0012; r_ = np.where(np.isnan(rp_) | (yb[:, None] > y0_ + .01), r_, np.maximum(r_, rp_ + .004)); near_j = minimum_filter1d(np.where(np.isnan(rj_), 9., rj_), 3, axis=1, mode='nearest'); r_ = np.minimum(r_, near_j - .003)
        t_ = np.unique(tee_uv['F']); t_ = t_[(x[t_, 1] < y0_ + .035) & (x[t_, 2] > z_[2])]; a_ = np.arctan2(x[t_, 0] - z_[0], x[t_, 2] - z_[2]); o_ = np.hypot(x[t_, 0] - z_[0], x[t_, 2] - z_[2]); fr = np.interp(a_, th_, np.arange(41)); i0 = np.clip(fr.astype(int), 0, 39); g_ = fr - i0; col_ = lambda i: np.array([np.interp(-y, -yb, r_[:, k]) for y, k in zip(x[t_, 1], i)]); want = col_(i0) * (1 - g_) + col_(i0 + 1) * g_ + .0003; n_ = np.where((a_ < th_[0]) | (a_ > th_[-1]), o_, lerp(o_, want, ease((y0_ + .035 - x[t_, 1]) / .025))); x[t_, 0] = z_[0] + n_ * np.sin(a_); x[t_, 2] = z_[2] + n_ * np.cos(a_)      # (and the old one's end is pressed onto it, so no flap shows)
        S = np.stack([at(r_[k], th_, np.full(41, yb[k])) for k in range(len(yb))])
        SM = np.stack([at(rt[at_], th_[at_], np.full(41, y0_ + .004 + abs(y0_ - y) * .7)) for y in yb]); V = painted_grid(sh, S, SM, np.zeros(S.shape[:2]), SM, lambda p: colours(pic, tee_uv, np.arange(len(tee_uv['F'])), p)); ix = np.arange(S.shape[0] * 41).reshape(S.shape[:2]) + len(x); Fs, Vs = [], []; quads(ix, V[:, :41], Fs, Vs); Fs, Vs = np.array(Fs), np.array(Vs); x = np.r_[x, S.reshape(-1, 3)]; T = x[Fs]; out = np.median((np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]) * (T.mean(1) - z_) * [1, 0, 1]).sum(1)); Fs, Vs = (Fs, Vs) if out > 0 else (Fs[:, ::-1], Vs[:, ::-1]); Fo.append(Fs); Sv.append(Vs); w_ = np.r_[w_, np.zeros(S.shape[0] * 41)]; print('   under the jacket: its own straight end, %.0f cm across' % (100 * np.linalg.norm(np.diff(S[-1], axis=0), axis=1).sum()))
    h = mesh(x, np.concatenate(Fo), None, tag='sleeve'); x = rounded(x, np.r_[Fm, h['F']], np.concatenate(rings), folk, A, wide=w.get('round_in', .055), keep=np.r_[K, np.zeros(len(x) - len(K))]); h['P'] = x; dark = sh.add(.01, .01, lambda a, b: np.tile([w.get('dark', DARK)], (len(a), 1))) + .005; F_ = np.r_[Fm, h['F']]; o = dict(P=x, F=F_, uv=np.r_[m['uv'], h['uv']], col=np.r_[m['col'], h['col']], tag=np.r_[m['tag'], h['tag']], W=None, sv=np.r_[np.full((n0, 3, 2), np.nan), np.concatenate(Sv)], lining=lining, lining_in=.9 if 'cuffs' in w else .80, dark=dark)
    if fr_.any(): o['sv'][:n0][fr_] = fresh_uv[fr_]
    return o, x, w_, neck
def combed(x, F, r, z0, soft=12):
    """the hem's points (r) in order round him: where the line doubled back on itself it showed as a step"""
    D = np.zeros_like(x); k = np.zeros(len(x), bool)
    a = np.unwrap(np.arctan2(x[r, 0], x[r, 2] - z0)); r = r if a[-1] > a[0] else r[::-1]; a = np.unwrap(np.arctan2(x[r, 0], x[r, 2] - z0)); b = (np.maximum.accumulate(a) + np.minimum.accumulate(a[::-1])[::-1]) / 2; b = .8 * b + .2 * gaussian_filter1d(b - np.linspace(b[0], b[0] + TAU, len(b), endpoint=False), 3, mode='wrap') + .2 * np.linspace(b[0], b[0] + TAU, len(b), endpoint=False); R = gaussian_filter1d(np.hypot(x[r, 0], x[r, 2] - z0), 1.2, mode='wrap'); print('   the hem doubled back at %d of %d points' % ((np.diff(a) < 0).sum(), len(a))); D[r] = np.stack([R * np.sin(b), x[r, 1], z0 + R * np.cos(b)], 1) - x[r]; k[r] = 1
    A = around(F, len(x)); E = D.copy()
    for _ in range(soft): E = np.where(k[:, None], D, .9 * (A @ E))
    return x + E
def rounded(x, F, line, folk, A, wide=.055, times=60, off=.011, last=True, keep=0.):
    """the armholes' own line taken out: the shoulder one round shape from the top into its sleeve"""
    d = cKDTree(x[line]).query(x)[0]; g = (1 - ease((d - .012) / wide)) * ease((x[:, 1] - 1.20) / .08) * (1 - keep); M_ = around(F, len(x)); up = x[:, 1] > 1.30; g = g if last else g * ease((cKDTree(x[np.concatenate(edges_of(F, len(x)))]).query(x)[0] - .006) / .02)
    for i in range(times):
        x = x + (.5 * g)[:, None] * (M_ @ x - x)
        if i % 3 == 2: h, n, _ = folk.all.near(x); x = x + n * (np.where((h < off) & up & (n[:, 1] > -.2), off - h, 0) * (g > .05))[:, None]
    return unfolded(x, F, 60, .5, lambda x: 1. * (g > .02)) if last else x
def P_at(m0, md, P): return placed(m0['P'], P, m0['F'], md)
def together(F, x, W, near=.012, times=30):
    """points of cloth very near each other hang from the bones alike: a sliver between two that didn't folded over as he moved"""
    import scipy.sparse as sp
    E = np.unique(np.sort(np.r_[F[:, :2], F[:, 1:], F[:, ::2]], 1), axis=0); l = np.linalg.norm(x[E[:, 0]] - x[E[:, 1]], axis=1); g = np.clip(1.5 - l / near, 0, 1) ** 2; n = len(x); A = sp.coo_matrix((np.r_[g, g], (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr(); d = np.asarray(A.sum(1)).ravel(); D = sp.diags(1 / np.maximum(d, 1)); A = D @ A; k = np.minimum(d, 1)[:, None]
    for _ in range(times): W = W * (1 - .5 * k) + .5 * k * (A @ W) / np.maximum(np.asarray(A.sum(1)), 1e-9)
    return W / W.sum(1, keepdims=True)
def follow_top(man, Q, t, x, w_, w):
    W = follow_shirt(man, Q, t, x, w_, lap=w.get('lap', .35), chest=w['chest'])
    if 'cuffs' in w: return W      # (short sleeves: as whole.py's go)
    a = man.W[man.one][:, man.arms].sum(1); s = near_share(man, Q, x, a > .5, 24, .03); s[:, [i for i in range(len(man.names)) if i not in man.arms]] *= .3; s /= s.sum(1, keepdims=True); A = around(t['F'], len(x)); k = (w_ > .97)[:, None]; g = s.copy()
    for _ in range(40): g = g + .5 * (A @ g - g)
    f = ease((w_ - .85) / .15)[:, None]; W = W * (1 - f) + g * f
    for _ in range(4): W = W + .5 * (A @ W - W)
    return W
def dress(w, piece, all_, old, man, M, Q, folk, pic, q, nq):
    l = skin.pieces(len(all_['P']), all_['F'])[all_['F'][:, 0]]; c = np.bincount(l); big = [i for i in np.where(c > 1000)[0]]; tops = {i: all_['P'][np.unique(all_['F'][l == i]), 1].max() for i in big}; body = max((i for i in big if i != max(tops, key=tops.get)), key=lambda i: c[i]); keep = l == body; u, F = np.unique(all_['F'][keep], return_inverse=True); F = F.reshape(-1, 3); P, made, uv = all_['P'][u], all_['made'][u], all_['uv'][keep]
    ch = (np.abs(made[:, 0]) < .12) & (made[:, 1] > 1.0) & (made[:, 1] < 1.25); a_, b_ = made[ch], P[ch]; H = (a_ - a_.mean(0)).T @ (b_ - b_.mean(0)); U, _, Vt = np.linalg.svd(H); Ro = (U @ np.diag([1, 1, np.sign(np.linalg.det(U @ Vt))]) @ Vt).T; flat = (made - a_.mean(0)) @ Ro.T + b_.mean(0); t = ease((made[:, 1] - 1.05) / .10)[:, None]; P = np.where(np.abs(made[:, :1]) < .33, P * (1 - t) + flat * t, P); print('the original\'s chest as it stands is as it was made, turned %.1f degrees' % np.degrees(np.arccos(np.clip((np.trace(Ro) - 1) / 2, -1, 1))))      # (from the waist up: as it was made, before the game bunched it)
    w = dict(w, trunk_low=w['hem_y'][0]); sk = P[F]; trunk = F[(np.abs(made[F][:, :, 0]) < .30).all(1)]; w['hem_mid'] = w.get('hem_mid', .01); hem = hem_line(P, trunk, *w['hem_y'], w['hem_mid'], w.get('hem')); w['trunk_low'] = float(hem(np.linspace(-np.pi, np.pi, 72)).min()); w.setdefault('trouser', lambda c, p: p[:, 1] < hem(np.arctan2(p[:, 0], p[:, 2] - w['hem_mid'])) - .004); w.setdefault('cloth_', w['cloth']); sh = Sheets(DOTS); made = made - [w.get('cx', 0.), 0, 0] * (np.abs(made[:, :1]) < .30)
    s, x, hems = trousers(w, P, F, uv, hem, man, Q, folk, pic, q, nq, sh); Ws = follow_trousers(man, Q, s, x, w['legs'].get('rides')); s = dict(s, P=x, apart=True); pants = Solid(x, s['F'])
    t, xt, w_, neck = top_of(w, P, made, F, uv, hem, man, M, Q, folk, pants, pic, q, nq, sh); r = neck; p = xt[r]; v = np.linalg.svd(p - p.mean(0))[2][2]; Wt = together(t['F'], xt, follow_top(man, Q, t, xt, w_, w))
    s, x, Ws, _ = turned_in(s, x, Ws, np.zeros(len(x)), deep=.012, below=.4); t, xt, Wt, w_ = lined(*turned_in(t, xt, Wt, w_, below=1.25)); im = dict(img=sh.whole(), img_at=(0., 0., DOTS), cuts=True); print('their sheets: %d by %d dots' % im['img'].shape[1::-1]); out = dict(shorts=dict(s, x=x, W=four(Ws), **im, again=True), shirt=dict(t, x=xt, w=w_, W=four(Wt), collar=(p.mean(0), v * np.sign(v[1])), long='cuffs' not in w, **({'up': w['arm']['up']} if 'up' in w['arm'] else {}), **({'over': w['over'](q)} if 'over' in w else {}), **im))      # (over: what of him hangs outside it)
    whole_ = dict(all_, made=all_['made'] + w.get('here', 0.)); [out.update({n: f(whole_, old, pic, man, M, q, man.W[man.one][:, man.arms].sum(1))}) for n, f in w.get('more', {}).items()]; [out.update({n: f(out, whole_, old, pic, man, M)}) for n, f in w.get('then', {}).items()]; return out
