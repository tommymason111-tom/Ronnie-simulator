# SOMEBODY WHOSE OWN CLOTHES FIT CLOSE (Chloe): their size is read through them. An ordinary body of their height and build (body2/whole.py parent() and fit()), each part of it brought to their original's own outline, a cloth's thickness in (people.py: trunk, legs, upper), with their own head and neck, and their own shoes round a made ankle.
# She wears a plain high-necked sports vest and cycling shorts in every model and picture: part of the body from the first step, drawn taut and smooth, nothing under them.
import numpy as np
import whole as W2, skin
from body import V3, unit, smooth, Pch, section, girth, lap
from geo import split, ringloop, take, join, keep_side, mesh, facing, denser, colours, tris
def drape(b, arms, rest, C, thick=.004, lo=1.165, hi=1.30):
    """the vest: the smooth fall of their own close top all round them, a cloth's thickness in, in place of the made body's own chest (nothing of it is left)"""
    from scipy.ndimage import gaussian_filter1d; from scipy.interpolate import RegularGridInterpolator; from geo import hits
    T = np.array(C['trunk']); mid = Pch(list(T[:, 0]) + [1.40], list((T[:, 2] + T[:, 3]) / 2) + [-.03]); k = (np.abs(rest['P'][:, 0]) < .21) & (rest['P'][:, 1] > .98) & (rest['P'][:, 1] < 1.46); F = rest['F'][k[rest['F']].all(1)]; ys = np.arange(1.0, 1.401, .01); th = np.arange(0, 360, 4.); R = np.full((len(ys), len(th)), np.nan)
    for i, y in enumerate(ys): d = np.stack([np.sin(np.radians(th)), 0 * th, np.cos(np.radians(th))], 1); R[i] = hits(np.tile([0, y, float(mid(y))], (len(th), 1)), d, rest['P'], F)
    side = np.abs(np.sin(np.radians(th))) > .80; R[np.ix_(ys > 1.235, side)] = np.nan      # (where the sleeves are: carried up from below)
    for a in range(len(th)): v = R[:, a]; ok = ~np.isnan(v); R[:, a] = np.interp(ys, ys[ok], v[ok])
    R = (R + R[:, (-np.arange(len(th))) % len(th)]) / 2; R = gaussian_filter1d(gaussian_filter1d(R, 2.6, axis=1, mode='wrap'), 1.7, axis=0, mode='nearest') - thick; f = RegularGridInterpolator((ys, np.r_[th, 360.]), np.c_[R, R[:, :1]], bounds_error=False, fill_value=None)
    P = b['P'].copy(); L = lap(len(P), b['F']); y = P[:, 1]; a_ = np.abs(np.sin(np.arctan2(P[:, 0], P[:, 2] - mid(np.clip(y, 1., 1.4))))); w = smooth((y - lo + .05) / .08) * (1 - smooth((y - hi) / .06)) * (1 - smooth((arms - .10) / .35)) * (1 - smooth((a_ - .80) / .15) * smooth((y - 1.19) / .05))
    for _ in range(12): w = w + .5 * (L @ w)
    for n in (30, 20, 10, 0):
        c = np.stack([0 * y, P[:, 1], mid(np.clip(P[:, 1], 1., 1.4))], 1); r = P - c; an = np.degrees(np.arctan2(r[:, 0], r[:, 2])) % 360; q = c + np.stack([np.sin(np.radians(an)), 0 * an, np.cos(np.radians(an))], 1) * f(np.stack([np.clip(P[:, 1], 1., 1.4), an], 1))[:, None]; P = P + w[:, None] * (q - P)
        for _ in range(n): P = P + (.5 * smooth(w * 3))[:, None] * (L @ P)
    return dict(b, P=P)
def again(b, Q, C, rest):
    """the cloth once more as she stands: the vest on her own top's fall again (the arms' turning down has pulled at it), then all of it evened"""
    F = b['F']; low = Q[:, 1].min(); body = np.zeros(len(Q), bool); body[np.unique(F[b['tag'] == 'body'])] = 1; arms = b['W'][:, W2.ARMCOLS].sum(1); arms = np.where(body, arms, 1.); Q = drape(dict(b, P=Q), arms, rest, C)['P']; y = Q[:, 1] - low; on = body * (1 - smooth((arms - .25) / .35)) * smooth((y - C['hem'] + .03) / .05) * (1 - smooth((y - C['neck'][1] + .05) / .04)); L = lap(len(Q), F)
    for _ in range(8): Q = Q + (.5 * on)[:, None] * (L @ Q); Q = Q - (.52 * on)[:, None] * (L @ Q)
    for _ in range(3): Q = Q + (.4 * on)[:, None] * (L @ Q)
    return Q
