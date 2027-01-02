# THE FLAMETHROWER'S SURFACE: what each piece is made of, what's written on it, where it's been held, knocked and burnt (paint.py has the tools)
import numpy as np, math
import common, worn
SEED = 151; mm = 1e-3
PIECES = common.pieces_of('flamer')
TABLE = {
    'od': ('paint', 0x40432e), 'red': ('paint', 0x6d0f0b), 'redlid': ('moulded', 0x6f120d), 'plate': ('satin', 0x1b1c1e), 'anod': ('anodised', 0x232426), 'phos': ('phosphate', 0x303133), 'blued': ('blued', 0x2c2e36), 'poly': ('moulded', 0x232425), 'rubber': ('rubber', 0x19191a), 'hose': ('rubber', 0x1b1b1c), 'strap': ('rubber', 0x202021), 'wire': ('moulded', 0x17171a),
    'bolt': ('steel', 0x7e8084), 'bare': ('steel', 0x85878b), 'bright': ('steel', 0x8b8d91), 'pipe': ('steel', 0x85847f), 'shield': ('blued', 0x3a3836), 'brass': ('brass', 0x8f6f34), 'copper': ('copper', 0x7c5140), 'white': ('moulded', 0xc9c4b4), 'flame': ('moulded', 0x6fb0ff) }
YB, R, TY, RT = 0.062, 0.027, 0.002, 0.033; IY = YB - 0.0235
# what moves on its own, and the point it turns about (flamer.py's)
BONES = { 'body': {}, 'act': {}, 'trigger': dict(at=(0, 0.0392, -0.0472)), 'safety': dict(at=(-0.0158, 0.0385, -0.0040)), 'flip': dict(at=(0.0222, 0.0478, -0.0700)), 'switch': dict(at=(0.0200, 0.0392, -0.0700)), 'sight_r': dict(at=(0, 0.1018, -0.0300)), 'sight_f': dict(at=(0, 0.1018, -0.2200)), 'hasp': dict(at=(-0.0188, 0.0320, -0.1870)), 'pilot': dict(at=(0.0040, 0.0470, -0.5338)), 'needle': dict(at=(0.0400, 0.0020, -0.1880)), 'tap': dict(at=(0, -0.0065, -0.1010)), 'loop': dict(at=(0, 0.0330, 0.0780)) }
W = 0xd6d3c6; Y = 0xd8b23a
MARKS = [      # (monstor_look.py says what each word means)
    dict(on=['tube'], face='T', at=(0, YB + R, 0.0160), h=4.6, text='HOT BIT:', cut=0.0, ink=0.95, col=W, font='b'), dict(on=['tube'], face='T', at=(0, YB + R, 0.0245), h=3.4, text='OTHER END', cut=0.0, ink=0.95, col=W, font='b'),
    dict(on=['tube'], face='L', at=(-R, YB + 0.0060, -0.2120), h=7.0, text='CANVEY ARMS CO.', cut=0.0, ink=0.86, col=W, font='b'), dict(on=['tube'], face='L', at=(-R, YB - 0.0015, -0.2120), h=3.0, text='CA-35  GARDEN HEATER', cut=0.0, ink=0.84, col=W),
    dict(on=['tube'], face='R', at=(R, YB + 0.0060, -0.2450), h=5.0, text='CA-35', cut=0.0, ink=0.86, col=W, font='b'), dict(on=['tube'], face='R', at=(R, YB + 0.0060, -0.0560), h=3.2, text='STAND BEHIND THIS END', cut=0.0, ink=0.84, col=Y, font='b'),
    dict(on=['dataplate'], face='R', at=(R + 0.0013, YB + 0.0068, -0.1650), h=3.4, text='CANVEY ARMS CO.', cut=0.10, ink=0.9, col=W, font='b'), dict(on=['dataplate'], face='R', at=(R + 0.0013, YB + 0.0020, -0.1650), h=2.4, text='MODEL CA-35   No 35 0088', cut=0.08, ink=0.9, col=W), dict(on=['dataplate'], face='R', at=(R + 0.0013, YB - 0.0028, -0.1650), h=2.2, text='NOT FOR TOAST', cut=0.08, ink=0.9, col=Y),
    dict(on=['endcap'], face='K', at=(0, YB + 0.0155, 0.1318), h=3.4, text='CANVEY', cut=-0.30, ink=0.0, font='b'), dict(on=['endcap'], face='K', at=(0, YB - 0.0155, 0.1318), h=2.8, text='THIS END YOU', cut=-0.30, ink=0.0, font='b'), dict(on=['capdisc'], face='K', at=(0, YB + 0.0012, 0.1324), h=3.0, text='TWIST', cut=0.16, ink=0.7, col=W, font='b'), dict(on=['capdisc'], face='K', at=(0, YB - 0.0032, 0.1324), h=2.2, text='TO OPEN', cut=0.12, ink=0.6, col=W, font='b'),
    dict(on=['bottle'], face='L', at=(-RT, TY - 0.0095, -0.1870), h=3.2, text='EYEBROWS', cut=0.0, ink=0.95, col=0x8c1510, font='b'), dict(on=['bottle'], face='L', at=(-RT, TY - 0.0040, -0.1870), h=2.7, text='MIND YOUR', cut=0.0, ink=0.95, col=0x2a2a2a, font='b'),
    dict(on=['housing'], face='L', at=(-0.0160, 0.0400, 0.0190), h=2.2, text='S', cut=0.08, ink=0.9, col=W, font='b'), dict(on=['housing'], face='L', at=(-0.0160, 0.0330, -0.0040), h=2.2, text='F', cut=0.08, ink=0.9, col=0xc22a1c, font='b'), dict(on=['sparkbox'], face='L', at=(-R - 0.0095, YB + 0.0010, 0.0420), h=3.6, text='SPARK', cut=0.0, ink=0.9, col=Y, font='b'),
    dict(on=['dial'], face='R', at=(RT + 0.0063, TY - 0.0042, -0.1800), h=2.6, text='E', cut=0.0, ink=0.95, col=0xa01a12, font='b'), dict(on=['dial'], face='R', at=(RT + 0.0063, TY - 0.0042, -0.1960), h=2.6, text='F', cut=0.0, ink=0.95, col=0x1a1a1a, font='b'),
]

