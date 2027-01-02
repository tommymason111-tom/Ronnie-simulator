# THE MINIGUN, piece by piece (shape.py has the tools, gravy_look.py what it's made of and how it's worn). Our own, made up from the outside in:
# a box of a body between two milled plates, six barrels in three discs turning in a collar on its front, a motor down its right side, a battery behind, a tin of rounds on its left.
# The grip, the trigger, the rail and the red dot are the ASSAULT RIFLE's (monstor.py), the guard the CROSSBOW's, the way the front grip's made the FLAMETHROWER's
from shape import *
import shape as S, monstor as M, lean, xbow as X
ext, runz, plan, box, hull, lathe = lean.tools()
YA, TOP, RB, ZE = 0.095, 0.1575, 0.026, -0.700      # the barrels' middle, the rail's top, how far out the barrels are, their ends: the game's own numbers
hexhead, knurled = X.hexhead, M.knurled
both_sides = lambda f: join(*[f(sx) for sx in (-1, 1)])
at_x = lambda o, sx, y, z: place(o, (sx, y, z), (0, math.pi / 2 if sx > 0 else -math.pi / 2, 0))
def with_top(y, f):      # (the rifle's own pieces, as high as they were there)
    was = M.TOP; M.TOP = y
    try: return f()
    finally: M.TOP = was
def dot(f): return place(with_top(0.0980, f), (0, TOP - 0.0980, 0.0600))
def dottube():
    if S.Q != 1: return dot(M.dottube)
    return join(box(0.0300, 0.0300, 0.0240, (0, 0.1975, 0.0320)), lathe([(0.0126, 0.0620), (0.0157, 0.0620), (0.0157, -0.0020), (0.0126, -0.0020)], (0, 0.1975, 0), ring=True), cyl(0.0088, 0.0080, (0, 0.2115, 0.0320), 'y'), cyl(0.0088, 0.0080, (0.0140, 0.1975, 0.0320), 'x')) if False else lathe([(0.0126, 0.0620), (0.0157, 0.0620), (0.0160, 0.0440), (0.0172, 0.0430), (0.0172, 0.0210), (0.0160, 0.0200), (0.0157, -0.0020), (0.0126, -0.0020)], (0, 0.1975, 0), ring=True, n=16)
def mount(): return dot(M.mount)

# ---- the body: a block, and a plate milled out in bays bolted each side of it
def block():
    o = ext([(0.1170, 0.0350, 0.004), (0.1170, 0.1480, 0.004), (-0.1400, 0.1500, 0.004), (-0.1620, 0.1360, 0.004), (-0.1620, 0.0470, 0.004), (-0.1400, 0.0350, 0.004)], 0.0910, b=0.0025, bs=seg(4, 2, 1, 1))
    if fine(): o = cut(o, box(0.0086, 0.03, 0.0420, (0, 0.0300, -0.0530)), *[plan([(sx * 0.0270 - 0.0110, 0.1000, 0.004), (sx * 0.0270 + 0.0110, 0.1000, 0.004), (sx * 0.0270 + 0.0110, 0.0420, 0.004), (sx * 0.0270 - 0.0110, 0.0420, 0.004)][::-1], 0.1462, 0.1600) for sx in (-1, 1)], *[box(0.0200, 0.0080, 0.0030, (sx * 0.0270, 0.1480, 0.0280 - i * 0.0080), b=0.0008) for sx in (-1, 1) for i in range(7)])
    return o
BAYS = [[(0.0960, 0.0980), (0.0960, 0.1330), (0.0640, 0.1330), (0.0480, 0.0980)], [(0.0380, 0.0980), (0.0540, 0.1330), (0.0120, 0.1330), (-0.0020, 0.0980)], [(0.0960, 0.0520), (0.0960, 0.0880), (0.0440, 0.0880), (0.0280, 0.0520)], [(0.0180, 0.0520), (0.0340, 0.0880), (-0.0120, 0.0880), (-0.0120, 0.0520)], [(-0.0960, 0.0560), (-0.0960, 0.1300), (-0.1180, 0.1300), (-0.1420, 0.1180), (-0.1420, 0.0620), (-0.1340, 0.0560)]]
PLB = ((0.1060, 0.0450), (0.1060, 0.1400), (-0.0200, 0.1400), (-0.0200, 0.0450), (-0.1400, 0.1400), (-0.1480, 0.0530), (0.0500, 0.0450), (0.0400, 0.1400), (-0.0860, 0.0450))
def plates():
    def f(sx):
        o = ext([(0.1200, 0.0370, 0.006), (0.1200, 0.1460, 0.008), (-0.1390, 0.1480, 0.008), (-0.1650, 0.1320, 0.006), (-0.1650, 0.0490, 0.006), (-0.1390, 0.0370, 0.006)], 0.0100, sx * 0.0500, b=0.0014, bs=seg(3, 2, 1, 1))
        if S.Q == 2: return o
        B = BAYS if S.Q < 1 else BAYS[2:]
        o = cut(o, *[ext([(z, y, 0.005) for z, y in b], 0.0300, sx * 0.0520) for b in B])
        if fine(): o = cut(o, *[cyl(0.0040, 0.0060, (sx * 0.0550, y, z), 'x', ch=0, n=seg(40, 14)) for y, z in [(b, a) for a, b in PLB]])
        return o
    return both_sides(f)
