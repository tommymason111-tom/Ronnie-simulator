# A BASE BODY, GAME-READY: python3 tools/rig/plain/base.py <who> <full base .glb> <work folder outside the repo> <out .glb> [triangles=52000]
# From the full-quality base (tools/rig/body/person.py with PLAIN=1) to the game's own skeleton and format, as tools/rig/newbody/make.py writes a dressed one: the very same steps, less everything to do with clothes.
# What's added: every triangle is in one of REGIONS, sorted by it: extras.rig.regions = {name: [first index, how many]}, so an outfit says which to leave out (wear.py).
import sys, os, json, subprocess, time, pickle, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); NB = HERE + '/../newbody'; sys.path.insert(0, NB); sys.path.insert(1, HERE)
import load, thin, sheet, bones as BN, rig_character as RC, make as MK
from load import unit, DIG, ROOT, Glb
SQ = ROOT + '/assets/squad/'; now = time.time(); log = lambda *a: print(f'{time.time() - now:5.0f} s ', *a, flush=True)
REGIONS = ('head', 'neck', 'chest', 'back', 'belly', 'hips', *(f'{k}_{s}' for k in ('shoulder', 'upperarm', 'forearm', 'hand', 'thigh', 'shin', 'foot') for s in 'lr'))
def standin(src, X):
    """the finished model's stand-in (joints, each bone's turn, the hands' shapes), as newbody/make.py, with no clothes to see to"""
    if os.path.exists(X + '/body.json') and os.path.getmtime(X + '/body.json') > os.path.getmtime(src): return
    subprocess.run([sys.executable, 'body.py', os.path.abspath(src), os.path.abspath(X)], cwd=ROOT + '/tools/studio/emotes', check=True, capture_output=True, text=True)
def regions(c, n, CW, order, J):
    """which part of the body each triangle is: c its middle, n its facing (as they stand), CW its shares of the driving bones, J the joints standing. Arms and legs by where along the bone they are, the trunk by height and facing"""
    own = lambda *k: CW[:, [i for i, b in enumerate(order) if b.startswith(k)]].sum(1); out = np.full(len(c), REGIONS.index('chest')); hip, neck = J['thigh_l'][1], J['neck']; sh = J['upperarm_l'][1]; waist = hip + .36 * (sh - hip); ri = REGIONS.index
    out[n[:, 2] < 0] = ri('back'); out[(c[:, 1] < waist) & (n[:, 2] >= 0)] = ri('belly'); out[c[:, 1] < hip + .06] = ri('hips')
    for s, x in (('l', 1), ('r', -1)):
        side = c[:, 0] * x > 0; A, E, W = (np.array(J[k + s]) for k in ('upperarm_', 'forearm_', 'hand_')); d = unit(E - A); t = ((c - A) @ d) / np.linalg.norm(E - A); f = ((c - E) @ unit(W - E)) / np.linalg.norm(W - E); a = own('upperarm', 'forearm', 'hand', 'fingers', 'middle'); arm = side & (a > .5)
        out[side & (own('clavicle_' + s, 'upperarm') > .35) & (c[:, 1] > sh - .09)] = ri('shoulder_' + s); out[arm & (t < .22)] = ri('shoulder_' + s); out[arm & (t >= .22)] = ri('upperarm_' + s); out[arm & (f > 0) & (t > .8)] = ri('forearm_' + s); out[side & (own('hand', 'fingers', 'middle') > .5)] = ri('hand_' + s)
        k, an = J['shin_' + s][1], J['foot_' + s][1]; leg = side & (c[:, 1] < hip - .055 + .25 * np.clip(np.abs(c[:, 0]) - .05, 0, .12)) & (a < .3); out[leg] = ri('thigh_' + s); out[leg & (c[:, 1] < k)] = ri('shin_' + s); out[leg & (c[:, 1] < an + .012)] = ri('foot_' + s)
    up = (c - np.array(neck)) @ unit(np.array([0, 1., .35])); nk = own('neck', 'head'); out[(nk > .5) & (up > -.02)] = ri('neck'); out[own('head') > .5] = ri('head'); return out
