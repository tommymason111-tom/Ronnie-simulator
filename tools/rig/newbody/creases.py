# THE CREASES IN THEIR CLOTHES, from today's body. The finished models' clothes came with today's colours but none of its relief (the dressing tool painted them and no more), and the cloth itself is cut smooth: on Lewis's shirt the folds
# tilt the surface by 0.7 of a degree where today's relief has 4.5. So today's body is stood as the new one stands (the same skeleton), and every dot of the new cloth takes the crease of the cloth it lies nearest to.
import numpy as np
from scipy.spatial import cKDTree
import load, raster, sheet, bones as BN
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def today(old, R0, T, names, wide=.035):
    """a point for each dot of today's picture: where it is, standing; which way its cloth faces on the whole (over `wide` metres); and how its own folds and its relief tilt it from that"""
    pr = old.g['meshes'][0]['primitives'][0]; A = pr['attributes']; P, N = old.get(A['POSITION']).astype(float), old.get(A['NORMAL']).astype(float); J, W = old.get(A['JOINTS_0']).astype(int), old.get(A['WEIGHTS_0']).astype(float); W /= W.sum(1, keepdims=True); F = old.get(pr['indices']).astype(int).reshape(-1, 3); UV = old.get(A['TEXCOORD_0']).astype(float); UV = UV / 65535 if UV.max() > 2 else UV
    nd = len(names); back = np.array([BN.dq(np.linalg.inv(T.get(b, np.eye(4)))) for b in names]); B = np.tile(np.eye(4), (len(R0['bones']), 1, 1)); B[:nd] = BN.undq(back); C = np.zeros((len(R0['bones']) - nd, nd))
    for i, b in enumerate(R0['bones'][nd:]):
        for j, w in b.get('c') or [[0, 1]]: C[i, j] += w
    B[nd:] = BN.blend(C, back); L = np.einsum('vk,vkij->vij', W, B[J]); P = np.einsum('vij,vj->vi', L, np.c_[P, np.ones(len(P))])[:, :3]; N = load.unit(np.einsum('vij,vj->vi', L[:, :3, :3], N))
    m = old.g['materials'][0]; im, rel = (np.asarray(load.image(old, old.g['textures'][k['index']]['source']).convert('RGB'), np.float32) for k in (m['pbrMetallicRoughness']['baseColorTexture'], m['normalTexture'])); h, w = rel.shape[:2]; I = raster.ids(UV[F] * [w, h], w, h); y, x = np.nonzero(I >= 0); t = I[y, x]; a, b = raster.bary(UV[F[t]] * [w, h], x[:, None] + .5, y[:, None] + .5); b3 = np.c_[1 - a - b, a, b]
    p = (P[F[t]] * b3[..., None]).sum(1); n = load.unit((N[F[t]] * b3[..., None]).sum(1)); r = rel[y, x] / 127.5 - 1; gu, gv, _ = sheet.gradients(P, UV[F[t]] * [w, h], F[t]); tu, tv = sheet.frame(gu, gv, n); full = load.unit(r[:, :1] * tu + r[:, 1:2] * tv + np.maximum(r[:, 2:], .05) * n)
    # (on the whole: each point's facing averaged with those round it that face much the same way)
    u, k = np.unique(np.round(P, 4), axis=0, return_inverse=True); k = k.ravel(); nn = np.zeros((len(u), 3)); np.add.at(nn, k, N); nn = load.unit(nn); tree = cKDTree(u); bn = nn.copy()
    for i, q in enumerate(tree.query_ball_point(u, wide)): q = np.array(q); g = nn[q] @ nn[i]; q, g = q[g > .2], g[g > .2]; bn[i] = (nn[q] * (g * np.exp(-((u[q] - u[i]) ** 2).sum(1) / (2 * (wide / 2) ** 2)))[:, None]).sum(0)
    bn = load.unit(bn)[k]; broad = load.unit((bn[F[t]] * b3[..., None]).sum(1)); tilt = full - (full * broad).sum(1, keepdims=True) * broad; return dict(p=p, n=broad, d=tilt, c=im[y, x] @ [.3, .59, .11])
def laid(old, R0, T, names, log=print, much=1.):
    """gives what sheet.bake asks for: (places, facings, colours, which are cloth) -> facings with the creases in"""
    Y = today(old, R0, T, names)
    def put(p, n, col, cloth):
        q = np.flatnonzero(cloth); k = .03; tree = cKDTree(np.c_[Y['p'], k * Y['n']]); d, i = tree.query(np.c_[p[q], k * n[q]], 4, workers=-1); off = np.linalg.norm(Y['p'][i[:, 0]] - p[q], axis=1); w = 1 / (d + .0015); w /= w.sum(1, keepdims=True); t = (Y['d'][i] * w[..., None]).sum(1)
        f = much * ss(.045, .02, off) * ss(.3, .7, (Y['n'][i[:, 0]] * n[q]).sum(1)); t = t - (t * n[q]).sum(1, keepdims=True) * n[q]; out = n.copy(); out[q] = load.unit(n[q] + f[:, None] * t / np.sqrt(np.maximum(1 - (t ** 2).sum(1, keepdims=True), .1)))
        a, b = Y['c'][i[:, 0]], col[q] @ [.3, .59, .11] * 255; z = f > .5; log(f'creases: {100 * z.mean():.0f}% of the cloth within reach of today\'s, {1000 * np.median(off):.0f} mm off; they tilt it {np.degrees(np.arcsin(np.clip(np.linalg.norm(t, axis=1), 0, 1)))[z].mean():.1f} degrees'); return out
    return put
