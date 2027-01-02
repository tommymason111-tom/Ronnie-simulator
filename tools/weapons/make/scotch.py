# THE GRENADE LAUNCHER, piece by piece (shape.py has the tools, scotch_look.py what it's made of and how it's worn).
# Made up: a stubby four-shot with a fat fluted drum that swings out on an arm, a square vented guard round its barrel, painted olive.
# The grip, the trigger, the red dot and the sliding stock are the ASSAULT RIFLE's (monstor.py). The sizes are the game's own (muzzle -0.48, sight 0.162, butt 0.27)
from shape import *
import shape as S, sausage as N, monstor as M
YB, CY, RC, TOP = 0.075, 0.041, 0.034, 0.122        # the bore's height, the drum's middle, how far out its chambers are, the rail's top
M.TOP = 0.098                                       # (what the red dot's drawn on: it's moved up after)
PX, PY, TURN = -0.0140, -0.0120, 1.75               # the hinge the drum swings out on, and how far it goes
ZR, ZF = -0.0980, -0.1980                           # the drum's back and front
HZ0, HZ1 = -0.2292, -0.4000                         # the guard's back and front
knurled = M.knurled; lathe0 = lathe
def lathe(P, *a, **k):      # (your own gun's: the tiny rounded corners are in its picture of the full one, not in its shape)
    return lathe0([p[:2] if len(p) > 2 and p[2] <= 0.0010 else p for p in P] if S.Q == 0 else P, *a, **k)
def hexhead(x, y, z, r, t, sx):
    if S.Q < 0: return M.hexhead(x, y, z, r, t, sx)
    return place(lathe0([(r, -t / 2), (r, t * 0.3), (r * 0.86, t / 2), (r * 0.52, t / 2), (r * 0.50, -t * 0.1), (0, -t * 0.1)], (0, 0, 0), 'x', n=12), (x, y, z), (0, 0 if sx > 0 else math.pi, 0))
both_sides = lambda f: join(*[f(sx) for sx in (-1, 1)])
up = lambda f, dy, dz: (lambda: place(f(), (0, dy, dz)))
ring = lambda r, n, x=0, y=0: [(x + r * math.cos(i / n * math.tau), y + r * math.sin(i / n * math.tau)) for i in range(n)]
groove = lambda R, r, at: torus(R, r, at, n=seg(96, 48, 12), m=seg(10, 4))
CH = [(math.cos(math.pi / 2 * (i + 1)), math.sin(math.pi / 2 * (i + 1))) for i in range(4)]      # (the first one's at the top, behind the barrel)
def capscrew(x, y, z, r, t, back=False):      # a cap screw facing the front (or the back)
    return place(hexhead(0, 0, 0, r, t, 1), (x, y, z), (0, -math.pi / 2 if back else math.pi / 2, 0))

# ---- the body: a milled block over a moulded housing that carries the grip and the trigger
def receiver():
    o = ext([(0.0650, 0.1150, 0.004), (-0.0830, 0.1150), (-0.0830, 0.0560), (0.0650, 0.0560, 0.002)], 0.0500, b=0.0026, bs=seg(5, 3, 1, 1))
    if S.Q == 2: return o
    for sx in (-1, 1):      # its back half drawn in, a long step along it, a pocket milled in either side
        o = cut(o, hull([(sx * x, y, z) for x, z in ((0.0250, 0.0080), (0.0190, 0.0260), (0.0190, 0.0700), (0.0400, 0.0700), (0.0400, 0.0080)) for y in (0.0640, 0.1085)], b=0.0016 if S.Q < 1 else 0))
        if fine(): o = cut(o, ext([(-0.0760, 0.0610, 0.0012), (0.0020, 0.0610, 0.0012), (0.0020, 0.0640, 0.0012), (-0.0760, 0.0640, 0.0012)], 0.0022, sx * 0.0250))
    if fine():
        for sx in (-1, 1): o = cut(o, *[place(box(0.0040, 0.0330, 0.0032, (sx * 0.0195, 0.0862, 0.0330 + i * 0.0074), b=0.0012), (0, 0, 0)) for i in range(4)])
        o = cut(o, *[box(0.0300, 0.0016, 0.0030, (0, 0.1152, 0.0636))])
    return o
