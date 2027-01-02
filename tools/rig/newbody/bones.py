# THE GAME'S SKELETON ON A NEW BODY. Today's layout (tools/rig/detail.py: the 32 bones the game drives, and several hundred small ones that carry the skin: rings along every limb
# and round the trunk, one bone a patch, soft ones on belly, chest and hems, ones that push out at a bent joint), so everything that reads a body reads this one. What's different:
#  - who moves what is the body's own (the shares its film was made with: load.py CW), not worked out afresh from the shape
#  - his head and neck are today's: the same bones in the same places on the same skin, so he blinks, talks and chews as he does now
#  - his hands' skin hangs on the hand and finger bones themselves, three to a finger and one at each knuckle that turns half as far
#  - he's stood arms straight out, as the game wants him, so that when the game brings his arms down he's EXACTLY the shape he was made in (spread)
import numpy as np, math
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra, connected_components
from scipy.spatial import cKDTree
from load import unit, DIG
SOFT = {'belly': [1.6, .25, .03], 'chest': [2.0, .3, .02], 'butt': [1.8, .3, .02], 'hem': [1.4, .25, .015], 'shorts': [2.2, .35, .007], 'sleeve': [2.4, .35, .006]}
REACH, JOIN, UNLIKE, NEARBY, GAP = .2, .022, .10, .022, .009      # (how far along the skin a bone reaches; pieces this close are one skin; what one whole bone's difference counts as; how much of the skin round it a bone goes by; no two bones closer. metres)
def dq(M):
    """a move as a dual quaternion, and back"""
    R, t = M[:3, :3], M[:3, 3]; K = np.array([[R[0, 0] - R[1, 1] - R[2, 2], 0, 0, 0], [R[0, 1] + R[1, 0], R[1, 1] - R[0, 0] - R[2, 2], 0, 0], [R[0, 2] + R[2, 0], R[1, 2] + R[2, 1], R[2, 2] - R[0, 0] - R[1, 1], 0], [R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1], R.trace()]]) / 3
    w, v = np.linalg.eigh(K); x, y, z, s = q = v[:, -1] * np.sign(v[3, -1] or 1); return np.r_[q, .5 * np.array([t[0] * s + t[1] * z - t[2] * y, -t[0] * z + t[1] * s + t[2] * x, t[0] * y - t[1] * x + t[2] * s, -(t[0] * x + t[1] * y + t[2] * z)])]
def undq(Q):
    Q = Q / np.linalg.norm(Q[:, :4], axis=1, keepdims=True); x, y, z, w, a, b, c, d = Q.T; M = np.zeros((len(Q), 4, 4)); M[:, 3, 3] = 1
    M[:, 0, 0] = 1 - 2 * (y * y + z * z); M[:, 0, 1] = 2 * (x * y - w * z); M[:, 0, 2] = 2 * (x * z + w * y); M[:, 1, 0] = 2 * (x * y + w * z); M[:, 1, 1] = 1 - 2 * (x * x + z * z); M[:, 1, 2] = 2 * (y * z - w * x); M[:, 2, 0] = 2 * (x * z - w * y); M[:, 2, 1] = 2 * (y * z + w * x); M[:, 2, 2] = 1 - 2 * (x * x + y * y)
    M[:, 0, 3] = 2 * (-d * x + a * w - b * z + c * y); M[:, 1, 3] = 2 * (-d * y + a * z + b * w - c * x); M[:, 2, 3] = 2 * (-d * z - a * y + b * x + c * w); return M
def blend(c, D):
    """moves blended as the game blends them (js/rig.js syncSkin): c: bones x drivers, D: each driver's dual quaternion"""
    k = c.argmax(1); s = np.sign((D[k][:, None, :4] * D[None, :, :4]).sum(2)); s[s == 0] = 1; return undq((c * s) @ D)
