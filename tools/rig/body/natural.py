# THE SHAPE MADE NATURAL, as he stands (after body.py's plain): the level lines where the big shape's parts meet are smoothed right out, then the outline is
# brought to numbers (ribs, waist, hips, thighs, the line down the front), then the forms are drawn on softly; then his trunks. body.whole() calls shaped() and trunks(). Metres from the floor.
import numpy as np, skin
from body import V3, unit, smooth, facing, along_skin, lap, section, split, Pch
from scipy.sparse import coo_matrix, diags, eye
from scipy.sparse.linalg import splu
# (half his width, down the outside; how far in the thighs start from the middle, minus: they touch; how far forward the front of the thigh and the belly are; the back)
SIDE = [(.46, .1515), (.52, .1545), (.58, .1580), (.64, .1605), (.70, .1612), (.76, .1600), (.82, .1578), (.88, .1535), (.94, .1490), (1.00, .1462), (1.04, .1456), (1.08, .1470), (1.12, .1504), (1.16, .1538), (1.20, .1556), (1.24, .1550)]
INNER = [(.50, .0290), (.52, .0265), (.55, .0212), (.58, .0155), (.61, .0098), (.635, .0048), (.655, .0008), (.67, -.0008), (.70, -.0008), (.72, -.0005)]
THIGH = [(.49, .0610), (.52, .0692), (.56, .0785), (.60, .0862), (.64, .0922), (.68, .0962), (.72, .0985), (.76, .1005), (.80, .1035), (.84, .1070), (.88, .1090)]
BELLY = [(.84, .1070), (.88, .1095), (.92, .1105), (.96, .1095), (1.00, .1075), (1.04, .1060), (1.08, .1060), (1.12, .1085), (1.16, .1120), (1.20, .1140), (1.24, .1135)]
LOIN = [(.88, -.0905), (.92, -.0830), (.96, -.0765), (1.00, -.0735), (1.04, -.0735), (1.08, -.0765), (1.12, -.0815), (1.16, -.0870), (1.20, -.0925), (1.25, -.0975)]
def fairing(P, F, w, wave):
    """every ripple shorter than about `wave` metres gone from the skin where w is 1, untouched where it's 0, no crease between (points move; none are added)"""
    n = len(P); i, j, c = [], [], []; ar = np.zeros(n)
    for a, b, k in ((0, 1, 2), (1, 2, 0), (2, 0, 1)): u, v = P[F[:, a]] - P[F[:, k]], P[F[:, b]] - P[F[:, k]]; x = np.linalg.norm(np.cross(u, v), axis=1); np.add.at(ar, F[:, k], x / 6); c.append(np.clip((u * v).sum(1) / (x + 1e-12), .03, 6) / 2); i.append(F[:, a]); j.append(F[:, b])
    i, j, c = map(np.concatenate, (i, j, c)); A = coo_matrix((np.r_[c, c], (np.r_[i, j], np.r_[j, i])), shape=(n, n)).tocsr(); L = diags(1 / np.maximum(ar, 1e-9)) @ (A - diags(np.asarray(A.sum(1)).ravel())); use = np.where(w > 1e-6)[0]
    if not len(use): return P
    K = (diags(w * (wave / (2 * np.pi)) ** 4) @ L @ L + eye(n)).tocsr()[use]; rest = np.setdiff1d(np.arange(n), use); Q = P.copy(); Q[use] = splu(K[:, use].tocsc()).solve(P[use] - K[:, rest] @ P[rest]); return Q
def to_line(P, sel, v, line, deep, along, step=.006):
    """the outermost skin (the largest v at each height, over sel) brought to `line`, what's behind it with it, less the further back it is: move along `along` (by point)"""
    y = P[:, 1]; T = np.array(line); b = np.arange(T[0, 0], T[-1, 0], step); k = np.digitize(y, b) - 1; ok = sel & (k >= 0) & (k < len(b) - 1) & (y < T[-1, 0]); top = np.full(len(b) - 1, -9.); np.maximum.at(top, k[ok], v[ok]); c = (b[1:] + b[:-1]) / 2; g = top > -8
    if g.sum() < 5: return P
    d = Pch(*T.T)(c[g]) - top[g]; d = np.convolve(np.pad(d, 3, 'edge'), np.array([1, 3, 5, 6, 5, 3, 1]) / 24, 'valid'); edge = smooth((y - T[0, 0]) / .035) * smooth((T[-1, 0] - y) / .035); t = np.interp(y, c[g], top[g]); return P + ((sel * edge * np.interp(y, c[g], d) * (1 - smooth((t - v) / deep)))[:, None] * along)
