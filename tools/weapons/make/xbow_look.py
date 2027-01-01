# THE CROSSBOW'S SURFACE: what each piece is made of, what's written on it, where it's been held, knocked and drawn (paint.py has the tools)
import numpy as np, math
import common
SEED = 171; mm = 1e-3
PIECES = common.pieces_of('xbow')
TABLE = {
    'anod': ('anodised', 0x25262a), 'deck': ('anodised', 0x292a2d), 'phos': ('phosphate', 0x2f3032), 'bright': ('steel', 0x8b8d91), 'poly': ('moulded', 0x33342b), 'rubber': ('rubber', 0x1a1a1b), 'optic': ('satin', 0x1b1c1f),
    'wood': ('wood', 0x6b4322), 'cord': ('rubber', 0x24211c), 'wind': ('rubber', 0x8c1f17), 'carbon': ('moulded', 0x17181a), 'yellow': ('moulded', 0xd6a416), 'white': ('moulded', 0xcfcabd), 'glassF': ('coated', 0x3a1f4e), 'glassB': ('coated', 0x14302c) }
SIDE = lambda s: -1 if s == 'l' else 1
# what moves on its own, and the point it turns about (the same as xbow.py's; on: what it's carried by)
BONES = { 'body': {}, 'mag': {}, 'claw': dict(at=(0, 0.0640, -0.0380)), 'safety': dict(at=(0, 0.0770, 0.0560)), 'trigger': dict(at=(0, 0.0362, -0.0532)),
    **{f'{n}_{s}': dict(at=(SIDE(s) * x, 0.068, z), **o) for s in 'lr' for n, x, z, o in (('limb', 0.046, -0.449, {}), ('wheel', 0.175, -0.372, dict(on=f'limb_{s}')), ('string', 0.1617, -0.3474, {}), ('cable', 0.1690, -0.3860, {}))} }
MARKS = [
    dict(on=['housing'], face='L', at=(-0.0208, 0.0610, 0.0350), h=3.2, text='CANVEY ARMS CO.', cut=0.14, ink=0.5), dict(on=['housing'], face='L', at=(-0.0208, 0.0550, 0.0350), h=2.3, text='OYSTERFLEET  ESSEX', cut=0.10, ink=0.4), dict(on=['housing'], face='L', at=(-0.0208, 0.0480, 0.0350), h=2.8, text='CA-X1', cut=0.12, ink=0.6, font='b'),
    dict(on=['housing'], face='R', at=(0.0208, 0.0570, 0.0330), h=3.0, text='SAY NOTHING', cut=0.12, ink=0.5), dict(on=['housing'], face='L', at=(-0.0220, 0.0835, 0.0330), h=2.2, text='S', cut=0.10, ink=0.95, font='b'), dict(on=['housing'], face='L', at=(-0.0220, 0.0690, 0.0735), h=2.2, text='F', cut=0.10, ink=0.95, font='b', col=0xc22a1c),
    dict(on=['riser'], face='L', at=(-0.0437, 0.0680, -0.4440), h=3.6, text='175', cut=0.10, ink=0.7, font='b'), dict(on=['riser'], face='R', at=(0.0437, 0.0680, -0.4440), h=3.6, text='175', cut=0.10, ink=0.7, font='b'),
    dict(on=['scope'], face='L', at=(-0.0205, 0.1210, -0.1000), h=2.0, text='CANVEY 4x32', cut=0.0, ink=0.85),
    dict(on=['stock'], face='L', at=(-0.0188, 0.0000, 0.1480), h=2.4, text='KEEP YOUR THUMB DOWN', cut=-0.15, ink=0.0),
]

