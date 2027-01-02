# THE CROSSBOW, piece by piece (shape.py has the tools, xbow_look.py what it's made of and how it's worn).
# A made-up compound crossbow, drawn and loaded: its own lines, our own maker. The grip, the trigger and the small screws are the ASSAULT RIFLE's (monstor.py).
# What bends: each side's limbs are four lengths, one hung on the next; the string and the cables are straight runs that turn and stretch (js/weapons/moves.js bow)
from shape import *
import shape as S, monstor as M, lean
ext, runz, plan, box, hull, lathe = lean.tools()
YB, ZL, TOP, YS = 0.068, -0.048, 0.0975, 0.121; M.TOP = TOP      # the string's height, where it's held back, the rail's top, the scope's height: the game's own numbers, as are the point (-0.478) and the butt (0.326)
DECK = 0.0635; ZT = 0.015                                        # the top of the deck the bolt lies on; the scope's turrets
knurled = M.knurled
def hexhead(x, y, z, r, t, sx, axis='x'):      # (the rifle's; in the game its small ones are a dozen sides)
    if S.Q != 0 or r > 0.004: return M.hexhead(x, y, z, r, t, sx, axis)
    c = [(r * 1.02 * math.cos(i / 12 * math.tau), r * 1.02 * math.sin(i / 12 * math.tau)) for i in range(12)]; h = [(r * 0.5 * math.cos(i / 6 * math.tau), r * 0.5 * math.sin(i / 6 * math.tau)) for i in range(6)]; T = lambda u, v, w: (x + sx * (w - t / 2), y + u, z + v); L = []
    me = bpy.data.meshes.new('hex'); V = [T(u, v, 0) for u, v in c] + [T(u, v, t * 0.8) for u, v in c] + [T(u * 0.86, v * 0.86, t) for u, v in c] + [T(u, v, t) for u, v in h] + [T(u, v, t * 0.35) for u, v in h]
    for i in range(12): j = (i + 1) % 12; L += [(i, j, 12 + j, 12 + i), (12 + i, 12 + j, 24 + j, 24 + i)]; L += [(24 + i, 24 + j, 36 + i // 2)] if i % 2 == 0 else [(24 + i, 24 + j, 36 + (i // 2 + 1) % 6), (24 + i, 36 + (i // 2 + 1) % 6, 36 + i // 2)]
    for i in range(6): j = (i + 1) % 6; L.append((36 + i, 36 + j, 42 + j, 42 + i))
    L += [tuple(range(42, 48)), tuple(range(11, -1, -1))]; L = L if sx > 0 else [f[::-1] for f in L]; me.from_pydata(V, [], L); me.update(); b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); return S.obj(me, 'hex')
groove = lambda R, r, at, ax='z': torus(R, r, at, ax, n=seg(56, 24, 8), m=seg(10, 4))
both_sides = lambda f: join(*[f(sx) for sx in (-1, 1)])
def catmull(G, k):
    up = []
    for i in range(len(G) - 1):
        a, b, c, d = G[max(0, i - 1)], G[i], G[i + 1], G[min(len(G) - 1, i + 2)]
        for t in [j / k for j in range(k)]: up.append(tuple(0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3) for q in range(len(b))))
    return up + [G[-1]]

# ---- the trigger box: the string's slot across its front with the claw in it, a panel screwed on each side
def boxbody():
    o = ext([(0.0750, 0.0310), (0.0750, 0.0900, 0.004), (-0.0400, 0.0900, 0.005), (-0.0480, 0.0815, 0.003), (-0.0480, 0.0560, 0.002), (-0.0560, 0.0525, 0.002), (-0.0950, 0.0480, 0.006), (-0.1010, 0.0310, 0.003)], 0.0440, b=0.0022, bs=seg(4, 3, 1, 1))
    if S.Q == 2: return o
    o = cut(o, ext([(-0.06, 0.0640), (-0.0375, 0.0640, 0.002), (-0.0375, 0.0735, 0.002), (-0.06, 0.0735)], 0.06), hull([(x, y, z) for x in (-0.0085, 0.0085) for y in (0.0560, 0.0850) for z in (-0.06, -0.0300)], b=0.002))
    o = cut(o, box(0.0086, 0.03, 0.0420, (0, 0.0300, -0.0530)))
    for sx in (-1, 1): o = cut(o, ext([(0.0560, 0.0420, 0.004), (0.0560, 0.0800, 0.004), (-0.0260, 0.0800, 0.004), (-0.0330, 0.0740, 0.003), (-0.0330, 0.0560, 0.004), (-0.0200, 0.0420, 0.004)], 0.0028, sx * 0.0220))
    if fine():
        for sx in (-1, 1):
            for i in range(0): o = cut(o, place(box(0.0040, 0.0100, 0.0022, (0, 0, 0), rot=(0.45, 0, 0), b=0.0006), (sx * 0.0222, 0.0420, -0.0500 - i * 0.0068)))
            o = cut(o, cyl(0.0042, 0.006, (sx * 0.0220, 0.0395, -0.0840), 'x', ch=0), cyl(0.0042, 0.006, (sx * 0.0220, 0.0360, 0.0640), 'x', ch=0))
    return o
def panels():
    def f(sx):
        o = ext([(0.0552, 0.0428, 0.0034), (0.0552, 0.0792, 0.0034), (-0.0256, 0.0792, 0.0034), (-0.0322, 0.0736, 0.0024), (-0.0322, 0.0564, 0.0034), (-0.0197, 0.0428, 0.0034)], 0.0022, sx * 0.0219, b=0.0005)
        if fine():
            for z in (): o = cut(o, ext([(z, 0.0480, 0.001), (z + 0.0040, 0.0480, 0.001), (z + 0.0100, 0.0560, 0.001), (z + 0.0060, 0.0560, 0.001)], 0.004, sx * 0.0228))
            for y, z in PSC: o = cut(o, cyl(0.0030, 0.0022, (sx * 0.0230, y, z), 'x', ch=0))
        return o
    return both_sides(f)
PSC = ((0.0745, 0.0505), (0.0475, 0.0505), (0.0480, -0.0165), (0.0735, -0.0265))
def screws(): return both_sides(lambda sx: join(*[hexhead(sx * 0.0218, y, z, 0.0025, 0.0016, sx) for y, z in PSC] + [hexhead(sx * 0.0204, 0.0395, -0.0840, 0.0036, 0.0026, sx), hexhead(sx * 0.0204, 0.0360, 0.0640, 0.0036, 0.0026, sx)]))
CLAW = (0.0600, -0.0380)
def claw():      # two fingers up in front of the string, one either side of the bolt's tail: they drop, and it goes
    f = lambda sx: ext([(-0.0330, 0.0570), (-0.0330, 0.0640, 0.002), (-0.0430, 0.0640, 0.001), (-0.0465, 0.0650, 0.001), (-0.0512, 0.0655, 0.001), (-0.0512, 0.0715, 0.0012), (-0.0545, 0.0715, 0.0010), (-0.0550, 0.0600, 0.002), (-0.0450, 0.0560, 0.002)], 0.0030, sx * 0.0066, b=0.0005)
    return join(f(-1), f(1), cyl(0.0032, 0.0162, (0, CLAW[0], CLAW[1]), 'x'))
