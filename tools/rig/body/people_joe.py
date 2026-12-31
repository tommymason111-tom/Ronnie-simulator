# JOE'S OWN NUMBERS (people.py says what each is). Short dark hair, glasses, clean shaven; an open quilted jacket with a hood over a grey hoodie, blue jeans, black trainers: an ordinary man of his height between his own head and neck and his own shoes.
# His original's shoulder joint is 18.4 out as made. Skin tone between his face's (.60 .25 .135) and his hands' (.80 .35 .22). Fingers and palm: fingers.py's by_height.
import numpy as np
V3 = lambda *a: np.array(a, float)
PERSON = dict(who='joe', name='JOE', height=1.68, long=True, parent=dict(sex='male', muscle=.4, weight=1.05), broader=.012,
    shoulder=V3(.172, 1.300, -.022), hip=V3(.094, .838, -.004), knee=V3(.108, .459, .015), ankle=V3(.121, .086, -.062),
    elbow=V3(.462, 1.298, -.046), wrist=V3(.678, 1.289, -.020), roll=(0., 0.), across=V3(0, 0, 1),      # (arms straight out, palms down)
    neck=V3(.0005, 1.425, .008), tilt=38, head_by=V3(0, 0, -.005), cx=0., cut_leg=.075, sock_top=.36, legs_under=(.86, .67, .76), ball=.030,
    shoe_top=(.079, .112, .079, .072), shoe_in=((.965, .010), (.90, .016), (.80, .004), (.70, -.020)), shoe_inside=V3(.012, .012, .013), shoe_not=1.3, shoe_edge=V3(.020, .020, .021), shoe_shift=V3(.0098, 0, 0), shoe_first=True,      # (where his jeans' hem meets each shoe: outside, front, inside, back)
    hand=dict(knuckle=V3(.771, 1.290, -.012), along=V3(.998, 0, 0)), tone=V3(.59, .247, .140), grain_from='ronnie', trunks=(.052, .150), belly=.02, grain=.0125,
    arm=dict(up=.270, fore=.228, hand=1.03, palm=.891, long=.747,
         round=((.64, None), (.80, 31.0), (.95, 30.2), (1.05, 30.0), (1.15, 30.0), (1.25, 29.2), (1.37, 27.6), (1.49, 25.4), (1.62, 23.0), (1.75, 20.9), (1.87, 19.3), (1.95, 18.5), (2.05, 18.2), (2.20, 17.8), (2.40, 18.0), (2.65, 19.1), (2.90, 20.6))))
