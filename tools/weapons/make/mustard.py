# THE REVOLVER, piece by piece (shape.py has the tools, mustard_look.py what it's made of and how it's worn).
# Made up: a big six-shot in brushed stainless, a raised rib along a long barrel, walnut to hold. The sizes are the game's own (the muzzle, the grip, the cylinder's middle)
from shape import *
import shape as S, monstor as M
YB, YC, RC = 0.058, 0.0445, 0.0135          # the bore's height, the cylinder's middle, how far out its chambers are
PX, PY = -0.0090, 0.0205; TURN = 1.75       # the hinge the cylinder swings out on, and how far it goes
HAM = (0.0340, 0.0215)                      # the hammer's pin (y, z)
both_sides = lambda f: join(*[f(sx) for sx in (-1, 1)])
CH = [(math.cos(math.pi / 2 + i * math.pi / 3), math.sin(math.pi / 2 + i * math.pi / 3)) for i in range(6)]
def dome(x, y, z, r, h, sx, slot=0.5):      # a slotted screw's head on the side
    o = lathe([(0, -0.001), (r, -0.001), (r, h * 0.5), (r * 0.72, h * 0.9), (0, h)], (0, 0, 0), 'x')
    if fine(): o = cut(o, place(box(h * 1.1, r * 2.4, 0.0007, (h * 0.95, 0, 0)), (0, 0, 0), (slot, 0, 0)))
    return place(o, (x, y, z), (0, 0 if sx > 0 else math.pi, 0))

# ---- the frame: narrow round the cylinder's window, swelling to the round shields behind it and to where the barrel's screwed in
def crane_form(g=0.0):      # the arm's own shape, seen from the front; g: that much bigger, for the seat it shuts into
    return lambda z0, z1: hull([(PX * 1.0 + (0.0052 + g) * math.cos(t), PY + (0.0052 + g) * math.sin(t), z) for t in steps_(seg(28, 14, 8)) for z in (z0, z1)] + [((0.0068 + g) * math.cos(t), YC + (0.0068 + g) * math.sin(t), z) for t in steps_(seg(28, 14, 8)) for z in (z0, z1)], b=0.0005 if fine() and not g else 0)
def steps_(n): return [i / n * math.tau for i in range(n)]
def frame():
    WIN = [(-0.0535, 0.0205), (-0.0065, 0.0205), (-0.0065, 0.0685), (-0.0535, 0.0685)]
    o = ext([(-0.0760, 0.0740, 0.003), (0.0120, 0.0740, 0.040), (0.0250, 0.0706, 0.040), (0.0336, 0.0610, 0.040), (0.0364, 0.0480, 0.040), (0.0360, 0.0200), (0.0340, 0.0060), (-0.0030, 0.0060), (-0.0100, 0.0125, 0.004), (-0.0560, 0.0125, 0.006), (-0.0700, 0.0205, 0.010), (-0.0745, 0.0340, 0.004), (-0.0760, 0.0345)], 0.0220, b=0.0040, bs=seg(6, 3, 1, 1))
    if S.Q == 2: return cut(o, hull([(x, y, z) for x in (-0.03, 0.03) for z, y in WIN]))
    o = cut(o, hull([(x, y, z) for x in (-0.03, 0.03) for z, y in WIN], b=0.0025 if S.Q < 1 else 0))
    # behind the window: the flat sides, and the two round shields the cases' heads sit against
    back = ext([(-0.0062, 0.0160, 0.003), (-0.0062, 0.0680, 0.004), (0.0080, 0.0680, 0.040), (0.0220, 0.0646, 0.040), (0.0314, 0.0560, 0.040), (0.0344, 0.0440, 0.040), (0.0340, 0.0080, 0.004), (-0.0010, 0.0080, 0.003)], 0.0290, b=0.0036, bs=seg(8, 4, 1, 1))
    sh = lathe([(0, -0.0062), (0.0222, -0.0062, 0.0008), (0.0226, -0.0045), (0.0215, 0.0015, 0.004), (0.0160, 0.0090, 0.006), (0, 0.0120)], (0, YC, 0)); sh = both(sh, box(0.0424, 0.0414, 0.04, (0, YC - 0.0005, 0), b=0.0035 if S.Q < 1 else 0))
    o = add(o, back, sh)
    # in front of it: fuller, round the barrel's root
    o = add(o, runz([(-0.0085, 0.0250, 0.004), (0.0085, 0.0250, 0.004), (0.0128, 0.0330, 0.006), (0.0128, 0.0660, 0.008), (0.0060, 0.0735, 0.003), (-0.0060, 0.0735, 0.003), (-0.0128, 0.0660, 0.008), (-0.0128, 0.0330, 0.006)], -0.0590, -0.0775, b=0.0050, bs=seg(8, 5, 1, 1)))
    o = cut(o, cyl(0.0068, 0.0300, (0, YB, -0.0580), ch=0), cyl(0.0052, 0.03, (0, YC, -0.066), ch=0))
    if S.Q < 1: o = cut(o, crane_form(0.00025)(-0.0500, -0.0606), hull([(x, y, z) for x in (-0.03, PX) for y, z in ((PY - 0.0050, -0.0500), (PY - 0.0050, -0.0606), (YC + 0.0066, -0.0500), (YC + 0.0066, -0.0606))]))
    o = cut(o, box(0.0088, 0.0400, 0.0300, (0, 0.0680, 0.0300), b=0.0006), box(0.0074, 0.0300, 0.0240, (0, 0.0120, -0.0240)))      # (the hammer's slot, the trigger's)
    if fine():
        for i in range(-3, 4): o = cut(o, box(0.0006, 0.0010, 0.0560, (i * 0.0018, 0.0741, -0.0300)))
    return o