def platebolts(): return both_sides(lambda sx: join(*[hexhead(sx * 0.0530, y, z, 0.0036, 0.0030, sx) for z, y in PLB]))
def ribs():      # what's seen in the bays: fins on the block
    return join(*[box(0.0030, 0.0300, 0.0030, (-0.0462, 0.0700, 0.0900 - i * 0.0110), b=0.0005) for i in range(5)], *[box(0.0030, 0.0480, 0.0030, (sx * 0.0462, 0.0930, -0.1030 - i * 0.0090), b=0.0005) for sx in (-1, 1) for i in range(4)]) if S.Q < 1 else box(0.0910, 0.0300, 0.0030, (0, 0.0700, 0.0900))
def topstrip(): return runz([(-0.0102, 0.1480), (0.0102, 0.1480), (0.0102, 0.1508, 0.001), (-0.0102, 0.1508, 0.001)], 0.1020, -0.0620, b=0.0005)
def rail_top(): return with_top(TOP, lambda: M.rail(0.1000, -0.0600))
def railbolts(): return join(*[place(hexhead(0, 0, 0, 0.0030, 0.0018, 1), (0, TOP - 0.0035, z), (0, 0, math.pi / 2)) for z in (0.0800, -0.0100, -0.0500)])
def guardlugs(): return join(box(0.0110, 0.0080, 0.0080, (0, 0.0330, -0.0860), b=0.0008), box(0.0110, 0.0080, 0.0080, (0, 0.0330, -0.0180), b=0.0008), ext([(0.0300, 0.0360), (0.0300, 0.0290, 0.003), (-0.0140, 0.0290, 0.003), (-0.0140, 0.0360)], 0.0270, b=0.0012))
def guard(): return X.guard()
SAFE = (0.0560, 0.0060)
def safety():      # a lever on the left by the thumb
    o = at_x(lathe([(0, 0), (0.0056, 0), (0.0056, 0.0026, 0.0005), (0, 0.0030)], n=seg(40, 16, 8)), -0.0552, SAFE[0], SAFE[1]); b = hull([(-0.0560 - d, SAFE[0] + y, SAFE[1] + z) for d in (0, 0.0030) for y, z in ((0.0032, 0.002), (-0.0032, 0.002), (0.0030, 0.0190), (-0.0034, 0.0200))], b=0.0006)
    o = add(o, b); return cut(o, *[box(0.0012, 0.0076, 0.0008, (-0.0591, SAFE[0], SAFE[1] + 0.0110 + i * 0.0019)) for i in range(4)]) if fine() else o
def dataplate(): return ext([(0.0890, 0.0565, 0.0015), (0.0890, 0.0725, 0.0015), (0.0480, 0.0725, 0.0015), (0.0480, 0.0565, 0.0015)], 0.0016, 0.0470, b=0.0003)

# ---- the motor down the right: a finned can in two straps, its gear case in front, a cap with two brushes behind
MX, MY = 0.0720, 0.1050
def motor():
    P = [(0, 0.0480), (0.0250, 0.0480), (0.0296, 0.0450, 0.002), (0.0300, 0.0400)]
    if S.Q < 2:
        for i in range(9 if S.Q < 1 else 5): z = 0.0330 - i * (0.0125 if S.Q < 1 else 0.0230); w = 0.0038 if S.Q < 1 else 0.0080; P += [(0.0300, z), (0.0258, z - 0.0006), (0.0258, z - w - 0.0006), (0.0300, z - w - 0.0012)]
    P += [(0.0300, -0.1080), (0.0285, -0.1100), (0, -0.1100)]; return lathe(P, (MX, MY, 0), n=seg(128, 34, 14, 9))
def motorcap(): return lathe([(0, 0.0470), (0.0236, 0.0470), (0.0236, 0.0560, 0.002), (0.0150, 0.0590, 0.002), (0.0150, 0.0640, 0.001), (0, 0.0640)], (MX, MY, 0), n=seg(96, 36, 12))
def brushes(): return join(*[place(lathe([(0, 0), (0.0046, 0), (0.0046, 0.0050, 0.0006), (0.0036, 0.0060), (0, 0.0060)], n=seg(40, 16, 8)), (MX + math.cos(a) * 0.0285, MY + math.sin(a) * 0.0285, 0.0415), Vector((math.cos(a), math.sin(a), 0)).to_track_quat('Z', 'Y').to_euler()) for a in (0.9, -0.9)])
def capbolts(): return join(*[place(hexhead(0, 0, 0, 0.0022, 0.0020, 1), (MX + math.cos(a) * 0.0192, MY + math.sin(a) * 0.0192, 0.0574), (0, -math.pi / 2, 0)) for a in (0.5, 1.9, 3.3, 5.2)])
def gearcase():      # from the motor's shaft across to the collar
    o = hull([(MX + math.cos(a) * 0.0285, MY + math.sin(a) * 0.0285, z) for a in [i / seg(40, 18, 9, 6) * math.tau for i in range(seg(40, 18, 9, 6))] for z in (-0.1080, -0.1420)] + [(0.0440, YA + y, z) for y in (-0.0330, 0.0330) for z in (-0.1080, -0.1480)], b=0.0025, bs=seg(4, 2)); return o
