# THE SNIPER RIFLE, piece by piece (shape.py has the tools, sausage_look.py what it's made of and how it's worn).
# A made-up long rifle on a metal chassis: its own lines, our own maker. The grip, the trigger and the small screws are the ASSAULT RIFLE's (monstor.py)
from shape import *
import shape as S, monstor as M
YB, RR, TOP = 0.07, 0.0175, 0.095; M.TOP = TOP      # the bore's height, the action's radius, the rail's top: the game's own numbers, as are the muzzle (-0.812), the scope (0.122) and the butt (0.355)
YS = 0.122; ZT = -0.040                              # the scope's height, its turrets
hexhead, knurled = M.hexhead, M.knurled
groove = lambda R, r, at: torus(R, r, at, n=seg(56, 20, 8), m=seg(10, 4))      # (a fine ring cut round something)
both_sides = lambda f: join(*[f(sx) for sx in (-1, 1)])

# ---- the action: a round steel receiver, its port on the right, the bolt's handle through a notch at the back
PORT = (-0.1000, -0.0120)
def action():
    o = lathe([(0, -0.1650), (0.0160, -0.1650, 0.0008), (RR, -0.1635), (RR, 0.0660), (0.0160, 0.0720, 0.0015), (0, 0.0720)], (0, YB, 0))
    if S.Q == 2: return o
    o = cut(o, cyl(0.0102, 0.26, (0, YB, 0.010), ch=0))
    o = cut(o, hull([(x, y, z) for x, y in ((0.0060, 0.0610), (0.03, 0.0610), (0.03, 0.0840), (0.0060, 0.0840)) for z in PORT], b=0.0022))
    o = cut(o, box(0.0200, 0.0200, 0.0560, (0, 0.0500, -0.1225)))
    o = cut(o, hull([(0.0040, 0.0480, 0.0455), (0.03, 0.0300, 0.0455), (0.03, 0.0880, 0.0455), (0.0040, 0.0800, 0.0455), (0.0040, 0.0480, 0.09), (0.03, 0.0300, 0.09), (0.03, 0.0880, 0.09), (0.0040, 0.0800, 0.09)], b=0.0015))
    if fine():      # (flats milled along its left, a gas hole, the port's lower lip rounded off where a thumb pushes rounds past)
        o = cut(o, ext([(-0.1480, 0.0770, 0.002), (0.0200, 0.0770, 0.002), (0.0200, 0.0850, 0.002), (-0.1480, 0.0850, 0.002)], 0.004, -0.0181)); o = cut(o, cyl(0.0016, 0.01, (0.0160, 0.0770, -0.1180), 'x', ch=0))
    return o
def rail_back(): return M.rail(0.070, -0.165)
def rail_front(): return M.rail(-0.2850, -0.3650)
def lug(): return lathe([(0.0110, -0.1650), (0.0196, -0.1650, 0.0006), (0.0196, -0.1700, 0.0006), (0.0110, -0.1700)], (0, YB, 0), ring=True)
def chamber(): return lathe([(0.0046, -0.1180), (0.0101, -0.1180), (0.0101, -0.1500), (0.0046, -0.1500)], (0, YB, 0), ring=True)
def railscrews(): return join(*[place(hexhead(0, 0, 0, 0.0022, 0.0018, 1), (0, TOP - 0.0030, z), (0, 0, math.pi / 2)) for z in (0.0550, 0.0250, -0.0950, -0.1450)])

# ---- the bolt, made shut. It turns about the bore, then slides; the shroud on its tail doesn't turn with it
def bolt():
    o = lathe([(0, -0.1150), (0.0078, -0.1150, 0.0004), (0.0098, -0.1130, 0.0004), (0.0098, -0.1060), (0.0092, -0.1050), (0.0092, 0.0715), (0, 0.0715)], (0, YB, 0))
    if S.Q == 2: return o
    if S.Q <= 1:
        for i in range(seg(6, 6, 3)):      # (spiral flutes down its body)
            n = seg(14, 14, 5); a0 = i / seg(6, 6, 3) * math.tau; P = [(math.sin(a0 + t * 1.1) * 0.0098, YB + math.cos(a0 + t * 1.1) * 0.0098, -0.0960 + t * 0.120) for t in [j / n for j in range(n + 1)]]
            if fine(): o = cut(o, sweep(P, 0.0016, n=8, up=(0.1, 1, 0.2)))
    if fine():
        for k in range(3): a = k / 3 * math.tau + 0.5; o = cut(o, place(box(0.0060, 0.0050, 0.0080, (0.0100, 0, -0.1120), rot=(0, 0, 0)), (0, YB, 0), (0, 0, a)))
        o = add(o, box(0.0022, 0.0036, 0.0230, (0.0094, YB + 0.0022, -0.1000), rot=(0, 0, 0.2), b=0.0005))      # (the extractor)
    return o