def sideplate():      # let into the right side: a hair of a gap all round it
    return ext([(0.0010, 0.0190, 0.003), (0.0010, 0.0320, 0.004), (0.0070, 0.0540, 0.030), (0.0155, 0.0600, 0.012), (0.0300, 0.0440, 0.016), (0.0298, 0.0190, 0.003)], 0.0016, 0.0143, b=0.0004)
def screws(): return join(dome(0.0150, 0.0545, 0.0165, 0.0023, 0.0010, 1, 0.5), dome(0.0150, 0.0270, 0.0045, 0.0023, 0.0010, 1, 1.3), dome(0.0108, 0.0165, -0.0490, 0.0019, 0.0008, 1, 2.2), dome(-0.0144, 0.0330, 0.0210, 0.0020, 0.0008, -1, 0.9))
def pins(): return both_sides(lambda sx: join(*[lathe([(0, -0.001), (r, -0.001), (r, 0.0003), (0, 0.0006)], (sx * x, y, z), 'x', rot=(0, 0 if sx > 0 else math.pi, 0)) for y, z, r, x in ((0.0177, -0.0222, 0.0014, 0.0109), (0.0680, -0.0700, 0.0013, 0.0118))]))

# ---- the barrel, its rib on posts, the full-length lug underneath with the ejector's rod let into it
def barrel():
    return lathe([(0.0056, -0.0620), (0.0112, -0.0620), (0.0112, -0.3440, 0.0020), (0.0096, -0.3500, 0.0008), (0.0078, -0.3500, 0.0008), (0.0064, -0.3482), (0.0056, -0.3470)], (0, YB, 0), ring=True, n=seg(96, 44, 18, 9))
def lug():
    o = runz([(-0.0094, 0.0580), (-0.0094, 0.0405, 0.003), (-0.0066, 0.0345, 0.005), (0.0066, 0.0345, 0.005), (0.0094, 0.0405, 0.003), (0.0094, 0.0580)], -0.0740, -0.3460, b=0.0012)
    if S.Q == 2: return o
    o = cut(o, hull([(x, y, z) for x in (-0.03, 0.03) for y, z in ((0.0330, -0.3340), (0.0330, -0.36), (0.0430, -0.36), (0.0430, -0.3475), (0.0400, -0.3440))]), cyl(0.0058, 0.0480, (0, YC - 0.0006, -0.0960), ch=0.001), hull([(x, y, z) for x in (-0.0058, 0.0058) for y, z in ((YC, -0.0720), (0.03, -0.0720), (0.03, -0.1150), (YC, -0.1200))]))
    if fine():
        for sx in (-1, 1): o = cut(o, ext([(-0.1300, 0.0440, 0.0009), (-0.1300, 0.0425, 0.0009), (-0.3320, 0.0425, 0.0009), (-0.3320, 0.0440, 0.0009)], 0.0010, sx * 0.0094))
    return o
