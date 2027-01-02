# WHAT A FINISHED MODEL'S CLOTHES STILL LACKED, put right before it's thinned and painted (1 January 2027: Ian, Oliver, Noah, each looked at beside today's at full size).
#   PEOPLE: what's particular to somebody. Nothing here for anybody = nothing done but the hems.
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
import load
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
PEOPLE = {
    # long: trousers to the shoe and sleeves to the wrist, so the skin inside them is never seen.   bits: small pieces of today's body that hang off it, put on the new one as they are: (colour in today's picture, in what box, what they hang on, how much lower)
    # sleeve: how far below his arm's line a wide short sleeve may hang, arms out (bones.sleeves)
    # no: colours that aren't the trousers' own (today's picture runs on into the shoe; the bits themselves), given the cloth's beside them
    'ian': dict(long=True, bits=[(lambda c: (c[:, 0] > 1.7 * c[:, 1]) & (c[:, 0] > 55), [[-.12, .76, .1], [-.04, .83, .2]], 'shorts', .006)], no=lambda c, p: ((c[:, 2] > .8 * c[:, 1]) & (p[:, 1] < .13)) | ((c[:, 0] > 1.28 * c[:, 1]) & (c[:, 0] > 40)) | ((c[:, 2] > .85 * c[:, 1]) & (c[:, 0] > 60)) | (c.max(1) > 175) | (c.max(1) < 24)),
    # (Oliver: the white shoe and its laces' glue, skin, the fleece's yellow. His cord's end is black on black: every corner of it in the box)
    'noah': dict(sleeve=.1, tone=(1.008, .791, .826), no=lambda c, p: c.max(1) > 85, top=lambda c, p: ((c.min(1) < 150) | (c[:, 0] > 1.1 * c[:, 2])) & ((np.abs(p[:, 0]) > .17) | (p[:, 1] > 1.4) | (p[:, 1] < .9))),
    'oliver': dict(long=True, bits=[(lambda c: c[:, 0] < 80, [[-.026, .815, .163], [-.009, .8585, .19]], 'shorts', 0, True)], no=lambda c, p: (c.max(1) > 105) | ((c[:, 0] > 1.25 * c[:, 2]) & (c[:, 0] > 48))),
}
def add(M, P, N, UV, F, part, sheet, near):
    """points and triangles put in, moving as the points `near` them do"""
    n0 = len(M['P']); k = len(P); M['parts'] = [*M['parts'], part]; new = dict(P=P, N=N, UV=UV, C=np.ones((k, 3)), J=M['J'][near], W=M['W'][near], CW=M['CW'][near], sheet=np.full(k, sheet), part=np.full(k, len(M['parts']) - 1), **({'ownW': M['ownW'][near]} if 'ownW' in M else {}))
    for a, b in new.items(): M[a] = np.concatenate([M[a], b])
    M['F'] = np.concatenate([M['F'], F + n0])
def bits(M, who, old, shift, log=print):
    """the ends of a cord, a zip's tag: today's own triangles"""
    for want, (lo, hi), on, down, *whole in PEOPLE.get(who, {}).get('bits', []):
        pr = old.g['meshes'][0]['primitives'][0]; A = pr['attributes']; P, N, UV = old.get(A['POSITION']).astype(float), old.get(A['NORMAL']).astype(float), old.get(A['TEXCOORD_0']).astype(float); UV = UV / 65535 if UV.max() > 2 else UV; F = old.get(pr['indices']).astype(int).reshape(-1, 3); m = old.g['materials'][0]; im = np.asarray(load.image(old, old.g['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']), float); h, w = im.shape[:2]
        c = P[F].mean(1); u = (UV[F].mean(1) * [w, h]).astype(int).clip(0, [w - 1, h - 1]); q = np.flatnonzero(want(im[u[:, 1], u[:, 0]]) & ((P[F] > lo) & (P[F] < hi)).all((1, 2)) if whole else want(im[u[:, 1], u[:, 0]]) & (c > lo).all(1) & (c < hi).all(1)); v, f = np.unique(F[q], return_inverse=True); f = f.reshape(-1, 3); X = P[v] + shift; part = np.array(M['parts'])[M['part']]; cl = np.flatnonzero(part == on); t = cKDTree(M['P'][cl]); _, i = t.query(X); i = cl[i]; n = load.unit(M['N'][i].mean(0)); off = ((X - M['P'][i]) * M['N'][i]).sum(1); X = X + n * (.0015 - np.percentile(off, 10)) - np.array([0, down, 0]); add(M, X, N[v], UV[v] * [1, .5], f, on + '_bit', 0, i); log(f'{len(q)} triangles of today\'s put back, {1000 * (.0015 - np.percentile(off, 10)):.0f} mm out')
