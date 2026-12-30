# RONNIE'S HANDS PUT ON HIS BODY: python3 hands_ronnie.py <work folder with build.py's body.pkl> <MakeHuman folder>. Writes body_hands.pkl beside it (body.pkl is left alone: it's the "before").
import sys, os, pickle, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import skin, whole, people, handpose as H, handfit as FT, hands as HD
from geo import *
from scipy.spatial import cKDTree
ROOT = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../../..')
TIPS = dict(l=dict(index=(.888, 1.413), middle=(.900, 1.395), ring=(.8866, 1.379), little=(.861, 1.3625), thumb=(.790, 1.487)), r=dict(index=(.8865, 1.4225), middle=(.9, 1.401), ring=(.885, 1.382), little=(.858, 1.3665), thumb=(.787, 1.487)))      # (read off his scan: across and up)
THICK = .55      # (how much of the scan's extra finger thickness is kept: its fingers are melted together, so they read wider than they are)
def scanned(rest, q):
    k = (rest['P'][rest['F']][:, :, 0] * q > .655).all(1); return take(rest, k)
def tips_of(P, g):
    o = {}
    for d, (x, y) in g.items(): dr = unit(V3(x - .70 - (.03 if d == 'thumb' else 0), y - 1.40, 0)); r = np.hypot(P[:, 0] - x, P[:, 1] - y); n = np.where(r < .010)[0]; n = n if len(n) else [np.argmin(r)]; o[d] = P[n[np.argmax(P[n] @ dr)]]
    return o
def prepare(X, MHF, log=print):
    C = people.RONNIE; C['upper'] = C['elbow'][0] - C['shoulder'][0]; C['fore'] = float(np.linalg.norm(C['wrist'] - C['elbow'])); src = whole.sources(C, ROOT, X, MHF); T = H.template(src[2]); B = H.rests(T, HD.nail_dirs(T)); T = HD.bare_nails(T, B); W = H.weigh(T, B); K_ = HD.marks(T, B, W); hs = {}
    for sd, q in (('l', 1), ('r', -1)):
        s = scanned(src[1], q); P1 = s['P'] * [q, 1, 1]; f = s['F'] if q > 0 else s['F'][:, ::-1]; h = FT.fit(T, B, W, (P1, f), (V3(.694, 1.398, -.085), C['hand']['along'], C['hand']['palm']), tips_of(P1, TIPS[sd]), log); h.update(side=q, F=T['F'], fin=np.maximum(T['fin'].sum(1), H.sstep((T['thumb'] - .7) / .3))); h['colour'] = HD.own_colour(h, s, src[3], C['tone']); hs[sd] = h
    z = HD.whose([hs['l']['sizes'], hs['r']['sizes']]); scan_sizes = dict(z); z['finger_thick'] = 1 + (z['finger_thick'] - 1) * THICK; z['thumb_thick'] = 1 + (z['thumb_thick'] - 1) * THICK
    for sd in 'lr': h = hs[sd]; h['J'], h['G'] = FT.shaped(T, B, z); h['P'], h['drawn'] = FT.own_shape(T, B, W, h)
    return C, src, T, B, W, K_, hs, z, scan_sizes
def put_both(w, C, src, T, B, W, K_, hs, log=print):
    m, Q = w['m'], w['Q']; BN = whole.BN; info = {}; low = w['m0']; tr = lambda M, p: (M @ np.r_[p, 1])[:3] - [0, low, 0]
    for sd, q in (('l', 1), ('r', -1)):
        f, el, a = whole.forearm(C, q); h = hs[sd]; e = V3(q, 1, 1); wr = tr(w['T']['hand_' + sd], f(h['o'] * e)[0]); ty = w['T']['hand_' + sd][:3, :3] @ f((h['R'][:, 1] * e)[None], True)[0]; elb = tr(w['T']['forearm_' + sd], w['J']['forearm_' + sd]); m, Q, i = HD.put(m, Q, BN, sd, elb, wr, ty, h, T, B, W, K_, HD.RELAXED['left' if sd == 'l' else 'right'], src[3], HD.painted_skin(h['colour'], K_)); i.update(elbow=elb, wrist=wr); info[sd] = i; log(sd, 'forearm turned %.0f degrees, join moved %.1f mm, girth there %.1f cm (the hand had %.1f), forearm eased by up to %.1f mm' % (i['turned'], 1000 * i['join_moved'], 100 * i['girth'][0], 100 * i['girth'][1], 1000 * i['eased']))
    F = m['F']; log('triangles', len(F), 'open edges', int((skin.edge_count(F)[1] == 1).sum())); return dict(w, m=dict(m, P=Q), Q=Q, hands=info)
