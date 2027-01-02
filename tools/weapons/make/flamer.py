# THE FLAMETHROWER, piece by piece (shape.py has the tools, flamer_look.py what it's made of and how it's worn). Our own, made up from the outside in:
# an olive tube on a rail and a grip, a red bottle hung under it, a pipe out of the front in a slotted shield with a little burner under it.
# The grip, the trigger and the rail are the ASSAULT RIFLE's (monstor.py), the guard the CROSSBOW's (xbow.py)
from shape import *
import shape as S, monstor as M, lean, xbow as X
ext, runz, plan, box, hull, lathe = lean.tools()
YB, R, TOP = 0.062, 0.027, 0.0970; M.TOP = TOP      # the tube's middle, how fat it is, the rail's top: the game's own numbers, as are the end of it (-0.546), the bottle's place and the front grip's
TY, RT, TZ0, TZ1 = 0.002, 0.033, -0.105, -0.268; ZN = -0.546
hexhead, knurled = X.hexhead, M.knurled
both_sides = lambda f: join(*[f(sx) for sx in (-1, 1)])
at_x = lambda o, sx, y, z: place(o, (sx, y, z), (0, math.pi / 2 if sx > 0 else -math.pi / 2, 0))

# ---- the tube: a turned body, three clamps round it, a rubber cap on the back
def tube_():
    o = lathe([(0, 0.1020), (0.0235, 0.1020), (0.0235, 0.0985), (0.0262, 0.0975, 0.0008), (R, 0.0950), (R, 0.0560), (R - 0.0012, 0.0550), (R - 0.0012, 0.0520), (R, 0.0510), (R, -0.1060), (R - 0.0010, -0.1070), (R - 0.0010, -0.1100), (R, -0.1110), (R, -0.2980, 0.002), (0.0238, -0.3050, 0.002), (0.0238, -0.3120, 0.001), (0.0200, -0.3190, 0.002), (0, -0.3190)], (0, YB, 0), n=seg(140, 52, 18, 8))
    if S.Q == 2: return o
    if fine(): o = cut(o, hull([(x, YB + y, z) for x in (-0.03, -0.0225) for y in (-0.0034, 0.0034) for z in (0.0160, -0.0400)], b=0.0030), cyl(0.0060, 0.006, (-0.0275, YB - 0.0060, -0.1420), 'x', ch=0))      # (the knob's slot, on the left; where the hose goes in)
    return o
CZ = (0.0780, -0.1250, -0.2880)
def bands():
    L = []
    for z in CZ:
        L.append(lathe([(R - 0.001, z - 0.0055), (R + 0.0017, z - 0.0055, 0.0005), (R + 0.0017, z + 0.0055, 0.0005), (R - 0.001, z + 0.0055)], (0, YB, 0), ring=True, n=seg(140, 48, 18, 8)))
        if S.Q < 2: L += [box(0.0060, 0.0034, 0.0100, (-R - 0.0038, YB + 0.0100 + d, z), rot=(0, 0, 0.36), b=0.0006) for d in (-0.0026, 0.0026)]
    return join(*L)
def bandbolts(): return join(*[place(hexhead(0, 0, 0, 0.0023, 0.0020, 1), (-R - 0.0046, YB + 0.0146, z), (0, 0, math.pi / 2 + 0.36)) for z in CZ])
def endcap():
    o = lathe([(0, 0.1310), (0.0190, 0.1320, 0.004), (0.0262, 0.1305, 0.004), (0.0287, 0.1240, 0.002), (0.0287, 0.1020, 0.0012), (0.0250, 0.1000), (0, 0.1000)], (0, YB, 0), n=seg(140, 52, 18, 8))
    if fine(): o = cut(o, *[place(box(0.0040, 0.0022, 0.0185, (0.0296, 0, 0.1155), b=0.0006), (0, YB, 0), (0, 0, (i + 0.5) / 24 * math.tau)) for i in range(24)], lathe([(0.0100, 0.1290), (0.0116, 0.1290), (0.0116, 0.1400), (0.0100, 0.1400)], (0, YB, 0), ring=True, n=seg(64, 28)))
    return o
def capdisc(): return lathe([(0, 0.1306), (0.0094, 0.1306), (0.0094, 0.1322, 0.0005), (0, 0.1326)], (0, YB, 0), n=seg(64, 26, 10))
def saddle(): return runz([(-0.0092, 0.0840), (0.0092, 0.0840), (0.0092, 0.0892, 0.001), (-0.0092, 0.0892, 0.001)], -0.0080, -0.2440, b=0.0006)
def rail_top(): return M.rail(-0.0120, -0.2400)
def railbolts(): return join(*[place(hexhead(0, 0, 0, 0.0030, 0.0018, 1), (0, TOP - 0.0035, z), (0, 0, math.pi / 2)) for z in (-0.0630, -0.1230, -0.1830)])

