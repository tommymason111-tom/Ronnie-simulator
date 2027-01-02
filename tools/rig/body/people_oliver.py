# OLIVER'S OWN NUMBERS (people.py says what each is). A black and mustard zip fleece, black cuffed cargo trousers, white high-topped trainers, a navy cap and glasses: only his face and hands are skin, so an ordinary heavy man of his height between his own head and neck and his own shoes.
# Skin: his original's hands (.59 .31 .24) are greyer than his cheeks (.64 .24 .16): his cheeks' here.
import numpy as np
V3 = lambda *a: np.array(a, float)
PERSON = dict(who='oliver', name='OLIVER', height=1.735, long=True, parent=dict(sex='male', muscle=.5, weight=.95),
    shoulder=V3(.204, 1.361, -.006), hip=V3(.104, .880, .001), knee=V3(.120, .485, .008), ankle=V3(.158, .088, -.036),      # (his original's shoulder joint is 21.4 out, some of it bunched sleeve)
    elbow=V3(.464, 1.364, -.018), wrist=V3(.686, 1.367, -.027), roll=(0., 0.), across=V3(0, 0, 1),      # (arms straight out, palms down)
    neck=V3(.008, 1.540, .012), tilt=24., cx=.008, cut_leg=.172, sock_top=.34, ball=.060, shoe_top=(.147, .149, .146, .143), shoe_in=((.965, .010), (.93, .018), (.88, .026)), shoe_inside=V3(.012, .012, .013),
    broader=.018, fuller=(.010, .008, .008),      # (README, How broad)
    hand=dict(knuckle=V3(.792, 1.371, -.034), along=V3(.99, -.05, .04)), tone=V3(.60, .238, .160), grain_from='ronnie', trunks=(.052, .150), belly=.02, grain=.0125,
    arm=dict(up=.260, fore=.222,      # (48.2 in all, the original's own, shared 54 to 46)
         hand=1.03, palm=.920, long=.803, round=((.64, None), (.80, 34.0), (.95, 32.6), (1.05, 32.2), (1.15, 31.8), (1.25, 30.7), (1.37, 29.2), (1.49, 27.3), (1.62, 25.1), (1.75, 22.9), (1.87, 21.0), (1.95, 20.1), (2.05, 19.8), (2.20, 19.4), (2.40, 19.7), (2.65, 21.0), (2.90, 22.5))))
