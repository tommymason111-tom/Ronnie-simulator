# THE SMG, piece by piece (shape.py has the tools, cheese_look.py what it's made of and how it's worn).
# Made up: pressed sheet steel, welded and enamelled, moulded black plastic to hold. The dot, the rail, the grip, the trigger and the magazine's curve are made by the ASSAULT RIFLE's own tools (monstor.py)
from shape import *
import shape as S, monstor as M
YB, TOP = 0.058, 0.093                      # the bore's height, the rail's top: the game's own numbers, as are the muzzle (-0.338), the sight (0.125) and the butt (0.228)
M.TOP, M.SY, M.RAKE = TOP, 0.125, 0.28
M.CURVE = [(-0.0760, 0.0420), (-0.0760, 0.0000), (-0.0795, -0.0480), (-0.0875, -0.0980), (-0.0975, -0.1400)], [(-0.1405, -0.1340), (-0.1285, -0.0920), (-0.1180, -0.0450), (-0.1125, 0.0000), (-0.1125, 0.0420)]
YT, RT = 0.0740, 0.0122                     # the cocking tube over the barrel
hexhead, knurled, strip, curve = M.hexhead, M.knurled, M.strip, M.curve
both_sides = lambda f: join(*[f(sx) for sx in (-1, 1)])
def rivet(x, y, z, r=0.0026, h=0.0010): return lathe([(0, -0.001), (r, -0.001), (r, h * 0.4), (r * 0.7, h * 0.9), (0, h)], (x, y, z), 'x', rot=(0, 0 if x > 0 else math.pi, 0))
def swell(z0, z1, y, h, out, x=0.0168):      # a long rib pressed outwards in the sheet
    return both_sides(lambda sx: ext([(z0, y - h, h * 0.98), (z1, y - h, h * 0.98), (z1, y + h, h * 0.98), (z0, y + h, h * 0.98)], 0.0040, sx * (x - 0.0020 + out), b=min(out * 0.9, 0.0012), bs=seg(5, 2, 1)))

# ---- the body: pressed steel, round-shouldered, ribs pushed out along it to stiffen it
SEC = [(-0.0145, 0.0360, 0.002), (0.0145, 0.0360, 0.002), (0.0166, 0.0440, 0.006), (0.0168, 0.0640, 0.010), (0.0140, 0.0770, 0.009), (0.0060, 0.0830, 0.006), (-0.0060, 0.0830, 0.006), (-0.0140, 0.0770, 0.009), (-0.0168, 0.0640, 0.010), (-0.0166, 0.0440, 0.006)]
PORT = (-0.0930, -0.0510, 0.0575, 0.0745)
def receiver():
    o = runz(SEC, 0.0640, -0.1580, b=0.0010)
    if S.Q == 2: return o
    o = cut(o, runz([(-0.0128, 0.0400, 0.003), (0.0128, 0.0400, 0.003), (0.0146, 0.0640, 0.008), (0.0110, 0.0760, 0.006), (-0.0110, 0.0760, 0.006), (-0.0146, 0.0640, 0.008)], 0.0550, -0.1500))
    z0, z1, y0, y1 = PORT; o = cut(o, hull([(x, y, z) for x in (0.0090, 0.03) for y in (y0, y1) for z in (z0, z1)], b=0.0035), ext([(-0.1100, 0.0300), (-0.0780, 0.0300), (-0.0780, 0.0420), (-0.1100, 0.0420)], 0.0230))
    o = add(o, swell(0.0500, -0.0420, 0.0465, 0.0026, 0.0011), swell(-0.1060, -0.1500, 0.0600, 0.0040, 0.0011))
    if S.Q < 1: o = add(o, swell(0.0200, -0.0420, 0.0615, 0.0036, 0.0011) if False else ext([(-0.1490, 0.0440, 0.0025), (-0.1060, 0.0440, 0.0025), (-0.1060, 0.0492, 0.0025), (-0.1490, 0.0492, 0.0025)], 0.0352, b=0.0008, bs=2))
    o = add(o, hull([(0.0150, y, z) for y in (y0 + 0.001, y1 - 0.002) for z in (z1 + 0.0010, z1 + 0.0125)] + [(0.0205, y0 + 0.003, z1 + 0.0020), (0.0205, y1 - 0.005, z1 + 0.0020)], b=0.0009))      # (what throws the empties clear)
    if fine(): o = cut(o, box(0.0006, 0.0012, 0.2200, (0, 0.0831, -0.0470)))      # (the weld along its back, ground flat)
    return o
