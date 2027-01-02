# THE ROCKET LAUNCHER'S SURFACE: what each piece is made of, what's written on it, where it's been held, knocked and fired (paint.py has the tools)
import numpy as np, math
import common, launch_look as L
SEED = 707; mm = 1e-3; YT = 0.080
PIECES = common.pieces_of('rpg')
TABLE = {
    'od': ('paint', 0x3f3f2c), 'green': ('paint', 0x28381f), 'ply': ('wood', 0x4a2e1b), 'anod': ('phosphate', 0x26272a), 'phos': ('phosphate', 0x303134), 'park': ('blued', 0x2a2b2f), 'hot': ('blued', 0x2c2b2c), 'optic': ('satin', 0x1d1e20), 'poly': ('moulded', 0x222325), 'poly2': ('moulded', 0x2b2c2d), 'rubber': ('rubber', 0x1b1b1c), 'bore': ('moulded', 0x0b0b0c),
    'bolt': ('steel', 0x8e9094), 'bright': ('steel', 0x85878b), 'tin': ('steel', 0x8b8c8a), 'brass': ('brass', 0x8f7c52), 'glassF': ('coated', 0x2a2038), 'glassB': ('coated', 0x16302f) }
BONES = { 'body': {}, 'mag': {}, 'trigger': dict(at=(0, 0.0392, -0.0472)), 'hammer': dict(at=(0, 0.0392, 0.0350)), 'button': {}, 'leaf': dict(at=(0, 0.1115, -0.5200)), 'turret_top': dict(at=(0, 0.174, -0.010)), 'turret_side': dict(at=(0.0200, 0.154, -0.010)), 'dimmer': dict(at=(-0.0170, 0.154, -0.004)),
    'loop': dict(at=(0, 0.0470, -0.4500)), 'loop2': dict(at=(0, 0.0400, 0.1200)) }
W = 0xd6cfae; Y = 0xd8b23a
def ring(on, sx, up, r, z, h, text, **k):      # a line written along something round, up degrees above its side
    a = math.radians(up); n = (sx * math.cos(a), math.sin(a), 0); return dict(on=on, face='R' if sx > 0 else 'L', n=n, at=(n[0] * r, YT + n[1] * r, z), h=h, text=text, **{'cut': 0.0, 'ink': 0.9, 'col': W, **k})
