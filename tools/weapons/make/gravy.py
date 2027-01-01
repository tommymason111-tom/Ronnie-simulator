# THE MINIGUN, piece by piece (shape.py has the tools, gravy_look.py what it's made of and how it's worn).
# Made up: two machined side plates on stand-offs with the works showing between them, a finned motor down the right, a battery on the back, six barrels that turn, a toothed wheel
# that pulls the belt in, a pressed steel box hung on the left. The grip, the trigger and the dot are the ASSAULT RIFLE's own (monstor.py)
from shape import *
import shape as S, monstor as M
YA, TOP = 0.095, 0.1575                     # the barrels' middle, the rail's top: the game's own numbers, as are the muzzle (-0.70) and the sight (0.1975)
M.TOP, M.SY, M.SZ = TOP, 0.1975, 0.03
knurled, strip = M.knurled, M.strip
def hexhead(x, y, z, r, t, sx):      # (there are ninety: the sockets and the rounded rims are only in the picture)
    return M.hexhead(x, y, z, r, t, sx) if S.Q < 0 else place(lathe([(0, 0), (r, 0), (r, t / 2), (0, t / 2)], (0, 0, 0), 'x', n=seg(24, 9, 6)), (x, y, z), (0, 0 if sx > 0 else math.pi, 0))
both_sides = lambda f: join(*[f(sx) for sx in (-1, 1)])
A = (0, YA, 0)
def capbolt(at, r, t, rot): return place(hexhead(0, 0, 0, r, t, 1), at, rot)
FRONT, BACK, UP = (0, math.pi / 2, 0), (0, -math.pi / 2, 0), (0, 0, math.pi / 2)

# ---- the body: a block between two thick side plates, windows cut in them
def core():
    o = ext([(0.1150, 0.0400, 0.004), (0.1150, 0.1440, 0.006), (-0.1500, 0.1440, 0.006), (-0.1620, 0.1300, 0.006), (-0.1620, 0.0560, 0.006), (-0.1450, 0.0400, 0.004)], 0.0800, b=0.0020)
    if S.Q == 2: return o
    o = cut(o, box(0.03, 0.0620, 0.0900, (-0.0400, 0.1040, -0.0350), b=0.003))      # (where the belt goes in)
    if S.Q < 1: o = cut(o, *[box(0.10, 0.0070, 0.0300, (0, y, 0.0820), b=0.002) for y in (0.0700, 0.0850, 0.1000, 0.1150)])
    return o
def plate(sx):
    o = ext([(0.1200, 0.0350, 0.008), (0.1200, 0.1500, 0.010), (-0.1400, 0.1500, 0.014), (-0.1650, 0.1350, 0.008), (-0.1650, 0.0480, 0.008), (-0.1420, 0.0350, 0.008)], 0.0120, sx * 0.0500, b=0.0018, bs=seg(4, 2, 1))
    if S.Q == 2: return o
    W = [[(0.1040, 0.0580, 0.006), (0.1040, 0.1260, 0.006), (0.0620, 0.1260, 0.006), (0.0620, 0.0580, 0.006)]]
    if sx < 0: W += [[(0.0120, 0.0740, 0.006), (0.0120, 0.1340, 0.006), (-0.0820, 0.1340, 0.006), (-0.0820, 0.0740, 0.006)], [(-0.0980, 0.0580, 0.006), (-0.0980, 0.1260, 0.006), (-0.1300, 0.1260, 0.006), (-0.1450, 0.1160, 0.006), (-0.1450, 0.0620, 0.006), (-0.1380, 0.0580, 0.005)]]
    else: W += [[(0.0480, 0.0580, 0.006), (0.0480, 0.0720, 0.004), (-0.0900, 0.0720, 0.004), (-0.0900, 0.0580, 0.006)], [(-0.1100, 0.0580, 0.006), (-0.1100, 0.1260, 0.006), (-0.1300, 0.1260, 0.006), (-0.1450, 0.1160, 0.006), (-0.1450, 0.0620, 0.006), (-0.1380, 0.0580, 0.005)]]
    o = cut(o, *[ext(w, 0.03, sx * 0.05) for w in W])
    if S.Q < 1: o = cut(o, *[lathe([(0, 0.0030), (0.0052, 0.0030), (0.0052, 0.01), (0, 0.01)], (sx * 0.0500, y, z), 'x', rot=(0, 0 if sx > 0 else math.pi, 0)) for y, z in SCREWS])
    return o
