# THE BATTLE RIFLE, piece by piece: the ASSAULT RIFLE's own family (monstor.py), bigger: a longer guard and a heavy fluted barrel, a brake on its end,
# a squared scope with a prism in it, a skeleton stock with a cheek rest on posts, a straight steel magazine (baguette_look.py: what it's made of)
from shape import *
import shape as S, monstor as M
YB, TOP, ZF, ZM = 0.07, 0.098, -0.50, -0.58          # the game's own numbers, as are the muzzle (-0.64), the scope (0.13) and the butt (0.31)
M.ZF, M.ZM = ZF, ZM
M.CURVE = [(-0.0892, 0.0500), (-0.0892, 0.0000), (-0.0895, -0.0350), (-0.0905, -0.0700), (-0.0915, -0.0880)], [(-0.1565, -0.0820), (-0.1555, -0.0650), (-0.1545, -0.0300), (-0.1540, 0.0000), (-0.1540, 0.0500)]
M.F_IRON = (-0.4780, 0.0340, True)
hexhead, knurled, HG, hg, strip, curve = M.hexhead, M.knurled, M.HG, M.hg, M.strip, M.curve

# ---- the front: seven long windows a side, a rib of round holes along each slanting top flat
def handguard():
    z0 = -0.1640; o = runz(HG, z0, ZF, b=0.0009)
    if S.Q == 2: return o
    o = cut(o, runz(hg(0.0026), z0 + 0.01, ZF - 0.01))
    for i in range(7):
        a = -0.1880 - i * 0.0440; b = a - 0.0340
        for sx in (-1, 1): o = cut(o, slotcut(sx * 0.0215, 0.0653, a, b, 0.0076, 0.008))
        if i < 6 or S.Q <= 0: o = cut(o, slotcut(0, 0.0365, a, b, 0.0076, 0.008, 'y'))
    if S.Q <= 0:
        for sx in (-1, 1):
            for i in range(14): o = cut(o, place(cyl(0.0030, 0.02, (0, 0, 0), 'x', ch=0, n=seg(28, 10)), (sx * 0.0166, 0.0825, -0.1900 - i * 0.0220), (0, 0, sx * 0.594)))
        for sx in (-1, 1): o = cut(o, ext([(ZF + 0.0060, 0.0480, 0.002), (ZF - 0.01, 0.0480), (ZF - 0.01, 0.0560), (ZF + 0.0060, 0.0560, 0.002)], 0.06, 0)) if sx > 0 else o
    return o
def barrel():
    o = lathe([(0.0039, -0.1600), (0.0135, -0.1600), (0.0135, -0.1950, 0.002), (0.0112, -0.2000, 0.002), (0.0110, -0.5700), (0.0100, -0.5715, 0.0006), (0.0082, -0.5720), (0.0082, ZM - 0.004), (0.0039, ZM - 0.004)], (0, YB, 0), ring=True, n=seg(96, 48, 20, 9))
    if S.Q > 0: return o
    for i in range(8): a = (i + 0.5) / 8 * math.tau; o = cut(o, place(hull([(0.0130, s * 0.0024, z) for s in (-1, 1) for z in (-0.5040, -0.5640)] + [(0.0094, s * 0.0008, z) for s in (-1, 1) for z in (-0.5085, -0.5595)], b=0.0005 if fine() else 0), (0, YB, 0), (0, 0, a)))
    return o
def gasblock():
    o = lathe([(0.0108, -0.4300), (0.0142, -0.4300, 0.0008), (0.0142, -0.4120, 0.0008), (0.0108, -0.4120)], (0, YB, 0), ring=True); return add(o, box(0.0100, 0.0090, 0.0180, (0, 0.0850, -0.4210), b=0.0010))
