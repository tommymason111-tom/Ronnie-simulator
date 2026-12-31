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
         hand=1.04, palm=.945, long=.796, round=((.64, None), (.95, 30.6), (1.05, 30.6), (1.15, 30.5), (1.40, 27.6), (1.70, 21.6), (1.85, 19.3), (1.95, 18.6), (2.05, 18.5), (2.20, 17.9), (2.40, 18.1), (2.65, 19.3), (2.90, 20.7))))
# (made by fitted.py: her own clothes fit close, so her size is read through them, top 4 mm and jeans 5 mm thick, and at her bare waist, 31 cm wide. Always in a plain high-necked vest and cycling shorts)
CHLOE = dict(who='chloe', name='CHLOE', height=1.70, parent=dict(sex='female', muscle=.5, weight=.45),
    shoulder=V3(.165, 1.338, -.045), hip=V3(.095, .870, -.020), knee=V3(.084, .475, -.036), ankle=V3(.080, .090, -.068),      # (her original's as the game stands it: shoulder joints 16.5 from the middle, 132.4 up)
    elbow=V3(.430, 1.360, -.050), wrist=V3(.654, 1.366, -.040), roll=(0., 0.), across=V3(0, 0, 1), out=10.,      # (arms straight out, palms down)
    neck=V3(-.0005, 1.420, -.042), tilt=25., cx=-.0005, cut_leg=.066, ball=.045, fork=.79, crisp=0.,
    trunk=((.74, .1955, -.113, .091), (.78, .2025, -.137, .093), (.82, .2035, -.158, .091), (.86, .201, -.170, .099), (.90, .197, -.171, .114), (.94, .192, -.159, .125), (.98, .1805, -.134, .130), (1.02, .164, -.104, .130), (1.05, .154, -.089, .127), (1.10, .1465, -.084, .1275), (1.14, .1455, -.094, .1305), (1.18, .147, -.111, .136), (1.22, .153, -.121, .142), (1.26, .164, -.133, .143)),      # (how high: half as wide, back, front)
    legs=((.066, .080, -.066, .054, .082), (.10, .080, -.066, .060, .086), (.13, .081, -.067, .064, .084), (.18, .083, -.071, .080, .094), (.24, .087, -.075, .099, .105), (.30, .0905, -.0755, .1145, .116), (.36, .0925, -.0705, .1215, .1275), (.42, .0910, -.058, .1205, .1255), (.48, .085, -.038, .1205, .129), (.54, .083, -.025, .134, .146), (.60, .0855, -.0215, .150, .169), (.66, .0885, -.0175, .1730, .1905), (.72, .0965, -.0115, .1905, .200), (.78, .1025, -.022, .2035, .227)),      # (how high: its middle across and front to back, its width and depth)
    upper_round=((.20, 37.0), (.32, 37.0), (.44, 36.2), (.55, 34.7), (.66, 32.9), (.77, 30.8), (.885, 29.8)),      # (how far down the upper arm: cm round, bare in her original)
    lift=((0., 0.), (.045, .015), (.060, .0275), (.07, .0265), (.08, .0235), (.10, .018), (.12, .0125), (.14, .007), (.16, .003), (.18, .001), (.20, 0.), (.5, 0.)), lift_from=(1.262, .12, -.005),      # (the slope from her neck to her shoulders: how far out, how much higher; her original's line less its raised arms and her top)
    neckline=.022, hem=.60, cloth=dict(waist=1.03, vest=V3(.030, .034, .046), shorts=V3(.013, .014, .018)),
    hand=dict(knuckle=V3(.7636, 1.3833, -.0161), along=V3(.998, .05, 0)), tone=V3(.715, .385, .280), grain=.0125, grain_from='ronnie',      # (between her own face, .64 .26 .19, and her own arms, .84 .55 .43)
    gentle=dict(mottle=.33, places=.45, grain=0., pores=1.7, moles=0, shoe=.13, lines=.65, arms=1.9),      # (soft even skin: a third of the men's mottling, under half of their redder and paler places, none of the calf grain with its hairs (fine soft pores instead), no shade painted at the ankle by the shoe, veins and creases softer, her arms' picture twice as sharp for the tattoos)
    ink={'axis': (1.369, -.058), 'from': .162, 'l': ((.283, .362),), 'r': ((.298, .362), (.432, .478))},      # (the tattoos on her original's arms: where the arm's middle is, and between which places along it)
   
    arm=dict(up=.2695, fore=.2245, hand=.93, palm=.965, long=.844, round=((.64, None), (.77, 30.8), (.885, 29.8), (1.0, 30.2), (1.134, 29.8), (1.27, 28.2), (1.40, 26.4), (1.536, 24.4), (1.67, 22.4), (1.80, 20.0), (1.90, 18.4), (2.0, 17.5), (2.10, 17.0), (2.25, 16.7), (2.45, 16.8), (2.68, 17.8), (2.90, 19.0))))
PEOPLE = dict(tommy=TOMMY, ronnie=RONNIE, chloe=CHLOE)
# somebody new gets a file of their own, people_<who>.py beside this one, with PERSON = dict(...) in it: nothing here changes, and two people can be made at once
import os as _os, re as _re, importlib as _im, sys as _sys
_here = _os.path.dirname(_os.path.abspath(__file__)); _sys.path.insert(0, _here)
for _f in sorted(_os.listdir(_here)):
    _m = _re.fullmatch(r'people_(\w+)\.py', _f)
    if _m: PEOPLE[_m[1]] = _im.import_module(_f[:-3]).PERSON
