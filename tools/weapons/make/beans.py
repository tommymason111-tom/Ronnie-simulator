# THE PUMP SHOTGUN, piece by piece (shape.py has the tools, beans_look.py what it's made of and how it's worn).
# A made-up old workhorse: blued steel and walnut, our own maker. Its trigger and small screws are the ASSAULT RIFLE's (monstor.py)
from shape import *
import shape as S, monstor as M
YB, YM = 0.056, 0.025                 # the bore's height, the magazine tube's: the game's own numbers, as are the muzzle (-0.628), the pump (-0.212 to -0.396) and the butt (0.334)
YP, PR = 0.029, 0.0228                # the pump's middle, and how fat it is
hexhead, knurled = M.hexhead, M.knurled
both_sides = lambda f: join(*[f(sx) for sx in (-1, 1)])
groove = lambda R, r, at: torus(R, r, at, n=seg(56, 24, 8), m=seg(10, 4))

# ---- the body: one block of steel, open below for shells to go in and on the right for them to come out
PORT = (-0.1340, -0.0620)
def receiver():
    SEC = [(-0.0170, 0.0120, 0.003), (0.0170, 0.0120, 0.003), (0.0170, 0.0700, 0.010), (0.0125, 0.0810, 0.005), (-0.0125, 0.0810, 0.005), (-0.0170, 0.0700, 0.010)]
    o = runz(SEC, 0.0122, -0.1920, b=0.0010)
    o = cut(o, hull([(x, y, z) for x in (-0.03, 0.03) for y, z in ((0.0100, -0.0580), (0.0165, -0.0520), (0.0165, 0.04), (0.0, 0.04), (0.0, -0.0580))]))
    if S.Q == 2: return o
    o = cut(o, box(0.0262, 0.0360, 0.1700, (0, 0.0560, -0.0910), b=0.003, bs=1))      # (hollow)
    a, b = PORT; o = cut(o, hull([(x, y, z) for x in (0.0060, 0.03) for y in (0.0450, 0.0700) for z in (a, b)], b=0.0045))
    o = cut(o, hull([(x, y, z) for x in (-0.0112, 0.0112) for y in (0.0000, 0.0450) for z in (-0.1700, -0.0720)], b=0.0040))
    if fine():
        o = cut(o, hull([(x, y, z) for x in (-0.0135, 0.0135) for y, z in ((0.0085, -0.1740), (0.0135, -0.1690), (0.0135, -0.0730), (0.0085, -0.0680))], b=0.0015))      # (its mouth eased, where a thumb goes)
        for i in range(-4, 5): o = cut(o, box(0.0007, 0.0012, 0.190, (i * 0.0020, 0.0812, -0.0920)))      # (lines down the top, so it doesn't shine in your eye)
        for sx in (-1, 1): o = cut(o, ext([(-0.1860, 0.0290, 0.0009), (-0.0100, 0.0290, 0.002), (-0.0100, 0.0270, 0.0009), (-0.0200, 0.0270), (-0.1860, 0.0270, 0.0009)], 0.0016, sx * 0.0170)) if sx > 0 else o
    return o
def collar(): return lathe([(0.0100, -0.1900), (0.0148, -0.1900, 0.0006), (0.0148, -0.2040, 0.0012), (0.0120, -0.2075, 0.001), (0.0100, -0.2075)], (0, YB, 0), ring=True)
def tubering(): return lathe([(0.0126, -0.1900), (0.0146, -0.1900, 0.0006), (0.0146, -0.1985, 0.0008), (0.0126, -0.1985)], (0, YM, 0), ring=True)
def bolt():      # seen through the port: goes back with the pump
    o = lathe([(0, -0.1500), (0.0108, -0.1500, 0.0008), (0.0116, -0.1485), (0.0116, -0.0480, 0.0008), (0, -0.0480)], (0, YB, 0))
    if S.Q > 1: return o
    o = add(o, box(0.0200, 0.0140, 0.0900, (0, 0.0480, -0.0980), b=0.0012))
    if fine(): o = cut(o, ext([(-0.1500, 0.0600), (-0.1180, 0.0600, 0.001), (-0.1180, 0.0660, 0.001), (-0.1500, 0.0660)], 0.0050, 0.0116)); o = add(o, ext([(-0.1515, 0.0612, 0.001), (-0.1210, 0.0612), (-0.1210, 0.0648), (-0.1515, 0.0648, 0.001)], 0.0030, 0.0100, b=0.0004)); o = cut(o, cyl(0.0021, 0.01, (0.0110, 0.0545, -0.0850), 'x', ch=0))
    return o