def rib():
    o = ext([(-0.3460, 0.0738, 0.001), (-0.0740, 0.0738), (-0.0740, 0.0660), (-0.3460, 0.0660)], 0.0088, b=0.0006)
    if S.Q == 2: return o
    o = cut(o, *[hull([(x, y, z + d) for x in (-0.02, 0.02) for y in (0.0689, 0.0717) for d in (-0.0115, 0.0115)], b=0.0009 if S.Q < 1 else 0) for z in [-0.0920 - i * 0.0320 for i in range(8)]])
    if fine(): o = cut(o, *[box(0.0005, 0.0008, 0.3, (x * 0.0012, 0.0739, -0.2000)) for x in range(-3, 4)])
    return o
def front():
    o = ext([(-0.3460, 0.0730), (-0.3440, 0.0760, 0.003), (-0.3260, 0.0835, 0.001), (-0.3165, 0.0835, 0.0008), (-0.3165, 0.0730)], 0.0032, b=0.0004)
    return cut(o, hull([(x, y, z) for x in (-0.01, 0.01) for y, z in ((0.0790, -0.3160), (0.0850, -0.3160), (0.0850, -0.3240), (0.0790, -0.3225))])) if S.Q < 1 else o
def insert(): return hull([(x, y, z) for x in (-0.0015, 0.0015) for y, z in ((0.0788, -0.3167), (0.0834, -0.3167), (0.0834, -0.3240), (0.0788, -0.3226))], b=0.0002, bs=1)
def rear():      # the back sight: a leaf with a notch, its screws
    o = add(box(0.0110, 0.0030, 0.0300, (0, 0.0748, -0.0040), b=0.0006), ext([(0.0060, 0.0740), (0.0050, 0.0800, 0.0006), (0.0076, 0.0810, 0.0004), (0.0124, 0.0808, 0.0006), (0.0130, 0.0740)], 0.0160, b=0.0005))
    o = cut(o, box(0.0036, 0.0080, 0.03, (0, 0.0815, 0.0100)))
    if fine(): o = cut(o, *[box(0.02, 0.0005, 0.0010, (0, 0.0752 + i * 0.0009, 0.0130)) for i in range(5)]); o = add(o, dome(0.0078, 0.0772, 0.0088, 0.0016, 0.0009, 1, 0.4)); o = cut(o, cyl(0.0019, 0.001, (0, 0.0763, -0.0135), 'y', ch=0)); o = add(o, place(dome(0, 0, 0, 0.0017, 0.0006, 1, 0.8), (0, 0.0757, -0.0135), (0, 0, math.pi / 2)))
    return o
def outline(): return join(*[box(0.0007, 0.0040, 0.0003, (sx * 0.0024, 0.0790, 0.0130)) for sx in (-1, 1)] + [box(0.0055, 0.0007, 0.0003, (0, 0.0771, 0.0130))])

# ---- the hammer and trigger, the guard, the catch that lets the cylinder go
def hammer():
    o = ext([(0.0160, 0.0340, 0.004), (0.0150, 0.0560, 0.040), (0.0165, 0.0680, 0.040), (0.0230, 0.0770, 0.040), (0.0350, 0.0850, 0.040), (0.0455, 0.0862, 0.003), (0.0466, 0.0830, 0.002), (0.0400, 0.0790, 0.040), (0.0330, 0.0700, 0.040), (0.0290, 0.0560, 0.040), (0.0275, 0.0340, 0.004)], 0.0074, b=0.0008)
    if S.Q > 1: return o
    o = add(o, hull([(sx * w, y, z) for sx in (-1, 1) for w, y, z in ((0.0040, 0.0846, 0.0350), (0.0056, 0.0862, 0.0448), (0.0056, 0.0838, 0.0462), (0.0040, 0.0800, 0.0390))], b=0.0008))
    if fine():
        for i in range(8): o = cut(o, place(box(0.02, 0.0010, 0.0005), (0, 0.0858 + 0.0001 * i, 0.0365 + i * 0.0012), (0.12, 0, 0)))
        for i in range(-3, 4): o = cut(o, box(0.0005, 0.0010, 0.0105, (i * 0.0014, 0.0860, 0.0405), rot=(-0.13, 0, 0)))
    return o
