# 5 NIGHTS: RONNIE'S CARD MACHINE (the owner, 2027-01-02: that, and not a microphone, and held properly). Our own shape, nobody's make: a body, a lit screen that asks for a tip, keys, and a receipt coming out of the top.
# hand() shuts his own right hand round it: made here, in the model, since he never puts it down. The new bodies' own finger joints (body.py), each tried every way it goes till its pad's on the machine and nothing of him's inside it
import math, numpy as np
import body
TI = math.radians(13)                                                                               # how far his palm looks down, arms straight out (he's modelled palm down: his hand's turned at the wrist to here)
HU, HV, HD = np.array([-1.0, 0, 0]), np.array([0, math.cos(TI), math.sin(TI)]), np.array([0, -math.sin(TI), math.cos(TI)])      # out along his fingers, up to his thumb, out of his palm
LEAN = math.radians(30); AX, RT = HU * math.sin(LEAN) + HV * math.cos(LEAN), -HU * math.cos(LEAN) + HV * math.sin(LEAN)           # the machine's own up, and its right as you look at the screen
AT = (0.088, 0.004, 0.0245); C0 = None                                                              # where the middle of it is, off his wrist: along his hand, across it, and out of his palm
HW, TH, RC, T0, T1 = 0.0345, 0.0235, 0.0075, -0.039, 0.126      # half as wide, as thick where he's holding it, its corners; its bottom and its top, along it
BACK = 0.0015                                                                                       # its back, off the palm
to = lambda P: np.stack([(P - C0) @ RT, (P - C0) @ AX, (P - C0) @ HD], -1)                            # into its own sides: right, up, out
fro = lambda q: C0 + q[..., :1] * RT + q[..., 1:2] * AX + q[..., 2:3] * HD
def solid(q):      # how far outside it (the part he's holding: the same all the way along)
    a = np.stack([np.abs(q[..., 0]) - HW + RC, np.abs(q[..., 2] - BACK - TH / 2) - TH / 2 + RC, np.maximum(T0 - q[..., 1], q[..., 1] - T1) + RC], -1); return np.linalg.norm(np.maximum(a, 0), axis=-1) + np.minimum(a.max(-1), 0) - RC
def want(q, i):      # where a pad's meant to be: the fingers' over the left edge and onto the front, the thumb's on the front by the right one
    q = q.mean(0); up_ = lambda a, b: 120 * abs(q[1] - min(max(q[1], a), b)); return 260 * max(0, q[0] + HW - 0.003) + 200 * max(0, BACK + TH - q[2]) + up_(T0 + 0.006, 0.055) if i < 4 else 300 * abs(q[0] - min(max(q[0], HW - 0.022), HW - 0.009)) + 300 * max(0, BACK + TH - q[2]) + up_(-0.01, 0.050)
def hand(m):      # -> what puts any point of his right hand where it goes (body.closed)
    global C0
    f = m['rig']['hands']['R']['frame']; w = np.array(f['wrist']); C0 = w + HU * AT[0] + HV * AT[1] + HD * AT[2]; B = np.stack([np.array(f['along'], float), np.array(f['across'], float), np.array(f['palm'], float)], 1) @ np.stack([HU, HV, HD]); pl = lambda Q: to(w + (Q - w) @ B); go = body.closed(m, 'R', lambda Q: solid(pl(Q)), lambda Q, i: want(pl(Q), i))
    def put(P, N, fid, lev): q, N = go(P, N, fid, lev); return w + (q - w) @ B, N @ B
    return put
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
