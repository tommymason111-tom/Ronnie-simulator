# person.py: one made-up police officer put together (cast.py says who): a mixed body stood with its arms straight out, only the skin that shows,
# clothes fitted to it, a stab vest or hi-vis cut from the shirt's own shape, belt, kit, hat, hair, all as Parts (geo.py) in 10 cm units
import os, numpy as np, mh
from geo import *
X = mh.MHX; dm = 0.1
def tpose(rig, V, up=9, wide=0.045):
    turn = {}
    for s, sg in (('L', 1), ('R', -1)):
        a, _ = rig.ends(V, 'upperarm01.' + s); e, _ = rig.ends(V, 'lowerarm01.' + s); w, _ = rig.ends(V, 'wrist.' + s); f, _ = rig.ends(V, 'finger3-1.' + s); C = mh.rot([0, 0, sg], np.radians(up)); turn['clavicle.' + s] = C; ax = np.array([sg, 0, 0.])
        R1 = mh.between(C @ (e - a), ax); turn['upperarm01.' + s] = C.T @ R1 @ C; A = R1 @ C; R2 = mh.between(A @ (w - e), ax); turn['lowerarm01.' + s] = A.T @ R2 @ A; A = R2 @ A; R3 = mh.between(A @ (f - w), ax); turn['wrist.' + s] = A.T @ R3 @ A
        # (the legs: the project's people stand with their knees a little bent and their feet wide; stood up straight, the ankle a couple of fingers behind the hip, as the family's are)
        h, _ = rig.ends(V, 'upperleg01.' + s); n, _ = rig.ends(V, 'lowerleg01.' + s); k, _ = rig.ends(V, 'foot.' + s); l = (h[1] - k[1]); q = h + [sg * wide * l * 0.5, -(h[1] - n[1]), -0.012 * l]; r = h + [sg * wide * l, -l, -0.050 * l]
        A = mh.between(n - h, q - h); turn['upperleg01.' + s] = A; R2 = mh.between(A @ (k - n), r - q); turn['lowerleg01.' + s] = A.T @ R2 @ A; A = R2 @ A; turn['foot.' + s] = A.T
    return turn
def charted(P, F, FT, VT, keep=None):
    """each bit of the picture (an isle in its own layout) at its true size: its own layout, scaled to how big it is on them"""
    T, U = tris(F, VT[FT]); L = pieces(tris(FT)[0], len(VT))[tris(FT)[0][:, 0]]; ch = np.zeros_like(U); A = np.linalg.norm(fnormals(P, T), axis=1); e1, e2 = U[:, 1] - U[:, 0], U[:, 2] - U[:, 0]; B = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0])
    for l in np.unique(L): m = L == l; ch[m] = U[m] * np.sqrt(A[m].sum() / max(1e-9, B[m].sum()))
    return T, U, ch, L
