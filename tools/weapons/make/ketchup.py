# THE 9MM PISTOL, piece by piece (shape.py has the tools, ketchup_look.py what it's made of and how it's worn).
# A made-up sidearm: its own lines, our own maker. The grip, the trigger and the sights are where the game's always had them.
# The MACHINE PISTOL (brown.py) is the same one with more on it: V says what
from shape import *
import shape as S
V = dict(comp=False, mag=0.0, vgrip=False, selector=False)
YB, TR = 0.056, math.tan(0.255)          # the bore's height, the grip's rake
ZB, ZN = 0.0475, -0.143                  # the slide's back and nose
PORT = (-0.0310, 0.0022, 0.0603)
SEC = [(-0.0112, 0.0405, 0.0008), (0.0112, 0.0405, 0.0008), (0.01225, 0.0425, 0.0008), (0.01225, 0.0632, 0.0022), (0.0094, 0.0706, 0.0014), (0.0070, 0.0716, 0.0010), (-0.0070, 0.0716, 0.0010), (-0.0094, 0.0706, 0.0014), (-0.01225, 0.0632, 0.0022), (-0.01225, 0.0425, 0.0008)]

def slide():
    o = runz(SEC, ZB, ZN, b=0.0007 if S.Q < 2 else 0)
    if S.Q == 2: return o
    # its nose drawn in at the sides and the top, so it goes back in a holster
    for sx in (-1, 1): o = cut(o, hull([(sx * 0.0135, y, z) for y in (0.036, 0.078) for z in (-0.1200, -0.150)] + [(sx * 0.0104, y, -0.150) for y in (0.036, 0.078)] + [(sx * 0.0123, y, -0.1215) for y in (0.036, 0.078)]))
    o = cut(o, hull([(x, 0.0800, z) for x in (-0.02, 0.02) for z in (-0.134, -0.150)] + [(x, 0.0685, -0.150) for x in (-0.02, 0.02)] + [(x, 0.0718, -0.1345) for x in (-0.02, 0.02)]))
    # the port: open at the top and the right; what's inside hollowed out from below; the holes at the front for the barrel and the spring's rod
    a, b, y = PORT; o = cut(o, box(0.0230, 0.0240, b - a, (0.0042, y + 0.0120, (a + b) / 2), b=0.0008, bs=seg(3, 2, 1)))
    o = cut(o, box(0.0150, 0.0240, 0.1560, (0, 0.0482, -0.0560), b=0.0006, bs=1)); o = cut(o, cyl(0.00735, 0.06, (0, YB, -0.130))); o = cut(o, cyl(0.0040, 0.06, (0, 0.0452, -0.130)))
    o = cut(o, box(0.0078, 0.0270, 0.0120, (0, 0.0515, 0.0450), b=0.0008, bs=1))      # (where the hammer comes through)
    o = cut(o, ext([(0.0050, 0.0610), (0.0210, 0.0610, 0.0006), (0.0210, 0.0658, 0.0006), (0.0050, 0.0658)], 0.0030, 0.0128))      # (the extractor's bed)
    if S.Q == 1:
        for sx in (-1, 1): o = cut(o, ext([(0.0240, 0.0435), (0.0420, 0.0435), (0.0420, 0.0640), (0.0240, 0.0640)], 0.0011, sx * 0.0125))
        return o
    # the grooves to pull it by: leaning, deep at the back, a few at the front; a long flat milled down each side between
    for sx in (-1, 1):
        for i in range(9): z = 0.0170 + i * 0.0033; o = cut(o, hull([(sx * xx, yy, z + s * w + (yy - 0.0405) * 0.10) for yy in (0.0395, 0.0668) for xx, w in ((0.01135, 0.00035), (0.0132, 0.00120)) for s in (-1, 1)]))
        for i in range(6): z = -0.1160 + i * 0.0033; o = cut(o, hull([(sx * xx, yy, z + s * w + (yy - 0.0405) * 0.10) for yy in (0.0395, 0.0600) for xx, w in ((0.01155, 0.00035), (0.0132, 0.00110)) for s in (-1, 1)]))
    # along the top, a strip cut in fine lines so it doesn't shine in your eye; the sights' dovetails
    for i in range(7): x = (i - 3) * 0.00125; o = cut(o, hull([(x + s * 0.00048, 0.0722, z) for s in (-1, 1) for z in (-0.1230, -0.0350)] + [(x, 0.0712, z) for z in (-0.1230, -0.0350)]))
    for z in (0.0395, -0.1290): o = cut(o, runz([(-0.014, 0.0702), (0.014, 0.0702), (0.014, 0.0725), (-0.014, 0.0725)], z + 0.0032, z - 0.0032))
    for sx in (-1, 1): o = cut(o, ext([(-0.0920, 0.0470, 0.0012), (0.0125, 0.0470, 0.0012), (0.0110, 0.0592, 0.0012), (-0.0935, 0.0592, 0.0012)], 0.0009, sx * 0.0124))
    return o
