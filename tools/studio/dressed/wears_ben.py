# BEN'S CLOTHES (longs.py: what each number is): his tan overshirt, open over a white T-shirt (one cloth in his original, and here), its sleeves rolled to the middle of his forearms, light jeans over white trainers, and his steel watch
import numpy as np
V3 = lambda *a: np.array(a, float)
def watch(*a):
    """its strap, 1.5 cm wide (chloe.py on_wrist(); where it is: his original's wrist laid flat)"""
    from chloe import on_wrist; return on_wrist('_l', *a, lambda t: -.0045 + .0015 * np.cos(t) + .0035 * np.sin(t), [(-.0076, .0004, -.0066), (-.0074, .0020, -.0062), (-.0060, .0030, -.0052), (0, .0034, 0), (.0060, .0030, .0052), (.0074, .0020, .0062), (.0076, .0004, .0066)])
def face(out, *a): from trousered import dial; return dial('_l', out['watch'], *a, (74, 139, -.0245, .0180), .038, .038, .0062, -.0032, 104, p=2.)
blue = lambda c: c[:, 2] - c[:, 0]
def kept(p):
    """his two chest pockets, the overshirt's front edges with their buttons, its two bottom corners, and its collar"""
    box = lambda x0, x1, y0, y1: np.clip(np.minimum.reduce([np.abs(p[:, 0]) - x0, x1 - np.abs(p[:, 0]), p[:, 1] - y0, y1 - p[:, 1]]) / .008, 0, 1) * (p[:, 2] > 0); return np.maximum.reduce([box(.102, .252, 1.232, 1.41), box(.03, .135, .80, 1.50), box(.03, .225, .80, .935)])
PERSON = dict(how='longs', glb='assets/squad/ben.glb', kind=lambda b, light, c: np.where(c[:, 1] < .9, 2, 1), pieces=dict(shirt=1, shorts=2), arms=1., own_legs=True, chest=1.26, cx=.0085, back=-.015,
    cloth=lambda c, p: (c[:, 0] - c[:, 2] < 60) & ((np.abs(p[:, 0]) < .556) if p is not None else True),      # (cloth, not his arms)
    trouser=lambda c, p: (p[:, 1] < .93) & (blue(c) > 14), blot=lambda c, p: (blue(c) < 14) & (p[1] < .3) | (blue(c) < -8), open=lambda c: blue(c) > 14, plain=lambda c: blue(c) < 12,
    panel=dict(cut=.938, end=.906, round=(-66, 62), white=lambda c: (c.mean(1) > 105) & (np.abs(blue(c)) < 18)),
    hem_y=(.80, .96), hem_mid=.02, hem=((-180, .899), (-150, .899), (-120, .907), (-109, .906), (-98, .896), (-86, .885), (-74, .867), (-64, .854), (-54, .847), (-46, .846), (-44, .860), (-42, .950), (-20, .950), (0, .950), (20, .950), (39, .950), (42, .875), (46, .858), (57, .852), (64, .858), (70, .865), (82, .883), (94, .896), (106, .904), (130, .908), (150, .899), (168, .896)), open_to=.964, open_round=.18, clean_hem=62, tone_at=.62, tone=lambda c: (c[:, 0] - c[:, 2] > 20) & (c.mean(1) > 95),      # (his T-shirt in front, cut just above its own hem and ended straight; the overshirt's two front corners lower)
    armhole=(.262, 1.30), narrow=(.07, .262, .232, 1.10, 1.25), keep=kept, fresh_top=lambda c: (np.abs(c[:, 0]) > .180) & (c[:, 2] < .022) & (c[:, 1] > np.where(c[:, 2] < 0, 1.24, 1.37)), even_in=(.09, .06), round_in=.075, hood=(.09, .17), thick=.018, dark=[72., 60., 50.],
    legs=dict(crotch=.735, top=.980, gap=.58, own=True, plain=(.042, .735, .866), iron=((-.03, .175, .832, .95),), down=.018, hems=dict(out=.095, front=.116, back=.088, **{'in': .090})),
    arm=dict(slim=.97, cuff=.556, past=-.142, rib=.020, gap=(.05, .024, .015, .011), fade=.17, up=.055), more=dict(watch=watch), then=dict(face=face))
