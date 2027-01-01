# THE CROSSBOW, piece by piece (shape.py has the tools, xbow_look.py what it's made of and how it's worn).
# Made up: a machined deck and riser, laminated wooden limbs split in two a side, wheels on their tips, a moulded stock with a hole through it. Modelled drawn back, with a bolt
# laid on it; js/weapons/moves.js bowPose() lets it go. The grip and the trigger are the ASSAULT RIFLE's own (monstor.py)
from shape import *
import shape as S, monstor as M
YB, YS, TOP = 0.068, 0.121, 0.0975          # the bolt's height, the scope's, the rail's top: the game's own numbers, as are the point (-0.478) and the butt (0.326)
M.TOP = TOP
hexhead, knurled = M.hexhead, M.knurled
both_sides = lambda f: join(*[f(sx) for sx in (-1, 1)])
CAM = (0.175, -0.372); ROOT = (0.046, -0.449); LATCH = -0.0490

# ---- the trigger's box, the deck in front of it with its groove, the rail on top
def housing():
    o = ext([(0.0780, 0.0320, 0.003), (0.0780, 0.0880, 0.004), (-0.0360, 0.0900, 0.008), (-0.0480, 0.0810, 0.004), (-0.0480, 0.0560, 0.002), (-0.0940, 0.0500, 0.008), (-0.1000, 0.0320, 0.003)], 0.0440, b=0.0030, bs=seg(5, 2, 1))
    if S.Q == 2: return o
    o = cut(o, box(0.0240, 0.0130, 0.0500, (0, YB + 0.0005, -0.0480), b=0.0015), box(0.0084, 0.03, 0.0420, (0, 0.0330, -0.0520)))
    if S.Q < 1:
        for sx in (-1, 1): o = cut(o, ext([(0.0660, 0.0420, 0.003), (0.0660, 0.0720, 0.003), (0.0100, 0.0720, 0.003), (-0.0020, 0.0420, 0.003)], 0.0030, sx * 0.0222), ext([(-0.0120, 0.0420, 0.003), (-0.0010, 0.0720, 0.003), (-0.0330, 0.0720, 0.003), (-0.0380, 0.0560, 0.003), (-0.0600, 0.0500, 0.003), (-0.0600, 0.0420, 0.003)], 0.0030, sx * 0.0222))
        o = cut(o, *[ext([(a, 0.0865), (a, 0.0950), (a - 0.0160, 0.0950), (a - 0.0160, 0.0865)], 0.0120) for a in (0.0600, 0.0330)])
    return o
def rail(): return M.rail(0.0700, -0.0350)
def railfoot(): return box(0.0150, 0.0080, 0.0980, (0, 0.0905, 0.0170), b=0.0008)
def claw():      # what holds the string: two fingers and the roller they let go with
    return join(*[ext([(-0.0455, 0.0600, 0.001), (-0.0520, 0.0630, 0.001), (-0.0535, 0.0720, 0.0015), (-0.0505, 0.0735, 0.001), (-0.0490, 0.0690, 0.001), (-0.0440, 0.0690), (-0.0330, 0.0680), (-0.0330, 0.0600)], 0.0038, sx * 0.0074, b=0.0004) for sx in (-1, 1)])
SAFE = (0.0770, 0.0560)
def safety():
    y, z = SAFE; L = lambda sx: add(lathe([(0, 0), (0.0052, 0), (0.0052, 0.0024, 0.0005), (0, 0.0028)], (sx * 0.0216, y, z), 'x', rot=(0, 0 if sx > 0 else math.pi, 0)), hull([(sx * xx, y + a, z + b) for xx, k in ((0.0222, 1), (0.0256, 0.8)) for a, b in ((0.0036 * k, 0), (-0.0036 * k, 0), (0.0022 * k, -0.0160), (-0.0022 * k, -0.0160))], b=0.0006))
    o = both_sides(L); return cut(o, *[box(0.06, 0.01, 0.0007, (0.0, y, z - 0.0095 - i * 0.0018)) for i in range(4)]) if S.Q < 0 else o