def extractor():
    o = ext([(-0.0005, 0.0616, 0.0003), (0.0200, 0.0616, 0.0008), (0.0200, 0.0652, 0.0008), (0.0040, 0.0652, 0.0005), (-0.0005, 0.0668, 0.0004)], 0.0016, 0.01195, b=0.0003)
    return cut(o, cyl(0.0009, 0.004, (0.0128, 0.0634, 0.0125), 'x')) if fine() else o
def rearsight():
    o = runz([(-0.0100, 0.0702), (0.0100, 0.0702), (0.0094, 0.0726, 0.0006), (0.0086, 0.0788, 0.0008), (-0.0086, 0.0788, 0.0008), (-0.0094, 0.0726, 0.0006)], 0.0436, 0.0362, b=0.0004 if S.Q < 2 else 0)
    o = cut(o, box(0.0034, 0.0042, 0.02, (0, 0.0786, 0.04), b=0)); o = cut(o, hull([(x, y, z) for x in (-0.02, 0.02) for y, z in ((0.0745, 0.0355), (0.0800, 0.0355), (0.0800, 0.0392))]))
    if fine():
        for sx in (-1, 1): o = cut(o, cyl(0.0014, 0.0020, (sx * 0.0052, 0.0763, 0.0440)))
    return o
def frontsight():
    o = ext([(-0.1250, 0.0702), (-0.1250, 0.0745, 0.0003), (-0.1262, 0.0778, 0.0004), (-0.1290, 0.0778, 0.0006), (-0.1335, 0.0728, 0.001), (-0.1335, 0.0702)], 0.0034, b=0.0003 if S.Q < 2 else 0)
    return cut(o, cyl(0.0011, 0.0020, (0, 0.0762, -0.1254))) if fine() else o
def dots(): return join(*[lathe([(0, 0), (r, 0), (r, -0.0006), (0, -0.0006)], at, n=seg(28, 12, 6)) for at, r in (((-0.0052, 0.0763, 0.0434), 0.00138), ((0.0052, 0.0763, 0.0434), 0.00138), ((0, 0.0762, -0.12545), 0.00108))])
def backplate():
    o = box(0.0190, 0.0240, 0.0016, (0, 0.0560, 0.0476), b=0.0005, bs=seg(3, 2, 1)); o = cut(o, box(0.0078, 0.0270, 0.0120, (0, 0.0515, 0.0450), b=0))
    return cut(o, cyl(0.0019, 0.0030, (0, 0.0672, 0.0480))) if fine() else o
def striker(): return lathe([(0, 0.0481), (0.0011, 0.0481, 0.0004), (0.0016, 0.0476), (0.0016, 0.0460), (0, 0.0460)], (0, 0.0672, 0))

