# THE GRENADE LAUNCHER, piece by piece (shape.py has the tools, scotch_look.py what it's made of and how it's worn).
# Made up: a cast frame with a round plate behind a fat four-hole cylinder that swings out to the left on an arm, a short rifled barrel in a slotted sleeve.
# The grip, the trigger, the dot and the sliding stock are the ASSAULT RIFLE's own (monstor.py), the front grip the MINIGUN's (gravy.py)
from shape import *
import shape as S, monstor as M, gravy as V
YB, TOP = 0.075, 0.122                      # the bore's height, the rail's top: the game's own numbers, as are the muzzle (-0.48), the sight (0.162) and the butt (0.27)
M.TOP, M.SY, M.SZ = TOP, 0.162, -0.03
hexhead, knurled = M.hexhead, M.knurled
both_sides = lambda f: join(*[f(sx) for sx in (-1, 1)])
CY, CZ, RC, CR = 0.041, -0.150, 0.034, 0.0605      # the cylinder's middle, how far out its holes are, how fat it is
HNG = (-0.0450, -0.0080)                    # the arm's hinge, down its left side
moved = lambda f, dy, dz: place(f(), (0, dy, dz))
ACYL = (0, CY, 0)
FRONT = (0, -math.pi / 2, 0)

# ---- the frame: the block over the grip, the round plate behind the cylinder, the strap over it, the front plate
def receiver():
    o = ext([(0.0650, 0.1140, 0.005), (-0.0840, 0.1140), (-0.0840, 0.0350), (0.0340, 0.0350, 0.010), (0.0650, 0.0560, 0.008)], 0.0500, b=0.0034, bs=seg(6, 3, 1))
    if S.Q == 2: return o
    if S.Q < 1:
        for sx in (-1, 1): o = cut(o, ext([(0.0560, 0.0620, 0.004), (0.0560, 0.1000, 0.004), (-0.0560, 0.1000, 0.004), (-0.0640, 0.0900, 0.004), (-0.0640, 0.0560, 0.004), (-0.0560, 0.0480, 0.004), (0.0300, 0.0480, 0.006)], 0.0030, sx * 0.0252)); o = add(o, ext([(0.0200, 0.0680, 0.003), (0.0200, 0.0920, 0.003), (-0.0480, 0.0920, 0.003), (-0.0480, 0.0680, 0.003)], 0.0040, sx * 0.0232, b=0.0010))
        o = cut(o, box(0.0100, 0.03, 0.0420, (0, 0.0330, -0.0520)))
    return o
def disc(r, z0, z1, c=ACYL, n=None, b=0.0016): return lathe([(0, z1), (r, z1, b), (r, z0, b), (0, z0)], c, n=n or seg(144, 56, 26, 11))
def backplate():
    o = disc(0.0655, -0.0830, -0.0935); o = add(o, runz([(-0.0230, 0.0600), (0.0230, 0.0600), (0.0230, 0.1140, 0.004), (-0.0230, 0.1140, 0.004)], -0.0830, -0.0935, b=0.0010)); o = add(o, cyl(0.0076, 0.0105, (*HNG, -0.08825), n=seg(40, 18, 8), ch=0.0008))
    if S.Q < 1:
        o = add(o, lathe([(0.0560, -0.0800), (0.0625, -0.0800, 0.001), (0.0625, -0.0850), (0.0560, -0.0850)], ACYL, ring=True, n=seg(144, 56)))
        for i in range(7): a = math.radians(200 + i * 23.3); o = cut(o, lathe([(0, -0.1), (0.0052, -0.1), (0.0052, -0.07), (0, -0.07)], (math.cos(a) * 0.0455, CY + math.sin(a) * 0.0455, 0), n=seg(40, 14)))
    return o
def strap():
    o = box(0.0400, 0.0120, 0.1200, (0, 0.1085, CZ), b=0.0020)
    return cut(o, *[box(0.0030, 0.0050, 0.0300, (sx * 0.0200, 0.1085, CZ + d), b=0.0010) for sx in (-1, 1) for d in (-0.0340, 0.0060, 0.0400)]) if S.Q < 1 else o