def pins(): return join(*[hexhead(sx * 0.0222, y, z, 0.0034, 0.0016, sx) for sx in (-1, 1) for y, z in ((0.0460, 0.0560), (0.0400, -0.0780), (0.0780, -0.0260))])
def guard():
    P = [(-0.0860, 0.0330), (-0.0200, 0.0330)]; z0, z1, y1 = -0.0870, -0.0140, 0.0040
    Q = [(z0, 0.0330), (z0 + 0.004, y1 + 0.004), (z1 - 0.018, y1), (z1, 0.0330)] if S.Q == 2 else [(z0, 0.0330), (z0 + 0.0005, 0.0180), (z0 + 0.0040, 0.0090), (z0 + 0.0130, y1 + 0.0006), (z1 - 0.0300, y1), (z1 - 0.0150, y1 + 0.0040), (z1 - 0.0040, 0.0170), (z1 + 0.0020, 0.0330)]
    c = smoothpath([(0, y, z) for z, y in Q]); n = len(c); A = []; B = []; t = 0.0036
    for i, p in enumerate(c): d = (c[min(i + 1, n - 1)] - c[max(i - 1, 0)]).normalized(); m = Vector((0, d.z, -d.y)); A.append((p.z + m.z * t / 2, p.y + m.y * t / 2)); B.append((p.z - m.z * t / 2, p.y - m.y * t / 2))
    return ext(A + B[::-1], 0.0130, b=0.0011)
TRG = (M.TRG[0] - 0.0030, M.TRG[1] - 0.0060)
def trigger(): return place(M.trigger(), (0, -0.0030, -0.0060))
def deck():
    o = runz([(-0.0140, 0.0290, 0.004), (0.0140, 0.0290, 0.004), (0.0170, 0.0360, 0.004), (0.0170, 0.0560, 0.003), (0.0130, 0.0634, 0.0016), (-0.0130, 0.0634, 0.0016), (-0.0170, 0.0560, 0.003), (-0.0170, 0.0360, 0.004)], -0.0900, -0.4240, b=0.0010)
    o = add(o, runz([(-0.0120, 0.0450), (0.0120, 0.0450), (0.0120, 0.0634, 0.0012), (-0.0120, 0.0634, 0.0012)], -0.0440, -0.0950, b=0.0006))
    if S.Q == 2: return o
    o = cut(o, runz([(-0.0024, 0.0660), (0.0024, 0.0660), (0.0024, 0.0520, 0.001), (-0.0024, 0.0520, 0.001)], -0.0400, -0.44), cyl(0.0049, 0.42, (0, YB - 0.0004, -0.24), ch=0, n=seg(64, 24, 10)))      # (the groove the bolt's lowest vane runs in, and the channel it lies in)
    for i in range(7):      # (windows right through it)
        z = -0.1120 - i * 0.0430; h = 0.0115
        o = cut(o, ext([(z, 0.0385, 0.003), (z - 0.0300, 0.0385, 0.003), (z - 0.0330, 0.0500, 0.003), (z - 0.0030, 0.0500, 0.003)], 0.06)) if S.Q < 1 or i % 1 == 0 else o
    return o

