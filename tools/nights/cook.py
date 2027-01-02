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
def coat(O, cloth, sh, el, wr, hipY, chin, white):
    y0 = hipY - 0.13; R = np.array([(y0 - 0.02, 0.236, 0.178, 0.004), (hipY - 0.02, 0.226, 0.168, 0.006), (hipY + 0.06, 0.212, 0.155, 0.012), (hipY + 0.115, 0.203, 0.147, 0.014), (hipY + 0.20, 0.218, 0.156, 0.014), (hipY + 0.34, 0.236, 0.160, 0.010), (hipY + 0.45, 0.232, 0.146, 0.000), (chin - 0.100, 0.205, 0.116, 0.000), (chin - 0.066, 0.116, 0.076, 0.010), (chin - 0.040, 0.074, 0.060, 0.022), (chin, 0.05, 0.05, 0.025)]); ys = np.linspace(R[0, 0], R[-1, 0], 200); T = np.stack([np.interp(ys, R[:, 0], R[:, k]) for k in (1, 2, 3)], 1)
    for _ in range(60): T[1:-1] = T[1:-1] * 0.5 + 0.25 * (T[2:] + T[:-2])
    def f(Q):
        y = Q[:, 1]; a, b, c = (np.interp(y, ys, T[:, k]) for k in range(3)); z = Q[:, 2] - c; r = np.hypot(Q[:, 0], z) + 1e-6; k = (np.abs(Q[:, 0] / a) ** 2.25 + np.abs(z / b) ** 2.25) ** (1 / 2.25) + 1e-6; d = r * (1 - 1 / k); X = np.abs(Q[:, 0]); M = np.stack([X, y, Q[:, 2]], 1)
        d = smin(d, cone(M, [0.045, chin - 0.070, 0.006], [sh[0] - 0.030, sh[1] + 0.006, sh[2]], 0.030, 0.076), 0.050); aw = np.clip((X - sh[0]) / (wr[0] - sh[0]), 0, 1)
        arm = smin(cone(M, [sh[0] - 0.015, sh[1] - 0.012, sh[2]], el, 0.094, 0.073), cone(M, el, [wr[0] - 0.004, wr[1], wr[2]], 0.073, 0.050), 0.03)
        ce = np.exp(-((X - el[0]) / 0.060) ** 2); ang = np.arctan2(y - el[1], Q[:, 2] - sh[2] + 0.05); arm = arm + 0.0058 * ce * np.sin((X - el[0]) * 150 + 2.0 * np.sin(ang + 0.6)) + 0.0026 * sm(0, 0.15, aw) * np.sin(X * 58 + ang * 1.0 + np.sin(ang * 2 + Q[:, 0] * 4) * 1.6) * (1 - ce)      # (creased at the elbow, a few turns of cloth along it)
        d = smin(d, arm, 0.050); px = np.exp(-((X - 0.175) / 0.05) ** 2 - ((y - sh[1] + 0.085) / 0.07) ** 2); d = d + 0.0060 * px * np.sin((X + (y - sh[1]) * 0.9) * 110)      # (pulled from under the arm)
        wa = np.exp(-((y - hipY - 0.115) / 0.055) ** 2); d = d + 0.0042 * wa * np.sin(y * 150 + np.sin(Q[:, 0] * 17 + Q[:, 2] * 9) * 2.0); sk = sm(hipY + 0.06, y0, y); d = d - 0.0070 * sk * np.sin(np.arctan2(Q[:, 0], z) * 9 + 0.7)      # (gathered at the apron string, and hanging in soft pleats below)
        d = d + 0.0042 * sm(0.285, 0.245, X) * sm(hipY + 0.10, hipY + 0.16, y) * sm(hipY + 0.44, hipY + 0.30, y) * np.sin(y * 62 + X * 30 + 2.2 * np.sin(Q[:, 0] * 11 + 1) + 0.75 * np.tanh(z / 0.06))      # (and it hangs: long soft folds across him)
        return np.maximum(d, y0 - y)
    rig = cloth
    def cloth(Q):      # (his arms turn at the seam of the sleeve, rounded off, and at the elbow)
        b, w = rig(Q); X = np.abs(Q[:, 0]); g = sm(sh[0] - 0.085, sh[0] + 0.030, X) * np.maximum(sm(sh[1] - 0.17, sh[1] - 0.085, Q[:, 1]), sm(0.28, 0.34, X)); e = sm(el[0] - 0.055, el[0] + 0.055, X); lf = Q[:, 0] > 0; a = (g > 0.004) | (X > 0.34); b = np.where(a, np.where(lf, 4, 5), np.where((b == 0) | (b == CHE) | (Q[:, 1] < sh[1] - 0.2), b, CHE)); w = np.where(a, 1 - g, np.where(Q[:, 1] > sh[1] - 0.16, 0, w)); k = e > 0.004; return np.where(k, np.where(lf, FAL, FAR), b), np.where(k, 1 - e, w)
    P, N, I = skin(f, np.array([-wr[0] - 0.06, y0 - 0.03, -0.24]), np.array([wr[0] + 0.06, chin + 0.02, 0.22]), 0.0118); C = np.asarray(white)[None] * shade(f, P, N)[:, None]; C = np.where((N[:, 1:2] < -0.9) & (P[:, 1:2] < y0 + 0.01), C * 0.25, C); b, w = cloth(P); O.add(P, N, None, I, b, 4, C, gloss=0.10, W=w); print('coat', len(I))
    for s in (1, -1):      # (the cuffs, turned back)
        m = lambda p: np.array([p[0] * s, p[1], p[2]]); d = (np.array(wr) - el) / np.linalg.norm(np.array(wr) - el); p0, p1 = m(np.array(wr) - d * 0.078), m(np.array(wr) + d * 0.006); O.lathe(p0, p1, [(0, 0.0530), (0.0, 0.0590), (0.03, 0.0605), (0.5, 0.0575), (0.97, 0.0550), (1, 0.0530), (1.0, 0.030)], FAL if s > 0 else FAR, 4, np.asarray(white) * 0.97, 30, 0.1)
    zz = np.linspace(0.26, -0.10, 181)
    def front(x, y, memo={}):      # (how far forward his front is, there)
        k = (round(float(x), 4), round(float(y), 4))
        if k not in memo: d = f(np.stack([np.full(181, k[0]), np.full(181, k[1]), zz], 1)); i = int(np.argmax(d < 0)); memo[k] = float(zz[i - 1] + (zz[i] - zz[i - 1]) * d[i - 1] / (d[i - 1] - d[i])) if i > 0 else -0.05
        return memo[k]
    return P, lambda y: [np.interp(y, ys, T[:, k]) for k in range(3)], front
