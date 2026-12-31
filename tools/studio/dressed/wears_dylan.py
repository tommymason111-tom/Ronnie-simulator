# DYLAN'S CLOTHES (what each number is: whole.py WEARS; heights as if he were 1.8 m): a sand T-shirt with short sleeves, short pink-brown shorts
import numpy as np
V3 = lambda *a: np.array(a, float)
def kind(blue, light, c):
    """sand cloth, pink-brown cloth, or him (his skin's far redder than either)"""
    y, x = c[:, 1], np.abs(c[:, 0]); o = np.where(blue < -51, 0, np.where((blue < -27) & (y < 1.00) | (y < .87), 2, 1)); o = np.where((x > .205) & (y < 1.30) & (y > 1.0) | (x > .20) & (y < 1.40) & (blue < -50), 0, o); o = np.where((x > .30) & (y < 1.10) | (y > 1.60) | (y < .585), 0, o); return o
def sand(c):
    """how much a colour is his T-shirt's: not skin, a dark fold, or the white baked on the top of his sleeves"""
    m, r = c.mean(1), c[:, 0] - c[:, 2]; f = lambda t: np.clip(t, 0, 1); return f((m - 158) / 15) * f((30 - r) / 6) * f((205 - m) / 8)
def rose(c):
    """how much a colour is his shorts'"""
    m, r = c.mean(1), c[:, 0] - c[:, 2]; f = lambda t: np.clip(t, 0, 1); return f((m - 88) / 12) * f((170 - m) / 10) * f((r - 14) / 6) * f((58 - r) / 6)
def seat(p):
    """the middle of his shorts, front and back: plain cloth (his original's is torn there, and dark)"""
    f = lambda t: np.clip(t, 0, 1); return f((.105 - np.abs(p[:, 0])) / .035) * f((p[:, 1] - .600) / .03) * f((.885 - p[:, 1]) / .04)
PERSON = dict(mend=sand, mend_low=rose, plain_low=seat, tall=1.645, cloth=lambda c: (c.mean(1) > 74) & (c[:, 0] - c[:, 2] > 16) & (c[:, 0] - c[:, 2] < 54), glb='assets/squad/dylan.glb', kind=kind, only=V3(0, 1.1, .1), pieces=dict(shirt=1, shorts=2), waist=.985, shin=1., back=-.033, aside=-.010, holes=14, torn=lambda c: abs(c[0]) < .06 and .655 < c[1] < .86, fork=(.655, .84, .070), iron=11., dark=[150., 142., 132.],
    blades=50, collar_ok=sand, sleeve_ok=sand, calm=.735, thin=V3(.071, 1.396, .101), arms=3.5, chest=1.28, collar=.030, armhole=(.200, 1.226), room=.002, round_back=((1.05, 1.15, 1.25, 1.36, 1.42, 1.47), (0, .010, .012, .012, .006, 0)), cuff=(.50, .070, .072, .080, -.003), held=(1.400, -.020))
