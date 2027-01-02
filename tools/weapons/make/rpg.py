# THE ROCKET LAUNCHER, piece by piece (shape.py has the tools, rpg_look.py what it's made of and how it's worn).
# Made up: an olive tube with laminated wood round it where hands and cheeks go, held by steel bands; a bell at the back; a fat green gravy rocket in front.
# The grip, the trigger and the rail are the ASSAULT RIFLE's (monstor.py), the prism scope the BATTLE RIFLE's (baguette.py), the small round tools the GRENADE LAUNCHER's (scotch.py)
from shape import *
import shape as S, sausage as N, monstor as M, baguette as BG, scotch as SC
M.TOP = 0.098; YT, TOP = 0.080, 0.122               # the tube's height, the rail's top
lathe, hexhead, both_sides, up, ring = SC.lathe, SC.hexhead, SC.both_sides, SC.up, SC.ring
T = (0, YT, 0); R_ = lambda: seg(144, 60, 20, 9)
def band(z0, z1, r, ri=0.0262, e=0.0008): return lathe([(ri, z0), (r, z0, e), (r, z1, e), (ri, z1)], T, ring=True, n=R_())
def clampfoot(z, r, l=0.0130):      # where a band's ends are drawn together by a bolt, under it
    return add(box(0.0150, 0.0110, l, (0, YT - r - 0.0030, z), b=0.0016), *[])

# ---- the tube, its ring in front, the breech in the middle, the bell behind
def tubebody():
    o = lathe([(0.0207, -0.6200), (0.0265, -0.6200, 0.0010), (0.0265, 0.2050), (0.0207, 0.2050)], T, ring=True, n=R_())
    return o
def lining():      # dark down inside it, from either end
    return lathe([(0.0204, -0.6190), (0.0209, -0.6190), (0.0209, -0.3600), (0, -0.3600), (0, -0.3610), (0.0204, -0.3610)], T, n=seg(96, 36, 12))
def muzzle():
    o = lathe([(0.0262, -0.5960), (0.0292, -0.5975, 0.001), (0.0310, -0.6000, 0.001), (0.0310, -0.6180, 0.0012), (0.0292, -0.6232, 0.0012), (0.0222, -0.6232, 0.0008), (0.0206, -0.6190)], T, ring=True, n=R_())
    if fine():
        o = cut(o, *[place(box(0.0060, 0.0052, 0.0090, (0.0322, 0, -0.6100), b=0.0008), T, (0, 0, i / 12 * math.tau + 0.13)) for i in range(12)])
        o = cut(o, box(0.0070, 0.0080, 0.0160, (0, YT + 0.0250, -0.6200), b=0.0008))      # (a notch the rocket's peg sits in)
    return o
def breech():
    o = lathe([(0.0262, -0.1250), (0.0300, -0.1250, 0.001), (0.0345, -0.1060, 0.005), (0.0345, 0.1120, 0.005), (0.0300, 0.1350, 0.001), (0.0262, 0.1350)], T, ring=True, n=R_())
    if S.Q == 2: return o
    o = add(o, runz([(-0.0112, 0.1080), (0.0112, 0.1080), (0.0098, 0.1158, 0.0016), (-0.0098, 0.1158, 0.0016)], 0.0720, -0.0880, b=0.0014 if fine() else 0))
    if fine():
        for z in (-0.1020, 0.1070): o = cut(o, lathe([(0.0337, z), (0.04, z), (0.04, z - 0.0016), (0.0337, z - 0.0016)], T, ring=True, n=R_()))
    return o
def tag():      # a tin plate bent round it, a rivet in each corner
    o = lathe([(0.0344, -0.0480), (0.0351, -0.0480), (0.0351, 0.0120), (0.0344, 0.0120)], T, ring=True, n=seg(160, 64, 24)); return both(o, hull([(-0.05, y, z) for y in (YT - 0.0150, YT + 0.0170) for z in (-0.06, 0.02)] + [(-0.02, y, z) for y in (YT - 0.0150, YT + 0.0170) for z in (-0.06, 0.02)]))
