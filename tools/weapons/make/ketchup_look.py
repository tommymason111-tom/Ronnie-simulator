# THE 9MM PISTOL'S SURFACE: what each piece is made of, what's written on it, where it's been held, knocked and fired (paint.py has the tools)
import numpy as np, math
import common
SEED = 92; mm = 1e-3
PIECES = common.pieces_of('ketchup')
TABLE = {
    'slide': ('blued', 0x36373b), 'phos': ('phosphate', 0x2c2d30), 'poly': ('moulded', 0x3b3c38), 'poly2': ('moulded', 0x26272a), 'bare': ('steel', 0x86888c), 'bright': ('steel', 0x8b8d91), 'magsteel': ('satin', 0x2b2c2f),
    'glow': ('paint', 0xb9f0b0), 'followr': ('moulded', 0x9a4a22), 'brass': ('brass', 0xc39a4b), 'copper': ('copper', 0xb9724a) }
# what moves on its own, and the point it turns about (the same as ketchup.py's; on: what it's carried by)
BONES = { 'body': {}, 'act': {}, 'barrel': dict(at=(0, 0.056, -0.135)), 'hammer': dict(at=(0, 0.0440, 0.0420)), 'trigger': dict(at=(0, 0.0252, -0.0345)), 'trigblade': dict(at=(0, 0.0212, -0.0345), on='trigger'), 'slidestop': dict(at=(-0.0112, 0.0330, -0.0030)), 'magbutton': dict(at=(-0.0136, 0.0098, -0.0195)) }
MARKS = [
    dict(on=['slide'], face='L', at=(-0.0120, 0.0553, -0.0560), h=3.2, text='CANVEY ARMS CO.', cut=0.12, ink=0.30),
    dict(on=['slide'], face='L', at=(-0.0120, 0.0500, -0.0560), h=2.0, text='OYSTERFLEET  ESSEX', cut=0.09, ink=0.34),
    dict(on=['slide'], face='L', at=(-0.0120, 0.0531, -0.0100), h=3.6, text='CA-9', cut=0.12, ink=0.45, font='b'),
    dict(on=['slide'], face='R', at=(0.0120, 0.0531, -0.0560), h=2.4, text='MIND YOUR FINGERS', cut=0.10, ink=0.25),
    dict(on=['plate'], face='R', at=(0.0112, 0.0307, -0.0815), h=1.8, text='No 009 117', cut=0.10, ink=0.8, col=0x1b1b1c, font='m'),
    dict(on=['barrel'], face='R', at=(0.0073, 0.0632, -0.0145), h=1.9, text='9 mm  CA', cut=0.07, ink=0.0), dict(on=['barrel'], face='T', at=(0, 0.0700, -0.0145), h=1.7, text='9x19', cut=0.07, ink=0.0, turn=90),
    dict(on=['frame'], face='L', at=(-0.0112, 0.0310, -0.1180), h=2.0, text='CANVEY', cut=-0.20, ink=0.0), dict(on=['magfoot'], face='L', at=(-0.0146, -0.0686, 0.0180), h=1.9, text='9 MM  17', cut=-0.18, ink=0.0, turn=-5), dict(on=['magfoot'], face='R', at=(0.0146, -0.0686, 0.0180), h=1.9, text='9 MM  17', cut=-0.18, ink=0.0, turn=5),
]

def grips(c, S, G, near):
    """the grip's moulded-in roughness: rows of little blunt studs, a plain border left round them, worn flat where a palm's been. Shared with the MACHINE PISTOL"""
    p, nh = c.p, c.nh; x, y, z = p.T; a = 0.255; gy, gz = y * math.cos(a) - z * math.sin(a), z * math.cos(a) + y * math.sin(a)
    top = np.where(np.abs(nh[:, 0]) > 0.55, 0.0035 - 0.25 * (z - 0.003), np.where(nh[:, 2] > 0, 0.004, -0.0075)); ins = (z > -0.0225 + np.maximum(0, -y) * 0.15) * c.ss(0.0, 0.0010, np.minimum(top - y, y + 0.0580 + 0.08 * (z - 0.02))) * (1 - c.ss(0.50, 0.56, np.abs(nh[:, 0])) * c.ss(0.84, 0.78, np.abs(nh[:, 0])))
    f = 1 / (1.55 * mm); u = np.where(np.abs(nh[:, 0]) > 0.66, gz, x); w = gy; cu, cv = (u + w) * f * 0.72, (u - w) * f * 0.72; d = np.hypot(cu - np.round(cu), cv - np.round(cv)); stud = c.ss(0.40, 0.20, d); k = G * ins
    palm = np.clip(near((0.013, -0.012, 0.014), 0.045) + near((-0.013, -0.014, 0.010), 0.04) + near((0, -0.020, 0.030), 0.03), 0, 1) * (0.5 + 0.5 * c.fbm(170, 3, 16))
    S.hgt += k * (stud * 0.34 - 0.26) * mm * (1 - 0.45 * palm); S.col *= (1 - k * (1 - stud) * 0.22)[:, None]; S.rough += G * 0.08 - palm * k * 0.12; S.col *= (1 - G * palm * 0.25)[:, None]; S.col += (k * stud * c.ss(0.5, 0.8, c.edge + c.fbm(300, 2, 18) * 0.5) * 0.010)[:, None]

