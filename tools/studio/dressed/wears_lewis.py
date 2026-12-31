# LEWIS'S CLOTHES (whole.py and trousered.py say what each is): a black T-shirt tucked into dark grey trousers with a belt, black shoes.
# His collar is his original's shape, let down with his shoulders: there it stands 1.659 high behind and 1.581 in front, pushed up his neck by the game's raised shoulders.
# Where his waistband's top edge and his hems run, read off the original's picture laid flat round him: (degrees round from the front, + to his left; how high).
import numpy as np
V3 = lambda *a: np.array(a, float)
def kind(blue, light, c): y = c[:, 1]; o = np.where((y > 1.10) & (np.abs(c[:, 0]) < .60) & (light < 62), 1, 0); return np.where((o == 0) & (y > .085) & (y < 1.13), 2, o)
def watch(*a):
    """his steel watch on his left wrist: a strap 1.7 cm wide, its face on the outside of his wrist (chloe.py on_wrist(); where it is: his original's wrist laid flat)"""
    from chloe import on_wrist; return on_wrist('_l', *a, lambda t: -.003 - .003 * np.cos(t) + .001 * np.sin(t), [(-.0082, .0004, -.0074), (-.0080, .0020, -.0072), (-.0066, .0030, -.0062), (0, .0034, 0), (.0066, .0030, .0062), (.0080, .0020, .0072), (.0082, .0004, .0074)])
def face(out, *a): from trousered import dial; return dial('_l', out['watch'], *a, (63, 116, -.0095, .0062), .031, .027, .0042, -.0018, 87)
PERSON = dict(how='trousered', glb='assets/squad/lewis.glb', kind=kind, least=60, only=V3(0, .5, 0), pieces=dict(shirt=1, shorts=2), here=V3(-.018, 0, 0), as_made=True, arms=2.5,
    waist=[(-180, 1.154), (-150, 1.156), (-130, 1.162), (-105, 1.161), (-80, 1.154), (-55, 1.136), (-40, 1.127), (-17, 1.116), (-5, 1.1145), (10, 1.1175), (27, 1.125), (57, 1.1395), (90, 1.156), (100, 1.159), (120, 1.1575), (145, 1.160)], belt=(0, .004, .013, .022, .031, .040, .047), belt_from=.98,
    hem_mid=(.115, -.065), hems={1: (.087, [(-180, .086), (-120, .085), (-80, .083), (-60, .0825), (-35, .093), (-20, .0985), (0, .1025), (17, .100), (35, .092), (60, .088), (90, .086)]), -1: (.087, [(-180, .086), (-80, .087), (-55, .091), (-30, .1005), (-15, .1005), (0, .0925), (20, .086), (40, .085), (90, .086)])},
    crotch=.835, web=.585, gap=((.55, .030), (.60, .027), (.70, .006), (.80, .002), (.90, .002)), cloth=lambda c: (c.mean(1) > 20) & (c[:, 0] < c[:, 2] + 12),
    neck=[(-180, 1.634), (-135, 1.630), (-90, 1.614), (-45, 1.590), (0, 1.570), (45, 1.590), (90, 1.614), (135, 1.630)], neck_mid=.010, top_cloth=lambda c: (c.mean(1) < 60) & (c[:, 0] < c[:, 2] + 6), dark=(16., 16., 17.),
    armhole=(.238, 1.37), sides=(.014, 1.18, 1.36), cuff=(.50, .062, .052, .070, -.002), held=(1.508, -.056), more=dict(watch=watch), then=dict(face=face), along=20, cuffs={1: [(.335, 0), (.345, 0)], -1: [(.335, 0), (.345, 0)]})
