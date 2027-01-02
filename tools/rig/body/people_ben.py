# BEN'S OWN NUMBERS (people.py says what each is). Short fair hair, clean shaven; an open tan overshirt with its sleeves rolled to the forearm over a white T-shirt, light jeans, white trainers, a tattooed left forearm with a steel watch: an ordinary well built man of his height between his own head and neck and his own shoes.
# His original's shoulder joint is 22.0 out, some of it bunched sleeve; its head stands .6 cm to his left of the middle and its feet 2.6. Skin tone between his neck's (.63 .20 .10) and his hands' (.62 .33 .24). Fingers and palm: fingers.py's by_height.
import numpy as np
V3 = lambda *a: np.array(a, float)
PERSON = dict(who='ben', name='BEN', height=1.80, long=True, parent=dict(sex='male', muscle=.45, weight=1.0), broader=.018,
    shoulder=V3(.204, 1.396, -.012), hip=V3(.108, .876, .033), knee=V3(.146, .474, .044), ankle=V3(.178, .087, -.044),
    elbow=V3(.487, 1.400, -.045), wrist=V3(.698, 1.405, -.032), roll=(0., 0.), across=V3(0, 0, 1),      # (arms straight out, palms down)
    neck=V3(.0085, 1.516, .012), tilt=27, head_by=V3(0, 0, -.0055), cx=.0085, cut_leg=.075, lean=(.11, .42, .024), sock_top=.36, ball=.040,
    shoe_top=(.099, .124, .094, .092), shoe_in=((.965, .010), (.90, .016), (.80, .004), (.70, -.020)), shoe_inside=V3(.50, .50, .52), sock=V3(.56, .56, .58), shoe_not=1.18, shoe_shift=V3(.026, 0, 0), shoe_first=True,      # (where his jeans' hem meets each shoe: outside, front, inside, back)
    hand=dict(knuckle=V3(.800, 1.406, -.028), along=V3(.998, 0, 0)), tone=V3(.62, .258, .165), grain_from='ronnie', trunks=(.052, .150), belly=.02, grain=.0125,
    ink={'axis': (1.401, -.036), 'from': .205, 'whole': {'l': (.572, .670)}},      # (his left forearm's tattoo, all round it, from his cuff to his watch)
    arm=dict(up=.270, fore=.223, hand=1.05, palm=.936, long=.813,
         round=((.64, None), (.80, 33.5), (.95, 32.5), (1.05, 32.4), (1.15, 32.4), (1.25, 31.4), (1.37, 29.5), (1.49, 27.2), (1.62, 24.6), (1.75, 22.2), (1.87, 20.3), (1.95, 19.4), (2.05, 19.1), (2.20, 18.6), (2.40, 18.8), (2.65, 20.1), (2.90, 21.6))))
