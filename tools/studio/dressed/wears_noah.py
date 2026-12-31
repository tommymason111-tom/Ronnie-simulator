# NOAH'S CLOTHES (what each number is: whole.py WEARS; heights as if he were 1.8 m): a white T-shirt pulled into a V by the sunglasses hung on it, a purple face and lettering beside them, black shorts
import numpy as np
V3 = lambda *a: np.array(a, float)
def kind(blue, light, c):
    """white cloth (his sunglasses with it), black cloth, or him"""
    y, x = c[:, 1], np.abs(c[:, 0]); o = np.where((light < 150) & (y < 1.00) & (blue > -20), 2, np.where(light < 78, 1, np.where(blue < -22, 0, np.where(y < .84, 0, 1)))); o = np.where((x > .30) & (y < 1.10) & (o != 2) | (y > 1.600), 0, o); return np.where(y < .47, 0, o)
def collar(p):
    """how wide a collar's made again: hardly any at the point of the V, where his sunglasses hang"""
    f = np.exp(-(p[:, 0] / .055) ** 2) * (p[:, 2] > 0) * np.clip((1.50 - p[:, 1]) / .03, 0, 1); return .030 - .010 * f
def glasses(p):
    """how much a place on his shirt is his sunglasses"""
    f = lambda t: np.clip(t, 0, 1); return f((.041 - np.abs(p[:, 0] - .014)) / .010) * f((p[:, 1] - 1.295) / .010) * f((1.456 - p[:, 1]) / .010) * (p[:, 2] > 0)
PERSON = dict(tall=1.723, aside=.019, hung=dict(glasses=glasses), holes=14, stain=lambda c, p: (c.mean(1) < 95) & (p[:, 2] < 0) | (c.mean(1) < 130) & (p[:, 1] > 1.45) | (glasses(p) > 0), plain=lambda c: c.min(1) > 185, cloth=lambda c: c.mean(1) < 70, glb='assets/squad/noah.glb', kind=kind, only=V3(0, 1.1, .1), pieces=dict(shirt=1, shorts=2), waist=.985, shin=1., back=-.022, fork=(.54, .84, .075), iron=11., dark=[176., 174., 182.],
    blades=50, collar_ok=lambda c: np.clip((c.min(1) - 190) / 25, 0, 1) * np.clip((c[:, 2] - c[:, 0] + 12) / 10, 0, 1), arms=3.5, chest=1.28, collar=collar, waves=5, armhole=(.232, 1.214), room=.002, round_back=((1.05, 1.17, 1.25, 1.34, 1.38, 1.42, 1.47, 1.50), (0, .024, .032, .040, .034, .022, .006, 0)), cuff=(.84, .074, .064, .086, -.004), held=(1.410, -.050))
