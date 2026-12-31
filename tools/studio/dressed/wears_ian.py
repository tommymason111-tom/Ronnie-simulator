# IAN'S CLOTHES (longs.py: what each number is): his green hoodie, its hood down his back and its zip open at the neck, and camouflage trousers over his clogs
import numpy as np
V3 = lambda *a: np.array(a, float)
PERSON = dict(how='longs', glb='assets/squad/ian.glb', kind=lambda blue, light, c: np.where(c[:, 1] < .9, 2, 1), pieces=dict(shirt=1, shorts=2), arms=1., own_legs=True, chest=1.26, cx=-.0127,
    cloth=lambda c, p: (c.mean(1) < 98) & (c[:, 0] - c[:, 2] < 40),      # (cloth, not his hands)
    spots=lambda c, p: (np.abs(p[:, 0] - .08) < .06) & (np.abs(p[:, 1] - 1.36) < .08) & (p[:, 2] > .05), spot=lambda c: (c[:, 0] - c[:, 2] > 44) & (c[:, 0] > 95), plain=lambda c: (c.mean(1) > 57) & (c.mean(1) < 84) & (c[:, 0] - c[:, 2] < 36),      # (an orange thread)
    hem_y=(.81, .93), armhole=(.212, 1.275), hood=(.07, .17), thick=.018, dark=[30., 27., 20.],
    legs=dict(knee=(.47, 0.), crotch=.775, top=.955, gap=.36, inside=.085, hems=dict(out=.070, front=.104, back=.051, **{'in': .070})),
    arm=dict(slim=.97, cuff=.742, past=.012, rib=.032))