def shoulders(M, F, T, log=print):
    """how a shoulder's skin is handed from the chest to the arm, as today's bodies have it (js/rig.js, tools/rig/rig_character.py): evenly, from 9 cm inside the joint to 14 cm down the arm, measured with the arm straight
    out. The finished bodies' own shares were made for a film with the arms low: the collar went with the arm, and the underarm let go of the chest all at once, so with the arms up the sleeves swelled and the shoulders sank.
    How he stands doesn't change: arms down he's the shape he was made in whatever these are (shaped)"""
    CW, P, o = M['CW'], M['P'], M['order']; use = np.unique(F); uq, wv = np.unique(np.c_[M['part'][use], np.round(P[use] * 1e5).astype(int)], axis=0, return_inverse=True); wv = wv.ravel(); n = len(uq); win = np.full(len(P), -1); win[use] = wv; W = np.zeros((n, 3)); W[wv] = P[use]; C = np.zeros((n, CW.shape[1])); C[wv] = CW[use]
    # (two pieces sewn together go together: where they meet, or lie the same way up. Not a sleeve's inside and the ribs it hangs against: with the arms up they were a web between them)
    f = win[F]; e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); e = np.unique(np.sort(e[e[:, 0] != e[:, 1]], 1), axis=0); pr = cKDTree(W).query_pairs(.014, output_type='ndarray'); pr = pr[uq[pr[:, 0], 0] != uq[pr[:, 1], 0]]; WN = np.zeros((n, 3)); np.add.at(WN, wv, M['N'][use]); WN = unit(WN); pr = pr[(np.linalg.norm(W[pr[:, 0]] - W[pr[:, 1]], axis=1) < .004) | ((WN[pr[:, 0]] * WN[pr[:, 1]]).sum(1) > .2)]; e = np.concatenate([e, pr]); k = 1 / np.maximum(np.linalg.norm(W[e[:, 0]] - W[e[:, 1]], axis=1), 4e-3); G = coo_matrix((np.r_[k, k], (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr(); deg = np.maximum(np.asarray(G.sum(1)).ravel(), 1e-9)
    ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); moved = np.zeros(n, bool)
    for s, sx in (('l', 1), ('r', -1)):
        arm = [i for i, b in enumerate(o) if b.endswith('_' + s) and b.split('_')[0] in ('upperarm', 'forearm', 'hand')]; up = [o.index('upperarm_' + s), o.index('upperarm_twist_' + s)]; A = T['upperarm_' + s]; sh = A[:3, :3] @ np.array(M['B']['J']['upperarm_' + s]) + A[:3, 3]; a0 = C[:, arm].sum(1); q = np.flatnonzero(np.linalg.norm(W - np.array(M['B']['J']['upperarm_' + s]), axis=1) < .3); a = a0[q].copy()
        up4, one = dq(A), dq(np.eye(4)); P4 = np.c_[W[q], np.ones(len(q))]; near = ss(.30, .22, np.linalg.norm(W[q] - np.array(M['B']['J']['upperarm_' + s]), axis=1)); g = G[q][:, q]; d = np.maximum(np.asarray(g.sum(1)).ravel(), 1e-9)
        for it in range(60):
            X = np.einsum('vij,vj->vi', blend(np.c_[1 - a, a], np.array([one, up4])), P4)[:, :3] - sh; t, h = X[:, 0] * sx, X[:, 1]; w = ss(-.09, .14, t) * (1 - ss(.05, .19, -h) * (1 - ss(.02, .12, t))); w = near * w + (1 - near) * a0[q]; a += .5 * (w - a); a += .6 * near * (g @ a / d - a)      # (down the side of his chest it fades out. A sleeve and the shirt it's sewn to are two pieces: what lies together goes together)
        old, rest = C[q][:, arm], np.delete(np.arange(C.shape[1]), arm); new = np.zeros((len(q), C.shape[1])); tot = old.sum(1); z = tot < 1e-3; old = old / np.maximum(tot, 1e-9)[:, None]; old[z] = 0; old[z, arm.index(up[1])] = 1; r = C[q][:, rest]; rt = r.sum(1); z = rt < 1e-3; r = r / np.maximum(rt, 1e-9)[:, None]; r[z] = 0; r[z, list(rest).index(o.index('clavicle_' + s))] = 1
        new[:, arm] = old * a[:, None]; new[:, rest] = r * (1 - a)[:, None]; C[q] = new; moved[q] |= np.abs(a - a0[q]) > 1e-4
    CW = CW.copy(); CW[use] = C[wv]; M['CW'] = CW; M.setdefault('ownW', np.zeros(len(P), bool))[use] |= moved[wv]; log(f'shoulders: {int(moved.sum())} points handed from chest to arm as today\'s are')
def spread(M, T):
    """him arms out, near enough (each point by its own bones' turns): what the bones are laid on. T: each of the body's own bones' turn, standing to arms out"""
    A = np.array([T[k] for k in M['names']]); X = np.einsum('vk,vkij->vij', M['W'], A[M['J']]); m = np.flatnonzero(M.get('ownW', np.zeros(len(X), bool))); X[m] = blend(M['CW'][m], np.array([dq(T.get(k, np.eye(4))) for k in M['order']])); return np.einsum('vij,vj->vi', X, np.c_[M['P'], np.ones(len(M['P']))])[:, :3], unit(np.einsum('vij,vj->vi', X[:, :3, :3], M['N']))
def firm(M, CW, J):
    """a thigh's skin keeps to its bone: the hips' share of it (which the films let run half way down) gone by a third (tests/forearm.test.mjs: no rubber limbs). In place"""
    i = M['order'].index; y = M['P'][:, 1]; t = (J['hip'][1] - y) / (J['hip'][1] - J['knee'][1]); ease = lambda a, b: (lambda k: k * k * (3 - 2 * k))(np.clip((t - a) / (b - a), 0, 1))
    for legs in ([i(b + s) for s in 'lr' for b in ('thigh_twist_', 'thigh_')],):      # (both legs at once, each by what it has: one after the other, the left had all of what's between them)
        L = CW[:, legs].sum(1); m = np.flatnonzero(L > .02); off = np.zeros(len(CW))
        for j, k in ((i('hips'), 1 - ease(.02, .32)),): o = CW[m, j] * (1 - k[m]); CW[m, j] -= o; off[m] += o
        CW[np.ix_(m, legs)] *= (1 + off[m] / L[m])[:, None]
    # (and from the top of the leg up, shirt and shorts alike, no more the legs' than on today's bodies: the back of Connor's T-shirt went up and down 4 cm from side to side with his legs. A shirt's hem hardly moves in the middle, and goes with them at the sides)
    legs = [i(b + s) for s in 'lr' for b in ('thigh_twist_', 'thigh_')]; L = CW[:, legs].sum(1); most = np.interp(y - J['hip'][1], [-.16, -.13, -.1, -.07, -.04, -.01, .02, .05, .11], [1, .92, .75, .56, .36, .15, .07, .05, .02]); sh = np.array(M['parts'])[M['part']] == 'shirt'; most[sh] = np.minimum(most[sh], np.interp(np.abs(M['P'][sh, 0]), [0, .06, .12, .18], [.04, .13, .25, .42])); m = np.flatnonzero(L > most); CW[m, i('hips')] += L[m] - most[m]; CW[np.ix_(m, legs)] *= (most[m] / L[m])[:, None]
    return CW
def under(M, F, SJ, SW, log=print):
    """what's hidden under a shirt's hem (shorts, and the body in them) goes with the bones of the shirt over it. With its own, the ones that push a hip or a buttock out as the leg bends, Connor's shorts came out over his shirt tail at every
    step. In place; how he stands doesn't change (shaped)"""
    part = np.array(M['parts'])[M['part']]; P, N = M['P'], M['N']; use = np.unique(F); ease = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1)); sh = use[part[use] == 'shirt']
    if not len(sh): return
    hip = M['B']['J']['thigh_l'][1]; out = sh[((P[sh] - [0, 0, P[sh][:, 2].mean()]) * N[sh] * [1, 0, 1]).sum(1) > 0]; an = lambda q: np.arctan2(P[q, 0], P[q, 2]); at = np.linspace(-np.pi, np.pi, 73); near = lambda a: np.abs((an(out) - a + np.pi) % (2 * np.pi) - np.pi) < .12
    low = np.array([P[out[near(a)], 1].min() if near(a).any() else 9 for a in at]); w = use[np.isin(part[use], ['shorts', 'belt', 'body']) & (P[use, 1] > hip - .15) & (P[use, 1] < hip + .25) & (np.abs(P[use, 0]) < .3)]
    arm = M['CW'][w][:, [i for i, n in enumerate(M['order']) if any(k in n for k in ('arm', 'hand', 'finger', 'middle'))]].sum(1); w = w[arm < .05]; d, i = cKDTree(P[out]).query(P[w], distance_upper_bound=.09); ok = np.isfinite(d); w, i = w[ok], out[i[ok]]; u = ease(-.012, .012, P[w, 1] - np.interp(an(w), at, low)); k = u > .01; w, i, u = w[k], i[k], u[k]
    for a, b, x in zip(w, i, u):
        s = {}
        for j, v in zip(np.r_[SJ[a], SJ[b]], np.r_[SW[a] * (1 - x), SW[b] * x]): s[j] = s.get(j, 0) + v
        top = sorted(s.items(), key=lambda z: -z[1])[:4]; top += [(top[0][0], 0)] * (4 - len(top)); n = sum(v for _, v in top); SJ[a] = [j for j, _ in top]; SW[a] = [v / n for _, v in top]
    log(f'under the shirt: {len(w)} points go with it')
