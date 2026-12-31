# OLIVER'S CLOTHES (longs.py says what each number is): his zip fleece, black over mustard, its collar up, its badges and pockets; black cargo trousers gathered at the ankle over his white high-topped trainers
import numpy as np
V3 = lambda *a: np.array(a, float)
BLACK = V3(41, 40, 42)
def black(c, p):
    """his sleeves' own colours, black all the way from the seam (the mustard of his chest runs over it in the picture; never shaded to it)"""
    k = np.clip((c[:, 0] - c[:, 2] - 8) / 10, 0, 1)[:, None] * (np.abs(p[:, :1]) < .60); return c * (1 - k) + np.minimum(BLACK, c.max(1, keepdims=True)) * k
PERSON = dict(how='longs', glb='assets/squad/oliver.glb', kind=lambda blue, light, c: np.where(c[:, 1] < .88, 2, 1), pieces=dict(shirt=1, shorts=2), arms=2., own_legs=True, chest=1.24, here=V3(.002, 0, 0),
    cloth=lambda c, p: c[:, 0] - c[:, 2] < 22,      # (the sleeves' cloth, not his hands)
    hem_y=(.84, .93), armhole=(.224, 1.25), hood=(.085, .17), thick=.016, dark=[17., 17., 18.],
    trouser=lambda c, p: (p[:, 1] < .872) & (c.mean(1) < 75),
    patches=((lambda p: (p[:, 2] > .03) & (p[:, 0] > .09) & (p[:, 1] > 1.32) & (p[:, 1] < 1.386), lambda c: c[:, 0] - c[:, 2] < 85, lambda c: (c[:, 0] - c[:, 2] > 90) & (c.mean(1) > 105)),),      # (the top corner of the mustard panel, by his left armpit: torn in the picture)
    legs=dict(crotch=.740, top=.985, gap=.60, open=(.61, .07), rides=(.15, .26, .5), hems=dict(out=.150, front=.152, back=.146, **{'in': .150})),
    arm=dict(slim=.95, cuff=.703, past=.022, rib=.035, cap=9, iron=(.03, .07), own=black))
