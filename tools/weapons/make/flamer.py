# THE FLAMETHROWER, piece by piece (shape.py has the tools, flamer_look.py what it's made of and how it's worn).
# Made up: half a garden sprayer and half a fire extinguisher. A fat green valve body, a red bottle slung under it in two cradles, a braided hose between them, a tap that opens
# as it's fired, a dial facing you that shows what's left, a slotted shield round the pipe and a brass nozzle. The grip and trigger are the ASSAULT RIFLE's, the front grip the MINIGUN's
from shape import *
import shape as S, monstor as M, gravy as V
YB, RB, TOP = 0.062, 0.027, 0.097           # the pipe's height, how fat the body is, the rail's top: the game's own numbers, as are the nozzle (-0.546), the sights (0.1135) and the back (0.132)
TY, TR = 0.002, 0.033                        # the bottle: how low, how fat
M.TOP = TOP
hexhead = M.hexhead
A = (0, YB, 0); R = lambda: seg(120, 44, 20, 10)
moved = lambda f, dy, dz: place(f(), (0, dy, dz))
ring_ = lambda r0, r1, z0, z1, b=0.0008, at=A, n=None: lathe([(r0, z0), (r1, z0, b), (r1, z1, b), (r0, z1)], at, ring=True, n=n or R())
SLOT = (-0.0330, 0.0120)
def valve():
    o = lathe([(0, 0.1020), (RB - 0.0030, 0.1020), (RB, 0.0980, 0.002), (RB, -0.3020, 0.003), (RB - 0.0070, -0.3190, 0.004), (0.0150, -0.3200), (0, -0.3200)], A, n=R())
    if S.Q == 2: return o
    o = cut(o, ext([(SLOT[0], YB - 0.0034, 0.0033), (SLOT[1], YB - 0.0034, 0.0033), (SLOT[1], YB + 0.0034, 0.0033), (SLOT[0], YB + 0.0034, 0.0033)], 0.0140, -0.0270)) if S.Q < 1 else o
    if S.Q < 1: o = cut(o, *[ring_(RB - 0.0012, 0.03, z, z - 0.0020, 0) for z in (0.0560, -0.0560, -0.2060)], *[ring_(RB - 0.0009, 0.03, -0.2660 - i * 0.0034, -0.2674 - i * 0.0034, 0) for i in range(5)])
    return o
def endcap():
    o = lathe([(0, 0.1000), (0.0285, 0.1000, 0.001), (0.0285, 0.1260, 0.004), (0.0245, 0.1320, 0.003), (0.0120, 0.1320), (0.0100, 0.1306), (0, 0.1306)], A, n=R())
    return cut(o, *[place(lathe([(0, 0.1035), (0.0018, 0.1035), (0.0018, 0.14), (0, 0.14)], (0.0292, 0, 0), n=seg(16, 8)), A, (0, 0, i / 20 * math.tau)) for i in range(20)]) if S.Q < 1 else o
def hoops():
    o = [add(ring_(RB - 0.0006, RB + 0.0016, z + 0.0060, z - 0.0060, 0.0005), box(0.0080, 0.0070, 0.0110, (-0.0180, YB + 0.0230, z), rot=(0, 0, 0.68), b=0.0008)) if S.Q < 1 else ring_(RB - 0.0006, RB + 0.0016, z + 0.0060, z - 0.0060, 0) for z in (0.0880, -0.2900)]; return join(*o)
def railfoot(): return runz([(-0.0092, 0.0850), (0.0092, 0.0850), (0.0086, 0.0910), (-0.0086, 0.0910)], -0.0100, -0.2420, b=0.0010)
def railbolts(): return join(*[hexhead(sx * 0.0088, 0.0888, z, 0.0021, 0.0012, sx) for sx in (-1, 1) for z in (-0.0300, -0.1260, -0.2220)])
def rearsight():
    z = -0.0350; o = box(0.0200, 0.0100, 0.0200, (0, TOP + 0.0036, z), b=0.0014); o = add(o, *[ext([(z + 0.0060, TOP + 0.006), (z - 0.0060, TOP + 0.006), (z - 0.0040, TOP + 0.0215, 0.002), (z + 0.0040, TOP + 0.0215, 0.002)], 0.0026, sx * 0.0086) for sx in (-1, 1)])
    return add(o, torus(0.0046, 0.0013, (0, 0.1135, z), n=seg(40, 18, 8), m=seg(14, 6, 4)), box(0.0024, 0.0060, 0.0030, (0, TOP + 0.0095, z)), *[box(0.0050, 0.0020, 0.0024, (sx * 0.0068, 0.1135, z)) for sx in (-1, 1)]) if S.Q < 2 else o