def rig(M, F, P, N, J, drv, old, shift, fingers, log=print, gap0=GAP):
    """P, N: arms out. J: the game's joints. drv: its 32 bones. old: today's rig (his head's and neck's bones come from it, `shift` from old to new). fingers: [(name, head, seg, joint?, side)]"""
    use = np.unique(F); names = [b['name'] for b in drv]; ix = {n: i for i, n in enumerate(names)}; ND = len(names); part = M['part']
    key = np.c_[part, np.round(P * 1e5).astype(int)]; uq, wv = np.unique(key[use], axis=0, return_inverse=True); wv = wv.ravel(); nw = len(uq); win = np.full(len(P), -1); win[use] = wv
    W = np.zeros((nw, 3)); np.add.at(W, wv, P[use]); cnt = np.bincount(wv)[:, None]; W /= cnt; WN = np.zeros((nw, 3)); np.add.at(WN, wv, N[use]); WN = unit(WN); CW = np.zeros((nw, ND)); np.add.at(CW, wv, M['CW'][use]); CW /= CW.sum(1, keepdims=True); WP = uq[:, 0]; main = CW.argmax(1)
    f = win[F]; e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); _, comp = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(nw, nw)), directed=False)
    pr = cKDTree(W).query_pairs(JOIN, output_type='ndarray'); pr = pr[comp[pr[:, 0]] != comp[pr[:, 1]]]; e = np.unique(np.sort(np.concatenate([e[e[:, 0] != e[:, 1]], pr]), 1), axis=0); el = np.linalg.norm(W[e[:, 0]] - W[e[:, 1]], axis=1) + 1e-7; G = coo_matrix((np.r_[el, el], (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(nw, nw)).tocsr()
    S, taken = [], []
    def add(name, v, kind='blend', gap=gap0, **p):
        if v is None or v < 0 or (taken and np.linalg.norm(W[taken] - W[v], axis=1).min() < gap): return
        taken.append(int(v)); S.append(dict(name=name, v=int(v), kind=kind, p=p))
    among = lambda nms: np.isin(main, [ix[x] for x in nms if x in ix])
    def ring(name, a, b, ts, n, nms, up=(0, 1, 0), skip=None, tagf=None, h=None, sx=1):
        a, b = np.array(a, float), np.array(b, float); u = unit(b - a); L = np.linalg.norm(b - a); e1 = np.array(up, float); e1 = unit(e1 - u * (e1 @ u)); e2 = np.cross(u, e1); e2 = (e2 if e2[2] > 0 else -e2) if abs(e2[2]) > .5 else -e2 if e2[0] * sx < 0 else e2; vid = np.flatnonzero(among(nms))
        for ti, t in enumerate(ts):
            c = a + t * (b - a); ax = (W[vid] - c) @ u; hh = h or max(.012, .35 * L / max(1, len(ts))); sel = vid[np.abs(ax) < hh]
            if not len(sel): continue
            r = W[sel] - c; ax = r @ u; r -= np.outer(ax, u); rl = np.linalg.norm(r, axis=1) + 1e-9
            for k in range(n):
                th = 2 * math.pi * k / n
                if skip and skip(th, t): continue
                s = (r @ (math.cos(th) * e1 + math.sin(th) * e2)) / rl + .2 * rl / rl.max() - .2 * np.abs(ax) / hh; kind, p = tagf(th, t, k) if tagf else ('blend', {}); add('%s_%02d_%02d' % (name, ti + 1, k + 1), sel[np.argmax(s)], kind, **p)
    def nearest(p, nms): m = np.flatnonzero(among(nms)); return m[np.argmin(np.linalg.norm(W[m] - np.array(p), axis=1))]
    # ---- his head and neck: today's bones, each on the very point of skin it's on now
    hn = np.flatnonzero((CW[:, ix['head']] + CW[:, ix['neck']] > .02) & (WP == 0)); t = cKDTree(W[hn]); off = []
    for b in old['bones'][old['drivers']:]:
        if b['kind'] == 'finger' or b['name'].split('_')[0] not in ('neck', 'skull', 'ear', 'brow', 'cheek', 'chin', 'forehead', 'jaw', 'lid', 'lip', 'mouth', 'nose', 'nostril', 'temple'): continue
        d, i = t.query(np.array(b['head']) + shift)
        if b['name'].startswith('neck_') and d > .02: continue      # (the new neck's narrower at the shoulders: one further off than that is the shirt's)
        off.append(d); add(b['name'], hn[i], b['kind'], gap=.0015 if b['kind'] == 'face' else .004, **b.get('p', {}))
    log(f"his head's and neck's bones: {len(off)} of today's, {1000 * np.median(off):.2f} mm from where they were ({1000 * np.max(off):.1f} at most)")
    # ---- the trunk (every height is Ronnie's, carried over by the joints)
    y0, y1, zs = J['pelvis'][1] - .017, J['neck'][1] - .01, J['pelvis'][2]; TRUNK = ['hips', 'spine_01', 'spine_02', 'chest', 'clavicle_l', 'clavicle_r']
    def trunk_tag(th, t, k):
        y = .84 + t * .63; fz, sx = math.cos(th), math.sin(th)
        if abs(y - .91) < .03: return 'soft', {'tag': 'hem'}
        if fz > .35 and .94 < y < 1.22: return 'soft', {'tag': 'belly', 'breath': .004}
        if fz > .3 and 1.22 <= y < 1.42 and abs(sx) > .25: return 'soft', {'tag': 'chest', 'breath': .003}
        if fz < -.4 and y < .97 and abs(sx) > .15: return 'soft', {'tag': 'butt'}
        return 'blend', {'breath': .002} if 1.22 <= y < 1.42 else {}
    ring('trunk', [0, y0, zs], [0, y1, zs], [(y - .84) / .63 for y in (.84, .91, .98, 1.05, 1.12, 1.19, 1.26, 1.31, 1.36, 1.41, 1.47)], 14, TRUNK, up=(0, 0, 1), tagf=trunk_tag, h=.016)
    y = M['P'][use][part[use] == (M['parts'].index('shorts') if 'shorts' in M['parts'] else -1), 1]; short = len(y) and y.min() > J['knee'][1] - .12      # (shorts swing at their hems; trousers, called the same in the model, have none there)
    for s, sx in (('l', 1), ('r', -1)):
        jn = lambda k: np.array(J[k]) * [sx, 1, 1]; sh, el_, wr, hip, knee, ank, ball, toe = (jn(k) for k in ('shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle', 'ball', 'toe')); UA, FA, TH, SH = ['upperarm_' + s, 'upperarm_twist_' + s], ['forearm_' + s, 'forearm_twist_' + s], ['thigh_' + s, 'thigh_twist_' + s], ['shin_' + s]; Z = (0, 0, 1)
        ring('upperarm_' + s, sh, el_, [.06, .13, .2, .28, .4, .55, .68, .8, .92], 8, UA, tagf=lambda th, t, k: ('soft', {'tag': 'sleeve'}) if abs(t - .8) < .05 else ('blend', {}), sx=sx); ring('forearm_' + s, el_, wr, [.12, .28, .45, .62, .78, .91], 6, FA, sx=sx)
        ring('thigh_' + s, hip, knee, [.05, .14, .25, .38, .55, .7, .8, .88, .95], 10, TH, up=Z, tagf=lambda th, t, k: ('soft', {'tag': 'shorts'}) if short and abs(t - .75) < .06 else ('blend', {}), sx=sx); ring('shin_' + s, knee, ank, [.05, .16, .32, .55, .8, .95], 6, SH, up=Z, sx=sx)
        Q = 'L' if s == 'l' else 'R'
        def corr(name, a, b, t, nms, joint, gains, up=(0, 1, 0), n=4): ring(name, a, b, [t], n, nms, up=up, tagf=lambda th, tt, k: ('corr', {'joint': joint, 'gain': gains[k % len(gains)]}), h=.02, sx=sx)
        corr('shoulder_corr_' + s, sh, el_, 0., ['clavicle_' + s, 'upperarm_twist_' + s, 'chest'], ['chest', 'uArm' + Q], [0] * 8, n=8)      # (today's push these out a few millimetres as the arm comes down: this body's shoulder is the right shape already)
        ring('deltoid_' + s, sh + [-.07 * sx, 0, 0], sh, [0., .5], 8, ['clavicle_' + s, 'upperarm_twist_' + s, 'chest', 'spine_02'], skip=lambda th, t: math.cos(th) < -.3, h=.015, sx=sx)
        corr('elbow_corr_' + s, sh, el_, 1., UA + FA, ['uArm' + Q, 'lArm' + Q], [.002, .001, .002, .001, .002, .005, .01, .005], n=8); corr('wrist_corr_' + s, el_, wr, 1., FA + ['hand_' + s], ['lArm' + Q, 'hand_' + s], [.003])
        corr('hip_corr_' + s, hip, knee, 0., ['hips'] + TH, ['pelvis', 'uLeg' + Q], [.002, .002, .002, .004, .006, .004, 0, 0], up=Z, n=8); corr('knee_corr_' + s, hip, knee, 1., TH + SH, ['uLeg' + Q, 'lLeg' + Q], [.01, .005, .002, 0, 0, 0, .002, .005], up=Z, n=8)
        for i, dz in enumerate((.06, 0., -.06)):
            for j, (dx, dy) in enumerate(((.035, -.09), (.07, -.075))): add('armpit_%02d_%02d_%s' % (i + 1, j + 1, s), nearest(sh + [dx * sx, dy, dz], ['chest', 'spine_02', 'upperarm_twist_' + s, 'upperarm_' + s, 'clavicle_' + s]))
        ring('foot_' + s, ank, ball, [.25, .7], 6, ['foot_' + s], h=.025, sx=sx); ring('toe_' + s, ball, toe, [.5], 3, ['toe_' + s, 'foot_' + s], h=.03, sx=sx); m = np.flatnonzero(among(['foot_' + s])); r = W[m] - ank; rl = np.linalg.norm(r, axis=1) + 1e-9; add('heel_' + s, m[np.argmax((r @ unit(np.array([0, -.6, -1.]))) / rl + .05 * rl)])
    # ---- who drives each: what the skin round it goes by
    sv = np.array([b['v'] for b in S]); K = len(S); D0 = dijkstra(G, indices=sv, limit=3 * NEARBY, directed=False); C = np.zeros((K, ND)); carried = {b['name']: b for b in old['bones']}
    for k, b in enumerate(S):
        q = np.flatnonzero(np.isfinite(D0[k])); g = np.exp(-(D0[k, q] / NEARBY) ** 2); c = (g @ CW[q]) / g.sum()
        if b['kind'] == 'face' or b['name'].split('_')[0] in ('skull', 'ear'): c = np.zeros(ND); [c.__setitem__(i, w) for i, w in carried[b['name']]['c']]      # (the head's: as they are today)
        top = np.argsort(-c)[:4]; w = c[top]; w[w < .01] = 0; w /= w.sum(); C[k, top] = w
    # ---- the skin: each point on its four nearest bones along the skin, one that goes another way counting as further
    D = dijkstra(G, indices=sv, limit=REACH, directed=False)
    for k in range(K): q = np.flatnonzero(np.isfinite(D[k])); D[k, q] += UNLIKE * np.abs(CW[q] - C[k]).sum(1)
    hands = CW[:, [ix['hand_l'], ix['hand_r']]].sum(1); o = np.argsort(D, axis=0)[:5]; d5 = np.take_along_axis(D, o, 0); far = np.where(np.isfinite(d5[4]), d5[4], REACH + 2 * UNLIKE); w = np.clip(1 - d5[:4] / far, 0, 1) ** 2; w[~np.isfinite(d5[:4])] = 0; lost = (w.sum(0) < 1e-6) & (hands < .999)
    if lost.any(): l = np.flatnonzero(lost); dd = np.linalg.norm(W[l][:, None] - W[sv][None], axis=2) + UNLIKE * np.abs(CW[l][:, None] - C[None]).sum(2); o[0, l] = dd.argmin(1); w[:, l] = 0; w[0, l] = 1
    SJ, SW = (o[:4].T + ND)[win], (w / np.maximum(w.sum(0), 1e-9)).T[win]; log(f'{K} skin bones; {int(lost.sum())} points out of their reach')
    # ---- the hands' own points: straight on the hand and the fingers
    bones = [dict(b) for b in drv] + [dict(name=b['name'], head=W[b['v']].round(5).tolist(), parent=names[int(C[k].argmax())], kind=b['kind'], c=[[int(i), round(float(C[k, i]), 4)] for i in np.argsort(-C[k])[:4] if C[k, i] > 0], n=WN[b['v']].round(4).tolist(), **({'p': b['p']} if b['p'] else {})) for k, b in enumerate(S)]
    bones += [dict(b, head=(np.array(b['head']) + shift).round(5).tolist()) for b in old['bones'] if b['name'].startswith('tongue')]
    for n, h, seg, joint, s in fingers: bones.append(dict(name=n, head=[round(float(x), 5) for x in h], parent='hand_' + s, kind='finger', c=[[ix['hand_' + s], 1.]], n=[0, 1, 0], p=dict(seg=seg, mid=n.startswith('middle'), side=s, **({'joint': 1} if joint else {}))))
    at = {b['name']: i for i, b in enumerate(bones)}; own = np.array([at.get(k, at['hand_' + k[-1]]) if k.split('_')[0] in DIG + ('hand',) and k[-2:] in ('_l', '_r') else -1 for k in M['names']]); h = np.flatnonzero((own[M['J']] * (M['W'] > 0) >= 0).all(1) & (M['CW'][:, [ix['hand_l'], ix['hand_r']]].sum(1) > .999)); SJ[h], SW[h] = np.maximum(own[M['J'][h]], 0), M['W'][h]; log(f'{len(np.intersect1d(h, use))} points straight on the hands\' bones, {len(bones)} bones in all')
    SJ, SW = fists(SJ, SW, h, W, G, win, wv, use); SJ, SW = evened(SJ, SW, [np.array(J['elbow']) * [x, 1, 1] for x in (1, -1)], W, G, win, wv, use, turns=12); SJ, SW = evened(SJ, SW, [np.array(J[k]) * [x, 1, 1] for k in ('knee', 'shoulder', 'ball') for x in (1, -1)], W, G, win, wv, use); SJ, SW = wrists(M, SJ, SW, C, h, win, wv, use, G, CW, ix, ND, log); return bones, SJ, SW, C, h
def behind(bones, C, J, much=1, log=print):
    """the back of each shoulder drawn in as the arm comes forward (js/rig.js, p.in: the whole of it with the arm straight out in front, none with it down or out to the side): a blend keeps a patch as far from the joint as it was, so with
    the arm held out the back of the shoulder went round into a ball. It's how far averaging the chest's and the arm's moves would have drawn it, for the patches behind the joint; the skin goes smoothly from patch to patch, as it does already.
    In place"""
    from scipy.spatial.transform import Rotation as Q
    ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); nd = len(bones) - len(C) if 0 else next(i for i, b in enumerate(bones) if b.get('c')); names = [b['name'] for b in bones[:nd]]; n, most = 0, 0
    for s, x in (('l', 1), ('r', -1)):
        sh = np.array(J['shoulder']) * [x, 1, 1]; R = Q.from_euler('y', -90 * x, degrees=True).as_matrix(); M4 = np.tile(np.eye(4), (nd, 1, 1))
        for b in ('upperarm_', 'forearm_', 'hand_', 'upperarm_twist_', 'forearm_twist_'): m = M4[names.index(b + s)]; m[:3, :3] = R; m[:3, 3] = sh - R @ sh
        D = np.array([dq(m) for m in M4]); B = blend(C, D)
        for i, b in enumerate(bones[nd:nd + len(C)]):
            if b.get('kind') == 'finger' or not b.get('c'): continue
            h = np.r_[b['head'], 1]; X = h[:3] - sh; r = np.linalg.norm(X); k = much * ss(.0, .8, -X[2] / max(np.hypot(X[1], X[2]), 1e-6)) * ss(.24, .13, r)
            if k < .02: continue
            d = np.einsum('d,dij,j->i', C[i], M4, h)[:3] - (B[i] @ h)[:3]; v = k * B[i][:3, :3].T @ d
            if np.linalg.norm(v) < 5e-4: continue
            b.setdefault('p', {}); b['p'] = dict(b['p'] or {}, **{'in': [s, *(round(float(a), 4) for a in v)]}); n += 1; most = max(most, np.linalg.norm(v))
    log(f'back of the shoulders: {n} patches drawn in as the arm comes forward, {1000 * most:.0f} mm at most')
def armpits(bones, C, J, much=1, log=print, wide=.32):
    """the cloth under each arm drawn in as the arm goes up (js/rig.js, p.up: the whole of it with the arm straight up, none with it level or down), as behind() does for the back of the shoulder with the arm forward: Ethan's loose sleeves and the sides
    of his shirt stood out like a bat's wings. In place"""
    from scipy.spatial.transform import Rotation as Q
    ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); nd = len(bones) - len(C) if 0 else next(i for i, b in enumerate(bones) if b.get('c')); names = [b['name'] for b in bones[:nd]]; n, most = 0, 0
    for s, x in (('l', 1), ('r', -1)):
        sh = np.array(J['shoulder']) * [x, 1, 1]; R = Q.from_euler('z', 90 * x, degrees=True).as_matrix(); M4 = np.tile(np.eye(4), (nd, 1, 1))
        for b in ('upperarm_', 'forearm_', 'hand_', 'upperarm_twist_', 'forearm_twist_'): m = M4[names.index(b + s)]; m[:3, :3] = R; m[:3, 3] = sh - R @ sh
        D = np.array([dq(m) for m in M4]); B = blend(C, D)
        for i, b in enumerate(bones[nd:nd + len(C)]):
            if b.get('kind') == 'finger' or not b.get('c'): continue
            h = np.r_[b['head'], 1]; X = h[:3] - sh; r = np.linalg.norm(X); k = much * ss(.0, .7, -X[1] / max(np.hypot(X[1], X[2]), 1e-6)) * ss(wide, wide - .1, r)
            d = np.einsum('d,dij,j->i', C[i], M4, h)[:3] - (B[i] @ h)[:3]; v = k * B[i][:3, :3].T @ d; v[1] += .85 * ss(-.05, .02, X[0] * x) * ss(.32, .22, r) * max(0., -X[1] - .085)      # (and a loose sleeve's slack taken up to the arm)
            if np.linalg.norm(v) < 5e-4: continue
            b.setdefault('p', {}); b['p'] = dict(b['p'] or {}, **{'up': [s, *(round(float(a), 4) for a in v)]}); n += 1; most = max(most, np.linalg.norm(v))
    log(f'under the arms: {n} patches drawn in as they go up, {1000 * most:.0f} mm at most')
