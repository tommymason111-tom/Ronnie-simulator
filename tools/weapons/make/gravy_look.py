# THE MINIGUN'S SURFACE: what each piece is made of, what's written on it, where it's been held, knocked and run hot (paint.py has the tools)
import numpy as np, math
import common, worn
SEED = 161; mm = 1e-3
PIECES = common.pieces_of('gravy')
TABLE = {
    'park': ('phosphate', 0x3b3d3b), 'dark': ('anodised', 0x232426), 'anod': ('anodised', 0x242527), 'phos': ('phosphate', 0x2b2c2e), 'blued': ('blued', 0x33353b), 'alu': ('satin', 0x4b4d4f), 'plate': ('satin', 0x18191b), 'optic': ('satin', 0x1d1e21), 'od': ('paint', 0x383c28), 'poly': ('moulded', 0x222324), 'pack': ('moulded', 0x2b2c2b), 'catch': ('anodised', 0x6a130d), 'green': ('moulded', 0x35e04e), 'hole': ('moulded', 0x060606), 'rubber': ('rubber', 0x18181a),
    'bolt': ('steel', 0x77797d), 'bare': ('steel', 0x85878b), 'bright': ('steel', 0x8b8d91), 'brass': ('brass', 0xa07c36), 'copper': ('copper', 0x99603c), 'glassF': ('coated', 0x4a1a22), 'glassB': ('coated', 0x1b2c38) }
