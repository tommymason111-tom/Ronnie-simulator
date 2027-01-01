# THE ROCKET LAUNCHER'S SURFACE: what each piece is made of, what's written on it, where it's been held, knocked and fired (paint.py has the tools)
import numpy as np, math
import common
SEED = 707; mm = 1e-3; YT = 0.080
PIECES = common.pieces_of('rpg')
TABLE = {
    'od': ('paint', 0x40442f), 'wood': ('moulded', 0x6b3a1c), 'phos': ('phosphate', 0x2a2b2d), 'burnt': ('blued', 0x2c2b2c), 'anod': ('anodised', 0x242528), 'poly': ('moulded', 0x232424), 'rubber': ('rubber', 0x1a1a1b), 'bare': ('steel', 0x7b7d81), 'bright': ('steel', 0x85878b),
    'rocket': ('paint', 0x36432c), 'dark': ('phosphate', 0x070708), 'optic': ('satin', 0x1c1d20), 'glassF': ('coated', 0x2a2038), 'glassB': ('coated', 0x16302f) }
BONES = { 'body': {}, 'mag': {}, 'trigger': dict(at=(0, 0.0392, -0.0472)), 'hammer': dict(at=(0, 0.0430, 0.0420)), 'safety': {}, 'leaf': dict(at=(0, 0.1120, -0.5200)), 'loop': dict(at=(0, 0.0390, 0.1670)), 'loop2': dict(at=(0, 0.0480, -0.4500)) }
MARKS = [
    dict(on=['breech'], face='L', at=(-0.0345, 0.0850, 0.0250), h=5.2, text='CANVEY ARMS CO.', cut=0.0, ink=0.85, col=0xd9d2b4, font='b'), dict(on=['breech'], face='L', at=(-0.0345, 0.0770, 0.0250), h=3.4, text='CA-R1  85 mm  No 0007', cut=0.0, ink=0.8, col=0xd9d2b4), dict(on=['breech'], face='L', at=(-0.0345, 0.0850, -0.0620), h=3.4, text='BACK BLAST', cut=0.0, ink=0.9, col=0xd8a82a, font='b'), dict(on=['breech'], face='L', at=(-0.0345, 0.0795, -0.0620), h=2.8, text='MIND YOUR NAN', cut=0.0, ink=0.9, col=0xd8a82a, font='b'),
    dict(on=['breech'], face='R', at=(0.0345, 0.0840, -0.0100), h=6.0, text='THE GRAVY TRAIN', cut=0.0, ink=0.85, col=0xd9d2b4, font='b'), dict(on=['breech'], face='R', at=(0.0345, 0.0750, -0.0100), h=3.0, text='OYSTERFLEET  ESSEX', cut=0.0, ink=0.8, col=0xd9d2b4),
    dict(on=['rbody'], face='L', at=(-0.0420, 0.0860, -0.7330), h=5.2, text='GRAVY', cut=0.0, ink=0.95, col=0xe6dfc4, font='b'), dict(on=['rbody'], face='L', at=(-0.0420, 0.0775, -0.7330), h=3.4, text='THIS END FIRST', cut=0.0, ink=0.95, col=0xe6dfc4), dict(on=['rbody'], face='R', at=(0.0420, 0.0860, -0.7330), h=5.2, text='GRAVY', cut=0.0, ink=0.95, col=0xe6dfc4, font='b'), dict(on=['rbody'], face='R', at=(0.0420, 0.0775, -0.7330), h=3.4, text='THIS END FIRST', cut=0.0, ink=0.95, col=0xe6dfc4),
    dict(on=['housing'], face='L', at=(-0.0141, 0.0445, -0.0350), h=3.2, text='CA-R1', cut=0.14, ink=0.5, font='b'), dict(on=['prism'], face='L', at=(-0.0173, 0.1530, -0.0280), h=2.0, text='x4', cut=0.0, ink=0.8, font='b'), dict(on=['prism'], face='R', at=(0.0173, 0.1530, -0.0370), h=1.7, text='CANVEY', cut=0.0, ink=0.7),
]