def fists(SJ, SW, h, W, G, win, wv, use, turns=6):
    """the hands' skin evened out the same way, along the skin only, so never from one finger to the next (shut round a glass, up to 2.7% of it folded inside out in the creases, now under 1%: tests/fingers)"""
    n = len(W); first = np.zeros(n, int); first[wv] = np.arange(len(use)); J, V = SJ[use][first].copy(), SW[use][first].copy(); own = np.zeros(len(SJ), bool); own[h] = True; on = np.zeros(n, bool); on[wv[own[use]]] = True; q = np.flatnonzero(on); k = len(q); nb = int(J.max()) + 1
    x = coo_matrix((V[q].ravel(), (np.repeat(np.arange(k), 4), J[q].ravel())), shape=(k, nb)).toarray(); b = G[q][:, q].tocsr(copy=True); b.data = 1 / np.maximum(b.data, 2e-3); d = np.asarray(b.sum(1)).ravel()
    for _ in range(turns): x += .6 * np.where(d[:, None] > 0, (b @ x) / np.maximum(d, 1e-9)[:, None] - x, 0)
    i = np.argsort(-x, 1)[:, :4]; w = np.take_along_axis(x, i, 1); J[q], V[q] = i, w / w.sum(1, keepdims=True); SJ, SW = SJ.copy(), SW.copy(); p = np.flatnonzero(own & (win >= 0)); SJ[p], SW[p] = J[win[p]], V[win[p]]; return SJ, SW
