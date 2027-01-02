# THE ASSAULT RIFLE, piece by piece (shape.py has the tools, paint.py what each is made of and how it's worn).
# A made-up carbine: its own lines, our own maker. What moves is its own bone (BONES: what it turns about, and how far).
from shape import *
import shape as S
YB, TOP = 0.07, 0.098          # the bore's height, the rail's top: the game's own numbers, as are the muzzle (-0.557), the sight (0.138) and the butt (0.3)
ZF, ZM = -0.44, -0.505         # the handguard's front, where the muzzle device starts

def rail(z0, z1, keep=None):
    """a sighting rail: its dovetail, and a tooth every 10 mm"""
    w, wt, wn = 0.0106, 0.0082, 0.0078
    base = runz([(-wn, TOP - 0.0075), (wn, TOP - 0.0075), (wn, TOP - 0.0056), (w, TOP - 0.003), (-w, TOP - 0.003), (-wn, TOP - 0.0056)], z0, z1)
    if S.Q == 2: return add(base, runz([(-w, TOP - 0.0032), (w, TOP - 0.0032), (wt, TOP), (-wt, TOP)], z0, z1))
    L = z0 - z1; n = round(L / 0.01); p = L / n; out = [base]
    for i in range(n):
        zc = z1 + (i + 0.5) * p; out.append(runz([(-w, TOP - 0.0031), (w, TOP - 0.0031), (wt + 0.0002, TOP - 0.0004, 0.0003), (wt - 0.0004, TOP), (-wt + 0.0004, TOP), (-wt - 0.0002, TOP - 0.0004, 0.0003)], zc + 0.0024, zc - 0.0024, b=0.00025 if S.Q <= 0 else 0, bs=1))
    return join(*out)
def rail_upper(): return rail(0.085, -0.163)
def rail_guard(): return rail(-0.1645, ZF)

SEC = [(-0.0128, 0.0528, 0.002), (0.0128, 0.0528, 0.002), (0.0157, 0.0585, 0.004), (0.0164, 0.0700, 0.008), (0.0152, 0.0800, 0.004), (0.0098, 0.0868, 0.004), (0.0094, 0.0915), (-0.0094, 0.0915), (-0.0098, 0.0868, 0.004), (-0.0152, 0.0800, 0.004), (-0.0164, 0.0700, 0.008), (-0.0157, 0.0585, 0.004)]
PORT = (-0.1125, -0.0555, 0.0640, 0.0832)
def upper():
    o = runz(SEC, 0.0865, -0.1535, b=0.0008)
    o = add(o, lathe([(0, 0.0), (0.0186, 0.0, 0.0008), (0.0186, 0.0085, 0.0008), (0.0168, 0.0105, 0.001), (0.0168, 0.02), (0, 0.02)], (0, YB, -0.1625)))      # (the front ring)
    if S.Q == 2: return o
    # the deflector behind the port, the closing plunger's housing, the lugs the hinge rod runs in
    o = add(o, hull([(0.010, 0.0845, -0.0535), (0.010, 0.0640, -0.0535), (0.0218, 0.0812, -0.0440), (0.0218, 0.0690, -0.0430), (0.0222, 0.0800, -0.0375), (0.0222, 0.0700, -0.0370), (0.013, 0.0845, -0.0240), (0.013, 0.0650, -0.0240)], b=0.0009))
    o = add(o, lathe([(0, -0.026), (0.0066, -0.026), (0.0078, -0.018, 0.001), (0.0078, 0.0100, 0.0008), (0.0066, 0.0108), (0, 0.0108)], (0.0158, 0.0765, 0.0385), rot=(0, 0.17, 0)))
    for z in (-0.1185, -0.0500): o = add(o, box(0.006, 0.0056, 0.0044, (0.0158, 0.0612, z), b=0.0009))
    # cut: the port, the way down the middle behind it, the handle's channel at the back
    z0, z1, y0, y1 = PORT; o = cut(o, ext([(z1, y0, 0.0022), (z0, y0, 0.0022), (z0, y1, 0.0022), (z1, y1, 0.0022)], 0.03, 0.021))
    o = cut(o, lathe([(0, -0.150), (0.0127, -0.150), (0.0127, 0.1), (0, 0.1)], (0, YB, 0)))
    o = cut(o, box(0.0132, 0.0068, 0.2, (0, 0.0882, 0.02)))
    if S.Q <= 0:
        # a shallow step round the port, where the cover lies when it's shut; two long flats milled down the left
        o = cut(o, ext([(z1 + 0.0035, y0 - 0.0012, 0.003), (z0 - 0.0035, y0 - 0.0012, 0.003), (z0 - 0.0035, y1 + 0.0016, 0.003), (z1 + 0.0035, y1 + 0.0016, 0.003)], 0.004, 0.0177))
        for a, b in ((-0.140, -0.078), (-0.070, 0.012)): o = cut(o, ext([(a, 0.0605, 0.002), (b, 0.0605, 0.002), (b + 0.004, 0.0772, 0.002), (a, 0.0772, 0.002)], 0.0040, -0.0174))
        o = cut(o, ext([(0.022, 0.0620, 0.002), (0.078, 0.0620, 0.002), (0.078, 0.0772, 0.002), (0.026, 0.0772, 0.002)], 0.0040, -0.0174))
    return o
def assist():      # the plunger on the right that pushes the bolt home
    o = lathe([(0, 0), (0.0052, 0), (0.0052, 0.004), (0.0062, 0.005, 0.0006), (0.0062, 0.0092, 0.0009), (0, 0.0098)], (0.0176, 0.0765, 0.0489), rot=(0, 0.17, 0))
    if S.Q <= 0:
        for i in range(10): a = i / 10 * math.tau; c = box(0.0012, 0.0012, 0.006, (math.cos(a) * 0.0065, math.sin(a) * 0.0065, 0.008)); place(c, (0.0176, 0.0765, 0.0489), (0, 0.17, 0)); o = cut(o, c)
    return o

# the cover over the port, made hanging open: it turns about its rod
HX, HY = 0.0184, 0.0612
def cover():
    L0, L1 = -0.1145, -0.0540; o = ext([(L1, 0.0009, 0.0015), (L0, 0.0009, 0.0015), (L0, 0.0215, 0.003), (L1, 0.0215, 0.003)], 0.0013, 0, b=0.0003)
    o = add(o, box(0.0022, 0.0026, 0.048, (0.0009, 0.0186, -0.084), b=0.0006))
    if fine(): o = add(o, ext([(-0.109, 0.0052, 0.002), (-0.059, 0.0052, 0.002), (-0.059, 0.0150, 0.002), (-0.109, 0.0150, 0.002)], 0.0010, 0.0008, b=0.0003), box(0.0036, 0.0042, 0.0072, (-0.0014, 0.0158, -0.084), b=0.0008))
    for z in (-0.108, -0.084, -0.060): o = add(o, cyl(0.0019, 0.007, (0, 0, z)))
    return place(o, (HX, HY, 0), (0, 0, -2.62))
