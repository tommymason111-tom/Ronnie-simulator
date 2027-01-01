# THE MINIGUN'S SURFACE: what each piece is made of, what's written on it, where it's been held, knocked and fired (paint.py has the tools)
import numpy as np, math
import common
SEED = 762; mm = 1e-3; YA = 0.095
PIECES = common.pieces_of('gravy')
TABLE = {
    'grey': ('paint', 0x3c4145), 'park': ('phosphate', 0x303236), 'phos': ('phosphate', 0x2a2b2d), 'alu': ('anodised', 0x3a3c40), 'anod': ('anodised', 0x242528), 'blued': ('blued', 0x26272b), 'bare': ('steel', 0x7f8185), 'bright': ('steel', 0x85878b), 'olive': ('paint', 0x33361f), 'poly': ('moulded', 0x202123), 'rubber': ('rubber', 0x1a1a1b),
    'cable': ('rubber', 0x1d1d1e), 'glow': ('paint', 0x4fd23a), 'dark': ('paint', 0x0c130b), 'optic': ('satin', 0x1c1d20), 'brass': ('brass', 0xbf9549), 'copper': ('copper', 0xb56f46), 'glassF': ('coated', 0x2a2038), 'glassB': ('coated', 0x16302f) }
# what moves on its own, and the point it turns about (the same as gravy.py's)
BONES = { 'body': {}, 'mag': {}, 'spin': dict(at=(0, YA, 0)), 'fan': dict(at=(0.0760, 0.1050, 0.037)), 'trigger': dict(at=(0, 0.0392, -0.0472)), 'sprocket': dict(at=(-0.0330, 0.1060, -0.0350)), 'cover': dict(at=(-0.0580, 0.1400, -0.035)) }
MARKS = [
    dict(on=['tin'], face='L', at=(-0.1570, 0.0560, -0.0300), h=11.0, text='SUNDAY DINNER', cut=0.0, ink=0.95, col=0xd8b13a, font='b'), dict(on=['tin'], face='L', at=(-0.1570, 0.0385, -0.0300), h=6.4, text='100 CARTRIDGES  7.62', cut=0.0, ink=0.95, col=0xd8b13a, font='b'), dict(on=['tin'], face='L', at=(-0.1570, 0.0240, -0.0300), h=5.0, text='LINKED   LOT CA 001', cut=0.0, ink=0.95, col=0xd8b13a, font='b'),
    dict(on=['plates'], face='L', at=(-0.0560, 0.1385, 0.0700), h=4.4, text='CANVEY ARMS CO.', cut=0.14, ink=0.5), dict(on=['plates'], face='L', at=(-0.0560, 0.1310, 0.0700), h=2.8, text='CA-6B   No 6 0001', cut=0.12, ink=0.5, font='b'),
    dict(on=['plates'], face='R', at=(0.0560, 0.0455, -0.0300), h=3.4, text='KEEP HAIR AND SLEEVES CLEAR', cut=0.0, ink=0.95, col=0xd8b13a, font='b'), dict(on=['battery'], face='L', at=(-0.0430, 0.1270, 0.1560), h=3.4, text='24 V', cut=0.0, ink=0.9, font='b'), dict(on=['battery'], face='R', at=(0.0430, 0.1270, 0.1560), h=3.4, text='24 V', cut=0.0, ink=0.9, font='b'),
    dict(on=['dottube'], face='L', at=(-0.0156, 0.1975, 0.0100), h=2.4, text='CANVEY', cut=0.0, ink=0.6), dict(on=['nose'], face='L', at=(-0.0520, 0.0950, -0.1850), h=3.0, text='', skip=1),
]
MARKS = [m for m in MARKS if not m.get('skip')]

