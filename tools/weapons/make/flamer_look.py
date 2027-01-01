# THE FLAMETHROWER'S SURFACE: what each piece is made of, what's written on it, where it's been held, knocked and scorched (paint.py has the tools)
import numpy as np, math
import common
SEED = 451; mm = 1e-3; YB, TY = 0.062, 0.002; DI = (-0.0265, 0.1010, 0.0460)
PIECES = common.pieces_of('flamer')
TABLE = {
    'od': ('paint', 0x3f4733), 'bottle': ('paint', 0x7a130e), 'red': ('paint', 0x7d1610), 'black': ('paint', 0x101012), 'white': ('moulded', 0xd8d4c6), 'pot': ('moulded', 0xcfcabb), 'redwire': ('rubber', 0x7a1510), 'chrome': ('steel', 0x8d8f92), 'braid': ('steel', 0x77797c), 'phos': ('phosphate', 0x2a2b2d), 'burnt': ('steel', 0x6a6258),
    'anod': ('anodised', 0x242528), 'poly': ('moulded', 0x232424), 'moulding': ('moulded', 0x252627), 'rubber': ('rubber', 0x1a1a1b), 'bright': ('steel', 0x85878b), 'brass': ('brass', 0xa9813a), 'dark': ('phosphate', 0x070708) }
BONES = { 'body': {}, 'mag': {}, 'act': {}, 'trigger': dict(at=(0, 0.0392, -0.0472)), 'needle': dict(at=DI), 'tap': dict(at=(-0.0345, YB, -0.2480)), 'clip': dict(at=(-0.0225, 0.0330, 0)) }
Y = 0xd8b13a; W = 0xe6e0cf
MARKS = [
    dict(on=['valve'], face='L', at=(-0.0270, 0.0660, -0.1220), h=5.0, text='CANVEY ARMS CO.', cut=0.0, ink=0.85, col=0xd9d2b4, font='b'), dict(on=['valve'], face='L', at=(-0.0270, 0.0590, -0.1220), h=3.0, text='CA-F2  GARDEN USE ONLY', cut=0.0, ink=0.8, col=0xd9d2b4), dict(on=['valve'], face='L', at=(-0.0270, 0.0720, -0.0320), h=2.4, text='PRIME', cut=0.0, ink=0.85, col=0xd9d2b4),
    dict(on=['plate'], face='R', at=(0.0277, 0.0685, -0.1620), h=3.4, text='CANVEY ARMS CO.', cut=0.0, ink=0.95, col=0xc9c6ba, font='b'), dict(on=['plate'], face='R', at=(0.0277, 0.0640, -0.1620), h=2.4, text='MODEL CA-F2  No 0451', cut=0.0, ink=0.9, col=0xc9c6ba), dict(on=['plate'], face='R', at=(0.0277, 0.0600, -0.1620), h=2.4, text='KEEP AWAY FROM FENCES', cut=0.0, ink=0.9, col=Y),
    dict(on=['bottle'], face='L', at=(-0.0330, 0.0125, -0.1880), h=6.4, text='EXTRA', cut=0.0, ink=0.95, col=0x8f1a12, font='b'), dict(on=['bottle'], face='L', at=(-0.0330, 0.0045, -0.1880), h=6.4, text='HOT', cut=0.0, ink=0.95, col=0x8f1a12, font='b'), dict(on=['bottle'], face='L', at=(-0.0330, -0.0030, -0.1880), h=3.2, text='SHAKE WELL', cut=0.0, ink=0.95, col=0x1b1b1b), dict(on=['bottle'], face='R', at=(0.0330, 0.0125, -0.1880), h=6.4, text='EXTRA', cut=0.0, ink=0.95, col=0x8f1a12, font='b'), dict(on=['bottle'], face='R', at=(0.0330, 0.0045, -0.1880), h=6.4, text='HOT', cut=0.0, ink=0.95, col=0x8f1a12, font='b'), dict(on=['bottle'], face='R', at=(0.0330, -0.0030, -0.1880), h=3.2, text='SHAKE WELL', cut=0.0, ink=0.95, col=0x1b1b1b),
]

