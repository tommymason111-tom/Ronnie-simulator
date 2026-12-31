# LEWIS'S CLOTHES (whole.py and trousered.py say what each is): a black T-shirt tucked into dark grey trousers with a belt, black shoes.
# Where his waistband's top edge and his hems run, read off the original's picture laid flat round him: (degrees round from the front, + to his left; how high).
import numpy as np
V3 = lambda *a: np.array(a, float)
def kind(blue, light, c): y = c[:, 1]; o = np.where((y > 1.10) & (np.abs(c[:, 0]) < .60) & (light < 62), 1, 0); return np.where((o == 0) & (y > .085) & (y < 1.13), 2, o)
PERSON = dict(how='trousered', glb='assets/squad/lewis.glb', kind=kind, least=60, only=V3(0, .5, 0), pieces=dict(shirt=1, shorts=2), here=V3(-.018, 0, 0), as_made=True, arms=3.5,
    waist=[(-180, 1.154), (-150, 1.156), (-130, 1.162), (-105, 1.161), (-80, 1.154), (-55, 1.136), (-40, 1.127), (-17, 1.116), (-5, 1.1145), (10, 1.1175), (27, 1.125), (57, 1.1395), (90, 1.156), (100, 1.159), (120, 1.1575), (145, 1.160)], belt=(0, .004, .013, .022, .031, .040, .047), belt_from=.98,
    hem_mid=(.115, -.065), hems={1: (.087, [(-180, .086), (-120, .085), (-80, .083), (-60, .0825), (-35, .093), (-20, .0985), (0, .1025), (17, .100), (35, .092), (60, .088), (90, .086)]), -1: (.087, [(-180, .086), (-80, .087), (-55, .091), (-30, .1005), (-15, .1005), (0, .0925), (20, .086), (40, .085), (90, .086)])},
    crotch=.835, web=.585, gap=((.55, .030), (.60, .027), (.70, .006), (.80, .002), (.90, .002)), cloth=lambda c: (c.mean(1) > 20) & (c[:, 0] < c[:, 2] + 12),
    neck=[(-180, 1.6585), (-135, 1.6575), (-90, 1.637), (-45, 1.602), (0, 1.581), (45, 1.6025), (90, 1.628), (135, 1.654)], neck_mid=.010, top_cloth=lambda c: (c.mean(1) < 60) & (c[:, 0] < c[:, 2] + 6), dark=(16., 16., 17.),
    armhole=(.215, 1.37), cuff=(.50, .062, .052, .070, -.002), held=(1.508, -.056), cuffs={1: [(.335, 0), (.345, 0)], -1: [(.335, 0), (.345, 0)]})