SCREWS = [(0.0460, 0.1100), (0.1390, 0.1100), (0.0460, 0.0250), (0.1420, 0.0250), (0.0460, -0.0900), (0.1420, -0.0900), (0.0460, -0.1530), (0.1330, -0.1530)]
def plates(): return both_sides(plate)
def screws(): return join(*[hexhead(sx * 0.0526, y, z, 0.0044, 0.0030, sx) for sx in (-1, 1) for y, z in SCREWS])
def topdeck():
    o = box(0.0640, 0.0080, 0.2300, (0, 0.1480, -0.0050), b=0.0016); o = add(o, box(0.0200, 0.0060, 0.1600, (0, 0.1510, 0.0200), b=0.0008))
    return cut(o, *[box(sx * 0.0070, 0.02, 0.0260, (sx * 0.0230, 0.1480, z), b=0.0015) for sx in (-1, 1) for z in (0.0800, 0.0420, 0.0040, -0.0340, -0.0720)]) if S.Q < 1 else o
def rail(): return M.rail(0.1000, -0.0600)
def carry():      # the handle on top in front, for lugging it about
    o = sweep(smoothpath([(0, 0.1480, -0.0880), (0, 0.1720, -0.0910), (0, 0.1860, -0.1040), (0, 0.1860, -0.1380), (0, 0.1740, -0.1510), (0, 0.1460, -0.1540)]) if S.Q < 2 else [(0, 0.1480, -0.0880), (0, 0.1860, -0.0980), (0, 0.1860, -0.1440), (0, 0.1460, -0.1540)], 0.0050, n=seg(24, 10, 6, 4)); return o
def carrygrip(): return lathe([(0.0045, -0.1360), (0.0084, -0.1360, 0.0012), (0.0090, -0.1210, 0.008), (0.0084, -0.1060, 0.0012), (0.0045, -0.1060)], (0, 0.1862, 0), ring=True, n=seg(48, 20, 9))
def carryfeet(): return join(*[box(0.0200, 0.0050, 0.0140, (0, 0.1510, z), b=0.0010) for z in (-0.0880, -0.1510)])

# ---- the motor: a finned can, its end caps, the fan behind its grille, the lead from the battery
MO = (0.0760, 0.1050)
def motor():
    P = [(0, -0.1100), (0.0240, -0.1100, 0.002), (0.0290, -0.1040, 0.002), (0.0290, -0.0930)]
    if S.Q < 2:
        for i in range(11): z = -0.0920 + i * 0.0110; P += [(0.0262, z), (0.0262, z + 0.0050), (0.0305, z + 0.0056, 0.0004 if S.Q < 0 else 0), (0.0305, z + 0.0094, 0.0004 if S.Q < 0 else 0)]
    P += [(0.0290, 0.0320), (0.0290, 0.0420, 0.002), (0.0230, 0.0420), (0.0230, 0.0340), (0, 0.0340)]; o = lathe(P, (MO[0], MO[1], 0), n=seg(112, 36, 18, 8))
    return o
def motorfeet(): return join(*[add(box(0.0260, 0.0200, 0.0120, (0.0640, MO[1] - 0.0270, z), b=0.002), box(0.0260, 0.0200, 0.0120, (0.0640, MO[1] + 0.0250, z), b=0.002)) for z in (-0.0800, 0.0200)])
def motorbolts(): return join(*[capbolt((MO[0] + math.cos(a) * 0.0255, MO[1] + math.sin(a) * 0.0255, -0.1040), 0.0022, 0.0060, BACK) for a in [i / 6 * math.tau for i in range(6)]] + [capbolt((0.0705, MO[1] + s, z), 0.0028, 0.0024, (0, 0, 0)) for s in (-0.0310, 0.0300) for z in (-0.0800, 0.0200)])
def fan():
    L = [lathe([(0, 0.0345), (0.0070, 0.0345), (0.0070, 0.0395, 0.001), (0, 0.0395)], (MO[0], MO[1], 0))]
    for i in range(7): L.append(place(hull([(r, s * w, 0.0370 + s * 0.0016 + t) for r, w in ((0.0055, 0.0022), (0.0212, 0.0062)) for s in (-1, 1) for t in (-0.0004, 0.0004)]), (MO[0], MO[1], 0), (0, 0, i / 7 * math.tau)))
    return join(*L)
