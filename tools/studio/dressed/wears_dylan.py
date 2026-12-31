# DYLAN'S CLOTHES (what each number is: whole.py WEARS; heights as if he were 1.8 m): a sand T-shirt with short sleeves, short pink-brown shorts
import numpy as np
V3 = lambda *a: np.array(a, float)
def kind(blue, light, c):
    """sand cloth, pink-brown cloth, or him (his skin's far redder than either)"""
    y, x = c[:, 1], np.abs(c[:, 0]); o = np.where(blue < -51, 0, np.where((blue < -27) & (y < 1.00) | (y < .87), 2, 1)); o = np.where((x > .205) & (y < 1.30) & (y > 1.0) | (x > .20) & (y < 1.40) & (blue < -40), 0, o); o = np.where((x > .30) & (y < 1.10) | (y > 1.60) | (y < .585), 0, o); return o
def sand(c):
    """how much a colour is his T-shirt's: not skin, a dark fold, or the white baked on the top of his sleeves"""
    m, r = c.mean(1), c[:, 0] - c[:, 2]; f = lambda t: np.clip(t, 0, 1); return f((m - 158) / 15) * f((30 - r) / 6) * f((214 - m) / 8)
PERSON = dict(tall=1.645, cloth=lambda c: (c.mean(1) > 74) & (c[:, 0] - c[:, 2] > 16) & (c[:, 0] - c[:, 2] < 54), glb='assets/squad/dylan.glb', kind=kind, only=V3(0, 1.1, .1), pieces=dict(shirt=1, shorts=2), waist=.985, shin=1., back=0., fork=(.655, .80, .050), iron=11., dark=[150., 142., 132.],
    stain=lambda c, p: (c.mean(1) < 140) | (c[:, 0] - c[:, 2] > 27) | (c.min(1) > 214), plain=lambda c: (c.mean(1) > 168) & (c.mean(1) < 206) & (c[:, 0] - c[:, 2] < 24) & (c[:, 0] - c[:, 2] > 8),
    blades=50, collar_ok=sand, sleeve_ok=sand, arms=3.5, chest=1.28, collar=.030, armhole=(.218, 1.275), cuff=(.50, .070, .060, .080, -.003), held=(1.400, -.020))
