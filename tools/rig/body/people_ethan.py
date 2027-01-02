# ETHAN'S OWN NUMBERS (what each means: people.py). Solid: a black football shirt with a white T-shirt's edge at the neck, grey shorts, black shoes, a blue band on his left wrist and a watch on his right; neck 14.0 across, forearms 34.8, calves 45.4 cm round, bare, in his original
import numpy as np
V3 = lambda *a: np.array(a, float)
PERSON = dict(who='ethan', name='ETHAN', height=1.775,
    parent=dict(sex='male', muscle=.50, weight=1.15), belly=.030, waist=.06, crisp=-1.,
    shoulder=V3(.182, 1.388, -.024), hip=V3(.100, .877, -.030), knee=V3(.102, .482, -.016), ankle=V3(.101, .098, -.030),
    elbow=V3(.483, 1.415, -.062), wrist=V3(.709, 1.4115, -.008), roll=(0., 0.), across=V3(0, 0, 1),      # (on the original: palms down)
    neck=V3(.0037, 1.537, .001), tilt=30., cx=.0037,
    cut_arm=.497, cut_leg=.503, leg_shift={1: V3(.006, 0, 0), -1: V3(-.005, 0, 0)}, sock_top=.175, bare=.070, sock_shoe=3.6, sock_thick=0.,
    hand=dict(palm=V3(0, -1, 0), along=V3(.98, 0, .20), knuckle=V3(.815, 1.405, .008), wide=.041, mid=.0, curl=((.004, 0, 0), (.042, 0, 0), (.066, 0, 0)), thumb=V3(.745, 1.405, .045), web=(.014, .034, .806), thumb_in=0., thumb_over=0.),
    tone=V3(.460, .250, .205), new_calves=True, grain_from='ronnie',
    knees=.028, shins=dict(hem=.540, fade=.055, top=.118), trunks=(.052, .150), grain=.0130,
    broader=.030, fuller=(.005, .005, .005),      # (README, How broad)
    arm=dict(up=.268, fore=.228, hand=1.10, palm=.881, long=.766,      # (fingers.py by_height)
        round=((.64, None), (.90, 34.8), (1.03, 34.4), (1.16, 32.9), (1.30, 30.8), (1.43, 28.4), (1.56, 26.0), (1.69, 23.9), (1.83, 22.0), (1.95, 21.0), (2.05, 20.4), (2.20, 19.8), (2.40, 19.6), (2.65, 20.7), (2.90, 22.1))))
