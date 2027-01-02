# THE PING PONG BAT'S SURFACE: a pub's own, left out in the garden: its rubber scuffed by ten thousand balls, its edge chipped on the table, its handle black with hands
import numpy as np, math
import common
SEED = 21; mm = 1e-3
PIECES = common.pieces_of('bat')
TABLE = {'ply': ('wood', 0x9a7442), 'walnut': ('wood', 0x6b4022), 'red': ('rubber', 0x9c1510), 'black': ('rubber', 0x17171a), 'sponge': ('rubber', 0xc07a2c), 'brass': ('brass', 0xb8924a)}
BONES = {'body': {}}
MARKS = [
    dict(on=['red'], face='K', at=(0, 0.0550, 0.0062), h=4.2, text='CANVEY ARMS CO.', cut=-0.10, ink=0.75, col=0xe9dfc8, font='b'),
    dict(on=['red'], face='K', at=(0, 0.0494, 0.0062), h=2.2, text='THE DECIDER   21 UP', cut=-0.08, ink=0.7, col=0xe9dfc8),
    dict(on=['black'], face='K', n=(0, 0, -1), at=(0, 0.0530, -0.0062), h=3.6, text='OYSTERFLEET TABLE TENNIS', cut=0, ink=0.55, col=0xcfc8b4, font='b'),
    dict(on=['badge'], face='K', at=(0, 0.0140, 0.0118), h=2.3, text='CANVEY', cut=0.10, ink=0.8, col=0x2a1c0c, font='b'),
    dict(on=['back'], face='K', n=(0, 0, -1), at=(0, -0.0250, -0.0122), h=5.0, text='PUB PROPERTY', turn=90, cut=0.18, ink=0.9, col=0x140b06, font='b'),
]
def paint(c, S):
    p, nh = c.p, c.nh; x, y, z = p.T; common.base(c, S, TABLE); r = np.hypot(x, (y - 0.104) / 1.06)
    # the blade's edge: five plies, light and dark by turns, grubby
    B = c.piece('blade', 'tongue'); side = np.abs(nh[:, 2]) < 0.6; ply = np.isin(np.floor((z + 0.0031) / 0.00124), [1, 3]); k = B * side * c.ss(0.10, 0.20, np.abs(((z + 0.0031) / 0.00124) % 1 - 0.5) * 0 + 0.3); S.col *= (1 - k * ply * 0.50)[:, None]; S.hgt -= k * ply * 0.05 * mm
    # chips where it's hit the table: round the top
    ch = B * side * c.ss(0.60, 0.72, c.fbm((230, 230, 500), 3, 9)) * c.ss(0.09, 0.15, y); S.hgt -= ch * 0.5 * mm; S.col[:] = c.mix(S.col, np.array([0.42, 0.28, 0.14], np.float32), ch * 0.7)
    # the red rubber: smooth, the pimples under it just showing; round marks where balls have hit, a paler worn middle, dust, its edge lifting pale
    f = 1 / (2.1 * mm); u, v = x * f, y * f * 1.1547; row = np.round(v); uu = u + 0.5 * (row % 2); d = np.hypot(uu - np.round(uu), (v - row) * 0.866)
    RD = c.piece('red') * (nh[:, 2] > 0.5); S.hgt += RD * c.ss(0.42, 0.12, d) * 0.028 * mm; S.rough[RD > 0] = 0.50; wornm = RD * c.ss(0.062, 0.012, np.hypot(x - 0.006, y - 0.118)) * (0.45 + 0.55 * c.fbm(90, 3, 4)); S.rough += wornm * 0.24; S.col[:] = c.mix(S.col, np.array([0.42, 0.075, 0.055], np.float32), wornm * 0.55)
    g = np.random.default_rng(7); balls = np.zeros(len(p), np.float32)
    for i in range(46): a, q = g.random() * math.tau, 0.066 * math.sqrt(g.random()); e = np.hypot(x - 0.004 - math.cos(a) * q, y - 0.108 - math.sin(a) * q) ; w = (2.6 + 2.6 * g.random()) * mm; balls = np.maximum(balls, (np.exp(-((e - w) / (1.1 * mm)) ** 2) + 0.35 * (e < w)) * (0.10 + 0.45 * g.random()))
    face = np.abs(nh[:, 2]) > 0.5; BK = c.piece('black') * face; balls *= c.ss(0.25, 0.75, c.fbm(330, 3, 12)); S.col[:] = c.mix(S.col, np.array([0.50, 0.40, 0.33], np.float32), (RD * 0.30 + BK * 0.20) * balls); S.rough += RD * balls * 0.15
    # the black side: its pimples out, rubbed shiny on top in the middle, chalky between
    pip = c.ss(0.36, 0.26, d); S.hgt += BK * (pip * 0.45 - 0.30) * mm; S.col *= (1 - BK * (1 - pip) * 0.35)[:, None]; S.rough -= BK * pip * (0.18 + 0.22 * c.ss(0.06, 0.02, r)); S.col += (BK * (1 - pip) * c.fbm(120, 3, 5) * 0.016)[:, None]
    rim = c.piece('red', 'black') * c.ss(0.0775, 0.0800, r) * c.ss(0.42, 0.7, c.fbm(260, 3, 6)); S.col += (rim * 0.05)[:, None]; S.rough += rim * 0.15
    # a thumb's grease on the red, low down by the handle
    th = RD * c.ss(0.016, 0.006, np.hypot(x - 0.014, (y - 0.052) * 0.8)); S.rough -= th * 0.14; S.col *= (1 - th * 0.28)[:, None]
    # the handle: walnut with a pale strip and two red ones let in down it; black and polished where it's gripped, pale at its foot
    H = c.piece('front', 'back'); ax = np.abs(x) * (1 - 0.22 * c.ss(0.0, -0.08, y)); pale = H * c.ss(0.0034, 0.0031, ax); red = H * c.ss(0.0031, 0.0034, ax) * c.ss(0.0047, 0.0044, ax); S.col[:] = c.mix(S.col, S.col * np.array([2.3, 2.5, 2.6], np.float32), pale); S.col[:] = c.mix(S.col, np.array([0.30, 0.030, 0.022], np.float32) * (0.8 + 0.4 * c.fbm((200, 20, 200), 3, 8))[:, None], red * 0.95)
    ln = H * (np.exp(-((ax - 0.00325) / 0.00012) ** 2) + np.exp(-((ax - 0.00455) / 0.00012) ** 2)); S.hgt -= ln * 0.05 * mm; S.col *= (1 - ln * 0.45)[:, None]
    grip = H * c.ss(0.036, 0.020, y) * c.ss(-0.076, -0.055, y) * (0.55 + 0.45 * c.fbm(80, 3, 10)); S.col *= (1 - grip * 0.42)[:, None]; S.rough -= grip * 0.14; dn = H * c.ss(0.74, 0.84, c.fbm(240, 2, 18)); S.hgt -= dn * 0.10 * mm; S.col *= (1 - dn * 0.2)[:, None]
    for m in MARKS: common.mark(c, S, m)
    common.finish(c, S)