SAFE = (0.0845, 0.0480)
def safety():      # a lever each side on one spindle: thumbed forward
    def f(sx):
        o = lathe([(0, 0), (0.0046, 0), (0.0046, 0.0022, 0.0005), (0, 0.0026)], (sx * 0.0216, SAFE[0] - 0.0035, SAFE[1]), 'x', rot=(0, 0 if sx > 0 else math.pi, 0))
        o = add(o, hull([(sx * (0.0222 + d), SAFE[0] - 0.0035 + y * k, SAFE[1] + z * k) for d, k in ((0, 1), (0.0024, 0.8)) for y, z in ((0.0030, 0.001), (-0.0030, 0.001), (0.0036, -0.0130), (-0.0006, -0.0135))], b=0.0004))
        if fine(): o = cut(o, *[box(0.0012, 0.0070, 0.0007, (sx * 0.0249, SAFE[0] - 0.0022, SAFE[1] - 0.0062 - i * 0.0015)) for i in range(3)])
        return o
    return both_sides(f)
def keeper():      # the leaf that holds the bolt down
    o = loft([[(x * w, y + dy, z) for x, dy in ((-1, 0), (1, 0), (1, 0.0009), (-1, 0.0009))] for z, y, w in catmull([(-0.0330, 0.0902, 0.0050), (-0.0440, 0.0896, 0.0050), (-0.0620, 0.0830, 0.0042), (-0.0850, 0.0755, 0.0034), (-0.0980, 0.0730, 0.0030), (-0.1060, 0.0748, 0.0030)], seg(6, 4, 2, 1))])
    return o
def keeperscrew(): return place(hexhead(0, 0, 0, 0.0026, 0.0018, 1), (0, 0.0918, -0.0385), (0, 0, math.pi / 2))
def rail_top(): return M.rail(0.0700, -0.0300)
def guard():
    z0, z1, y1 = -0.0880, -0.0165, 0.0052
    P = [(z0, 0.0330), (z0 + 0.0040, 0.0110), (z1 - 0.0300, y1), (z1 + 0.0020, 0.0330)] if S.Q == 2 else [(z0, 0.0330), (z0 + 0.0008, 0.0190), (z0 + 0.0040, 0.0110), (z0 + 0.0120, 0.0070), (z0 + 0.0330, y1), (z1 - 0.0220, y1 + 0.0006), (z1 - 0.0110, 0.0085), (z1 - 0.0040, 0.0150), (z1 + 0.0020, 0.0330)]
    c = smoothpath([(0, y, z) for z, y in P]); n = len(c); t = 0.0032; A = []; B = []
    for i, p in enumerate(c): d = (c[min(i + 1, n - 1)] - c[max(i - 1, 0)]).normalized(); m = Vector((0, d.z, -d.y)); A.append((p.z + m.z * t / 2, p.y + m.y * t / 2)); B.append((p.z - m.z * t / 2, p.y - m.y * t / 2))
    return ext(A + B[::-1], 0.0124, b=0.0009)

# ---- the deck: a groove down its middle for the bolt's lower vane, windows milled through its sides
def deck():
    o = runz([(-0.0120, 0.0300, 0.002), (0.0120, 0.0300, 0.002), (0.0160, 0.0340, 0.002), (0.0160, 0.0520, 0.002), (0.0150, 0.0560, 0.002), (0.0150, 0.0612, 0.0012), (0.0125, DECK, 0.0012), (-0.0125, DECK, 0.0012), (-0.0150, 0.0612, 0.0012), (-0.0150, 0.0560, 0.002), (-0.0160, 0.0520, 0.002), (-0.0160, 0.0340, 0.002)], -0.0460, -0.4200, b=0.0006)
    if S.Q == 2: return o
    o = cut(o, hull([(x, y, z) for x in (-0.0024, 0.0024) for y in (0.0520, 0.0700) for z in (-0.04, -0.43)]), hull([(x, y, z) for x, y in ((-0.0020, 0.0634), (0.0020, 0.0634), (-0.0050, 0.0665), (0.0050, 0.0665)) for z in (-0.04, -0.43)]))
    for i in range(5):
        z = -0.0870 - i * 0.0640
        if S.Q == 1 and i == 0: continue
        for sx in (-1, 1): o = cut(o, ext([(z + 0.0250, 0.0370, 0.003), (z + 0.0250, 0.0490, 0.003), (z - 0.0190, 0.0490, 0.003), (z - 0.0270, 0.0370, 0.003)], 0.0230, sx * 0.0165))
    if S.Q < 0:
        for sx in (-1, 1): o = cut(o, box(0.0012, 0.0008, 0.38, (sx * 0.0150, 0.0585, -0.23)), *[cyl(0.0022, 0.0030, (sx * 0.0152, 0.0545, -0.1190 - i * 0.0640), 'x', ch=0) for i in range(4)])
    return o
def strips(): return both_sides(lambda sx: box(0.0052, 0.0007, 0.3600, (sx * 0.0082, DECK + 0.0001, -0.2330), b=0.0002))      # (slippery strips for the string to run on)

# ---- the fore-end, its rubber sides, a ledge either side so no thumb's in the string's way
def foreend():
    G = [(-0.1580, 0.0130, 0.0240, 0.0285), (-0.1620, 0.0162, 0.0130, 0.0310), (-0.1740, 0.0176, 0.0030, 0.0315), (-0.1920, 0.0180, -0.0020, 0.0315), (-0.2200, 0.0180, -0.0038, 0.0315), (-0.2500, 0.0178, -0.0030, 0.0315), (-0.2780, 0.0180, -0.0038, 0.0315), (-0.3000, 0.0180, -0.0028, 0.0315), (-0.3180, 0.0174, 0.0036, 0.0315), (-0.3290, 0.0158, 0.0140, 0.0310), (-0.3330, 0.0125, 0.0245, 0.0285)]
    if S.Q == 2: G = [G[i] for i in (0, 2, 5, 8, 10)]
    elif S.Q < 1: G = catmull(G, seg(4, 2))
    o = loft([[(x, y, z) for x, y in superell(0, (a + b) / 2, hw, (b - a) / 2, 3.6, seg(88, 30, 16, 8))] for z, hw, a, b in G])
    if fine():
        for i in range(4): o = cut(o, box(0.0240, 0.0060, 0.0100, (0, -0.0030, -0.2200 - i * 0.0190), b=0.0020))
        o = cut(o, *[cyl(0.0034, 0.006, (0, 0.0060, z), 'y', ch=0) for z in (-0.1740, -0.3180)])
    return o
def foreside():
    def f(sx):
        o = ext([(-0.1840, 0.0250, 0.003), (-0.1880, 0.0060, 0.006), (-0.2000, 0.0030, 0.006), (-0.2920, 0.0030, 0.006), (-0.3060, 0.0070, 0.006), (-0.3100, 0.0250, 0.003)], 0.0034, sx * 0.0176, b=0.0012)
        if fine(): o = cut(o, *[box(0.0030, 0.0300, 0.0022, (sx * 0.0198, 0.0140, -0.1950 - i * 0.0090), rot=(0.5, 0, 0)) for i in range(12)])
        return o
    return both_sides(f)
