# HIS HIPS WHERE THEY REALLY ARE (the owner, 31 December 2026: "torso too long, I was wearing the shorts a bit above my waist, like around belly button height").
# The first body took his hips from where the shorts seem to sit (0.80 m up; a man his height: about 0.89). Here they go up, and everything between the knees and the chest with them,
# each part by its share; his height, head, shoulders, arms, knees, feet and every width stay as they were. Then his skin's painted again, at its own size.
# python3 tools/rig/body/hips.py <work folder> <MakeHuman folder> <out .glb> [how far up, in cm: 7.5]
import sys, os, pickle, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bake, glb, natural
from natural import wide
from body import *
def climb(up): return Pch([0, .30, .49, .67, .80, 1.20, 1.26, 2.], np.array([0, 0, 0, .91, 1., 0, 0, 0]) * up)      # (how far each height goes up: the floor to above his knees nothing, the crotch, the hips, his chest nothing)
def raised(w, up):
    """w (standing, not painted) with the hips `up` metres higher"""
    m, BN, T, J, PA = dict(w['m']), w['BN'], w['T'], w['J'], w['PA']; Q = w['Q'].copy(); low = Q[:, 1].min(); g = climb(up); arm = np.clip(m['W'][:, w['I']['armcols']].sum(1), 0, 1); Q[:, 1] += g(np.clip(Q[:, 1] - low, 0, 1.99)) * (1 - arm)
    at = {n: (T[n] @ np.r_[J[n], 1])[:3] for n in J}; turn_ = {n: (np.linalg.inv(T[PA[n]]) @ T[n] if PA[n] else T[n])[:3, :3] for n in J}; want = {}
    hy = J['hips'][1] + up; sy = J['upperarm_l'][1]; k = sy - hy; J2 = {n: v.copy() for n, v in J.items()}
    for n, f in (('hips', 0), ('spine_01', .24), ('spine_02', .48), ('chest', .72)): J2[n][1] = hy + f * k
    for n in J:
        if n.startswith('thigh'): J2[n][1] += up
        if n.startswith(('thigh', 'shin', 'foot', 'toe')): want[n] = at[n] + [0, up if n.startswith('thigh') else 0, 0]
    for _ in range(6):
        M = {}; done = lambda n: M[n] if n in M else M.setdefault(n, (done(PA[n]) if PA[n] else np.eye(4)) @ about(J2[n], turn_[n])); [done(n) for n in J2]
        for n, p in want.items(): J2[n] = J2[n] + p - (M[n] @ np.r_[J2[n], 1])[:3]
    for n in J: assert n in want or n in ('hips', 'spine_01', 'spine_02', 'chest') or np.abs((M[n] @ np.r_[J2[n], 1])[:3] - at[n]).max() < 1e-6, n      # (his arms, neck and head haven't moved)
    m['P'] = unpose(m, BN, M, Q); C = dict(w['C'], hip=w['C']['hip'] + V3(0, up, 0), thigh=w['C']['thigh'] + up); return dict(w, m=m, Q=Q, T=M, J=J2, C=C)
if __name__ == '__main__':
    X, MHF, out = sys.argv[1:4]; up = float(sys.argv[4] if len(sys.argv) > 4 else 7.5) / 100; name = 'hips%02d' % round(up * 1000); src = bake.ready(X, sources(X, MHF), SCAN); f0 = X + '/unpainted.pkl'
    if not os.path.exists(f0): pickle.dump(whole(OWN, src, lambda *a: None), open(f0, 'wb'))
    w = raised(pickle.load(open(f0, 'rb')), up); g = climb(up); lift = lambda T: [((c[0], c[1] + float(g(c[1])), c[2]), s, k) for c, s, k in T]; bake.FLUSH, bake.PALE = lift(bake.FLUSH), lift(bake.PALE)
    m, _ = bake.paint(w['m'], w['Q'], src, f'{X}/{name}'); w = dict(w, m=m); pickle.dump(w, open(f'{X}/{name}.pkl', 'wb')); glb.write(out, m, src[1], w['J'], w['PA'], w['T'], X, name)
    y = lambda n: round(100 * float((w['T'][n] @ np.r_[w['J'][n], 1])[1] - w['Q'][:, 1].min()), 1); print('hips above the floor', y('thigh_l'), 'knee', y('shin_l'), 'shoulder', y('upperarm_l'), '| height', round(100 * float(np.ptp(w['Q'][:, 1])), 1), '| triangles', len(m['F']), '| widths', {k: v for k, v in wide(w).items() if k in ('neck', 'shoulders', 'ribs')})