def trousers(O, cloth, hipY, kneeY, kz, ankX, az, col):
    top = hipY - 0.045; an, kn, hp = [ankX, 0.118, az + 0.004], [ankX * 0.95, kneeY, kz - 0.004], [0.100, hipY - 0.03, 0.0]
    def f(Q):
        M = np.stack([np.abs(Q[:, 0]), Q[:, 1], Q[:, 2]], 1); y = Q[:, 1]; d = smin(cone(M, hp, kn, 0.112, 0.090), cone(M, kn, an, 0.090, 0.078), 0.03); pe = np.linalg.norm((Q - [0, hipY - 0.01, 0.0]) / [0.200, 0.11, 0.145], axis=1); d = smin(d, (pe - 1) * 0.11, 0.05); w = np.arctan2(M[:, 0] - ankX, Q[:, 2] - az)
        d = d + 0.0060 * np.exp(-((y - 0.160) / 0.055) ** 2) * np.sin(y * 130 + 1.5 * np.sin(w)) + 0.0038 * np.exp(-((y - kneeY) / 0.07) ** 2) * np.sin(y * 105 + 2.6 * np.sin(w + 0.6)); d = d - 0.0035 * np.exp(-((w - 0.0) / 0.16) ** 2) * sm(0.13, 0.25, y) * sm(hipY - 0.1, hipY - 0.25, y)      # (a break over the shoe, and a pressed crease)
        return np.maximum(np.maximum(d, y - top), 0.090 - y)
    P, N, I = skin(f, np.array([-0.34, 0.06, -0.23]), np.array([0.34, top + 0.03, 0.21]), 0.0165); C = np.asarray(col)[None] * shade(f, P, N)[:, None]; b, w = cloth(P); O.add(P, N, None, I, b, 4, C, gloss=0.10, W=w); print('trousers', len(I)); return P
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
