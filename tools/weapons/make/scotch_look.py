# THE GRENADE LAUNCHER'S SURFACE: what each piece is made of, what's written on it, where it's been held, knocked and fired (paint.py has the tools)
import numpy as np, math
import common, launch_look as L
SEED = 404; mm = 1e-3; YB, CY, RC = 0.075, 0.041, 0.034
PIECES = common.pieces_of('scotch')
TABLE = {
    'od': ('paint', 0x3f3f2c), 'anod': ('phosphate', 0x26272a), 'phos': ('phosphate', 0x333436), 'park': ('blued', 0x2c2d31), 'optic': ('satin', 0x1d1e20), 'poly': ('moulded', 0x222325), 'poly2': ('moulded', 0x2b2c2d), 'rubber': ('rubber', 0x1b1b1c),
    'tin': ('steel', 0x8b8c8a), 'bolt': ('steel', 0x8e9094), 'bare': ('steel', 0x7e8084), 'bright': ('steel', 0x85878b), 'alu': ('steel', 0xa7a8a8), 'brass': ('brass', 0xa08a5a), 'nose': ('paint', 0x34391f), 'glassF': ('coated', 0x2a2038), 'glassB': ('coated', 0x16302f) }
# what moves on its own, and the point it turns about (the same as scotch.py's; on: what it's carried by)
MID = (0, CY, -0.1500)
BONES = { 'body': {}, 'mag': {}, 'act': dict(at=(-0.0140, -0.0120, -0.1500)), 'drum': dict(at=MID, on='act'), **{f'{k}{i}': dict(at=MID, on='drum') for i in range(4) for k in ('shell', 'nose')},
    'trigger': dict(at=(0, 0.0392, -0.0472)), 'thumb': {}, 'safety': dict(at=(-0.0232, 0.0500, 0.0180)), 'turret_top': dict(at=(0, 0.1796, -0.028)), 'turret_side': dict(at=(0.0176, 0.162, -0.028)), 'dimmer': dict(at=(-0.0148, 0.1636, -0.028)), 'loop': dict(at=(-0.0222, 0.0605, 0.0718)), 'stock': {}, 'stocklever': dict(at=(0, 0.0505, 0.1604), on='stock') }
W = 0xd6cfae; Y = 0xd8b23a
MARKS = [      # (monstor_look.py says what each word means)
    dict(on=['dataplate'], face='L', at=(-0.0256, 0.0915, -0.0440), h=3.8, text='CANVEY ARMS CO.', cut=0.05, ink=1.0, col=0x0c0d0e, font='b'), dict(on=['dataplate'], face='L', at=(-0.0256, 0.0847, -0.0440), h=3.3, text='OYSTERFLEET', cut=0.05, ink=1.0, col=0x0c0d0e, font='b'), dict(on=['dataplate'], face='L', at=(-0.0256, 0.0785, -0.0440), h=3.3, text='FOUR SHOT 40', cut=0.05, ink=1.0, col=0x0c0d0e, font='b'),
    dict(on=['receiver'], face='R', at=(0.0250, 0.0900, -0.0400), h=4.2, text='STAND WELL BACK', cut=0.0, ink=0.9, col=Y, font='b'), dict(on=['receiver'], face='R', at=(0.0250, 0.0815, -0.0400), h=2.6, text='NO, FURTHER THAN THAT', cut=0.0, ink=0.85, col=Y),
    dict(on=['housing'], face='L', at=(-0.0235, 0.0503, 0.0300), h=2.6, text='S', cut=0.10, ink=0.95, col=0xe9e6dc, font='b'), dict(on=['housing'], face='L', at=(-0.0235, 0.0503, 0.0060), h=2.6, text='F', cut=0.10, ink=0.95, col=0xd23a22, font='b'), dict(on=['housing'], face='L', at=(-0.0235, 0.0490, -0.0560), h=2.4, text='OPEN', cut=0.10, ink=0.8, col=0xe9e6dc),
    dict(on=['handguard'], face='L', at=(-0.0334, 0.0795, -0.3200), h=4.0, text='CA-40', cut=0.0, ink=0.85, col=W, font='b'), dict(on=['handguard'], face='R', at=(0.0334, 0.0795, -0.3200), h=4.0, text='CA-40', cut=0.0, ink=0.85, col=W, font='b'),
    dict(on=['dottube'], face='R', at=(0.0158, 0.1570, -0.0520), h=1.6, text='DOT 2', cut=0.0, ink=0.8), dict(on=['dottube'], face='L', at=(-0.0158, 0.1620, -0.0530), h=1.5, text='CA', cut=0.0, ink=0.8),
    dict(on=['stock'], face='L', at=(-0.0166, 0.0265, 0.2034), h=2.6, text='CA-S4', cut=-0.30, ink=0.0, turn=-50), dict(on=['stock'], face='R', at=(0.0166, 0.0265, 0.2034), h=2.6, text='CA-S4', cut=-0.30, ink=0.0, turn=50),
]
def heads(c):      # what's stamped round each round's head, and the numbers on the drum
    out = [dict(on=[f'shell{i}'], face='K', at=(math.cos(a) * RC, CY + math.sin(a) * RC + 0.0120, -0.0976), h=2.4, text='40 CANVEY', cut=0.10, ink=0.5, col=0x202022) for i, a in enumerate(math.pi / 2 * (j + 1) for j in range(4))]
    return out + [dict(on=['drum'], face='T', n=(math.cos(a), math.sin(a), 0), at=(math.cos(a) * 0.0605, CY + math.sin(a) * 0.0605, -0.1180), h=4.2, text=str(i + 1), cut=0.10, ink=0.75, col=W, font='b') for i, a in enumerate(math.pi / 2 * (j + 1) for j in range(4))]

