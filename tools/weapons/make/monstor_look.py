# THE ASSAULT RIFLE'S SURFACE: what each piece is made of, what's written on it, where it's been held, knocked and fired (paint.py has the tools)
import numpy as np, math
import common
SEED = 271; mm = 1e-3
# (the pieces' names and what they're made of, in monstor.py's order)
PIECES = common.pieces_of('monstor')
TABLE = {
    'anod': ('anodised', 0x26272b), 'anod2': ('anodised', 0x43433e), 'optic': ('satin', 0x1d1e20), 'phos': ('phosphate', 0x37383a), 'park': ('phosphate', 0x414345), 'poly': ('moulded', 0x4d4c38), 'poly2': ('moulded', 0x26272a), 'polyM': ('moulded', 0x1e1f22), 'rubber': ('rubber', 0x1b1b1c),
    'bolt': ('steel', 0x8e9094), 'bare': ('steel', 0x7e8084), 'bright': ('steel', 0x95979b), 'brass': ('brass', 0xc39a4b), 'copper': ('copper', 0xb9724a), 'glassF': ('coated', 0x2a2038), 'glassB': ('coated', 0x16302f) }
# what moves on its own, and the point it turns about (the same as monstor.py's; on: what it's carried by)
BONES = { 'body': {}, 'act': {}, 'latch': dict(at=(-0.0160, 0.0885, 0.0860), on='act'), 'bolt': {}, 'cover': dict(at=(0.0184, 0.0612, -0.0843)), 'assist': dict(at=(0.0176, 0.0765, 0.0489)), 'trigger': dict(at=(0, 0.0392, -0.0472)), 'selector': dict(at=(0, 0.0432, 0.0045)),
    'magbutton': dict(at=(0.0152, 0.0395, -0.0790)), 'boltcatch': dict(at=(-0.0146, 0.0390, -0.0755)), 'turret_top': dict(at=(0, 0.1556, -0.028)), 'turret_side': dict(at=(0.0176, 0.138, -0.028)), 'dimmer': dict(at=(-0.0148, 0.1396, -0.028)), 'loop': dict(at=(-0.0222, 0.0555, 0.0936)), 'stock': {}, 'stocklever': dict(at=(0, 0.0455, 0.1900), on='stock') }