def housing():
    o = ext([(0.0640, 0.0565, 0.001), (0.0640, 0.0520, 0.004), (0.0520, 0.0400, 0.010), (0.0320, 0.0318, 0.006), (-0.0830, 0.0318), (-0.0830, 0.0565)], 0.0470, b=0.0030, bs=seg(6, 3, 1, 1))
    if S.Q == 2: return o
    o = cut(o, box(0.0086, 0.0400, 0.0420, (0, 0.0300, -0.0530)))
    for sx in (-1, 1):      # a waist under a shelf: narrower below, where the fingers go
        o = cut(o, hull([(sx * x, y, z) for x, y in ((0.0160, 0.0250), (0.0160, 0.0370), (0.0235, 0.0420), (0.0400, 0.0420), (0.0400, 0.0250)) for z in (-0.0900, 0.0620)], b=0.0014 if S.Q < 1 else 0))
    if fine():
        for sx in (-1, 1): o = cut(o, *[cyl(0.0052, 0.0050, (sx * 0.0235, 0.0490, z), 'x', ch=0) for z in (-0.0360, 0.0420)])
    return o
def dataplate():      # a little tin plate, a rivet in each corner
    o = box(0.0008, 0.0250, 0.0560, (-0.0252, 0.0850, -0.0440), b=0.0003); return join(o, *[lathe([(0.0015, 0), (0.0013, 0.0006), (0.0006, 0.0010), (0, 0.0010)], (-0.0255, y, z), 'x', rot=(0, math.pi, 0), n=seg(24, 10)) for y in (0.0750, 0.0950) for z in (-0.0695, -0.0185)])
def pins(): return both_sides(lambda sx: join(*[lathe([(0, 0), (0.0044, 0), (0.0044, 0.0020), (0.0037, 0.0026, 0.0004), (0.0016, 0.0026), (0.0013, 0.0017), (0, 0.0017)], (sx * 0.0212, 0.0490, z), 'x', rot=(0, 0 if sx > 0 else math.pi, 0)) for z in (-0.0360, 0.0420)]))
def screws():
    L = [hexhead(sx * 0.0246, 0.1095, z, 0.0026, 0.0024, sx) for sx in (-1, 1) for z in (-0.0760, 0.0025)]; return join(*L, *[hexhead(sx * 0.0197, 0.1090, z, 0.0026, 0.0024, sx) for sx in (-1, 1) for z in (-0.1120, -0.1900)])
def guard(): return N.guard()

# ---- what holds the drum: a round plate behind it, a strap over it, a plate in front with a leg down to the hinge
def backplate():
    k = seg(64, 30, 12, 6); a0 = math.acos(0.022 / 0.064); P = [(0.0235, 0.1150, 0.003), (0.0235, 0.0990, 0.006)]
    for i in range(k + 1):
        a = a0 - 0.30 - (math.pi + 2 * a0 - 0.60) * i / k; x, y = math.cos(a) * 0.0640, CY + math.sin(a) * 0.0640; P.append((max(-0.0520, min(0.0520, x)), y))
    P += [(-0.0235, 0.0990, 0.006), (-0.0235, 0.1150, 0.003)]; Q_ = []
    for p in P:
        if not Q_ or abs(p[0] - Q_[-1][0]) + abs(p[1] - Q_[-1][1]) > 1e-4: Q_.append(p)
    Q_ = [p for i, p in enumerate(Q_) if len(p) > 2 or not (abs(abs(p[0]) - 0.0520) < 1e-6 and 0 < i < len(Q_) - 1 and abs(Q_[i - 1][0] - p[0]) < 1e-6 and abs(Q_[i + 1][0] - p[0]) < 1e-6)]
    o = runz(Q_, -0.0832, -0.0942, b=0.0016)
    if S.Q == 2: return o
    if fine():      # the back of it dished to save weight, a hollow for each bolt
        for sx in (-1, 1):
            o = cut(o, hull([(sx * x, y, z) for z, g in ((-0.0820, 0), (-0.0860, 0.0016)) for x, y in ((0.0300 + g, 0.0720 - g), (0.0470 - g, 0.0600 - g), (0.0470 - g, 0.0240 + g), (0.0360 - g * 0.5, 0.0030 + g), (0.0300 + g, 0.0000 + g))], b=0.0010))
        o = cut(o, hull([(x, y, z) for z, g in ((-0.0820, 0), (-0.0860, 0.0016)) for x, y in ((-0.0230 + g, 0.0130 - g), (0.0230 - g, 0.0130 - g), (0.0150 - g, -0.0130 + g), (-0.0150 + g, -0.0130 + g))], b=0.0010))
        # where each round's head comes past: a ring milled round it, the hole the striker comes through, a slot for the pawl
        o = cut(o, lathe([(0.0215, -0.0930), (0.0228, -0.0930), (0.0228, -0.0960), (0.0215, -0.0960)], (0, YB, 0), ring=True, n=seg(120, 48)), lathe([(0, -0.0890), (0.0018, -0.0890), (0.0018, -0.0936), (0.0036, -0.0944), (0.0036, -0.0960), (0, -0.0960)], (0, YB, 0), n=seg(36, 14)), lathe([(0, -0.0915), (0.0064, -0.0915), (0.0064, -0.0960), (0, -0.0960)], (0, CY, 0), n=seg(48, 20)))
        o = cut(o, place(box(0.0050, 0.0130, 0.0050, (0.0150, 0, -0.0942), b=0.0010), (0, CY, 0), (0, 0, 0.5)))
    return o
