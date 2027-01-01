# THE SMG'S SURFACE: what each piece is made of, what's written on it, where it's been held, knocked and fired (paint.py has the tools)
import numpy as np, math
import common
SEED = 905; mm = 1e-3; YB, YT = 0.058, 0.074
PIECES = common.pieces_of('cheese')
TABLE = {
    'enamel': ('paint', 0x3a3d42), 'poly': ('moulded', 0x232325), 'phos': ('phosphate', 0x303133), 'blued': ('blued', 0x26272b), 'anod': ('anodised', 0x26272b), 'optic': ('satin', 0x1d1e20), 'satin': ('steel', 0x77797d), 'magsteel': ('blued', 0x34353a), 'rubber': ('rubber', 0x1b1b1c),
    'bare': ('steel', 0x86888c), 'bright': ('steel', 0x8b8d91), 'brass': ('brass', 0xc39a4b), 'copper': ('copper', 0xb9724a), 'glassF': ('coated', 0x2a2038), 'glassB': ('coated', 0x16302f) }
BONES = { 'body': {}, 'mag': {}, 'act': {}, 'latch': dict(at=(-0.0165, YT, -0.2680), on='act'), 'bolt': {}, 'trigger': dict(at=(0, 0.0297, -0.0382)), 'selector': dict(at=(0, 0.0300, 0.0180)), 'paddle': dict(at=(0, 0.0155, -0.0690)), 'stock': {}, 'stockcatch': dict(at=(0, 0.0440, 0.0680)), 'loop': dict(at=(-0.0172, 0.0480, 0.0560)) }
MARKS = [      # (monstor_look.py says what each word means)
    dict(on=['receiver'], face='L', at=(-0.0168, 0.0560, -0.0820), h=4.0, text='CANVEY ARMS CO.', cut=0.14, ink=0.45), dict(on=['receiver'], face='L', at=(-0.0168, 0.0500, -0.0820), h=2.8, text='CA-5  9 mm', cut=0.12, ink=0.4, font='b'),
    dict(on=['receiver'], face='R', at=(0.0168, 0.0560, -0.0160), h=3.4, text='THE WINKLE PICKER', cut=0.12, ink=0.4), dict(on=['well'], face='R', at=(0.0145, 0.0240, -0.0945), h=2.6, text='No 5 0905', cut=0.12, ink=0.5, font='m'),
    dict(on=['housing'], face='L', at=(-0.0150, 0.0345, -0.0020), h=2.6, text='S', cut=0.06, ink=0.9, col=0xe9e6dc, font='b'), dict(on=['housing'], face='L', at=(-0.0150, 0.0300, -0.0080), h=2.6, text='1', cut=0.06, ink=0.9, col=0xd23a22, font='b'), dict(on=['housing'], face='L', at=(-0.0150, 0.0240, -0.0020), h=2.6, text='30', cut=0.06, ink=0.9, col=0xd23a22, font='b'),
    dict(on=['dottube'], face='L', at=(-0.0156, 0.1250, -0.0500), h=2.4, text='CANVEY', cut=0.0, ink=0.6), dict(on=['butt'], face='L', at=(-0.0220, 0.0330, 0.2085), h=2.2, text='CANVEY', cut=-0.20, ink=0.0, turn=90),
]