# (what's drawn on: lines along the skin (across, up; the right side the same), how far out in mm (minus: in), how wide in mm. A chest and belly at rest: nothing sharp)
FRONT = [([(.018, 1.367), (.050, 1.373), (.085, 1.384), (.118, 1.391)], 6.2, 8.5), ([(.040, 1.394), (.070, 1.402), (.105, 1.409)], -4.6, 12), ([(.060, 1.350), (.100, 1.352), (.140, 1.340), (.165, 1.310)], -2.2, 15), ([(0, 1.386), (0, 1.374)], -4.2, 14), ([(.014, 1.390), (.028, 1.425), (.046, 1.478)], 2.6, 10),
    ([(0, 1.33), (0, 1.25), (0, 1.20)], -1.2, 14), ([(.025, 1.197), (.060, 1.184), (.105, 1.191), (.142, 1.222)], -3.0, 13), ([(.05, 1.226), (.10, 1.230)], 3.0, 20), ([(.022, 1.150), (.050, 1.110), (.090, 1.068), (.125, 1.040)], .5, 20), ([(.03, 1.090), (.075, 1.040), (.11, 1.01)], -.4, 20),
    ([(0, 1.145), (0, 1.06), (0, 1.00)], -.7, 13), ([(.062, 1.06), (.068, .99), (.060, .93)], -.8, 18), ([(0, .986), (0, .926)], 1.8, 26), ([(.150, 1.16), (.158, 1.10)], 1.0, 15), ([(.130, .930), (.095, .900)], -1.6, 17)]
