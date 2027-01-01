# THE MACHINE PISTOL, piece by piece: the 9MM PISTOL (ketchup.py) with more on it: a lightened slide with its barrel showing, a ported block
# on the barrel's end, a lever to choose how it fires, a grip out front, a funnel at the foot and a magazine twice as long (brown_look.py: what it's made of)
from shape import *
import shape as S, ketchup as K
K.V.update(comp=True, mag=0.05, vgrip=True, selector=True)
YB = K.YB
def slide():
    o = K.slide()
    if S.Q == 2: return o
    for sx in (-1, 1):      # windows cut through its shoulders, leaning like its grooves: the barrel's seen through them
        for i in range(3 if S.Q < 1 else 2): z = (-0.0985 if S.Q < 1 else -0.1000) + i * (0.0085 if S.Q < 1 else 0.0125) - 0.0005; w = 0.0024 if S.Q < 1 else 0.0038; o = cut(o, hull([(sx * xx, yy, z + s * w + (yy - 0.0620) * 0.10) for xx, yy in ((0.0040, 0.0735), (0.0035, 0.0580), (0.0160, 0.0735), (0.0160, 0.0600)) for s in (-1, 1)], b=0.0006 if fine() else 0))
    return add(o, lathe([(0, 0), (0.0050, 0), (0.0050, 0.0024, 0.0004), (0, 0.0024)], (-0.0108, 0.0510, 0.0345), 'x', rot=(0, math.pi, 0)))      # (a round boss for the lever)
SEL = (0.0510, 0.0345)
def selector():
    y, z = SEL; o = lathe([(0, 0), (0.0042, 0), (0.0042, 0.0014, 0.0004), (0.0016, 0.0016), (0.0014, 0.0011), (0, 0.0011)], (-0.0130, y, z), 'x', rot=(0, math.pi, 0))
    o = add(o, hull([(-0.0134, y + a, z + b) for a, b in ((0.0030, 0), (-0.0030, 0), (0.0015, -0.0110), (-0.0015, -0.0110))] + [(-0.0152, y + a, z + b) for a, b in ((0.0022, -0.001), (-0.0022, -0.001), (0.0011, -0.0106), (-0.0011, -0.0106))] + [(-0.0166, y + a, z - 0.0098) for a in (0.0009, -0.0009)], b=0.0004))
    return cut(o, *[box(0.0016, 0.006, 0.0006, (-0.0164, y, z - 0.0070 - i * 0.0013)) for i in range(3)]) if fine() else o
def comp():      # screwed to the barrel: a block the slide's own shape, gas let out through its top and sides
    o = runz([(-0.0108, 0.0430, 0.0014), (0.0108, 0.0430, 0.0014), (0.0118, 0.0450, 0.001), (0.0118, 0.0628, 0.0022), (0.0090, 0.0700, 0.0014), (0.0066, 0.0712, 0.001), (-0.0066, 0.0712, 0.001), (-0.0090, 0.0700, 0.0014), (-0.0118, 0.0628, 0.0022), (-0.0118, 0.0450, 0.001)], -0.1446, -0.1726, b=0.0010)
    if S.Q == 2: return o
    o = cut(o, hull([(x, y, z) for x in (-0.02, 0.02) for y, z in ((0.0420, -0.1560), (0.0420, -0.1740), (0.0480, -0.1740))]))      # (its chin cut away)
    o = cut(o, cyl(0.0058, 0.06, (0, YB, -0.1600), ch=0))
    for i in range(2):
        z = -0.1535 - i * 0.0092; o = cut(o, hull([(x, y, z + s * w) for x, w in ((-0.0062, 0.0024), (0.0062, 0.0024)) for y in (0.0560, 0.0740) for s in (-1, 1)], b=0.0008 if S.Q < 1 else 0))
        for sx in (-1, 1): o = cut(o, hull([(sx * x, y + yy, z + s * 0.0022) for x in (0.0040, 0.0160) for y, yy in ((0.0500, 0), (0.0600, 0)) for s in (-1, 1)], b=0.0008 if S.Q < 1 else 0))
    if fine(): o = cut(o, *[box(0.0006, 0.0300, 0.0006, (sx * 0.0119, 0.0560, -0.1478)) for sx in (-1, 1)])
    return o
