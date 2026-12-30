# THEIR OWN HANDS, HANGING AS A REAL PERSON'S DO: takes a body that's standing, turns its forearms the right way round, and puts on, past the wrist, the hand handfit.py made their size
# (their own skin's colour on it), bent to relaxed.json's angles. The arm keeps its own skin; the two run into each other just above the wrist.
import json, os, numpy as np, skin, handpose as H, handfit as FT
from geo import *
from scipy.spatial import cKDTree
RELAXED = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/relaxed.json'))
PLANE = {'thumb': None}
def nail_dirs(T):
    """which way each digit's nail faces: the flattest patch of its last bone's back"""
    N = skin.normals(T['P'], T['F']); o = {}
    for d, (ix, x) in H.nails(T).items(): n = N[ix]; n = unit(n - (n @ x)[:, None] * x); e = unit(np.cross(x, [.3, .1, .9])); vs = [np.cos(t) * e + np.sin(t) * np.cross(x, e) for t in np.linspace(0, 2 * np.pi, 72, endpoint=False)]; o[d] = max(vs, key=lambda v: np.exp(-((1 - n @ v) / .02) ** 2).sum())
    return o
def whose(sizes):
    """one pair of hands: both sides' sizes evened (a scan's two hands differ more than a person's do)"""
    k = sizes[0]; return {n: float(np.exp(np.mean([np.log(s[n]) for s in sizes]))) for n in k}
def standing_frame(down, a):
    """the forearm's own frame as it hangs (left arm): down it, thumb side forwards, palm to the thigh, turned in by a"""
    x = unit(down); z = V3(-1, 0, 0); t = np.radians(a); z = V3(-np.cos(t), 0, -np.sin(t)); return H.frame(x, z)
def twist(P, elbow, wrist, deg, share):
    """the forearm rolled along its own length, nothing at the elbow, all of it by the wrist (as its two bones really do)"""
    d = wrist - elbow; l = np.linalg.norm(d); d = d / l; t = (P - elbow) @ d; g = np.radians(deg) * smooth((t / l - .02) / .96) * share; r = P - elbow - t[:, None] * d; return elbow + t[:, None] * d + r * np.cos(g)[:, None] + np.cross(d, r) * np.sin(g)[:, None]

def nail_at(T, B, d, own):
    """(along, across, how far out: 1 is the nail's edge) of every point against digit d's nail"""
    p, R3 = T['J'][d], B[d + '3']; r = (T['P'] - p[2]) @ R3; L = np.linalg.norm(p[3] - p[2]); w = np.ptp(r[(own > .5) & (r[:, 0] > .45 * L) & (r[:, 0] < .7 * L)][:, 1]) / 2; a0, a1 = L * (.44 if d == 'thumb' else .45), L * 1.0; u = (r[:, 0] - (a0 + a1) / 2) / ((a1 - a0) / 2); v = r[:, 1] / (w * .74); return u, v, (np.abs(u) ** 2.9 + np.abs(v) ** 3.2) ** (1 / 3.)
def bare_nails(T, B):
    """the template's own small nails smoothed away, so there's one nail on each digit, not two"""
    P, F = T['P'].copy(), T['F']; N = skin.normals(P, F); L = lap(len(P), F); w = np.zeros(len(P))
    for i, d in enumerate(H.DIG): own = H.sstep(((T['thumb'] if d == 'thumb' else T['fin'][:, i - 1]) - .35) / .3); u, v, f = nail_at(T, B, d, own); r = (P - T['J'][d][2]) @ B[d + '3']; w = np.maximum(w, own * (r[:, 0] > 0) * H.sstep((-(N @ B[d + '3'][:, 2]) + .35) / .3) * H.sstep((1.55 - f) / .35))
    for _ in range(26): P += (.5 * w)[:, None] * (L @ P); P -= (.505 * w)[:, None] * (L @ P)
    for _ in range(5): P += (.5 * w)[:, None] * (L @ P)
    return dict(T, P=P)