def of_legs(P, F, y, q):
    z = section(P, F, V3(0, y, 0), V3(0, 1, 0)); z = z[z[:, 0] * q > 0]; a, b = z.min(0), z.max(0); return (a[0] + b[0]) / 2 * q, (a[2] + b[2]) / 2, b[0] - a[0], b[2] - a[2]
def through(b, wa, C):
    """the trunk, legs and upper arms brought to their own sizes, by height (and along the arm)"""
    P = b['P'].copy(); F = b['F']; x, y, z = P.T; tr = (wa < .5); FT = F[tr[F].all(1)]; T = np.array(C['trunk']); ys = T[:, 0]; sec = [section(P, FT, V3(0, v, 0), V3(0, 1, 0)) for v in ys]; p = np.array([[np.abs(s[:, 0]).max(), s[:, 2].min(), s[:, 2].max()] for s in sec]); top = ys[-1]
    at = lambda v, a: Pch(list(ys), list(a))(np.clip(v, ys[0], ys[-1])); w, bk, fr = (at(y, T[:, i]) for i in (1, 2, 3)); w0, b0, f0 = (at(y, p[:, i]) for i in (0, 1, 2)); up = 1 - smooth((y - top) / .10); m0, m1 = (b0 + f0) / 2, (bk + fr) / 2
    X = x * (1 + (w / w0 - 1) * up); Z = z + ((m1 + (z - m0) * np.where(z > m0, (fr - m1) / (f0 - m0), (bk - m1) / (b0 - m0))) - z) * up; X, Z = np.where(tr, X, x), np.where(tr, Z, z)      # (the arms are carried by what their shoulder does: none here, the joint stays)
    L = np.array(C['legs']); yl = L[:, 0]; g = np.array([np.mean([of_legs(P, FT, v, q) for q in (1, -1)], 0) for v in yl]); al = lambda a: Pch(list(yl), list(a))(np.clip(y, yl[0], yl[-1])); cx, cz, lw, ld = (al(L[:, i]) for i in (1, 2, 3, 4)); c0, z0, w1, d1 = (al(g[:, i]) for i in range(4)); s = np.sign(x)
    XL = s * (cx + (np.abs(x) - c0) * lw / w1); ZL = cz + (z - z0) * ld / d1; u = smooth((y - C['fork'] + .07) / .09); X, Z = np.where(tr, XL * (1 - u) + X * u, X), np.where(tr, ZL * (1 - u) + Z * u, Z); P = np.c_[X, y, Z]
    a = V3(np.sin(np.radians(W2.OUT)), -np.cos(np.radians(W2.OUT)), 0); U = np.array(C['upper_round']); out = {}
    for q in (1, -1):
        m = V3(q, 1, 1); on = (wa > .5) & (x * q > 0); r = P * m - C['shoulder']; t = r @ a; k = t / C['upper']; Fa = F[on[F].all(1)]; g0 = [100 * girth(section(P * m, Fa, C['shoulder'] + a * C['upper'] * v, a), a) for v in U[:, 0]]; f = Pch(list(U[:, 0]), list(U[:, 1] / np.array(g0)))(np.clip(k, U[0, 0], U[-1, 0])); f = 1 + (f - 1) * smooth((k + .10) / .42); e = r - t[:, None] * a; hold = (smooth((wa - .1) / .8) * (x * q > 0))[:, None]; P = P * (1 - hold) + hold * (C['shoulder'] + t[:, None] * a + e * f[:, None]) * m; out[q] = np.round(g0, 1).tolist()
    print('upper arm, the shape before, cm round', out[1]); return dict(b, P=P)