# ---- the sights: two leaves that fold, one with a hole to look through, one with a post between two ears
SR, SF = (0.1018, -0.0300), (0.1018, -0.2200)
def sightbase(z):
    o = join(box(0.0236, 0.0052, 0.0190, (0, TOP - 0.0002, z), b=0.0009), *[box(0.0036, 0.0074, 0.0076, (sx * 0.0074, TOP + 0.0052, z + 0.0050), b=0.0010) for sx in (-1, 1)]); return o
def sightbases(): return join(sightbase(-0.0350), sightbase(-0.2250))
def sightbolts(): return join(*[hexhead(0.0112, TOP - 0.0004, z, 0.0027, 0.0024, 1) for z in (-0.0350, -0.2250)], *[cyl(0.0012, 0.0196, (0, y, z), 'x', n=seg(24, 10)) for y, z in (SR, SF)])
def sight_r():
    o = ext([(-0.0320, 0.0996), (-0.0280, 0.0996), (-0.0280, 0.1190, 0.001), (-0.0318, 0.1190, 0.001)], 0.0106, b=0.0006); o = add(o, lathe([(0, -0.0320), (0.0066, -0.0320), (0.0066, -0.0280), (0, -0.0280)], (0, 0.1135, 0), n=seg(48, 20, 10)))
    if S.Q < 2: o = cut(o, lathe([(0, -0.04), (0.0021, -0.04), (0.0021, -0.0290), (0.0040, -0.0275), (0.0040, -0.02), (0, -0.02)], (0, 0.1135, 0), n=seg(40, 16, 8)))
    return o
def sight_f():
    o = box(0.0106, 0.0052, 0.0042, (0, 0.1020, -0.2200), b=0.0006); E = [place(ext([(-0.2182, 0.1010), (-0.2182, 0.1150, 0.001), (-0.2196, 0.1190, 0.001), (-0.2216, 0.1190, 0.001), (-0.2222, 0.1150), (-0.2222, 0.1010)], 0.0016, b=0.0003), (sx * 0.0054, 0, 0)) for sx in (-1, 1)]
    return join(o, *E, lathe([(0.0016, 0), (0.0010, 0.0100), (0.0010, 0.0118, 0.0002), (0, 0.0118)], (0, 0.1018, -0.2200), 'y', n=seg(20, 8)))

# ---- the handle: a moulded housing under the tube, the grip and trigger, the priming knob on the left
def housing():
    o = ext([(0.0640, 0.0500), (0.0640, 0.0400, 0.005), (0.0470, 0.0262, 0.007), (-0.0920, 0.0262, 0.003), (-0.1040, 0.0340, 0.004), (-0.1040, 0.0500)], 0.0320, b=0.0034, bs=seg(6, 3, 1, 1))
    if S.Q == 2: return o
    o = cut(o, box(0.0086, 0.03, 0.0420, (0, 0.0240, -0.0530)))
    if fine():
        for sx in (-1, 1): o = cut(o, ext([(0.0540, 0.0400, 0.003), (0.0420, 0.0305, 0.004), (0.0040, 0.0305, 0.003), (0.0040, 0.0450, 0.003), (0.0540, 0.0450, 0.003)], 0.0018, sx * 0.0160))
        o = cut(o, *[box(0.0030, 0.0016, 0.0380, (sx * 0.0156, 0.0335 + i * 0.0042, 0.0280), b=0.0003) for sx in (-1, 1) for i in range(3 if S.Q < 0 else 0)])
    return o
def housepins(): return both_sides(lambda sx: join(*[hexhead(sx * 0.0156, y, z, 0.0031, 0.0016, sx) for y, z in ((0.0385, -0.0160), (0.0385, -0.0960), (0.0440, 0.0588))]))
SAFE = (0.0385, 0.0060 - 0.0100)
def safety():      # a lever on the left by the thumb
    o = lathe([(0, 0), (0.0044, 0), (0.0044, 0.0024, 0.0005), (0, 0.0028)], n=seg(40, 16, 8)); at_x(o, -0.0158, SAFE[0], SAFE[1]); b = hull([(-0.0164 - d, SAFE[0] + y, SAFE[1] + z) for d in (0, 0.0024) for y, z in ((0.0026, 0.002), (-0.0026, 0.002), (0.0022, 0.0150), (-0.0030, 0.0158))], b=0.0005)
    o = add(o, b); return cut(o, *[box(0.0012, 0.0060, 0.0007, (-0.0190, SAFE[0], SAFE[1] + 0.0085 + i * 0.0016)) for i in range(4)]) if fine() else o
def knob():
    o = at_x(join(cyl(0.0024, 0.0110, (0, 0, 0.0020), n=seg(32, 14, 8)), cyl(0.0052, 0.0014, (0, 0, 0.0012), n=seg(40, 18, 8))), -R + 0.0002, YB, -0.0300)
    k = place(knurled(0.0072, 0.0098, 24 if S.Q < 1 else 3, 0.0008), (-R - 0.0068, YB, -0.0300), (0, -math.pi / 2, 0)) if S.Q < 1 else at_x(lathe([(0, 0), (0.0072, 0), (0.0072, 0.0098), (0, 0.0098)]), -R - 0.0068, YB, -0.0300); return join(o, k)
