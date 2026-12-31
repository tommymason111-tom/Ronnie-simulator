# NOAH'S OWN NUMBERS (what each means: people.py). A big lad like Connor (people_connor.py), 7 cm shorter: a white T-shirt pulled into a V by his sunglasses, black shorts, bare ankles over white shoes; neck 14.7 across, forearms 36, calves 46 cm round in his original
import numpy as np
V3 = lambda *a: np.array(a, float)
PERSON = dict(who='noah', name='NOAH', height=1.723,
    parent=dict(sex='male', muscle=.45, weight=1.35), belly=.050, waist=.10, crisp=-1.,
    shoulder=V3(.177, 1.350, -.022), hip=V3(.099, .857, -.008), knee=V3(.122, .478, -.034), ankle=V3(.136, .098, -.066),
    elbow=V3(.4635, 1.386, -.056), wrist=V3(.675, 1.401, -.050), roll=(0., 0.), across=V3(0, 0, 1),      # (on the original: palms down)
    neck=V3(.0228, 1.494, .006), tilt=32., cx=.0228,      # (his T-shirt is open lower in front than Connor's)
    cut_arm=.480, cut_leg=.445, leg_shift={1: V3(-.021, 0, 0), -1: V3(-.009, 0, 0)}, leg_lean={1: -.029, -1: -.027}, sock_top=.134, sock_shoe=3.6, sock_thick=0.,
    hand=dict(palm=V3(0, -1, 0), along=V3(1, 0, 0), knuckle=V3(.787, 1.411, -.044), wide=.043, mid=.0, curl=((.004, 0, 0), (.042, 0, 0), (.066, 0, 0)), thumb=V3(.712, 1.402, -.018), web=(.014, .034, .772), thumb_in=0., thumb_over=0.),
    tone=V3(.530, .266, .195), new_calves=True, grain_from='ronnie',
    knees=.028, trunks=(.052, .150), grain=.0135,
    broader=.036, fuller=(.007, .006, .006),      # (README, How broad)
    arm=dict(up=.254, fore=.216, hand=1.10, palm=.945, long=.94,
        round=((.64, None), (.95, 36.3), (1.10, 36.1), (1.26, 34.6), (1.41, 32.3), (1.55, 29.9), (1.69, 27.5), (1.82, 25.0), (1.94, 22.8), (2.05, 21.6), (2.20, 20.2), (2.40, 19.9), (2.65, 21.0), (2.90, 22.4))))