FORM = {1: 1.25, -1: 1.6}      # (all of it stronger or softer: front, back)
NAVEL = (.9555, 4.6, .0062, .0048)      # (how high, how deep in mm, half its height and width)
BACK = [([(.034, 1.21), (.038, 1.08), (.034, .97)], 1.9, 18), ([(.066, 1.325), (.072, 1.26), (.092, 1.200)], 2.6, 17), ([(.046, 1.30), (.052, 1.24), (.068, 1.18)], -1.2, 18), ([(.070, 1.338), (.11, 1.354), (.165, 1.376)], 2.0, 16), ([(.09, 1.305), (.13, 1.320)], -1.4, 18), ([(.10, 1.19), (.135, 1.225)], -1.6, 18), ([(.044, .925), (.044, .915)], -1.4, 12)]
GROOVE = np.array([(.90, .3), (.94, 1.7), (.99, 3.7), (1.05, 3.6), (1.12, 2.8), (1.19, 2.1), (1.26, 1.4), (1.32, .7), (1.38, .0)]); SWAY = np.array([(.88, .0), (.96, .0012), (1.04, .0030), (1.12, .0018), (1.20, -.0018), (1.28, -.0034), (1.36, -.0010), (1.42, .0)])      # (the spine: how deep in mm; how far it wanders to one side, as everyone's does)
def shaped(m, Q, C, I, BN):
    low = Q[:, 1].min(); P = Q - [0, low, 0]; F = m['F']; tag = m['tag']; new = np.isin(tag, ['body', 'join']); ub = np.zeros(len(P), bool); ub[np.unique(F[new])] = 1; own = np.zeros(len(P), bool); own[np.unique(F[~new])] = 1; ring = np.where(ub & own)[0]; D = along_skin(P, F, ring); free = ub * ~own * smooth(D / .035); arm = m['W'][:, I['armcols']].sum(1); body = 1 - smooth((arm - .02) / .25); sel = ub & (arm < .3); q = np.sign(P[:, 0]); X = V3(1, 0, 0); Z = V3(0, 0, 1); y = P[:, 1]
    side = m['W'][:, [i for i, b in enumerate(BN) if b.endswith('_l') and b.startswith(('thigh', 'shin'))]].sum(1) - m['W'][:, [i for i, b in enumerate(BN) if b.endswith('_r') and b.startswith(('thigh', 'shin'))]].sum(1)
    # 1: the level lines gone. The seat and the crotch less, or they'd fill in
    w = free * body * smooth((y - .50) / .05) * (1 - smooth((y - 1.12) / .10)); near = (1 - smooth((np.abs(P[:, 0]) - .035) / .03)) * smooth((y - .60) / .05) * (1 - smooth((y - .84) / .05)); P = fairing(P, F, w * (1 - .985 * near) * (1 - .8 * smooth((-P[:, 2] - .02) / .04) * smooth((y - .70) / .05) * (1 - smooth((y - .92) / .05))), .24)
    x = np.abs(P[:, 0]); P = fairing(P, F, free * smooth((y - 1.30) / .05) * smooth((x - .075) / .03) * (1 - smooth((x - .215) / .02)), .075)      # (the line over the shoulders)
    # 2: the outline
    for _ in range(3):
        for s in (1, -1): on = sel & (P[:, 0] * s > -.01); P = to_line(P, on, P[:, 0] * s, SIDE, .085, X[None] * s * (body * free)[:, None]); on = sel & (side * s > .2) & (P[:, 1] < .725); P = to_line(P, on, -P[:, 0] * s, [(a, -b) for a, b in INNER], .055, -X[None] * s * (body * free)[:, None]); on = sel & (P[:, 0] * s > .02); P = to_line(P, on, P[:, 2], THIGH, .06, Z[None] * (body * free)[:, None])
        P = level(P, sel, BELLY, 1, body * free); P = level(P, sel, LOIN, -1, body * free)
        P = fairing(P, F, free * body * smooth((P[:, 1] - .50) / .05) * (1 - smooth((P[:, 1] - 1.14) / .10)) * (1 - .97 * near), .085)
    y = P[:, 1]; P = fairing(P, F, free * body * smooth((np.abs(P[:, 0]) - .085) / .04) * smooth((y - .50) / .05) * (1 - smooth((y - .92) / .08)), .20)
    # 3: the middle of the chest and the back taken down to almost nothing, then drawn again softly
    y = P[:, 1]; mid = (1 - smooth((np.abs(P[:, 0]) - .022) / .035)) * free * smooth((y - .90) / .06) * (1 - smooth((y - 1.33) / .06)); P = fairing(P, F, mid, .16); neckpit = np.exp(-.5 * (np.linalg.norm(P - V3(0, 1.385, .035), axis=1) / .028) ** 2) * ub; P = fairing(P, F, np.clip(neckpit * 1.4, 0, 1) * smooth(D / .02), .10)
    N = facing(m, P); y = P[:, 1]; d = np.zeros(len(P)); ys = y - (C['shoulder'][1] - 1.35); x = np.abs(P[:, 0]) / .90
    for L_, sd in ((FRONT, 1), (BACK, -1)):
        f = smooth((N[:, 2] * sd - .02) / .35)
        for line, h, wd in L_: l = np.array(line); a, e = l[:-1], l[1:] - l[:-1]; pt = np.c_[x, ys]; t = np.clip(((pt[:, None] - a) * e).sum(2) / (e * e).sum(1), 0, 1); r = np.linalg.norm(pt[:, None] - a - t[..., None] * e, axis=2).min(1); d += FORM[sd] * f * h / 1000 * np.exp(-.5 * (r / (wd / 1000)) ** 2)
    f = smooth((-N[:, 2] - .02) / .35); g = np.interp(ys, *GROOVE.T, 0, 0); d -= f * g / 1000 * np.exp(-.5 * ((P[:, 0] - np.interp(ys, *SWAY.T)) / np.interp(ys, [.92, 1.02, 1.15, 1.35], [.020, .015, .017, .020])) ** 2)
    h, deep, a, b = NAVEL; f = smooth(N[:, 2] / .35); d -= f * deep / 1000 * np.exp(-.5 * (((ys - h) / a) ** 2 + (P[:, 0] / b) ** 2)); d += f * 1.0 / 1000 * np.exp(-.5 * (((ys - h - .0125) / .0045) ** 2 + (P[:, 0] / .009) ** 2))      # (and the small fold over it)
    P = P + (d * np.where(own, 0, 1) * smooth(D / .012) * (1 - smooth((y - 1.45) / .05)))[:, None] * N
    x, y = np.abs(P[:, 0]), P[:, 1]; P = fairing(P, F, free * smooth((y - 1.33) / .03) * smooth((x - .09) / .025) * (1 - smooth((x - .215) / .02)), .055)
    # 4: each join (elbow, knee, neck) eased over a few centimetres, on both sides of it, his own points within 2 cm with it
    k = np.zeros(len(P), bool); k[np.unique(F[np.isin(tag, ['arm', 'leg', 'body', 'join'])])] = 1; w = k * (1 - smooth(D / .042)); hd = np.zeros(len(P), bool); hd[np.unique(F[tag == 'head'])] = 1; P = fairing(P, F, w * ~hd * (P[:, 1] < 1.32), .075)
    return P + [0, low, 0]