YA = 0.095; BX, BY, BZ = -0.1230, 0.0440, -0.0300; MX, MY = 0.0720, 0.1050; BELT = [(-0.0995, 0.1120), (-0.0998, 0.1245), (-0.0968, 0.1365), (-0.0885, 0.1445), (-0.0765, 0.1440), (-0.0665, 0.1370), (-0.0570, 0.1290)]
# what moves on its own, and the point it turns about (gravy.py's)
BONES = { 'body': {}, 'trigger': dict(at=(0, 0.0482, -0.0472)), 'safety': dict(at=(-0.0552, 0.0560, 0.0060)), 'catch': dict(at=(0, 0.1310, 0.1200)), 'loop': dict(at=(0, 0.0515, 0.1600)), 'barrels': dict(at=(0, 0.0950, -0.4400)), 'sprocket': dict(at=(-0.0680, 0.1240, -0.0400)), 'lid': dict(at=(-0.0555, 0.1535, -0.0400)), 'handle': dict(at=(-0.1290, 0.1190, -0.0300)), 'turret_top': dict(at=(0, 0.2151, 0.0320)), 'turret_side': dict(at=(0.0176, 0.1975, 0.0320)), 'dimmer': dict(at=(-0.0148, 0.1991, 0.0320)) }
for i, (bx, by) in enumerate(BELT): BONES[f'round{i}'] = dict(at=(bx, by, -0.0400))
W = 0xd6d3c6; Y = 0xd8b23a
MARKS = [      # (monstor_look.py says what each word means)
    dict(on=['pack'], face='T', at=(0, 0.1325, 0.1610), h=4.2, text='CANVEY', cut=0.0, ink=0.95, col=W, font='b'), dict(on=['pack'], face='T', at=(0, 0.1325, 0.1695), h=2.9, text='18 PEA-VOLTS', cut=0.0, ink=0.95, col=Y, font='b'),
    dict(on=['tin'], face='L', at=(-0.1560, 0.0560, -0.0300), h=7.5, text='CANVEY ARMS CO.', cut=0.0, ink=0.88, col=Y, font='b'), dict(on=['tin'], face='L', at=(-0.1560, 0.0420, -0.0300), h=11.0, text='200 PEAS', cut=0.0, ink=0.88, col=Y, font='b'), dict(on=['tin'], face='L', at=(-0.1560, 0.0290, -0.0300), h=4.6, text='SERVE HOT   KEEP DRY', cut=0.0, ink=0.86, col=Y), dict(on=['tin'], face='L', at=(-0.1560, 0.0160, -0.0300), h=3.6, text='LOT 6  TIN 12 OF 40', cut=0.0, ink=0.84, col=Y),
    dict(on=['tin'], face='K', at=(-0.1230, 0.0500, 0.0530), h=6.0, text='PEAS', cut=0.0, ink=0.86, col=Y, font='b'),
    dict(on=['plates'], face='L', at=(-0.0550, 0.1398, 0.0730), h=2.6, text='KEEP YOUR TIE CLEAR', cut=0.0, ink=0.86, col=Y, font='b'), dict(on=['plates'], face='L', at=(-0.0550, 0.0930, 0.0750), h=3.6, text='CANVEY ARMS CO.', cut=0.14, ink=0.55, col=W, font='b'), dict(on=['plates'], face='R', at=(0.0550, 0.0930, 0.1020), h=3.4, text='CA-6', cut=0.14, ink=0.55, col=W, font='b'),
    dict(on=['dataplate'], face='R', at=(0.0478, 0.0688, 0.0685), h=2.8, text='CANVEY ARMS CO.', cut=0.08, ink=0.92, col=W, font='b'), dict(on=['dataplate'], face='R', at=(0.0478, 0.0645, 0.0685), h=2.2, text='BIG SPENDER  No 06 0012', cut=0.08, ink=0.92, col=W), dict(on=['dataplate'], face='R', at=(0.0478, 0.0607, 0.0685), h=2.0, text='BILLS MONTHLY', cut=0.08, ink=0.92, col=Y),
    dict(on=['pack'], face='K', at=(0, 0.1196, 0.1900), h=3.8, text='BATTERY', fresh=1, cut=0.0, ink=1.0, col=W, font='b'), dict(on=['pack'], face='K', at=(0, 0.1040, 0.1900), h=2.5, text='CHARGE OVERNIGHT', fresh=1, cut=0.0, ink=1.0, font='b', col=Y), dict(on=['plates'], face='L', at=(-0.0550, 0.0440, 0.0180), h=2.6, text='SAFE', cut=0.0, ink=0.9, col=W, font='b'),
    dict(on=['block'], face='T', at=(0.0, 0.1500, -0.1010), h=5.0, text='CA-6', cut=0.25, ink=0.5, col=W, font='b'), dict(on=['block'], face='T', at=(0.0, 0.1500, -0.0900), h=2.8, text='NO HANDS IN HERE', cut=0.0, ink=0.9, col=Y, font='b'),
    dict(on=['gearcase'], face='R', at=(0.1005, 0.1050, -0.1250), h=3.0, text='OIL', cut=0.0, ink=0.85, col=Y, font='b'),
]