def shoe(rest, pic, C, q, sd):
    """one of their own shoes, cut off along its own top edge, turned in at the top and closed inside"""
    c = rest['P'][rest['F']]; s = take(rest, ((c[:, :, 0] * q > .003) & (c[:, :, 1] < C.get('shoe_upto', .17))).all(1)); s['tag'][:] = 'leg';
    c0 = V3(C['ankle'][0] * q, 0, C['ankle'][2]); an = lambda P: np.degrees(np.arctan2(P[:, 2] - c0[2], (P[:, 0] - c0[0]) * q)) % 360; th = np.arange(0, 360, 5.); ys = np.arange(.068, .150, .0015); top = np.zeros(len(th)); d = np.stack([np.cos(np.radians(th)) * q, 0 * th, np.sin(np.radians(th))], 1)
    # (where the shoe's white stops, going up, all round the ankle)
    up = np.array([seen(c0 + [0, y, 0], d, s, pic) for y in ys]); white = (up[:, :, 0] < 1.35 * up[:, :, 2]) & (up[:, :, 2] < 1.30 * up[:, :, 0])
    for a in range(len(th)): bad = np.where(~white[:-2, a] & ~white[1:-1, a] & ~white[2:, a])[0]; top[a] = ys[bad[0]] if len(bad) else ys[-1]
    from scipy.ndimage import gaussian_filter1d, median_filter; top = gaussian_filter1d(median_filter(top, 5, mode='wrap'), 1.6, mode='wrap') - .003; top = Pch([-90, 0, 90, 180, 270, 360, 450], [C['shoe_top'][i % 4] for i in (3, 0, 1, 2, 3, 0, 1)])(th) if 'shoe_top' in C else top; print('shoe', sd, 'top edge at the outside, front, inside, back, cm:', np.round(100 * top[[0, 18, 36, 54]], 1)); line = lambda P: np.interp(an(P), np.r_[th, 360.], np.r_[top, top[0]])
    s = denser(s, np.abs(s['P'][:, 1] - line(s['P'])) < .018, .005, 'leg'); f = line(s['P']) - s['P'][:, 1]; far = np.hypot(s['P'][:, 0] - c0[0], s['P'][:, 2] - c0[2]) > .075; far &= 'shoe_top' not in C; f = np.where(far & (s['P'][:, 1] < .11), np.maximum(f, .01), f)
    s, f = split(s, f, .10); s = W2.biggest(take(s, (f[s['F']].sum(1) > 0))); F = s['F']; E = np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]; ec, inv, n = np.unique(np.sort(E, 1), axis=0, return_inverse=True, return_counts=True); B = E[n[inv.ravel()] == 1]; loops = sorted(ringloop(s), key=len); l = np.array(loops[-1]); B = B[np.isin(B, l).all(1)]; P = s['P']; c = P[l].mean(0); W = None
    # (its top edge evened: a hem, not a row of teeth)
    nx = {a: b for a, b in B}; o = [l[0]]
    while len(o) < len(nx) and nx[o[-1]] != o[0]: o.append(nx[o[-1]])
    o = np.array(o); r = P[o].copy()
    for _ in range(12): r = r + .5 * ((np.roll(r, 1, 0) + np.roll(r, -1, 0)) / 2 - r)
    P[o] = r; rings = [o]; N = len(P); new = []; add = []
    for f_, d in C.get('shoe_in', ((.95, -.002), (.88, -.012), (.74, -.032))): v = c + (r - c) * [f_, 0, f_]; v[:, 1] = r[:, 1] + d; new.append(v); rings.append(N + np.arange(len(o))); N += len(o)
    for a, b in zip(rings[:-1], rings[1:]):
        for i in range(len(o)): j = (i + 1) % len(o); add += [[a[j], a[i], b[i]], [a[j], b[i], b[j]]]
    F2 = np.array(add); z = lambda s_, v: np.r_[s_, np.broadcast_to(v, (len(F2), 3, np.shape(v)[-1]))]; s = dict(P=np.r_[P, np.concatenate(new)], F=np.r_[F, F2], uv=z(s['uv'], pic.white), col=z(s['col'], C.get('shoe_inside', V3(.52, .52, .55))), W=None, tag=np.array(['shoe'] * (len(F) + len(F2)), object))
    if 'shoe_not' in C: k = np.where((s['P'][s['F']][:, :, 1].mean(1) > min(C['shoe_top']) - .03) & np.r_[(lambda v: v[:, 2] > C['shoe_not'] * v[:, 0])(pic.at(s['uv'][:len(F)]).mean(1)), np.zeros(len(F2), bool)])[0]; s['uv'][k] = pic.white; s['col'][k] = C.get('shoe_edge', V3(.66, .66, .69)); print('shoe', sd, 'cloth on its edge made the shoe\'s own colour:', len(k), 'triangles')      # (shoe_edge: that colour, white unless it says. shoe_not: this much bluer than it's red is the jeans', not the shoe's)
    p = s['P'].copy(); p[:, 0] *= q
    W = np.zeros((len(p), len(W2.BN))); toe = smooth((p[:, 2] - C['ball']) / .05); W[:, W2.AT['foot_' + sd]] = 1 - toe; W[:, W2.AT['toe_' + sd]] = toe
    if 'sock_bend' in C: lo, hi = C['sock_bend']; t = smooth((p[:, 1] - lo) / (hi - lo)); W *= (1 - t)[:, None]; W[:, W2.AT['shin_' + sd]] += t      # (their own sock comes with the shoe: from the one height to the other it goes over from the foot to the shin)
    return dict(s, W=W), r[:, 1].min()