def paint(c, S):
    p, nh, edge = c.p, c.nh, c.edge; x, y, z = p.T; near = lambda a, r: c.ss(r, r * 0.25, np.linalg.norm(p - np.array(a, np.float32), axis=1)); ss = c.ss
    T, BT, SH = c.piece('tube', 'saddle'), c.piece('bottle', 'bottlefoot'), c.piece('shield'); front = ss(-0.40, -0.53, z)
    edge *= 1 - T * (0.10 + 0.45 * ss(0.62, 0.35, c.fbm((60, 60, 34), 3, 31))); edge *= 1 - c.piece('endcap', 'guard', 'housing', 'hose') * 0.5; common.base(c, S, TABLE)
    worn.steady(c, S, c.piece('tube', 'saddle', 'bottle', 'bottlefoot', 'endcap', 'housing', 'bands', 'sparkbox', 'switchbox'), 0.8); worn.blasted(c, S, c.piece('bands', 'sightbases', 'rail_top'), 0.7); worn.handled(c, S, c.piece('tube', 'endcap', 'housing'), 1.0, 145, 0.035); worn.handled(c, S, c.piece('bottle'), 1.0, 155, 0.03)
    # the grips: stippled, smoother in the palm; the join of the mould down the middle
    a = 0.44; gy, gz = y * math.cos(a) - z * math.sin(a), z * math.cos(a) + y * math.sin(a); G = c.piece('grip'); FG = c.piece('frontgrip'); palm = np.clip(near((0.012, -0.005, 0.012), 0.05) * 0.6 + near((-0.012, -0.01, 0.0), 0.05) * 0.6, 0, 1)
    f = 1 / (1.5 * mm); u = np.where(G, gy, y); w = np.where(np.abs(nh[:, 0]) > 0.62, np.where(G, gz, z), x); cu, cv = (u + w) * f * 0.72, (u - w) * f * 0.72; stud = ss(0.42, 0.20, np.hypot(cu - np.round(cu), cv - np.round(cv))); k = G * ss(0.0, 0.0012, np.minimum(0.014 - gy, gy + 0.060)) + FG * ss(0.0, 0.0012, np.minimum(0.0200 - y, y + 0.0380))
    S.hgt += k * (stud * 0.34 - 0.24) * mm * (1 - 0.4 * palm); S.col *= (1 - k * (1 - stud) * 0.22)[:, None]; S.rough += G * 0.10 - palm * k * 0.08
    PL = c.piece('housing', 'grip', 'guard', 'frontgrip', 'switchbox', 'sparkbox', 'leadclips'); common.seam(c, S, c.piece('grip', 'guard', 'housing', 'frontgrip'), np.abs(x), np.abs(nh[:, 0]) < 0.5); S.hgt += PL * (c.noise(2100, 44) - 0.5) * 0.05 * mm; S.rough += PL * (c.fbm(1500, 2, 45) - 0.5) * 0.12
    # the paint: brushed on thick, a run or two, orange peel; patches of it touched up in a slightly different green; bubbled and brown where the heat gets to it
    peel = (c.fbm(900, 2, 71) - 0.5); S.hgt += (T + BT) * peel * 0.030 * mm; S.rough += (T + BT) * ((c.fbm(120, 3, 72) - 0.5) * 0.16 + 0.05); tch = T * ss(0.60, 0.64, c.fbm((34, 34, 22), 3, 73)); S.col[:] = c.mix(S.col, S.col * np.array([0.78, 0.82, 0.84], np.float32), tch); S.rough -= tch * 0.10; S.hgt += tch * 0.02 * mm
    ht = T * ss(-0.265, -0.315, z + (c.fbm(90, 3, 74) - 0.5) * 0.05); S.col[:] = c.mix(S.col, c.lin(0x2c241a), ht * 0.75); S.rough += ht * 0.25; bub = ht * ss(0.60, 0.75, c.noise(1300, 75)); S.hgt += bub * 0.10 * mm
    ck = c.fbm((420, 420, 360), 3, 88) * 0.7 + c.fbm((90, 90, 60), 2, 89) * 0.45; nearb = np.max([ss(0.011, 0.005, np.abs(z - q)) for q in (0.078, -0.125, -0.288, 0.0535, -0.1085)], 0) * ss(0.46, 0.66, c.fbm((48, 48, 48), 2, 97)); chip = np.clip(T * ss(0.790, 0.810, ck + nearb * 0.20 + ss(0.3, 0.9, edge) * 0.2) + BT * ss(0.800, 0.820, ck + ss(-0.012, -0.030, y) * 0.17 + ss(0.3, 0.9, edge) * 0.2), 0, 1); rim = np.clip(T * ss(0.765, 0.790, ck + nearb * 0.20) + BT * ss(0.775, 0.800, ck + ss(-0.012, -0.030, y) * 0.17), 0, 1) - chip
    S.col[:] = c.mix(S.col, c.lin(0x54452f), np.clip(rim, 0, 1) * 0.7)
    # the bottle: a white band painted round it, its ends welded on (a ripple of weld), rubbed to the metal where the hooks grip, a stain down from the tap
    zc = (z + 0.187) / 0.0165; ragged = (c.fbm(500, 2, 76) - 0.5) * 0.06; bd = c.piece('bottle') * ss(1.0, 0.97, np.abs(zc) + ragged) * (1 - ss(0.66, 0.70, c.fbm((240, 240, 200), 3, 77)) * 0.9) * (1 - S.worn); S.col[:] = c.mix(S.col, c.lin(0xc4bfb0), bd * 0.94); S.rough += bd * 0.06
    an = np.arctan2(x, y - TY); wl = c.piece('bottle') * ss(0.0026, 0.0010, np.minimum(np.abs(z + 0.2390), np.abs(z + 0.1340))); S.hgt += wl * (0.5 + 0.5 * np.sin(an * 84 + 2 * c.noise(300, 78))) * 0.22 * mm
    rb = BT * ss(0.0085, 0.0060, np.minimum(np.abs(z + 0.136), np.abs(z + 0.240))) * ss(0.018, 0.028, y) * ss(0.42, 0.55, c.fbm(260, 3, 79)); common.polish(c, S, rb * 0.9); scf = BT * ss(-0.016, -0.028, y) * ss(0.50, 0.62, c.fbm((260, 260, 90), 3, 80)); common.polish(c, S, scf * 0.85)
    st = BT * ss(-0.150, -0.112, z) * ss(0.006, -0.010, y) * (0.3 + 0.7 * c.noise((700, 90, 700), 81)); S.col *= (1 - st * 0.45)[:, None]; S.rough -= st * 0.20
    # straps and hose: woven, in tiny ribs
    ST = c.piece('straps'); S.hgt += ST * np.abs(np.sin(an * RT / (1.1 * mm) * math.pi)) * 0.10 * mm + ST * np.abs(np.sin(z / (0.9 * mm) * math.pi)) * 0.05 * mm; HO = c.piece('hose'); v = (y * 0.72 + z * 0.35) / (1.5 * mm); wv = np.sin((v + x / (2.2 * mm)) * math.pi * 2) * np.sin((v - x / (2.2 * mm)) * math.pi * 2); S.hgt += HO * wv * 0.12 * mm; S.col *= (1 + HO * wv * 0.45)[:, None]
    # the gauge's face: a red end, ticks round it
    D = c.piece('dial'); dy, dz = y - TY, z + 0.188; rr = np.hypot(dy, dz); da = np.arctan2(dz, dy); tk = da / 2.0 * 8; ln = D * (rr > 0.0072) * (rr < 0.0092) * (np.abs(da) < 2.06) * ss(0.16, 0.08, np.abs(tk - np.round(tk))); S.col[:] = c.mix(S.col, c.lin(0x9c1610), D * (rr > 0.0076) * (rr < 0.0094) * (da > 1.30) * (da < 2.06) * 0.9); S.col[:] = c.mix(S.col, c.lin(0x141414), ln * 0.9)
    # hot metal: straw, then purple, then blue along the pipe and the shield, black with soot at the end of it
    Hm = c.piece('pipe', 'shield', 'nut', 'rings') * 1.0; h = ss(-0.33, -0.50, z + (c.fbm(60, 3, 82) - 0.5) * 0.04)
    for lo, hi, col, amt in ((0.15, 0.45, 0x6f5a38, 0.42), (0.42, 0.68, 0x4a3644, 0.38), (0.62, 0.90, 0x2c3446, 0.45)): S.col[:] = c.mix(S.col, c.lin(col), Hm * np.clip(1 - np.abs(h - (lo + hi) / 2) / ((hi - lo) * 0.7), 0, 1) * amt)
    ru = SH * ss(0.58, 0.74, c.fbm((240, 240, 160), 4, 83)) * 0.7; S.col[:] = c.mix(S.col, c.lin(0x4a2a18), ru * 0.7); S.rough += ru * 0.3; S.metal *= 1 - ru * 0.7
    F = c.piece('shield', 'nozzle', 'bore', 'insulator', 'electrode', 'pilotjet', 'burner', 'rings', 'pipe', 'burnerclips'); common.soot(c, S, np.clip(F * (front ** 1.4) * (0.45 + 0.9 * c.fbm((130, 130, 60), 3, 84)) * 0.95 * (1 - c.piece('nozzle', 'burner', 'pilotjet') * 0.93) + c.piece('bore'), 0, 1))
    common.soot(c, S, c.piece('tube', 'sightbases', 'sight_f', 'rail_top', 'gripclamp') * ss(-0.19, -0.31, z) * ss(0.45, 0.75, c.fbm((60, 60, 40), 3, 85)) * 0.45)
    # the brass end and the copper, run hot: still metal under it, browned, a purple bloom, black at the lip; the copper dulled brown with a little green by its clips
    NZ = c.piece('nozzle'); ht2 = NZ * np.clip(ss(-0.495, -0.545, z) * 0.75 + 0.25 * c.fbm(110, 3, 92), 0, 1); S.col[:] = c.mix(S.col, S.col * np.array([0.34, 0.26, 0.24], np.float32), ht2); S.col[:] = c.mix(S.col, c.lin(0x3a2c44), NZ * ss(0.55, 0.72, c.fbm((90, 90, 130), 3, 93)) * 0.45); S.rough += ht2 * 0.14
    CU = c.piece('burner', 'pilotjet'); ox = CU * ss(0.35, 0.68, c.fbm((170, 170, 70), 3, 94)); S.col[:] = c.mix(S.col, S.col * np.array([0.42, 0.38, 0.40], np.float32), ox * 0.85); S.rough += CU * 0.06 + ox * 0.16; vg = CU * ss(0.45, 0.8, c.crev + c.fbm(300, 2, 95) * 0.45) * 0.5; S.col[:] = c.mix(S.col, c.lin(0x47685a), vg); S.metal *= 1 - vg * 0.8; S.rough += vg * 0.25
    bt = c.piece('brass_') if False else c.piece('nozzle', 'hoseends', 'gauge', 'tapblock'); tn = bt * ss(0.45, 0.75, c.crev + c.fbm(200, 3, 86) * 0.4); S.col *= (1 - tn * 0.45)[:, None]; S.rough += tn * 0.15
    for who, k_ in (('safety', 0.4), ('guard', 0.08), ('rail_top', 0.10), ('knob', 0.40), ('hasp', 0.2), ('tap', 0.22), ('flip', 0.12), ('bands', 0.18), ('hooks', 0.22), ('sight_r', 0.10), ('sight_f', 0.10), ('sightbases', 0.08), ('latchbase', 0.2)): common.polish(c, S, c.piece(who) * k_)
    common.polish(c, S, T * near((-0.024, 0.075, 0.03), 0.045) * 0.25 * ss(0.5, 0.7, c.fbm(150, 3, 87)))
    # dust, and the grease of the yard: mud on what's lowest when it's put down
    md = c.piece('frontgrip', 'gripfoot', 'bottle', 'tap', 'endcap', 'grip', 'gripcap', 'straps') * ss(0.55, 0.78, c.fbm((380, 380, 300), 3, 61)) * ss(0.008, -0.034, y) * ss(0.40, 0.66, c.fbm((34, 34, 24), 2, 62)); S.col[:] = c.mix(S.col, c.lin(0x62563f), md * 0.55); S.rough += md * 0.2; S.metal *= 1 - md * 0.7
    du = (T | PL | SH | c.piece('hooks')) * ss(0.35, 0.75, c.crev) * (0.4 + 0.6 * c.fbm(120, 3, 52)); S.col[:] = c.mix(S.col, c.lin(0x6f6551), np.clip(du, 0, 1) * 0.28); S.rough += du * 0.12
    FL = c.piece('pilot'); tip = ss(-0.535, -0.546, z); S.col[:] = np.where(FL[:, None], c.mix(np.broadcast_to(c.lin(0x3f86ff), S.col.shape), c.lin(0xffb040), tip), S.col); S.rough[FL] = 1
    # (the tube behind the sight, the nearest of it to your eye: two painted bands right round, the paint thin and chipped at their edges, as what's stencilled there is)
    tb = c.piece('tube') * np.clip((np.abs(z - 0.0385) < 0.0032) * 1.0 + (np.abs(z - 0.0455) < 0.0014), 0, 1) * ss(0.27, 0.36, c.fbm((420, 420, 300), 3, 171) + 0.5 * (c.fbm(60, 2, 172) - 0.5)); S.col[:] = c.mix(S.col, c.lin(0xa8862a), tb * 0.92); S.rough += tb * 0.05; S.hgt += tb * 0.03 * mm
    for m in MARKS: common.mark(c, S, m)
    rust = chip * ss(0.45, 0.6, c.fbm(300, 2, 90)); S.col[:] = c.mix(S.col, c.mix(np.broadcast_to(c.lin(0x5b5c5e), S.col.shape), c.lin(0x3d2618), rust), chip * 0.95); S.metal += (0.85 * (1 - rust) - S.metal) * chip; S.rough += (0.42 + rust * 0.35 - S.rough) * chip; S.hgt -= chip * 0.10 * mm; S.worn += (1 - S.worn) * chip * 0.0
    wash = T * (0.5 + 0.5 * c.noise((500, 60, 500), 91)) * ss(0.075, 0.040, y) * 0.35; S.col[:] = c.mix(S.col, c.lin(0x3a3326), wash); S.rough += wash * 0.15
    common.finish(c, S)
