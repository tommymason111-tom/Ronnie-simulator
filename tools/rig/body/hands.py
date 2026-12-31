# HIS ARMS AND HANDS AS THE OWNER APPROVED THEM (31 December 2026, from his photo), made light enough to play with: the shape is tools/studio/photo/arm.py's own (MakeHuman's arm, CC0: his lengths, arched back, longer fingers),
# the surface is what tools/studio/photo/still.py drew on it. The big forms (arch, knuckles, bent joints) go in the mesh, the fine ones (tendons, veins, creases, nails, the redder joints) in his picture and its relief.
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import body as B, skin
from body import V3, unit, smooth, rot, turn
FINGERS = ('index', 'middle', 'ring', 'little'); ALL = ('thumb', *FINGERS)
UP, FORE = .193, .2108      # (shoulder to elbow, elbow to wrist: the original model's, assets/tommy.glb. The owner, 31 December 2026: "his proportions should be like his original body")
HAND, PALM, LONG = .865, .80, .87      # (his hand against MakeHuman's: how thick; and how long its palm and its fingers are against the approved shape, so that the hand is the original's 15.3 cm along its bones without going thin)
# how thick the original is (cm round), along the arm: 0 the shoulder, 1 the elbow, 2 the wrist, 3 the knuckles
ROUND = ((.64, 30.6), (.80, 28.1), (.95, 25.6), (1.05, 25.4), (1.15, 25.2), (1.40, 24.5), (1.70, 18.9), (1.85, 16.5), (1.95, 15.7), (2.05, 15.4), (2.20, 15.1), (2.40, 15.3), (2.65, 16.3), (2.90, 17.5))
ASIDE = dict(middle=.0010, ring=-.0009, little=-.0009); FAT = dict(index=.98, middle=1.03, ring=1.06, little=1.0)      # (the knuckles evenly apart, so there's air between every two fingers: the middle and the ring one had grown together at the root)
def shaper():
    """tools/studio/photo/arm.py, as the picture used it"""
    os.environ.setdefault('WORK', ''); p = os.path.dirname(os.path.abspath(__file__)) + '/../../studio/photo'; sys.path.append(p); import arm; sys.path.remove(p); arm.PALM, arm.LONG, arm.THUMB_ = PALM, 1.12 * LONG, 1.05 * LONG; arm.ASIDE, arm.FAT = {f: k * HAND for f, k in ASIDE.items()}, FAT; return arm
def as_thick(X, F, W, jt, SH, Pch=B.Pch):
    """the arm as thick as the original's all the way down and on into the hand; the fingers go out with their own knuckles, their own size. -> points, joints"""
    X = X.copy(); jt = dict(jt); EL, WR, KN = jt['forearm'], jt['hand'], jt['middle_01']; P0 = [SH, EL, WR, KN]; D = [unit(b - a) for a, b in zip(P0, P0[1:])]; L = [np.linalg.norm(b - a) for a, b in zip(P0, P0[1:])]; t = lambda P, i: (P - P0[i]) @ D[i] / L[i]
    def s_of(P): a, b, c = t(P, 0), 1 + t(P, 1), 2 + t(P, 2); k = smooth((a - .85 + b - 1) / .30); v = a * (1 - k) + b * k; k = smooth((v - 1.85) / .3); return v * (1 - k) + np.maximum(c, 1.8) * k
    dig = {f: sum(W.get(f'{f}_0{i}', 0) for i in (1, 2, 3)) for f in ALL}; free = np.clip(1 - sum(dig.values()), 0, 1); at = np.array([a for a, _ in ROUND]); want = np.array([b for _, b in ROUND]) / 100
    for _ in range(4):
        s = s_of(X); g, c = [], []
        for a in at:
            i = min(int(a), 2); near = np.abs(s - a) < .5; ok = (near & (dig['thumb'] < .35))[F].all(1); q = B.section(X, F[ok], P0[i] + D[i] * (a - i) * L[i], D[i]); g.append(B.girth(q, D[i])); u = unit(np.cross(D[i], [.2, .1, 1.])); v = np.cross(D[i], u); o = P0[i]; x, y = (q - o) @ u, (q - o) @ v; c.append(o + D[i] * (a - i) * L[i] + u * (x.min() + x.max()) / 2 + v * (y.min() + y.max()) / 2)
        r = want / np.array(g); c = np.array(c)
        def go(P): s = np.clip(s_of(P), at[0], at[-1]); m = np.stack([np.interp(s, at, c[:, j]) for j in range(3)], 1); k = smooth((s - .9) / .2)[:, None]; k2 = smooth((s - 1.9) / .2)[:, None]; ax = (D[0] * (1 - k) + D[1] * k) * (1 - k2) + D[2] * k2; ax /= np.linalg.norm(ax, axis=1)[:, None]; e = P - m; e -= (e * ax).sum(1)[:, None] * ax; return (Pch(at, r)(s) - 1)[:, None] * e
        d = go(X) * free[:, None]; move = {f: go(jt[f + '_01'][None])[0] for f in ALL}
        for f in ALL: d += np.reshape(dig[f], (-1, 1)) * move[f]
        X += d
        for n in jt:
            for f in ALL:
                if n.startswith(f): jt[n] = jt[n] + move[f]
    return X, jt, dict(zip(at.tolist(), np.round(100 * np.array(g), 1).tolist()))