# ---- what's on a real hand's skin: nails, the creases it folds at, redder knuckles and tips, veins (worked out on the template, so the same places on everybody)
def marks(T, B, W):
    """by point: nail (0..1), its pale edge and half-moon, crease (0..1: dark thin lines), red (knuckles, tips, palm), up (mm the skin stands out: tendons and veins +, creases -)"""
    P, F, J = T['P'], T['F'], T['J']; N = skin.normals(P, F); n = len(P); o = {k: np.zeros(n) for k in ('nail', 'edge', 'moon', 'crease', 'red', 'up', 'rim')}; g = lambda x, s: np.exp(-.5 * (x / s) ** 2); fold = np.zeros(n)
    for i, d in enumerate(DIG_):
        own = T['thumb'] if d == 'thumb' else T['fin'][:, i - 1]; own = H.sstep((own - .35) / .3); R3 = B[d + '3']; p = J[d]; r = (P - p[2]) @ R3; L = np.linalg.norm(p[3] - p[2]); up = -(N @ R3[:, 2]); last = own * (r[:, 0] > 0)
        u, v, f = nail_at(T, B, d, own); top = H.sstep((up - .15) / .2) * last; o['nail'] = np.maximum(o['nail'], top * H.sstep((1.03 - f) / .09)); o['rim'] = np.maximum(o['rim'], top * g(f - 1.10, .07) * H.sstep((.75 - u) / .3)); o['edge'] = np.maximum(o['edge'], top * H.sstep((1.03 - f) / .09) * H.sstep((u + .10 * v ** 2 - .80) / .08)); o['moon'] = np.maximum(o['moon'], (d in ('thumb', 'index', 'middle')) * top * H.sstep((1.03 - f) / .09) * H.sstep((-.62 - u - .35 * v ** 2) / .12)); o['red'] += .55 * last * H.sstep((r[:, 0] / L - .55) / .4)
        for k in (1, 2):      # (the two joints past the knuckle: creases on the palm side, wrinkles over the back)
            x = unit(B[f'{d}{k}'][:, 0] + B[f'{d}{k + 1}'][:, 0]); t = (P - p[k]) @ x; bk = -(N @ B[f'{d}{k}'][:, 2]); wav = .0005 * np.sin(((P - p[k]) @ B[f'{d}{k}'][:, 1]) * 900 + i * 2 + k); pal = own * H.sstep((-bk + .1) / .5); bac = own * H.sstep((bk - .25) / .5)
            for at, s, h in (((-.0015, .0008, .75), (.0017, .0008, .6)) if (k == 1 and d != 'thumb') else ((0, .0009, .6),)): fold = np.maximum(fold, pal * h * g(t - at + wav, s))
            for at, h in ((-.0040, .5), (-.0018, .8), (.0006, .9), (.0030, .55)) if k == 1 and d != 'thumb' else ((-.0014, .55), (.0010, .6)): fold = np.maximum(fold, .55 * bac * h * g(t - at + wav * 1.4, .0006))
            o['red'] += (.75 if k == 1 else .4) * bac * g(t, .006)
        if d != 'thumb':      # (where the finger meets the palm)
            x = B[d + '1'][:, 0]; t = (P - p[0]) @ x; web = .46 * np.linalg.norm(p[1] - p[0]); fold = np.maximum(fold, own * H.sstep((N @ B[d + '1'][:, 2]) / .5) * .6 * g(t - web + .0004 * np.sin(P[:, 1] * 700), .0010)); o['red'] += .65 * H.sstep((-N[:, 2] - .2) / .5) * np.exp(-.5 * (((P - p[0] - [0.002, 0, 0])[:, :2] / .0075) ** 2).sum(1))
            a = V3(.012, .10 * p[0][1], 0); b = p[0]; q = np.clip((P[:, 0] - a[0]) / (b[0] - a[0]), 0, 1); y = a[1] + (b[1] - a[1]) * q; o['up'] += .55 * H.sstep((-N[:, 2] - .3) / .4) * g(P[:, 1] - y, .0022) * H.sstep((P[:, 0] - .035) / .03) * H.sstep((b[0] + .004 - P[:, 0]) / .012)
    pal = H.sstep((N[:, 2] - .15) / .4)
    def line(pts, s, h):
        nonlocal fold
        from scipy.interpolate import CubicSpline
        pts = np.array(pts, float); c = CubicSpline(np.arange(len(pts)), pts)(np.linspace(0, len(pts) - 1, 160)); tr = cKDTree(c); dd, ii = tr.query(P[:, :2]); q = ii / 159; ends = H.sstep(q / .12) * H.sstep((1 - q) / .25); fold = np.maximum(fold, pal * h * ends * g(dd, s))
    i0, m0, r0, l0, th = (J[d][0] for d in ('index', 'middle', 'ring', 'little', 'thumb')); line([[l0[0] + .000, l0[1] - .012], [r0[0] + .001, r0[1]], [m0[0] + .002, m0[1] - .002], [i0[0] + .008, i0[1] - .010]], .0014, .55); line([[i0[0] - .008, i0[1] + .011], [m0[0] - .018, m0[1] + .004], [r0[0] - .030, r0[1] + .002], [l0[0] - .038, l0[1] + .002]], .0014, .5); line([[i0[0] - .009, i0[1] + .010], [.066, .016], [.040, .001], [.018, .002]], .0015, .6)
    t = P[:, 0]; [o.__setitem__('crease', np.maximum(o['crease'], 0)) for _ in (0,)]; wr = H.sstep((N[:, 2] - .1) / .4); fold = np.maximum(fold, wr * np.maximum(.35 * g(t - .004 + 2.5 * P[:, 1] ** 2, .0012), .22 * g(t + .005 + 2 * P[:, 1] ** 2, .0012)))
    back = H.sstep((-N[:, 2] - .25) / .4)
    for pts, h in (([[.018, -.010], [.045, -.016], [.068, -.010], [.088, -.011]], .5), ([[.045, -.016], [.062, -.024], [.082, -.028]], .4), ([[.020, .012], [.046, .008], [.066, .013], [.090, .013]], .5), ([[.046, .008], [.060, .000], [.068, -.010]], .35)):
        from scipy.interpolate import CubicSpline
        pts = np.array(pts); c = CubicSpline(np.arange(len(pts)), pts)(np.linspace(0, len(pts) - 1, 120)); dd, ii = cKDTree(c).query(P[:, :2]); q = ii / 119; o['up'] += h * back * H.sstep(q / .2) * H.sstep((1 - q) / .2) * g(dd, .0016)
    o['crease'] = fold; o['up'] -= .26 * fold; o['up'] += -.26 * o['rim'] + .16 * o['nail']; o['red'] += .35 * pal * np.exp(-.5 * (((P[:, :2] - [.045, .030]) / [.02, .012]) ** 2).sum(1)) + .3 * pal * np.exp(-.5 * (((P[:, :2] - [.05, -.028]) / [.028, .010]) ** 2).sum(1)) + .4 * pal * H.sstep((P[:, 0] - .085) / .015) * (T['fin'].sum(1) < .5); return o