def level(P, sel, line, sd, w):
    """the line down the middle of the front (sd 1) or the back (-1) moved to numbers, the whole of that side with it"""
    y = P[:, 1]; T = np.array(line); on = sel & (np.abs(P[:, 0]) < .05) & (P[:, 2] * sd > 0); b = np.arange(T[0, 0], T[-1, 0] + .001, .01); v = np.array([np.median(P[on & (np.abs(y - t) < .008), 2]) for t in b]); d = Pch(*T.T)(b) - v; d = np.convolve(np.pad(d, 2, 'edge'), [.1, .2, .4, .2, .1], 'valid'); e = smooth((y - T[0, 0]) / .04) * smooth((T[-1, 0] - y) / .04); return P + np.c_[0 * y, 0 * y, w * e * np.interp(y, b, d) * smooth(P[:, 2] * sd / .07)]
# ---- his trunks: one plain dark pair, always on. The skin itself is cut along the waist and the two hems and what's between them IS the cloth: nothing is under it.
WAIST, HEM, THICK = (.906, .016), (.686, .110), .0015      # (the waistband: how high at the front, how much higher at the back; the hems: how high at the inside of the leg, how much they climb per metre outwards)
def trunks(m, Q, I):
    """(the mesh, standing, with the trunks on: tag 'trunks')"""
    low = Q[:, 1].min(); m = dict(m, P=Q - [0, low, 0])
    def f_(m):
        P = m['P']; y = P[:, 1]; body = np.zeros(len(P), bool); body[np.unique(m['F'][np.isin(m['tag'], ['body', 'trunks'])])] = 1; arm = m['W'][:, I['armcols']].sum(1); top = WAIST[0] + WAIST[1] * smooth((.09 - P[:, 2]) / .17) - y; leg = y - HEM[0] - HEM[1] * np.maximum(np.abs(P[:, 0]) - .02, 0) - .004 * np.sin(P[:, 2] * 22); return np.where(body & (arm < .5), np.clip(np.minimum(top, leg), -.05, .05), -.05)
    m, f = split(m, f_(m)); on = f[m['F']].sum(1) > 0; m['tag'] = np.where(on, 'trunks', m['tag']); lip = np.where(f > 0, f_(m) - .0030, -.0030); m, g = split(m, lip, .02); on = m['tag'] == 'trunks'; f = f_(m); T = np.zeros(len(m['P']), bool); T[np.unique(m['F'][on])] = 1; edge = np.zeros(len(T), bool); edge[np.unique(m['F'][~on])] = 1; f = np.where(T & ~edge, np.maximum(f, 0), 0)
    m['P'] = fairing(m['P'], m['F'], smooth((f - .004) / .03), .07); N = facing(m, m['P']); m['P'] = m['P'] + (THICK * smooth(f / .0032))[:, None] * N; return m, m['P'] + [0, low, 0]
def wide(w):
    """his widths as he stands, straight on, in cm: neck, across the shoulders, and the trunk without the arms"""
    Q = w['Q'] - [0, w['Q'][:, 1].min(), 0]; F, tag = w['m']['F'], w['m']['tag']; arm = w['m']['W'][:, w['I']['armcols']].sum(1) > .5; on = np.isin(tag, ['body', 'join', 'trunks', 'arm', 'leg']); tr = F[on & (~arm)[F].all(1)]; at = lambda f, y: round(100 * float(np.ptp(section(Q, f, V3(0, y, 0), V3(0, 1, 0))[:, 0])), 1); most = lambda f, a, b, g=max: g(at(f, y) for y in np.arange(a, b, .01))
    return {'neck': most(F[np.isin(tag, ['head', 'body', 'join'])], 1.445, 1.475, min), 'shoulders': at(F[on], 1.25), 'ribs': most(tr, 1.15, 1.225), 'waist': most(tr, .98, 1.10, min), 'hips': most(tr, .78, .86), 'thighs together': most(tr, .60, .70)}
