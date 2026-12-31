# IAN'S OWN NUMBERS (people.py says what each is). Cap, white beard, green hoodie, camouflage trousers and clogs: an ordinary heavy man of his height between his own head and neck and his own shoes. All that shows of him is his head, his hands and his shoes.
# His original's head, trunk and legs sit 1.3 cm to his right of its bones: cx puts it all back in the middle. Its shoulder joint is 21.8 out, some of it bunched sleeve. Skin tone between his neck's (.37 .15 .09) and his hands' (.48 .23 .15).
import numpy as np
V3 = lambda *a: np.array(a, float)
PERSON = dict(who='ian', name='IAN', height=1.765, long=True, parent=dict(sex='male', muscle=.5, weight=1.0), broader=.018,      # (broader: the owner wants about half his original's width back across the shoulders: his joints that much further out, chest and back spread to carry it, as Ronnie's)
   
    shoulder=V3(.206, 1.391, -.030), hip=V3(.100, .885, -.008), knee=V3(.114, .478, .006), ankle=V3(.126, .090, -.078),
    elbow=V3(.471, 1.393, -.058), wrist=V3(.700, 1.408, -.066), roll=(0., 0.), across=V3(0, 0, 1),      # (arms straight out, palms down)
    neck=V3(-.0127, 1.499, -.002), tilt=24., cx=-.0127, cut_leg=.075, sock_top=.36, ball=.030,
    shoe_top=(.074, .108, .074, .056), shoe_in=((.965, .008), (.90, .014), (.80, .004), (.70, -.020)), shoe_inside=V3(.030, .028, .020), shoe_shift=V3(.041, 0, -.0015), shoe_first=True,      # (where his trousers' hem meets each shoe: outside, front, inside, back)
    hand=dict(knuckle=V3(.806, 1.410, -.062), along=V3(.998, 0, 0)), tone=V3(.455, .206, .140), grain_from='ronnie', trunks=(.052, .150), belly=.02, grain=.0125,
    arm=dict(up=.265, fore=.226,      # (49.1 in all, the original's own, shared 54 to 46)
         hand=1.07, palm=.90, long=.763, round=((.64, None), (.80, 33.5), (.95, 32.5), (1.05, 32.4), (1.15, 32.4), (1.25, 31.6), (1.37, 29.9), (1.49, 27.5), (1.62, 24.9), (1.75, 22.4), (1.87, 20.5), (1.95, 19.7), (2.05, 19.4), (2.20, 18.9), (2.40, 19.1), (2.65, 20.4), (2.90, 21.9))))