def trigger(): return place(M.trigger(), (0, -0.0215, 0.0250))
def guard():
    z0, z1, y0, yb = -0.0560, -0.0005, 0.0135, -0.0175
    P = [(z0, y0), (-0.0490, yb), (-0.0100, yb), (z1, y0)] if S.Q == 2 else [(z0 - 0.0010, y0), (z0, 0.0040), (-0.0545, -0.0060), (-0.0480, -0.0140), (-0.0380, yb), (-0.0180, yb), (-0.0085, -0.0140), (-0.0030, -0.0060), (-0.0015, 0.0030), (z1, y0)]
    c = smoothpath([(0, y, z) for z, y in P]); n = len(c); A = []; B = []
    for i, p in enumerate(c): d = (c[min(i + 1, n - 1)] - c[max(i - 1, 0)]).normalized(); m = Vector((0, d.z, -d.y)); t = 0.0036; A.append((p.z + m.z * t / 2, p.y + m.y * t / 2)); B.append((p.z - m.z * t / 2, p.y - m.y * t / 2))
    return ext(A + B[::-1], 0.0086, b=0.0013)
def latch():
    o = hull([(x, y, z) for x, y0, y1, z0, z1 in ((-0.0135, 0.0440, 0.0550, -0.0005, 0.0155), (-0.0180, 0.0458, 0.0532, 0.0025, 0.0130)) for y in (y0, y1) for z in (z0, z1)], b=0.0014)
    if fine():
        for i in range(7): o = cut(o, box(0.0010, 0.0060, 0.0006, (-0.0181, 0.0495, 0.0040 + i * 0.0013)))
    return o

# ---- what swings out: the arm, the cylinder on it, the star and rod that push the empties out, the six
def crane():
    o = crane_form()(-0.0540, -0.0603)
    if S.Q > 1: return o
    return add(o, cyl(0.0048, 0.0120, (PX + 0.0006, PY + 0.0004, -0.0655)) if S.Q < 1 else cyl(0.0048, 0.0120, (PX + 0.0006, PY + 0.0004, -0.0655), n=10), cyl(0.0060, 0.0030, (0, YC, -0.0530)))
def drum():
    if S.Q == 2: return cyl(0.0225, 0.0460, (0, YC, -0.0300), n=12)
    o = lathe([(0, -0.0072), (0.0219, -0.0072, 0.0004), (0.0225, -0.0080), (0.0225, -0.0500, 0.0010), (0.0208, -0.0532, 0.0008), (0, -0.0532)], (0, YC, 0), n=seg(144, 60, 24))
    R = 0.0225
    for i in range(6):
        a = i * math.pi / 3 + math.pi / 2 + math.pi / 6; fl = lathe([(0, -0.0225), (0.0015, -0.0228, 0.0015), (0.0062, -0.0290, 0.0060), (0.0062, -0.07), (0, -0.07)], (0, 0, 0), n=seg(40, 20, 8)); o = cut(o, place(fl, (math.cos(a) * (R + 0.0030), YC + math.sin(a) * (R + 0.0030), 0)))
    o = cut(o, *[cyl(0.0057, 0.0300 if S.Q < 1 else 0.008, (x * RC, YC + y * RC, -0.0600 if S.Q < 1 else -0.0520), ch=0, n=seg(44, 22, 9)) for x, y in CH])
    if S.Q < 1: o = cut(o, *[cyl(0.0070, 0.0011, (x * RC, YC + y * RC, -0.0072), ch=0, n=seg(44, 22)) for x, y in CH])
    if fine(): o = cut(o, *[place(box(0.0030, 0.0030, 0.0044, (0, R, -0.0120), b=0.0005), (0, YC, 0), (0, 0, i * math.pi / 3 + 0.16)) for i in range(6)], *[place(box(0.0026, 0.0014, 0.0040, (0.0022, R + 0.0002, -0.0120), rot=(0, 0, -0.25)), (0, YC, 0), (0, 0, i * math.pi / 3 + 0.16)) for i in range(6)])
    return o
