# TODAY'S CLOTH CARRIED OVER, dot for dot. The dressing tool kept today's picture on the chest and back exactly, but round the shoulders, down the sleeves and on the trousers it painted its own: Ian's raglan seam broke up, Oliver's
# yellow panel got a ragged edge, Noah's sleeves lost their seam and every fold (1 January 2027). So: the new cloth, arms out, is laid over today's body, arms out, as one smooth sheet (each point's move much like its neighbours'),
# and every dot of it then takes the colour and the crease of the very place on today's cloth it lies on. Where the finished model has today's picture already it's pinned there: nothing on the chest or back moves.
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import splu
import load, raster, bones as BN
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def ends(x, label, lo, hi, step=.004):
    """how far along the arm the cloth goes: where more of it's skin than cloth"""
    e = np.arange(lo, hi, step); c = np.array([label[(x >= a) & (x < a + step * 2)].mean() if ((x >= a) & (x < a + step * 2)).sum() > 20 else np.nan for a in e]); k = np.flatnonzero(c < .5); return e[k[0]] + step if len(k) else hi
def very(Y, M):
    """the cloth that has today's own picture in the finished model: which points, which of them are found, and today's dot for each"""
    part = np.array(M['parts'])[M['part']]; size = Y['size']; own = (np.char.startswith(part, 'shirt') | np.char.startswith(part, 'shorts')) & (M['sheet'] == 0) & (M['UV'][:, 1] < .5); uv = M['UV'][own] * [size[0], 2 * size[1]]; yi = np.full((size[1], size[0]), -1); yi[Y['y'], Y['x']] = np.arange(len(Y['y'])); x, y = np.clip(uv[:, 0].astype(int), 0, size[0] - 1), np.clip(uv[:, 1].astype(int), 0, size[1] - 1); d = yi[y, x]
    for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)): q = d < 0; d[q] = yi[np.clip(y[q] + dy, 0, size[1] - 1), np.clip(x[q] + dx, 0, size[0] - 1)]
    known = np.zeros(len(own), bool); oi = np.flatnonzero(own); known[oi[d >= 0]] = True; di = np.zeros(len(own), int); di[oi] = np.maximum(d, 0); return own, known, di