def evened(SJ, SW, spots, W, G, win, wv, use, far=.1, turns=4):
    """round each elbow, knee and shoulder the skin's shares of its bones evened out with their neighbours' (two points side by side on different bones: bent, a side between them was pulled to four times its length and the crease had a hard edge)"""
    n = len(W); first = np.zeros(n, int); first[wv] = np.arange(len(use)); J, V = SJ[use][first], SW[use][first]; X = coo_matrix((V.ravel(), (np.repeat(np.arange(n), 4), J.ravel())), shape=(n, J.max() + 1)).tocsr(); B = G.tocsr(copy=True); B.data = 1 / np.maximum(B.data, 2e-3)
    near = np.max([np.clip((far - np.linalg.norm(W - s, axis=1)) / (.4 * far), 0, 1) for s in spots], 0); q = np.flatnonzero(near > 0); r = np.unique(np.r_[q, B[q].indices]); at = np.searchsorted(r, q); b = B[r][:, r]; d = np.maximum(np.asarray(b.sum(1)).ravel(), 1e-9); x = X[r].toarray(); k = np.zeros(len(r)); k[at] = near[q]
    for _ in range(turns): x += (.6 * k)[:, None] * ((b @ x) / d[:, None] - x)
    i = np.argsort(-x[at], 1)[:, :4]; w = np.take_along_axis(x[at], i, 1); J, V = J.copy(), V.copy(); J[q], V[q] = i, w / w.sum(1, keepdims=True); SJ, SW = SJ.copy(), SW.copy(); m = np.zeros(n, bool); m[q] = True; p = use[m[wv]]; SJ[p], SW[p] = J[win[p]], V[win[p]]; return SJ, SW