def gearbolts(): return join(*[place(hexhead(0, 0, 0, 0.0028, 0.0030, 1), (MX + math.cos(a) * 0.0230, MY + math.sin(a) * 0.0230, -0.1425), (0, math.pi / 2, 0)) for a in (1.25, 0.2, -0.85)])
def gearcap(): return lathe([(0, -0.1400), (0.0135, -0.1400), (0.0135, -0.1460, 0.0012), (0.0090, -0.1480), (0, -0.1480)], (MX, MY, 0), n=seg(72, 28, 10))
def straps():
    L = []
    for z in (-0.0940, 0.0300):
        L.append(lathe([(0.0292, z - 0.0050), (0.0318, z - 0.0050, 0.0005), (0.0318, z + 0.0050, 0.0005), (0.0292, z + 0.0050)], (MX, MY, 0), ring=True, n=seg(128, 44, 14, 8)))
        if S.Q < 2: L += [box(0.0130, 0.0060, 0.0100, (0.0580, MY + 0.0330 * sy, z), b=0.0010) for sy in (1, -1)]
    return join(*L)
def strapbolts(): return join(*[place(hexhead(0, 0, 0, 0.0025, 0.0022, 1), (0.0600, MY + 0.0362, z), (0, 0, math.pi / 2)) for z in (-0.0940, 0.0300)])

# ---- the battery behind: a moulded pack on two rails, its catch, its lights, the lead round to the motor
def pack():
    o = hull([(x * sx, 0.095 + y * sy, z) for sx in (-1, 1) for sy in (-1, 1) for x, y in ((0.0400, 0.0290), (0.0330, 0.0375)) for z in (0.1230, 0.1860)] + [(x, 0.095 + y, 0.1910) for x in (-0.0330, 0.0330) for y in (-0.0300, 0.0300)], b=0.0024, bs=seg(5, 2, 1))
    if fine():
        o = cut(o, *[box(0.0030, 0.0420, 0.0030, (sx * 0.0402, 0.0930, 0.1400 + i * 0.0068), b=0.0007) for sx in (-1, 1) for i in range(4)], *[box(0.0480, 0.0026, 0.0030, (0, 0.0720 + i * 0.0080, 0.1912), b=0.0006) for i in range(3)], box(0.0440, 0.0240, 0.0024, (0, 0.1110, 0.1912), b=0.0006), box(0.0060, 0.0060, 0.0016, (0.0300, 0.1180, 0.1910)))
    return o
def packrails(): return both_sides(lambda sx: box(0.0070, 0.0600, 0.0090, (sx * 0.0320, 0.0950, 0.1205), b=0.0008))
def packcatch():
    o = ext([(0.1180, 0.1310), (0.1240, 0.1360, 0.001), (0.1460, 0.1360, 0.001), (0.1480, 0.1330, 0.001), (0.1480, 0.1310)], 0.0260, b=0.0008); return cut(o, *[box(0.0200, 0.0014, 0.0012, (0, 0.1361, 0.1440 - i * 0.0026)) for i in range(4)]) if fine() else o
def lights(): return join(*[box(0.0044, 0.0044, 0.0012, (-0.0150 + i * 0.0075, 0.1130, 0.1902), b=0.0003) for i in range(4)])
LEAD = [(0.0340, 0.1160, 0.1400), (0.0430, 0.1160, 0.1390), (0.0560, 0.1190, 0.1320), (0.0680, 0.1180, 0.1130), (0.0740, 0.1110, 0.0900), (0.0720, 0.1055, 0.0720), (0.0720, 0.1050, 0.0630)]
def lead(): return sweep(smoothpath(LEAD, seg(14, 6, 2)), 0.0040, n=seg(36, 14, 7, 4))
def plugs(): return join(lathe([(0, 0.0630), (0.0075, 0.0630), (0.0075, 0.0690, 0.0006), (0.0062, 0.0700), (0.0062, 0.0790, 0.001), (0, 0.0790)], (MX, MY, 0), n=seg(48, 18, 8)), at_x(lathe([(0, 0), (0.0075, 0), (0.0075, 0.0050, 0.0006), (0.0060, 0.0060), (0.0060, 0.0120, 0.001), (0, 0.0120)], n=seg(48, 18, 8)), 0.0380, 0.1160, 0.1400))
def stud(): return join(lathe([(0, -0.0010), (0.0034, -0.0010), (0.0034, 0.0030, 0.0005), (0.0024, 0.0060, 0.0005), (0, 0.0060)], (0, 0.0525, 0.1600), 'y', n=seg(32, 14)), cyl(0.0017, 0.0066, (0, 0.0515, 0.1600), 'x', n=seg(20, 8)))
LOOP = (0, 0.0515, 0.1600)
def loop(): return sweep(smoothpath([(0.0036, 0.0515, 0.1600), (0.0075, 0.0480, 0.1600), (0.0150, 0.0400, 0.1600), (0.0150, 0.0355, 0.1600), (0.0130, 0.0340, 0.1600), (-0.0130, 0.0340, 0.1600), (-0.0150, 0.0355, 0.1600), (-0.0150, 0.0400, 0.1600), (-0.0075, 0.0480, 0.1600), (-0.0036, 0.0515, 0.1600)], seg(8, 3, 1)), 0.0014, n=seg(16, 7, 4), up=(0, 0, 1))

