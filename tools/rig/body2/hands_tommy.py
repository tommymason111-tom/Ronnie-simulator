# TOMMY'S HANDS THE SAME WAY: python3 hands_tommy.py <his body as a .glb> <work folder> <MakeHuman folder>. The model stands with its arms out as it's skinned; they're let down to his sides here,
# and the real hand made to his own hand's size goes on. Writes tommy_hands.pkl, tommy_before.pkl in the work folder. Nothing in the game is touched.
import sys, os, json, pickle, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import skin, whole, people, handpose as H, handfit as FT, hands as HD
from geo import *
from scipy.spatial import cKDTree
def read(path, X):
    """his model as a mesh of geo.py: weights by bone name, his picture and normals saved beside it"""
    g = skin.load_glb(path); j = g['json']; sk = j['skins'][0]; BN = [j['nodes'][i]['name'] for i in sk['joints']]; inv = g['acc'](sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); at = {n: np.linalg.inv(m)[:3, 3] for n, m in zip(BN, inv)}; a = j['meshes'][0]['primitives'][0]['attributes']; w = g['acc'](a['WEIGHTS_0']).astype(float); jo = g['acc'](a['JOINTS_0']).astype(int); P, G, _, ok, ix = skin.weld(g['P'], g['F']); W = np.zeros((len(g['P']), len(BN))); [np.add.at(W, (np.arange(len(W)), jo[:, k]), w[:, k]) for k in range(4)]; W = (W / W.sum(1, keepdims=True))[ix]
    [open(f'{X}/tommy_{i}.img', 'wb').write(b) for i, b in enumerate(g['images'])]; pic = lettered(Pic(X + '/tommy_0.img', X + '/tommy_1.img', g['uv'], g['F'], 8), tiles()); F0 = g['F'][ok]; c = g['acc'](a['COLOR_0'])[:, :3] if 'COLOR_0' in a else np.ones_like(g['P']); m = mesh(P, G[ok], g['uv'][F0] * pic.grow, c[F0].astype(float), W, 'arm'); par = {}
    names = {i: n.get('name') for i, n in enumerate(j['nodes'])}
    for i, n in enumerate(j['nodes']): [par.__setitem__(names[c_], names[i]) for c_ in n.get('children', [])]
    return m, BN, at, par, pic
def stand(m, BN, at, par, out=8., bend=18.):
    """arms by his sides, elbows a little bent: Ronnie's own standing (whole.stand)"""
    Q = {}
    for sd, q in (('l', 1), ('r', -1)):
        F_ = np.diag([q, 1., 1.]); s, e = at['upperarm_' + sd], at['forearm_' + sd]; now = np.degrees(np.arctan2(abs(e[0] - s[0]), s[1] - e[1])); Q['upperarm_' + sd] = Q['upperarm_twist_' + sd] = F_ @ rot([1, 0, 0], 3) @ rot([0, 0, 1], -(now - out)) @ F_; Q['forearm_' + sd] = F_ @ rot(V3(1, 0, 0) @ rot([0, 0, 1], -(now - out)), -bend) @ F_
    M = {}
    def done(n):
        if n not in M: p = par.get(n); up = done(p) if p in at else np.eye(4); M[n] = up @ about(at[n], Q.get(n, np.eye(3)) if not (n.startswith('upperarm') and p and p.startswith('upperarm')) else np.eye(3))
        return M[n]
    [done(n) for n in BN]; return posed(m, BN, M), M
def tips(m, BN, sd, at):
    o = {}; q = 1 if sd == 'l' else -1
    for d in H.DIG: w = sum(m['W'][:, i] for i, n in enumerate(BN) if n in (f'{d}_03_{sd}', f'{d}_j3_{sd}')); v = np.where(w > .6)[0]; x = unit(at[f'{d}_03_{sd}'] - at[f'{d}_02_{sd}']); o[d] = m['P'][v[np.argmax(m['P'][v] @ x)]] * [q, 1, 1]
    return o