def knobslide(): return hull([(-0.0236 - d * 0.0010, YB + y, z) for d in (0, 1) for y in (-0.0030, 0.0030) for z in (0.0120, -0.0380)], b=0.0004)      # (the strip that fills its slot)
SW = (0.0400, -0.0700)
def switchbox():
    o = box(0.0070, 0.0170, 0.0300, (0.0180, SW[0] - 0.0008, SW[1]), b=0.0014)
    if fine(): o = cut(o, box(0.0030, 0.0106, 0.0200, (0.0215, SW[0] - 0.0008, SW[1]), b=0.0005))
    return o
def switch(): return join(hull([(0.0200 + (0.0036 if z < 0 else 0.0012) * d, SW[0] - 0.0008 + y, SW[1] + z) for d in (0, 1) for y in (-0.0044, 0.0044) for z in (-0.0090, 0.0090)], b=0.0005))
FLIP = (0.0230, SW[0] + 0.0072)
def flip():      # the red lid over it, hinged along its top
    o = ext([(SW[1] + 0.0140, FLIP[1] - 0.0160, 0.002), (SW[1] + 0.0140, FLIP[1] + 0.0008, 0.001), (SW[1] - 0.0140, FLIP[1] + 0.0008, 0.001), (SW[1] - 0.0140, FLIP[1] - 0.0160, 0.002)], 0.0052, 0.0244, b=0.0010)
    if S.Q > 0: return o
    o = cut(o, box(0.0040, 0.0140, 0.0240, (0.0222, FLIP[1] - 0.0070, SW[1]))); return join(o, cyl(0.0014, 0.0260, (0.0222, FLIP[1] + 0.0006, SW[1]), 'z', n=seg(24, 10)), box(0.0020, 0.0020, 0.0120, (0.0268, FLIP[1] - 0.0156, SW[1]), b=0.0006))

# ---- its plate (right), the box that makes the spark (left, at the back) and its lead
def dataplate():
    o = ext([(-0.1340, YB - 0.0080, 0.0015), (-0.1340, YB + 0.0120, 0.0015), (-0.1960, YB + 0.0120, 0.0015), (-0.1960, YB - 0.0080, 0.0015)], 0.0030, R - 0.0002, b=0.0004); return o
def platebolts(): return join(*[hexhead(R + 0.0008, YB + y, z, 0.0019, 0.0014, 1) for y in (-0.0052, 0.0092) for z in (-0.1375, -0.1925)])
def sparkbox():
    o = box(0.0150, 0.0230, 0.0400, (-R - 0.0035, YB + 0.0010, 0.0320 + 0.0100), b=0.0024, bs=seg(4, 2, 1)); 
    if fine(): o = cut(o, box(0.0020, 0.0120, 0.0230, (-R - 0.0110, YB + 0.0010, 0.0420), b=0.0006), *[box(0.0030, 0.0240, 0.0010, (-R - 0.0110, YB + 0.0010, z)) for z in (0.0262, 0.0578)])
    return o
def sparkcap(): return place(knurled(0.0056, 0.0050, 18, 0.0006), (-R - 0.0036, YB + 0.0010, 0.0620)) if S.Q < 1 else lathe([(0, 0.0620), (0.0056, 0.0620), (0.0056, 0.0670), (0, 0.0670)], (-R - 0.0036, YB + 0.0010, 0), n=8)
LEAD = [(-R - 0.0050, YB - 0.0070, 0.0230), (-R - 0.0054, YB - 0.0090, 0.0140), (-R + 0.0010, YB - 0.0155, -0.0060), (-R + 0.0035, YB - 0.0175, -0.0700), (-R + 0.0035, YB - 0.0175, -0.2200), (-R + 0.0045, YB - 0.0185, -0.2950), (-0.0160, YB - 0.0200, -0.3200), (-0.0050, YB - 0.0240, -0.3350), (-0.0010, YB - 0.0235, -0.3460)]
def lead(): return sweep(smoothpath(LEAD, seg(12, 5, 2)), 0.0015, n=seg(14, 7, 4))
def leadclips(): return join(*[place(box(0.0052, 0.0050, 0.0050, (0, 0, 0), b=0.0010), (-R + 0.0030, YB - 0.0172, z), (0, 0, 0.6)) for z in (-0.0480, -0.1700, -0.2560)])
def boot(): return lathe([(0, 0), (0.0016, 0), (0.0026, 0.0030), (0.0026, 0.0100, 0.0005), (0, 0.0100)], LEAD[0][:2] + (0.0150,), n=seg(24, 10))
def stud(): return join(lathe([(0, 0.0000), (0.0030, 0), (0.0030, 0.0030, 0.0005), (0.0022, 0.0060, 0.0005), (0, 0.0060)], (0, 0.0345, 0.0780), 'y', n=seg(32, 14)), cyl(0.0016, 0.0060, (0, 0.0330, 0.0780), 'x', n=seg(20, 8)))
LOOP = (0, 0.0330, 0.0780)
def loop(): return sweep(smoothpath([(0.0034, 0.0330, 0.0780), (0.0070, 0.0300, 0.0780), (0.0130, 0.0235, 0.0780), (0.0130, 0.0195, 0.0780), (0.0110, 0.0180, 0.0780), (-0.0110, 0.0180, 0.0780), (-0.0130, 0.0195, 0.0780), (-0.0130, 0.0235, 0.0780), (-0.0070, 0.0300, 0.0780), (-0.0034, 0.0330, 0.0780)], seg(8, 3, 1)), 0.0012, n=seg(16, 7, 4), up=(0, 0, 1))

