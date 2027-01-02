# THE REVOLVER'S SURFACE: what each piece is made of, what's written on it, where it's been held, knocked and fired (paint.py has the tools)
import numpy as np, math
import common
SEED = 644; mm = 1e-3; YB, YC, RC = 0.058, 0.0445, 0.0135
PIECES = common.pieces_of('mustard')
TABLE = {
    'ss': ('steel', 0x95969a), 'polished': ('steel', 0x7f8084), 'bare': ('steel', 0x8b8d91), 'blued': ('blued', 0x25262b), 'case': ('blued', 0x45433f), 'anod': ('anodised', 0x2a2b2e), 'wood': ('wood', 0x4d3324),
    'red': ('paint', 0xc2331f), 'white': ('paint', 0xe4e1d6), 'brass': ('brass', 0xb8924a), 'copper': ('copper', 0xb5704a) }
BONES = { 'body': {}, 'mag': {}, 'act': dict(at=(-0.0090, 0.0205, -0.0300)), 'drum': dict(at=(0, YC, -0.0300), on='act'), 'rod': dict(at=(0, YC, -0.0300), on='drum'), 'cases': dict(at=(0, YC, -0.0300), on='drum'), 'hammer': dict(at=(0, 0.0340, 0.0215)), 'trigger': dict(at=(0, 0.0177, -0.0222)), 'latch': {} }
MARKS = [      # (monstor_look.py says what each word means)
    dict(on=['lug'], face='L', at=(-0.0094, 0.0496, -0.2000), h=4.0, text='CANVEY ARMS CO.', cut=0.24, ink=1.0, col=0x050506, font='b'), dict(on=['lug'], face='R', at=(0.0094, 0.0496, -0.2000), h=4.0, text='THE COLMAN .44', cut=0.24, ink=1.0, col=0x050506, font='b'),
    dict(on=['barrel'], face='L', at=(-0.0112, 0.0590, -0.1150), h=2.9, text='.44  OYSTERFLEET  ESSEX', cut=0.14, ink=1.0, col=0x0a0a0b, font='b'), dict(on=['frame'], face='R', at=(0.0110, 0.0165, -0.0356), h=2.2, text='No 44 0071', cut=0.12, ink=1.0, col=0x0a0a0b, font='b'),
    dict(on=['drum'], face='R', at=(0.0225, 0.0445, -0.0180), h=2.0, text='6', cut=0.05, ink=0.0),
]

