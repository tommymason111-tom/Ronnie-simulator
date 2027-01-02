"""WHO'S HEAVY AND WHO'S THIN, for the base bodies (the owner, 2 January 2027: "Ian Connor Ollie Aidan w and Aidan o Ethan should have larger fatter body types, Noah even larger, Harry should have skinny body type").
Laid over their own numbers (people_<who>.py) by plainlegs.plain(). weight: over 1 is past MakeHuman's heaviest, under 0 toward its thinnest. shape: its own shape files (CC0), how much of each; arms and legs both sides.
Joints, height, head, neck's top and hands stay as they are, so the game's walk and guns fit as before; calves aren't brought to the finished body's any more."""
import numpy as np
def heavy(fat, weight=1.0, gut=1., **k): return dict(fat=fat, gut=gut, weight=weight, muscle=.12, belly=.012, waist=.05, shape={'stomach-tone-decr': .6, 'torso-vshape-decr': .3}, **k)
BUILD = dict(      # (fat: how much they carry, all over, layer() below. gut: the belly's share of it)
    ian=heavy(.80, gut=1.25), connor=heavy(1.05), oliver=heavy(.80), aidanw=heavy(.90), aidan=heavy(.80), ethan=heavy(1.0),
    noah=heavy(2.05, weight=1.1),
    harry=dict(weight=-.45, muscle=.25, belly=0., waist=-.02, fuller=(.002, .002, .002), shape={'upperarm-fat-decr': .2, 'upperleg-fat-decr': .2}))
def apply(C):
    b = BUILD.get(C['who'])
    if not b: return C
    b = dict(b); p = dict(C['parent'], weight=b.pop('weight'), shape=b.pop('shape'), **({'muscle': b.pop('muscle')} if 'muscle' in b else {})); return dict(C, parent=p, bare_calf=None, **b)
def layer(P, quads, C, W):
    """a layer of fat on a body with its arms out: thick where a man really carries it, and as much of it as `fat` says. Everywhere at once and soft at the edges, so the whole build grows together: a soft chest over a belly that settles low, sides over the waistband, back, upper arms, thighs that meet, less at knees, shins and forearms, none at hands, feet or head"""
    f, gut = C.get('fat', 0.), C.get('gut', 1.)
    if not f: return P
    F = np.concatenate([quads[:, :3], quads[:, [0, 2, 3]]]); n = len(P); e = np.concatenate([quads[:, [i, (i + 1) % 4]] for i in range(4)]); e = np.r_[e, e[:, ::-1]]
    from scipy.sparse import coo_matrix
    G = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)).tocsr(); G.data[:] = 1; dg = np.maximum(np.asarray(G.sum(1)).ravel(), 1); soft = lambda v, k: v if not k else soft((v + (G @ v) / (dg[:, None] if v.ndim == 2 else dg)) / 2, k - 1); un = lambda v: v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-9)
    c = P[F]; fn = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]); N = np.zeros_like(P); [np.add.at(N, F[:, i], fn) for i in range(3)]; N = un(soft(un(N), 14))
    g = lambda v, m, s: np.exp(-((v - m) / s) ** 2); ss = lambda v: (lambda t: t * t * (3 - 2 * t))(np.clip(v, 0, 1)); share = lambda *k: sum((v for q, v in W.items() if q.split('.')[0].rstrip('0123456789') in k), np.zeros(n))
    hy, sy = C['hip'][1], C['shoulder'][1]; x, y = abs(P[:, 0]), P[:, 1]; t = (y - hy) / (sy - hy); fr, bk, sd = np.clip(N[:, 2], 0, 1), np.clip(-N[:, 2], 0, 1), abs(N[:, 0])
    ua, fa, th, sh = share('upperarm'), share('lowerarm'), share('upperleg'), share('lowerleg'); arm = np.clip(ua + fa + share('wrist'), 0, 1); leg = np.clip(th + sh + share('foot'), 0, 1); tr = np.clip(1 - arm - leg, 0, 1) * (1 - ss((t - 1.02) / .12)); tr = tr * ss((y - C['knee'][1]) / .1) * (1 - ss((x - C['shoulder'][0] - .02) / .05)); low = np.where(t < .22, .24, .36)
    d = tr * (.010 + .046 * gut * g(t, .22, low) * ss(fr * 1.4) * g(x, 0, .20) + .030 * g(t, .20, .20) * ss(sd * 1.2) + .012 * g(t, .20, .16) * bk + .010 * g(t, .70, .22) * bk + .012 * g(t, .62, .2) * sd)
    d += np.clip(1 - arm - leg, 0, 1) * (.024 * g(x, .095, .060) * g(t, .68, .115) * fr)      # (the chest)
    ud = np.clip(-N[:, 1], 0, 1); el, s0 = C['upper'], C['shoulder'][0]; u = np.clip((np.hypot(x - s0, y - sy)) / el, 0, 1.2); d += ua * (.008 + .012 * ud) * ss(1 - (u - .55) / .5) + ua * .003 + fa * .004 * ss(1 - (x - s0 - el * .9) / .12)
    ky = C['knee'][1]; k = np.clip((y - ky) / (hy - ky), 0, 1.2); inn = np.clip(-N[:, 0] * np.sign(P[:, 0]), 0, 1); d += th * ss((k - .05) / .45) * (.014 + .034 * inn * ss((k - .35) / .4)) + np.clip(th + sh, 0, 1) * .008 * g(y, ky, .07) + sh * .005 * g(y, ky - .12, .12) + .012 * np.clip(leg + tr, 0, 1) * bk * g(t, -.06, .13)
    nk = np.clip(1 - arm - leg, 0, 1) * ss((t - .92) / .1) * (1 - ss((y - C['neck'][1]) / .03)); d += .006 * nk
    pit = np.sqrt((x - C['shoulder'][0] + .005) ** 2 + (y - sy + .095) ** 2); d *= 1 - .95 * g(pit, 0, .105)      # (none in the armpit, where arm and side already touch: it came out as a flap with the arm up)
    # (thighs a little past the middle in the pose it's made in: they stand further apart than that)
    d = soft(d * f, 5); out = P + N * d[:, None]; hang = soft(tr * g(t, .14, .16) * fr * ss(1.2 - x / .19), 4) * f * gut; out[:, 1] -= .020 * hang; out[:, 1] -= .010 * f * soft(tr * g(x, .095, .06) * g(t, .66, .09) * fr, 4); side = leg > .5; out[side, 0] = np.where(P[side, 0] > 0, np.maximum(out[side, 0], -.012), np.minimum(out[side, 0], .012))
    return out + np.clip(1.5 * d / .03, 0, 1)[:, None] * (soft(out, 2) - out)