# ---- the front grip on its foot; the spout the empties drop from
def gripclamp(): return ext([(-0.0970, 0.0260, 0.002), (-0.0970, 0.0370, 0.001), (-0.1340, 0.0370, 0.001), (-0.1340, 0.0260, 0.002)], 0.0280, b=0.0012)
def gripbolts(): return both_sides(lambda sx: join(*[hexhead(sx * 0.0136, 0.0310, z, 0.0028, 0.0018, sx) for z in (-0.1040, -0.1270)]))
def frontgrip():
    G = [(0.0280, -0.0980, -0.1330, 0.0122, 3.4), (0.0200, -0.1000, -0.1310, 0.0130, 3.0), (0.0110, -0.1028, -0.1280, 0.0130, 2.6), (0.0010, -0.1008, -0.1304, 0.0135, 2.6), (-0.0090, -0.1026, -0.1282, 0.0130, 2.6), (-0.0190, -0.1008, -0.1306, 0.0135, 2.6), (-0.0290, -0.1024, -0.1284, 0.0130, 2.6), (-0.0400, -0.1008, -0.1308, 0.0136, 2.6), (-0.0540, -0.1000, -0.1314, 0.0140, 2.7), (-0.0630, -0.1024, -0.1290, 0.0120, 2.7)]
    if S.Q == 2: G = [G[0], G[3], G[-1]]
    elif S.Q < 1: G = X.catmull(G, seg(6, 2))
    n = seg(72, 28, 12, 6); return loft([[(x, y, z) for x, z in superell(0, (a + b) / 2, hw, (a - b) / 2, e, n)] for y, a, b, hw, e in G])
def gripfoot(): return lathe([(0, 0), (0.0094, 0), (0.0094, 0.0018, 0.0006), (0, 0.0020)], (0, -0.0630, -0.1157), 'y', n=seg(48, 20, 8), rot=(math.pi, 0, 0))
def spout():
    o = hull([(x, y, z) for x in (0.0280, 0.0540) for y, z in ((0.0380, -0.0520), (0.0380, -0.0880))] + [(x, 0.0100, z) for x in (0.0300, 0.0570) for z in (-0.0540, -0.0870)], b=0.0016)
    if S.Q < 2: o = cut(o, hull([(x, y, z) for x in (0.0305, 0.0520) for y, z in ((0.0330, -0.0545), (0.0330, -0.0855))] + [(x, 0.0050, z) for x in (0.0325, 0.0550) for z in (-0.0560, -0.0850)]))
    return o

# ---- the collar on the front the barrels turn in
def collar():
    o = lathe([(0.0400, -0.1480), (0.0500, -0.1480), (0.0520, -0.1560, 0.002), (0.0520, -0.1700), (0.0500, -0.1715), (0.0500, -0.1755), (0.0520, -0.1770), (0.0520, -0.2000, 0.003), (0.0470, -0.2080, 0.002), (0.0452, -0.2080), (0.0452, -0.1990), (0.0400, -0.1990)], (0, YA, 0), ring=True, n=seg(160, 46, 18, 9)) if S.Q < 2 else lathe([(0, -0.1480), (0.0520, -0.1500), (0.0520, -0.2020), (0.0460, -0.2080), (0, -0.2080)], (0, YA, 0), n=9)
    if fine(): o = cut(o, *[place(cyl(0.0034, 0.0060, (0.0505, 0, -0.1640), 'x', ch=0, n=seg(36, 12)), (0, YA, 0), (0, 0, (k + 0.5) / 8 * math.tau)) for k in range(8)])
    return o
def collarbolts(): return join(*[place(hexhead(0, 0, 0, 0.0030, 0.0026, 1), (math.cos(a) * 0.0490, YA + math.sin(a) * 0.0490, -0.1640), (0, 0, a)) for a in [(k + 0.5) / 8 * math.tau for k in range(8)]])
def nipple(): return place(lathe([(0, 0), (0.0030, 0), (0.0030, 0.0020), (0.0018, 0.0026), (0.0018, 0.0044), (0.0024, 0.0052, 0.0004), (0.0016, 0.0068), (0, 0.0070)], n=seg(28, 12)), (math.cos(2.0) * 0.0516, YA + math.sin(2.0) * 0.0516, -0.1890), Vector((math.cos(2.0), math.sin(2.0), 0)).to_track_quat('Z', 'Y').to_euler())

# ---- what turns: a drum, six barrels, a shaft, two discs that hold them, and the one on the end
SIX = [(math.cos(i / 6 * math.tau) * RB, math.sin(i / 6 * math.tau) * RB) for i in range(6)]
def drum():
    o = lathe([(0, -0.1990), (0.0440, -0.1990), (0.0440, -0.2190), (0.0428, -0.2205), (0.0428, -0.2225), (0.0440, -0.2240), (0.0440, -0.2430, 0.0025), (0.0370, -0.2480, 0.002), (0.0300, -0.2480), (0.0300, -0.2440), (0, -0.2440)], (0, YA, 0), n=seg(140, 48, 16, 8)); return o