def platebolts(): return join(*[capscrew(sx * 0.0385, -0.0048 if i else 0.0790, -0.0822, 0.0030, 0.0022, True) for sx in (-1, 1) for i in (0, 1)])
def strap():
    o = box(0.0400, 0.0126, 0.1140, (0, 0.1088, -0.1500), b=0.0014)
    if fine():
        o = cut(o, *[slotcut(sx * 0.0200, 0.1085, -0.1230, -0.1790, 0.0046, 0.0060) for sx in (-1, 1)]); o = cut(o, cyl(0.0614, 0.13, (0, CY, -0.1500), ch=0))
    return o
def frontplate():
    o = runz([(0.0235, 0.1150, 0.003), (0.0330, 0.1010, 0.007), (0.0350, 0.0640, 0.014), (0.0180, 0.0380, 0.010), (0.0130, 0.0260, 0.006), (-0.0130, 0.0260, 0.006), (-0.0180, 0.0380, 0.010), (-0.0350, 0.0640, 0.014), (-0.0330, 0.1010, 0.007), (-0.0235, 0.1150, 0.003)], -0.2060, -0.2180, b=0.0016)
    leg = hull([(x, y, z) for x, y in ring(0.0155, seg(36, 18, 8, 5), 0, CY) + ring(0.0104, seg(36, 18, 8, 5), PX, PY) for z in (-0.2062, -0.2178)], b=0.0014 if fine() else 0); o = add(o, leg)
    if S.Q == 2: return o
    o = cut(o, cyl(0.0262, 0.05, (0, YB, -0.2120), ch=0))
    if fine():
        o = cut(o, hull([(x, y, z) for z, r in ((-0.2200, 0.0052), (-0.2150, 0.0042)) for x, y in ring(r, 20, PX * 0.34, CY - 0.0185) + ring(r * 0.8, 20, PX * 0.72, PY + 0.0165)]))
        o = cut(o, *[cyl(0.0034, 0.0050, (sx * 0.0290, 0.0975, -0.2180), ch=0) for sx in (-1, 1)])
    return o
def hubcap(): return lathe([(0, -0.2170), (0.0082, -0.2170), (0.0082, -0.2205, 0.0008), (0.0050, -0.2212), (0.0044, -0.2200), (0, -0.2200)], (0, CY, 0), n=seg(64, 32, 10))
def frontbolts(): return join(*[capscrew(sx * 0.0290, 0.0975, -0.2166, 0.0026, 0.0022) for sx in (-1, 1)])
def hingepin(): return lathe([(0, -0.1975), (0.0042, -0.1975, 0.0005), (0.0042, -0.2170), (0.0062, -0.2172), (0.0062, -0.2200, 0.0007), (0.0030, -0.2204), (0.0026, -0.2192), (0, -0.2192)], (PX, PY, 0), n=seg(48, 24, 8))

# ---- the drum: it turns on the arm, the arm swings on the hinge
def arm():
    o = hull([(x, y, z) for x, y in ring(0.0140, seg(40, 20, 9), 0, CY) + ring(0.0092, seg(40, 20, 9), PX, PY) for z in (-0.1988, -0.2052)], b=0.0009 if fine() else 0)
    if fine(): o = cut(o, hull([(x, y, z) for x, y in ring(0.0050, 20, PX * 0.35, CY - 0.0180) + ring(0.0040, 20, PX * 0.7, PY + 0.0160) for z in (-0.2030, -0.2060)]))
    return o
