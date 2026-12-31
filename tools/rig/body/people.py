# EVERYBODY'S OWN NUMBERS, one entry each. Metres (cm where it says so), y up, facing +z. Sizes are read off their ORIGINAL model (original.py: bare skin only, never loose clothes); it's the only judge of size.
# arm: up, fore (shoulder to elbow, elbow to wrist); hand, palm, long (how thick the approved hand is made, and how long its palm and fingers, hands.py); round: how many cm round, 0 the shoulder, 1 the elbow, 2 the wrist, 3 the knuckles (None: as the body is there)
import numpy as np
V3 = lambda *a: np.array(a, float)
TOMMY = dict(who='tommy', name='TOMMY', arm=dict(up=.193, fore=.2108, hand=.865, palm=.80, long=.87, round=((.64, 30.6), (.80, 28.1), (.95, 25.6), (1.05, 25.4), (1.15, 25.2), (1.40, 24.5), (1.70, 18.9), (1.85, 16.5), (1.95, 15.7), (2.05, 15.4), (2.20, 15.1), (2.40, 15.3), (2.65, 16.3), (2.90, 17.5))))
# the body from here on is made by body2/whole.py: an ordinary body of their height and build (parent) between their own head and neck, and their own lower legs, socks and shoes
RONNIE = dict(who='ronnie', name='RONNIE', height=1.80,
    parent=dict(sex='male', muscle=.40, weight=.80),      # (the ordinary man of his height whose neck, forearms and calves are the size of his own: 13.1, 30.5 and 41.5 cm; his are 13.1, 30.6 and 42.5)
    shoulder=V3(.183, 1.405, -.012), hip=V3(.099, .900, -.004), knee=V3(.1127, .490, -.029), ankle=V3(.108, .100, -.058),      # (as he stands)
    elbow=V3(.462, 1.395, -.048), wrist=V3(.696, 1.397, -.0865),      # (on the original, his left; the right the same turned over. The game's own joint has his elbow 6 cm further out, under the sleeve: a 17.7 cm forearm, which nobody has)
    neck=V3(.0135, 1.540, .018), tilt=25., cx=.0135,      # (where his own neck starts: a slanted plane just over his collar; how far his head and shirt sit off the middle)
    cut_arm=.474, cut_leg=.522, leg_shift={1: V3(-.0048, 0, .012), -1: V3(-.0047, 0, -.012)}, sock_top=.240, sock_shoe=3.6, sock_thick=0.,
    hand=dict(palm=V3(.0716, -.3885, .9187), along=V3(.98, .02, .08), knuckle=V3(.806, 1.405, -.078), wide=.034, mid=.002, curl=((.004, 16, 24), (.042, 26, 36), (.066, 14, 20)), thumb=V3(.732, 1.418, -.052), web=(.014, .034, .803), thumb_in=44., thumb_over=24.),
    tone=V3(.556, .268, .177), new_calves=True, fine=.009,      # (his own hands' colour in his picture: the nearest to his face)
    windows=(('l', (30, 330, 0, 195)), ('r', (45, 340, 0, 182)), ('r', (45, 330, 118, 300))),      # (his calves' clean patches, laid flat: the skin's fine detail comes off them)
    trunks=(.052, .150), belly=.012, grain=.0135,
    broader=.020,      # (his original's shoulder joint is 22.1 cm from the middle, some of it bunched sleeve: 20.2 here)
    arm=dict(up=.261, fore=.217,      # (47.8 in all, the original's own: with arms hung alike its fingertips are 77 to 79 cm up)
         hand=1.04, palm=.945, long=.93, round=((.64, None), (.95, 30.6), (1.05, 30.6), (1.15, 30.5), (1.40, 27.6), (1.70, 21.6), (1.85, 19.3), (1.95, 18.6), (2.05, 18.5), (2.20, 17.9), (2.40, 18.1), (2.65, 19.3), (2.90, 20.7))))
PEOPLE = dict(tommy=TOMMY, ronnie=RONNIE)