def drumbolts(): return join(*[place(hexhead(0, 0, 0, 0.0024, 0.0022, 1), (math.cos(a) * 0.0335, YA + math.sin(a) * 0.0335, -0.2485), (0, math.pi / 2, 0)) for a in [(i + 0.5) / 6 * math.tau for i in range(6)]])
def barrels():
    P = [(0, -0.2400), (0.0098, -0.2400), (0.0098, -0.2760, 0.002), (0.0085, -0.2850, 0.002), (0.0085, -0.6900), (0.0092, -0.6910), (0.0092, ZE + 0.0006, 0.0006), (0.0060, ZE), (0.0043, ZE + 0.0016), (0.0043, ZE + 0.0200), (0, ZE + 0.0200)] if S.Q < 1 else [(0, -0.2400), (0.0088, -0.2400), (0.0088, ZE), (0, ZE)]
    return join(*[lathe(P, (x, YA + y, 0), n=seg(72, 20, 8, 4)) for x, y in SIX])
def bores(): return join(*[lathe([(0, ZE + 0.0006), (0.0043, ZE + 0.0006), (0.0043, ZE + 0.0030), (0, ZE + 0.0030)], (x, YA + y, 0), n=seg(20, 10, 6)) for x, y in SIX])
def shaft(): return lathe([(0, -0.2400), (0.0085, -0.2400), (0.0085, -0.6640), (0, -0.6640)], (0, YA, 0), n=seg(64, 22, 8, 4))
def disc(z, t, r, hole):      # a scalloped plate the barrels go through
    n = seg(144, 42, 18, 6); o = runz([(math.cos(a) * (r + 0.0016 * math.cos(6 * a)), YA + math.sin(a) * (r + 0.0016 * math.cos(6 * a))) for a in [i / n * math.tau for i in range(n)]], z + t / 2, z - t / 2, b=0.0010 if S.Q < 1 else 0)
    if fine() and hole: o = cut(o, *[lathe([(0, z + t), (0.0046, z + t), (0.0046, z - t), (0, z - t)], (math.cos(a) * 0.0200, YA + math.sin(a) * 0.0200, 0), n=seg(32, 9)) for a in [(i + 0.5) / 6 * math.tau for i in range(6)]])
    return o
def discs(): return join(disc(-0.3600, 0.0150, 0.0378, True), disc(-0.5300, 0.0150, 0.0378, True), disc(-0.6700, 0.0160, 0.0385, False))
def discbolts(): return join(*[place(hexhead(0, 0, 0, 0.0021, 0.0020, 1), (math.cos(a) * 0.0372, YA + math.sin(a) * 0.0372, z), (0, 0, a)) for z in (-0.3600, -0.5300) for a in [i / 6 * math.tau for i in range(6)]], *[place(hexhead(0, 0, 0, 0.0026, 0.0022, 1), (math.cos(a) * 0.0325, YA + math.sin(a) * 0.0325, -0.6785), (0, math.pi / 2, 0)) for a in [(i + 0.5) / 6 * math.tau for i in range(6)]])
def shaftnut(): return lathe([(0, -0.6770), (0.0092, -0.6770), (0.0092, -0.6840), (0, -0.6840)], (0, YA, 0), n=6)

# ---- the feeder on the left: two cheeks with a toothed wheel between, a lid over it
FX, FY, FZ = -0.0680, 0.1240, -0.0400
def cheeks():
    return join(*[runz([(-0.0540, 0.1030, 0.001), (-0.0540, 0.1490, 0.001), (-0.0860, 0.1490, 0.004), (-0.0860, 0.1420, 0.002), (-0.0800, 0.1180, 0.004), (-0.0680, 0.1030, 0.005)], z + 0.0020, z - 0.0020, b=0.0006) for z in (FZ + 0.0370, FZ - 0.0370)], box(0.0060, 0.0440, 0.0700, (-0.0560, 0.1250, FZ), b=0.0008), runz([(-0.0560, 0.1020), (-0.0560, 0.1060), (-0.0690, 0.1060, 0.002), (-0.0690, 0.1020, 0.002)], FZ + 0.0370, FZ - 0.0370))
def cheekbolts(): return join(*[place(hexhead(0, 0, 0, 0.0024, 0.0020, 1), (FX, FY, z), (0, -math.pi / 2 * s, 0)) for z, s in ((FZ + 0.0392, 1), (FZ - 0.0392, -1))])
def sprocket():
    L = [lathe([(0, FZ + 0.0330), (0.0042, FZ + 0.0330), (0.0042, FZ - 0.0330), (0, FZ - 0.0330)], (FX, FY, 0), n=seg(40, 14, 7))]
    for z in (FZ + 0.0140, FZ - 0.0120):
        n = 7; P = []
        for i in range(n * 4): a = i / (n * 4) * math.tau; r = (0.0112, 0.0112, 0.0066, 0.0066)[i % 4]; P.append((FX + math.cos(a) * r, FY + math.sin(a) * r, 0.0008) if S.Q < 0 else (FX + math.cos(a) * r, FY + math.sin(a) * r))
        L.append(runz(P, z + 0.0022, z - 0.0022, b=0.0004 if S.Q < 0 else 0))
    return join(*L)