def grille():
    o = lathe([(0, 0.0410), (0.0060, 0.0410), (0.0060, 0.0424), (0, 0.0424)], (MO[0], MO[1], 0))
    return join(o, *[lathe([(r, 0.0410), (r + 0.0012, 0.0410), (r + 0.0012, 0.0424), (r, 0.0424)], (MO[0], MO[1], 0), ring=True) for r in (0.0110, 0.0165)], *[place(box(0.0190, 0.0013, 0.0012, (0.0135, 0, 0.0417)), (MO[0], MO[1], 0), (0, 0, i / 6 * math.tau)) for i in range(6)])
def gland(): return lathe([(0, 0), (0.0068, 0), (0.0068, 0.0060, 0.0008), (0.0050, 0.0070), (0.0050, 0.0120, 0.001), (0, 0.0120)], (MO[0] + 0.0040, MO[1] - 0.0285, 0.0300), 'y', rot=(math.pi, 0, 0), n=seg(24, 12, 6))
def lead(): return sweep(smoothpath([(MO[0] + 0.0040, MO[1] - 0.0380, 0.0300), (MO[0] + 0.0040, MO[1] - 0.0520, 0.0370), (0.0720, 0.0500, 0.0700), (0.0600, 0.0540, 0.1020), (0.0520, 0.0680, 0.1300), (0.0400, 0.0720, 0.1450)]) if S.Q < 2 else [(MO[0], MO[1] - 0.0380, 0.03), (0.0720, 0.05, 0.07), (0.0400, 0.0720, 0.1450)], 0.0046, n=seg(18, 8, 5, 3))

# ---- the battery on the back: a moulded box with a handle, clipped on, its row of lights
def battery():
    o = box(0.0860, 0.0820, 0.0720, (0, 0.0940, 0.1560), b=0.0080, bs=seg(6, 3, 1))
    if S.Q == 2: return o
    o = cut(o, hull([(sx * x, y, 0.1700 + z) for sx in (-1, 1) for x, y, z in ((0.0250, 0.1400, 0.0120), (0.0250, 0.1400, -0.0160), (0.0210, 0.1260, 0.0080), (0.0210, 0.1260, -0.0120))], b=0.002))
    if S.Q < 1:
        o = cut(o, *[box(0.0050, 0.0560, 0.0040, (sx * 0.0430, 0.0940, 0.1340 + i * 0.0100), b=0.001) for sx in (-1, 1) for i in range(5)], *[box(0.0560, 0.0050, 0.0050, (0, 0.0700 + i * 0.0110, 0.1920), b=0.001) for i in range(3)])
        o = cut(o, box(0.0420, 0.0140, 0.0030, (0, 0.1130, 0.1922), b=0.0008))
    return o
def batstrap(): return cyl(0.0050, 0.0540, (0, 0.1330, 0.1680), 'x', n=seg(24, 12, 6))
def lights(): return join(*[cyl(0.0022, 0.0016, (-0.0135 + i * 0.0090, 0.1130, 0.1910), 'z', ch=0.0002) for i in range(3)])
def lightoff(): return cyl(0.0022, 0.0016, (0.0135, 0.1130, 0.1910), 'z', ch=0.0002)
def batclips(): return both_sides(lambda sx: join(ext([(0.1140, 0.0870, 0.002), (0.1140, 0.1010, 0.002), (0.1420, 0.0990, 0.002), (0.1420, 0.0890, 0.002)], 0.0030, sx * 0.0575, b=0.0006), cyl(0.0032, 0.0070, (sx * 0.0560, 0.0940, 0.1190), 'x')))