def lifter():      # the spoon that lifts the next one up: hinged at the back
    o = ext([(-0.1640, 0.0180), (-0.0720, 0.0205), (-0.0720, 0.0250), (-0.1640, 0.0205)], 0.0200, b=0.0006)
    return cut(o, hull([(x, y, z) for x in (-0.0060, 0.0060) for y in (0.01, 0.03) for z in (-0.1560, -0.1750)], b=0.003), cyl(0.0105, 0.1, (0, 0.0300, -0.1300), ch=0)) if fine() else o
def pins(): return both_sides(lambda sx: join(*[lathe([(0, 0), (r, 0), (r, 0.0007, 0.0003), (r * 0.5, 0.0009), (0, 0.0006)], (sx * 0.0168, y, z), 'x', rot=(0, 0 if sx > 0 else math.pi, 0)) for y, z, r in ((0.0208, -0.0060, 0.0026), (0.0208, -0.0500, 0.0026), (0.0250, -0.0300, 0.0016))]))

# ---- the barrel, its raised rib, the bead; the tube the shells lie in, its cap, the clamp between
def barrel(): return lathe([(0.0083, -0.1880), (0.0122, -0.1880), (0.0120, -0.2300), (0.0112, -0.2700), (0.0108, -0.5900), (0.0108, -0.6270, 0.0006), (0.0102, -0.6280), (0.0090, -0.6280, 0.0004), (0.0083, -0.6262)], (0, YB, 0), ring=True, n=seg(96, 48, 18, 9))
def rib():
    o = box(0.0076, 0.0022, 0.4080, (0, YB + 0.0143, -0.4180), b=0.0004)
    if S.Q == 2: return o
    for i in range(13 if S.Q < 1 else 7): o = add(o, box(0.0042, 0.0040, 0.0100, (0, YB + 0.0118, -0.2200 - i * (0.0329 if S.Q < 1 else 0.0658))))
    if fine(): o = cut(o, *[box(0.0008, 0.0012, 0.42, (x, YB + 0.0155, -0.4180)) for x in (-0.0020, 0, 0.0020)])
    return o
def bead(): return lathe([(0, 0), (0.0012, 0), (0.0012, 0.0012), (0.0024, 0.0024, 0.0015), (0.0020, 0.0042, 0.0015), (0, 0.0048)], (0, YB + 0.0140, -0.6160), 'y')
def magtube(): return cyl(0.0128, 0.3900, (0, YM, -0.3800), n=seg(96, 48, 16, 9))
def cap():
    o = lathe([(0, -0.5740), (0.0146, -0.5740, 0.0006), (0.0150, -0.5760), (0.0150, -0.5930, 0.0015), (0.0120, -0.6000, 0.003), (0.0060, -0.6030, 0.001), (0, -0.6030)], (0, YM, 0))
    if fine():
        for i in range(20): a = i / 20 * math.tau; o = cut(o, place(cyl(0.0013, 0.0130, (0.0158, 0, -0.5840), n=8, ch=0), (0, YM, 0), (0, 0, a)))
    return o