MARKS = [
    ring(['tag'], -1, 13, 0.0351, -0.0180, 3.9, 'CANVEY ARMS CO.', font='b', col=0x0c0d0e, cut=0.05, ink=1.0), ring(['tag'], -1, 0, 0.0351, -0.0180, 3.3, 'ROCKET PROPELLED', font='b', col=0x0c0d0e, cut=0.05, ink=1.0), ring(['tag'], -1, -10, 0.0351, -0.0180, 3.6, 'GRAVY', font='b', col=0x0c0d0e, cut=0.05, ink=1.0),
    ring(['breech'], 1, 14, 0.0345, -0.0150, 5.0, 'RETURN TO SENDER', font='b', col=Y), ring(['breech'], 1, 1, 0.0345, -0.0150, 2.8, 'DO NOT STAND BEHIND'), ring(['breech'], 1, -10, 0.0345, -0.0150, 2.8, 'OR IN FRONT'),
    ring(['tube'], -1, 8, 0.0265, -0.4150, 3.4, 'THIS WAY TO FACE'), ring(['tube'], 1, 8, 0.0265, -0.4150, 3.4, 'THIS WAY TO FACE'),
    ring(['warhead'], -1, 20, 0.0420, -0.7420, 6.5, 'GRAVY', font='b', col=0xefe9d4), ring(['warhead'], -1, 6, 0.0420, -0.7420, 2.8, 'SERVE HOT', col=0xefe9d4), ring(['warhead'], 1, 20, 0.0420, -0.7420, 6.5, 'GRAVY', font='b', col=0xefe9d4), ring(['warhead'], 1, 6, 0.0420, -0.7420, 2.8, 'BEST BEFORE IMPACT', col=0xefe9d4),
    dict(on=['housing'], face='L', at=(-0.0165, 0.0460, 0.0290), h=2.4, text='S', cut=0.10, ink=0.95, col=0xe9e6dc, font='b'), dict(on=['housing'], face='R', at=(0.0165, 0.0460, 0.0290), h=2.4, text='F', cut=0.10, ink=0.95, col=0xd23a22, font='b'),
    dict(on=['prism'], face='L', at=(-0.0173, 0.1530, -0.0280), h=2.0, text='x4', cut=0.0, ink=0.8, font='b'), dict(on=['prism'], face='R', at=(0.0173, 0.1530, -0.0370), h=1.7, text='CANVEY', cut=0.0, ink=0.7),
]
def ply(c, S):
    """laminated wood: thin sheets glued flat, a light one and a dark one in turn, so that they show as long stripes where it's been turned round; varnished, gone where it's handled"""
    K = c.piece('wood_front', 'wood_back', 'vgrip'); x, y, z = c.p.T; r = np.hypot(x, y - YT); V = c.piece('vgrip')
    w = x + (c.noise((60, 60, 7), 20) - 0.5) * 0.9 * mm + (c.noise((260, 260, 20), 21) - 0.5) * 0.25 * mm; u = w / (1.7 * mm); i = np.floor(u); f = u - i; h = np.sin(i * 12.9898) * 43758.5453; h = h - np.floor(h)
    g = c.fbm((1500, 1500, 34), 3, 22); g2 = c.fbm((420, 420, 14), 3, 23); lay = np.where(i % 2 == 0, 1.0, 0.72) * (0.80 + 0.40 * h); C = c.lin(0x5b3a22)[None] * lay[:, None] * (0.72 + 0.56 * g)[:, None] * (0.80 + 0.40 * g2)[:, None]; C[:, 2] *= 0.85
    line = np.minimum(f, 1 - f) * 1.7; gl = c.ss(0.16, 0.05, line); C *= (1 - gl * 0.55)[:, None]; pores = c.ss(0.66, 0.80, c.noise((2600, 2600, 70), 24)) * (i % 2 == 0); C *= (1 - pores * 0.5)[:, None]
    S.col[:] = c.mix(S.col, C, K); S.metal *= 1 - K; S.hgt += K * (-(gl * 0.03 + pores * 0.05) * mm); S.rough[:] = S.rough * (1 - K) + K * (0.36 + 0.16 * g2)
    bare = K * np.clip(c.ss(0.52, 0.78, np.clip(c.edge, 0, 1) * 0.55 + c.fbm((120, 120, 60), 3, 25) * 0.55) + V * c.ss(0.55, 0.8, c.fbm(90, 3, 26)) * 0.5, 0, 1); S.col[:] = c.mix(S.col, S.col * np.array([1.35, 1.30, 1.25], np.float32) + 0.012, bare * 0.7); S.rough += bare * 0.24
    dent = K * c.ss(0.74, 0.86, c.noise((150, 150, 110), 27)) * c.ss(0.5, 0.7, c.noise(36, 28)); S.hgt -= dent * 0.16 * mm; S.col *= (1 - dent * 0.35)[:, None]; sc = K * c.ss(0.84, 0.92, c.noise((420, 420, 22), 29)) * c.ss(0.55, 0.7, c.fbm((40, 40, 40), 2, 30)); S.col[:] = c.mix(S.col, S.col * 0.45, sc * 0.8); S.hgt -= sc * 0.04 * mm
    dk = K * c.ss(0.25, 0.8, c.crev); S.col *= (1 - dk * 0.5)[:, None]; return K