def handle():      # a stem swept down and back, a tapered knob with a grooved waist
    o = sweep(smoothpath([(0.0050, YB - 0.0015, 0.0535), (0.0170, YB - 0.0080, 0.0540), (0.0250, YB - 0.0180, 0.0555), (0.0298, YB - 0.0270, 0.0575)]), 0.0038, n=seg(28, 20, 8, 5))
    return add(o, box(0.0070, 0.0100, 0.0110, (0.0085, YB - 0.0030, 0.0530), rot=(0, 0, -0.45), b=0.0012)) if S.Q < 2 else o
def knob():
    o = lathe([(0, -0.0040), (0.0052, -0.0040, 0.0006), (0.0058, 0.0000), (0.0098, 0.0110, 0.003), (0.0104, 0.0165, 0.003), (0.0070, 0.0215, 0.003), (0, 0.0225)], (0, 0, 0), n=seg(56, 28, 10, 6))
    if fine():
        for z in (0.0060, 0.0085, 0.0110, 0.0135): o = cut(o, groove(0.0104 - abs(z - 0.0165) * 0.28, 0.0006, (0, 0, z)))
    return place(o, (0.0290, YB - 0.0255, 0.0570), (1.15, 0.45, 0))
def shroud():
    o = lathe([(0, 0.0722), (0.0120, 0.0722, 0.0006), (0.0126, 0.0740), (0.0126, 0.0840, 0.0015), (0.0100, 0.0965, 0.0025), (0.0040, 0.0975), (0.0040, 0.0900), (0, 0.0900)], (0, YB, 0), n=seg(64, 32, 16, 7))
    if fine():
        for i in range(3): o = cut(o, groove(0.0128, 0.0007, (0, YB, 0.0765 + i * 0.0026)))
        o = cut(o, box(0.0030, 0.0100, 0.0200, (-0.0126, YB, 0.0900), b=0.0008))
    return o
def striker(): return lathe([(0, 0.0850), (0.0030, 0.0850), (0.0030, 0.0985, 0.0008), (0, 0.0990)], (0, YB, 0))      # (sticks out when it's cocked: its tail's painted red)

# ---- the chassis: holds the action, the magazine's well, the guard
def chassis():
    o = ext([(0.0980, 0.0760), (0.0980, 0.0340, 0.004), (0.0600, 0.0310, 0.006), (-0.0860, 0.0310, 0.003), (-0.0900, 0.0250, 0.002), (-0.1550, 0.0250, 0.003), (-0.1600, 0.0340, 0.004), (-0.1990, 0.0400, 0.004), (-0.1990, 0.0760)], 0.0400, b=0.0022, bs=seg(4, 3, 1, 1))
    if S.Q == 2: return o
    o = cut(o, cyl(0.0180, 0.3000, (0, YB, -0.0500), ch=0)); o = cut(o, box(0.0356, 0.03, 0.30, (0, YB + 0.0150, -0.05)))
    o = cut(o, box(0.0268, 0.05, 0.0605, (0, 0.0400, -0.1225), b=0.0010, bs=1))
    o = cut(o, hull([(x, y, z) for x in (0.005, 0.03) for y, z in ((0.0640, -0.0990), (0.0640, -0.0130), (0.0900, -0.0040), (0.0900, -0.1080))], b=0.0020), hull([(x, y, z) for x in (0.0100, 0.03) for y, z in ((0.0350, 0.0480), (0.0350, 0.0680), (0.0900, 0.0790), (0.0900, 0.0440))], b=0.0035))
    o = cut(o, box(0.0086, 0.04, 0.0420, (0, 0.0300, -0.0530)))
    if S.Q <= 1:
        for sx in (-1, 1): o = cut(o, ext([(0.0000, 0.0385, 0.003), (-0.0780, 0.0385, 0.003), (-0.0860, 0.0480, 0.003), (-0.0860, 0.0570, 0.003), (0.0300, 0.0570, 0.003), (0.0300, 0.0440, 0.003)], 0.0026, sx * 0.0200))
    if fine():
        for sx in (-1, 1):
            o = cut(o, ext([(-0.0980, 0.0310, 0.003), (-0.1470, 0.0310, 0.003), (-0.1470, 0.0570, 0.003), (-0.0980, 0.0570, 0.003)], 0.0024, sx * 0.0200))
            for i in range(3): o = cut(o, slotcut(sx * 0.0200, 0.0480 + i * 0.0068, -0.1620, -0.1900, 0.0034, 0.0030))
            for z in (0.0420, -0.1750): o = cut(o, cyl(0.0040, 0.0060, (sx * 0.0200, 0.0415 if z > 0 else 0.0405, z), 'x', ch=0))
        for i in range(5): o = cut(o, box(0.0260, 0.0016, 0.0030, (0, 0.0360 + i * 0.0034, -0.1603 - i * 0.0052)))
        o = cut(o, ext([(0.0540, 0.0480, 0.002), (0.0900, 0.0480, 0.002), (0.0900, 0.0640, 0.002), (0.0540, 0.0640, 0.002)], 0.0024, -0.0200))
    return o