def paint(c, S):
    p, nh, edge = c.p, c.nh, c.edge; x, y, z = p.T; near = lambda a, r: c.ss(r, r * 0.25, np.linalg.norm(p - np.array(a, np.float32), axis=1)); u, v = x, y - YB; r = np.hypot(u, v)
    E = c.piece('valve', 'bottle', 'footring', 'railfoot'); edge *= 1 - E * (0.10 + 0.45 * c.ss(0.62, 0.35, c.fbm((60, 60, 34), 3, 31))); edge *= 1 - c.piece('shield', 'rail', 'rearsight', 'frontsight') * 0.3; c.brushed = 0.3; common.base(c, S, TABLE)
    # the paint: knocked off at the corners and along the bottle's belly, where it's stood down; the bottle's is glossier
    BT = c.piece('bottle'); S.rough -= BT * 0.10; S.col[:] = c.mix(S.col, c.lin(0xd2ccbc), BT * (np.abs(z + 0.1880) < 0.0215) * (0.96 - 0.3 * c.fbm(90, 3, 36))); RUB = BT * (0.08 * c.ss(0.5, 1.0, -(y - TY) / 0.033) + 0.05 * c.ss(0.006, 0.0, np.minimum(np.abs(z + 0.136), np.abs(z + 0.240)))) + c.piece('footring') * 0.1
    S.hgt += E * ((c.noise(1300, 40) - 0.5) * 0.02 + (c.noise(300, 39) - 0.5) * 0.02) * mm; S.rough += E * (0.08 + 0.14 * (c.fbm((70, 70, 50), 3, 41) - 0.5))
    m_ = c.fbm((380, 380, 260), 3, 42) * 0.75 + np.clip(c.edge, 0, 1) * 0.25 + 0.06 * c.fbm(60, 2, 43) + RUB; chip = E * c.ss(0.635, 0.69, m_); S.col[:] = c.mix(S.col, np.array([0.045, 0.045, 0.044], np.float32), chip * 0.85); core = E * c.ss(0.69, 0.73, m_); S.col[:] = c.mix(S.col, np.array([0.34, 0.34, 0.35], np.float32), core); S.metal += (1 - S.metal) * core; S.hgt -= chip * 0.05 * mm; S.rough += chip * 0.08 - core * 0.1
    wipe = E * c.ss(0.46, 0.80, c.fbm((240, 120, 26), 4, 37)); S.col += (wipe * 0.014)[:, None] * np.array([1.05, 1.0, 0.85], np.float32); S.rough += wipe * 0.06
    # streaks down the bottle, grease and dust in its seam and under the cradles
    dr = BT * c.ss(0.60, 0.82, c.noise((60, 8, 260), 61)) * c.ss(0.5, -0.2, nh[:, 1]); S.col *= (1 - dr * 0.25)[:, None]; S.rough += dr * 0.15; du = np.clip((E | c.piece('endcap', 'housing')) * c.ss(0.35, 0.75, c.crev) * (0.4 + 0.6 * c.fbm(120, 3, 52)), 0, 1); S.col[:] = c.mix(S.col, c.lin(0x5f5644), du * 0.4)
    # the nozzle and the shield: straw and blue at the hot end, soot over the lips of it and the back of the pot
    PI = c.piece('pipe', 'nozzle', 'shield', 'rod', 'pot', 'shieldends'); ht = np.clip(c.ss(-0.36, -0.50, z) + 0.35 * (c.fbm((50, 50, 24), 3, 21) - 0.5), 0, 1); S.col[:] = c.mix(S.col, S.col * np.array([1.05, 0.72, 0.55], np.float32), c.piece('nozzle') * ht * 0.6); S.col[:] = c.mix(S.col, np.array([0.10, 0.07, 0.11], np.float32), c.piece('pipe') * ht * 0.6); S.col[:] = c.mix(S.col, np.array([0.075, 0.055, 0.042], np.float32), c.piece('shield') * ht * 0.5)
    so = c.piece('nozzle') * (c.ss(-0.528, -0.547, z) * 0.85 + c.ss(0.0070, 0.0050, r) * 0.6 + 0.12) * (0.45 + 0.8 * c.fbm((260, 260, 160), 3, 3)) + c.piece('pot') * c.ss(-0.520, -0.531, z) * 0.8 * (0.4 + c.fbm(300, 2, 4)) + c.piece('shield', 'shieldends') * c.ss(-0.44, -0.492, z) * 0.5 * c.fbm(150, 3, 5) + c.piece('rod') * c.ss(-0.525, -0.535, z) * 0.7; common.soot(c, S, np.clip(so, 0, 1))
    # the hose: woven wire
    H = c.piece('hose'); dz_ = z + 0.0985; q1 = (x + y) / mm / 1.5 + np.arcsin(np.clip(dz_ / 0.004, -1, 1)) * 1.4; q2 = (x - y) / mm / 1.5 + np.arcsin(np.clip(dz_ / 0.004, -1, 1)) * 1.4; wv = np.abs(np.sin(q1 * 2.2)) * np.abs(np.sin(q2 * 2.2)); S.hgt += H * wv * 0.20 * mm; S.col *= (1 - H * (1 - c.ss(0.0, 0.5, wv)) * 0.65)[:, None]
    # the dial: green, amber and red round a white face, a tick for every tenth
    D = c.piece('dialface') * (nh[:, 2] > 0.5); dx, dy = x - DI[0], y - DI[1]; dr_ = np.hypot(dx, dy); da = np.arctan2(-dx, dy); k_ = da / 2.0; arc = D * (dr_ > 0.0098) * (dr_ < 0.0118) * (np.abs(da) < 2.02); tick = D * (np.abs(da) < 2.05) * (dr_ > 0.0080) * (dr_ < 0.0098) * (np.abs(k_ * 5 - np.round(k_ * 5)) * 2.0 / 5 * dr_ < 0.00035)
    for lo, hi, col in ((-1.02, -0.1, 0x2c7a36), (-0.1, 0.5, 0xc98a1a), (0.5, 1.02, 0xb3201a)): S.col[:] = c.mix(S.col, c.lin(col), arc * (k_ >= lo) * (k_ < hi))
    S.col[:] = c.mix(S.col, c.lin(0x141414), tick); S.rough -= D * 0.25
    a = 0.44; gy, gz = y * math.cos(a) - z * math.sin(a), z * math.cos(a) + y * math.sin(a); G = c.piece('grip'); palm = np.clip(near((0.012, -0.005, 0.012), 0.05) * 0.6 + near((-0.012, -0.01, 0.0), 0.05) * 0.6, 0, 1)
    f = 1 / (1.5 * mm); q = np.where(np.abs(nh[:, 0]) > 0.62, gz, x); cu, cv = (gy + q) * f * 0.72, (gy - q) * f * 0.72; stud = c.ss(0.42, 0.20, np.hypot(cu - np.round(cu), cv - np.round(cv))); k = G * c.ss(0.0, 0.0012, np.minimum(0.014 - gy, gy + 0.060))
    S.hgt += k * (stud * 0.34 - 0.24) * mm * (1 - 0.4 * palm); S.col *= (1 - k * (1 - stud) * 0.24)[:, None]; S.rough += G * 0.10 - palm * k * 0.08; PL = c.piece('grip', 'vgrip'); common.seam(c, S, PL, np.abs(x), np.abs(nh[:, 0]) < 0.5); S.hgt += PL * (c.noise(1900, 44) - 0.5) * 0.045 * mm; S.rough -= c.piece('vgrip') * 0.10 * c.fbm(120, 2, 46)
    S.hgt += c.piece('housing', 'endcap') * (c.noise(1700, 45) - 0.5) * 0.04 * mm; common.seam(c, S, c.piece('housing'), np.abs(x), np.abs(nh[:, 0]) < 0.5)
    for who, k_ in (('tap', 0.25), ('wheel', 0.3), ('guard', 0.12), ('rail', 0.06), ('knob', 0.35), ('switch', 0.2), ('shield', 0.06), ('hoops', 0.1)): common.polish(c, S, c.piece(who) * k_ * (0.5 + c.fbm(130, 2, 26)))
    sl = c.piece('valve') * c.ss(0.0060, 0.0040, np.abs(y - YB)) * c.ss(0.030, 0.024, np.abs(z + 0.0105)) * (x < 0); common.polish(c, S, sl * 0.5)
    for m in MARKS: common.mark(c, S, m)
    common.finish(c, S)
