# 5 NIGHTS: RONNIE'S CARD MACHINE (the owner, 2027-01-02: that, and not a microphone, and held properly). Our own shape, nobody's make: a body, a lit screen that asks for a tip, keys, and a receipt coming out of the top.
# grip() shuts his own right hand round it: made here, in the model, since he never puts it down. The fingers go over the one edge and lie on the front, the thumb over the other, and nothing of him's inside it
import math, numpy as np
O0 = np.array([-0.800, 1.405, -0.058]); TI = math.radians(13)                                        # the middle of his knuckles; and how far his palm looks down, arms straight out
HU, HV, HD = np.array([-1.0, 0, 0]), np.array([0, math.cos(TI), math.sin(TI)]), np.array([0, -math.sin(TI), math.cos(TI)])      # out along his fingers, up to his thumb, out of his palm
LEAN = math.radians(44); AX, RT = HU * math.sin(LEAN) + HV * math.cos(LEAN), -HU * math.cos(LEAN) + HV * math.sin(LEAN)           # the machine's own up, and its right as you look at the screen
C0 = O0 - HU * 0.020 + HV * 0.004 + RT * 0.001                                                      # where the middle of it is, across and along, on his palm
HW, TH, RC, T0, T1 = 0.0345, 0.0235, 0.0075, -0.039, 0.126      # half as wide, as thick where he's holding it, its corners; its bottom and its top, along it
BACK = 0.0015                                                                                       # its back, off the palm
def sm(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
to = lambda P: np.stack([(P - C0) @ RT, (P - C0) @ AX, (P - C0) @ HD], -1)                            # into its own sides: right, up, out
fro = lambda q: C0 + q[..., :1] * RT + q[..., 1:2] * AX + q[..., 2:3] * HD
def solid(q):      # how far outside it (the part he's holding: the same all the way along)
    a = np.stack([np.abs(q[..., 0]) - HW + RC, np.abs(q[..., 2] - BACK - TH / 2) - TH / 2 + RC, np.maximum(T0 - q[..., 1], q[..., 1] - T1) + RC], -1); return np.linalg.norm(np.maximum(a, 0), axis=-1) + np.minimum(a.max(-1), 0) - RC
def wrap(s, h):      # the flat of his hand, rolled over the left edge: s how far past where it starts to turn, h how far off the skin that touches -> (out to the left, forwards)
    r = RC + 0.001; L1 = r * math.pi / 2; L2 = L1 + TH - 2 * RC; L3 = L2 + L1; x, y = np.zeros_like(s), np.zeros_like(s); R = r + h
    k = s <= 0; x[k], y[k] = s[k], -h[k]; k = (s > 0) & (s <= L1); a = s[k] / r; x[k], y[k] = R[k] * np.sin(a), r - R[k] * np.cos(a); k = (s > L1) & (s <= L2); x[k], y[k] = R[k], r + s[k] - L1
    k = (s > L2) & (s <= L3); a = (s[k] - L2) / r; x[k], y[k] = R[k] * np.cos(a), r + L2 - L1 + R[k] * np.sin(a); k = s > L3; x[k], y[k] = -(s[k] - L3), r + L2 - L1 + R[k]; return x, y
GAPS = np.array([-0.046, -0.027, -0.0065, 0.0085, 0.034])      # (between one finger and the next, across his hand: little, ring, middle, first)
def apart(u, v): i = np.clip(np.searchsorted(GAPS, v) - 1, 0, 3); m = (GAPS[i] + GAPS[i + 1]) / 2; return i, np.clip(np.abs(v - m) / ((GAPS[i + 1] - GAPS[i]) / 2), 0, 1)
def grip(P):
    P0 = P; L = np.stack([(P - O0) @ HU, (P - O0) @ HV, (P - O0) @ HD], -1); u, v, d = L.T; near_ = sm(-0.080, -0.056, u)[:, None]; thumb = sm(0.016, 0.030, v) * sm(0.010, -0.002, u) * sm(-0.075, -0.055, u); thumb = np.maximum(thumb, sm(0.034, 0.040, v) * (u < 0.01))
    # the fingers: the side that touches brought level with the palm first, each where it is along him
    inn = np.zeros(len(P)); fing = (u > -0.006) & (thumb < 0.5)
    for i in np.nonzero(fing)[0]: k = fing & (np.abs(u - u[i]) < 0.007) & (np.abs(v - v[i]) < 0.006); inn[i] = d[k].max()
    f = sm(-0.006, 0.016, u) * (1 - thumb); d2 = d - inn * f
    # (each finger round, with a dip between it and the next: the scan had them nearly in one)
    i, t = apart(u, v); g = sm(0.016, 0.036, u) * (1 - thumb); hm = np.interp(u, [0.015, 0.05, 0.095], [0.0100, 0.0082, 0.0066]); cap = np.sqrt(np.maximum(0, 1 - 0.96 * t ** 2.4)); h = -d2; h2 = np.clip(h, hm * (1 - cap), hm * (1 + cap)); d2 = -(h + (h2 - h) * g); v = v + (i - 1.5) * 0.0011 * g
    Q = O0 + u[:, None] * HU + v[:, None] * HV + d2[:, None] * HD; q = to(Q)
    st = HW - RC - 0.001; s = -q[:, 0] - st; x, y = wrap(s, np.maximum(0, -(q[:, 2])) + 0.0006); W = q.copy(); W[:, 0] = -(st + x); W[:, 2] = BACK + y; fk = sm(-0.012, 0.0, u) * (1 - thumb); q = to(P) * (1 - fk[:, None]) + W * fk[:, None]
    # the thumb: turned in at its root until the end of it's on the front of the machine
    b = np.array([HW + 0.006, 0.006, 0.006]); ang = math.radians(20); r = q - b; c, s_ = math.cos(ang), math.sin(ang); t2 = np.stack([r[:, 0] * c - r[:, 1] * s_, r[:, 0] * s_ + r[:, 1] * c, r[:, 2]], -1); al = np.clip(t2[:, 1] / 0.055, 0, 1); t2[:, 2] += (0.018 * al); q = q * (1 - thumb[:, None]) + (t2 + b) * thumb[:, None]
    for _ in range(60):      # (whatever's still in it is pushed out of it, and the skin round about goes too)
        e = solid(q); k = e < 0.0004
        if not k.any(): break
        g = np.stack([(solid(q + np.eye(3)[i] * 1e-4) - solid(q - np.eye(3)[i] * 1e-4)) / 2e-4 for i in range(3)], -1); flat = k & (q[:, 2] < BACK + 0.012) & (fk < 0.5) & (thumb < 0.5); g[flat] = [0, 0, -1]; e[flat] = BACK - 0.0004 - q[flat, 2]; e[flat] = np.minimum(e[flat], 0); q[k] += g[k] * (0.0006 - e[k])[:, None] * np.where(flat[k], -1, 1)[:, None] * np.where(flat[k], -1, 1)[:, None] * 0.7
    return P0 + (fro(q) - P0) * near_
EDGE = {}
def hand(T):      # (n, 3, 8): each triangle cut in four, so that they bend round and don't fold, then shut
    a, b, c = T[:, 0], T[:, 1], T[:, 2]; m = lambda p, q: (p + q) / 2; T = np.concatenate([np.stack(q, 1) for q in ((a, m(a, b), m(a, c)), (m(a, b), b, m(b, c)), (m(a, c), m(b, c), c), (m(a, b), m(b, c), m(a, c)))])
    V = T[:, :, :3].reshape(-1, 3); _, f, iv = np.unique(np.round(V * 50000).astype(np.int64), axis=0, return_index=True, return_inverse=True); iv = iv.reshape(-1); P = V[f]; I = iv.reshape(-1, 3); E = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]]); dg = np.bincount(E[:, 0], minlength=len(P))[:, None]; av = lambda Q: np.stack([np.bincount(E[:, 0], Q[E[:, 1], k], len(P)) for k in range(3)], 1) / np.maximum(dg, 1)
    G = grip(P); fk = sm(0.0, 0.01, (P - O0) @ HU)[:, None]
    for _ in range(3): G = G + (av(G) - G) * 0.42 * fk; G = G + (av(G) - G) * -0.34 * fk
    q = to(G); e = solid(q)
    wr_ = (P - O0) @ HU > -0.058
    for _ in range(30):
        k = (e < 0.0003) & wr_
        if not k.any(): break
        g = np.stack([(solid(q + np.eye(3)[i] * 1e-4) - solid(q - np.eye(3)[i] * 1e-4)) / 2e-4 for i in range(3)], -1); q[k] += g[k] * (0.0005 - e[k])[:, None]; e = solid(q)
    G = fro(q); u, v = (P - O0) @ HU, (P - O0) @ HV; _, t = apart(u, v); EDGE.clear(); EDGE.update(zip(map(tuple, np.round(G * 20000).astype(int)), 0.03 * (1 - 0.90 * sm(0.72, 1.0, t) * sm(0.020, 0.040, u) * (v < 0.030) * (v > -0.044))))
    fn = np.cross(G[I[:, 1]] - G[I[:, 0]], G[I[:, 2]] - G[I[:, 0]]); N = np.zeros_like(G); [np.add.at(N, I[:, k], fn) for k in range(3)]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12; T = T.copy(); T[:, :, :3] = G[iv].reshape(-1, 3, 3); T[:, :, 3:6] = N[iv].reshape(-1, 3, 3); print('hand round the card machine: nearest', round(float(e.min()) * 1000, 2), 'mm,', len(T), 'triangles'); return T
