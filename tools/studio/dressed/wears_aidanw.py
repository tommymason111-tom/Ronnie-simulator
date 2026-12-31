# AIDAN W'S CLOTHES (longs.py and whole.py say what each number is): his black zip-necked top, short sleeves, its badge, its collar open, worn loose over black cargo trousers with a pocket on each thigh; black shoes
import numpy as np
V3 = lambda *a: np.array(a, float)
PERSON = dict(how='longs', glb='assets/squad/aidanw.glb', kind=lambda blue, light, c: np.where(c[:, 1] < .85, 2, 1), pieces=dict(shirt=1, shorts=2), arms=2., own_legs=True, chest=1.18, here=V3(.001, 0, 0),
    cloth=lambda c, p: (c.mean(1) < 75) & (c[:, 0] - c[:, 2] < 14),      # (cloth, not his arms)
    spots=lambda c, p: (p[:, 1] > 1.28) & (np.abs(p[:, 0]) > .014), spot=lambda c: (c[:, 0] - c[:, 2] > 14) & (c[:, 0] > 48), plain=lambda c: (c.mean(1) < 60) & (c.mean(1) > 14) & (c[:, 0] - c[:, 2] < 8), spot_top=1.5, collar_even=5, sides=(.010, 1.02, 1.17), seat_in=-.004,      # (his skin's colour bled onto the edges of his collar and cuffs)
    hem_y=(.79, .885), armhole=(.204, 1.195), hood=(.07, .15), thick=.012, dark=[17., 17., 18.],
    legs=dict(crotch=.740, top=.930, gap=.655, open=(.665, .07), rides=(.075, .17, .65), hems=dict(out=.062, front=.086, back=.047, **{'in': .062})),
    cuffs={1: [(.335, 0), (.345, 0)], -1: [(.335, 0), (.345, 0)]}, cuff=(.50, .065, .055, .073, -.002), held=(1.333, -.034), along=20)