class Person:
    def __init__(s, base, rig, spec):
        s.b, s.rig, s.o = base, rig, spec; p = dict(spec['body']); lo, hi = 0.2, 0.9; ix = np.unique(base.faces('body')[0])
        for _ in range(9):      # (as tall as cast.py says, in their bare feet)
            p['height'] = (lo + hi) / 2; s.V = mh.mix(base, p); t = np.ptp(s.V[ix, 1]) / 10; lo, hi = (p['height'], hi) if t < spec['h'] else (lo, p['height'])
        nv = len(s.V)
        # (feet and hips straight: only the arms are moved) stood on nothing, their soles at y = 0
        s.W = rig.weights(nv); s.M = rig.pose(s.V, tpose(rig, s.V, spec.get('up', 9), spec.get('wide', .045))); s.Vt = mh.apply(s.V, s.W, s.M); s.J = {}
        T = lambda q, b: s.M[rig.names.index(b)][:3, :3] @ q + s.M[rig.names.index(b)][:3, 3]
        for b in rig.names: h, t = rig.ends(s.V, b); s.J[b] = (T(h, b), T(t, b))
        s.grow = None; g = s.growth(spec.get('build', {}), ix); s.Vt = g(s.Vt); s.J = {b: (g(h[None])[0], g(t[None])[0]) for b, (h, t) in s.J.items()}; s.grow = g
        # (the chest pressed flat, as a stab vest does: nothing under it ever shows through it)
        k = np.ptp(s.Vt[ix, 1]) / 17.6; S = s.J['upperarm01.L'][0]; q, st = s.Vt, lambda x: np.clip(x, 0, 1); w = st((q[:, 2] - S[2] - 0.15 * k) / (0.4 * k)) * st((S[1] - 0.30 * k - q[:, 1]) / (0.4 * k)) * st((q[:, 1] - S[1] + 3.2 * k) / (0.5 * k)) * st((S[0] + 0.2 * k - np.abs(q[:, 0])) / (0.4 * k)); s.k = k; s.Vt = s.even(q, tris(base.faces('body')[0])[0], w * 1.0, (1,), 0.55)
        s.parts = {}; s.F, s.FT = base.faces('body'); s.nose = s.Vt[np.unique(s.F)]; s.Hd = s.J['head'][0]
        s.skin = Rays(s.Vt, tris(s.F)[0]); s.gone = np.zeros(nv, bool)
    def cloth(s, path, data=None): p = mh.Proxy(path, data); s.gone |= p.gone(len(s.V)); return p, s.on(p)
    def on(s, p): return s.grow(mh.apply(p.fit(s.V), p.weights(s.W), s.M))
    def growth(s, b, ix):
        """THEIR BUILD: the project's people are all fashion models underneath, narrow in the waist and thin in the limbs however heavy they're made, with small heads: next to somebody real they
        look like sticks. So the space they stand in is stretched, skin, joints, clothes and all: how wide and how deep (w, d) they are at each height, how thick their arms are, how big their
        head is and how long their legs. Smooth everywhere, so whatever lies on them still lies on them; the head's only ever made bigger, never another shape (the eyes stay round)"""
        from scipy.interpolate import PchipInterpolator as Pc
        J = s.J; V = s.Vt[ix]; lo, top = V[:, 1].min(), V[:, 1].max(); k = (top - lo) / 17.6; y = lambda n, e=0: J[n][e][1]; z = lambda n: J[n][0][2]; A, K, H, S, N = y('foot.L'), y('lowerleg01.L'), y('upperleg01.L'), y('upperarm01.L'), y('neck01'); jaw = y('head') - 0.50 * k; hs = b.get('head', 1.08); leg = b.get('legs', 0.97)
        at = np.array([lo, A + 0.2 * k, K - 1.2 * k, K, (K + H) / 2, H - 0.2 * k, H + 1.4 * k, H + 2.7 * k, S - 1.1 * k, S, N + 0.35 * k, jaw, top]); full = lambda v: np.array([1.04, *v, hs, hs]); one = [1.0] * 10; wx, wz = Pc(at, full(b.get('w', one))), Pc(at, full(b.get('d', b.get('w', one)))); lim = lambda q: np.clip(q, lo, top)
        cz = Pc([lo, A, K, H, H + 2 * k, S, N, jaw, top], [z('foot.L'), z('foot.L'), z('lowerleg01.L'), z('upperleg01.L'), z('spine03'), z('spine01'), z('neck01'), z('head') + 0.35 * k, z('head') + 0.35 * k]); ys = np.linspace(lo, top, 600); sl = np.interp(ys, [lo, A, H, H + 0.6 * k, jaw - 0.3 * k, jaw], [1, leg, leg, 1, 1, hs]); Yv = lo + np.concatenate([[0], np.cumsum((sl[1:] + sl[:-1]) / 2 * np.diff(ys))]); up = lambda q: np.interp(q, ys, Yv) + np.maximum(0, q - top) * hs + np.minimum(0, q - lo); X = J['upperarm01.L'][0][0]; E, Wr = J['lowerarm01.L'][0][0], J['wrist.L'][0][0]; ay, az = S, z('upperarm01.L')
        a = b.get('arm', (1, 1, 1)); r = Pc([X - 0.6 * k, X + 0.5 * k, (X + E) / 2, E, E + 0.5 * k, Wr, Wr + 0.5 * k, Wr + 4 * k], [1.0, (1 + a[0]) / 2 + 0.02, a[0], (a[0] + a[1]) / 2, a[1], a[2], b.get('hand', 1.03), b.get('hand', 1.03)]); st = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1)); bel = b.get('belly', 0); by = H + b.get('bellyat', 1.9) * k; sc = [1.0]
        def g(P):
            x, y_, z_ = P[:, 0], P[:, 1], P[:, 2]; q = lim(y_); c = cz(q); u = np.stack([x * wx(q), up(y_), c + (z_ - c) * wz(q)], 1); f = np.clip((z_ - c) / (0.9 * k), 0, 1); u[:, 2] += bel * k * np.exp(-((y_ - by) / (1.35 * k)) ** 2) * f * np.exp(-(x / (1.5 * k)) ** 2)
            ax = np.abs(x); t = st((ax - 0.80 * X) / (0.20 * X + 0.55 * k)) * st((y_ - (S - 1.7 * k)) / (0.8 * k)); e = np.clip(ax, X - 0.6 * k, Wr + 4 * k); rr = r(e); v = np.stack([np.sign(x) * (ax + (wx(S) - 1) * X), up(np.array([ay]))[0] + (y_ - ay) * rr, cz(S) + (az - cz(S)) * wz(S) + (z_ - az) * rr], 1); u = u * (1 - t)[:, None] + v * t[:, None]; return u * sc[0]
        sc[0] = s.o['h'] * 10 / np.ptp(g(V)[:, 1]); return g
    def body(s):
        """the skin that shows: head, neck, hands (and forearms, with short sleeves)"""
        T, U, ch, L = charted(s.Vt, s.F, s.FT, s.b.VT); keep = (L != 1) & (L != 3) & (L != 6); P = s.Vt; mid = P[T].mean(1); Nk = s.J['neck01'][0]; bare = np.abs(s.J['wrist.L'][0][0]) - 0.45 * s.k if not s.o.get('short') else s.cuff - 0.5 * s.k; keep &= (np.abs(mid[:, 0]) > bare) | (np.abs(mid[:, 0]) < 2.2) & ((np.hypot(mid[:, 0], mid[:, 2] - Nk[2]) < 1.05 * s.k) | (mid[:, 1] > s.colbase(np.arctan2(mid[:, 0], mid[:, 2] - Nk[2])) + 0.45 * s.k)) & (mid[:, 1] > s.colbase(np.arctan2(mid[:, 0], mid[:, 2] - Nk[2])) - (s.o.get('vee', 0) + 0.42) * s.k)
        head = mid[:, 1] > Nk[1] - 1.6; hand = np.abs(mid[:, 0]) > bare; Lt = L
        h = tidy(Part('head', P, T, U, ch, 'skin', 0, 2.3), keep & head & (np.abs(mid[:, 0]) < 2.2)); g = tidy(Part('hands', P, T, U, ch, 'skin', 0, 1.35), keep & hand); return h, g
    # ---- clothes
    def clothes(s):
        """shirt (or top), black trousers, boots, a tie if they wear one"""
        o = s.o; su, P = s.cloth('clothes/male_casualsuit01/male_casualsuit01.mhclo'); T, U, ch, L = charted(P, su.F, su.FT, su.VT); s.k = (s.Vt[:, 1].max() - s.Vt[:, 1].min()) / 17.6
        mk = lambda nm, ls, dens, mat='cloth': tidy(Part(nm, P, T, U, ch, mat, 1, dens), np.isin(L, ls))
        s.torso, s.sleeves, s.collar, s.legs = mk('shirt', [1], 1.0), mk('sleeves', [4, 5], 0.95), mk('collar', [0], 1.2), mk('trousers', [2, 3], 0.80)
        s.waist = np.sort(s.legs.P[:, 1])[-20:].mean() - 0.18; s.shirtRays = Rays(s.torso.P, s.torso.F); s.loosen()
        sh, Q = s.cloth('clothes/shoes03/shoes03.mhclo'); T, U, ch, L = charted(Q, sh.F, sh.FT, sh.VT); mb = Q[T].mean(1)[:, 1]; A = s.J['foot.L'][0]; sd = np.where(Q[:, 0] > 0, 1, -1); Q = Q.copy(); Q[:, 0] = sd * A[0] + (Q[:, 0] - sd * A[0]) * 1.12; Q[:, 2] = A[2] + (Q[:, 2] - A[2]) * 1.07;      # (boots, with toe caps and room in them)
        hemY = np.sort(s.legs.P[:, 1])[:20].mean(); s.boots = tidy(Part('boots', Q, T, U, ch, 'boots', 1, 0.95), mb < hemY + 0.35 * s.k)      # (no more of them than shows under the trousers)
        # (the sleeves end square, just short of the hand: a cuff turned in)
        w = abs(s.J['wrist.L'][0][0]); s.cuff = s.J['upperarm01.L'][0][0] + 1.75 * s.k if o.get('short') else w - 0.06 * s.k; S = s.J['upperarm01.L'][0]; P = s.sleeves.P; lim = S[1] - np.interp(np.abs(P[:, 0]) - S[0], [-0.6 * s.k, 0.2 * s.k, 1.3 * s.k, 2.2 * s.k], [1.25, 0.98, 0.70, 0.60]) * s.k * s.o.get('build', {}).get('arm', (1,))[0] ** 0.6; P[:, 1] = np.maximum(P[:, 1], lim + (P[:, 1] - lim) * 0.12)      # (no batwings: the pattern they're from hangs a long way down under the arms)
        q = clip(s.sleeves, s.cuff - np.abs(s.sleeves.P[:, 0])); e = lambda P_: np.abs(P_[:, 0]).mean() > s.cuff - 0.1
        for _ in range(6):
            for l in loops(q.F):
                l = np.array(l)
                if e(q.P[l]): v = q.P[l]; q.P[l] = v * 0.5 + 0.25 * (np.roll(v, 1, 0) + np.roll(v, -1, 0)); q.P[l, 0] = np.sign(v[:, 0]) * s.cuff
        ch = q.ch; m = len(q.F); q = hem(q, [(0.0, 0.05 * s.k), (-0.12 * s.k, 0.06 * s.k)], only=e); g = np.zeros((len(q.F) - m, 3, 2)); s.sleeves = q; q.ch = None if ch is None else np.concatenate([ch, g]); s.edge(q, m)
    def loosen(s):
        """work trousers, not jeans: straight down from the thigh, room at the knee, the bottoms wide over the boots with the cloth heaped up on them, and a pocket on each thigh standing out a bit"""
        k = s.k; p = s.legs; P = p.P; H, K, A = s.J['upperleg01.L'][0], s.J['lowerleg01.L'][0], s.J['foot.L'][0]; ys = [A[1], K[1], H[1]]; ax = np.interp(P[:, 1], ys, [A[0], K[0], H[0] * 0.96]); az = np.interp(P[:, 1], ys, [A[2], K[2], H[2]]); sd = np.where(P[:, 0] > 0, 1, -1); d = np.stack([P[:, 0] - sd * ax, P[:, 2] - az], 1); r = np.maximum(1e-3, np.linalg.norm(d, axis=1)); u = d / r[:, None]; bot = P[:, 1].min(); h = (P[:, 1] - bot) / k; t = (P[:, 1] - K[1]) / k
        room = np.interp(P[:, 1], [bot, A[1] + 1.0 * k, K[1] - 1.0 * k, K[1], K[1] + 1.4 * k, H[1] - 0.8 * k], [0.20, 0.15, 0.10, 0.11, 0.06, 0.0]) * k * s.o.get('loose', 1.0); inn = np.clip(-u[:, 0] * sd, 0, 1); room = room * (1 - 0.35 * inn * np.clip(t / 1.5, 0, 1)); f = s.heap(P) * k; out = room + f
        # (the back of the knee and the shin fall straight: hollows in the leg don't show in the cloth)
        q = P.copy(); q[:, 0] += u[:, 0] * out; q[:, 2] += u[:, 1] * out; x = sd * q[:, 0]; q[:, 0] = np.where((P[:, 1] < H[1] - 1.0 * k) & (x < 0.03 * k), sd * 0.03 * k, q[:, 0]); po = s.pocket(P, k); q[:, 0] += sd * 0.075 * k * po[0]; p.P = q; p.N = None
    def heap(s, P):
        """the folds: heaped round the ankles, slanting behind and across the knees, hanging from the seat (10 cm for somebody 1.76 m): the shape of them here, the same folds again in paint.py"""
        from paint import noise; k = s.k; K, H = s.J['lowerleg01.L'][0], s.J['upperleg01.L'][0]; sd = np.where(P[:, 0] > 0, 1, -1); ax = np.interp(P[:, 1], [s.J['foot.L'][0][1], K[1], H[1]], [s.J['foot.L'][0][0], K[0], H[0]]); a = np.arctan2(P[:, 0] * sd - ax, P[:, 2] - K[2]); bot = s.J['foot.L'][0][1] - 0.4 * k; h = (P[:, 1] - bot) / k; t = (P[:, 1] - K[1]) / k; c = np.stack([np.cos(a), np.sin(a)], 1)
        n = lambda y, sl, sz, sm: noise(np.stack([c[:, 0] * 0.9 + 3 * sd, y / sz + sl * a, c[:, 1] * 0.9], 1), 1.0, sm, 2); rd = lambda v: 1 - np.clip(np.abs(v) * 1.6, 0, 1) ** 0.8
        g = lambda y0, w: np.exp(-((h if y0 < 9 else t) - (y0 if y0 < 9 else y0 - 99)) ** 2 / w ** 2); lo = np.exp(-(np.maximum(0, h - 0.25) / 0.85) ** 2); kn = np.exp(-(t / 0.75) ** 2); up = np.exp(-(((H[1] - 0.7 * k - P[:, 1]) / k) / 0.9) ** 2)
        return 0.115 * lo * (rd(n(h, 0.10, 0.30, 81)) - 0.5) + 0.085 * kn * (0.6 + 0.4 * np.clip(-c[:, 0], -1, 1)) * (rd(n(h, 0.30, 0.42, 83)) - 0.5) + 0.050 * up * (rd(n(h, -0.55, 0.45, 85)) - 0.5) + 0.030 * (rd(n(h, 0.5, 0.95, 87)) - 0.5)
    def pocket(s, P, k):
        """the pocket on the outside of each thigh: how much on it each place is, and where on it (across, up; -1 to 1)"""
        from paint import step; K, H = s.J['lowerleg01.L'][0], s.J['upperleg01.L'][0]; yc = K[1] + 1.55 * k; ax = np.interp(P[:, 1], [K[1], H[1]], [K[0], H[0]]); az = np.interp(P[:, 1], [K[1], H[1]], [K[2], H[2]]); a = np.arctan2(P[:, 2] - az, np.abs(P[:, 0]) - ax); u = a / 0.62; v = (P[:, 1] - yc) / (0.72 * k); return step(np.abs(u), 1.06, 0.94) * step(np.abs(v), 1.05, 0.95) * (np.abs(P[:, 0]) > ax), u, v
    def edge(s, q, m):
        """the turned-in edge's own bits of the picture: next to the triangle each grew from"""
        if q.ch is None: return
        c = dict(zip(map(tuple, np.round(q.P[q.F[:m].ravel()] * 2000).astype(int)), zip(q.ch[:m].reshape(-1, 2), q.uv[:m].reshape(-1, 2)))); t = cKDTree(q.P[q.F[:m].ravel()]); d, i = t.query(q.P[q.F[m:].ravel()]); q.ch[m:] = q.ch[:m].reshape(-1, 2)[i].reshape(-1, 3, 2); q.uv[m:] = q.uv[:m].reshape(-1, 2)[i].reshape(-1, 3, 2)
    def colbase(s, a):
        """how high the bottom of the collar is, all the way round (a: from the front)"""
        return s.J['neck01'][0][1] + (-0.21 - 0.25 * np.cos(a)) * s.k
    def clear(s, rays, P, N, room):
        """how far each point has to be pushed out to stand room clear of what's there"""
        out = np.zeros(len(P)); k = s.k
        for i in range(len(P)): h = rays.hit(P[i] + N[i] * 1.6 * k, -N[i], 3.2 * k); out[i] = 0 if h is None else max(0, 1.6 * k - np.linalg.norm(h[0] - P[i] - N[i] * 1.6 * k) + room)
        return out
    def navel(s, P, F):
        """no belly button showing through: the front of the tummy laid flat across it"""
        k = s.k; e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); l = np.linalg.norm(P[e[:, 0]] - P[e[:, 1]], axis=1); m = np.bincount(e[:, 0], l, len(P)) / np.maximum(1, np.bincount(e[:, 0], minlength=len(P))); z = P[:, 2] > np.median(P[:, 2]); g = z & (np.abs(P[:, 0]) < 0.12 * k) & (P[:, 1] > s.waist - 0.3 * k) & (P[:, 1] < s.waist + 1.9 * k); c = P[np.nonzero(g)[0][m[g].argmin()]]
        r = np.hypot(P[:, 0] - c[0], P[:, 1] - c[1]) / k; u = lambda q: np.stack([np.ones(len(q)), *(((q[:, :2] - c[:2]) / k).T), *((((q[:, :2] - c[:2]) / k) ** 2).T)], 1); a = z & (r > 0.42) & (r < 1.0); w = np.linalg.lstsq(u(P[a]), P[a, 2], rcond=None)[0]; f = np.clip((0.55 - r) / 0.2, 0, 1) * z; q = P.copy(); q[:, 2] += (u(P) @ w - P[:, 2]) * f; return q
    def under(s):
        """the shirt's body as it lies under the vest: the person's own shape, eased, just clear of the skin"""
        k = s.k; S = s.J['upperarm01.L'][0]; ny = s.J['neck01'][0][1] + 0.12 * k; TB = tris(s.F)[0]; m = s.Vt[TB].mean(1); t = tidy(Part('t', s.Vt, TB, None, None), (np.abs(m[:, 0]) < S[0] + 1.25 * k) & (m[:, 1] < ny + 0.7 * k) & (m[:, 1] > s.waist - 1.2 * k)); L = pieces(t.F, len(t.P)); t = tidy(t, L[t.F[:, 0]] == np.bincount(L).argmax()); t = quarter(t, (np.abs(t.P[:, 0]) < S[0] + 0.6 * k) & (t.P[:, 1] > S[1] - 0.9 * k))
        t.P = s.navel(t.P, t.F); P = smooth(t.P, t.F, 8, 0.5);N = normals(P, t.F); P = P + N * smooth(s.clear(s.skin, P, N, 0.06 * k), t.F, 3, 0.5)[:, None]; P = smooth(P, t.F, 3, 0.4); P = s.even(P, t.F, np.clip((S[1] - 0.2 * k - P[:, 1]) / (0.4 * k), 0, 1) * np.clip((N[:, 2] - 0.3) / 0.3, 0, 1), (1,), 0.35); s.ub = (P, t.F); s.ubr = Rays(P, t.F)
    def outline(s, P, low, arm, neck):
        """how far inside the vest's outline each place is: its hem, its armholes, its neck"""
        k = s.k; S = s.J['upperarm01.L'][0]; ny = s.J['neck01'][0][1] + 0.12 * k; x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2] - S[2]; w = S[0] / (1.88 * k); hem_ = y - (s.waist + low * k - 0.12 * k * np.cos(np.clip(P[:, 0] / (1.7 * k), -1, 1) * np.pi / 2)); ax, ay, rx, ry = arm; el = (np.sqrt(((x - ax * k * w) / (rx * k)) ** 2 + ((y - (S[1] - ay * k)) / (ry * k)) ** 2) - 1) * 0.8 * k; out = np.where(y > S[1] - ay * k, 1.62 * k * w - x, 9); el = np.minimum(el, out)
        f = np.clip((z + 0.25 * k) / (0.7 * k), 0, 1); f = f * f * (3 - 2 * f); nr = neck[2] + (neck[1] - neck[2]) * f; ne = (np.sqrt((x / (neck[0] * k)) ** 2 + (np.minimum(0, y - ny) / (nr * k)) ** 2) - 1) * 0.8 * k; return hem_, el, ne
    def vest(s, thick=0.24, low=0.42, arm=(2.12, 0.52, 0.86, 0.98), neck=(1.02, 1.32, 0.5), flat=110):
        """a stab vest: the body's own shape smoothed right out and stood off the shirt, cut to a vest's outline, with a thick turned edge"""
        k = s.k; s.under(); P, F = s.ub; P = smooth(P, F, flat, 0.6); N = normals(P, F); sr = Rays(*(lambda q: (q.P, q.F))(join('w', [Part('u', *s.ub), s.sleeves.copy(uv=None, ch=None), s.legs.copy(uv=None, ch=None)]))); s.cutas = (low, arm, neck)
        fr = np.clip((N[:, 2] - 0.2) / 0.5, 0, 1); bk = np.clip((-N[:, 2] - 0.2) / 0.5, 0, 1); d = s.clear(sr, P, N, thick * k * 0.6); d = smooth(np.maximum(d, 0.05 * k), F, 30, 0.5); P = P + N * (d + thick * k * 0.4 * np.maximum(fr, bk))[:, None]; P = smooth(P, F, 22, 0.5); N = normals(P, F)
        P = P + N * smooth(s.clear(sr, P, N, 0.10 * k), F, 4, 0.5)[:, None]; P = s.navel(smooth(P, F, 4, 0.4), F)
        v = clip(Part('vest', P, F, None, None, 'vest', 1, 1.25), np.minimum.reduce(s.outline(P, low, arm, neck))); L = pieces(v.F, len(v.P)); v = plug(tidy(v, L[v.F[:, 0]] == np.bincount(L).argmax()), 2.0 * k)
        # (the cut line eased, so it doesn't follow the body's own squares)
        for _ in range(14):
            for l in loops(v.F): l = np.array(l); v.P[l] = v.P[l] * 0.5 + 0.25 * (np.roll(v.P[l], 1, 0) + np.roll(v.P[l], -1, 0))
        inner = np.ones(len(v.P)); inner[np.unique(rim_edges(v.F))] = 0; v.P = smooth(v.P, v.F, 4, 0.5, inner)
        s.fair(v); s.vrays = Rays(v.P, v.F); s.vface = v; e = rim_edges(v.F); q = np.linspace(0, 1, 6)[None, :, None]; s.vrim = cKDTree((v.P[e[:, 0]][:, None] * (1 - q) + v.P[e[:, 1]][:, None] * q).reshape(-1, 3)); v = hem(v, [(0.045 * k, 0.03 * k), (0.06 * k, 0.09 * k), (0.03 * k, 0.17 * k), (-0.10 * k, 0.22 * k)]); s.v = v; s.setin(); return v
    def even(s, P, F, w, sides=(1, -1), r=0.42):
        """laid evenly over whatever its points do there: each one's depth worked out again from everything round about it, by how much of the surface it stands for (points crowded together stand proud, however often they're smoothed). w: how much, each point"""
        k = s.k; N = normals(P, F); A = np.zeros(len(P)); np.add.at(A, F.ravel(), np.repeat(np.linalg.norm(fnormals(P, F), axis=1), 3)); P = P.copy()
        for sg in sides:
            m = np.nonzero((N[:, 2] * sg > 0.12) & (A > 0))[0]; Q = P[m]; g_ = np.nonzero(w[m] > 0)[0]
            if not len(g_): continue
            t = cKDTree(Q[:, :2]); out = Q[:, 2].copy(); L = t.query_ball_point(Q[g_, :2], 2.2 * r * k)
            for i, l in zip(g_, L): j = np.array(l); e = (Q[j, :2] - Q[i, :2]) / (r * k); g = A[m[j]] * np.exp(-(e ** 2).sum(1)); X = np.stack([np.ones(len(j)), e[:, 0], e[:, 1]], 1); out[i] = np.linalg.lstsq((X * g[:, None]).T @ X + 1e-9 * np.eye(3), (X * g[:, None]).T @ Q[j, 2], rcond=None)[0][0]
            P[m, 2] += (out - Q[:, 2]) * w[m]
        return P
    def fair(s, v):
        """the plates in a vest are smooth: the front and the back of it"""
        k = s.k; N = normals(v.P, v.F); d, _ = cKDTree(np.concatenate([v.P[l] for l in loops(v.F)])).query(v.P); v.P = s.even(v.P, v.F, np.clip((np.abs(N[:, 2]) - 0.25) / 0.35, 0, 1) * np.clip((d - 0.08 * k) / (0.35 * k), 0, 1))
    def setin(s):
        """the sleeves' tops drawn in to lie against the shirt all round the armhole (the pattern they're from is a loose one: it stood off, open)"""
        from paint import step
        k = s.k; q = s.sleeves; R = [l for l in loops(q.F) if np.abs(q.P[l][:, 0]).mean() < s.cuff - 0.3 * k]; r = s.seam = cKDTree(np.concatenate([q.P[l] for l in R])); d = r.query(q.P)[0]; w = step(d, 1.15 * k, 0.12 * k)
        for i in np.nonzero(w > 0.01)[0]: h, n, _ = s.ubr.near(q.P[i]); q.P[i] = q.P[i] * (1 - w[i]) + (h + n * (0.05 * k * min(1, d[i] / (0.25 * k)) - 0.02 * k)) * w[i]
        q.P = smooth(q.P, q.F, 2, 0.5, w); q.N = None
    def hidden(s, p, deep=0.32, far=0.9):
        """which triangles of p are well under the vest (never seen): cut away"""
        N = normals(p.P, p.F); d, _ = s.vrim.query(p.P); g = np.zeros(len(p.P), bool)
        for i in np.nonzero(d > deep * s.k)[0]:
            h = s.vrays.hit(p.P[i] - N[i] * 0.05, N[i], far * s.k); g[i] = h is not None or np.linalg.norm(s.vrays.near(p.P[i])[0] - p.P[i]) < 0.3 * s.k      # (or just come through it)
        return g[p.F].all(1)
    def under_vest(s, p, deep=0.10, near=0.6):
        """which triangles of p have the vest over them (or have come through it): the vest's always outside"""
        k = s.k; g = np.zeros(len(p.P), bool)
        for i in range(len(p.P)): a, n, _ = s.vrays.near(p.P[i]); g[i] = np.linalg.norm(p.P[i] - a) < near * k and s.vrim.query(a)[0] > deep * k
        return g[p.F].all(1)
    def press(s, p, most=0.9):
        """a loose shirt squashed flat where the vest lies over it"""
        q = p.copy(); k = s.k; d, _ = s.vrim.query(q.P)
        for i in range(len(q.P)):
            a, n, _ = s.vrays.near(q.P[i]); v = q.P[i] - a; e = v @ n
            if np.linalg.norm(v) < most * k and e > -0.06 * k and np.abs(e) > 0.75 * np.linalg.norm(v): b = min(1, max(0, (s.vrim.query(a)[0] - 0.02 * k) / (0.12 * k))); q.P[i] = q.P[i] * (1 - b) + (a - n * 0.07 * k) * b
        q.N = None; return q
    def belt(s, y0=None, h=0.52):
        """a duty belt round the top of the trousers"""
        k = s.k; y = (s.waist if y0 is None else y0) - 0.1 * k; r = Rays(s.legs.P, s.legs.F); m = s.legs.P[np.abs(s.legs.P[:, 1] - y) < 0.3]; c = (0, (m[:, 2].max() + m[:, 2].min()) / 2); mid = np.array([0, 0, c[1]]); n = 56; ys = np.array([-1, -0.33, 0.33]); R = []
        for j in ys:
            q = np.linalg.norm((around(r, y + j * h * k / 2, c, n) - mid)[:, [0, 2]], axis=1); q = np.where(q > 3.2 * k, np.median(q), q)
            for _ in range(5): q = np.maximum(q * 0.99, 0.5 * q + 0.25 * (np.roll(q, 1) + np.roll(q, -1)))
            R.append(q)
        R = np.array(R); a = np.arange(n) / n * 2 * np.pi; hh = h * k / 2; G = []
        for e, yy in [(-0.06, -hh), (0.05, -hh), (0.085, -hh + 0.03), (0.085, 0), (0.085, hh - 0.03), (0.05, hh), (-0.06, hh)]: v = np.clip(yy / hh, -1, 0.33); q = R[1] + e * k; G.append(np.stack([np.sin(a) * q, np.full(n, y + yy), np.cos(a) * q + c[1]], 1))
        G = np.array(G); G = np.concatenate([G, G[:, :1]], 1); s.beltAt = (y, R[1] + 0.085 * k, c[1]); return sheet('belt', G, 'belt', dens=0.9)
    def cinch(s, *L):
        """what's under the belt drawn in by it, and only blousing out a little way above and below"""
        y0, far, cz = s.beltAt; k = s.k; n = len(far); out = []
        for p in L:
            q = p.copy(); a = np.arctan2(q.P[:, 0], q.P[:, 2] - cz) % (2 * np.pi); r = np.hypot(q.P[:, 0], q.P[:, 2] - cz); i = a / (2 * np.pi) * n; j = i.astype(int) % n; lim = far[j] * (1 - i % 1) + far[(j + 1) % n] * (i % 1) - 0.115 * k; lim = lim + np.maximum(0, np.abs(q.P[:, 1] - y0) - 0.20 * k) * 1.1; near = np.abs(q.P[:, 1] - y0) < 0.6 * k
            f = np.where(near & (r > lim), lim / np.maximum(1e-6, r), 1.0); q.P[:, 0] *= f; q.P[:, 2] = cz + (q.P[:, 2] - cz) * f; q.N = None; out.append(q)
        return out
    def onbelt(s, p, deg, dy=0.0, lift=0.0, tilt=0.0):
        cy, far, cz = s.beltAt; a = np.radians(deg) % (2 * np.pi); n = len(far); i = a / (2 * np.pi) * n; r = far[int(i) % n] * (1 - i % 1) + far[(int(i) + 1) % n] * (i % 1); r = max(r, far[(int(i) - 1) % n], far[(int(i) + 2) % n]); d = np.array([np.sin(a), 0, np.cos(a)])
        return put(p, np.array([d[0] * r, cy + dy * s.k, d[2] * r + cz]), d, lift=lift)
    def onvest(s, p, x, y, back=False, lift=0.0, up=(0, 1, 0)):
        """on the vest at (x, y above the belt), facing out"""
        k = s.k; o = np.array([x * k, s.waist + y * k, -9.0 if back else 9.0]); h = s.vrays.hit(o, (0, 0, 1 if back else -1)); q = put(p, h[0], h[1], up, lift); return q
    def eyes(s):
        """the eyeballs: the front of them, no clear shell"""
        e = mh.Proxy('eyes/high-poly/high-poly.mhclo', mh.MH); P = s.on(e); T, U, ch, L = charted(P, e.F, e.FT, e.VT); C = pieces(T, len(P))[T[:, 0]]; out = []; s.eye = {}
        for c in np.unique(C):
            m = C == c; z = P[T[m]].reshape(-1, 3)
            if U[m][:, :, 0].min() > 0.85: continue      # (the clear shell)
            mid = (z.min(0) + z.max(0)) / 2; r = (z[:, 0].max() - z[:, 0].min()) / 2; mid[2] = z[:, 2].max() - r; sd = 'L' if mid[0] > 0 else 'R'; s.eye[sd] = (mid, r); out.append(tidy(Part('eye' + sd, P, T, None, None, 'eye', 0, 3.0), m & (P[T].mean(1)[:, 2] > mid[2] + 0.25 * r)))
        return out
    # ---- the head: hair as a thick shell round the skull, hats that fit over it
    def skull(s, na=72, ne=34):
        """how far out the head is in every direction from its middle (the ears left out), and where the hair line comes"""
        k = s.k; ey = s.eye['L'][0][1]; c = s.c = np.array([0, ey + 0.22 * k, s.eye['L'][0][2] - 0.95 * k]); s.ey = ey; ear = np.zeros(len(s.Vt), bool)
        for f in ('flap-incr', 'lobe-incr', 'wing-incr'):
            for sd in 'lr': i, d = mh.target(f'ears/{sd}-ear-{f}'); ear[i[np.linalg.norm(d, axis=1) > 0.012]] = True
        TB = tris(s.F)[0]; s.earV = ear; a = np.arange(na) / na * 2 * np.pi - np.pi; e = np.radians(np.linspace(-62, 88, ne)); R = np.full((ne, na), np.nan)
        for i in range(ne):
            for j in range(na):
                d = np.array([np.cos(e[i]) * np.sin(a[j]), np.sin(e[i]), np.cos(e[i]) * np.cos(a[j])]); h = s.skin.hit(c + d * 1.9 * k, -d, 1.9 * k)
                if h and not ear[TB[h[2]]].any(): R[i, j] = np.linalg.norm(h[0] - c)
        bad = np.isnan(R); R[bad] = np.nanmedian(R)
        for _ in range(400): q = 0.25 * (np.roll(R, 1, 1) + np.roll(R, -1, 1) + np.vstack([R[:1], R[:-1]]) + np.vstack([R[1:], R[-1:]])); R[bad] = q[bad]
        s.sk = (a, e, R); return R
    def lined(s, a, y):
        """how far inside the hair line each place is (10 cm; a: degrees round from the front, either side; y: above the eyes): the true distance, so a line running straight down past the ear counts the same as one across"""
        L = np.array(s.o['hair']['line'], float); L = np.stack([np.interp(np.linspace(0, len(L) - 1, 400), np.arange(len(L)), L[:, i]) for i in (0, 1)], 1); a = np.abs(a); d, _ = cKDTree(L * [0.0165, 1]).query(np.stack([a.ravel() * 0.0165, y.ravel()], 1)); return (d * np.where(y.ravel() > np.interp(a.ravel(), L[:, 0], L[:, 1]), 1, -1)).reshape(a.shape)
    def strand(s, D, pole=None):
        """which way the hair lies: out from the crown (or in to a bun): numbers for each direction D from the middle of the head, for paint.py to draw the hairs along"""
        d = unit(np.array(pole if pole is not None else s.o['hair'].get('pole', (0, .86, -.51)), float)); x = unit(np.cross([0, 0, 1.0], d)) if abs(d[2]) < .95 else np.array([1.0, 0, 0]); y = np.cross(d, x); c = np.clip(D @ d, -1, 1); return dict(cx=D @ x, cy=D @ y, rr=0.95 * np.sqrt(1 - c * c), sl=np.arccos(c) * 0.95)
    def hair(s, thick, clump=0.03, fade=0.35, top=None, name='hair', dens=1.7, na=112, ne=46, only=None):
        """the hair, a shell round the skull. thick(a, e, f): how deep it is (10 cm); top: only what's below this height (under a hat)"""
        from paint import noise, step
        a, e, R = s.sk; k = s.k; A = np.linspace(-np.pi, np.pi, na + 1); E = np.radians(np.linspace(-62, 89.5, ne)); from scipy.interpolate import RectBivariateSpline as RB
        aa = np.concatenate([a - 2 * np.pi, a, a + 2 * np.pi]); r = RB(e, aa, np.concatenate([R, R, R], 1), kx=2, ky=2, s=0.02)(E, A); ga, ge = np.meshgrid(A, E); D = np.stack([np.cos(ge) * np.sin(ga), np.sin(ge), np.cos(ge) * np.cos(ga)], -1); P = s.c + D * r[..., None]; f = s.lined(np.degrees(ga), (P[..., 1] - s.ey) / k)
        # (down the back of the neck it's laid on the skin itself, not on the eased skull: it hollows in there)
        up_ = D.copy()
        for i, j in zip(*np.nonzero((np.abs(ga) > np.radians(92)) & (P[..., 1] < s.ey - 0.10 * k) & (f > -0.5))):
            h, n, _ = s.skin.near(P[i, j]); w = np.clip((s.ey - 0.10 * k - P[i, j, 1]) / (0.25 * k), 0, 1) * np.clip((abs(np.degrees(ga[i, j])) - 92) / 20, 0, 1)
            if np.linalg.norm(h - P[i, j]) < 0.4 * k: P[i, j] += (h - P[i, j]) * w; up_[i, j] = unit(D[i, j] * (1 - w) + n * w)
        f = f + 0.022 * noise(P, 0.16, 8, 2); t = thick(np.degrees(ga), np.degrees(ge), f) * k * step(f, -0.02, fade); at = s.strand(D); w = np.arctan2(at['cy'], at['cx']); cl = noise(np.stack([np.cos(w) * 7, np.sin(w) * 7, at['sl'] * 0.9], -1).reshape(-1, 3), 1.0, 21, 3).reshape(t.shape)
        Q = P + up_ * (t * (1 + cl * clump / 0.1) - 0.012 * k)[..., None]; q = Part(name, Q.reshape(-1, 3), sheet_f(Q.shape), None, None, 'hair', 0, dens, f=f.ravel(), t=t.ravel(), **{n: v.ravel() for n, v in at.items()}); w = f if top is None else np.minimum(f, (top - Q[..., 1]) / k)
        if only is not None: w = np.minimum(w, only(P))
        return clip(q, w.ravel())
    def ring(s, y, tilt=0.0, n=64, hair=0.12):
        """round the head at height y (above the eyes; tilt: lower at the back by this much a 10 cm): the oval a hat sits on: (middle z, half its width, half its length)"""
        k = s.k; r = np.array([[p[0], p[1], p[2]] for p in around(s.skin, s.ey + y * k, (0, s.c[2]), n)]); return (r[:, 2].max() + r[:, 2].min()) / 2, np.percentile(np.abs(r[:, 0]), 94) + hair * k, (r[:, 2].max() - r[:, 2].min()) / 2 + hair * k
    def share(s, q):
        """how much of the head's turn each bit of the head and neck follows: all of it from the jaw up, easing away down the neck"""
        n = s.rig.names; W = np.zeros(len(n))
        for i, b in enumerate(n):
            c, d = b, 0
            while c and c != 'head': c = s.rig.d['bones'][c]['parent']
            W[i] = 1.0 if c == 'head' else {'neck03': .72, 'neck02': .40, 'neck01': .12}.get(b, 0)
        t = cKDTree(s.Vt); return (s.W @ W)[t.query(q.P)[1]]
    # ---- where things are on the face, for paint.py
    def face(s):
        """the rims of the eyes and the line of the mouth (where the skin turns in), the nose's tip, the brows, which way the eyes look"""
        F, FT = s.F, s.FT; L = pieces(tris(FT)[0], len(s.b.VT))[FT[:, 0]]; vs = lambda l: set(F[L == l].ravel().tolist()); sk = vs(0); k = s.k
        def line(ix):      # (their points in order along it, closely spaced)
            E = {}; e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]]); e = e[np.isin(e, list(ix)).all(1) & (e[:, 0] != e[:, 1])]; P = s.Vt[e]; t = np.linspace(0, 1, 9)[None, :, None]; return (P[:, :1] * (1 - t) + P[:, 1:] * t).reshape(-1, 3)
        s.mouth = line(sk & vs(1)); s.rim = {}
        for l, sd in ((3, 'R'), (6, 'L')):
            R = line(sk & vs(l)); x0, x1 = R[:, 0].argmin(), R[:, 0].argmax(); m = R[x0][1] + (R[:, 0] - R[x0][0]) / (R[x1][0] - R[x0][0]) * (R[x1][1] - R[x0][1]); s.rim[sd] = (R[R[:, 1] >= m - 0.003], R[R[:, 1] < m + 0.003], R[x0], R[x1])
        w = s.Vt[np.unique(F[L == 0])]; f = w[(np.abs(w[:, 0]) < 0.1 * k) & (w[:, 1] < s.ey) & (w[:, 1] > s.ey - 0.9 * k)]; s.nosetip = f[f[:, 2].argmax()]; g = np.array([0.0, -0.02, 1.0]); s.gaze = {sd: unit(g + np.array([-0.02 if sd == 'L' else 0.02, 0, 0])) for sd in 'LR'}; s.kd = {}
        s.brow = None
        if s.o.get('brow'): e = mh.Proxy('eyebrows/{0}/{0}.mhclo'.format(s.o['brow'])); P = s.on(e); T, U = tris(e.F, e.VT[e.FT]); s.brow = (Rays(P, T), U, P[T], X + '/eyebrows/{0}/{0}.png'.format(s.o['brow']))
    def far(s, key, L, p):
        if key not in s.kd: s.kd[key] = cKDTree(L)
        return s.kd[key].query(p, distance_upper_bound=1.0)[0]
    def lips(s, p):
        from paint import pic, look, step, lin; k = s.k; d = np.minimum(9, s.far('mouth', s.mouth, p)) / k
        im = lin(pic(X + '/skins/textures/young_lightskinned_female_diffuse.png')); q = im[:, :, 1] / np.maximum(1e-3, im[:, :, 0]); s_ = s.dotuv; near = d < 0.32; r = np.zeros(len(p)); r[near] = step(look(q, s_[near]), 0.50, 0.36); return r * step(d, 0.30, 0.18), step(d, 0.030, 0.004)
    def lids(s, p):
        k = s.k; up = np.min([np.minimum(9, s.far('u' + a, s.rim[a][0], p)) for a in 'LR'], 0) / k; lo = np.min([np.minimum(9, s.far('l' + a, s.rim[a][1], p)) for a in 'LR'], 0) / k; from paint import step; return step(up, 0.040, 0.012) * (up < lo + 0.004), step(lo, 0.030, 0.006) * (lo <= up)
    def lidtop(s, p):
        up = np.min([np.minimum(9, s.far('u' + a, s.rim[a][0], p)) for a in 'LR'], 0) / s.k; from paint import step; return step(up, 0.30, 0.05) * (p[:, 1] > s.ey)
    def lidover(s, p, sd):      # (the shadow the top lid and its lashes throw on the eye)
        d = s.far('u' + sd, s.rim[sd][0], p) / s.k; e = np.minimum(s.far('l' + sd, s.rim[sd][1], p) / s.k, 9); return np.clip(np.exp(-np.minimum(d, 9) / 0.055) + 0.35 * np.exp(-e / 0.02), 0, 1)
    def nails(s, p, n): return np.zeros(len(p))
    def beard(s, p):
        from paint import step, noise; k = s.k; x, y = np.abs(p[:, 0]) / k, (p[:, 1] - s.ey) / k; z = p[:, 2] - s.c[2]; mo = np.minimum(9, s.far('mouth', s.mouth, p)) / k; top = np.interp(x, [0, .22, .30, .45, .62, .75, .9], [-.62, -.62, -.72, -.80, -.45, -.02, .05]); f = step(y, top + 0.07, top - 0.06) * step(y, -1.72, -1.45) * step(z / k, -0.12, 0.12); f = f * step(mo, 0.055, 0.12); return f * (0.75 + 0.35 * noise(p, 0.35, 77, 2)) * np.where(s.isear(p), 0, 1)
    def isear(s, p):
        if 'ear' not in s.kd: s.kd['ear'] = cKDTree(s.Vt[s.earV])
        return s.kd['ear'].query(p, distance_upper_bound=0.5)[0] < 0.035 * s.k
    def hairline(s, p):
        from paint import noise; v = p - s.c; f = s.lined(np.degrees(np.arctan2(v[:, 0], v[:, 2])), (p[:, 1] - s.ey) / s.k) + 0.022 * noise(p, 0.16, 8, 2); d = s.kd['ear'].query(p, distance_upper_bound=0.5)[0] / s.k if 'ear' in s.kd or s.isear(p[:1]) is not None else 9; return f - 0.30 * np.exp(-(np.minimum(d, 9) / 0.07) ** 2)
    def browat(s, p):
        from paint import pic, look; r, U, C, im = s.brow; a = np.zeros(len(p)); m = np.nonzero((p[:, 1] > s.ey - 0.05 * s.k) & (p[:, 1] < s.ey + 0.55 * s.k) & (p[:, 2] > s.c[2] + 0.4 * s.k))[0]; uv = np.zeros((len(m), 2)); ok = np.zeros(len(m), bool)
        for j, i in enumerate(m):
            h = r.t.find_nearest(p[i].tolist(), 0.10 * s.k)
            if h[0] is None: continue
            q = np.array(h[0]); A, B, D = C[h[2]]; e, f, g = B - A, D - A, q - A; d00, d01, d11, d20, d21 = e @ e, e @ f, f @ f, g @ e, g @ f; dd = d00 * d11 - d01 * d01; v = (d11 * d20 - d01 * d21) / dd; w = (d00 * d21 - d01 * d20) / dd; uv[j] = U[h[2]][0] * (1 - v - w) + U[h[2]][1] * v + U[h[2]][2] * w; ok[j] = min(v, w, 1 - v - w) > -0.02 and np.linalg.norm(np.cross(q - p[i], np.cross(e, f)) / np.linalg.norm(np.cross(e, f))) < 0.004 * s.k
        a[m[ok]] = look(pic(im, 'RGBA')[:, :, 3], uv[ok]); return a