def well():      # the well's mouth, flared
    o = ext([(-0.0885, 0.0300), (-0.0875, 0.0235, 0.0015), (-0.1575, 0.0235, 0.0015), (-0.1565, 0.0300)], 0.0410, b=0.0016); return cut(o, hull([(x * s, y, -0.1225 + z * s2) for y, s, s2 in ((0.0220, 1.10, 1.05), (0.0260, 1, 1), (0.0330, 1, 1)) for x in (-0.0136, 0.0136) for z in (-0.0304, 0.0304)])) if S.Q < 2 else o
def guard():
    z0, z1, y1 = -0.0880, -0.0165, 0.0052
    P = [(z0, 0.0270), (z0 + 0.0040, 0.0110), (z1 - 0.0300, y1), (z1 + 0.0020, 0.0260)] if S.Q == 2 else [(z0, 0.0270), (z0 + 0.0008, 0.0180), (z0 + 0.0040, 0.0110), (z0 + 0.0120, 0.0070), (z0 + 0.0330, y1), (z1 - 0.0220, y1 + 0.0006), (z1 - 0.0110, 0.0085), (z1 - 0.0040, 0.0150), (z1 + 0.0020, 0.0260)]
    c = smoothpath([(0, y, z) for z, y in P]); n = len(c); t = 0.0032; A = []; B = []
    for i, p in enumerate(c): d = (c[min(i + 1, n - 1)] - c[max(i - 1, 0)]).normalized(); m = Vector((0, d.z, -d.y)); A.append((p.z + m.z * t / 2, p.y + m.y * t / 2)); B.append((p.z - m.z * t / 2, p.y - m.y * t / 2))
    return ext(A + B[::-1], 0.0124, b=0.0009)
def paddle():      # lets the magazine go: pushed forward by a finger
    o = ext([(-0.0885, 0.0270), (-0.0915, 0.0270), (-0.0925, 0.0170, 0.002), (-0.0960, 0.0095, 0.0012), (-0.0942, 0.0085, 0.0008), (-0.0900, 0.0160, 0.003)], 0.0150, b=0.0006)
    if fine():
        for i in range(3): o = cut(o, box(0.0130, 0.0007, 0.0020, (0, 0.0112 + i * 0.0018, -0.0928 + i * 0.0008), rot=(0.4, 0, 0)))
    return o
def screws(): return both_sides(lambda sx: join(hexhead(sx * 0.0186, 0.0415, 0.0420, 0.0035, 0.0028, sx), hexhead(sx * 0.0186, 0.0405, -0.1750, 0.0035, 0.0028, sx)))
def pins(): return both_sides(lambda sx: join(*[cyl(0.0019, 0.0016, (sx * 0.0190, y, z), 'x') for y, z in ((0.0352, -0.0480), (0.0352, -0.0200))]))
def trigger(): return M.trigger()
def safety():      # on the right, behind the handle: up for safe
    o = lathe([(0, 0), (0.0046, 0), (0.0046, 0.0024, 0.0005), (0, 0.0026)], (0.0195, 0.0440, 0.0250), 'x')
    return add(o, hull([(x, 0.0440 + y, 0.0250 + z) for x, k in ((0.0202, 1), (0.0226, 0.75)) for y, z in ((-0.0030 * k, 0), (0.0030 * k, 0), (-0.0020 * k, -0.0115), (0.0024 * k, -0.0115))], b=0.0004))

# ---- the front: a slotted handguard, a fluted barrel, the brake
HG = [(-0.0165, 0.0360, 0.004), (0.0165, 0.0360, 0.004), (0.0250, 0.0450, 0.005), (0.0250, 0.0800, 0.005), (0.0165, 0.0890, 0.004), (-0.0165, 0.0890, 0.004), (-0.0250, 0.0800, 0.005), (-0.0250, 0.0450, 0.005)]
def hg(t): return [(p[0] * (1 - t / 0.025), 0.0625 + (p[1] - 0.0625) * (1 - t / 0.0265), p[2]) for p in HG]
def handguard():
    o = runz(HG, -0.2000, -0.5600, b=0.0012)
    if S.Q == 2: return o
    o = cut(o, runz(hg(0.0028), -0.2060, -0.5800)); o = cut(o, hull([(x, y, z) for x in (-0.04, 0.04) for y, z in ((0.0950, -0.5430), (0.0950, -0.58), (0.0560, -0.58), (0.0560, -0.5600))]))
    for i in range(6):
        a = -0.2400 - i * 0.0480
        for sx in (-1, 1): o = cut(o, slotcut(sx * 0.0250, 0.0625, a, a - 0.0360, 0.0084, 0.010))
        if i < 2 or fine(): o = cut(o, slotcut(0, 0.0360, a, a - 0.0360, 0.0080, 0.010, 'y')) if i < 3 or i == 5 else o
    if fine():
        for sx in (-1, 1):
            for i in range(8): a = -0.2280 - i * 0.0400; o = cut(o, place(slotcut(0, 0, a, a - 0.0290, 0.0052, 0.012), (sx * 0.0208, 0.0845, 0), (0, 0, sx * 0.815)))
            for z in (-0.2120, -0.2240): o = cut(o, cyl(0.0032, 0.004, (sx * 0.0250, 0.0625, z), 'x', ch=0))
        for i in range(3): o = cut(o, slotcut(0, 0.0890, -0.3850 - i * 0.0500, -0.4200 - i * 0.0500, 0.0080, 0.010, 'y'))
    return o