def paint(c, S):
    p, nh, edge = c.p, c.nh, c.edge; x, y, z = p.T; ax = np.abs(x); near = lambda a, r: c.ss(r, r * 0.25, np.linalg.norm(p - np.array(a, np.float32), axis=1))
    big = c.piece('housing', 'deck', 'riser'); edge *= 1 - big * 0.5 * c.ss(0.62, 0.35, c.fbm((60, 60, 34), 3, 31)); edge *= 1 - c.piece('capT', 'capR', 'capL', 'wheel_l', 'wheel_r', 'rail') * (0.3 + 0.4 * c.ss(0.66, 0.34, c.fbm((200, 200, 200), 2, 33))); common.base(c, S, TABLE)
    # the limbs: thin boards glued up, pale and dark in turn, lacquered; a black face glued on front and back. The boards bend with them, so they're measured off the limb's own line
    W = c.piece('limb_l', 'limb_r'); ux, uz = np.array([0.1497, 0.0887]) / math.hypot(0.1497, 0.0887); t = ((ax - 0.0345) * ux + (z + 0.4555) * uz) / math.hypot(0.1497, 0.0887); w = -(ax - 0.0345) * uz + (z + 0.4555) * ux + 0.0060 * np.sin(np.clip(t, 0, 1) * math.pi); half = (0.0115 - 0.0040 * np.sin(np.clip(t * 1.15, 0, 1) * math.pi) ** 1.3) / 2; u = np.clip(w / half * 0.5 + 0.5, 0, 1) * 7; n = np.floor(np.clip(u, 0, 6.99)); tone = np.array([0.10, 1.25, 0.62, 1.35, 0.70, 1.20, 0.10], np.float32)[n.astype(int)]
    gr = c.fbm((500, 700, 30), 3, 71); face = (np.abs(w) > half * 0.93); base_ = c.lin(0x8a5a30)[None, :] * (tone * (0.80 + 0.42 * gr))[:, None]; blk = c.lin(0x1c1a18)[None, :] * np.ones((len(p), 1), np.float32); col = np.where(((n == 0) | (n == 6) | face)[:, None], blk, base_); ln = c.ss(0.10, 0.03, np.abs(u - np.round(u))) * (c.TIER == 0)
    k = W > 0; S.col[k] = (col * (1 - 0.35 * ln)[:, None])[k]; S.rough[k] = (0.30 + 0.20 * c.fbm(90, 3, 72) + 0.10 * gr)[k]; S.hgt[k] = (-ln * 0.02 * mm)[k]; ch = W * c.ss(0.45, 0.8, edge) * c.ss(0.5, 0.75, c.fbm((90, 90, 90), 3, 73)); S.col[:] = c.mix(S.col, c.lin(0xa98556), ch * 0.7); S.rough += ch * 0.25
    # the grip: stippled, worn smoother in the palm
    a = 0.44; gy, gz = y * math.cos(a) - z * math.sin(a), z * math.cos(a) + y * math.sin(a); G = c.piece('grip'); palm = np.clip(near((0.012, -0.005, 0.012), 0.05) * 0.6 + near((-0.012, -0.01, 0.0), 0.05) * 0.6, 0, 1)
    f = 1 / (1.5 * mm); q = np.where(np.abs(nh[:, 0]) > 0.62, gz, x); cu, cv = (gy + q) * f * 0.72, (gy - q) * f * 0.72; stud = c.ss(0.42, 0.20, np.hypot(cu - np.round(cu), cv - np.round(cv))); k = G * c.ss(0.0, 0.0012, np.minimum(0.014 - gy, gy + 0.060))
    S.hgt += k * (stud * 0.34 - 0.24) * mm * (1 - 0.4 * palm); S.col *= (1 - k * (1 - stud) * 0.24)[:, None]; S.rough += G * 0.10 - palm * k * 0.08; common.seam(c, S, G | c.piece('stock', 'forend'), ax, np.abs(nh[:, 0]) < 0.5)
    PL = c.piece('stock', 'forend', 'grip', 'cheek'); S.hgt += PL * (c.noise(1900, 44) - 0.5) * 0.045 * mm; hand = c.piece('forend') * c.ss(0.03, 0.0, y) * c.ss(0.075, 0.03, np.abs(z + 0.245)); S.rough -= hand * 0.14; S.rough -= c.piece('cheek') * c.ss(0.3, 0.9, nh[:, 1]) * 0.14
    # the cord: wax worn off it, a little fuzz; the winding round its middle, thread by thread, blackened where it's gripped
    CO = c.piece('string_l', 'string_r', 'cable_l', 'cable_r'); S.col *= (1 + CO * (c.noise((900, 900, 900), 21) - 0.5) * 0.5)[:, None]; S.rough -= CO * 0.14 * c.noise(300, 22)
    SV = c.piece('serve_l', 'serve_r'); th = np.hypot(x, z + 0.049) / (0.55 * mm); rd = np.abs(th - np.round(th)) * 2; S.hgt += SV * (1 - rd ** 2) * 0.16 * mm; S.col *= (1 - SV * c.ss(0.6, 1.0, rd) * 0.55)[:, None]; S.col[:] = c.mix(S.col, c.lin(0x1c1512), SV * c.ss(0.012, 0.004, np.hypot(x, z + 0.049)) * 0.75)
    # where the string runs: the top of the deck rubbed through to bare metal each side of the groove
    D = c.piece('deck'); run = D * c.ss(0.0625, 0.0634, y) * (nh[:, 1] > 0.8); st = c.noise((2200, 2200, 14), 9); r_ = run * np.clip(0.55 + 0.9 * (st - 0.5) + 0.5 * (c.fbm((60, 60, 20), 3, 24) - 0.5), 0, 1) * c.ss(-0.395, -0.36, z); common.polish(c, S, r_ * 0.7); S.rough += run * st * 0.12
    for who, k_ in (('safety', 0.4), ('guard', 0.12), ('rail', 0.06), ('stirrup', 0.30), ('wheel_l', 0.10), ('wheel_r', 0.10), ('rings', 0.08), ('rodpost', 0.1)): common.polish(c, S, c.piece(who) * k_ * (0.5 + c.fbm(120, 2, 25)))
    common.polish(c, S, c.piece('stirrup') * c.ss(-0.50, -0.56, z) * 0.5 + c.piece('housing') * near((0.022, 0.05, 0.02), 0.03) * 0.25)
    wipe = big * c.ss(0.46, 0.80, c.fbm((240, 120, 26), 4, 37)); S.col += (wipe * 0.009)[:, None]; S.rough += wipe * 0.10
    sc = c.piece('pad', 'stock', 'forend') * c.ss(0.5, 0.9, c.fbm((500, 1500, 900), 3, 15)) * (c.ss(0.0, -0.06, y) * 0.5 + c.ss(0.318, 0.324, z) * 0.5 + c.piece('forend') * c.ss(0.002, -0.004, y) * 0.5 + 0.08); S.col += (sc * 0.05)[:, None]; S.rough += sc * 0.12
    # mud: it's stood on its stirrup in the wet
    md = c.piece('stirrup', 'sleeve', 'riser', 'pad', 'stock', 'forend', 'rodpost') * c.ss(0.56, 0.78, c.fbm((420, 420, 300), 3, 61) + 0.22 * c.ss(-0.47, -0.55, z)) * np.clip(c.ss(0.2, -0.5, nh[:, 1]) + c.ss(-0.48, -0.53, z), 0, 1); S.col[:] = c.mix(S.col, c.lin(0x5e5240), md * 0.5); S.rough += md * 0.25
    du = (big | PL) * c.ss(0.35, 0.75, c.crev) * (0.4 + 0.6 * c.fbm(120, 3, 52)); S.col[:] = c.mix(S.col, c.lin(0x6f6551), np.clip(du, 0, 1) * 0.28)
    # the bolt's shaft: woven, a printed band near its tail, scuffed by the channel
    SH = c.piece('shaft'); an = np.arctan2(y - 0.068, x) * 0.0045 / mm; zz = z / mm; wv = ((np.floor((an + zz) / 1.5) + np.floor((an - zz) / 1.5)) % 2); S.col *= (1 + SH * (wv * 0.5 - 0.1))[:, None]; S.rough -= SH * 0.22; bd = SH * ((np.abs(z + 0.175) < 0.007) | (np.abs(z + 0.190) < 0.0015)); S.col[:] = c.mix(S.col, c.lin(0xcfcabd), bd * 0.9)
    V = c.piece('vane_w', 'vanes_y'); S.rough -= V * 0.1; S.col *= (1 - V * 0.25 * c.fbm((300, 300, 60), 3, 26))[:, None]
    for m in MARKS: common.mark(c, S, m)
    common.finish(c, S)