# ---- hats: each made round the oval (z0, rx, rz) with its bottom edge at y = 0, then tipped and set on the head
def oval(a, rx, rz): return np.stack([np.sin(a) * rx, np.cos(a) * rz], -1)
def grid(rows, z0): return np.stack([np.concatenate([r, r[:1]]) for r in rows]) + np.array([0, 0, z0])
def ringrow(a, rx, rz, out, y): o = oval(a, rx, rz); d = unit(np.stack([np.sin(a) / rx, np.cos(a) / rz], -1)); q = o + d * np.asarray(out)[..., None]; return np.stack([q[:, 0], np.broadcast_to(y, len(a)), q[:, 1]], -1)
def helmet(k, o, n=48):
    """a policeman's tall helmet: a brim dipping front and back, a leather band, the dome, a boss on the top"""
    z0, rx, rz = o; a = np.arange(n) / n * 2 * np.pi; c = np.cos(a); b = (0.10 + 0.30 * np.maximum(0, c) ** 1.5 + 0.34 * np.maximum(0, -c) ** 1.5) * k; dip = -(0.10 * np.maximum(0, c) ** 2 + 0.20 * np.maximum(0, -c) ** 2) * k; H = 1.62 * k
    rows = [ringrow(a, rx, rz, -0.05 * k, 0.10 * k), ringrow(a, rx, rz, 0 * a, 0.02 * k), ringrow(a, rx, rz, b * 0.97, dip - 0.01 * k), ringrow(a, rx, rz, b, dip + 0.015 * k), ringrow(a, rx, rz, b * 0.97, dip + 0.045 * k), ringrow(a, rx, rz, b * 0.35, dip * 0.4 + 0.07 * k), ringrow(a, rx, rz, 0.05 * k + 0 * a, 0.10 * k)]
    dome = [(0.16, 0.055), (0.38, 0.055)] + [(h, None) for h in (0.40, 0.55, 0.72, 0.9, 1.05, 1.2, 1.33, 1.44, 1.52, 1.575, 1.61)]
    for h, e in dome:
        if e is not None: rows.append(ringrow(a, rx, rz, e * k + 0 * a, h * k)); continue
        t = (h - 0.38) / (1.62 - 0.38); f = (1 - t ** 2.5) ** (1 / 1.9); rows.append(np.stack([np.sin(a) * rx * f * 1.03, np.full(n, h * k), np.cos(a) * rz * f * 1.03], -1))
    rows.append(np.stack([0 * a, np.full(n, 1.62 * k), 0 * a], -1)); G = grid(rows, z0); m = sheet('helmet', G, 'felt', dens=1.25); m.uv = m.uv; boss = turned('boss', [(0.0, 1.60 * k), (0.17 * k, 1.585 * k), (0.17 * k, 1.63 * k), (0.10 * k, 1.68 * k), (0.09 * k, 1.74 * k), (0.0, 1.77 * k)][1:], 20, mat='boss'); boss.P[:, 2] += z0
    plate = badge(k, 0.40); plate = put(plate, [0, 0.90 * k, z0 + rz * 1.045], [0, 0.10, 1]); return [m, boss, plate]