def shape(Y, M, log=print, wide=.03):
    """the chest and back have today's picture but not quite its shape: the cords hung crooked, folds had gone flat. Each point back where today's has it, moved as the cloth round it was moved on the whole (over `wide` metres): the new
    build, today's cords, seams and folds"""
    own, known, di = very(Y, M); P = M['P']; arm = M['CW'][:, [i for i, b in enumerate(M['order']) if b.split('_')[0] in ('upperarm', 'forearm', 'hand')]].sum(1); k = np.flatnonzero(known & (arm < .05)); w, h = Y['size']; f3 = Y['F'][Y['t'][di[k]]]; a, b = raster.bary(Y['U'][f3], (M['UV'][k, 0] * w)[:, None], (M['UV'][k, 1] * 2 * h)[:, None]); b3 = np.clip(np.c_[1 - a - b, a, b], 0, 1); b3 /= b3.sum(1, keepdims=True); X0 = (Y['P'][f3] * b3[..., None]).sum(1); NS = load.unit((Y['N'][f3] * b3[..., None]).sum(1)); D = P[k] - X0; ok = np.linalg.norm(D - np.median(D, 0), axis=1) < .07; k, X0, D, NS = k[ok], X0[ok], D[ok], NS[ok]
    u, v, c = np.unique(np.round(X0 * 2e3).astype(int), axis=0, return_inverse=True, return_counts=True); v = v.ravel(); m = lambda a: np.stack([np.bincount(v, a[:, i]) for i in range(3)], 1) / c[:, None]; U, Du, Nu = m(X0), m(D), load.unit(m(NS)); t = cKDTree(U); S = np.zeros_like(U); A = t.query_pairs(wide * 2.5, output_type='ndarray'); g = np.exp(-((U[A[:, 0]] - U[A[:, 1]]) ** 2).sum(1) / (2 * wide ** 2)) * np.clip((Nu[A[:, 0]] * Nu[A[:, 1]]).sum(1) + .3, 0, 1); den = np.ones(len(U))
    dn = 1 / np.maximum(np.bincount(np.r_[A[:, 0], A[:, 1]], minlength=len(U)), 1) ** .5; S = Du.copy() * dn[:, None]; den = dn.copy()      # (crowded places, a cord, count for no more than the plain cloth round them)
    for a, b in ((0, 1), (1, 0)): np.add.at(S, A[:, a], (g * dn[A[:, b]])[:, None] * Du[A[:, b]]); np.add.at(den, A[:, a], g * dn[A[:, b]])
    S /= den[:, None]; part = np.array(M['parts'])[M['part']]; cl = np.isin(part, ['shirt']); oth = np.ones(len(P), bool); oth[k] = False; z = np.flatnonzero(cl & oth); f = ss(.008, .035, cKDTree(P[z]).query(P[k])[0]) if len(z) else np.ones(len(k)); M['P'], M['N'] = P.copy(), M['N'].copy(); mv = f[:, None] * (X0 + S[v] - P[k])
    j = np.unique(np.round(P[k] * 2e4).astype(int), axis=0, return_inverse=True)[1].ravel(); n = np.bincount(j); mv = np.stack([np.bincount(j, mv[:, i]) for i in range(3)], 1)[j] / n[j][:, None]      # (a seam in the picture is one line of cloth)
    at = np.full(len(P), -1); at[k] = j; al = np.unique(np.round(P * 2e4).astype(int), axis=0, return_inverse=True)[1].ravel(); w = np.zeros((al.max() + 1, 3)); w[al[k]] = mv; f1 = np.zeros(al.max() + 1); f1[al[k]] = f; q = cl | np.isin(np.arange(len(P)), k); M['P'][q] += w[al[q]]; M['N'][k] = load.unit(M['N'][k] + f[:, None] * (NS - M['N'][k])); log(f'{len(k)} points of cloth put back in today\'s shape: {1000 * np.median(np.linalg.norm(mv, axis=1)):.1f} mm, {1000 * np.percentile(np.linalg.norm(mv, axis=1), 99):.0f} at most but for one in a hundred')