def clamp():
    o = hull([(x, y, z) for x, y in ((-0.0135, YB), (0.0135, YB), (-0.0115, YB + 0.0100), (0.0115, YB + 0.0100), (-0.0145, YM), (0.0145, YM), (-0.0090, YM - 0.0135), (0.0090, YM - 0.0135), (-0.0060, YB + 0.0135), (0.0060, YB + 0.0135)) for z in (-0.5540, -0.5690)], b=0.0022, bs=seg(4, 2, 1))
    if fine(): o = cut(o, hull([(x, y, z) for x in (-0.04, 0.04) for y, z in ((0.0365, -0.5570), (0.0445, -0.5570), (0.0445, -0.5660), (0.0365, -0.5660))], b=0.001))
    return o
def clampscrew(): return hexhead(0.0140, 0.0405, -0.5615, 0.0034, 0.0030, 1)
def studs(): return lathe([(0, 0), (0.0032, 0), (0.0032, 0.0020, 0.0005), (0.0024, 0.0030), (0.0024, 0.0075, 0.0008), (0, 0.0080)], (0, -0.0690, 0.2700), 'y', rot=(math.pi, 0, 0))

# ---- the trigger's plate, its guard; the safety goes straight through behind; the catch that frees the pump
def plate():
    o = ext([(0.0120, 0.0180), (0.0120, 0.0010, 0.004), (-0.0120, 0.0020, 0.002), (-0.0640, 0.0040, 0.004), (-0.0660, 0.0180)], 0.0300, b=0.0020)
    return cut(o, box(0.0082, 0.04, 0.0330, (0, 0.0100, -0.0380))) if S.Q < 2 else o
def guard():
    z0, z1, y0, y1 = -0.0640, -0.0100, 0.0050, -0.0205
    P = [(z0, y0), (z0 + 0.0030, -0.0120), (z1 - 0.0200, y1), (z1, y0)] if S.Q == 2 else [(z0, y0), (z0 + 0.0002, -0.0040), (z0 + 0.0035, -0.0130), (z0 + 0.0120, -0.0185), (z0 + 0.0260, y1), (z1 - 0.0160, y1 + 0.0010), (z1 - 0.0060, -0.0150), (z1 - 0.0010, -0.0070), (z1, y0)]
    c = smoothpath([(0, y, z) for z, y in P]); n = len(c); t = 0.0034; A = []; B = []
    for i, p in enumerate(c): d = (c[min(i + 1, n - 1)] - c[max(i - 1, 0)]).normalized(); m = Vector((0, d.z, -d.y)); A.append((p.z + m.z * t / 2, p.y + m.y * t / 2)); B.append((p.z - m.z * t / 2, p.y - m.y * t / 2))
    return ext(A + B[::-1], 0.0122, b=0.0011)
def trigger(): return place(M.trigger(), (0, -0.0275, 0.0130))
def safety(): return lathe([(0, -0.0182), (0.0036, -0.0182, 0.0006), (0.0042, -0.0172), (0.0042, 0.0160), (0.0036, 0.0170, 0.0006), (0, 0.0170)], (0, 0.0085, 0.0005), 'x')
def safering(): return lathe([(0.0030, 0.0156), (0.00428, 0.0156), (0.00428, 0.0164), (0.0030, 0.0164)], (0, 0.0085, 0.0005), 'x', ring=True)
def release(): 
    o = ext([(-0.0600, 0.0060), (-0.0650, 0.0060, 0.001), (-0.0680, -0.0060, 0.002), (-0.0655, -0.0075, 0.001), (-0.0610, -0.0010, 0.002)], 0.0042, -0.0102, b=0.0006)
    return cut(o, *[box(0.006, 0.0006, 0.0020, (-0.0102, -0.0060 + i * 0.0015, -0.0675), rot=(0.25, 0, 0)) for i in range(3)]) if fine() else o