def poses(J, names):
    """the driving bones' moves from arms out, in the ways an arm goes: up, half up, forward, down, back a little"""
    from scipy.spatial.transform import Rotation as Q
    out = []
    for dn, fw in ((90, 0), (45, 0), (0, -90), (-80, 0), (-60, 35), (60, -60)):
        M4 = np.tile(np.eye(4), (len(names), 1, 1))
        for s, x in (('l', 1), ('r', -1)):
            sh = np.array(J['shoulder']) * [x, 1, 1]; R = (Q.from_euler('z', dn * x, degrees=True) * Q.from_euler('y', fw * x, degrees=True)).as_matrix()
            for b in ('upperarm_', 'forearm_', 'hand_', 'upperarm_twist_', 'forearm_twist_'): m = M4[names.index(b + s)]; m[:3, :3] = R; m[:3, 3] = sh - R @ sh
        out.append(M4)
    return out
def shares(bones, C, CW, J, P, F, SJ, SW, log, far=.34):
    """each point of a bare shoulder's shares of the patches round it, worked out so that it goes where its own smooth shares of chest and arm would take it, in every pose (by nearness alone two points side by side went different ways: nicks all along the outline with the arms up)"""
    from scipy.spatial import cKDTree
    nd = next(i for i, b in enumerate(bones) if b.get('c')); names = [b['name'] for b in bones[:nd]]; use = np.unique(F); u, ix, wv = np.unique(np.round(P[use] * 1e5).astype(int), axis=0, return_index=True, return_inverse=True); wv = wv.ravel(); first = use[ix]; W = P[first]; cw = CW[first]; sh = np.array(J['shoulder'])
    q = np.flatnonzero((np.minimum(np.linalg.norm(W - sh, axis=1), np.linalg.norm(W - sh * [-1, 1, 1], axis=1)) < far) & (cw[:, names.index('head')] < .02)); 
    if not len(q): return SJ, SW
    pj = np.array([i for i in range(nd, nd + len(C)) if bones[i].get('kind') not in ('finger', 'face') and not bones[i]['name'].startswith(('skull', 'ear'))]); hd = np.array([bones[i]['head'] for i in pj]); K = 10
    f = np.zeros(len(P), int); f[use] = wv; nb = np.zeros((len(W), 3)); c = P[F]; n = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]); [np.add.at(nb, f[F[:, a]], n) for a in range(3)]; nb = unit(nb); hn = nb[cKDTree(W).query(hd)[1]]
    dd = np.linalg.norm(W[q][:, None] - hd[None], axis=2) + .05 * np.clip(.3 - nb[q] @ hn.T, 0, 1) + .03 * np.abs(cw[q][:, None] - C[pj - nd][None]).sum(2); o = np.argsort(dd, 1)[:, :K]; d = np.take_along_axis(dd, o, 1); w0 = np.clip(1 - d / (d[:, 4:5] * 1.25), 0, 1) ** 2; w0 /= w0.sum(1, keepdims=True); h = np.c_[W[q], np.ones(len(q))]; A, T = [], []
    for M4 in poses(J, names):
        D = np.array([BN.dq(m) for m in M4]); B = BN.blend(C[pj - nd], D); A.append(np.einsum('vkij,vj->vki', B[o], h)[:, :, :3]); T.append(np.einsum('vij,vj->vi', BN.blend(cw[q], D), h)[:, :3])
    A, T = np.concatenate(A, 2), np.concatenate(T, 1); off = lambda w, A: np.linalg.norm((np.einsum('vk,vkc->vc', w, A) - T).reshape(len(q), -1, 3), axis=2).max(1)
    def fit(A, w0, keep=2e-5, turns=400):
        H = np.einsum('vkc,vjc->vkj', A - T[:, None], A - T[:, None]); k = A.shape[1]; H = H + keep * np.eye(k); st = 1 / np.maximum(np.trace(H, axis1=1, axis2=2), 1e-9); w = w0.copy(); y, t = w.copy(), 1.
        for _ in range(turns):
            g = np.einsum('vkj,vj->vk', H, y) - keep * w0; z = y - st[:, None] * g; r = -np.sort(-z, 1); c = np.cumsum(r, 1) - 1; ok = r - c / np.arange(1, k + 1) > 0; m = k - 1 - np.argmax(ok[:, ::-1], 1); z = np.maximum(z - (c[np.arange(len(z)), m] / (m + 1))[:, None], 0); t1 = (1 + np.sqrt(1 + 4 * t * t)) / 2; y = z + (t - 1) / t1 * (z - w); w, t = z, t1
        return w
    w = fit(A, w0); b4 = np.argsort(-w, 1)[:, :4]; A4 = np.take_along_axis(A, b4[:, :, None], 1); w4 = np.take_along_axis(w, b4, 1); w4 /= w4.sum(1, keepdims=True); w4 = fit(A4, w4); ease = np.clip((far - np.minimum(np.linalg.norm(W[q] - sh, axis=1), np.linalg.norm(W[q] - sh * [-1, 1, 1], axis=1))) / .06, 0, 1)
    j0, v0 = SJ[first[q]], SW[first[q]]; X = np.zeros((len(q), len(bones))); r = np.arange(len(q))[:, None]; np.add.at(X, (r, j0), v0 * (1 - ease)[:, None]); np.add.at(X, (r, pj[np.take_along_axis(o, b4, 1)]), w4 * ease[:, None]); i = np.argsort(-X, 1)[:, :4]; v = np.take_along_axis(X, i, 1); v /= v.sum(1, keepdims=True)
    a, b = off(w0, A), off(w4, A4); log(f'bare shoulders: {len(q)} points, off their smooth way by {1000 * np.percentile(a, 98):.1f} mm by nearness, {1000 * np.percentile(b, 98):.1f} now'); at = np.full(len(W), -1); at[q] = np.arange(len(q)); m = at[wv]; k = m >= 0; SJ, SW = SJ.copy(), SW.copy(); SJ[use[k]], SW[use[k]] = i[m[k]], v[m[k]]; return SJ, SW
