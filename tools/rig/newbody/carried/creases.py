# THE CREASES IN THEIR CLOTHES, from today's body. The finished models' clothes came with today's colours but none of its relief (the dressing tool painted them and no more), and the cloth itself is cut smooth: on Lewis's shirt the folds
# tilt the surface by 0.7 of a degree where today's relief has 4.5. So today's body is stood as the new one stands (the same skeleton), and every dot of the new cloth takes the crease of the cloth it lies nearest to.
import numpy as np
from scipy.spatial import cKDTree
import load, raster, sheet, bones as BN
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def today(old, R0, T, names, wide=.035):
    """a point for each dot of today's picture: where it is, standing; which way its cloth faces on the whole (over `wide` metres); and how its own folds and its relief tilt it from that"""
    pr = old.g['meshes'][0]['primitives'][0]; A = pr['attributes']; P, N = old.get(A['POSITION']).astype(float), old.get(A['NORMAL']).astype(float); J, W = old.get(A['JOINTS_0']).astype(int), old.get(A['WEIGHTS_0']).astype(float); W /= W.sum(1, keepdims=True); F = old.get(pr['indices']).astype(int).reshape(-1, 3); UV = old.get(A['TEXCOORD_0']).astype(float); UV = UV / 65535 if UV.max() > 2 else UV
    P0, N0 = P, load.unit(N); nd = len(names); back = np.array([BN.dq(np.linalg.inv(T.get(b, np.eye(4)))) for b in names]); B = np.tile(np.eye(4), (len(R0['bones']), 1, 1)); B[:nd] = BN.undq(back); C = np.zeros((len(R0['bones']) - nd, nd))
    for i, b in enumerate(R0['bones'][nd:]):
        for j, w in b.get('c') or [[0, 1]]: C[i, j] += w
    B[nd:] = BN.blend(C, back); L = np.einsum('vk,vkij->vij', W, B[J]); P = np.einsum('vij,vj->vi', L, np.c_[P, np.ones(len(P))])[:, :3]; N = load.unit(np.einsum('vij,vj->vi', L[:, :3, :3], N))
    m = old.g['materials'][0]; im, rel = (np.asarray(load.image(old, old.g['textures'][k['index']]['source']).convert('RGB'), np.float32) for k in (m['pbrMetallicRoughness']['baseColorTexture'], m['normalTexture'])); h, w = rel.shape[:2]; u3 = UV[F] * [w, h]; cr = lambda a, b: np.abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]); big = cr(u3[:, 1] - u3[:, 0], u3[:, 2] - u3[:, 0]) / np.maximum(np.linalg.norm(np.cross(P0[F[:, 1]] - P0[F[:, 0]], P0[F[:, 2]] - P0[F[:, 0]]), axis=1), 1e-9); ar3 = np.linalg.norm(np.cross(P0[F[:, 1]] - P0[F[:, 0]], P0[F[:, 2]] - P0[F[:, 0]]), axis=1); sv = np.linalg.svd(np.nan_to_num(np.stack(sheet.gradients(P0, u3, F)[:2], 1)), compute_uv=False); dr = np.flatnonzero((big < 6 * np.median(big[ar3 > np.median(ar3)])) | ((sv[:, 0] < 5 * sv[:, 1]) & (P0[F][:, :, 1].min(1) > R0['joints']['shoulder'][1] + .05)) | (cr(u3[:, 1] - u3[:, 0], u3[:, 2] - u3[:, 0]) < 60))
    I = raster.ids(u3[dr], w, h); I = np.where(I >= 0, dr[np.maximum(I, 0)], -1); y, x = np.nonzero(I >= 0)      # (not the torn bits between today's legs: a few slivers that have half the picture stretched across them, and took Oliver's right sleeve's dots for their own. His head and neck have as fine a picture as that and are right)
    t = I[y, x]; a, b = raster.bary(UV[F[t]] * [w, h], x[:, None] + .5, y[:, None] + .5); b3 = np.c_[1 - a - b, a, b]
    p = (P[F[t]] * b3[..., None]).sum(1); n = load.unit((N[F[t]] * b3[..., None]).sum(1)); ns = n; r = rel[y, x] / 127.5 - 1; gu, gv, _ = sheet.gradients(P, UV[F[t]] * [w, h], F[t]); tu, tv = sheet.frame(gu, gv, n); full = load.unit(r[:, :1] * tu + r[:, 1:2] * tv + np.maximum(r[:, 2:], .05) * n)
    # (on the whole: each point's facing averaged with those round it that face much the same way)
    u, k = np.unique(np.round(P, 4), axis=0, return_inverse=True); k = k.ravel(); nn = np.zeros((len(u), 3)); np.add.at(nn, k, N); nn = load.unit(nn); tree = cKDTree(u); bn = nn.copy()
    for i, q in enumerate(tree.query_ball_point(u, wide)): q = np.array(q); g = nn[q] @ nn[i]; q, g = q[g > .2], g[g > .2]; bn[i] = (nn[q] * (g * np.exp(-((u[q] - u[i]) ** 2).sum(1) / (2 * (wide / 2) ** 2)))[:, None]).sum(0)
    bn = load.unit(bn)[k]; broad = load.unit((bn[F[t]] * b3[..., None]).sum(1)); tilt = full - (full * broad).sum(1, keepdims=True) * broad
    # (and as his file has him, arms out: for carry.py. good: dots whose picture isn't pulled out of shape: the cloth between today's legs is a few dots in long stripes)
    g0, g1, _ = sheet.gradients(P0, UV[F] * [w, h], F); sv = np.linalg.svd(np.stack([g0, g1], 1), compute_uv=False); ar = np.linalg.norm(np.cross(P0[F[:, 1]] - P0[F[:, 0]], P0[F[:, 2]] - P0[F[:, 0]]), axis=1); mid = np.sqrt(np.median(sv[ar > np.median(ar)].prod(1))); good = (sv[:, 1] > .3 * mid) & (sv[:, 0] < 5 * sv[:, 1])
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; uk = np.unique(np.round(UV * 4e4).astype(int), axis=0, return_inverse=True)[1].ravel()[F]; isle = connected_components(coo_matrix((np.ones(2 * len(F)), (np.r_[uk[:, 0], uk[:, 1]], np.r_[uk[:, 1], uk[:, 2]])), shape=(uk.max() + 1,) * 2), directed=False)[1][uk[:, 0]]
    return dict(isle=isle[t], p=p, ns=ns, n=broad, d=tilt, c=im[y, x] @ [.3, .59, .11], rgb=im[y, x], im=im, x=x, y=y, t=t, F=F, U=UV * [w, h], P=P, N=N, size=(w, h), p0=(P0[F[t]] * b3[..., None]).sum(1), n0=load.unit((N0[F[t]] * b3[..., None]).sum(1)), gu0=g0[t], gv0=g1[t], good=good[t])
