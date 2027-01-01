# THE ROCKET LAUNCHER, piece by piece (shape.py has the tools, rpg_look.py what it's made of and how it's worn).
# Made up: a painted steel tube with a fatter middle, wooden hand guards round it banded in steel, a burnt bell on the back, a leaf sight that folds,
# and a fat rocket sat in the front. The grip and trigger are the ASSAULT RIFLE's (monstor.py), the scope the BATTLE RIFLE's (baguette.py), the front grip the MINIGUN's (gravy.py)
from shape import *
import shape as S, monstor as M, baguette as B, gravy as V
YT, TOP = 0.080, 0.122                      # the tube's height, the rail's top: the game's own numbers, as are the sight (0.154), the front grip and the rocket's nose (-0.906)
M.TOP = TOP
hexhead = M.hexhead
T = (0, YT, 0); R = lambda: seg(120, 44, 20, 10)
moved = lambda f, dy, dz: place(f(), (0, dy, dz))
SC = lambda f: (lambda: moved(f, 0.0240, 0.0200))      # (the scope, sat where this one's sight is)
ring_ = lambda r0, r1, z0, z1, b=0.0008, n=None: lathe([(r0, z0), (r1, z0, b), (r1, z1, b), (r0, z1)], T, ring=True, n=n or R())

def tube_(): return lathe([(0.0207, 0.2050), (0.0265, 0.2050), (0.0265, -0.6180), (0.0255, -0.6200), (0.0215, -0.6200), (0.0207, -0.6190)], T, ring=True, n=R()) if S.Q < 2 else lathe([(0, 0.2050), (0.0265, 0.2050), (0.0265, -0.6200), (0, -0.6200)], T, n=10)
def bore(): return lathe([(0.0209, -0.4980), (0.0202, -0.4980), (0.0202, -0.6180), (0.0209, -0.6180)], T, ring=True, n=R()) if S.Q < 2 else None
def boreend(): return cyl(0.0204, 0.0020, (0, YT, -0.4990), n=R(), ch=0)
def muzzle():
    o = ring_(0.0262, 0.0310, -0.6000, -0.6230, 0.0016)
    if S.Q < 1: o = cut(o, *[place(box(0.0050, 0.0060, 0.0300, (0.0315, 0, -0.6110)), T, (0, 0, i / 12 * math.tau)) for i in range(12)])
    return o
def breech():
    o = lathe([(0.0258, 0.1380), (0.0270, 0.1380), (0.0345, 0.1120, 0.006), (0.0345, -0.1020, 0.006), (0.0270, -0.1280), (0.0258, -0.1280)], T, ring=True, n=R())
    if S.Q < 1: o = add(o, *[lathe([(0.0330, z + 0.0016), (0.0345, z + 0.0016), (0.0353, z), (0.0345, z - 0.0016), (0.0330, z - 0.0016)], T, ring=True, n=R()) for z in (0.1080, -0.0980)])      # (the weld round each end)
    return o
def bell():
    P = [(0.0205, 0.2000), (0.0285, 0.2000, 0.001), (0.0290, 0.2160), (0.0320, 0.2440, 0.020), (0.0455, 0.3160, 0.010), (0.0480, 0.3260, 0.001), (0.0480, 0.3320, 0.0008), (0.0455, 0.3320, 0.0008), (0.0430, 0.3160, 0.010), (0.0290, 0.2460, 0.020), (0.0205, 0.2200)]
    if S.Q == 2: P = [(0.0205, 0.2000), (0.0285, 0.2000), (0.0480, 0.3260), (0.0480, 0.3320), (0.0440, 0.3320), (0.0205, 0.2200)]
    return lathe(P, T, ring=True, n=R())
def bellplug(): return cyl(0.0208, 0.0020, (0, YT, 0.2190), n=R(), ch=0)
def bellbolts(): return join(*[place(hexhead(0.0268, 0, 0.2090, 0.0032, 0.0026, 1), T, (0, 0, i / 6 * math.tau + 0.26)) for i in range(6)])