def drum():
    R = 0.0605
    if S.Q == 2: return cyl(R, ZR - ZF, (0, CY, (ZR + ZF) / 2), n=14)
    o = lathe([(0, ZR), (0.0588, ZR, 0.0005), (R, ZR - 0.0016, 0.0005), (R, ZR - 0.0080, 0.0005), (0.0594, ZR - 0.0088), (0.0594, ZR - 0.0104), (R, ZR - 0.0112, 0.0005), (R, ZF + 0.0050, 0.0015), (0.0572, ZF, 0.0012), (0, ZF)], (0, CY, 0), n=seg(160, 64, 28))
    for i in range(4):      # a deep scoop between each pair of chambers, run out to a round end before the back rim
        a = math.pi / 4 + i * math.pi / 2; c = lathe([(0, ZR - 0.0190), (0.0060, ZR - 0.0198, 0.004), (0.0150, ZR - 0.0330, 0.012), (0.0156, ZF - 0.01), (0, ZF - 0.01)], (math.cos(a) * 0.0605, CY + math.sin(a) * 0.0605, 0), n=seg(64, 24, 12)); o = cut(o, c)
    o = cut(o, *[cyl(0.0203, 0.13, (x * RC, CY + y * RC, -0.1500), ch=0, n=seg(72, 28, 12)) for x, y in CH])
    if S.Q < 1: o = cut(o, *[lathe([(0, ZR + 0.01), (0.0217, ZR + 0.01), (0.0217, ZR - 0.0031), (0, ZR - 0.0031)], (x * RC, CY + y * RC, 0), n=seg(72, 28)) for x, y in CH])
    if fine():
        for i in range(8): a = i * math.pi / 4 + 0.25; o = cut(o, place(box(0.0050, 0.0036, 0.0048, (0, R, ZR - 0.0048), b=0.0008), (0, CY, 0), (0, 0, a)))
        for i in range(4): a = i * math.pi / 2 + math.pi / 4; o = cut(o, lathe([(0, ZF - 0.01), (0.0034, ZF - 0.01), (0.0034, ZF + 0.0040), (0, ZF + 0.0060)], (math.cos(a) * 0.0330, CY + math.sin(a) * 0.0330, 0), n=20), lathe([(0, ZR + 0.01), (0.0030, ZR + 0.01), (0.0030, ZR - 0.0040), (0, ZR - 0.0050)], (math.cos(a) * 0.0350, CY + math.sin(a) * 0.0350, 0), n=20))
    return o
def hub():      # the axle's end behind, with a four-toothed star for the pawl; a collar in front
    o = lathe([(0, ZR + 0.0026), (0.0045, ZR + 0.0026, 0.0004), (0.0052, ZR + 0.0018), (0.0052, ZR + 0.0005), (0.0125, ZR + 0.0005, 0.0003), (0.0125, ZR - 0.0030), (0, ZR - 0.0030)], (0, CY, 0), n=seg(64, 30, 8))
    if fine(): o = cut(o, *[place(box(0.0060, 0.0044, 0.0040, (0.0120, 0.0030, ZR + 0.0010), rot=(0, 0, 0.5)), (0, CY, 0), (0, 0, i * math.pi / 2)) for i in range(4)])
    return join(o, lathe([(0, ZF - 0.0009), (0.0128, ZF - 0.0009, 0.0003), (0.0128, ZF + 0.0020), (0, ZF + 0.0020)], (0, CY, 0), n=seg(64, 30, 8)))
# a round: its case with a rim and a groove, its cap, a fat round nose with a band round it
def shell_(x, y, zb):
    n = seg(72, 26, 11, 6); return lathe([(0, zb - 0.0010), (0.0056, zb - 0.0010), (0.0056, zb), *(((0.0090, zb), (0.0093, zb - 0.0005), (0.0099, zb - 0.0005), (0.0102, zb)) if S.Q < 0 else ()), (0.0204, zb, 0.0006), (0.0210, zb - 0.0008), (0.0210, zb - 0.0026, 0.0004), (0.0193, zb - 0.0032), (0.0193, zb - 0.0052), (0.0199, zb - 0.0060), (0.0199, zb - 0.0440, 0.0006), (0.0192, zb - 0.0470), (0, zb - 0.0470)], (x, y, 0), n=n)