def badge(k, r):
    """a plain silver badge: a pointed star with a round boss (no force's)"""
    n = 48; a = np.arange(n) / n * 2 * np.pi; tri = np.abs(((a / (2 * np.pi) * 8) + 0.5) % 1 - 0.5) * 2; pt = r * k * (1.0 - 0.26 * tri); q = r * k; rows = [np.stack([np.sin(a) * w, np.cos(a) * w, np.full(n, z * k)], -1) for w, z in ((pt, -0.03), (pt, 0.012), (0 * a + q * .60, 0.045), (0 * a + q * .58, 0.075), (0 * a + q * .50, 0.085), (0 * a + q * .46, 0.066), (0 * a, 0.070))]; G = np.stack([np.concatenate([v, v[:1]]) for v in rows]); return sheet('badge', G[:, ::-1], 'silver', dens=1.8)
def band(k, rx, rz, z0, y0, y1, out, n=48):
    """the chequered band round a hat"""
    a = np.arange(n) / n * 2 * np.pi; return sheet('band', grid([ringrow(a, rx, rz, e * k + 0 * a, y * k) for e, y in ((out - 0.02, y0), (out, y0 + 0.01), (out, (y0 + y1) / 2), (out, y1 - 0.01), (out - 0.02, y1))], z0), 'check', dens=1.5, v=np.repeat(np.array([0, 0, .5, 1, 1.0])[:, None], n + 1, 1).ravel())