def rod():      # the star's arms lie under the cases' rims
    o = join(cyl(0.0030, 0.0580, (0, YC, -0.0790), n=seg(40, 18, 8)), lathe([(0, -0.1095), (0.0042, -0.1095, 0.0006), (0.0042, -0.1010, 0.0006), (0.0030, -0.0998), (0, -0.0998)], (0, YC, 0), n=seg(48, 20, 8)))
    if fine(): o = join(o, lathe([(0, -0.0063), (0.0052, -0.0063, 0.0003), (0.0056, -0.0072), (0, -0.0072)], (0, YC, 0), n=12))
    st = cyl(0.0102, 0.0008, (0, YC, -0.0070), n=seg(72, 36, 12), ch=0.0001)
    return join(o, cut(st, *[cyl(0.0063, 0.003, (x * RC, YC + y * RC, -0.0070), n=seg(44, 22, 9), ch=0) for x, y in CH])) if S.Q < 1 else o
def _rounds(mid, rot, z, whole):      # six of them in a ring: (brass, bullets)
    A, B = [], []
    for i in range(6):
        a = rot + i * math.pi / 3; at = (math.cos(a) * RC, mid + math.sin(a) * RC, z); n = seg(48, 20, 8)
        A.append(lathe([(0, 0), (0.0018, 0), (0.0020, 0.0001), (0.0062, 0.0001, 0.0003), (0.0066, -0.0004), (0.0066, -0.0012), (0.0057, -0.0018), (0.0058, -0.0024), (0.0057, -0.0320 if whole else -0.0060), (0, -0.0320 if whole else -0.0060)], at, n=n))
        B.append(lathe([(0, -0.0318), (0.0054, -0.0318), (0.0054, -0.0370, 0.003), (0.0042, -0.0415, 0.002), (0.0022, -0.0434), (0, -0.0438)], at, n=n))
    return join(*A), join(*B)
def cases(): return _rounds(YC, math.pi / 2, -0.0066, False)[0]
def noses(): return _rounds(YC, math.pi / 2, -0.0066, False)[1]
def primers(): return join(*[lathe([(0, 0), (0.0021, 0), (0.0021, 0.0003), (0, 0.0004)], (x * RC, YC + y * RC, -0.0066), n=seg(28, 10)) for x, y in CH])
# (the loader: six in a ring round a knob to twist, built where the cylinder's turned to)
def loader():
    o = lathe([(0, 0.0160), (0.0190, 0.0160, 0.0010), (0.0205, 0.0140, 0.001), (0.0205, 0.0030, 0.0012), (0, 0.0030)], (0, 0, 0), n=seg(96, 36, 12)); k = lathe([(0, 0.0340), (0.0084, 0.0340, 0.0015), (0.0095, 0.0315), (0.0095, 0.0180, 0.001), (0.0070, 0.0155), (0, 0.0155)], (0, 0, 0), n=seg(64, 28, 10))
    if fine(): k = cut(k, *[cyl(0.0008, 0.03, (math.cos(i / 24 * math.tau) * 0.0098, math.sin(i / 24 * math.tau) * 0.0098, 0.0260), n=8, ch=0) for i in range(24)]); o = cut(o, *[cyl(0.0045, 0.03, (math.cos(i / 6 * math.tau + math.pi / 2 + TURN + math.pi / 6) * 0.0225, math.sin(i / 6 * math.tau + math.pi / 2 + TURN + math.pi / 6) * 0.0225, 0.01), ch=0) for i in range(6)])
    return join(o, k)
def lcases(): return _rounds(0, math.pi / 2 + TURN, 0.0040, True)[0]
def lnoses(): return _rounds(0, math.pi / 2 + TURN, 0.0040, True)[1]