LID = (-0.0555, 0.1535)
def lid():
    o = runz([(-0.0560, 0.1520), (-0.0560, 0.1550, 0.001), (-0.0820, 0.1550, 0.006), (-0.0925, 0.1470, 0.001), (-0.0910, 0.1450, 0.001), (-0.0812, 0.1520, 0.005)], FZ + 0.0390, FZ - 0.0390, b=0.0006)
    if fine(): o = cut(o, *[runz([(-0.0620 - i * 0.0075, 0.1500), (-0.0620 - i * 0.0075, 0.1600), (-0.0655 - i * 0.0075, 0.1600), (-0.0655 - i * 0.0075, 0.1500)], FZ + 0.0300, FZ - 0.0300) for i in range(2)])
    return join(o, cyl(0.0022, 0.0780, (LID[0], LID[1], FZ), 'z', n=seg(28, 12, 6)))
def lidcatch(): return join(box(0.0030, 0.0120, 0.0160, (-0.0925, 0.1420, FZ + 0.0300), b=0.0008), box(0.0060, 0.0022, 0.0160, (-0.0945, 0.1372, FZ + 0.0300), b=0.0006))
def bracket(): return join(ext([(0.0100, 0.0480, 0.003), (0.0100, 0.0780, 0.003), (-0.0700, 0.0780, 0.003), (-0.0700, 0.0480, 0.003)], 0.0100, -0.0590, b=0.0010), *[ext([(z + 0.0080, 0.0480, 0.002), (z + 0.0080, 0.0900, 0.003), (z - 0.0080, 0.0900, 0.003), (z - 0.0080, 0.0480, 0.002)], 0.0250, -0.0750, b=0.0010) for z in (-0.0560, -0.0040)])
def bracketbolts(): return join(*[hexhead(-0.0630, y, z, 0.0030, 0.0026, -1) for y in (0.0540, 0.0720) for z in (-0.0300,)])

# ---- the tin of rounds: pressed steel with a panel in each side, a lid that laps over, two clasps, a strap handle
BX, BY, BZ = -0.1230, 0.0440, -0.0300
def tin():
    o = box(0.0680, 0.1260, 0.1680, (BX, BY, BZ), b=0.0050, bs=seg(6, 3, 1))
    if S.Q > 0: return o
    o = cut(o, *[box(0.0030, 0.0860, 0.1260, (BX + sx * 0.0345, BY - 0.0060, BZ), b=0.0013) for sx in (-1, 1)], *[box(0.0420, 0.0860, 0.0030, (BX, BY - 0.0060, BZ + sz * 0.0845), b=0.0013) for sz in (-1, 1)])
    return add(o, *[box(0.0024, 0.0050, 0.1180, (BX - 0.0326, BY + y, BZ), b=0.0010) for y in (-0.0340, 0.0220)])
def tinlid():
    o = box(0.0730, 0.0120, 0.1730, (BX, 0.1105, BZ), b=0.0030, bs=seg(5, 2, 1))
    if S.Q > 0: return o
    o = cut(o, box(0.0500, 0.0020, 0.1400, (BX - 0.0060, 0.1168, BZ), b=0.0008), hull([(x, y, z) for x in (-0.1080, -0.0910) for y in (0.1100, 0.1200) for z in (FZ - 0.0340, FZ + 0.0340)], b=0.0016)); return o
def mouth(): return join(*[box(0.0040, 0.0080, 0.0700, (x, 0.1180, FZ), b=0.0008) for x in (-0.1095, -0.0895)], *[box(0.0200, 0.0080, 0.0030, (-0.0995, 0.1180, FZ + s * 0.0345), b=0.0006) for s in (-1, 1)])
def clasps():
    L = []
    for z in (-0.0900, 0.0300): L += [box(0.0026, 0.0200, 0.0180, (BX - 0.0376, 0.1010, z), b=0.0007), box(0.0040, 0.0060, 0.0140, (BX - 0.0388, 0.0930, z), b=0.0010)] + ([cyl(0.0014, 0.0200, (BX - 0.0385, 0.1090, z), 'z', n=seg(20, 8))] if S.Q < 1 else [])
    return join(*L)
def handlefeet(): return join(*[box(0.0200, 0.0050, 0.0100, (BX - 0.0060, 0.1180, z), b=0.0010) for z in (BZ - 0.0420, BZ + 0.0420)])
HAND = (BX - 0.0060, 0.1190, BZ)
def handle(): return sweep(smoothpath([(HAND[0], 0.1190, BZ - 0.0420), (HAND[0] - 0.0030, 0.1240, BZ - 0.0400), (HAND[0] - 0.0150, 0.1260, BZ - 0.0360), (HAND[0] - 0.0170, 0.1262, BZ), (HAND[0] - 0.0150, 0.1260, BZ + 0.0360), (HAND[0] - 0.0030, 0.1240, BZ + 0.0400), (HAND[0], 0.1190, BZ + 0.0420)], seg(10, 4, 1)), 0.0026, n=seg(28, 12, 5))