def frontsight():
    z = -0.2250; o = box(0.0200, 0.0100, 0.0170, (0, TOP + 0.0036, z), b=0.0014); o = add(o, *[ext([(z + 0.0060, TOP + 0.006), (z - 0.0060, TOP + 0.006), (z - 0.0036, TOP + 0.0225, 0.002), (z + 0.0036, TOP + 0.0225, 0.002)], 0.0026, sx * 0.0080) for sx in (-1, 1)]); return add(o, lathe([(0, 0), (0.0016, 0), (0.0011, 0.0100), (0, 0.0100)], (0, TOP + 0.0070, z), 'y', n=seg(20, 10, 5)))
def sightscrews(): return join(*[hexhead(sx * 0.0100, TOP + 0.0030, z, 0.0026, 0.0016, sx) for sx in (-1, 1) for z in (-0.0350, -0.2250)])

# ---- under it: the trigger's housing, the lighter's switch, pins, the plate with its number
def housing():
    o = ext([(0.0660, 0.0500), (0.0660, 0.0400, 0.004), (0.0460, 0.0260, 0.006), (-0.0760, 0.0260), (-0.0760, 0.0050, 0.003), (-0.0880, 0.0050, 0.003), (-0.0960, 0.0300, 0.004), (-0.0960, 0.0500)], 0.0300, b=0.0030)
    if S.Q < 1:
        for sx in (-1, 1): o = cut(o, ext([(0.0100, 0.0310, 0.002), (0.0100, 0.0400, 0.002), (-0.0480, 0.0400, 0.002), (-0.0480, 0.0310, 0.002)], 0.0016, sx * 0.0151))
        o = cut(o, box(0.0100, 0.03, 0.0340, (0, 0.0250, -0.0520)))
    return o
def housepins(): return join(*[hexhead(sx * 0.0150, y, z, 0.0030, 0.0016, sx) for sx in (-1, 1) for y, z in ((0.0360, 0.0420), (0.0440, -0.0900))])
SW = (0.0420, -0.0640)
def switchbox(): return box(0.0050, 0.0150, 0.0260, (0.0165, 0.0365, -0.0700), b=0.0012)
def switch():      # the lighter's switch: a red flap you lift
    o = ext([(-0.0800, 0.0310, 0.002), (-0.0600, 0.0310, 0.002), (-0.0600, 0.0425, 0.003), (-0.0800, 0.0425, 0.003)], 0.0050, 0.0210, b=0.0012); return add(o, box(0.0036, 0.0024, 0.0120, (0.0244, 0.0326, -0.0700), b=0.0006)) if S.Q < 1 else o
def plate(): return box(0.0030, 0.0180, 0.0620, (RB - 0.0008, YB + 0.0020, -0.1620), b=0.0008)
def platescrews(): return join(*[hexhead(RB + 0.0005, YB + 0.0020 + dy, z, 0.0018, 0.0010, 1) for z in (-0.1350, -0.1890) for dy in (-0.0060, 0.0060)])
def vfoot(): return ext([(-0.2740, 0.0420), (-0.3080, 0.0420), (-0.3060, 0.0310, 0.003), (-0.2760, 0.0310, 0.003)], 0.0270, b=0.0014)
def vgrip(): return moved(V.vgrip, 0.0100, -0.1757)
# ---- the dial, on a stalk, facing whoever's holding it
DI = (-0.0265, 0.1010, 0.0460)
def dialcase():
    x, y, z = DI; o = lathe([(0, z - 0.0130), (0.0120, z - 0.0130, 0.002), (0.0150, z - 0.0080, 0.002), (0.0150, z + 0.0010, 0.0008), (0.0132, z + 0.0010, 0.0004), (0.0128, z - 0.0020), (0, z - 0.0020)], (x, y, 0), n=seg(80, 32, 14, 8)); return add(o, cyl(0.0040, 0.0230, (x + 0.0070, y - 0.0140, z - 0.0070), 'y', rot=(0, 0, 0.5), n=seg(28, 12, 6))) if S.Q < 2 else o