def weld():      # a bead laid round each end of the breech
    out = []
    for z in (-0.1262, 0.1362):
        n = seg(220, 64, 20); m = seg(8, 4, 3); sec = []
        for i in range(n):
            a = i / n * math.tau; k = 1 + (0.10 * math.cos(a * 44) if S.Q < 0 else 0); sec.append([(math.cos(a) * (0.0264 + 0.0030 * k * math.cos(b)), YT + math.sin(a) * (0.0264 + 0.0030 * k * math.cos(b)), z + 0.0034 * k * math.sin(b)) for b in [j / m * math.tau for j in range(m)]])
        bm = bmesh.new(); V = [[bm.verts.new(p) for p in s] for s in sec]
        for i in range(n):
            for j in range(m): bm.faces.new((V[i][j], V[i][(j + 1) % m], V[(i + 1) % n][(j + 1) % m], V[(i + 1) % n][j]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); out.append(from_bm(bm))
    return join(*out)
def bell():
    P = [(0.0200, 0.2000), (0.0275, 0.2000, 0.001), (0.0285, 0.2150, 0.006), (0.0335, 0.2540, 0.020), (0.0440, 0.3040, 0.020), (0.0480, 0.3200, 0.004), (0.0480, 0.3320, 0.0012), (0.0454, 0.3320, 0.001), (0.0430, 0.3080, 0.020), (0.0310, 0.2560, 0.020), (0.0207, 0.2200, 0.004)]
    o = lathe(P if S.Q < 2 else [(p[0], p[1]) for p in (P[1], P[3], P[6], P[7], P[9])], T, ring=True, n=R_())
    if fine():
        for z, r in ((0.3215, 0.0474), (0.2240, 0.0288)): o = cut(o, lathe([(r, z), (r + 0.004, z), (r + 0.004, z + 0.0013), (r, z + 0.0013)], T, ring=True, n=R_()))
    return o
def bellring():      # a steel collar, lugs all round it, that screws the bell on
    o = band(0.2000, 0.2130, 0.0312)
    return cut(o, *[place(box(0.0050, 0.0044, 0.02, (0.0320, 0, 0.2065), b=0.0006), T, (0, 0, i / 10 * math.tau)) for i in range(10)]) if fine() else o
def belldark(): return lathe([(0, 0.2300), (0.0205, 0.2300), (0.0205, 0.2310), (0, 0.2310)], T, n=seg(64, 24, 8))

# ---- the wood: two halves round the tube, a slot down each side where they meet, cooling slots on the front one; steel bands to hold them
def wood_(z0, z1, slots):
    o = lathe([(0.0266, z0), (0.0330, z0, 0.002), (0.0360, z0 - 0.0060, 0.005), (0.0360, z1 + 0.0060, 0.005), (0.0330, z1, 0.002), (0.0266, z1)], T, ring=True, n=R_())
    if S.Q == 2: return o
    if fine(): o = cut(o, *[box(0.0060, 0.0011, abs(z0 - z1) + 0.01, (sx * 0.0352, YT, (z0 + z1) / 2)) for sx in (-1, 1)])
    for a in (0.66, math.pi - 0.66, 1.18, math.pi - 1.18) if slots and S.Q < 1 else ():
        o = cut(o, *[place(slotcut(0.0360, 0, zs, zs - 0.0340, 0.0058, 0.0085), T, (0, 0, a)) for zs in (-0.1780, -0.2960)])
    return o
def wood_front(): return wood_(-0.1400, -0.3800, True)
def wood_back(): return wood_(0.1980, 0.1390, False)
def bands():
    o = join(band(-0.1540, -0.1600, 0.0370, 0.0350, 0.0005), band(-0.3600, -0.3660, 0.0370, 0.0350, 0.0005), band(0.1560, 0.1500, 0.0370, 0.0350, 0.0005), band(0.1870, 0.1810, 0.0370, 0.0350, 0.0005)); return o
def bandbolts():
    return join(*[add(box(0.0100, 0.0060, 0.0060, (0, YT - 0.0388, z), b=0.0006), *[]) for z in (-0.1570, -0.3630, 0.1530, 0.1840)], *[hexhead(0.0056, YT - 0.0390, z, 0.0021, 0.0020, 1) for z in (-0.1570, -0.3630, 0.1530, 0.1840)])

# ---- the grip in front on its clamp: wood cheeks on a steel post
VZ = -0.2603
def clamp():
    o = band(VZ + 0.0145, VZ - 0.0145, 0.0382, 0.0355, 0.0010)
    if S.Q == 2: return o
    o = add(o, box(0.0240, 0.0150, 0.0300, (0, YT - 0.0420, VZ), b=0.0022 if fine() else 0))
    if fine(): o = cut(o, box(0.0016, 0.03, 0.05, (0, YT - 0.0420, VZ)), *[lathe([(0.0376, VZ + s * 0.0075), (0.041, VZ + s * 0.0075), (0.041, VZ + s * 0.0075 - 0.0016), (0.0376, VZ + s * 0.0075 - 0.0016)], T, ring=True, n=R_()) for s in (-1, 1.2)])
    return o
def clampbolts(): return both_sides(lambda sx: join(*[hexhead(sx * 0.0130, YT - 0.0430, VZ + z, 0.0030, 0.0026, sx) for z in (-0.0085, 0.0085)]))
def vgrip():
    H = [(0.0320, 0.0118, 0.0128), (0.0300, 0.0130, 0.0140), (0.0200, 0.0134, 0.0142), (0.0080, 0.0128, 0.0134), (-0.0040, 0.0131, 0.0136), (-0.0160, 0.0128, 0.0133), (-0.0290, 0.0133, 0.0140), (-0.0420, 0.0143, 0.0154), (-0.0480, 0.0142, 0.0152), (-0.0510, 0.0126, 0.0136)]
    if S.Q == 2: H = [H[i] for i in (0, 4, 9)]
    o = loft([[(x, y, VZ + z) for x, z in superell(0, 0, hw, hd, 2.6, seg(88, 32, 14, 7))] for y, hw, hd in H])
    if fine(): o = cut(o, *[cyl(0.0042, 0.0050, (sx * 0.0135, y, VZ), 'x', ch=0) for sx in (-1, 1) for y in (0.0180, -0.0340)])
    return o
def vscrews(): return both_sides(lambda sx: join(*[lathe([(0, 0), (0.0040, 0), (0.0040, 0.0010), (0.0030, 0.0016), (0, 0.0016)], (sx * 0.0112, y, VZ), 'x', rot=(0, 0 if sx > 0 else math.pi, 0)) for y in (0.0180, -0.0340)]))
def vplate(): return place(lathe([(0, 0.0500), (0.0120, 0.0500), (0.0128, 0.0512), (0.0120, 0.0536, 0.001), (0, 0.0536)], (0, 0, 0), n=seg(72, 28, 12, 6)), (0, 0, VZ), (math.pi / 2, 0, 0))

# ---- the trigger's housing, hung under the breech; the hammer at its back, the button through it
def housing():
    o = ext([(0.0400, 0.0560), (0.0400, 0.0420, 0.006), (0.0320, 0.0318, 0.004), (-0.0920, 0.0318, 0.003), (-0.1000, 0.0400, 0.004), (-0.1000, 0.0560)], 0.0330, b=0.0026, bs=seg(6, 3, 1, 1))
    o = add(o, box(0.0130, 0.0100, 0.0110, (0, 0.0290, -0.0866), b=0.0014 if fine() else 0))      # (the foot the guard's pinned into)
    if S.Q == 2: return o
    o = cut(o, box(0.0086, 0.0300, 0.0360, (0, 0.0330, -0.0510)))
    if fine():
        for sx in (-1, 1): o = cut(o, ext([(-0.0880, 0.0375, 0.002), (-0.0300, 0.0375, 0.002), (-0.0300, 0.0490, 0.002), (-0.0880, 0.0490, 0.002)], 0.0016, sx * 0.0165), cyl(0.0056, 0.0030, (sx * 0.0165, 0.0460, 0.0180), 'x', ch=0))
        o = cut(o, ext([(0.0295, 0.0300), (0.0500, 0.0300), (0.0500, 0.0462), (0.0295, 0.0462, 0.001)], 0.0104))
    return o
def hangers():      # the two lugs it's pinned to
    o = [ext([(z + 0.0080, 0.0490), (z + 0.0060, 0.0580, 0.002), (z - 0.0060, 0.0580, 0.002), (z - 0.0080, 0.0490)], 0.0420, b=0.0010 if fine() else 0) for z in (-0.0800, 0.0080)]; return join(*o)
def hangpins(): return both_sides(lambda sx: join(*[lathe([(0, 0), (0.0034, 0), (0.0034, 0.0012), (0.0028, 0.0018), (0, 0.0018)], (sx * 0.0206, 0.0535, z), 'x', rot=(0, 0 if sx > 0 else math.pi, 0)) for z in (-0.0800, 0.0080)]))
HAM = (0.0392, 0.0350)
def hammer():
    y, z = HAM; o = ext([(z - 0.0040, y - 0.0034, 0.002), (z + 0.0080, y - 0.0040, 0.002), (z + 0.0170, y - 0.0042, 0.004), (z + 0.0255, y - 0.0082, 0.003), (z + 0.0275, y - 0.0064, 0.0012), (z + 0.0215, y + 0.0020, 0.004), (z + 0.0120, y + 0.0044, 0.002), (z - 0.0040, y + 0.0040, 0.002)], 0.0090, b=0.0008)
    return cut(o, *[box(0.02, 0.0009, 0.0009, (0, y - 0.0012 - i * 0.0014, z + 0.0240 + i * 0.0010), rot=(-0.9, 0, 0)) for i in range(3)]) if fine() else o
def button(): return lathe([(0, -0.0195), (0.0036, -0.0195, 0.0006), (0.0042, -0.0188), (0.0042, 0.0188), (0.0036, 0.0195, 0.0006), (0, 0.0195)], (0, 0.0460, 0.0180), 'x')
def guard(): return N.guard()

# ---- the sights: a rail and a prism scope on the breech; a leaf that folds down on its clamp near the front
def rail():
    t = M.TOP; M.TOP = TOP; o = M.rail(0.0675, -0.0825); M.TOP = t; return o
def railscrews(): return join(*[place(hexhead(0, 0, 0, 0.0022, 0.0018, 1), (0, TOP - 0.0030, z), (0, 0, math.pi / 2)) for z in (0.0575, -0.0725)])
GL = lambda f: up(f, 0.024, 0.020)
FZ = -0.5200
def frontclamp():
    o = band(FZ + 0.0090, FZ - 0.0090, 0.0290)
    if S.Q == 2: return o
    o = add(o, box(0.0230, 0.0080, 0.0160, (0, YT + 0.0300, FZ), b=0.0012 if fine() else 0), box(0.0120, 0.0090, 0.0130, (0, YT - 0.0310, FZ), b=0.0012 if fine() else 0))
    return cut(o, box(0.0108, 0.0070, 0.03, (0, YT + 0.0330, FZ))) if fine() else o
def frontbolt(): return join(hexhead(0.0066, YT - 0.0320, FZ, 0.0026, 0.0026, 1), hexhead(0.0121, YT + 0.0305, FZ, 0.0024, 0.0020, 1))
LEAF = (YT + 0.0315, FZ)
def leaf():
    y, z = LEAF; o = ext([(z - 0.0030, y - 0.0030, 0.002), (z + 0.0030, y - 0.0030, 0.002), (z + 0.0022, y + 0.0210, 0.001), (z - 0.0022, y + 0.0210, 0.001)], 0.0100, b=0.0007)
    if fine(): o = cut(o, hull([(x, yy, zz) for zz in (z - 0.01, z + 0.01) for x, yy in [(math.cos(a) * 0.0034, y + 0.0125 + math.sin(a) * 0.0058) for a in [i / 16 * math.tau for i in range(16)]]]))
    return add(o, lathe([(0, y + 0.0060), (0.0008, y + 0.0060), (0.0008, y + 0.0130), (0, y + 0.0136)], (0, 0, z), 'y', n=seg(20, 8))) if fine() else o
# ---- two wire loops for the sling, under it
LZ = (-0.4500, 0.1200)
def eyes():
    def e(z, r): return add(box(0.0090, 0.0100, 0.0120, (0, YT - r - 0.0030, z), b=0.0014), *[])
    o = join(band(LZ[0] + 0.0060, LZ[0] - 0.0060, 0.0284, e=0.0005), e(LZ[0], 0.0275), e(LZ[1], 0.0340)); return o
def loop_(z, y): return sweep([(0.0000, y, z), (0.0100, y - 0.0015, z), (0.0125, y - 0.0060, z), (0.0125, y - 0.0140, z), (0.0095, y - 0.0180, z), (-0.0095, y - 0.0180, z), (-0.0125, y - 0.0140, z), (-0.0125, y - 0.0060, z), (-0.0100, y - 0.0015, z), (0.0000, y, z)] if S.Q > 0 else smoothpath([(0.0000, y, z), (0.0100, y - 0.0015, z), (0.0125, y - 0.0060, z), (0.0125, y - 0.0140, z), (0.0095, y - 0.0180, z), (-0.0095, y - 0.0180, z), (-0.0125, y - 0.0140, z), (-0.0125, y - 0.0060, z), (-0.0100, y - 0.0015, z), (0.0000, y, z)]), 0.0017)
LY = (YT - 0.0330, YT - 0.0400)
def loop(): return loop_(LZ[0], LY[0])
def loop2(): return loop_(LZ[1], LY[1])

# ---- the rocket: a green can of gravy with a nose on it, its neck down the tube
def warhead():
    k = seg(28, 9, 4, 3); nose = [(0.0420 - 0.0268 * (i / k) ** 1.75, -0.7640 - 0.0840 * i / k) for i in range(1, k + 1)]      # (a smooth curve to its tip)
    P = [(0.0196, -0.6280), (0.0196, -0.6440, 0.003), (0.0400, -0.6880, 0.006), (0.0420, -0.6960, 0.003), (0.0420, -0.7640)] + nose + [(0.0140, -0.8500)]
    o = lathe([(0, -0.6280)] + (P if S.Q < 2 else [P[i] for i in (0, 1, 3, 4, 6, 7)]) + [(0, -0.8500)], T, n=R_())
    if fine():
        for z, r in ((-0.6990, 0.0414), (-0.7610, 0.0414)): o = cut(o, lathe([(r, z), (r + 0.004, z), (r + 0.004, z - 0.0012), (r, z - 0.0012)], T, ring=True, n=R_()))
        o = cut(o, *[place(lathe([(0, 0), (0.0026, 0), (0.0026, 0.01), (0, 0.01)], (0.0392, 0, -0.7540), 'x', n=12), T, (0, 0, a)) for a in (0.9, 0.9 + math.pi)])
        o = cut(o, *[place(lathe([(0.0102, 0), (0.0111, 0), (0.0111, 0.01), (0.0102, 0.01)], (0.0410, 0, -0.7360), 'x', ring=True, n=seg(56, 24)), T, (0, 0, math.pi / 2))])
    return o
def neck():
    o = lathe([(0, -0.5600), (0.0120, -0.5600, 0.001), (0.0120, -0.5660), (0.0192, -0.5760, 0.001), (0.0192, -0.6290), (0, -0.6290)], T, n=seg(112, 40, 14, 7)); return o
def neckring():
    o = lathe([(0.0190, -0.6240), (0.0222, -0.6240, 0.0005), (0.0222, -0.6315, 0.0005), (0.0190, -0.6315)], T, ring=True, n=seg(112, 40, 14))
    return cut(o, *[place(box(0.0030, 0.0014, 0.02, (0.0226, 0, -0.6280)), T, (0, 0, i / 30 * math.tau)) for i in range(30)]) if S.Q < 0 else o
def filler():      # where the gravy goes in: a cap to unscrew with a coin
    o = lathe([(0, 0), (0.0100, 0), (0.0100, 0.0012), (0.0092, 0.0022, 0.0004), (0, 0.0022)], (0, YT + 0.0408, -0.7360), 'y', n=seg(64, 24, 8)); return cut(o, box(0.0130, 0.0016, 0.0018, (0, YT + 0.0430, -0.7360), rot=(0, 0.5, 0))) if fine() else o
def peg(): return box(0.0050, 0.0066, 0.0130, (0, YT + 0.0220, -0.6215), b=0.0008)
def nosecone():      # a turned steel tip with a cap like a sauce bottle's
    o = lathe([(0, -0.8480), (0.0142, -0.8480), (0.0142, -0.8530, 0.0006), (0.0098, -0.8560, 0.001), (0.0098, -0.8800), (0.0104, -0.8810, 0.0005), (0.0104, -0.8900, 0.0008), (0.0062, -0.9040, 0.002), (0, -0.9060)], T, n=seg(96, 32, 12, 6))
    return cut(o, *[place(box(0.0020, 0.0013, 0.0150, (0.0101, 0, -0.8690)), T, (0, 0, i / 20 * math.tau)) for i in range(20)]) if S.Q < 0 else o

PIECES = [
    ('tube', tubebody, 'od', 'body', 2), ('lining', lining, 'bore', 'body', 1), ('muzzle', muzzle, 'park', 'body', 2), ('breech', breech, 'od', 'body', 2), ('tag', tag, 'tin', 'body', 1), ('weld', weld, 'od', 'body', 1), ('bell', bell, 'hot', 'body', 2), ('bellring', bellring, 'park', 'body', 1), ('belldark', belldark, 'bore', 'body', 1),
    ('wood_front', wood_front, 'ply', 'body', 2), ('wood_back', wood_back, 'ply', 'body', 2), ('bands', bands, 'phos', 'body', 1), ('bandbolts', bandbolts, 'phos', 'body', 1),
    ('clamp', clamp, 'phos', 'body', 2), ('clampbolts', clampbolts, 'bright', 'body', 0), ('vgrip', vgrip, 'ply', 'body', 2), ('vscrews', vscrews, 'bright', 'body', 0), ('vplate', vplate, 'phos', 'body', 1),
    ('housing', housing, 'phos', 'body', 2), ('hangers', hangers, 'od', 'body', 1), ('hangpins', hangpins, 'bright', 'body', 0), ('hammer', hammer, 'bolt', 'hammer', 1), ('button', button, 'bolt', 'button', 1), ('guard', guard, 'phos', 'body', 2), ('trigger', M.trigger, 'bolt', 'trigger', 1), ('grip', M.grip, 'poly2', 'body', 2), ('gripcap', M.gripcap, 'poly', 'body', 0),
    ('rail', rail, 'anod', 'body', 2), ('railscrews', railscrews, 'bright', 'body', 0),
    ('prism', GL(BG.prism), 'optic', 'body', 2), ('eyecup', GL(BG.eyecup), 'rubber', 'body', 2), ('cap_top', GL(BG.cap_top), 'optic', 'turret_top', 1), ('cap_side', GL(BG.cap_side), 'optic', 'turret_side', 1), ('dial', GL(BG.dial), 'optic', 'dimmer', 1),
    ('lens_front', GL(BG.lens_front), 'glassF', 'body', 2), ('lens_back', GL(BG.lens_back), 'glassB', 'body', 2), ('mount', GL(BG.mount), 'anod', 'body', 2), ('mountnuts', GL(BG.mountnuts), 'bright', 'body', 1),
    ('frontclamp', frontclamp, 'phos', 'body', 2), ('frontbolt', frontbolt, 'bright', 'body', 0), ('leaf', leaf, 'phos', 'leaf', 1), ('eyes', eyes, 'phos', 'body', 1), ('loop', loop, 'phos', 'loop', 1), ('loop2', loop2, 'phos', 'loop2', 1),
    ('warhead', warhead, 'green', 'mag', 2), ('neck', neck, 'tin', 'mag', 2), ('neckring', neckring, 'brass', 'mag', 1), ('peg', peg, 'bolt', 'mag', 0), ('filler', filler, 'tin', 'mag', 1), ('nosecone', nosecone, 'bright', 'mag', 2),
]
# WHAT MOVES (monstor.py says what each word means)
BONES = {
    'body': {}, 'mag': {'apart': True, 'alone': True}, 'trigger': {'at': (0, 0.0392, -0.0472)}, 'hammer': {'at': (0, *HAM), 'apart': True}, 'button': {'apart': True}, 'leaf': {'at': (0, *LEAF), 'apart': True},
    'turret_top': {'at': (0, 0.174, -0.010)}, 'turret_side': {'at': (0.0200, 0.154, -0.010)}, 'dimmer': {'at': (-0.0170, 0.154, -0.004)}, 'loop': {'at': (0, LY[0], LZ[0]), 'apart': True}, 'loop2': {'at': (0, LY[1], LZ[1]), 'apart': True},
}
LIMITS = {0: 44600}
