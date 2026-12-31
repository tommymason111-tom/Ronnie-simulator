# AIDAN'S OWN NUMBERS (people.py says what each is). Dark curls, glasses and a short beard; black bomber jacket open over a white T-shirt, blue jeans, white trainers: an ordinary big man of his height between his own head and neck and his own shoes.
# His original's shoulder joint is 21.8 out, some of it bunched sleeve. Skin tone between his neck's (.585 .265 .18) and his hands' (.535 .32 .27). curls: the loose ones are pieces of their own and come with his head.
import numpy as np
V3 = lambda *a: np.array(a, float)
PERSON = dict(who='aidan', name='AIDAN', height=1.775, long=True, curls=True, parent=dict(sex='male', muscle=.3, weight=1.0), broader=.018,
    shoulder=V3(.204, 1.390, .008), hip=V3(.100, .884, .036), knee=V3(.126, .483, .044), ankle=V3(.152, .088, -.045),
    elbow=V3(.476, 1.390, -.030), wrist=V3(.692, 1.404, -.025), roll=(0., 0.), across=V3(0, 0, 1),      # (arms straight out, palms down)
    neck=V3(-.006, 1.503, -.0115), tilt=32, head_by=V3(0, 0, -.0135), cx=-.006, cut_leg=.075, sock_top=.36, ball=.040,
    shoe_top=(.089, .119, .089, .082), shoe_in=((.965, .010), (.90, .016), (.80, .004), (.70, -.020)), shoe_inside=V3(.020, .020, .024), shoe_shift=V3(.0105, 0, 0), shoe_first=True,      # (where his jeans' hem meets each shoe: outside, front, inside, back)
    hand=dict(knuckle=V3(.798, 1.406, -.022), along=V3(.998, 0, 0)), tone=V3(.565, .288, .212), grain_from='ronnie', trunks=(.052, .150), belly=.02, grain=.0125,
    arm=dict(up=.257, fore=.219, hand=1.07, palm=.945, long=.95,
         round=((.64, None), (.80, 33.5), (.95, 32.5), (1.05, 32.4), (1.15, 32.4), (1.25, 31.6), (1.37, 29.9), (1.49, 27.5), (1.62, 24.9), (1.75, 22.4), (1.87, 20.5), (1.95, 19.7), (2.05, 19.4), (2.20, 18.9), (2.40, 19.1), (2.65, 20.4), (2.90, 21.9))))