def wings():
    def f(sx):
        o = runz([(sx * 0.0140, 0.0318), (sx * 0.0310, 0.0330, 0.003), (sx * 0.0362, 0.0385, 0.003), (sx * 0.0372, 0.0490, 0.0012), (sx * 0.0348, 0.0490, 0.0012), (sx * 0.0336, 0.0400, 0.003), (sx * 0.0300, 0.0358, 0.003), (sx * 0.0140, 0.0348)], -0.1700, -0.3220, b=0.0006)
        if S.Q == 2: return o
        for z, s in ((-0.1700, 1), (-0.3220, -1)): o = cut(o, hull([(sx * x, y, z + s * d) for x, y, d in ((0.0230, 0.02, 0.001), (0.0420, 0.02, 0.001), (0.0420, 0.06, 0.001), (0.0230, 0.06, 0.001), (0.0420, 0.02, -0.0140), (0.0420, 0.06, -0.0200))]))
        if fine(): o = cut(o, *[place(plan([(-0.0028, 0.0110, 0.0027), (0.0028, 0.0110, 0.0027), (0.0028, -0.0110, 0.0027), (-0.0028, -0.0110, 0.0027)], -0.01, 0.01), (sx * 0.0245, 0.0340, -0.2000 - i * 0.0300)) for i in range(4)])
        return o
    return both_sides(f)
def forescrews(): return join(*[place(hexhead(0, 0, 0, 0.0030, 0.0024, 1), (0, 0.0036, z), (0, 0, -math.pi / 2)) for z in (-0.1740, -0.3180)])

# ---- the front: one milled block, a tower each side for the limbs to sit in
LIMB0, LIMBQ, AXLE = (0.0340, -0.4580), (0.1224, -0.4392), (0.1750, -0.3720); LH, GAP = 0.0150, 0.0165      # (the limbs' line, seen from above; how deep each is, how far from the string's height)
def onlimb(t): a, b, c = [Vector(v) for v in (LIMB0, LIMBQ, AXLE)]; p = a * (1 - t) ** 2 + b * 2 * t * (1 - t) + c * t * t; d = ((b - a) * (1 - t) + (c - b) * t).normalized(); return p, d
def riser():
    o = ext([(-0.4100, 0.0290, 0.003), (-0.4100, 0.0625, 0.002), (-0.4740, 0.0625, 0.004), (-0.4800, 0.0500, 0.005), (-0.4760, 0.0230, 0.005), (-0.4240, 0.0200, 0.005)], 0.0540, b=0.0018)
    for sx in (-1, 1):
        F = [(0.0225, -0.4110), (0.0400, -0.4110), (0.0600, -0.4330), (0.0610, -0.4560), (0.0500, -0.4730), (0.0260, -0.4760), (0.0225, -0.4700)]; N = [(0.0225, -0.4230), (0.0300, -0.4230), (0.0440, -0.4360), (0.0450, -0.4530), (0.0380, -0.4640), (0.0250, -0.4650), (0.0225, -0.4620)]
        t = hull([(sx * x, y, z) for x, z in F for y in (0.0350, 0.0935)] + [(sx * x, y, z) for x, z in N for y in (0.0235, 0.1005)], b=0.0016, bs=seg(4, 2, 1, 1)); o = add(o, t)
    if S.Q == 2: return o
    for sx in (-1, 1):
        a = math.atan2(0.0188, 0.0884)
        for dy in (-GAP, GAP): o = cut(o, place(box(0.0600, LH + 0.0012, 0.0100, (0.0300, 0, 0), b=0.0006), (0.0340, YB + dy, -0.4575), (0, -a, 0)) if sx > 0 else place(box(0.0600, LH + 0.0012, 0.0100, (-0.0300, 0, 0), b=0.0006), (-0.0340, YB + dy, -0.4575), (0, a, 0)))
        o = cut(o, hull([(sx * x, y, z) for x, z in ((0.0320, -0.40), (0.0460, -0.40), (0.0490, -0.49), (0.0320, -0.49)) for y in (YB - 0.0070, YB + 0.0070)], b=0.0030))
        o = cut(o, hull([(sx * x, YB + y, z) for x, k in ((0.0530, 0), (0.0700, 1)) for y in (-0.0060 - k * 0.0012, 0.0060 + k * 0.0012) for z in (-0.4320 + k * 0.006, -0.4600 - k * 0.006)], b=0.0015)) if fine() else o
    o = cut(o, hull([(x, y, z) for x in (-0.0024, 0.0024) for y in (0.0520, 0.0700) for z in (-0.40, -0.49)]), hull([(x, y, z) for x, y in ((-0.0020, 0.0624), (0.0020, 0.0624), (-0.0060, 0.0665), (0.0060, 0.0665)) for z in (-0.40, -0.49)]))
    if fine():
        for sx in (-1, 1):
            o = cut(o, hull([(sx * x, y, z) for x in (0.0080, 0.0220) for y in (0.0290, 0.0520) for z in (-0.4690, -0.49)], b=0.003), ext([(-0.4260, 0.0310, 0.004), (-0.4620, 0.0310, 0.004), (-0.4560, 0.0430, 0.003), (-0.4320, 0.0430, 0.003)], 0.0060, sx * 0.0600))
            for dy in (-GAP, GAP): o = cut(o, cyl(0.0052, 0.0040, (sx * 0.0420, YB + dy, -0.4755), ch=0))
            o = cut(o, ext([(-0.4290, 0.0910, 0.002), (-0.4600, 0.0910, 0.002), (-0.4600, 0.0960, 0.002), (-0.4290, 0.0960, 0.002)], 0.1, 0)) if False else o
            o = cut(o, *[hull([(sx * x, y + q * k, z - q * k) for x, k in ((0.0480, 0), (0.0640, 0.0022)) for y, z, q in ((YB + 0.0270 * v, -0.4370, 0), (YB + 0.0270 * v, -0.4540, 0), (YB + 0.0325 * v, -0.4400, 0), (YB + 0.0325 * v, -0.4510, 0))], b=0.0012) for v in (-1, 1)])
            continue
            o = cut(o, place(plan([(-0.0045, 0.0130, 0.003), (0.0045, 0.0130, 0.003), (0.0070, -0.0130, 0.003), (-0.0060, -0.0130, 0.003)], -0.0020, 0.0020), (sx * 0.0325, 0.1005, -0.4440)))
    return o
def caps():      # the lid on each tower, bolted down: its own colour
    return both_sides(lambda sx: cut(place(plan([(-0.0085, 0.0195, 0.003), (0.0000, 0.0195, 0.003), (0.0125, 0.0070, 0.003), (0.0130, -0.0100, 0.003), (0.0060, -0.0195, 0.003), (-0.0085, -0.0200, 0.003)][::1 if sx > 0 else 1], 0, 0.0034, b=0.0007) if sx > 0 else plan([(0.0085, 0.0195, 0.003), (0.0085, -0.0200, 0.003), (-0.0060, -0.0195, 0.003), (-0.0130, -0.0100, 0.003), (-0.0125, 0.0070, 0.003), (0.0000, 0.0195, 0.003)][::-1], 0, 0.0034, b=0.0007), (sx * 0.0325, 0.1002, -0.4440)),
        plan([(sx * 0.0270 - 0.0020, -0.4370, 0.0015), (sx * 0.0270 + 0.0020, -0.4370, 0.0015), (sx * 0.0270 + 0.0020, -0.4510, 0.0015), (sx * 0.0270 - 0.0020, -0.4510, 0.0015)], 0.1022, 0.1060)))
