# 5 NIGHTS: BALLOON DYLAN. His own face, hair and teeth come out of build.py like everybody else's; this is the rest of him: short and round, a striped cap with a propeller that fits his own hairline, a striped shirt tight over
# his belly, two big buttons, short legs and arms on steel balls, a balloon on a stick in one hand and a sign in the other. All our own shapes. Measured as his head is (js/nights/folk.js makes all of him 1.25 as big)
#   python3 tools/nights/build.py dylan
# Two bones that are shins on everybody else are toys on him: 12 the balloon and its stick, 13 the propeller (folk.js: toys())
import math, numpy as np
import body as bd
from PIL import Image, ImageDraw, ImageFont, ImageFilter
PEL, CHE, HEA, THL, THR, FOL, FOR, UAL, UAR, FAL, FAR, HAL, HAR, BAL, PRO = 0, 1, 2, 10, 11, 14, 15, 4, 5, 6, 7, 8, 9, 12, 13
RED, BLUE, PURP, NAVY, BROWN, WOOD, STEEL = (184, 34, 46), (36, 64, 150), (92, 40, 118), (30, 36, 72), (92, 56, 34), (150, 104, 62), (150, 152, 156)
GAIN = np.array([1.19, 1.25, 1.17]); SH, EL, WR, NECK = [0.138, 0.462, -0.004], [0.208, 0.462, -0.004], [0.272, 0.462, -0.004], 0.525; HS, GRIP = 0.72, [0.054, -0.0290, 0]      # (how big his hands are made, off his own; and where the sticks go through them, off his wrist)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
def norm(P, I): F = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); N = np.stack([sum(np.bincount(I[:, k], F[:, c], len(P)) for k in range(3)) for c in range(3)], 1); return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
def grid(nv, nu, flip=False): i, j = np.meshgrid(np.arange(nv), np.arange(nu), indexing='ij'); a = (i * (nu + 1) + j).ravel(); q = np.stack([a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1], 1).reshape(-1, 3); return q[:, ::-1] if flip else q
def sheet(O, G, bone, what, col, uv=None, gloss=0.3, out=None, wrap=True):      # a sheet of points (rows, columns, 3), its normals smoothed across the join, faced away from `out`
    nv, nu = G.shape[0] - 1, G.shape[1] - 1; P = G.reshape(-1, 3); I = grid(nv, nu); N = norm(P, I).reshape(G.shape)
    if wrap: n = N[:, 0] + N[:, -1]; N[:, 0] = N[:, -1] = n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
    N = N.reshape(-1, 3); c = P.mean(0) if out is None else np.asarray(out)
    if ((P - c) * N).sum() < 0: N, I = -N, I[:, ::-1]
    O.add(P, N, uv, I, bone, what, col, gloss=gloss)
def sausage(O, pts, rad, bone, what, col, n=14, gloss=0.25, sub=5):      # a finger, a strap: round, its ends round
    p, r = np.asarray(pts, float), np.asarray(rad, float); m = len(p); t = np.linspace(0, m - 1, (m - 1) * sub + 1); i = np.clip(t.astype(int), 0, m - 2); f = (t - i)[:, None]; g = lambda k: p[np.clip(k, 0, m - 1)]
    Q = 0.5 * (2 * g(i) + (g(i + 1) - g(i - 1)) * f + (2 * g(i - 1) - 5 * g(i) + 4 * g(i + 1) - g(i + 2)) * f ** 2 + (3 * g(i) - g(i - 1) - 3 * g(i + 1) + g(i + 2)) * f ** 3); R = np.interp(t, np.arange(m), r); T = np.gradient(Q, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); rows = []; u = np.cross(T[0], [0.31, 0.17, 0.93]); u /= np.linalg.norm(u)
    for k in range(len(Q)):
        u = u - T[k] * (u @ T[k]); u /= np.linalg.norm(u); v = np.cross(T[k], u); ring = lambda c, q: [c + (u * math.cos(w) + v * math.sin(w)) * q for w in np.linspace(0, 2 * math.pi, n + 1)]
        if k == 0: rows += [ring(Q[0] - T[0] * R[0] * math.cos(a), R[0] * math.sin(a) + 1e-5) for a in (0.02, 0.4, 0.8, 1.2)]
        rows.append(ring(Q[k], R[k]))
        if k == len(Q) - 1: rows += [ring(Q[k] + T[k] * R[k] * math.cos(a), R[k] * math.sin(a) + 1e-5) for a in (1.2, 0.8, 0.4, 0.02)]
    G = np.array(rows); nv, nu = G.shape[0] - 1, n; P = G.reshape(-1, 3); I = grid(nv, nu); N = norm(P, I).reshape(G.shape); q = N[:, 0] + N[:, -1]; N[:, 0] = N[:, -1] = q / (np.linalg.norm(q, axis=1, keepdims=True) + 1e-12); N = N.reshape(-1, 3); C = np.repeat(np.r_[[Q[0]] * 4, Q, [Q[-1]] * 4], n + 1, 0)
    if ((P - C) * N).sum() < 0: N, I = -N, I[:, ::-1]
    O.add(P, N, None, I, bone, what, col, gloss=gloss)