def taut(b, P, on, n, front=None):
    """cloth over it: drawn straight over every hollow (it only moves outwards), then evened"""
    F = b['F']; L = lap(len(P), F[(on > 0)[F].all(1)]); N = facing(b, P); p = P.copy()
    for _ in range(n): p = p + (.5 * on)[:, None] * (L @ p); o = ((p - P) * N).sum(1); p = p - np.minimum(o, 0)[:, None] * N
    for _ in range(max(8, n // 6)): p = p + (.5 * on)[:, None] * (L @ p)
    return p
def pressed(w):
    """the vest ironed once more, waist to shoulders, its edges where they are"""
    from scipy.spatial import cKDTree
    m, Q = w['m'], w['Q'].copy(); F = m['F']; v = np.unique(F[m['tag'] == 'trunks']); on = np.zeros(len(Q)); on[v] = 1; e = np.intersect1d(v, np.unique(F[m['tag'] != 'trunks'])); on *= smooth(cKDTree(Q[e]).query(Q)[0] / .02) * smooth((Q[:, 1] - Q[:, 1].min() - .96) / .05); k = np.where(on > .01)[0]
    # (each place put on the smooth curve through the cloth round it, weighed by area: evening it point by point leaves whatever has more points in it standing out)
    for r in (.030, .024):
        c = Q[F]; ar = np.linalg.norm(np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]), axis=1); g = np.isin(m['tag'], ['trunks']); a = np.zeros(len(Q)); [np.add.at(a, F[g][:, n], ar[g]) for n in range(3)]; N = facing(m, Q); t = cKDTree(Q[v]); mv = np.zeros(len(Q))
        for i, near in zip(k, t.query_ball_point(Q[k], 1.7 * r)):
            u = v[near]; d = Q[u] - Q[i]; n = N[i]; ok = N[u] @ n > .2; d, u = d[ok], u[ok]; e1 = unit(np.cross(n, [0, 1, .1])); e2 = np.cross(n, e1); X, Y, Z = d @ e1, d @ e2, d @ n; q = np.sqrt(a[u] * np.exp(-1.5 * (d ** 2).sum(1) / r ** 2)); mv[i] = np.linalg.lstsq(np.c_[np.ones(len(u)), X, Y, X * X, X * Y, Y * Y] * q[:, None], Z * q, rcond=None)[0][0]
        Q = Q + (on * np.clip(mv, -.006, .006))[:, None] * N
    from arms import stood, rebound; return rebound(w, Q, stood(w))
