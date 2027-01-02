# THE PING PONG BAT, piece by piece (shape.py has the tools, bat_look.py what it's made of and how it's worn): GUN GAME's last gun (js/gunbat.js).
# The sizes are the game's own: the blade's middle 104 mm over the grip's, the handle's round where the hand goes. Its red side looks back at whoever's holding it
from shape import *
import shape as S
R, CY = 0.082, 0.104
def disc(r, cut, x1=0.0285):      # the blade seen from the front: a touch taller than it's wide, drawn in to the handle's shoulders
    n = {-1: 160, 0: 84, 1: 30, 2: 14}[S.Q]; P = []
    for i in range(n): a = i / n * math.tau - math.pi / 2; x, y = math.cos(a) * r, CY + math.sin(a) * r * 1.06; P.append((x, y))
    P = [p for p in P if p[1] > cut + 1e-4]; t = (cut - CY) / (1.06 * r)
    if abs(t) < 1: w = r * math.sqrt(1 - t * t); P = [(w, cut)] + P + [(-w, cut)]      # (cut straight across, just where it says)
    return P
def blade():      # five plies, its edge rounded off by hand
    o = runz(disc(R, 0.0100), -0.0031, 0.0031, b=0.0008, bs=seg(4, 2, 1, 1)); neck = runz([(-0.0128, 0.0120), (0.0128, 0.0120), (0.0150, 0.0240, 0.012), (0.0300, 0.0330), (-0.0300, 0.0330), (-0.0150, 0.0240, 0.012)], -0.0031, 0.0031); return add(o, neck) if S.Q < 1 else join(o, neck)
def rubbers(z, s, r):
    def f():
        a, b = (z, z + s * 0.0016); o = runz(disc(r, 0.0415), min(a, b), max(a, b), b=0.0003 if fine() else 0, bs=1); return o
    return f
def handle(front):      # two halves glued either side of the blade's tongue: waisted for the hand, flared at the foot
    def f():
        s = 1 if front else -1; H = [(0.0440, 0.0118, 0.0070), (0.0420, 0.0127, 0.0092), (0.0340, 0.0134, 0.0108), (0.0150, 0.0136, 0.0116), (-0.0100, 0.0140, 0.0120), (-0.0350, 0.0149, 0.0124), (-0.0600, 0.0165, 0.0129), (-0.0760, 0.0180, 0.0133), (-0.0815, 0.0183, 0.0133), (-0.0832, 0.0172, 0.0122)]
        if S.Q == 2: H = [H[i] for i in (0, 3, 6, 9)]
        n = seg(48, 26, 10, 6); secs = []
        for y, w, d in H:
            A = [(math.copysign(abs(math.cos(t)) ** 0.62, math.cos(t)) * w, y, s * (0.0031 + abs(math.sin(t)) ** 0.62 * (d - 0.0031))) for t in [i / (n - 1) * math.pi for i in range(n)]]; secs.append(A)
        return loft(secs)
    return f
def badge(): return place(lathe([(0, -0.0010), (0.0068, -0.0010), (0.0068, 0.0004, 0.0003), (0.0058, 0.0007), (0.0055, 0.0004), (0, 0.0006)], (0, 0, 0)), (0, 0.0140, 0.0113))
def tongue(): return runz([(-0.0134, 0.0200), (0.0134, 0.0200), (0.0138, -0.0100, 0.05), (0.0147, -0.0350, 0.05), (0.0163, -0.0600, 0.05), (0.0178, -0.0760, 0.05), (0.0180, -0.0826), (-0.0180, -0.0826), (-0.0178, -0.0760, 0.05), (-0.0163, -0.0600, 0.05), (-0.0147, -0.0350, 0.05), (-0.0138, -0.0100, 0.05)], -0.0031, 0.0031)

PIECES = [
    ('blade', blade, 'ply', 'body', 2), ('tongue', tongue, 'ply', 'body', 2),
    ('sponge', rubbers(0.0031, 1, 0.0803), 'sponge', 'body', 1), ('red', rubbers(0.0046, 1, 0.0806), 'red', 'body', 2), ('sponge2', rubbers(-0.0031, -1, 0.0803), 'sponge', 'body', 1), ('black', rubbers(-0.0046, -1, 0.0806), 'black', 'body', 2),
    ('front', handle(True), 'walnut', 'body', 2), ('back', handle(False), 'walnut', 'body', 2), ('badge', badge, 'brass', 'body', 1),
]
BONES = {'body': {}}