def paint(c, S):
    p, nh = c.p, c.nh; x, y, z = p.T; near = lambda a, r: L.near(c, a, r); edge = c.edge; r = np.hypot(x, y - YT)
    OD = c.piece('tube', 'breech', 'weld', 'hangers'); GR = c.piece('warhead'); e0 = edge.copy(); edge *= 1 - (OD | GR) * 0.80; edge *= 1 - c.piece('prism', 'mount', 'cap_top', 'cap_side', 'dial', 'rail', 'clamp', 'bands', 'bandbolts', 'muzzle', 'bell', 'bellring', 'housing', 'frontclamp', 'eyes', 'guard', 'vplate') * (0.20 + 0.5 * c.ss(0.66, 0.34, c.fbm((170, 170, 170), 2, 33)))
    c.brushed = 0.35; common.base(c, S, TABLE); edge[OD | GR] = e0[OD | GR]; WD = ply(c, S)
    L.lacquer(c, S, OD, 2.2); TB = c.piece('tube'); ba = TB * np.max([c.ss(0.0150, 0.0100, np.abs(z - b)) for b in (-0.52, -0.45)], 0) * c.ss(0.42, 0.68, c.fbm((240, 240, 160), 3, 80)) + OD * c.ss(0.83, 0.90, c.noise((700, 700, 9), 81)) * c.ss(0.55, 0.72, c.fbm((60, 60, 18), 2, 82)); ba = np.clip(ba, 0, 1); S.col[:] = c.mix(S.col, np.array([0.10, 0.10, 0.10], np.float32), ba * 0.75); S.metal += ba * 0.5 * (1 - S.metal); S.rough -= ba * 0.16; L.lacquer(c, S, GR, 1.4, 142); L.grime(c, S, OD | WD, near((-0.03, 0.06, 0.0), 0.07) + near((0.03, 0.06, 0.0), 0.07) + c.piece('vgrip') * 0.7 + c.piece('wood_back') * c.ss(0.0, 0.02, x) * 0.5)
    G = L.stipple(c, S); common.seam(c, S, G, np.abs(x), np.abs(nh[:, 0]) < 0.5); PL = c.piece('grip', 'gripcap'); S.hgt += PL * (c.noise(1700, 44) - 0.5) * 0.06 * mm
    L.tinplate(c, S, c.piece('tag', 'filler')); a_ = np.arctan2(y - YT, -x) * 0.0351; rv = np.min([np.hypot(a_ - q, z - w) for q in (-0.0125, 0.0145) for w in (-0.0450, 0.0090)], 0); S.hgt += c.piece('tag') * c.ss(0.0017, 0.0010, rv) * 0.5 * mm; S.col *= (1 - c.piece('tag') * c.ss(0.0004, 0.0, np.abs(rv - 0.0018)) * 0.6)[:, None]
    # the rocket: a yellow band and a thin one, drips where the gravy's got out, its neck's tin dull
    for z0, z1, k in ((-0.7010, -0.7130, 0.95), (-0.7165, -0.7185, 0.95)): S.col[:] = c.mix(S.col, c.lin(0xc99a1e) * (0.85 + 0.25 * c.fbm(160, 3, 50))[:, None], GR * c.ss(z0, z0 - 0.0003, z) * c.ss(z1, z1 + 0.0003, z) * k * (1 - S.worn) * (0.35 + 0.65 * c.ss(0.70, 0.60, c.fbm((380, 380, 380), 3, 51))))
    S.col *= (1 - c.piece('neck') * (0.25 + 0.3 * c.fbm((200, 200, 90), 3, 52)))[:, None]; S.rough += c.piece('neck') * 0.16; dr = GR * c.ss(0.74, 0.84, c.noise((620, 30, 620), 53)) * c.ss(-0.690, -0.684, z) * c.ss(0.055, 0.085, y); S.col[:] = c.mix(S.col, c.lin(0x2c1508), dr * 0.9); S.rough -= dr * 0.28; S.hgt += dr * 0.08 * mm; S.metal *= 1 - dr
    for who, k in (('hammer', 0.5), ('button', 0.5), ('guard', 0.22), ('leaf', 0.28), ('clamp', 0.14), ('bands', 0.16), ('muzzle', 0.2), ('bellring', 0.14), ('rail', 0.07), ('loop', 0.12), ('loop2', 0.12), ('mountnuts', 0.2), ('vplate', 0.2), ('nosecone', 0.2)): common.polish(c, S, c.piece(who) * k)
    # the bell's been through it: scaled and sooty inside, straw and brown and blue in rings outside, rust where the oil's burnt off
    B = c.piece('bell'); out = B & (nh[:, 0] * x + nh[:, 1] * (y - YT) > -0.0002 * 1e-3) & (r > 0.027); u = (z - 0.2) / 0.132 + (c.fbm((60, 60, 30), 3, 60) - 0.5) * 0.35; hue = lambda a, b, cc: (c.ss(a - b, a, u) * c.ss(a + b, a, u))[:, None] * np.array(cc, np.float32)
    S.col[:] = np.where(out[:, None], S.col * (0.9 + hue(0.30, 0.22, (0.9, 0.55, 0.1)) + hue(0.52, 0.2, (1.0, 0.35, 0.30)) + hue(0.74, 0.2, (0.15, 0.35, 1.1))), S.col); S.rough += B * (0.10 + 0.2 * (c.fbm(170, 3, 62) - 0.5))
    ru = B * c.ss(0.60, 0.80, c.fbm((130, 130, 130), 4, 63)) * (0.35 + 0.65 * c.ss(0.5, 1.0, u)); S.col[:] = c.mix(S.col, c.lin(0x4a2a18) * (0.6 + 0.7 * c.noise(900, 64))[:, None], ru * 0.7); S.metal *= 1 - ru * 0.8; S.rough += ru * 0.25
    so = B * (c.ss(0.315, 0.333, z) * (0.35 + 0.5 * c.fbm((200, 200, 60), 3, 3)) + (~out) * 0.95) + c.piece('belldark', 'lining') * 0.9 + c.piece('muzzle') * c.ss(-0.606, -0.6235, z) * (0.35 + 0.45 * c.fbm((220, 220, 90), 3, 4)) + c.piece('tube') * (c.ss(-0.57, -0.60, z) * 0.45 * c.fbm((180, 180, 50), 3, 5) + c.ss(0.198, 0.206, z) * 0.3) + c.piece('wood_back', 'bellring') * c.ss(0.170, 0.214, z) * 0.35 * c.fbm((170, 170, 70), 3, 7); common.soot(c, S, np.clip(so, 0, 1)); IN = B & ~out & (r < 0.0462); S.col[IN] *= 0.30 + 0.5 * c.fbm((90, 90, 12), 3, 83)[IN][:, None]; S.metal[IN] *= 0.2; S.rough[IN] = np.maximum(S.rough[IN], 0.78)
    L.mud(c, S, OD | GR | WD | c.piece('vplate', 'bell', 'muzzle', 'clamp'), c.ss(0.2, -0.6, nh[:, 1]) * 0.8 + 0.05)
    for m in MARKS: common.mark(c, S, m)
    common.finish(c, S)