def hgscrews(): return both_sides(lambda sx: join(*[hexhead(sx * 0.0240, 0.0625, z, 0.0028, 0.0020, sx) for z in (-0.2120, -0.2240)]))
def cups(): return both_sides(lambda sx: lathe([(0.0042, 0), (0.0066, 0), (0.0066, 0.0016, 0.0005), (0.0052, 0.0019), (0.0042, 0.0014)], (sx * 0.0248, 0.0625, -0.5400), 'x', ring=True, rot=(0, 0 if sx > 0 else math.pi, 0)))
ZF, ZM = -0.7300, -0.7420
def barrel():
    o = lathe([(0.0042, -0.1700), (0.0160, -0.1700), (0.0160, -0.2300, 0.003), (0.0122, -0.2700, 0.004), (0.0115, -0.5600), (0.0115, ZF, 0.0005), (0.0105, ZF - 0.0005), (0.0105, ZM - 0.002), (0.0042, ZM - 0.002)], (0, YB, 0), ring=True)
    if S.Q <= 1:
        for i in range(6):
            a = i / 6 * math.tau + math.pi / 6; r = 0.0036; c = lathe([(0, -0.7120), (r * 0.6, -0.7090), (r, -0.7030), (r, -0.5730), (r * 0.6, -0.5670), (0, -0.5640)], (math.sin(a) * 0.0135, YB + math.cos(a) * 0.0135, 0), n=seg(20, 14, 6))
            if S.Q == 1 and i % 2: continue
            o = cut(o, c)
    return o
def brake():      # three chambers, open at the sides, their walls leaning back; a bolt each side under it to clamp it
    o = lathe([(0.0050, ZM + 0.004), (0.0128, ZM + 0.004, 0.0008), (0.0145, ZM - 0.0040, 0.0010), (0.0145, -0.8080, 0.0010), (0.0128, -0.8120, 0.0008), (0.0050, -0.8120)], (0, YB, 0), ring=True)
    if S.Q == 2: return o
    o = cut(o, box(0.06, 0.01, 0.08, (0, YB + 0.0178, -0.7770)), box(0.06, 0.01, 0.08, (0, YB - 0.0178, -0.7770)))
    for i in range(3):
        z = -0.7600 - i * 0.0160
        for sx in (-1, 1): o = cut(o, hull([(sx * x, YB + y, z + d + s * 0.0050) for x, d in ((0.0050, 0), (0.0200, 0.0060)) for y in (-0.0085, 0.0085) for s in (-1, 1)], b=0.0012))
    if fine():
        for i in range(3): o = cut(o, cyl(0.0011, 0.02, (0, YB + 0.0150, -0.7600 - i * 0.0160), 'y', ch=0))
        for sx in (-1, 1): o = cut(o, box(0.004, 0.012, 0.0070, (sx * 0.0155, YB, -0.7450)))
    return o

# ---- the bipod, folded back under the front: each leg turns on its own pin
BX, BY, BZ = 0.0115, 0.0300, -0.5340
def bipod():
    o = hull([(x, y, z) for x, y in ((-0.0150, 0.0370), (0.0150, 0.0370), (0.0180, 0.0320), (-0.0180, 0.0320), (0.0180, 0.0260), (-0.0180, 0.0260)) for z in (-0.5180, -0.5480)], b=0.0016)
    if S.Q < 2: o = cut(o, *[box(0.0100, 0.0160, 0.0260, (sx * BX, 0.0290, -0.5300)) for sx in (-1, 1)])
    return o
def leg(sx):
    o = lathe([(0, 0.0000), (0.0048, 0.0000, 0.0008), (0.0048, 0.1100, 0.0006), (0.0058, 0.1110, 0.0006), (0.0058, 0.1240, 0.0008), (0, 0.1240)], (sx * BX, BY, BZ), n=seg(48, 16, 8, 4))
    if S.Q == 2: return o
    o = add(o, cyl(0.0056, 0.0084, (sx * BX, BY, BZ), 'x'))
    if fine():
        for i in range(3): o = cut(o, groove(0.0060, 0.0006, (sx * BX, BY, BZ + 0.1142 + i * 0.0034)))
    return o