def bowler(k, o, n=48):
    """a policewoman's hat: a round crown, a chequered band, a narrow brim turned up at the sides"""
    z0, rx, rz = o; a = np.arange(n) / n * 2 * np.pi; c = np.cos(a); b = (0.42 + 0.06 * np.abs(c)) * k; roll = (0.13 * (1 - np.abs(c)) - 0.07 * np.abs(c)) * k
    rows = [ringrow(a, rx, rz, -0.05 * k, 0.12 * k), ringrow(a, rx, rz, 0.0 * a, 0.02 * k), ringrow(a, rx, rz, b * 0.6, roll * 0.35), ringrow(a, rx, rz, b * 0.96, roll), ringrow(a, rx, rz, b, roll + 0.03 * k), ringrow(a, rx, rz, b * 0.94, roll + 0.05 * k), ringrow(a, rx, rz, b * 0.55, roll * 0.35 + 0.045 * k), ringrow(a, rx, rz, 0.08 * k + 0 * a, 0.05 * k)]
    rows += [ringrow(a, rx, rz, 0.055 * k + 0 * a, 0.08 * k), ringrow(a, rx, rz, 0.05 * k + 0 * a, 0.42 * k), ringrow(a, rx, rz, 0.02 * k + 0 * a, 0.44 * k)]
    for h in (0.55, 0.68, 0.80, 0.90, 0.97, 1.02, 1.045): t = (h - 0.44) / (1.05 - 0.44); f = (1 - t ** 2.3) ** (1 / 2.2); rows.append(np.stack([np.sin(a) * (rx + 0.02 * k) * f, np.full(n, h * k), np.cos(a) * (rz + 0.02 * k) * f], -1))
    rows.append(np.stack([0 * a, np.full(n, 1.05 * k), 0 * a], -1)); m = sheet('bowler', grid(rows, z0), 'felt', dens=1.35); p = put(badge(k, 0.24), [0, 0.36 * k, z0 + rz + 0.085 * k], [0, 0.05, 1]); return [m, p, band(k, rx, rz, z0, 0.10, 0.40, 0.066)]
