# 5 NIGHTS: BEN'S WHITES (the owner, 2027-01-02: fitted, a spatula for a hand, no patch). A chef's coat and trousers cut to his own joints: each is one closed shape (round pieces run into each other), skinned over, so it follows
# his arms and waist instead of hanging off him as the jacket in his scan does. build.py does the buttons, scarf, hat and apron over it
import math, numpy as np
CHE, FAL, FAR, HAR = 1, 6, 7, 9
def sm(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def smin(a, b, k): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def cone(Q, a, b, ra, rb): a, b = np.asarray(a, float), np.asarray(b, float); t = np.clip(((Q - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1); return np.linalg.norm(Q - a - t[:, None] * (b - a), axis=1) - (ra + (rb - ra) * t)
def skin(f, lo, hi, h):      # the surface f = 0, a point to each little cube it goes through, each then put exactly on it
    n = np.ceil((np.asarray(hi) - lo) / h).astype(int) + 1; ax = [lo[i] + h * np.arange(n[i]) for i in range(3)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); D = np.concatenate([f(G[i:i + 400000]) for i in range(0, len(G), 400000)]).reshape(n); s = D < 0; c = n - 1
    cs = [s[i:i + c[0], j:j + c[1], k:k + c[2]] for i in (0, 1) for j in (0, 1) for k in (0, 1)]; tot = sum(q.astype(int) for q in cs); on = (tot > 0) & (tot < 8); idx = np.full(c, -1); idx[on] = np.arange(on.sum()); P = np.stack(np.nonzero(on), 1) * h + lo + h / 2; I = []
    for a in range(3):      # (a square round every edge the surface crosses)
        b, d = (a + 1) % 3, (a + 2) % 3; s0, s1 = np.moveaxis(s, a, 0)[:-1], np.moveaxis(s, a, 0)[1:]; X = np.stack(np.nonzero(s0 != s1), 1); oth = [k for k in range(3) if k != a]; E = np.zeros((len(X), 3), int); E[:, a] = X[:, 0]; E[:, oth[0]], E[:, oth[1]] = X[:, 1], X[:, 2]; E = E[(E[:, b] > 0) & (E[:, d] > 0) & (E[:, b] < c[b]) & (E[:, d] < c[d])]; ins = s[tuple(E.T)]; eb, ed = np.eye(3, dtype=int)[b], np.eye(3, dtype=int)[d]; q = [idx[tuple((E - u).T)] for u in (eb + ed, ed, 0 * eb, eb)]; t = np.concatenate([np.stack([q[0], q[1], q[2]], 1), np.stack([q[0], q[2], q[3]], 1)]); fl = np.r_[ins, ins]; I.append(np.where(fl[:, None], t, t[:, ::-1]))
    I = np.concatenate(I); I = I[(I >= 0).all(1)]; gr = lambda P, e: np.stack([f(P + e * v) - f(P - e * v) for v in np.eye(3)], 1) / (2 * e)
    for _ in range(5): g = gr(P, 1e-3); P = P - np.clip(f(P) / (np.linalg.norm(g, axis=1) + 1e-6), -h, h)[:, None] * g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9) * 0.8
    N = gr(P, 2e-3); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; return P, N, I
def shade(f, P, N):      # (a fold's darker at the bottom of it)
    return np.clip(0.5 + 0.5 * (f(P + N * 0.012) / 0.012), 0.45, 1) * np.clip(0.55 + 0.45 * (f(P + N * 0.035) / 0.035), 0.55, 1)
def coat(O, cloth, sh, el, wr, hipY, chin, white, g=1.0, long=True, ga=1.0):      # g: how broad; long: a jacket, down over his hips (a shirt's tucked in)
    y0 = hipY - (0.13 if long else 0.05); R = np.array([(y0 - 0.02, 0.236, 0.178, 0.004), (hipY - 0.02, 0.226, 0.168, 0.006), (hipY + 0.06, 0.212, 0.155, 0.012), (hipY + 0.115, 0.203, 0.147, 0.014), (hipY + 0.20, 0.218, 0.156, 0.014), (hipY + 0.34, 0.236, 0.160, 0.010), (hipY + 0.45, 0.232, 0.146, 0.000), (chin - 0.100, 0.205, 0.116, 0.000), (chin - 0.066, 0.116, 0.076, 0.010), (chin - 0.040, 0.074, 0.060, 0.022), (chin, 0.05, 0.05, 0.025)]); ys = np.linspace(R[0, 0], R[-1, 0], 200); T = np.stack([np.interp(ys, R[:, 0], R[:, k]) for k in (1, 2, 3)], 1); T[:, :2] *= (1 + (g - 1) * sm(chin - 0.066, chin - 0.14, ys))[:, None]
    for _ in range(60): T[1:-1] = T[1:-1] * 0.5 + 0.25 * (T[2:] + T[:-2])
    def f(Q):
        y = Q[:, 1]; a, b, c = (np.interp(y, ys, T[:, k]) for k in range(3)); z = Q[:, 2] - c; r = np.hypot(Q[:, 0], z) + 1e-6; k = (np.abs(Q[:, 0] / a) ** 2.25 + np.abs(z / b) ** 2.25) ** (1 / 2.25) + 1e-6; d = r * (1 - 1 / k); X = np.abs(Q[:, 0]); M = np.stack([X, y, Q[:, 2]], 1)
        d = smin(d, cone(M, [0.045, chin - 0.070, 0.006], [sh[0] - 0.030, sh[1] + 0.006, sh[2]], 0.030, 0.076 * ga), 0.050); aw = np.clip((X - sh[0]) / (wr[0] - sh[0]), 0, 1)
        arm = smin(cone(M, [sh[0] - 0.015, sh[1] - 0.012, sh[2]], el, 0.094 * ga, 0.073 * ga), cone(M, el, [wr[0] - 0.004, wr[1], wr[2]], 0.073 * ga, 0.050), 0.03)
        arm = -smin(-arm, wr[0] + 0.001 - X, 0.008)      # (cut square, inside the turned-back cuff: round, the end of it showed past that like a bowl)
        ce = np.exp(-((X - el[0]) / 0.060) ** 2); ang = np.arctan2(y - el[1], Q[:, 2] - sh[2] + 0.05); rr = np.hypot(y - el[1], Q[:, 2] - el[2]) + 1e-6; ci = 0.12 + 0.88 * sm(-0.35, 0.6, ((y - el[1]) * 0.45 + (Q[:, 2] - el[2]) * 0.89) / rr); arm = arm + 0.0058 * ci * ce * np.sin((X - el[0]) * 150 + 2.0 * np.sin(ang + 0.6)) + 0.0026 * sm(0, 0.15, aw) * np.sin(X * 58 + ang * 1.0 + np.sin(ang * 2 + Q[:, 0] * 4) * 1.6) * (1 - ce)      # (creased at the elbow, on the inside of the bend only: pulled tight over the outside; a few turns of cloth along it)
        d = smin(d, arm, 0.050); px = np.exp(-((X - 0.175) / 0.05) ** 2 - ((y - sh[1] + 0.085) / 0.07) ** 2); d = d + 0.0060 * px * np.sin((X + (y - sh[1]) * 0.9) * 110)      # (pulled from under the arm)
        wa = np.exp(-((y - hipY - 0.115) / 0.055) ** 2); d = d + 0.0042 * wa * np.sin(y * 150 + np.sin(Q[:, 0] * 17 + Q[:, 2] * 9) * 2.0); sk = sm(hipY + 0.06, y0, y); d = d - 0.0070 * sk * np.sin(np.arctan2(Q[:, 0], z) * 9 + 0.7)      # (gathered at the apron string, and hanging in soft pleats below)
        d = d + 0.0042 * sm(0.285, 0.245, X) * sm(hipY + 0.10, hipY + 0.16, y) * sm(hipY + 0.44, hipY + 0.30, y) * np.sin(y * 62 + X * 30 + 2.2 * np.sin(Q[:, 0] * 11 + 1) + 0.75 * np.tanh(z / 0.06))      # (and it hangs: long soft folds across him)
        return -smin(-d, y - y0, 0.026)      # (the hem's rolled: cut off square, the corner fell between the points of it, and showed as nicks all along)
    rig = cloth
    def cloth(Q):      # (his arms turn at the seam of the sleeve, rounded off, and at the elbow)
        b, w = rig(Q); X = np.abs(Q[:, 0]); g = sm(sh[0] - 0.085, sh[0] + 0.030, X) * np.maximum(sm(sh[1] - 0.17, sh[1] - 0.085, Q[:, 1]), sm(0.28, 0.34, X)); e = sm(el[0] - 0.055, el[0] + 0.055, X); lf = Q[:, 0] > 0; a = (g > 0.004) | (X > 0.34); b = np.where(a, np.where(lf, 4, 5), np.where((b == 0) | (b == CHE) | (Q[:, 1] < sh[1] - 0.2), b, CHE)); w = np.where(a, 1 - g, np.where(Q[:, 1] > sh[1] - 0.16, 0, w)); k = e > 0.004; return np.where(k, np.where(lf, FAL, FAR), b), np.where(k, 1 - e, w)
    P, N, I = skin(f, np.array([-wr[0] - 0.06, y0 - 0.03, -0.24]), np.array([wr[0] + 0.06, chin + 0.02, 0.22]), 0.0135); C = np.asarray(white)[None] * shade(f, P, N)[:, None]; C = C * (1 - 0.75 * sm(-0.35, -0.95, N[:, 1:2]) * (P[:, 1:2] < y0 + 0.02)); b, w = cloth(P); O.add(P, N, None, I, b, 16, C, gloss=0.10, W=w); print('coat', len(I))
    for s in (1, -1):      # (the cuffs, turned back)
        m = lambda p: np.array([p[0] * s, p[1], p[2]]); d = (np.array(wr) - el) / np.linalg.norm(np.array(wr) - el); p0, p1 = m(np.array(wr) - d * 0.078), m(np.array(wr) + d * 0.006); O.lathe(p0, p1, [(0, 0.0530), (0.0, 0.0590), (0.03, 0.0605), (0.5, 0.0575), (0.97, 0.0550), (1, 0.0530), (1.0, 0.030)], FAL if s > 0 else FAR, 4, np.asarray(white) * 0.97, 30, 0.1)
    zz = np.linspace(0.26, -0.10, 181)
    def front(x, y, memo={}):      # (how far forward his front is, there)
        k = (round(float(x), 4), round(float(y), 4))
        if k not in memo: d = f(np.stack([np.full(181, k[0]), np.full(181, k[1]), zz], 1)); i = int(np.argmax(d < 0)); memo[k] = float(zz[i - 1] + (zz[i] - zz[i - 1]) * d[i - 1] / (d[i - 1] - d[i])) if i > 0 else -0.05
        return memo[k]
    front.f, front.cloth = f, cloth
    return P, lambda y: [np.interp(y, ys, T[:, k]) for k in range(3)], front
def trousers(O, cloth, hipY, kneeY, kz, ankX, az, col):
    top = hipY - 0.045; an, kn, hp = [ankX, 0.118, az + 0.004], [ankX * 0.95, kneeY, kz - 0.004], [0.100, hipY - 0.03, 0.0]
    def f(Q):
        M = np.stack([np.abs(Q[:, 0]), Q[:, 1], Q[:, 2]], 1); y = Q[:, 1]; d = smin(cone(M, hp, kn, 0.112, 0.090), cone(M, kn, an, 0.090, 0.078), 0.03); pe = np.linalg.norm((Q - [0, hipY - 0.01, 0.0]) / [0.200, 0.11, 0.145], axis=1); d = smin(d, (pe - 1) * 0.11, 0.05); w = np.arctan2(M[:, 0] - ankX, Q[:, 2] - az)
        d = d + 0.0060 * np.exp(-((y - 0.160) / 0.055) ** 2) * np.sin(y * 130 + 1.5 * np.sin(w)) + 0.0038 * np.exp(-((y - kneeY) / 0.07) ** 2) * np.sin(y * 105 + 2.6 * np.sin(w + 0.6)); d = d - 0.0035 * np.exp(-((w - 0.0) / 0.16) ** 2) * sm(0.13, 0.25, y) * sm(hipY - 0.1, hipY - 0.25, y)      # (a break over the shoe, and a pressed crease)
        return np.maximum(np.maximum(d, y - top), 0.090 - y)
    P, N, I = skin(f, np.array([-0.34, 0.06, -0.23]), np.array([0.34, top + 0.03, 0.21]), 0.0185); C = np.asarray(col)[None] * shade(f, P, N)[:, None]; b, w = cloth(P); O.add(P, N, None, I, b, 16, C, gloss=0.10, W=w); print('trousers', len(I)); return P
def spatula(O, w, s):      # on the end of his arm, pointing the way it does, flat to the front: a socket, a black handle, a steel neck and a slotted blade
    X = np.array([s, 0, 0.]); w = np.asarray(w, float); O.lathe(w - X * 0.012, w + X * 0.046, [(0, 0.0), (0, 0.055), (0.10, 0.0565), (0.22, 0.055), (0.55, 0.047), (0.70, 0.034), (0.85, 0.022), (1, 0.019)], HAR, 2, (128, 130, 134), 28)
    for a in np.arange(6) / 6 * 2 * math.pi: O.ball(w + X * 0.004 + [0, math.cos(a) * 0.054, math.sin(a) * 0.054], 0.0045, HAR, 2, (176, 150, 90), 10)
    O.lathe(w + X * 0.040, w + X * 0.140, [(0, 0.0), (0, 0.0165), (0.08, 0.0185), (0.45, 0.0160), (0.85, 0.0180), (0.97, 0.0150), (1, 0.0)], HAR, 4, (30, 29, 31), 20, 0.55)
    for k in (0.25, 0.75): O.lathe(w + X * (0.045 + 0.09 * k) - [0, 0, 0.0182], w + X * (0.045 + 0.09 * k) + [0, 0, 0.0182], [(0, 0.0), (0, 0.004), (1, 0.004), (1, 0.0)], HAR, 2, (190, 190, 192), 12)
    p = [w + X * (0.130 + 0.090 * t) + [0, 0, 0.016 * math.sin(t * math.pi / 2) ** 2] for t in np.linspace(0, 1, 7)]
    for a, b in zip(p, p[1:]): O.lathe(a, b, [(-0.05, 0.0058), (1.05, 0.0058)], HAR, 2, (168, 170, 174), 12)
    # the blade: across in strips (five of steel, four slots between), out in steps
    c0 = p[-1]; L = 0.125; U = np.array([-1, -0.66, -0.52, -0.26, -0.12, 0.12, 0.26, 0.52, 0.66, 1]); V = np.array([0, 0.03, 0.08, 0.16, 0.22, 0.40, 0.60, 0.80, 0.86, 0.94, 0.98, 1.0]); hw = lambda v: (0.020 + 0.033 * float(sm(0, 0.22, v)) + 0.006 * v) * (1 - 0.10 * max(0, (v - 0.94) / 0.06) ** 2)
    G = np.array([[c0 + X * (L * v - 0.008 + 0.004 * v * (1 - u * u)) + [0, u * hw(v), -0.010 * v * v + 0.004 * u * u] for u in U] for v in V]); hole = lambda i, j: j % 2 == 1 and 3 <= i <= 7 if 0 <= i < len(V) - 1 and 0 <= j < len(U) - 1 else True; t = 0.0016; P, N, I = [], [], []
    def quad(q, n): k = len(P); P.extend(q); N.extend([n] * 4); ok = np.cross(q[1] - q[0], q[2] - q[0]) @ n > 0; I.extend([(k, k + 1, k + 2), (k, k + 2, k + 3)] if ok else [(k, k + 2, k + 1), (k, k + 3, k + 2)])
    Z = np.array([0, 0, 1.])
    for i in range(len(V) - 1):
        for j in range(len(U) - 1):
            if hole(i, j): continue
            q = [G[i, j], G[i, j + 1], G[i + 1, j + 1], G[i + 1, j]]; n = np.cross(q[1] - q[0], q[3] - q[0]); n /= np.linalg.norm(n); n = n if n[2] > 0 else -n; quad([a + n * t for a in q], n); quad([a - n * t for a in q], -n); m = sum(q) / 4
            for (di, dj), (a, b) in {(-1, 0): (0, 1), (0, 1): (1, 2), (1, 0): (2, 3), (0, -1): (3, 0)}.items():
                if hole(i + di, j + dj): e = (q[a] + q[b]) / 2 - m; e -= n * (e @ n); e /= np.linalg.norm(e); quad([q[a] + n * t, q[b] + n * t, q[b] - n * t, q[a] - n * t], e)
    a = -1.25; c, q = math.cos(a), math.sin(a); R = np.array([[1, 0, 0], [0, c, -q], [0, q, c]]); P = (np.array(P) - c0) @ R.T + c0; O.add(P, np.array(N) @ R.T, None, I, HAR, 2, (176, 178, 182), gloss=0.75)      # (turned to face whoever he's holding it up at)
def apron(O, cloth, girth, yw, yh, trim):      # round his waist and hanging from it, tied behind in a bow. Its picture goes by how far round it is
    nu, nv = 44, 40; G, UU = [], []; ring = lambda y, a, o: (lambda A: np.array([A[0] * np.sign(math.sin(a)) * abs(math.sin(a)) ** 0.9 + o * math.sin(a), y, A[2] + A[1] * np.sign(math.cos(a)) * abs(math.cos(a)) ** 0.9 + o * math.cos(a)]))([max(float(girth(q)[k]) for q in np.linspace(y, yw, 9)) if k < 2 else float(girth(max(y, yw - 0.2))[2]) for k in range(3)])
    for i in range(nv + 1):
        v = i / nv; y = yw - (yw - yh) * v; L = np.array([ring(y, a, 0.0075 + 0.012 * v) for a in np.linspace(-1.9, 1.9, 241)]); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; d -= d[120]; half = 0.290 - 0.020 * (1 - v)
        for j in range(nu + 1): u = j / nu * 2 - 1; t = u * half; q = np.array([np.interp(t, d, L[:, k]) for k in range(3)]); n = np.array([q[0], 0, q[2] + 0.03]); n /= np.linalg.norm(n); G.append(q + n * (0.006 * math.sin(u * 8 + 0.8) * v ** 1.3 + 0.0016 * math.sin(u * 23) * (1 - v) ** 3)); UU.append([0.02 + (t / 0.292 * 0.5 + 0.5) * 0.60, 0.02 + (v * 0.60 + 0.115) * 0.96])
    P = np.array(G); I = np.array([q for i in range(nv) for j in range(nu) for q in ((i * (nu + 1) + j, (i + 1) * (nu + 1) + j, i * (nu + 1) + j + 1), (i * (nu + 1) + j + 1, (i + 1) * (nu + 1) + j, (i + 1) * (nu + 1) + j + 1))]); N = np.zeros_like(P); F = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); [np.add.at(N, I[:, k], F) for k in range(3)]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
    b, w = cloth(P * [0.5, 1, 1]); O.add(P, N, UU, I, b, 1, gloss=0.12, W=w); wt = lambda Q: cloth(Q * [0.5, 1, 1])[1]; pel = lambda pts, r: (lambda Q: O.tape(Q, r, 0, 4, trim, 10))(np.array(pts))
    for dy in (-0.006, 0.004): pel([ring(yw + dy, a, 0.0095) for a in np.linspace(0, 2 * math.pi, 49)], 0.0058)
    back = ring(yw, math.pi, 0.014); O.ball(back, 1, 0, 4, trim, 14, 0.1, (0.013, 0.011, 0.009))
    for s in (1, -1): pel([back + [s * 0.055 * math.sin(t) * (1 + 0.1 * s), 0.020 * math.sin(2 * t) - 0.008 * math.sin(t), -0.010 * math.sin(t)] for t in np.linspace(0, math.pi, 15)], 0.0050); pel([back + [s * (0.012 + 0.020 * t), -0.16 * t - 0.02 * t * s, -0.004 + 0.006 * math.sin(t * 5)] for t in np.linspace(0, 1, 9)], 0.0050)

def shoes(O, ankX, az, col, L=0.292, wd=0.104):      # a plain black shoe each: welt, heel, toecap, laces. (What the scans had on their feet had holes in)
    for s in (1, -1):
        b = 14 if s > 0 else 15; cx, z0 = ankX * s, az - 0.088; col = np.asarray(col, float)
        def prof(z): t = np.clip((z - z0) / L, 0, 1); w = wd / 2 * (0.74 + 0.26 * sm(0.30, 0.68, t)) * np.sqrt(np.clip(1 - ((t - 0.5) / 0.5) ** 2 * (0.0 + (np.abs(t - 0.5) / 0.5) ** 3), 0.0, 1)); return t, w
        def f(Q, gr=0.0, lo=0.016):
            t, w = prof(Q[:, 2]); x = (Q[:, 0] - cx) - s * 0.010 * np.sin(np.clip(t, 0, 1) * 3.0) ; over = np.maximum(np.maximum(z0 - Q[:, 2], Q[:, 2] - z0 - L), 0); y = Q[:, 1]; top = 0.118 - 0.066 * sm(0.30, 0.68, t) - 0.010 * sm(0.70, 1.0, t); h = np.clip((y - lo) / (top - lo), 0, 1.5); wy = w * (1 - 0.30 * h ** 2.2); d = np.abs(x) - wy - gr + over; u = np.maximum(d, y - top); r = 0.016; a, c = np.maximum(d + r, 0), np.maximum(y - top + r, 0); return np.maximum(np.minimum(np.maximum(d, y - top) + r, 0) + np.hypot(a, c) - r, lo - y)
        P, N, I = skin(f, np.array([cx - 0.075, 0.0, z0 - 0.02]), np.array([cx + 0.075, 0.135, z0 + L + 0.02]), 0.0066); t, _ = prof(P[:, 2]); cap = np.exp(-((t - 0.745 + 0.12 * ((P[:, 0] - cx) / 0.05) ** 2) / 0.010) ** 2); O.add(P, N, None, I, b, 4, col * (1 - 0.45 * cap)[:, None], gloss=0.55)
        fs = lambda Q: np.maximum(np.maximum(f(Q * [1, 0, 1] + [0, 0.03, 0], 0.0045, 0.0), Q[:, 1] - 0.021), np.maximum(-Q[:, 1], 0.010 * sm(0.30, 0.36, (Q[:, 2] - z0) / L) * sm(0.52, 0.44, (Q[:, 2] - z0) / L) - Q[:, 1])); P, N, I = skin(fs, np.array([cx - 0.08, -0.006, z0 - 0.02]), np.array([cx + 0.08, 0.030, z0 + L + 0.02]), 0.0070); O.add(P, N, None, I, b, 4, (17, 15, 15), gloss=0.25)
        zt = np.linspace(0.135, 0.02, 120)
        def up(x, z): d = f(np.stack([np.full(120, cx + x), zt, np.full(120, z)], 1)); i = int(np.argmax(d < 0)); return zt[max(0, i - 1)]
        for k in range(4): z = z0 + L * (0.40 + 0.065 * k); O.tape(np.array([[cx + x, up(x, z + 0.012 * abs(x) / 0.02) + 0.0016, z + 0.006 * abs(x) / 0.02] for x in np.linspace(-0.021, 0.021, 7)]), 0.0021, b, 4, (30, 29, 31), 8)
STEEL, DARKS, BRASS, RUST = (150, 152, 156), (74, 75, 80), (176, 138, 70), (128, 84, 52)
WIRES = ((178, 34, 34), (206, 168, 40), (40, 96, 170), (46, 130, 70), (210, 208, 200))
def frame(O, sh, el, wr, hipY, chin, kneeY, kz, ankX, az, girth, seed=3):      # WHAT'S INSIDE THEM: a spine, ribs, a works box, pistons, rods and wires (the owner, 2027-01-02: withered ones too). Never seen on the new ones; on last year's it's what's behind the rips
    rg = np.random.default_rng(seed); sh, el, wr = (np.array(q, float) for q in (sh, el, wr)); M = lambda p, s: np.array([p[0] * s, p[1], p[2]])
    rod = lambda a, b, r, bo, col=STEEL, n=12: O.lathe(np.asarray(a, float), np.asarray(b, float), [(0, 0.0), (0.0, r), (1, r), (1, 0.0)], bo, 2, col, n); bolt = lambda p, r, bo, col=BRASS: O.ball(np.asarray(p, float), r, bo, 2, col, 10)
    ring = lambda y, k: (lambda a, b, c: [np.array([math.sin(t) * (a - k), y - 0.018 * math.cos(t), c + math.cos(t) * (b - k)]) for t in np.linspace(0, 2 * math.pi, 29)])(*[float(v) for v in girth(y)])
    top, bot = sh[1] - 0.140, hipY + 0.17; zs = float(girth((top + bot) / 2)[2]) - 0.075
    for i in range(7): y = bot + (top - bot) * i / 6; O.tape(np.array(ring(y, 0.058 if i < 6 else 0.078)), 0.0072, CHE, 2, STEEL if i % 2 else DARKS, 8)
    for y in np.linspace(hipY + 0.11, chin - 0.10, 13): O.lathe([0, y - 0.010, zs], [0, y + 0.010, zs], [(0, 0.0), (0, 0.021), (0.3, 0.027), (0.7, 0.027), (1, 0.021), (1, 0)], CHE, 2, DARKS, 14)
    rod([0, hipY - 0.02, zs], [0, chin - 0.105, zs], 0.012, CHE); f0 = lambda y: float(girth(y)[1]) + float(girth(y)[2]) - 0.044; rod([0, bot, f0(bot)], [0, top, f0(top)], 0.011, CHE, BRASS)
    ym = (top + bot) / 2 + 0.01; O.box(np.array([0.0, ym, 0.02]), [0.060, 0.075, 0.045], CHE, 4, (58, 62, 60), gloss=0.35)      # (the works: a box with a dial, a lamp and a fan belt)
    for k, (x, y, r, c) in enumerate(((-0.026, 0.040, 0.016, (226, 220, 200)), (0.026, 0.040, 0.010, (150, 30, 26)), (0.0, -0.022, 0.030, BRASS))): O.lathe([x, ym + y, 0.064], [x, ym + y, 0.073], [(0, 0), (0, r), (1, r), (1, 0)], CHE, 2 if k == 2 else 4, c, 18)
    for s in (1, -1):
        rod(M([0.0, sh[1] + 0.012, zs + 0.03], s), M([sh[0] - 0.01, sh[1], sh[2]], s), 0.015, CHE); UA_, FA_ = (4, 6) if s > 0 else (5, 7); d = (el - sh) / np.linalg.norm(el - sh); e = (wr - el) / np.linalg.norm(wr - el); O.ball(M(sh, s), 0.036, UA_, 2, DARKS, 18); O.ball(M(el, s), 0.031, FA_, 2, DARKS, 18); O.lathe(M(el, s) - [0, 0, 0.036], M(el, s) + [0, 0, 0.036], [(0, 0), (0, 0.017), (1, 0.017), (1, 0)], FA_, 2, BRASS, 16)
        Z = np.array([0, 0, 1.]); Y = np.array([0, 1., 0]); rod(M(sh + d * 0.02, s), M(el - d * 0.02, s), 0.0155, UA_); a, b = sh + d * 0.045 + Y * 0.030, el - d * 0.035 + Y * 0.026; O.lathe(M(a, s), M(b, s), [(0, 0), (0, 0.011), (0.55, 0.011), (0.56, 0.0055), (1, 0.0055), (1, 0)], UA_, 2, BRASS, 12)
        for z in (-0.013, 0.013): rod(M(el + e * 0.02 + Z * z * 1.3, s), M(wr - e * 0.012 + Z * z, s), 0.0085, FA_, STEEL)
        for t in (0.22, 0.60, 0.95): q = el + (wr - el) * t; O.lathe(M(q - e * 0.006, s), M(q + e * 0.006, s), [(0, 0), (0, 0.027), (1, 0.027), (1, 0)], FA_, 2, DARKS, 16)
        for k, (A, B_, bo) in enumerate(((sh + d * 0.05, el - d * 0.02, UA_), (el + e * 0.03, wr - e * 0.01, FA_))):      # (wires wound loosely along it)
            for j in range(3): ph = j * 2.1 + k; u = np.linspace(0, 1, 15); O.tape(np.array([M(A + (B_ - A) * t + (Y * math.cos(ph + t * 5) + Z * math.sin(ph + t * 5)) * (0.026 + 0.007 * math.sin(t * 9 + j)), s) for t in u]), 0.0030, bo, 4, WIRES[(j + k) % 5], 6)
        # (a steel hand, for when his own's gone: only ever on last year's)
        bo = 8 if s > 0 else 9; w = wr; O.box(M(w + [0.048, 0, 0], s), [0.036, 0.0085, 0.036], bo, 18, STEEL, gloss=0.7); O.lathe(M(w - [0.01, 0, 0], s), M(w + [0.02, 0, 0], s), [(0, 0), (0, 0.022), (1, 0.019), (1, 0)], bo, 18, DARKS, 14)
        for j in range(4):
            z = -0.030 + 0.020 * j; x = w[0] + 0.084; ln = (0.030, 0.034, 0.033, 0.025)[j]
            for m in range(3): l = ln * (1 - 0.14 * m); O.lathe(M([x, w[1], w[2] + z], s), M([x + l * 0.86, w[1], w[2] + z], s), [(0, 0), (0, 0.0070), (0.15, 0.0078), (0.85, 0.0070), (1, 0.0045), (1, 0)], bo, 18, STEEL if m % 2 else DARKS, 10); O.ball(M([x - 0.001, w[1], w[2] + z], s), 0.0066, bo, 18, BRASS, 8); x += l
        q = w + [0.030, 0, 0.040]; v = np.array([0.62, -0.1, 0.78])
        for m in range(2): O.lathe(M(q, s), M(q + v * 0.032, s), [(0, 0), (0, 0.0082), (0.85, 0.0074), (1, 0.005), (1, 0)], bo, 18, STEEL, 10); q = q + v * 0.036
        # the legs
        T_, S_ = (10, 12) if s > 0 else (11, 13); hp, kn, an = np.array([0.095, hipY - 0.03, 0.0]), np.array([ankX * 0.98, kneeY, kz]), np.array([ankX, 0.100, az]); O.ball(M(hp, s), 0.040, T_, 2, DARKS, 16); rod(M(hp, s), M(kn, s), 0.019, T_); O.ball(M(kn, s), 0.037, S_, 2, DARKS, 18); O.lathe(M(kn - [0.044, 0, 0], s), M(kn + [0.044, 0, 0], s), [(0, 0), (0, 0.020), (1, 0.020), (1, 0)], S_, 2, BRASS, 16); rod(M(kn, s), M(an, s), 0.0165, S_)
        for x in (-0.026, 0.026): O.lathe(M(kn + [x, -0.03, 0.018], s), M(an + [x * 0.8, 0.02, 0.018], s), [(0, 0), (0, 0.0095), (0.5, 0.0095), (0.51, 0.005), (1, 0.005), (1, 0)], S_, 2, BRASS if x > 0 else STEEL, 10)
        for y in (0.25, 0.60): q = kn + (an - kn) * y; O.lathe(M(q + [0, 0.006, 0], s), M(q - [0, 0.006, 0], s), [(0, 0), (0, 0.036), (1, 0.036), (1, 0)], S_, 2, DARKS, 16)
        rod(M([0, hipY - 0.02, 0], s), M(hp, s), 0.018, 0)
    for j in range(5):      # (and a loom of wires down his front, off the works)
        y0 = top - 0.02 * j; x0 = -0.10 + 0.05 * j; O.tape(np.array([[x0 + 0.02 * math.sin(t * 6 + j * 2), y0 - (y0 - hipY - 0.13) * t, f0(y0 - (y0 - hipY - 0.13) * t) - 0.030 + 0.016 * math.sin(t * 8 + j * 1.7) - 0.25 * x0 * x0] for t in np.linspace(0, 1, 19)]), 0.0034, CHE, 4, WIRES[j], 6)

def ties(O, cloth, girth, yw, xs, col):      # the strings of an apron: from its two sides round behind him to a bow
    a, b, c = (float(v) for v in girth(yw)); W = lambda Q: cloth(Q * [0.5, 1, 1])[1]; ring = lambda t, o: np.array([math.sin(t) * (a + o), yw, c + math.cos(t) * (b + o)]); t0 = math.asin(min(0.98, xs / (a + 0.008))) if xs < a else 1.35
    for s in (1, -1):
        L = [ring(s * (t0 + (math.pi - t0) * u), 0.0075) + [0, -0.004 * math.sin(u * math.pi), 0] for u in np.linspace(0, 1, 26)]; O.tape(np.array(L), 0.0062, CHE, 4, col, 10)
    k = ring(math.pi, 0.012); O.ball(k, 1, CHE, 4, col, 14, 0.1, (0.013, 0.011, 0.009))
    for s in (1, -1): O.tape(np.array([k + [s * 0.055 * math.sin(t) * (1 + 0.1 * s), 0.020 * math.sin(2 * t) - 0.008 * math.sin(t), -0.010 * math.sin(t)] for t in np.linspace(0, math.pi, 15)]), 0.0050, CHE, 4, col, 8); O.tape(np.array([k + [s * (0.012 + 0.020 * t), -0.16 * t - 0.02 * t * s, -0.004 - 0.016 * t + 0.006 * math.sin(t * 5)] for t in np.linspace(0, 1, 9)]), 0.0050, CHE, 4, col, 8)

def skull(O, who, eyes, er, cx, my, hz):      # WITHERED FACES (the owner, 2027-01-02): a bit of the outside gone, like a mask with a piece out of it, and the steel it was fixed to. Only what's behind the hole is ever drawn. No blood: it's a machine. Gives back where the holes are
    e0, e1 = eyes[0], eyes[1]; X = lambda e, x, y: (e[0] + x, e[1] + y); J = lambda x, y: (cx + x, my + y)      # (more of it gone: the owner, the same day. A cheek down to the jaw, a corner of the mouth so the teeth go on round, a piece out of the forehead)
    R = {'ronnie': [(X(e0, 0.019, -0.036), J(0.047, -0.010), 0.0250), (J(0.030, 0.000), J(0.020, -0.036), 0.0150), (X(e1, -0.016, 0.036), X(e1, 0.012, 0.052), 0.0165)],
         'lewis': [(X(e1, -0.002, 0.001), X(e1, -0.014, 0.044), 0.0260), (X(e0, 0.012, -0.046), J(0.031, -0.002), 0.0170), (J(-0.036, -0.018), J(-0.012, -0.036), 0.0130)],
         'aidan': [(J(0.043, 0.024), J(0.030, -0.030), 0.0240), (J(-0.046, 0.030), J(-0.036, 0.004), 0.0150), (X(e1, -0.004, 0.034), X(e1, 0.024, 0.046), 0.0125)],
         'ben': [(X(e0, 0.001, 0.0), X(e0, 0.012, -0.050), 0.0255), (J(-0.034, 0.006), J(-0.022, -0.034), 0.0180), (X(e1, 0.008, 0.030), X(e1, -0.018, 0.036), 0.0120)]}[who]
    st = np.cumsum([0] + [len(p) for p in O.P]); PS = [(O.P[i], O.N[i], O.I[i] - st[i], O.W[i], O.B[i]) for i in range(len(O.P)) if len(O.P[i]) and int(O.B[i][0][0]) == 2 and int(O.B[i][0][1]) == 0]; A = np.concatenate([p for p, *_ in PS]); zat = lambda x, y: float(A[(np.hypot(A[:, 0] - x, A[:, 1] - y) < 0.006) & (A[:, 2] > hz), 2].max(initial=hz + 0.06)); out = []
    for a, b, r in R: a3, b3 = np.array([*a, zat(*a) - 0.002]), np.array([*b, zat(*b) - 0.002]); out.append([[round(float(v), 4) for v in a3], [round(float(v), 4) for v in b3], r, 2])
    for P, N, I, W, B in PS:
        d = np.min([np.linalg.norm(P - np.array(a) - np.clip(((P - a) @ (np.array(b) - a)) / max(1e-9, (np.array(b) - a) @ (np.array(b) - a)), 0, 1)[:, None] * (np.array(b) - a), axis=1) - r for a, b, r, _ in out], axis=0); k = (d < 0.016) & (P[:, 2] > hz) & ~((np.abs(P[:, 1] - my + 0.002) < 0.0105) & (np.abs(P[:, 0] - cx) < 0.040)); t = I[k[I].all(1)]
        if not len(t): continue
        u, inv = np.unique(t, return_inverse=True); q = P[u]; rd = (q - [cx, my + 0.05, hz - 0.01]) / [1, 1.3, 1]; rd /= np.linalg.norm(rd, axis=1, keepdims=True); n = 0.35 * N[u] + 0.65 * rd; n /= np.linalg.norm(n, axis=1, keepdims=True); O.add(q - rd * 0.0075, n, None, inv.reshape(-1, 3), 2, 18, (158, 160, 165), gloss=0.55, W=np.asarray(W)[u] if np.ndim(W) else W)
    for (a, b, r, _) in out:      # (rivets, and a rod across the gap)
        for t in np.linspace(0, 1, 4):
            for sd in (-1, 1): d = np.array(b) - a; x, y = (np.array(a) + d * t)[:2] + np.array([-d[1], d[0]]) / np.hypot(d[0], d[1]) * sd * r * 0.62; abs(y - my) < 0.016 and abs(x - cx) < 0.046 or O.ball([x, y, zat(x, y) - 0.0080], 0.0021, 2, 18, (190, 152, 84), 8)
    for e in {'lewis': [e1], 'ben': [e0]}.get(who, []):      # (round a bare eye: a steel socket, and the screws that hold it)
        for k, rr in enumerate((1.16, 1.42)): O.tape(np.array([[e[0] + math.cos(t) * er * rr, e[1] + math.sin(t) * er * rr, e[2] + er * (0.52 - 0.28 * k)] for t in np.linspace(0, 2 * math.pi, 33)]), 0.0022, 2, 18, (74, 75, 80) if k else (176, 138, 70), 8)
    return out
def neck(O, who, old, chin, naz, an, r0, c0, pic, my):      # THE NECK (the owner, 2027-01-02: real, and joined on). Skin that starts on the head itself, just above where the scan was cut off, goes in under the jaw and down into the collar, all one piece. What 19: it bends between the head and the chest, and under the jaw it goes with the jaw
    PS = [i for i in range(len(O.P)) if len(O.P[i]) and len(O.I[i]) and int(O.B[i][0][0]) == 2 and int(O.B[i][0][1]) == 0]; P = np.concatenate([O.P[i] for i in PS]); N = np.concatenate([O.N[i] for i in PS]); U = np.concatenate([O.U[i] for i in PS]); W = np.concatenate([np.broadcast_to(np.asarray(O.W[i], float).reshape(-1), (len(O.P[i]),)) if np.size(O.W[i]) in (1, len(O.P[i])) else np.zeros(len(O.P[i])) for i in PS]); st = np.cumsum([0] + [len(p) for p in O.P]); o = np.cumsum([0] + [len(O.P[i]) for i in PS]); I = np.concatenate([O.I[i] - st[i] + o[k] for k, i in enumerate(PS)])
    _, f, inv = np.unique(np.round(P * 12000).astype(np.int64), axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); J = inv[I]; J = J[(J[:, 0] != J[:, 1]) & (J[:, 1] != J[:, 2]) & (J[:, 0] != J[:, 2])]; e = np.sort(np.concatenate([J[:, [0, 1]], J[:, [1, 2]], J[:, [2, 0]]]), 1); q, n = np.unique(e, axis=0, return_counts=True); q = np.unique(q[n == 1]); E = P[f[q]]
    used = np.unique(I); P, N, U, W = P[used], N[used], U[used], W[used]; pol = lambda Q: (np.arctan2(Q[:, 0], Q[:, 2] - naz), np.hypot(Q[:, 0], Q[:, 2] - naz)); ea, er = pol(E); k = (E[:, 1] < chin + 0.125) & (er > 0.030) & ~((np.abs(ea) < 0.75) & (E[:, 1] > chin + 0.014)) & (E[:, 1] > chin - 0.06); E, ea, er = E[k], ea[k], er[k]; pa, pr = pol(P); m = 96; A = np.arange(m) / m * 2 * math.pi - math.pi; dif = lambda a, b: np.abs((a - b + math.pi) % (2 * math.pi) - math.pi)
    ring = lambda v, n: sum(np.roll(v, j) for j in range(-n, n + 1)) / (2 * n + 1); ok = np.zeros(m, bool); yb = np.zeros(m)
    for i, a in enumerate(A):
        k = dif(ea, a) < 0.10
        if k.sum() > 1: out = er[k] > er[k].max() - 0.022; yb[i] = np.percentile(E[k, 1][out], 85); ok[i] = True
    ix = np.arange(m); per = lambda v, g: np.interp(ix, np.r_[ix[g] - m, ix[g], ix[g] + m], np.tile(v[g], 3)); yb = per(yb, ok); yb = np.maximum(ring(yb, 3), np.maximum.reduce([np.roll(yb, j) for j in (-2, -1, 0, 1, 2)]) - 0.004) + 0.0035
    if who in ('ben', 'dylan'): yb = yb + 0.019 * sm(1.5, 2.0, np.abs(A))      # (past the last of what he had on in the scan)
    S, SN, SC, SW = [], [], [], []; H = pic.shape
    for i, a in enumerate(A):      # (on the head, just above that edge: where, which way out, what colour it is there, how much goes with the jaw)
        w = (dif(pa, a) * np.maximum(pr, 0.03) / 0.006) ** 2 + ((P[:, 1] - yb[i]) / 0.004) ** 2; c = np.where((w < 9) & (pr > 0.032))[0]; c = c if len(c) else np.argsort(w)[:6]; far = pr[c] > pr[c].max() - 0.012; c = c[far]; g = np.exp(-w[c] * 0.5) + 1e-9; g /= g.sum(); S.append(g @ P[c]); SN.append(g @ N[c]); wide = np.where((dif(pa, a) < 0.08) & (np.abs(P[:, 1] - yb[i] - 0.002) < 0.006) & (pr > 0.032))[0]; wide = wide if len(wide) > 4 else c; px = pic[np.clip((U[wide, 1] * H[0]).astype(int), 0, H[0] - 1), np.clip((U[wide, 0] * H[1]).astype(int), 0, H[1] - 1)]; SC.append(np.median(px, 0)); SW.append(g @ W[c])
    for k_, i in enumerate(PS):      # (what hangs below that line under it: shards, they'd only show through)
        t = O.I[i] - st[i]; q = O.P[i][t]; c_ = q.mean(1); ca = np.arctan2(c_[:, 0], c_[:, 2] - naz); ln_ = np.interp(ca, np.r_[A, math.pi], np.r_[yb, yb[0]]); cr_ = np.hypot(c_[:, 0], c_[:, 2] - naz); r0_ = np.interp(ca, np.r_[an, math.pi], np.r_[r0, r0[0]]); O.I[i] = O.I[i][~((cr_ < r0_ + 0.005) & (cr_ > 0.02) & (q[:, :, 1].max(1) < chin + 0.002)) & ~((c_[:, 1] < ln_ - 0.0005) & (np.abs(ca) > 0.45) & ((who != 'aidan') | (np.abs(ca) < 1.35)) & (np.hypot(c_[:, 0], c_[:, 2] - naz) > 0.03) & ((ln_ > chin + 0.004) | (np.abs(ca) > 1.0)))]
        a2 = np.arctan2(O.P[i][:, 0], O.P[i][:, 2] - naz); y2 = np.interp(a2, np.r_[A, math.pi], np.r_[yb, yb[0]]); g2 = sm(-0.0015, -0.0065, O.P[i][:, 1] - y2) * sm(0.5, 0.8, np.abs(a2)) * (1 - sm(1.3, 1.5, np.abs(a2)) * (who == 'aidan')); O.P[i] = O.P[i] - O.N[i] * (0.0045 * g2)[:, None]      # (and what crosses it goes in behind: no torn edge stood out)
    S, SN, SC, SW = np.array(S), np.array(SN), np.array(SC), np.array(SW); S = np.stack([ring(S[:, j], 2) for j in range(3)], 1); SN = np.stack([ring(SN[:, j], 3) for j in range(3)], 1); SN /= np.linalg.norm(SN, axis=1, keepdims=True); odd = ((SC.max(1) - SC.min(1)) / (SC.max(1) + 1e-3) < 0.24) & (SC.max(1) > 0.45) & (who != 'aidan') | (SC.max(1) < 0.22) & (who == 'dylan'); SC[odd] = np.median(SC[~odd], 0) if (~odd).any() else SC[odd]; SC = np.stack([ring(SC[:, j], 2) for j in range(3)], 1); SW = ring(SW, 2); a_, sr = pol(S); R0 = np.interp(A, np.r_[an, math.pi], np.r_[r0, r0[0]]); base = np.stack([np.interp(A, np.r_[an, math.pi], np.r_[c0[:, j], c0[0, j]]) for j in range(3)], 1); hair = (base @ [0.3, 0.59, 0.11]) < 0.20; base[hair] = np.median(base[~hair], 0) if (~hair).any() else base[hair]
    if who == 'aidan': back = sm(1.35, 1.75, np.abs(A))[:, None]; S = S - SN * 0.009 * back; SC = SC * (1 - back) + np.array([0.13, 0.085, 0.065]) * back      # (up in under his hair, not out through it)
    out = np.stack([np.sin(A), 0 * A, np.cos(A)], 1); drop = np.maximum(0.010, 0.42 * np.maximum(0, sr - R0) + 0.010); yn = np.clip(S[:, 1] - drop, chin - 0.036, chin + 0.075); yn = np.minimum(ring(yn, 4), S[:, 1] - 0.006); bot = chin - 0.100; rows, cols, hw, jw = [], [], [], []
    def rad(y): u = np.clip((chin - 0.01 - y) / 0.09, 0, 1); cord = 0.0028 * np.exp(-((np.abs(A) - (1.05 - 0.70 * u)) / 0.17) ** 2) * (1 - u * 0.3); return R0 * (1 + 0.015 * u ** 2) + cord + 0.0042 * np.exp(-(A / 0.20) ** 2 - ((y - chin + 0.046) / 0.013) ** 2)
    NN = np.stack([out[:, 0] * rad(yn), yn, naz + out[:, 2] * rad(yn)], 1); ln = np.linalg.norm(S - NN, axis=1)[:, None]; tin = -out * 0.9 + [0, -0.35, 0] ; tin = tin / np.linalg.norm(tin, axis=1, keepdims=True); tin = tin - SN * (tin * SN).sum(1, keepdims=True); tin /= np.linalg.norm(tin, axis=1, keepdims=True) + 1e-9
    down = np.array([0, -1.0, 0]); wrap = np.where((sr - R0)[:, None] < 0.012, down, tin); m0, m1 = wrap * ln * 1.1, down * ln * 1.1
    for v in np.r_[0, 0.05, np.linspace(0.14, 1, 9)]: h0, h1, h2, h3 = 2 * v ** 3 - 3 * v * v + 1, v ** 3 - 2 * v * v + v, -2 * v ** 3 + 3 * v * v, v ** 3 - v * v; q = S * h0 + m0 * h1 + NN * h2 + m1 * h3 + SN * (0.0009 if v < 0.1 else 0.0005 * (1 - v)); q = q - SN * (0.0012 if v == 0 else 0); rows.append(q); k = float(sm(0.0, 0.8, v)); sh_ = 1 - 0.30 * k * np.exp(-(A / 1.1) ** 2)[:, None]; cols.append((SC * (1 - k) + base * k) * sh_); hw.append(np.clip(np.interp(q[:, 1], [chin - 0.09, chin + 0.012], [0, 1]), 0, 1) * k + (1 - k)); jw.append(SW * (1 - k) ** 1.5)
    for v in np.linspace(0, 1, 9)[1:]: y = yn + (bot - yn) * v; r = rad(y); q = np.stack([out[:, 0] * r, y, naz + out[:, 2] * r], 1); rows.append(q); cols.append(base * (1 - (0.30 * np.exp(-(A / 1.1) ** 2) * (1 - sm(0, 0.55, v)) + 0.10 * v)[:, None])); hw.append(np.clip(np.interp(y, [chin - 0.09, chin + 0.012], [0, 1]), 0, 1)); jw.append(0 * A)
    up = np.array([0, 1.0, 0]) - SN * SN[:, 1:2]; up /= np.linalg.norm(up, axis=1, keepdims=True) + 1e-9; rows.insert(0, S + up * 0.016 - SN * 0.0034); rows.insert(1, S + up * 0.004 - SN * 0.0016); [cols.insert(0, SC) for _ in '12']; [hw.insert(0, 0 * A + 1) for _ in '12']; [jw.insert(0, SW) for _ in '12']      # (and on up behind the head's own skin, so there's never a hole between)
    if who == 'aidan':      # (up in his hair it's dark: below it, skin)
        for q, c in zip(rows, range(len(cols))): u = (sm(chin + 0.026, chin + 0.040, q[:, 1]) * sm(1.62, 1.95, np.abs(A)))[:, None]; cols[c] = base * (sm(1.35, 1.75, np.abs(A))[:, None] - u) + np.array([0.13, 0.085, 0.065]) * u + cols[c] * (1 - sm(1.35, 1.75, np.abs(A))[:, None])
    G = np.array(rows); n_ = len(G); idx = np.array([t for i in range(n_ - 1) for j in range(m) for t in ((i * m + j, (i + 1) * m + j, i * m + (j + 1) % m), (i * m + (j + 1) % m, (i + 1) * m + j, (i + 1) * m + (j + 1) % m))]); V = G.reshape(-1, 3); F = np.cross(V[idx[:, 1]] - V[idx[:, 0]], V[idx[:, 2]] - V[idx[:, 0]]); VN = np.zeros_like(V); [np.add.at(VN, idx[:, k], F) for k in range(3)]; VN /= np.linalg.norm(VN, axis=1, keepdims=True) + 1e-12; c = V - [0, 0, naz]; c[:, 1] = -0.001
    if (VN * c).sum() < 0: VN = -VN; idx = idx[:, ::-1]
    VN = VN.reshape(n_, m, 3); VN[0] = VN[1] = VN[2] = SN; VN[3] = SN * 0.7 + VN[3] * 0.3; VN[4] = SN * 0.35 + VN[4] * 0.65; VN = VN.reshape(-1, 3); VN /= np.linalg.norm(VN, axis=1, keepdims=True) + 1e-9
    for k in old: O.I[k] = O.I[k][:0]
    if who == 'dylan': O.I[0] = O.I[0][:0]; O.I[1] = O.I[1][:0]
    for k in (0, 1): r = np.hypot(O.P[k][:, 0], O.P[k][:, 2] - naz); f = np.minimum(1, 0.045 / np.maximum(r, 1e-6)); O.P[k] = np.stack([O.P[k][:, 0] * f, O.P[k][:, 1], naz + (O.P[k][:, 2] - naz) * f], 1)      # (the dark ends of what was cut: inside him)
    O.add(V, VN, None, idx, 1, 19, np.array(cols).reshape(-1, 3) * 255, edge=np.array(jw).reshape(-1) * 0.03, gloss=0.12, W=np.array(hw).reshape(-1)); print('neck: on the head at', round(float((yb - chin).min() * 1000)), 'to', round(float((yb - chin).max() * 1000)), 'mm from the chin; jaw', np.round(SW.max(), 2))

def tuck(O, chin, naz, ang, top, rin):      # the coat's own top, down inside the collar all the way round: a straight seam, and nothing torn stood up against the neck
    for i in range(len(O.P)):
        if not len(O.P[i]) or int(O.B[i][0][1]) != 16: continue
        P = O.P[i]; a = np.arctan2(P[:, 0], P[:, 2] - naz); r = np.hypot(P[:, 0], P[:, 2] - naz); t = np.interp(a, ang, top); R = np.interp(a, ang, rin); k = sm(t - 0.066, t - 0.046, P[:, 1]) * (1 - sm(0.105, 0.135, r)); want = np.minimum(r, R); f = (r + (want - r) * k) / np.maximum(r, 1e-6); O.P[i] = np.stack([P[:, 0] * f, np.where(k > 0.5, np.minimum(P[:, 1], t - 0.006), P[:, 1]), naz + (P[:, 2] - naz) * f], 1)

def towel(O, front, sh, chin, hipY, x0=-0.145, half=0.042, gap=0.0070):      # LEWIS'S BAR TOWEL, over his shoulder: laid on the jumper itself (not on a guess at it), hanging straight down off his chest and his back, and every bit of it goes wherever the cloth under it goes, so it stays on top of his shoulder when the arm comes down
    f, cloth = front.f, front.cloth; U = [-1.0, -0.90, -0.80, -0.68, -0.56, -0.28, 0.0, 0.28, 0.56, 0.68, 0.80, 0.90, 1.0]; red = lambda j: 0.555 < abs((U[j] + U[j + 1]) / 2) < 0.805
    def hit(o, d, far=0.30, n=240):      # (the outside of him, coming in along a line)
        t = np.linspace(far, 0, n); v = f(np.asarray(o)[None] + np.asarray(d)[None] * t[:, None]); i = int(np.argmax(v < 0)); return t[i - 1] + (t[i] - t[i - 1]) * v[i - 1] / (v[i - 1] - v[i]) if v[i] < 0 and i else 0.06
    cy, cz = sh[1] - 0.055, sh[2] + 0.004; F, B_ = np.arange(sh[1] - 0.285, cy, 0.0135), np.arange(cy - 0.0135, sh[1] - 0.245, -0.0135); an = np.linspace(0, math.pi, 19)[1:-1]; G = []
    for u in U:
        x = x0 + u * half; fr = [hit([x, y, cz], [0, 0, 1]) for y in F]; bk = [hit([x, y, cz], [0, 0, -1]) for y in B_]
        for L in (fr[::-1], bk): pass
        for i in range(len(fr) - 2, -1, -1): fr[i] = max(fr[i], fr[i + 1] - 0.0012)
        for i in range(1, len(bk)): bk[i] = max(bk[i], bk[i - 1] - 0.0012)
        G.append([(x, y, cz + z) for y, z in zip(F, fr)] + [(x, cy + math.sin(a) * hit([x, cy, cz], [0, math.sin(a), math.cos(a)]), cz + math.cos(a) * hit([x, cy, cz], [0, math.sin(a), math.cos(a)])) for a in an] + [(x, y, cz - z) for y, z in zip(B_, bk)])
    G = np.array(G); nu, nv = G.shape[:2]; gr = lambda P: (lambda g: g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9))(np.stack([f(P + e) - f(P - e) for e in np.eye(3) * 2e-3], 1)); v_ = np.linspace(0, 1, nv); up = gap + 0.0022 * (1 - sm(0.50, 0.60, np.abs(np.array(U))))[:, None] + 0.0030 * np.sin(np.array(U) * 4.2 + 0.6)[:, None] * (np.abs(v_ - 0.5) * 2)[None] ** 2
    X_, Y_, Zf = G[..., 0], G[..., 1], G[..., 2] > cz; yt = sh[1] - 0.14; t_ = np.clip((Y_ - yt) / (chin - 0.055 - yt), 0, 1); up = up + Zf * (0.0150 * np.exp(-((np.abs(X_) - 0.1 + 0.034 * t_ ** 2) / 0.017) ** 2) * sm(yt - 0.02, yt, Y_) + 0.0270 * sm(yt + 0.030, yt - 0.004, Y_) * sm(0.034, 0.012, np.abs(X_) - 0.105 - 0.10 * np.clip((yt - Y_) / (yt - hipY - 0.085), 0, 1) ** 1.5)) + 0.004 * sm(0.145, 0.170, np.abs(X_))      # (over the strap of his apron, and the top of it)
    for k in range(5):      # (drawn tight over the lumps, and never into him)
        H = G.copy(); H[:, 1:-1] = (G[:, 1:-1] * 2 + G[:, 2:] + G[:, :-2]) / 4; H[1:-1] = (H[1:-1] * 2 + H[2:] + H[:-2]) / 4; P = H.reshape(-1, 3); d = f(P); n = gr(P); P = P + n * np.maximum(0, up.reshape(-1) * (1 if k == 4 else 0.9) - d)[:, None]; G = P.reshape(nu, nv, 3)
    fn = np.cross(np.gradient(G, axis=1), np.gradient(G, axis=0) + 1e-9)
    fn /= np.linalg.norm(fn, axis=2, keepdims=True) + 1e-9; fn *= np.sign((fn.reshape(-1, 3) * gr(G.reshape(-1, 3))).sum()); PP, NN, CC, II = [], [], [], []; cream, rd = np.array((212, 205, 188)), np.array((170, 44, 40)); band = lambda i: 0.045 < min(v_[i], 1 - v_[i]) < 0.105 or 0.125 < min(v_[i], 1 - v_[i]) < 0.145
    def quad(a, b, c, d, na, nb, nc, nd, col): k = len(PP); PP.extend([a, b, c, d]); NN.extend([na, nb, nc, nd]); CC.extend([col] * 4); II.extend([(k, k + 1, k + 2), (k + 1, k + 3, k + 2)])
    for j in range(nu - 1):
        for i in range(nv - 1): m = (v_[i] + v_[i + 1]) / 2; col = (rd if red(j) or 0.050 < min(m, 1 - m) < 0.110 else cream) * (0.97 + 0.05 * ((i * 7 + j * 3) % 5) / 4); quad(G[j, i], G[j + 1, i], G[j, i + 1], G[j + 1, i + 1], fn[j, i], fn[j + 1, i], fn[j, i + 1], fn[j + 1, i + 1], col)
    low = G - fn * (gap + 0.001)      # (its edges, turned under: it's as thick as a folded towel)
    for j, s in ((0, -1), (nu - 1, 1)):
        for i in range(nv - 1): e = np.array([s, 0, 0.]); quad(G[j, i], low[j, i], G[j, i + 1], low[j, i + 1], e * 0.8 + fn[j, i] * 0.6, e, e * 0.8 + fn[j, i + 1] * 0.6, e, cream * 0.86)
    for i in (0, nv - 1):
        for j in range(nu - 1): e = np.array([0, -1, 0.]); quad(G[j, i], low[j, i], G[j + 1, i], low[j + 1, i], e * 0.8 + fn[j, i] * 0.6, e, e * 0.8 + fn[j + 1, i] * 0.6, e, cream * 0.86)
    PP = np.array(PP); b, w = cloth(PP); w = np.where(b == CHE, w, 1 - (1 - w) * 0.62); O.add(PP, NN, None, II, b, 4, np.array(CC), gloss=0.05, W=w); print('towel', len(II), 'nearest', round(float(f(G.reshape(-1, 3)).min()) * 1000, 1), 'mm off him')