blend = lambda a, b, t: a + (b - a) * t
def paint(c, S):
    p, nh, edge = c.p, c.nh, c.edge; x, y, z = p.T; near = lambda a, r: c.ss(r, r * 0.25, np.linalg.norm(p - np.array(a, np.float32), axis=1))
    hd = (c.piece('cases', 'lcases') > 0) * (nh[:, 2] > 0.3); c.shade[hd] = np.maximum(c.shade[hd], 0.85); c.crev[hd] = np.minimum(c.crev[hd], 0.2)      # (the cases' heads: open to the light once it's swung out)
    edge *= 1 - c.piece('rear', 'front', 'latch', 'hammer', 'trigger') * (0.15 + 0.5 * c.ss(0.62, 0.36, c.fbm((180, 180, 180), 2, 31))); c.brushed = 0.35; common.base(c, S, TABLE)
    # brushed along its length, duller in the hollows, hazed by hands; fine scratches; the edges rubbed bright
    F = c.piece('frame', 'sideplate', 'barrel', 'lug', 'rib', 'guard', 'crane'); D = c.piece('drum'); hz = c.fbm((70, 70, 40), 4, 40); ln = c.noise((1900, 1900, 18), 41)
    S.col *= (1 - F * (0.02 + 0.07 * (1 - c.ss(0.35, 0.7, hz)) + 0.12 * (ln - 0.5)))[:, None]; S.rough[:] = blend(S.rough, np.clip(0.33 + 0.07 * (hz - 0.5) + 0.14 * (ln - 0.5), 0.2, 0.7), F * 0.8); S.hgt += F * (ln - 0.5) * 0.006 * mm
    top = c.piece('frame', 'rib') * c.ss(0.7, 0.9, nh[:, 1]) * (y > 0.072); S.col *= (1 - top * 0.35)[:, None]; S.rough += top * 0.22      # (blasted dull on top, so it doesn't dazzle)
    th = np.arctan2(y - YC, x); S.rough[:] = blend(S.rough, np.clip(0.22 + 0.2 * (c.fbm((90, 90, 90), 3, 42) - 0.5), 0.18, 0.5), D * 0.85)
    dr = D * c.ss(0.0012, 0.0006, np.abs(z + 0.0125)) * (np.hypot(x, y - YC) > 0.0222); S.col *= (1 - dr * 0.35)[:, None]; S.rough += dr * 0.10      # (the line its stop rubs all the way round)
    # the hammer and trigger: hardened in the fire, which leaves them straw, brown and blue in clouds
    H = c.piece('hammer', 'trigger'); w = c.fbm((240, 240, 240), 3, 43); w2 = c.fbm((200, 200, 200), 3, 44); hue = np.stack([0.030 + 0.085 * c.ss(0.35, 0.7, w), 0.032 + 0.040 * c.ss(0.3, 0.7, w2), 0.026 + 0.045 * (1 - c.ss(0.35, 0.7, w))], 1).astype(np.float32); S.col[:] = c.mix(S.col, hue, H * 0.9 * (1 - np.clip(S.worn, 0, 1))); S.rough -= H * 0.08
    # the walnut: fine diamonds either side with a border, a plain diamond left round the screw; dark where it's gripped
    G = c.piece('grip'); a = 0.26; sd = np.abs(nh[:, 0]) > 0.45; gy, gz = (y + 0.034) * math.cos(a) - (z - 0.0265) * math.sin(a), (z - 0.0265) * math.cos(a) + (y + 0.034) * math.sin(a); wz = 0.0150 + 0.0020 * np.cos(gy * 60)
    ins = np.minimum(np.minimum(0.0330 - gy, gy + 0.0330), np.minimum(wz - gz, gz + wz)); ins = np.minimum(ins, (np.abs(gy) * 0.75 + np.abs(gz) - 0.0075) * 0.8); k = G * sd * c.ss(0.0, 0.0005, ins); bl = G * sd * c.ss(0.0005, 0.0002, np.abs(ins + 0.0009)); f = 1 / (1.45 * mm); tri = lambda v: 1 - 2 * np.abs(v - np.floor(v) - 0.5); pyr = np.minimum(tri((gy * 0.62 + gz) * f), tri((gy * 0.62 - gz) * f)); palm = np.clip(near((0.017, -0.03, 0.03), 0.04) + near((-0.017, -0.03, 0.03), 0.04), 0, 1) * (0.5 + 0.5 * c.fbm(170, 3, 16))
    S.hgt += k * (pyr * 0.36 - 0.30) * mm * (1 - 0.4 * palm) - bl * 0.2 * mm; S.col *= (1 - k * (1 - pyr) * 0.42 - bl * 0.35)[:, None]; S.rough += k * 0.08; hl = G * (1 - k) * (0.35 + 0.5 * c.fbm(90, 3, 17)); S.col *= (1 - hl * 0.25)[:, None]; S.rough -= hl * 0.14
    dn = G * c.ss(0.78, 0.86, c.fbm((260, 260, 190), 2, 18)); S.hgt -= dn * 0.08 * mm; S.col *= (1 - dn * 0.25)[:, None]
    for who, q in (('guard', 0.3), ('latch', 0.3), ('front', 0.12), ('rear', 0.12), ('loader', 0.15)): common.polish(c, S, c.piece(who) * q)
    # soot: a black ring of it on the cylinder's front face and mouths, the gap it blows out of, the muzzle; brown heat on the steel round both
    r_ = np.hypot(x, y - YC); g = D * (c.ss(-0.0500, -0.0532, z) * 0.75 + c.ss(-0.036, -0.053, z) * 0.28 * c.fbm((300, 300, 120), 3, 33)) + c.piece('frame', 'crane') * np.maximum(c.ss(0.0085, 0.001, np.abs(z + 0.0545)) * c.ss(0.0200, 0.006, np.hypot(x, y - YB)) * 0.75, 0) + c.piece('barrel') * (c.ss(-0.330, -0.350, z) * (0.10 + 0.35 * c.fbm((300, 300, 60), 3, 34)) + (np.hypot(x, y - YB) < 0.0062) * 0.9) + c.piece('lug', 'front') * c.ss(-0.330, -0.350, z) * 0.2 + c.piece('noses') * 0.10 + c.piece('hammer') * c.ss(0.0185, 0.0150, z) * 0.3
    ht = (D * c.ss(-0.040, -0.052, z) + c.piece('barrel') * c.ss(-0.315, -0.345, z)) * 0.45 * c.fbm((160, 160, 90), 3, 35); S.col[:] = c.mix(S.col, np.array([0.22, 0.15, 0.09], np.float32), np.clip(ht, 0, 1)); common.soot(c, S, np.clip(g, 0, 1))
    for m in MARKS: common.mark(c, S, m)
    common.finish(c, S)