HAM = (0.0440, 0.0420)
def hammer():
    y, z = HAM; o = ext([(z - 0.0038, y - 0.003, 0.002), (z + 0.0036, y - 0.003, 0.002), (z + 0.0040, y + 0.0070, 0.003), (z + 0.0062, y + 0.0128, 0.003), (z + 0.0100, y + 0.0170, 0.0012), (z + 0.0078, y + 0.0196, 0.0012), (z + 0.0014, y + 0.0190, 0.003), (z - 0.0016, y + 0.0150, 0.001), (z - 0.0022, y + 0.0060, 0.003)], 0.0066, b=0.0005)
    if not fine(): return o
    for i in range(5): t = i / 4; o = cut(o, box(0.01, 0.0007, 0.0007, (0, y + 0.0198 - t * 0.0022, z + 0.0032 + t * 0.0062), rot=(0.7, 0, 0)))
    return cut(o, cyl(0.0017, 0.02, (0, y + 0.0105, z + 0.0016), 'x'))

def barrel():
    o = lathe([(0.00455, -0.1438, 0.0008), (0.0062, -0.1446, 0.0009), (0.0070, -0.1430, 0.0006), (0.0070, -0.1330, 0.001), (0.0066, -0.1315), (0.0066, -0.0315), (0.00455, -0.0315)], (0, YB, 0), ring=True) if S.Q <= 1 else lathe([(0, -0.1445), (0.0068, -0.1445), (0.0068, -0.0315), (0, -0.0315)], (0, YB, 0))
    h = runz([(-0.0073, 0.0480, 0.001), (0.0073, 0.0480, 0.001), (0.0073, 0.0650, 0.0010), (0.0056, 0.0700, 0.0026), (-0.0056, 0.0700, 0.0026), (-0.0073, 0.0650, 0.0010)], 0.0016, -0.0320, b=0.0005); o = join(o, h)
    return o
def chamber():      # the back of the barrel: a round seen in its notch
    return lathe([(0.0049, 0.0018), (0.0064, 0.0018, 0.0004), (0.0064, 0.0006), (0.0049, 0.0006)], (0, YB, 0), ring=True)
def rod(): return join(lathe([(0, -0.1436), (0.0026, -0.1436, 0.0005), (0.0035, -0.1428), (0.0035, -0.1405), (0.0021, -0.1400), (0.0021, -0.0300), (0, -0.0300)], (0, 0.0452, 0)))
def spring():
    if S.Q > 0: return lathe([(0.0021, -0.139), (0.0034, -0.139), (0.0034, -0.045), (0.0021, -0.045)], (0, 0.0452, 0), ring=True)
    n = 26; k = 12 if S.Q == 0 else 24; return sweep([(math.cos(i / k * 2 * math.pi) * 0.0031, 0.0452 + math.sin(i / k * 2 * math.pi) * 0.0031, -0.1395 + i / (n * k) * 0.095) for i in range(n * k + 1)], 0.00052, n=5 if S.Q == 0 else 8)

# ---- the frame: one moulding; rails and dust cover, the guard with its hole, the grip and its tail
#       up       front    back    half-width  squareness: the grip, top to bottom, slim where it meets the slide, full in the palm
GRIP = [(0.0345, -0.0190, 0.0490, 0.0110, 7.0), (0.0300, -0.0200, 0.0520, 0.0112, 7.0), (0.0255, -0.0207, 0.0500, 0.0113, 6.5), (0.0190, -0.0212, 0.0408, 0.0118, 5.6), (0.0110, -0.0214, 0.0330, 0.0128, 4.4), (0.0020, -0.0213, 0.0284, 0.0138, 3.5), (-0.0080, -0.0204, 0.0268, 0.0146, 2.9), (-0.0210, -0.0176, 0.0288, 0.0150, 2.9), (-0.0330, -0.0148, 0.0330, 0.0150, 2.9), (-0.0450, -0.0106, 0.0376, 0.0147, 3.0), (-0.0570, -0.0062, 0.0412, 0.0145, 3.2), (-0.0660, -0.0042, 0.0432, 0.0145, 3.3), (-0.0720, -0.0036, 0.0440, 0.0145, 3.3)]
def gripform(grow=0.0):
    G = GRIP
    if S.Q == 2: G = [G[i] for i in (0, 2, 3, 6, 9, 12)]
    elif S.Q == 1: G = [G[i] for i in (0, 1, 2, 3, 4, 6, 8, 10, 12)]
    else:
        up = []
        for i in range(len(G) - 1):
            a, b, c, d = G[max(0, i - 1)], G[i], G[i + 1], G[min(len(G) - 1, i + 2)]; k = seg(6, 3)
            for j in range(k): t = j / k; up.append(tuple(0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3) for q in range(5)))
        G = up + [G[-1]]
    o = loft([[(x, y, z) for x, z in superell(0, (f + b) / 2, hw + grow, (b - f) / 2 + grow, e, seg(72, 40, 16, 8))] for y, f, b, hw, e in G])
    return cut(o, hull([(x, y, z) for x in (-0.03, 0.03) for y, z in ((-0.0622, -0.02), (-0.0686, 0.06), (-0.09, -0.02), (-0.09, 0.06))]))      # (its foot, a little lower at the back)