def sewn(M, log=print, most=400):
    """tears left where the sleeves were sewn back on (the jacket's open along half of an armhole: a slit when he's stood, a hole with his arms at a wheel): filled, each with a strip of its own (resewn gives it its picture)"""
    part = np.array(M['parts'])[M['part']]; P, F = M['P'], M['F']; q = np.flatnonzero(part == 'shirt'); u, v = np.unique(np.round(P[q] * 2e4).astype(int), axis=0, return_inverse=True); v = v.ravel(); one = np.zeros(len(u), int); one[v] = q; at = np.full(len(P), -1); at[q] = v; X = P[one]; f = at[F[np.isin(F[:, 0], q)]]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); k = np.sort(e, 1); _, i, c = np.unique(k, axis=0, return_index=True, return_counts=True); e = e[i[c == 1]]; J = [np.array(M['B']['J']['upperarm_' + s]) for s in 'lr']; nx = {}
    for a, b in e: nx.setdefault(b, []).append(a)      # (the other way round: the way the strip has to go)
    new, n, loops, lost = [], 0, [], 0
    for s in list(nx):
        while nx.get(s):
            way, where, a = [s], {s: 0}, s
            while nx.get(a):
                a = nx[a].pop()
                if a in where: k0 = where[a]; loops.append(way[k0:]); [where.pop(z) for z in way[k0 + 1:]]; way = way[:k0 + 1]      # (where two tears meet at a point: each its own)
                else: where[a] = len(way); way.append(a)
            lost += len(way) - 1
    for loop in loops:
        if len(loop) < 3 or len(loop) > most: continue
        L = X[loop]; d = np.minimum(*[np.linalg.norm(L - j, axis=1) for j in J])
        if d.max() > .26 or np.abs(L[:, 0]).min() < .1: continue      # (his neck's his own)
        m = len(loop); D = np.linalg.norm(L[:, None] - L[None], axis=2); A = np.zeros((m, m)); K = np.zeros((m, m), int)      # (the filling with the shortest threads)
        for g in range(2, m):
            for a in range(m - g): b = a + g; w = A[a, a + 1:b] + A[a + 1:b, b]; j = int(np.argmin(w)); K[a, b] = a + 1 + j; A[a, b] = w[j] + (D[a, b] if g < m - 1 else 0)
        st = [(0, m - 1)]; n += 1
        while st:
            a, b = st.pop()
            if b - a < 2: continue
            j = K[a, b]; new.append([loop[a], loop[j], loop[b]]); st += [(a, j), (j, b)]
    if not new: return
    g = one[np.array(new)].ravel(); n0 = len(P)
    for a in ('P', 'N', 'UV', 'C', 'J', 'W', 'CW', 'sheet', 'part', 'ownW'):
        if a in M: M[a] = np.concatenate([M[a], M[a][g]])
    M['UV'][n0:] = np.repeat(M['UV'][n0::3], 3, 0); M['sheet'][n0:] = np.repeat(M['sheet'][n0::3], 3); M['F'] = np.concatenate([F, n0 + np.arange(len(g)).reshape(-1, 3)]); log(f'{n} tears round the armholes sewn up, {len(new)} triangles' + (f' ({lost} edges that go nowhere)' if lost else ''))
def flaps(M, log=print):
    """the inside of the shirt's bottom hem, a millimetre behind the outside and through it in scraps: gone (the cloth's own back is what's seen up there)"""
    part = np.array(M['parts'])[M['part']]; F, P = M['F'], M['P']; hip = M['B']['J']['thigh_l'][1]; q = np.flatnonzero((part[F[:, 0]] == 'shirt') & (P[F][:, :, 1].max(1) < hip + .2) & (np.abs(P[F][:, :, 0]).max(1) < .34)); mid = np.array([np.median(P[F[q]][..., 0]), 0, np.median(P[F[q]][..., 2])]); c3 = P[F[q]]; n = load.unit(np.cross(c3[:, 1] - c3[:, 0], c3[:, 2] - c3[:, 0])); r = load.unit((P[F[q]].mean(1) - mid) * [1, 0, 1]); inn = (n * r).sum(1) < -.25
    drop = inn; M['F'] = np.delete(F, q[drop], 0); log(f'{int(drop.sum())} triangles of the hem\'s inside gone')