def dialface(): x, y, z = DI; return cyl(0.0129, 0.0008, (x, y, z - 0.0018), n=seg(64, 28, 12), ch=0)
def needle():
    x, y, z = DI; w = 0.0009; return join(hull([(x - w, y - 0.0036, z - 0.0012), (x + w, y - 0.0036, z - 0.0012), (x + 0.0002, y + 0.0098, z - 0.0012), (x - 0.0002, y + 0.0098, z - 0.0012), (x - w, y - 0.0036, z - 0.0004), (x + w, y - 0.0036, z - 0.0004), (x + 0.0002, y + 0.0098, z - 0.0004), (x - 0.0002, y + 0.0098, z - 0.0004)]), cyl(0.0019, 0.0014, (x, y, z - 0.0004), n=seg(24, 12, 6)))
# ---- the tap: a red lever on the left that opens as it's fired
TAP = (-0.0345, YB, -0.2480)
def tapbody(): x, y, z = TAP; return add(cyl(0.0084, 0.0100, (x + 0.0055, y, z), 'x', n=seg(48, 20, 8), ch=0.0008), lathe([(0, 0), (0.0062, 0), (0.0062, 0.0030), (0, 0.0030)], (x + 0.0008, y, z), 'x', n=6, rot=(0, math.pi, 0)))
def tap():
    x, y, z = TAP; o = ext([(z + 0.0060, y - 0.0055, 0.005), (z - 0.0060, y - 0.0055, 0.005), (z - 0.0050, y + 0.0120, 0.006), (z - 0.0042, y + 0.0330, 0.004), (z + 0.0042, y + 0.0330, 0.004), (z + 0.0050, y + 0.0120, 0.006)], 0.0034, x - 0.0040, b=0.0010); return add(o, lathe([(0, 0), (0.0036, 0), (0.0036, 0.0022, 0.0004), (0, 0.0026)], (x - 0.0054, y, z), 'x', n=6, rot=(0, math.pi, 0))) if S.Q < 1 else o

# ---- the hose: braided steel, from the bottle's neck round into the right of the body, a brass nut on each end
HP = [(0.0060, 0.0100, -0.0985), (0.0200, 0.0100, -0.0985), (0.0330, 0.0160, -0.0985), (0.0390, 0.0300, -0.0985), (0.0390, 0.0460, -0.0985), (0.0330, 0.0580, -0.0985), (0.0240, 0.0620, -0.0985)]
def hose(): return sweep(smoothpath(HP, seg(10, 5, 2)), 0.0040, n=seg(40, 14, 7), up=(0, 0, 1))
def hosenuts(): return join(lathe([(0, 0), (0.0062, 0), (0.0062, 0.0080, 0.0008), (0, 0.0080)], (0.0060, 0.0100, -0.0985), 'x', n=6), lathe([(0, 0), (0.0062, 0), (0.0062, 0.0070, 0.0008), (0, 0.0070)], (0.0245, 0.0620, -0.0985), 'x', n=6))
# ---- the two cradles the bottle hangs in, and the clips on its left that let it go
CZ = (-0.1360, -0.2400)
def cradles():
    o = []
    for z in CZ: c = box(0.0420, 0.0220, 0.0120, (0, 0.0330, z), b=0.0012); o.append(cut(c, lathe([(0, z + 0.02), (TR + 0.0012, z + 0.02), (TR + 0.0012, z - 0.02), (0, z - 0.02)], (0, TY, 0), n=R()), lathe([(0, z + 0.02), (RB, z + 0.02), (RB, z - 0.02), (0, z - 0.02)], A, n=R())))
    return join(*o)
CL = (-0.0225, 0.0330)
def clips():
    x, y = CL; o = [add(runz([(x - 0.0016, y + 0.0030, 0.001), (x + 0.0010, y + 0.0030, 0.001), (x - 0.0030, y - 0.0100, 0.004), (x - 0.0118, y - 0.0220, 0.004), (x - 0.0128, y - 0.0330, 0.001), (x - 0.0150, y - 0.0330, 0.001), (x - 0.0142, y - 0.0210, 0.004), (x - 0.0056, y - 0.0085, 0.004)], z + 0.0052, z - 0.0052, b=0.0004), cyl(0.0024, 0.0124, (x, y + 0.0010, z), n=seg(20, 10, 5))) for z in CZ]; return join(*o)