def flowing(X, F, W, jt, up=.034, down=(.026, .046)):
    """the wrist running into the hand as one line (the owner, 31 December 2026: "naturally coming out from the wrist"): the skin from above the wrist to where the thumb's mound is full (on the other edge nearly to the knuckle) drawn again as smooth as it can be between the two; then the small bone on the outside of the wrist"""
    O, al = jt['hand'], unit(jt['middle_01'] - jt['hand']); ac = jt['index_01'] - jt['little_01']; ac = unit(ac - al * (ac @ al)); bk = np.cross(ac, al); bk = bk if bk @ shaper().side_of_back(jt) > 0 else -bk; q = X - O; t, y = q @ al, q @ ac; dig = sum(W.get(f'{f}_0{i}', 0) for f in ALL for i in (2, 3)) + sum(W.get(f + '_01', 0) for f in FINGERS); dig = np.maximum(dig - .5, 0)      # (all that's more palm than finger)
    k = smooth((y + .022) / .030); on = (t > -up) & (t < down[1] * (1 - k) + down[0] * k) & (dig < .02); near = (t > -up - .05) & (t < .09); f2 = F[near[F].all(1)]; idx, inv = np.unique(f2, return_inverse=True); fx = np.where(~on[idx])[0]; X = X.copy(); X[idx] = B.spread(len(idx), inv.reshape(-1, 3), X[idx], fx, X[idx][fx], 2)
    # (both edges by a line: straight down from the forearm, then easing out; as wide where they start and end as the arm and the palm are there. And the wrist's depth back, which being drawn smooth takes off it)
    E = np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]; E = E[(dig[E] < .02).all(1)]
    def edges(X, at): q = np.c_[(X - O) @ al, (X - O) @ ac, (X - O) @ bk]; a, b = q[E[:, 0]], q[E[:, 1]]; r = [(lambda k: a[k] + (b[k] - a[k]) * ((v - a[k, 0]) / (b[k, 0] - a[k, 0]))[:, None])((a[:, 0] - v) * (b[:, 0] - v) < 0) for v in at]; return np.array([(z[:, 1].min(), z[:, 1].max(), z[:, 2].min(), z[:, 2].max()) for z in r]).T
    ramp = lambda t, a, w: (lambda k: np.where(t > a + w, t - a, 2 * w * (k ** 3 - k ** 4 / 2)))(np.clip((t - a + w) / (2 * w), 0, 1)); q = X - O; t, y = q @ al, q @ ac; f = []
    for side, end, a, w, lean in ((0, down[1], -.004, .016, .02), (1, down[0] + .006, .000, .024, -.09)):
        v = np.linspace(-up, end, 25); now = edges(X, v)[side]; g = 1 if side else -1; y0, y1 = g * now[0], g * now[-1]; want = y0 + lean * np.minimum(v + up, a + up + .5 * np.maximum(v - a, 0)); want += (y1 - want[-1]) * ramp(v, a, w) / ramp(v[-1:], a, w); f.append(np.interp(t, v, want / (g * now), 1, 1))
    k = smooth((y / .026 + 1) / 2); fac = f[0] * (1 - k) + f[1] * k; mid = ((lambda z: (z[2] + z[3]) / 2)(edges(X, [-.012, 0, .012]))).mean(); keep = smooth((.5 - dig) / .5) * (dig < .02); X = X + (keep * y * (fac - 1))[:, None] * ac + (keep * .10 * np.exp(-((t + .002) / .019) ** 2) * (q @ bk - mid))[:, None] * bk
    N = skin.normals(X, F); q = X - O; d = unit(bk * .75 - ac); a = q - al * -.016; a = a - np.outer(a @ d, d); return X + N * (.0014 * np.exp(-(np.linalg.norm(a, axis=1) / .0095) ** 2) * np.clip(N @ d * 1.4 - .2, 0, 1))[:, None]