# ---- walnut: two halves that meet behind, a finger's swell in the middle, flared at the foot
def grip():
    #     y        front    back    half
    H = [(0.0240, 0.0040, 0.0366, 0.0156), (0.0120, -0.0038, 0.0384, 0.0165), (0.0000, -0.0022, 0.0412, 0.0170), (-0.0140, 0.0006, 0.0432, 0.0174), (-0.0260, 0.0032, 0.0446, 0.0176), (-0.0400, 0.0062, 0.0478, 0.0172), (-0.0540, 0.0096, 0.0520, 0.0170), (-0.0680, 0.0138, 0.0550, 0.0174), (-0.0760, 0.0166, 0.0545, 0.0174), (-0.0800, 0.0195, 0.0515, 0.0150)]
    if S.Q == 2: H = [H[i] for i in (0, 2, 5, 9)]
    elif S.Q < 1:
        up = []
        for i in range(len(H) - 1):
            a, b, c, d = H[max(0, i - 1)], H[i], H[i + 1], H[min(len(H) - 1, i + 2)]; k = seg(6, 3)
            for t in [j / k for j in range(k)]: up.append(tuple(0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3) for q in range(4)))
        H = up + [H[-1]]
    o = loft([[(x, y, z) for x, z in superell(0, (f + b) / 2, hw, (b - f) / 2, 2.9, seg(88, 44, 14, 8))] for y, f, b, hw in H])
    if S.Q == 2: return o
    o = cut(o, hull([(x, y, z) for x in (-0.03, 0.03) for y, z in ((0.0165, -0.01), (0.0165, 0.0045), (0.0235, 0.0085), (0.0245, 0.0085), (0.0245, -0.01))]) )
    cheek = ext([(0.0030, 0.0120), (0.0062, 0.0240, 0.050), (0.0165, 0.0400, 0.050), (0.0262, 0.0466, 0.010), (0.0338, 0.0390, 0.030), (0.0366, 0.0240), (0.0342, -0.0050), (0.0080, -0.0050)], 0.0324, b=0.0030, bs=seg(6, 3, 1)); return add(o, cheek)
def gripscrew(): return both_sides(lambda sx: dome(sx * 0.0166, -0.0350, 0.0265, 0.0032, 0.0012, sx, 0.6))
def medals(): return both_sides(lambda sx: lathe([(0, -0.001), (0.0042, -0.001), (0.0042, 0.0004, 0.0003), (0.0034, 0.0006), (0.0032, 0.0003), (0, 0.0005)], (sx * 0.0161, 0.0290, 0.0235), 'x', rot=(0, 0 if sx > 0 else math.pi, 0)))

ROUND = 0.000025
PIECES = [
    ('frame', frame, 'ss', 'body', 2), ('sideplate', sideplate, 'ss', 'body', 0), ('screws', screws, 'blued', 'body', 0), ('pins', pins, 'bare', 'body', 0), ('barrel', barrel, 'ss', 'body', 2), ('lug', lug, 'ss', 'body', 2), ('rib', rib, 'ss', 'body', 2),
    ('front', front, 'blued', 'body', 2), ('insert', insert, 'red', 'body', 1), ('rear', rear, 'blued', 'body', 2), ('outline', outline, 'white', 'body', 0), ('hammer', hammer, 'case', 'hammer', 2), ('trigger', trigger, 'case', 'trigger', 1), ('guard', guard, 'ss', 'body', 2), ('latch', latch, 'blued', 'latch', 1),
    ('crane', crane, 'ss', 'act', 1), ('drum', drum, 'polished', 'drum', 2), ('rod', rod, 'bare', 'rod', 1), ('cases', cases, 'brass', 'cases', 1), ('noses', noses, 'copper', 'cases', 1), ('primers', primers, 'bare', 'cases', 0),
    ('loader', loader, 'anod', 'mag', 1), ('lcases', lcases, 'brass', 'mag', 1), ('lnoses', lnoses, 'copper', 'mag', 1),
    ('grip', grip, 'wood', 'body', 2), ('gripscrew', gripscrew, 'bare', 'body', 0), ('medals', medals, 'brass', 'body', 0),
]
# WHAT MOVES (monstor.py says what each word means)
BONES = {
    'body': {}, 'mag': {'alone': True, 'apart': True}, 'act': {'at': (PX, PY, -0.0300), 'apart': True, 'alone': True}, 'drum': {'at': (0, YC, -0.0300), 'on': 'act', 'apart': True, 'alone': True}, 'rod': {'at': (0, YC, -0.0300), 'on': 'drum', 'apart': True, 'alone': True}, 'cases': {'at': (0, YC, -0.0300), 'on': 'drum', 'apart': True, 'alone': True},
    'hammer': {'at': (0, *HAM), 'apart': True, 'alone': True}, 'trigger': {'at': (0, 0.0177, -0.0222)}, 'latch': {},
}