# ---- the belt: each round on a bone of its own, so they climb out of the tin and over into the wheel
BELT = [(-0.0995, 0.1120), (-0.0998, 0.1245), (-0.0968, 0.1365), (-0.0885, 0.1445), (-0.0765, 0.1440), (-0.0665, 0.1370), (-0.0570, 0.1290)]
def rnd_case(i): x, y = BELT[i]; return lathe([(0, 0.0000), (0.0046, 0.0000), (0.0056, -0.0006), (0.0056, -0.0018), (0.0046, -0.0026), (0.0056, -0.0034), (0.0053, -0.0330), (0.0036, -0.0380), (0.0036, -0.0440), (0, -0.0440)] if S.Q < 1 else [(0, 0), (0.0055, 0), (0.0055, -0.0330), (0.0036, -0.0400), (0, -0.0400)], (x, y, -0.0080), n=seg(36, 12, 6))
def rnd_tip(i): x, y = BELT[i]; return lathe([(0, -0.0430), (0.0034, -0.0430), (0.0034, -0.0480), (0.0026, -0.0560), (0.0010, -0.0615), (0, -0.0620)], (x, y, -0.0080), n=seg(36, 10, 5))
def rnd_link(i):
    x, y = BELT[i]; a, b = BELT[max(0, i - 1)], BELT[min(6, i + 1)]; t = math.atan2(b[1] - a[1], b[0] - a[0]); L = [lathe([(0.0054, z + 0.0030), (0.0063, z + 0.0030), (0.0063, z - 0.0030), (0.0054, z - 0.0030)], (x, y, 0), ring=True, n=seg(36, 12, 6)) for z in (-0.0220, -0.0350)]
    return join(*L, place(box(0.0090, 0.0010, 0.0070, (-0.0060, -0.0058, -0.0285), b=0.0003), (x, y, 0), (0, 0, t)))

# ---- from across the room
def far(fn):
    full = globals()[fn.__name__.replace('_far', '')]; globals()[full.__name__] = lambda *a: fn(*a) if S.Q == 2 else full(*a)
@far
def rail_top_far(): return box(0.0200, 0.0090, 0.1600, (0, TOP - 0.0045, 0.0200))
@far
def guard_far(): return join(box(0.0124, 0.0032, 0.0640, (0, 0.0068, -0.0520)), box(0.0124, 0.0290, 0.0032, (0, 0.0200, -0.0860)))
@far
def block_far(): return ext([(0.1200, 0.0350), (0.1200, 0.1480), (-0.1400, 0.1500), (-0.1650, 0.1340), (-0.1650, 0.0470), (-0.1400, 0.0350)], 0.1100)
@far
def discs_far(): return join(*[lathe([(0, z + 0.0075), (0.0385, z + 0.0075), (0.0385, z - 0.0075), (0, z - 0.0075)], (0, YA, 0), n=6) for z in (-0.3600, -0.5300, -0.6700)])
@far
def tin_far(): return box(0.0700, 0.1260, 0.1700, (BX, BY, BZ))
@far
def drum_far(): return lathe([(0, -0.2050), (0.0440, -0.2050), (0.0440, -0.2480), (0, -0.2480)], (0, YA, 0), n=8)
@far
def pack_far(): return box(0.0800, 0.0750, 0.0720, (0, 0.0950, 0.1550))
@far
def dottube_far(): return join(box(0.0300, 0.0330, 0.0520, (0, TOP + 0.0390, 0.0300)), box(0.0200, 0.0250, 0.0300, (0, TOP + 0.0110, 0.0300)))