def coverrod():
    o = cyl(0.0011, 0.0745, (HX, HY, -0.0843), n=seg(20, 8, 5))
    if fine(): o = join(o, spring(HX, HY, -0.102, -0.066, 0.0021, 0.00035, 11))
    return o
def spring(x, y, z0, z1, R, r, turns):
    k = seg(20, 8, 6); pts = [(x + math.cos(i / k * math.tau) * R, y + math.sin(i / k * math.tau) * R, z0 + (z1 - z0) * i / (k * turns)) for i in range(k * turns + 1)]; return sweep(pts, r, n=seg(8, 4, 3), up=(0.01, 0.02, 1))

def bolt():      # the carrier and the bolt's face, seen through the port
    o = lathe([(0, -0.1115), (0.0104, -0.1115, 0.0006), (0.0120, -0.1095), (0.0120, 0.030), (0, 0.030)], (0, YB, 0))
    if S.Q <= 1:
        o = cut(o, ext([(-0.1085, 0.0665, 0.001), (-0.0905, 0.0665, 0.001), (-0.0865, 0.0715), (-0.0865, 0.0778, 0.001), (-0.1085, 0.0778, 0.001)], 0.006, 0.0118))
    if fine():
        for i in range(8): o = cut(o, box(0.004, 0.0120, 0.0017, (0.0126, 0.0715, -0.0655 + i * 0.0036), rot=(0.25, 0, 0)))
        if S.Q < 0: o = cut(o, lathe([(0, -0.02), (0.0019, -0.02), (0.0019, 0.02), (0, 0.02)], (0.0240, 0.0745, -0.0785), 'x'))
        o = add(o, cyl(0.0078, 0.012, (0, YB, -0.1155)))
        for i in range(8): a = i / 8 * math.tau; o = add(o, box(0.0036, 0.0028, 0.0055, (math.cos(a) * 0.0084, YB + math.sin(a) * 0.0084, -0.1175), rot=(0, 0, a), b=0.0003))
        o = add(o, box(0.0024, 0.0036, 0.017, (0.0094, 0.0722, -0.1035), b=0.0005))
    return o
def chamber():     # the barrel's own back end and its feed ramp, at the front of the port
    return lathe([(0, 0.0), (0.0122, 0.0), (0.0122, 0.026), (0.0106, 0.0285), (0.0068, 0.0285), (0.0050, 0.020), (0, 0.020)], (0, YB, -0.1495))

# ---- the lower
def lower():
    o = ext([(0.0865, 0.0530), (0.0865, 0.0465, 0.004), (0.0650, 0.0370, 0.008), (0.0300, 0.0318, 0.003), (-0.0900, 0.0318), (-0.0900, 0.0530)], 0.0262, b=0.0009)
    o = add(o, lathe([(0, -0.0045), (0.0178, -0.0045, 0.001), (0.0178, 0.0040, 0.0008), (0, 0.0040)], (0, YB, 0.0852)), hull([(x * 0.0125, y, z) for x in (-1, 1) for y, z in ((0.046, 0.0872), (0.046, 0.070), (0.0665, 0.0872), (0.0665, 0.0815))], b=0.0012))
    well = ext([(-0.0835, 0.0530), (-0.0828, -0.0015, 0.002), (-0.1607, 0.0036, 0.004), (-0.1578, 0.0310, 0.006), (-0.1570, 0.0450, 0.003), (-0.1520, 0.0530)], 0.0296, b=0.0014)
    lip = ext([(-0.0820, 0.0075, 0.002), (-0.0815, -0.0046, 0.0015), (-0.1630, 0.0006, 0.0025), (-0.1620, 0.0105, 0.002)], 0.0336, b=0.0022)
    o = add(o, well, lip)
    if S.Q == 2: return o
    for sx in (-1, 1): o = add(o, hull([(sx * 0.0125, 0.0524, -0.100), (sx * 0.0125, 0.0320, -0.074), (sx * 0.0125, 0.0320, -0.100), (sx * 0.0125, 0.0524, -0.060), (sx * 0.0148, 0.0505, -0.098), (sx * 0.0148, 0.0340, -0.088), (sx * 0.0148, 0.0505, -0.082)], b=0.0005))
    o = cut(o, place(ext([(-0.0886, 0.07), (-0.0886, -0.01), (-0.1546, -0.01), (-0.1546, 0.07)], 0.0238), (0, 0, 0)))
    if S.Q <= 1: o = add(o, ext([(0.0030, 0.0300), (0.0030, 0.0345), (-0.0300, 0.0345), (-0.0300, 0.0300)], 0.0262, b=0.0010))
    if fine():
        # the well's sides: a shallow panel each, and steps up its front edge to hold on to
        for sx in (-1, 1):
            o = cut(o, ext([(-0.0935, 0.0125, 0.003), (-0.1535, 0.0160, 0.003), (-0.1515, 0.0300, 0.003), (-0.1490, 0.0405, 0.004), (-0.1100, 0.0405, 0.004), (-0.0935, 0.0245, 0.004)], 0.0020, sx * 0.0152))
        for i in range(6): o = cut(o, box(0.020, 0.0016, 0.004, (0, 0.0135 + i * 0.0036, -0.1602 + i * 0.00035)))
        # a fence round the magazine's button, a hollow for each pin's head
        o = add(o, ext([(-0.0700, 0.0445, 0.002), (-0.0905, 0.0490, 0.002), (-0.0920, 0.0330, 0.002), (-0.0870, 0.0322, 0.002), (-0.0700, 0.0322, 0.002)], 0.0030, 0.0139, b=0.0008))
        o = cut(o, cyl(0.0058, 0.010, (0.0180, 0.0395, -0.0790), 'x', ch=0))
        for z in (-0.1445, 0.0725):
            for sx in (-1, 1): o = cut(o, cyl(0.0040, 0.0060, (sx * (0.0172 if z < 0 else 0.0155), 0.0468, z), 'x', ch=0))
    o = cut(o, box(0.0084, 0.03, 0.040, (0, 0.030, -0.0500)))
    return o
def guard():
    z0, z1, y1 = -0.0835, -0.0135, 0.0052
    P = [(z0 + 0.0035, 0.0100), (z1 - 0.0300, y1), (z1 + 0.0010, 0.0235)] if S.Q == 2 else [(z0 + 0.0035, 0.0100), (z0 + 0.0060, 0.0078), (z0 + 0.0140, 0.0062), (z0 + 0.0330, y1), (z1 - 0.0220, y1 + 0.0006), (z1 - 0.0110, 0.0085), (z1 - 0.0040, 0.0150), (z1 + 0.0010, 0.0235)]
    c = smoothpath([(0, y, z) for z, y in P]); n = len(c); w = 0.0118; t = 0.0030; A = []; B = []
    for i, p in enumerate(c): d = (c[min(i + 1, n - 1)] - c[max(i - 1, 0)]).normalized(); m = Vector((0, d.z, -d.y)); A.append((p.z + m.z * t / 2, p.y + m.y * t / 2)); B.append((p.z - m.z * t / 2, p.y - m.y * t / 2))
    return ext(A + B[::-1], w, b=0.0009)