def gastube(): return cyl(0.0024, 0.255, (0, 0.0853, -0.285), n=seg(24, 10, 5))
def washer(): return tube(0.0112, 0.0080, ZM, ZM + 0.0042, (0, YB, 0), ch=0.0008)
def brake():      # three ports a side, each leaning back, its front face dished
    o = runz([(x * 0.0125, YB + y * 0.0118, 0.004) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], ZM, -0.6400, b=0.0012, bs=seg(4, 2, 1))
    if S.Q == 2: return o
    for i in range(3): z = ZM - 0.0170 - i * 0.0145; o = cut(o, hull([(x, YB + y, z + s * 0.0034 + abs(x) * 0.22) for x in (-0.016, 0.0) for y in (-0.0078, 0.0078) for s in (-1, 1)], b=0.0009 if S.Q < 1 else 0), hull([(x, YB + y, z + s * 0.0034 + abs(x) * 0.22) for x in (0.016, 0.0) for y in (-0.0078, 0.0078) for s in (-1, 1)], b=0.0009 if S.Q < 1 else 0))
    o = cut(o, lathe([(0, -0.66), (0.0076, -0.66), (0.0076, -0.6400), (0.0048, -0.6370), (0.0048, ZM + 0.01), (0, ZM + 0.01)], (0, YB, 0)))
    if fine():
        for sx in (-1, 1): o = cut(o, box(0.003, 0.0140, 0.0080, (sx * 0.0128, YB, ZM - 0.0060)))
        for i in range(2): o = cut(o, cyl(0.0016, 0.006, (0, YB + 0.0118, ZM - 0.0240 - i * 0.0145), 'y', ch=0))
    return o

# ---- the scope: a squared body with a prism in it, on its own mount; a ribbed bell in front, a rubber cup behind, two capped turrets
SY, SZ = 0.130, -0.030
R = lambda: seg(96, 32, 18, 9)
def prism():
    o = loft([[(x, y, z) for x, y in superell(0, SY + dy, hw, hh, e, seg(80, 32, 16, 8))] for z, dy, hw, hh, e in ((0.0120, 0, 0.0140, 0.0140, 2.2), (0.0060, 0, 0.0160, 0.0160, 3.5), (-0.0020, 0, 0.0172, 0.0172, 4.5), (-0.0560, 0, 0.0172, 0.0172, 4.5), (-0.0680, 0, 0.0165, 0.0165, 3.0), (-0.0760, 0, 0.0168, 0.0168, 2.0))])
    if S.Q == 2: return add(o, lathe([(0, -0.0740), (0.0190, -0.0780), (0.0190, -0.1200), (0, -0.1200)], (0, SY, 0), n=R()))
    o = add(o, lathe([(0, 0.0000), (0.0146, 0.0000), (0.0146, 0.0300, 0.0006), (0, 0.0300)], (0, SY, 0), n=R()), lathe([(0, -0.0720), (0.0168, -0.0730), (0.0192, -0.0800, 0.002), (0.0192, -0.1120), (0.0200, -0.1125, 0.0005), (0.0200, -0.1200, 0.0008), (0, -0.1200)], (0, SY, 0), n=R()))
    o = add(o, lathe([(0, 0.010), (0.0094, 0.010), (0.0094, 0.0200, 0.0008), (0, 0.0200)], (0, SY, SZ), 'y'), lathe([(0, 0.010), (0.0094, 0.010), (0.0094, 0.0200, 0.0008), (0, 0.0200)], (0, SY, SZ), 'x'))
    o = cut(o, lathe([(0, -0.13), (0.0172, -0.13), (0.0160, -0.1060), (0, -0.1060)], (0, SY, 0), n=R()), lathe([(0, 0.04), (0.0120, 0.04), (0.0120, 0.0200), (0, 0.0200)], (0, SY, 0), n=R()))
    if S.Q <= 0:
        for i in range(5): z = -0.0850 - i * 0.0050; o = cut(o, lathe([(0.0184, z), (0.021, z), (0.021, z - 0.0020), (0.0184, z - 0.0020)], (0, SY, 0), ring=True, n=R()))
        for sx in (-1, 1): o = cut(o, ext([(-0.0480, SY - 0.0095, 0.002), (-0.0120 if sx < 0 else -0.0440, SY - 0.0095, 0.002), (-0.0120 if sx < 0 else -0.0440, SY + 0.0075, 0.002), (-0.0480, SY + 0.0075, 0.002)], 0.0012, sx * 0.0173))
    return o