def frontplate():
    o = runz([(0.0240, 0.1140, 0.003), (0.0345, 0.1000, 0.006), (0.0345, 0.0580, 0.012), (0.0170, 0.0400, 0.010), (0.0170, 0.0230, 0.010), (-0.0170, 0.0230, 0.010), (-0.0170, 0.0400, 0.010), (-0.0345, 0.0580, 0.012), (-0.0345, 0.1000, 0.006), (-0.0240, 0.1140, 0.003)], -0.2090, -0.2220, b=0.0016)
    return o
def frontbolts(): return join(*[place(hexhead(0, 0, 0, 0.0030, 0.0030, 1), (x, y, -0.2226), (0, math.pi / 2, 0)) for x, y in ((-0.0275, 0.1000), (0.0275, 0.1000), (-0.0270, 0.0560), (0.0270, 0.0560))] + [hexhead(sx * 0.0203, 0.1085, z, 0.0026, 0.0018, sx) for sx in (-1, 1) for z in (-0.1000, -0.2030)])
def pins(): return join(*[hexhead(sx * 0.0250, y, z, 0.0036, 0.0020, sx) for sx in (-1, 1) for y, z in ((0.0480, -0.0350), (0.0560, 0.0420), (0.1040, -0.0720), (0.1040, 0.0550))])
def belly(): return ext([(0.0360, 0.0280, 0.003), (0.0360, 0.0380), (-0.0880, 0.0380), (-0.0880, 0.0280, 0.003), (-0.0800, 0.0220, 0.003), (-0.0060, 0.0220, 0.004), (0.0020, 0.0280, 0.004)], 0.0280, b=0.0016)

# ---- the arm it swings on, its hinge pin, the cylinder: four holes, four flutes, a ratchet on its back
def arm():
    H = (*HNG, 0); z0, z1 = -0.2068, -0.2110
    o = hull([(HNG[0] + math.cos(a) * 0.0070, HNG[1] + math.sin(a) * 0.0070, z) for a in [i / 8 * math.tau for i in range(8)] for z in (z0, z1)] + [(math.cos(a) * 0.0120, CY + math.sin(a) * 0.0120, z) for a in [i / 10 * math.tau for i in range(10)] for z in (z0, z1)], b=0.0006)
    return add(o, cyl(0.0040, 0.1180, (*HNG, -0.1500), n=seg(28, 12, 6)), cyl(0.0068, 0.0120, (*HNG, -0.2080), n=seg(36, 16, 8), ch=0.0008))
def axle(): return lathe([(0, -0.0950), (0.0075, -0.0950), (0.0075, -0.2110), (0, -0.2110)], ACYL, n=seg(32, 14, 6))
ANG = [math.pi / 2 - i * math.pi / 2 for i in range(4)]; CH = [(math.cos(a) * RC, CY + math.sin(a) * RC) for a in ANG]
def drum():
    z0, z1 = -0.0960, -0.2050; o = lathe([(0, z0), (CR - 0.002, z0, 0.0010), (CR, z0 - 0.0030, 0.001), (CR, z1 + 0.0060, 0.003), (CR - 0.0030, z1, 0.001), (0, z1)], ACYL, n=seg(144, 64, 28, 11))
    if S.Q == 2: return o
    o = cut(o, *[cyl(0.0205, 0.2, (x, y, CZ), ch=0, n=seg(80, 30, 12)) for x, y in CH])
    for a in ANG:
        b = a + math.pi / 4; o = cut(o, place(lathe([(0, -0.1180), (0.0060, -0.1185), (0.0130, -0.1280), (0.0130, -0.30), (0, -0.30)], (0, 0, 0), n=seg(64, 20, 8)), (math.cos(b) * 0.0655, CY + math.sin(b) * 0.0655, 0)))      # (the flutes, scooped)
        if S.Q < 1: o = cut(o, place(box(0.0060, 0.0100, 0.0100, (CR, 0, -0.1010), b=0.001), ACYL, (0, 0, a + 0.33)))
    return o