def guardpin(): return cyl(0.0013, 0.0124, (0, 0.0094, -0.0795), 'x')
def pins():
    o = []
    for y, z, r, w in ((0.0468, -0.1445, 0.0036, 0.0312), (0.0468, 0.0725, 0.0036, 0.0282)):
        for sx in (-1, 1): o.append(lathe([(0, 0), (r, 0), (r, 0.0019), (r - 0.0006, 0.0025, 0.0004), (0.0013, 0.0025), (0.0010, 0.0017), (0, 0.0017)], (sx * (w / 2 - 0.0022), y, z), 'x', rot=(0, 0 if sx > 0 else math.pi, 0)))
    return join(*o)
def pins2():
    o = []
    for y, z in ((0.0392, -0.0472), (0.0440, -0.0235)):
        for sx in (-1, 1): o.append(lathe([(0, 0), (0.0025, 0), (0.0025, 0.0005), (0.0020, 0.0009, 0.0003), (0.0013, 0.0009), (0.0011, 0.0005), (0, 0.0005)], (sx * 0.0129, y, z), 'x', rot=(0, 0 if sx > 0 else math.pi, 0)))
    return join(*o)
TRG = (0.0392, -0.0472)
def trigger():
    P = [(0.0038, 0.0405), (-0.0052, 0.0405), (-0.0062, 0.0300, 0.004), (-0.0088, 0.0225, 0.006), (-0.0118, 0.0165, 0.005), (-0.0158, 0.0108, 0.0012), (-0.0148, 0.0098, 0.0008), (-0.0118, 0.0118, 0.003), (-0.0072, 0.0172, 0.008), (-0.0032, 0.0245, 0.008), (0.0022, 0.0300, 0.004)]
    o = ext([(p[0] - 0.0478 + 0.003, p[1], *p[2:]) for p in P], 0.0064, b=0.0016, bs=seg(5, 3, 1, 1))
    if S.Q < 0:
        for i in range(-2, 3): o = cut(o, box(0.0004, 0.022, 0.004, (i * 0.00095, 0.0195, -0.0588 + 0.0005), rot=(-0.48, 0, 0)))
    return o
SEL = (0.0432, 0.0045)
def selector():      # the lever on the left, its drum through to a pointer on the right
    y, z = SEL; o = lathe([(0, 0), (0.0052, 0), (0.0052, 0.0026, 0.0005), (0.0030, 0.0032), (0, 0.0032)], (-0.0128, y, z), 'x', rot=(0, math.pi, 0))
    o = add(o, hull([(-0.0134, y + a, z + b) for a, b in ((0.0040, 0), (-0.0040, 0), (0.0022, -0.0165), (-0.0012, -0.0175))] + [(-0.0162, y + a, z + b) for a, b in ((0.0032, 0.001), (-0.0032, 0.001), (0.0016, -0.0160), (-0.0008, -0.0165))] + [(-0.0184, y + 0.0016, z - 0.0150), (-0.0184, y - 0.0008, z - 0.0155), (-0.0178, y + 0.0020, z - 0.0100), (-0.0178, y - 0.0012, z - 0.0100)], b=0.0006))
    if fine():
        for i in range(4): o = cut(o, box(0.0016, 0.008, 0.0007, (-0.0186, y, z - 0.0100 - i * 0.0016)))
    r = lathe([(0, 0), (0.0046, 0), (0.0046, 0.0008, 0.0003), (0, 0.0009)], (0.0128, y, z), 'x')
    if fine(): r = add(r, hull([(0.0132 + d, y + a, z + b) for d in (0, 0.0011) for a, b in ((0.0010, 0.0035), (-0.0010, 0.0035), (0, -0.0042))]))
    return join(o, r)
def magbutton():
    o = plate_oval(0.0152, 0.0395, -0.0790, 0.0049, 0.0049, 0.0046, 1)
    if S.Q < 0:
        for i in range(-3, 4): o = cut(o, box(0.0008, 0.0007, 0.012, (0.0175, 0.0395 + i * 0.0013, -0.079)))
    return o
def plate_oval(x, y, z, ry, rz, t, sx): return place(lathe([(0, 0), (1, 0), (1, t * 0.8), (0.93, t), (0, t)], (0, 0, 0), 'z'), (0, 0, 0)) if False else lathe([(0, -t / 2), (ry, -t / 2), (ry, t / 2 - 0.0006, 0.0004), (ry - 0.0007, t / 2), (0, t / 2)], (x, y, z), 'x', rot=(0, 0 if sx > 0 else math.pi, 0))
def magcatch():      # its other end, on the left
    o = ext([(-0.0885, 0.0448, 0.0022), (-0.0930, 0.0448, 0.0022), (-0.0930, 0.0340, 0.0022), (-0.0885, 0.0340, 0.0022)], 0.0024, -0.0153, b=0.0006); return o
def boltcatch():
    o = ext([(-0.0735, 0.0492, 0.001), (-0.0782, 0.0492, 0.002), (-0.0790, 0.0400, 0.002), (-0.0775, 0.0325, 0.002), (-0.0725, 0.0325, 0.002), (-0.0716, 0.0400, 0.002)], 0.0030, -0.0146, b=0.0007)
    o = add(o, hull([(x, y, z) for x, ys, zs in ((-0.0140, (0.0418, 0.0528), (-0.0830, -0.0690)), (-0.0184, (0.0432, 0.0520), (-0.0820, -0.0700))) for y in ys for z in zs], b=0.0010))
    if fine():
        for i in range(5): o = cut(o, box(0.0012, 0.0006, 0.016, (-0.0186, 0.0440 + i * 0.0017, -0.076)))
    return o

# ---- the grip: one moulded piece, its sections squared-off ovals up a raked line
RAKE = 0.44
def grip():
    #      up       front    back    half-width  squareness
    G = [(0.0560, -0.0150, 0.0300, 0.0128, 3.4), (0.0440, -0.0160, 0.0290, 0.0134, 3.2), (0.0330, -0.0172, 0.0258, 0.0138, 3.0), (0.0220, -0.0186, 0.0218, 0.0133, 2.7), (0.0110, -0.0184, 0.0192, 0.0126, 2.5), (0.0000, -0.0178, 0.0198, 0.0129, 2.5), (-0.0110, -0.0206, 0.0216, 0.0141, 2.5), (-0.0230, -0.0180, 0.0228, 0.0150, 2.5), (-0.0350, -0.0178, 0.0226, 0.0149, 2.5), (-0.0470, -0.0188, 0.0214, 0.0140, 2.7), (-0.0580, -0.0178, 0.0208, 0.0137, 2.9), (-0.0660, -0.0180, 0.0204, 0.0138, 3.0), (-0.0705, -0.0178, 0.0200, 0.0137, 3.0), (-0.0725, -0.0162, 0.0184, 0.0122, 3.0)]
    if S.Q == 2: G = [G[i] for i in (0, 4, 7, 12)]
    elif S.Q == 1: G = [G[i] for i in (0, 2, 4, 6, 8, 10, 12, 13)]
    else:
        up = []      # (more sections between, on a smooth curve: js would call it catmull-rom)
        for i in range(len(G) - 1):
            a, b, c, d = G[max(0, i - 1)], G[i], G[i + 1], G[min(len(G) - 1, i + 2)]; k = seg(6, 2)
            for j in range(k): t = j / k; up.append(tuple(0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3) for q in range(5)))
        G = up + [G[-1]]
    n = seg(72, 32, 14, 8); o = loft([[(x, y, z) for x, z in superell(0, (f + b) / 2, hw, (b - f) / 2, e, n)] for y, f, b, hw, e in G]); place(o, (0, 0, 0), (-RAKE, 0, 0))
    o = cut(o, box(0.05, 0.04, 0.046, (0, 0.0517, -0.006)), box(0.05, 0.03, 0.06, (0, 0.0585, 0.036)))
    if fine(): o = cut(o, place(box(0.0170, 0.010, 0.0240, (0, -0.0745, 0.0010), b=0.003), (0, 0, 0), (-RAKE, 0, 0)))
    if S.Q < 0:
        # the back strap and the sides are checkered (paint.py); a raised line round where they stop, a seam down the middle
        pass
    return o