MARKS = [      # (L: on its left, letters reading towards the back; at: its middle, metres; h: how tall a capital is, mm; cut: how deep, mm; ink: filled with paint)
    dict(on=['lower'], face='L', at=(-0.0142, 0.0352, -0.1235), h=2.6, text='CANVEY ARMS CO.', cut=0.14, ink=0.25),
    dict(on=['lower'], face='L', at=(-0.0142, 0.0305, -0.1235), h=1.9, text='OYSTERFLEET  ESSEX', cut=0.11, ink=0.2),
    dict(on=['lower'], face='L', at=(-0.0142, 0.0247, -0.1220), h=2.0, text='CA-27   CAL 5.56', cut=0.12, ink=0.2),
    dict(on=['lower'], face='L', at=(-0.0142, 0.0200, -0.1220), h=2.0, text='No 004 271', cut=0.12, ink=0.2, font='m'),
    dict(on=['lower'], face='L', at=(-0.0131, 0.0362, -0.0105), h=2.5, text='SAFE', cut=0.12, ink=0.95),
    dict(on=['lower'], face='L', at=(-0.0131, 0.0348, 0.0006), h=2.2, text='1', cut=0.12, ink=0.95, font='b'), dict(on=['lower'], face='L', at=(-0.0131, 0.0348, 0.0084), h=2.2, text='3', cut=0.12, ink=0.95, font='b'),
    dict(on=['lower'], face='L', at=(-0.0131, 0.0362, 0.0190), h=2.5, text='AUTO', cut=0.12, ink=0.95, col=0xc22a1c),
    dict(on=['lower'], face='R', at=(0.0142, 0.0270, -0.1230), h=2.2, text='CHIPS FIRST', cut=0.12, ink=0.2),
    dict(on=['cover'], face='R', n=(0.868, -0.497, 0), at=(0.0262, 0.0476, -0.0745), h=2.0, text='SHUT THAT DOOR', cut=0.06, ink=0.5),
    dict(on=['mag'], face='L', at=(-0.0121, 0.0000, -0.1210), h=4.2, text='30', cut=-0.30, ink=0.0, font='b', turn=-4), dict(on=['mag'], face='R', at=(0.0121, 0.0000, -0.1210), h=4.2, text='30', cut=-0.30, ink=0.0, font='b', turn=4),
    dict(on=['mag'], face='L', at=(-0.0121, -0.0072, -0.1215), h=1.7, text='CANVEY 5.56', cut=-0.25, ink=0.0, turn=-5), dict(on=['mag'], face='R', at=(0.0121, -0.0072, -0.1215), h=1.7, text='CANVEY 5.56', cut=-0.25, ink=0.0, turn=5),
    dict(on=['stock'], face='L', at=(-0.0166, 0.0215, 0.2330), h=2.6, text='CA-S4', cut=-0.30, ink=0.0, turn=-50), dict(on=['stock'], face='R', at=(0.0166, 0.0215, 0.2330), h=2.6, text='CA-S4', cut=-0.30, ink=0.0, turn=50),
    dict(on=['handguard'], face='L', at=(-0.0221, 0.0735, -0.4225), h=2.0, text='CANVEY', cut=0.10, ink=0.55), dict(on=['handguard'], face='R', at=(0.0221, 0.0735, -0.4225), h=2.0, text='CANVEY', cut=0.10, ink=0.55),
    dict(on=['barrel'], face='L', at=(-0.0092, 0.0715, -0.4620), h=1.5, text='5.56  1-7', cut=0.07, ink=0.0),
    dict(on=['dottube'], face='R', at=(0.0158, 0.1330, -0.0520), h=1.6, text='DOT 2', cut=0.0, ink=0.8), dict(on=['dottube'], face='L', at=(-0.0158, 0.1380, -0.0530), h=1.5, text='CA', cut=0.0, ink=0.8),
] + [dict(on=['rail_guard', 'rail_upper'], face='T', at=(0, 0.098, 0), h=0, skip=1)] * 0
def rails(c):      # the numbers on the rail: one on every other tooth
    out = []
    for name, z0, z1, n0 in (('rail_upper', 0.085, -0.163, 1), ('rail_guard', -0.1645, -0.44, 26)):
        n = round((z0 - z1) / 0.01); p = (z0 - z1) / n
        for i in range(0, n, 2): out.append(dict(on=[name], face='T', at=(0, 0.098, z1 + (n - 1 - i + 0.5) * p), h=2.5, text=f'T{n0 + i}', cut=0.0, ink=0.75))
    return out