def hems(M, log=print, even=.022, reach=.05):
    """the edge of a trouser leg, a sleeve and a shirt, evened: they were cut along today's picture, dot by dot, and hung in points"""
    part = np.array(M['parts'])[M['part']]; hip = M['B']['J']['thigh_l'][1]
    for kind in ('shorts', 'shirt'):
        q = np.flatnonzero(part == kind)
        if not len(q): continue
        u, v = np.unique(np.round(M['P'][q] * 5e3).astype(int), axis=0, return_inverse=True); v = v.ravel(); n = len(u); X = np.zeros((n, 3)); X[v] = M['P'][q]; at = np.full(len(M['P']), -1); at[q] = v; f = at[M['F'][np.isin(M['F'][:, 0], q)]]; e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); e = e[e[:, 0] != e[:, 1]]; ue, c = np.unique(e, axis=0, return_counts=True); rim = ue[c == 1]; nb = {}
        for a, b in rim: nb.setdefault(a, []).append(b); nb.setdefault(b, []).append(a)
        seen, D, on = set(), np.zeros((n, 3)), np.zeros(n, bool)
        for s in nb:
            if s in seen or len(nb[s]) != 2: continue
            loop = [s]; seen.add(s); a = nb[s][0]
            while a != s and a not in seen: loop.append(a); seen.add(a); z = [b for b in nb[a] if b not in seen]; a = z[0] if z else s
            L = X[loop]; d = np.linalg.norm(np.roll(L, -1, 0) - L, axis=1); tot = d.sum(); mid = L.mean(0)
            if tot < .2 or (kind == 'shorts' and mid[1] > hip - .1) or (kind == 'shirt' and mid[1] > M['B']['J']['upperarm_l'][1]): continue
            t = np.r_[0, np.cumsum(d)[:-1]]; g = np.abs(t[:, None] - t[None]); g = np.minimum(g, tot - g); w = np.exp(-g ** 2 / (2 * even ** 2)) * (d + np.roll(d, 1))[None]; w /= w.sum(1, keepdims=True); S = w @ L; S = S + (S - w @ S)      # (evened, and not drawn in for it)
            D[loop] = S - L; on[loop] = True; log(f'hem ({kind}) at {100 * mid[1]:.0f} cm, {100 * tot:.0f} cm round: evened by {1000 * np.linalg.norm(S - L, axis=1).max():.0f} mm at most')
        if not on.any(): continue
        G = coo_matrix((np.ones(2 * len(ue)), (np.r_[ue[:, 0], ue[:, 1]], np.r_[ue[:, 1], ue[:, 0]])), shape=(n, n)).tocsr(); deg = np.maximum(np.asarray(G.sum(1)).ravel(), 1)[:, None]; far = cKDTree(X[on]).query(X)[0]; k = ss(reach, 0, far)[:, None]; D0 = D.copy()
        for _ in range(60): D = np.where(on[:, None], D0, k ** .1 * (G @ D) / deg)
        D *= np.where(on[:, None], 1, k); M['P'] = M['P'].copy(); M['P'][q] += D[v]; M.setdefault('rim', np.full(len(M['P']), 9.)); M['rim'][q] = far[v]