def unfolded(m, Q, most=26., n=60):
    """small folds in the scan's own forearm skin drawn out flat: only where two faces meet at more than `most` degrees, and just round it"""
    F = m['F']; arm = np.isin(np.arange(len(Q)), np.unique(F[np.isin(m['tag'], ['arm'])])); hv = np.unique(F[m['tag'] == 'hand']); arm[hv[cKDTree(Q[arm]).query(Q[hv])[0] < .02]] = True; L = lap(len(Q), F)
    for _ in range(3):
        c = np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]]); c /= np.linalg.norm(c, axis=1)[:, None] + 1e-15; E = np.sort(np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1); f = np.tile(np.arange(len(F)), 3); o = np.lexsort(E.T); E, f = E[o], f[o]; k = np.where((E[1:] == E[:-1]).all(1))[0]; a = np.degrees(np.arccos(np.clip((c[f[k]] * c[f[k + 1]]).sum(1), -1, 1))); bad = np.unique(E[k[a > most]]); bad = bad[arm[bad]]
        if not len(bad): break
        w = np.zeros(len(Q)); w[bad] = 1; d = cKDTree(Q[bad]).query(Q)[0]; w = arm * smooth(1 - (d - .003) / .009)
        for _ in range(n): Q = Q + (.5 * w)[:, None] * (L @ Q)
    return Q
def tidy(w, C, pic):
    """while he's open: his own skin's colour led into the new skin's at the knees and elbows (a line showed), and the trunks' top edge laid flat on his waist (its corner stood out)"""
    m, Q = w['m'], w['Q'].copy(); F = m['F']; L = lap(len(Q), F); isn = np.isin(m['tag'], ['body', 'join']); new = np.isin(np.arange(len(Q)), np.unique(F[isn]))
    def side(k, n):      # (the colour of one side of the line only)
        x = colours(dict(m, F=F[k], uv=m['uv'][k], col=m['col'][k]), pic); Lk = lap(len(Q), F[k])
        for _ in range(n): x = x + .5 * (Lk @ x)
        return x
    bn = side(isn, 10)
    for tag, reach in (('leg', .075), ('arm', .09)):
        own = np.isin(np.arange(len(Q)), np.unique(F[m['tag'] == tag])); b = side(m['tag'] == tag, 10); edge = np.where(own & new)[0]; ring = np.where(new)[0]
        for q in (1, -1):
            e = edge[Q[edge, 0] * q > 0]; r = ring[Q[ring, 0] * q > 0]; r = r[cKDTree(Q[e]).query(Q[r])[0] < .014]; o = np.where(own & (Q[:, 0] * q > 0))[0]; d = cKDTree(Q[e]).query(Q[o])[0]; o, d = o[d < reach], d[d < reach]; x = cKDTree(Q[r]).query(Q[o], k=16)[1]; g = (bn[r][x].mean(1) / np.maximum(b[o], .02)) ** (smooth(1 - d / reach) * .97)[:, None]; G = np.ones((len(Q), 3)); G[o] = np.clip(g, .5, 2); h = (m['tag'] == tag) & (Q[F][:, :, 0].mean(1) * q > 0); m['col'][h] *= G[F[h]]
    el = np.zeros(len(Q))
    for sd in 'lr': el = np.maximum(el, np.exp(-((np.linalg.norm(Q - w['hands'][sd]['elbow'], axis=1) / .062) ** 4)))
    for _ in range(14): Q += (.5 * el)[:, None] * (L @ Q); Q -= (.51 * el)[:, None] * (L @ Q)
    Q = unfolded(m, Q)
    t = np.where(np.isin(np.arange(len(Q)), np.unique(F[np.isin(m['tag'], ['trunks', 'hem'])])))[0]; top = C['hip'][1] + C['trunks'][0] - .012 * smooth(Q[t, 2] / .10) - w['m0']; dn = top - Q[t, 1]; k = np.isin(m['tag'], ['body', 'join']); N = skin.normals(Q, F[k | (m['tag'] == 'trunks')]); skinv = np.unique(F[m['tag'] == 'body']); up = skinv[(Q[skinv, 1] > top.min() - .004) & (Q[skinv, 1] < top.max() + .02) & (np.abs(Q[skinv, 0]) < .2)]; pull = .0016 * smooth(1 - dn / .016) * (dn > -.004); tt = np.setdiff1d(t, skinv); u = np.isin(t, tt); Q[t[u]] -= N[t[u]] * pull[u][:, None]; w['Q'] = Q; return w
if __name__ == '__main__':
    X, MHF = sys.argv[1:3]; w = pickle.load(open(X + '/body.pkl', 'rb')); C, *r = prepare(X, MHF); z, sz = r[-2:]; print('his size against the ordinary hand:', {k: round(v, 3) for k, v in z.items()}, '| the scan says', {k: round(v, 3) for k, v in sz.items() if 'thick' in k}); src, T, B, W, K_, hs = r[:-2]; o = tidy(put_both(w, C, src, T, B, W, K_, hs), C, src[3]); src[3].im.save(X + '/pic.png'); src[3].nm.save(X + '/nm.png')
    pickle.dump(o, open(X + '/body_hands.pkl', 'wb')); pickle.dump(dict(T=T, B=B, W=W, K_=K_, hs={k: {n: v for n, v in h.items() if n != 'scan'} for k, h in hs.items()}, sizes=z, scan_sizes=sz), open(X + '/hands.pkl', 'wb'))