def plain(m, Q):
    """nothing drawn or written unless the vest's front is plain: how far (mm) any place on it stands proud of the smooth curve through the cloth round it, within 1.2 cm and within 2.5 (its edges left out)"""
    from scipy.spatial import cKDTree
    F = m['F']; v = np.unique(F[m['tag'] == 'trunks']); on = np.zeros(len(Q), bool); on[v] = 1; N = facing(m, Q); y = Q[:, 1] - Q[:, 1].min(); b = np.where(on & (y > 1.08) & (y < 1.36) & (Q[:, 2] > .03) & (np.abs(Q[:, 0]) < .135))[0]; t = cKDTree(Q[b]); far = cKDTree(Q[np.intersect1d(v, np.unique(F[m['tag'] != 'trunks']))]).query(Q[b])[0] > .03; o = []
    for name, up, lim in (('chest', y[b] < 1.305, (.5, 2.)), ('collarbones to shoulders', y[b] >= 1.305, (.8, 2.))):
        for r, l in zip((.012, .025), lim):
            w, at = 0., None
            for i in b[far & up]:
                d = Q[b[t.query_ball_point(Q[i], 2.2 * r)]] - Q[i]; g = np.linalg.norm(d, axis=1) > r
                if g.sum() < 14: continue
                n = N[i]; e1 = unit(np.cross(n, [0, 1, .1])); e2 = np.cross(n, e1); X, Y, Z = d[g] @ e1, d[g] @ e2, d[g] @ n; h = -1000 * np.linalg.lstsq(np.c_[np.ones(g.sum()), X, Y, X * X, X * Y, Y * Y], Z, rcond=None)[0][0]; w, at = (h, Q[i]) if h > w else (w, at)
            print(f'the vest, {name}: stands proud of its own smooth curve within {100 * r:.1f} cm by {w:.2f} mm at most (limit {l})', None if at is None else np.round(at, 3).tolist()); o.append(w < l)
    assert all(o), 'the vest is not plain: nothing written'
def seen(o, d, m, pic, keep=None):
    """the colour of the outermost skin or cloth from o along each d (black: nothing there)"""
    F = m['F']; G = np.arange(len(F)) if keep is None else keep; A = m['P'][F[G]]; a = A[:, 0]; e1, e2 = A[:, 1] - a, A[:, 2] - a; h = np.cross(d[:, None], e2[None]); de = (e1[None] * h).sum(2); iv = 1 / np.where(np.abs(de) < 1e-14, 1e9, de); s = o - a; u = (s[None] * h).sum(2) * iv; qv = np.cross(s, e1); v = (d @ qv.T) * iv; t = (e2 * qv).sum(1)[None] * iv; t = np.where((u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6) & (t > .01), t, -1); j = t.argmax(1); g = np.arange(len(d)); uu, vv = u[g, j], v[g, j]; T = m['uv'][G[j]]; return pic.at(T[:, 0] * (1 - uu - vv)[:, None] + T[:, 1] * uu[:, None] + T[:, 2] * vv[:, None], False) * (t[g, j] > 0)[:, None]
def tattoos(C, rest, pic):
    """the lines on their own arms, read off their original's picture: how dark at (which side, how far down the arm, how far round it)"""
    if 'whole' in C['ink']: return sleeve_of_ink(C, rest, pic)
    from scipy.ndimage import grey_closing, grey_dilation, gaussian_filter, map_coordinates, zoom; import bake; P, F = rest['P'], rest['F']; o = {}; ph = np.arange(-40., 110., .25); P_ = type('Smooth', (), {'at': lambda s, uv, soft=False: bake.sample(pic.a, uv)})(); ay, az = C['ink']['axis']
    for sd, q in (('l', 1), ('r', -1)):
        G = np.where((P[F][:, :, 0] * q).min(1) > .18)[0]; A = P[F[G]] * [q, 1, 1]; arm = dict(P=P * [q, 1, 1], F=F[G], uv=rest['uv'][G])
        for lo, hi in C['ink'][sd]:
            xs = np.arange(lo - .01, hi + .01, .0002); I = np.zeros((len(xs), len(ph))); d = np.stack([0 * ph, np.sin(np.radians(ph)), np.cos(np.radians(ph))], 1)
            for i, x in enumerate(xs): I[i] = np.log(np.maximum(seen(V3(x, ay, az), d, arm, P_, np.where((A[:, :, 0].min(1) <= x) & (A[:, :, 0].max(1) >= x))[0]) @ [.3, .59, .11], .02))
            # (each line's skin is the brightest round it; a line is where it's darker than about half its own middle, with a clean edge and one even darkness along it: their picture has them two dots wide)
            I = gaussian_filter(I, (3, 1.6)); up = gaussian_filter(grey_closing(I[::3, ::2], size=(13, 17)), 2); D = np.clip(zoom(up, (I.shape[0] / up.shape[0], I.shape[1] / up.shape[1]), order=1) - I, 0, 2); top = grey_dilation(gaussian_filter(D, 2), size=(21, 13)); D = smooth((D / np.maximum(top, .16) - .47) / .22) * smooth((D - .08) / .06) * np.clip(1.15 * gaussian_filter(D * (D > .5 * top) * (D > .12), (24, 16)) / np.maximum(gaussian_filter(((D > .5 * top) & (D > .12)) * 1., (24, 16)), 1e-3), .62, 1.5)
            D *= np.minimum(1, np.minimum(np.arange(len(xs)), np.arange(len(xs))[::-1]) / 36)[:, None]; o.setdefault(sd, []).append((xs, D)); print('tattoo', sd, (lo, hi), 'share dark', round(float((D > .15).mean()), 3), 'how dark', round(float(np.median(D[D > .4])), 2))
    S_, up, el, fo = C['ink']['from'], C['arm']['up'], C['elbow'][0], C['arm']['fore']
    def ink(side, down, a):
        x = np.where(down <= 1, S_ + down * up, S_ + up + (down - 1) * fo); r = np.zeros(len(x))
        for sd, q in (('l', 1), ('r', -1)):
            for xs, D in o[sd]: k = np.where((side * q > 0) & (x > xs[0]) & (x < xs[-1]) & (a > ph[0]) & (a < ph[-1]))[0]; r[k] = np.maximum(r[k], map_coordinates(D, [(x[k] - xs[0]) / .0002, (a[k] - ph[0]) / .25], order=1))
        return r
    return ink