DIG_ = H.DIG
def painted_skin(base, K_):
    """a plain skin colour by point (linear) with the marks of a real hand on it"""
    red = np.clip(K_['red'], 0, 1.2)[:, None]; c = base * (1 + red * [.05, -.10, -.09]); c = c * (1 - K_['crease'][:, None] * [.20, .30, .30]) * (1 - K_['rim'][:, None] * [.10, .17, .17]); lum = c.mean(1, keepdims=True); nail = np.median(base, 0) * [1.16, 1.17, 1.22]; f = K_['nail'][:, None]; c = c * (1 - f) + nail * f; e = K_['edge'][:, None] * .75; c = c * (1 - e) + np.median(base, 0) * [1.22, 1.50, 1.75] * e; e = K_['moon'][:, None] * .35; c = c * (1 - e) + np.median(base, 0) * [1.18, 1.35, 1.5] * e; return np.clip(c, 0, .95)

# ---- their own colour, and the hand put on their arm
def own_colour(h, scan, pic, tone, share=.9):
    """their scan's own skin colour at each point of the new hand, its baked light and shade taken out; the fingers', where the scan is melted and shadowed, evened much more"""
    from whole import level
    s = level(scan, pic, np.ones(len(scan['P'])) * share, tone=tone); c = colours(s, pic); L = lap(len(c), s['F'])
    for _ in range(4): c = c + .5 * (L @ c)
    n = skin.normals(s['P'], s['F']); q = 1. if h['side'] > 0 else -1.; P, n = s['P'] * [q, 1, 1], n * [q, 1, 1]; n = n if h['side'] > 0 else n; Q = h['Q']; N = skin.normals(Q, h['F']); d, i = cKDTree(np.c_[P, n * .02]).query(np.c_[Q, N * .02], k=10); w = 1 / (d + .001) ** 2; w /= w.sum(1, keepdims=True); o = (c[i] * w[..., None]).sum(1); L = lap(len(o), h['F']); fin = h['fin'][:, None]
    for k in range(160): o = o + .5 * (L @ o) * np.where(k < 25, 1, fin)
    med = np.median(o[(h['fin'] < .2)], 0); far = np.abs(np.log(o / med)).max(1); o = med * (o / med) ** np.where(fin > .3, .55, .8); return o
