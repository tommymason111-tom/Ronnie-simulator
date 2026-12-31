# HARRY'S CLOTHES (longs.py says what each number is): his navy hoodie with pale blue sleeves pushed up, its hood down his back, a black neck warmer in its collar and long black sleeves under it; black shorts over black leggings (one garment: the shorts' hem is a step in it), white socks and his trainers his own; a black sports watch on his left wrist
import numpy as np
V3 = lambda *a: np.array(a, float)
def watch(*a):
    """its strap, 2.3 cm wide, at the end of his sleeve (chloe.py on_wrist(); where it is: his original's wrist laid flat)"""
    from chloe import on_wrist; return on_wrist('_l', *a, lambda t: -.0225 - .0095 * np.cos(t), [(-.0112, .0004, -.0100), (-.0108, .0022, -.0096), (-.0090, .0034, -.0080), (0, .0038, 0), (.0090, .0034, .0080), (.0108, .0022, .0096), (.0112, .0004, .0100)])
def face(out, *a): from trousered import dial; return dial('_l', out['watch'], *a, (50, 134, -.0440, .0020), .040, .040, .0070, -.0215, 90, p=2.4)
PALE = V3(100, 151, 193); pale = lambda c: c[:, 2] - c[:, 0] > 48      # (the sleeves' blue, and what's that and not the navy)
def blue(c, p):
    """his sleeve's own colours: pale blue all the way from the seam to the cuff (in the picture the navy runs over the seam in places), its creases and lit patches in it at half their strength"""
    o = np.where(pale(c)[:, None], c, PALE); L = o.mean(1, keepdims=True); o = PALE * (1 + .5 * (np.clip(L / PALE.mean(), .6, 1.5) - 1)) + .3 * (o - PALE * L / PALE.mean()); k = np.clip((.425 - np.abs(p[:, :1])) / .010, 0, 1); return c * (1 - k) + o * k
PERSON = dict(how='longs', glb='assets/squad/harry.glb', kind=lambda blue, light, c: np.where(c[:, 1] < .9, 2, 1), pieces=dict(shirt=1, shorts=2), arms=2., knee=V3(.122, .503, .044), chest=1.30, here=V3(-.003, 0, 0),
    cloth=lambda c, p: c[:, 0] - c[:, 2] < 22,      # (cloth, not his hands or his chin)
    hem_y=(.85, .94), armhole=(.226, 1.30), hood=(.10, .19), thick=.018, dark=[17., 18., 22.],
    spots=lambda c, p: (np.abs(p[:, 0]) > .165) & (p[:, 1] > 1.19), spot=lambda c: c.mean(1) > 100, spot_top=1.60, spots_even=True, trouser=lambda c, p: (p[:, 1] < .90) & (c[:, 2] - c[:, 0] < 18) & (c.mean(1) < 70), plain=lambda c: c.mean(1) < 98,      # (the body navy as far as the seam, by the armhole)
    patches=((lambda p: (p[:, 0] > .10) & (p[:, 1] < 1.21), lambda c: c.mean(1) > 80, lambda c: (c.mean(1) > 45) & (c.mean(1) < 74) & (c[:, 2] - c[:, 0] > 15)),),      # (his left side: the light on it is in the picture, a pale band under his arm that stops dead at the side seam)
    legs=dict(crotch=.77, top=.985, gap=.64, step=.635, ankle=(.150, .29), hems=dict(out=.170, front=.170, back=.170, **{'in': .170})),
    arm=dict(slim=.95, cuff=.680, past=-.030, rib=.030, cap=9, own=blue), more=dict(watch=watch), then=dict(face=face))