# ---- the hand guards: turned wood in two halves, slotted to let the heat out, steel bands round them
def wood_f():
    o = ring_(0.0264, 0.0360, -0.1400, -0.3800, 0.0060)
    if S.Q == 2: return o
    for a in ((-1.05, 1.05) if S.Q > 0 else (-1.05, -0.35, 0.35, 1.05)):
        for z0 in (-0.1700, -0.2950):
            o = cut(o, place(place(plan([(-0.0024, z0, 0.0023), (0.0024, z0, 0.0023), (0.0024, z0 - 0.0560, 0.0023), (-0.0024, z0 - 0.0560, 0.0023)], 0.0290, 0.0400), (0, 0, 0), (0, 0, -a)), T))
    if S.Q < 1: o = cut(o, *[box(0.0030, 0.0008, 0.30, (sx * 0.0362, YT, -0.26)) for sx in (-1, 1)], *[ring_(0.0352, 0.0380, z, z - 0.0016, 0) for z in (-0.1560, -0.3640)])
    return o
def wood_r():
    o = ring_(0.0264, 0.0360, 0.1400, 0.1940, 0.0050)
    if S.Q < 1: o = cut(o, *[box(0.0030, 0.0008, 0.10, (sx * 0.0362, YT, 0.167)) for sx in (-1, 1)], *[ring_(0.0352, 0.0380, z, z - 0.0016, 0) for z in (0.1535, 0.1820)])
    return o
def bands(): return join(*[ring_(0.0266, 0.0372, z, z - 0.0070, 0.0008) for z in ((-0.1400, -0.3735) if S.Q < 1 else ())], ring_(0.0340, 0.0378, -0.2440, -0.2760, 0.0010))
def bandscrews():
    o = [hexhead(sx * 0.0378, YT, z, 0.0032, 0.0020, sx) for sx in (-1, 1) for z in (-0.2520, -0.2680)]; return join(*o)
def clampfoot(): return ext([(-0.2440, 0.0460), (-0.2760, 0.0460), (-0.2760, 0.0310, 0.003), (-0.2440, 0.0310, 0.003)], 0.0260, b=0.0016)
def vgrip(): return moved(V.vgrip, 0.0090, -0.1450)

# ---- the trigger group under the middle: its housing, a hammer you can see on the back of it, a push-through safety
def housing():
    o = ext([(0.0500, 0.0600), (0.0500, 0.0400, 0.003), (0.0320, 0.0300, 0.005), (-0.0180, 0.0300, 0.002), (-0.0215, 0.0340, 0.002), (-0.0750, 0.0340, 0.004), (-0.0765, 0.0050, 0.003), (-0.0870, 0.0050, 0.003), (-0.0920, 0.0340, 0.006), (-0.1000, 0.0420, 0.006), (-0.1100, 0.0600)], 0.0300, b=0.0026)
    if S.Q < 1:
        for sx in (-1, 1): o = cut(o, ext([(0.0080, 0.0400, 0.002), (0.0080, 0.0490, 0.002), (-0.0780, 0.0490, 0.002), (-0.0780, 0.0400, 0.002)], 0.0016, sx * 0.0151))
        o = cut(o, box(0.0100, 0.03, 0.0340, (0, 0.0330, -0.0520)), box(0.0100, 0.0300, 0.0200, (0, 0.0400, 0.0520)))
    return o
def housepins(): return join(*[hexhead(sx * 0.0150, y, z, 0.0032, 0.0018, sx) for sx in (-1, 1) for y, z in ((0.0520, -0.0900), (0.0520, 0.0320))])
HAM = (0.0385, 0.0470)
def hammer():
    y, z = HAM; o = ext([(z - 0.0050, y - 0.0030, 0.003), (z + 0.0030, y - 0.0052, 0.003), (z + 0.0120, y - 0.0040, 0.006), (z + 0.0230, y + 0.0018, 0.003), (z + 0.0250, y + 0.0050, 0.0012), (z + 0.0222, y + 0.0058, 0.0012), (z + 0.0110, y + 0.0026, 0.006), (z + 0.0030, y + 0.0050, 0.003), (z - 0.0050, y + 0.0040, 0.003)], 0.0080, b=0.0011)
    return cut(o, *[box(0.02, 0.0009, 0.0011, (0, y + 0.0058 - i * 0.0009, z + 0.0222 - i * 0.0020), rot=(0.5, 0, 0)) for i in range(4)]) if fine() else o