# ---- the fore-end: moulded, a ledge each side to keep your fingers under the string
def forend():
    o = loft([[(x, y, z) for x, y in superell(0, 0.0140 + dy, hw, hh, e, seg(72, 32, 14, 8))] for z, dy, hw, hh, e in ((-0.1560, 0.0080, 0.0155, 0.0090, 4), (-0.1640, 0.0020, 0.0176, 0.0150, 3.6), (-0.1880, 0.0, 0.0182, 0.0178, 3.2), (-0.2450, 0.0, 0.0184, 0.0180, 3.2), (-0.3000, 0.0, 0.0182, 0.0178, 3.2), (-0.3240, 0.0020, 0.0176, 0.0150, 3.6), (-0.3320, 0.0080, 0.0155, 0.0090, 4))])
    for sx in (-1, 1): o = add(o, runz([(sx * 0.0150, 0.0310, 0.0005), (sx * 0.0150, 0.0265, 0.002), (sx * 0.0330, 0.0300, 0.003), (sx * 0.0366, 0.0340, 0.002), (sx * 0.0366, 0.0480, 0.0012), (sx * 0.0342, 0.0480, 0.0012), (sx * 0.0334, 0.0350, 0.002), (sx * 0.0310, 0.0330, 0.002)][::sx], -0.1700, -0.3200, b=0.0008))
    if S.Q == 2: return o
    o = cut(o, runz([(-0.0142, 0.0288), (0.0142, 0.0288), (0.0172, 0.0360), (0.0172, 0.06), (-0.0172, 0.06), (-0.0172, 0.0360)], -0.1, -0.4))
    if S.Q < 1:
        for sx in (-1, 1): o = cut(o, *[ext([(-0.1860 - i * 0.0280, 0.0390, 0.002), (-0.2040 - i * 0.0280, 0.0390, 0.002), (-0.2040 - i * 0.0280, 0.0440, 0.002), (-0.1860 - i * 0.0280, 0.0440, 0.002)], 0.01, sx * 0.0350) for i in range(5)])
        for i in range(9): o = cut(o, hull([(x, y, -0.1960 - i * 0.0122 + d * k) for x in (-0.03, 0.03) for y, k in ((-0.0026, 0.3), (-0.0060, 1)) for d in (-0.0026, 0.0026)]))
    return o

# ---- the riser: cut from one block, a tower each side for the limbs to sit in; the plates and bolts that hold them; the cables' rod and slide
def riser():
    o = box(0.0560, 0.0400, 0.0540, (0, 0.0415, -0.4430), b=0.0040, bs=seg(4, 2, 1))
    for sx in (-1, 1): o = add(o, ext([(-0.4190, 0.0200, 0.005), (-0.4190, 0.0960, 0.006), (-0.4560, 0.0960, 0.010), (-0.4700, 0.0820, 0.006), (-0.4700, 0.0330, 0.008), (-0.4540, 0.0200, 0.006)], 0.0210, sx * 0.0350, b=0.0024, bs=seg(4, 2, 1)))
    if S.Q == 2: return o
    for sx in (-1, 1):
        for dy in (-0.0170, 0.0170): o = cut(o, hull([(sx * x, YB + dy + y, z) for x, z in ((0.0330, -0.4620), (0.0330, -0.4370), (0.0600, -0.4460), (0.0600, -0.4210)) for y in (-0.0066, 0.0066)], b=0.0008 if S.Q < 1 else 0))
    o = cut(o, box(0.0300, 0.0240, 0.08, (0, YB + 0.0040, -0.443), b=0.002))
    if S.Q < 1:
        o = cut(o, hull([(x, y, z) for x, y in ((-0.0180, 0.0500), (0.0180, 0.0500), (-0.0100, 0.0300), (0.0100, 0.0300)) for z in (-0.4600, -0.4800)], b=0.0025)); o = cut(o, cyl(0.0060, 0.1, (0, 0.0370, -0.4400), 'x', ch=0))
        for sx in (-1, 1): o = cut(o, ext([(-0.4260, 0.0630, 0.002), (-0.4620, 0.0630, 0.002), (-0.4620, 0.0730, 0.002), (-0.4260, 0.0730, 0.002)], 0.0030, sx * 0.0452))
    return o
def plates(): return both_sides(lambda sx: join(*[box(0.0190, 0.0030, 0.0280, (sx * 0.0350, y, -0.4420), b=0.0008) for y in (0.0975, )]))
def riserbolts():
    L = [place(hexhead(0, 0, 0, 0.0036, 0.0036, 1), (sx * 0.0350, 0.1004, z), (0, 0, math.pi / 2)) for sx in (-1, 1) for z in (-0.4340, -0.4500)] + [hexhead(sx * 0.0460, 0.0400, z, 0.0034, 0.0030, sx) for sx in (-1, 1) for z in (-0.4300, -0.4560)]
    return join(*L)