if __name__ == '__main__':
    path, X, MHF = sys.argv[1:4]; m, BN, at, par, pic = read(path, X); T = H.template(whole.parent(dict(people.RONNIE, height=1.68), MHF)); B = H.rests(T, HD.nail_dirs(T)); T = HD.bare_nails(T, B); W = H.weigh(T, B); K_ = HD.marks(T, B, W); hs = {}; Q, M = stand(m, BN, at, par); pickle.dump(dict(m=dict(m, W=None), Q=Q), open(X + '/tommy_before.pkl', 'wb'))
    for sd, q in (('l', 1), ('r', -1)):
        wr = at['hand_' + sd] * [q, 1, 1]; al = unit(at['middle_03_' + sd] * [q, 1, 1] - wr); ty = at['thumb_03_' + sd] * [q, 1, 1] - wr; z = np.cross(al, unit(ty - (ty @ al) * al)); P1 = m['P'] * [q, 1, 1]; k = (((P1 - wr) @ al > -.045) & (np.linalg.norm(P1 - wr, axis=1) < .26) & (P1[:, 0] > .3))[m['F']].all(1); s = whole.biggest(take(m, k)); P2 = s['P'] * [q, 1, 1]; f = s['F'] if q > 0 else s['F'][:, ::-1]
        h = FT.fit(T, B, W, (P2, f), (wr, al, z), tips(m, BN, sd, at)); h.update(side=q, F=T['F'], fin=np.maximum(T['fin'].sum(1), H.sstep((T['thumb'] - .7) / .3))); print(sd, {a: round(b, 3) for a, b in h['sizes'].items()}, 'wrist off the bone by mm', np.round(1000 * (h['R'].T @ (h['o'] - wr))), {d: {a: round(float(b)) for a, b in v.items()} for d, v in h['angles'].items()}); h['colour'] = HD.own_colour(h, s, pic, None, .6); hs[sd] = h
    z = HD.whose([hs['l']['sizes'], hs['r']['sizes']])
    z['palm_long'] = max(z['palm_long'], .945 * np.mean([z[d + '_long'] for d in H.FING]))      # (his scan's palm is shorter than fingers his length grow from)
    for sd in 'lr': h = hs[sd]; h['J'], h['G'] = FT.shaped(T, B, z); h['P'], h['drawn'] = FT.own_shape(T, B, W, h)
    print('his size against the ordinary hand of a man his height:', {k: round(v, 3) for k, v in z.items()}); m2, Q2, info = m, Q, {}
    for sd, q in (('l', 1), ('r', -1)):
        h = hs[sd]; e = V3(q, 1, 1); tr = lambda n, p: (M[n] @ np.r_[p, 1])[:3]; wr = tr('hand_' + sd, h['o'] * e); ty = M['hand_' + sd][:3, :3] @ (h['R'][:, 1] * e); el = tr('forearm_' + sd, at['forearm_' + sd]); m2, Q2, i = HD.put(m2, Q2, BN, sd, el, wr, ty, h, T, B, W, K_, HD.RELAXED['left' if q > 0 else 'right'], pic, HD.painted_skin(h['colour'], K_)); i.update(elbow=el, wrist=wr); info[sd] = i; print(sd, 'forearm turned %.0f degrees, join moved %.1f mm, girth %.1f cm (hand %.1f), eased %.1f mm' % (i['turned'], 1000 * i['join_moved'], 100 * i['girth'][0], 100 * i['girth'][1], 1000 * i['eased']))
    os.makedirs(X + '/t', exist_ok=True); print('triangles', len(m2['F']), 'open edges', int((skin.edge_count(m2['F'])[1] == 1).sum())); w = dict(m=m2, Q=Q2, hands=info, BN=BN); w['Q'] = HD.unfolded(m2, Q2, info); w['m'] = dict(m2, P=w['Q']); pic.im.save(X + '/t/pic.png'); pic.nm.save(X + '/t/nm.png'); pickle.dump(w, open(X + '/tommy_hands.pkl', 'wb')); pickle.dump(dict(T=T, B=B, W=W, K_=K_, sizes=z, hs={k: {n: v for n, v in h.items() if n != 'scan'} for k, h in hs.items()}), open(X + '/tommy_fit.pkl', 'wb')); import glb; out = X + '/tommy_hands.glb'; glb.with_hands(out, w, BN, at, {b: par[b] if par.get(b) in at else None for b in BN}, M, X + '/t', 'tommy'); print('model against its points: %.2f mm, %d triangles' % glb.check(out, w['Q']))