def safety(): return cyl(0.0040, 0.0350, (0, 0.0445, 0.0180), 'x', n=seg(36, 16, 8), ch=0.0008)
def railpad():
    o = runz([(-0.0100, 0.1100), (0.0100, 0.1100), (0.0090, 0.1160), (-0.0090, 0.1160)], 0.0690, -0.0840, b=0.0010); return o
def padbolts(): return join(*[hexhead(sx * 0.0094, 0.1130, z, 0.0022, 0.0014, sx) for sx in (-1, 1) for z in (0.0500, -0.0050, -0.0650)])

# ---- the leaf sight near the front, on a clamp; it folds back flat
LEAF = (0.1120, -0.5200)
def leafbase():
    o = ring_(0.0262, 0.0292, -0.5090, -0.5310, 0.0010); y, z = LEAF
    return add(o, box(0.0200, 0.0080, 0.0160, (0, 0.1065, z), b=0.0012), *[ext([(z - 0.0050, 0.1080), (z + 0.0050, 0.1080), (z + 0.0045, y + 0.0030, 0.003), (z - 0.0045, y + 0.0030, 0.003)], 0.0030, sx * 0.0084) for sx in (-1, 1)]) if S.Q < 2 else o
def leaf():
    y, z = LEAF; o = box(0.0126, 0.0060, 0.0040, (0, y + 0.0006, z), b=0.0008); o = add(o, *[box(0.0024, 0.0220, 0.0034, (sx * 0.0052, y + 0.0110, z), b=0.0006) for sx in (-1, 1)], box(0.0128, 0.0024, 0.0034, (0, y + 0.0222, z), b=0.0006), cyl(0.0009, 0.0140, (0, y + 0.0090, z), 'y', n=seg(20, 8, 5)))
    return add(o, box(0.0034, 0.0016, 0.0034, (0, y + 0.0155, z), b=0.0003)) if S.Q < 1 else o
def leafpin(): y, z = LEAF; return cyl(0.0014, 0.0215, (0, y, z), 'x', n=seg(20, 10, 6))

# ---- the sling's loops: a D of wire hung from a lug, one each end
def lugs(): return join(*[add(ring_(0.0262, 0.0284, z + 0.0070, z - 0.0070, 0.0008), box(0.0080, 0.0080, 0.0080, (0, YT - 0.0300, z), b=0.0010)) if zr < 0 else box(0.0080, 0.0090, 0.0100, (0, YT - 0.0385, z), b=0.0010) for z, zr in ((-0.4500, -1), (0.1670, 1))])
LOOP_R, LOOP_F = (YT - 0.0410, 0.1670), (YT - 0.0320, -0.4500)
def dring(y, z): P = [(-0.0060, y, z), (-0.0100, y - 0.0015, z), (-0.0125, y - 0.0060, z), (-0.0125, y - 0.0130, z), (-0.0095, y - 0.0170, z), (0, y - 0.0178, z), (0.0095, y - 0.0170, z), (0.0125, y - 0.0130, z), (0.0125, y - 0.0060, z), (0.0100, y - 0.0015, z), (0.0060, y, z), (0, y, z)]; return sweep(smoothpath(P + [P[0]], seg(6, 3, 1)), 0.0014, n=seg(16, 7, 4), up=(0, 0.01, 1))

# ---- the rocket: what shows of it out of the front
def rneck():
    o = lathe([(0, -0.5750), (0.0120, -0.5750), (0.0195, -0.5850), (0.0195, -0.6460), (0.0160, -0.6500), (0, -0.6500)], T, n=R())
    if S.Q < 1: o = cut(o, *[place(cyl(0.0022, 0.0060, (0.0195, 0, -0.6350), 'x', ch=0, n=12), T, (0, 0, i / 8 * math.tau)) for i in range(8)], ring_(0.0186, 0.021, -0.6260, -0.6272, 0))
    return o
def rbody():
    P = [(0, -0.6440), (0.0200, -0.6440, 0.001), (0.0230, -0.6520, 0.003), (0.0410, -0.6860, 0.010), (0.0420, -0.6960, 0.004), (0.0420, -0.7620, 0.006), (0.0395, -0.7800, 0.02), (0.0310, -0.8110, 0.02), (0.0160, -0.8460), (0.0150, -0.8500, 0.001), (0, -0.8500)]
    o = lathe(P if S.Q < 2 else [P[i] for i in (0, 1, 4, 5, 8, 10)], T, n=seg(140, 52, 22, 10))
    if S.Q < 1: o = cut(o, *[ring_(0.0413, 0.044, z, z - 0.0012, 0) for z in (-0.6990, -0.7560)])
    return o