def prime_(x, y, zb): return lathe([(0, zb - 0.0002), (0.0044, zb - 0.0002, 0.0005), (0.0052, zb - 0.0008), (0.0052, zb - 0.0030), (0, zb - 0.0030)], (x, y, 0), n=seg(40, 16, 7))
def nose_(x, y, zb): return lathe([(0, zb - 0.0440), (0.0186, zb - 0.0440), (0.0186, zb - 0.0490), (0.0197, zb - 0.0500, 0.0004), (0.0197, zb - 0.0545, 0.0004), (0.0190, zb - 0.0555), (0.0190, zb - 0.0660, 0.003), (0.0172, zb - 0.0760, 0.008), (0.0120, zb - 0.0855, 0.010), (0.0062, zb - 0.0885), (0.0058, zb - 0.0900, 0.0006), (0, zb - 0.0904)], (x, y, 0), n=seg(72, 26, 11, 6))
ZS = -0.0976
def at(i): return (CH[i][0] * RC, CY + CH[i][1] * RC, ZS)
LA = math.pi / 2 + TURN; LX, LY = math.cos(LA) * RC, math.sin(LA) * RC      # (the one in the hand: made where the open chamber is, its head at 0)

# ---- the barrel, the nut that holds it, the vented guard round it
def barrel():
    o = lathe([(0.0207, -0.2000), (0.0258, -0.2000), (0.0258, -0.4300, 0.0006), (0.0247, -0.4312), (0.0247, -0.4540, 0.0006), (0.0270, -0.4575, 0.0005), (0.0275, -0.4585), (0.0275, -0.4785, 0.0010), (0.0258, -0.4800, 0.0006), (0.0228, -0.4800, 0.0006), (0.0207, -0.4775)], (0, YB, 0), ring=True, n=seg(144, 56, 22, 9))
    if fine():
        for i in range(3): o = cut(o, groove(0.0276, 0.0008, (0, YB, -0.4640 - i * 0.0034)))
        for i in range(6): a = i / 6 * math.tau + 0.5; o = cut(o, place(cyl(0.0022, 0.0060, (0.0275, 0, -0.4755), 'x', ch=0), (0, YB, 0), (0, 0, a)))
    return o
def nut():
    o = lathe([(0.0250, -0.2178), (0.0315, -0.2178, 0.0007), (0.0315, -0.2290, 0.0007), (0.0250, -0.2290)], (0, YB, 0), ring=True, n=seg(128, 48, 20))
    if fine(): o = cut(o, *[place(box(0.0060, 0.0064, 0.0062, (0.0322, 0, -0.2205), b=0.0006), (0, YB, 0), (0, 0, i / 8 * math.tau + 0.2)) for i in range(8)])
    return o
GS = [(-0.0200, 0.0400, 0.004), (0.0200, 0.0400, 0.004), (0.0350, 0.0530, 0.006), (0.0350, 0.1085, 0.0035), (0.0300, 0.1150, 0.0035), (-0.0300, 0.1150, 0.0035), (-0.0350, 0.1085, 0.0035), (-0.0350, 0.0530, 0.006)]
def gs(t): return [(p[0] * (1 - t / 0.035), 0.0775 + (p[1] - 0.0775) * (1 - t / 0.0375), p[2]) for p in GS]
def handguard():
    o = runz(GS, HZ0, HZ1, b=0.0016)
    if S.Q == 2: return o
    o = cut(o, runz(gs(0.0034), HZ0 + 0.01, HZ1 + 0.0050))
    for sx in (-1, 1):
        for i in range(4): a = -0.2480 - i * 0.0370; o = cut(o, slotcut(sx * 0.0350, 0.0900, a, a - 0.0250, 0.0092, 0.012))
        for i in range(4): a = -0.2480 - i * 0.0370; o = cut(o, slotcut(sx * 0.0350, 0.0690, a, a - 0.0250, 0.0092, 0.012))
    o = cut(o, *[slotcut(0, 0.1150, a, a - 0.0270, 0.0110, 0.010, 'y') for a in (-0.2480, -0.2960, -0.3440)], *([hull([(sx * (0.0330 + dx), 0.1118 + dy, z) for dx, dy in ((0.0028, -0.0060), (-0.0060, 0.0052), (0.0060, 0.0060)) for z in (a, a - 0.0160)]) for sx in (-1, 1) for a in (-0.2540, -0.2800, -0.3060, -0.3320, -0.3580)] if S.Q < 1 else []))
    o = cut(o, hull([(x, y, z) for x in (-0.05, 0.05) for y, z in ((0.0400, -0.3520), (0.0300, -0.3520), (0.0300, -0.4100), (0.0505, -0.4100))]))      # (its chin cut away in front)
    if S.Q < 1: o = cut(o, *[box(0.0560, 0.0016, 0.0050, (0, 0.1152, z), b=0.0004) for z in (-0.2365, -0.3880)])
    for sx in (-1, 1): o = cut(o, hull([(sx * x, y, z) for x, y0, y1 in ((0.0400, 0.0598, 0.0992), (0.0350, 0.0598, 0.0992), (0.0334, 0.0612, 0.0978)) for y in (y0, y1) for z in (HZ1 + 0.0125, HZ0 - 0.0135)], b=0.0006 if fine() else 0))
    if fine():
        for sx in (-1, 1):
            o = cut(o, *[place(slotcut(0, 0, -0.2480 - i * 0.0520, -0.2860 - i * 0.0520, 0.0062, 0.012), (sx * 0.0276, 0.0466, 0), (0, 0, -sx * 0.857)) for i in (0, 2)])
            o = cut(o, *[cyl(0.0036, 0.0030, (sx * 0.0350, y, z), 'x', ch=0) for y, z in ((0.0795, -0.2390), (0.0795, -0.3930))])
        o = cut(o, *[box(0.0300, 0.0012, 0.0022, (0, 0.1152, -0.3820 - i * 0.0040)) for i in range(4)])
    return o