def capscrews(): return both_sides(lambda sx: join(*[place(hexhead(0, 0, 0, 0.0028, 0.0020, 1), (sx * x, 0.1030, z), (0, 0, math.pi / 2)) for x, z in ((0.0300, -0.4285), (0.0395, -0.4440), (0.0310, -0.4595))]))
def limbbolts(): return both_sides(lambda sx: join(*[place(hexhead(0, 0, 0, 0.0046, 0.0050, 1), (sx * 0.0420, YB + dy, -0.4745), (0, math.pi / 2, 0)) for dy in (-GAP, GAP)]))
def limbwashers(): return both_sides(lambda sx: join(*[lathe([(0.0030, -0.4745), (0.0062, -0.4745), (0.0062, -0.4732), (0.0030, -0.4732)], (sx * 0.0420, YB + dy, 0), ring=True, n=seg(48, 14)) for dy in (-GAP, GAP)]))
def bumpers(): return both_sides(lambda sx: lathe([(0, -0.4150), (0.0036, -0.4150), (0.0036, -0.3960), (0, -0.3960)], (sx * 0.0320, YB, 0)))      # (what the string's stopped by)
def bumpertips():
    def f(sx):
        o = lathe([(0, -0.3990), (0.0062, -0.3990, 0.001), (0.0066, -0.3900), (0.0062, -0.3830, 0.0015), (0, -0.3825)], (sx * 0.0320, YB, 0), n=seg(64, 20, 10))
        return cut(o, *[groove(0.0068, 0.0006, (sx * 0.0320, YB, -0.3955 + i * 0.0025)) for i in range(3)]) if S.Q < 0 else o
    return both_sides(f)
def cablerod(): return cyl(0.0030, 0.0760, (0, 0.0160, -0.3860))
def cablepost(): 
    o = hull([(x, y, z) for x in (-0.0065, 0.0065) for y, z in ((0.0100, -0.4170), (0.0100, -0.4290), (0.0240, -0.4150), (0.0240, -0.4330))], b=0.0014); return o
def rodend(): return lathe([(0, -0.3510), (0.0048, -0.3510, 0.0008), (0.0048, -0.3460, 0.0010), (0, -0.3460)], (0, 0.0160, 0))
def slide():
    o = box(0.0200, 0.0110, 0.0130, (0, 0.0160, -0.3920), b=0.0018)
    if fine(): o = cut(o, *[box(0.0030, 0.0200, 0.0026, (sx * 0.0090, 0.0160 + d, -0.3920 - sx * 0.0020), b=0.0005) for sx, d in ((-1, 0.004), (1, -0.004))], cyl(0.0032, 0.03, (0, 0.0160, -0.39), ch=0))
    return o

# ---- the limbs: glass and carbon, pressed in layers. Two a side, drawn right back
def limbseg(sx, i):
    t0, t1 = i / 4, (i + 1) / 4 + (0.006 if i < 3 else 0.045); L = []; k = seg(10, 5, 1, 1); nc = seg(5, 2, 0, 0)
    for dy in (-GAP, GAP):
        R = []
        for j in range(k + 1):
            t = t0 + (t1 - t0) * j / k; p, d = onlimb(t); n = Vector((-d.y, d.x)); u = t; th = (0.0092 - 0.0030 * math.sin(min(1, u) * math.pi) ** 0.8 + (0.0030 * max(0, (u - 0.85) / 0.19))) / 2; h = (LH - 0.0022 * math.sin(min(1, u * 1.1) * math.pi)) / 2
            if u > 1.02: th *= 1 - (u - 1.02) / 0.025 * 0.3
            r = 0.0012; c = []
            for a, b, a0 in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)):
                for q in range(nc + 1): an = (a0 + (q / nc if nc else 0.5)) * math.pi / 2; c.append((a * (th - r) + math.cos(an) * r, b * (h - r) + math.sin(an) * r))
            R.append([(sx * (p.x + n.x * a), YB + dy + b, p.y + n.y * a) for a, b in c])
        L.append(loft(R))
    return join(*L)
def limbtips():      # a collar where the axle goes through
    return lambda sx: join(*[lathe([(0.0032, -0.0078), (0.0064, -0.0078, 0.0005), (0.0064, 0.0078, 0.0005), (0.0032, 0.0078)], (sx * AXLE[0], YB + dy, AXLE[1]), 'y', ring=True, n=seg(64, 20, 9)) for dy in (-GAP, GAP)])
def axle(sx):
    o = lathe([(0, -0.0262), (0.0030, -0.0262, 0.0006), (0.0030, 0.0262, 0.0006), (0, 0.0262)], (sx * AXLE[0], YB, AXLE[1]), 'y')
    if fine():
        for s in (-1, 1): o = add(o, lathe([(0.0020, s * 0.0250 - 0.0004), (0.0054, s * 0.0250 - 0.0004), (0.0054, s * 0.0250 + 0.0004), (0.0020, s * 0.0250 + 0.0004)], (sx * AXLE[0], YB, AXLE[1]), 'y', ring=True))
    return o
CR = 0.0275      # (the string's groove in the cam)
def cam(sx):
    X, Z = AXLE; n = seg(96, 36, 14, 8); P = [(sx * (X + math.cos(a) * (0.0285 + 0.0010 * math.cos(a * 2))), Z + math.sin(a) * (0.0285 + 0.0010 * math.cos(a * 2))) for a in [i / n * math.tau for i in range(n)]]
    o = plan(P if sx > 0 else P[::-1], YB - 0.0046, YB + 0.0046, b=0.0006 if S.Q < 1 else 0)
    if S.Q == 2: return o
    if S.Q < 1: o = cut(o, torus(0.0296, 0.0021, (sx * X, YB, Z), 'y', n=seg(96, 36), m=seg(14, 5)))
    for i, (r0, r1, a0, a1) in enumerate(((0.0115, 0.0225, 0.35, 1.55), (0.0115, 0.0225, 2.05, 3.25), (0.0115, 0.0225, 3.75, 4.65), (0.0130, 0.0225, 5.15, 5.95))):
        m = seg(10, 5, 2); Q = [(sx * (X + math.cos(a) * r1), Z + math.sin(a) * r1, 0.0015) for a in [a0 + (a1 - a0) * j / m for j in range(m + 1)]] + [(sx * (X + math.cos(a) * r0), Z + math.sin(a) * r0, 0.0015) for a in [a1 - (a1 - a0) * j / m for j in range(m + 1)]]
        o = cut(o, plan(Q if sx > 0 else Q[::-1], YB - 0.01, YB + 0.01))
    return o
def module(sx):      # the smaller wheel bolted on below it, that the cables wind on to
    X, Z = AXLE; n = seg(72, 36, 12); P = [(sx * (X - 0.003 + math.cos(a) * (0.0170 + 0.0030 * math.cos(a - 0.6))), Z + 0.002 + math.sin(a) * (0.0150 + 0.0030 * math.cos(a - 0.6))) for a in [i / n * math.tau for i in range(n)]]
    o = plan(P if sx > 0 else P[::-1], YB - 0.0086, YB - 0.0047, b=0.0005 if S.Q < 1 else 0)
    if fine():
        for a in (0.9, 2.9, 4.9): o = cut(o, cyl(0.0032, 0.0016, (sx * (X - 0.003 + math.cos(a) * 0.0115), YB - 0.0086, Z + 0.002 + math.sin(a) * 0.0105), 'y', ch=0))
        o = cut(o, *[cyl(0.0016, 0.02, (sx * (X - 0.003 + math.cos(a) * 0.0120), YB - 0.0066, Z + 0.002 + math.sin(a) * 0.0105), 'y', ch=0) for a in (0.1, 1.9, 3.8)])
    return o
def camtop(sx):      # a ring on top, three screws and the two pegs the string's ends loop over
    X, Z = AXLE; L = [lathe([(0.0032, 0.0046), (0.0088, 0.0046), (0.0088, 0.0072, 0.0006), (0.0032, 0.0072)], (sx * X, YB, Z), 'y', ring=True)]
    return join(*L)