def ball(r, at): return lathe([(0, -r)] + [(r * math.cos(t), r * math.sin(t)) for t in [(-0.5 + (i + 1) / 24) * math.pi for i in range(23)]] + [(0, r)], at, n=48)
def frame():
    top = runz([(-0.0109, 0.0264, 0.0024), (0.0109, 0.0264, 0.0024), (0.0112, 0.0300, 0.002), (0.0112, 0.0402, 0.0007), (-0.0112, 0.0402, 0.0007), (-0.0112, 0.0300, 0.002)], 0.0455, -0.1400, b=0.0009 if S.Q < 2 else 0)
    o = add(top, gripform())
    gd = ext([(-0.0220, 0.0275), (-0.0830, 0.0275, 0.003), (-0.0858, 0.0105, 0.005), (-0.0800, -0.0035, 0.007), (-0.0340, -0.0064, 0.008), (-0.0170, -0.0020, 0.003), (-0.0160, 0.0275)], 0.0126, b=0.0026 if S.Q < 2 else 0, bs=seg(6, 4, 1, 1))
    hole = ext([(-0.0285, 0.0222, 0.004), (-0.0762, 0.0222, 0.0045), (-0.0796, 0.0095, 0.005), (-0.0750, 0.0008, 0.006), (-0.0372, -0.0016, 0.007), (-0.0262, 0.0040, 0.005)], 0.05)
    o = cut(add(o, gd), hole)
    # the rail underneath at the front, for a light: a T, and notches across it
    T = runz([(-0.0082, 0.0275), (0.0082, 0.0275), (0.0082, 0.0250), (0.0104, 0.0232, 0.0003), (0.0104, 0.0219, 0.0003), (0.0090, 0.0206, 0.0006), (-0.0090, 0.0206, 0.0006), (-0.0104, 0.0219, 0.0003), (-0.0104, 0.0232, 0.0003), (-0.0082, 0.0250)], -0.0930, -0.1386, b=0.0006 if S.Q <= 0 else 0)
    if S.Q == 2: return add(o, T)
    for i in range(3): T = cut(T, box(0.03, 0.0044, 0.0054, (0, 0.0213, -0.1030 - i * 0.0108), b=0.0003 if S.Q <= 0 else 0, bs=1))
    o = add(o, T)
    # hollow down the front for the spring, the way the magazine goes in, its mouth flared
    o = cut(o, box(0.0150, 0.0110, 0.1500, (0, 0.0395, -0.0720), b=0.0006, bs=1))
    o = cut(o, place(plan([(-0.01035, -0.0163, 0.0066), (0.01035, -0.0163, 0.0066), (0.01035, 0.0163, 0.002), (-0.01035, 0.0163, 0.002)], -0.085, 0.085), (0, -0.0170, 0.0092), (-0.255, 0, 0)))
    if S.Q == 1: return o
    for sx in (-1, 1): o = cut(o, hull([(sx * xx, y, z) for xx in (0.0108, 0.0130) for y, z in ((0.0345, -0.0900), (0.0345, 0.0300), (0.0352, 0.0300), (0.0352, -0.0900))]))      # (a fine line along it under the slide)
    for i in range(9): o = cut(o, box(0.0092, 0.0006, 0.0010, (0, -0.0010 + i * 0.0021, -0.0845 - 0.0006 * math.sin(i / 8 * math.pi) + (0.0035 * max(0, 1 - i / 2.0))), b=0))
    for y, z, r in ((0.0305, -0.0425, 0.0020), (0.0335, 0.0330, 0.0018), (0.0185, 0.0235, 0.0016)): o = cut(o, cyl(r, 0.06, (0, y, z), 'x'))
    o = cut(o, ext([(-0.0900, 0.0284, 0.0008), (-0.0730, 0.0284, 0.0008), (-0.0730, 0.0330, 0.0008), (-0.0900, 0.0330, 0.0008)], 0.0006, 0.0112))      # (the steel plate with its number)
    return cut(o, ball(0.0125, (-0.0257, *MB[1:])))      # (round the magazine's button)
