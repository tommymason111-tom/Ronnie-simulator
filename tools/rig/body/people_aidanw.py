# AIDAN W'S OWN NUMBERS (people.py says what each is). Black zip-necked top worn loose over black cargo trousers, black shoes: an ordinary heavy, strong man of his height between his own head and neck and his own shoes.
# Skin: his original's arms are far pinker and paler (.79 .33 .24) than his face (.33 .10 .07, beard and all) and neck (.54 .21 .13): one tone here, his neck's towards his arms'.
import numpy as np
V3 = lambda *a: np.array(a, float)
PERSON = dict(who='aidanw', name='AIDAN W', height=1.655, long=True, parent=dict(sex='male', muscle=.5, weight=1.0),
    shoulder=V3(.198, 1.307, -.008), hip=V3(.095, .850, -.006), knee=V3(.095, .467, .002), ankle=V3(.104, .088, -.050),      # (his original's shoulder joint is 20.5 out, some of it bunched sleeve)
    elbow=V3(.447, 1.324, -.020), wrist=V3(.650, 1.333, .022), roll=(0., 0.), across=V3(0, 0, 1),      # (arms straight out, palms down)
    neck=V3(.001, 1.422, .012), tilt=25., cx=.001, cut_leg=.080, sock_top=.34, ball=.062, shoe_top=(.057, .081, .048, .045), shoe_in=((.965, .010), (.90, .016), (.80, .004), (.70, -.020)), shoe_inside=V3(.005, .005, .005),
    broader=.018, fuller=(.010, .008, .008),      # (README, How broad)
    hand=dict(knuckle=V3(.752, 1.334, .040), along=V3(.99, 0, .10)), tone=V3(.60, .240, .162), grain_from='ronnie', trunks=(.052, .150), belly=.02, grain=.0125,
    arm=dict(up=.248, fore=.210,      # (45.8 in all, the original's own, shared 54 to 46)
         hand=1.03, palm=.895, long=.747, round=((.64, None), (.80, 34.6), (.95, 33.2), (1.05, 32.8), (1.15, 32.5), (1.25, 31.4), (1.37, 30.0), (1.49, 28.1), (1.62, 25.9), (1.75, 23.6), (1.87, 21.6), (1.95, 20.6), (2.05, 20.2), (2.20, 19.7), (2.40, 19.9), (2.65, 21.1), (2.90, 22.6))))