def guardscrews(): return both_sides(lambda sx: join(*[hexhead(sx * 0.0342, 0.0795, z, 0.0028, 0.0022, sx) for z in (-0.2390, -0.3930)]))
def collar():      # the steel ring the barrel comes out of, four bolts round it
    o = runz(gs(0.0040), HZ1 + 0.0060, HZ1 + 0.0010, b=0.0006); o = add(o, lathe([(0, HZ1 + 0.0050), (0.0312, HZ1 + 0.0050), (0.0312, HZ1 - 0.0035, 0.0008), (0, HZ1 - 0.0035)], (0, YB, 0), n=seg(112, 48, 16)))
    return cut(o, cyl(0.0260, 0.05, (0, YB, HZ1), ch=0))
def collarbolts(): return join(*[capscrew(x, y, HZ1 + 0.0004, 0.0020, 0.0020) for x, y in ((-0.0262, 0.1040), (0.0262, 0.1040), (-0.0235, 0.0510), (0.0235, 0.0510))])

# ---- the grip in front: a foot bolted under the guard, a rubber handle with ribs for the fingers, a cap to unscrew
VZ = -0.3203
def foot():
    o = hull([(x, y, VZ + z) for x, y, z in [(sx * w, yy, sz * l) for sx in (-1, 1) for sz in (-1, 1) for w, yy, l in ((0.0165, 0.0404, 0.0230), (0.0165, 0.0370, 0.0230), (0.0132, 0.0310, 0.0150))]], b=0.0016)
    return cut(o, *[cyl(0.0034, 0.0060, (sx * 0.0160, 0.0372, VZ + z), 'x', ch=0) for sx in (-1, 1) for z in (-0.0160, 0.0160)]) if fine() else o
def footbolts(): return both_sides(lambda sx: join(*[hexhead(sx * 0.0148, 0.0372, VZ + z, 0.0027, 0.0024, sx) for z in (-0.0160, 0.0160)]))
def vgrip():
    H = [(0.0322, 0.0126, 0.0135), (0.0290, 0.0134, 0.0144), (0.0220, 0.0136, 0.0142), (0.0100, 0.0130, 0.0132), (0.0000, 0.0133, 0.0135), (-0.0120, 0.0130, 0.0132), (-0.0240, 0.0133, 0.0135), (-0.0360, 0.0134, 0.0136), (-0.0460, 0.0140, 0.0142), (-0.0500, 0.0138, 0.0140), (-0.0516, 0.0128, 0.0130)]
    if S.Q == 2: H = [H[i] for i in (0, 4, 10)]
    o = loft([[(x, y, VZ + z) for x, z in superell(0, 0, hw, hd, 2.5, seg(88, 32, 14, 7))] for y, hw, hd in H])
    if S.Q < 1:
        for i in range(9): y = 0.0190 - i * 0.0066; c = lathe([(0.0108, y - 0.0011), (0.02, y - 0.0020), (0.02, y + 0.0020), (0.0108, y + 0.0011)], (0, 0, 0), 'y', ring=True, n=seg(72, 32)) ; c.data.transform(Matrix.Translation((0, 0, VZ))); c.data.transform(Matrix.Translation((0, 0, 0))); o = cut(o, c)
    return o