# ---- what the bottle hangs in: two padded hooks off the tube and a latch; the hose up to the tube
HZ = (-0.1360, -0.2400)
def hooks():
    L = []
    for z in HZ:
        o = box(0.0340, 0.0150, 0.0130, (0, YB - R - 0.0020, z), b=0.0016); o = cut(o, cyl(R - 0.0004, 0.03, (0, YB, z), n=seg(96, 40, 14, 6), ch=0), cyl(RT + 0.0012, 0.03, (0, TY, z), n=seg(96, 40, 14, 6), ch=0)) if S.Q < 2 else o; L.append(o)
        if S.Q < 2: L += [hull([(sx * x, y, z + d) for x, y in ((0.0140, 0.0340), (0.0200, 0.0340), (0.0250, 0.0270), (0.0210, 0.0270)) for d in (-0.0050, 0.0050)], b=0.0008) for sx in (-1, 1)]
    return join(*L)
def hookbolts(): return both_sides(lambda sx: join(*[hexhead(sx * 0.0166, YB - R - 0.0005, z, 0.0026, 0.0018, sx) for z in HZ]))
LATCH = (-0.0188, 0.0320, -0.1870)
def latchbase(): return join(box(0.0200, 0.0080, 0.0260, (-0.0110, 0.0352, -0.1870), b=0.0012), cyl(0.0016, 0.0120, LATCH, 'z', n=seg(20, 8)))
def latch():      # over the bottle's shoulder: flung up to let it go
    o = ext([(-0.1950, 0.0345, 0.001), (-0.1790, 0.0345, 0.001), (-0.1800, 0.0140, 0.002), (-0.1940, 0.0140, 0.002)], 0.0022, 0, b=0.0005); place(o, (0, -LATCH[1], 0.1870)); place(o, (-0.0180 - 0.0052, LATCH[1], -0.1870), (0, 0, 0.62 * -1)); return o
HOSE = [(-0.0060, 0.0100, -0.1010), (-0.0160, 0.0100, -0.1010), (-0.0250, 0.0130, -0.1015), (-0.0330, 0.0230, -0.1060), (-0.0375, 0.0370, -0.1180), (-0.0370, 0.0490, -0.1330), (-0.0335, 0.0555, -0.1410), (-0.0275, 0.0560, -0.1420)]
def hose(): return sweep(smoothpath(HOSE[1:-1], seg(14, 6, 2)), 0.0043, n=seg(40, 16, 7, 4))
def hoseends():
    f = lambda p, q, L, r=0.0056: (lambda a, d: place(lathe([(0, -0.001), (r * 0.86, -0.001), (r * 0.86, L * 0.35), (r, L * 0.38, 0.0004), (r, L * 0.95, 0.0005), (r * 0.7, L), (0, L)], n=seg(40, 16, 8)), a, d.to_track_quat('Z', 'Y').to_euler()))(Vector(p), (Vector(q) - Vector(p)).normalized())
    return join(f(HOSE[0], HOSE[1], 0.0150), f(HOSE[-1], HOSE[-2], 0.0130), *([place(lathe([(0, 0), (0.0076, 0), (0.0076, 0.0050), (0, 0.0050)], n=6), (-0.0262, 0.0560, -0.1420), (0, -math.pi / 2, 0))] if S.Q < 2 else []))