def gripcap():
    o = box(0.0162, 0.0030, 0.0232, (0, -0.0712, 0.0010), b=0.0012); o = cut(o, box(0.0100, 0.003, 0.0014, (0, -0.0730, 0.0030)))if fine() else o
    return place(o, (0, 0, 0), (-RAKE, 0, 0))

# ---- the front: a slotted handguard you can see the barrel through
HG = [(-0.0105, 0.0362, 0.003), (0.0105, 0.0362, 0.003), (0.0205, 0.0468, 0.004), (0.0220, 0.0560, 0.006), (0.0220, 0.0745, 0.006), (0.0112, 0.0905, 0.003), (-0.0112, 0.0905, 0.003), (-0.0220, 0.0745, 0.006), (-0.0220, 0.0560, 0.006), (-0.0205, 0.0468, 0.004)]
def hg(scale): return [(p[0] * (1 - scale / 0.022), 0.0640 + (p[1] - 0.0640) * (1 - scale / 0.027), p[2]) for p in HG]
def handguard():
    z0 = -0.1640; o = runz(HG, z0, ZF, b=0.0009)
    if S.Q == 2: return o
    o = cut(o, runz(hg(0.0026), z0 + 0.01, ZF - 0.01))
    o = cut(o, hull([(x, y, z) for x in (-0.04, 0.04) for y, z in ((0.030, ZF + 0.0120), (0.030, ZF - 0.01), (0.0800, ZF - 0.01), (0.0800, ZF - 0.0005))]))      # (its nose cut back under the barrel)
    for i in range(6):
        a = -0.1900 - i * 0.0405; b = a - 0.0300
        for sx in (-1, 1): o = cut(o, slotcut(sx * 0.0215, 0.0653, a, b, 0.0076, 0.008))
        o = cut(o, slotcut(0, 0.0365, a, b, 0.0076, 0.008, 'y'))
    for sx in (-1, 1):      # the slanting top flats: small slots between, the lower ones: the same as the sides
        for i in range(8 if S.Q <= 0 else 0):
            a = -0.1835 - i * 0.0310; c = slotcut(0, 0, a, a - 0.0190, 0.0062, 0.010); o = cut(o, place(c, (sx * 0.0166, 0.0825, 0), (0, 0, sx * 0.594)))
        for i in range(6 if S.Q <= 0 else 0):
            a = -0.1900 - i * 0.0405; c = slotcut(0, 0, a, a - 0.0300, 0.0062, 0.010); o = cut(o, place(c, (sx * 0.0155, 0.0415, 0), (0, 0, -sx * 0.815)))
    return o
def clamp():      # the collar that holds it on, its two bolts across underneath
    o = runz([(p[0] * 1.03, 0.064 + (p[1] - 0.064) * 1.03, p[2]) for p in HG], -0.1660, -0.1790, b=0.0008)
    o = cut(o, runz(hg(0.0020), -0.10, -0.25)); o = cut(o, box(0.060, 0.030, 0.030, (0, 0.1054, -0.172)))
    if S.Q <= 0:
        o = add(o, ext([(-0.1665, 0.0366, 0.001), (-0.1785, 0.0366, 0.001), (-0.1785, 0.0300, 0.002), (-0.1665, 0.0300, 0.002)], 0.0190, b=0.0008)); o = cut(o, box(0.0016, 0.012, 0.03, (0, 0.0335, -0.172)))
        for sx in (-1, 1): o = cut(o, cyl(0.0030, 0.004, (sx * 0.0095, 0.0333, -0.1725), 'x'))
    return o
def clampbolts():
    o = []
    for sx in (-1, 1): o.append(hexhead(sx * 0.0078, 0.0333, -0.1725, 0.0026, 0.0026, sx))
    return join(*o)
def hexhead(x, y, z, r, t, sx, axis='x'):
    """a cap screw: a turned head with a six-sided socket in it"""
    o = lathe([(0, -t / 2), (r, -t / 2), (r, t / 2, 0.0003), (0, t / 2)], (0, 0, 0), 'x')
    if fine(): o = cut(o, lathe([(0, 0), (r * 0.56, 0), (r * 0.56, t), (0, t)], (0, 0, 0), 'x', n=6))
    return place(o, (x, y, z), (0, 0 if sx > 0 else math.pi, 0))
def barrel():
    return lathe([(0.0030, -0.1600), (0.0125, -0.1600), (0.0125, -0.1950, 0.002), (0.0094, -0.2000, 0.002), (0.0094, -0.3820), (0.0092, -0.4820), (0.0088, -0.4900, 0.0006), (0.0080, -0.4905), (0.0080, ZM - 0.004), (0.0030, ZM - 0.004)], (0, YB, 0), ring=True)
def gasblock():
    o = lathe([(0.0092, -0.3980), (0.0128, -0.3980, 0.0008), (0.0128, -0.3800, 0.0008), (0.0092, -0.3800)], (0, YB, 0), ring=True); o = add(o, box(0.0100, 0.0100, 0.0180, (0, 0.0838, -0.3890), b=0.0010), box(0.0110, 0.0070, 0.0180, (0, 0.0580, -0.3890), b=0.0010)); return o
def gastube(): return cyl(0.0024, 0.226, (0, 0.0853, -0.268), n=seg(24, 10, 5))
def washer(): return tube(0.0104, 0.0070, ZM, ZM + 0.0042, (0, YB, 0), ch=0.0008)
def hider():      # the cage on the end: five slots round the top and sides, flats for a spanner, its bell mouth
    o = lathe([(0.0034, ZM), (0.0096, ZM, 0.0006), (0.0110, ZM - 0.0035, 0.001), (0.0110, -0.5535, 0.001), (0.0098, -0.5570, 0.0006), (0.0082, -0.5570), (0.0072, -0.5480), (0.0072, ZM - 0.0140), (0.0034, ZM - 0.0160)], (0, YB, 0), ring=True)
    if S.Q <= 1:
        for k in (-2, -1, 0, 1, 2): a = k * 0.72; c = slotcut(0, 0, ZM - 0.0155, -0.5490, 0.0034, 0.0120); o = cut(o, place(place(c, (0.0105, 0, 0)), (0, YB, 0), (0, 0, math.pi / 2 - a)))
    if fine():
        for sx in (-1, 1): o = cut(o, box(0.004, 0.022, 0.0075, (sx * 0.0116, YB, ZM - 0.0085)))
    return o