def ratchet():
    o = lathe([(0.0075, -0.0945), (0.0120, -0.0945), (0.0120, -0.0975), (0.0075, -0.0975)], ACYL, ring=True, n=seg(48, 20, 10)); return cut(o, *[place(box(0.0050, 0.0034, 0.0030, (0.0110, 0, -0.0945)), ACYL, (0, 0, i / 4 * math.pi)) for i in range(8)]) if S.Q < 1 else o
def round40(x, y, zb, part):
    c = (x, y, 0); n = seg(64, 26, 11, 6)
    if part == 'case': return lathe([(0, zb), (0.0208, zb, 0.0006), (0.0208, zb - 0.0026, 0.0004), (0.0188, zb - 0.0032), (0.0188, zb - 0.0044), (0.0196, zb - 0.0052), (0.0196, zb - 0.0480), (0, zb - 0.0480)], c, n=n)
    if part == 'cap': return lathe([(0, zb + 0.0002), (0.0046, zb + 0.0002, 0.0002), (0.0046, zb - 0.001), (0, zb - 0.001)], c, n=seg(28, 12, 6))
    if part == 'band': return lathe([(0.0150, zb - 0.0478), (0.0200, zb - 0.0478, 0.0004), (0.0200, zb - 0.0530, 0.0004), (0.0150, zb - 0.0530)], c, ring=True, n=n)
    return lathe([(0, zb - 0.0520), (0.0194, zb - 0.0520), (0.0194, zb - 0.0700), (0.0186, zb - 0.0780, 0.006), (0.0155, zb - 0.0845), (0.0110, zb - 0.0890), (0.0055, zb - 0.0914), (0, zb - 0.0920)], c, n=n)
ZR = -0.0970
def cases(): return join(*[round40(x, y, ZR, 'case') for x, y in CH])
def caps(): return join(*[round40(x, y, ZR, 'cap') for x, y in CH])
def nose(i): return round40(*CH[i], ZR, 'nose')
def band(i): return round40(*CH[i], ZR, 'band')
TURN = 1.5
RX, RY = math.cos(TURN) * RC, math.sin(TURN) * RC      # (the one in the hand, built where the hole it goes in is once the cylinder's swung out)
def one(part): return round40(RX, RY, 0.0, part)
def catch():      # the thumb button that lets it swing
    o = ext([(-0.0700, 0.0820, 0.003), (-0.0700, 0.0960, 0.003), (-0.0480, 0.0960, 0.003), (-0.0480, 0.0820, 0.003)], 0.0050, -0.0272, b=0.0012); return cut(o, *[box(0.0030, 0.02, 0.0012, (-0.0300, 0.0890, -0.0660 + i * 0.0028)) for i in range(6)]) if fine() else o

# ---- the barrel: fat, short, six lands twisting down it; the sleeve round it, slotted; the grip under it
def barrel():
    o = lathe([(0.0207, -0.2220), (0.0262, -0.2220), (0.0262, -0.4560), (0.0276, -0.4590, 0.001), (0.0276, -0.4780, 0.0016), (0.0240, -0.4800, 0.001), (0.0222, -0.4800), (0.0207, -0.4770)], (0, YB, 0), ring=True, n=seg(128, 48, 22, 10)) if S.Q < 2 else lathe([(0, -0.2220), (0.0268, -0.2220), (0.0268, -0.4800), (0.0207, -0.4800), (0.0200, -0.4500), (0, -0.4500)], (0, YB, 0), n=10)
    return o
