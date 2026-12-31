# LEWIS'S OWN NUMBERS (people.py says what each is). Black T-shirt tucked into grey trousers: an ordinary slim, strong man of his height between his own head and neck and his own black shoes.
# His whole original (head, trunk, legs) sits 1.8 cm to his right of its bones: cx puts it all back in the middle. Skin tone between his neck's (.392 .171 .107) and his hands' (.442 .189 .131), towards his face.
import numpy as np
V3 = lambda *a: np.array(a, float)
PERSON = dict(who='lewis', name='LEWIS', height=1.88, long=True, parent=dict(sex='male', muscle=.4, weight=.3),
    shoulder=V3(.197, 1.500, -.022), hip=V3(.100, .945, -.022), knee=V3(.112, .505, -.002), ankle=V3(.124, .090, -.066),      # (as he stands, from the middle of him; his original's shoulder joint is 21.1 out, 1.4 of it bunched sleeve)
    elbow=V3(.477, 1.499, -.055), wrist=V3(.710, 1.491, -.013), roll=(0., 0.), across=V3(0, 0, 1),      # (arms straight out, palms down)
    neck=V3(-.018, 1.638, .012), tilt=25., cx=-.018, cut_leg=.075, sock_top=.36, ball=.045, shoe_top=(.077, .091, .073, .077), shoe_in=((.965, .010), (.90, .016), (.80, .004), (.70, -.020)), shoe_inside=V3(.012, .012, .013), shoe_shift=V3(.012, 0, -.002),
    # shoe_top: where his trousers' hem meets each shoe, off the floor: outside, front, inside, back (his shoes and trousers are too alike to find it by colour), a little under it; shoe_in: from there it goes on up inside the trousers
    broader=.019, fuller=(.009, .007, .008),      # (about half his original's breadth kept, from bone and muscle: README, How broad)
    hand=dict(knuckle=V3(.813, 1.488, .017), along=V3(.998, .05, 0)), tone=V3(.455, .203, .136), grain_from='ronnie', trunks=(.052, .150), belly=0., grain=.0125,
    arm=dict(up=.280, fore=.237,      # (51.7 in all, the original's own, shared 54 to 46)
         hand=1.08, palm=1.005, long=1.0, round=((.64, None), (.80, 32.0), (.95, 31.4), (1.05, 31.9), (1.15, 32.9), (1.25, 32.3), (1.37, 30.5), (1.49, 27.8), (1.62, 24.9), (1.75, 22.2), (1.87, 20.1), (1.95, 19.3), (2.05, 19.1), (2.20, 18.6), (2.40, 18.8), (2.65, 20.0), (2.90, 21.5))))