def tapered(P, on, wr, R, long=.15, share=.75):
    """the forearm's last stretch running evenly down to the wrist: what bulges out past a straight taper there drawn in (a scan's low, faceted wrist reads as pinched)"""
    from scipy.interpolate import RegularGridInterpolator
    from scipy.ndimage import gaussian_filter
    ix = np.where(on)[0]; q = (P[ix] - wr) @ R; k = (q[:, 0] > -long - .02) & (q[:, 0] < .012); ix, q = ix[k], q[k]; nt, na = 18, 40; ts = np.linspace(-long, 0, nt); c = np.array([(lambda z: (z.max(0) + z.min(0)) / 2)(q[np.abs(q[:, 0] - t) < .009][:, 1:]) for t in ts]); c = c[0] + (c[-1] - c[0]) * np.linspace(0, 1, nt)[:, None]; cc = np.stack([np.interp(q[:, 0], ts, c[:, i]) for i in (0, 1)], 1); d = q[:, 1:] - cc; r = np.linalg.norm(d, axis=1); a = np.arctan2(d[:, 1], d[:, 0]); at = np.linspace(-np.pi, np.pi, na, endpoint=False); tr = cKDTree(np.c_[q[:, 0] / .010, np.cos(a) / .2, np.sin(a) / .2]); g = np.array([[r[(lambda i: i)(tr.query([t / .010, np.cos(x) / .2, np.sin(x) / .2], k=6)[1])].mean() for x in at] for t in ts]); g = gaussian_filter(g, (.8, 1.2), mode=('nearest', 'wrap'))
    lin = g[0] + (g[-1] - g[0]) * np.linspace(0, 1, nt)[:, None]; cut = np.maximum(g - lin, 0) * share; cut = gaussian_filter(cut, (1.2, 1.2), mode=('nearest', 'wrap')) * smooth(np.minimum(np.linspace(0, 1, nt) / .25, 1))[:, None]; f = RegularGridInterpolator((ts, np.r_[at, np.pi]), np.c_[cut, cut[:, 0]], bounds_error=False, fill_value=None); dr = f(np.c_[np.clip(q[:, 0], -long, 0), a]) * (q[:, 0] > -long); q[:, 1:] -= d / np.maximum(r, 1e-6)[:, None] * dr[:, None]; P = P.copy(); P[ix] = q @ R.T + wr; return P, float(dr.max())