def source(folder):
    """MakeHuman's left arm, twice smoothed as the picture had it (V, F, W, J: what arm.place() reads), and its own coarse quads: each one's corners, edge middles and middle, as places in V"""
    V, Q, J, W, _ = B.mh(folder); n0 = len(Q) // 4; mine = lambda n: n.endswith('.L') and n.startswith(('upperarm', 'lowerarm', 'wrist', 'finger', 'metacarpal')); keep = sum(a for n, a in W.items() if mine(n)) > .3; Q = np.array(Q); q4 = Q.reshape(4, n0, 4); whole = keep[q4].all(2).all(0)
    names = [n for n in W if mine(n)]; V2, Q2, W2 = B.finer(V, [list(q) for q in Q[keep[Q].all(1)]], {n: W[n] for n in names}); F = B.tris(Q2); u = np.unique(F); at = np.full(len(V2), -1); at[u] = np.arange(len(u))
    r = q4[:, whole]; c = np.stack([r[k, :, 0] for k in range(4)], 1); e = np.stack([r[k, :, 1] for k in range(4)], 1); f = r[0, :, 2]; return dict(V=V2[u], F=at[F], W={n: a[u] for n, a in W2.items()}, J={n: v for n, v in J.items() if n in names}, quads=(at[c], at[e], at[f]))