def spots():      # spot welds
    L = [(sx * 0.01665, 0.0405, z) for sx in (-1, 1) for z in (0.050, 0.036, -0.126, -0.138, -0.150)]; return join(*[rivet(x, y, z, 0.0017, 0.0005) for x, y, z in L])
def endcap():
    o = runz([(x * 1.06, 0.0595 + (y - 0.0595) * 1.05, r) for x, y, r in SEC], 0.0720, 0.0600, b=0.0025, bs=seg(5, 2, 1))
    if fine(): o = cut(o, cyl(0.0062, 0.004, (0, 0.0580, 0.0730), ch=0), box(0.0012, 0.03, 0.002, (0, 0.0500, 0.0722)))
    return o
def capstud(): return lathe([(0, 0.0735), (0.0030, 0.0735, 0.0008), (0.0034, 0.0715), (0.0034, 0.0690), (0, 0.0690)], (0, 0.0580, 0)) if not fine() else cut(lathe([(0, 0.0735), (0.0044, 0.0735, 0.0008), (0.0048, 0.0715), (0.0048, 0.0690), (0, 0.0690)], (0, 0.0580, 0)), box(0.0070, 0.0011, 0.0016, (0, 0.0580, 0.0733)))
def bolt():
    o = lathe([(0, -0.1500), (0.0098, -0.1500), (0.0098, -0.0960, 0.0008), (0.0124, -0.0945, 0.0006), (0.0124, 0.0020, 0.001), (0, 0.0020)], (0, 0.0640, 0))
    if S.Q > 1: return o
    o = add(o, box(0.0232, 0.0120, 0.0900, (0, 0.0560, -0.0460), b=0.0012))
    if fine(): o = cut(o, ext([(-0.0990, 0.0630), (-0.0740, 0.0630, 0.001), (-0.0740, 0.0675, 0.001), (-0.0990, 0.0675)], 0.0050, 0.0126)); o = add(o, ext([(-0.1000, 0.0637, 0.001), (-0.0765, 0.0637), (-0.0765, 0.0668), (-0.1000, 0.0668, 0.001)], 0.0030, 0.0110, b=0.0004)); o = cut(o, *[box(0.004, 0.0011, 0.0200, (0.0122, 0.0585, -0.0400 - i * 0.0001)) for i in range(1)])
    return o

# ---- the front: a barrel with three lugs, the cocking tube, the bracket that ties them together and carries the ringed sight
def barrel(): return lathe([(0.0046, -0.1540), (0.0105, -0.1540), (0.0105, -0.1700, 0.001), (0.0086, -0.1720), (0.0083, -0.3170, 0.0005), (0.0094, -0.3180), (0.0094, -0.3300, 0.0006), (0.0080, -0.3306), (0.0088, -0.3312), (0.0088, -0.3370, 0.0010), (0.0078, -0.3380, 0.0003), (0.0060, -0.3380), (0.0046, -0.3360)], (0, YB, 0), ring=True)
def lugs(): return join(*[place(ext([(-0.3185, 0.0085), (-0.3185, 0.0116, 0.0008), (-0.3270, 0.0116, 0.0008), (-0.3285, 0.0085)], 0.0046, b=0.0004), (0, YB, 0), (0, 0, a)) for a in (0, 2.0944, -2.0944)])
def cocktube():
    o = lathe([(0.0098, -0.1540), (RT, -0.1540, 0.0005), (RT, -0.2900), (0.0098, -0.2900)], (0, YT, 0), ring=True, n=seg(96, 44, 18, 9))
    if S.Q == 2: return o
    return cut(o, hull([(x, y, z) for x in (-0.02, -0.0070) for y in (YT - 0.0026, YT + 0.0026) for z in (-0.1990, -0.2740)], b=0.0012), hull([(-0.02, y, z) for y in (YT - 0.0024, YT + 0.0080) for z in (-0.1990, -0.2050)] + [(-0.0055, y, z) for y in (YT - 0.0024, YT + 0.0080) for z in (-0.1990, -0.2050)], b=0.0010))      # (its slot, and the notch at the back to hang the handle in)