# ---- walnut: the stock with its grip, in one
def stock():      # the butt: ovals, drawn in to the body at the front; the grip stands under it
    #     z       top     bottom   half    squareness
    G = [(0.0120, 0.0806, 0.0150, 0.0169, 6.5), (0.0200, 0.0768, 0.0060, 0.0176, 4.6), (0.0330, 0.0715, -0.0060, 0.0184, 3.6), (0.0520, 0.0642, -0.0165, 0.0189, 3.2), (0.0800, 0.0578, -0.0228, 0.0194, 3.2), (0.1200, 0.0522, -0.0325, 0.0199, 3.4), (0.1600, 0.0497, -0.0430, 0.0201, 3.6), (0.2100, 0.0483, -0.0565, 0.0201, 3.7), (0.2600, 0.0472, -0.0698, 0.0201, 3.8), (0.3100, 0.0462, -0.0840, 0.0203, 4.0)]
    if S.Q == 2: G = [G[i] for i in (0, 2, 4, 6, 9)]
    n = seg(112, 52, 20, 10); o = loft([[(x, y, z) for x, y in superell(0, (t + b) / 2, hw, (t - b) / 2, e, n)] for z, t, b, hw, e in G])
    #     y        front    back    half
    H = [(0.0200, -0.0060, 0.0640, 0.0160), (0.0080, -0.0170, 0.0590, 0.0176), (-0.0040, -0.0200, 0.0530, 0.0186), (-0.0140, -0.0198, 0.0440, 0.0193), (-0.0240, -0.0186, 0.0345, 0.0196), (-0.0340, -0.0162, 0.0308, 0.0197), (-0.0460, -0.0130, 0.0324, 0.0196), (-0.0580, -0.0095, 0.0354, 0.0194), (-0.0660, -0.0070, 0.0352, 0.0190), (-0.0706, -0.0055, 0.0335, 0.0184)]
    if S.Q == 2: H = [H[i] for i in (1, 4, 9)]
    elif S.Q < 1:
        up = []
        for i in range(len(H) - 1):
            a, b, c, d = H[max(0, i - 1)], H[i], H[i + 1], H[min(len(H) - 1, i + 2)]; k = seg(5, 2)
            for t in [j / k for j in range(k)]: up.append(tuple(0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3) for q in range(4)))
        H = up + [H[-1]]
    g = loft([[(x, y, z) for x, z in superell(0, (f + b) / 2, hw, (b - f) / 2, 3.0, seg(80, 36, 14, 8))] for y, f, b, hw in H]); g = cut(g, hull([(x, y, z) for x in (-0.03, 0.03) for y, z in ((0.0030, -0.0300), (0.0030, -0.0160), (0.0165, 0.0119), (0.0400, 0.0119), (0.0400, -0.0300))]))
    return add(o, g)
def gripcap(): return loft([[(x, y, z) for x, z in superell(0, 0.0140 + d, 0.0184 - k, 0.0195 - k, 3.0, seg(80, 36, 14, 8))] for y, k, d in ((-0.0700, 0.0006, 0), (-0.0712, 0.0002, 0), (-0.0728, 0.0004, 0), (-0.0738, 0.0018, 0))])
def capscrew(): return place(lathe([(0, 0), (0.0036, 0), (0.0030, 0.0009, 0.0004), (0, 0.0012)], (0, 0, 0)) if not fine() else cut(lathe([(0, 0), (0.0036, 0), (0.0030, 0.0009, 0.0004), (0, 0.0012)], (0, 0, 0)), box(0.008, 0.0008, 0.0012, (0, 0, 0.0011))), (0, -0.0736, 0.0125), (math.pi / 2 - 0.04, 0, 0))
def spacer(): return ext([(0.3085, 0.0468, 0.004), (0.3108, 0.0468, 0.001), (0.3108, -0.0852, 0.001), (0.3085, -0.0852, 0.004)], 0.0410, b=0.0006)
def pad():
    o = ext([(0.3106, 0.0475, 0.002), (0.3300, 0.0490, 0.006), (0.3290, 0.0100, 0.05), (0.3290, -0.0400, 0.05), (0.3340, -0.0840, 0.006), (0.3106, -0.0870, 0.003)], 0.0424, b=0.0060, bs=seg(7, 4, 1, 1))
    if fine():
        for sx in (-1, 1): o = cut(o, *[hull([(sx * x, y + s * 0.0035, z) for x in (0.0140, 0.03) for s in (-1, 1) for z in (0.3160, 0.3225)], b=0.0016) for y in [0.0340 - i * 0.0135 for i in range(9)]])
        for i in range(5): o = cut(o, box(0.06, 0.0009, 0.0020, (0, 0.0300 - i * 0.0240, 0.3300)))
    return o