def flatcap(k, o, n=48):
    """a peaked cap: a chequered band, the wide top, a shiny peak"""
    z0, rx, rz = o; a = np.arange(n) / n * 2 * np.pi; c = np.cos(a); w = (0.40 + 0.08 * np.abs(np.sin(a))) * k; hi = (0.80 + 0.17 * c) * k
    rows = [ringrow(a, rx, rz, -0.05 * k, 0.10 * k), ringrow(a, rx, rz, 0 * a, 0.0), ringrow(a, rx, rz, 0.05 * k + 0 * a, 0.0), ringrow(a, rx, rz, 0.05 * k + 0 * a, 0.42 * k), ringrow(a, rx, rz, 0.02 * k + 0 * a, 0.44 * k), ringrow(a, rx, rz, w * 0.45, 0.50 * k + (hi - 0.5 * k) * 0.25), ringrow(a, rx, rz, w * 0.9, 0.44 * k + (hi - 0.44 * k) * 0.72), ringrow(a, rx, rz, w, hi - 0.03 * k), ringrow(a, rx, rz, w * 0.93, hi + 0.02 * k)]
    for f in (0.8, 0.55, 0.28, 0.0): q = ringrow(a, rx * f, rz * f, w * f, 0) if f else np.zeros((n, 3)); q[:, 1] = hi * f + (0.80 * k) * (1 - f) + 0.05 * k * (1 - f ** 2); rows.append(q)
    m = sheet('cap', grid(rows, z0), 'felt', dens=1.3); t = np.radians(np.linspace(-66, 66, 25)); L = 0.62 * k * np.maximum(0.0, np.cos(t * 90 / 66)) ** 0.62; rs = []
    for f, th in ((0, 0.02), (0.3, 0.02), (0.65, 0.02), (0.97, 0.015), (1.0, 0.0), (0.97, -0.015), (0.65, -0.02), (0.3, -0.02), (0, -0.02)):
        q = ringrow(t, rx, rz, 0.05 * k + L * f, 0); q[:, 1] = 0.05 * k - L * f * 0.62 - 0.05 * k * f * f + th * k; rs.append(q)
    p = sheet('peak', np.array(rs) + np.array([0, 0, z0]), 'patent', dens=1.2); cord = tube('cord', [r + np.array([0, 0, z0]) for r in ringrow(np.radians(np.linspace(-64, 64, 25)), rx, rz, 0.075 * k, 0.09 * k)], 0.028 * k, 5, 'patent'); bt = [put(turned('btn', [(0.055 * k, 0), (0.055 * k, 0.02 * k), (0.03 * k, 0.045 * k), (0, 0.05 * k)], 10, mat='silver').turn(), np.array([np.sin(x) * (rx + 0.06 * k), 0.10 * k, np.cos(x) * (rz + 0.06 * k) + z0]), [np.sin(x), 0, np.cos(x)]) for x in np.radians([-66, 66])]
    b = put(badge(k, 0.27), [0, 0.40 * k, z0 + rz + 0.09 * k], [0, 0.1, 1]); return [m, p, cord, b, band(k, rx, rz, z0, 0.06, 0.40, 0.066)] + bt
def seat(L, s, y, tip=0.0):
    """a hat set on the head: its edge y above the eyes at the front, tipped back by tip degrees about the ears"""
    R = mh.rot([1, 0, 0], np.radians(-tip)); piv = np.array([0, 0, s.c[2]])
    for p in L: p.P = (p.P - piv) @ R.T + piv + np.array([0, s.ey + y * s.k, 0]); p.piece = 0; p.N = None
    return L