def tubering(): return lathe([(0.0115, -0.1560), (0.0138, -0.1560, 0.0006), (0.0138, -0.1615, 0.0008), (0.0115, -0.1620)], (0, YT, 0), ring=True)
def nose():
    o = lathe([(0, -0.2850), (RT + 0.0012, -0.2850, 0.0006), (RT + 0.0012, -0.3060, 0.0012), (0.0090, -0.3110, 0.002), (0, -0.3110)], (0, YT, 0))
    o = add(o, hull([(x, y, z) for x, y in ((-0.0125, YT), (0.0125, YT), (-0.0108, YB - 0.0050), (0.0108, YB - 0.0050), (-0.0060, YB - 0.0110), (0.0060, YB - 0.0110)) for z in (-0.2905, -0.3045)], b=0.0016))
    if S.Q == 2: return o
    o = add(o, hull([(x, y, z) for x, y, z in [(sx * 0.0064, 0.0800, z) for sx in (-1, 1) for z in (-0.2890, -0.3060)] + [(sx * 0.0052, 0.0925, z) for sx in (-1, 1) for z in (-0.2925, -0.3035)]], b=0.0010)); o = cut(o, cyl(0.0084, 0.06, (0, YB, -0.2980), ch=0))
    if fine(): o = cut(o, cyl(0.0042, 0.002, (0, YT, -0.3112), ch=0)); o = cut(o, *[box(0.03, 0.0008, 0.0100, (0, YB - 0.0078 + i * 0.0018, -0.2975)) for i in range(2)])
    return o
def hood(): return lathe([(0.0080, -0.2920), (0.0108, -0.2920, 0.0005), (0.0112, -0.2980), (0.0108, -0.3040, 0.0005), (0.0080, -0.3040, 0.0004)], (0, 0.1000, 0), ring=True, n=seg(80, 40, 18, 9))
def post(): return ext([(-0.2955, 0.0890), (-0.2962, 0.1000, 0.0003), (-0.2996, 0.1000, 0.0003), (-0.3010, 0.0890)], 0.0019, b=0.0002)
def handguard():      # moulded: fat below, hollowed under the thumbs, ribbed across
    o = loft([[(x, y, z) for x, y in superell(0, yc, hw, hh, e, seg(96, 44, 16, 9))] for z, yc, hw, hh, e in ((-0.1600, 0.0500, 0.0192, 0.0180, 3.4), (-0.1640, 0.0492, 0.0206, 0.0196, 3.2), (-0.1800, 0.0482, 0.0213, 0.0207, 3.0), (-0.2250, 0.0482, 0.0213, 0.0207, 2.8), (-0.2700, 0.0490, 0.0210, 0.0200, 3.0), (-0.2830, 0.0500, 0.0200, 0.0188, 3.2), (-0.2870, 0.0505, 0.0184, 0.0174, 3.4))])
    if S.Q == 2: return o
    o = cut(o, box(0.08, 0.03, 0.2, (0, 0.0835, -0.22)), cyl(0.0126, 0.2, (0, YT, -0.22), ch=0, n=seg(96, 44, 18)), cyl(0.0092, 0.2, (0, YB, -0.22), ch=0))
    if S.Q < 1:
        for i in range(7): z = -0.1790 - i * 0.0150; o = cut(o, both_sides(lambda sx: hull([(sx * x, y, z + d * k) for x, k in ((0.0196, 1), (0.024, 1.6)) for y in (0.0330, 0.0600) for d in (-0.0026, 0.0026)], b=0.0008 if fine() else 0)))
    if fine(): o = cut(o, *[box(0.0240, 0.003, 0.0016, (0, 0.0278, -0.1900 - i * 0.0090)) for i in range(8)])
    return o
def hgpin(): return both_sides(lambda sx: rivet(sx * 0.0192, 0.0480, -0.1690, 0.0026, 0.0012))