MB = (-0.0136, 0.0098, -0.0195)
def backstrap():      # the back of the grip comes off, for a bigger hand: its own moulding, a hair proud
    o = both(gripform(0.00035), ext([(0.0262, 0.0075, 0.001), (0.0190, -0.0080, 0.01), (0.0225, -0.0270, 0.02), (0.0330, -0.0580, 0.002), (0.0480, -0.0600, 0.001), (0.0480, 0.0075, 0.001)], 0.0184, b=0.0006, bs=1))
    return cut(o, gripform(-0.0024)) if S.Q <= 0 else o
def plate(): return ext([(-0.0896, 0.0288, 0.0006), (-0.0734, 0.0288, 0.0006), (-0.0734, 0.0326, 0.0006), (-0.0896, 0.0326, 0.0006)], 0.0006, 0.01095)
def rails():      # the steel the slide runs on, seen when it's back
    return join(*[box(0.0018, 0.0022, 0.0220, (sx * 0.0088, 0.0412, z), b=0.0002, bs=1) for sx in (-1, 1) for z in (0.0300, -0.0560)])
def sear(): return box(0.0120, 0.0060, 0.0200, (0, 0.0372, 0.0230), b=0.0005, bs=1)
def pins():
    o = []
    for y, z, r, w in ((0.0305, -0.0425, 0.0019, 0.0222), (0.0335, 0.0330, 0.0017, 0.0222), (0.0185, 0.0235, 0.0015, 0.0236)):
        for sx in (-1, 1): o.append(lathe([(0, 0), (r, 0), (r, 0.0012), (r - 0.0004, 0.0016, 0.0003), (0.0005, 0.0016), (0.0004, 0.0012), (0, 0.0012)], (sx * (w / 2 - 0.0016), y, z), 'x', rot=(0, 0 if sx > 0 else math.pi, 0)))
    return join(*o)
TRG = (0.0252, -0.0345)
def trigger():
    y, z = TRG; o = ext([(z - 0.0030, y + 0.002, 0.001), (z + 0.0035, y + 0.002, 0.001), (z + 0.0030, y - 0.0060, 0.004), (z + 0.0016, y - 0.0125, 0.005), (z - 0.0012, y - 0.0198, 0.0012), (z - 0.0036, y - 0.0206, 0.0012), (z - 0.0044, y - 0.0195, 0.001), (z - 0.0026, y - 0.0125, 0.005), (z - 0.0020, y - 0.0060, 0.004)], 0.0072, b=0.0010 if S.Q < 2 else 0, bs=seg(4, 2, 1))
    return cut(o, box(0.0027, 0.0150, 0.0100, (0, y - 0.0112, z - 0.0048), b=0)) if fine() else o
def trigblade():
    y, z = TRG; return ext([(z - 0.0032, y - 0.0040, 0.0005), (z + 0.0004, y - 0.0040), (z - 0.0004, y - 0.0178), (z - 0.0050, y - 0.0178, 0.0006), (z - 0.0036, y - 0.0110, 0.004)], 0.0022, b=0.0004)