# ---- the front grip: a moulded handle on a clamp
def gripclamp(): return ext([(-0.2730, 0.0300, 0.002), (-0.2730, 0.0385, 0.002), (-0.3090, 0.0385, 0.002), (-0.3090, 0.0300, 0.002)], 0.0240, b=0.0012)
def gripbolts(): return both_sides(lambda sx: join(*[hexhead(sx * 0.0116, 0.0340, z, 0.0028, 0.0018, sx) for z in (-0.2800, -0.3020)]))
def frontgrip():
    G = [(0.0320, -0.2745, -0.3075, 0.0118, 3.4), (0.0250, -0.2760, -0.3060, 0.0126, 3.0), (0.0160, -0.2785, -0.3040, 0.0128, 2.6), (0.0060, -0.2770, -0.3060, 0.0132, 2.6), (-0.0020, -0.2780, -0.3040, 0.0127, 2.6), (-0.0120, -0.2768, -0.3062, 0.0132, 2.6), (-0.0210, -0.2780, -0.3040, 0.0127, 2.6), (-0.0310, -0.2766, -0.3062, 0.0133, 2.6), (-0.0400, -0.2760, -0.3070, 0.0136, 2.7), (-0.0450, -0.2780, -0.3050, 0.0118, 2.7)]
    if S.Q == 2: G = [G[0], G[3], G[-1]]
    elif S.Q < 1: G = X.catmull(G, seg(6, 2))
    n = seg(72, 28, 12, 6); return loft([[(x, y, z) for x, z in superell(0, (a + b) / 2, hw, (a - b) / 2, e, n)] for y, a, b, hw, e in G])
def gripfoot(): return lathe([(0, 0), (0.0090, 0), (0.0090, 0.0018, 0.0006), (0, 0.0020)], (0, -0.0450, -0.2915), 'y', n=seg(48, 20, 8), rot=(math.pi, 0, 0))

# ---- the pipe: a union nut, the pipe itself, a slotted shield round it on two rings, a brass nozzle
def nut():
    o = lathe([(0.0090, -0.3160), (0.0178, -0.3160), (0.0178, -0.3310), (0.0090, -0.3310)], (0, YB, 0), n=6, ring=True) if S.Q > 0 else both(lathe([(0, -0.3160), (0.0184, -0.3160), (0.0184, -0.3310), (0, -0.3310)], (0, YB, 0), n=6), lathe([(0, -0.3150), (0.0160, -0.3160), (0.0182, -0.3174), (0.0182, -0.3296), (0.0160, -0.3310), (0, -0.3320)], (0, YB, 0), n=seg(96, 42)))
    return o
def nutring(): return lathe([(0.0090, -0.3305), (0.0140, -0.3305), (0.0140, -0.3350, 0.0006), (0.0090, -0.3350)], (0, YB, 0), ring=True)
def pipe(): return lathe([(0, -0.3200), (0.0096, -0.3200), (0.0096, -0.5060), (0, -0.5060)], (0, YB, 0), n=seg(88, 32, 12, 6))
def shield():
    a, b = -0.3380, -0.4900
    if S.Q == 2: return lathe([(0, a), (0.0186, a), (0.0186, b), (0, b)], (0, YB, 0), n=7)
    o = lathe([(0.0168, a), (0.0190, a, 0.0006), (0.0190, a - 0.0050), (0.0184, a - 0.0060), (0.0184, b + 0.0060), (0.0190, b + 0.0050), (0.0190, b, 0.0006), (0.0168, b)], (0, YB, 0), ring=True, n=seg(128, 48, 18))
    C = []
    for k in range(8 if S.Q < 1 else 6):
        for i in range(5):
            if S.Q == 1 and i % 2: continue
            m = 1 if S.Q < 1 else 2.0; z = -0.3600 - i * 0.0270 if S.Q < 1 else -0.3735 - i * 0.0270
            C.append(place(hull([(x, y * 0.0042, z + d * 0.0088 * m) for x in (0.0130, 0.0240) for y, d in ((-1, -0.7), (1, -0.7), (-1, 0.7), (1, 0.7), (-0.4, 1), (0.4, 1), (-0.4, -1), (0.4, -1))] if S.Q < 1 else [(x, y * 0.0042, z + d * 0.0088 * m) for x in (0.0130, 0.0240) for y in (-1, 1) for d in (-1, 1)]), (0, YB, 0), (0, 0, (k + 0.5) / (8 if S.Q < 1 else 6) * math.tau)))
    return cut(o, *C)
def rings(): return join(*[lathe([(0.0094, z), (0.0172, z), (0.0172, z - 0.0030), (0.0094, z - 0.0030)], (0, YB, 0), ring=True) for z in (-0.3400, -0.4850)])
def shieldbolts(): return join(*[place(hexhead(0, 0, 0, 0.0018, 0.0016, 1), (math.cos(a) * 0.0184, YB + math.sin(a) * 0.0184, z), (0, 0, a)) for z in (-0.3415, -0.4865) for a in (math.pi / 2, math.pi * 7 / 6, math.pi * 11 / 6)])
def nozzle():
    o = lathe([(0.0042, -0.5240), (0.0042, -0.5440), (0.0056, ZN), (0.0090, ZN, 0.0005), (0.0096, -0.5440, 0.0008), (0.0096, -0.5380, 0.001), (0.0080, -0.5340, 0.001), (0.0080, -0.5300), (0.0128, -0.5290, 0.0008), (0.0128, -0.5080, 0.0008), (0.0108, -0.5060, 0.0005), (0.0108, -0.5000), (0.0040, -0.5000)], (0, YB, 0), ring=True, n=seg(96, 40, 14))
    if S.Q == 2: return o
    if fine(): o = cut(o, *[place(box(0.0060, 0.04, 0.0120, (0.0143, 0, -0.5185)), (0, YB, 0), (0, 0, k * math.tau / 6)) for k in range(6)], *[place(cyl(0.0011, 0.0060, (0.0090, 0, -0.5412), 'x', n=seg(20, 8), ch=0), (0, YB, 0), (0, 0, (k + 0.5) * math.tau / 8)) for k in range(8 if S.Q < 0 else 0)])
    return o