def rod(): return cyl(0.0032, 0.0660, (0, 0.0160, -0.3900), 'z')
def rodpost(): return hull([(x, y, z) for x in (-0.0060, 0.0060) for y, z in ((0.0110, -0.4160), (0.0110, -0.4260), (0.0240, -0.4160), (0.0240, -0.4340))], b=0.0012)
def slide(): o = box(0.0200, 0.0120, 0.0130, (0, 0.0160, -0.3920), b=0.0014); return cut(o, *[box(0.0300, 0.0022, 0.0060, (0, 0.0160 + dy, -0.3920 + 0.005 * s)) for dy, s in ((0.0032, 1), (-0.0032, -1))]) if fine() else o

# ---- the limbs: two a side, glued up in layers, thick in the pocket, thin in the middle, and the forks at their tips
def limb(sx, dy):
    (x0, z0), (x1, z1) = (0.0345, -0.4555), (0.1842, -0.3668); d = Vector((x1 - x0, 0, z1 - z0)); L = d.length; d.normalize(); m = Vector((-d.z, 0, d.x)); k = seg(16, 10, 4, 1); secs = []
    for i in range(k + 1):
        t = i / k; c = Vector((x0, 0, z0)) + d * (L * t) - m * (0.0060 * math.sin(t * math.pi)); w = 0.0115 - 0.0040 * math.sin(min(1, t * 1.15) * math.pi) ** 1.3; h = 0.0126 - 0.0022 * t
        secs.append([(sx * (c.x + m.x * a), YB + dy + b, c.z + m.z * a) for a, b in ([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)] if S.Q > 0 else [(-w / 2 + 0.0011, -h / 2), (w / 2 - 0.0011, -h / 2), (w / 2, -h / 2 + 0.0011), (w / 2, h / 2 - 0.0011), (w / 2 - 0.0011, h / 2), (-w / 2 + 0.0011, h / 2), (-w / 2, h / 2 - 0.0011), (-w / 2, -h / 2 + 0.0011)])][::sx])
    return loft(secs)
def limbs(sx): return join(limb(sx, -0.0170), limb(sx, 0.0170))
def wraps(sx): return join(*[place(box(0.0140, 0.0150, 0.0030, (0, 0, 0), b=0.0008), (sx * x, YB + dy, z), (0, sx * (math.pi / 2 - 0.535), 0)) for dy in (-0.0170, 0.0170) for x, z in ((0.1560, -0.3855),)])
def wheel(sx):
    x, z = CAM; A = (sx * x, YB, z); o = lathe([(0, -0.0052), (0.0274, -0.0052, 0.0006), (0.0274, -0.0028), (0.0250, 0.0), (0.0274, 0.0028), (0.0274, 0.0052, 0.0006), (0, 0.0052)], A, 'y', n=seg(96, 44, 20, 9))
    if S.Q == 2: return o
    o = add(o, place(lathe([(0, 0.0045), (0.0172, 0.0045), (0.0172, 0.0066), (0.0156, 0.0078), (0.0172, 0.0092, 0.0004), (0, 0.0092)], (0, 0, 0), 'y', n=seg(72, 32, 16)), (sx * (x - 0.0050), YB, z - 0.0050)), lathe([(0, -0.0110), (0.0070, -0.0110, 0.0005), (0.0070, 0.0110, 0.0005), (0, 0.0110)], A, 'y'))
    if S.Q < 1:
        for i in range(5): a = i / 5 * math.tau + 0.5; o = cut(o, lathe([(0, -0.02), (0.0052 if i % 2 else 0.0042, -0.02), (0.0052 if i % 2 else 0.0042, 0.02), (0, 0.02)], (sx * (x + math.cos(a) * 0.0172), YB, z + math.sin(a) * 0.0172), 'y'))
    return o