def vcap():
    o = place(lathe([(0, 0.0512), (0.0126, 0.0512, 0.0005), (0.0134, 0.0526), (0.0134, 0.0572, 0.0016), (0.0110, 0.0590, 0.001), (0, 0.0590)], (0, 0, 0), n=seg(72, 36, 12, 6)), (0, 0, VZ), (math.pi / 2, 0, 0))
    return cut(o, box(0.0150, 0.0030, 0.0024, (0, -0.0594, VZ)), *[place(box(0.0016, 0.0050, 0.0016, (0.0135, -0.0550, 0)), (0, 0, VZ), (0, i / 20 * math.tau, 0)) for i in range(20 if S.Q < 0 else 0)]) if fine() else o

# ---- catches: the thumb slide that lets the drum go, the safety
def thumb():
    o = ext([(-0.0640, 0.0530, 0.0018), (-0.0780, 0.0530, 0.0018), (-0.0780, 0.0445, 0.0018), (-0.0640, 0.0445, 0.0018)], 0.0034, -0.0248, b=0.0007); o = add(o, hull([(x, y, z) for x, y0, y1, z0, z1 in ((-0.0258, 0.0460, 0.0515, -0.0735, -0.0655), (-0.0290, 0.0468, 0.0507, -0.0725, -0.0665)) for y in (y0, y1) for z in (z0, z1)], b=0.0006))
    return cut(o, *[box(0.0012, 0.0080, 0.0007, (-0.0292, 0.0488, -0.0716 + i * 0.0014)) for i in range(4)]) if fine() else o
SAF = (0.0500, 0.0180)
def safety():      # back for S, up and over for F
    y, z = SAF; o = lathe([(0, 0), (0.0056, 0), (0.0056, 0.0026, 0.0005), (0.0030, 0.0032), (0, 0.0032)], (-0.0232, y, z), 'x', rot=(0, math.pi, 0))
    o = add(o, hull([(-0.0238, y + a, z + b) for a, b in ((0.0042, 0), (-0.0042, 0), (0.0024, 0.0170), (-0.0016, 0.0176))] + [(-0.0268, y + a, z + b) for a, b in ((0.0034, -0.001), (-0.0034, -0.001), (0.0018, 0.0166), (-0.0010, 0.0170))] + [(-0.0288, y + a, z + b) for a, b in ((0.0016, 0.0156), (-0.0008, 0.0160), (0.0020, 0.0110), (-0.0012, 0.0110))], b=0.0006))
    return cut(o, *[box(0.0016, 0.008, 0.0007, (-0.0290, y, z + 0.0112 + i * 0.0015)) for i in range(4)]) if fine() else o

def rail():
    t = M.TOP; M.TOP = TOP; o = M.rail(0.0610, -0.2140); M.TOP = t; return o
def railscrews(): return join(*[place(hexhead(0, 0, 0, 0.0022, 0.0018, 1), (0, TOP - 0.0030, z), (0, 0, math.pi / 2)) for z in (0.0460, -0.0790, -0.1190, -0.1990)])
DS, DT = (0.005, -0.0296), (0.005, -0.0218)      # (where the stock and its tube go: the rifle's are set further back)
SL = lambda f: up(f, *DS)
TB = lambda f: up(f, *DT)
DOT = lambda f: up(f, 0.024, 0)
LOOP = (M.LOOP[0], M.LOOP[1] + DT[0], M.LOOP[2] + DT[1])