from bake import noise as B_noise
# ---- the surface: every place given on his left hand as it's made (arm.place()'s joints jt)
class Surface:
    def __init__(s, jt):
        s.nail = {}; s.jt = jt; O = s.O = jt['hand']; al = s.al = unit(jt['middle_01'] - O); bk = shaper().side_of_back(jt); ac = unit(np.cross(np.cross(al, jt['index_01'] - jt['little_01']), al)); b = np.cross(al, ac); s.back = b if b @ bk > 0 else -b; s.ac = ac; s.LH = np.linalg.norm(jt['middle_01'] - O); s.kn = {f: np.array([(jt[f + '_01'] - O) @ al, (jt[f + '_01'] - O) @ ac]) / s.LH for f in FINGERS}
    def find_nails(s, X, N, F):
        """which way each nail faces on the shape itself (the thumb's isn't where the back of its bone says): where the end of the finger is flattest"""
        A = np.zeros(len(X)); a = np.linalg.norm(np.cross(X[F[:, 1]] - X[F[:, 0]], X[F[:, 2]] - X[F[:, 0]]), axis=1); [np.add.at(A, F[:, k], a) for k in range(3)]; o = {}
        for f in ALL:
            j3, tip = s.jt[f + '_03'], s.jt[f + '_tip']; d = unit(tip - j3); L = np.linalg.norm(tip - j3); n = s.nail_up(f); q = X - j3; t = q @ d / L; on = (t > .60) & (t < .85) & (np.linalg.norm(q - np.outer(q @ d, d), axis=1) < .013); g = np.degrees(np.arctan2(N[on] @ np.cross(d, n), N[on] @ n)); w = A[on]; at = np.arange(-110, 111, 1.); den = np.array([(w * np.exp(-.5 * ((g - x) / 9) ** 2)).sum() for x in at]); top = at[den.argmax()]; k = np.abs(g - top) < 32; o[f] = round(float((g[k] * w[k]).sum() / w[k].sum()), 1)
        for f, g in o.items(): d = unit(s.jt[f + '_tip'] - s.jt[f + '_03']); s.nail[f] = rot(d, g) @ s.nail_up(f)
        return o
    def line(s, co, pts, wide):
        p = np.array(pts, float); g = np.full(len(co), 9.)
        for a, b in zip(p[:-1], p[1:]): e = b - a; t = np.clip(((co - a) @ e) / (e @ e), 0, 1); g = np.minimum(g, np.linalg.norm(co - a - t[:, None] * e, axis=1) * s.LH)
        return np.exp(-(g / wide) ** 2)
    def co(s, X): return np.c_[(X - s.O) @ s.al / s.LH, (X - s.O) @ s.ac / s.LH]
    def big(s, X, N):
        """how far the skin stands out (m): knuckles, the dips between them, the points of the bent joints"""
        co = s.co(X); L = s.LH; o = np.zeros(len(X)); kn = s.kn; up = np.clip(N @ s.back * 1.6 + .1, 0, 1)
        for f in FINGERS: p = co - kn[f]; o += (.0030 if f != 'little' else .0022) * np.exp(-((p[:, 0] * L + .001) / .0105) ** 2 - (p[:, 1] * L / .0072) ** 2)
        for f, g in zip(FINGERS, FINGERS[1:]): p = co - (kn[f] + kn[g]) / 2; o -= .0016 * np.exp(-((p[:, 0] * L - .004) / .011) ** 2 - (p[:, 1] * L / .0042) ** 2)
        for f in FINGERS:
            P = [s.jt[f'{f}_0{i}'] for i in (1, 2, 3)] + [s.jt[f + '_tip']]
            for i, hi in ((1, .0015), (2, .0008)): q = unit(P[i] - P[i - 1]) - unit(P[i + 1] - P[i]); n = s.nail_up(f, i); q = unit(n); d = X - P[i] - q * .008; o += hi * np.exp(-(np.linalg.norm(d, axis=1) / .0075) ** 2) * np.clip(N @ q * 1.5, 0, 1)
        return o * up
    def nail_up(s, f, i=3):
        """which way the back of this finger's bone faces"""
        if i == 3 and f in s.nail: return s.nail[f]
        P = [s.jt[f'{f}_0{k}'] for k in (1, 2, 3)] + [s.jt[f + '_tip']]; d = unit(P[min(i + 1, 3)] - P[min(i, 2)]); sd = unit(np.cross(d, s.back)); n = unit(np.cross(sd, d)); return n if n @ s.back > 0 else -n
    def soft(s, p):
        p = np.array(p, float)
        for _ in range(3): p = np.concatenate([p[:1]] + [np.array([a * .75 + b * .25, a * .25 + b * .75]) for a, b in zip(p[:-1], p[1:])] + [p[-1:]])
        return p
    VEINS = (([[.86, -.25], [.60, -.15], [.44, -.11], [.23, .03], [-.04, .16], [-.35, .24], [-.7, .22]], .00085), ([[.74, -.36], [.58, -.27], [.44, -.13]], .0007), ([[.90, .04], [.76, .14], [.55, .20]], .00055), ([[-.05, -.24], [-.4, -.20], [-.8, -.10]], .0005))
    def fine(s, X, N, T):
        """(how far it stands out, m; what his tone is multiplied by; the nails: how much, their colour against his tone)"""
        jt = s.jt; co = s.co(X); lift = np.zeros(len(X)); col = np.ones((len(X), 3)); dors = np.clip(N @ s.back * 1.4, 0, 1); up = np.clip(N @ s.back * 1.6 + .1, 0, 1)
        for f in ALL:
            for k, rad, red in (('_01', .011, .10), ('_02', .008, .16), ('_03', .006, .10)): g = np.exp(-(np.linalg.norm(X - jt[f + k], axis=1) / rad / 1.5) ** 2) * (.35 + .65 * dors); col *= 1 - g[:, None] * np.array([red * .25, red * 1.1, red * 1.0])
            g = np.exp(-(np.linalg.norm(X - jt[f + '_tip'], axis=1) / .010) ** 2); col *= 1 - g[:, None] * np.array([.0, .10, .08])
        for f in FINGERS: lift += .0007 * s.line(co, [[.30, s.kn[f][1] * .45], s.kn[f] * [.93, 1]], .0027) * smooth((co[:, 0] - .34) / .42)      # tendons
        for pts, hi in s.VEINS: v = s.line(co, s.soft(pts), .0021) * np.clip(N @ s.back * 1.6 - .2, 0, 1); lift += v * hi; col *= 1 - v[:, None] * np.array([.035, .012, .0]) * hi / .0008
        lift *= up; nail = np.zeros(len(X)); white = np.zeros(len(X)); palm = np.clip(-(N @ s.back) * 2 - .3, 0, 1); y = {f: s.kn[f][1] for f in FINGERS}
        for pts, wide, hi in (([[.80, y['little'] - .12], [.84, y['ring'] - .04], [.90, y['middle'] - .02], [1.04, (y['middle'] + y['index']) / 2]], .0013, 1.), ([[.56, y['little'] + .04], [.70, y['ring']], [.80, y['middle']], [.86, y['index'] + .12]], .0013, .9), ([[.86, y['index'] + .12], [.76, .14], [.50, .05], [.16, .05]], .0014, 1.), ([[1.0, y['little'] - .10], [1.02, y['ring']], [1.03, y['middle']], [1.0, y['index'] + .10]], .0010, .8), ([[-.04, -.35], [-.02, 0], [-.05, .35]], .0009, .7), ([[-.10, -.35], [-.09, 0], [-.11, .35]], .0009, .5)): g = s.line(co, s.soft(pts), wide) * palm * hi; lift -= .00026 * g; col *= 1 - g[:, None] * [.035, .09, .085]      # (the lines of his palm and wrist)
        for f in ALL:
            tip, j3 = jt[f + '_tip'], jt[f + '_03']; d = unit(tip - j3); L = np.linalg.norm(tip - j3); n = s.nail_up(f); sd = np.cross(d, n); q = X - j3; a, over, w = q @ d / L, q @ n, q @ sd; near = np.linalg.norm(q - np.outer(np.clip(q @ d, 0, L), d), axis=1) < .013; half = dict(thumb=.0064, index=.0049, middle=.0050, ring=.0049, little=.0042)[f] * HAND / .93; a0, a1 = (.49 if f == 'thumb' else .42), 1.0
            x = np.abs(a - (a0 + a1) / 2) * L; hx, r = (a1 - a0) / 2 * L, half * np.where(a < .72, .9, .8); in_ = r - np.hypot(np.maximum(x - hx + r, 0), np.maximum(np.abs(w) - half + r, 0)) + np.minimum(np.maximum(x - hx + r, np.abs(w) - half + r), 0); face = smooth((N @ n - .30) / .2) * near      # (how far inside the nail's rounded edge)
            nail = np.maximum(nail, smooth((in_ + .0004) / .0009) * face); lift += (.00016 * smooth(in_ / .0011) - .00026 * np.exp(-((in_ + .0001) / .0005) ** 2) * smooth((a1 - .04 - a) / .12)) * face; col *= 1 - (np.exp(-((in_ + .0003) / .0006) ** 2) * face * smooth((a1 - .06 - a) / .14))[:, None] * [.04, .09, .085]      # (the skin's edge round it)
            white = np.maximum(white, smooth(((a - a1 + .06) * L) / .0008) * face)
            for k in ('_02', '_03'):      # creases over the finger's joints
                if f == 'thumb' and k == '_02': continue
                p = jt[f + k]; d2 = unit(tip - p); t = (X - p) @ d2; m = np.linalg.norm(X - p, axis=1) < .013; wv = B_noise(X, .009, 5) * .00045; c = sum(k_ * np.exp(-((t - o_ + wv * g_) / w_) ** 2) for o_, k_, w_, g_ in ((-.0026, .55, .0005, 1.), (-.0009, .95, .00065, -.6), (.0010, .75, .0006, .8), (.0027, .45, .0005, -1.))) * (.7 + .3 * B_noise(X, .006, 6)) * m * np.clip(N @ n, 0, 1); lift -= .00022 * c; col *= 1 - .10 * np.clip(c, 0, 1)[:, None] * [.6, 1, 1]
                u = np.exp(-((t + (.0004 if k == '_02' else 0)) / .0007) ** 2) * m * np.clip(-(N @ n) - .1, 0, 1); lift -= .00025 * u; col *= 1 - .10 * u[:, None] * [.5, 1, 1]      # and across the inside of them
        return lift, col, nail, white
