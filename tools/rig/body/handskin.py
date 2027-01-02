# WHAT'S DRAWN ON HIS NEW ARMS AND HANDS (for bake.paint()): the photo's colour, redder joints, veins, tendons, creases and nails, at twice the body's sharpness; each hand laid out as two whole pieces, its back and its palm
import numpy as np, skin
from body import V3, smooth, unit, lap
import hands as H
from bake import noise
SKIN = V3(.575, .295, .245) * [.98, .95, .94]      # (his arms' own colour in the approved picture: clothes.json's, and the middle of its mottling)
HUE, CALM = V3(.83, .95, 1.13), .86      # (adjust.py's colours())
RELIEF = 1.65      # (the model's bump map is read at .6 of its height)
def tint(C):
    """his picture's skin colour -> the photo's (less orange); whites, blues and greys left alone. linear"""
    from body import LIN, SRGB
    A = SRGB(np.clip(C, 0, 1)) ** 2.2; mx, mn = A.max(1), A.min(1); k = np.clip(((A[:, 0] - A[:, 2]) / np.maximum(mx, 1e-3) - .12) / .25, 0, 1)[:, None]; b = A * HUE; g = (b @ [.3, .59, .11])[:, None]; b = g + (b - g) * CALM; return LIN(np.clip(A * (1 - k) + b * k, 0, 1) ** (1 / 2.2))