def camscrews(sx):
    X, Z = AXLE; L = [place(hexhead(0, 0, 0, 0.0024, 0.0020, 1), (sx * (X + math.cos(a) * 0.0165), YB + 0.0050, Z + math.sin(a) * 0.0165), (0, 0, math.pi / 2)) for a in (1.80, 3.50, 6.30 - 1.42)]
    L += [lathe([(0, 0.0044), (0.0022, 0.0044), (0.0022, 0.0070), (0.0034, 0.0074, 0.0004), (0.0034, 0.0086, 0.0005), (0, 0.0088)], (sx * (X + math.cos(a) * 0.0250), YB, Z + math.sin(a) * 0.0250), 'y') for a in (2.55, 5.50)]
    if S.Q == 0: kill(*L); L = [lathe([(0, 0), (0.0024, 0), (0.0024, 0.0020), (0, 0.0020)], (sx * (X + math.cos(a) * 0.0165), YB + 0.0040, Z + math.sin(a) * 0.0165), 'y', n=12) for a in (1.80, 3.50, 6.30 - 1.42)] + [lathe([(0.0022, 0.0044), (0.0022, 0.0070), (0.0034, 0.0074), (0.0034, 0.0086), (0, 0.0088)], (sx * (X + math.cos(a) * 0.0250), YB, Z + math.sin(a) * 0.0250), 'y', n=12) for a in (2.55, 5.50)]
    return join(*L)

# ---- the string and the cables: straight runs. The string leaves the back of each cam's groove; the serving's the wrapped bit the bolt's tail clips on
def tangent(C, N, r):      # (where a line from N touches a wheel at C, on its outer, back side)
    d = Vector((C[0] - N[0], C[1] - N[1])); L = d.length; a = math.atan2(d.y, d.x) + math.asin(r / L); l = math.sqrt(L * L - r * r); return (N[0] + math.cos(a) * l, N[1] + math.sin(a) * l)
NOCK = (0.0, ZL - 0.0010); TAN = tangent(AXLE, NOCK, CR)
def run(a, b, r): return sweep([a, b], r, n=seg(16, 7, 4, 3), up=(0, 1, 0.02))
def string(sx): return run((sx * TAN[0], YB, TAN[1]), (sx * 0.0100, YB, NOCK[1] + 0.0100 * (TAN[1] - NOCK[1]) / TAN[0]), 0.0017)
def stringwrap(sx):      # its thicker ends, where it's bound
    a = Vector((sx * TAN[0], YB, TAN[1])); b = Vector((0, YB, NOCK[1])); return run(a, a.lerp(b, 0.20), 0.0021)
def wound(sx):      # what's wound round the cam
    X, Z = AXLE; a0 = math.atan2(TAN[1] - Z, TAN[0] - X); n = seg(40, 18, 6); return sweep([(sx * (X + math.cos(a) * CR), YB, Z + math.sin(a) * CR) for a in [a0 + 1.0 - j / n * 5.0 for j in range(n + 1)]], 0.0017, n=seg(12, 6, 4), up=(0, 1, 0))
def serving(sx): a = Vector((0, YB, NOCK[1])); b = Vector((sx * TAN[0], YB, TAN[1])); return run(a, a.lerp(b, 0.20), 0.0022)
def knot(): return lathe([(0, -0.0034), (0.0024, -0.0030, 0.0008), (0.0024, 0.0030, 0.0008), (0, 0.0034)], (0, YB, NOCK[1]), 'x', n=seg(32, 12, 6))
CAB = [((0.1640, YB - 0.0066, -0.3850), (0.0090, 0.0200, -0.3930)), ((AXLE[0], YB - 0.0285, AXLE[1]), (0.0090, 0.0125, -0.3910))]
def cable(sx, i): a, b = CAB[i]; return run((sx * a[0], a[1], a[2]), (sx * b[0], b[1], b[2]), 0.0014)
def cableends(sx):      # a bound eye over the axle's end
    return lathe([(0.0030, -0.0300), (0.0052, -0.0300, 0.0008), (0.0052, -0.0268, 0.0008), (0.0030, -0.0268)], (sx * AXLE[0], YB, AXLE[1]), 'y', ring=True)

# ---- the foot's loop
STIR = [(-0.0300, 0.0330, -0.4700), (-0.0345, 0.0310, -0.4860), (-0.0415, 0.0265, -0.5120), (-0.0400, 0.0210, -0.5400), (-0.0270, 0.0160, -0.5600), (0, 0.0140, -0.5665), (0.0270, 0.0160, -0.5600), (0.0400, 0.0210, -0.5400), (0.0415, 0.0265, -0.5120), (0.0345, 0.0310, -0.4860), (0.0300, 0.0330, -0.4700)]
def stirrup(): return sweep(smoothpath(STIR, seg(8, 5, 2, 1)), 0.0042, n=seg(24, 12, 6, 4), up=(0, 1, 0))
def stirsleeve():
    c = smoothpath(STIR, seg(14, 8, 3, 1)); m = len(c) // 2; k = len(c) // 6; o = sweep(c[m - k:m + k + 1], 0.0060, n=seg(28, 14, 6, 4), up=(0, 1, 0))
    return o
def stirlugs(): return both_sides(lambda sx: add(lathe([(0, -0.4760), (0.0062, -0.4760), (0.0062, -0.4850, 0.0010), (0.0050, -0.4865), (0, -0.4865)], (sx * 0.0325, 0.0322, 0)), hexhead(sx * 0.0385, 0.0322, -0.4805, 0.0022, 0.0016, sx)) if fine() else lathe([(0, -0.4760), (0.0062, -0.4760), (0.0062, -0.4850), (0, -0.4865)], (sx * 0.0325, 0.0322, 0)))

# ---- the stock: moulded round a thumbhole, a soft comb, a pad that slides in and out
def stock():
    O = [(0.0740, 0.0900, 0.002), (0.1560, 0.0900, 0.010), (0.1900, 0.0940, 0.020), (0.2960, 0.0945, 0.006), (0.3040, 0.0880, 0.004), (0.3040, -0.0590, 0.006), (0.2950, -0.0665, 0.006), (0.2300, -0.0440, 0.030), (0.1350, -0.0060, 0.030), (0.0960, 0.0120, 0.010), (0.0740, 0.0300, 0.002)]
    o = ext(O, 0.0390, b=0.0050, bs=seg(7, 3, 1, 1)); o = cut(o, ext([(0.1000, 0.0690, 0.010), (0.2820, 0.0720, 0.012), (0.2860, -0.0380, 0.012), (0.2380, -0.0240, 0.030), (0.1460, 0.0120, 0.030), (0.1080, 0.0300, 0.010)], 0.06))
    if S.Q == 2: return o
    if fine():
        for sx in (-1, 1):
            o = cut(o, ext([(0.1120, 0.0155, 0.004), (0.1420, -0.0010, 0.006), (0.2300, -0.0350, 0.010), (0.2860, -0.0520, 0.005), (0.2860, -0.0580, 0.003), (0.2280, -0.0400, 0.010), (0.1380, -0.0040, 0.010), (0.1080, 0.0120, 0.005)], 0.0026, sx * 0.0195))
            o = cut(o, ext([(0.0790, 0.0420, 0.003), (0.0790, 0.0840, 0.003), (0.0930, 0.0840, 0.004), (0.0930, 0.0420, 0.004)], 0.0026, sx * 0.0195))
            o = cut(o, *[cyl(0.0019, 0.006, (sx * 0.0190, -0.0120 + i * 0.0115, 0.2950), 'x', ch=0) for i in range(6 if S.Q < 0 else 0)])
    return o
