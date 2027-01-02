# kit.py: what the clothes in the project haven't got, made from scratch: the shirt's front and shoulders under the collar, the collar, a tie, a moustache,
# and everything that hangs on a police officer (radio and its curly lead, body camera, pouches, cuffs, baton, torch, spray, holster, buckle)
import numpy as np
from geo import *
def ringof(s, y, n):
    """the neck all the way round at height y (a number for each way round, from the front by their left), from its own middle"""
    k = s.k; J = s.J; c = lambda h: J['neck01'][0] + (J['neck03'][1] - J['neck01'][0]) * np.clip((h - J['neck01'][0][1]) / (J['neck03'][1][1] - J['neck01'][0][1]), -1.0, 1.2); a = np.arange(n) / n * 2 * np.pi; R = np.zeros(n); C = np.zeros((n, 3))
    for i in range(n):
        m = c(y[i]); d = np.array([np.sin(a[i]), 0, np.cos(a[i])]); q = [s.skin.hit(m + [0, e * k, 0], d, 3 * k) for e in (0, 0.18, 0.34)]; R[i] = min([np.linalg.norm(h[0] - m - [0, e * k, 0]) * f for h, e, f in zip(q, (0, 0.18, 0.34), (1, 1.04, 1.10)) if h] or [0.62 * k]); C[i] = m
    for _ in range(6): R = 0.5 * R + 0.25 * (np.roll(R, 1) + np.roll(R, -1))
    return a, R, C
def yoke(s, vee=None):
    """the shirt's front and shoulders where the vest and the collar leave them showing, and a bit way under both and in the sleeves, so there's never a gap. vee: open at the neck, this far down"""
    k = s.k; P, F = s.ub; hem_, el, ne = s.outline(P, *s.cutas); c = s.J['neck01'][0]; a = np.arctan2(P[:, 0], P[:, 2] - c[2]); f = np.minimum(np.minimum(s.colbase(a) + 0.16 * k - P[:, 1], 0.55 * k - np.minimum(el, ne)), s.J['upperarm01.L'][0][0] + 1.0 * k - np.abs(P[:, 0])); d, i = s.seam.query(P); past = np.abs(P[:, 0]) - np.abs(s.seam.data[i][:, 0]); from paint import step; P = P - normals(P, F) * (0.07 * k * step(past, 0.06 * k, 0.32 * k))[:, None]; f = np.minimum(f, 0.75 * k - past)
    if vee: f = np.minimum(f, np.where(P[:, 2] > c[2], np.abs(P[:, 0]) - 0.42 * (P[:, 1] - (s.colbase(0.0) - vee * k)), 9))
    y = clip(Part('yoke', P, F, None, None, 'linen', 1, 1.0), f); L = pieces(y.F, len(y.P)); n = np.bincount(L); y = tidy(y, n[L[y.F[:, 0]]] > 0.05 * n.sum()); s.yk = y; s.yrays = s.ubr; return y
def tail(s):
    """the shirt between the vest's hem and the belt, blousing out a little over it"""
    k = s.k; P, F = s.ub; hem_, _, _ = s.outline(P, *s.cutas); N = normals(P, F) * [1, 0, 1]; b = s.waist + 0.10 * k; t = np.clip((P[:, 1] - b) / np.maximum(0.1, P[:, 1] - hem_ - b), 0, 1.6); a = np.arctan2(P[:, 0], P[:, 2]); P = P + unit(N) * (np.sin(np.pi * np.clip(t, 0, 1)) * (0.050 + 0.022 * np.sin(a * 9) + 0.014 * np.sin(a * 17 + 1)) * k)[:, None]
    q = s.press(Part('shirt', P, F, None, None, 'linen', 1, 1.0))
    # (and never out past the vest's own hem where it goes up inside it)
    cz = s.beltAt[2]; v = s.vrim.data; v = v[v[:, 1] < s.waist + 1.0 * k]; va = np.arctan2(v[:, 0], v[:, 2] - cz); o = np.argsort(va); va = np.concatenate([va[o] - 2 * np.pi, va[o], va[o] + 2 * np.pi]); I = lambda w: np.interp(np.arctan2(q.P[:, 0], q.P[:, 2] - cz), va, np.tile(w[o], 3)); r = np.hypot(q.P[:, 0], q.P[:, 2] - cz); lim = I(np.hypot(v[:, 0], v[:, 2] - cz)) - 0.06 * k + np.maximum(0, I(v[:, 1]) - 0.05 * k - q.P[:, 1]) * 0.45; f = np.where(q.P[:, 1] < s.waist + 1.0 * k, np.minimum(1, lim / np.maximum(1e-6, r)), 1); q.P[:, 0] *= f; q.P[:, 2] = cz + (q.P[:, 2] - cz) * f
    return clip(q, np.minimum(0.34 * k - hem_, P[:, 1] - (s.waist - 0.28 * k)))