def wear(c, S, TABLE=TABLE, DZ=0.0, DG=0.0):      # (everything the BATTLE RIFLE's has too: DZ, DG: how much further out its muzzle and its handguard's front are)
    p, nh, edge, crev, shade = c.p, c.nh, c.edge, c.crev, c.shade; x, y, z = p.T
    edge *= 1 - c.piece('handguard') * (0.16 + 0.55 * c.ss(0.62, 0.35, c.fbm((60, 60, 34), 3, 31))); CV = c.piece('cover'); edge *= 1 - CV * (1 - c.ss(0.0016, 0.0003, np.minimum(0.0215 - np.hypot(x - 0.0184, y - 0.0612), np.minimum(-0.0540 - z, z + 0.1145)))); common.base(c, S, TABLE)      # (the port's cover is thinner than an edge is wide: worn only round its rim) (the slots' edges: gone where a hand or a wall's had them, still dark elsewhere)
    near = lambda a, r: c.ss(r, r * 0.25, np.linalg.norm(p - np.array(a, np.float32), axis=1))      # (1 at a place, gone r metres away)
    hold = c.noise(90, 5)
    # checkered sides and back to the grip: little pyramids, a plain border round them, worn soft where a palm's been
    a = 0.44; gy, gz = y * math.cos(a) - z * math.sin(a), z * math.cos(a) + y * math.sin(a); G = c.piece('grip'); ang = np.arctan2(x * 1.35, gz - 0.001); inside = c.ss(0.0, 0.0012, np.minimum(np.minimum(0.012 - gy, gy + 0.060), 0.0102 - np.abs(np.abs(gz - 0.0015) * 0 + 0)) ) * c.ss(0.006, 0.0072, np.abs(x)) * c.ss(-0.0125, -0.0113, gz)
    back = c.ss(0.0, 0.0012, np.minimum(0.016 - gy, gy + 0.060)) * c.ss(0.0155, 0.0165, gz); front = c.ss(0.0, 0.0012, np.minimum(0.004 - gy, gy + 0.058)) * c.ss(-0.0142, -0.0150, gz)
    f = 1 / (1.5 * mm); tri = lambda v: 1 - 2 * np.abs(v - np.floor(v) - 0.5); q = np.where(np.abs(nh[:, 0]) > 0.62, gz, x * 1.0); pyr = np.minimum(tri((gy + q) * f * 0.72), tri((gy - q) * f * 0.72)); ck = G * np.clip(inside * (np.abs(nh[:, 0]) > 0.45) + back, 0, 1); palm = near((0.012, -0.005, 0.012), 0.05) * 0.5 + near((-0.012, -0.01, 0.0), 0.05) * 0.5
    S.hgt += ck * (pyr * 0.42 - 0.30) * mm * (1 - 0.35 * palm); S.col *= (1 - ck * (1 - pyr) * 0.28)[:, None]; rib = G * front * (0.5 + 0.5 * np.cos(gy / (2.6 * mm) * 2 * math.pi)); S.hgt += rib * 0.35 * mm; S.rough += G * 0.10 - palm * ck * 0.06
    common.seam(c, S, G | c.piece('stock', 'stocklever'), np.abs(x), (np.abs(nh[:, 0]) < 0.5)); common.seam(c, S, c.piece('mag'), np.abs(x), (np.abs(nh[:, 0]) < 0.5))
    # the magazine has been in and out of the well: long rubs down its sides, its top polished
    M = c.piece('mag'); S.rough -= M * c.ss(0.004, 0.03, y) * 0.16; rub = M * c.ss(-0.01, 0.01, y) * c.noise((1400, 14, 1400), 9) ** 3; S.col += (rub * 0.10)[:, None]; S.rough -= rub * 0.12
    # the stock's tube: pale lines along it from the stock sliding in and out; the side and heel of the stock, scuffed from being put down; the grip, darker where it's held
    K = c.piece('stocktube'); ln = c.ss(0.62, 0.86, c.noise((1500, 1500, 9), 14)) * c.ss(0.10, 0.13, z); S.col += (K * ln * 0.10)[:, None]; S.rough -= K * ln * 0.10; S.worn = np.maximum(S.worn, K * ln * 0.45)
    B = c.piece('stock', 'pad', 'magfoot'); sc = B * c.ss(0.5, 0.9, c.fbm((500, 1500, 900), 3, 15)) * (c.ss(0.25, 0.28, z) * 0.6 + c.ss(0.0, -0.03, y) * 0.6 + c.ss(0.0195, 0.0212, np.abs(x)) * 0.8); S.col += (sc * 0.045)[:, None]; S.rough += sc * 0.12
    gr = G * np.clip(palm * 1.4, 0, 1) * (0.5 + 0.5 * c.fbm(190, 3, 16)); S.col *= (1 - gr * 0.38)[:, None]; S.rough -= gr * 0.04
    # what's been rubbed bright: the selector's end, the catches, the trigger's face, the edges of the port, the T of the handle, the mag well's mouth
    for who, k in (('selector', 0.55), ('magbutton', 0.5), ('boltcatch', 0.5), ('latch', 0.45), ('charging', 0.4), ('mountlever', 0.35), ('assist', 0.35), ('rail_upper', 0.06), ('rail_guard', 0.08), ('handguard', 0.05), ('hider', 0.10), ('loop', 0.2)): common.polish(c, S, c.piece(who) * k)
    common.polish(c, S, c.piece('lower') * (near((0, -0.002, -0.12), 0.055) * c.ss(0.006, 0.0, y)) * 0.55); common.polish(c, S, c.piece('upper') * near((0.017, 0.064, -0.084), 0.032) * 0.5); common.polish(c, S, c.piece('guard') * near((0, 0.006, -0.05), 0.03) * 0.15)
    # the cover, swung open against the side of it for years, leaves its mark
    T = c.piece('trigger'); S.rough -= T * 0.1
    # the barrel's own grey: turned, a little streaky round it, oil gone brown in the steps; the sling loop's wire dulled by the strap; the flat sides of the body wiped and handled
    BR = c.piece('barrel', 'gasblock', 'gastube'); S.col *= (1 - BR * (0.16 + 0.20 * c.fbm((120, 120, 700), 3, 32)))[:, None]; S.rough += BR * (c.noise((90, 90, 1500), 34) - 0.5) * 0.16
    LP = c.piece('loop'); S.col *= (1 - LP * (0.30 + 0.30 * c.fbm(420, 3, 35)))[:, None]; S.rough += LP * (0.10 + 0.14 * c.noise(300, 36))
    BD = c.piece('upper', 'lower', 'handguard') * (np.abs(nh[:, 0]) > 0.6); wipe = BD * c.ss(0.48, 0.80, c.fbm((300, 120, 34), 4, 37)); S.col += (wipe * 0.016)[:, None] * np.array([1.05, 1.0, 0.90], np.float32); S.rough += wipe * 0.10 - BD * c.ss(0.55, 0.85, c.fbm((60, 60, 26), 3, 38)) * 0.09
    # soot: at the muzzle, its slots, round the port and down behind it; heat on the barrel near the gas block
    H = c.piece('hider', 'crown'); soot = H * (0.62 + 0.38 * c.ss(-0.515, -0.545, z + DZ)) * (0.72 + 0.5 * c.fbm((260, 260, 60), 3, 3)) + c.piece('barrel', 'washer') * c.ss(-0.455, -0.507, z + DZ) * (0.35 + 0.5 * c.fbm((300, 300, 45), 3, 33)); soot += c.piece('handguard', 'rail_guard') * c.ss(-0.425, -0.445, z + DG) * 0.35 * c.noise(200, 4)
    d = np.sqrt((y - 0.073) ** 2 + np.maximum(0, np.abs(z + 0.070) - 0.022) ** 2); port = c.ss(0.022, 0.004, d) * (x > 0.008) * c.ss(0.25, 0.75, c.fbm((240, 240, 90), 3, 6) + 0.25); soot += port * c.piece('upper', 'lower', 'cover') * 0.55; soot += c.piece('bolt') * (0.25 + 0.5 * c.ss(-0.088, -0.118, z)) * c.noise(420, 8); soot += c.piece('chamber') * 0.6
    # the barrel's been hot: straw, then a blue bloom, behind the gas block and again at the end
    ht = c.piece('barrel') * (near((0, 0.07, -0.455 - DZ), 0.05) * 0.8 + near((0, 0.07, -0.505 - DZ), 0.03)) * (0.5 + 0.5 * c.noise(160, 17)); S.col[:] = c.mix(S.col, S.col * np.array([1.35, 1.02, 0.82], np.float32), ht * 0.8)
    soot += c.piece('gasblock') * 0.4; common.soot(c, S, np.clip(soot, 0, 1))
def paint(c, S):
    wear(c, S); nh = c.nh; x, y, z = c.p.T
    # the numbers and words
    for m in MARKS + (rails(c) if c.TIER == 0 else []): common.mark(c, S, m)
    # a witness of paint on the mount's bolts, and a stripe on the magazine's foot so its owner knows whose it is
    F = c.piece('magfoot'); k = F * c.ss(0.0, 0.0006, 0.0035 - np.abs(z + 0.1585 - 0.0)) * (np.abs(nh[:, 0]) > 0.5) * c.ss(0.32, 0.5, c.fbm(520, 2, 11)); S.col[:] = c.mix(S.col, c.lin(0x5f9a2e), k * 0.85); S.rough += k * 0.05
    common.finish(c, S)