def compsleeve(): return lathe([(0.00460, -0.1420), (0.00585, -0.1420), (0.00585, -0.1490), (0.00460, -0.1490)], (0, YB, 0), ring=True)
def comptip(): return lathe([(0.0048, -0.1690), (0.0062, -0.1690), (0.0062, -0.1735, 0.0006), (0.0054, -0.1735, 0.0004), (0.0048, -0.1722)], (0, YB, 0), ring=True)
def compscrew(): return join(*[lathe([(0, -0.0005), (0.0015, -0.0005), (0.0015, 0.0005, 0.0002), (0.0008, 0.0006), (0.0008, 0.0001), (0, 0.0001)], (sx * 0.0118, 0.0470, -0.1495), 'x', rot=(0, 0 if sx > 0 else math.pi, 0), n=seg(28, 12)) for sx in (-1, 1)])

# ---- the grip out front: a clamp round the frame's rail, a stubby moulded handle under it, waisted for two fingers
VZ = -0.1055
def vclamp():
    o = runz([(-0.0086, 0.0125, 0.001), (0.0086, 0.0125, 0.001), (0.0124, 0.0160, 0.0015), (0.0124, 0.0246, 0.0010), (0.0106, 0.0252, 0.0006), (-0.0106, 0.0252, 0.0006), (-0.0124, 0.0246, 0.0010), (-0.0124, 0.0160, 0.0015)], VZ + 0.0128, VZ - 0.0128, b=0.0008)
    if S.Q == 2: return o
    return cut(o, runz([(-0.0092, 0.0204), (0.0092, 0.0204), (0.0106, 0.0220), (0.0106, 0.0232), (0.0084, 0.0252), (0.0084, 0.03), (-0.0084, 0.03), (-0.0084, 0.0252), (-0.0106, 0.0232), (-0.0106, 0.0220)], VZ + 0.02, VZ - 0.02))
def vbolt():
    o = lathe([(0, 0), (0.0034, 0), (0.0034, 0.0024, 0.0004), (0.0016, 0.0024), (0.0016, 0.0010), (0, 0.0010)], (0.0122, 0.0190, VZ), 'x', n=seg(48, 20, 8)); return join(o, lathe([(0, 0), (0.0028, 0), (0.0028, 0.0016), (0, 0.0016)], (-0.0122, 0.0190, VZ), 'x', rot=(0, math.pi, 0), n=6))
def vgrip():
    R = [(0.0140, 0.0104, 0.0112), (0.0100, 0.0106, 0.0114), (0.0030, 0.0098, 0.0104), (-0.0060, 0.0096, 0.0102), (-0.0150, 0.0104, 0.0110), (-0.0220, 0.0108, 0.0114), (-0.0265, 0.0104, 0.0110), (-0.0290, 0.0088, 0.0092)]; R = R if S.Q < 2 else [R[0], R[3], R[5], R[7]]
    o = loft([[(x, y, z + VZ + (0.014 - y) * 0.06) for x, z in superell(0, 0, hw, hd, 2.5, seg(72, 32, 14, 8))] for y, hw, hd in R])
    if S.Q < 1:
        for i in range(6): y = 0.0040 - i * 0.0048; o = cut(o, cut(cyl(0.02, 0.0013, (0, y, VZ), 'y', ch=0), cyl(0.0098 + (0.0006 if i > 2 else 0), 0.01, (0, y, VZ + 0.0005), 'y', ch=0)))
    return o