def crown(): return lathe([(0.0016, -0.5130), (0.0078, -0.5130), (0.0078, -0.5060), (0.0016, -0.5060)], (0, YB, 0), ring=True)
def sockets():      # a turned steel cup each side for a sling to click into
    o = [lathe([(0.0042, 0), (0.0062, 0), (0.0062, 0.0022, 0.0005), (0.0050, 0.0025), (0.0042, 0.0018)], (sx * 0.0203, 0.0553, -0.4290), 'x', ring=True, rot=(0, 0 if sx > 0 else math.pi, 0)) for sx in (-1, 1)]; return join(*o)

# ---- the folded irons, front and back
def iron(z, L, front):
    o = ext([(z + L / 2, TOP - 0.0052, 0.001), (z - L / 2, TOP - 0.0052, 0.001), (z - L / 2, TOP + 0.0030, 0.0015), (z + L / 2, TOP + 0.0030, 0.0015)], 0.0248, b=0.0011); o = cut(o, runz([(-0.0108, TOP - 0.009), (0.0108, TOP - 0.009), (0.0108, TOP - 0.0032), (0.0084, TOP - 0.0002), (-0.0084, TOP - 0.0002), (-0.0108, TOP - 0.0032)], z + 0.05, z - 0.05))
    s = 1 if front else -1; zh = z - s * L * 0.30
    for sx in (-1, 1): o = add(o, ext([(zh + 0.0052, TOP + 0.0022), (zh - 0.0052, TOP + 0.0022), (zh - 0.0044, TOP + 0.0088, 0.0040), (zh + 0.0044, TOP + 0.0088, 0.0040)], 0.0034, sx * 0.0082, b=0.0006))
    return o
def ironleaf(z, L, front):
    s = 1 if front else -1; zh = z - s * L * 0.30; ze = z + s * (L * 0.62)
    o = plan([(-0.0060, zh - s * 0.0038, 0.001), (0.0060, zh - s * 0.0038, 0.001), (0.0060, ze - s * 0.006, 0.002), (0.0036, ze, 0.002), (-0.0036, ze, 0.002), (-0.0060, ze - s * 0.006, 0.002)], TOP + 0.0036, TOP + 0.0086, b=0.0008)
    if fine():
        if front: o = cut(o, plan([(-0.0030, zh + s * 0.0045, 0.0012), (0.0030, zh + s * 0.0045, 0.0012), (0.0030, ze - s * 0.0045, 0.0012), (-0.0030, ze - s * 0.0045, 0.0012)], TOP + 0.0060, TOP + 0.02)); o = add(o, cyl(0.0011, 0.0085, (0, TOP + 0.0068, zh + s * 0.0090)))
        else: o = cut(o, lathe([(0, -0.02), (0.0028, -0.02), (0.0028, 0.02), (0, 0.02)], (0, TOP, ze - s * 0.0062), 'y')); o = cut(o, box(0.0070, 0.002, 0.0045, (0, TOP + 0.0090, zh + s * 0.0095)))
    return o
def ironpins(z, L, front, clampx):
    s = 1 if front else -1; zh = z - s * L * 0.30; o = [cyl(0.0016, 0.0206, (0, TOP + 0.0060, zh), 'x')]
    o.append(hexhead(clampx * 0.0130, TOP - 0.0020, z, 0.0030, 0.0022, clampx)); return join(*o)
F_IRON, R_IRON = (-0.4190, 0.0340, True), (0.0620, 0.0320, False)

# ---- the red dot: a tube, its mount, turrets, a dimmer, two bits of coated glass
SY, SZ, SR = 0.138, -0.03, 0.0158
def dottube():
    z0, z1 = SZ + 0.032, SZ - 0.032
    o = lathe([(0.0126, z1), (0.0158, z1, 0.0005), (0.0158, z1 + 0.0035), (0.0150, z1 + 0.0042), (0.0150, z1 + 0.0062), (0.0158, z1 + 0.0070), (0.0158, z0 - 0.0060), (0.0150, z0 - 0.0052), (0.0150, z0 - 0.0036), (0.0156, z0 - 0.0028), (0.0156, z0, 0.0005), (0.0126, z0)], (0, SY, 0), ring=True)
    if S.Q == 2: return o
    b = box(0.0300, 0.0300, 0.0290, (0, SY, SZ + 0.002), b=0.0055); b = cut(b, lathe([(0, -0.05), (0.0148, -0.05), (0.0148, 0.05), (0, 0.05)], (0, SY, SZ)))
    o = add(o, b, lathe([(0, 0.010), (0.0088, 0.010), (0.0088, 0.0178, 0.0008), (0, 0.0178)], (0, SY, SZ + 0.002), 'y'), lathe([(0, 0.010), (0.0088, 0.010), (0.0088, 0.0178, 0.0008), (0, 0.0178)], (0, SY, SZ + 0.002), 'x')) if True else o
    o = cut(o, lathe([(0, -0.05), (0.0126, -0.05), (0.0126, 0.05), (0, 0.05)], (0, SY, SZ)))
    if fine():
        o = cut(o, *[box(0.0026, 0.0008, 0.0018, (sx * 0.0156, SY - 0.006, z0 - 0.0014)) for sx in (-1, 1)])
    return o
def knurled(r, t, n, d=0.0006):
    """a cap to turn: a grooved rim, a coin slot across it"""
    o = lathe([(0, 0), (r, 0), (r, t - 0.0008), (r - 0.0009, t), (r - 0.0016, t), (r - 0.0020, t - 0.0005), (0, t - 0.0005)])
    if fine():
        for i in range(n): a = i / n * math.tau; o = cut(o, box(d * 1.6, d * 1.6, t, (math.cos(a) * (r + d * 0.25), math.sin(a) * (r + d * 0.25), t / 2 + 0.0008), rot=(0, 0, a + 0.785)))
        o = cut(o, box(r * 1.15, 0.0014, 0.0016, (0, 0, t - 0.0006)))
    return o
