# ETHAN'S CLOTHES (what each number is: whole.py WEARS; heights as if he were 1.8 m): a black football shirt with a white collar, a chain on it, grey shorts, a black watch on his right wrist and a blue band on his left
import numpy as np
from scipy.spatial import cKDTree
V3 = lambda *a: np.array(a, float)
def kind(blue, light, c):
    """black cloth with white and grey on it, grey cloth, or him"""
    y, x = c[:, 1], np.abs(c[:, 0]); o = np.where(blue < -16, 0, np.where((y < .893) | (y < .93) & (light > 130), 2, 1)); o = np.where((y > 1.20) & (x < .20) & (y < 1.47), 1, o); o = np.where((x > .40) | (x > .29) & (y < 1.20) | (y > 1.60), 0, o); return np.where(y < .548, 0, o)
def cloth(c):
    """how much a colour is his shirt's, black or its white stripes: not his skin"""
    return np.clip((12 - (c[:, 0] - c[:, 2])) / 6, 0, 1)
def grey(c):
    """how much a colour is his shorts'"""
    f = lambda t: np.clip(t, 0, 1); m = c.mean(1); return f((m - 125) / 15) * f((238 - m) / 10) * f((14 - np.abs(c[:, 0] - c[:, 2])) / 5)
def seat(p):
    """the middle of his shorts, front and back: plain cloth (dark folds in his original)"""
    f = lambda t: np.clip(t, 0, 1); return f((.105 - np.abs(p[:, 0])) / .035) * f((p[:, 1] - .575) / .03) * f((.875 - p[:, 1]) / .04)
def white(c):
    """how much a colour is his collar's"""
    f = lambda t: np.clip(t, 0, 1); return f((c.mean(1) - 212) / 12) * f((14 - (c[:, 0] - c[:, 2])) / 6)      # (its shaded side made as white as the rest)
def band(*a, side='_l'):
    """a flat blue band on his left wrist, higher at the thumb's side"""
    from chloe import on_wrist; return on_wrist(side, *a, lambda t: -.0312 - .0105 * np.cos(t) + .0035 * np.sin(t), [(-.0070, .0006, -.0060), (-.0068, .0017, -.0058), (-.0035, .0020, -.0032), (.0035, .0020, .0032), (.0068, .0017, .0058), (.0070, .0006, .0060)])
UP = .045      # (his watch sits this much further up his arm than a wrist's things do)
def his_own(all_):
    """his model as it was made: in the game his right arm is his left one turned over, with the band on it, and his watch is gone"""
    from dress import skin, ROOT; g = skin.load_glb(ROOT + '/assets/squad/ethan.glb'); P = g['P'] * 1.8 / 1.775; return dict(all_, P=P, made=P, F=g['F'], uv=g['uv'][g['F']])
def strap(all_, *a):
    """his watch's black strap, right wrist"""
    from chloe import on_wrist; o = on_wrist('_r', his_own(all_), *a, lambda t: -.0265 - .0025 * np.cos(t) + .0025 * np.sin(t), [(-.0125, .0005, -.0105), (-.0123, .0022, -.0103), (-.0100, .0030, -.0090), (.0100, .0030, .0090), (.0123, .0022, .0103), (.0125, .0005, .0105)], up=UP); i = o['img']; i[i.mean(2) > 58] = (31, 32, 35); return o      # (black all round: the face is a piece of its own)
def face(all_, old, pic, man, M, *r):
    """its round white face"""
    from trousered import dial; return dial('_r', strap(all_, old, pic, man, M, *r), his_own(all_), old, pic, man, M, (75, 147, -.0405, -.0070), .036, .034, .0052, -.0235, 110, up=UP, p=2.)
def bright(c): return np.clip((c.mean(1) - 56) / 14, 0, 1)
def tidy(c, p):
    """how much of a place on his shirt stays: not the white scraps round his collar, nor his chain (drawn again whole), down to the pendant, which is his own"""
    p = p * 1.775 / 1.8; f = lambda t: np.clip(t, 0, 1); x, y = np.abs(p[:, 0]), p[:, 1]; front = f((y - 1.3772) / .002) * f((.066 - x) / .004) * (p[:, 2] > 0); by = f((y - 1.468) / .005) * f((.118 - x) / .008); return 1 - bright(c) * np.maximum(front, by)
def chain(p):
    """his silver chain: from under his collar down to the pendant, with the shadow under it"""
    p = p * 1.775 / 1.8; t = np.linspace(0, 1, 160)[:, None]; low = np.array([-.0024, 1.3772]); o, a = np.full((len(p), 3), 200.), np.zeros(len(p)); near = np.where((p[:, 2] > 0) & (np.abs(p[:, 0]) < .08) & (p[:, 1] > 1.37) & (p[:, 1] < 1.50))[0]
    if not len(near): return o, a
    q = p[near, :2]; d = np.full(len(q), 1.); g, sh = d.copy(), d.copy()
    for b in (1, -1): line = low + t * (np.array([b * .060, 1.482]) - low) + 4 * t * (1 - t) * np.array([b * .0022, -.0030]); e, i = cKDTree(line).query(q); g = np.where(e < d, i * .121 / 160, g); d = np.minimum(d, e); sh = np.minimum(sh, cKDTree(line - [0, .0014]).query(q)[0])
    f = lambda t: np.clip(t, 0, 1); on = f((.00125 - d) / .0006); under = .55 * f((.0019 - sh) / .0011) * (1 - on); a[near] = np.maximum(on, under); o[near] = np.where(on > .02, 196 + 34 * np.sin(g / .0024 * 2 * np.pi), 14)[:, None] * np.array([1., 1., 1.03]); return np.clip(o, 0, 255), a
def band_r(*a):
    """the same on his right wrist (as the game has him; in his own model it's a black watch: watch=strap, face=face)"""
    return band(*a, side='_r')
PERSON = dict(mend_low=grey, plain_low=seat, tall=1.775, stain=lambda c, p: np.zeros(len(c), bool), cloth=lambda c: (c.mean(1) > 105) & (np.abs(c[:, 0] - c[:, 2]) < 14), glb='assets/squad/ethan.glb', kind=kind, only=V3(0, 1.1, .1), pieces=dict(shirt=1, shorts=2), waist=.985, shin=1., back=-.023, reach=True, aside=.004, fork=(.61, .83, .070), iron=0., calm=.725, neat=True, flat=[(V3(.0345, 1.438, .072), .030)], dark=[24., 24., 27.],      # (up his sleeves: black cloth in shade)
    blades=50, collar_ok=white, sleeve_ok=cloth, cuff_in=.012, arms=3.5, chest=1.28, collar=.040, armhole=(.212, 1.190), room=.002, cuff=(.67, .076, .074, .086, -.004), held=(1.400, -.030), mend=lambda c: np.ones(len(c)), mend_here=tidy, mend_from=lambda c: c.mean(1) < 48, drawn=chain, marl=((-.150, -.060, .60, .82),), sleeve_at=lambda c, p: 1 - bright(c) * np.clip((1.395 - p[:, 1]) / .01, 0, 1),
    more=dict(band=band, band_r=band_r))
