# THE PUMP SHOTGUN'S SURFACE: what each piece is made of, what's written on it, where it's been held, knocked and fired (paint.py has the tools)
import numpy as np, math
import common
SEED = 412; mm = 1e-3
PIECES = common.pieces_of('beans')
TABLE = {
    'blued': ('blued', 0x2a2b31), 'anod': ('anodised', 0x232427), 'phos': ('phosphate', 0x2e2f31), 'wood': ('wood', 0x5a3823), 'poly': ('moulded', 0x1e1e20), 'web': ('rubber', 0x232420), 'rubber': ('rubber', 0x33201a), 'white': ('moulded', 0xc9c2b0), 'hull': ('moulded', 0x86150f),
    'bolt': ('steel', 0x95979b), 'bare': ('steel', 0x8a8c90), 'bright': ('steel', 0x8b8d91), 'red': ('paint', 0xb3271c), 'brass': ('brass', 0xa98442) }
# what moves on its own, and the point it turns about (the same as beans.py's; on: what it's carried by)
BONES = { 'body': {}, 'act': {}, 'bolt': {}, 'lifter': dict(at=(0, 0.0225, -0.0720)), 'trigger': dict(at=(0, 0.0117, -0.0342)), 'safety': {}, 'release': dict(at=(-0.0102, 0.0050, -0.0620)), 'loop': dict(at=(0, -0.0765, 0.2700)) }
MARKS = [      # (monstor_look.py says what each word means)
    dict(on=['receiver'], face='R', at=(0.0170, 0.0385, -0.0980), h=3.4, text='CANVEY ARMS CO.', cut=0.14, ink=0.30),
    dict(on=['receiver'], face='R', at=(0.0170, 0.0330, -0.0980), h=2.6, text='THE OYSTERCATCHER', cut=0.12, ink=0.25),
    dict(on=['receiver'], face='R', at=(0.0170, 0.0560, -0.0260), h=3.0, text='CA-12', cut=0.12, ink=0.35, font='b'), dict(on=['receiver'], face='L', at=(-0.0170, 0.0560, -0.0180), h=2.6, text='No 12 0412', cut=0.12, ink=0.3, font='b'),
    dict(on=['receiver'], face='R', at=(0.0170, 0.0178, -0.1260), h=2.4, text='LAST ORDERS', cut=0.10, ink=0.2),
    dict(on=['barrel'], face='L', at=(-0.0112, 0.0560, -0.2650), h=2.4, text='12 GA  70 mm', cut=0.07, ink=0.0), dict(on=['cap'], face='L', at=(-0.0150, 0.0250, -0.5900), h=1.8, text=''),
]
MARKS = [m for m in MARKS if m['text']] + [dict(on=['shells'], face='L', at=(-0.0399, 0.0735, -0.1550 + i * 0.0205), h=3.4, text='12', cut=0.0, ink=0.85, font='b') for i in range(6)]

