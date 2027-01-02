# ALFIE'S OWN NUMBERS (what each means: people.py). Tall and fit: a red and green football shirt with yellow edges, black shorts, white socks, sand shoes, a tattoo on his right calf; neck 14.6 across, forearms 30.9, calves 40.8 cm round, bare, in his original
import numpy as np
V3 = lambda *a: np.array(a, float)
PERSON = dict(who='alfie', name='ALFIE', height=1.794,
    parent=dict(sex='male', muscle=.55, weight=.80), belly=.010, waist=.03, crisp=-1.,
    shoulder=V3(.184, 1.404, -.014), hip=V3(.098, .917, -.006), knee=V3(.106, .502, -.018), ankle=V3(.099, .098, -.027),
    elbow=V3(.458, 1.438, -.031), wrist=V3(.661, 1.445, .047), roll=(0., 0.), across=V3(0, 0, 1),      # (on the original: palms down)
    neck=V3(-.0013, 1.540, .010), tilt=30., cx=-.0013,
    cut_arm=.472, cut_leg=.500, leg_shift={1: V3(.005, 0, 0), -1: V3(-.003, 0, 0)}, leg_lean={1: .008, -1: .008}, sock_top=.230, sock_line={1: (.2211, -.113, .028, .097, -.038), -1: (.2293, .119, .039, -.111, -.035)}, sock_shoe=3.6, sock_thick=0.,
    hand=dict(palm=V3(0, -1, 0), along=V3(.97, 0, .22), knuckle=V3(.772, 1.442, .078), wide=.038, mid=.0, curl=((.004, 0, 0), (.042, 0, 0), (.066, 0, 0)), thumb=V3(.700, 1.441, .100), web=(.014, .034, .757), thumb_in=0., thumb_over=0.),
    tone=V3(.530, .250, .170), new_calves=True, grain_from='ronnie',
    knees=.028, shins=dict(hem=.522, r=dict(ink=True)), trunks=(.052, .150), grain=.0130,
    broader=.028, fuller=(.005, .005, .005),      # (README, How broad)
    arm=dict(up=.247, fore=.210, hand=1.05, palm=.933, long=.788,      # (fingers.py by_height)
        round=((.64, None), (.86, 29.0), (1.01, 30.2), (1.16, 30.9), (1.31, 29.8), (1.45, 28.1), (1.60, 26.3), (1.75, 24.0), (1.90, 22.2), (2.04, 20.8), (2.20, 19.6), (2.40, 19.4), (2.65, 20.5), (2.90, 21.8))))