def collar(s, open=2.0, stand=0.34, fall=0.40, point=0.72, spread=24, mat='linen', n=64):
    """a shirt's collar: up round the neck, folded over and down on to the shirt, its two points at the front. open: how far round from the middle its front edges start (degrees)"""
    k = s.k; ga = np.arange(n) / n * 2 * np.pi; yb = s.colbase(ga); a_, R, C = ringof(s, yb + 0.05 * k, n); a = np.radians(np.linspace(open, 360 - open, n - 3)); I = lambda v, x: np.interp(np.degrees(x) % 360, np.append(np.degrees(ga), 360), np.append(v, v[0])); b = s.colbase(a); r = I(R, a); cz = I(C[:, 2], a); d = np.stack([np.sin(a), 0 * a, np.cos(a)], 1); side = np.degrees(np.minimum(a, 2 * np.pi - a)); sg = np.where(a < np.pi, 1, -1); rows, U = [], []
    for t in (0, 0.5, 1.0): rows.append(np.stack([0 * a, b + (t * stand - 0.02) * k, cz], 1) + d * (r + (0.085 + 0.03 * t) * k)[:, None]); U.append(t * stand)
    up = b + stand * k; rows.append(np.stack([0 * a, up + 0.012 * k, cz], 1) + d * (r + 0.150 * k)[:, None]); U.append(stand + 0.04)
    L = (fall + (point - fall) * np.exp(-(np.maximum(0, side - 8) / 26.0) ** 2)) * k; turn = np.radians(spread) * np.exp(-(side / 34.0) ** 2) * sg; slope = 0.42 - 0.12 * np.exp(-(side / 40.0) ** 2)
    for t in (0.12, 0.35, 0.6, 0.82, 1.0): aa = a + turn * t; e = np.stack([np.sin(aa), 0 * aa, np.cos(aa)], 1); q = np.stack([0 * a, up - L * t * 0.93, cz], 1) + e * (r + 0.185 * k + L * t * slope)[:, None]; rows.append(q); U.append(stand + 0.05 + t * fall)
    G = np.array(rows)
    for i in range(4, len(G)):      # (lying on the shirt, never in it)
        for j in range(G.shape[1]):
            h, m, _ = s.yrays.near(G[i, j]); e = (G[i, j] - h) @ m; o = np.linalg.norm(G[i, j] - h)
            if e < 0.10 * k and o < 0.8 * k: G[i, j] = G[i, j] + m * (0.10 * k - e)
        for _ in range(2): G[i, 1:-1] = 0.5 * G[i, 1:-1] + 0.25 * (G[i, :-2] + G[i, 2:])
    m = unit(np.cross(np.gradient(G, axis=1), np.gradient(G, axis=0))); G = np.concatenate([G, G[-1:] - m[-1:] * 0.05 * k * np.sign((m[-1:] * d[None]).sum(-1, keepdims=True))]); U.append(U[-1] + 0.04); u = np.repeat(np.array(U)[:, None], G.shape[1], 1); ed = np.minimum(np.abs(u - U[-2]), np.minimum(np.arange(G.shape[1]), np.arange(G.shape[1])[::-1])[None] * 0.09); ed = np.where(u > stand + 0.03, ed, 1.0)
    p = Part('collar', G.reshape(-1, 3), sheet_f(G.shape), None, None, mat, 1, 1.5, ed=ed.ravel()); s.colfront = np.array([0, up[0], (G[2, 0] + G[2, -1])[2] / 2]); return tidy(p)
