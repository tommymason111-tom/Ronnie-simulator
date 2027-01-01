# THE MACHINE PISTOL'S SURFACE: the 9MM PISTOL's wear (ketchup_look.py), and what's its own: a sand-coloured frame, a gilded barrel, a red lever
import numpy as np, math
import common, ketchup_look as K
SEED = 71; mm = 1e-3
PIECES = common.pieces_of('brown')
TABLE = {**K.TABLE, 'poly': ('moulded', 0x5b4d3c), 'gold': ('steel', 0x93703f), 'red': ('paint', 0x701914), 'anod': ('anodised', 0x26272b), 'slide': ('blued', 0x313236)}
BONES = {**K.BONES, 'selector': dict(at=(-0.0130, 0.0510, 0.0345), on='act')}
MARKS = [
    dict(on=['slide'], face='L', at=(-0.0120, 0.0553, -0.0560), h=3.2, text='CANVEY ARMS CO.', cut=0.12, ink=0.30), dict(on=['slide'], face='L', at=(-0.0120, 0.0500, -0.0560), h=2.0, text='OYSTERFLEET  ESSEX', cut=0.09, ink=0.34),
    dict(on=['slide'], face='L', at=(-0.0120, 0.0531, -0.0060), h=3.6, text='CA-93', cut=0.12, ink=0.45, font='b'), dict(on=['slide'], face='R', at=(0.0120, 0.0531, -0.0500), h=2.6, text='THE SEAGULL', cut=0.10, ink=0.30),
    dict(on=['plate'], face='R', at=(0.0112, 0.0307, -0.0815), h=1.8, text='No 071 340', cut=0.10, ink=0.8, col=0x1b1b1c, font='m'), dict(on=['barrel'], face='R', at=(0.0073, 0.0632, -0.0145), h=1.9, text='9 mm  CA', cut=0.07, ink=0.0),
    dict(on=['vgrip'], face='L', at=(-0.0106, 0.0098, -0.1055), h=1.8, text='CANVEY', cut=-0.15, ink=0.0), dict(on=['slide'], face='L', at=(-0.0121, 0.0580, 0.0275), h=1.7, text='S', cut=0.05, ink=0.9, col=0xe9e6dc, font='b'), dict(on=['slide'], face='L', at=(-0.0121, 0.0440, 0.0275), h=1.7, text='3', cut=0.05, ink=0.9, col=0xd23a22, font='b'),
]
def paint(c, S):
    K.TABLE, t = TABLE, K.TABLE; c.edge *= 1 - c.piece('comp', 'selector', 'vclamp', 'funnel', 'vgrip') * (0.15 + 0.5 * c.ss(0.66, 0.34, c.fbm((240, 240, 240), 2, 34))); K.wear(c, S); K.TABLE = t
    p, nh = c.p, c.nh; x, y, z = p.T
    G = c.piece('vgrip'); S.hgt += G * (c.noise(1500, 44) - 0.5) * 0.10 * mm; common.seam(c, S, G, np.abs(x), (np.abs(nh[:, 0]) < 0.5)); S.rough -= G * c.ss(0.5, 0.8, c.fbm(150, 3, 47)) * 0.10
    C = c.piece('comp'); ins = c.ss(0.0100, 0.0080, np.hypot(x, y - 0.056)); so = C * (0.15 + 0.55 * c.ss(-0.152, -0.170, z) * (0.4 + 0.6 * c.fbm((320, 320, 200), 3, 3)) + 0.5 * ins + 0.35 * c.ss(0.066, 0.0715, y) * c.noise(420, 5)) + c.piece('comptip') * 0.5 * c.noise(600, 6); common.soot(c, S, np.clip(so, 0, 1))
    for who, k in (('comp', 0.14), ('vclamp', 0.10), ('funnel', 0.12), ('selector', 0.10)): common.polish(c, S, c.piece(who) * k)
    for m in MARKS: common.mark(c, S, m)
    F = c.piece('magfoot'); L = y * math.sin(0.255) + z * math.cos(0.255); k = F * c.ss(0.0, 0.0006, 0.0024 - np.abs(L - 0.010)) * (np.abs(nh[:, 0]) > 0.5) * c.ss(0.30, 0.5, c.fbm(520, 2, 11)); S.col[:] = c.mix(S.col, c.lin(0x2f6fb0), k * 0.85); S.metal *= 1 - k
    common.finish(c, S)