# ---- the top: a rail on two claws that bite the body's shoulders, and the dot
def rail(): return M.rail(0.0450, -0.1200)
def claws():
    def one(z):
        o = hull([(x, y, z + d) for d in (-0.0070, 0.0070) for x, y in ((-0.0192, 0.0665), (0.0192, 0.0665), (-0.0176, 0.0815), (0.0176, 0.0815), (-0.0092, 0.0880), (0.0092, 0.0880))], b=0.0010)
        return cut(o, runz([(x * 1.01, y + 0.0002, r) for x, y, r in SEC], z + 0.02, z - 0.02)) if S.Q < 2 else o
    return join(one(0.0300), one(-0.1040))
def clawbolts(): return join(*[hexhead(sx * 0.0196, 0.0735, z, 0.0034, 0.0030, sx) for sx in (-1, 1) for z in (0.0300, -0.1040)])

# ---- below: the moulded trigger housing and its guard, the lever that chooses, the magazine's socket and paddle
def housing():
    o = ext([(0.0480, 0.0385), (0.0480, 0.0250, 0.006), (0.0250, 0.0170, 0.008), (-0.0690, 0.0170, 0.003), (-0.0715, 0.0200, 0.002), (-0.0715, 0.0385)], 0.0300, b=0.0022, bs=seg(4, 2, 1))
    if S.Q == 2: return o
    o = cut(o, box(0.0084, 0.03, 0.0300, (0, 0.0200, -0.0430)))
    if fine():
        for sx in (-1, 1): o = cut(o, ext([(0.0400, 0.0285, 0.001), (-0.0640, 0.0285, 0.001), (-0.0640, 0.0275, 0.0004), (0.0400, 0.0275, 0.0004)], 0.0012, sx * 0.0150)); o = cut(o, cyl(0.0078, 0.0010, (sx * 0.0150, 0.0300, 0.0180), 'x', ch=0))
    return o
def guard():
    z0, z1 = -0.0705, -0.0150; P = [(z0, 0.0190), (z0 + 0.0010, 0.0030), (-0.0240, -0.0040), (z1, 0.0190)] if S.Q == 2 else [(z0 + 0.0010, 0.0190), (z0 + 0.0005, 0.0100), (z0 + 0.0030, 0.0020), (z0 + 0.0100, -0.0025), (z0 + 0.0240, -0.0042), (-0.0280, -0.0042), (-0.0205, -0.0005), (-0.0165, 0.0070), (z1, 0.0190)]
    c = smoothpath([(0, y, z) for z, y in P]); n = len(c); A = []; B = []
    for i, p in enumerate(c): d = (c[min(i + 1, n - 1)] - c[max(i - 1, 0)]).normalized(); m = Vector((0, d.z, -d.y)); t = 0.0042; A.append((p.z + m.z * t / 2, p.y + m.y * t / 2)); B.append((p.z - m.z * t / 2, p.y - m.y * t / 2))
    return ext(A + B[::-1], 0.0140, b=0.0016)
TRG = (0.0297, -0.0382)
def trigger(): return place(M.trigger(), (0, -0.0095, 0.0090))
def grip(): return M.grip()
def gripcap(): return M.gripcap()
SEL = (0.0300, 0.0180)
def selector():
    y, z = SEL; o = lathe([(0, 0), (0.0064, 0), (0.0064, 0.0020, 0.0005), (0.0036, 0.0026), (0, 0.0026)], (-0.0146, y, z), 'x', rot=(0, math.pi, 0))
    o = add(o, hull([(-0.0158, y + a, z + b) for a, b in ((0.0044, 0.001), (-0.0044, 0.001), (0.0026, -0.0190), (-0.0020, -0.0195))] + [(-0.0184, y + a, z + b) for a, b in ((0.0034, 0), (-0.0034, 0), (0.0018, -0.0182), (-0.0012, -0.0186))], b=0.0007))
    if fine(): o = cut(o, *[box(0.0012, 0.009, 0.0007, (-0.0186, y, z - 0.0110 - i * 0.0016)) for i in range(5)])
    r = lathe([(0, 0), (0.0060, 0), (0.0060, 0.0010, 0.0003), (0, 0.0011)], (0.0144, y, z), 'x')
    if fine(): r = cut(r, box(0.0010, 0.0014, 0.0100, (0.0155, y, z)))
    return join(o, r)