def turret_top(): return place(knurled(0.0078, 0.0052, 24), (0, SY + 0.0176, SZ + 0.002), (-math.pi / 2, 0, 0))
def turret_side(): return place(knurled(0.0078, 0.0052, 24), (0.0176, SY, SZ + 0.002), (0, math.pi / 2, 0))
def dimmer(): return place(knurled(0.0092, 0.0068, 30, 0.0008), (-0.0148, SY + 0.0016, SZ + 0.002), (0, -math.pi / 2, 0))
def glass_front(): return lathe([(0, 0.0), (0.0128, 0.0012), (0.0128, 0.003), (0, 0.003)], (0, SY, SZ - 0.0265))
def glass_back(): return lathe([(0, 0.0), (0.0128, 0.0), (0.0128, 0.0016), (0, 0.0024)], (0, SY, SZ + 0.0245))
def mount():
    o = runz([(-0.0132, TOP - 0.0052, 0.001), (0.0132, TOP - 0.0052, 0.001), (0.0132, TOP + 0.0062, 0.002), (0.0080, TOP + 0.0105, 0.004), (0.0070, SY - 0.0175, 0.003), (0.0105, SY - 0.0105), (-0.0105, SY - 0.0105), (-0.0070, SY - 0.0175, 0.003), (-0.0080, TOP + 0.0105, 0.004), (-0.0132, TOP + 0.0062, 0.002)], SZ + 0.0215, SZ - 0.0195, b=0.0009)
    o = cut(o, runz([(-0.0108, TOP - 0.009), (0.0108, TOP - 0.009), (0.0108, TOP - 0.0032), (0.0084, TOP - 0.0002), (-0.0084, TOP - 0.0002), (-0.0108, TOP - 0.0032)], SZ + 0.05, SZ - 0.05), lathe([(0, -0.05), (0.0154, -0.05), (0.0154, 0.05), (0, 0.05)], (0, SY, SZ)))
    if S.Q <= 1: o = cut(o, ext([(SZ + 0.0130, TOP + 0.0120, 0.002), (SZ - 0.0110, TOP + 0.0120, 0.002), (SZ - 0.0080, SY - 0.0195, 0.002), (SZ + 0.0100, SY - 0.0195, 0.002)], 0.05))
    return o
def mountlever():
    o = lathe([(0, 0), (0.0052, 0), (0.0052, 0.0036, 0.0006), (0, 0.0036)], (-0.0130, TOP + 0.0006, SZ + 0.010), 'x', rot=(0, math.pi, 0))
    return add(o, hull([(-0.0135, TOP + 0.0036, SZ + 0.011), (-0.0135, TOP - 0.0022, SZ + 0.011), (-0.0166, TOP + 0.0030, SZ + 0.011), (-0.0166, TOP - 0.0018, SZ + 0.011), (-0.0140, TOP + 0.0032, SZ - 0.0175), (-0.0140, TOP - 0.0010, SZ - 0.0175), (-0.0172, TOP + 0.0026, SZ - 0.0180), (-0.0172, TOP - 0.0006, SZ - 0.0180)], b=0.0008))
def mountbolts(): return join(hexhead(0.0140, TOP + 0.0006, SZ + 0.0110, 0.0036, 0.0028, 1), hexhead(0.0140, TOP + 0.0006, SZ - 0.0090, 0.0036, 0.0028, 1))

# ---- what's pulled back to load it: the shaft, the T, its latch
def charging():
    o = runz([(-0.0062, 0.0852, 0.0008), (0.0062, 0.0852, 0.0008), (0.0062, 0.0908, 0.0008), (-0.0062, 0.0908, 0.0008)], 0.0870, -0.0600)
    o = add(o, plan([(-0.0125, 0.0872, 0.001), (0.0125, 0.0872, 0.001), (0.0205, 0.0885, 0.003), (0.0215, 0.0955, 0.003), (0.0120, 0.0985, 0.004), (-0.0120, 0.0985, 0.004), (-0.0150, 0.0955, 0.002), (-0.0150, 0.0885, 0.002)], 0.0842, 0.0930, b=0.0011))
    if fine():
        for i in range(4): o = cut(o, box(0.0012, 0.02, 0.003, (0.0125 + i * 0.0023, 0.0886, 0.0884)))
    return o
def latch():
    o = plan([(-0.0135, 0.0852, 0.001), (-0.0135, 0.0950, 0.002), (-0.0215, 0.0972, 0.003), (-0.0236, 0.0940, 0.002), (-0.0228, 0.0866, 0.002), (-0.0180, 0.0838, 0.001)], 0.0848, 0.0926, b=0.0010)
    if fine():
        for i in range(4): o = cut(o, box(0.003, 0.02, 0.0009, (-0.0236, 0.0886, 0.0875 + i * 0.0021)))
    return o

# ---- the stock: its tube, the nut and plate that hold it, the sliding stock, its lever, a rubber pad
def stocktube():
    o = lathe([(0, 0.0900), (0.0146, 0.0900), (0.0146, 0.2660, 0.0015), (0, 0.2660)], (0, YB, 0)); o = add(o, runz([(-0.0046, 0.0520, 0.0008), (0.0046, 0.0520, 0.0008), (0.0046, 0.0600), (-0.0046, 0.0600)], 0.1010, 0.2640, b=0.0006))
    if fine():
        for i in range(4): o = cut(o, cyl(0.0028, 0.006, (0, 0.0520, 0.1180 + i * 0.0190), 'y'))
    return o
def nut():
    o = lathe([(0.0140, 0.0908), (0.0186, 0.0908, 0.0006), (0.0186, 0.1000, 0.0006), (0.0140, 0.1000)], (0, YB, 0), ring=True)
    if fine():
        for i in range(8): a = i / 8 * math.tau + 0.2; o = cut(o, box(0.0044, 0.0060, 0.0046, (math.cos(a) * 0.0190, YB + math.sin(a) * 0.0190, 0.0985), rot=(0, 0, a)))
        for i in range(4): a = i / 4 * math.tau + 0.6; o = cut(o, box(0.0040, 0.0036, 0.0030, (math.cos(a) * 0.0190, YB + math.sin(a) * 0.0190, 0.0918), rot=(0, 0, a)))
    return o
def endplate():
    o = lathe([(0.0140, 0.0880), (0.0182, 0.0880, 0.0005), (0.0182, 0.0906, 0.0005), (0.0140, 0.0906)], (0, YB, 0), ring=True); o = add(o, runz([(-0.0110, 0.0480, 0.003), (0.0110, 0.0480, 0.003), (0.0130, 0.0580), (-0.0130, 0.0580)], 0.0880, 0.0906, b=0.0004))
    return add(o, lathe([(0.0044, 0), (0.0080, 0, 0.0006), (0.0080, 0.0046, 0.0008), (0.0044, 0.0046)], (-0.0160, 0.0555, 0.0936), 'x', ring=True, rot=(0, math.pi, 0)), box(0.0060, 0.0100, 0.0040, (-0.0140, 0.0560, 0.0892), b=0.0006))
LOOP = (-0.0222, 0.0555, 0.0936)
def loop():      # a wire loop hanging from a click-in stud: it swings
    x, y, z = LOOP; o = lathe([(0, 0), (0.0042, 0), (0.0042, 0.0062), (0.0058, 0.0066, 0.0004), (0.0058, 0.0086, 0.0006), (0, 0.0090)], (-0.0160, y, z), 'x', rot=(0, math.pi, 0))
    P = [(x, y, z - 0.0052), (x, y - 0.0050, z - 0.0100), (x, y - 0.0120, z - 0.0150), (x, y - 0.0170, z - 0.0150), (x, y - 0.0190, z - 0.0120), (x, y - 0.0190, z + 0.0120), (x, y - 0.0170, z + 0.0150), (x, y - 0.0120, z + 0.0150), (x, y - 0.0050, z + 0.0100), (x, y, z + 0.0052)]
    return join(o, sweep(smoothpath(P, seg(8, 3, 1)), 0.0013, n=seg(16, 7, 4), up=(1, 0, 0)))