def wrists(M, SJ, SW, C, h, win, wv, use, G, CW, ix, ND, log=print):
    """the last few cm of forearm take their share of the hand's turn straight from the hand's own bone, evenly up to where the hand's skin is all the hand's. (The small bones there went by the skin round them, half hand at
    most, and the hand beside them is all hand: bend the wrist and there was a step all the way round it.) How he stands doesn't change (shaped)"""
    n = len(CW); all_ = np.zeros(n, bool); own = np.zeros(len(M['P']), bool); own[h] = True; all_[win[np.flatnonzero(own & (win >= 0))]] = True; J, W = SJ[use], SW[use]; first = np.zeros(n, int); first[wv] = np.arange(len(use)); J, W = J[first].copy(), W[first].copy(); B = G.tocsr(copy=True); B.data = 1 / np.maximum(B.data, 2e-3); deg = np.maximum(np.asarray(B.sum(1)).ravel(), 1e-9); e = B.tocoo(); hmm = []
    for s in 'lr':
        k = ix['hand_' + s]; t = CW[:, k].copy(); t[all_ & (t > .5)] = 1; lock = (t > .999) | (t < 1e-3)
        for it in range(40): t = np.where(lock & (t > .999), 1, t + .7 * (B @ t / deg - t)); t[CW[:, ix['hand_' + ('r' if s == 'l' else 'l')]] > .5] = 0
        has = np.where(J >= ND, C[np.clip(J - ND, 0, len(C) - 1), k] * W, 0).sum(1); q = np.flatnonzero(~all_ & (t > has + .01)); a = (t[q] - has[q]) / (1 - has[q]); i = np.argsort(-W[q], 1); j, w = np.take_along_axis(J[q], i, 1), np.take_along_axis(W[q], i, 1); w[:, 3] = 0; w *= (1 - a)[:, None] / np.maximum(w.sum(1), 1e-9)[:, None]; j[:, 3] = k; w[:, 3] = a; J[q], W[q] = j, w
        got = has.copy(); got[q] = t[q]; got[all_ & (CW[:, k] > .5)] = 1; was = has.copy(); was[all_ & (CW[:, k] > .5)] = 1; hmm.append(f'{np.abs(was[e.row] - was[e.col]).max():.2f} -> {np.abs(got[e.row] - got[e.col]).max():.2f}')
    SJ, SW = SJ.copy(), SW.copy(); m = np.zeros(len(M['P']), bool); m[use] = ~all_[wv]; m &= ~own; SJ[m], SW[m] = J[win[m]], W[win[m]]; log('wrists: the most one point of skin turns with the hand more than its neighbour: ' + ', '.join(hmm)); return SJ, SW
def shaped(M, SJ, SW, C, T, drv, nb):
    """the shape arms out that comes back to exactly the one he was made in when the game's bones put his arms where they were: P, N"""
    back = np.array([dq(np.linalg.inv(T.get(b['name'], np.eye(4)))) for b in drv]); ND = len(drv); A = np.tile(np.eye(4), (nb, 1, 1)); A[:ND] = undq(back); A[ND:ND + len(C)] = blend(C, back)
    for i in range(ND + len(C), nb): A[i] = np.nan
    return A