# ---- underneath: the grip and trigger hung on a plate, the grip out front, the chute the empties drop from
def belly(): return ext([(0.0380, 0.0300, 0.003), (0.0380, 0.0420), (-0.1420, 0.0420), (-0.1420, 0.0300, 0.003), (-0.0960, 0.0270, 0.003), (-0.0900, 0.0230, 0.003), (-0.0060, 0.0230, 0.004), (0.0020, 0.0300, 0.004)], 0.0300, b=0.0020)
def vmount(): o = ext([(-0.0950, 0.0300), (-0.1380, 0.0300), (-0.1340, 0.0200, 0.003), (-0.0980, 0.0200, 0.003)], 0.0300, b=0.0016); return add(o, *[hexhead(sx * 0.0148, 0.0252, z, 0.0028, 0.0020, sx) for sx in (-1, 1) for z in (-0.1050, -0.1290)]) if S.Q < 1 else o
def vgrip():
    Z = -0.1153; R = [(0.0240, 0.0130, 0.0150), (0.0180, 0.0134, 0.0152), (0.0080, 0.0124, 0.0138), (-0.0080, 0.0126, 0.0140), (-0.0240, 0.0134, 0.0148), (-0.0400, 0.0130, 0.0142), (-0.0540, 0.0138, 0.0150), (-0.0600, 0.0136, 0.0148), (-0.0635, 0.0112, 0.0124)]; R = R if S.Q < 2 else [R[0], R[4], R[8]]
    o = loft([[(x, y, z + Z) for x, z in superell(0, 0, hw, hd, 2.6, seg(80, 26, 14, 7))] for y, hw, hd in R])
    if S.Q < 1:
        for i in range(5): y = 0.0040 - i * 0.0110; o = cut(o, cut(cyl(0.03, 0.0026, (0, y, Z), 'y', ch=0, n=12), loft([[(x, yy, z + Z) for x, z in superell(0, 0, 0.0116, 0.0130, 2.6, seg(48, 20))] for yy in (y - 0.005, y + 0.005)])))
    return o
def chute():
    o = loft([[(0.0420 + x, y, -0.0700 + z + (0.046 - y) * 0.1) for x, z in superell(0, 0, hw, hd, 7, seg(48, 24, 12, 4))] for y, hw, hd in ((0.0480, 0.0150, 0.0190), (0.0300, 0.0156, 0.0196), (0.0140, 0.0170, 0.0206), (0.0090, 0.0170, 0.0206))])
    return cut(o, loft([[(0.0420 + x, y, -0.0700 + z + (0.046 - y) * 0.1) for x, z in superell(0, 0, hw, hd, 7, seg(48, 24, 12))] for y, hw, hd in ((0.0420, 0.0125, 0.0165), (0.0300, 0.0132, 0.0172), (0.0000, 0.0150, 0.0186))])) if S.Q < 2 else o

# ---- the front: the housing the barrels turn in, its ring of bolts
def nose():
    o = lathe([(0.0300, -0.1400), (0.0500, -0.1400), (0.0500, -0.1580, 0.002), (0.0565, -0.1600, 0.001), (0.0565, -0.1720, 0.0015), (0.0520, -0.1740, 0.001), (0.0520, -0.1960, 0.003), (0.0480, -0.2060, 0.003), (0.0455, -0.2060), (0.0455, -0.1900), (0.0300, -0.1900)], A, ring=True, n=seg(128, 44, 22, 10))
    return cut(o, *[place(box(0.0060, 0.0120, 0.0140, (0.0530, 0, -0.1850), b=0.001), A, (0, 0, (i + 0.5) / 8 * math.tau)) for i in range(8)]) if S.Q < 1 else o
def nosebolts(): return join(*[capbolt((math.cos(a) * 0.0530, YA + math.sin(a) * 0.0530, -0.1716), 0.0024, 0.0034, BACK) for a in [(i + 0.5) / 12 * math.tau for i in range(12)]])

# ---- what turns: the drum, the shaft, six barrels, the rings that hold them together
def drum():
    o = lathe([(0, -0.1920), (0.0440, -0.1920), (0.0440, -0.2200, 0.002), (0.0410, -0.2240, 0.001), (0.0410, -0.2420, 0.003), (0.0360, -0.2480, 0.002), (0, -0.2480)], A, n=seg(112, 48, 24, 10))
    return cut(o, *[place(cyl(0.0060, 0.0300, (0.0430, 0, -0.2340), 'z', ch=0), A, (0, 0, (i + 0.5) / 6 * math.tau)) for i in range(6)]) if S.Q < 2 else o