def eyecup():
    o = lathe([(0.0132, 0.0260), (0.0154, 0.0265, 0.0006), (0.0160, 0.0330, 0.001), (0.0160, 0.0385, 0.0008), (0.0142, 0.0420, 0.0008), (0.0116, 0.0420), (0.0116, 0.0300), (0.0132, 0.0290)], (0, SY, 0), ring=True, n=R())
    return cut(o, *[lathe([(0.0154, z), (0.018, z), (0.018, z - 0.0011), (0.0154, z - 0.0011)], (0, SY, 0), ring=True, n=R()) for z in (0.0380, 0.0358, 0.0336)]) if fine() else o
def cap_top(): return place(knurled(0.0086, 0.0058, 28), (0, SY + 0.0200, SZ), (-math.pi / 2, 0, 0))
def cap_side(): return place(knurled(0.0086, 0.0058, 28), (0.0200, SY, SZ), (0, math.pi / 2, 0))
def dial(): return place(knurled(0.0100, 0.0062, 34, 0.0008), (-0.0170, SY, SZ + 0.006), (0, -math.pi / 2, 0))
def lens_front(): return lathe([(0, -0.1085), (0.0166, -0.1072), (0.0166, -0.1050), (0, -0.1050)], (0, SY, 0))
def lens_back(): return lathe([(0, 0.0235), (0.0119, 0.0225), (0.0119, 0.0205), (0, 0.0205)], (0, SY, 0))
def mount():
    o = runz([(-0.0132, TOP - 0.0052, 0.001), (0.0132, TOP - 0.0052, 0.001), (0.0132, TOP + 0.0058, 0.0015), (0.0105, TOP + 0.0085, 0.002), (0.0105, SY - 0.0150), (-0.0105, SY - 0.0150), (-0.0105, TOP + 0.0085, 0.002), (-0.0132, TOP + 0.0058, 0.0015)], SZ + 0.0270, SZ - 0.0290, b=0.0009)
    o = cut(o, runz([(-0.0108, TOP - 0.009), (0.0108, TOP - 0.009), (0.0108, TOP - 0.0032), (0.0084, TOP - 0.0002), (-0.0084, TOP - 0.0002), (-0.0108, TOP - 0.0032)], SZ + 0.05, SZ - 0.05))
    return cut(o, *[ext([(SZ + b, TOP + 0.0095, 0.0015), (SZ + a, TOP + 0.0095, 0.0015), (SZ + a + 0.002, SY - 0.0180, 0.0015), (SZ + b - 0.002, SY - 0.0180, 0.0015)], 0.05) for a, b in ((-0.0250, -0.0040), (0.0020, 0.0230))]) if S.Q < 1 else o
def mountnuts(): return join(*[lathe([(0, 0), (0.0052, 0), (0.0052, 0.0044, 0.0006), (0.0026, 0.0052), (0, 0.0052)], (0.0130, TOP + 0.0006, SZ + dz), 'x', n=6 if S.Q > 0 else 6) for dz in (0.0150, -0.0160)])

# ---- the stock: a frame you can see through, a cheek rest up on two posts with a wheel to set it, a rubber pad
def stock():
    zb = 0.2960; o = ext([(0.1560, 0.0900, 0.004), (0.2300, 0.0900, 0.004), (0.2420, 0.0960, 0.006), (zb, 0.1020, 0.003), (zb, -0.0330, 0.004), (0.2740, -0.0330, 0.008), (0.2160, 0.0360, 0.014), (0.1600, 0.0440, 0.008)], 0.0340, b=0.0055, bs=seg(7, 4, 2, 1))
    if S.Q == 2: return cut(o, ext([(0.2260, 0.0440), (0.2800, 0.0440), (0.2800, -0.0140)], 0.06))
    o = cut(o, lathe([(0, 0.10), (0.0150, 0.10), (0.0150, 0.270), (0, 0.270)], (0, YB, 0)), box(0.0102, 0.0140, 0.12, (0, 0.0560, 0.205)), ext([(0.2200, 0.0440, 0.006), (0.2810, 0.0440, 0.006), (0.2810, -0.0160, 0.006), (0.2740, -0.0190, 0.005)], 0.06), box(0.0190, 0.02, 0.0950, (0, 0.1000, 0.2160), b=0.002))
    if fine():
        for sx in (-1, 1): o = cut(o, ext([(0.1720, 0.0560, 0.002), (0.2840, 0.0560, 0.002), (0.2840, 0.0830, 0.003), (0.1720, 0.0830, 0.003)], 0.0024, sx * 0.0172)); o = cut(o, *[box(0.004, 0.0014, 0.0700, (sx * 0.0162, 0.0610 + i * 0.0050, 0.2400)) for i in range(4)])
    return o