def before(T): g = (T @ [.3, .59, .11])[..., None]; return (g + (T - g) / CALM) / HUE      # (what tint() makes T from)
class Hands:
    def __init__(s, w, sf, sharp=2., skin_=None):      # (skin_: somebody else's own tone, in their own picture's colours; none: the photo's, which tint() brings it to)
        s.soft, s.ink, s.even, s.lines, s.sharp_arm = 1., None, 1., 1., 1.; s.SKIN, s.un = (SKIN, before) if skin_ is None else (skin_, lambda T: T); s.sf, s.sharp = sf, sharp; m = w['m']; s.X = w['hand']['made'].copy(); BN = w['BN']; s.side = np.where(s.X[:, 0] > 0, 1., -1.); s.N = skin.normals(s.X, m['F']); mm = np.c_[s.side, np.ones((len(s.X), 2))]; s.X, s.N = s.X * mm, s.N * mm; jt = sf.jt; s.arm = m['W'][:, w['I']['armcols']].sum(1); s.hand = m['W'][:, [i for i, b in enumerate(BN) if b.startswith(('hand', *H.ALL))]].sum(1)
        S_, E = w['hand']['shoulder'], jt['forearm']; W = jt['hand']; s.S_, s.E_, s.W_ = S_, E, W; t1 = (s.X - S_) @ unit(E - S_) / H.UP; t2 = (s.X - E) @ unit(W - E) / H.FORE; s.down = np.where(t2 > 0, np.maximum(1 + t2, t1), t1); s.tone = smooth((s.down - .30) / .75) * smooth(s.arm / .8)      # (0 at the shoulder: the body's tone; his arm's own from the elbow on)
        up = np.zeros((len(s.X), 3)) + sf.back
        for f in H.ALL:
            for i in (1, 2, 3): k = m['W'][:, [BN.index(f'{f}_0{i}_{q}') for q in 'lr'] + [BN.index(f'{f}_j{i}_{q}') for q in 'lr']].sum(1); up += k[:, None] * (sf.nail_up(f, i) - sf.back) if f != 'thumb' or i > 1 else 0
        g = (s.N * up).sum(1) / np.linalg.norm(up, axis=1); L = lap(len(g), m['F'])
        for _ in range(4): g = g + .5 * (L @ g)
        s.over = g; s.m = m
    def round_(s, X, down):
        """how far round the arm each place is, degrees: 0 the front, 90 the outside"""
        o = np.zeros(len(X))
        for on, a, b in ((down <= 1, s.S_, s.E_), (down > 1, s.E_, s.W_)): d = unit(b - a); e1 = unit(V3(0, 0, 1) - d * d[2]); e2 = np.cross(e1, d); e2 = e2 if e2[0] > 0 else -e2; r = X[on] - a; o[on] = np.degrees(np.arctan2(r @ e2, r @ e1))
        return o
    def open(s, ao, m): return np.where(s.hand > .3, 1 - (1 - ao) * .35, ao)      # (he opens and shuts it: little of the shade between the fingers is painted on)
    def grain(s, amp): return amp * s.soft * (1 - .38 * smooth(s.arm / .8)) * (1 - .15 * s.hand)      # (his real forearm is smoother than his calf)
    def pieces(s, part, ix, m):
        F = m['F'][ix]; h = m['tag'][ix] == 'hand'; back = s.over[F].mean(1) > -.05; part = part.copy()
        for q, k in ((1, 5), (-1, 7)):
            on = np.where(h & (s.side[F[:, 0]] == q))[0]; b = back[on].copy()
            for _ in range(3):      # (a stray patch goes with what's round it)
                for v in (True, False): i = on[b == v]; u, G = np.unique(F[i], return_inverse=True); l = skin.pieces(len(u), G.reshape(-1, 3))[G.reshape(-1, 3)[:, 0]]; c = np.bincount(l); j = np.where(b == v)[0]; b[j[l != c.argmax()]] = not v
            part[on] = np.where(b, k, k + 1)
        return part, (5, 6, 7, 8), {**{k: s.sharp_arm for k in (1, 2)}, **{k: s.sharp for k in (5, 6, 7, 8)}}
    def draw(s, syn, t, bc, F, base, col):
        """syn: what's painted at each dot so far, before tint(). -> (the same with his arm's own colour and drawing, how far it stands out)"""
        k = np.where(s.arm[F[t]].max(1) > .05)[0]; f, b = F[t[k]], bc[k]; mix = lambda a: np.einsum('ij,ij...->i...', b, a[f]); X, N, tone, down = mix(s.X), unit(mix(s.N)), mix(s.tone), mix(s.down); up = np.zeros(len(syn)); out = syn.copy()
        r = np.log(s.un(s.SKIN) / s.body)[None] * tone[:, None]; c = out[k] * np.exp(r); far = down > 1.2; d, m_, n, wh = s.sf.fine(X[far], N[far], None); c[far] *= m_ ** s.lines; q = s.un(s.SKIN * ([1.09, 1.12, 1.15] + wh[:, None] * [.10, .26, .32])) * np.exp(.35 * np.log(np.clip(c[far] / s.un(s.SKIN), .3, 3))); c[far] = c[far] * (1 - n[:, None]) + q * n[:, None]; out[k] = c; u = np.zeros(len(k)); u[far] = d * RELIEF * s.lines; up[k] = u
        f_ = sum(a * noise(X, wv, 70 + i) for i, (wv, a) in enumerate(((.024, .30), (.012, .34), (.0062, .30), (.0031, .24), (.0016, .16)))); out[k] *= np.exp(smooth((down - .4) / .5)[:, None] * ((f_ * .075 - .02) * s.even)[:, None] * [.75, 1.05, 1.1])
        if s.ink is not None: d = np.exp(-s.ink(mix(s.side), down, s.round_(X, down))); out[k] *= d if d.ndim == 2 else d[:, None] ** [.92, 1.05, 1.]      # (their own tattoos)
        return out, up      # (the soft mottling the approved picture had)
def body_tone(m, Q, pic, BN):
    """his one tone, read from his own arms and legs as they were (so the trunk keeps its colour with new arms on)"""
    import bake; from body import along_skin, colours
    P = Q - [0, Q[:, 1].min(), 0]; F, tag = m['F'], m['tag']; new = np.isin(tag, ['body', 'join', 'trunks']); un, ow, so = (np.isin(np.arange(len(P)), np.unique(F[k])) for k in (new, ~new, tag == 'sock')); ring = np.where(un & ow & ~so)[0]; sk = np.isin(tag, ['head', 'arm', 'leg', 'body', 'join', 'trunks']); D = along_skin(P, F[sk], ring); D[ring] = 0; b = colours(m, pic); lab = ow & ~so; L = lap(len(P), F[np.isin(tag, ['head', 'arm', 'leg'])]); b[un & ~ow] = 0
    for _ in range(14): b[lab] = (b + .6 * (L @ b))[lab]
    return bake.src_tone(b, D, lab, F, tag)
