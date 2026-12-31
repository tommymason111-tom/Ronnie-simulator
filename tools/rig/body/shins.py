# THE SHAPE SHOWN ON BARE KNEES, SHINS AND CALVES: the light and shade round the kneecap, down the shin's edge and over the calf, read off their original's own picture and laid over the new skin (bake.py paint(shade=)).
# people_<who>.py: shins=dict(hem=how high their original's bare leg can be seen, m, up to their shorts; fine=, wide=: what's smaller than the one is left out (blotches, streaks), what's broader than the other too (a leg's dark side); much=: how strong; relief=: how deep a shade is, m; l=dict(...), r=dict(...): one leg's own; ink=True: that leg's tattoo comes too, line for line; fade=: how far below the shorts the shade dies away, m (their hem's own shadow); top=: where bare skin starts, if there's no sock)
import numpy as np
from scipy.ndimage import gaussian_filter1d, map_coordinates, binary_dilation
from scipy.spatial import cKDTree
import bake
smooth = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
def soft(A, K, s, r, STEP):
    """A blurred by s metres where K says it's known, up the leg and round it (STEP, r: how big one place of it is, m)"""
    f = lambda a: gaussian_filter1d(gaussian_filter1d(a, s / STEP, axis=0, mode='nearest'), s / r, axis=1, mode='wrap'); return f(A * K) / np.maximum(f(K), 1e-4)