def pushpins(): return both_sides(lambda sx: join(*[lathe([(0, -0.001), (0.0036, -0.001), (0.0036, 0.0014, 0.0005), (0.0022, 0.0016), (0.0020, 0.0008), (0, 0.0008)], (sx * 0.0150, y, z), 'x', rot=(0, 0 if sx > 0 else math.pi, 0)) for y, z in ((0.0330, 0.0400), (0.0330, -0.0620))]))
def well():
    o = ext([(-0.0722, 0.0375), (-0.0722, 0.0040, 0.0012), (-0.1160, 0.0040, 0.0012), (-0.1185, 0.0375)], 0.0290, b=0.0024, bs=seg(4, 2, 1))
    if S.Q == 2: return o
    o = add(o, ext([(-0.0712, 0.0090, 0.001), (-0.0712, 0.0034, 0.001), (-0.1172, 0.0034, 0.001), (-0.1176, 0.0090, 0.001)], 0.0306, b=0.0012)); return cut(o, ext([(-0.0752, 0.05), (-0.0752, -0.01), (-0.1134, -0.01), (-0.1134, 0.05)], 0.0232))
def paddle():      # behind the magazine: pushed forward by a thumb as the magazine's pulled
    o = add(box(0.0150, 0.0050, 0.0090, (0, 0.0155, -0.0705), b=0.0008), ext([(-0.0700, 0.0150), (-0.0720, 0.0000, 0.003), (-0.0715, -0.0070, 0.001), (-0.0695, -0.0070, 0.001), (-0.0680, 0.0010, 0.003), (-0.0668, 0.0150)], 0.0150, b=0.0006))
    return cut(o, *[box(0.02, 0.0008, 0.0010, (0, -0.0055 + i * 0.0016, -0.0690)) for i in range(4)]) if fine() else o

# ---- what's pulled back to load it: a stem in the slot, a folding handle on its hinge
HNG = (-0.0165, YT, -0.2680)
def stem():
    o = box(0.0110, 0.0046, 0.0140, (-0.0120, YT, -0.2665), b=0.0008)
    return add(o, cyl(0.0042, 0.0100, (HNG[0], YT, HNG[2]), 'y')) if S.Q < 2 else o
def handle():
    o = hull([(x, y, z) for x, hh, z0, z1 in ((-0.0190, 0.0036, -0.2630, -0.2755), (-0.0245, 0.0052, -0.2620, -0.2790), (-0.0360, 0.0066, -0.2615, -0.2810)) for y in (YT - hh, YT + hh) for z in (z0, z1)], b=0.0018, bs=seg(5, 2, 1))
    if fine(): o = cut(o, *[box(0.0007, 0.02, 0.03, (-0.0270 - i * 0.0018, YT, -0.2861), rot=(0, 0.0, 0)) for i in range(4)])
    return o

# ---- the magazine: pressed steel, ribs pushed out along its curve, a foot that slides on
def mag():
    o = strip(0, 1, 0, 1, 0.0212, 0, 0.0030)
    if S.Q == 2: return o
    if S.Q < 1: o = cut(o, ext([(-0.0785, 0.0500), (-0.0785, 0.0300), (-0.1100, 0.0300), (-0.1100, 0.0500)], 0.0180)); o = cut(o, hull([(x, y, z) for x in (-0.02, 0.02) for y, z in ((0.0450, -0.0860), (0.0450, -0.1200), (0.0345, -0.1200), (0.0390, -0.0900))]))
    for sx in (-1, 1):
        for a, b in ((0.14, 0.24), (0.76, 0.86)): o = add(o, strip(0.24, 0.95, a, b, 0.0020, sx * 0.0104, 0.0007 if S.Q < 1 else 0))
    if fine():
        for sx in (-1, 1): o = cut(o, *[cyl(0.0012, 0.004, (sx * 0.0108, *(curve(0, u).lerp(curve(1, u), 0.5)).yz), 'x', ch=0) for u in (0.42, 0.56, 0.70, 0.84)])
        o = cut(o, strip(0.02, 0.98, 0.485, 0.515, 0.0008, 0.0107) if False else box(0.0004, 0.16, 0.0006, (0, -0.06, -0.0700)))
    return o
