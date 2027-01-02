# THE CROSSBOW'S SURFACE: what each piece is made of, what's written on it, where it's been held, knocked and shot (paint.py has the tools)
import numpy as np, math
import common, worn
SEED = 141; mm = 1e-3
PIECES = common.pieces_of('xbow')
TABLE = {
    'anod': ('anodised', 0x242528), 'anod2': ('anodised', 0x36373a), 'redan': ('anodised', 0x6a130d), 'blued': ('blued', 0x303138), 'phos': ('phosphate', 0x323335), 'optic': ('satin', 0x1d1e21), 'optic2': ('moulded', 0x1c1d1f),
    'poly': ('moulded', 0x444431), 'poly2': ('moulded', 0x202123), 'rubber': ('rubber', 0x19191a), 'white': ('moulded', 0x8a8678), 'limb': ('satin', 0x2b2c2d), 'carbon': ('satin', 0x17181a), 'string': ('moulded', 0x1f1e1c), 'serve': ('moulded', 0x14130f), 'orange': ('moulded', 0xd8490f), 'vanew': ('moulded', 0xd9d6cb), 'vaney': ('moulded', 0xdca312),
    'bolt': ('steel', 0x8d8f93), 'bare': ('steel', 0x8a8c90), 'bright': ('steel', 0x8b8d91), 'glassF': ('coated', 0x3a1f4e), 'glassB': ('coated', 0x14302c) }
# what moves on its own, and the point it turns about: the limbs' line is xbow.py's (on: what it's carried by)
YB = 0.068; L0, LQ, AX = np.array([0.0340, -0.4580]), np.array([0.1224, -0.4392]), np.array([0.1750, -0.3720]); CR, NZ = 0.0275, -0.049; onlimb = lambda t: L0 * (1 - t) ** 2 + LQ * 2 * t * (1 - t) + AX * t * t
d_ = AX - np.array([0, NZ]); l_ = np.hypot(*d_); a_ = math.atan2(d_[1], d_[0]) + math.asin(CR / l_); TAN = (math.cos(a_) * math.sqrt(l_ ** 2 - CR ** 2), NZ + math.sin(a_) * math.sqrt(l_ ** 2 - CR ** 2)); CABS = ((0.1640, YB - 0.0066, -0.3850), (0.1750, YB - 0.0285, -0.3720))
BONES = {'body': {}, 'trigger': dict(at=(0, 0.0392, -0.0472)), 'claw': dict(at=(0, 0.0600, -0.0380)), 'safety': dict(at=(0, 0.0810, 0.0480)), 'keeper': dict(at=(0, 0.0900, -0.0385)), 'slide': {}, 'serve': dict(at=(0, YB, NZ)), 'loop': dict(at=(0, -0.0605, 0.2722)), 'zoom': dict(at=(0, 0.121, 0)), 'turret_top': dict(at=(0, 0.1378, 0.015)), 'turret_side': dict(at=(0.0168, 0.121, 0.015)), 'turret_left': dict(at=(-0.0168, 0.121, 0.015))}
for s_, sx in (('l', -1), ('r', 1)):
    for i in range(4): q = onlimb(i / 4); BONES[f'limb_{s_}{i}'] = dict(at=(sx * q[0], YB, q[1]), **(dict(on=f'limb_{s_}{i - 1}') if i else {}))
    BONES['cam_' + s_] = dict(at=(sx * AX[0], YB, AX[1]), on=f'limb_{s_}3'); BONES['str_' + s_] = dict(at=(sx * TAN[0], YB, TAN[1])); BONES['str_' + s_ + 'b'] = dict(at=(sx * TAN[0], YB, TAN[1]), on='str_' + s_)
    for i, a in enumerate(CABS): BONES[f'cab_{s_}{i}'] = dict(at=(sx * a[0], a[1], a[2])); BONES[f'cab_{s_}{i}b'] = dict(at=(sx * a[0], a[1], a[2]), on=f'cab_{s_}{i}')