def shading(C, m, Q, rest, pic):
    """-> f(places standing, m from the floor): (how light, + or -, in logs, each colour; how deep, m) there"""
    P = Q - [0, Q[:, 1].min(), 0]; o = {}; T0 = rest['P'][rest['F']]; low = rest['P'][:, 1].min(); T0 = T0 - [0, low, 0]
    for sd, q in (('l', 1), ('r', -1)):
        c = {**dict(fine=.0028, wide=.045, much=1., relief=.0030, ink=False, fade=0., top=None), **C['shins'], **C['shins'].get(sd, {})}; hem = c['hem']; ink = c['ink']; STEP, n_ = (.0005, 720) if ink else (.001, 360); own = np.isin(m['tag'], ['leg', 'sock']) & ((P[m['F']][:, :, 0] * q).min(1) > 0); a, au = P[m['F'][own]].reshape(-1, 3), m['uv'][own].reshape(-1, 2)
        k = ((T0[:, :, 0] * q).min(1) > .004) & (T0[:, :, 1].min(1) < hem + .03) & (T0[:, :, 1].max(1) > .06); t, tu = T0[k], rest['uv'][k]; d, j = cKDTree(tu.reshape(-1, 2)).query(au); g = d < 1e-6; b = t.reshape(-1, 3)[j[g]]; X = np.c_[np.ones(g.sum()), b[:, 1]]; e_ = a[g] - b; k = np.ones(len(X), bool)
        for _ in range(4): fit = np.linalg.lstsq(X[k], e_[k], rcond=None)[0]; out = np.abs(e_ - X @ fit).max(1); k = out < max(.0015, 2.5 * np.median(out))
        print('shins', sd, 'moved to the new leg by', fit[0].round(3), '+', fit[1].round(3), 'a metre; out by %.1f mm' % (1000 * np.median(out)))
        ar = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) / 2; n = np.ceil(ar * (1.6e7 if ink else 4e6)).astype(int) + 2; f = np.repeat(np.arange(len(t)), n); r = np.random.default_rng(3).random((len(f), 2)); s = np.sqrt(r[:, 0]); w = np.stack([1 - s, s * (1 - r[:, 1]), s * r[:, 1]], 1); x = np.einsum('ij,ijk->ik', w, t[f]); x = x + np.c_[np.ones(len(x)), x[:, 1]] @ fit; u = np.einsum('ij,ijk->ik', w, tu[f]); col = np.log(np.maximum(bake.sample(pic.a, u), .004))
        ys = np.arange(.05, hem + .10, STEP); i = np.clip(((x[:, 1] - .05) / STEP).astype(int), 0, len(ys) - 1); mid = np.array([(x[i == y][:, [0, 2]].max(0) + x[i == y][:, [0, 2]].min(0)) / 2 if (i == y).sum() > 40 else [np.nan] * 2 for y in range(len(ys))]); ok = ~np.isnan(mid[:, 0]) & (ys < hem); mid = np.stack([gaussian_filter1d(np.interp(ys, ys[ok], mid[ok, e]), 12, mode='nearest') for e in (0, 1)], 1)
        ph = lambda p, i: np.degrees(np.arctan2(p[:, 0] - mid[i, 0], p[:, 2] - mid[i, 1])) % 360
        h = (ph(x, i) * n_ / 360).astype(int) % n_; at = i * n_ + h; N = np.bincount(at, minlength=len(ys) * n_).reshape(-1, n_); A = np.stack([np.bincount(at, col[:, e], len(ys) * n_).reshape(-1, n_) / np.maximum(N, 1) for e in range(3)], 2)
        L = A @ [.3, .59, .11]; red = A[..., 0] - A[..., 2]; line = C['sock_line'][q] if 'sock_line' in C else None; th = np.radians(np.arange(n_) * 360 / n_); top = np.full(n_, c['top'] or C['sock_top']) if line is None else np.array([line[0] + line[1] * (mid[int((line[0] - .05) / STEP), 0] + .055 * np.sin(e) - line[3]) + line[2] * (mid[int((line[0] - .05) / STEP), 1] + .055 * np.cos(e) - line[4]) for e in th])
        K = (N > 0) & (ys[:, None] < hem - .004) & (ys[:, None] > top + .006); lm, rm = np.median(L[K]), np.median(red[K]); K &= ~binary_dilation(K & (L - lm > .55), iterations=4) & (L - lm > (-4 if ink else -2.5 if c['fade'] else -1.1)); K = K * 1.; rr = 2 * np.pi / n_ * .055; S = lambda a, k, w: soft(a, k, w, rr, STEP); hue = np.array([.80, 1.08, 1.12])      # (a streak far lighter than skin is a fault in the picture)
        if ink:      # (what's dark is the drawing, what's light round it their skin)
            sk = K.copy()
            for _ in range(4): b_ = S(L, sk, .014); sk = K * (L > b_ - .10)
            s = np.stack([S(A[..., e], K, .0004) - S(A[..., e], sk, .014) for e in range(3)], 2); line_ = smooth((-s.mean(2) - .10) / .15)[..., None]; s = s * line_ + (S(L, sk, .0028) - S(L, sk, c['wide']))[..., None] * hue * (1 - line_); s = np.clip(s, -2.2, .40)
        else: s = np.clip((S(L, K, c['fine']) - S(L, K, c['wide'])), -.9, .40)[..., None] * hue
        near = smooth(S(K, np.ones_like(K), .004) / .5); s = s * near[..., None] * smooth((ys[:, None] - top - .004) / .012)[..., None]; e = int((hem - .008 - .05) / STEP); s *= smooth((hem - .006 - ys) / c['fade'])[:, None, None] if c['fade'] else 1.; s[e:] = (s[np.maximum(2 * e - 1 - np.arange(e, len(s)), 0)] if ink else s[e - 4:e].mean(0)) * np.exp(-((ys[e:] - ys[e]) / .022) ** 2)[:, None, None]
        deep = np.zeros(s.shape[:2]) if ink else S(s.mean(2), np.ones_like(K), .003) * c['relief']; g = s.mean(2)[K > 0]; print('   light and shade there, from %.2f to %.2f, middle half %.2f to %.2f' % (*np.percentile(g, [1, 99]), *np.percentile(g, [25, 75]))); o[q] = (mid, s * c['much'], deep, len(ys), STEP, n_)
    def at(p):
        s, d = np.zeros((len(p), 3)), np.zeros(len(p))
        for q, (mid, S, D, n, STEP, n_) in o.items():
            k = np.where((p[:, 0] * q > 0) & (p[:, 1] < .05 + (n - 2) * STEP) & (p[:, 1] > .05))[0]; y = (p[k, 1] - .05) / STEP; i = y.astype(int); a = np.degrees(np.arctan2(p[k, 0] - mid[i, 0], p[k, 2] - mid[i, 1])) % 360 * n_ / 360; wrap = lambda G: map_coordinates(np.c_[G, G[:, :2]], [y - .5, np.where(a < .5, a + n_, a) - .5], order=1); s[k], d[k] = np.stack([wrap(S[..., e]) for e in range(3)], 1), wrap(D)
        return s, d
    return at