def rcollar(): o = ring_(0.0120, 0.0168, -0.8440, -0.8540, 0.0010); return cut(o, *[place(box(0.0030, 0.0030, 0.0200, (0.0172, 0, -0.8490)), T, (0, 0, i / 6 * math.tau)) for i in range(6)]) if S.Q < 1 else o
def rprobe(): return lathe([(0, -0.8480), (0.0110, -0.8480), (0.0110, -0.8600, 0.001), (0.0085, -0.8640), (0.0085, -0.8940, 0.002), (0.0055, -0.9040, 0.001), (0, -0.9060)], T, n=seg(64, 26, 12, 6))

PIECES = [
    ('tube', tube_, 'od', 'body', 2), ('bore', lambda: bore() or boreend(), 'dark', 'body', 1), ('boreend', boreend, 'dark', 'body', 1), ('muzzle', muzzle, 'phos', 'body', 2), ('breech', breech, 'od', 'body', 2), ('bell', bell, 'burnt', 'body', 2), ('bellplug', bellplug, 'dark', 'body', 1), ('bellbolts', bellbolts, 'bright', 'body', 0),
    ('wood_f', wood_f, 'wood', 'body', 2), ('wood_r', wood_r, 'wood', 'body', 2), ('bands', bands, 'phos', 'body', 2), ('bandscrews', bandscrews, 'bright', 'body', 0), ('clampfoot', clampfoot, 'phos', 'body', 1), ('vgrip', vgrip, 'poly', 'body', 2),
    ('housing', housing, 'phos', 'body', 2), ('housepins', housepins, 'bright', 'body', 0), ('hammer', hammer, 'bare', 'hammer', 1), ('safety', safety, 'bright', 'safety', 1), ('trigger', M.trigger, 'bright', 'trigger', 1), ('guard', M.guard, 'phos', 'body', 2), ('grip', M.grip, 'poly', 'body', 2), ('gripcap', M.gripcap, 'poly', 'body', 0),
    ('railpad', railpad, 'od', 'body', 1), ('padbolts', padbolts, 'bright', 'body', 0), ('rail', lambda: M.rail(0.0690, -0.0840), 'anod', 'body', 2),
    ('prism', SC(B.prism), 'optic', 'body', 2), ('eyecup', SC(B.eyecup), 'rubber', 'body', 2), ('cap_top', SC(B.cap_top), 'optic', 'body', 1), ('cap_side', SC(B.cap_side), 'optic', 'body', 1), ('dial', SC(B.dial), 'optic', 'body', 1), ('lens_front', SC(B.lens_front), 'glassF', 'body', 2), ('lens_back', SC(B.lens_back), 'glassB', 'body', 2), ('mount', SC(B.mount), 'anod', 'body', 2), ('mountnuts', SC(B.mountnuts), 'bright', 'body', 1),
    ('leafbase', leafbase, 'phos', 'body', 2), ('leafpin', leafpin, 'bright', 'body', 0), ('leaf', leaf, 'bare', 'leaf', 1),
    ('lugs', lugs, 'phos', 'body', 1), ('loop_r', lambda: dring(*LOOP_R), 'bright', 'loop', 1), ('loop_f', lambda: dring(*LOOP_F), 'bright', 'loop2', 1),
    ('rneck', rneck, 'bare', 'mag', 1), ('rbody', rbody, 'rocket', 'mag', 2), ('rcollar', rcollar, 'phos', 'mag', 1), ('rprobe', rprobe, 'bare', 'mag', 2),
]
BONES = {'body': {}, 'mag': {'apart': True, 'alone': True}, 'trigger': {'at': (0, *M.TRG)}, 'hammer': {'at': (0, *HAM), 'apart': True, 'alone': True}, 'safety': {'apart': True}, 'leaf': {'at': (0, *LEAF), 'apart': True, 'alone': True}, 'loop': {'at': (0, *LOOP_R), 'apart': True}, 'loop2': {'at': (0, *LOOP_F), 'apart': True}}