def shaft(): return lathe([(0, -0.2400), (0.0080, -0.2400), (0.0080, -0.6700), (0.0110, -0.6720, 0.001), (0.0110, -0.6840, 0.002), (0.0060, -0.6880), (0, -0.6880)], A, n=seg(40, 16, 8, 4))
def barrels():
    P = [(0, -0.2400), (0.0100, -0.2400), (0.0100, -0.2700, 0.001), (0.0086, -0.2760, 0.001), (0.0080, -0.6850), (0.0086, -0.6870, 0.0006), (0.0086, -0.6990, 0.0010), (0.0060, -0.7000), (0.0048, -0.6985), (0.0042, -0.6960), (0.0042, -0.6700), (0, -0.6700)]
    if S.Q == 2: P = [(0, -0.2400), (0.0088, -0.2400), (0.0086, -0.7000), (0, -0.7000)]
    return join(*[lathe(P, (math.cos(a) * 0.0260, YA + math.sin(a) * 0.0260, 0), n=seg(48, 16, 8, 4)) for a in [i / 6 * math.tau for i in range(6)]])
def ring(z, w, r=0.0390):
    if S.Q == 2: return lathe([(0, z - w), (r, z - w), (r, z + w), (0, z + w)], A, n=10)
    if S.Q == 1: return lathe([(0.0100, z - w), (r, z - w), (r, z + w), (0.0100, z + w)], A, n=20, ring=True)
    o = lathe([(0, z - w), (r, z - w, 0.0012), (r, z + w, 0.0012), (0, z + w)], A, n=seg(112, 42)); L = [place(cyl(0.0042, 0.05, (0.0260, 0, z), ch=0, n=seg(40, 9)), A, (0, 0, (i + 0.5) / 6 * math.tau)) for i in range(6)] + [place(cyl(0.0080, 0.05, (0.0440, 0, z), ch=0, n=seg(64, 16)), A, (0, 0, (i + 0.5) / 6 * math.tau)) for i in range(6)]
    return cut(o, *L)
def rings(): return join(ring(-0.3600, 0.0065), ring(-0.5250, 0.0065), ring(-0.6620, 0.0090))
def ringbolts(): return join(*[capbolt((math.cos(a) * 0.0385, YA + math.sin(a) * 0.0385, z), 0.0018, 0.0016, (0, 0, a)) for z in (-0.3600, -0.5250, -0.6620) for a in [i / 6 * math.tau for i in range(6)]])

# ---- what pulls the belt in: a toothed wheel behind the window, the tray it runs over, the cover with its catch
SPK = (-0.0330, 0.1060, -0.0350)
def sprocket():
    L = []
    for z in (-0.0560, -0.0160):
        o = lathe([(0, z - 0.0035), (0.0150, z - 0.0035), (0.0150, z + 0.0035), (0, z + 0.0035)], (SPK[0], SPK[1], 0), n=seg(64, 20, 12))
        for i in range(7): o = add(o, place(hull([(r, s * w, z + t) for r, w in ((0.0130, 0.0042), (0.0205, 0.0014)) for s in (-1, 1) for t in (-0.0034, 0.0034)], b=0.0004 if S.Q < 1 else 0), (SPK[0], SPK[1], 0), (0, 0, i / 7 * math.tau)))
        L.append(o)
    return join(cyl(0.0070, 0.0840, (SPK[0], SPK[1], SPK[2]), 'z'), *L)
def tray(): return join(*[box(0.0240, 0.0040, 0.0880, (-0.0640, 0.0800, -0.0350), b=0.0008), box(0.0180, 0.0120, 0.0050, (-0.0640, 0.0860, 0.0110), b=0.0008), box(0.0180, 0.0120, 0.0050, (-0.0640, 0.0860, -0.0810), b=0.0008)])
HNG = (-0.0580, 0.1400)
def cover():
    o = ext([(0.0110, 0.1060, 0.004), (0.0110, 0.1400, 0.002), (-0.0810, 0.1400, 0.002), (-0.0810, 0.1060, 0.004)], 0.0060, -0.0620, b=0.0012); o = add(o, cyl(0.0042, 0.0900, (*HNG, -0.0350), 'z'))
    if S.Q < 1: o = cut(o, *[box(0.0200, 0.0100, 0.0030, (*HNG, z)) for z in (-0.0560, -0.0140)], *[box(0.0030, 0.0180, 0.0080, (-0.0652, 0.1240, -0.0650 + i * 0.0150), b=0.0008) for i in range(5)])
    return o