def put(m, Q, BN, sd, elbow, wrist, thumbwards, hand, T, B, W, K_, A, pic, colour, cut=.020, tile=0, mean=MEAN):
    """m standing at Q with a new hand on side sd. elbow, wrist: where they stand; thumbwards: which way its thumb side faces now; hand: own_shape's points and joints -> (mesh, its points, what was done)"""
    q = 1 if sd == 'l' else -1; e = V3(q, 1, 1); m = dict(m, P=Q * e if q > 0 else Q * e); F0 = m['F'] if q > 0 else m['F'][:, ::-1]; flip = (lambda x: x) if q > 0 else (lambda x: x[:, ::-1]); m = dict(m, F=F0, uv=flip(m['uv']), col=flip(m['col'])); el, wr, ty = elbow * e, wrist * e, thumbwards * e; AT = {b: i for i, b in enumerate(BN)}
    armc = [i for i, k in enumerate(BN) if k.endswith('_' + sd) and k.startswith(('forearm', 'hand') + H.DIG)]; upc = [i for i, k in enumerate(BN) if k.endswith('_' + sd) and k.startswith('upperarm')]; wa = m['W'][:, armc].sum(1); wu = m['W'][:, upc].sum(1); arm = (wa + wu > .5) & (m['P'][:, 0] > .1); down = unit(wr - el); R1 = standing_frame(down, A['forearm']['roll']); ty = unit(ty - (ty @ down) * down); g = np.degrees(np.arctan2(np.cross(ty, R1[:, 1]) @ down, ty @ R1[:, 1])); m['P'] = twist(m['P'], el, wr, g, arm.astype(float)); m['P'], eased = tapered(m['P'], arm & (np.linalg.norm(m['P'] - wr, axis=1) < .24), wr, R1)
    S = H.solve(hand['J'], A, H.wristed(A['wrist'])); P2 = hand['P'] + skin.normals(hand['P'], T['F']) * K_['up'][:, None] * .001; X = H.bend(P2, T['F'], W, B, hand['J'], S); X = X @ R1.T + wr; hw = np.zeros((len(X), len(BN))); hw[:, AT.get('forearm_twist_' + sd, AT['forearm_' + sd])] = W[:, H.K['fore']]; hw[:, AT['hand_' + sd]] = W[:, H.K['hand']]
    for d in H.DIG:
        for k in (1, 2, 3): hw[:, AT[f'{d}_0{k}_{sd}']] = W[:, H.K[f'{d}{k}']]
    o = wr - down * cut; ax = -down; near = arm & (((m['P'] - wr) @ down) > -.12); f = np.where(near, (m['P'] - o) @ ax, 1.); part = take(dict(m), near[m['F']].all(1)); b = mesh(X, T['F'], W=hw, tag='hand'); b['col'] = colour[T['F']]; was = girth(section(part['P'], part['F'], o, ax), ax)
    b, _, info = attach_(b, part, o, ax, np.ones(len(X), bool), .055); body = keep_side(m, f); nb = len(b['P']); keepv = cKDTree(X).query(b['P'])[1] if nb else None;  rim = lambda z, g_: max([l for l in ringloop(z) if len(l) > 8 and np.median(np.abs((z['P'][l] - o) @ ax + g_)) < 1e-5 and np.linalg.norm(z['P'][l] - o, axis=1).max() < .1], key=len); la, lb = rim(b, .004), rim(body, 0)
    ca = colours(body, pic) if (tile is not None) else body['vc']; ring = ca[lb]; ringc = np.median(ring, 0); hc = np.zeros((nb, 3)); hc[b['F'].ravel()] = b['col'].reshape(-1, 3); r1 = np.median(hc[la], 0); fade = 1 - .55 * smooth(((b['P'] - o) @ down) / .09)[:, None]; hc = hc * (ringc / r1) ** fade; t0 = smooth(1 - ((b['P'] - o) @ down) / .035)[:, None]; dd, ii = cKDTree(body['P'][lb]).query(b['P'], k=5); near_c = ca[lb][ii].mean(1); hc = hc * (1 - t0 * .9) + near_c * t0 * .9; b['col'] = hc[b['F']]
    j = join([b, body]); al = np.r_[hc, ca]; j = zip_rings(j, la, lb + nb, o, ax, pic.white if pic is not None else np.zeros(2), al); new = np.isin(j['tag'], ['hand', 'join']) & (np.linalg.norm(j['P'][j['F']].mean(1) - o, axis=1) < .35) & (j['F'].min(1) < nb); j['tag'][new] = 'hand'; nl = np.r_[K_['nail'][keepv] if keepv is not None else np.zeros(nb), np.zeros(len(ca))]; j['tag'][new & (nl[j['F']].min(1) > .5)] = 'nail'; j['col'][new] = al[j['F'][new]] / mean
    t = np.abs((j['P'] - o) @ ax); on = (np.linalg.norm(j['P'] - o, axis=1) < .09); L = lap(len(t), j['F']); w = np.where(on, np.clip(1 - t / .014, 0, 1), 0)
    for _ in range(8): j['P'] = j['P'] + (.5 * w)[:, None] * (L @ j['P'])
    if tile is not None: tiled(j, j['P'], new, pic, tile)
    c = np.where(on, np.clip(1 - t / .03, 0, 1), 0)[:, None]
    for _ in range(20): j['W'] = j['W'] + .5 * c * (L @ j['W'])
    j = dict(j, F=flip(j['F']), uv=flip(j['uv']), col=flip(j['col'])); P = j['P'] * e; js = {k: ((R1 @ v[0]) * e[:, None] * [1, 1, 1], (R1 @ v[1] + wr) * e) for k, v in S.items() if isinstance(v, tuple)}; js.update({k: (R1 @ v + wr) * e for k, v in S.items() if not isinstance(v, tuple)}); return j, P, dict(turned=g, join_moved=info['moved'], girth=info['girth'], bones=js, frame=R1, was=was, eased=eased)