def comb():
    o = ext([(0.1560, 0.0720, 0.002), (0.1560, 0.0880, 0.006), (0.1740, 0.0985, 0.014), (0.2780, 0.1000, 0.010), (0.2880, 0.0920, 0.005), (0.2880, 0.0740, 0.002)], 0.0440, b=0.0068, bs=seg(7, 4, 1, 1))
    o = cut(o, box(0.0386, 0.0240, 0.16, (0, 0.0780, 0.222))) if S.Q < 2 else o
    if fine():
        for sx in (-1, 1): o = cut(o, *[box(0.0030, 0.0016, 0.0960 - i * 0.004, (sx * 0.0223, 0.0850 - i * 0.0040, 0.2230), b=0.0005) for i in range(3)])
    return o
def combscrews(): return both_sides(lambda sx: join(*[hexhead(sx * 0.0222, 0.0800, z, 0.0028, 0.0016, sx) for z in (0.1700, 0.2740)]))
def plate(): return ext([(0.3036, 0.0860, 0.004), (0.3070, 0.0860, 0.001), (0.3070, -0.0630, 0.001), (0.3036, -0.0630, 0.004)], 0.0400, b=0.0008)
def pad():
    o = ext([(0.3068, 0.0885, 0.003), (0.3220, 0.0900, 0.006), (0.3240, 0.0400, 0.04), (0.3225, 0.0000, 0.05), (0.3260, -0.0620, 0.006), (0.3068, -0.0665, 0.004)], 0.0430, b=0.0052, bs=seg(6, 3, 1, 1))
    if fine():
        for i in range(16): o = cut(o, box(0.0330, 0.0026, 0.0030, (0, -0.0480 + i * 0.0080, 0.3250)))
        for sx in (-1, 1): o = cut(o, *[box(0.0030, 0.13, 0.0014, (sx * 0.0215, 0.0120, z)) for z in (0.3110, 0.3145)])
    return o
def stud(): return lathe([(0, 0), (0.0046, 0), (0.0046, 0.0024, 0.0006), (0.0034, 0.0032), (0.0034, 0.0080, 0.0010), (0, 0.0084)], (0, -0.0535, 0.2700), 'y', rot=(math.pi - 0.30, 0, 0))
LOOP = (0, -0.0605, 0.2722)
def loop(): return torus(0.0088, 0.0015, (0, LOOP[1] - 0.0085, LOOP[2]), 'x', n=seg(64, 26, 12), m=seg(16, 8, 5))

# ---- the scope: its tube, the bell, the eyepiece, three turrets, two rings
def scopetube():
    o = lathe([(0.0110, -0.1120), (0.0196, -0.1120, 0.0005), (0.0205, -0.1110, 0.0004), (0.0205, -0.1040), (0.0198, -0.1034), (0.0198, -0.1016), (0.0205, -0.1010), (0.0205, -0.0880, 0.005), (0.0140, -0.0680, 0.010), (0.0127, -0.0620, 0.004), (0.0127, 0.0780, 0.003), (0.0146, 0.0850, 0.002), (0.0146, 0.0900), (0.0110, 0.0900)], (0, YS, 0), ring=True, n=seg(128, 34, 16, 7))
    if S.Q == 2: return o
    if S.Q == 1: return join(box(0.0268, 0.0268, 0.0330, (0, YS, ZT)), lathe([(0, -0.1000), (0.0182, -0.1000), (0.0184, -0.1120), (0.0205, -0.1120), (0.0205, -0.0880), (0.0140, -0.0680), (0.0127, -0.0620), (0.0127, 0.0780), (0.0146, 0.0850), (0.0146, 0.0920), (0, 0.0920)], (0, YS, 0), n=18))
    o = cut(o, lathe([(0, -0.13), (0.0182, -0.13), (0.0182, -0.0960), (0.0110, -0.0920), (0, -0.0920)], (0, YS, 0)))
    b = box(0.0268, 0.0268, 0.0330, (0, YS, ZT), b=0.0060, bs=seg(6, 4, 2)); o = add(o, b, cyl(0.0096, 0.0060, (0, YS + 0.0145, ZT), 'y'), cyl(0.0096, 0.0060, (0.0145, YS, ZT), 'x'), cyl(0.0092, 0.0060, (-0.0145, YS, ZT), 'x')); return o
def eyepiece(): return lathe([(0.0125, 0.1080), (0.0168, 0.1080, 0.0005), (0.0172, 0.1092), (0.0172, 0.1240, 0.0015), (0.0162, 0.1280, 0.0010), (0.0142, 0.1280), (0.0142, 0.1245), (0.0125, 0.1245)], (0, YS, 0), ring=True)
def zoom():
    o = lathe([(0.0125, 0.0902), (0.0166, 0.0902, 0.0006), (0.0166, 0.1075, 0.0006), (0.0125, 0.1075)], (0, YS, 0), ring=True)
    if fine():
        for i in range(22 if S.Q < 0 else 18): a = i / (22 if S.Q < 0 else 18) * math.tau; o = cut(o, place(box(0.0014, 0.0015, 0.0110, (0.0170, 0, 0.1005)), (0, YS, 0), (0, 0, a)))
    return add(o, place(hull([(x, y, z) for x, k in ((0.0160, 1), (0.0240, 0.7)) for y in (-0.0025 * k, 0.0025 * k) for z in (0.1005 - 0.0045 * k, 0.1005 + 0.0045 * k)], b=0.0007), (0, YS, 0), (0, 0, 2.6))) if S.Q < 2 else o
def turret(r, t):
    if S.Q > 0: return lathe([(0, 0), (r, 0), (r, t, 0.0006), (0, t)], (0, 0, 0), n=seg(24, 24, 10))
    return add(lathe([(0, 0), (r * 0.94, 0), (r * 0.94, t * 0.42), (r * 0.9, t * 0.45), (0, t * 0.45)], (0, 0, 0)), place(knurled(r, t * 0.58, 28, 0.0006), (0, 0, t * 0.42)))
def turret_top(): return place(turret(0.0098, 0.0110), (0, YS + 0.0168, ZT), (-math.pi / 2, 0, 0))
def turret_side(): return place(turret(0.0098, 0.0100), (0.0168, YS, ZT), (0, math.pi / 2, 0))
def turret_left(): return place(turret(0.0088, 0.0085), (-0.0168, YS, ZT), (0, -math.pi / 2, 0))
RZ = (-0.0180, 0.0560)
def rings():
    L = []
    for z in RZ:
        o = box(0.0240, 0.0170, 0.0150, (0, TOP + 0.0050, z), b=0.0011)
        if S.Q == 1: L += [o, lathe([(0.0120, z - 0.0075), (0.0163, z - 0.0075), (0.0163, z + 0.0075), (0.0120, z + 0.0075)], (0, YS, 0), ring=True), box(0.0420, 0.0084, 0.0130, (0, YS, z))]; continue
        if S.Q < 2:
            o = add(o, lathe([(0.0100, z - 0.0075), (0.0163, z - 0.0075, 0.0006), (0.0163, z + 0.0075, 0.0006), (0.0100, z + 0.0075)], (0, YS, 0), ring=True), box(0.0420, 0.0084, 0.0130, (0, YS, z), b=0.0009))
            o = cut(o, cyl(0.0126, 0.05, (0, YS, z), ch=0), runz([(-0.0108, TOP - 0.009), (0.0108, TOP - 0.009), (0.0108, TOP - 0.0032), (0.0084, TOP - 0.0002), (-0.0084, TOP - 0.0002), (-0.0108, TOP - 0.0032)], z + 0.05, z - 0.05))
            if fine(): o = cut(o, *[box(0.0100, 0.0007, 0.03, (sx * 0.0210, YS, z)) for sx in (-1, 1)])
        L.append(o)
    return join(*L)
