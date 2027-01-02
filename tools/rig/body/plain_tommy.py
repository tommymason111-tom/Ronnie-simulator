# TOMMY'S OWN NUMBERS FOR A BASE BODY (person.py with PLAIN=1; the dressed one is tommy.py's). What each means: people.py. Slim: joints, arms and squarer shoulders are the finished one's (tommy.py SQUARER, the owner, 1 January 2027), his hands the approved ones.
import numpy as np
V3 = lambda *a: np.array(a, float)
PERSON = dict(who='tommy', name='TOMMY', height=1.681, long=True, parent=dict(sex='male', muscle=.40, weight=.20), broader=.011, fuller=(.004, .004, .006),
    shoulder=V3(.1675, 1.350, -.010), hip=V3(.092, .875, 0.), knee=V3(.1149, .455, -.004), ankle=V3(.136, .100, -.036),
    elbow=V3(.372, 1.345, -.015), wrist=V3(.582, 1.345, -.005), roll=(0., 0.), across=V3(0, 0, 1),
    neck=V3(.012, 1.470, .004), tilt=25., cx=.012, cut_leg=.525, sock_top=.205, ball=.045,
    hand=dict(palm=V3(0, -1, 0), along=V3(1, 0, 0), knuckle=V3(.655, 1.345, -.005), wide=.030, mid=0., curl=((.004, 0, 0), (.042, 0, 0), (.066, 0, 0)), thumb=V3(.60, 1.345, .03), web=(.014, .034, .66), thumb_in=40., thumb_over=20.),
    tone=V3(.71, .240, .180), trunks=(.052, .150), grain_from='ronnie', grain=.0125,
    arm=dict(up=.193, fore=.2108, hand=.865, palm=.80, long=.87, round=((.64, None), (.80, 28.1), (.95, 25.6), (1.05, 25.4), (1.15, 25.2), (1.40, 24.5), (1.70, 18.9), (1.85, 16.5), (1.95, 15.7), (2.05, 15.4), (2.20, 15.1), (2.40, 15.3), (2.65, 16.3), (2.90, 17.5))))