def over(O, i, gap=0.007):      # a thing laid on the coat, kept outside it everywhere: part i of him, pushed out till it's clear
    C = [(O.P[k], O.N[k]) for k in range(len(O.P)) if len(O.P[k]) and int(O.B[k][0][1]) == 16]; P = np.concatenate([p for p, _ in C]); N = np.concatenate([n for _, n in C]); Q = O.P[i]; out = Q.copy()
    for _ in range(4):
        for j, q in enumerate(out):
            d = ((P - q) ** 2).sum(1); k = np.argpartition(d, 6)[:6]; n = N[k].mean(0); n /= np.linalg.norm(n) + 1e-9; s = float(((q - P[k]) @ n).mean())
            if s < gap and d[k].min() < 0.07 ** 2: out[j] = q + n * (gap - s)
        for j, q in enumerate(out): k = np.argpartition(((P - q) ** 2).sum(1), 12)[:12]; n = N[k].mean(0); O.N[i][j] = n / (np.linalg.norm(n) + 1e-9)
    O.P[i] = out

def pokes(O, sh):      # (a check: what stands out through the back of the coat)
    C = np.concatenate([O.P[k] for k in range(len(O.P)) if len(O.P[k]) and int(O.B[k][0][1]) == 16])
    for k in range(len(O.P)):
        if not len(O.P[k]) or int(O.B[k][0][1]) in (16, 15, 19, 0): continue
        q = O.P[k]; q = q[(np.abs(q[:, 0]) < 0.14) & (q[:, 1] > sh[1] - 0.12) & (q[:, 1] < sh[1] + 0.05)]; n = 0
        for p in q[::3]: m = np.hypot(C[:, 0] - p[0], C[:, 1] - p[1]) < 0.012; n += bool(m.any() and p[2] < C[m, 2].min() + 0.001)
        if n: print('  pokes', k, 'what', O.B[k][0][1], 'bone', O.B[k][0][0], 'colour', O.C[k][0], n, q.min(0).round(3), q.max(0).round(3))