MARKS = [      # (monstor_look.py says what each word means)
    dict(on=['panels'], face='L', at=(-0.0230, 0.0655, 0.0120), h=4.0, text='CANVEY ARMS CO.', cut=0.12, ink=0.55), dict(on=['panels'], face='L', at=(-0.0230, 0.0590, 0.0120), h=2.6, text='THE QUIET ONE', cut=0.10, ink=0.4),
    dict(on=['panels'], face='R', at=(0.0230, 0.0655, 0.0120), h=4.0, text='CA-20 BOW', cut=0.12, ink=0.55), dict(on=['panels'], face='R', at=(0.0230, 0.0590, 0.0120), h=2.6, text='No 20 0147', cut=0.10, ink=0.4, font='b'),
    dict(on=['boxbody'], face='L', at=(-0.0220, 0.0855, 0.0345), h=2.6, text='S', cut=0.10, ink=0.95, font='b'), dict(on=['boxbody'], face='L', at=(-0.0220, 0.0735, 0.0655), h=2.6, text='F', cut=0.10, ink=0.95, font='b', col=0xc22a1c), dict(on=['boxbody'], face='R', at=(0.0220, 0.0855, 0.0345), h=2.6, text='S', cut=0.10, ink=0.95, font='b'), dict(on=['boxbody'], face='R', at=(0.0220, 0.0735, 0.0655), h=2.6, text='F', cut=0.10, ink=0.95, font='b', col=0xc22a1c),
    dict(on=['deck'], face='L', at=(-0.0155, 0.0565, -0.1180), h=2.0, text='FINGERS BELOW THIS LINE', cut=0.0, ink=0.85, col=0xd8b23a), dict(on=['deck'], face='R', at=(0.0155, 0.0565, -0.1180), h=2.0, text='FINGERS BELOW THIS LINE', cut=0.0, ink=0.85, col=0xd8b23a),
    dict(on=['scopetube'], face='L', at=(-0.0200, 0.1210, -0.0950), h=2.6, text='4-16 x 32', cut=0.0, ink=0.85), dict(on=['scopetube'], face='R', at=(0.0200, 0.1210, -0.0950), h=2.4, text='CANVEY', cut=0.0, ink=0.85),
    dict(on=['shaft'], face='L', at=(-0.0044, 0.0680, -0.2600), h=3.0, text='CANVEY  20 in', cut=0.0, ink=0.9), dict(on=['shaft'], face='R', at=(0.0044, 0.0680, -0.2600), h=3.0, text='MIND YOUR EYES', cut=0.0, ink=0.9),
    
]
for sx in (-1, 1): MARKS += [dict(on=['riser'], face='K', at=(sx * 0.0312, 0.0905 - i * 0.0030, -0.4110), h=1.7, text=t, cut=0.0, ink=0.9, col=0xd8b23a) for i, t in enumerate(('MIND YOUR', 'THUMBS'))]
for s_, sx in (('L', -1), ('R', 1)):      # (the limbs' own printing, along the outside of the top one)
    q = onlimb(0.56); d = onlimb(0.57) - onlimb(0.55); n = (sx * d[1], 0, -d[0]); n = np.array(n) / np.linalg.norm(n); MARKS += [dict(on=[f'limb_{s_.lower()}{i}' for i in range(4)], face=s_ if False else 'K', n=(float(n[0]), 0.0, float(n[2])), at=(sx * q[0] + n[0] * 0.003, YB + 0.0165, q[1] + n[2] * 0.003), h=8.5, text='CANVEY', cut=0.0, ink=0.95, col=0xd9d6cc, font='b')]