def paint(c, S):
    p, nh, edge = c.p, c.nh, c.edge; x, y, z = p.T; near = lambda a, r: c.ss(r, r * 0.25, np.linalg.norm(p - np.array(a, np.float32), axis=1)); u, v = x, y - YT; r = np.hypot(u, v); an = np.arctan2(v, u)
    E = c.piece('tube', 'breech', 'railpad', 'rbody'); WD = c.piece('wood_f', 'wood_r'); edge *= 1 - E * (0.10 + 0.45 * c.ss(0.62, 0.35, c.fbm((60, 60, 34), 3, 31))); edge *= 1 - WD; edge *= 1 - c.piece('bell') * 0.4; edge *= 1 - c.piece('prism', 'mount', 'rail') * 0.3; c.brushed = 0.3; common.base(c, S, TABLE)
    # the paint: brushed on over the steel, chipped to primer and then to metal; most where it's slung, set down and slid along
    RUB = 0.10 * c.ss(0.6, 1.0, -v / np.maximum(r, 1e-4)) * c.piece('breech', 'tube') + 0.06 * c.ss(0.02, 0.0, np.abs(z + 0.4700)) * c.piece('tube')
    S.hgt += E * ((c.noise(1300, 40) - 0.5) * 0.02 + (c.noise(300, 39) - 0.5) * 0.02) * mm; S.rough += E * (0.08 + 0.14 * (c.fbm((70, 70, 50), 3, 41) - 0.5))
    m_ = c.fbm((380, 380, 260), 3, 42) * 0.75 + np.clip(c.edge, 0, 1) * 0.25 + 0.06 * c.fbm(60, 2, 43) + RUB; chip = E * c.ss(0.635, 0.69, m_); S.col[:] = c.mix(S.col, np.array([0.045, 0.045, 0.044], np.float32), chip * 0.85); core = E * c.ss(0.69, 0.73, m_); S.col[:] = c.mix(S.col, np.array([0.34, 0.34, 0.35], np.float32), core); S.metal += (1 - S.metal) * core; S.hgt -= chip * 0.05 * mm; S.rough += chip * 0.08 - core * 0.1
    wipe = E * c.ss(0.46, 0.80, c.fbm((240, 120, 26), 4, 37)); S.col += (wipe * 0.014)[:, None] * np.array([1.05, 1.0, 0.85], np.float32); S.rough += wipe * 0.06
    # the wood: turned, oiled, its grain running along it and curling round the knots, darker in the pores; rubbed pale on the corners, black with hands by the grip
    w1 = c.fbm((26, 26, 5), 3, 71); gr = c.fbm((240, 240, 9), 4, 72); ringy = 0.5 + 0.5 * np.sin((u * 340 + v * 520 + w1 * 16)); pore = c.ss(0.66, 0.80, c.noise((1500, 1500, 60), 73)); k = WD > 0
    wc = c.lin(0x62402a)[None, :] * (0.55 + 0.55 * ringy * 0.6 + 0.65 * gr)[:, None]; wc = c.mix(wc, c.lin(0x23140c), pore * 0.6); wc = c.mix(wc, c.lin(0x8f7150), np.clip(c.edge, 0, 1) * 0.55 * c.ss(0.35, 0.7, c.fbm((90, 90, 60), 3, 74))); S.col[k] = wc[k]; S.rough[k] = (0.44 + 0.20 * c.fbm(70, 3, 75) + 0.12 * pore)[k]; S.hgt[k] = (-pore * 0.05 * mm + (gr - 0.5) * 0.04 * mm)[k]; S.metal[k] = 0
    dn = WD * c.ss(0.62, 0.80, c.fbm((130, 130, 50), 3, 76)) * (c.TIER == 0); S.hgt -= dn * 0.12 * mm; S.col *= (1 - dn * 0.30)[:, None]; gz_ = WD * c.ss(0.075, 0.02, np.abs(z + 0.2100)) * c.fbm(50, 2, 77); S.col *= (1 - gz_ * 0.35)[:, None]; S.rough -= gz_ * 0.14; ch = WD * c.ss(0.025, 0.0, np.abs(z - 0.1940)) * c.fbm(160, 3, 78); common.soot(c, S, ch * 0.5)
    # the bell and the muzzle: straw, brown and blue from the heat, soot thick inside and licked back over it
    B = c.piece('bell'); t = np.clip((z - 0.2050) / 0.125, 0, 1) + 0.25 * (c.fbm((34, 34, 20), 3, 21) - 0.5); hot = np.array([[0.20, 0.13, 0.07], [0.16, 0.075, 0.06], [0.07, 0.075, 0.13], [0.055, 0.055, 0.06]], np.float32); q_ = np.clip((1 - t) * 3.2, 0, 2.999); i_ = q_.astype(int); fr = (q_ - i_)[:, None]; S.col[:] = c.mix(S.col, hot[::-1][i_] * (1 - fr) + hot[::-1][i_ + 1] * fr, B * 0.62); S.rough += B * 0.12 * c.fbm(90, 3, 22)
    inner = (nh[:, 0] * u + nh[:, 1] * v) / np.maximum(r, 1e-4); so = B * (c.ss(0.1, -0.3, inner) * 0.95 + c.ss(0.306, 0.333, z) * (0.35 + 0.5 * c.fbm((130, 130, 60), 3, 23))) + c.piece('bellplug') + c.piece('muzzle') * (c.ss(-0.612, -0.624, z) * 0.4 + 0.25) * (0.4 + 0.8 * c.fbm(140, 3, 24)) + c.piece('tube') * (c.ss(-0.585, -0.60, z) * 0.35 * c.fbm(120, 3, 25) + c.ss(0.0240, 0.0215, r) * 0.8); common.soot(c, S, np.clip(so, 0, 1))
    # the rocket: a yellow band and a brown one, stencilled; scuffs off the crate
    RB = c.piece('rbody'); S.col[:] = c.mix(S.col, c.lin(0xc99a22), RB * (np.abs(z + 0.7040) < 0.0042) * (0.95 - 0.5 * c.ss(0.62, 0.72, c.fbm((300, 300, 300), 3, 81)))); S.col[:] = c.mix(S.col, c.lin(0x4a2a16), RB * (np.abs(z + 0.7620) < 0.0042) * 0.95); common.polish(c, S, c.piece('rprobe', 'rneck') * 0.2 * c.fbm(120, 2, 82)); S.col *= (1 - c.piece('rneck') * 0.45)[:, None]
    a = 0.44; gy, gz = y * math.cos(a) - z * math.sin(a), z * math.cos(a) + y * math.sin(a); G = c.piece('grip'); palm = np.clip(near((0.012, -0.005, 0.012), 0.05) * 0.6 + near((-0.012, -0.01, 0.0), 0.05) * 0.6, 0, 1)
    f = 1 / (1.5 * mm); q = np.where(np.abs(nh[:, 0]) > 0.62, gz, x); cu, cv = (gy + q) * f * 0.72, (gy - q) * f * 0.72; stud = c.ss(0.42, 0.20, np.hypot(cu - np.round(cu), cv - np.round(cv))); k = G * c.ss(0.0, 0.0012, np.minimum(0.014 - gy, gy + 0.060))
    S.hgt += k * (stud * 0.34 - 0.24) * mm * (1 - 0.4 * palm); S.col *= (1 - k * (1 - stud) * 0.24)[:, None]; S.rough += G * 0.10 - palm * k * 0.08; PL = c.piece('grip', 'vgrip'); common.seam(c, S, PL, np.abs(x), np.abs(nh[:, 0]) < 0.5); S.hgt += PL * (c.noise(1900, 44) - 0.5) * 0.045 * mm; S.rough -= c.piece('vgrip') * 0.10 * c.fbm(120, 2, 46)
    for who, k_ in (('hammer', 0.5), ('safety', 0.5), ('guard', 0.12), ('rail', 0.06), ('bands', 0.10), ('leaf', 0.1), ('muzzle', 0.08)): common.polish(c, S, c.piece(who) * k_ * (0.5 + c.fbm(130, 2, 26)))
    S.col[:] = c.mix(S.col, c.lin(0xb02a1a), c.piece('safety') * (np.abs(np.abs(x) - 0.0158) < 0.0009) * 0.9)
    du = E * c.ss(0.35, 0.75, c.crev) * (0.4 + 0.6 * c.fbm(120, 3, 52)); S.col[:] = c.mix(S.col, c.lin(0x6f6551), np.clip(du, 0, 1) * 0.35)
    for m in MARKS: common.mark(c, S, m)
    common.finish(c, S)