def stock():
    zb = 0.2870
    body = ext([(0.1620, 0.0935, 0.006), (0.2050, 0.0945, 0.01), (0.2560, 0.0990, 0.02), (zb, 0.1085, 0.004), (zb, -0.0330, 0.004), (0.2660, -0.0300, 0.010), (0.2120, 0.0340, 0.014), (0.1660, 0.0445, 0.008)], 0.0330, b=0.0060, bs=seg(7, 4, 2, 1))
    if S.Q == 2: return body
    for sx in (-1, 1): body = add(body, hull([(sx * 0.0100, y, z) for y, z in ((0.0900, 0.1760), (0.0520, 0.1760), (0.0930, zb - 0.0012), (0.0480, zb - 0.0012))] + [(sx * 0.0212, y, z) for y, z in ((0.0810, 0.1880), (0.0600, 0.1880), (0.0850, zb - 0.0016), (0.0560, zb - 0.0016))], b=0.0026))
    body = cut(body, lathe([(0, 0.10), (0.0150, 0.10), (0.0150, 0.270), (0, 0.270)], (0, YB, 0)), box(0.0102, 0.0140, 0.12, (0, 0.0560, 0.205)))
    body = cut(body, ext([(0.2200, 0.0420, 0.006), (0.2720, 0.0420, 0.006), (0.2720, -0.0120, 0.006), (0.2660, -0.0150, 0.006)], 0.06))
    if fine():
        for sx in (-1, 1):
            for i in range(3): body = cut(body, slotcut(sx * 0.0222, 0.0620 + i * 0.0085, 0.1990, 0.2780, 0.0036, 0.0034))
            body = cut(body, ext([(0.2765, 0.0400, 0.002), (0.2835, 0.0400, 0.002), (0.2835, -0.0260, 0.002), (0.2765, -0.0220, 0.002)], 0.0030, sx * 0.0168))
        body = cut(body, slotcut(0, 0.0330, 0.0300, 0.0300, 0.001, 0.001) if False else box(0.06, 0.0050, 0.0200, (0, 0.0985, 0.2700), rot=(-0.24, 0, 0), b=0.0020))
    return body
def stocklever():
    o = ext([(0.1560, 0.0470, 0.002), (0.1590, 0.0405, 0.003), (0.1900, 0.0345, 0.004), (0.2030, 0.0370, 0.002), (0.2030, 0.0410), (0.1680, 0.0480)], 0.0175, b=0.0018)
    if fine():
        for i in range(5): o = cut(o, box(0.03, 0.0016, 0.0016, (0, 0.0402 - i * 0.0011, 0.1610 + i * 0.0052), rot=(0.6, 0, 0)))
    return o
def leverpin(): return cyl(0.0022, 0.0345, (0, 0.0455, 0.1900), 'x')
def pad():
    o = ext([(0.2860, 0.1095, 0.002), (0.2960, 0.1115, 0.005), (0.2996, 0.0900, 0.05), (0.2980, 0.0300, 0.05), (0.3000, -0.0250, 0.02), (0.2960, -0.0350, 0.005), (0.2860, -0.0340, 0.002)], 0.0370, b=0.0042, bs=seg(6, 3, 1, 1))
    if fine():
        for i in range(17): o = cut(o, box(0.06, 0.0022, 0.0030, (0, -0.0250 + i * 0.0077, 0.3000), b=0))
    return o

# ---- the magazine: a curved box, ribs, a foot, and the rounds you can see in the top of it
CURVE = [(-0.0892, 0.0500), (-0.0890, 0.0000), (-0.0925, -0.0400), (-0.1005, -0.0800), (-0.1125, -0.1150), (-0.1235, -0.1385)], [(-0.1880, -0.1235), (-0.1795, -0.1000), (-0.1690, -0.0680), (-0.1590, -0.0340), (-0.1540, 0.0000), (-0.1540, 0.0500)]
def curve(side, u):
    """a place on the magazine's back (0) or front (1) edge, u from the top down"""
    P = CURVE[0] if side == 0 else CURVE[1][::-1]; P = [Vector((0, y, z)) for z, y in P]; t = u * (len(P) - 1); i = min(int(t), len(P) - 2); t -= i; a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
    return 0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
def strip(u0, u1, a, b, w, x, bv=0, k=None):
    """a strip of the magazine's side: u0 to u1 down it, a to b across it (0 its back edge, 1 its front)"""
    k = k or seg(30, 12, 6, 3); L = [curve(0, u0 + (u1 - u0) * i / k).lerp(curve(1, u0 + (u1 - u0) * i / k), a) for i in range(k + 1)]; R = [curve(0, u0 + (u1 - u0) * i / k).lerp(curve(1, u0 + (u1 - u0) * i / k), b) for i in range(k + 1)]
    return ext([(p.z, p.y) for p in L] + [(p.z, p.y) for p in R[::-1]], w, x, b=bv)
def mag():
    o = strip(0, 1, 0, 1, 0.0226, 0, 0.0026)
    if S.Q == 2: return o
    o = cut(o, strip(-0.0, 0.10, 0.045, 0.955, 0.0190, 0)) if S.Q > 0 else cut(o, ext([(-0.0915, 0.0600), (-0.0915, 0.0380), (-0.1515, 0.0380), (-0.1515, 0.0600)], 0.0192)); o = cut(o, hull([(x, y, z) for x in (-0.02, 0.02) for y, z in ((0.0530, -0.1100), (0.0530, -0.1600), (0.0435, -0.1600), (0.0480, -0.1150))]))
    if fine():
        for sx in (-1, 1):
            o = add(o, strip(0.34, 0.96, 0.05, 0.95, 0.0012, sx * 0.0115, 0.0004))      # (a thicker lower half, and its grooves)
            for i in range(6): u = 0.43 + i * 0.088; o = cut(o, strip(u, u + 0.036, 0.16, 0.84, 0.0030, sx * 0.0124, 0.0005 if S.Q < 0 else 0, k=2))
            o = cut(o, strip(0.06, 0.94, 0.085, 0.115, 0.0014, sx * 0.0122)); o = cut(o, strip(0.06, 0.94, 0.885, 0.915, 0.0014, sx * 0.0122))
        o = cut(o, ext([(-0.0885, 0.0440, 0.0005), (-0.0960, 0.0440, 0.0005), (-0.0960, 0.0340, 0.0005), (-0.0885, 0.0340, 0.0005)], 0.0036, -0.0118))
    return o
