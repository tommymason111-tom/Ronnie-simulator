# THE BATTLE RIFLE'S SURFACE: the ASSAULT RIFLE's wear (monstor_look.py), and what's its own: sprayed the colour of a crust, rubbed through to the metal at its corners
import numpy as np, math
import common, monstor_look as M
SEED = 762; mm = 1e-3
PIECES = common.pieces_of('baguette')
TABLE = {**M.TABLE, 'sand': ('paint', 0x64573f), 'sand2': ('paint', 0x5d5039), 'poly': ('moulded', 0x514735), 'poly2': ('moulded', 0x26272a), 'magsteel': ('blued', 0x313236), 'park': ('phosphate', 0x3a3b3d)}
BONES = {**M.BONES, 'turret_top': dict(at=(0, 0.1500, -0.030)), 'turret_side': dict(at=(0.0200, 0.130, -0.030)), 'dimmer': dict(at=(-0.0170, 0.130, -0.024)), 'cheek': dict(on='stock'), 'wheel': dict(at=(0.0170, 0.0700, 0.2120), on='stock')}
D = 0x1b1813
MARKS = [
    dict(on=['lower'], face='L', at=(-0.0142, 0.0352, -0.1235), h=2.6, text='CANVEY ARMS CO.', cut=0.14, ink=0.75, col=D), dict(on=['lower'], face='L', at=(-0.0142, 0.0305, -0.1235), h=1.9, text='OYSTERFLEET  ESSEX', cut=0.11, ink=0.7, col=D),
    dict(on=['lower'], face='L', at=(-0.0142, 0.0247, -0.1220), h=2.0, text='CA-62   CAL 7.62', cut=0.12, ink=0.7, col=D), dict(on=['lower'], face='L', at=(-0.0142, 0.0200, -0.1220), h=2.0, text='No 062 118', cut=0.12, ink=0.7, col=D, font='m'),
    dict(on=['lower'], face='L', at=(-0.0131, 0.0362, -0.0105), h=2.5, text='SAFE', cut=0.12, ink=0.9, col=D), dict(on=['lower'], face='L', at=(-0.0131, 0.0348, 0.0006), h=2.2, text='1', cut=0.12, ink=0.9, col=D, font='b'), dict(on=['lower'], face='L', at=(-0.0131, 0.0362, 0.0190), h=2.5, text='AUTO', cut=0.12, ink=0.95, col=0xb0261a),
    dict(on=['lower'], face='R', at=(0.0142, 0.0270, -0.1230), h=2.2, text='STILL WARM', cut=0.12, ink=0.7, col=D), dict(on=['cover'], face='R', n=(0.868, -0.497, 0), at=(0.0262, 0.0476, -0.0745), h=2.0, text='SHUT THAT DOOR', cut=0.06, ink=0.5),
    dict(on=['stock'], face='L', at=(-0.0172, 0.0480, 0.2500), h=2.4, text='CA-S6', cut=-0.25, ink=0.0), dict(on=['handguard'], face='L', at=(-0.0221, 0.0735, -0.4830), h=2.0, text='CANVEY', cut=0.10, ink=0.7, col=D), dict(on=['handguard'], face='R', at=(0.0221, 0.0735, -0.4830), h=2.0, text='CANVEY', cut=0.10, ink=0.7, col=D),
    dict(on=['prism'], face='L', at=(-0.0173, 0.1290, -0.0480), h=2.0, text='x4', cut=0.0, ink=0.8, font='b'), dict(on=['prism'], face='R', at=(0.0173, 0.1290, -0.0570), h=1.7, text='CANVEY', cut=0.0, ink=0.7), dict(on=['hider'], face='L', at=(-0.0125, 0.0700, -0.5870), h=1.6, text='7.62', cut=0.07, ink=0.0),
]
def rails():
    out = []
    for name, z0, z1, n0 in (('rail_upper', 0.085, -0.163, 1), ('rail_guard', -0.1645, -0.50, 26)):
        n = round((z0 - z1) / 0.01); p = (z0 - z1) / n
        for i in range(0, n, 2): out.append(dict(on=[name], face='T', at=(0, 0.098, z1 + (n - 1 - i + 0.5) * p), h=2.5, text=f'T{n0 + i}', cut=0.0, ink=0.7, col=D))
    return out
def paint(c, S):
    c.edge *= 1 - c.piece('cap_top', 'cap_side', 'dial', 'prism', 'selector', 'boltcatch', 'magbutton') * 0.55; c.edge *= 1 - c.piece('hider', 'mag', 'magfoot', 'mount', 'prism', 'iron_f', 'iron_r', 'handguard') * (0.10 + 0.5 * c.ss(0.64, 0.35, c.fbm((150, 150, 90), 3, 33))); c.brushed = 0.4; M.wear(c, S, TABLE, 0.083, 0.06)
    p, nh = c.p, c.nh; x, y, z = p.T; near = lambda a, r: c.ss(r, r * 0.25, np.linalg.norm(p - np.array(a, np.float32), axis=1))
    # the spray: thin and matt, a fine orange peel; chipped through to the black underneath, and there to bare metal; grime where hands and oil have been
    E = c.piece('upper', 'lower', 'guard', 'handguard', 'rail_upper', 'rail_guard', 'clamp'); S.hgt += E * (c.noise(1100, 40) - 0.5) * 0.014 * mm
    t = c.fbm((520, 520, 380), 3, 42) * 0.72 + np.clip(c.edge, 0, 1) * 0.28 + 0.05 * c.fbm(60, 2, 43); chip = E * c.ss(0.675, 0.72, t); core = E * c.ss(0.745, 0.79, t); S.col[:] = c.mix(S.col, np.array([0.022, 0.022, 0.024], np.float32), chip * 0.9); S.col[:] = c.mix(S.col, np.array([0.36, 0.36, 0.37], np.float32), core); S.metal += (1 - S.metal) * core; S.hgt -= chip * 0.045 * mm; S.rough -= chip * 0.12
    gr = E * np.clip(near((-0.014, 0.05, -0.02), 0.07) + near((0.014, 0.05, -0.02), 0.07) + near((0, 0.045, -0.32), 0.10) * c.ss(0.062, 0.045, y) + near((0.016, 0.074, -0.06), 0.05), 0, 1) * (0.25 + 0.75 * c.fbm((110, 110, 70), 4, 46)); S.col *= (1 - gr * 0.42)[:, None] * np.array([0.97, 0.97, 0.97], np.float32) ** gr[:, None]; S.rough -= gr * 0.10
    fade = E * c.ss(0.45, 0.75, c.fbm((40, 40, 22), 3, 48)); S.col *= (1 + fade * 0.10)[:, None]
    B = c.piece('magfoot', 'pad', 'cheek'); sc = B * c.ss(0.5, 0.9, c.fbm((700, 1100, 700), 3, 15)) * 0.5; S.col += (sc * 0.035)[:, None]; S.rough += sc * 0.1
    H = c.piece('hider'); so = H * (0.25 + 0.5 * c.ss(0.0105, 0.0060, np.abs(x)) + 0.35 * c.ss(-0.594, -0.600, z) * c.fbm((300, 300, 60), 3, 3)); common.soot(c, S, np.clip(so, 0, 1))
    for m in MARKS + (rails() if c.TIER == 0 else []): common.mark(c, S, m)
    common.finish(c, S)
