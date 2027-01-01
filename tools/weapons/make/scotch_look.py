# THE GRENADE LAUNCHER'S SURFACE: what each piece is made of, what's written on it, where it's been held, knocked and fired (paint.py has the tools)
import numpy as np, math
import common
SEED = 440; mm = 1e-3; YB, CY, CZ, RC = 0.075, 0.041, -0.150, 0.034
PIECES = common.pieces_of('scotch')
TABLE = {
    'od': ('paint', 0x3b3f2e), 'park': ('phosphate', 0x323336), 'phos': ('phosphate', 0x292a2c), 'blued': ('blued', 0x26272b), 'anod': ('anodised', 0x242528), 'poly': ('moulded', 0x232424), 'rubber': ('rubber', 0x1a1a1b), 'bare': ('steel', 0x7b7d81), 'bright': ('steel', 0x85878b),
    'case': ('steel', 0x9a9b9c), 'brass': ('brass', 0xbf9549), 'egg': ('paint', 0xb07a2c), 'dark': ('phosphate', 0x070708), 'optic': ('satin', 0x1c1d20), 'glassF': ('coated', 0x2a2038), 'glassB': ('coated', 0x16302f) }
# what moves on its own, and the point it turns about (the same as scotch.py's; on: what it's carried by)
BONES = { 'body': {}, 'mag': {}, 'act': dict(at=(-0.0450, -0.0080, CZ)), 'drum': dict(at=(0, CY, CZ), on='act'), 'cases': dict(at=(0, CY, CZ), on='drum'), **{f'nose_{i}': dict(at=(math.cos(math.pi / 2 - i * math.pi / 2) * RC, CY + math.sin(math.pi / 2 - i * math.pi / 2) * RC, CZ), on='cases') for i in range(4)},
    'latch': {}, 'safety': dict(at=(0, 0.0620, 0.0260)), 'trigger': dict(at=(0, 0.0392, -0.0472)), 'stock': {}, 'loop': dict(at=(-0.0222, 0.0605, 0.0636)) }
MARKS = [
    dict(on=['receiver'], face='L', at=(-0.0252, 0.0850, -0.0140), h=4.2, text='CANVEY ARMS CO.', cut=0.14, ink=0.5), dict(on=['receiver'], face='L', at=(-0.0252, 0.0775, -0.0140), h=2.8, text='CA-40  40 mm', cut=0.12, ink=0.5, font='b'), dict(on=['receiver'], face='L', at=(-0.0252, 0.0720, -0.0140), h=2.2, text='OYSTERFLEET  ESSEX', cut=0.10, ink=0.4),
    dict(on=['receiver'], face='R', at=(0.0252, 0.0830, -0.0140), h=4.4, text='THE PICNIC', cut=0.14, ink=0.5), dict(on=['receiver'], face='R', at=(0.0252, 0.0750, -0.0140), h=2.4, text='No 40 0006', cut=0.12, ink=0.5, font='m'),
    dict(on=['receiver'], face='L', at=(-0.0252, 0.0815, 0.0160), h=2.4, text='S', cut=0.0, ink=0.95, font='b'), dict(on=['receiver'], face='L', at=(-0.0237, 0.0545, 0.0060), h=2.4, text='F', cut=0.0, ink=0.95, font='b', col=0xc22a1c), dict(on=['sleeve'], face='L', at=(-0.0352, 0.0480, -0.3160), h=3.0, text='STAND WELL BACK', cut=0.0, ink=0.9, col=0xd8b13a, font='b'), dict(on=['sleeve'], face='R', at=(0.0352, 0.0480, -0.3160), h=3.0, text='STAND WELL BACK', cut=0.0, ink=0.9, col=0xd8b13a, font='b'),
    dict(on=['dottube'], face='L', at=(-0.0156, 0.1620, -0.0500), h=2.4, text='CANVEY', cut=0.0, ink=0.6),
]