def wear(c, S):      # (everything the MACHINE PISTOL's has too)
    p, nh = c.p, c.nh; x, y, z = p.T; near = lambda a, r: c.ss(r, r * 0.25, np.linalg.norm(p - np.array(a, np.float32), axis=1))
    c.edge *= 1 - c.piece('slidestop', 'takedown', 'hammer', 'rearsight', 'frontsight', 'extractor', 'pins', 'backplate') * (0.22 + 0.5 * c.ss(0.66, 0.34, c.fbm((240, 240, 240), 2, 33)))      # (small parts are nearly all edge: rubbed here and there, not outlined)
    c.edge *= 1 - c.piece('frame') * (np.abs(nh[:, 0]) > 0.85) * (z > -0.030) * (z < 0.030) * (y > 0.0) * (y < 0.0388)      # (the wall's thin there, past the magazine: not an edge)
    SL = c.piece('slide'); c.edge *= 1 - SL * (0.10 + 0.45 * c.ss(0.62, 0.35, c.fbm((70, 70, 50), 3, 31))); c.edge *= 1 - SL * c.ss(-0.1405, -0.1430, z) * (0.35 + 0.5 * c.ss(0.6, 0.35, c.fbm((160, 160, 160), 2, 39))); c.brushed = 0.22; common.base(c, S, TABLE); grips(c, S, c.piece('frame', 'backstrap'), near); common.seam(c, S, c.piece('frame', 'magfoot'), np.abs(x), (np.abs(nh[:, 0]) < 0.5))
    # the moulding's own grain, as it's left where nobody's gripped it
    F = c.piece('frame', 'backstrap', 'magfoot', 'magbutton'); S.hgt += F * (c.noise(2100, 44) - 0.5) * 0.035 * mm
    # the slide: drawn from a holster a thousand times: its nose and its sides rubbed pale along their length, its back where it's pulled, thumbed smooth
    dr = SL * c.ss(0.55, 0.85, c.noise((900, 1300, 16), 14)) * (np.abs(nh[:, 0]) > 0.5) * c.ss(-0.060, -0.135, z); S.col += (dr * 0.012)[:, None]; S.rough -= dr * 0.05; S.worn = np.maximum(S.worn, dr * 0.12)
    common.polish(c, S, SL * (c.ss(-0.126, -0.143, z) * 0.34 + near((0.012, 0.056, 0.031), 0.03) * 0.30 + near((-0.012, 0.056, 0.031), 0.03) * 0.30 + near((0.008, 0.066, -0.014), 0.026) * 0.3))
    wipe = SL * c.ss(0.48, 0.80, c.fbm((300, 160, 50), 4, 37)); S.col += (wipe * 0.012)[:, None] * np.array([1.05, 1.0, 0.92], np.float32); S.rough += wipe * 0.09 - SL * c.ss(0.55, 0.85, c.fbm((90, 90, 40), 3, 38)) * 0.08
    for who, k in (('slidestop', 0.16), ('takedown', 0.12), ('hammer', 0.22), ('trigger', 0.16), ('rearsight', 0.04), ('frontsight', 0.08), ('extractor', 0.08), ('mag', 0.20)): common.polish(c, S, c.piece(who) * k)
    M = c.piece('mag'); rub = M * c.noise((1400, 12, 1400), 9) ** 3; S.col += (rub * 0.045)[:, None]; S.rough -= rub * 0.12
    # the frame, scuffed at the corners it's put down on: the guard's front, the foot, the rail
    B = c.piece('frame', 'magfoot'); sc = B * c.ss(0.5, 0.9, c.fbm((700, 1500, 700), 3, 15)) * (c.ss(-0.078, -0.085, z) * c.ss(0.018, 0.010, y) * 0.9 + c.ss(-0.060, -0.066, y) * 0.9 + c.ss(0.0225, 0.0207, y) * c.ss(-0.09, -0.095, z) * 0.9 + 0.12); S.col += (sc * 0.045)[:, None]; S.rough += sc * 0.12
    # soot at the nose, round the port, on the barrel's hood; the barrel browned where it's run hot and ringed where the slide rides it
    so = SL * c.ss(-0.1385, -0.1432, z) * c.ss(0.016, 0.007, np.hypot(x, y - 0.056)) * (0.55 + 0.5 * c.fbm((320, 320, 200), 3, 3)) + c.piece('barrel') * c.ss(-0.140, -0.1445, z) * 0.55 * c.noise(500, 4); d = np.sqrt(np.maximum(0, np.abs(z + 0.0144) - 0.016) ** 2 + np.maximum(0, 0.0600 - y) ** 2); so += SL * (x > 0) * c.ss(0.016, 0.002, d) * 0.5 * c.ss(0.25, 0.75, c.fbm((260, 260, 120), 3, 6) + 0.2)
    BR = c.piece('barrel'); so += BR * (np.hypot(x, y - 0.056) < 0.00485) * (z < -0.034) * 0.92; so += BR * c.ss(-0.012, 0.001, z) * (z > -0.033) * 0.35 + BR * c.ss(0.55, 0.9, c.fbm((200, 200, 300), 3, 7)) * 0.22 + c.piece('rod', 'spring', 'sear', 'rails') * 0.3; ht = BR * (z < -0.034) * c.ss(0.3, 0.8, c.fbm((60, 60, 30), 2, 17)); S.col[:] = c.mix(S.col, S.col * np.array([1.25, 1.0, 0.80], np.float32), ht * 0.7); common.soot(c, S, np.clip(so, 0, 1))
def paint(c, S):
    wear(c, S)
    for m in MARKS: common.mark(c, S, m)
    # a stripe of red paint on the magazine's foot, its owner's
    F = c.piece('magfoot'); x, y, z = c.p.T; k = F * c.ss(0.0, 0.0006, 0.0022 - np.abs(z - 0.0375)) * (np.abs(c.nh[:, 0]) > 0.5) * c.ss(0.30, 0.5, c.fbm(520, 2, 11)); S.col[:] = c.mix(S.col, c.lin(0xa8281c), k * 0.85); S.rough += k * 0.05
    common.finish(c, S)
