# JOE'S CLOTHES (longs.py: what each number is): his quilted jacket with its hood down his back, open over a grey hoodie (one cloth in his original, and here), blue jeans over black trainers
import numpy as np
V3 = lambda *a: np.array(a, float)
blue = lambda c: c[:, 2] - c[:, 0]
def kept(p):
    """the jacket's front edges with their zip, its collar, and its two bottom corners"""
    box = lambda x0, x1, y0, y1: np.clip(np.minimum.reduce([np.abs(p[:, 0]) - x0, x1 - np.abs(p[:, 0]), p[:, 1] - y0, y1 - p[:, 1]]) / .010, 0, 1) * (p[:, 2] > .02); return np.maximum(box(-.02, .185, .78, 1.42), box(-.02, .24, .78, .93))
PERSON = dict(how='longs', glb='assets/squad/joe.glb', kind=lambda b, light, c: np.where(c[:, 1] < .85, 2, 1), pieces=dict(shirt=1, shorts=2), arms=1., own_legs=True, chest=1.18, cx=0., back=.001,
    cloth=lambda c, p: (blue(c) > -40) | ((np.abs(p[:, 0]) < .16) & (p[:, 1] < 1.345) if p is not None else False),      # (cloth, not his hands or his neck: what's printed on the hoodie is red)
    trouser=lambda c, p: (p[:, 1] < .90) & (blue(c) > 14) & (np.abs(p[:, 0]) < .185), blot=lambda c, p: (blue(c) < 12) & (p[1] < .3), open=lambda c: blue(c) > 14, plain=lambda c: np.abs(blue(c)) < 12,
    hem_y=(.76, .92), hem_mid=0., hem=((-180, .857), (-150, .857), (-120, .853), (-96, .850), (-84, .848), (-70, .846), (-58, .838), (-47, .836), (-42, .852), (0, .852), (42, .852), (47, .834), (58, .836), (70, .845), (84, .846), (96, .850), (120, .853), (150, .857)), open_to=.862, open_round=.15, clean_hem=62, clean_front=43, scraps=(44, .872, lambda c: c.mean(1) < 52),
    armhole=(.245, 1.235), narrow=(.04, .245, .204, .90, 1.24, 1.375, 1.425), keep=kept, hood=(.09, .18), neck_top=1.40, squash=1.16, thick=.018, dark=[22., 24., 24.],
    legs=dict(crotch=.722, top=.93, gap=.58, open=(.705, .16), wide=.205, own=True, plain=(.036, .722, .845), down=.018, hems=dict(out=.075, front=.108, back=.068, **{'in': .075})),
    arm=dict(slim=.93, cuff=.674, past=.010, rib=.046, even=.75))
