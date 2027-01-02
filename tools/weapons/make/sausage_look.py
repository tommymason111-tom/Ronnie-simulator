# THE SNIPER RIFLE'S SURFACE: what each piece is made of, what's written on it, where it's been held, knocked and fired (paint.py has the tools)
import numpy as np, math
import common
SEED = 338; mm = 1e-3
PIECES = common.pieces_of('sausage')
TABLE = {
    'od': ('anodised', 0x4b4a39), 'anod': ('anodised', 0x26272b), 'blued': ('blued', 0x2b2c31), 'phos': ('phosphate', 0x2f3032), 'park': ('phosphate', 0x4a4b4c), 'optic': ('satin', 0x1d1e21), 'optic2': ('moulded', 0x1c1d1f), 'poly': ('moulded', 0x27282a), 'poly2': ('moulded', 0x1f2022), 'rubber': ('rubber', 0x1a1a1b), 'magsteel': ('phosphate', 0x2b2c2e),
    'bolt': ('steel', 0x95979b), 'bare': ('steel', 0x7e8084), 'bright': ('steel', 0x8b8d91), 'red': ('paint', 0xb3271c), 'glow': ('paint', 0xb4dc3c), 'brass': ('brass', 0xc39a4b), 'copper': ('copper', 0xb9724a), 'glassF': ('coated', 0x3a1f4e), 'glassB': ('coated', 0x14302c) }
# what moves on its own, and the point it turns about (the same as sausage.py's; on: what it's carried by)
BONES = { 'body': {}, 'act': dict(at=(0, 0.07, 0)), 'shroud': dict(at=(0, 0.07, 0), on='act'), 'striker': dict(at=(0, 0.07, 0), on='shroud'), 'trigger': dict(at=(0, 0.0392, -0.0472)), 'safety': dict(at=(0.0195, 0.0440, 0.0250)), 'paddle': dict(at=(0, 0.0265, -0.0900)),
    'leg_l': dict(at=(-0.0115, 0.0300, -0.5340)), 'leg_r': dict(at=(0.0115, 0.0300, -0.5340)), 'cheek': {}, 'wheel': dict(at=(-0.0172, 0.0605, 0.2000)), 'pad': {}, 'zoom': dict(at=(0, 0.122, 0)), 'turret_top': dict(at=(0, 0.1420, -0.040)), 'turret_side': dict(at=(0.0200, 0.122, -0.040)), 'turret_left': dict(at=(-0.0200, 0.122, -0.040)) }
MARKS = [      # (monstor_look.py says what each word means)
    dict(on=['chassis'], face='L', at=(-0.0187, 0.0480, -0.0300), h=3.2, text='CANVEY ARMS CO.', cut=0.14, ink=0.35),
    dict(on=['chassis'], face='L', at=(-0.0187, 0.0427, -0.0300), h=2.7, text='ESSEX', cut=0.11, ink=0.3),
    dict(on=['chassis'], face='L', at=(-0.0188, 0.0480, -0.1225), h=3.0, text='CA-338 L', cut=0.12, ink=0.4, font='b'), dict(on=['chassis'], face='L', at=(-0.0188, 0.0410, -0.1225), h=2.7, text='No 338 012', cut=0.12, ink=0.4, font='b'),
    dict(on=['chassis'], face='R', at=(0.0188, 0.0440, -0.1225), h=2.4, text='ONE EACH', cut=0.12, ink=0.3), dict(on=['chassis'], face='R', at=(0.0187, 0.0505, 0.0155), h=2.4, text='S', cut=0.10, ink=0.95, font='b'), dict(on=['chassis'], face='R', at=(0.0187, 0.0395, 0.0135), h=2.4, text='F', cut=0.10, ink=0.95, font='b', col=0xc22a1c),
    dict(on=['action'], face='L', at=(-0.0161, 0.0810, -0.0640), h=2.2, text='338 CANVEY LONG', cut=0.08, ink=0.0),
    dict(on=['barrel'], face='L', at=(-0.0115, 0.0715, -0.5900), h=1.6, text='338  1-9', cut=0.07, ink=0.0, skip=1),
    dict(on=['handguard'], face='L', at=(-0.0250, 0.0750, -0.5300), h=2.4, text='CANVEY', cut=0.10, ink=0.5), dict(on=['handguard'], face='R', at=(0.0250, 0.0750, -0.5300), h=2.4, text='CANVEY', cut=0.10, ink=0.5),
    dict(on=['tube'], face='L', at=(-0.0280, 0.1220, -0.2420), h=3.0, text='CANVEY OPTICS', cut=0.0, ink=0.85), dict(on=['tube'], face='L', at=(-0.0279, 0.1162, -0.2420), h=2.6, text='5-25 x 56', cut=0.0, ink=0.85), dict(on=['tube'], face='R', at=(0.0280, 0.1220, -0.2420), h=2.6, text='SEE YOU LATER', cut=0.0, ink=0.85),
    dict(on=['mag'], face='L', at=(-0.0125, 0.0000, -0.0985), h=1.8, text='', skip=1), dict(on=['magfoot'], face='L', at=(-0.0155, -0.0370, -0.1225), h=2.4, text='338', cut=-0.2, ink=0.0), dict(on=['magfoot'], face='R', at=(0.0155, -0.0370, -0.1225), h=2.4, text='338', cut=-0.2, ink=0.0),
]
MARKS = [m for m in MARKS if not m.get('skip')]
def dials(c):      # the figures round the top turret and the zoom ring, white lines between them
    out = []
    for i, t in enumerate(('5', '8', '12', '16', '20', '25')):
        a = math.pi / 2 + (i - 2.5) * 0.36; n = (math.cos(a), math.sin(a), 0); out.append(dict(on=['tube'], face='T', n=n, at=(n[0] * 0.0172, 0.122 + n[1] * 0.0172, 0.0700), h=2.0, text=t, cut=0.0, ink=0.9))
    return out