def attach_(b, sc, o, d, mask, reach):
    from whole import attach
    return attach(b, sc, o, d, mask, reach)
def unfolded(m, Q, info, most=26., n=60):
    """small folds in the scan's own forearm skin drawn out flat: only where two faces meet at more than `most` degrees, and just round it"""
    F = m['F']; low = np.min([np.where(((Q - i['wrist']) @ unit(i['wrist'] - i['elbow']) > -.24) & (((Q - i['wrist']) @ unit(i['wrist'] - i['elbow'])) < .01), np.linalg.norm(Q - i['wrist'], axis=1), 9) for i in info.values()], 0) < .25; arm = np.isin(np.arange(len(Q)), np.unique(F[m['tag'] == 'arm'])); hv = np.unique(F[m['tag'] == 'hand']); arm &= low; arm[hv[cKDTree(Q[arm]).query(Q[hv])[0] < .02]] = True; L = lap(len(Q), F)
    for _ in range(3):
        c = np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]]); c /= np.linalg.norm(c, axis=1)[:, None] + 1e-15; E = np.sort(np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1); f = np.tile(np.arange(len(F)), 3); o = np.lexsort(E.T); E, f = E[o], f[o]; k = np.where((E[1:] == E[:-1]).all(1))[0]; a = np.degrees(np.arccos(np.clip((c[f[k]] * c[f[k + 1]]).sum(1), -1, 1))); bad = np.unique(E[k[a > most]]); bad = bad[arm[bad]]
        if not len(bad): break
        w = np.zeros(len(Q)); w[bad] = 1; d = cKDTree(Q[bad]).query(Q)[0]; w = arm * smooth(1 - (d - .003) / .009)
        for _ in range(n): Q = Q + (.5 * w)[:, None] * (L @ Q)
    return Q