def legtube(sx):
    o = lathe([(0, 0.1230), (0.0034, 0.1230), (0.0034, 0.1780), (0, 0.1780)], (sx * BX, BY, BZ), n=seg(48, 12, 6))
    if fine():
        for i in range(4): o = cut(o, groove(0.0036, 0.0006, (sx * BX, BY, BZ + 0.1320 + i * 0.0080)))
    return o
def foot(sx): return lathe([(0, 0.1740), (0.0054, 0.1740, 0.0008), (0.0062, 0.1800, 0.001), (0.0062, 0.1880, 0.002), (0.0040, 0.1910, 0.001), (0, 0.1912)], (sx * BX, BY, BZ), n=seg(48, 14, 8, 4))
def legpins(): return both_sides(lambda sx: hexhead(sx * 0.0180, BY, BZ, 0.0030, 0.0026, sx))

# ---- the stock: a skeleton, a cheek piece on two posts, the pad on two rods
def stock():
    O = [(0.0985, 0.0745), (0.3220, 0.0745, 0.004), (0.3360, 0.0660, 0.006), (0.3360, -0.0720, 0.006), (0.3300, -0.0800, 0.004), (0.2700, -0.0680, 0.02), (0.1800, -0.0300, 0.02), (0.1200, 0.0040, 0.01), (0.1020, 0.0300, 0.004), (0.0985, 0.0380)]
    o = ext(O, 0.0350, b=0.0030, bs=seg(5, 3, 1, 1)); o = cut(o, ext([(0.1500, 0.0500, 0.004), (0.3000, 0.0500, 0.008), (0.3120, 0.0350, 0.006), (0.3120, -0.0450, 0.008), (0.2900, -0.0520, 0.008), (0.2350, -0.0250, 0.02), (0.1700, 0.0100, 0.015)], 0.06))
    if S.Q == 2: return o
    o = cut(o, cyl(0.0136, 0.0760, (0, YB, 0.1330), ch=0)); o = cut(o, box(0.0272, 0.02, 0.0760, (0, YB + 0.0100, 0.1330)))      # (the way the bolt comes back)
    for sx in (-1, 1):
        o = cut(o, ext([(0.1180, 0.0240, 0.004), (0.1420, 0.0100, 0.006), (0.2300, -0.0370, 0.010), (0.2900, -0.0620, 0.006), (0.2860, -0.0665, 0.004), (0.2250, -0.0450, 0.010), (0.1500, -0.0090, 0.010), (0.1210, 0.0120, 0.006)], 0.0030, sx * 0.0175))
        if fine():
            o = cut(o, ext([(0.1700, 0.0560, 0.002), (0.3080, 0.0560, 0.002), (0.3150, 0.0640, 0.002), (0.1700, 0.0640, 0.002)], 0.0024, sx * 0.0175)); o = cut(o, slotcut(sx * 0.0175, 0.0100, 0.3240, 0.3241, 0.0070, 0.006))
            for y in (-0.0300, -0.0420, -0.0540): o = cut(o, cyl(0.0022, 0.006, (sx * 0.0175, y, 0.3240), 'x', ch=0))
    return o
def hinge():      # the knuckle it folds on, left
    o = lathe([(0, 0.0370), (0.0056, 0.0370, 0.0006), (0.0056, 0.0480, 0.0004), (0.0050, 0.0484), (0.0050, 0.0490), (0.0056, 0.0494, 0.0004), (0.0056, 0.0610, 0.0004), (0.0050, 0.0614), (0.0050, 0.0620), (0.0056, 0.0624, 0.0004), (0.0056, 0.0735, 0.0006), (0, 0.0735)], (-0.0195, 0, 0.0985), 'y'); return o
def hingepin(): return lathe([(0, 0.0360), (0.0028, 0.0360, 0.0006), (0.0028, 0.0748, 0.0006), (0, 0.0748)], (-0.0195, 0, 0.0985), 'y')
def hingebutton(): return lathe([(0, 0), (0.0048, 0), (0.0048, 0.0030, 0.0008), (0, 0.0032)], (-0.0178, 0.0560, 0.1120), 'x', rot=(0, math.pi, 0))
def cheek():
    o = ext([(0.1740, 0.0760), (0.1740, 0.0880, 0.005), (0.1900, 0.0945, 0.008), (0.3120, 0.0960, 0.010), (0.3200, 0.0900, 0.004), (0.3200, 0.0760)], 0.0340, b=0.0060, bs=seg(7, 4, 2, 1))
    if fine(): o = cut(o, *[box(0.06, 0.0009, 0.1380, (sx * 0.0465, 0.0800, 0.2470)) for sx in (-1, 1)])
    return o