STOP = (0.0330, -0.0030)
def slidestop():
    o = ext([(0.0010, 0.0306, 0.002), (0.0010, 0.0352, 0.002), (-0.0140, 0.0356, 0.001), (-0.0300, 0.0352, 0.002), (-0.0345, 0.0322, 0.002), (-0.0300, 0.0300, 0.002), (-0.0100, 0.0308, 0.002)], 0.0016, -0.0120, b=0.0005, bs=seg(3, 1))
    t = ext([(-0.0180, 0.0322, 0.0006), (-0.0180, 0.0356, 0.0006), (-0.0320, 0.0356, 0.001), (-0.0335, 0.0322, 0.001)], 0.0030, -0.0134, b=0.0006, bs=seg(3, 1)); o = add(o, t)
    if fine():
        for i in range(6): o = cut(o, box(0.0040, 0.0010, 0.0010, (-0.0140, 0.0357, -0.0198 - i * 0.0021), rot=(math.pi / 4, 0, 0)))
    return o
def takedown():
    o = join(lathe([(0, 0), (0.0030, 0), (0.0030, 0.0016), (0.0026, 0.0020, 0.0003), (0, 0.0020)], (-0.0108, 0.0330, -0.0655), 'x', rot=(0, math.pi, 0)), lathe([(0, 0), (0.0030, 0), (0.0030, 0.0012), (0.0026, 0.0016, 0.0003), (0, 0.0016)], (0.0108, 0.0330, -0.0655), 'x'))
    o = join(o, ext([(-0.0665, 0.0310, 0.001), (-0.0560, 0.0318, 0.0012), (-0.0540, 0.0332, 0.0012), (-0.0560, 0.0346, 0.0012), (-0.0665, 0.0350, 0.001)], 0.0018, -0.0127, b=0.0005, bs=seg(3, 1))); return o
def magbutton():
    x, y, z = MB; o = box(0.0040, 0.0078, 0.0088, (x - 0.0002, y, z), b=0.0011, bs=seg(4, 2, 1))
    if fine():
        for i in range(5):
            for j in range(4): o = cut(o, box(0.0010, 0.0009, 0.0009, (x - 0.0023, y - 0.0027 + j * 0.0018, z - 0.0032 + i * 0.0016), rot=(math.pi / 4, 0, 0), b=0))
    return o

# ---- the magazine: folded steel, holes to count by, its lips, a follower, the top round; a moulded foot level with the grip
def _m(o): return place(o, (0, 0, 0.0048), (-0.255, 0, 0))
LM = lambda: 0.088 + V['mag']
def magbody():
    y1, y0 = 0.0270, 0.0270 - LM(); o = plan([(-0.0098, -0.0150, 0.0064), (0.0098, -0.0150, 0.0064), (0.0100, 0.0060, 0.004), (0.0100, 0.0150, 0.002), (-0.0100, 0.0150, 0.002), (-0.0100, 0.0060, 0.004)], y0, y1, b=0.0003, bs=1)
    if S.Q == 2: return _m(o)
    o = cut(o, plan([(-0.0058, -0.0160), (0.0058, -0.0160), (0.0052, 0.0138), (-0.0052, 0.0138)], y1 - 0.0100, y1 + 0.01)); o = cut(o, hull([(x, y, z) for x in (-0.02, 0.02) for y, z in ((y1 + 0.001, -0.016), (y1 - 0.0070, -0.016), (y1 + 0.001, 0.0005))]))
    if fine():
        n = 5 + round(V['mag'] / 0.011)
        for sx in (-1, 1):
            for i in range(n): o = cut(o, cyl(0.0016, 0.004, (sx * 0.0101, y1 - 0.0220 - i * 0.0112, 0.0075), 'x'))
            o = cut(o, box(0.0010, LM() - 0.03, 0.0052, (sx * 0.0101, (y0 + y1) / 2 - 0.004, -0.0030), b=0.0004, bs=1))
        o = cut(o, box(0.0050, 0.0036, 0.0020, (-0.0060, 0.0120, -0.0152), b=0))
    return _m(o)