def bore(): return lathe([(0, -0.5245), (0.0043, -0.5245), (0.0043, -0.5225), (0, -0.5225)], (0, YB, 0), n=seg(32, 14, 6))
# ---- the burner under it: a thin pipe in two clips, a white insulator, a bent wire the spark jumps from
IY = YB - 0.0235
def burner(): return lathe([(0, -0.3420), (0.0026, -0.3420), (0.0026, -0.5130), (0, -0.5130)], (0, IY, 0), n=seg(36, 14, 7))
def burnerclips():
    L = []
    for z in (-0.3800, -0.4560):
        o = hull([(x, y, z + d) for x, y in ((-0.0046, IY - 0.0036), (0.0046, IY - 0.0036), (0.0062, IY + 0.0030), (-0.0062, IY + 0.0030), (0.0050, IY + 0.0072), (-0.0050, IY + 0.0072)) for d in (-0.0040, 0.0040)], b=0.0008); L.append(o)
    return join(*L)
def insulator():
    o = lathe([(0, -0.5060), (0.0036, -0.5060, 0.0006), (0.0044, -0.5090, 0.0006), (0.0036, -0.5110), (0.0044, -0.5132, 0.0006), (0.0036, -0.5154), (0.0044, -0.5176, 0.0006), (0.0036, -0.5198), (0.0034, -0.5270, 0.0008), (0, -0.5270)], (0, IY, 0), n=seg(48, 18, 8)); return o
def electrode(): return sweep(smoothpath([(0, IY, -0.5260), (0, IY, -0.5320), (0, IY + 0.0030, -0.5350), (0, IY + 0.0100, -0.5372)], seg(8, 4, 2)), 0.0008, n=seg(14, 6, 4))
def pilotjet(): return join(sweep(smoothpath([(0.0060, IY + 0.0010, -0.4900), (0.0062, IY + 0.0010, -0.5060), (0.0052, IY + 0.0040, -0.5220), (0.0044, IY + 0.0070, -0.5300)], seg(8, 4, 2)), 0.0013, n=seg(16, 7, 4)), place(lathe([(0, 0), (0.0021, 0), (0.0024, 0.0050), (0, 0.0050)], n=seg(20, 9)), (0.0045, IY + 0.0066, -0.5288), Vector((-0.0008, 0.0030, -0.0080)).to_track_quat('Z', 'Y').to_euler()))
PILOT = (0.0040, IY + 0.0085, -0.5338)
def pilot(): return place(lathe([(0, 0), (0.0012, 0.0006), (0.0020, 0.0032), (0.0017, 0.0062), (0.0007, 0.0108), (0, 0.0135)], n=seg(24, 12, 8)), PILOT, Vector((0, 0.45, -1)).to_track_quat('Z', 'Y').to_euler())

# ---- the bottle (the magazine): a welded red cylinder with domed ends, two straps, its gauge on the right, the tap on the back
def bottle():
    o = lathe([(0, TZ1), (0.0150, TZ1 + 0.0020, 0.006), (0.0265, TZ1 + 0.0085, 0.010), (RT - 0.0006, TZ1 + 0.0220, 0.008), (RT - 0.0006, TZ1 + 0.0270), (RT + 0.0006, TZ1 + 0.0280), (RT + 0.0006, TZ1 + 0.0300), (RT, TZ1 + 0.0310), (RT, TZ0 - 0.0310), (RT + 0.0006, TZ0 - 0.0300), (RT + 0.0006, TZ0 - 0.0280), (RT - 0.0006, TZ0 - 0.0270), (RT - 0.0006, TZ0 - 0.0220, 0.008), (0.0265, TZ0 - 0.0085, 0.010), (0.0150, TZ0 - 0.0020, 0.006), (0, TZ0)], (0, TY, 0), n=seg(160, 60, 20, 9)); return o
def bottlefoot(): return lathe([(0.0120, TZ1 + 0.0035), (0.0165, TZ1 + 0.0035), (0.0165, TZ1 - 0.0010, 0.0006), (0.0140, TZ1 - 0.0010, 0.0006), (0.0120, TZ1 + 0.0020)], (0, TY, 0), ring=True, n=seg(96, 36, 12))
def straps():
    return join(*[lathe([(RT - 0.001, z - 0.0055), (RT + 0.0013, z - 0.0055, 0.0005), (RT + 0.0013, z + 0.0055, 0.0005), (RT - 0.001, z + 0.0055)], (0, TY, 0), ring=True, n=seg(140, 52, 18, 8)) for z in HZ])