# ---- how the bones move it
BACK = dict(index=.0072, middle=.0076, ring=.0074, little=.0066); UNDER = .37      # (how far the hinge goes back from the base body's, which sits at the web, to under the knuckle's own bump; how deep under the back of the hand it lies, against the hand's thickness there)
def knuckles(X, N, W, jt, F):
    """the knuckles' hinges under their own bumps, and who moves the skin round them: from the hinge on it goes with its finger, half way over a round of about a centimetre, so a bent knuckle rounds over. The outside doesn't change. -> weights, joints"""
    jt = dict(jt); W = dict(W); O = jt['hand']; al = unit(jt['middle_01'] - O); bk = Surface(jt).back; ac = unit(np.cross(al, bk)); ac = ac if ac @ (jt['index_01'] - jt['little_01']) > 0 else -ac; K = HAND / .865
    own = {f: sum(W[f'{f}_0{i}'] for i in (1, 2, 3)) for f in FINGERS}; th = sum(W[f'thumb_0{i}'] for i in (1, 2, 3)); dig = sum(own.values()); lat, s, d = {}, {}, {}
    for f in FINGERS:
        p = jt[f + '_01'] - unit(jt[f + '_02'] - jt[f + '_01']) * BACK[f] * K; q = X - p; near = (np.abs(q @ al) < .004) & (np.abs(q @ ac) < .005) & (th < .2); h = q[near] @ bk; hi, lo = np.percentile(h, 92), np.percentile(h, 8); jt[f + '_01'] = p + bk * (hi - UNDER * (hi - lo)); d[f] = unit(jt[f + '_02'] - jt[f + '_01']); q = X - jt[f + '_01']; u = q @ d[f]; lat[f] = q @ unit(ac - d[f] * (ac @ d[f])); r = .0085 * K; z = np.clip(-(q @ bk), 0, .022); s[f] = smooth((u - .40 * z + r) / (2 * r));      # (lower down in the palm the bend starts further along, or the finger's root would push out through its edge)
        print(f, 'knuckle: hand', round(1000 * (hi - lo), 1), 'mm thick there')
    g = {f: np.exp(-(lat[f] / (.0078 * K)) ** 2) + 1e-12 for f in FINGERS}; tot = sum(g.values()); far = smooth((lat['index'] - .012 * K) / (.010 * K)); k = smooth((dig - .45) / .4)      # (between the hinge and the web, each point goes with the finger it's in line with; past the web, with its own; the fold to the thumb stays with the hand)
    for f in FINGERS: share = g[f] / tot * (1 - k) + own[f] / np.maximum(dig, 1e-9) * k; a = share * s[f] * (1 - far * (1 - k)) * np.clip(1 - th, 0, 1); a = np.maximum(a, own[f] * k); W[f + '_01'] = np.maximum(a - W[f + '_02'] - W[f + '_03'], 0)
    n = sum(W[f'{f}_0{i}'] for f in FINGERS for i in (1, 2, 3)); fore = sum(v for b, v in W.items() if b.startswith(('forearm', 'upperarm'))); W['hand'] = np.clip(1 - n - th - fore, 0, 1); t = W['hand'] + n + th + fore; return {b: v / t for b, v in W.items()}, jt