def slim(T, sh, x, big, edge, say=None):
    """the arm straight up: nothing of the shoulder further out than a line from the side of the ribs to the outside of the arm (the owner, 2027-01-02, with photographs: "shoulders are massive when arms go up". The skin of an armpit swings out in an arc with the arm, and stood 5 to 8 cm outside both)"""
    a = T[:, 0] * x; y = T[:, 1] - sh[1]; lo, hi = -.24 * big, .17 * big;      # (big: how thick their arm is, by Ronnie's)
    ys = np.arange(lo - .03, hi + .13, .01); on = (np.hypot(T[:, 2] - sh[2], 0) < .2) & (a > 0)
    e = np.array([a[on & (abs(y - v) < .012)].max(initial=0) for v in ys]); e = np.convolve(np.pad(e, 1, 'edge'), [.25, .5, .25], 'valid'); e0, e1 = np.interp([lo, hi], ys, e); e1 = min(e1, edge);      # (edge: the arm's own outside. A big man's swung skin reaches so far up that it was taken for the arm, and stood up like a wing)
    t = np.clip((ys - lo) / (hi - lo), 0, 1); lim = e0 + (e1 - e0) * t - .010 * np.sin(np.pi * t);      # (a little inside the line: cloth stands further off than skin and swings further out)
    c0, c1 = .5 * e0, e1 - .055; xc = c0 + (c1 - c0) * t
    k = np.minimum(1, (lim - xc) / np.maximum(e - xc, .01)); k[ys < lo] = 1; k = k + (1 - k) * np.clip((ys - hi - .06) / .06, 0, 1); m = np.interp(y, ys, k); c = np.interp(y, ys, xc); out = T.copy(); out[:, 0] = np.where((a > c) & on, c + (a - c) * m, a) * x
    if say: say(f'   arm up: stood out {1000 * (e - lim)[(ys > lo) & (ys < hi)].max():.0f} mm past the line from ribs ({100 * e0:.1f} cm) to arm ({100 * e1:.1f})')
    return out