def buckles():
    L = []
    for z in HZ:
        o = place(box(0.0036, 0.0130, 0.0160, (RT + 0.0020, 0, z), b=0.0008), (0, TY, 0), (0, 0, -0.95))
        if S.Q < 1: o = cut(o, place(box(0.0040, 0.0032, 0.0120, (RT + 0.0034, -0.0028, z)), (0, TY, 0), (0, 0, -0.95)), place(box(0.0040, 0.0032, 0.0120, (RT + 0.0034, 0.0028, z)), (0, TY, 0), (0, 0, -0.95)))
        L.append(o)
    return join(*L)
GZ = -0.1880
def gauge():      # (a cup with a glass let into it)
    o = at_x(lathe([(0, 0), (0.0060, 0), (0.0060, 0.0030), (0.0118, 0.0034, 0.0006), (0.0122, 0.0045), (0.0122, 0.0094, 0.0006), (0.0112, 0.0100), (0.0104, 0.0092), (0.0104, 0.0072), (0, 0.0072)], n=seg(88, 36, 14, 7)), RT - 0.0012, TY, GZ); return o
def dial(): return at_x(lathe([(0, 0), (0.0104, 0), (0.0104, 0.0003), (0, 0.0003)], n=seg(72, 32, 12)), RT + 0.0060, TY, GZ)
NX = RT + 0.0070
def needle(): return join(hull([(NX + d, TY + y, GZ + z) for d in (0, 0.0004) for y, z in ((-0.0024, 0.0005), (-0.0024, -0.0005), (0.0078, 0))]), at_x(cyl(0.0013, 0.0010, (0, 0, 0.0004), n=seg(20, 8)), NX, TY, GZ))
def tapblock():
    o = lathe([(0, -0.1100), (0.0100, -0.1100), (0.0100, -0.1040, 0.0008), (0.0062, -0.1020), (0.0062, -0.0960, 0.0006), (0, -0.0960)], (0, TY + 0.0080, 0), n=seg(64, 24, 10)); return add(o, cyl(0.0048, 0.0130, (-0.0060, TY + 0.0080, -0.1010), 'x', n=seg(40, 16, 8))) if S.Q < 2 else o
TAP = (0, TY + 0.0080 - 0.0165, -0.1010)
def tapstem(): return join(cyl(0.0022, 0.0180, (0, TY - 0.0000, -0.1010), 'y', n=seg(24, 10)))
def tap():      # a little red wheel under it, five spokes
    R1 = 0.0098; L = [torus(R1, 0.0017, TAP, 'y', n=seg(64, 24, 10, 6), m=seg(16, 7, 4, 3)), cyl(0.0032, 0.0046, TAP, 'y', n=seg(28, 12, 6))]
    if S.Q < 2: L += [place(box(R1 - 0.002, 0.0018, 0.0024, ((R1 + 0.0010) / 2, 0, 0)), TAP, (0, k * math.tau / 5, 0)) for k in range(5)]
    return join(*L)
def guard(): return X.guard()

# ---- from across the room
def far(fn):
    full = globals()[fn.__name__.replace('_far', '')]; globals()[full.__name__] = lambda *a: fn(*a) if S.Q == 2 else full(*a)
@far
def rail_top_far(): return box(0.0200, 0.0080, 0.2280, (0, TOP - 0.0040, -0.1260))
@far
def sightbases_far(): return join(box(0.0110, 0.0210, 0.0060, (0, 0.1070, -0.0320)), box(0.0110, 0.0210, 0.0060, (0, 0.1070, -0.2200)))
@far
def guard_far(): return join(box(0.0124, 0.0032, 0.0640, (0, 0.0068, -0.0520)), box(0.0124, 0.0270, 0.0032, (0, 0.0190, -0.0860)))
@far
def nozzle_far(): return lathe([(0, ZN), (0.0094, ZN), (0.0126, -0.5250), (0.0126, -0.5050), (0, -0.5050)], (0, YB, 0), n=7)
@far
def burner_far(): return box(0.0070, 0.0070, 0.1900, (0, IY, -0.4320))
@far
def bottle_far(): return lathe([(0, TZ1), (0.0220, TZ1 + 0.0040), (RT, TZ1 + 0.0200), (RT, TZ0 - 0.0200), (0.0220, TZ0 - 0.0040), (0, TZ0)], (0, TY, 0), n=9)
@far
def tube__far(): return lathe([(0, 0.1310), (R, 0.1290), (R, -0.3000), (0.0200, -0.3190), (0, -0.3190)], (0, YB, 0), n=9)