def tie(s, long=1.75):
    """a tie: its knot tucked up in the collar, the rest of it down under the vest"""
    k = s.k; top = s.colfront; h = 0.41 * k; rows = []; na = 11; x = np.linspace(-1, 1, na); base = lambda y, xx: (lambda q: q[0][2] if q else top[2])(s.yrays.hit([xx, y, 6], (0, 0, -1))); y0 = top[1] + 0.07 * k; ks = lambda t: (0.185 - 0.055 * t) * k
    for t in np.linspace(0, 1, 6): z = top[2] + 0.12 * k + 0.13 * k * t; b = np.sin(np.pi * (0.15 + 0.75 * t)) * 0.11 * k; w = ks(t) * (1.0 if 0 < t < 1 else 0.86); rows.append(np.stack([x * w, y0 - h * t - 0.02 * k * (1 - x * x) * (t - 0.5), z + (b + 0.05 * k) * np.sqrt(np.maximum(0, 1 - x ** 2)) - 0.05 * k], 1))
    rows.append(np.stack([x * ks(1) * 0.8, np.full(na, y0 - h - 0.03 * k), np.full(na, rows[-1][:, 2].min() - 0.02 * k)], 1)); knot = sheet('tie', np.array(rows)[::-1], 'silk', dens=1.4, v=np.repeat(np.linspace(0, 0.33, 7)[::-1][:, None], na, 1).ravel()); G = []; m = 12
    for t in np.linspace(0, 1, m): y = y0 - h * 0.86 - t * (long * k - h); w = (0.115 + 0.095 * t) * k; zz = max(base(y, 0.0), base(y, w), base(y, -w)); zz = zz + 0.035 * k + max(0, 1 - t * 4) * (rows[4][:, 2].max() - zz - 0.05 * k); G.append(np.stack([x * w, np.full(na, y), zz + 0.05 * k * (1 - x ** 2) - 0.03 * k * np.exp(-(x / 0.22) ** 2) * max(0, 1 - t * 2.2)], 1))
    G = np.array(G); G = np.concatenate([G[:, :1] - [0, 0, 0.05 * k], G, G[:, -1:] - [0, 0, 0.05 * k]], 1); blade = sheet('tie', G[::-1], 'silk', dens=1.2, v=np.repeat(np.linspace(0.33, long, m)[::-1][:, None], na + 2, 1).ravel()); return join('tie', [knot, blade], 'silk')
def tache(s, wide=0.40, deep=0.20, thick=0.085, droop=0.06, n=29, m=8):
    """a moustache"""
    k = s.k; mo = s.mouth; mid = mo[np.abs(mo[:, 0]) < 0.12 * k]; ym = mid[:, 1].max(); G, S_, L_, f_, t_ = [], [], [], [], []; X = np.linspace(-1, 1, n)
    for j in range(m):
        v = j / (m - 1)
        for i in range(n):
            x = X[i] * wide * k; ax = abs(X[i]); bot = ym + 0.055 * k - droop * k * ax ** 2.2 * 2.0; hi = bot + deep * k * (1 - 0.62 * ax ** 1.8) - 0.05 * k * np.exp(-(ax / 0.10) ** 2); y = hi + (bot - hi) * v; h = s.skin.hit([x, y, 6], (0, 0, -1)); q, nn = (h[0], h[1]) if h else (np.array([x, y, s.nosetip[2] - 0.35 * k]), np.array([0, 0, 1.0])); e2 = min(1, (1 - ax) / 0.18); b = thick * k * np.sqrt(max(0, min(1, (0.15 + 1.6 * v) * 1.2) * (1 - v ** 6))) * np.sqrt(max(0, e2)) * (1 - 0.22 * np.exp(-(X[i] / 0.05) ** 2)); G.append(q + nn * (b - 0.012 * k)); S_.append(X[i] * wide * (1 - 0.30 * v)); L_.append(v * deep + 0.1 * ax); f_.append(min((1 - ax) * wide * 1.5, v * deep + 0.02, (1 - v) * deep + 0.05)); t_.append(b)
    return tidy(Part('tache', np.array(G), sheet_f((m, n))[:, ::-1], None, None, 'hair', 0, 1.8, f=f_, cx=np.cos(S_), cy=np.sin(S_), rr=np.ones(len(G)), sl=L_, t=t_))