# ---- the pipe: its collar, the slotted shield, the nozzle, the lighter's rod under it with a white pot end and its wire
def collar(): return lathe([(0.0090, -0.3160), (0.0168, -0.3160, 0.001), (0.0168, -0.3320, 0.001), (0.0090, -0.3320)], A, n=6, ring=True)
def pipe(): return cyl(0.0095, 0.1900, (0, YB, -0.4150), n=seg(64, 26, 12, 6), ch=0.0006)
def shield():
    o = ring_(0.0168, 0.0186, -0.3350, -0.4900, 0.0006) if S.Q < 2 else lathe([(0, -0.3350), (0.0186, -0.3350), (0.0186, -0.4900), (0, -0.4900)], A, n=8)
    if S.Q == 2: return o
    n, Z = (8, 6) if S.Q < 1 else (4, 3); h = 0.0180 if S.Q < 1 else 0.0400; p = 0.0240 if S.Q < 1 else 0.0480
    for i in range(n):
        a = (i + 0.5) / n * math.tau
        for j in range(Z): z = -0.3440 - j * p; o = cut(o, place(plan([(-0.0034, z, 0.0033), (0.0034, z, 0.0033), (0.0034, z - h, 0.0033), (-0.0034, z - h, 0.0033)], 0.0120, 0.0240), A, (0, 0, a)))
    return o
def shieldends(): return join(*[ring_(0.0090, 0.0172, z, z - 0.0030, 0) for z in (-0.3370, -0.4850)])
def nozzle():
    o = lathe([(0.0036, -0.4980), (0.0108, -0.4980), (0.0108, -0.5040), (0.0128, -0.5050, 0.0008), (0.0128, -0.5250, 0.0010), (0.0080, -0.5310, 0.002), (0.0080, -0.5370), (0.0094, -0.5400, 0.0006), (0.0094, -0.5460, 0.0008), (0.0066, -0.5460), (0.0036, -0.5400)], A, ring=True, n=seg(80, 30, 14, 7)) if S.Q < 2 else cyl(0.0120, 0.0480, (0, YB, -0.5220), n=7)
    return cut(o, *[place(box(0.0040, 0.0060, 0.0120, (0.0142, 0, -0.5150)), A, (0, 0, i / 6 * math.tau)) for i in range(6)]) if S.Q < 1 else o
def nozzlehole(): return cyl(0.0042, 0.0020, (0, YB, -0.5330), n=seg(28, 12, 6), ch=0)
IY = YB - 0.0235
def rod(): return join(cyl(0.0026, 0.2020, (0, IY, -0.4130), n=seg(28, 12, 6)), cyl(0.0009, 0.0100, (0, IY, -0.5340), n=seg(14, 6, 4)), box(0.0016, 0.0120, 0.0016, (0, IY + 0.0060, -0.5385), b=0.0004))
def pot():
    o = lathe([(0, -0.5120), (0.0044, -0.5120, 0.0006), (0.0044, -0.5290, 0.0010), (0.0022, -0.5310), (0, -0.5310)], (0, IY, 0), n=seg(40, 18, 8)); return cut(o, *[lathe([(0.0036, z), (0.006, z), (0.006, z - 0.0014), (0.0036, z - 0.0014)], (0, IY, 0), ring=True, n=seg(40, 18)) for z in (-0.5155, -0.5190, -0.5225)]) if S.Q < 1 else o
def rodclips(): return join(*[add(box(0.0090, 0.0090, 0.0080, (0, IY + 0.0035, z), b=0.0010), hexhead(0.0045, IY + 0.0030, z, 0.0018, 0.0010, 1)) if S.Q < 1 else box(0.0090, 0.0090, 0.0080, (0, IY + 0.0035, z)) for z in (-0.3680, -0.4620)])
def wire(): return sweep(smoothpath([(0.0020, IY, -0.5100), (0.0080, IY - 0.0020, -0.4960), (0.0060, IY - 0.0040, -0.4700), (0.0080, IY - 0.0030, -0.4200), (0.0060, IY - 0.0040, -0.3700), (0.0100, IY, -0.3300), (0.0150, 0.0420, -0.3060), (0.0170, 0.0400, -0.2960)], seg(8, 4, 2)), 0.0013, n=seg(16, 6, 4), up=(0, 1, 0.01))

# ---- the knob that primes it: pulled back along its slot on the left
def knobstem(): return cyl(0.0024, 0.0160, (-0.0300, YB, -0.0300), 'x', n=seg(24, 10, 6))
def knob(): return place(M.knurled(0.0068, 0.0110, 26, 0.0007), (-0.0345, YB, -0.0300), (0, -math.pi / 2, 0)) if S.Q < 2 else None

