# EVERYBODY'S JOINTS, straight limbs first: each person's own zero (a straight arm, leg, hand and finger, wherever their model's were), so an angle means the same for all sixteen. joints.py does the angles.
#   zero(G) -> each part's straight frame; read(G, Q) -> angles; build(G, want) -> a pose with those angles, to put on them and read back
import numpy as np; from scipy.spatial.transform import Rotation as Ro
X, Y, Z = np.eye(3); DOWN = -Y; DIG = ('thumb', 'index', 'middle', 'ring', 'little'); MAIN = dict(hips='pelvis', chest='chest', head='head', upperarm_l='uArmL', forearm_l='lArmL', upperarm_r='uArmR', forearm_r='lArmR', thigh_l='uLegL', shin_l='lLegL', thigh_r='uLegR', shin_r='lLegR', hand_l='handL', hand_r='handR', foot_l='footL', foot_r='footR', toe_l='toeL', toe_r='toeR'); NAMES = list(MAIN.values()) + [f'{d}{i}{S}' for S in 'LR' for d in DIG for i in range(3)]
unit = lambda v: np.asarray(v, float) / np.linalg.norm(v)
def between(a, b): a, b = unit(a), unit(b); c = np.cross(a, b); w = np.linalg.norm(c); return np.eye(3) if w < 1e-9 else Ro.from_rotvec(c / w * np.arctan2(w, a @ b)).as_matrix()
def rot(ax, d): return Ro.from_rotvec(np.asarray(ax, float) * np.radians(d)).as_matrix()
INDEX_BONE = 8.0      # (the first finger's hand bone, degrees towards the thumb from the hand's middle line: the thumb's `out` is from it)
def skinline(L, ax):
    """which way each half of a limb's own skin runs, degrees ahead of straight (its cuts' middles, a line through each half; the odd cut that's out is left out), and where the middle of it is at the joint between"""
    o = []
    for lo, hi in ((.4, .95), (1.1, 1.85)):
        c = L[(L[:, 0] > lo) & (L[:, 0] < hi)]; x, z = np.abs(c[:, 1 + ax] - L[0, 1 + ax]), c[:, 3]
        for _ in range(3): k = np.polyfit(x, z, 1); e = np.abs(z - np.polyval(k, x)); g = e <= max(.006, 2 * np.median(e)); x, z = x[g], z[g]
        o.append(k)
    xj = np.interp(1., L[:, 0], np.abs(L[:, 1 + ax] - L[0, 1 + ax])); return *(float(np.degrees(np.arctan(k[0]))) for k in o), float(np.mean([np.polyval(k, xj) for k in o]))
def zero(G):
    """part -> C: what turns a straight limb of the T-pose (arms out, palms down, legs down) onto how this person was made"""
    if '_C' in G: return G['_C']
    P, C = G['parts'], {k: np.eye(3) for k in ('pelvis', 'chest', 'head')}
    for S, q in (('L', 1), ('R', -1)):
        h = G['hand'][S]; a = lambda k: np.array(P[k + S]['a']); C['uArm' + S] = between(X * q, a('lArm') - a('uArm')); C['lArm' + S] = between(X * q, np.array(h['wrist']) - a('lArm')); al = unit(h['along']); pa = np.array(h['palm']); pa = unit(pa - pa @ al * al); C['hand' + S] = np.stack([al * q, -pa, np.cross(al * q, -pa)], 1); f = G['foot'].get(S); ank = np.array(f['ankle']) if f else np.array(P['lLeg' + S]['b']); C['uLeg' + S] = between(DOWN, a('lLeg') - a('uLeg')); C['lLeg' + S] = between(DOWN, ank - a('lLeg')); C['foot' + S] = C['toe' + S] = np.eye(3)
        if 'line' in G and ARM_BY_SKIN:      # (an arm's straight line is the middle of its own skin: some people's elbow joints are 3 or 4 cm off it)
            for k, z in zip(('uArm', 'lArm'), skinline(np.array(G['line']['arm']), 0)): j = (a('lArm') - a('uArm')) if k == 'uArm' else np.array(h['wrist']) - a('lArm'); C[k + S] = between(X * q, [j[0], j[1], abs(j[0]) * np.tan(np.radians(z))])
    G['_C'] = C; return C
ARM_BY_SKIN = True
def hand(G, S):
    """the hand's own axes as made: along it, towards the thumb, out of the palm; and each digit's three straight lines and hinges"""
    h = G['hand'][S]; al = unit(h['along']); pa = np.array(h['palm']); pa = unit(pa - pa @ al * al); th = np.cross(pa, al); th = th * np.sign(th @ np.array(h['across'])); D = {}
    for d in DIG: k = h[d]; p = [np.array(k[n]) for n in (('cmc', 'mcp', 'ip', 'tip') if d == 'thumb' else ('mcp', 'pip', 'dip', 'tip'))]; fx = np.array(k['fx']); D[d] = ([unit(p[i + 1] - p[i]) for i in range(3)], unit(fx))
    s, fx = D['thumb']; b = deg(np.arctan2(np.cross(s[0], s[1]) @ fx, s[0] @ s[1])); 
    D['odd'] = abs(b) > THUMB_OFF
    if D['odd']: s[0] = Ro.from_rotvec(fx * np.radians(-THUMB_MADE)).as_matrix() @ s[1]      # (a thumb's knuckle that's in the wrong place in the model: its first bone's line is taken from the rest of the thumb)
    return np.stack([al, th, pa], 1), D