def laid(old, R0, T, names, log=print, much=1., M=None, J=None, no=None, Y=None, bare=False, shift=0, tone=(1, 1, 1), top=None):
    """gives what sheet.bake asks for: (places, facings, colours, which are cloth, each dot's triangle and where in it) -> facings with the creases in, and the cloth's own colours. no: colours that aren't the trousers' (tidy.py)"""
    import carry, sheet as SH; phi, N1 = carry.moves(Y, M, T, R0['joints'], J, log, no)
    def put(p, n, col, cloth, F, t, b3):
        low = np.char.startswith(np.array(M['parts'])[M['part'][F[t, 0]]], 'shorts'); i, w, uv, pin = carry.taken(Y, M, phi, N1, F, t, b3, low, Y['size']); w = w * cloth; col = col.copy()
        hip, knee = J['hip'][1], J['knee'][1]; w = w * np.where(low & ~pin, 1 - ss(-.55, -.8, n[:, 0] * np.sign(p[:, 0])) * ss(hip - 1.3 * (hip - knee), hip - .95 * (hip - knee), p[:, 1]), 1)      # (not the insides of his thighs: today's are torn cloth)
        m = np.flatnonzero((w > 0) & ~pin); c = SH.lin(SH.sample(Y['im'] / 255, uv[m])); col[m] += w[m, None] * (c - col[m])
        col = carry.skin(Y, M, T, R0['joints'], J, F, t, b3, p, n, col, cloth, log, shift, bare, tone)
        fa = cloth & ~low & ((M['CW'][:, [i for i, k_ in enumerate(M['order']) if k_.split('_')[0] in ('forearm', 'hand')]].sum(1)[F[t]] * b3).sum(1) > .5)
        if fa.sum() > 99:      # (skin on a long sleeve's cuff, where today's cuff is torn: the cloth's round it)
            c8 = SH.srgb(np.clip(col, 0, 1)) * 255; md = np.median(c8[fa], 0); z = fa & (c8[:, 0] > md[0] + 30) & (c8[:, 0] > 1.2 * c8[:, 1]) & (c8[:, 0] / np.maximum(c8[:, 1], 1) > md[0] / max(md[1], 1) + .12)
            r_ = np.r_[M['rim'], np.full(len(M['P']) - len(M['rim']), 9.)] if 'rim' in M else np.full(len(M['P']), 9.); z |= fa & ((r_[F[t]] * b3).sum(1) < .045) & (c8.max(1) > md.max() + 32); k = np.flatnonzero(fa & ~z)
            if z.any(): z[k[np.isfinite(cKDTree(p[z]).query(p[k], distance_upper_bound=.003)[0])]] = True; k = np.flatnonzero(fa & ~z); _, a = cKDTree(p[k]).query(p[z], 40, workers=-1); col[z] = col[k][a].mean(1); log(f'{int(z.sum())} dots of skin on his cuffs, now cloth')
        if top:      # (and what isn't his shirt's: torn bits at today's collar and sleeves)
            b = cloth & ~low & ~pin; z = b & top(SH.srgb(np.clip(col, 0, 1)) * 255, p); k = np.flatnonzero(b & ~z)
            if z.any(): z[k[np.isfinite(cKDTree(p[z]).query(p[k], distance_upper_bound=.003)[0])]] = True; k = np.flatnonzero(b & ~z); _, a = cKDTree(p[k]).query(p[z], 40, workers=-1); col[z] = col[k][a].mean(1); log(f'{int(z.sum())} dots on his shirt weren\'t the shirt\'s')
        if no:      # (what isn't the trousers' colour: the cloth's round it)
            inn = low & (np.abs(p[:, 0]) < .13) & (p[:, 1] > knee) & (p[:, 1] < hip) & (n[:, 0] * np.sign(p[:, 0]) < .3) & (np.abs(n[:, 2]) < .9); b = low & (~pin | inn); z = b & no(SH.srgb(np.clip(col, 0, 1)) * 255, p)
            rim = np.r_[M['rim'], np.full(len(M['P']) - len(M['rim']), 9.)] if 'rim' in M else np.full(len(M['P']), 9.); end = b & ((rim[F[t]] * b3).sum(1) < .032) & (p[:, 1] < .5 * knee); c8 = SH.srgb(np.clip(col, 0, 1)) * 255; md = np.median(c8[b].max(1)); z |= end & ((c8.max(1) < .55 * md) | (c8.max(1) > 1.8 * md))      # (the shade under today's hem, where the new one's in the light)
            if (z & inn).any(): k = np.flatnonzero(inn & ~z); z[k[np.isfinite(cKDTree(p[z & inn]).query(p[k], distance_upper_bound=.008)[0])]] = True      # (between his legs, where today's cloth is torn: and a little round it)
            if z.any(): k = np.flatnonzero(b & ~z); _, a = cKDTree(p[k]).query(p[z], 60, workers=-1); col[z] = col[k][a].mean(1); log(f'{100 * z.sum() / b.sum():.1f}% of his trousers\' dots weren\'t the trousers\'')
        rs = cloth & (M['sheet'][F[t, 0]] == M.get('patch', -1)) & (w < .7)      # (cloth that had no picture, and today's didn't reach: as what's round it)
        for g in (low, ~low):
            z, k = rs & g, np.flatnonzero(cloth & g & ~rs)
            if z.any() and len(k): dd, a = cKDTree(p[k]).query(p[z], 12, workers=-1); dd = 1 / (dd + .001); c = (col[k][a] * dd[..., None]).sum(1) / dd.sum(1, keepdims=True); u = (w[z] / .7)[:, None]; col[z] = u * col[z] + (1 - u) * c
        # (its crease: as much as today's cloth is tilted there, turned to the way the new cloth faces)
        q = np.flatnonzero(cloth); k = .03; tree = cKDTree(np.c_[Y['p'], k * Y['n']]); d, a = tree.query(np.c_[p[q], k * n[q]], 4, workers=-1); off = np.linalg.norm(Y['p'][a[:, 0]] - p[q], axis=1); g = 1 / (d + .0015); g /= g.sum(1, keepdims=True); tl = (Y['d'][a] * g[..., None]).sum(1); f = ss(.045, .02, off) * ss(.3, .7, (Y['n'][a[:, 0]] * n[q]).sum(1)); z = w[q, None]; tl, f = z * turned(Y['d'][i[q]], Y['n'][i[q]], n[q]) + (1 - z) * tl, much * (w[q] + (1 - w[q]) * f)
        tl = tl - (tl * n[q]).sum(1, keepdims=True) * n[q]; out = n.copy(); out[q] = load.unit(n[q] + f[:, None] * tl / np.sqrt(np.maximum(1 - (tl ** 2).sum(1, keepdims=True), .1))); z = f > .5
        log(f'today\'s cloth on {100 * (w[q] > .5).mean():.0f}% of the new, dot for dot; creases on {100 * z.mean():.0f}%, {np.degrees(np.arcsin(np.clip(np.linalg.norm(tl, axis=1), 0, 1)))[z].mean():.1f} degrees'); return out, col
    return put
def turned(d, a, b):
    """d, turned as a turns to b (all rows of directions)"""
    v = np.cross(a, b); c = (a * b).sum(1, keepdims=True); k = 1 / np.maximum(1 + c, .2); return d * c + np.cross(v, d) + v * (v * d).sum(1, keepdims=True) * k