def posts(): return join(*[cyl(0.0036, 0.0180, (0, 0.0720, z), 'y') for z in (0.2050, 0.2900)])
def wheel(): return place(knurled(0.0092, 0.0058, 22), (-0.0172, 0.0605, 0.2000), (0, -math.pi / 2, 0))
def plate(): return ext([(0.3355, 0.0700, 0.004), (0.3385, 0.0700, 0.001), (0.3385, -0.0770, 0.001), (0.3355, -0.0770, 0.004)], 0.0380, b=0.0008)
def pad():
    o = ext([(0.3384, 0.0730, 0.003), (0.3520, 0.0740, 0.006), (0.3530, 0.0300, 0.03), (0.3510, -0.0100, 0.05), (0.3550, -0.0780, 0.006), (0.3384, -0.0800, 0.004)], 0.0430, b=0.0050, bs=seg(6, 3, 1, 1))
    if fine():
        for i in range(17): y = -0.0640 + i * 0.0078; o = cut(o, box(0.0340, 0.0026, 0.0030, (0, y, 0.3535 if y < -0.03 or y > 0.04 else 0.3520)))
        for sx in (-1, 1): o = cut(o, *[box(0.0030, 0.13, 0.0014, (sx * 0.0215, -0.0030, z)) for z in (0.3425, 0.3460)])
    return o
def rods(): return join(*[cyl(0.0032, 0.0300, (0, y, 0.3300)) for y in (0.0300, -0.0250)])

# ---- the scope: its tube, the bell, the eyepiece, three turrets, two rings
def tube_():
    o = lathe([(0.0125, -0.2720), (0.0268, -0.2720, 0.0005), (0.0280, -0.2708, 0.0005), (0.0280, -0.2620), (0.0272, -0.2612), (0.0272, -0.2590), (0.0280, -0.2582), (0.0280, -0.2200, 0.006), (0.0162, -0.1760, 0.012), (0.0150, -0.1680, 0.004), (0.0150, 0.0520, 0.004), (0.0172, 0.0620, 0.003), (0.0172, 0.0760), (0.0125, 0.0760)], (0, YS, 0), ring=True, n=seg(128, 48, 16, 7))
    if S.Q == 2: return o
    o = cut(o, lathe([(0, -0.30), (0.0250, -0.30), (0.0250, -0.2450), (0.0125, -0.2400), (0, -0.2400)], (0, YS, 0)))
    b = box(0.0330, 0.0330, 0.0420, (0, YS, ZT), b=0.0070, bs=seg(6, 4, 2)); o = add(o, b); o = add(o, cyl(0.0118, 0.0060, (0, YS + 0.0180, ZT), 'y'), cyl(0.0118, 0.0060, (0.0180, YS, ZT), 'x'), cyl(0.0112, 0.0060, (-0.0180, YS, ZT), 'x'))
    return o
def eyepiece():
    o = lathe([(0.0140, 0.0960), (0.0192, 0.0960, 0.0005), (0.0196, 0.0975), (0.0196, 0.1180, 0.0015), (0.0186, 0.1220, 0.0010), (0.0160, 0.1220), (0.0160, 0.1185), (0.0140, 0.1185)], (0, YS, 0), ring=True); return o
def zoom():      # the ring that makes it bigger, and its little lever
    o = lathe([(0.0140, 0.0762), (0.0190, 0.0762, 0.0006), (0.0190, 0.0955, 0.0006), (0.0140, 0.0955)], (0, YS, 0), ring=True)
    if fine():
        for i in range(24): a = i / 24 * math.tau; o = cut(o, place(box(0.0014, 0.0016, 0.0120, (0.0194, 0, 0.0885)), (0, YS, 0), (0, 0, a)))
    return add(o, place(hull([(x, y, z) for x, k in ((0.0180, 1), (0.0275, 0.7)) for y in (-0.0028 * k, 0.0028 * k) for z in (0.0885 - 0.0050 * k, 0.0885 + 0.0050 * k)], b=0.0008), (0, YS, 0), (0, 0, 0.45))) if S.Q < 2 else o
def turret(r, t): 
    if S.Q > 0: return lathe([(0, 0), (r, 0), (r, t, 0.0006), (0, t)], (0, 0, 0), n=seg(24, 24, 12))
    o = add(lathe([(0, 0), (r * 0.94, 0), (r * 0.94, t * 0.42), (r * 0.9, t * 0.45), (0, t * 0.45)], (0, 0, 0)), place(knurled(r, t * 0.58, 34, 0.0006), (0, 0, t * 0.42))); return o