THUMB_OFF, THUMB_MADE = 15, 5      # (a hand laid flat has its thumb's knuckle about straight; one the model has bent further than this is a joint in the wrong place)
def parts(G, Q):
    """Q: n x 47 x 4 (everybody.page.js turns) -> part -> n x 3 x 3 from the T-pose, straight-limbed; and the bare turns"""
    q = np.asarray(Q, float).reshape(-1, 47, 4); R = {k: Ro.from_quat(q[:, i]).as_matrix() for i, k in enumerate(NAMES)}; C = zero(G); return {k: R[k] @ C[k] for k in C}, R
deg = np.degrees; clip1 = lambda v: np.clip(v, -1, 1)
def bend(u, v, a): return deg(np.arctan2((np.cross(u, v) * a).sum(1), (u * v).sum(1)))      # (from u to v about a)
def digits(G, R):
    o = {}
    for S in 'LR':
        F, D = hand(G, S); H = R['hand' + S] @ F
        for d in DIG:
            s, fx = D[d]
            w = [np.einsum('nij,j->ni', R[f'{d}{i}{S}'], s[i]) for i in range(3)]; ax = [np.einsum('nij,j->ni', R[f'{d}{i}{S}'], fx) for i in range(3)]; v = np.einsum('nji,nj->ni', H, w[0]); n = [f'thumb_{k} {S}' for k in ('base', 'knuckle', 'end')] if d == 'thumb' else [f'finger_{k} {d} {S}' for k in ('knuckle', 'middle', 'end')]
            if d == 'thumb': c, k = np.cos(np.radians(INDEX_BONE)), np.sin(np.radians(INDEX_BONE)); y = v[:, 1] * c - v[:, 0] * k; t = deg(np.arccos(clip1(v[:, 0] * c + v[:, 1] * k))) / np.maximum(1e-9, np.hypot(y, v[:, 2])); o[n[0]] = dict(out=t * y, across=t * v[:, 2])      # (how far from the first finger's bone altogether, shared out by which way)
            else: o[n[0]] = dict(bend=deg(np.arctan2(v[:, 2], v[:, 0])), side=deg(np.arcsin(clip1(v[:, 1]))))
            for i in (1, 2): o[n[i]] = dict(bend=bend(w[i - 1], w[i], ax[i - 1])) | ({} if n[i].startswith('thumb_knuckle') else dict(off_its_hinge=deg(np.arcsin(clip1((w[i] * ax[i - 1]).sum(1))) - np.arcsin(clip1((w[i - 1] * ax[i - 1]).sum(1))))))
    return o
def build(G, W):
    """W: {'L': {elbow, raise (forward), out, forearm, wrist, wrist_side, hip, knee, ankle, knuckle, middle, end, thumb_out, thumb_across, thumb_knuckle, thumb_end}, 'R': ...} (degrees) -> the pose for the page's put()"""
    C = zero(G); quat = lambda M: [float(x) for x in Ro.from_matrix(M).as_quat()]; o = dict(parts=dict(pelvis=[0, 0, 0, 1], chest=[0, 0, 0, 1], head=[0, 0, 0, 1]))
    for S, q in (('L', 1), ('R', -1)):
        w = dict(dict.fromkeys(('elbow', 'raise', 'out', 'forearm', 'wrist', 'wrist_side', 'hip', 'knee', 'ankle', 'knuckle', 'middle', 'end', 'thumb_out', 'thumb_across', 'thumb_knuckle', 'thumb_end'), 0.), **W[S]); H = rot(Z, 90 * q); U = rot(Z, q * w['out']) @ rot(X, -w['raise']); L = U @ rot(X, -w['elbow']); N = L @ rot(Y, -q * w['forearm']) @ (lambda b, c, t: between([np.sin(t) * b / t * q, -np.cos(t), np.sin(t) * c / t], DOWN))(*(np.radians([w['wrist'], w['wrist_side'], max(1e-6, np.hypot(w['wrist'], w['wrist_side']))])))
        P = {'uArm' + S: U @ H.T, 'lArm' + S: L @ H.T, 'hand' + S: N @ H.T, 'uLeg' + S: rot(X, -w['hip'])}; P['lLeg' + S] = P['uLeg' + S] @ rot(X, w['knee']); P['foot' + S] = P['lLeg' + S] @ rot(X, -w['ankle']); D = {k: v @ C[k].T for k, v in P.items()}
        for k in ('uArm', 'lArm', 'uLeg', 'lLeg'): o['parts'][k + S] = quat(D[k + S])
        o['hand' + S] = quat(D['lArm' + S].T @ D['hand' + S]); o['foot' + S] = quat(D['lLeg' + S].T @ D['foot' + S]); F, g = hand(G, S); t = []
        for d in DIG:
            s, fx = g[d]; mm = lambda th, i: rot(fx, th - deg(np.arctan2(np.cross(s[i - 1], s[i]) @ fx, s[i - 1] @ s[i])))
            if d == 'thumb': a, b = w['thumb_out'], w['thumb_across']; t0 = max(1e-9, np.hypot(a, b)); u = np.array([np.cos(np.radians(t0)), np.sin(np.radians(t0)) * a / t0, np.sin(np.radians(t0)) * b / t0]); g0 = between(s[0], F @ rot(Z, INDEX_BONE) @ u); t += [quat(g0), quat(mm(w['thumb_knuckle'], 1)), quat(mm(w['thumb_end'], 2))]
            else: a = np.radians(w['knuckle']); y = s[0] @ F[:, 1]; k = np.sqrt(1 - y * y); u = F @ [np.cos(a) * k, y, np.sin(a) * k]; g0 = between(s[0] - s[0] @ F[:, 1] * F[:, 1], u - u @ F[:, 1] * F[:, 1]); t += [quat(g0), quat(mm(w['middle'], 1)), quat(mm(w['end'], 2))]
        o['digits' + S] = t
    return o