def onto_shoes(M, who, log=print, reach=.07, even=.03):
    """long trousers' ends, brought in to sit on the shoe as today's do: they were cut a finger above it and turned up like a bell, so the ankle was seen"""
    if not PEOPLE.get(who, {}).get('long') or 'rim' not in M: return
    part = np.array(M['parts'])[M['part']]; P, F, J = M['P'], M['F'], M['B']['J']; q = np.flatnonzero(part == 'shorts'); u, v = np.unique(np.round(P[q] * 5e3).astype(int), axis=0, return_inverse=True); v = v.ravel(); n = len(u); X = np.zeros((n, 3)); X[v] = P[q]; at = np.full(len(P), -1); at[q] = v; f = at[F[np.isin(F[:, 0], q)]]; rim = np.full(n, 9.); rim[v] = M['rim'][q]; on = (rim < 1e-6) & (X[:, 1] < J['shin_l'][1] * .5)
    c = P[F]; w = np.array([x[0].size for x in M['sheets']])[M['sheet'][F[:, 0]]][:, None]; flat = np.ptp(M['UV'][F] * w, axis=1).max(1) < .01; sh = np.flatnonzero((part[F[:, 0]] == 'body') & ~flat & (c[:, :, 1].max(1) < J['foot_l'][1] + .06)); b = np.random.RandomState(1).dirichlet([1, 1, 1], 24); S = np.einsum('kj,tjc->tkc', b, c[sh]).reshape(-1, 3); SN = np.repeat(load.unit(np.cross(c[sh, 1] - c[sh, 0], c[sh, 2] - c[sh, 0])), 24, 0); D = np.zeros((n, 3))
    for s in (1, -1):
        r = np.flatnonzero(on & (X[:, 0] * s > 0)); k = S[:, 0] * s > 0
        if not len(r): continue
        m = X[r].mean(0); o = load.unit((S[k] - m) * [1, 0, 1]); k = np.flatnonzero(k)[(SN[k] * o).sum(1) > .05]; d = np.empty((len(r), 3)); a = cKDTree(S[k]).query(X[r] - [0, .014, 0], 6)[1]; d[:] = S[k][a].mean(1) + .003 * load.unit(SN[k][a].mean(1)) - X[r]; d[:, 1] = np.minimum(d[:, 1], 0)
        g = np.linalg.norm(X[r][:, None] - X[r][None], axis=2); w = np.exp(-g ** 2 / (2 * even ** 2)); w /= w.sum(1, keepdims=True); d = w @ d; D[r] = d; log(f'trouser end at {100 * m[1]:.0f} cm: onto the shoe, {1000 * np.linalg.norm(d, axis=1).mean():.0f} mm, {1000 * np.linalg.norm(d, axis=1).max():.0f} at most')
    e = np.unique(np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1), axis=0); e = e[e[:, 0] != e[:, 1]]; G = coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr(); deg = np.maximum(np.asarray(G.sum(1)).ravel(), 1)[:, None]; k = ss(reach, 0, cKDTree(X[on]).query(X)[0])[:, None]; D0 = D.copy()
    for _ in range(80): D = np.where(on[:, None], D0, k ** .05 * (G @ D) / deg)
    M['P'] = P.copy(); M['P'][q] += (D * np.where(on[:, None], 1, k ** .5))[v]
def together(M):
    """points of a garment a hair apart, where pieces were sewn together: in the very same place, so they stay so"""
    part = np.array([M['parts'].index(n) for n in M['parts']])[M['part']]; w = np.flatnonzero(np.isin(np.array(M['parts'])[M['part']], ('shirt', 'shorts'))); _, i, v = np.unique(np.c_[part[w], np.round(M['P'][w] * 2e4).astype(int)], axis=0, return_index=True, return_inverse=True); M['P'] = M['P'].copy(); M['P'][w] = M['P'][w][i[v.ravel()]]
def veil(M, who, log=print):
    """the skin inside long sleeves and trousers: a little further in, and the cloth's own colour (sheet.bake), so where a fold dips through it at an angle nobody's shown to have been undressed"""
    if not PEOPLE.get(who, {}).get('long'): return
    o = M['order']; body = np.array(M['parts'])[M['part']] == 'body'; g = lambda *k: M['CW'][:, [i for i, b in enumerate(o) if b.rsplit('_', 1)[0] in k]].sum(1); J = M['B']['J']; el, wr = np.array(J['forearm_l']), np.array(J['hand_l']); P = np.abs(M['P']) * [1, 0, 0] + M['P'] * [0, 1, 1]; L = np.linalg.norm(wr - el); along = ((P - el) @ (wr - el)) / L; im = np.asarray(M['sheets'][0][0]); h, w = im.shape[:2]; c = im[(M['UV'][:, 1] * h).astype(int).clip(0, h - 1), (M['UV'][:, 0] * w).astype(int).clip(0, w - 1)].astype(float); skin = (c[:, 0] > 1.3 * c[:, 2]) & (c[:, 0] > 110)
    r = (M['rim'] < 1e-6) & (M['P'][:len(M['rim']), 1] < J['shin_l'][1] * .6) if 'rim' in M else np.zeros(1, bool); end = M['P'][:len(r)][r, 1].mean() if r.any() else 0      # (a pale shoe isn't skin: only from the trousers' end up)
    leg = (g('thigh', 'thigh_twist', 'shin', 'foot') > .5) & skin & (M['P'][:, 1] > max(.05, end - .025)); arm = (g('upperarm', 'upperarm_twist', 'forearm') > .5) * ss(L - .05, L - .08, along); v = np.where(body, np.maximum(leg, arm), 0); M['veil'] = v; M['P'] = M['P'] - M['N'] * (.005 * (v * leg))[:, None]; log(f'{int((v > .5).sum())} points of skin inside his clothes, {int(leg.sum())} in his trousers')