def paint(c, S):
    p, nh, edge = c.p, c.nh, c.edge; x, y, z = p.T; near = lambda a, r: c.ss(r, r * 0.25, np.linalg.norm(p - np.array(a, np.float32), axis=1))
    edge *= 1 - c.piece('receiver', 'barrel', 'rib') * (0.06 + 0.46 * c.ss(0.62, 0.35, c.fbm((60, 60, 34), 3, 31))); edge *= 1 - c.piece('cap', 'collar', 'tubering', 'pins', 'pumpnut', 'carrier') * (0.25 + 0.5 * c.ss(0.66, 0.34, c.fbm((200, 200, 200), 2, 33))); edge *= 1 - c.piece('guard', 'plate', 'release') * (0.35 + 0.5 * c.ss(0.62, 0.38, c.fbm((130, 130, 130), 2, 35))); c.brushed = 0.15; common.base(c, S, TABLE)
    W = c.piece('stock', 'pump'); ST = c.piece('stock'); PU = c.piece('pump')
    # the grip: cut by hand in fine diamonds, a border line round them, the points worn down where a palm goes
    gr = ST * (y < -0.012) * (np.abs(nh[:, 0]) > 0.55); a = 0.22; gy, gz = y * math.cos(a) - z * math.sin(a), z * math.cos(a) + y * math.sin(a)
    ins = np.minimum(np.minimum(-0.0215 - gy, gy + 0.0635), np.minimum(gz + 0.0165, 0.0115 - gz)); k = gr * c.ss(0.0, 0.0006, ins); ln = gr * c.ss(0.0005, 0.0002, np.abs(ins + 0.0011)); f = 1 / (1.7 * mm); tri = lambda v: 1 - 2 * np.abs(v - np.floor(v) - 0.5); pyr = np.minimum(tri((gy * 0.6 + gz) * f), tri((gy * 0.6 - gz) * f)); palm = np.clip(near((0.018, -0.040, 0.004), 0.045) + near((-0.018, -0.040, 0.004), 0.045), 0, 1) * (0.5 + 0.5 * c.fbm(170, 3, 16))
    S.hgt += k * (pyr * 0.42 - 0.34) * mm * (1 - 0.45 * palm) - ln * 0.22 * mm; S.col *= (1 - k * (1 - pyr) * 0.42 - ln * 0.35)[:, None]; S.rough += k * 0.10
    # held for forty years: darker and shinier at the grip, along the comb and round the pump; dents; rubbed ends
    hl = np.clip(ST * (c.ss(0.10, 0.02, z) * c.ss(0.02, -0.02, y) + near((0, 0.052, 0.17), 0.06) * (nh[:, 1] > 0.1)) + PU * 0.45, 0, 1) * (0.45 + 0.55 * c.fbm(90, 3, 17)); S.col *= (1 - hl * 0.30)[:, None]; S.rough -= hl * 0.12
    dn = c.ss(0.77, 0.86, c.fbm((260, 260, 190), 2, 18)) * W; S.hgt -= dn * 0.10 * mm; S.col *= (1 - dn * 0.25)[:, None]; gv = PU * c.ss(0.0220, 0.0212, np.hypot(x, y - 0.029)); S.col *= (1 - gv * 0.45)[:, None]; S.rough += gv * 0.15
    # the steel: bluing thinned to grey where it's carried (under the body, the front of the tube the pump rides on), brown freckles of old rust
    B = c.piece('receiver', 'barrel', 'magtube', 'rib'); car = np.clip(c.piece('receiver') * (near((0, 0.012, -0.12), 0.07) * 0.8 + c.ss(0.0155, 0.0172, np.abs(x)) * 0.25) + c.piece('magtube') * 0.45, 0, 1) * c.ss(0.40, 0.72, c.fbm((130, 130, 30), 4, 19)); S.col[:] = c.mix(S.col, np.array([0.145, 0.145, 0.150], np.float32), car * 0.6); S.worn = np.maximum(S.worn, car * 0.4); S.metal += (1 - S.metal) * car * 0.4
    rs = B * c.ss(0.66, 0.80, c.fbm((900, 900, 900), 2, 20)) * c.ss(0.50, 0.70, c.fbm(40, 3, 24)); S.col[:] = c.mix(S.col, c.lin(0x54331f), rs * 0.55); S.rough += rs * 0.25; S.metal *= 1 - rs * 0.6
    sl = c.piece('magtube') * c.noise((1500, 1500, 7), 14) ** 2; S.col += (sl * 0.06)[:, None]; S.rough -= sl * 0.08      # (long lines where the pump slides)
    for who, q in (('receiver', 0.05), ('guard', 0.22), ('release', 0.45), ('safety', 0.4), ('cap', 0.14), ('clamp', 0.14), ('carrier', 0.10), ('rib', 0.10), ('pumpnut', 0.2), ('plate', 0.12)): common.polish(c, S, c.piece(who) * q)
    R = c.piece('receiver'); common.polish(c, S, R * (near((0.017, 0.057, -0.098), 0.048) * 0.34 + c.ss(0.0165, 0.0135, y) * (z < -0.06) * 0.45))
    # the shells: fine ribs down the plastic, a printed band, brass gone dull; the webbing's weave
    H = c.piece('shells'); zi = z - (-0.1550 + np.round((z + 0.1550) / 0.0205) * 0.0205); an = np.arctan2(x + 0.0298, zi); S.hgt += H * (y < 0.084) * (0.5 + 0.5 * np.cos(an * 34)) * 0.06 * mm; S.rough -= H * 0.16; S.col *= (1 - H * c.ss(0.0850, 0.0846, y) * (np.hypot(x + 0.0298, zi) < 0.0070) * 0.25)[:, None]
    WB = c.piece('clips'); S.hgt += WB * (np.sin(an * 46) * np.sin(y * 2 * math.pi / (1.3 * mm))) * 0.07 * mm; st = WB * c.ss(0.0004, 0.0002, np.abs(np.abs(y - 0.0540) - 0.0072)) * (np.sin(an * 24) > -0.2); S.col += (st * 0.10)[:, None]
    sf = H * c.ss(0.55, 0.85, c.fbm((700, 160, 700), 3, 37)) * c.ss(0.35, 0.7, c.fbm(60, 2, 38)); S.col[:] = c.mix(S.col, np.array([0.42, 0.20, 0.17], np.float32), sf * 0.32); S.rough += sf * 0.22; S.col *= (1 - H * c.ss(0.0660, 0.0630, y) * 0.35)[:, None]      # (scuffed by the webbing, dirty where they go in)
    PD = c.piece('pad'); sc = PD * c.ss(0.5, 0.9, c.fbm((500, 900, 900), 3, 15)) * (0.25 + 0.75 * c.ss(-0.05, -0.08, y)); S.col += (sc * 0.05)[:, None]; S.rough += sc * 0.1; SP = c.piece('spacer'); S.col *= (1 - SP * c.fbm(120, 3, 53) * 0.35)[:, None]
    # soot: the muzzle, the port, the bolt's face; grease in the corners under it
    BR = c.piece('barrel'); so = BR * (c.ss(-0.600, -0.628, z) * (0.35 + 0.5 * c.fbm((300, 300, 60), 3, 33)) + (np.hypot(x, y - 0.056) < 0.0090) * 0.9) + c.piece('bead') * 0.2 + c.piece('bolt') * (0.18 + 0.5 * c.ss(-0.120, -0.150, z)) * c.noise(420, 8) + c.piece('lifter') * 0.3 * c.fbm(200, 3, 9); d = np.sqrt(np.maximum(0, np.abs(y - 0.0575) - 0.0125) ** 2 + np.maximum(0, np.abs(z + 0.098) - 0.036) ** 2); so += R * (x > 0.010) * c.ss(0.016, 0.001, d) * 0.5 * c.ss(0.25, 0.75, c.fbm((240, 240, 90), 3, 6) + 0.2); common.soot(c, S, np.clip(so, 0, 1))
    for m in MARKS: common.mark(c, S, m)
    common.finish(c, S)