def paint(c, S):
    p, nh, edge = c.p, c.nh, c.edge; x, y, z = p.T; near = lambda a, r: c.ss(r, r * 0.25, np.linalg.norm(p - np.array(a, np.float32), axis=1))
    E = c.piece('receiver', 'backplate', 'strap', 'frontplate', 'sleeve'); DR = c.piece('drum'); edge *= 1 - (E | DR) * (0.10 + 0.45 * c.ss(0.62, 0.35, c.fbm((60, 60, 34), 3, 31))); edge *= 1 - c.piece('catch', 'safety', 'arm', 'mount', 'dottube', 'rail', 'sleeve') * 0.3; c.brushed = 0.3; common.base(c, S, TABLE)
    # the cast frame: a fine sandy skin under the paint, chipped through to primer and then metal where it's knocked
    S.hgt += E * ((c.noise(1300, 40) - 0.5) * 0.03 + (c.noise(420, 39) - 0.5) * 0.03) * mm; S.rough += E * (0.12 + 0.12 * (c.fbm((70, 70, 50), 3, 41) - 0.5))
    m_ = c.fbm((420, 420, 320), 3, 42) * 0.75 + np.clip(c.edge, 0, 1) * 0.25 + 0.05 * c.fbm(60, 2, 43); chip = E * c.ss(0.69, 0.75, m_); S.col[:] = c.mix(S.col, np.array([0.045, 0.045, 0.044], np.float32), chip * 0.85); core = E * c.ss(0.755, 0.79, m_); S.col[:] = c.mix(S.col, np.array([0.34, 0.34, 0.35], np.float32), core); S.metal += (1 - S.metal) * core; S.hgt -= chip * 0.05 * mm; S.rough += chip * 0.08 - core * 0.1
    wipe = E * c.ss(0.46, 0.80, c.fbm((240, 120, 26), 4, 37)); S.col += (wipe * 0.014)[:, None] * np.array([1.05, 1.0, 0.85], np.float32); S.rough += wipe * 0.06
    # the grip: stippled, worn smoother in the palm; the mouldings' grain
    a = 0.44; gy, gz = y * math.cos(a) - z * math.sin(a), z * math.cos(a) + y * math.sin(a); G = c.piece('grip'); palm = np.clip(near((0.012, -0.005, 0.012), 0.05) * 0.6 + near((-0.012, -0.01, 0.0), 0.05) * 0.6, 0, 1)
    f = 1 / (1.5 * mm); q = np.where(np.abs(nh[:, 0]) > 0.62, gz, x); cu, cv = (gy + q) * f * 0.72, (gy - q) * f * 0.72; stud = c.ss(0.42, 0.20, np.hypot(cu - np.round(cu), cv - np.round(cv))); k = G * c.ss(0.0, 0.0012, np.minimum(0.014 - gy, gy + 0.060))
    S.hgt += k * (stud * 0.34 - 0.24) * mm * (1 - 0.4 * palm); S.col *= (1 - k * (1 - stud) * 0.24)[:, None]; S.rough += G * 0.10 - palm * k * 0.08; PL = c.piece('grip', 'vgrip', 'stock', 'stocklever'); common.seam(c, S, c.piece('grip', 'vgrip', 'stock'), np.abs(x), np.abs(nh[:, 0]) < 0.5); S.hgt += PL * (c.noise(1900, 44) - 0.5) * 0.045 * mm; S.rough -= c.piece('vgrip') * 0.10 * c.fbm(120, 2, 46)
    # the cylinder: turned, a ring worn round it where its stop drags, soot blown over its front and up its sides
    u, v = x, y - CY; r = np.hypot(u, v); S.rough += DR * (c.noise((90, 90, 1500), 34) - 0.5) * 0.12; common.polish(c, S, DR * c.ss(0.0022, 0.0012, np.abs(z + 0.1010)) * c.ss(0.058, 0.060, r) * (0.5 + 0.5 * c.noise((60, 60, 60), 35)) * 0.8)
    so = DR * (c.ss(-0.190, -0.206, z) * (0.35 + 0.5 * c.fbm((180, 180, 90), 3, 3))); so += c.piece('frontplate') * c.ss(-0.2110, -0.2088, z) * 0.6 + c.piece('arm') * 0.15
    # the barrel: six lands twisting down it, bright at the mouth; soot inside and round its lip, heat behind it
    BO = c.piece('bore'); an = np.arctan2(y - YB, x) / math.tau * 6 + z / 0.20 * 6 / 6; ln = BO * c.ss(0.18, 0.24, np.abs(an - np.round(an))); S.hgt += ln * 0.25 * mm; S.col *= (1 - BO * (0.35 + 0.4 * ln))[:, None]; B = c.piece('barrel'); rr = np.hypot(x, y - YB)
    so += B * (c.ss(-0.462, -0.481, z) * 0.45 + c.ss(0.0246, 0.0215, rr) * 0.5) * (0.5 + 0.6 * c.fbm((260, 260, 120), 3, 4)) + BO * (0.35 + 0.3 * c.fbm(90, 2, 5)) + c.piece('sleeve') * c.ss(-0.385, -0.401, z) * 0.35 * c.fbm(160, 3, 6); ht = B * c.ss(-0.40, -0.46, z) * (0.4 + 0.6 * c.fbm((40, 40, 16), 2, 7)); S.col[:] = c.mix(S.col, S.col * np.array([1.5, 1.08, 0.85], np.float32), ht * 0.8); common.soot(c, S, np.clip(so, 0, 1))
    # the rounds: painted gold on the nose, a dark band, scuffed where they've been pushed home
    N = c.piece('nose_0', 'nose_1', 'nose_2', 'nose_3', 'onenose'); zz = np.where(c.piece('onenose'), z - 0.097, z); S.col[:] = c.mix(S.col, c.lin(0x2f3426), N * (zz > -0.1560) * 1.0); S.col[:] = c.mix(S.col, c.lin(0xd8d2bd), N * (np.abs(zz + 0.1578) < 0.0011) * 0.9); S.rough += N * 0.08; sf = N * c.ss(0.62, 0.8, c.fbm((500, 500, 120), 3, 8)); S.col[:] = c.mix(S.col, c.lin(0x8b8d8f), sf * 0.5)
    for who, k_ in (('catch', 0.3), ('safety', 0.35), ('guard', 0.12), ('rail', 0.06), ('barrel', 0.05), ('arm', 0.1), ('belly', 0.05), ('mountlever', 0.3), ('stocktube', 0.12)): common.polish(c, S, c.piece(who) * k_ * (0.5 + c.fbm(130, 2, 25)))
    common.polish(c, S, c.piece('receiver') * near((-0.026, 0.089, -0.059), 0.018) * 0.35)
    sc = c.piece('pad', 'stock') * c.ss(0.5, 0.9, c.fbm((500, 1500, 900), 3, 15)) * (c.ss(0.0, -0.03, y) * 0.6 + c.ss(0.262, 0.268, z) * 0.5 + 0.08); S.col += (sc * 0.05)[:, None]; S.rough += sc * 0.12
    for m in MARKS: common.mark(c, S, m)
    common.finish(c, S)