def sleeve_of_ink(C, rest, pic):
    """an arm tattooed all the way round (ink's whole: each side's stretch of it): its picture as it is, colour and all, against the plain skin of the other arm; mirrored on past both ends, faded out above, so no edge shows under a cuff"""
    from scipy.ndimage import gaussian_filter, map_coordinates; import bake; P, F = rest['P'], rest['F']; k = C['ink']; ay, az = k['axis']; ph = np.arange(-180., 180., .5); P_ = type('Smooth', (), {'at': lambda s, uv, soft=False: bake.sample(pic.a, uv)})(); d = np.stack([0 * ph, np.sin(np.radians(ph)), np.cos(np.radians(ph))], 1); o = {}
    def round_it(q, xs):
        G = np.where((P[F][:, :, 0] * q).min(1) > .18)[0]; A = P[F[G]] * [q, 1, 1]; arm = dict(P=P * [q, 1, 1], F=F[G], uv=rest['uv'][G]); return np.stack([seen(V3(x, ay, az), d, arm, P_, np.where((A[:, :, 0].min(1) <= x) & (A[:, :, 0].max(1) >= x))[0]) for x in xs])
    for sd, q in (('l', 1), ('r', -1)):
        if sd not in k['whole']: continue
        lo, hi = k['whole'][sd]; xs = np.arange(lo, hi, .0004); I = np.log(np.maximum(round_it(q, xs), .01)); plain = np.median(np.log(np.maximum(round_it(-q, xs[::10]), .01)), (0, 1)); D = plain - I; D = D - gaussian_filter(D.mean(2), (20, 60), mode=('nearest', 'wrap'))[..., None] * .35 + .35 * float(D.mean()); o[q] = (xs, np.clip(D, -.12, 1.6)); print('tattoo all round', sd, (lo, hi), 'darker by', D.mean((0, 1)).round(2), 'plain skin', np.exp(plain).round(3))      # (.35: some of the light and shade painted in taken out)
    S_, up, fo = k['from'], C['arm']['up'], C['arm']['fore']
    def ink(side, down, a):
        x = np.where(down <= 1, S_ + down * up, S_ + up + (down - 1) * fo); r = np.zeros((len(x), 3))
        for q, (xs, D) in o.items():
            n = len(xs); u = (x - xs[0]) / .0004; j = np.where((side * q > 0) & (u > -n * .8) & (u < n * 1.3))[0]; w = np.abs(u[j]); w = np.where(w > n - 1, 2 * (n - 1) - w, w); c = np.stack([map_coordinates(np.concatenate([D, D[:, :1]], 1)[..., i], [w, ((a[j] + 180) % 360) / .5], order=1, mode='nearest') for i in range(3)], 1); r[j] = c * (smooth((u[j] + n * .8) / (.35 * n)) * smooth((n * 1.10 - u[j]) / (.10 * n)))[:, None]
        return r
    return ink