def covercatch(): o = ext([(-0.0270, 0.1010, 0.002), (-0.0270, 0.1160, 0.002), (-0.0430, 0.1160, 0.002), (-0.0430, 0.1010, 0.002)], 0.0050, -0.0665, b=0.0010); return cut(o, *[box(0.0030, 0.0010, 0.02, (-0.0692, 0.1040 + i * 0.0026, -0.0350)) for i in range(4)]) if fine() else o
def bracket():
    o = join(box(0.0320, 0.0060, 0.0700, (-0.0710, 0.0620, -0.0300), b=0.0010), box(0.0050, 0.0240, 0.0700, (-0.0840, 0.0520, -0.0300), b=0.0010)); return o

# ---- the box: pressed steel, a rolled lid, ribs, a wire handle, over-centre catches; the links and rounds climbing out of it
BX = (-0.1230, 0.0410, -0.0300)
def tin():
    o = box(0.0680, 0.1260, 0.1660, BX, b=0.0050, bs=seg(5, 2, 1))
    if S.Q == 2: return o
    for sx in (-1, 1): o = add(o, *[ext([(BX[2] + s * 0.0700 * 1, y, 0.002), (BX[2] - s * 0.0700, y, 0.002), (BX[2] - s * 0.0700, y + 0.0070, 0.002), (BX[2] + s * 0.0700, y + 0.0070, 0.002)], 0.0030, BX[0] + sx * 0.0345, b=0.0012) for s, y in ((1, -0.0080), (1, 0.0820))])
    return o
def lid(): o = box(0.0730, 0.0120, 0.1720, (BX[0], 0.1090, BX[2]), b=0.0028, bs=seg(4, 2, 1)); return cut(o, box(0.0420, 0.0200, 0.0560, (-0.1100, 0.1100, -0.0400), b=0.002)) if S.Q < 2 else o
def wire(): return sweep(smoothpath([(-0.1420, 0.1150, 0.0320), (-0.1420, 0.1230, 0.0300), (-0.1420, 0.1260, 0.0200), (-0.1420, 0.1260, -0.0700), (-0.1420, 0.1230, -0.0820), (-0.1420, 0.1150, -0.0840)]), 0.0022, n=seg(12, 8, 5))
def catches():
    L = []
    for z in (0.0560, -0.1160):
        s = 1 if z > 0 else -1; L += [box(0.0240, 0.0320, 0.0024, (BX[0], 0.0960, z - s * 0.0005), b=0.0006), cyl(0.0024, 0.0270, (BX[0], 0.0840, z + s * 0.0014), 'x'), box(0.0180, 0.0180, 0.0020, (BX[0], 0.0940, z + s * 0.0022), b=0.0006)]
    return join(*L)
PATH = [(-0.1120, 0.0900), (-0.1120, 0.1180), (-0.1080, 0.1400), (-0.0960, 0.1540), (-0.0810, 0.1520), (-0.0710, 0.1400), (-0.0650, 0.1250), (-0.0560, 0.1180)]
def along(n):
    C = smoothpath([(x, y, 0) for x, y in PATH], 24); d = [0]
    for a, b in zip(C, C[1:]): d.append(d[-1] + (b - a).length)
    out = []
    for i in range(n):
        t = (i + 0.5) / n * d[-1]; k = max(j for j in range(len(d)) if d[j] <= t); k = min(k, len(C) - 2); f = (t - d[k]) / max(1e-9, d[k + 1] - d[k]); p = C[k].lerp(C[k + 1], f); v = C[k + 1] - C[k]; out.append((p.x, p.y, math.atan2(v.y, v.x)))
    return out
def rounds(): return join(*[lathe([(0, -0.0130), (0.0050, -0.0130), (0.0050, -0.0116), (0.0044, -0.0110), (0.0044, -0.0100), (0.0050, -0.0094), (0.0048, -0.0480), (0.0036, -0.0530), (0.0036, -0.0590), (0, -0.0590)][::1], (x, y, 0), n=seg(28, 10, 5)) for x, y, a in along(11)])
def heads(): return join(*[lathe([(0, -0.0585), (0.0034, -0.0585), (0.0030, -0.0680), (0.0006, -0.0760), (0, -0.0760)], (x, y, 0), n=seg(24, 10, 5)) for x, y, a in along(11)])
def links(): return join(*[place(lathe([(0.0050, z - 0.0042), (0.0059, z - 0.0042), (0.0059, z + 0.0042), (0.0050, z + 0.0042)], ring=True, n=seg(28, 10, 5)), (x, y, 0), (0, 0, a)) for x, y, a in along(11) for z in (-0.0240, -0.0420)] + [place(box(0.0100, 0.0008, 0.0060, (0.0060, 0.0050, -0.0330)), (x, y, 0), (0, 0, a)) for x, y, a in along(11)[:-1]])
def belt(): return join(*[place(box(0.0130, 0.0098, 0.0600, (0, 0, -0.0430)), (x, y, 0), (0, 0, a)) for x, y, a in along(7)])