def magfoot():
    a, b = curve(0, 1), curve(1, 1); d = (b - a).normalized(); n = Vector((0, d.z, -d.y)) * -1; n = n if n.y < 0 else -n; A = a - d * 0.0045; B = b + d * 0.0060
    P = [A - n * 0.0055, A + n * 0.0050, A + n * 0.0078 + d * 0.006, B + n * 0.0078 - d * 0.006, B + n * 0.0040, B - n * 0.0055]; o = ext([(p.z, p.y, 0.002) for p in P], 0.0278, b=0.0020)
    if fine():
        for i in range(6): c = a.lerp(b, 0.18 + i * 0.128) + n * 0.0080; o = cut(o, box(0.0200, 0.0016, 0.0042, (0, c.y, c.z), rot=(math.atan2(-d.y, d.z) + math.pi, 0, 0)))
    return o
def rnd(x, y, z, k=1):
    brass = lathe([(0, 0), (0.0048, 0, 0.0002), (0.0048, -0.0008), (0.0042, -0.0012), (0.0042, -0.0022), (0.0048, -0.0032), (0.0047, -0.0355, 0.002), (0.0032, -0.0385, 0.001), (0.0032, -0.0440), (0, -0.0440)], (x, y, z)); return brass
def brass(): return join(rnd(0.0040, 0.0468, -0.0935), rnd(-0.0042, 0.0400, -0.0935))
def heads(): return join(*[lathe([(0, 0.002), (0.0028, 0.002), (0.0028, -0.0040), (0.0024, -0.0090), (0.0013, -0.0140), (0.0004, -0.0160), (0, -0.0162)], (x, y, -0.1365), n=seg(32, 14, 7)) for x, y in ((0.0040, 0.0468), (-0.0042, 0.0400))])
def follower(): return box(0.0186, 0.0060, 0.0580, (0, 0.0350, -0.1215), b=0.001)

# what the pieces are: name, how it's made, what of (paint.py), what it moves with, the worst quality it's still there at (0 only your own, 1 near, 2 far)
PIECES = [
    ('upper', upper, 'anod', 'body', 2), ('rail_upper', rail_upper, 'anod', 'body', 2), ('assist', assist, 'phos', 'assist', 1), ('chamber', chamber, 'bare', 'body', 1),
    ('cover', cover, 'anod', 'cover', 1), ('coverrod', coverrod, 'bright', 'body', 0), ('bolt', bolt, 'bolt', 'bolt', 1),
    ('lower', lower, 'anod2', 'body', 2), ('guard', guard, 'anod2', 'body', 2), ('guardpin', guardpin, 'bright', 'body', 0), ('pins', pins, 'phos', 'body', 1), ('pins2', pins2, 'bright', 'body', 0),
    ('trigger', trigger, 'bolt', 'trigger', 2), ('selector', selector, 'phos', 'selector', 1), ('magbutton', magbutton, 'phos', 'magbutton', 1), ('magcatch', magcatch, 'phos', 'magbutton', 0), ('boltcatch', boltcatch, 'phos', 'boltcatch', 1),
    ('grip', grip, 'poly', 'body', 2), ('gripcap', gripcap, 'poly2', 'body', 0),
    ('handguard', handguard, 'anod', 'body', 2), ('rail_guard', rail_guard, 'anod', 'body', 2), ('clamp', clamp, 'anod2', 'body', 1), ('clampbolts', clampbolts, 'bright', 'body', 0), ('sockets', sockets, 'phos', 'body', 0),
    ('barrel', barrel, 'park', 'body', 2), ('gasblock', gasblock, 'phos', 'body', 1), ('gastube', gastube, 'bright', 'body', 0), ('washer', washer, 'bright', 'body', 1), ('hider', hider, 'phos', 'body', 2), ('crown', crown, 'bare', 'body', 0),
    ('iron_f', lambda: iron(*F_IRON), 'anod2', 'body', 2), ('leaf_f', lambda: ironleaf(*F_IRON), 'phos', 'body', 1), ('ipin_f', lambda: ironpins(*F_IRON, 1), 'bright', 'body', 0),
    ('iron_r', lambda: iron(*R_IRON), 'anod2', 'body', 2), ('leaf_r', lambda: ironleaf(*R_IRON), 'phos', 'body', 1), ('ipin_r', lambda: ironpins(*R_IRON, 1), 'bright', 'body', 0),
    ('dottube', dottube, 'optic', 'body', 2), ('mount', mount, 'optic', 'body', 2), ('turret_top', turret_top, 'optic', 'turret_top', 1), ('turret_side', turret_side, 'optic', 'turret_side', 1), ('dimmer', dimmer, 'optic', 'dimmer', 1),
    ('glass_front', glass_front, 'glassF', 'body', 2), ('glass_back', glass_back, 'glassB', 'body', 2), ('mountlever', mountlever, 'phos', 'body', 1), ('mountbolts', mountbolts, 'bright', 'body', 0),
    ('charging', charging, 'anod2', 'act', 2), ('latch', latch, 'phos', 'latch', 1),
    ('stocktube', stocktube, 'anod2', 'body', 2), ('nut', nut, 'phos', 'body', 1), ('endplate', endplate, 'phos', 'body', 1), ('loop', loop, 'bright', 'loop', 1),
    ('stock', stock, 'poly', 'stock', 2), ('stocklever', stocklever, 'poly2', 'stocklever', 1), ('leverpin', leverpin, 'bright', 'stock', 0), ('pad', pad, 'rubber', 'stock', 2),
    ('mag', mag, 'polyM', 'mag', 2), ('magfoot', magfoot, 'polyM', 'mag', 2), ('brass', brass, 'brass', 'mag', 1), ('heads', heads, 'copper', 'mag', 1), ('follower', follower, 'poly2', 'mag', 0),
]

# WHAT MOVES: each bone's own point, and where else it can be as far as what's hidden goes (slides along the gun, metres).
# alone: it's seen out on its own, so it's darkened in its corners by nothing but itself. apart: what's behind it is seen when it's moved
BONES = {
    'body': {}, 'mag': {'alone': True, 'apart': True}, 'act': {'apart': True, 'z': [0, 0.03, 0.06]}, 'latch': {'at': (-0.0160, 0.0885, 0.0860), 'apart': True, 'z': [0, 0.03, 0.06]},
    'bolt': {'apart': True, 'z': [0, 0.03, 0.058]}, 'cover': {'at': (HX, HY, -0.0843), 'apart': True, 'alone': True}, 'assist': {'at': (0.0176, 0.0765, 0.0489)},
    'trigger': {'at': (0, TRG[0], TRG[1])}, 'selector': {'at': (0, SEL[0], SEL[1]), 'apart': True}, 'magbutton': {'at': (0.0152, 0.0395, -0.0790)}, 'boltcatch': {'at': (-0.0146, 0.0390, -0.0755)},
    'turret_top': {'at': (0, SY + 0.0176, SZ + 0.002)}, 'turret_side': {'at': (0.0176, SY, SZ + 0.002)}, 'dimmer': {'at': (-0.0148, SY + 0.0016, SZ + 0.002)},
    'loop': {'at': LOOP, 'apart': True}, 'stock': {}, 'stocklever': {'at': (0, 0.0455, 0.1900)},
}