def ringbolts():
    L = []
    for z in RZ: L += [place(hexhead(0, 0, 0, 0.0020, 0.0022, 1), (sx * 0.0186, YS + 0.0050, z + d), (0, 0, math.pi / 2)) for sx in (-1, 1) for d in (-0.0036, 0.0036)] + [hexhead(0.0128, TOP + 0.0006, z, 0.0034, 0.0028, 1)]
    return join(*L)
def glass_front(): return lathe([(0, -0.1030), (0.0182, -0.1005), (0.0182, -0.0985), (0, -0.0985)], (0, YS, 0), n=seg(96, 48, 14, 7))
def glass_back(): return lathe([(0, 0.1215), (0.0132, 0.1215), (0.0132, 0.1228), (0, 0.1242)], (0, YS, 0), n=seg(72, 36, 12, 7))

# ---- the bolt: a carbon shaft, the nock, three vanes on a slight twist, a broadhead with three blades let into it
def shaft(): return lathe([(0, -0.0560), (0.0045, -0.0560), (0.0045, -0.4440), (0, -0.4440)], (0, YB, 0), n=seg(64, 28, 10, 5))
def nock():
    o = lathe([(0, -0.0470), (0.0030, -0.0470, 0.0006), (0.0046, -0.0505, 0.001), (0.0046, -0.0560), (0.0050, -0.0565), (0.0050, -0.0590), (0, -0.0590)], (0, YB, 0), n=seg(48, 24, 8))
    return cut(o, box(0.03, 0.0044, 0.0080, (0, YB, -0.0455), b=0.0010)) if fine() else o
def vanes(who):
    L = []
    for a in ((math.pi,) if who == 0 else (math.pi / 3, -math.pi / 3)):
        P = [(-0.0740, 0.0042), (-0.0740, 0.0120, 0.003), (-0.0790, 0.0146, 0.004), (-0.0860, 0.0150, 0.006), (-0.1180, 0.0108, 0.020), (-0.1420, 0.0060, 0.010), (-0.1480, 0.0042)]
        o = add(ext(P, 0.0009, b=0.0002), ext([(-0.0725, 0.0040), (-0.0725, 0.0052, 0.0004), (-0.1500, 0.0052, 0.0004), (-0.1500, 0.0040)], 0.0030, b=0.0004)) if fine() else ext(P, 0.0010)
        L.append(place(o, (0, YB, 0), (0, 0, a)))
    return join(*L)
def ferrule():
    o = lathe([(0, -0.4400), (0.0050, -0.4400, 0.0004), (0.0050, -0.4470, 0.0006), (0.0042, -0.4480), (0.0042, -0.4610, 0.002), (0.0026, -0.4700, 0.003), (0.0003, -0.4780), (0, -0.4780)], (0, YB, 0), n=seg(56, 26, 8, 5))
    if fine(): o = cut(o, *[place(box(0.0030, 0.0036, 0.0120, (0, 0.0046, -0.4710), rot=(0.34, 0, 0)), (0, YB, 0), (0, 0, k * math.tau / 3 + math.pi / 3)) for k in range(3)], *[groove(0.0051, 0.0004, (0, YB, -0.4420 - i * 0.0016)) for i in range(3 if S.Q < 0 else 0)])
    return o
def blades():
    L = []
    for k in range(3):
        o = ext([(-0.4470, 0.0030), (-0.4470, 0.0110), (-0.4490, 0.0142, 0.0006), (-0.4690, 0.0030)], 0.0008, b=0.00025)
        if S.Q < 1: o = cut(o, ext([(-0.4495, 0.0055, 0.001), (-0.4495, 0.0098, 0.001), (-0.4590, 0.0055, 0.001)], 0.01))
        L.append(place(o, (0, YB, 0), (0, 0, k * math.tau / 3)))
    return join(*L)

def side(f): return [lambda sx=sx: f(sx) for sx in (-1, 1)]
LI = {(s, i): (lambda sx=sx, i=i: limbseg(sx, i)) for s, sx in (('l', -1), ('r', 1)) for i in range(4)}
tips = limbtips()
# ---- from across the room: the few that need a shape of their own
def far(fn):
    full = globals()[fn.__name__.replace('_far', '')]; globals()[full.__name__] = lambda *a: fn(*a) if S.Q == 2 else full(*a)