def wear(b, Q, C, I):
    """where the vest and shorts are: over 0 inside them. Up to under the neck, down to above the knee, round the arms"""
    y = Q[:, 1] - Q[:, 1].min(); arm = b['W'][:, W2.ARMCOLS].sum(1); L = lap(len(Q), b['F'][b['tag'] == 'body']); o, d = I['joins']['head']
    for _ in range(70): arm = arm + .5 * (L @ arm)
    return np.minimum.reduce([np.maximum(-((Q - o) @ d) - C['neckline'], np.hypot(Q[:, 0] - o[0], Q[:, 2] - o[2]) - .078), y - C['hem'], (.40 - arm) * .10])
def ordinary(C, src, log=print):
    """long trousers and loose clothes (people.py: long=True): an ordinary body of their height and build, whole, between their own head and neck and their own shoes; its own arms till the approved ones go on. Below the knee it wears a dark sock"""
    hd, rest, M, pic = src; F = tris(M[1]); Pb, wa = W2.fit(M, C); b = mesh(Pb, F, W=W2.weights(M[3], len(Pb)), tag='body'); b = take(b, np.ones(len(F), bool)); b['uv'][:] = pic.white; cx = C['cx']
    if 'legs_under' in C and not C.get('plain'):      # (slimmer by this share, from the one height up to the other, about their own bones: nobody sees them, and tight leggings lie where the original's do)
        k, lo, hi = C['legs_under']; p = b['P']; j = np.array([C['ankle'], C['knee'], C['hip']]); sx = np.sign(p[:, 0]); at = np.stack([np.interp(p[:, 1], j[:, 1], j[:, 0]) * sx, p[:, 1], np.interp(p[:, 1], j[:, 1], j[:, 2])], 1); g = (1 - k) * (1 - smooth((p[:, 1] - lo) / (hi - lo))) * (1 - b['W'][:, W2.ARMCOLS].sum(1)); b['P'] = p + (at - p) * g[:, None]
    nk = C['neck'] - [cx, 0, 0]; nd = V3(0, np.cos(np.radians(C['tilt'])), np.sin(np.radians(C['tilt'])))
    h = dict(hd, P=hd['P'] - [cx, 0, 0], W=np.where(np.arange(len(W2.BN)) == W2.AT['head'], 1., 0.) * np.ones((len(hd['P']), 1))); t = smooth(((h['P'] - nk) @ nd) / .05)[:, None]; h['W'] = h['W'] * t + (1 - t) * np.eye(len(W2.BN))[W2.AT['neck']]
    curls = []
    if C.get('curls'): h, hair = W2.hanging(h, nk, nd, log); curls = [hair]
    b = W2.joined(b, h, 'head', nk, nd, lambda P: (P[:, 1] > C['shoulder'][1] + .05) & (np.abs(P[:, 0]) < .125), .075, pic.white, log); lean = C.get('lean', (0., 1., 0.)); b['P'] = b['P'] + V3(1, 0, 0) * (lean[2] * smooth((lean[1] - b['P'][:, 1]) / (lean[1] - lean[0])))[:, None]      # (lean: (from, to, how far) both shins to one side, down to where their original's shoes really stand)
    if C.get('plain'): import plainlegs; b, maps, el, a = plainlegs.legs(b, C, log); b = W2.rejoined(b, curls[0], log) if curls else b; return b, dict(maps=maps, joins={'head': (nk, nd)}, elbow=el, arm=a, curls=bool(curls))      # (PLAIN=1: their own bare legs and feet, no shoes: tools/rig/plain)
    if 'lean' in C: k = .22 * smooth((.155 - b['P'][:, 1]) / .05); q = V3(1, 0, 0) * (np.sign(b['P'][:, :1] - lean[2]) * C['ankle'][0] + lean[2]) + [0, 0, C['ankle'][2]]; b['P'] = b['P'] + ((q - b['P']) * [1, 0, 1]) * k[:, None]      # (and drawn in at the ankle, so none of it stands out of the shoe)
    b = keep_side(b, b['P'][:, 1] - C['cut_leg']); c = b['P'][b['F']].mean(1); sock = (c[:, 1] < C['sock_top']) & (b['tag'] == 'body'); b['tag'][sock] = 'sock'; b['col'][sock] = C.get('sock', V3(.030, .030, .034)); maps, parts = {}, [b]
    for sd, q in (('l', 1), ('r', -1)): maps[sd], el, a = W2.forearm(C, q); to = C.get('shoe_shift', V3(0, 0, 0)) * [q, 1, 1] - [cx, 0, 0]; early = C.get('shoe_first'); s, lo = shoe(dict(rest, P=rest['P'] + to) if early else rest, pic, C, q, sd); s['P'] = s['P'] + (0 if early else to); parts.append(s); log('shoe', sd, len(s['F']), 'triangles, its top edge lowest at', round(100 * lo, 1))      # (shoe_first: put where he stands before it's cut, so `ankle` is its middle)
    b = join(parts); b = W2.rejoined(b, curls[0], log) if curls else b; return b, dict(maps=maps, joins={'head': (nk, nd)}, elbow=el, arm=a, curls=bool(curls))