def armholes(M, log=print, near=.03, turns=14):
    """where the sleeves were sewn back to the shirt: a line of torn triangles, that folds into spikes as the arms come down. Smoothed, and only along it"""
    part = np.array(M['parts'])[M['part']]; q = np.flatnonzero(part == 'shirt'); P = M['P']; u, v = np.unique(np.round(P[q] * 2e4).astype(int), axis=0, return_inverse=True); v = v.ravel(); n = len(u); X = np.zeros((n, 3)); X[v] = P[q]; at = np.full(len(P), -1); at[q] = v; f = at[M['F'][np.isin(M['F'][:, 0], q)]]; e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); e = e[e[:, 0] != e[:, 1]]; ue, c = np.unique(e, axis=0, return_counts=True); G = coo_matrix((np.ones(2 * len(ue)), (np.r_[ue[:, 0], ue[:, 1]], np.r_[ue[:, 1], ue[:, 0]])), shape=(n, n)).tocsr(); deg = np.maximum(np.asarray(G.sum(1)).ravel(), 1)[:, None]
    a, b = np.zeros(n, bool), np.zeros(n, bool); own = (M['sheet'][q] == 0) & (M['UV'][q, 1] < .5); a[v[own]] = True; b[v[~own]] = True; J = [np.array(M['B']['J']['upperarm_' + s]) for s in 'lr']; d = np.minimum(*[np.linalg.norm(X - j, axis=1) for j in J]); line = a & b & (d < .24); line[np.unique(ue[c == 1])] = False
    if line.sum() < 8: return
    k = ss(near * 1.6, near * .5, cKDTree(X[line]).query(X)[0])[:, None]; k[np.unique(ue[c == 1])] = 0; X0 = X.copy()
    for i in range(turns): X += k * (.6 if i % 2 == 0 else -.55) * (G @ X / deg - X)
    for i in range(4): X += k * .5 * (G @ X / deg - X)
    nf = np.cross(X[f[:, 1]] - X[f[:, 0]], X[f[:, 2]] - X[f[:, 0]]); N = np.zeros((n, 3)); [np.add.at(N, f[:, i], nf) for i in range(3)]; N = load.unit(N); N0 = np.zeros((n, 3)); np.add.at(N0, v, M['N'][q]); N0 = load.unit(N0); N = np.where((N * N0).sum(1, keepdims=True) < 0, -N, N); M['P'], M['N'] = P.copy(), M['N'].copy(); M['P'][q] = X[v]; M['N'][q] = load.unit(M['N'][q] * (1 - k[v]) + N[v] * k[v]); log(f'armholes: {int(line.sum())} points on the seam, smoothed by {1000 * np.linalg.norm(X - X0, axis=1).max():.0f} mm at most')
def turned_in(M, log=print, by=.005):
    """a hem's or a cuff's inside lay a millimetre from its outside, and came through it in scraps: put a little further in"""
    part = np.array(M['parts'])[M['part']]; q = np.flatnonzero(np.isin(part, ['shirt', 'shorts'])); P, N = M['P'], M['N']; g = np.unique(np.round(P[q] * 2e4).astype(int), axis=0, return_inverse=True)[1].ravel(); S = np.zeros((g.max() + 1, 3)); np.add.at(S, g, N[q]); one = np.linalg.norm(S, axis=1) / np.bincount(g) > .8; mv = np.zeros((g.max() + 1, 3)); n = load.unit(S)
    edge = np.full(len(n), 9.); np.minimum.at(edge, g, M['rim'][q] if 'rim' in M else np.full(len(q), 9.)); i = np.flatnonzero(one & (edge < .05)); X = np.zeros_like(n); X[g] = P[q]; J = {k: np.array(v) for k, v in M['B']['J'].items()}; r, best = np.zeros_like(n), np.full(len(n), 9.)
    for a, b in [('hips', 'neck'), *[(x + s, y + s) for s in 'lr' for x, y in (('upperarm_', 'forearm_'), ('forearm_', 'hand_'), ('thigh_', 'shin_'), ('shin_', 'foot_'))]]:      # (which way's out: away from the bone it's round)
        u = J[b] - J[a]; k = np.clip(((X - J[a]) @ u) / (u @ u), 0, 1); v = X - J[a] - k[:, None] * u; d = np.linalg.norm(v, axis=1) / (2.2 if a == 'hips' else 1); z = d < best; best[z] = d[z]; r[z] = v[z]
    i = i[(n[i] * load.unit(r[i])).sum(1) < -.3]; mv[i] = n[i] * by; M['P'] = P.copy(); M['P'][q] += mv[g]; log(f'{len(i)} points of lining put {1000 * by:.0f} mm further in')