def magfoot():
    a, b = curve(0, 1), curve(1, 1); d = (b - a).normalized(); n = Vector((0, d.z, -d.y)) * -1; n = n if n.y < 0 else -n; A = a - d * 0.0030; B = b + d * 0.0036
    o = ext([(p.z, p.y, 0.0012) for p in (A - n * 0.0040, A + n * 0.0040, B + n * 0.0040, B - n * 0.0040)], 0.0246, b=0.0012)
    if fine(): c = a.lerp(b, 0.5) + n * 0.0042; o = cut(o, cyl(0.0036, 0.003, c, 'y', ch=0))
    return o
def rnd(x, y, z): return lathe([(0, 0), (0.0046, 0, 0.0002), (0.0048, -0.0006), (0.0048, -0.0012), (0.0042, -0.0016), (0.0042, -0.0024), (0.0048, -0.0032), (0.0047, -0.0190), (0, -0.0190)], (x, y, z))
def brass(): return join(rnd(0.0030, 0.0375, -0.0800), rnd(-0.0034, 0.0305, -0.0800))
def heads(): return join(*[lathe([(0, -0.0180), (0.0045, -0.0180), (0.0045, -0.0215, 0.001), (0.0040, -0.0250, 0.003), (0.0025, -0.0280, 0.0015), (0, -0.0288)], (x, y, -0.0800)) for x, y in ((0.0030, 0.0375), (-0.0034, 0.0305))])

# ---- the stock: two flat bars that slide along the body, the butt they carry, the catch that holds them
def bars():
    o = both_sides(lambda sx: box(0.0042, 0.0098, 0.2130, (sx * 0.0200, 0.0650, 0.1030), b=0.0012))
    if fine(): o = cut(o, *[cyl(0.0024, 0.006, (sx * 0.0215, 0.0650, z), 'x', ch=0) for sx in (-1, 1) for z in (0.090, 0.125, 0.160)])
    return o
def guides(): return both_sides(lambda sx: cut(box(0.0070, 0.0160, 0.0150, (sx * 0.0198, 0.0650, 0.0560), b=0.0014), box(0.0044, 0.0100, 0.03, (sx * 0.0200, 0.0650, 0.0560))) if S.Q < 2 else box(0.0070, 0.0160, 0.0150, (sx * 0.0198, 0.0650, 0.0560)))
def butt():
    o = ext([(0.1960, 0.0760, 0.004), (0.2100, 0.0960, 0.008), (0.2160, 0.0975, 0.002), (0.2165, 0.0060, 0.002), (0.2090, 0.0040, 0.004), (0.2030, 0.0300, 0.02), (0.1960, 0.0540, 0.006)], 0.0440, b=0.0042, bs=seg(6, 3, 1))
    if S.Q == 2: return o
    o = cut(o, hull([(x, y, z) for x in (-0.0125, 0.0125) for y, z in ((0.0860, 0.1900), (0.0200, 0.1900), (0.0240, 0.2110), (0.0860, 0.2110))], b=0.003)); o = add(o, box(0.0300, 0.0140, 0.0160, (0, 0.0650, 0.2040), b=0.0016)); return o
def buttpad():
    o = ext([(0.2160, 0.0980, 0.002), (0.2235, 0.1000, 0.005), (0.2275, 0.0850, 0.03), (0.2265, 0.0500, 0.06), (0.2280, 0.0150, 0.03), (0.2270, 0.0020, 0.004), (0.2160, 0.0040, 0.002)], 0.0452, b=0.0044, bs=seg(6, 3, 1))
    return cut(o, *[box(0.06, 0.0016, 0.0024, (0, 0.0140 + i * 0.0070, 0.2275)) for i in range(11)]) if fine() else o
def stockcatch():
    o = ext([(0.0660, 0.0445, 0.002), (0.0790, 0.0430, 0.003), (0.0800, 0.0370, 0.002), (0.0680, 0.0360, 0.003)], 0.0230, b=0.0014); return cut(o, *[box(0.03, 0.0008, 0.0010, (0, 0.0385 + i * 0.0016, 0.0796)) for i in range(3)]) if fine() else o