def bun(s, at=(0, -.30, -.95), r=0.40, flat=0.72, out=0.16, n=40, m=22):
    """hair done up in a bun: at: which way it is from the middle of the head"""
    from paint import noise
    k = s.k; d = unit(np.array(at, float)); h = s.skin.hit(s.c + d * 2.2 * k, -d, 2.2 * k); mid = h[0] + d * out * k; x = unit(np.cross([0, 1, 0], d)); y = np.cross(d, x); th = np.linspace(0, np.pi, m); ph = np.linspace(0, 2 * np.pi, n + 1); T_, F_ = np.meshgrid(th, ph, indexing='ij'); lump = 1 + 0.05 * np.sin(F_ * 3 + T_ * 5) + 0.04 * np.sin(F_ * 5 - T_ * 4); R = r * k * lump; P = mid + (np.sin(T_) * np.cos(F_) * R)[..., None] * x + (np.sin(T_) * np.sin(F_) * R)[..., None] * y + (np.cos(T_) * R * flat)[..., None] * d; w = F_ + 2.4 * T_; o = np.ones(T_.size)
    p = Part('bun', P.reshape(-1, 3), sheet_f(P.shape), None, None, 'hair', 0, 1.5, f=o, t=o * .1, cx=np.cos(w).ravel(), cy=np.sin(w).ravel(), rr=(np.sin(T_) * r).ravel(), sl=(T_ * r).ravel()); p = tidy(p)
    return [p if (fnormals(p.P, p.F) * (p.P[p.F].mean(1) - mid)).sum() > 0 else p.copy(F=p.F[:, ::-1])]
def disc(name, r, d, seg, mat, e=0.25): return turned(name, [(r, 0), (r, d * (1 - e)), (r * (1 - e * 0.6), d), (0, d)], seg, mat=mat).turn()
def flip(p):      # (a shape inside out: turned the right way)
    q = p.copy(); c = q.P.mean(0); fn = fnormals(q.P, q.F); m = q.P[q.F].mean(1) - c
    if (fn * m).sum() < 0: q.F = q.F[:, ::-1]; q.uv = None if q.uv is None else q.uv[:, ::-1]
    return q
def on(L, name, how):      # (a few shapes made as one thing, then stood where it goes: how(shape))
    out = []
    for p in L: q = how(flip(p)); q.name = name; q.at = {}; out.append(q)
    return out
def Pz(p, x, y, z): q = p.copy(); q.P = q.P + [x, y, z]; return q
def cam(k): return [box('c', .40 * k, .54 * k, .13 * k, .05 * k, 2, 'plastic'), Pz(disc('l', .105 * k, .045 * k, 14, 'patent'), 0, .10 * k, .13 * k), Pz(disc('g', .055 * k, .015 * k, 10, 'glass'), 0, .10 * k, .173 * k), Pz(box('b', .17 * k, .10 * k, .02 * k, .02 * k, 1, 'silver'), 0, -.13 * k, .13 * k)]
def radio(k): return [box('r', .36 * k, .66 * k, .19 * k, .05 * k, 2, 'plastic'), Pz(box('s', .25 * k, .17 * k, .015 * k, .02 * k, 1, 'glass'), 0, .17 * k, .19 * k), Pz(box('g', .25 * k, .24 * k, .012 * k, .02 * k, 1, 'grille'), 0, -.12 * k, .19 * k), Pz(turned('a', [(.045 * k, 0), (.04 * k, .30 * k), (.025 * k, .33 * k), (0, .335 * k)], 8, mat='plastic'), .10 * k, .30 * k, .09 * k), Pz(turned('n', [(.05 * k, 0), (.05 * k, .07 * k), (0, .075 * k)], 10, mat='plastic'), -.08 * k, .30 * k, .09 * k)]
def mike(k): return [box('m', .27 * k, .34 * k, .13 * k, .05 * k, 2, 'plastic'), Pz(box('g', .19 * k, .16 * k, .012 * k, .02 * k, 1, 'grille'), 0, .05 * k, .13 * k)]
def pouch(k, w=.70, h=.62, d=.17, mat='nylon'): return [box('p', w * k, h * k, d * k, .06 * k, 2, mat, taper=.015 * k), Pz(box('f', (w + .035) * k, h * .36 * k, (d + .03) * k, .05 * k, 2, mat, taper=.01 * k), 0, h * .33 * k, -.005 * k), Pz(disc('s', .045 * k, .02 * k, 10, 'patent'), 0, h * .22 * k, (d + .025) * k)]
def vestkit(s, L):
    """on the vest: L [(what, across, up, extras)], in 10 cm for somebody 1.76 m tall"""
    k = s.k; out = []
    for w, x, y, *o in L:
        o = dict(o[0]) if o else {}; back = o.pop('back', False); shape = {'cam': cam, 'radio': radio, 'mike': mike}.get(w, lambda k: pouch(k, **o))(k); wide = max(np.ptp(p.P[:, 0]) for p in shape) / 2; tall = max(np.ptp(p.P[:, 1]) for p in shape) / 2
        # (flat on the vest: level with where its four corners touch)
        c = [s.vrays.hit(np.array([x * k + a * wide * .8, s.waist + y * k + b * tall * .8, -9.0 if back else 9.0]), (0, 0, 1 if back else -1)) for a, b in ((-1, -1), (1, -1), (-1, 1), (1, 1), (0, 0))]; mid = c[-1]; c = [h for h in c if h]
        if not mid: print('nothing to put the', w, 'on'); continue
        n = unit(np.mean([h[1] for h in c], 0)); z = np.array([h[0] @ n for h in c]); at = mid[0] + n * (z.max() * 0.65 + z.mean() * 0.35 - mid[0] @ n - 0.015 * k); setattr(s, 'at_' + w, (at, n)); out += on(shape, w, lambda p: put(p, at, n))
    return out