def turret_top(): return place(turret(0.0125, 0.0150), (0, YS + 0.0200, ZT), (-math.pi / 2, 0, 0))
def turret_side(): return place(turret(0.0125, 0.0130), (0.0200, YS, ZT), (0, math.pi / 2, 0))
def turret_left(): return place(turret(0.0110, 0.0110), (-0.0200, YS, ZT), (0, -math.pi / 2, 0))
RZ = (-0.1150, 0.0100)
def rings():
    L = []
    for z in RZ:
        o = box(0.0250, 0.0190, 0.0170, (0, TOP + 0.0060, z), b=0.0012)
        if S.Q < 2:
            o = add(o, lathe([(0.0120, z - 0.0085), (0.0188, z - 0.0085, 0.0006), (0.0188, z + 0.0085, 0.0006), (0.0120, z + 0.0085)], (0, YS, 0), ring=True)); o = add(o, box(0.0480, 0.0090, 0.0150, (0, YS, z), b=0.0010))
            o = cut(o, cyl(0.0149, 0.05, (0, YS, z), ch=0), runz([(-0.0108, TOP - 0.009), (0.0108, TOP - 0.009), (0.0108, TOP - 0.0032), (0.0084, TOP - 0.0002), (-0.0084, TOP - 0.0002), (-0.0108, TOP - 0.0032)], z + 0.05, z - 0.05))
            if fine(): o = cut(o, *[box(0.0120, 0.0007, 0.03, (sx * 0.0240, YS, z)) for sx in (-1, 1)])
        L.append(o)
    return join(*L)
def ringbolts():
    L = []
    for z in RZ:
        for sx in (-1, 1): L += [place(hexhead(0, 0, 0, 0.0021, 0.0022, 1), (sx * 0.0213, YS + 0.0052, z + d), (0, 0, math.pi / 2)) for d in (-0.0042, 0.0042)]
        L.append(hexhead(0.0132, TOP + 0.0010, z, 0.0036, 0.0028, 1))
    return join(*L)
def level():      # a spirit level on the back ring: a little green glass tube
    return cyl(0.0024, 0.0150, (0, TOP + 0.0072, 0.0205), 'x')
def levelbody(): o = box(0.0200, 0.0072, 0.0060, (0, TOP + 0.0060, 0.0210), b=0.0008); return cut(o, box(0.0120, 0.0060, 0.0060, (0, TOP + 0.0080, 0.0240)), cyl(0.0025, 0.0160, (0, TOP + 0.0072, 0.0205), 'x', ch=0))
def glass_front(): return lathe([(0, -0.2520), (0.0250, -0.2490), (0.0250, -0.2470), (0, -0.2470)], (0, YS, 0), n=seg(96, 48, 16, 7))
def glass_back(): return lathe([(0, 0.1150), (0.0150, 0.1150), (0.0150, 0.1165), (0, 0.1182)], (0, YS, 0), n=seg(72, 36, 14, 7))

# ---- the magazine: pressed steel, ribs down its sides, a moulded foot; big brass rounds in it
def mag():
    o = ext([(-0.0930, 0.0500, 0.001), (-0.0930, -0.0340, 0.001), (-0.1520, -0.0340, 0.001), (-0.1520, 0.0500, 0.001)], 0.0250, b=0.0016)
    if S.Q == 2: return o
    o = cut(o, box(0.0228, 0.0300, 0.0560, (0, 0.0480, -0.1225)))
    for sx in (-1, 1):
        for i in range(3): z = -0.1075 - i * 0.0150; o = cut(o, ext([(z + 0.0035, -0.0270, 0.002), (z - 0.0035, -0.0270, 0.002), (z - 0.0035, 0.0240, 0.002), (z + 0.0035, 0.0240, 0.002)], 0.0016, sx * 0.0125)) if S.Q <= 1 else o
        if fine(): o = cut(o, *[cyl(0.0013, 0.004, (sx * 0.0125, -0.0200 + j * 0.0105, -0.0985), 'x', ch=0) for j in range(5)])
    return o
def magfoot():
    o = ext([(-0.0905, -0.0325, 0.001), (-0.0905, -0.0415, 0.003), (-0.1545, -0.0415, 0.003), (-0.1545, -0.0325, 0.001)], 0.0310, b=0.0022)
    if fine(): o = cut(o, *[box(0.0240, 0.0012, 0.0022, (0, -0.0416, -0.1080 - i * 0.0058)) for i in range(6)])
    return o
def rnd(x, y, z): return lathe([(0, 0), (0.0072, 0, 0.0002), (0.0072, -0.0012), (0.0062, -0.0018), (0.0062, -0.0030), (0.0071, -0.0040), (0.0069, -0.0360, 0.002), (0.0045, -0.0405, 0.001), (0.0045, -0.0450), (0, -0.0450)], (x, y, z))
def brass(): return join(rnd(0.0034, 0.0440, -0.0955), rnd(-0.0036, 0.0330, -0.0955))
def heads(): return join(*[lathe([(0, 0.002), (0.0042, 0.002), (0.0042, -0.0020), (0.0026, -0.0075), (0.0005, -0.0105), (0, -0.0106)], (x, y, -0.1400)) for x, y in ((0.0034, 0.0440), (-0.0036, 0.0330))])

