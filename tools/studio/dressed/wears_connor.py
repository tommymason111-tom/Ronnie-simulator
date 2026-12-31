# CONNOR'S CLOTHES (what each number is: whole.py WEARS): a white T-shirt with a blue badge on his chest, black cargo shorts, and the yellow and purple band on his left wrist
import numpy as np
V3 = lambda *a: np.array(a, float)
def kind(blue, light, c):
    """white cloth, black cloth, or him"""
    y, x = c[:, 1], np.abs(c[:, 0]); o = np.where(light < 78, np.where(y < .97, 2, 1), np.where(blue < -22, 0, np.where(y < .84, 0, 1))); o = np.where((x > .30) & (y < 1.10) | (y > 1.575), 0, o); return np.where(y < .45, 0, o)
def band(*a):
    """a flat woven band, loose on his wrist"""
    from chloe import on_wrist; return on_wrist('_l', *a, lambda t: 0 * t - .010, [(-.0135, .0008, -.0135), (-.0135, .0022, -.0128), (-.0060, .0025, -.0060), (.0060, .0025, .0060), (.0135, .0022, .0128), (.0135, .0008, .0135)])
PERSON = dict(cloth=lambda c: c.mean(1) < 70, glb='assets/squad/connor.glb', kind=kind, only=V3(0, 1.1, .1), pieces=dict(shirt=1, shorts=2), waist=.985, shin=1., back=-.022, fork=(.54, .76, .055), iron=11., dark=[176., 174., 182.],      # (up his sleeves: white cloth in shade)
    blades=50, collar_ok=lambda c: np.clip((c.min(1) - 190) / 25, 0, 1) * np.clip((c[:, 2] - c[:, 0] + 12) / 10, 0, 1), arms=3.5, chest=1.28, collar=.030, armhole=(.225, 1.275), cuff=(.84, .074, .064, .086, -.004), held=(1.380, -.050), more=dict(band=band))