def build(C, src, log=print):
    hd, rest, M, pic = src; F = tris(M[1]); Pb, wa = W2.fit(M, C); b = mesh(Pb, F, W=W2.weights(M[3], len(Pb)), tag='body'); u = np.unique(F); wa = wa[u]; b = take(b, np.ones(len(F), bool)); arms = b['W'][:, W2.ARMCOLS].sum(1); b = through(b, arms, C)
    # (smooth from the first: chest, back, waist and hips are cloth)
    y = b['P'][:, 1]; cloth = (1 - smooth((arms - .15) / .3)) * smooth((y - C['knee'][1] - .10) / .08) * (1 - smooth((y - C['neck'][1] + .07) / .03)); b['P'] = taut(b, b['P'], cloth * smooth((y - .97) / .05), 160); b = drape(b, arms, rest, C); b['P'] = taut(b, b['P'], cloth * (1 - smooth((y - 1.05) / .05)) * smooth((y - C['fork'] + .02) / .05), 120); b = drape(through(b, arms, C), arms, rest, C); b['P'] = b['P'] + (.5 * cloth)[:, None] * (lap(len(b['P']), b['F']) @ b['P'])
    Q = b['P']; FT = b['F'][(arms < .5)[b['F']].all(1)]; T = np.array(C['trunk']); got = [(lambda s: (round(100 * np.abs(s[:, 0]).max(), 1), round(100 * s[:, 2].min(), 1), round(100 * s[:, 2].max(), 1)))(section(Q, FT, V3(0, v, 0), V3(0, 1, 0))) for v in T[:, 0]]; log('trunk, half width/back/front, cm: asked, got', [(round(float(a[0]), 2), np.round(100 * a[1:], 1).tolist(), [float(x) for x in g]) for a, g in zip(T, got)])
    nk = C['neck'] - [C['cx'], 0, 0]; nd = V3(0, np.cos(np.radians(C['tilt'])), np.sin(np.radians(C['tilt']))); h = dict(hd, P=hd['P'] - [C['cx'], 0, 0], W=np.where(np.arange(len(W2.BN)) == W2.AT['head'], 1., 0.) * np.ones((len(hd['P']), 1))); t = smooth(((h['P'] - nk) @ nd) / .05)[:, None]; h['W'] = h['W'] * t + (1 - t) * np.eye(len(W2.BN))[W2.AT['neck']]
    b['uv'][:] = pic.white; b = W2.joined(b, h, 'head', nk, nd, lambda P: (P[:, 1] > C['shoulder'][1] + .05) & (np.abs(P[:, 0]) < .125), .075, pic.white, log)
    if C.get('plain'): import plainlegs; b, maps, el, a = plainlegs.legs(b, C, log); return b, dict(maps=maps, joins={'head': (nk, nd)}, elbow=el, arm=a)
    b = keep_side(b, b['P'][:, 1] - C['cut_leg']); maps = {}; el = a = None; parts = [b]
    for sd, q in (('l', 1), ('r', -1)): maps[sd], el, a = W2.forearm(C, q); s, lo = shoe(rest, pic, C, q, sd); s['P'][:, 0] -= C['cx']; parts.append(s); log('shoe', sd, len(s['F']), 'triangles, its top edge lowest at', round(100 * lo, 1))
    return join(parts), dict(maps=maps, joins={'head': (nk, nd)}, elbow=el, arm=a)