def paint(c, S):
    p, nh, edge = c.p, c.nh, c.edge; x, y, z = p.T; near = lambda a, r: c.ss(r, r * 0.25, np.linalg.norm(p - np.array(a, np.float32), axis=1)); ss = c.ss
    big = c.piece('plates', 'block', 'collar', 'drum', 'gearcase'); TN = c.piece('tin', 'tinlid', 'handlefeet'); MO = c.piece('motor', 'motorcap'); BR = c.piece('barrels')
    edge *= 1 - big * (0.05 + 0.45 * ss(0.62, 0.35, c.fbm((60, 60, 34), 3, 31))); edge *= 1 - MO * (0.25 + 0.5 * ss(0.66, 0.34, c.fbm((200, 200, 200), 2, 33))); edge *= 1 - TN * 0.2; common.base(c, S, TABLE)
    FLAT = c.piece('block', 'plates', 'pack', 'motorcap', 'collar', 'drum', 'gearcase', 'discs', 'lid', 'cheeks'); worn.steady(c, S, FLAT, 0.85); worn.blasted(c, S, c.piece('block', 'plates', 'motorcap', 'lid', 'cheeks')); worn.lens(c, S, np.isin(c.mat, ['glassF', 'glassB']))
    # the block's top: a cover plate let into the front of it, six screws; the join of the back cap. The battery's two halves
    up = c.piece('block') * (nh[:, 1] > 0.8); worn.groove(c, S, up, worn.box2(x, z, -0.0370, 0.0370, -0.1330, -0.0690), 1.0, 0.5, 0.45); worn.screws(c, S, up, x, z, [(sx * 0.0315, q) for sx in (-1, 1) for q in (-0.1275, -0.1010, -0.0745)]); worn.groove(c, S, c.piece('block'), np.abs(z - 0.1060), np.abs(nh[:, 2]) < 0.5, 0.5, 0.4)
    # (the battery's top, the nearest thing to your eye: a panel let into it with its name on, ribs across behind for a thumb to push it home)
    pk = c.piece('pack') * (nh[:, 1] > 0.8); pb = worn.box2(x, z, -0.0270, 0.0270, 0.1535, 0.1755, 0.003); worn.groove(c, S, pk, pb, 1.0, 0.8, 0.45); rz = ((z - 0.1785) / 0.0026) % 1; rib = ss(0.0, 0.25, rz) * ss(0.70, 0.45, rz); rk = pk * (np.abs(x) < 0.0250) * (z > 0.1785) * (z < 0.1863); S.hgt += rk * rib * 0.35 * mm; S.col *= (1 - rk * (1 - rib) * 0.3)[:, None]
    worn.screws(c, S, c.piece('pack') * (nh[:, 2] > 0.8), x, y, [(sx * 0.0300, q) for sx in (-1, 1) for q in (0.0690, 0.1225)], 2.1, 1)
    worn.handled(c, S, c.piece('block', 'plates', 'pack', 'lid'), 1.0, 140); worn.handled(c, S, TN, 0.8, 150, 0.03)
    # the grips: stippled, smoother in the palm; the join of the mould down the middle
    a = 0.44; gy, gz = y * math.cos(a) - z * math.sin(a), z * math.cos(a) + y * math.sin(a); G = c.piece('grip'); FG = c.piece('frontgrip'); palm = np.clip(near((0.012, -0.005, 0.012), 0.05) * 0.6 + near((-0.012, -0.01, 0.0), 0.05) * 0.6, 0, 1)
    f = 1 / (1.5 * mm); u = np.where(G, gy, y); w = np.where(np.abs(nh[:, 0]) > 0.62, np.where(G, gz, z), x); cu, cv = (u + w) * f * 0.72, (u - w) * f * 0.72; stud = ss(0.42, 0.20, np.hypot(cu - np.round(cu), cv - np.round(cv))); k = G * ss(0.0, 0.0012, np.minimum(0.014 - gy, gy + 0.060)) + FG * ss(0.0, 0.0012, np.minimum(0.0150 - y, y + 0.0540))
    S.hgt += k * (stud * 0.34 - 0.24) * mm * (1 - 0.4 * palm); S.col *= (1 - k * (1 - stud) * 0.22)[:, None]; S.rough += G * 0.10 - palm * k * 0.08
    PL = c.piece('grip', 'frontgrip', 'pack', 'catch'); common.seam(c, S, c.piece('grip', 'frontgrip'), np.abs(x), np.abs(nh[:, 0]) < 0.5); common.seam(c, S, c.piece('pack'), np.abs(z - 0.1290), np.abs(nh[:, 2]) < 0.5); S.hgt += PL * (c.noise(2100, 44) - 0.5) * 0.05 * mm; S.rough += PL * (c.fbm(1500, 2, 45) - 0.5) * 0.12
    # the plates: milled, so a faint run of the cutter in the bays and along the flats; the casting of the motor's gear case
    cut = c.piece('plates', 'block') * np.abs(nh[:, 0]) ** 4 * (0.5 + 0.5 * np.sin((z + y * 0.35) / (1.1 * mm) * 2 * math.pi)); S.hgt += cut * 0.010 * mm; S.rough += cut * 0.03; GC = c.piece('gearcase', 'collar'); S.hgt += GC * (c.fbm(900, 3, 46) - 0.5) * 0.10 * mm; S.rough += GC * (c.fbm(700, 2, 47) - 0.5) * 0.14
    # the motor: turned, its outsides rubbed brighter, dust and oil packed between the fins
    rm = np.hypot(x - MX, y - MY); MF = c.piece('motor'); S.hgt += MF * np.sin(z / (0.5 * mm) * math.pi * 2) * 0.006 * mm; dk = MF * ss(0.0296, 0.0268, rm) * (z < 0.040) * (z > -0.100); S.col *= (1 - dk * 0.62)[:, None]; S.rough += dk * 0.25; S.col[:] = c.mix(S.col, c.lin(0x3a3226), dk * ss(0.4, 0.7, c.fbm(160, 3, 48)) * 0.5)
    # the tin: pressed and sprayed; chipped along its edges and round the clasps, rust in the chips, dull where it's slid along walls
    rs = lambda q, t: c.fbm(q, 3, t); ck = rs((420, 420, 360), 88) * 0.7 + c.fbm((90, 90, 60), 2, 89) * 0.45; clasp = np.maximum(near((-0.158, 0.098, -0.090), 0.026), near((-0.158, 0.098, 0.030), 0.026)); low = ss(0.004, -0.018, y); add_ = ss(0.25, 0.85, edge) * 0.22 + clasp * 0.13 + low * 0.14; chip = TN * ss(0.765, 0.785, ck + add_); rim = np.clip(TN * ss(0.742, 0.768, ck + add_) - chip, 0, 1)
    S.hgt += TN * (c.fbm(900, 2, 71) - 0.5) * 0.030 * mm; S.rough += TN * ((c.fbm(120, 3, 72) - 0.5) * 0.16 + 0.06); S.hgt += TN * (c.fbm((34, 34, 34), 2, 73) - 0.5) * 0.9 * mm * (np.abs(nh[:, 0]) > 0.8); S.col[:] = c.mix(S.col, c.lin(0x5d4a34), rim * 0.7)
    slid = TN * (nh[:, 0] < -0.7) * ss(0.52, 0.75, c.fbm((420, 420, 26), 3, 74)) * 0.5; S.col += (slid * 0.030)[:, None]; S.rough -= slid * 0.10
    # hot barrels: a straw and blue bloom towards the front of each, scuffed bare where the discs grip, sooted at the ends
    h = ss(-0.40, -0.68, z + (c.fbm(50, 3, 82) - 0.5) * 0.05)
    for lo, hi, col, amt in ((0.15, 0.5, 0x5e4c34, 0.35), (0.45, 0.75, 0x43323f, 0.35), (0.68, 1.0, 0x29303f, 0.40)): S.col[:] = c.mix(S.col, c.lin(col), BR * np.clip(1 - np.abs(h - (lo + hi) / 2) / ((hi - lo) * 0.7), 0, 1) * amt)
    gp = BR * np.max([ss(0.0125, 0.0085, np.abs(z - q)) for q in (-0.36, -0.53, -0.67)], 0) * ss(0.35, 0.6, c.fbm((300, 300, 200), 3, 83)); common.polish(c, S, gp * 0.6); common.polish(c, S, BR * ss(0.5, 0.8, c.fbm((160, 160, 24), 3, 84)) * 0.16)
    common.soot(c, S, np.clip((BR | c.piece('discs', 'discbolts', 'shaftnut')) * ss(-0.655, -0.700, z) * (0.35 + 0.8 * c.fbm(150, 3, 85)) + c.piece('bores'), 0, 1)); common.soot(c, S, c.piece('spout') * ss(0.030, 0.008, y) * 0.5 * c.fbm(120, 3, 86))
    # the drum runs in the collar: a bright line where they meet, grease squeezed out
    common.polish(c, S, c.piece('drum') * ss(-0.214, -0.208, z) * 0.7); gs = c.piece('drum', 'collar', 'sprocket', 'cheeks') * ss(0.45, 0.72, c.crev + c.fbm(240, 2, 56) * 0.4); S.col *= (1 - gs * 0.5)[:, None]; S.rough -= gs * 0.14
    # brass: dulled unevenly, a dark ring where each link's rubbed
    Bs = c.piece(*[f'case{i}' for i in range(7)], *[f'tip{i}' for i in range(7)]); tn = Bs * ss(0.40, 0.75, c.fbm((240, 240, 90), 3, 87)); S.col *= (1 - tn * 0.35)[:, None]; S.rough += Bs * 0.10 + tn * 0.14; ht = c.piece(*[f'case{i}' for i in range(7)]) * ss(-0.038, -0.050, z); S.col[:] = c.mix(S.col, S.col * np.array([0.80, 0.62, 0.62], np.float32), ht * 0.7)
    for who, k_ in (('safety', 0.45), ('guard', 0.16), ('rail_top', 0.10), ('handle', 0.45), ('lid', 0.16), ('lidcatch', 0.25), ('clasps', 0.30), ('cheeks', 0.20), ('straps', 0.16), ('mouth', 0.45), ('bracket', 0.15), ('discs', 0.20), ('spout', 0.12), ('gripclamp', 0.06), ('packrails', 0.2), ('packcatch', 0.35)): common.polish(c, S, c.piece(who) * k_)
    common.polish(c, S, c.piece('plates') * (near((-0.055, 0.056, 0.02), 0.03) * 0.3 + ss(0.045, 0.036, y) * 0.3 * c.noise(200, 90)))
    sf = c.piece('block', 'pack', 'plates', 'tinlid') * ss(0.50, 0.78, c.fbm((60, 260, 260), 3, 91)) * ss(0.5, 0.9, np.maximum(nh[:, 1], np.abs(nh[:, 0]))) * 0.5; S.col += (sf * 0.014)[:, None]; S.rough += (c.fbm((140, 140, 70), 3, 92) - 0.5) * 0.18 * c.piece('block', 'pack')
    dr = c.piece('discs', 'collar', 'drum') * np.clip(ss(0.35, 0.9, edge) * 0.7 + ss(0.58, 0.8, c.fbm((90, 90, 200), 3, 93)) * 0.25, 0, 1); common.polish(c, S, dr * 0.5)
    md = c.piece('frontgrip', 'gripfoot', 'tin', 'pack', 'grip', 'gripcap', 'spout', 'plates', 'block') * ss(0.55, 0.78, c.fbm((380, 380, 300), 3, 61)) * ss(0.036, -0.022, y) * ss(0.40, 0.66, c.fbm((34, 34, 24), 2, 62)); S.col[:] = c.mix(S.col, c.lin(0x62563f), md * np.where(PL, 0.22, 0.5)); S.rough += md * 0.2; S.metal *= 1 - md * 0.7
    du = (big | PL | TN | c.piece('rail_top', 'cheeks', 'bracket')) * ss(0.35, 0.75, c.crev) * (0.4 + 0.6 * c.fbm(120, 3, 52)); S.col[:] = c.mix(S.col, c.lin(0x6f6551), np.clip(du, 0, 1) * 0.28); S.rough += du * 0.12
    for m in MARKS: common.mark(c, S, m)
    rust = chip * ss(0.45, 0.6, c.fbm(300, 2, 90)); S.col[:] = c.mix(S.col, c.mix(np.broadcast_to(c.lin(0x5b5c5e), S.col.shape), c.lin(0x4f2f1c), rust), chip * 0.95); S.metal += (0.85 * (1 - rust) - S.metal) * chip; S.rough += (0.42 + rust * 0.35 - S.rough) * chip; S.hgt -= chip * 0.10 * mm
    common.finish(c, S)