def paint(c, S):
    p, nh = c.p, c.nh; x, y, z = p.T; near = lambda a, r: L.near(c, a, r); edge = c.edge
    SH = c.piece('shell0', 'shell1', 'shell2', 'shell3'); hd = (SH | c.piece('mshell')) & (nh[:, 2] > 0.3); c.shade[hd] = np.maximum(c.shade[hd], 0.8); c.crev[hd] = np.minimum(c.crev[hd], 0.3)
    sh_ = SH | c.piece('nose0', 'nose1', 'nose2', 'nose3'); c.shade[sh_] = np.maximum(c.shade[sh_], 0.72); c.crev[sh_] = np.minimum(c.crev[sh_], 0.35)      # (they come out of the drum: not drawn in its dark)
    OD = c.piece('receiver', 'backplate', 'strap', 'frontplate', 'handguard'); e0 = edge.copy(); edge *= 1 - OD * 0.80; edge *= 1 - c.piece('drum') * (0.10 + 0.45 * c.ss(0.66, 0.34, c.fbm((90, 90, 60), 3, 31))); edge *= 1 - c.piece('dottube', 'mount', 'turret_top', 'turret_side', 'dimmer', 'rail', 'nut', 'collar', 'arm', 'foot', 'barrel', 'snut') * (0.25 + 0.5 * c.ss(0.66, 0.34, c.fbm((170, 170, 170), 2, 33)))
    c.brushed = 0.35; common.base(c, S, TABLE); edge[OD] = e0[OD]
    # the olive paint, chipped; hands on the guard, on the block by the safety, under the strap
    L.lacquer(c, S, OD); L.grime(c, S, OD, near((-0.02, 0.06, 0.02), 0.06) + near((0.02, 0.06, 0.02), 0.06) + c.piece('handguard') * c.ss(0.066, 0.045, y) + c.piece('backplate') * 0.3)
    G = L.stipple(c, S); L.handle(c, S, 'vgrip', -0.3203); common.seam(c, S, G | c.piece('stock', 'stocklever', 'housing', 'vcap'), np.abs(x), np.abs(nh[:, 0]) < 0.5)
    PL = c.piece('housing', 'grip', 'stock', 'stocklever', 'vcap', 'gripcap'); S.hgt += PL * (c.noise(1700, 44) - 0.5) * 0.06 * mm; S.rough -= PL * c.ss(0.55, 0.8, c.fbm(90, 3, 45)) * 0.12
    # the drum: hard black, a grey line worn right round it where the pawl rides, spotted bright by the next one in; smoked brown at its mouths
    D = c.piece('drum'); r = np.hypot(x, y - CY); dr = D * (r > 0.0585) * c.ss(0.0014, 0.0005, np.abs(z + 0.1150)) * c.ss(0.30, 0.75, c.fbm((90, 90, 700), 3, 12)); S.col[:] = c.mix(S.col, np.array([0.24, 0.24, 0.25], np.float32), dr * 0.8); S.metal += (1 - S.metal) * dr * 0.8; S.rough -= dr * 0.12
    hz = c.fbm((70, 70, 42), 4, 40); S.rough += D * (0.10 + (hz - 0.5) * 0.30); S.col *= (1 + D * (hz - 0.45) * 0.7)[:, None]; ln = D * c.ss(0.70, 0.86, c.noise((1500, 1500, 12), 41)); S.col += (ln * 0.02)[:, None]
    ins = D * (np.min([np.hypot(x - math.cos(a) * RC, y - CY - math.sin(a) * RC) for a in (0, math.pi / 2, math.pi, -math.pi / 2)], 0) < 0.0207); S.col[:] = c.mix(S.col, np.array([0.09, 0.088, 0.085], np.float32), ins * 0.8); S.metal += (0.8 - S.metal) * ins * 0.8
    # the rounds: spun aluminium with a dull skin, a yellow-brown nose with a bright band
    A = SH | c.piece('mshell'); S.rough += A * (0.10 + 0.16 * (c.fbm((200, 200, 120), 3, 42) - 0.5)); S.col *= (1 - A * (0.18 + 0.25 * c.fbm((160, 160, 90), 3, 43)))[:, None]
    for i, (cx, cy, zb) in enumerate([(math.cos(a) * RC, CY + math.sin(a) * RC, -0.0976) for a in (math.pi / 2, math.pi, -math.pi / 2, 0)] + [(math.cos(math.pi / 2 + 1.75) * RC, math.sin(math.pi / 2 + 1.75) * RC, 0)]):
        N = c.piece(f'nose{i}' if i < 4 else 'mnose'); d = zb - z; S.col[:] = c.mix(S.col, c.lin(0x8a5a30), N * c.ss(0.0496, 0.0500, d) * c.ss(0.0552, 0.0547, d)); S.metal += N * c.ss(0.0496, 0.0500, d) * c.ss(0.0552, 0.0547, d) * 0.9; S.col[:] = c.mix(S.col, c.lin(0xc99a1e), N * c.ss(0.0590, 0.0593, d) * c.ss(0.0632, 0.0629, d) * 0.9); S.rough -= N * 0.05
    L.tinplate(c, S, c.piece('dataplate'))
    # what's been rubbed bright
    for who, k in (('thumb', 0.45), ('safety', 0.45), ('guard', 0.22), ('hingepin', 0.3), ('arm', 0.16), ('nut', 0.16), ('collar', 0.12), ('rail', 0.07), ('hubcap', 0.2), ('mountlever', 0.3), ('loop', 0.2), ('foot', 0.14), ('drum', 0.10), ('stocklever', 0.1)): common.polish(c, S, c.piece(who) * k)
    K = c.piece('stocktube'); ln = c.ss(0.62, 0.86, c.noise((1500, 1500, 9), 14)) * c.ss(0.08, 0.11, z); S.col += (K * ln * 0.10)[:, None]; S.rough -= K * ln * 0.10; S.worn = np.maximum(S.worn, K * ln * 0.45)
    B = c.piece('stock', 'pad'); sc = B * c.ss(0.5, 0.9, c.fbm((500, 1500, 900), 3, 15)) * (c.ss(0.22, 0.25, z) * 0.6 + c.ss(0.005, -0.025, y) * 0.6 + c.ss(0.0195, 0.0212, np.abs(x)) * 0.8); S.col += (sc * 0.045)[:, None]; S.rough += sc * 0.12
    BP = c.piece('backplate') * (z < -0.0930); q = np.hypot(x, y - YB); rb_ = BP * c.ss(0.0016, 0.0004, np.abs(np.hypot(x, y - CY) - 0.0515)) * c.ss(0.3, 0.6, c.fbm((90, 90, 90), 3, 75)); S.col[:] = c.mix(S.col, np.array([0.20, 0.20, 0.21], np.float32), rb_ * 0.8); S.metal += (1 - S.metal) * rb_ * 0.7; common.soot(c, S, BP * c.ss(0.040, 0.012, q) * (0.35 + 0.5 * c.fbm((120, 120, 120), 3, 76)))
    # the barrel: six shallow grooves twisting up inside it, straw and blue heat near the end
    BR = c.piece('barrel'); rb = np.hypot(x, y - YB); an = np.arctan2(y - YB, x) / math.tau * 6 + z * 5.0; gv = BR * (rb < 0.0212) * c.ss(0.16, 0.22, np.abs(an - np.round(an))); S.hgt -= gv * 0.35 * mm; S.col *= (1 - gv * 0.35)[:, None]; S.rough += BR * (c.noise((90, 90, 1500), 34) - 0.5) * 0.16
    ht = BR * (rb > 0.022) * near((0, 0.075, -0.46), 0.055) * (0.4 + 0.6 * c.noise(140, 17)); S.col[:] = c.mix(S.col, S.col * np.array([1.45, 1.08, 0.82], np.float32), ht * 0.8)
    # soot: fat rounds make a lot of it: the muzzle, the drum's face and the plate it blows against, a fan back along the guard's nose
    fr = (D | c.piece('arm', 'hub')) * c.ss(-0.188, -0.1985, z) * (0.20 + 0.65 * c.ss(0.028, 0.019, np.hypot(x, y - YB)) + 0.30 * c.fbm((220, 220, 100), 3, 33)); so = BR * (c.ss(-0.445, -0.481, z) * (0.20 + 0.55 * c.fbm((200, 200, 60), 3, 3)) + (rb < 0.0225) * 0.55) + fr + c.piece('frontplate', 'strap') * c.ss(0.034, 0.012, np.hypot(np.maximum(0, rb - 0.024), (z + 0.204) * 1.6)) * 0.55 * c.fbm((240, 240, 120), 3, 6) + c.piece('collar', 'handguard') * c.ss(-0.380, -0.404, z) * 0.35 * c.fbm((170, 170, 70), 3, 7) + ins * 0.25; common.soot(c, S, np.clip(so, 0, 1))
    L.mud(c, S, OD | c.piece('vgrip', 'vcap', 'foot', 'stock', 'pad'), c.ss(0.2, -0.5, nh[:, 1]) * 0.8 + c.ss(0.04, 0.0, y) * 0.35)
    for m in MARKS + (heads(c) if c.TIER == 0 else []): common.mark(c, S, m)
    common.finish(c, S)
