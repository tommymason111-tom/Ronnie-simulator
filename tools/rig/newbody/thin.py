# how much each point of a dressed body matters, for thin.mjs (fewer triangles where nobody'd see it)
import os, json, subprocess, numpy as np
from scipy.spatial import cKDTree
import load
HERE = os.path.dirname(os.path.abspath(__file__)); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def lining(M):
    """triangles that are the inside of a sleeve, a hem or a collar: they share the outside's place in the picture, just under it, facing the other way"""
    import raster
    F, P = M['F'], M['P']; n = load.unit(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])); c = P[F].mean(1); out = np.zeros(len(F), bool)
    for s, (im, _, _) in enumerate(M['sheets']):
        w, h = im.size; k = np.flatnonzero(M['sheet'][F[:, 0]] == s); U = M['UV'][F[k]] * [w, h]; mid = np.floor(U.mean(1)).astype(int).clip(0, [w - 1, h - 1])
        for turn in (0, 1):      # (both ways up: whichever's on top hides the other)
            o = k if not turn else k[::-1]; I = raster.ids(M['UV'][F[o]] * [w, h], w, h); q = I[mid[:, 1], mid[:, 0]]; a = np.flatnonzero(q >= 0); b = o[q[a]]; a = k[a]; d = np.linalg.norm(c[a] - c[b], axis=1); pair = (a != b) & ((n[a] * n[b]).sum(1) < -.3) & (d < .015); a, b = a[pair], b[pair]; inner = ((c[a] - c[b]) * n[a]).sum(1) < 0; out[a[inner]] = True; out[b[~inner]] = True
    return out
def matters(M, H):
    """weight (how much a millimetre off shows) and the longest edge allowed (so it bends smoothly), a point; H: joints, as it stands"""
    P, W, nm = M['P'], M['CW'], M['order']; ix = nm.index; part = np.array(M['parts'])[M['part']]; w = np.ones(len(P)); L = np.full(len(P), .03)
    head = W[:, ix('head')]; neck = W[:, ix('neck')]; hand = W[:, ix('hand_l')] + W[:, ix('hand_r')]; foot = sum(W[:, ix(k + s)] for k in ('foot', 'toe') for s in ('_l', '_r')); body = part == 'body'
    w[body] = np.maximum(1.3 * (hand > .3) + 1 * (hand <= .3), .55 * (foot > .5))[body]; L[body & (hand > .5)] = .012; L[foot > .5] = .03
    for j, r, l in (('forearm_', .07, .016), ('hand_', .035, .012), ('upperarm_', .11, .018), ('shin_', .09, .022), ('thigh_', .12, .024)):      # (round a joint: short ones, or it bends in corners)
        for s in 'lr': d = np.linalg.norm(P - H[j + s], axis=1); L = np.where(d < r, np.minimum(L, l), L)
    w[body & ((head > .02) | ((neck > .5) & (P[:, 1] > H['neck'][1] + .03)))] = 0      # (his head, hair and neck: every point as it is)
    for k in ('watch', 'face', 'glasses', 'hat', 'cap'): w[part == k] = 1.2
    w[part == 'shirt'] = 1.0; return w, L
def under(M, tree_parts=('shirt', 'shorts', 'trousers', 'jacket', 'tshirt', 'hood', 'overshirt')):
    """points of skin and lining nobody sees: cloth over them"""
    P, N = M['P'], M['N']; part = np.array(M['parts'])[M['part']]; cl = np.isin(part, tree_parts); F = M['F']; c = P[F[cl[F].all(1)]]; d = np.concatenate([c.mean(1), *[(c[:, i] + c[:, i - 1]) / 2 for i in range(3)], c.reshape(-1, 3)]); t = cKDTree(d); out = np.zeros(len(P), bool); skin = ~cl
    for s in np.arange(.003, .05, .004): i = np.flatnonzero(skin & ~out); q, _ = t.query(P[i] + N[i] * s, distance_upper_bound=.007); out[i[np.isfinite(q)]] = True
    return out
def thin(M, want, work, H, log=print):
    w, L = matters(M, H); inside = lining(M); hid = under(M); w[hid & (w > 0)] *= .12; L[hid] = np.maximum(L[hid], .03); pv = np.zeros(len(M['P'])); np.add.at(pv, M['F'][inside].ravel(), 1); al = np.bincount(M['F'].ravel(), minlength=len(pv)); li = (pv >= al) & (al > 0); w[li] *= .15
    a, p = load.bounds(M); part = M['part'][M['F'][:, 0]]; U = np.zeros((len(M['P']), 2)); wh = np.array([x[0].size for x in M['sheets']])[M['sheet']]
    k = np.sqrt(a.sum() / np.abs(p).sum()); dens = np.zeros(len(M['P'])); np.add.at(dens, M['F'].ravel(), np.repeat(np.sqrt(a / np.maximum(np.abs(p), 1e-6)), 3)); U = M['UV'] * wh * (dens / np.maximum(al, 1))[:, None] if False else M['UV'] * wh * np.array([np.sqrt(a[part == i].sum() / max(1e-9, np.abs(p[part == i]).sum())) for i in range(len(M['parts']))])[M['part']][:, None]
    f = f'{work}/thin'; raw = b''.join(x.tobytes() for x in (M['P'].astype('<f4'), U.astype('<f4'), w.astype('<f4'), L.astype('<f4'), M['F'].astype('<u4'))); open(f + '_in.bin', 'wb').write(raw); json.dump(dict(nv=len(M['P']), nt=len(M['F']), want=want, part=M['part'].tolist()), open(f + '_in.json', 'w'))
    log(subprocess.run(['node', HERE + '/thin.mjs', f + '_in', f + '_out'], check=True, capture_output=True, text=True).stdout.strip()); F = np.frombuffer(open(f + '_out.bin', 'rb').read(), '<u4').reshape(-1, 3).astype(int)
    for e in ('_in.bin', '_in.json', '_out.bin'): os.remove(f + e)
    part = M['part'][F[:, 0]]; log('   ' + ', '.join(f'{n} {int((M["part"][M["F"][:, 0]] == i).sum())} -> {int((part == i).sum())}' for i, n in enumerate(M['parts'])) + f'; {len(np.unique(F))} points, {int(inside.sum())} triangles of lining'); return F