def edge(near): return lambda Q: np.minimum(near(Q), [EDGE.get(tuple(q), 0.03) for q in np.round(Q * 20000).astype(int)])
# where everything is on his sheet of prints (1024 across): left, top, across, down
PANEL, SCREEN, KEYS, SLIP = (664, 180, 200, 516), (664, 704, 340, 300), (870, 180, 64, 42), (870, 500, 134, 190); KEY = '1 2 3 4 5 6 7 8 9 * 0 # X < O'.split()
ROWS = [(-0.0390, 0.0000, 0.0150, 0.0140), (-0.0390, 0.0240, 0.0190, 0.0095), (-0.0375, 0.0305, 0.0228, 0.0055), (-0.0320, HW, BACK + TH, BACK), (0.0500, HW, BACK + TH, BACK), (0.0590, 0.0352, 0.0274, BACK), (0.0700, 0.0358, 0.0284, BACK), (0.0860, 0.0360, 0.0290, 0.0010), (0.0950, 0.0360, 0.0292, -0.0085), (0.1180, 0.0360, 0.0292, -0.0105), (0.1235, 0.0345, 0.0275, -0.0090), (0.1260, 0.0290, 0.0225, -0.0040), (0.1260, 0.0000, 0.0100, 0.0080)]
def machine(O, bone):
    n = 6; P = []
    for t, w, zf, zb in ROWS:
        r = min(RC, w, (zf - zb) / 2); cs = [(w - r, zf - r, 0), (-(w - r), zf - r, 90), (-(w - r), zb + r, 180), (w - r, zb + r, 270)]; ring = [(cx + r * math.cos(math.radians(a + 90 * i / n)), cz + r * math.sin(math.radians(a + 90 * i / n))) for cx, cz, a in cs for i in range(n + 1)]; P.append([(x, t, z) for x, z in ring + ring[:1]])
    P = np.array(P, float); nr, nc = P.shape[:2]; I = [q for i in range(nr - 1) for j in range(nc - 1) for q in ((i * nc + j, i * nc + j + 1, (i + 1) * nc + j), (i * nc + j + 1, (i + 1) * nc + j + 1, (i + 1) * nc + j))]; V = fro(P.reshape(-1, 3)); I = np.array(I); fn = np.cross(V[I[:, 1]] - V[I[:, 0]], V[I[:, 2]] - V[I[:, 0]]); _, iv = np.unique(np.round(V * 50000).astype(np.int64), axis=0, return_inverse=True); iv = iv.reshape(-1); N = np.zeros((iv.max() + 1, 3)); [np.add.at(N, iv[I[:, k]], fn) for k in range(3)]; N = N[iv]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12; mid_ = V.mean(0); N *= 1 if ((V - mid_) * N).sum() > 0 else -1
    O.add(V, N, None, I, bone, 4, (58, 61, 68), gloss=0.45); zf = lambda t: float(np.interp(t, [r[0] for r in ROWS[2:-2]], [r[2] for r in ROWS[2:-2]])); uv = lambda R, a, b: (( R[0] + R[2] * a) / 1024, (R[1] + R[3] * b) / 1024); M = np.stack([RT, AX, HD], 1)
    def sheet(t0, t1, w, up, R, what, gloss, nv=12):
        Q, U = [], []
        for i in range(nv + 1):
            for x in (-1, 1): t = t1 + (t0 - t1) * i / nv; Q.append((x * w, t, zf(t) + up)); U.append(uv(R, (x + 1) / 2, i / nv))
        O.add(fro(np.array(Q)), np.tile(HD, (len(Q), 1)), U, [q for i in range(nv) for q in ((2 * i, 2 * i + 2, 2 * i + 1), (2 * i + 1, 2 * i + 2, 2 * i + 3))], bone, what, gloss=gloss)
    sheet(-0.0330, 0.1185, 0.0306, 0.0005, PANEL, 1, 0.5, 20); sheet(0.0640, 0.1125, 0.0272, 0.0012, SCREEN, 20, 0.85, 2)
    for i, k in enumerate(KEY): r, c = divmod(i, 3); t = 0.0500 - 0.0165 * r; O.box(fro(np.array([(c - 1) * 0.0188, t, zf(t) + 0.0012])), [0.0078, 0.0056, 0.0016], bone, 1, (255, 255, 255), M, 0.35, uv=(*uv((KEYS[0] + (i % 2) * 68, KEYS[1] + (i // 2) * 39, 64, 36), 0, 0), 64 / 1024, 36 / 1024))
    Q, U, N = [], [], []; nv = 16      # (the receipt: up out of the slot at the back of it, and over)
    y, z, a = 0.1180, 0.0040, 0.10
    for i in range(nv + 1):
        for x in (-1, 1): Q.append((x * 0.0262, y, z + 0.0015 * x * math.sin(i * 0.5))); U.append(uv(SLIP, (x + 1) / 2, 1 - i / nv)); N.append((0, -math.sin(a), math.cos(a)))
        y += math.cos(a) * 0.0052; z += math.sin(a) * 0.0052; a += -0.11 if i < 6 else 0.27
    O.add(fro(np.array(Q)), np.array(N) @ M.T, U, [q for i in range(nv) for q in ((2 * i, 2 * i + 1, 2 * i + 2), (2 * i + 1, 2 * i + 3, 2 * i + 2))], bone, 1, gloss=0.1)
def prints(pr, font):      # onto his sheet
    from PIL import Image, ImageDraw
    d = ImageDraw.Draw(pr); d.rectangle((656, 172, 1023, 1023), fill=(58, 61, 68)); ct = lambda x, y, t, f, c: d.text((x - d.textlength(t, font=f) / 2, y), t, font=f, fill=c)
    x, y, w, h = PANEL; d.rectangle((x, y, x + w, y + h), fill=(30, 31, 36)); d.rounded_rectangle((x + 4, y + 10, x + w - 4, y + 10 + h * 0.345), 10, fill=(8, 9, 11)); ct(x + w / 2, y + h - 22, 'CARDS WELCOME', font(13), (150, 152, 158))
    x, y, w, h = SCREEN; g = np.linspace(0, 1, h)[:, None, None]; pr.paste(Image.fromarray(np.broadcast_to((np.array((16, 66, 92)) * (1 - g) + np.array((8, 34, 58)) * g), (h, w, 3)).astype(np.uint8)), (x, y)); d.rectangle((x, y, x + w, y + 36), fill=(20, 104, 96)); ct(x + w / 2, y + 4, 'THE OYSTERFLEET', font(25), (232, 240, 238)); ct(x + w / 2, y + 46, '£5.60', font(88), (255, 255, 255)); ct(x + w / 2, y + 158, 'ADD A TIP?', font(40), (255, 214, 92))
    for k in (0, 1): a = x + 18 + k * (w / 2 - 6); d.rounded_rectangle((a, y + 218, a + w / 2 - 30, y + 284), 14, fill=(40, 168, 88)); ct(a + w / 4 - 15, y + 226, 'YES', font(44), (255, 255, 255))
    for i, k in enumerate(KEY): a, b = KEYS[0] + (i % 2) * 68, KEYS[1] + (i // 2) * 39; c = {'X': (196, 44, 40), '<': (226, 176, 40), 'O': (48, 160, 78)}.get(k, (206, 208, 211)); d.rectangle((a, b, a + 66, b + 37), fill=c); ct(a + 32, b - 1, k, font(31), (255, 255, 255) if k in 'X<O' else (30, 32, 36))
    x, y, w, h = SLIP; d.rectangle((x - 2, y - 2, x + w + 2, y + h + 2), fill=(240, 238, 230)); ct(x + w / 2, y + 6, 'OYSTERFLEET', font(16), (40, 40, 44))
    for i, (a, b) in enumerate((('PINT', '5.60'), ('PINT', '5.60'), ('PINT', '5.60'), ('CRISPS', '1.20'), ('TIP', 'YES'))): d.text((x + 8, y + 34 + i * 21), a, font=font(15), fill=(60, 60, 66)); d.text((x + w - 8 - d.textlength(b, font=font(15)), y + 34 + i * 21), b, font=font(15), fill=(60, 60, 66))
    ct(x + w / 2, y + 156, 'TA VERY MUCH', font(14), (40, 40, 44)); return d
