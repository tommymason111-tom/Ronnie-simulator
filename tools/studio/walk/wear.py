# The turns fit.py works out, put on every bone of a .glb: where each bone is, picture by picture (bones that stand plain, as both of Tommy's bodies do: only moved, never turned, in their bind).
import json, os, numpy as np
from take import *
from fit import bases
X3 = np.eye(3)
def pw(R, k): return Ro.from_rotvec(Ro.from_matrix(R).as_rotvec() * k).as_matrix()
def half_twist(D, base, d, k=.5):
    """D with only part of its roll about the limb d (as bound) kept, against the part it hangs from"""
    L = np.swapaxes(base, 1, 2) @ D; a = L @ d; s = between(np.repeat(d[None], len(a), 0), a); return base @ s @ pw(np.swapaxes(s, 1, 2) @ L, k)
def frame(x, z): x = unit(np.asarray(x, float)); z = np.asarray(z, float); z = unit(z - (z @ x) * x); return np.stack([x, np.cross(z, x), z], 1)
def fingers(g, hands=None):
    """how each finger bone is turned from the hand it's on: the relaxed hand every one of them has (relaxed.json: angles, so it fits any fingers), else as the body's own was left. {bone: turn from the hand's}"""
    q = {}; loc = {k: Ro.from_quat(v).as_matrix() for k, v in g['still'].items()}
    for s, side, m in (('l', 'left', 1), ('r', 'right', -1)):
        names = [k for k in g['names'] if k.endswith('_' + s) and k.split('_')[0] in ('thumb', 'index', 'middle', 'ring', 'little')]
        def own(k): return np.eye(3) if k == 'hand_' + s else own(g['par'][k]) @ loc[k]
        q.update({k: own(k) for k in names})
        if not hands or 'P' not in g: continue
        F = np.array([m, 1, 1.]); j = {k: g['J'][k] * F for k in names + ['hand_' + s]}; H = j['hand_' + s]; x = unit(j['middle_01_' + s] - H); y = j['index_01_' + s] - j['little_01_' + s]; B = frame(x, np.cross(x, y)); A = hands[side]; M = np.diag(F); yaw, flex, roll = (lambda d: axis('Z', d)), (lambda d: axis('Y', -d)), (lambda d: axis('X', d))
        for d in ('thumb', 'index', 'middle', 'ring', 'little'):
            i3 = g['names'].index(f'{d}_03_{s}'); V = g['P'][((g['Jo'] == i3) * g['W']).sum(1) > .8] * F; p = [B.T @ (j[f'{d}_0{i}_{s}'] - H) for i in (1, 2, 3)]; w = unit(p[2] - p[1]); V = (V - H) @ B; r = (V - p[2]) @ w; tip = V[r > r.max() - .006].mean(0); seg = [unit(p[1] - p[0]), w, unit(tip - p[2])]; a = A[d]; R = yaw(a['out']) @ flex(a['forward']) @ roll(a['turn']) if d == 'thumb' else yaw(a['spread']) @ roll(a['turn']) @ flex(a['knuckle']); bend = (a['knuckle'], a['end']) if d == 'thumb' else (a['middle'], a['end']); last = np.eye(3)
            for i in range(3):
                if i: R = R @ flex(bend[i - 1])
                t = R @ [1, 0, 0]; D = between(last @ seg[i], t) @ last if d == 'thumb' else R @ frame(seg[i], [0, 0, 1.]).T; prev, last = last, D; q[f'{d}_0{i + 1}_{s}'] = M @ B @ D @ B.T @ M
                h = f'{d}_j{i + 1}_{s}'
                if h in q: q[h] = M @ B @ prev @ pw((prev.T @ D)[None], .5)[0] @ B.T @ M
    return q
def wear(g, r, breath=None, hands=None):
    """g: glb.load, r: fit.solve -> (n x bones x 3 x 4), the bones' places in the world"""
    J, par, n = g['J'], g['par'], len(r['root']); D = {}; mix = lambda A, B, k: A @ pw(np.swapaxes(A, 1, 2) @ B, k); b = np.zeros(n) if breath is None else breath; D['hips'] = r['pelvis']; D['spine_01'], D['spine_02'], D['chest'] = mix(r['pelvis'], r['chest'], .33), mix(r['pelvis'], r['chest'], .68), r['chest']; D['neck'], D['head'] = mix(r['chest'], r['head'], .5), r['head']; q0 = fingers(g, hands)
    for s, S, q in (('l', 'L', 1), ('r', 'R', -1)):
        d = unit(J['forearm_' + s] - J['upperarm_' + s]); e = unit(J['hand_' + s] - J['forearm_' + s]); T = np.array([q, 0, 0.]); u = r['uArm' + S] @ T; loc = np.einsum('nji,nj->ni', r['chest'], u); fw = np.degrees(np.arctan2(loc[:, 2], -loc[:, 1])); D['clavicle_' + s] = r['chest'] @ Ro.from_euler('YZ', np.stack([-q * np.clip(fw * .10, -4, 4), q * (b * .7 - .35)], 1), degrees=True).as_matrix()
        A, B = r['uArm' + S] @ between(d, T), r['lArm' + S] @ between(e, T); D['upperarm_' + s], D['upperarm_twist_' + s] = A, half_twist(A, D['clavicle_' + s], d); D['forearm_' + s], D['forearm_twist_' + s] = B, r['roll' + S] @ between(e, T); D['hand_' + s] = r['hand' + S] @ between(e, T)
        t = unit(J['shin_' + s] - J['thigh_' + s]); D['thigh_' + s], D['shin_' + s], D['foot_' + s], D['toe_' + s] = r['uLeg' + S], r['lLeg' + S], r['foot' + S], r['toe' + S]; D['thigh_twist_' + s] = half_twist(D['thigh_' + s], D['hips'], t)
    M = np.zeros((n, len(g['names']), 3, 4)); P = {}; order = []; left = list(g['names'])
    while left:
        for k in list(left):
            if par[k] is None or par[k] in order: order.append(k); left.remove(k)
    for k in order:
        if k not in D: D[k] = D['hand_' + k[-1]] @ q0[k] if k in q0 else D[par[k]] @ Ro.from_quat(g['still'][k]).as_matrix()
        P[k] = None if par[k] is None else P[par[k]] + np.einsum("nij,j->ni", D[par[k]], J[k] - J[par[k]])
        if par[k] is None: P[k] = r['root'] - np.einsum('nij,j->ni', D[k], J['thigh_l'] * [0, 1, 1] - J[k])
        i = g['names'].index(k); M[:, i, :, :3] = D[k]; M[:, i, :, 3] = P[k]
    return M
def skinned(g, M, vs=None):
    """the skin at one picture (M: bones x 3 x 4): the points asked for"""
    v = slice(None) if vs is None else vs; P, Jo, W = g['P'][v], g['Jo'][v], g['W'][v]; W = W / W.sum(1, keepdims=True); B = np.array([g['J'][k] for k in g['names']]); L = P[:, None] - B[Jo]; return (W[..., None] * (np.einsum('vkij,vkj->vki', M[Jo][..., :3], L) + M[Jo][..., 3])).sum(1)