def chained(W):
    """W: {bone: how much} from the base body -> the same with the helper bones in: a point part way over a joint goes with the bone that turns half as far (_j), so a bend keeps its thickness"""
    n = len(next(iter(W.values()))); o = {}; hand = np.clip(W['hand'], 0, 1); tot = np.zeros(n)
    def add(k, a): o[k] = o.get(k, 0) + a
    F = {f: [W.get(f'{f}_0{i}', np.zeros(n)) for i in (1, 2, 3)] for f in ALL}; T = sum(sum(v) for v in F.values()); whole = T + hand; a1 = T / np.maximum(whole, 1e-9)
    for f, (w1, w2, w3) in F.items():
        sh = (w1 + w2 + w3) / np.maximum(T, 1e-9) * whole; a2 = (w2 + w3) / np.maximum(w1 + w2 + w3, 1e-9); a3 = w3 / np.maximum(w2 + w3, 1e-9); r = sh
        for i, (a, up) in enumerate(((a1, 'hand'), (a2, f + '_01'), (a3, f + '_02'))): hat = 1 - np.abs(2 * a - 1); add(up, r * np.clip(1 - 2 * a, 0, 1)); add(f'{f}_j{i + 1}', r * hat); r = r * np.clip(2 * a - 1, 0, 1)
        add(f + '_03', r)
    add('hand', np.where(T <= 1e-9, whole, 0)); [o.__setitem__(k, W[k]) for k in W if k.startswith(('upperarm', 'forearm'))]; return o