LOOP = (-0.0172, 0.0480, 0.0560)
def loopstud(): return lathe([(0, 0), (0.0046, 0), (0.0046, 0.0016, 0.0005), (0.0022, 0.0022), (0.0022, 0.0060, 0.0006), (0, 0.0062)], (-0.0160, 0.0480, 0.0560), 'x', rot=(0, math.pi, 0))
def loop():
    w, h, r = 0.0090, 0.0170, 0.0014; x, y, z = LOOP[0] - 0.0036, LOOP[1], LOOP[2]; P = [(x, y + 0.001, z - w * 0.6), (x, y - 0.003, z - w), (x, y - h, z - w), (x, y - h - 0.002, z - w * 0.75), (x, y - h - 0.002, z + w * 0.75), (x, y - h, z + w), (x, y - 0.003, z + w), (x, y + 0.001, z + w * 0.6), (x, y + 0.0014, z)]
    return sweep(smoothpath(P) if S.Q < 2 else P, r, n=seg(16, 8, 4, 3))

PIECES = [
    ('receiver', receiver, 'enamel', 'body', 2), ('spots', spots, 'enamel', 'body', 0), ('endcap', endcap, 'poly', 'body', 2), ('capstud', capstud, 'bright', 'body', 0), ('bolt', bolt, 'bare', 'bolt', 1),
    ('barrel', barrel, 'blued', 'body', 2), ('lugs', lugs, 'blued', 'body', 1), ('cocktube', cocktube, 'enamel', 'body', 2), ('tubering', tubering, 'phos', 'body', 0), ('nose', nose, 'phos', 'body', 2), ('hood', hood, 'phos', 'body', 2), ('post', post, 'phos', 'body', 1),
    ('handguard', handguard, 'poly', 'body', 2), ('hgpin', hgpin, 'bright', 'body', 0), ('rail', rail, 'anod', 'body', 2), ('claws', claws, 'phos', 'body', 1), ('clawbolts', clawbolts, 'bright', 'body', 1),
    ('dottube', M.dottube, 'optic', 'body', 2), ('mount', M.mount, 'optic', 'body', 2), ('turret_top', M.turret_top, 'optic', 'body', 1), ('turret_side', M.turret_side, 'optic', 'body', 1), ('dimmer', M.dimmer, 'rubber', 'body', 1), ('glass_front', M.glass_front, 'glassF', 'body', 2), ('glass_back', M.glass_back, 'glassB', 'body', 2), ('mountlever', M.mountlever, 'phos', 'body', 1), ('mountbolts', M.mountbolts, 'bright', 'body', 0),
    ('housing', housing, 'poly', 'body', 2), ('guard', guard, 'poly', 'body', 2), ('trigger', trigger, 'phos', 'trigger', 1), ('grip', grip, 'poly', 'body', 2), ('gripcap', gripcap, 'rubber', 'body', 1), ('selector', selector, 'phos', 'selector', 1), ('pushpins', pushpins, 'bright', 'body', 1), ('well', well, 'enamel', 'body', 2), ('paddle', paddle, 'phos', 'paddle', 1),
    ('stem', stem, 'bare', 'act', 2), ('handle', handle, 'poly', 'latch', 2), ('mag', mag, 'magsteel', 'mag', 2), ('magfoot', magfoot, 'magsteel', 'mag', 2), ('brass', brass, 'brass', 'mag', 1), ('heads', heads, 'copper', 'mag', 1),
    ('bars', bars, 'satin', 'stock', 2), ('guides', guides, 'phos', 'body', 1), ('butt', butt, 'poly', 'stock', 2), ('buttpad', buttpad, 'rubber', 'stock', 2), ('stockcatch', stockcatch, 'phos', 'stockcatch', 1), ('loopstud', loopstud, 'bright', 'body', 0), ('loop', loop, 'bright', 'loop', 2),
]
# WHAT MOVES (monstor.py says what each word means)
BONES = {
    'body': {}, 'mag': {'alone': True, 'apart': True}, 'act': {'apart': True, 'z': [0, 0.025, 0.05]}, 'latch': {'at': HNG, 'on': 'act', 'apart': True, 'z': [0, 0.025, 0.05]}, 'bolt': {'apart': True, 'z': [0, 0.02, 0.042]},
    'trigger': {'at': (0, *TRG)}, 'selector': {'at': (0, *SEL), 'apart': True}, 'paddle': {'at': (0, 0.0155, -0.0690), 'apart': True}, 'stock': {'apart': True, 'alone': True}, 'stockcatch': {'at': (0, 0.0440, 0.0680)}, 'loop': {'at': LOOP, 'apart': True},
}