def moves(Y, M, T, J0, J1, log=print, no=None):
    """for every point of cloth, arms out: the place on today's body it lies on (and for everything else, nan). Y: today's dots (creases.today)"""
    M2 = dict(M, CW=M['CW'].copy()); BN.shoulders(M2, M['F'], T, lambda *a: 0); P, N = BN.spread(M2, T); part = np.array(M['parts'])[M['part']]; top = np.char.startswith(part, 'shirt'); low = np.char.startswith(part, 'shorts'); o = M['order']; arm = M2['CW'][:, [i for i, b in enumerate(o) if b.split('_')[0] in ('upperarm', 'forearm', 'hand')]].sum(1)
    sh0, size = M['sheets'][0][0], Y['size']; out = np.full((len(P), 3), np.nan); tree = cKDTree(np.c_[Y['p0'], .03 * Y['n0']]); good = Y['good']; 
    own, known, di = very(Y, M); D0 = np.zeros((len(P), 3)); oi = np.flatnonzero(known); D0[oi] = Y['p0'][di[oi]] - P[oi]
    for name, set_ in (('top', top), ('bottom', low)):
        q = np.flatnonzero(set_)
        if not len(q): continue
        u, v = np.unique(np.round(P[q] * 1e4).astype(int), axis=0, return_inverse=True); v = v.ravel(); n = len(u); at = np.full(len(P), -1); at[q] = v; X, XN = np.zeros((n, 3)), np.zeros((n, 3)); X[v] = P[q]; np.add.at(XN, v, N[q]); XN = load.unit(XN); pin = np.zeros(n, bool); a = np.zeros(n); a[v] = arm[q]; kn = known[q]; Dk = np.zeros((n, 3)); Dk[v[kn]] = D0[q[kn]]; pin[v[kn]] = True; pin &= (a < .03) & (np.linalg.norm(Dk, axis=1) < .09)
        f = at[M['F'][set_[M['F'][:, 0]]]]; e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); e = np.unique(np.sort(e[e[:, 0] != e[:, 1]], 1), axis=0); pr = cKDTree(X).query_pairs(.004, output_type='ndarray'); e = np.concatenate([e, pr[(XN[pr[:, 0]] * XN[pr[:, 1]]).sum(1) > .3]]); k = 1 / np.maximum(np.linalg.norm(X[e[:, 0]] - X[e[:, 1]], axis=1), .003); k = .01 * k; G = coo_matrix((np.r_[k, k], (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr(); Lp = diags(np.asarray(G.sum(1)).ravel()) - G
        S = X.copy(); rim = np.zeros(n); rim[v] = M['rim'][q] if 'rim' in M else 9; g = good & ~no(Y['rgb'], Y['p0']) if no and name == 'bottom' else good
        if name == 'top' and pin.any():      # (what's below today's hem is his trousers)
            H = (X + Dk)[pin]; mid = np.median(H[np.abs(H[:, 0]) < .15], 0); az = lambda a: ((np.arctan2(a[:, 0] - mid[0], a[:, 2] - mid[2]) / (2 * np.pi) + .5) * 40).astype(int) % 40; lowest = np.full(40, np.nan); b = az(H)
            for i in range(40): lowest[i] = H[b == i, 1].min() if (b == i).any() else np.nan
            lowest = np.where(np.isnan(lowest), np.nanmedian(lowest), lowest); lowest = np.median([np.roll(lowest, i) for i in (-1, 0, 1)], 0); g = g & ~((Y['p0'][:, 1] < lowest[az(Y['p0'])] + .003) & (np.abs(Y['p0'][:, 0]) < J0['shoulder'][0] + .06))
        if name == 'top':      # (along the arm: shoulder, elbow and the end of the sleeve to today's shoulder, elbow and end)
            for sx in (1, -1):
                x = Y['p0'][:, 0] * sx; off = np.hypot(Y['p0'][:, 1] - J0['shoulder'][1], Y['p0'][:, 2] - J0['shoulder'][2]) < .2; c0 = np.median(Y['rgb'][off & (x > J0['shoulder'][0] + .05) & (x < J0['shoulder'][0] + .13)], 0); s0 = np.median(Y['rgb'][off & (x > J0['wrist'][0] + .04) & (x < J0['wrist'][0] + .1)], 0); cloth = ((Y['rgb'] - c0) ** 2).sum(1) < ((Y['rgb'] - s0) ** 2).sum(1); red = lambda c: c[..., 0] / np.maximum(c[..., 1], 1); far = red(s0) - red(c0)
                if far > .15: cloth &= (red(Y['rgb']) < red(c0) + .5 * far) | (Y['rgb'][:, 0] < 50)
                g = g & ~((x > J0['shoulder'][0] + .05) & ~cloth)      # (an arm's skin is not its sleeve)
                e0 = ends(x[off], cloth[off], J0['shoulder'][0] + .08, J0['tip'][0]); side = X[:, 0] * sx > J1['shoulder'][0]; e1 = np.percentile(X[side, 0] * sx, 99.7); a1, a0 = [J1['shoulder'][0], e1], [J0['shoulder'][0], e0 - (.03 if e0 > J0['wrist'][0] - .05 else .004)]      # (a cuff's edge in today's is torn dots of skin and cloth)
               
                if e1 > J1['elbow'][0] + .08: a1.insert(1, J1['elbow'][0]); a0.insert(1, J0['elbow'][0])
                S[side, 0] = sx * np.interp(X[side, 0] * sx, a1, a0); log(f'sleeve: ends {1000 * e1:.0f} mm out, today\'s {1000 * e0:.0f}')
        Y['top' if name == 'top' else 'low'] = g; gt = cKDTree(np.c_[Y['p0'][g], .03 * Y['n0'][g]]); gi = np.flatnonzero(g); d = S - X; d[pin] = Dk[pin]
        for it, lam in enumerate((60, 60, 30, 30, 15, 15, 8, 8, 4, 4, 2, 2)):
            _, i = gt.query(np.c_[X + d, .03 * XN], workers=-1); i = gi[i]; want = Y['p0'][i] - X; far = np.linalg.norm(want - d, axis=1); w = ss(.06, .03, far) * ss(.1, .6, (Y['n0'][i] * XN).sum(1)) + 1e-4; w[pin] = 200; want[pin] = Dk[pin]
            # (only as far as its own surface is off: along the cloth, it goes as its neighbours go, and as it was put)
            nn = Y['n0'][i]; gap = ((want - d) * nn).sum(1, keepdims=True) * nn; aim = np.where(pin[:, None], want, d + gap); d = splu((diags(w) + lam * Lp).tocsc()).solve(w[:, None] * aim)
        d[:, 1] += np.where(pin, 0, .014 * ss(.04, .01, rim)) * (np.abs(X[:, 0]) < J1['shoulder'][0] + .05)      # (at the very edge of a hem, the cloth just above it: today's edges are torn into what's below them)
        out[q] = (X + d)[v]; M.setdefault('pin', np.zeros(len(P), bool))[q] = pin[v] & own[q]; log(f'{name}: {n} points laid on today\'s cloth ({int(pin.sum())} there already), {1000 * np.median(far):.1f} mm off it, {1000 * np.percentile(far, 95):.1f} at most but for one in twenty')
    return out, N
def taken(Y, M, phi, N1, F, t, b3, bottoms, size):
    """for each dot of the new picture: which of today's dots it lies on, how well (0 to 1), and where in today's picture. Where the finished model has today's picture already: that very dot, and its colour's left alone"""
    p = (phi[F[t]] * b3[..., None]).sum(1); ok = np.isfinite(p[:, 0]); n = load.unit((N1[F[t]] * b3[..., None]).sum(1)); i = np.zeros(len(t), int); w = np.zeros(len(t)); uv = np.zeros((len(t), 2)); pin = M['pin'][F[t]].all(1)
    for which, g in ((~bottoms, Y['top']), (bottoms, Y['low'])):
        q = np.flatnonzero(ok & which & ~pin); g = np.flatnonzero(g)
        if not len(q): continue
        tr = cKDTree(np.c_[Y['p0'][g], .012 * Y['n0'][g]]); _, j = tr.query(np.c_[p[q], .012 * n[q]], workers=-1); dp = Y['p0'][g[j]] - p[q]; dp = (dp * Y['n0'][g[j]]).sum(1, keepdims=True) * Y['n0'][g[j]]; _, nb = cKDTree(p[q]).query(p[q], 24, workers=-1); p[q] += dp[nb].mean(1)      # (onto today's cloth first, its neighbours with it: straight to the nearest, and a seam that stands up breaks into ripples)
        _, j = tr.query(np.c_[p[q], .012 * n[q]], workers=-1); i[q] = g[j]; dp = p[q] - Y['p0'][i[q]]; near = ((dp * Y['n0'][i[q]]).sum(1, keepdims=True)) * Y['n0'][i[q]]; side = np.linalg.norm(dp - near, axis=1)
        w[q] = ss(.014, .006, side) * ss(.09, .06, np.linalg.norm(near, axis=1)) * ss(.0, .4, (Y['n0'][i[q]] * n[q]).sum(1)); step = np.stack([((dp - near) * Y['gu0'][i[q]]).sum(1), ((dp - near) * Y['gv0'][i[q]]).sum(1)], 1); uv[q] = np.stack([Y['x'][i[q]] + .5, Y['y'][i[q]] + .5], 1) + np.clip(step, -1, 1)
    q = np.flatnonzero(pin); u = (M['UV'][F[t[q]]] * b3[q][..., None]).sum(1) * [size[0], 2 * size[1]]; yi = np.full((size[1], size[0]), -1); yi[Y['y'], Y['x']] = np.arange(len(Y['y'])); j = yi[np.clip(u[:, 1].astype(int), 0, size[1] - 1), np.clip(u[:, 0].astype(int), 0, size[0] - 1)]; i[q] = np.maximum(j, 0); w[q] = j >= 0; return i, w, uv, pin