def magfoot():
    d = V['mag']
    if not d:
        n = seg(64, 36, 14, 8); R = lambda y, k, c=0.0176: [(x, y, z) for x, z in superell(0, c, 0.0148 - k, 0.0266 - k, 3.3, n)]
        o = loft([R(0, 0.0012), R(-0.0008, 0.0002), R(-0.0022, 0), R(-0.0050, 0.0002), R(-0.0070, 0.0012), R(-0.0080, 0.0034)] if S.Q < 2 else [R(0, 0), R(-0.0080, 0.0012)])
        if fine():
            o = cut(o, cyl(0.0024, 0.0030, (0, -0.0078, 0.0190), 'y'), box(0.0120, 0.0012, 0.0030, (0, -0.0080, 0.0330), b=0.0004, bs=1))
        o = place(o, (0, -0.0641, 0), (0.08, 0, 0))
        return o
    y = 0.0270 - LM(); o = _m(box(0.0262, 0.0075, 0.0375, (0, y - 0.0020, 0.0005), b=0.0018, bs=seg(4, 2, 1))); return o
def follower(): return _m(box(0.0100, 0.0030, 0.0240, (0, 0.0190, 0.0005), b=0.0005, bs=1))
def brass(): return place(lathe([(0, 0), (0.0042, 0, 0.0002), (0.0048, -0.0005), (0.0048, -0.0012), (0.0042, -0.0016), (0.0042, -0.0026), (0.0048, -0.0034), (0.0048, -0.0188), (0, -0.0188)]), (0, 0.0270, 0.0080), (0.03, 0, 0))
def head(): return place(lathe([(0, -0.0180), (0.0045, -0.0180), (0.0045, -0.0215, 0.001), (0.0040, -0.0250, 0.003), (0.0025, -0.0280, 0.002), (0, -0.0293)]), (0, 0.0270, 0.0080), (0.03, 0, 0))

# what the pieces are: name, how it's made, what of (ketchup_look.py), what it moves with, the worst quality it's still there at
PIECES = [
    ('slide', slide, 'slide', 'act', 2), ('extractor', extractor, 'phos', 'act', 0), ('rearsight', rearsight, 'phos', 'act', 2), ('frontsight', frontsight, 'phos', 'act', 2), ('dots', dots, 'glow', 'act', 1), ('backplate', backplate, 'slide', 'act', 1), ('striker', striker, 'bright', 'act', 0),
    ('hammer', hammer, 'phos', 'hammer', 1),
    ('barrel', barrel, 'bare', 'barrel', 2), ('chamber', chamber, 'bare', 'barrel', 0), ('rod', rod, 'bright', 'body', 1), ('spring', spring, 'bright', 'body', 1),
    ('frame', frame, 'poly', 'body', 2), ('backstrap', backstrap, 'poly2', 'body', 1), ('plate', plate, 'bright', 'body', 1), ('rails', rails, 'bright', 'body', 0), ('sear', sear, 'phos', 'body', 1), ('pins', pins, 'phos', 'body', 1),
    ('trigger', trigger, 'phos', 'trigger', 2), ('trigblade', trigblade, 'poly2', 'trigblade', 0), ('slidestop', slidestop, 'phos', 'slidestop', 1), ('takedown', takedown, 'phos', 'body', 1), ('magbutton', magbutton, 'poly2', 'magbutton', 1),
    ('mag', magbody, 'magsteel', 'mag', 2), ('magfoot', magfoot, 'poly2', 'mag', 2), ('follower', follower, 'followr', 'mag', 0), ('brass', brass, 'brass', 'mag', 1), ('head', head, 'copper', 'mag', 1),
]
BONES = {
    'body': {}, 'mag': {'alone': True, 'apart': True}, 'act': {'apart': True, 'z': [0, 0.016, 0.032]}, 'barrel': {'at': (0, YB, -0.135)}, 'hammer': {'at': (0, *HAM), 'apart': True},
    'trigger': {'at': (0, *TRG)}, 'trigblade': {'at': (0, TRG[0] - 0.004, TRG[1]), 'on': 'trigger'}, 'slidestop': {'at': (-0.0112, *STOP)}, 'magbutton': {'at': MB},
}