def cheek():
    o = loft([[(x, y, z) for x, y in superell(0, 0.0975 + dy, hw, hh, 3.0, seg(64, 32, 14, 7))] for z, dy, hw, hh in ((0.1660, -0.002, 0.0120, 0.0075), (0.1700, -0.0005, 0.0165, 0.0100), (0.1900, 0.0005, 0.0178, 0.0108), (0.2450, 0.0015, 0.0178, 0.0108), (0.2660, 0.001, 0.0165, 0.0100), (0.2700, 0.0, 0.0120, 0.0078))]); return cut(o, box(0.05, 0.02, 0.2, (0, 0.0812, 0.22)))
def posts(): return join(*[cyl(0.0030, 0.0200, (0, 0.0880, z), 'y') for z in (0.1850, 0.2450)])
def wheel(): return place(knurled(0.0082, 0.0054, 24, 0.0008), (0.0170, 0.0700, 0.2120), (0, math.pi / 2, 0))
def pad(): return place(M.pad(), (0, -0.0060, 0.0100))

# ---- the magazine: pressed steel, straight, ribs pushed out of its sides, a thin foot
def mag():
    o = strip(0, 1, 0, 1, 0.0226, 0, 0.0028)
    if S.Q == 2: return o
    if S.Q < 1: o = cut(o, ext([(-0.0915, 0.0600), (-0.0915, 0.0380), (-0.1515, 0.0380), (-0.1515, 0.0600)], 0.0192)); o = cut(o, hull([(x, y, z) for x in (-0.02, 0.02) for y, z in ((0.0530, -0.1100), (0.0530, -0.1600), (0.0435, -0.1600), (0.0480, -0.1150))]))
    for sx in (-1, 1):
        for a, b in ((0.16, 0.25), (0.46, 0.55), (0.76, 0.85)): o = add(o, strip(0.42, 0.93, a, b, 0.0022, sx * 0.0112, 0.0008 if S.Q < 1 else 0))
    if fine(): o = cut(o, *[strip(0.03, 0.97, 0.03, 0.045, 0.0008, sx * 0.0115) for sx in (-1, 1)], ext([(-0.0885, 0.0440, 0.0005), (-0.0960, 0.0440, 0.0005), (-0.0960, 0.0340, 0.0005), (-0.0885, 0.0340, 0.0005)], 0.0036, -0.0118))
    return o
def magfoot():
    a, b = curve(0, 1), curve(1, 1); d = (b - a).normalized(); n = Vector((0, d.z, -d.y)) * -1; n = n if n.y < 0 else -n; A = a - d * 0.0028; B = b + d * 0.0034
    o = ext([(p.z, p.y, 0.0012) for p in (A - n * 0.0040, A + n * 0.0036, B + n * 0.0036, B - n * 0.0040)], 0.0258, b=0.0012); c = a.lerp(b, 0.5) + n * 0.0038
    return cut(o, box(0.0100, 0.002, 0.0280, c, b=0.0006)) if fine() else o
def rnd(x, y, z): return lathe([(0, 0), (0.0054, 0, 0.0002), (0.0054, -0.0010), (0.0047, -0.0014), (0.0047, -0.0026), (0.0054, -0.0036), (0.0052, -0.0360, 0.002), (0.0036, -0.0400, 0.001), (0.0036, -0.0455), (0, -0.0455)], (x, y, z))
def brass(): return join(rnd(0.0036, 0.0468, -0.0930), rnd(-0.0040, 0.0392, -0.0930))
def heads(): return join(*[lathe([(0, 0.002), (0.0033, 0.002), (0.0033, -0.0040), (0.0028, -0.0090), (0.0015, -0.0130), (0.0004, -0.0146), (0, -0.0148)], (x, y, -0.1378), n=seg(32, 14, 7)) for x, y in ((0.0036, 0.0468), (-0.0040, 0.0392))])