def bore(): return lathe([(0.0209, -0.2400), (0.0201, -0.2400), (0.0201, -0.4755), (0.0209, -0.4755)][::-1], (0, YB, 0), ring=True, n=seg(128, 40, 16)) if S.Q < 2 else None
def boreend(): return cyl(0.0203, 0.0020, (0, YB, -0.2420), n=seg(48, 20, 10), ch=0)
def barrelnut(): o = lathe([(0.0220, -0.2200), (0.0320, -0.2200), (0.0320, -0.2310, 0.0014), (0.0220, -0.2310)], (0, YB, 0), ring=True, n=seg(96, 40, 20, 10)); return cut(o, *[place(box(0.0060, 0.0070, 0.0140, (0.0325, 0, -0.2280)), (0, YB, 0), (0, 0, i / 10 * math.tau)) for i in range(10)]) if S.Q < 1 else o
def sleeve():
    o = runz([(-0.0352, 0.0400, 0.016), (0.0352, 0.0400, 0.016), (0.0352, 0.1140, 0.006), (-0.0352, 0.1140, 0.006)], -0.2310, -0.4000, b=0.0020, bs=seg(4, 2, 1))
    if S.Q == 2: return o
    o = cut(o, lathe([(0, -0.1), (0.0285, -0.1), (0.0285, -0.5), (0, -0.5)], (0, YB, 0), n=seg(128, 40, 18)))
    Z = [-0.2560 - i * 0.0330 for i in range(4)]
    o = cut(o, *[ext([(z, 0.0720, 0.0055), (z - 0.0240, 0.0720, 0.0055), (z - 0.0240, 0.0840, 0.0055), (z, 0.0840, 0.0055)], 0.12) for z in Z])
    if S.Q < 1: o = cut(o, *[ext([(z - 0.0060, 0.0960, 0.003), (z - 0.0180, 0.0960, 0.003), (z - 0.0180, 0.1020, 0.003), (z - 0.0060, 0.1020, 0.003)], 0.0060, sx * 0.0352) for z in Z for sx in (-1, 1)], *[ext([(z - 0.0060, 0.0560, 0.003), (z - 0.0180, 0.0560, 0.003), (z - 0.0180, 0.0620, 0.003), (z - 0.0060, 0.0620, 0.003)], 0.0060, sx * 0.0352) for z in Z for sx in (-1, 1)])
    return o
def sleevebolts(): return join(*[hexhead(sx * 0.0352, y, z, 0.0032, 0.0022, sx) for sx in (-1, 1) for y, z in ((0.1060, -0.2400), (0.1060, -0.3910), (0.0520, -0.2400), (0.0520, -0.3910))])
def vmount(): o = ext([(-0.2980, 0.0420), (-0.3430, 0.0420), (-0.3390, 0.0240, 0.003), (-0.3030, 0.0240, 0.003)], 0.0300, b=0.0016); return o
def vgrip(): return moved(V.vgrip, 0.0030, -0.2050)
def rail(): return M.rail(0.0620, -0.3900)
SAFE = (0.0620, 0.0260)
def safety():
    y, z = SAFE; L = lambda sx: add(lathe([(0, 0), (0.0058, 0), (0.0058, 0.0026, 0.0005), (0, 0.0030)], (sx * 0.0248, y, z), 'x', rot=(0, 0 if sx > 0 else math.pi, 0)), hull([(sx * xx, y + a, z + b) for xx, k in ((0.0254, 1), (0.0292, 0.8)) for a, b in ((0.0040 * k, 0), (-0.0040 * k, 0), (0.0026 * k, -0.0185), (-0.0026 * k, -0.0185))], b=0.0007))
    o = both_sides(L); return cut(o, *[box(0.07, 0.01, 0.0008, (0.0, y, z - 0.0110 - i * 0.0020)) for i in range(4)]) if S.Q < 0 else o
DY, DZ = 0.0050, -0.0300