def feet(M, log=print):
    """the bare feet still inside the shoes (one dot of picture between all of them, 8000 triangles): gone, but for what's not got shoe over it"""
    F, P = M['F'], M['P']; u = M['UV'][F] * np.array([x[0].size for x in M['sheets']])[M['sheet'][F[:, 0]]][:, None]; flat = (np.ptp(u, axis=1).max(1) < .01) & (np.array(M['parts'])[M['part'][F[:, 0]]] == 'body') & (P[F][:, :, 1].max(1) < M['B']['J']['shin_l'][1]); other = ~flat & (P[F][:, :, 1].mean(1) < M['B']['J']['shin_l'][1])
    if flat.sum() < 200: return
    c = P[F]; d = np.concatenate([c[other].mean(1), *[(c[other][:, i] + c[other][:, i - 1]) / 2 for i in range(3)], c[other].reshape(-1, 3)]); t = cKDTree(d); n = load.unit(np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0])); q = np.flatnonzero(flat); hid = np.zeros(len(q), bool)
    for s in np.arange(0, .04, .003): hid |= np.isfinite(t.query(c[q].mean(1) + n[q] * s, distance_upper_bound=.008)[0])
    drop = np.zeros(len(F), bool); drop[q[hid]] = True; M['F'] = F[~drop]; log(f'{int(hid.sum())} of {len(q)} triangles of bare foot inside his shoes gone')