def paint(c, S):
    p, nh, edge = c.p, c.nh, c.edge; x, y, z = p.T; near = lambda a, r: c.ss(r, r * 0.25, np.linalg.norm(p - np.array(a, np.float32), axis=1))
    PT = c.piece('plates', 'topdeck', 'cover', 'motorfeet'); OL = c.piece('tin', 'lid'); edge *= 1 - (PT | OL | c.piece('nose', 'rings', 'drum', 'core', 'motor')) * (0.12 + 0.45 * c.ss(0.62, 0.35, c.fbm((60, 60, 34), 3, 31))); edge *= 1 - c.piece('links', 'catches') * 0.75; c.brushed = 0.3; common.base(c, S, TABLE)
    # paint: a little orange peel in it, chipped through to grey primer and then metal where it's knocked
    E = PT | OL; S.hgt += E * (c.noise(900, 40) - 0.5) * 0.012 * mm; S.rough += E * (0.05 + 0.12 * (c.fbm((70, 70, 50), 3, 41) - 0.5)) + OL * 0.10
    m_ = c.fbm((420, 420, 320), 3, 42) * 0.75 + np.clip(c.edge, 0, 1) * 0.25 + 0.05 * c.fbm(60, 2, 43); chip = E * c.ss(0.70, 0.76, m_ + OL * 0.02); S.col[:] = c.mix(S.col, np.array([0.135, 0.130, 0.120], np.float32), chip * 0.85); core = E * c.ss(0.765, 0.80, m_ + OL * 0.01); S.col[:] = c.mix(S.col, np.array([0.34, 0.34, 0.35], np.float32), core); S.metal += (1 - S.metal) * core; S.hgt -= chip * 0.05 * mm; S.rough += chip * 0.10
    # the tin: rust where the steel's been bare and wet, scuffs along its bottom and where it's dragged on and off
    ru = OL * np.clip(c.ss(0.72, 0.80, m_ + 0.05 * (c.fbm(200, 3, 47) - 0.5)) * c.ss(0.4, 0.7, c.fbm((40, 40, 40), 2, 48)) + c.ss(0.45, 0.8, c.crev) * c.ss(0.5, 0.8, c.fbm(160, 3, 49)) * 0.6, 0, 1); S.col[:] = c.mix(S.col, c.lin(0x5a3018), ru * 0.75); S.metal *= 1 - ru; S.rough += ru * 0.3
    sc = OL * c.ss(0.55, 0.9, c.fbm((500, 1500, 60), 3, 15)) * (0.25 + 0.75 * c.ss(0.0, -0.022, y)); S.col += (sc * 0.05)[:, None] * np.array([1.0, 1.0, 0.85], np.float32); S.rough += sc * 0.1
    # the grip: stippled, worn smoother in the palm; the grain of the other mouldings
    a = 0.44; gy, gz = y * math.cos(a) - z * math.sin(a), z * math.cos(a) + y * math.sin(a); G = c.piece('grip'); palm = np.clip(near((0.012, -0.005, 0.012), 0.05) * 0.6 + near((-0.012, -0.01, 0.0), 0.05) * 0.6, 0, 1)
    f = 1 / (1.5 * mm); q = np.where(np.abs(nh[:, 0]) > 0.62, gz, x); cu, cv = (gy + q) * f * 0.72, (gy - q) * f * 0.72; stud = c.ss(0.42, 0.20, np.hypot(cu - np.round(cu), cv - np.round(cv))); k = G * c.ss(0.0, 0.0012, np.minimum(0.014 - gy, gy + 0.060))
    S.hgt += k * (stud * 0.34 - 0.24) * mm * (1 - 0.4 * palm); S.col *= (1 - k * (1 - stud) * 0.24)[:, None]; S.rough += G * 0.10 - palm * k * 0.08; PL = c.piece('battery', 'vgrip', 'grip'); common.seam(c, S, c.piece('grip', 'vgrip'), np.abs(x), np.abs(nh[:, 0]) < 0.5); S.hgt += PL * (c.noise(1900, 44) - 0.5) * 0.045 * mm; S.rough -= c.piece('vgrip') * 0.10 * c.fbm(120, 2, 46)
    # the lead: braided
    L = c.piece('lead'); br = L * (0.5 + 0.5 * np.sin((z + y * 0.7) / (1.1 * mm) * math.tau) * np.sin((x * 1.3 - y) / (1.3 * mm) * math.tau)); S.hgt += br * 0.12 * mm; S.col *= (1 + L * (br - 0.5) * 0.6)[:, None]; S.rough -= L * 0.15
    # the fins: dull down between them, rubbed on top
    M = c.piece('motor'); r = np.hypot(x - 0.0760, y - 0.1050); S.col *= (1 - M * c.ss(0.0300, 0.0268, r) * 0.45)[:, None]; common.polish(c, S, M * c.ss(0.0300, 0.0305, r) * c.ss(0.5, 0.8, c.fbm((120, 120, 40), 3, 50)) * 0.45)
    # the barrels: turned, oiled; straw, bronze and blue towards their ends where they've been hot; soot at the mouths and the front plate
    B = c.piece('barrels'); S.rough += B * (c.noise((90, 90, 1500), 34) - 0.5) * 0.14; t = c.ss(-0.36, -0.68, z + 0.06 * (c.fbm((30, 30, 14), 2, 51) - 0.5)); hot = np.stack([1 + 0.9 * t * (1 - t) * 2.2, 1 + 0.35 * t * (1 - t) * 2.2, 1 - 0.1 * t + 0.35 * c.ss(0.6, 0.95, t)], 1).astype(np.float32); S.col[:] = np.where(B[:, None], S.col * hot, S.col)
    SP = c.piece('barrels', 'rings', 'ringbolts', 'shaft'); so = SP * c.ss(-0.655, -0.700, z) * (0.45 + 0.5 * c.fbm((260, 260, 120), 3, 3)) + B * c.ss(-0.694, -0.700, z) * 0.4 + SP * c.ss(0.030, 0.012, np.hypot(x, y - YA)) * 0.45
    d = np.sqrt(np.maximum(0, np.abs(x - 0.042) - 0.010) ** 2 + np.maximum(0, y - 0.02) ** 2 + np.maximum(0, np.abs(z + 0.068) - 0.014) ** 2); so += c.piece('chute', 'belly') * c.ss(0.022, 0.002, d) * 0.5 + c.piece('tray', 'sprocket', 'core') * (x < -0.02) * 0.25 * c.fbm(90, 3, 52); common.soot(c, S, np.clip(so, 0, 1))
    S.rough += c.piece('links') * 0.1
    for who, k_ in (('carry', 0.18), ('trigger', 0.1), ('guard', 0.12), ('rail', 0.06), ('rings', 0.14), ('nose', 0.10), ('drum', 0.12), ('covercatch', 0.25), ('wire', 0.3), ('catches', 0.15), ('sprocket', 0.3), ('chute', 0.15), ('bracket', 0.2), ('plates', 0.05)): common.polish(c, S, c.piece(who) * k_ * (0.5 + c.fbm(130, 2, 25)))
    # oil weeping out round the nose's bolts and the motor; dust lying on top
    oi = (c.piece('nose', 'plates', 'core', 'drum')) * c.ss(-0.120, -0.165, z) * c.ss(0.55, 0.78, c.fbm((90, 260, 90), 3, 54)); S.rough -= oi * 0.22; S.col *= (1 - oi * 0.35)[:, None]
    wipe = E * c.ss(0.46, 0.80, c.fbm((240, 120, 26), 4, 37)); S.col += (wipe * 0.010)[:, None]; S.rough += wipe * 0.08; BR = c.piece('rounds'); S.col *= (1 - BR * 0.3 * c.ss(0.4, 0.8, c.fbm(300, 3, 55)))[:, None]
    for m in MARKS: common.mark(c, S, m)
    common.finish(c, S)
