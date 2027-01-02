# WHAT THE PHOTO SAYS ABOUT HIS SHAPE AND HIS CLOTHES, done to the standing model: calves, shorts, and a sharp check for the overshirt
import numpy as np; from PIL import Image
sm = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
def tile(path, n=130):      # one repeat of his shirt's check: a burgundy band, a thin grey one between two pale ones, woven (each dot is the warp and the weft mixed)
    x = (np.arange(n * 4) + .5) / (n * 4); c = np.array([[66, 14, 30], [240, 224, 238], [112, 98, 122], [240, 224, 238]], float); k = np.select([x < .42, x < .60, x < .80], [0, 1, 2], 3); lin = lambda a: (a / 255) ** 2.2; T = lin(c)[k]; im = (np.sqrt(T[:, None] * T[None]) * .72 + .28 * (T[:, None] + T[None]) / 2) ** (1 / 2.2) * 255
    Image.fromarray(np.tile(np.clip(im, 0, 255).astype('u1'), (4, 4, 1))).resize((n * 4, n * 4), Image.LANCZOS).save(path)
def legs(Q, _, thin=((.0, 1), (.15, 1), (.20, .97), (.27, .90), (.34, .875), (.42, .89), (.50, .92), (.62, .97), (.75, 1), (2, 1))):
    Q = Q.copy(); y, k = np.array(thin).T
    for q in (1, -1):
        on = (Q[:, 0] * q > .0) & (Q[:, 1] < .75) & (np.abs(Q[:, 0]) < .22); on &= ~((Q[:, 1] > .60) & (np.abs(Q[:, 0]) > .20)); ys = np.arange(.1, .8, .02); C = np.array([Q[on & (np.abs(Q[:, 1] - a) < .02)][:, [0, 2]].mean(0) if (on & (np.abs(Q[:, 1] - a) < .02)).sum() > 5 else [np.nan] * 2 for a in ys]); ok = ~np.isnan(C[:, 0]); c = np.c_[np.interp(Q[on, 1], ys[ok], C[ok, 0]), np.interp(Q[on, 1], ys[ok], C[ok, 1])]; f = np.interp(Q[on, 1], y, k)[:, None]; Q[np.ix_(on, [0, 2])] = c + (Q[np.ix_(on, [0, 2])] - c) * f
    return Q
def cut(F, f, X):      # triangles cut along f = 0; X: every array that goes with the points
    s = f > 0; out = []; X = [list(x) for x in X]; f = list(f); seen = {}
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in seen: t = f[a] / (f[a] - f[b]); seen[k] = len(f); [x.append(x[a] * (1 - t) + x[b] * t) for x in X]; f.append(0.)
        return seen[k]
    side = []
    for a, b, c in F:
        n = int(s[a]) + int(s[b]) + int(s[c])
        if n in (0, 3): out.append((a, b, c)); side.append(n == 3); continue
        while not ((n == 1 and s[a]) or (n == 2 and not s[a])): a, b, c = b, c, a
        p, q = mid(a, b), mid(a, c); out += [(a, p, q), (p, b, c), (p, c, q)]; side += [n == 1, n == 2, n == 2]
    return np.array(out), np.array(side), [np.array(x) for x in X]
def finer(F, X):
    e = np.sort(np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1); ue, inv = np.unique(e, axis=0, return_inverse=True); inv = inv.ravel(); n = len(X[0]); a, b, c = F.T; ab, bc, ca = (n + inv[k * len(F):(k + 1) * len(F)] for k in range(3)); return np.r_[np.c_[a, ab, ca], np.c_[ab, b, bc], np.c_[ca, bc, c], np.c_[ab, bc, ca]], [np.r_[x, (x[ue[:, 0]] + x[ue[:, 1]]) / 2] for x in X]
def round_the_body(x, z, a=.205, b=.147, c=0.):      # how far round the trunk, in metres, from the middle of his back
    th = np.linspace(-np.pi, np.pi, 1441); p = np.c_[a * np.sin(th), b * np.cos(th)]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; L -= L[720]; return np.interp(np.arctan2(x / a, (z - c) / b), th, L)
def colours(im, hue=(.83, .95, 1.13), calm=.86):
    """his skin (and hair) as in the photo: less orange; whites and blues left alone"""
    A = (np.asarray(im.convert('RGB')).astype('f4') / 255) ** 2.2; mx, mn = A.max(2), A.min(2); warm = np.clip(((A[..., 0] - A[..., 2]) / np.maximum(mx, 1e-3) - .12) / .25, 0, 1)[..., None]; B = A * np.array(hue, 'f4'); g = B @ np.array([.3, .59, .11], 'f4'); B = g[..., None] + (B - g[..., None]) * calm; return Image.fromarray((np.clip(A * (1 - warm) + B * warm, 0, 1) ** (1 / 2.2) * 255).astype('u1'))