PIECES = [
    ('core', core, 'park', 'body', 2), ('plates', plates, 'grey', 'body', 2), ('screws', screws, 'bright', 'body', 0), ('topdeck', topdeck, 'grey', 'body', 1), ('rail', rail, 'anod', 'body', 2), ('carry', carry, 'phos', 'body', 2), ('carrygrip', carrygrip, 'rubber', 'body', 1), ('carryfeet', carryfeet, 'phos', 'body', 0),
    ('motor', motor, 'alu', 'body', 2), ('motorfeet', motorfeet, 'grey', 'body', 1), ('motorbolts', motorbolts, 'bright', 'body', 0), ('fan', fan, 'poly', 'fan', 0), ('grille', grille, 'phos', 'body', 0), ('gland', gland, 'brass', 'body', 1), ('lead', lead, 'cable', 'body', 2),
    ('battery', battery, 'poly', 'body', 2), ('batstrap', batstrap, 'poly', 'body', 1), ('lights', lights, 'glow', 'body', 1), ('lightoff', lightoff, 'dark', 'body', 0), ('batclips', batclips, 'bright', 'body', 1),
    ('belly', belly, 'phos', 'body', 2), ('grip', M.grip, 'poly', 'body', 2), ('gripcap', M.gripcap, 'poly', 'body', 0), ('guard', M.guard, 'phos', 'body', 2), ('trigger', M.trigger, 'bright', 'trigger', 1), ('vmount', vmount, 'phos', 'body', 1), ('vgrip', vgrip, 'poly', 'body', 2), ('chute', chute, 'phos', 'body', 2),
    ('nose', nose, 'park', 'body', 2), ('nosebolts', nosebolts, 'bright', 'body', 0), ('drum', drum, 'park', 'spin', 2), ('shaft', shaft, 'bare', 'spin', 2), ('barrels', barrels, 'blued', 'spin', 2), ('rings', rings, 'park', 'spin', 2), ('ringbolts', ringbolts, 'bright', 'spin', 0),
    ('dottube', M.dottube, 'optic', 'body', 2), ('mount', M.mount, 'optic', 'body', 2), ('turret_top', M.turret_top, 'optic', 'body', 1), ('turret_side', M.turret_side, 'optic', 'body', 1), ('dimmer', M.dimmer, 'rubber', 'body', 1), ('glass_front', M.glass_front, 'glassF', 'body', 2), ('glass_back', M.glass_back, 'glassB', 'body', 2), ('mountbolts', M.mountbolts, 'bright', 'body', 0),
    ('sprocket', sprocket, 'bare', 'sprocket', 1), ('tray', tray, 'phos', 'body', 1), ('cover', cover, 'grey', 'cover', 2), ('covercatch', covercatch, 'bright', 'cover', 1), ('bracket', bracket, 'phos', 'body', 1),
    ('tin', tin, 'olive', 'mag', 2), ('lid', lid, 'olive', 'mag', 2), ('wire', wire, 'bright', 'mag', 1), ('catches', catches, 'bright', 'mag', 1), ('rounds', rounds, 'brass', 'mag', 1), ('heads', heads, 'copper', 'mag', 1), ('links', links, 'phos', 'mag', 0), ('belt', lambda: belt() if S.Q == 2 else box(0.001, 0.001, 0.001, BX), 'brass', 'mag', 2),
]
BONES = { 'body': {}, 'mag': {'alone': True, 'apart': True}, 'spin': {'apart': True, 'alone': True, 'at': A}, 'fan': {'at': (*MO, 0.037), 'apart': True}, 'trigger': {'at': (0, *M.TRG)}, 'sprocket': {'at': SPK, 'apart': True}, 'cover': {'at': (*HNG, -0.035), 'alone': True, 'apart': True} }