def flat(T, sh, x, say=None):
    """the arm straight forward: the back of the shoulder no further back than the shoulder blade beside it"""
    a = T[:, 0] * x; y = T[:, 1]; ys = np.arange(sh[1] - .26, sh[1] + .12, .01); b = np.array([T[(a > .06) & (a < .13) & (abs(y - v) < .014), 2].min(initial=sh[2]) for v in ys]); b = np.convolve(np.pad(b, 2, 'edge'), np.ones(5) / 5, 'valid'); ss = lambda v: (lambda t: t * t * (3 - 2 * t))(np.clip(v, 0, 1))
    zb = np.interp(y, ys, b) + .045 * ss((a - .11) / .14); over = np.maximum(zb - T[:, 2], 0) * ss((a - .11) / .05) * ss((y - ys[0]) / .06) * (y < ys[-1]); out = T.copy(); out[:, 2] += .85 * over
    if say: say(f'   arm forward: stood out {1000 * over.max():.0f} mm behind the shoulder blade')
    return out
def raised(bones, C, J, P, F, SJ, SW, log, turns=12, keep=.002):
    """bare shoulders with the arm straight up: the skin there folded on itself in nicks, each patch going its own way (sleeves hide it on the dressed ones). The shape the patches make is smoothed, and how far each of them has to be moved as the arm goes up (js/rig.js, p.up) is solved
    from that, all together. In place; arms down or out to the side nothing changes"""
    from scipy.spatial.transform import Rotation as Q; from scipy.sparse import coo_matrix, vstack, identity; from scipy.sparse.linalg import lsqr
    nd = next(i for i, b in enumerate(bones) if b.get('c')); names = [b['name'] for b in bones[:nd]]; ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
    use = np.unique(F); u, wv = np.unique(np.round(P[use] * 1e5).astype(int), axis=0, return_inverse=True); wv = wv.ravel(); win = np.full(len(P), -1); win[use] = wv; first = np.zeros(len(u), int); first[wv] = use; f = win[F]; e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); e = np.r_[e, e[:, ::-1]]; n = len(u)
    G = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)).tocsr(); G.data[:] = 1; dg = np.maximum(np.asarray(G.sum(1)).ravel(), 1); W0 = P[first]; sj, sw = SJ[first], SW[first]
    for s, x, way in (('l', 1, 'up'), ('r', -1, 'up'), ('l', 1, 'in'), ('r', -1, 'in')):
        sh = np.array(J['shoulder']) * [x, 1, 1]; R = (Q.from_euler('z', 90 * x, degrees=True) if way == 'up' else Q.from_euler('y', -90 * x, degrees=True)).as_matrix(); M4 = np.tile(np.eye(4), (nd, 1, 1))
        for b in ('upperarm_', 'forearm_', 'hand_', 'upperarm_twist_', 'forearm_twist_'): m = M4[names.index(b + s)]; m[:3, :3] = R; m[:3, 3] = sh - R @ sh
        A = np.tile(np.eye(4), (len(bones), 1, 1)); A[:nd] = M4; A[nd:nd + len(C)] = BN.blend(C, np.array([BN.dq(m) for m in M4]))
        for i in range(nd + len(C), len(bones)): A[i] = M4[names.index(bones[i]['parent'])]
        if way == 'in':      # (what bones.py has them do already)
            for j, b in enumerate(bones):
                if (b.get('p') or {}).get('in', [0])[0] == s: A[j][:3, 3] += A[j][:3, :3] @ np.array(b['p']['in'][1:])
        X = np.einsum('vk,vkij,vj->vi', sw, A[sj], np.c_[W0, np.ones(n)])[:, :3]; r = np.linalg.norm(W0 - sh, axis=1); ring = W0[abs((W0 - sh)[:, 0] * x - .10) < .012]; big = float(np.clip(np.ptp(ring[:, 1]) / .150, 1, 1.5)); far = W0[abs((W0 - sh)[:, 0] * x - .17 * big) < .012]; edge = abs(sh[0]) + sh[1] - float(np.percentile(far[:, 1], 2)) + .004; near = ss(.24 * big, .13 * big, r); T = slim(X, sh, x, big, edge, log) if way == 'up' else flat(X, sh, x, log)
        for it in range(turns if way == 'up' else 4): T += (.6 * near)[:, None] * ((G @ T) / dg[:, None] - T)
        T = slim(T, sh, x, big, edge) if way == 'up' else flat(T, sh, x)
        q = np.flatnonzero(r < .36 * big); js = np.unique(sj[q]); js = js[(js >= nd) & (js < nd + len(C))]; js = np.array([j for j in js if bones[j].get('kind') != 'finger' and np.linalg.norm(np.array(bones[j]['head']) - sh) < .34 * big]); at = np.full(len(bones), -1); at[js] = np.arange(len(js)); jj = at[sj[q]]; ok = jj >= 0
        S = coo_matrix((sw[q][ok], (np.repeat(np.arange(len(q)), 4).reshape(-1, 4)[ok], jj[ok])), shape=(len(q), len(js))).tocsr(); hj = np.array([bones[j]['head'] for j in js]); dj = np.linalg.norm(hj[:, None] - hj[None], axis=2); nj = np.argsort(dj, 1)[:, 1:7]; E = identity(len(js)) - coo_matrix((np.full(nj.size, 1 / 6), (np.repeat(np.arange(len(js)), 6), nj.ravel())), shape=(len(js),) * 2)      # (and each moves much as those round it do: one on its own stood up like a wing)
        L = vstack([S, identity(len(js)) * np.sqrt(keep * len(q) / len(js)), E * np.sqrt(.03 * len(q) / len(js))]); D = np.stack([lsqr(L, np.r_[(T - X)[q][:, a], np.zeros(2 * len(js))])[0] for a in range(3)], 1)
        for j, d in zip(js, D):
            if np.linalg.norm(d) > 4e-4: b = bones[j]; was = (b.get('p') or {}).get(way); was = np.array(was[1:]) if was and was[0] == s and way == 'in' else 0; b['p'] = dict(b.get('p') or {}, **{way: [s, *(round(float(a), 4) for a in A[j][:3, :3].T @ d + was)]})
        res = np.linalg.norm((S @ D - (T - X)[q]), axis=1); log(f'arm {s} {way} (arm {big:.2f} of Ronnie\'s): {len(js)} patches moved by {1000 * np.linalg.norm(D, axis=1).max():.0f} mm at most; off the smooth shape {1000 * np.percentile(np.linalg.norm((T - X)[q], axis=1), 98):.1f} mm before, {1000 * np.percentile(res, 98):.1f} after')