def limited(W, most=4):
    """no point on more than four bones (the game reads four), sharing one"""
    i = np.argsort(-W, 1)[:, most:]; W = W.copy(); np.put_along_axis(W, i, 0, 1); W[W < .004] = 0; return W / W.sum(1, keepdims=True)
# ---- the light mesh
def polygon(ids, P):
    """a small polygon in triangles, so cut that its thinnest one is as fat as can be"""
    n = len(ids); p = P[list(ids)]; best = {}
    def fat(i, j, k): u, v, w = p[j] - p[i], p[k] - p[j], p[i] - p[k]; return np.linalg.norm(np.cross(u, v)) / (u @ u + v @ v + w @ w)
    def cut(i, j):
        if j - i < 2: return (9., ())
        if (i, j) not in best: best[i, j] = max(((min(fat(i, k, j), cut(i, k)[0], cut(k, j)[0]), ((ids[i], ids[k], ids[j]),) + cut(i, k)[1] + cut(k, j)[1]) for k in range(i + 1, j)), key=lambda z: z[0])
        return best[i, j]
    return list(cut(0, n - 1)[1])
def light(quads, P, N, always, never, most, bias):
    """the coarse quads, the ones that miss the true shape by most made four, `most` triangles in all (always: split whatever; never: not in the count). -> triangles as places in P"""
    c, e, f = quads; miss = np.zeros(len(c))
    for k in range(4): d = P[e[:, k]] - (P[c[:, k]] + P[c[:, (k + 1) % 4]]) / 2; miss = np.maximum(miss, np.abs((d * N[e[:, k]]).sum(1)))
    d = P[f] - P[c].mean(1); miss = np.maximum(miss, np.abs((d * N[f]).sum(1))) * bias; order = np.argsort(-miss)
    def made(split):
        s = set(e[split].ravel().tolist()); T, own = [], []
        for i in range(len(c)):
            if split[i]:
                for k in range(4): a, b, m, z = c[i, k], e[i, k], f[i], e[i, k - 1]; t = polygon((a, b, m, z), P); T += t; own += [i] * 2
            else: r = [x for k in range(4) for x in ((c[i, k], e[i, k]) if e[i, k] in s else (c[i, k],))]; t = polygon(r, P); T += t; own += [i] * len(t)
        return np.array(T), np.array(own)
    lo, hi = 0, (~always).sum(); rank = np.empty(len(c), int); rank[order[~always[order]]] = np.arange(hi)
    rank[always] = -1
    for _ in range(9):
        m = (lo + hi) // 2; T, own = made(always | (rank < m)); n = (~never[own]).sum()
        if n > most: hi = m
        else: lo = m
    T, own = made(always | (rank < lo)); return T, own, miss