def axle(sx): return lathe([(0, -0.0262), (0.0036, -0.0262), (0.0036, -0.0246), (0.0026, -0.0244), (0.0026, 0.0244), (0.0036, 0.0246), (0.0036, 0.0262), (0, 0.0262)], (sx * CAM[0], YB, CAM[1]), 'y')
A0 = (0.1617, YB, -0.3474)
def twist(a, b, r, turns):      # a laid rope: three strands close up, a plain round one further off
    a, b = Vector(a), Vector(b)
    if S.Q >= 0: return sweep([a, b], r, n=seg(8, 8, 5, 3))
    d = (b - a).normalized(); u = d.cross(Vector((0, 1, 0))).normalized(); v = d.cross(u); n = turns * 8
    return join(*[sweep([a.lerp(b, i / n) + (u * math.cos(i / 8 * math.tau + q) + v * math.sin(i / 8 * math.tau + q)) * r * 0.5 for i in range(n + 1)], r * 0.56, n=6) for q in (0, math.tau / 3, 2 * math.tau / 3)])
def string(sx): return twist((sx * A0[0], YB, A0[2]), (sx * 0.0002, YB, LATCH), 0.0017, 48)
def serving(sx):      # where it's gripped: wound round and round
    return lathe([(0.0008, 0), (0.0023, 0, 0.0003), (0.0023, 0.0300, 0.0003), (0.0008, 0.0300)], (0, YB, LATCH), 'z', n=seg(32, 12, 6), rot=(0, math.atan2(sx * A0[0], A0[2] - LATCH), 0))
def cable(sx): return join(*[twist((sx * 0.1690, YB + dy * 0.6, -0.3860), (sx * 0.0070, 0.0160 + dy * 0.32, -0.3920), 0.0012, 26) for dy in (-0.0100, 0.0100)])

# ---- the stirrup your foot goes in, its rubber sleeve
ST = [(-0.0300, 0.0320, -0.4620), (-0.0385, 0.0300, -0.4850), (-0.0410, 0.0250, -0.5150), (-0.0370, 0.0180, -0.5480), (-0.0220, 0.0140, -0.5640), (0, 0.0130, -0.5670), (0.0220, 0.0140, -0.5640), (0.0370, 0.0180, -0.5480), (0.0410, 0.0250, -0.5150), (0.0385, 0.0300, -0.4850), (0.0300, 0.0320, -0.4620)]
def stirrup(): return sweep(smoothpath(ST) if S.Q < 2 else ST[::2], 0.0044, n=seg(24, 10, 6, 4))
def sleeve(): return sweep(smoothpath(ST[3:8]), 0.0058, n=seg(28, 12, 6, 4))

# ---- the stock: one moulding with a hole through it, a soft cheek rest, a pad; a cup for a sling
def stock():
    o = ext([(0.0740, 0.0860, 0.003), (0.1500, 0.0860, 0.006), (0.1900, 0.0900, 0.03), (0.3080, 0.0910, 0.003), (0.3080, -0.0640, 0.005), (0.2920, -0.0640, 0.010), (0.2300, -0.0400, 0.04), (0.1400, -0.0050, 0.03), (0.1000, 0.0060, 0.014), (0.0740, 0.0340, 0.004)], 0.0380, b=0.0070, bs=seg(7, 3, 1))
    o = cut(o, ext([(0.1040, 0.0660, 0.010), (0.1700, 0.0640, 0.02), (0.2830, 0.0640, 0.012), (0.2860, -0.0380, 0.012), (0.2380, -0.0210, 0.03), (0.1450, 0.0140, 0.02), (0.1060, 0.0320, 0.010)], 0.06)) 
    if S.Q == 2: return o
    o = cut(o, box(0.0260, 0.012, 0.1360, (0, 0.0940, 0.2200), b=0.002))
    if fine():
        for sx in (-1, 1): o = cut(o, ext([(0.0860, 0.0780, 0.002), (0.2950, 0.0820, 0.002), (0.2950, 0.0700, 0.002), (0.0860, 0.0720, 0.002)], 0.0020, sx * 0.0195)); o = cut(o, *[box(0.004, 0.0300, 0.0016, (sx * 0.0192, 0.0000, 0.2960 - i * 0.0036), b=0) for i in range(2)])
    return o