def paint(c, S):
    p, nh, edge = c.p, c.nh, c.edge; x, y, z = p.T; near = lambda a, r: c.ss(r, r * 0.25, np.linalg.norm(p - np.array(a, np.float32), axis=1)); ss = c.ss
    LI = c.piece(*[f'limb_{s}{i}' for s in 'lr' for i in range(4)]); SF = c.piece('shaft'); big = c.piece('boxbody', 'panels', 'deck', 'riser')
    edge *= 1 - big * (0.05 + 0.45 * ss(0.62, 0.35, c.fbm((60, 60, 34), 3, 31))); edge *= 1 - c.piece('cam_l', 'cam_r', 'module_l', 'module_r', 'camtop_l', 'camtop_r', 'rings', 'turret_top', 'turret_side', 'turret_left', 'eyepiece', 'stirlugs', 'guard') * (0.30 + 0.5 * ss(0.66, 0.34, c.fbm((200, 200, 200), 2, 33))); edge *= 1 - (LI | SF) * 0.9; c.crev *= 1 - LI * 0.9; c.shade += (np.maximum(c.shade, 0.80) - c.shade) * LI; common.base(c, S, TABLE)
    # the grip: stippled, worn smoother in the palm; the mould's join down the middle of everything moulded; a fine grain on it all
    a = 0.44; gy, gz = y * math.cos(a) - z * math.sin(a), z * math.cos(a) + y * math.sin(a); G = c.piece('grip'); palm = np.clip(near((0.012, -0.005, 0.012), 0.05) * 0.6 + near((-0.012, -0.01, 0.0), 0.05) * 0.6, 0, 1)
    f = 1 / (1.5 * mm); q = np.where(np.abs(nh[:, 0]) > 0.62, gz, x); cu, cv = (gy + q) * f * 0.72, (gy - q) * f * 0.72; stud = ss(0.42, 0.20, np.hypot(cu - np.round(cu), cv - np.round(cv))); k = G * ss(0.0, 0.0012, np.minimum(0.014 - gy, gy + 0.060))
    S.hgt += k * (stud * 0.34 - 0.24) * mm * (1 - 0.4 * palm); S.col *= (1 - k * (1 - stud) * 0.24)[:, None]; S.rough += G * 0.10 - palm * k * 0.08; gr = G * palm * (0.5 + 0.5 * c.fbm(190, 3, 16)); S.col *= (1 - gr * 0.25)[:, None]
    PL = c.piece('stock', 'grip', 'foreend', 'wings'); common.seam(c, S, c.piece('grip', 'foreend', 'stock'), np.abs(x), np.abs(nh[:, 0]) < 0.5); S.hgt += PL * (c.noise(2100, 44) - 0.5) * 0.045 * mm; S.rough += PL * (c.fbm(1500, 2, 45) - 0.5) * 0.12
    ST = c.piece('stock', 'foreend'); rub = ST * ss(0.45, 0.8, c.fbm((90, 90, 50), 4, 46)); S.col += (rub * 0.008)[:, None] * np.array([1.1, 1.0, 0.8], np.float32); S.rough -= rub * 0.05; knock = ST * ss(0.70, 0.82, c.fbm((300, 300, 220), 2, 47)) * ss(0.45, 0.65, c.fbm(40, 2, 48)); S.hgt -= knock * 0.03 * mm; S.col += (knock * 0.03)[:, None]
    pn = c.piece('stock') * (np.abs(nh[:, 0]) > 0.8) * ss(0.0, 0.0015, np.minimum(np.minimum(z - 0.0975, 0.1480 - z), np.minimum(0.0868 - y, y - (0.0755)))); u5 = (y + z) / (1.7 * mm), (y - z) / (1.7 * mm); dm = ss(0.5, 0.15, np.maximum(np.abs(u5[0] - np.round(u5[0])), np.abs(u5[1] - np.round(u5[1])))); S.hgt += pn * (dm * 0.30 - 0.22) * mm; S.col *= (1 - pn * (1 - dm) * 0.2)[:, None]
    # the stock: one colour all through, so it's handling that marks it: bare corners gone pale, black off the hands round the frame, long scrapes; the cheek's pad a fine leather grain, shiny where a cheek's been
    SK = c.piece('stock', 'foreend'); worn.steady(c, S, c.piece('stock', 'foreend', 'comb', 'boxbody', 'panels', 'deck', 'riser', 'wings'), 0.85); worn.blasted(c, S, c.piece('boxbody', 'panels', 'deck', 'riser')); worn.lens(c, S, np.isin(c.mat, ['glassF', 'glassB']))
    worn.handled(c, S, SK, 1.3, 141, 0.05); worn.handled(c, S, c.piece('boxbody', 'riser', 'deck', 'comb'), 1.0, 151)
    bare = SK * ss(0.42, 0.80, edge + (c.fbm((500, 500, 260), 3, 142) - 0.5) * 0.7) * ss(0.40, 0.62, c.fbm(46, 2, 143)); S.col[:] = c.mix(S.col, c.lin(0x77755a), bare * 0.55); S.rough += bare * 0.08
    hnd = SK * np.clip(near((0, 0.04, 0.100), 0.045) + near((0, 0.075, 0.285), 0.05) * 0.7 + c.piece('foreend') * 0.5, 0, 1) * (0.35 + 0.65 * c.fbm((120, 120, 90), 3, 144)); S.col *= (1 - hnd * 0.34)[:, None]; S.rough -= hnd * 0.10
    # (what you look down on in play. The cheek's pad: a panel moulded into its top, its grain finer and deeper inside a cut line; the stock's top: a grained strip with plain borders;
    # a stack of finger ribs in the stock's two hollows)
    CB = c.piece('comb'); worn.steady(c, S, c.piece('comb', 'pad'), 0.9); pb = worn.box2(x, z, -0.0150, 0.0150, 0.1790, 0.2760, 0.006); ins = CB * (nh[:, 1] > 0.75) * (np.abs(x) < 0.0150) * (z > 0.1790) * (z < 0.2760) * ss(0.0004, 0.0012, pb)
    worn.groove(c, S, CB, pb, nh[:, 1] > 0.75, 1.0, 0.45); w5 = [(z + k * x) / (4.2 * mm) for k in (1, -1)]; dia = ss(0.08, 0.26, np.minimum(*[np.abs(u - np.round(u)) for u in w5])); S.hgt += ins * (dia - 1) * 0.34 * mm; S.col *= (1 - ins * (1 - dia) * 0.35)[:, None]; S.rough += ins * (0.5 - dia) * 0.10
    tb = worn.box2(x, z, -0.0125, 0.0125, 0.0800, 0.1500, 0.004); tp = c.piece('stock') * (nh[:, 1] > 0.8) * (y > 0.085); tin = tp * (np.abs(x) < 0.0125) * (z > 0.0800) * (z < 0.1500) * ss(0.0003, 0.0010, tb); worn.groove(c, S, tp, tb, 1.0, 0.8, 0.35)
    rb = (z / (2.4 * mm)) % 1; rib = ss(0.0, 0.22, rb) * ss(0.62, 0.40, rb); S.hgt += tin * (rib - 1) * 0.30 * mm; S.col *= (1 - tin * (1 - rib) * 0.28)[:, None]
    rc = c.piece('stock') * (np.abs(nh[:, 0]) > 0.8) * (np.abs(x) < 0.0188) * ss(0.0, 0.001, np.minimum(np.minimum(z - 0.0800, 0.0920 - z), np.minimum(0.0830 - y, y - 0.0430))); ry = (y / (3.3 * mm)) % 1; rr = ss(0.0, 0.25, ry) * ss(0.75, 0.50, ry); S.hgt += rc * (rr - 1) * 0.35 * mm; S.col *= (1 - rc * (1 - rr) * 0.30)[:, None]
    chk = c.piece('comb') * np.clip(nh[:, 1], 0, 1); S.hgt += c.piece('comb') * (c.noise(1500, 146) - 0.5) * 0.10 * mm; S.rough -= chk * near((0, 0.10, 0.215), 0.05) * 0.12
    # the limbs: pressed in layers. Carbon cloth showing through the lacquer on the broad faces, pale glass in lines on the thin ones
    d = np.hypot(np.abs(x) - 0.034, z + 0.458); yl = np.abs(np.abs(y - YB) - 0.0165); wv = 1 / (1.5 * mm); wu, wy = d * wv, y * wv; tw = ((np.floor(wu) + np.floor(wy)) % 2) * 2 - 1; fib = 0.5 + 0.5 * np.sin(np.where(tw > 0, wu, wy) * 2 * math.pi * 5); flat = np.abs(nh[:, 1]) < 0.5
    w = LI * flat; S.col *= (1 + w * tw * 0.34 + w * (fib - 0.5) * 0.28)[:, None]; S.rough += w * (0.02 + tw * 0.07 - 0.05); S.hgt += w * tw * 0.004 * mm
    nl = LI * ~flat; lay = 0.5 + 0.5 * np.sin((c.noise((40, 40, 40), 5) * 0.6 + (np.hypot(np.abs(x) - 0.20, z + 0.19)) / (1.15 * mm)) * 2 * math.pi); S.col[:] = c.mix(S.col, c.lin(0x6b6552), nl * ss(0.55, 0.95, lay) * 0.75); S.rough += nl * 0.12
    sc = LI * ss(0.60, 0.82, c.fbm((260, 420, 260), 3, 49)); S.col += (sc * 0.035)[:, None]; S.rough += sc * 0.20
    # the bolt's shaft: the same cloth, finer; a white band where it's been cut to length
    an = np.arctan2(x, y - YB) * 4.5 * mm; su, sv = (z + an) / (1.1 * mm), (z - an) / (1.1 * mm); t2 = ((np.floor(su) + np.floor(sv)) % 2) * 2 - 1; S.col *= (1 + SF * t2 * 0.30)[:, None]; S.rough += SF * (t2 * 0.06 - 0.06); S.col[:] = c.mix(S.col, c.lin(0xcfcabb), SF * (np.abs(z + 0.168) < 0.0030) * 0.9); S.col[:] = c.mix(S.col, c.lin(0xdca312), SF * (np.abs(z + 0.176) < 0.0015) * 0.9)
    V = c.piece('vane_w', 'vane_y'); S.rough -= V * 0.12; S.hgt += V * np.sin((z * 0.95 + y * 0.3) / (1.6 * mm) * 2 * math.pi) * 0.018 * mm; S.col *= (1 - V * ss(0.45, 0.8, c.fbm((500, 500, 130), 3, 50)) * 0.25)[:, None]
    # string and cables: two colours laid up in a twist, waxed, furred where they rub; the whipping wound tight round the middle
    for who, o_ in ((('string_l', 'wrap_l', 'serving_l', 'string_r', 'wrap_r', 'serving_r'), 0), (('cable_l0', 'cable_l1', 'cable_r0', 'cable_r1', 'wound_l', 'wound_r'), 1)):
        W = c.piece(*who); along = np.hypot(np.abs(x), z + 0.049) if o_ == 0 else np.hypot(x, z + 0.39); r = np.arctan2(nh[:, 1], np.hypot(nh[:, 0], nh[:, 2]) * np.sign(nh[:, 0] * np.sign(x) + 1e-6)); ser = W & np.isin(c.mat, ['serve'])
        tws = np.sin(along / (4.6 * mm) * 2 * math.pi + r * 2); tan_ = ss(-0.15, 0.35, tws) * W * ~ser; S.col[:] = c.mix(S.col, c.lin(0x8a1c12), tan_ * 0.85); S.hgt += W * ~ser * np.abs(np.sin(along / (2.3 * mm) * math.pi + r)) * 0.16 * mm; wd = np.abs(np.sin(along / (0.75 * mm) * math.pi)); S.hgt += ser * wd * 0.10 * mm; S.col *= (1 - ser * (1 - wd) * 0.45)[:, None]; S.rough += W * 0.10; S.col += (W * ss(0.55, 0.8, c.fbm(900, 2, 53)) * 0.03)[:, None]
    # the strips the string flies along, polished; a grey haze on the deck beside them; what hands and boots have rubbed
    SR = c.piece('strips'); S.rough -= SR * 0.06 * c.noise((1500, 1500, 9), 14); D = c.piece('deck'); hz = D * (nh[:, 1] > 0.6) * c.noise((1400, 1400, 12), 15) ** 2; S.col += (hz * 0.05)[:, None]; S.rough -= hz * 0.08
    for who, k_ in (('safety', 0.45), ('claw', 0.3), ('guard', 0.12), ('rail_top', 0.08), ('stirrup', 0.22), ('zoom', 0.1), ('rings', 0.08), ('cam_l', 0.10), ('cam_r', 0.10), ('module_l', 0.16), ('module_r', 0.16), ('keeper', 0.2), ('cablepost', 0.1)): common.polish(c, S, c.piece(who) * k_)
    common.polish(c, S, c.piece('boxbody') * (ss(-0.040, -0.048, z) * 0.45 + near((0, 0.09, 0.0), 0.03) * 0.2)); common.polish(c, S, c.piece('riser') * (ss(-0.468, -0.478, z) * 0.35 + ss(0.030, 0.0225, y) * 0.35 + 0.06))
    common.polish(c, S, c.piece('stirrup') * ss(-0.545, -0.562, z) * 0.5)
    # the outdoors: dust where it settles, mud off the ground up the foot's loop, the front and the pad
    md = (c.piece('stirrup', 'stirsleeve', 'riser', 'pad', 'stirlugs')) * ss(0.56, 0.78, c.fbm((420, 420, 300), 3, 61)) * np.clip(ss(-0.46, -0.56, z) + ss(0.0, -0.06, y) + 0.12, 0, 1) * ss(0.42, 0.68, c.fbm((34, 34, 24), 2, 62)); S.col[:] = c.mix(S.col, c.lin(0x62563f), md * 0.65); S.rough += md * 0.2; S.metal *= 1 - md * 0.7
    du = (big | PL) * ss(0.35, 0.75, c.crev) * (0.4 + 0.6 * c.fbm(120, 3, 52)); S.col[:] = c.mix(S.col, c.lin(0x6f6551), np.clip(du, 0, 1) * 0.28); S.rough += du * 0.12
    PD = c.piece('pad', 'comb', 'foreside', 'bumpertips'); sc2 = PD * ss(0.5, 0.9, c.fbm((500, 1500, 900), 3, 15)) * (0.25 + 0.6 * ss(0.316, 0.324, z)); S.col += (sc2 * 0.025)[:, None]; cb = c.piece('comb') * ss(0.3, 0.9, nh[:, 1]); S.rough -= cb * (0.10 + 0.06 * c.fbm(300, 3, 54)); cg = c.piece('comb') * (c.noise(1100, 55) - 0.5); S.hgt += cg * 0.10 * mm
    # wax and grease: the cams' middles, the cable's slide
    gs = c.piece('cam_l', 'cam_r', 'slide', 'cablerod', 'module_l', 'module_r') * ss(0.45, 0.75, c.crev + c.fbm(260, 2, 56) * 0.4); S.col *= (1 - gs * 0.45)[:, None]; S.rough -= gs * 0.10
    for m in MARKS: common.mark(c, S, m)
    if c.TIER == 0:      # white lines round the turrets' skirts
        for who, o, ax in (('turret_top', (0, 0.1378, 0.015), 1), ('turret_side', (0.0168, 0.121, 0.015), 0)):
            T = c.piece(who); u = p - np.array(o, np.float32); h = u[:, ax]; ang = np.arctan2(u[:, 2], u[:, 0] if ax == 1 else u[:, 1]); t = ang / math.tau * 50; ln = T * (h < 0.0042) * (h > np.where(np.round(t) % 5 == 0, 0.0006, 0.0022)) * ss(0.16, 0.08, np.abs(t - np.round(t))); S.col[:] = c.mix(S.col, c.lin(0xd8d8d2), ln * 0.85)
    common.finish(c, S)