PIECES = [
    ('upper', M.upper, 'sand', 'body', 2), ('rail_upper', M.rail_upper, 'sand', 'body', 2), ('assist', M.assist, 'phos', 'assist', 1), ('chamber', M.chamber, 'bare', 'body', 1),
    ('cover', M.cover, 'anod', 'cover', 1), ('coverrod', M.coverrod, 'bright', 'body', 0), ('bolt', M.bolt, 'bolt', 'bolt', 1),
    ('lower', M.lower, 'sand2', 'body', 2), ('guard', M.guard, 'sand2', 'body', 2), ('guardpin', M.guardpin, 'bright', 'body', 0), ('pins', M.pins, 'phos', 'body', 1), ('pins2', M.pins2, 'bright', 'body', 0),
    ('trigger', M.trigger, 'phos', 'trigger', 2), ('selector', M.selector, 'phos', 'selector', 1), ('magbutton', M.magbutton, 'phos', 'magbutton', 1), ('magcatch', M.magcatch, 'phos', 'magbutton', 0), ('boltcatch', M.boltcatch, 'phos', 'boltcatch', 1),
    ('grip', M.grip, 'poly', 'body', 2), ('gripcap', M.gripcap, 'poly2', 'body', 0),
    ('handguard', handguard, 'sand', 'body', 2), ('rail_guard', M.rail_guard, 'sand', 'body', 2), ('clamp', M.clamp, 'sand2', 'body', 1), ('clampbolts', M.clampbolts, 'bright', 'body', 0),
    ('barrel', barrel, 'park', 'body', 2), ('gasblock', gasblock, 'phos', 'body', 1), ('gastube', gastube, 'bright', 'body', 0), ('washer', washer, 'bright', 'body', 1), ('hider', brake, 'phos', 'body', 2),
    ('iron_f', lambda: M.iron(*M.F_IRON), 'anod', 'body', 2), ('leaf_f', lambda: M.ironleaf(*M.F_IRON), 'phos', 'body', 1), ('ipin_f', lambda: M.ironpins(*M.F_IRON, 1), 'bright', 'body', 0),
    ('iron_r', lambda: M.iron(*M.R_IRON), 'anod', 'body', 2), ('leaf_r', lambda: M.ironleaf(*M.R_IRON), 'phos', 'body', 1), ('ipin_r', lambda: M.ironpins(*M.R_IRON, 1), 'bright', 'body', 0),
    ('prism', prism, 'optic', 'body', 2), ('eyecup', eyecup, 'rubber', 'body', 2), ('cap_top', cap_top, 'optic', 'turret_top', 1), ('cap_side', cap_side, 'optic', 'turret_side', 1), ('dial', dial, 'optic', 'dimmer', 1),
    ('lens_front', lens_front, 'glassF', 'body', 2), ('lens_back', lens_back, 'glassB', 'body', 2), ('mount', mount, 'anod', 'body', 2), ('mountnuts', mountnuts, 'bright', 'body', 1),
    ('charging', M.charging, 'anod', 'act', 2), ('latch', M.latch, 'phos', 'latch', 1),
    ('stocktube', M.stocktube, 'anod', 'body', 2), ('nut', M.nut, 'phos', 'body', 1), ('endplate', M.endplate, 'phos', 'body', 1), ('loop', M.loop, 'bright', 'loop', 1),
    ('stock', stock, 'poly', 'stock', 2), ('stocklever', M.stocklever, 'poly2', 'stocklever', 1), ('leverpin', M.leverpin, 'bright', 'stock', 0), ('pad', pad, 'rubber', 'stock', 2), ('cheek', cheek, 'poly2', 'cheek', 2), ('posts', posts, 'bright', 'cheek', 0), ('wheel', wheel, 'anod', 'wheel', 1),
    ('mag', mag, 'magsteel', 'mag', 2), ('magfoot', magfoot, 'magsteel', 'mag', 2), ('brass', brass, 'brass', 'mag', 1), ('heads', heads, 'copper', 'mag', 1), ('follower', M.follower, 'poly2', 'mag', 0),
]
BONES = {**M.BONES, 'turret_top': {'at': (0, SY + 0.0200, SZ)}, 'turret_side': {'at': (0.0200, SY, SZ)}, 'dimmer': {'at': (-0.0170, SY, SZ + 0.006)}, 'cheek': {'apart': True}, 'wheel': {'at': (0.0170, 0.0700, 0.2120)}}