def cheek(): return loft([[(x, y, z) for x, y in superell(0, 0.0875 + dy, hw, hh, 3.2, seg(64, 30, 14, 7))] for z, dy, hw, hh in ((0.1500, -0.003, 0.0110, 0.0050), (0.1540, -0.0005, 0.0170, 0.0082), (0.1800, 0.0005, 0.0188, 0.0092), (0.2640, 0.0010, 0.0188, 0.0092), (0.2860, 0.0, 0.0172, 0.0084), (0.2900, -0.002, 0.0110, 0.0055))])
def pad():
    o = ext([(0.3070, 0.0920, 0.002), (0.3180, 0.0940, 0.006), (0.3245, 0.0800, 0.03), (0.3225, 0.0200, 0.08), (0.3255, -0.0450, 0.04), (0.3220, -0.0660, 0.006), (0.3070, -0.0660, 0.002)], 0.0420, b=0.0048, bs=seg(6, 3, 1)); return cut(o, *[box(0.06, 0.0018, 0.0030, (0, -0.0540 + i * 0.0088, 0.3250)) for i in range(16)]) if fine() else o
def cups(): return join(*[lathe([(0.0034, -0.0010), (0.0058, -0.0010), (0.0058, 0.0016, 0.0005), (0.0034, 0.0012)], (sx * 0.0190, -0.0440, 0.2800), 'x', ring=True, rot=(0, 0 if sx > 0 else math.pi, 0)) for sx in (-1, 1)])

# ---- the scope
def scope():
    o = lathe([(0.0105, -0.1120), (0.0196, -0.1120, 0.0005), (0.0205, -0.1110, 0.0005), (0.0205, -0.0900, 0.004), (0.0127, -0.0660, 0.010), (0.0127, 0.0760, 0.008), (0.0170, 0.0880, 0.003), (0.0170, 0.0960), (0.0105, 0.0960)], (0, YS, 0), ring=True, n=seg(112, 44, 18, 8))
    if S.Q == 2: return o
    o = cut(o, lathe([(0, -0.13), (0.0180, -0.13), (0.0178, -0.1000), (0.0105, -0.0960), (0, -0.0960)], (0, YS, 0))); b = box(0.0290, 0.0290, 0.0300, (0, YS, 0.0150), b=0.0060, bs=seg(6, 3, 1))
    return add(o, b, cyl(0.0088, 0.0050, (0, YS + 0.0150, 0.0150), 'y'), cyl(0.0088, 0.0050, (0.0150, YS, 0.0150), 'x'), cyl(0.0088, 0.0050, (-0.0150, YS, 0.0150), 'x'))