def lead(s, a, b, sag=0.35, r=0.034):
    """the curly lead from one bit of kit to another, lying on the vest"""
    k = s.k; t = np.linspace(0, 1, 26); P = a[None] * (1 - t[:, None]) + b[None] * t[:, None]; P[:, 0] += np.sin(t * np.pi) * sag * k * np.sign(a[0] or 1); P[:, 1] -= np.sin(t * np.pi) ** 1.5 * 0.12 * k; Q = []
    for p in P: h = s.vrays.hit([p[0], p[1], 9.0], (0, 0, -1)) or s.vrays.near(p); Q.append(h[0] + h[1] * r * 1.3 * k)
    Q = np.array(Q)
    for _ in range(3): Q[1:-1] = .5 * Q[1:-1] + .25 * (Q[:-2] + Q[2:])
    l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]); return [tube('lead', Q, r * k, 6, 'lead', caps=False, along=np.repeat(l, 7))]
def beltkit(s, L):
    """on the belt: L [(what, degrees round from the front by their left)]"""
    k = s.k; out = []; T = lambda prof, seg, mat: Pz(turned('t', [(a * k, b * k) for a, b in prof], seg, mat=mat), 0, 0, .12 * k)
    for w, deg in L:
        shape, dy = {'buckle': lambda: ([box('u', .56 * k, .46 * k, .05 * k, .05 * k, 2, 'patent'), Pz(box('v', .30 * k, .24 * k, .02 * k, .03 * k, 1, 'plastic'), 0, 0, .05 * k)], 0), 'cuffs': lambda: (pouch(k, .44, .56, .17, 'leather'), -.10), 'pouch': lambda: (pouch(k, .74, .60, .22), -.08), 'small': lambda: (pouch(k, .32, .52, .16), -.08),
          'spray': lambda: ([T([(0, -.42), (.105, -.42), (.115, -.38), (.115, .16), (.075, .20), (.075, .27), (0, .28)], 12, 'plastic'), box('h', .27 * k, .42 * k, .10 * k, .04 * k, 1, 'leather')], -.05),
          'baton': lambda: ([T([(0, -.95), (.075, -.95), (.085, -.90), (.085, .25), (.10, .27), (.10, .52), (.06, .56), (0, .56)], 12, 'plastic'), box('h', .26 * k, .62 * k, .11 * k, .04 * k, 1, 'leather')], -.10),
          'torch': lambda: ([T([(0, -.62), (.06, -.62), (.065, .10), (.10, .20), (.10, .34), (.085, .35), (0, .33)], 12, 'metal'), box('h', .25 * k, .24 * k, .08 * k, .03 * k, 1, 'leather')], -.02),
          'holster': lambda: ([box('a', .30 * k, .86 * k, .20 * k, .07 * k, 2, 'leather', taper=.02 * k), Pz(box('b', .20 * k, .30 * k, .14 * k, .05 * k, 2, 'plastic'), -.10 * k, .46 * k, .03 * k), Pz(box('c', .10 * k, .50 * k, .21 * k, .03 * k, 1, 'leather'), .02 * k, .22 * k, .005 * k)], -.36)}[w]()
        out += on(shape, w, lambda p: s.onbelt(p, deg, dy))
    return out