@far
def riser_far(): return join(box(0.05, 0.03, 0.06, (0, 0.047, -0.445)), *[hull([(sx * x, y, z) for x, z in ((0.0225, -0.4110), (0.0410, -0.4110), (0.0610, -0.4440), (0.0480, -0.4750), (0.0225, -0.4750)) for y in (0.0280, 0.0990)]) for sx in (-1, 1)])
@far
def scopetube_far(): return lathe([(0, -0.1120), (0.0205, -0.1120), (0.0205, -0.0880), (0.0127, -0.0640), (0.0127, 0.0850), (0.0170, 0.0950), (0.0170, 0.1270), (0, 0.1270)], (0, YS, 0), n=7)
@far
def stock_far(): return cut(ext([(0.0740, 0.0900), (0.3040, 0.0900), (0.3040, -0.0640), (0.2300, -0.0440), (0.0960, 0.0120), (0.0740, 0.0300)], 0.0390), ext([(0.1040, 0.0690), (0.2840, 0.0720), (0.2840, -0.0360), (0.1040, 0.0340)], 0.06))
@far
def pad_far(): return box(0.0430, 0.1540, 0.0170, (0, 0.0115, 0.3155))
@far
def comb_far(): return hull([(x, y, z) for x in (-0.022, 0.022) for y, z in ((0.0760, 0.1560), (0.0985, 0.1740), (0.0995, 0.2860), (0.0760, 0.2880))])
@far
def rings_far(): return join(*[box(0.0240, 0.0300, 0.0150, (0, TOP + 0.0060, z)) for z in RZ])
@far
def rail_top_far(): return box(0.0205, 0.0075, 0.1000, (0, TOP - 0.0040, 0.0200))
@far
def foreend_far(): return hull([(x, y, z) for x in (-0.0178, 0.0178) for y, z in ((0.0310, -0.1580), (0.0310, -0.3320), (-0.0030, -0.2960), (-0.0030, -0.1920))])
@far
def deck_far(): return box(0.0310, 0.0330, 0.4000, (0, 0.0468, -0.2450))
@far
def guard_far(): return join(box(0.0124, 0.0032, 0.0640, (0, 0.0068, -0.0520)), box(0.0124, 0.0270, 0.0032, (0, 0.0190, -0.0860)))
@far
def turret_top_far(): return box(0.0190, 0.0200, 0.0190, (0, YS + 0.0200, ZT))
PIECES = [
    ('boxbody', boxbody, 'anod', 'body', 2), ('panels', panels, 'anod2', 'body', 1), ('screws', screws, 'bright', 'body', 0), ('claw', claw, 'bolt', 'claw', 0), ('safety', safety, 'phos', 'safety', 1), ('keeper', keeper, 'blued', 'keeper', 1), ('keeperscrew', keeperscrew, 'bright', 'body', 0), ('rail_top', rail_top, 'anod', 'body', 2), ('guard', guard, 'anod2', 'body', 2), ('trigger', M.trigger, 'bolt', 'trigger', 1),
    ('grip', M.grip, 'poly', 'body', 2), ('gripcap', M.gripcap, 'poly2', 'body', 0),
    ('deck', deck, 'anod', 'body', 2), ('strips', strips, 'bare', 'body', 1), ('foreend', foreend, 'poly', 'body', 2), ('foreside', foreside, 'rubber', 'body', 1), ('wings', wings, 'poly2', 'body', 1), ('forescrews', forescrews, 'bright', 'body', 0),
    ('riser', riser, 'anod2', 'body', 2), ('caps', caps, 'redan', 'body', 1), ('capscrews', capscrews, 'bolt', 'body', 0), ('limbbolts', limbbolts, 'bright', 'body', 0), ('limbwashers', limbwashers, 'bare', 'body', 0), ('bumpers', bumpers, 'bare', 'body', 1), ('bumpertips', bumpertips, 'rubber', 'body', 1), ('cablerod', cablerod, 'bright', 'body', 1), ('cablepost', cablepost, 'anod', 'body', 1), ('rodend', rodend, 'poly2', 'body', 0), ('slide', slide, 'white', 'slide', 1),
    ('limb_l0', LI['l', 0], 'limb', 'limb_l0', 2), ('limb_l1', LI['l', 1], 'limb', 'limb_l1', 2), ('limb_l2', LI['l', 2], 'limb', 'limb_l2', 2), ('limb_l3', LI['l', 3], 'limb', 'limb_l3', 2), ('limb_r0', LI['r', 0], 'limb', 'limb_r0', 2), ('limb_r1', LI['r', 1], 'limb', 'limb_r1', 2), ('limb_r2', LI['r', 2], 'limb', 'limb_r2', 2), ('limb_r3', LI['r', 3], 'limb', 'limb_r3', 2),
    ('tips_l', lambda: tips(-1), 'phos', 'limb_l3', 1), ('tips_r', lambda: tips(1), 'phos', 'limb_r3', 1), ('axle_l', lambda: axle(-1), 'bright', 'limb_l3', 1), ('axle_r', lambda: axle(1), 'bright', 'limb_r3', 1),
    ('cam_l', lambda: cam(-1), 'anod', 'cam_l', 2), ('cam_r', lambda: cam(1), 'anod', 'cam_r', 2), ('module_l', lambda: module(-1), 'redan', 'cam_l', 1), ('module_r', lambda: module(1), 'redan', 'cam_r', 1), ('camtop_l', lambda: camtop(-1), 'redan', 'cam_l', 1), ('camtop_r', lambda: camtop(1), 'redan', 'cam_r', 1), ('camscrews_l', lambda: camscrews(-1), 'bright', 'cam_l', 0), ('camscrews_r', lambda: camscrews(1), 'bright', 'cam_r', 0), ('wound_l', lambda: wound(-1), 'string', 'limb_l3', 1), ('wound_r', lambda: wound(1), 'string', 'limb_r3', 1),
    ('string_l', lambda: string(-1), 'string', 'str_lb', 2), ('string_r', lambda: string(1), 'string', 'str_rb', 2), ('wrap_l', lambda: stringwrap(-1), 'serve', 'str_lb', 0), ('wrap_r', lambda: stringwrap(1), 'serve', 'str_rb', 0), ('serving_l', lambda: serving(-1), 'serve', 'str_lb', 1), ('serving_r', lambda: serving(1), 'serve', 'str_rb', 1), ('knot', knot, 'serve', 'serve', 0),
    ('cable_l0', lambda: cable(-1, 0), 'string', 'cab_l0b', 1), ('cable_l1', lambda: cable(-1, 1), 'string', 'cab_l1b', 1), ('cable_r0', lambda: cable(1, 0), 'string', 'cab_r0b', 1), ('cable_r1', lambda: cable(1, 1), 'string', 'cab_r1b', 1), ('cabend_l', lambda: cableends(-1), 'serve', 'limb_l3', 0), ('cabend_r', lambda: cableends(1), 'serve', 'limb_r3', 0),
    ('stirrup', stirrup, 'phos', 'body', 2), ('stirsleeve', stirsleeve, 'rubber', 'body', 1), ('stirlugs', stirlugs, 'anod', 'body', 1),
    ('stock', stock, 'poly', 'body', 2), ('comb', comb, 'rubber', 'body', 2), ('combscrews', combscrews, 'bright', 'body', 0), ('plate', plate, 'anod', 'body', 1), ('pad', pad, 'rubber', 'body', 2), ('stud', stud, 'bright', 'body', 0), ('loop', loop, 'bright', 'loop', 1),
    ('scopetube', scopetube, 'optic', 'body', 2), ('eyepiece', eyepiece, 'optic', 'body', 1), ('zoom', zoom, 'optic2', 'zoom', 1), ('turret_top', turret_top, 'optic', 'turret_top', 2), ('turret_side', turret_side, 'optic', 'turret_side', 1), ('turret_left', turret_left, 'optic', 'turret_left', 1), ('rings', rings, 'anod', 'body', 2), ('ringbolts', ringbolts, 'bright', 'body', 0), ('glass_front', glass_front, 'glassF', 'body', 1), ('glass_back', glass_back, 'glassB', 'body', 1),
    ('shaft', shaft, 'carbon', 'mag', 2), ('nock', nock, 'orange', 'mag', 1), ('vane_w', lambda: vanes(0), 'vanew', 'mag', 2), ('vane_y', lambda: vanes(1), 'vaney', 'mag', 2), ('ferrule', ferrule, 'bolt', 'mag', 1), ('blades', blades, 'bright', 'mag', 1),
]
# WHAT MOVES (monstor.py says what each word means)
P4 = [onlimb(i / 4)[0] for i in range(4)]
BONES = {
    'body': {}, 'mag': {'alone': True, 'apart': True}, 'trigger': {'at': (0, 0.0392, -0.0472)}, 'claw': {'at': (0, *CLAW), 'apart': True}, 'safety': {'at': (0, SAFE[0] - 0.0035, SAFE[1])}, 'keeper': {'at': (0, 0.0900, -0.0385), 'apart': True}, 'slide': {'apart': True}, 'serve': {'at': (0, YB, NOCK[1]), 'apart': True}, 'loop': {'at': LOOP, 'apart': True},
    'zoom': {'at': (0, YS, 0)}, 'turret_top': {'at': (0, YS + 0.0168, ZT)}, 'turret_side': {'at': (0.0168, YS, ZT)}, 'turret_left': {'at': (-0.0168, YS, ZT)},
}
for s, sx in (('l', -1), ('r', 1)):
    for i in range(4): BONES[f'limb_{s}{i}'] = {'at': (sx * P4[i].x, YB, P4[i].y), 'on': f'limb_{s}{i - 1}' if i else None}
    BONES['cam_' + s] = {'at': (sx * AXLE[0], YB, AXLE[1]), 'on': f'limb_{s}3', 'apart': True}
    BONES['str_' + s] = {'at': (sx * TAN[0], YB, TAN[1])}; BONES['str_' + s + 'b'] = {'at': (sx * TAN[0], YB, TAN[1]), 'on': 'str_' + s, 'apart': True}
    for i in (0, 1): a = CAB[i][0]; BONES[f'cab_{s}{i}'] = {'at': (sx * a[0], a[1], a[2])}; BONES[f'cab_{s}{i}b'] = {'at': (sx * a[0], a[1], a[2]), 'on': f'cab_{s}{i}', 'apart': True}
lean.all(globals(), ('grip', 'foreend', 'comb', 'stock', 'pad'))