def resewn(M, log=print, Y=None):
    """cloth with next to no picture of its own (where the dressing tool closed a gap by pulling a few dots across it: right where the shoulder seams are) given room for one, laid flat piece by piece. What's then painted there is
    today's cloth (carry.py); till then, and where that can't reach, the few dots it had"""
    import raster, sheet as SH; from scipy.sparse.csgraph import connected_components; from PIL import Image
    F, P = M['F'], M['P']; cloth = np.isin(M['part'][F[:, 0]], [i for i, n in enumerate(M['parts']) if n in ('shirt', 'shorts')]); q = np.flatnonzero(cloth); wh = np.array([x[0].size for x in M['sheets']])[M['sheet']]; f = F[q]; U = (M['UV'] * wh)[f]; gu, gv, n = SH.gradients(P, U, f); sv = np.linalg.svd(np.stack([gu, gv], 1), compute_uv=False); a = np.linalg.norm(np.cross(P[f[:, 1]] - P[f[:, 0]], P[f[:, 2]] - P[f[:, 0]]), axis=1) / 2; sh = M['sheet'][f[:, 0]]; mid = np.zeros(len(M['sheets']))
    for s in np.unique(sh): k = sh == s; o = np.argsort(sv[k, 1]); c = np.cumsum(a[k][o]); mid[s] = sv[k, 1][o][np.searchsorted(c, c[-1] / 2)]
    bad = (sv[:, 1] < .4 * mid[sh]) & (a > 1e-9)
    key = np.unique(np.round(P * 2e4).astype(int), axis=0, return_inverse=True)[1].ravel(); fk = key[f]; ed = np.sort(np.concatenate([fk[:, [0, 1]], fk[:, [1, 2]], fk[:, [2, 0]]]), 1); tri = np.tile(np.arange(len(f)), 3); o = np.lexsort(ed.T); m = (ed[o[1:]] == ed[o[:-1]]).all(1); t0, t1 = tri[o[:-1]][m], tri[o[1:]][m]
    for _ in range(2): k = np.zeros(len(f)); np.add.at(k, t0, bad[t1]); np.add.at(k, t1, bad[t0]); bad |= (k >= 2) & (a > 1e-9)
    kept = np.zeros(len(f), bool)
    if Y:      # (where it's today's own picture, and no more pulled out than today's is there, a collar, a zip: it takes that very picture, from where it was: carry.taken)
        w, h = Y['size']; yi = np.full((h, w), -1); yi[Y['y'], Y['x']] = np.arange(len(Y['y'])); m3 = M['UV'][f].mean(1); own = (sh == 0) & (M['UV'][f][:, :, 1].max(1) < .5); d = yi[(m3[:, 1] * 2 * h).astype(int).clip(0, h - 1), (m3[:, 0] * w).astype(int).clip(0, w - 1)]; z = np.flatnonzero(own & bad & (d >= 0)); was = np.linalg.svd(np.stack([Y['gu0'][d[z]], Y['gv0'][d[z]]], 1), compute_uv=False)[:, 1]; kept[z[sv[z, 1] > .5 * was]] = True
    N = n * a[:, None]
    for _ in range(10): T = N.copy(); w = bad[t0] & bad[t1]; np.add.at(T, t0[w], N[t1[w]]); np.add.at(T, t1[w], N[t0[w]]); N = load.unit(T) * a[:, None]
    ax = np.abs(N).argmax(1) * 2 + (N[np.arange(len(f)), np.abs(N).argmax(1)] > 0); j = bad[t0] & bad[t1] & (ax[t0] == ax[t1]); comp = connected_components(coo_matrix((np.ones(j.sum()), (t0[j], t1[j])), shape=(len(f),) * 2), directed=False)[1]; size = np.bincount(comp, a * bad); dens = float(np.median(mid[mid > 0])); side, x0, y0, row, new = 2048, 0, 0, 0, []
    for i in np.argsort(-size):
        if size[i] < 1.2e-4: break
        t = np.flatnonzero((comp == i) & bad); d = ax[t[0]] // 2; uv = P[f[t]][..., [2, 1] if d == 0 else [0, 2] if d == 1 else [0, 1]] * dens; uv = uv - uv.min((0, 1)); w, h = np.ceil(uv.max((0, 1))).astype(int) + 6
        if x0 + w > side: y0 += row; x0 = row = 0
        new.append((t, uv + [x0 + 3, y0 + 3])); x0 += w; row = max(row, h)
    if not new: return
    hh = y0 + row; T = np.concatenate([t for t, _ in new]); V = np.concatenate([u for _, u in new]); I = raster.ids(V, side, hh); y, x = np.nonzero(I >= 0); k = I[y, x]; b, c = raster.bary(V[k], x[:, None] + .5, y[:, None] + .5); b3 = np.c_[1 - b - c, b, c]; im = np.zeros((hh, side, 3)); at = (U[T[k]] * b3[..., None]).sum(1)
    for s in np.unique(sh[T]): m = sh[T[k]] == s; im[y[m], x[m]] = SH.sample(np.asarray(M['sheets'][s][0], float), at[m])
    from scipy.ndimage import distance_transform_edt; g = distance_transform_edt(I < 0, return_distances=False, return_indices=True); M['sheets'].append((Image.fromarray(im[g[0], g[1]].astype(np.uint8)), None, 0)); F2 = F.copy(); n0 = len(P); v, uvs, had = [], [], []
    for t, uv in new: un, inv = np.unique(2 * f[t] + kept[t][:, None], return_inverse=True); inv = inv.reshape(-1, 3); hk = (un % 2).tolist(); un = un // 2; nu = np.zeros((len(un), 2)); nu[inv] = uv; F2[q[t]] = inv + n0 + len(v); v += un.tolist(); uvs += (nu / [side, hh]).tolist(); had += hk
    M['UV0'] = M['UV'][np.r_[np.arange(n0), v]]; M['had'] = np.r_[np.zeros(n0, bool), np.array(had, bool)]
    for k in ('P', 'N', 'UV', 'C', 'J', 'W', 'CW', 'sheet', 'part', *[k for k in ('ownW', 'rim') if k in M]): M[k] = np.concatenate([M[k], M[k][v]])
    M['UV'][n0:] = uvs; M['sheet'][n0:] = M['patch'] = len(M['sheets']) - 1; M['F'] = F2; log(f'{len(T)} triangles of cloth with no picture to speak of, {1e4 * a[T].sum():.0f} square cm in {len(new)} pieces, given room for one ({int(kept[T].sum())} of them today\'s own picture)')
