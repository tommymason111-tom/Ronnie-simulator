# ALFIE'S CLOTHES (what each number is: whole.py WEARS; heights as if he were 1.8 m): a red football shirt with green sides, sleeves' undersides and collar, edged in yellow; plain black shorts
import numpy as np
V3 = lambda *a: np.array(a, float)
def past(c):
    """how far a place on his arms is past his cuffs, the arms hanging (their yellow and brown edge looks like skin to a camera, so it goes by place)"""
    o = np.full(len(c), -1.)
    for b, (n, d) in ((1, (V3(.1575, -.9678, -.1364), 1.1524)), (-1, (V3(.0307, -.9499, -.3400), 1.1520))): m = c[:, 0] * b > 0; o[m] = c[m] @ n + d
    return o
def kind(blue, light, c):
    """red, green and yellow cloth, black cloth, or him (his arms hanging)"""
    y, x = c[:, 1], np.abs(c[:, 0]); skin = (light > 92) & (blue < -34) & (blue > -102); black = (light < 42) & (np.abs(blue) < 12)
    o = np.where((y < .864) | (y < .95) & black, 2, 1); o = np.where((y < .62) & ((blue < -14) | (light > 48)), 0, o); o = np.where((x > .24) & (y < 1.32) & ((past(c) > 0) | (past(c) > -.035) & skin & (light > 130)) | (x > .26) & (y < 1.10), 0, o)
    o = np.where((y > 1.44) & (x < .13) & (skin | (blue < -4) & (blue > -50) & (light < 62)) | (y > 1.60), 0, o); return np.where(y < .53, 0, o)
def cloth(c):
    """how much a colour is his shirt's: not his skin, nor the dark up his sleeves"""
    f = lambda t: np.clip(t, 0, 1); r, g, b = c[:, 0], c[:, 1], c[:, 2]; m = c.mean(1); red = f((105 - m) / 10) * f((r - b - 60) / 10) * f((45 - np.abs(g - b)) / 10); green = f((g - r - 20) / 15); yellow = f((g - b - 60) / 15) * f((m - 95) / 15); return np.maximum(np.maximum(red, green), yellow) * f((m - 38) / 8)
RED, GREEN, YELLOW = (120., 28., 38.), (34., 117., 65.), (214., 190., 104.)
f = lambda t: np.clip(t, 0, 1)
def collar(p):
    """how wide his collar's made again: its two ends stop short of the point of the V, which is red"""
    return .034 - .027 * f((.058 - np.abs(p[:, 0])) / .014) * (p[:, 2] > 0)
def collar_drawn(c, p, v):
    """green, its edge yellow; between its two ends the shirt's own red"""
    v_ = f((v - .0065) / .0008)[:, None]; o = np.array(YELLOW) * (1 - v_) + np.array(GREEN) * v_; e = (f((.046 - np.abs(p[:, 0])) / .001) * (p[:, 2] > 0))[:, None]; r = f((c[:, 0] - c[:, 2] - 45) / 15)[:, None] * f((100 - c.mean(1)) / 15)[:, None]; return o * (1 - e) + (c * r + np.array(RED) * (1 - r)) * e
def side(p):
    """how far a place is from the piping at the back of his left side, which breaks up between his waist and the hem (drawn again from his ribs down)"""
    z = np.interp(p[:, 1], (.875, .98, 1.01, 1.04, 1.10, 1.13), (-.0365, -.0368, -.0382, -.0408, -.0462, -.0500)); return np.where((p[:, 0] > .12) & (p[:, 2] < 0) & (p[:, 1] > .884) & (p[:, 1] < 1.128), np.abs(p[:, 2] - z), 1.)
def tidy(c, p):
    """how much of a place on his shirt stays: not the white scraps (his badge is his), nor the broken yellow line along the back of the hem (drawn again)"""
    r, g, b = c.T; scrap = np.where(p[:, 2] < 0, f((c.min(1) - 112) / 14), f((c.min(1) - 85) / 20)) * ((p[:, 2] > 0) & (np.abs(p[:, 0]) < .028) & (p[:, 1] > 1.29) & (p[:, 1] < 1.37) | (p[:, 2] < 0) & (np.abs(p[:, 0]) > .13) & (np.abs(p[:, 0]) < .178) & (p[:, 1] > .98) & (p[:, 1] < 1.12)); neck = f((p[:, 1] - 1.425) / .005) * f((.085 - np.abs(p[:, 0])) / .01) * (p[:, 2] > 0) * f((c[:, 1] - 48) / 15); nape = f((p[:, 1] - 1.468) / .006) * (p[:, 2] < 0) * (np.abs(p[:, 0]) < .09) * (1 - f((r - g - 50) / 15) * f((70 - g) / 15)); scrap = np.maximum(np.maximum(scrap, neck), nape); tan = f((.935 - p[:, 1]) / .008) * (p[:, 2] > .0) * (np.abs(p[:, 0]) > .13) * f((g - 62) / 12) * f((r - g - 25) / 12) * f((72 - (g - b)) / 12); scrap = np.maximum(scrap, tan); line = f((.905 - p[:, 1]) / .008) * f((.014 - p[:, 2]) / .006) * (1 - np.maximum(f((g - r - 10) / 10), f((r - g - 60) / 15) * f((70 - g) / 15))); own = np.maximum(f((g - r - 10) / 10), f((r - g - 60) / 15) * f((70 - g) / 15)); return 1 - np.maximum(np.maximum(scrap, line), f((.020 - side(p)) / .004) * (1 - own))
def hem(p):
    """the yellow line along the hem, from one side's green round the back to the other's"""
    y = .8625 + .0065 * f((-p[:, 2] - .10) / .04) + .0125; a = f((.0030 - np.abs(p[:, 1] - y)) / .0008 + .5) * f((.028 - p[:, 2]) / .003); return np.tile([YELLOW], (len(p), 1)), np.maximum(a, f((.0024 - side(p)) / .0008 + .5))
PERSON = dict(tall=1.794, stain=lambda c, p: np.zeros(len(c), bool), cloth=lambda c: c.mean(1) < 62, glb='assets/squad/alfie.glb', kind=kind, only=V3(0, 1.1, .1), least=25, pieces=dict(shirt=1, shorts=2), waist=.985, shin=1., back=-.020, reach=True, fork=(.60, .82, .070), calm=.725, iron=0., dark=[60., 14., 22.],      # (up his sleeves: red cloth in shade)
    blades=50, collar_ok=None, waves=8, collar_drawn=collar_drawn, round=np.pi, cuff_in=.026, bands=((.0075, .0205, GREEN), (.0020, .0075, YELLOW), (-1., .0020, (74., 26., 24.))), mend=lambda c: np.ones(len(c)), flat=[(V3(.0145, 1.440, .082), .026)], mend_here=tidy, mend_from=lambda c: (c[:, 0] - c[:, 2] > 35) & (c.mean(1) < 100) & (c[:, 1] - c[:, 2] < 25), drawn=hem,
    neat=True, spread=5, vee=lambda p: f((.075 - np.abs(p[:, 0])) / .02) * (p[:, 2] > 0) * f((p[:, 1] - 1.38) / .03), sleeve_ok=cloth, arms=3.5, chest=1.28, collar=collar, armhole=(.212, 1.190), room=.002, cuff=(.67, .072, .070, .082, -.004), held=(1.424, -.037))