def paint(c, S):
    p, nh, edge = c.p, c.nh, c.edge; x, y, z = p.T; near = lambda a, r: c.ss(r, r * 0.25, np.linalg.norm(p - np.array(a, np.float32), axis=1))
    big = c.piece('chassis', 'handguard', 'stock'); edge *= 1 - big * (0.0 + 0.42 * c.ss(0.62, 0.35, c.fbm((60, 60, 34), 3, 31)))      # (gone where a hand or a wall's had them, still coated elsewhere)
    edge *= 1 - c.piece('brake') * (0.30 + 0.55 * c.ss(0.70, 0.35, c.fbm((110, 110, 110), 2, 36))); AC = c.piece('action'); edge *= 1 - c.piece('turret_top', 'turret_side', 'turret_left', 'wheel', 'legtube_l', 'legtube_r', 'hinge', 'eyepiece') * (0.30 + 0.5 * c.ss(0.66, 0.34, c.fbm((200, 200, 200), 2, 33))); c.brushed = 0.25; common.base(c, S, TABLE)
    # the grip: stippled, worn smoother in the palm
    a = 0.44; gy, gz = y * math.cos(a) - z * math.sin(a), z * math.cos(a) + y * math.sin(a); G = c.piece('grip'); palm = np.clip(near((0.012, -0.005, 0.012), 0.05) * 0.6 + near((-0.012, -0.01, 0.0), 0.05) * 0.6, 0, 1)
    f = 1 / (1.5 * mm); q = np.where(np.abs(nh[:, 0]) > 0.62, gz, x); cu, cv = (gy + q) * f * 0.72, (gy - q) * f * 0.72; stud = c.ss(0.42, 0.20, np.hypot(cu - np.round(cu), cv - np.round(cv))); k = G * c.ss(0.0, 0.0012, np.minimum(0.014 - gy, gy + 0.060))
    S.hgt += k * (stud * 0.34 - 0.24) * mm * (1 - 0.4 * palm); S.col *= (1 - k * (1 - stud) * 0.24)[:, None]; S.rough += G * 0.10 - palm * k * 0.08; gr = G * palm * (0.5 + 0.5 * c.fbm(190, 3, 16)); S.col *= (1 - gr * 0.25)[:, None]; common.seam(c, S, G | c.piece('cheek', 'magfoot'), np.abs(x), np.abs(nh[:, 0]) < 0.5)
    PL = c.piece('cheek', 'grip', 'magfoot', 'knob'); S.hgt += PL * (c.noise(2100, 44) - 0.5) * 0.035 * mm
    # the cheek piece, shiny along its top where a face goes; the knob, polished by a palm
    ck = c.piece('cheek') * c.ss(0.3, 0.9, nh[:, 1]) * c.ss(0.07, 0.02, np.abs(z - 0.235)); S.rough -= ck * 0.16; S.rough -= c.piece('knob') * 0.14 * c.noise(200, 51)
    # the bolt, slid ten thousand times: long fine lines down it, a bronze smear where it's hot at the nose
    BO = c.piece('bolt'); ln = BO * c.noise((1600, 1600, 8), 9); S.col *= (1 - ln * 0.22)[:, None]; S.rough += ln * 0.10; hot = BO * c.ss(-0.085, -0.112, z); S.col[:] = c.mix(S.col, S.col * np.array([1.15, 0.98, 0.78], np.float32), hot * 0.7)
    # what's been rubbed bright
    for who, k_ in (('safety', 0.4), ('paddle', 0.3), ('shroud', 0.22), ('rail_back', 0.07), ('rail_front', 0.06), ('handguard', 0.05), ('brake', 0.12), ('hinge', 0.2), ('guard', 0.10), ('bipod', 0.12), ('leg_l', 0.14), ('leg_r', 0.14), ('zoom', 0.1), ('rings', 0.08)): common.polish(c, S, c.piece(who) * k_)
    common.polish(c, S, c.piece('chassis', 'action') * near((0.017, 0.064, -0.056), 0.045) * 0.34 + c.piece('chassis') * near((0.02, 0.045, 0.058), 0.022) * 0.45 + c.piece('well') * c.ss(0.0262, 0.0238, y) * 0.5); common.polish(c, S, c.piece('stock') * c.ss(-0.055, -0.078, y) * 0.35)
    M = c.piece('mag'); rub = M * c.noise((1400, 14, 1400), 9) ** 3; S.col += (rub * 0.02)[:, None]; S.rough -= rub * 0.08; S.rough -= M * c.ss(0.02, 0.04, y) * 0.1
    # the coat on the big parts: wiped, handled, dulled; paler where it's leaned on things; dust in the corners of the stock
    wipe = big * c.ss(0.46, 0.80, c.fbm((240, 120, 26), 4, 37)); S.col += (wipe * 0.020)[:, None] * np.array([1.05, 1.0, 0.86], np.float32); S.rough += wipe * 0.10 - big * c.ss(0.55, 0.85, c.fbm((60, 60, 26), 3, 38)) * 0.10
    du = (big | c.piece('pad', 'bipod')) * c.ss(0.35, 0.75, c.crev) * (0.4 + 0.6 * c.fbm(120, 3, 52)); S.col[:] = c.mix(S.col, c.lin(0x6f6551), np.clip(du, 0, 1) * 0.28); S.rough += du * 0.12
    sc = c.piece('pad', 'magfoot', 'stock') * c.ss(0.5, 0.9, c.fbm((500, 1500, 900), 3, 15)) * (c.ss(-0.05, -0.075, y) * 0.8 + c.ss(0.345, 0.352, z) * 0.5 + 0.1); S.col += (sc * 0.05)[:, None]; S.rough += sc * 0.12
    FT = c.piece('foot_l', 'foot_r'); S.col[:] = c.mix(S.col, c.lin(0x6b604c), FT * c.ss(0.4, 0.8, c.fbm(300, 3, 53)) * 0.45)
    # what's splashed up it and dried: a little mud thrown along the stock's underside and the front
    md = (big | c.piece('bipod', 'leg_l', 'leg_r', 'mag')) * c.ss(0.58, 0.78, c.fbm((420, 420, 300), 3, 61)) * c.ss(0.1, -0.5, nh[:, 1]) * c.ss(0.5, 0.75, c.fbm((26, 26, 14), 2, 62)); S.col[:] = c.mix(S.col, c.lin(0x5e5240), md * 0.6); S.rough += md * 0.2
    # the barrel: turned steel, a little streaky round it, straw and blue where it's been hot
    BR = c.piece('barrel'); S.rough += BR * (c.noise((90, 90, 1500), 34) - 0.5) * 0.16; ht = BR * (near((0, 0.07, -0.725), 0.06) * 0.9 + near((0, 0.07, -0.60), 0.05) * 0.4) * (0.5 + 0.5 * c.noise(160, 17)); S.col[:] = c.mix(S.col, S.col * np.array([1.35, 1.02, 0.82], np.float32), ht * 0.8)
    # soot: thick in the brake's chambers and fanned out behind them, on the barrel's end, round the port
    H = c.piece('brake'); r = np.hypot(x, y - 0.07); ch = np.max([c.ss(0.0085, 0.0045, np.abs(z + 0.763 + i * 0.016)) for i in range(3)], 0); so = H * np.clip(c.ss(0.0138, 0.0110, r) * 0.9 + ch * 0.55 * (np.abs(x) > 0.006) + 0.18 + c.ss(-0.806, -0.811, z) * 0.4, 0, 1) * (0.65 + 0.5 * c.fbm((260, 260, 120), 3, 3)) + BR * c.ss(-0.705, -0.742, z) * (0.25 + 0.5 * c.fbm((300, 300, 45), 3, 33))
    d = np.sqrt((y - 0.074) ** 2 + np.maximum(0, np.abs(z + 0.056) - 0.040) ** 2); so += c.piece('action', 'chassis') * c.ss(0.020, 0.004, d) * (x > 0.008) * 0.35 * c.ss(0.25, 0.75, c.fbm((240, 240, 90), 3, 6) + 0.2) + c.piece('chamber') * 0.6; common.soot(c, S, np.clip(so, 0, 1))
    for m in MARKS + (dials(c) if c.TIER == 0 else []): common.mark(c, S, m)
    # white lines round the turrets' skirts; a stripe of blue on the magazine's foot, its owner's
    if c.TIER == 0:
        for who, o, ax in (('turret_top', (0, 0.1420, -0.040), 1), ('turret_side', (0.0200, 0.122, -0.040), 0)):
            T = c.piece(who); u = p - np.array(o, np.float32); h = u[:, ax]; ang = np.arctan2(u[:, 2], u[:, 0] if ax == 1 else u[:, 1]); t = ang / math.tau * 60; ln = T * (h < 0.0058) * (h > np.where(np.round(t) % 5 == 0, 0.0008, 0.0030)) * c.ss(0.16, 0.08, np.abs(t - np.round(t))); S.col[:] = c.mix(S.col, c.lin(0xd8d8d2), ln * 0.85)
    F = c.piece('magfoot'); k = F * c.ss(0.0, 0.0006, 0.0030 - np.abs(z + 0.1470)) * (np.abs(nh[:, 0]) > 0.5) * c.ss(0.30, 0.5, c.fbm(520, 2, 11)); S.col[:] = c.mix(S.col, c.lin(0x2f63a8), k * 0.85)
    common.finish(c, S)