PIECES = [
    ('receiver', receiver, 'od', 'body', 2), ('dataplate', dataplate, 'tin', 'body', 1), ('housing', housing, 'poly', 'body', 2), ('pins', pins, 'phos', 'body', 1), ('screws', screws, 'bright', 'body', 0), ('guard', guard, 'phos', 'body', 2), ('trigger', M.trigger, 'bolt', 'trigger', 1),
    ('backplate', backplate, 'od', 'body', 2), ('platebolts', platebolts, 'bright', 'body', 0), ('strap', strap, 'od', 'body', 2), ('frontplate', frontplate, 'od', 'body', 2), ('hubcap', hubcap, 'phos', 'body', 1), ('frontbolts', frontbolts, 'bright', 'body', 0), ('hingepin', hingepin, 'bright', 'body', 1),
    ('arm', arm, 'phos', 'act', 1), ('drum', drum, 'anod', 'drum', 2), ('hub', hub, 'bare', 'drum', 1),
    ('shell0', lambda: shell_(*at(0)), 'alu', 'shell0', 1), ('shell1', lambda: shell_(*at(1)), 'alu', 'shell1', 1), ('shell2', lambda: shell_(*at(2)), 'alu', 'shell2', 1), ('shell3', lambda: shell_(*at(3)), 'alu', 'shell3', 1),
    ('prime0', lambda: prime_(*at(0)), 'brass', 'shell0', 0), ('prime1', lambda: prime_(*at(1)), 'brass', 'shell1', 0), ('prime2', lambda: prime_(*at(2)), 'brass', 'shell2', 0), ('prime3', lambda: prime_(*at(3)), 'brass', 'shell3', 0),
    ('nose0', lambda: nose_(*at(0)), 'nose', 'nose0', 1), ('nose1', lambda: nose_(*at(1)), 'nose', 'nose1', 1), ('nose2', lambda: nose_(*at(2)), 'nose', 'nose2', 1), ('nose3', lambda: nose_(*at(3)), 'nose', 'nose3', 1),
    ('mshell', lambda: shell_(LX, LY, 0), 'alu', 'mag', 2), ('mprime', lambda: prime_(LX, LY, 0), 'brass', 'mag', 0), ('mnose', lambda: nose_(LX, LY, 0), 'nose', 'mag', 2),
    ('barrel', barrel, 'park', 'body', 2), ('nut', nut, 'phos', 'body', 1), ('handguard', handguard, 'od', 'body', 2), ('guardscrews', guardscrews, 'bright', 'body', 0), ('collar', collar, 'phos', 'body', 1), ('collarbolts', collarbolts, 'bright', 'body', 0),
    ('foot', foot, 'anod', 'body', 2), ('footbolts', footbolts, 'bright', 'body', 0), ('vgrip', vgrip, 'rubber', 'body', 2), ('vcap', vcap, 'poly', 'body', 1),
    ('thumb', thumb, 'phos', 'thumb', 1), ('safety', safety, 'phos', 'safety', 1), ('grip', M.grip, 'poly2', 'body', 2), ('gripcap', M.gripcap, 'poly', 'body', 0),
    ('rail', rail, 'anod', 'body', 2), ('railscrews', railscrews, 'bright', 'body', 0),
    ('dottube', DOT(M.dottube), 'optic', 'body', 2), ('mount', DOT(M.mount), 'optic', 'body', 2), ('turret_top', DOT(M.turret_top), 'optic', 'turret_top', 1), ('turret_side', DOT(M.turret_side), 'optic', 'turret_side', 1), ('dimmer', DOT(M.dimmer), 'optic', 'dimmer', 1),
    ('glass_front', DOT(M.glass_front), 'glassF', 'body', 2), ('glass_back', DOT(M.glass_back), 'glassB', 'body', 2), ('mountlever', DOT(M.mountlever), 'phos', 'body', 1), ('mountbolts', DOT(M.mountbolts), 'bright', 'body', 0),
    ('stocktube', TB(M.stocktube), 'anod', 'body', 2), ('snut', TB(M.nut), 'phos', 'body', 1), ('endplate', TB(M.endplate), 'phos', 'body', 1), ('loop', TB(M.loop), 'phos', 'loop', 1),
    ('stock', SL(M.stock), 'poly2', 'stock', 2), ('stocklever', SL(M.stocklever), 'poly', 'stocklever', 1), ('leverpin', SL(M.leverpin), 'bright', 'stock', 0), ('pad', SL(M.pad), 'rubber', 'stock', 2),
]
# WHAT MOVES (monstor.py says what each word means)
OUT = {'apart': True, 'alone': True}; MID = (0, CY, -0.1500)
BONES = {
    'body': {}, 'mag': dict(OUT), 'act': {'at': (PX, PY, -0.1500), **OUT}, 'drum': {'at': MID, 'on': 'act', **OUT}, **{f'{k}{i}': {'at': MID, 'on': 'drum', **OUT} for i in range(4) for k in ('shell', 'nose')},
    'trigger': {'at': (0, 0.0392, -0.0472)}, 'thumb': {'apart': True}, 'safety': {'at': (-0.0232, *SAF), 'apart': True}, 'turret_top': {'at': (0, 0.1796, -0.028)}, 'turret_side': {'at': (0.0176, 0.162, -0.028)}, 'dimmer': {'at': (-0.0148, 0.1636, -0.028)}, 'loop': {'at': LOOP, 'apart': True}, 'stock': {}, 'stocklever': {'at': (0, 0.0505, 0.1604)},
}
LIMITS = {0: 44600}