def loop():      # the sling's ring, hung from its stud
    return torus(0.0085, 0.0016, (0, -0.0850, 0.2700), 'x', n=seg(64, 24, 12, 6), m=seg(16, 8, 5, 3))

# ---- the shells on its side: a plate, a sprung clip for each, six red twelve-bores standing on their heads
ZS = [-0.1550 + i * 0.0205 for i in range(6)]; XS = -0.0298
def carrier():
    o = box(0.0032, 0.0500, 0.1320, (-0.0191, 0.0500, -0.1040), b=0.0010)
    if S.Q == 2: return o
    for z in ZS: o = add(o, box(0.0050, 0.0200, 0.0060, (-0.0222, 0.0540, z), b=0.0008))
    if fine():
        for z in (-0.1655, -0.0425): o = cut(o, cyl(0.0024, 0.004, (-0.0206, 0.0300, z), 'x', ch=0))
    return o
def clips():      # a strap of webbing looped round each
    L = []
    for z in ZS: L.append(tube(0.0116, 0.0103, -0.0090, 0.0090, (XS, 0.0540, z), 'y', n=seg(48, 28, 12), ch=0.0005))
    return join(*L)
def carrierscrews(): return join(*[hexhead(-0.0208, 0.0300, z, 0.0026, 0.0018, -1) for z in (-0.1655, -0.0425)] + [hexhead(-0.0208, 0.0705, z, 0.0026, 0.0018, -1) for z in (-0.1655, -0.0425)])
def shells():
    if S.Q == 2: return box(0.0205, 0.0560, 0.1230, (XS, 0.0590, -0.1038))
    L = []
    for z in ZS:
        o = lathe([(0, 0.0340), (0.0101, 0.0340), (0.0101, 0.0840), (0.0098, 0.0868, 0.0012), (0.0072, 0.0872, 0.0010), (0.0056, 0.0850), (0, 0.0846)], (XS, 0, z), 'y', n=seg(64, 28, 9))
        if fine():
            for k in range(3): o = cut(o, place(box(0.0160, 0.0016, 0.0009, (0, 0.0855, 0)), (XS, 0, z), (0, k * math.pi / 3 + z * 90, 0)))      # (folded shut in six)
        L.append(o)
    return join(*L)
def heads():
    if S.Q == 2: return box(0.0210, 0.0110, 0.1230, (XS, 0.0285, -0.1038))
    return join(*[lathe([(0, 0.0236), (0.0030, 0.0236), (0.0032, 0.0230), (0.0108, 0.0230, 0.0003), (0.0108, 0.0244), (0.0103, 0.0250), (0.0104, 0.0400), (0.0101, 0.0402), (0, 0.0402)], (XS, 0, z), 'y', n=seg(64, 28, 9)) for z in ZS])