# ---- the bottle: pressed steel, welded round its middle, a foot ring, a brass neck with a red wheel
def bottle():
    a, b = -0.1050, -0.2680; P = [(0, a), (0.0100, a), (0.0220, a - 0.0030, 0.008), (TR, a - 0.0150, 0.014), (TR, b + 0.0150, 0.014), (0.0220, b + 0.0030, 0.008), (0, b + 0.0010)]
    o = lathe(P if S.Q < 2 else [P[0], P[2], P[3], P[4], P[5], P[6]], (0, TY, 0), n=seg(140, 54, 22, 10))
    if S.Q < 1: o = add(o, lathe([(TR - 0.002, -0.1620), (TR, -0.1620), (TR + 0.0006, -0.1635), (TR, -0.1650), (TR - 0.002, -0.1650)], (0, TY, 0), ring=True, n=R()))
    return o
def footring(): return ring_(0.0190, 0.0212, -0.2600, -0.2720, 0.0005, (0, TY, 0), seg(80, 34, 14))
def neck(): return lathe([(0, -0.0920), (0.0060, -0.0920, 0.0008), (0.0060, -0.0950), (0.0085, -0.0950, 0.0006), (0.0085, -0.1030), (0.0110, -0.1030, 0.0006), (0.0110, -0.1080), (0, -0.1080)], (0, TY + 0.008 if False else TY, 0), n=seg(48, 20, 8))
def wheel():
    c = (0, TY, 0); o = torus(0.0108, 0.0018, (0, TY, -0.0955), n=seg(48, 20, 8), m=seg(12, 6, 4)); return add(o, *[place(box(0.0210, 0.0022, 0.0022, (0, 0, -0.0955)), c, (0, 0, i * math.pi / 3)) for i in range(3)]) if S.Q < 1 else o

PIECES = [
    ('valve', valve, 'od', 'body', 2), ('endcap', endcap, 'rubber', 'body', 2), ('hoops', hoops, 'bright', 'body', 1), ('railfoot', railfoot, 'phos', 'body', 1), ('railbolts', railbolts, 'bright', 'body', 0), ('rail', lambda: M.rail(-0.0110, -0.2410), 'anod', 'body', 2), ('rearsight', rearsight, 'phos', 'body', 2), ('frontsight', frontsight, 'phos', 'body', 2), ('sightscrews', sightscrews, 'bright', 'body', 0),
    ('housing', housing, 'moulding', 'body', 2), ('housepins', housepins, 'bright', 'body', 0), ('switchbox', switchbox, 'moulding', 'body', 1), ('switch', switch, 'red', 'body', 1), ('plate', plate, 'black', 'body', 1), ('platescrews', platescrews, 'bright', 'body', 0), ('trigger', M.trigger, 'bright', 'trigger', 1), ('guard', M.guard, 'phos', 'body', 2), ('grip', M.grip, 'poly', 'body', 2), ('gripcap', M.gripcap, 'poly', 'body', 0), ('vfoot', vfoot, 'phos', 'body', 1), ('vgrip', vgrip, 'poly', 'body', 2),
    ('dialcase', dialcase, 'chrome', 'body', 1), ('dialface', dialface, 'white', 'body', 1), ('needle', needle, 'red', 'needle', 1), ('tapbody', tapbody, 'brass', 'body', 1), ('tap', tap, 'red', 'tap', 1), ('hose', hose, 'braid', 'body', 1), ('hosenuts', hosenuts, 'brass', 'body', 1), ('cradles', cradles, 'phos', 'body', 1), ('clips', clips, 'bright', 'clip', 1),
    ('collar', collar, 'bright', 'body', 1), ('pipe', pipe, 'burnt', 'body', 2), ('shield', shield, 'phos', 'body', 2), ('shieldends', shieldends, 'phos', 'body', 1), ('nozzle', nozzle, 'brass', 'body', 2), ('nozzlehole', nozzlehole, 'dark', 'body', 1), ('rod', rod, 'bright', 'body', 1), ('pot', pot, 'pot', 'body', 1), ('rodclips', rodclips, 'phos', 'body', 1), ('wire', wire, 'redwire', 'body', 1),
    ('knobstem', knobstem, 'bright', 'act', 1), ('knob', lambda: knob() or knobstem(), 'phos', 'act', 1),
    ('bottle', bottle, 'bottle', 'mag', 2), ('footring', footring, 'bottle', 'mag', 1), ('neck', neck, 'brass', 'mag', 1), ('wheel', wheel, 'red', 'mag', 1),
]
BONES = {'body': {}, 'mag': {'apart': True, 'alone': True}, 'act': {'apart': True}, 'trigger': {'at': (0, *M.TRG)}, 'needle': {'at': DI}, 'tap': {'at': TAP, 'apart': True}, 'clip': {'at': (*CL, 0), 'apart': True}}