PIECES = [
    ('receiver', receiver, 'od', 'body', 2), ('backplate', backplate, 'od', 'body', 2), ('strap', strap, 'od', 'body', 2), ('frontplate', frontplate, 'od', 'body', 2), ('frontbolts', frontbolts, 'bright', 'body', 0), ('pins', pins, 'bright', 'body', 1), ('belly', belly, 'phos', 'body', 2),
    ('arm', arm, 'bare', 'act', 1), ('axle', axle, 'bare', 'act', 1), ('drum', drum, 'park', 'drum', 2), ('ratchet', ratchet, 'bare', 'drum', 0), ('cases', cases, 'case', 'cases', 1), ('caps', caps, 'brass', 'cases', 0),
    ('nose_0', lambda: nose(0), 'egg', 'nose_0', 1), ('nose_1', lambda: nose(1), 'egg', 'nose_1', 1), ('nose_2', lambda: nose(2), 'egg', 'nose_2', 1), ('nose_3', lambda: nose(3), 'egg', 'nose_3', 1),
    ('catch', catch, 'phos', 'latch', 1), ('safety', safety, 'phos', 'safety', 1), ('trigger', M.trigger, 'bright', 'trigger', 1), ('guard', M.guard, 'phos', 'body', 2), ('grip', M.grip, 'poly', 'body', 2), ('gripcap', M.gripcap, 'poly', 'body', 0),
    ('barrel', barrel, 'blued', 'body', 2), ('bore', lambda: bore() or boreend(), 'bare', 'body', 2), ('boreend', boreend, 'dark', 'body', 1), ('barrelnut', barrelnut, 'phos', 'body', 1), ('sleeve', sleeve, 'od', 'body', 2), ('sleevebolts', sleevebolts, 'bright', 'body', 0), ('vmount', vmount, 'phos', 'body', 1), ('vgrip', vgrip, 'poly', 'body', 2), ('rail', rail, 'anod', 'body', 2),
    ('dottube', M.dottube, 'optic', 'body', 2), ('mount', M.mount, 'optic', 'body', 2), ('turret_top', M.turret_top, 'optic', 'body', 1), ('turret_side', M.turret_side, 'optic', 'body', 1), ('dimmer', M.dimmer, 'rubber', 'body', 1), ('glass_front', M.glass_front, 'glassF', 'body', 2), ('glass_back', M.glass_back, 'glassB', 'body', 2), ('mountlever', M.mountlever, 'phos', 'body', 1), ('mountbolts', M.mountbolts, 'bright', 'body', 0),
    ('stocktube', lambda: moved(M.stocktube, DY, DZ), 'anod', 'body', 2), ('nut', lambda: moved(M.nut, DY, DZ), 'phos', 'body', 1), ('endplate', lambda: moved(M.endplate, DY, DZ), 'phos', 'body', 1), ('loop', lambda: moved(M.loop, DY, DZ), 'bright', 'loop', 1),
    ('stock', lambda: moved(M.stock, DY, DZ), 'poly', 'stock', 2), ('stocklever', lambda: moved(M.stocklever, DY, DZ), 'poly', 'stock', 1), ('leverpin', lambda: moved(M.leverpin, DY, DZ), 'bright', 'stock', 0), ('pad', lambda: moved(M.pad, DY, DZ), 'rubber', 'stock', 2),
    ('onecase', lambda: one('case'), 'case', 'mag', 1), ('onecap', lambda: one('cap'), 'brass', 'mag', 0), ('onenose', lambda: one('nose'), 'egg', 'mag', 1),
]
BONES = {
    'body': {}, 'mag': {'alone': True, 'apart': True}, 'act': {'at': (*HNG, CZ), 'alone': True, 'apart': True}, 'drum': {'at': (0, CY, CZ), 'on': 'act', 'alone': True, 'apart': True}, 'cases': {'at': (0, CY, CZ), 'on': 'drum', 'alone': 3, 'apart': True},
    'nose_0': {'at': (*CH[0], CZ), 'on': 'cases', 'alone': True, 'apart': True}, 'nose_1': {'at': (*CH[1], CZ), 'on': 'cases', 'alone': True, 'apart': True}, 'nose_2': {'at': (*CH[2], CZ), 'on': 'cases', 'alone': True, 'apart': True}, 'nose_3': {'at': (*CH[3], CZ), 'on': 'cases', 'alone': True, 'apart': True},
    'latch': {}, 'safety': {'at': (0, *SAFE)}, 'trigger': {'at': (0, *M.TRG)}, 'stock': {'apart': True, 'alone': True}, 'loop': {'at': (M.LOOP[0], M.LOOP[1] + DY, M.LOOP[2] + DZ), 'apart': True},
}