def funnel():      # a metal mouth round the foot of the grip, so a new magazine finds its way in
    n = seg(72, 40, 16, 8); g = K.GRIP; R = lambda y, k: [(x, y, z) for x, z in superell(0, 0.0192 + (-0.0620 - y) * 0.25, 0.0145 + k, 0.0240 + k, 3.3, n)]
    o = place(loft([R(-0.0560, 0.0006), R(-0.0590, 0.0015), R(-0.0670, 0.0026), R(-0.0694, 0.0030), R(-0.0704, 0.0022)] if S.Q < 2 else [R(-0.0560, 0.0006), R(-0.0704, 0.0026)]), (0, 0, 0), (0, 0, 0)); o = cut(o, hull([(x, y, z) for x in (-0.03, 0.03) for y, z in ((-0.0520, -0.02), (-0.0610, 0.06), (-0.04, -0.02), (-0.04, 0.06))]))
    if S.Q == 2: return o
    o = cut(o, K.gripform(-0.0004)); return cut(o, place(plan([(-0.0110, -0.0172, 0.0066), (0.0110, -0.0172, 0.0066), (0.0110, 0.0172, 0.002), (-0.0110, 0.0172, 0.002)], -0.10, 0.03), (0, -0.0170, 0.0092), (-0.255, 0, 0)))
def magfoot():
    y = 0.0270 - K.LM(); n = seg(64, 36, 14, 8); R = lambda y, k: [(x, y, z) for x, z in superell(0, 0.0005, 0.0128 - k, 0.0186 - k, 4.0, n)]
    o = loft([R(y + 0.0030, 0.0010), R(y + 0.0022, 0.0002), R(y, 0.0), R(y - 0.0065, 0.0), R(y - 0.0088, 0.0006), R(y - 0.0098, 0.0022)] if S.Q < 2 else [R(y + 0.003, 0), R(y - 0.0098, 0.001)])
    if fine(): o = cut(o, *[box(0.0300, 0.0009, 0.0300, (sx * 0.0272, y - 0.0012 - i * 0.0022, 0.0005)) for sx in (-1, 1) for i in range(3)], cyl(0.0022, 0.003, (0, y - 0.0096, 0.0005), 'y', ch=0))
    return K._m(o)
PIECES = [
    ('slide', slide, 'slide', 'act', 2), ('extractor', K.extractor, 'phos', 'act', 0), ('rearsight', K.rearsight, 'phos', 'act', 2), ('frontsight', K.frontsight, 'phos', 'act', 2), ('dots', K.dots, 'glow', 'act', 1), ('backplate', K.backplate, 'slide', 'act', 1), ('striker', K.striker, 'bright', 'act', 0),
    ('hammer', K.hammer, 'phos', 'hammer', 1),
    ('barrel', K.barrel, 'gold', 'barrel', 2), ('chamber', K.chamber, 'gold', 'barrel', 0), ('rod', K.rod, 'bright', 'body', 1), ('spring', K.spring, 'bright', 'body', 1),
    ('frame', K.frame, 'poly', 'body', 2), ('backstrap', K.backstrap, 'poly2', 'body', 1), ('plate', K.plate, 'bright', 'body', 1), ('rails', K.rails, 'bright', 'body', 0), ('sear', K.sear, 'phos', 'body', 1), ('pins', K.pins, 'phos', 'body', 1),
    ('trigger', K.trigger, 'phos', 'trigger', 2), ('trigblade', K.trigblade, 'poly2', 'trigblade', 0), ('slidestop', K.slidestop, 'phos', 'slidestop', 1), ('takedown', K.takedown, 'phos', 'body', 1), ('magbutton', K.magbutton, 'poly2', 'magbutton', 1),
    ('mag', K.magbody, 'magsteel', 'mag', 2), ('magfoot', magfoot, 'poly2', 'mag', 2), ('follower', K.follower, 'followr', 'mag', 0), ('brass', K.brass, 'brass', 'mag', 1), ('head', K.head, 'copper', 'mag', 1),
    ('selector', selector, 'red', 'selector', 1), ('comp', comp, 'phos', 'barrel', 2), ('compsleeve', compsleeve, 'gold', 'barrel', 0), ('comptip', comptip, 'bright', 'barrel', 1), ('compscrew', compscrew, 'bright', 'barrel', 0),
    ('vclamp', vclamp, 'anod', 'body', 2), ('vbolt', vbolt, 'bright', 'body', 1), ('vgrip', vgrip, 'poly2', 'body', 2), ('funnel', funnel, 'anod', 'body', 2),
]
BONES = {**K.BONES, 'selector': {'at': (-0.0130, *SEL), 'on': 'act'}}