def eyepiece(): return lathe([(0.0120, 0.0960), (0.0178, 0.0960, 0.0005), (0.0178, 0.1150, 0.001), (0.0172, 0.1160), (0.0172, 0.1270, 0.0015), (0.0146, 0.1280, 0.0006), (0.0146, 0.1230), (0.0120, 0.1230)], (0, YS, 0), ring=True, n=seg(96, 40, 16, 8))
def capT(): return place(knurled(0.0084, 0.0080, 26), (0, YS + 0.0174, 0.0150), (-math.pi / 2, 0, 0))
def capR(): return place(knurled(0.0084, 0.0080, 26), (0.0174, YS, 0.0150), (0, math.pi / 2, 0))
def capL(): return place(knurled(0.0084, 0.0100, 26), (-0.0174, YS, 0.0150), (0, -math.pi / 2, 0))
def glass_front(): return lathe([(0, -0.1040), (0.0178, -0.1022), (0.0178, -0.1005), (0, -0.1005)], (0, YS, 0), n=seg(80, 40, 16, 7))
def glass_back(): return lathe([(0, 0.1220), (0.0140, 0.1210), (0.0140, 0.1190), (0, 0.1190)], (0, YS, 0), n=seg(72, 32, 14, 7))
def rings():
    L = []
    for z in (-0.0220, 0.0520):
        o = box(0.0250, 0.0120, 0.0140, (0, TOP + 0.0030, z), b=0.0010)
        if S.Q < 2: o = add(o, lathe([(0.0110, z - 0.0070), (0.0160, z - 0.0070, 0.0006), (0.0160, z + 0.0070, 0.0006), (0.0110, z + 0.0070)], (0, YS, 0), ring=True), box(0.0410, 0.0080, 0.0124, (0, YS, z), b=0.0010)); o = cut(o, cyl(0.0126, 0.05, (0, YS, z), ch=0), runz([(-0.0108, TOP - 0.009), (0.0108, TOP - 0.009), (0.0108, TOP - 0.0032), (0.0084, TOP - 0.0002), (-0.0084, TOP - 0.0002), (-0.0108, TOP - 0.0032)], z + 0.05, z - 0.05))
        L.append(o)
    return join(*L)
def ringbolts(): return join(*[place(hexhead(0, 0, 0, 0.0019, 0.0020, 1), (sx * 0.0182, YS + 0.0048, z + d), (0, 0, math.pi / 2)) for z in (-0.0220, 0.0520) for sx in (-1, 1) for d in (-0.0036, 0.0036)] + [hexhead(0.0132, TOP + 0.0006, z, 0.0034, 0.0026, 1) for z in (-0.0220, 0.0520)])

# ---- the bolt (it's the magazine: one at a time)
def shaft(): return cyl(0.0045, 0.3900, (0, YB, -0.2490), n=seg(48, 18, 8, 5), ch=0)
def nock(): o = lathe([(0, -0.0470), (0.0042, -0.0470, 0.001), (0.0049, -0.0530), (0.0049, -0.0620), (0.0045, -0.0640), (0, -0.0640)], (0, YB, 0)); return cut(o, box(0.02, 0.0030, 0.0060, (0, YB, -0.0480))) if S.Q < 1 else o
def vane(a): return place(ext([(-0.0700, 0.0040), (-0.0800, 0.0130, 0.004), (-0.0880, 0.0140, 0.006), (-0.1340, 0.0100, 0.02), (-0.1540, 0.0040)], 0.0009, b=0.0002 if S.Q < 1 else 0), (0, YB, 0), (0, 0, a))
def vane_w(): return vane(math.pi)
def vanes_y(): return join(vane(math.pi / 3), vane(-math.pi / 3))
def tip(): return lathe([(0, -0.4400), (0.0045, -0.4400), (0.0052, -0.4460, 0.001), (0.0052, -0.4580, 0.001), (0.0030, -0.4680, 0.002), (0.0002, -0.4780), (0, -0.4780)], (0, YB, 0))
def blades(): return join(*[place(cut(ext([(-0.4460, 0.0030), (-0.4500, 0.0130, 0.0006), (-0.4735, 0.0020), (-0.4735, 0.0010), (-0.4460, 0.0010)], 0.0008, b=0.0003), ext([(-0.4520, 0.0048), (-0.4535, 0.0092), (-0.4610, 0.0052)], 0.01)) if S.Q < 1 else ext([(-0.4460, 0.0030), (-0.4500, 0.0130), (-0.4735, 0.0020)], 0.0008), (0, YB, 0), (0, 0, i / 3 * math.tau)) for i in range(3)])