DENSITY = {'pack': 1.5, 'block': 1.1, 'lights': 1.3}      # (the battery's the nearest thing to your eye: sharper)
PIECES = [
    ('block', lambda: block(), 'dark', 'body', 2), ('plates', plates, 'park', 'body', 1), ('platebolts', platebolts, 'bright', 'body', 0), ('ribs', ribs, 'dark', 'body', 0), ('topstrip', topstrip, 'park', 'body', 1), ('rail_top', lambda: rail_top(), 'anod', 'body', 2), ('railbolts', railbolts, 'bolt', 'body', 0), ('guardlugs', guardlugs, 'phos', 'body', 1), ('guard', lambda: guard(), 'phos', 'body', 2), ('grip', M.grip, 'poly', 'body', 2), ('gripcap', M.gripcap, 'poly', 'body', 0), ('trigger', lambda: place(M.trigger(), (0, 0.0090, 0)), 'bolt', 'trigger', 1), ('safety', safety, 'phos', 'safety', 1), ('dataplate', dataplate, 'plate', 'body', 1),
    ('motor', motor, 'alu', 'body', 2), ('motorcap', motorcap, 'dark', 'body', 1), ('brushes', brushes, 'brass', 'body', 0), ('capbolts', capbolts, 'bright', 'body', 0), ('gearcase', gearcase, 'park', 'body', 2), ('gearbolts', gearbolts, 'bright', 'body', 0), ('gearcap', gearcap, 'phos', 'body', 1), ('straps', straps, 'phos', 'body', 1), ('strapbolts', strapbolts, 'bolt', 'body', 0),
    ('pack', lambda: pack(), 'pack', 'body', 2), ('packrails', packrails, 'phos', 'body', 0), ('packcatch', packcatch, 'catch', 'catch', 1), ('lights', lights, 'green', 'body', 0), ('lead', lead, 'rubber', 'body', 1), ('plugs', plugs, 'brass', 'body', 1), ('stud', stud, 'phos', 'body', 0), ('loop', loop, 'bright', 'loop', 1),
    ('gripclamp', gripclamp, 'anod', 'body', 1), ('gripbolts', gripbolts, 'bright', 'body', 0), ('frontgrip', frontgrip, 'poly', 'body', 2), ('gripfoot', gripfoot, 'rubber', 'body', 0), ('spout', spout, 'phos', 'body', 2),
    ('collar', collar, 'park', 'body', 2), ('collarbolts', collarbolts, 'bolt', 'body', 0), ('nipple', nipple, 'brass', 'body', 0),
    ('drum', lambda: drum(), 'park', 'barrels', 2), ('drumbolts', drumbolts, 'bolt', 'barrels', 0), ('barrels', barrels, 'blued', 'barrels', 2), ('bores', bores, 'hole', 'barrels', 1), ('shaft', shaft, 'bare', 'barrels', 1), ('discs', lambda: discs(), 'phos', 'barrels', 2), ('discbolts', discbolts, 'bolt', 'barrels', 0), ('shaftnut', shaftnut, 'bolt', 'barrels', 1),
    ('cheeks', cheeks, 'phos', 'body', 1), ('cheekbolts', cheekbolts, 'bright', 'body', 0), ('sprocket', sprocket, 'bolt', 'sprocket', 1), ('lid', lid, 'park', 'lid', 2), ('lidcatch', lidcatch, 'bolt', 'lid', 1), ('bracket', bracket, 'phos', 'body', 1), ('bracketbolts', bracketbolts, 'bright', 'body', 0),
    ('dottube', lambda: dottube(), 'optic', 'body', 2), ('mount', mount, 'optic', 'body', 1), ('turret_top', lambda: dot(M.turret_top), 'optic', 'turret_top', 1), ('turret_side', lambda: dot(M.turret_side), 'optic', 'turret_side', 1), ('dimmer', lambda: dot(M.dimmer), 'optic', 'dimmer', 1), ('glass_front', lambda: dot(M.glass_front), 'glassF', 'body', 1), ('glass_back', lambda: dot(M.glass_back), 'glassB', 'body', 1), ('mountlever', lambda: dot(M.mountlever), 'phos', 'body', 1), ('mountbolts', lambda: dot(M.mountbolts), 'bright', 'body', 0),
    ('tin', lambda: tin(), 'od', 'mag', 2), ('tinlid', tinlid, 'od', 'mag', 2), ('mouth', mouth, 'phos', 'mag', 1), ('clasps', clasps, 'phos', 'mag', 1), ('handlefeet', handlefeet, 'od', 'mag', 0), ('handle', handle, 'phos', 'handle', 1),
    ('case0', lambda: rnd_case(0), 'brass', 'round0', 1), ('tip0', lambda: rnd_tip(0), 'copper', 'round0', 1), ('link0', lambda: rnd_link(0), 'phos', 'round0', 0),
    ('case1', lambda: rnd_case(1), 'brass', 'round1', 1), ('tip1', lambda: rnd_tip(1), 'copper', 'round1', 1), ('link1', lambda: rnd_link(1), 'phos', 'round1', 0),
    ('case2', lambda: rnd_case(2), 'brass', 'round2', 1), ('tip2', lambda: rnd_tip(2), 'copper', 'round2', 1), ('link2', lambda: rnd_link(2), 'phos', 'round2', 0),
    ('case3', lambda: rnd_case(3), 'brass', 'round3', 1), ('tip3', lambda: rnd_tip(3), 'copper', 'round3', 1), ('link3', lambda: rnd_link(3), 'phos', 'round3', 0),
    ('case4', lambda: rnd_case(4), 'brass', 'round4', 1), ('tip4', lambda: rnd_tip(4), 'copper', 'round4', 1), ('link4', lambda: rnd_link(4), 'phos', 'round4', 0),
    ('case5', lambda: rnd_case(5), 'brass', 'round5', 1), ('tip5', lambda: rnd_tip(5), 'copper', 'round5', 1), ('link5', lambda: rnd_link(5), 'phos', 'round5', 0),
    ('case6', lambda: rnd_case(6), 'brass', 'round6', 1), ('tip6', lambda: rnd_tip(6), 'copper', 'round6', 1), ('link6', lambda: rnd_link(6), 'phos', 'round6', 0),
]
# WHAT MOVES (monstor.py says what each word means)
BONES = {
    'body': {}, 'mag': {'alone': True, 'apart': True}, 'trigger': {'at': (0, 0.0482, -0.0472)}, 'safety': {'at': (-0.0552, 0.0560, 0.0060)}, 'catch': {'at': (0, 0.1310, 0.1200), 'apart': True}, 'loop': {'at': (0, 0.0515, 0.1600), 'apart': True}, 'barrels': {'at': (0, 0.0950, -0.4400), 'apart': True}, 'sprocket': {'at': (-0.0680, 0.1240, -0.0400), 'apart': True}, 'lid': {'at': (-0.0555, 0.1535, -0.0400), 'apart': True}, 'handle': {'at': (-0.1290, 0.1190, -0.0300), 'apart': True},
    'turret_top': {'at': (0, 0.2151, 0.0320)}, 'turret_side': {'at': (0.0176, 0.1975, 0.0320)}, 'dimmer': {'at': (-0.0148, 0.1991, 0.0320)},
}
for i, (x, y) in enumerate(BELT): BONES[f'round{i}'] = {'at': (x, y, -0.0400), 'apart': True}
lean.all(globals(), ('grip', 'frontgrip', 'tin'))