def paint(c, S):
    p, nh, edge = c.p, c.nh, c.edge; x, y, z = p.T; near = lambda a, r: c.ss(r, r * 0.25, np.linalg.norm(p - np.array(a, np.float32), axis=1))
    edge *= 1 - c.piece('receiver', 'cocktube', 'well', 'rail', 'mag') * (0.10 + 0.50 * c.ss(0.62, 0.35, c.fbm((60, 60, 34), 3, 31))); edge *= 1 - c.piece('trigger', 'stockcatch') * 0.45; edge *= 1 - c.piece('claws', 'nose', 'hood', 'lugs', 'paddle', 'selector', 'guides', 'mount', 'dottube', 'spots') * (0.25 + 0.5 * c.ss(0.64, 0.35, c.fbm((190, 190, 190), 2, 33))); c.brushed = 0.3; common.base(c, S, TABLE)
    # the enamel: sprayed on and baked, so it's a little orange-peeled; chipped through to grey primer, then steel, where it's knocked; thin on the pressed ribs
    E = c.piece('receiver', 'cocktube', 'well', 'spots'); S.hgt += E * (c.noise(900, 40) - 0.5) * 0.012 * mm; S.rough[:] = S.rough + E * (0.02 + 0.12 * (c.fbm((70, 70, 50), 3, 41) - 0.5))
    chip = E * c.ss(0.70, 0.76, c.fbm((520, 520, 380), 3, 42) * 0.75 + np.clip(c.edge, 0, 1) * 0.25 + 0.05 * c.fbm(60, 2, 43)); S.col[:] = c.mix(S.col, np.array([0.135, 0.130, 0.120], np.float32), chip * 0.8); core = E * c.ss(0.765, 0.80, c.fbm((520, 520, 380), 3, 42) * 0.75 + np.clip(c.edge, 0, 1) * 0.25 + 0.05 * c.fbm(60, 2, 43)); S.col[:] = c.mix(S.col, np.array([0.36, 0.36, 0.37], np.float32), core); S.metal += (1 - S.metal) * core; S.hgt -= chip * 0.05 * mm; S.rough += chip * 0.12 - core * 0.2
    # the grip, stippled all over between two plain borders; the moulding's grain and its seam
    G = c.piece('grip'); a = 0.28; gy = y * math.cos(a) - z * math.sin(a); k = G * c.ss(0.0, 0.0012, np.minimum(0.0120 - gy, gy + 0.0620)); st = c.ss(0.50, 0.68, c.noise(2300, 45)); S.hgt += k * (st * 0.15 - 0.08) * mm; S.col *= (1 - k * (1 - st) * 0.25)[:, None]; S.rough += G * 0.08
    PL = c.piece('handguard', 'housing', 'guard', 'butt', 'handle', 'endcap'); S.hgt += PL * (c.noise(2100, 44) - 0.5) * 0.035 * mm; common.seam(c, S, c.piece('grip', 'handguard', 'guard'), np.abs(x), (np.abs(nh[:, 0]) < 0.5))
    palm = np.clip(near((0.014, -0.01, 0.006), 0.05) + near((-0.014, -0.01, 0.0), 0.05), 0, 1) * (0.5 + 0.5 * c.fbm(170, 3, 16)); S.col *= (1 - G * palm * 0.3)[:, None]; S.rough -= G * palm * 0.16; hg = c.piece('handguard') * c.ss(0.0165, 0.0200, np.abs(x)) * (0.3 + 0.7 * c.fbm(120, 3, 46)); S.rough -= hg * 0.16
    # steel on steel: lines along the stock's bars, along the cocking tube under the handle, down the magazine
    K = c.piece('bars'); ln = c.ss(0.50, 0.85, c.noise((1500, 1500, 9), 14)); S.col *= (1 - K * 0.35 * (1 - ln))[:, None]; S.rough += K * (0.10 - 0.16 * ln); T = c.piece('cocktube') * c.ss(0.0040, 0.0027, np.abs(y - YT)) * (x < 0) * (z < -0.195) * (z > -0.28) * c.ss(0.25, 0.7, c.noise((900, 900, 20), 15)); S.col[:] = c.mix(S.col, np.array([0.30, 0.30, 0.31], np.float32), T * 0.5)
    M = c.piece('mag'); rub = M * c.noise((1400, 12, 1400), 9) ** 3 * (0.12 + 0.88 * c.ss(-0.02, 0.01, y)); S.col += (rub * 0.09)[:, None]; S.rough -= rub * 0.12
    sc = c.piece('butt', 'buttpad', 'magfoot') * c.ss(0.5, 0.9, c.fbm((700, 1100, 700), 3, 15)) * (0.25 + 0.75 * c.ss(0.03, 0.01, y)); S.col += (sc * 0.05)[:, None]; S.rough += sc * 0.1
    for who, q in (('selector', 0.22), ('paddle', 0.15), ('stockcatch', 0.15), ('mountlever', 0.3), ('claws', 0.10), ('nose', 0.12), ('hood', 0.14), ('guides', 0.0), ('rail', 0.06), ('magfoot', 0.25), ('trigger', 0.08), ('loop', 0.2), ('lugs', 0.3)): common.polish(c, S, c.piece(who) * q)
    R = c.piece('receiver'); common.polish(c, S, R * near((0.0168, 0.066, -0.072), 0.032) * 0.35); common.polish(c, S, c.piece('well') * c.ss(0.0085, 0.004, y) * 0.5)
    wipe = E * (np.abs(nh[:, 0]) > 0.5) * c.ss(0.48, 0.80, c.fbm((300, 160, 40), 4, 37)); S.col += (wipe * 0.014)[:, None] * np.array([1.05, 1.0, 0.90], np.float32); S.rough += wipe * 0.10
    LP = c.piece('loop'); S.col *= (1 - LP * (0.45 + 0.30 * c.fbm(420, 3, 35)))[:, None]; S.rough += LP * (0.20 + 0.14 * c.noise(300, 36))
    # soot: the muzzle, the bracket behind it, the port and the sheet behind it, the bolt
    so = c.piece('barrel', 'lugs') * c.ss(-0.300, -0.336, z) * (0.35 + 0.55 * c.fbm((300, 300, 60), 3, 33)) + c.piece('barrel') * (np.hypot(x, y - YB) < 0.0058) * 0.9 + c.piece('nose', 'hood') * c.ss(-0.298, -0.311, z) * 0.35 * c.noise(300, 4); d = np.sqrt(np.maximum(0, np.abs(y - 0.066) - 0.008) ** 2 + np.maximum(0, np.abs(z + 0.070) - 0.021) ** 2); so += R * (x > 0.006) * c.ss(0.018, 0.001, d) * 0.55 * c.ss(0.25, 0.75, c.fbm((240, 240, 90), 3, 6) + 0.2) + c.piece('bolt') * (0.2 + 0.4 * c.ss(-0.075, -0.10, z)) * c.noise(420, 8); common.soot(c, S, np.clip(so, 0, 1))
    for m in MARKS: common.mark(c, S, m)
    F = c.piece('magfoot'); k = F * c.ss(0.0, 0.0006, 0.0030 - np.abs(z + 0.1330)) * (np.abs(nh[:, 0]) > 0.5) * c.ss(0.30, 0.5, c.fbm(520, 2, 11)); S.col[:] = c.mix(S.col, c.lin(0xe0a21a), k * 0.9); S.metal *= 1 - k      # (a stripe of yellow paint, its owner's)
    common.finish(c, S)