PIECES = [
    ('action', action, 'blued', 'body', 2), ('rail_back', rail_back, 'anod', 'body', 2), ('rail_front', rail_front, 'anod', 'body', 1), ('lug', lug, 'phos', 'body', 1), ('chamber', chamber, 'bare', 'body', 1), ('railscrews', railscrews, 'bright', 'body', 0),
    ('bolt', bolt, 'bolt', 'act', 2), ('handle', handle, 'bolt', 'act', 2), ('knob', knob, 'poly2', 'act', 2), ('shroud', shroud, 'phos', 'shroud', 2), ('striker', striker, 'red', 'striker', 1),
    ('chassis', chassis, 'od', 'body', 2), ('well', well, 'od', 'body', 1), ('guard', guard, 'od', 'body', 2), ('paddle', paddle, 'phos', 'paddle', 1), ('screws', screws, 'bright', 'body', 1), ('pins', pins, 'bright', 'body', 0), ('trigger', trigger, 'bolt', 'trigger', 1), ('safety', safety, 'phos', 'safety', 1),
    ('grip', M.grip, 'poly', 'body', 2), ('gripcap', M.gripcap, 'poly', 'body', 0),
    ('handguard', handguard, 'od', 'body', 2), ('hgscrews', hgscrews, 'bright', 'body', 0), ('cups', cups, 'phos', 'body', 0), ('barrel', barrel, 'park', 'body', 2), ('brake', brake, 'phos', 'body', 2),
    ('bipod', bipod, 'anod', 'body', 2), ('leg_l', lambda: leg(-1), 'anod', 'leg_l', 2), ('leg_r', lambda: leg(1), 'anod', 'leg_r', 2), ('legtube_l', lambda: legtube(-1), 'bright', 'leg_l', 1), ('legtube_r', lambda: legtube(1), 'bright', 'leg_r', 1), ('foot_l', lambda: foot(-1), 'rubber', 'leg_l', 2), ('foot_r', lambda: foot(1), 'rubber', 'leg_r', 2), ('legpins', legpins, 'bright', 'body', 0),
    ('stock', stock, 'od', 'body', 2), ('hinge', hinge, 'phos', 'body', 1), ('hingepin', hingepin, 'bright', 'body', 0), ('hingebutton', hingebutton, 'phos', 'body', 0), ('cheek', cheek, 'poly', 'cheek', 2), ('posts', posts, 'bright', 'cheek', 0), ('wheel', wheel, 'poly', 'wheel', 1), ('plate', plate, 'anod', 'pad', 1), ('pad', pad, 'rubber', 'pad', 2), ('rods', rods, 'bright', 'pad', 0),
    ('tube', tube_, 'optic', 'body', 2), ('eyepiece', eyepiece, 'optic', 'body', 2), ('zoom', zoom, 'optic2', 'zoom', 2), ('turret_top', turret_top, 'optic', 'turret_top', 2), ('turret_side', turret_side, 'optic', 'turret_side', 2), ('turret_left', turret_left, 'optic', 'turret_left', 1), ('rings', rings, 'anod', 'body', 2), ('ringbolts', ringbolts, 'bright', 'body', 0),
    ('levelbody', levelbody, 'anod', 'body', 0), ('level', level, 'glow', 'body', 0), ('glass_front', glass_front, 'glassF', 'body', 2), ('glass_back', glass_back, 'glassB', 'body', 2),
    ('mag', mag, 'magsteel', 'mag', 2), ('magfoot', magfoot, 'poly', 'mag', 2), ('brass', brass, 'brass', 'mag', 1), ('heads', heads, 'copper', 'mag', 1),
]
# WHAT MOVES (monstor.py says what each word means)
SL = {'apart': True, 'z': [0, 0.035, 0.07]}
BONES = {
    'body': {}, 'mag': {'alone': True, 'apart': True}, 'act': {'at': (0, YB, 0), 'alone': True, **SL}, 'shroud': {'at': (0, YB, 0), **SL}, 'striker': {'at': (0, YB, 0), **SL}, 'trigger': {'at': (0, 0.0392, -0.0472)}, 'safety': {'at': (0.0195, 0.0440, 0.0250), 'apart': True}, 'paddle': {'at': (0, 0.0265, -0.0900)},
    'leg_l': {'at': (-BX, BY, BZ), 'apart': True}, 'leg_r': {'at': (BX, BY, BZ), 'apart': True}, 'cheek': {'apart': True}, 'wheel': {'at': (-0.0172, 0.0605, 0.2000)}, 'pad': {'apart': True}, 'zoom': {'at': (0, YS, 0)}, 'turret_top': {'at': (0, YS + 0.0200, ZT)}, 'turret_side': {'at': (0.0200, YS, ZT)}, 'turret_left': {'at': (-0.0200, YS, ZT)},
}