DENSITY = {'endcap': 1.25, 'capdisc': 1.6}      # (its back end's the nearest thing to your eye: sharper)
PIECES = [
    ('tube', lambda: tube_(), 'od', 'body', 2), ('bands', bands, 'phos', 'body', 1), ('bandbolts', bandbolts, 'bolt', 'body', 0), ('endcap', endcap, 'rubber', 'body', 1), ('capdisc', capdisc, 'phos', 'body', 1), ('saddle', saddle, 'od', 'body', 2), ('rail_top', lambda: rail_top(), 'anod', 'body', 2), ('railbolts', railbolts, 'bolt', 'body', 0),
    ('sightbases', lambda: sightbases(), 'anod', 'body', 2), ('sightbolts', sightbolts, 'bright', 'body', 0), ('sight_r', sight_r, 'blued', 'sight_r', 1), ('sight_f', sight_f, 'blued', 'sight_f', 1),
    ('housing', housing, 'poly', 'body', 2), ('housepins', housepins, 'bright', 'body', 0), ('grip', M.grip, 'poly', 'body', 2), ('gripcap', M.gripcap, 'poly', 'body', 0), ('guard', lambda: guard(), 'poly', 'body', 2), ('trigger', M.trigger, 'bolt', 'trigger', 1), ('safety', safety, 'phos', 'safety', 1),
    ('knob', knob, 'phos', 'act', 1), ('knobslide', knobslide, 'bare', 'body', 0), ('switchbox', switchbox, 'poly', 'body', 1), ('switch', switch, 'white', 'switch', 0), ('flip', flip, 'redlid', 'flip', 1),
    ('dataplate', dataplate, 'plate', 'body', 1), ('platebolts', platebolts, 'bright', 'body', 0), ('sparkbox', sparkbox, 'poly', 'body', 1), ('sparkcap', sparkcap, 'bright', 'body', 1), ('lead', lead, 'wire', 'body', 1), ('leadclips', leadclips, 'poly', 'body', 0), ('boot', boot, 'rubber', 'body', 0), ('stud', stud, 'phos', 'body', 0), ('loop', loop, 'bright', 'loop', 1),
    ('hooks', hooks, 'phos', 'body', 2), ('hookbolts', hookbolts, 'bolt', 'body', 0), ('latchbase', latchbase, 'phos', 'body', 1), ('latch', latch, 'phos', 'hasp', 1), ('hose', hose, 'hose', 'body', 2), ('hoseends', hoseends, 'brass', 'body', 1),
    ('gripclamp', gripclamp, 'anod', 'body', 1), ('gripbolts', gripbolts, 'bright', 'body', 0), ('frontgrip', frontgrip, 'poly', 'body', 2), ('gripfoot', gripfoot, 'rubber', 'body', 0),
    ('nut', nut, 'bolt', 'body', 1), ('nutring', nutring, 'brass', 'body', 0), ('pipe', pipe, 'pipe', 'body', 1), ('shield', shield, 'shield', 'body', 2), ('rings', rings, 'bolt', 'body', 0), ('shieldbolts', shieldbolts, 'bright', 'body', 0), ('nozzle', lambda: nozzle(), 'brass', 'body', 2), ('bore', bore, 'phos', 'body', 1),
    ('burner', lambda: burner(), 'copper', 'body', 2), ('burnerclips', burnerclips, 'phos', 'body', 1), ('insulator', insulator, 'white', 'body', 1), ('electrode', electrode, 'bare', 'body', 1), ('pilotjet', pilotjet, 'copper', 'body', 1), ('pilot', pilot, 'flame', 'pilot', 1),
    ('bottle', lambda: bottle(), 'red', 'mag', 2), ('bottlefoot', bottlefoot, 'red', 'mag', 1), ('straps', straps, 'strap', 'mag', 2), ('buckles', buckles, 'bolt', 'mag', 1), ('gauge', gauge, 'brass', 'mag', 2), ('dial', dial, 'white', 'mag', 1), ('needle', needle, 'redlid', 'needle', 0), ('tapblock', tapblock, 'brass', 'mag', 1), ('tapstem', tapstem, 'bright', 'mag', 1), ('tap', tap, 'redlid', 'tap', 1),
]
# WHAT MOVES (monstor.py says what each word means)
BONES = {
    'body': {}, 'mag': {'alone': True, 'apart': True}, 'act': {'apart': True}, 'trigger': {'at': (0, 0.0392, -0.0472)}, 'safety': {'at': (-0.0158, 0.0385, -0.0040)}, 'flip': {'at': (0.0222, 0.0478, -0.0700), 'apart': True}, 'switch': {'at': (0.0200, 0.0392, -0.0700)},
    'sight_r': {'at': (0, 0.1018, -0.0300), 'apart': True}, 'sight_f': {'at': (0, 0.1018, -0.2200), 'apart': True}, 'hasp': {'at': (-0.0188, 0.0320, -0.1870), 'apart': True}, 'pilot': {'at': (0.0040, 0.0470, -0.5338), 'apart': True}, 'needle': {'at': (0.0400, 0.0020, -0.1880), 'apart': True}, 'tap': {'at': (0, -0.0065, -0.1010), 'apart': True}, 'loop': {'at': (0, 0.0330, 0.0780), 'apart': True},
}
lean.all(globals(), ('grip', 'frontgrip', 'housing'))