def tone(who, im, F, V, M, lock):
    """one skin from face to feet, and the finished body's own: what the plain body's forearms and hands have to be multiplied by to be the ones in the game"""
    import mend
    b = mend.Body(who); dr = b.rig['bones']; lin, srgb = sheet.lin, sheet.srgb
    def mid(im, uv, k): h, w = im.shape[:2]; c = im[(uv[k, 1] * h).astype(int).clip(0, h - 1), (uv[k, 0] * w).astype(int).clip(0, w - 1)] / 255.; return np.median(lin(c), 0)
    ends = [i for i, x in enumerate(dr) if x['name'].startswith(('hand_', 'fingers_', 'middle_', 'thumb', 'index', 'ring', 'little'))]; hw = (np.isin(b.J, ends) * b.W).sum(1); k0 = np.flatnonzero((hw > .95)[b.F].all(1)); was = mid(b.im, b.U[b.F].mean(1), k0)
    k = (M['CW'][F][:, :, [M['order'].index('hand_l'), M['order'].index('hand_r')]].sum(2).min(1) > .95); a = np.asarray(im); mine = mid(a, V.mean(1) / [a.shape[1], a.shape[0]], np.flatnonzero(k)); return was / np.maximum(mine, 1e-3), was, mine
def main(who, src, X, out, want=52000):
    from PIL import Image
    os.makedirs(X, exist_ok=True); standin(src, X); M = load.dressed(X); M['parts'] = ['body'] * len(M['parts']); B = M['B']; log('stand-in'); H = {k: np.array(v) for k, v in B['J'].items()}; T = {k: np.vstack([np.array(v).reshape(3, 4), [0, 0, 0, 1]]) for k, v in B['turn'].items()}
    old = Glb(SQ + who + '_rig.glb'); R0, R1 = MK.rig_in(old), MK.rig_in(Glb(X + '/game.glb')); same, shift = MK.head_same(M, old); log(f"{len(M['F'])} triangles; the head is today's, {int(same.sum())} points of it, put {(shift * 1000).round(1).tolist()} mm over"); assert same.sum() > 2000
    if int(same[M['F']].all(1).sum()) > 30000: import mend; want = max(want, 1000 * (len(mend.Body(who).F) // 1000)); log(f'hair: {want} triangles, as many as the finished one has')      # (Aidan's curls are 36,000 of them, and the head's never thinned: at 52,000 his feet had no toes left)
    thin.necks(M, H, old, shift, False, log); made = X + '/drawn.pkl'; key = [want, os.path.getmtime(X + '/body.json'), *(os.path.getmtime(f'{NB}/{f}') for f in ('thin.py', 'thin.mjs', 'sheet.py'))]; D = pickle.load(open(made, 'rb')) if os.path.exists(made) else {}
    if D.get('key') != key:
        F = thin.thin(M, want, X, H, log); none, none0 = np.zeros(len(F), bool), np.zeros(len(M['F']), bool); lock = (M['UV'][F][:, :, 1].max(1) < .5) & same[F].any(1); hd = M['CW'][F][:, :, [M['order'].index('hand_l'), M['order'].index('hand_r')]].sum(2).mean(1); dots = np.full(len(F), 800.); dots[hd > .5] = 1000
        mt = old.g['materials'][0]; im = lambda t: load.image(old, old.g['textures'][t['index']]['source']); today = im(mt['pbrMetallicRoughness']['baseColorTexture']), im(mt['normalTexture']); size = (2048, 2048); V = sheet.layout(M, F, none, lock, dots, size, log=log, head=today[0].size)[0]; pics = sheet.bake(M, F, M['F'], none0, none, V, lock, today, size, None); log(f'drawn: {100 * pics[2]:.0f}% of the picture used'); D = dict(key=key, F=F, V=V, pics=pics[:2], lock=lock); pickle.dump(D, open(made, 'wb'))
    F, V, lock = D['F'], D['V'], D['lock']; im, nm = D['pics']; gain, was, mine = tone(who, im, F, V, M, lock); log(f'skin: the hands in the game {was.round(3).tolist()}, here {mine.round(3).tolist()}: times {gain.round(2).tolist()}')
    nk = sheet.lin(np.asarray(im)[(V[lock][:, :, 1].mean(1)).astype(int).clip(0, im.size[1] - 1), (V[lock][:, :, 0].mean(1)).astype(int).clip(0, im.size[0] - 1)] / 255.); ny = M['P'][F[lock]].mean(1); k = (ny[:, 1] > H['neck'][1] + .02) & (ny[:, 1] < H['neck'][1] + .075) & (nk[:, 0] > 1.25 * nk[:, 2]) & (nk[:, 0] > .12); nk = np.median(nk[k], 0) if k.sum() > 30 else was; lum = np.array([.21, .72, .07]); mid = was * np.clip(((nk / (nk @ lum)) / (was / (was @ lum))) ** .2, .85, 1.12); mid *= (was @ lum) / (mid @ lum);      # (its colour, not how dark: a neck's in its chin's shade)
    log(f'neck {nk.round(3).tolist()}; his trunk and legs between it and his hands: {mid.round(3).tolist()}')
    # (that, all over but the head, which is today's dot for dot; run in over the neck; the cloth of the trunks or vest left alone)
    import raster; I = raster.ids(V, *im.size); y, x = np.nonzero(I >= 0); t = I[y, x]; a, b = raster.bary(V[t], x[:, None] + .5, y[:, None] + .5); p = (M['P'][F[t]] * np.c_[1 - a - b, a, b][..., None]).sum(1); A = np.asarray(im).copy(); c = sheet.lin(A[y, x] / 255.); skin_ = (c[:, 0] > 1.25 * c[:, 2]) & (c[:, 0] > .05); g = np.clip((H['neck'][1] + .05 - p[:, 1]) / .11, 0, 1); g = (g * g * (3 - 2 * g) * skin_ * ~lock[t])[:, None]; up, el, wr = (np.array(H[k + '_l']) for k in ('upperarm', 'forearm', 'hand')); q = np.abs(p) * [1, 0, 0] + p * [0, 1, 1]; ax = (wr - up) / np.linalg.norm(wr - up); fa = np.clip(((q - up) @ ax - .06) / .22, 0, 1) * (M['CW'][F[t]][:, :, [i for i, b in enumerate(M['order']) if b.startswith(('upperarm', 'forearm', 'hand'))]].sum(2).mean(1)); fa = (fa * fa * (3 - 2 * fa))[:, None]; A[y, x] = (255 * sheet.srgb(np.clip(c * (1 + g * (gain * (1 + (1 - fa) * (mid / was - 1)) - 1)), 0, 1)) + .5).astype(np.uint8)
    from scipy.ndimage import distance_transform_edt; q = distance_transform_edt(I < 0, return_distances=False, return_indices=True); A = A[q[0], q[1]]; pics = Image.fromarray(A), nm; V = V / im.size
    BN.shoulders(M, F, T, log); P1, N1 = BN.spread(M, T); J, moved = MK.joints(R1['joints'], R0['joints']); log("joints: today's but for the arms" + (': NOT TODAY\'S NOW, ' + ', '.join(moved) if moved else '')); drv = [dict(name=b['name'], head=b['head'], tail=b['tail'], parent=b['parent']) for b in RC.bones_for(J)]; BN.firm(M, M['CW'], J)
    hp = {b['name']: b['head'] for b in R1['bones']}; fing = [(n, hp[n], int(n[-3]) - 1, '_j' in n, n[-1]) for d in DIG for s in 'lr' for q in (1, 2, 3) for n in (f'{d}_0{q}_{s}', f'{d}_j{q}_{s}')]; gap = BN.GAP; quiet = lambda *a: None
    while len(BN.rig(M, F, P1, N1, J, drv, R0, shift, fing, quiet, gap)[0]) > len(R0['bones']) and gap < .03: gap += .001
    bones, SJ, SW, C, hand = BN.rig(M, F, P1, N1, J, drv, R0, shift, fing, log, gap); SJ, SW = shares(bones, C, M['CW'], J, P1, F, SJ, SW, log); BN.behind(bones, C, J, log=log); A = BN.shaped(M, SJ, SW, C, T, drv, len(bones)); at = {b['name']: i for i, b in enumerate(bones)}
    for b in bones[len(drv) + len(C):]: A[at[b['name']]] = np.linalg.inv(T['hand_' + b['name'][-1]]) if b['kind'] == 'finger' else np.eye(4)
    for s in 'lr':
        for k in ('fingers_', 'middle_'): A[at[k + s]] = np.linalg.inv(T['hand_' + s])
    L = np.einsum('vk,vkij->vij', SW, A[SJ]); use = np.unique(F); Li = np.tile(np.eye(4), (len(L), 1, 1)); Li[use] = np.linalg.inv(L[use]); P = np.einsum('vij,vj->vi', Li, np.c_[M['P'], np.ones(len(L))])[:, :3]; N = unit(np.einsum('vij,vj->vi', Li[:, :3, :3], M['N']))
    raised(bones, C, J, P, F, SJ, SW, log)
    # ---- the triangles sorted by part of the body, then one list of points as newbody/make.py has it
    c3 = M['P'][F]; fn = unit(np.cross(c3[:, 1] - c3[:, 0], c3[:, 2] - c3[:, 0])); reg = regions(c3.mean(1), fn, M['CW'][F].mean(1), M['order'], H); o = np.argsort(reg, kind='stable'); F, V, reg = F[o], V[o], reg[o]; runs = {n: [int(3 * np.searchsorted(reg, i)), int(3 * (reg == i).sum())] for i, n in enumerate(REGIONS)}
    cor = np.c_[F.ravel(), np.round(V.reshape(-1, 2) * 65535).astype(int)]; u, inv = np.unique(cor, axis=0, return_inverse=True); inv = inv.ravel(); v = u[:, 0]; own = np.isin(v, hand); left = P[v, 0] > 0; q = np.where(own, np.where(left, 1, 2), 0); o = np.argsort(q, kind='stable'); to = np.empty(len(o), int); to[o] = np.arange(len(o)); v, uv, Ft = v[o], u[o, 1:] / 65535, to[inv].reshape(-1, 3); n0, nl = int((q == 0).sum()), int((q == 1).sum()); hands = {}
    for S, s, r in (('L', 'l', [n0, n0 + nl]), ('R', 'r', [n0 + nl, len(v)])):
        f = B['found'][S]; fr = f['frame']; HL = float(max(((P[v[r[0]:r[1]]] - np.array(fr['wrist'])) @ np.array(fr['along'])).max(), np.linalg.norm(np.array(J['tip']) - np.array(J['wrist'])))); f['frame'] = fr = dict(fr, HL=HL); log(f'{S} hand {1000 * HL:.0f} mm, wrist to fingertip'); h = dict(B['hands'][S], HL=HL, half=[at[f'{d}_j{k}_{s}'] for d in DIG for k in (1, 2, 3)], v=r); hands[S] = dict(frame=f['frame'], roles={f'{d}{k}': at[f'{d}_0{k + 1}_{s}'] for d in DIG for k in range(3)}, hand=at['hand_' + s], made=h)
    rig = dict(v=2, who=who, key=who + '_plain', own=1, tone=1, stock=[round(float(a - b), 4) for a, b in zip(R0['joints']['shoulder'], J['shoulder'])], joints=J, drivers=len(drv), soft=BN.SOFT, parts=[], tpart='', bones=bones, hands=hands, regions=runs)
    size, px = MK.write(out, who, P[v], N[v], uv, SJ[v], SW[v], Ft, bones, rig, pics); up = lambda a: [round(float(x), 4) for x in a]; log(f'{out}: {size / 1e6:.2f} MB, {len(Ft)} triangles, {len(v)} points, {len(bones)} bones'); print({k: n[1] // 3 for k, n in runs.items()})
    line = dict(model=os.path.basename(out), bind=dict(sh=up(J['shoulder']), el=up(J['elbow']), ha=up([J['tip'][0], *(J['elbow'][i] + (J['wrist'][i] - J['elbow'][i]) * (J['tip'][0] - J['elbow'][0]) / (J['wrist'][0] - J['elbow'][0]) for i in (1, 2))]), wr=up(J['wrist']), rest=dict(uArmOut=9, uArmFwd=2, elbow=14, palmBack=12)))
    json.dump(line, open(out[:-4] + '.json', 'w')); np.savez_compressed(X + '/stood.npz', P=M['P'][v], N=M['N'][v], F=Ft, reg=reg, J=json.dumps(B['J']), SJ=SJ[v], SW=SW[v], A=A, uv=uv, CW=M['CW'][v]); return line      # (stood.npz: the same points as they stand, for the measuring)
if __name__ == '__main__': print(json.dumps(main(*sys.argv[1:5], *(int(a) for a in sys.argv[5:6]))))