# ---- the pump: walnut, ribbed, on two steel bars. Its tail's cut away so it goes either side of the body as it comes back
def pump():
    P = [(0.0134, -0.2120), (0.0200, -0.2120, 0.002), (PR, -0.2400, 0.008)]
    if S.Q < 1:
        for i in range(8): z = -0.2750 - i * 0.0120; P += [(PR, z), (PR - 0.0018, z - 0.0018, 0.0009), (PR - 0.0018, z - 0.0042, 0.0009), (PR, z - 0.0060)]
    P += [(PR, -0.3740, 0.006), (0.0205, -0.3930, 0.003), (0.0134, -0.3960)]
    o = lathe(P, (0, YP, 0), ring=True, n=seg(96, 52, 18, 9))
    if S.Q == 2: return o
    o = cut(o, cyl(0.0134, 0.3, (0, YM, -0.30), ch=0)); o = cut(o, hull([(x, y, z) for x in (-0.0177, 0.0177) for y, z in ((0.0108, -0.2000), (0.0108, -0.2640), (0.0700, -0.2640), (0.0700, -0.2000))]))
    return cut(o, hull([(x, y, z) for x in (-0.04, 0.04) for y, z in ((0.0108, -0.2000), (0.0108, -0.2480), (0.0200, -0.2600), (0.0560, -0.2640), (0.0560, -0.2000))]))
def bars(): return both_sides(lambda sx: box(0.0022, 0.0070, 0.1250, (sx * 0.0150, 0.0310, -0.2200), b=0.0005))
def pumpnut(): return lathe([(0.0131, -0.3930), (0.0185, -0.3930), (0.0185, -0.3985, 0.001), (0.0131, -0.3985)], (0, YM + 0.002, 0), ring=True)

PIECES = [
    ('receiver', receiver, 'blued', 'body', 2), ('collar', collar, 'blued', 'body', 1), ('tubering', tubering, 'phos', 'body', 0), ('bolt', bolt, 'bolt', 'bolt', 1), ('lifter', lifter, 'bolt', 'lifter', 1), ('pins', pins, 'bright', 'body', 0),
    ('barrel', barrel, 'blued', 'body', 2), ('rib', rib, 'blued', 'body', 2), ('bead', bead, 'brass', 'body', 1), ('magtube', magtube, 'blued', 'body', 2), ('cap', cap, 'phos', 'body', 2), ('clamp', clamp, 'phos', 'body', 2), ('clampscrew', clampscrew, 'bright', 'body', 0),
    ('plate', plate, 'anod', 'body', 2), ('guard', guard, 'anod', 'body', 2), ('trigger', trigger, 'bolt', 'trigger', 1), ('safety', safety, 'phos', 'safety', 1), ('safering', safering, 'red', 'safety', 0), ('release', release, 'phos', 'release', 1),
    ('stock', stock, 'wood', 'body', 2), ('gripcap', gripcap, 'poly', 'body', 1), ('capscrew', capscrew, 'bright', 'body', 0), ('spacer', spacer, 'white', 'body', 1), ('pad', pad, 'rubber', 'body', 2), ('studs', studs, 'bright', 'body', 0), ('loop', loop, 'bright', 'loop', 2),
    ('carrier', carrier, 'anod', 'body', 2), ('clips', clips, 'web', 'body', 1), ('carrierscrews', carrierscrews, 'bright', 'body', 0), ('shells', shells, 'hull', 'body', 2), ('heads', heads, 'brass', 'body', 2),
    ('pump', pump, 'wood', 'act', 2), ('bars', bars, 'bare', 'act', 1), ('pumpnut', pumpnut, 'phos', 'act', 1),
]
# WHAT MOVES (monstor.py says what each word means)
BONES = {
    'body': {}, 'act': {'apart': True, 'alone': True, 'z': [0, 0.04, 0.08]}, 'bolt': {'apart': True, 'z': [0, 0.035, 0.07]}, 'lifter': {'at': (0, 0.0225, -0.0720), 'apart': True}, 'trigger': {'at': (0, 0.0117, -0.0342)}, 'safety': {'apart': True}, 'release': {'at': (-0.0102, 0.0050, -0.0620)}, 'loop': {'at': (0, -0.0765, 0.2700), 'apart': True},
}
