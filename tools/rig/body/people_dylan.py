# DYLAN'S OWN NUMBERS (what each means: people.py). Short and strong: a sand T-shirt, short pink-brown shorts, white socks up his shins; neck 12.8 across, forearms 30.8, calves 39 cm round in his original
import numpy as np
V3 = lambda *a: np.array(a, float)
PERSON = dict(who='dylan', name='DYLAN', height=1.645,
    parent=dict(sex='male', muscle=.58, weight=.80), belly=.012, waist=.03, crisp=-1.,
    shoulder=V3(.166, 1.287, -.010), hip=V3(.090, .828, .022), knee=V3(.102, .462, -.004), ankle=V3(.120, .098, -.032),
    elbow=V3(.431, 1.282, -.007), wrist=V3(.627, 1.2925, .030), roll=(0., 0.), across=V3(0, 0, 1),      # (on the original: palms down)
    neck=V3(-.0098, 1.412, .012), tilt=30., cx=-.0098,
    cut_arm=.445, cut_leg=.484, leg_shift={1: V3(.003, 0, 0), -1: V3(.006, 0, 0)}, leg_lean={1: -.004, -1: -.011}, sock_top=.232, sock_line={1: (.2305, .001, -.012, .114, -.044), -1: (.2185, .018, .030, -.124, -.047)}, sock_shoe=3.6, sock_thick=0.,
    hand=dict(palm=V3(0, -1, 0), along=V3(.985, 0, .12), knuckle=V3(.727, 1.299, .048), wide=.037, mid=.0, curl=((.004, 0, 0), (.042, 0, 0), (.066, 0, 0)), thumb=V3(.664, 1.293, .074), web=(.014, .034, .724), thumb_in=0., thumb_over=0.),
    tone=V3(.440, .182, .146), new_calves=True, grain_from='ronnie',
    knees=.026, shins=dict(hem=.500), trunks=(.050, .140), grain=.0125,
    broader=.026, fuller=(.005, .005, .005),      # (README, How broad)
    arm=dict(up=.231, fore=.197, hand=1.06, palm=0.848, long=0.736,
        round=((.64, None), (.95, 30.2), (1.15, 30.8), (1.30, 29.9), (1.45, 27.7), (1.61, 25.2), (1.76, 23.1), (1.91, 21.3), (2.03, 20.2), (2.20, 19.0), (2.40, 18.8), (2.65, 19.8), (2.90, 21.1))))