def rosy(B, m, tri, cx):      # his picture: as light as everybody else's, and two round painted cheeks
    P, I, U = m['P'], m['I'], m['U']; hh, ww = B.shape[:2]; B = np.clip(B * GAIN, 0, 1); T = P[I]; k = (T[:, :, 1].mean(1) > 1.43) & (T[:, :, 1].mean(1) < 1.53) & (T[:, :, 2].mean(1) > 0.05)
    K = np.zeros((hh, ww))
    for t, q in zip(T[k], U[I][k] * [ww, hh]):
        M, w, (c, d, a, b) = tri(q, ww, hh)
        if M is None: continue
        x, y = w @ t[:, 0], w @ t[:, 1]; r = np.minimum(np.hypot(x - cx - 0.046, y - 1.482), np.hypot(x - cx + 0.046, y - 1.484)); K[c:d, a:b][M] = np.maximum(K[c:d, a:b], 1 - sm(0.0105, 0.0200, r))[M]
    K = np.asarray(Image.fromarray((K * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) / 255 * 0.50; l = (B @ [0.3, 0.59, 0.11])[..., None]; return B * (1 - K[..., None]) + K[..., None] * np.clip(np.array([0.84, 0.25, 0.27]) * (0.45 + 1.1 * l), 0, 1)

def prints(path):
    S = 2; W = 1024 * S; im = Image.new('RGB', (W, W), (20, 20, 24)); d = ImageDraw.Draw(im); rg = np.random.default_rng(3)
    # (the shirt, all the way round: 27 stripes, its front edge and stitching, a hem)
    n = 27; bw = W / n; x0 = 0
    for i in range(n): d.rectangle((i * bw, 0, (i + 1) * bw, 400 * S), fill=(RED, BLUE, PURP)[i % 3]); d.rectangle((i * bw - 2.5 * S, 0, i * bw + 2.5 * S, 400 * S), fill=(226, 206, 170))
    mid = W / 2; d.line((mid + 21 * S, 0, mid + 21 * S, 400 * S), fill=(26, 16, 34), width=2 * S)
    for x in (mid + 17 * S, mid - 21 * S): [d.line((x, y, x, y + 5 * S), fill=(230, 220, 200), width=S) for y in range(0, 400 * S, 9 * S)]
    [d.line((x, 384 * S, x + 6 * S, 384 * S), fill=(230, 220, 200), width=S) for x in range(0, W, 11 * S)]
    a = np.asarray(im).astype(float); yy, xx = np.mgrid[0:400 * S, 0:W]; a[:400 * S] *= (0.90 + 0.05 * np.sin(xx * 1.5) + 0.05 * np.sin(yy * 1.5) + 0.04 * rg.random(xx.shape))[..., None]
    # (the balloon: red and yellow going round it, and round)
    y, x = np.mgrid[0:500 * S, 0:500 * S] / (500 * S); v = np.sin((x * 4 + y * 1.35) * 2 * math.pi); k = sm(-0.05, 0.05, v)[..., None]; a[420 * S:920 * S, 520 * S:1020 * S] = np.array([206, 26, 36]) * (1 - k) + np.array([246, 186, 30]) * k
    # (the sign: two boards, black paint)
    y, x = np.mgrid[0:360 * S, 0:500 * S]; gr = np.sin(y / S * 0.55 + 2.2 * np.sin(x / S * 0.012) + 1.5 * np.sin(x / S * 0.031 + y / S * 0.05)); nz = np.asarray(Image.fromarray((rg.random((360, 60)) * 255).astype(np.uint8)).resize((500 * S, 360 * S), Image.BICUBIC)) / 255.0
    wd = np.array([196, 150, 96]) * (0.86 + 0.07 * gr + 0.20 * (nz - 0.5))[..., None]; wd[178 * S:183 * S] *= 0.22; a[420 * S:780 * S, 0:500 * S] = wd
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 150 * S); t = 'PINTS!'; ws = [d.textlength(c, font=f) for c in t]; kx = min(1, 452 * S / sum(ws)); f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', int(150 * S * kx)); ws = [d.textlength(c, font=f) for c in t]; x = (500 * S - sum(ws)) / 2
    for i, c in enumerate(t):      # (each letter done by hand: a bit up, a bit round)
        L = Image.new('L', (240 * S, 260 * S), 0); ImageDraw.Draw(L).text((40 * S, 30 * S), c, font=f, fill=240, stroke_width=3 * S, stroke_fill=240); L = L.rotate([4, -5, 3, -3, 6, -8][i], Image.BICUBIC, center=(90 * S, 110 * S)); im.paste(Image.new('RGB', L.size, (20, 17, 16)), (int(x - 40 * S), int((420 + 76 + [0, 9, -6, 5, -3, 4][i]) * S)), L); x += ws[i]
    for x, y in ((40, 70), (460, 76), (44, 282), (456, 288)): d.ellipse(((x - 7) * S, (420 + y - 7) * S, (x + 7) * S, (420 + y + 7) * S), fill=(86, 84, 82)); d.ellipse(((x - 3) * S, (420 + y - 5) * S, (x + 3) * S, (420 + y) * S), fill=(170, 168, 160))
    im.resize((1024, 1024), Image.LANCZOS).save(path, quality=88)

def body(O0, Out, c):      # c: what build.py knows: chin, cx, naz (the middle of his neck), skin, eyes
    chin, cx, naz = c['chin'], c['cx'], c['naz']; dy = NECK - 0.012 - chin; O = Out(); skin = np.clip(np.asarray(c['skin']) * 255 * GAIN * [1.06, 1.04, 1.0], 0, 255); off = 0; byb = lambda a: 1.577 + 0.0165 * np.cos(a) - 0.010 * sm(0.35, 1.0, 1 - np.abs(np.cos(a)))      # (where the cap's edge sits: along his hair at the front, lower behind)
    kept = []; HV = []
    for P, N, U, B, C, I, W in zip(O0.P, O0.N, O0.U, O0.B, O0.C, O0.I, O0.W):
        I = np.asarray(I) - off; off += len(P); b = B[:, 0]; neck = np.isin(B[:, 1], (15, 19)).all() and (b <= HEA).all()
        if (B[:, 1] == 5).all() and np.percentile(P[:, 1], 90) < chin + 0.03 and P[:, 2].mean() < naz + 0.06: continue      # (the dark ends of what was cut)
        if not (neck or np.isin(b, [2, 3, 16, 17, 18, 19]).all()) or not len(I): continue
        B, C, P = B.copy(), np.asarray(C, float).copy(), P.copy()
        if neck: B[:, 0] = HEA
        if (B[:, 1] == 0).all():      # (what's under the cap goes)
            a = np.arctan2(P[:, 0] - cx, P[:, 2] - naz); HV.append(P); up = P[:, 1] > byb(a) + 0.014; I = I[~up[I].all(1)]
        elif np.isin(B[:, 1], (12, 15, 19)).all(): C = np.clip(C * (GAIN if neck else 1.12), 0, 255)
        u, inv = np.unique(I, return_inverse=True); inv = inv.reshape(-1, 3); P = P[u]; P[:, 1] += dy; kept.append((P, N[u], U[u], B[u], C[u], inv, np.asarray(W)[u]))
    for P, N, U, B, C, I, W in kept: O.F.append(np.zeros(len(P))); O.P.append(P); O.N.append(N); O.U.append(U); O.B.append(B); O.C.append(C); O.I.append(I + O.n); O.W.append(W); O.n += len(P)
    # ---- THE CAP. its edge off his own head, all the way round
    V = np.concatenate(HV); ha = np.arctan2(V[:, 0] - cx, V[:, 2] - naz); hr = np.hypot(V[:, 0] - cx, V[:, 2] - naz); na = 160; A = np.arange(na) / na * 2 * math.pi; sec = np.full(na, np.nan)
    for i, a in enumerate(A): k = (np.abs((ha - a + math.pi) % (2 * math.pi) - math.pi) < 0.07) & (np.abs(V[:, 1] - byb(a)) < 0.012); sec[i] = np.percentile(hr[k], 96) if k.sum() > 4 else np.nan
    ok = ~np.isnan(sec); ix = np.arange(na); sec = np.interp(ix, np.r_[ix[ok] - na, ix[ok], ix[ok] + na], np.tile(sec[ok], 3)); sec = sum(np.roll(sec, k) for k in range(-6, 7)) / 13 + 0.0042; top = 1.676; ct = np.array([cx + 0.001, 0, naz + 0.012]); rows = 16
    def dome(a, t, lift=0.0):      # (t: 0 its edge, 1 the middle on top)
        r = np.interp(a % (2 * math.pi), np.r_[A, 2 * math.pi], np.r_[sec, sec[0]]); y0 = byb(a); q = np.cos(t * math.pi / 2) ** 0.72; h = np.sin(t * math.pi / 2) ** 1.05; puff = 1 + 0.018 * np.abs(np.sin(a * 4)) ** 0.6 * np.sin(np.clip(t, 0, 1) * math.pi); r = (r + lift) * q * puff
        return np.stack([cx + np.sin(a) * r + (ct[0] - cx) * t, y0 + (top + lift - y0) * h + dy, naz + np.cos(a) * r + (ct[2] - naz) * t], -1)
    for p in range(8):      # (eight pieces, red and blue, sewn: the front seam down the middle)
        a = np.linspace(p, p + 1, 15) * math.pi / 4; t = np.r_[0, 0.02, np.linspace(0.08, 1, rows)]; aa, tt = np.meshgrid(a, t); G = dome(aa, tt); n_ = len(O.N); sheet(O, G, HEA, 4, RED if p % 2 else BLUE, None, 0.14, [cx, 1.56 + dy, naz], False)
        sausage(O, [dome(np.array(a[0]), np.array(t_), 0.0004) for t_ in np.linspace(0.02, 0.97, 7)], [0.0013] * 7, HEA, 4, (232, 214, 176), 6, 0.1, 3)
    q = np.array([dome(np.array(a), np.array(0.012), 0.0006) for a in np.linspace(0, 2 * math.pi, 65)]); sausage(O, q, [0.0034] * 65, HEA, 4, (226, 176, 44), 8, 0.12, 1)
    # (a short peak)
    nu, nv = 34, 8
    for s, cl in ((1, RED), (-1, (120, 22, 32))):
        G = np.zeros((nv + 1, nu + 1, 3))
        for j in range(nu + 1):
            u = j / nu * 2 - 1; a = u * 0.98; e = dome(np.array(a), np.array(0.02), -0.001); w = (1 - abs(u) ** 2.6) ** 0.7
            for i in range(nv + 1): v = i / nv; G[i, j] = e + np.array([math.sin(a) * 0.016, -0.0155 * v, 0.046]) * v * w + [0, 0.0016 * s * (1 - v ** 6) + 0.006 * math.cos(u * 1.5) * v * (1 - 0.5 * v) * w, 0]
        sheet(O, G, HEA, 4, cl, None, 0.14, G.mean((0, 1)) - [0, 0.2 * s, 0], False)
    cp = np.array([ct[0], top + dy, ct[2]]); O.ball(cp + [0, 0.001, 0], 1, HEA, 4, (226, 176, 44), 18, 0.3, (0.0105, 0.0060, 0.0105)); O.lathe(cp + [0, 0.004, 0], cp + [0, 0.030, 0], [(0, 0.0022), (1, 0.0022)], HEA, 2, STEEL, 10); hub = cp + [0, 0.029, 0]; O.ball(hub, 1, PRO, 2, (190, 160, 90), 14, 0.8, (0.0058, 0.0048, 0.0058))
    for s in (1, -1):      # (two blades, carved, leaning opposite ways)
        L = np.linspace(0, 1, 15); J = np.linspace(0, 2 * math.pi, 17); G = np.zeros((15, 17, 3))
        for i, l in enumerate(L):
            w = 0.0155 * math.sin(min(1, (l * 0.96 + 0.10) ** 0.75) * math.pi * 0.93) ** 0.6 + 0.0005; th = 0.0017 * (1 - 0.6 * l); tw = 0.50 - 0.18 * l
            if i == 14: w, th = 1e-4, 1e-4
            for j, b in enumerate(J): z, y = math.cos(b) * w, math.sin(b) * th; G[i, j] = hub + [s * (0.003 + 0.060 * l), y * math.cos(tw) + z * math.sin(tw) * s, z * math.cos(tw) - y * math.sin(tw) * s]
        col = np.repeat((np.array(BROWN) * (0.9 + 0.5 * (L % 0.14 > 0.07))[:, None]), 17, 0); sheet(O, G, PRO, 4, col, None, 0.45)
    # ---- THE BODY: a barrel with a belly. the shirt's all one piece
    nu, nv = 96, 30; pf = np.array([(0.222, 0.905), (0.226, 0.935), (0.250, 0.965), (0.285, 0.992), (0.325, 1.0), (0.365, 0.985), (0.405, 0.935), (0.440, 0.855), (0.470, 0.745), (0.492, 0.615), (0.508, 0.500), (0.516, 0.440), (0.519, 0.415)]); tt = np.linspace(0, len(pf) - 1, nv + 1); py, pr = [np.interp(tt, np.arange(len(pf)), pf[:, k]) for k in (0, 1)]
    for _ in range(3): py[1:-1] = (py[:-2] + 2 * py[1:-1] + py[2:]) / 4; pr[1:-1] = (pr[:-2] + 2 * pr[1:-1] + pr[2:]) / 4
    a = np.linspace(-math.pi, math.pi, nu + 1)
    def skinat(a, y): r = np.interp(y, py, pr); f = np.cos(a); bl = 0.016 * np.clip(f, 0, 1) ** 2 * np.exp(-((y - 0.315) / 0.075) ** 2); return np.stack([np.sin(a) * r * 0.170, np.asarray(y) + 0 * a, np.cos(a) * r * 0.150 + bl - 0.004], -1)
    aa, yy = np.meshgrid(a, py); G = skinat(aa, yy); pull = sum(0.0020 * np.exp(-((yy - b) / 0.030) ** 2 - ((np.abs(aa) - 0.35) / 0.30) ** 2) * np.sin((yy - b) * 260 + np.abs(aa) * 7) for b in (0.375, 0.285)); G[:, :, 2] += pull * np.cos(aa); cu = np.r_[0, np.cumsum(np.hypot(np.diff(py), np.diff(pr) * 0.16))]; vv = np.broadcast_to((cu / cu[-1])[:, None], aa.shape); uv = np.stack([((aa / (2 * math.pi)) + 0.5) * 0.998 + 0.001, (1 - vv) * 0.386 + 0.001], -1).reshape(-1, 2); sheet(O, G, CHE, 1, (255, 255, 255), uv, 0.14, [0, 0.35, 0])
    q = [skinat(np.array(b), np.array(0.2235)) for b in np.linspace(0, 2 * math.pi, 49)]; sausage(O, q, [0.0052] * 49, CHE, 4, PURP, 8, 0.1, 1)
    # (a round collar, two points at the front)
    for s in (1, -1):
        G = np.zeros((7, 25, 3))
        for j in range(25):
            b = s * (0.10 + (math.pi - 0.10) * j / 24); pt = 0.014 * max(0, 1 - j / 5)
            for i in range(7): v = i / 6; r = 0.0790 + 0.027 * v + 0.004 * math.sin(v * math.pi); G[i, j] = [math.sin(b) * r, NECK + 0.0055 - 0.0330 * v ** 1.35 + 0.0070 * math.sin(v * math.pi) - pt * v * 0.5, math.cos(b) * (r - 0.006) + pt * v - 0.002]
        sheet(O, G, CHE, 4, (236, 228, 208), None, 0.12, [0, 0.42, 0], False)
    q = [[math.sin(b) * 0.0785, NECK + 0.0055, math.cos(b) * 0.0728 - 0.002] for b in np.linspace(0, 2 * math.pi, 49)]; sausage(O, q, [0.0042] * 49, CHE, 4, (236, 228, 208), 8, 0.12, 1); O.ball([0, NECK - 0.006, -0.004], 1, CHE, 5, (16, 13, 14), 20, 0.1, (0.078, 0.008, 0.070))
    # (two big buttons, four holes each, sewn on crossways)
    for y in (0.372, 0.288):
        p = skinat(np.array(0.0), np.array(y)); e = (skinat(np.array(0.0), np.array(y + 0.01)) - skinat(np.array(0.0), np.array(y - 0.01))); n = np.array([0, -e[2], e[1]]); n = n * np.sign(n[2]) / np.linalg.norm(n); u = np.array([1., 0, 0]); v = np.cross(n, u); R = 0.0215; O.lathe(p - n * 0.002, p + n * 0.0078, [(0, R * 0.9), (0.30, R), (0.72, R), (0.95, R * 0.92), (1.0, R * 0.82), (0.84, R * 0.74), (0.74, R * 0.60), (0.72, 0.0002)], CHE, 4, (236, 226, 200), 32, 0.55)
        for du, dv in ((1, 1), (1, -1), (-1, 1), (-1, -1)): O.ball(p + n * 0.0050 + (u * du + v * dv) * 0.0052, 0.0025, CHE, 4, (20, 14, 14), 12, 0.1, (1, 1, 0.35))
        for k in (1, -1): sausage(O, [p + n * 0.0050 + (u + v * k) * 0.0050 * w for w in (-1, -0.5, 0.5, 1)] + n * np.array([0, 1, 1, 0])[:, None] * 0.0012, [0.0010] * 4, CHE, 4, (190, 40, 48), 6, 0.1, 2)
    # ---- trousers, short legs, shoes
    G = np.array([[[math.sin(b) * r * 0.152, y, math.cos(b) * r * 0.136 - 0.002] for b in a] for y, r in ((0.250, 0.97), (0.225, 1.0), (0.205, 0.97), (0.185, 0.87), (0.168, 0.70), (0.158, 0.46), (0.153, 0.2), (0.152, 0.002))]); sheet(O, G, PEL, 4, NAVY, None, 0.12, [0, 0.22, 0]); hip, kn, an = [0.070, 0.180, 0], [0.072, 0.118, 0], [0.074, 0.056, -0.006]
    for s, th, fo in ((1, THL, FOL), (-1, THR, FOR)):
        X = np.array([s, 1, 1]); O.lathe(np.array([0.068, 0.190, 0]) * X, np.array([0.072, 0.1285, 0]) * X, [(0, 0.064), (0.55, 0.0635), (0.93, 0.0610), (1.0, 0.0560), (1.0, 0.020)], th, 4, NAVY, 30, 0.12); O.ball(np.array(kn) * X, 0.036, th, 2, STEEL, 22)
        O.lathe(np.array([0.072, 0.1085, 0]) * X, np.array([0.074, 0.0660, 0]) * X, [(0, 0.02), (0.0, 0.054), (0.08, 0.0585), (0.55, 0.0590), (0.56, 0.0625), (0.95, 0.0635), (1.0, 0.0610), (1.0, 0.030)], th, 4, NAVY, 30, 0.12); O.ball(np.array(an) * X, 0.027, th, 2, STEEL, 18)
        # (a shoe: round toe, a heel, a pale line round the sole, laces)
        nu_, nv_ = 40, 12; G = np.zeros((nv_ + 1, nu_ + 1, 3)); S = lambda b, k: np.array([0.076 + math.sin(b) * k * (0.046 + 0.006 * math.cos(b)), 0, 0.018 + math.cos(b) * k * 0.084])
        for i in range(nv_ + 1):
            v = i / nv_; k = math.cos(v * math.pi / 2) ** 0.55
            for j in range(nu_ + 1): b = j / nu_ * 2 * math.pi; p = S(b, k); G[i, j] = [p[0], 0.014 + 0.050 * math.sin(v * math.pi / 2) * (1.05 - 0.30 * float(sm(0.00, 0.085, p[2]))), p[2]]
        sheet(O, G * X, fo, 4, BROWN, None, 0.55, np.array([0.076, 0.02, 0.018]) * X)
        G = np.array([[S(b, k) + [0, y, 0] for b in np.linspace(0, 2 * math.pi, 41)] for y, k in ((0.0165, 1.0), (0.0160, 1.06), (0.0125, 1.075), (0.003, 1.065), (0.0, 1.03), (0.0, 0.002))]); sheet(O, G * X, fo, 4, (208, 190, 150), None, 0.2, np.array([0.076, 0.008, 0.018]) * X)
        for k in range(3):
            z = 0.028 + 0.014 * k; y = [0.0605, 0.0570, 0.0530][k]; sausage(O, [np.array([0.076 + x_, y - 9.0 * x_ * x_ + 0.0005, z]) * X for x_ in np.linspace(-0.020, 0.020, 6)], [0.0022] * 6, fo, 4, (226, 214, 186), 8, 0.1, 2)
    # ---- arms, as they're made: straight out, palm down. a short puffed sleeve, a round arm, a steel ball at each joint, and a hand that's shut round a stick
    sh, el, wr = np.array(SH), np.array(EL), np.array(WR)
    for s, ua, fa, ha_ in ((1, UAL, FAL, HAL), (-1, UAR, FAR, HAR)):
        X = np.array([s, 1, 1]); M = lambda q: np.asarray(q, float) * X; O.ball(M(sh), 0.034, ua, 2, STEEL, 20)
        b = np.linspace(0, 2 * math.pi, 37); G = np.array([[[sh[0] + x, sh[1] + math.cos(w) * r, sh[2] + math.sin(w) * r] for w in b] for x, r in ((-0.040, 0.012), (-0.034, 0.030), (-0.018, 0.0455), (0.004, 0.0515), (0.024, 0.0530), (0.034, 0.0520), (0.0355, 0.048), (0.034, 0.030))]); ub = np.broadcast_to(b / (2 * math.pi) * (9 / 27) * 0.998 + 0.001, G.shape[:2]); vb = np.broadcast_to(np.array([0.05, 0.07, 0.10, 0.15, 0.2, 0.22, 0.222, 0.225])[:, None], G.shape[:2]); sheet(O, M(G), ua, 1, (255, 255, 255), np.stack([ub, vb], -1).reshape(-1, 2), 0.14, M(sh))
        q = [M([sh[0] + 0.0345, sh[1] + math.cos(w) * 0.0515, sh[2] + math.sin(w) * 0.0515]) for w in b]; sausage(O, q, [0.0034] * 37, ua, 4, (236, 228, 208), 8, 0.1, 1)
        O.lathe(M(sh + [0.01, 0, 0]), M(el - [0.011, 0, 0]), [(0, 0.026), (0.7, 0.0290), (0.94, 0.0270), (1, 0.0225), (1, 0.008)], ua, 15, skin, 24, 0.30); O.ball(M(el), 0.0195, ua, 2, STEEL, 18); O.lathe(M(el + [0.010, 0, 0]), M(wr - [0.006, 0, 0]), [(0, 0.008), (0, 0.0215), (0.08, 0.0265), (0.45, 0.0285), (0.90, 0.0235), (1.0, 0.0195), (1, 0.008)], fa, 15, skin, 24, 0.30); O.ball(M(wr), 0.0150, fa, 2, STEEL, 16)
        g = wr + GRIP; RS = 0.0054      # (where the stick goes through)
        # (his own hands, off his new model, as big as the rest of him's made: shut round the stick at their own joints, the heel of each rounded off to go on the ball)
        hT, _, fid, lev = next(q for q in c['hands'] if q[1] == s); side = 'L' if s > 0 else 'R'; w0 = np.array(c['m']['rig']['hands'][side]['frame']['wrist']); fid, lev = fid.reshape(-1), lev.reshape(-1); V = hT.reshape(-1, 8); a_, o_ = GRIP[0] / HS, GRIP[1] / HS
        solid = lambda Q: np.hypot((Q[..., 0] - w0[0]) * s - a_, Q[..., 1] - w0[1] - o_) - RS / HS; go = bd.closed(c['m'], side, solid, lambda Q, i: 0 if i < 4 else 150 * max(0, 0.010 - (Q[:, 2].mean() - w0[2])))
        col = bd.dye(c['m'], V[:, 6:8]); md = np.median(col, 0); col = np.clip(skin * (1 + (col / md - 1) * 0.8), 0, 255); col[np.abs(col - skin).max(1) > 60] = skin
        nP, nN, nC, nI, nf = bd.nails(c['m'], side, hT, fid.reshape(-1, 3), lev.reshape(-1, 3)); P, N = go(V[:, :3], V[:, 3:6], fid, lev); nP, nN = go(nP, nN, nf, np.full(len(nf), 3.0)); set_ = lambda Q: wr * X + (Q - w0) * HS
        P, nP = set_(P), set_(nP); t = np.clip(((P - wr * X)[:, 0] * s + 0.002) / 0.020, 0, 1); k = np.sqrt(np.maximum(0, 1 - (1 - t) ** 2)) * 0.97 + 0.03; P[:, 1:] = wr[1:] + (P[:, 1:] - wr[1:]) * k[:, None]; lean = (1 - t)[:, None] * np.array([-s, 0, 0]); N = N * k[:, None] + lean; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
        _, f_, i_ = np.unique(np.round(np.concatenate([P * 40000, col], 1)).astype(np.int64), axis=0, return_index=True, return_inverse=True); i_ = i_.reshape(-1, 3); O.add(P[f_], N[f_], None, i_, ha_, 15, col[f_], gloss=0.30); O.add(nP, nN, None, nI, ha_, 15, np.clip(nC / np.median(nC, 0) * skin * [1.04, 1.06, 1.06], 0, 255), gloss=0.55); print('dylan hand', len(i_), 'triangles')
        st = lambda a_, b_, bone, r=RS, col=WOOD: O.lathe(M(g + [0, 0, a_]), M(g + [0, 0, b_]), [(0, 0.0001), (0, r), (1, r), (1, 0.0001)], bone, 4, col, 14, 0.25)
        if s > 0:      # (the balloon: a stick, a little cup, a knot, and a round one, a bit narrower at the bottom)
            st(-0.050, 0.235, BAL, 0.0046, (232, 226, 212)); z0 = 0.235; O.lathe(M(g + [0, 0, z0 - 0.010]), M(g + [0, 0, z0 + 0.010]), [(0, 0.005), (0.6, 0.0085), (1, 0.0125), (1, 0.004)], BAL, 4, (232, 226, 212), 18, 0.3); O.lathe(M(g + [0, 0, z0 + 0.004]), M(g + [0, 0, z0 + 0.024]), [(0, 0.0095), (0.25, 0.0085), (0.5, 0.0042), (1, 0.0060)], BAL, 4, (190, 24, 34), 16, 0.7)
            nu_, nv_ = 48, 30; G = np.zeros((nv_ + 1, nu_ + 1, 3)); U_ = np.zeros((nv_ + 1, nu_ + 1, 2))
            for i in range(nv_ + 1):
                w = i / nv_ * math.pi; z = 0.1120 * -math.cos(w); r = 0.0985 * math.sin(w) * (1 + 0.13 * -math.cos(w) * 0.9) + 1e-5
                for j in range(nu_ + 1): f = j / nu_ * 2 * math.pi; G[i, j] = g + [math.cos(f) * r, math.sin(f) * r, z0 + 0.022 + 0.1095 + z]; U_[i, j] = [(524 + j / nu_ * 492) / 1024, (424 + i / nv_ * 492) / 1024]
            sheet(O, G, BAL, 1, (255, 255, 255), U_.reshape(-1, 2), 0.95)
        else:      # (the sign: two boards nailed to a stick, its face the way his knuckles point)
            st(-0.075, 0.250, ha_, RS); cz, hw, hh_ = 0.168, 0.098, 0.070; x1, x0_ = g[0] + 0.0125, g[0] + 0.0050; ed = [(-1, -0.96), (1.0, -1.0), (0.975, 1.0), (-0.985, 0.97)]; F = np.array([[x1, g[1] - u * hw, cz + v * hh_] for u, v in ed]); K = F.copy(); K[:, 0] = x0_; uvf = [((u + 1) / 2 * 496 / 1024 + 2 / 1024, (420 + 2 + (1 - v) / 2 * 356) / 1024) for u, v in ed]
            f4 = np.array([(0, 1, 2), (0, 2, 3)]); ori = lambda P, n, I: I if np.cross(P[I[0][1]] - P[I[0][0]], P[I[0][2]] - P[I[0][0]]) @ n > 0 else I[:, ::-1]
            O.add(M(F), [[s, 0, 0]] * 4, uvf, ori(M(F), np.array([s, 0, 0]), f4), ha_, 1, gloss=0.12); O.add(M(K), [[-s, 0, 0]] * 4, None, ori(M(K), np.array([-s, 0, 0]), f4), ha_, 4, WOOD, gloss=0.12)
            for i in range(4):
                P = np.array([F[i], F[(i + 1) % 4], K[(i + 1) % 4], K[i]]); P = M(P); n = np.cross(P[1] - P[0], P[3] - P[0]); n /= np.linalg.norm(n); cc = M(np.array([x1, g[1], cz])); n = n if n @ (P.mean(0) - cc) > 0 else -n; O.add(P, [n] * 4, None, ori(P, n, f4), ha_, 4, np.array(WOOD) * 0.8, gloss=0.12)
    jt = {'size': 1.25, 'neck': [0, NECK + 0.012, naz - 0.004], 'sh': SH, 'el': EL, 'wr': WR, 'waist': [0, 0.225, 0], 'hip': hip, 'knee': kn, 'ank': an, 'grip': (wr + GRIP).tolist(), 'prop': hub.tolist()}
    return O, jt, dy
