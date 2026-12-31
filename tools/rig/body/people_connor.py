# CONNOR'S OWN NUMBERS (what each means: people.py). A big lad in a white T-shirt, cargo shorts and glasses: his neck, forearms and calves are 14.4 across, 39 and 46.5 cm round, bare, in his original
import numpy as np
V3 = lambda *a: np.array(a, float)
PERSON = dict(who='connor', name='CONNOR', height=1.79,
    parent=dict(sex='male', muscle=.45, weight=1.35), belly=.045, waist=.10, crisp=-1.,      # (over 1: a little heavier than MakeHuman's heaviest, whose calves and neck are thinner than his)
    shoulder=V3(.185, 1.403, -.022), hip=V3(.103, .895, -.008), knee=V3(.122, .507, -.036), ankle=V3(.130, .100, -.058),
    elbow=V3(.485, 1.401, -.055), wrist=V3(.711, 1.399, -.055), roll=(0., 0.), across=V3(0, 0, 1),      # (on the original: palms down)
    neck=V3(-.0058, 1.543, .005), tilt=25., cx=-.0058,
    cut_arm=.500, cut_leg=.462, leg_shift={1: V3(-.018, 0, .008), -1: V3(-.010, 0, -.008)}, leg_lean={1: -.030, -1: -.010}, sock_top=.216, sock_shoe=3.6, sock_thick=0.,
    hand=dict(palm=V3(0, -1, 0), along=V3(1, 0, 0), knuckle=V3(.819, 1.402, -.058), wide=.045, mid=.0, curl=((.004, 0, 0), (.042, 0, 0), (.066, 0, 0)), thumb=V3(.772, 1.399, -.020), web=(.014, .034, .803), thumb_in=0., thumb_over=0.),
    tone=V3(.60, .285, .243), gentle=dict(neck=V3(.67, .287, .244)), new_calves=True, grain_from='ronnie',
    knees=.028, trunks=(.052, .150), grain=.0135, broader=.030, fuller=(.004, .005, .005),      # (half of his original's extra breadth kept, from bone and muscle: README, How broad; 66.7 cm over the sleeves there, 63.7 here)
    arm=dict(up=.266, fore=.227, hand=1.15, palm=.945, long=.94,
        round=((.64, None), (.95, 39.8), (1.05, 39.0), (1.15, 37.2), (1.29, 34.7), (1.42, 31.7), (1.55, 28.7), (1.69, 25.9), (1.82, 23.2), (1.95, 21.7), (2.05, 21.2), (2.20, 20.4), (2.40, 20.6), (2.65, 21.9), (2.90, 23.4))))