PIECES = [
    ('housing', housing, 'anod', 'body', 2), ('rail', rail, 'anod', 'body', 2), ('railfoot', railfoot, 'anod', 'body', 1), ('claw', claw, 'bright', 'claw', 0), ('safety', safety, 'phos', 'safety', 1), ('pins', pins, 'bright', 'body', 1), ('guard', guard, 'anod', 'body', 2), ('trigger', trigger, 'bright', 'trigger', 1),
    ('grip', M.grip, 'poly', 'body', 2), ('gripcap', M.gripcap, 'poly', 'body', 0), ('deck', deck, 'deck', 'body', 2), ('forend', forend, 'poly', 'body', 2),
    ('riser', riser, 'deck', 'body', 2), ('plates', plates, 'anod', 'body', 1), ('riserbolts', riserbolts, 'bright', 'body', 1), ('rod', rod, 'bright', 'body', 1), ('rodpost', rodpost, 'anod', 'body', 1), ('slide', slide, 'poly', 'body', 1),
    ('limb_l', lambda: limbs(-1), 'wood', 'limb_l', 2), ('limb_r', lambda: limbs(1), 'wood', 'limb_r', 2), ('wrap_l', lambda: wraps(-1), 'rubber', 'limb_l', 1), ('wrap_r', lambda: wraps(1), 'rubber', 'limb_r', 1),
    ('wheel_l', lambda: wheel(-1), 'anod', 'wheel_l', 2), ('wheel_r', lambda: wheel(1), 'anod', 'wheel_r', 2), ('axle_l', lambda: axle(-1), 'bright', 'limb_l', 1), ('axle_r', lambda: axle(1), 'bright', 'limb_r', 1),
    ('string_l', lambda: string(-1), 'cord', 'string_l', 2), ('string_r', lambda: string(1), 'cord', 'string_r', 2), ('serve_l', lambda: serving(-1), 'wind', 'string_l', 1), ('serve_r', lambda: serving(1), 'wind', 'string_r', 1), ('cable_l', lambda: cable(-1), 'cord', 'cable_l', 1), ('cable_r', lambda: cable(1), 'cord', 'cable_r', 1),
    ('stirrup', stirrup, 'anod', 'body', 2), ('sleeve', sleeve, 'rubber', 'body', 1), ('stock', stock, 'poly', 'body', 2), ('cheek', cheek, 'rubber', 'body', 2), ('pad', pad, 'rubber', 'body', 2), ('cups', cups, 'bright', 'body', 0),
    ('scope', scope, 'optic', 'body', 2), ('eyepiece', eyepiece, 'rubber', 'body', 2), ('capT', capT, 'optic', 'body', 1), ('capR', capR, 'optic', 'body', 1), ('capL', capL, 'optic', 'body', 1), ('glass_front', glass_front, 'glassF', 'body', 2), ('glass_back', glass_back, 'glassB', 'body', 2), ('rings', rings, 'anod', 'body', 1), ('ringbolts', ringbolts, 'bright', 'body', 0),
    ('shaft', shaft, 'carbon', 'mag', 2), ('nock', nock, 'yellow', 'mag', 1), ('vane_w', vane_w, 'white', 'mag', 1), ('vanes_y', vanes_y, 'yellow', 'mag', 2), ('tip', tip, 'bright', 'mag', 2), ('blades', blades, 'bright', 'mag', 1),
]
BONES = {
    'body': {}, 'mag': {'alone': True, 'apart': True}, 'claw': {'at': (0, 0.0640, -0.0380)}, 'safety': {'at': (0, *SAFE)}, 'trigger': {'at': (0, *TRG)},
    **{f'{n}_{s}': {'at': at, **o} for s, sx in (('l', -1), ('r', 1)) for n, at, o in (('limb', (sx * ROOT[0], YB, ROOT[1]), {'apart': True}), ('wheel', (sx * CAM[0], YB, CAM[1]), {'on': f'limb_{s}'}), ('string', (sx * A0[0], YB, A0[2]), {'apart': True}), ('cable', (sx * 0.1690, YB, -0.3860), {'apart': True}))},
}
