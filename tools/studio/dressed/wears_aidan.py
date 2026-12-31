# AIDAN'S CLOTHES (longs.py: what each number is): his black bomber jacket, open over a white T-shirt (one cloth in his original, and here), and blue jeans over white trainers
import numpy as np
V3 = lambda *a: np.array(a, float)
PERSON = dict(how='longs', glb='assets/squad/aidan.glb', kind=lambda blue, light, c: np.where(c[:, 1] < .9, 2, 1), pieces=dict(shirt=1, shorts=2), arms=1., own_legs=True, chest=1.26, cx=-.006,
    cloth=lambda c, p: c[:, 0] - c[:, 2] < 12,      # (cloth, not his hands)
    trouser=lambda c, p: (p[:, 1] < .93) & (c[:, 2] - c[:, 0] > 6 + .18 * c.mean(1)) & ((c.mean(1) > 30) | (p[:, 1] > .3)),      # (blue: not the jacket's or his shoes' picture)
    blot=lambda c, p: (c[:, 2] - c[:, 0] < 5 + .15 * c.mean(1)) & (c.mean(1) > 70) & (p[1] < .3) | (c.mean(1) < 26) & (p[1] < .3), open=lambda c: c[:, 2] - c[:, 0] > 14 + .10 * np.maximum(c.mean(1) - 60, 0), plain=lambda c: c[:, 2] - c[:, 0] < 14 + .10 * np.maximum(c.mean(1) - 60, 0),
    level=(.888, lambda c: c.mean(1) > 95), over=lambda q: q[:, 1] > 1.525,      # (his hair lies on the collar)
    hem_y=(.80, .96), hem=((-180, .918), (-150, .918), (-120, .925), (-96, .917), (-84, .907), (-72, .894), (-60, .870), (-50, .858), (-45, .861), (-40, .887), (-20, .888), (0, .887), (30, .891), (46, .894), (51, .866), (58, .862), (66, .871), (76, .895), (90, .914), (102, .925), (120, .925), (150, .918)),      # (his T-shirt in front, the jacket's two front corners lower, its rib round his back)
    armhole=(.212, 1.275), hood=(.07, .15), thick=.018, dark=[26., 26., 28.],
    legs=dict(crotch=.765, top=.980, gap=.36, inside=.085, own=True, fresh=.185, hems=dict(out=.085, front=.115, back=.078, **{'in': .085})),
    arm=dict(slim=.97, cuff=.692, past=.012, rib=.044))
