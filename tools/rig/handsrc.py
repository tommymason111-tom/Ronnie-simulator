# A character's own hands at full detail (the owner, 2026-12-12: "reconstruct the hands and fingers rather than attempting
# to patch fundamentally broken geometry ... preserve character-specific hand sizes, skin tones and proportions"): the
# game model's hands are its scan's hands cut down to ~200 triangles a hand (12-17mm edges: two or three rings to a
# finger's segment, nothing to bend round), while the full-quality model they were cut from (out/Completed_Characters)
# has the same hands at ~1.5mm. This lines the full-quality model up on the game one (the same surface: it was made from
# it) and hands back each of its hands in the game's frame, with their texture coordinates in the game's picture.
#   load_game(path) -> dict(P, N, UV, T, js, binb)
#   load_full(path) -> dict(P, UV, T, mat) (UV already in the game's atlas: head left half, body right)
#   align(full, game, joints, side) -> 4x4 similarity taking the full model's points onto the game's, fitted on that arm
import json, os, sys
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(__file__))
import rig_character as RC

FULL = {'ronnie': 'Ronnie', 'connor': 'Connor', 'ethan': 'Ethan', 'ben': 'Ben', 'chloe': 'Chloe', 'ian': 'Ian', 'alfie': 'Alfie',
        'aidanw': 'Aidan_W', 'harry': 'Harry', 'aidan': 'Aidan_O', 'noah': 'Noah', 'oliver': 'Oliver', 'dylan': 'Dylan'}
FULL_DIR = '/home/claude/out/Completed_Characters'


def load_game(path):
    js, binb = RC.read_glb(path); pr = js['meshes'][0]['primitives'][0]; A = pr['attributes']
    return dict(P=RC.accessor(js, binb, A['POSITION']).astype(float), N=RC.accessor(js, binb, A['NORMAL']).astype(float), UV=RC.accessor(js, binb, A['TEXCOORD_0']).astype(float),
                T=RC.accessor(js, binb, pr['indices']).astype(np.int64).reshape(-1, 3), js=js, binb=binb)


def load_full(path):
    js, binb = RC.read_glb(path); Ps, UVs, Ts, M = [], [], [], []; off = 0
    names = [m.get('name', '') for m in js['materials']]
    for m in js['meshes']:
        for pr in m['primitives']:
            P = RC.accessor(js, binb, pr['attributes']['POSITION']).astype(float); UV = RC.accessor(js, binb, pr['attributes']['TEXCOORD_0']).astype(float)
            T = RC.accessor(js, binb, pr['indices']).astype(np.int64).reshape(-1, 3)
            head = names[pr['material']].endswith('head_mat')
            UVa = np.c_[(UV[:, 0] % 1) * 0.5 + (0.0 if head else 0.5), UV[:, 1]]      # (the game's atlas: make_ingame.py, head left, body right)
            Ps.append(P); UVs.append(UVa); Ts.append(T + off); M.append(np.full(len(T), 1 if head else 0)); off += len(P)
    return dict(P=np.concatenate(Ps), UV=np.concatenate(UVs), T=np.concatenate(Ts), mat=np.concatenate(M))


def rot_y(a):
    c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def similarity(A, B):
    """Umeyama: s, R, t with B ~ s R A + t"""
    ma, mb = A.mean(0), B.mean(0); a, b = A - ma, B - mb; U, S, Vt = np.linalg.svd(b.T @ a / len(A)); d = np.sign(np.linalg.det(U @ Vt))
    D = np.diag([1, 1, d]); R = U @ D @ Vt; s = (S * np.diag(D)).sum() / (a ** 2).sum(1).mean(); t = mb - s * R @ ma; return s, R, t


def align(full, game, J, side):
    """The full model onto the game one: turned to face the same way and sized as a whole first, then fitted (ICP) on the
    arm on that side, from the elbow out (the hand lies where the game model's does to well under a millimetre)"""
    PF, PG = full['P'], game['P']; hG = PG[:, 1].max(); hF = PF[:, 1].max() - PF[:, 1].min(); s0 = hG / hF
    best = None
    for a in (-np.pi / 2,):      # (the full models face +x, the game +z (make_ingame.py))
        R0 = rot_y(a); Q = (PF - [0, PF[:, 1].min(), 0]) @ R0.T * s0
        # (centred on the game's middle in x and z)
        Q[:, [0, 2]] += (PG[:, [0, 2]].mean(0) - Q[:, [0, 2]].mean(0))
        d, _ = cKDTree(PG[::7]).query(Q[::25]); e = np.median(d)
        if best is None or e < best[0]: best = (e, R0, Q)
    _, R0, Q = best
    M = np.eye(4); M[:3, :3] = R0 * s0; M[:3, 3] = Q[0] - M[:3, :3] @ PF[0]      # (Q is an affine map of P: exact)
    sx = 1 if side == 'l' else -1; el = np.array(J['elbow']) * [sx, 1, 1]; tip = np.array(J['tip']) * [sx, 1, 1]; ax = (tip - el) / np.linalg.norm(tip - el)
    sel = lambda P: np.where(((P - el) @ ax > -0.02) & (np.linalg.norm((P - el) - np.outer((P - el) @ ax, ax), axis=1) < 0.14))[0]
    # (the game's points lie on the scan's surface (it was cut down from it), the full model's are a millimetre apart on it:
    # so each game point is paired with the nearest full one, never the other way round)
    gi = sel(PG); G0 = PG[gi]
    for it in range(40):
        Q = PF @ M[:3, :3].T + M[:3, 3]; fi = sel(Q); kt = cKDTree(Q[fi])
        d, j = kt.query(G0); keep = d < max(0.002, np.percentile(d, 85))
        s, R, t = similarity(Q[fi][j[keep]], G0[keep]); D = np.eye(4); D[:3, :3] = s * R; D[:3, 3] = t; M = D @ M
        if abs(s - 1) < 1e-6 and np.linalg.norm(t) < 1e-6: break
    Q = PF @ M[:3, :3].T + M[:3, 3]; fi = sel(Q); d, _ = cKDTree(Q[fi]).query(G0)
    return M, float(np.median(d)), float(np.percentile(d, 95))


if __name__ == '__main__':
    ROOT = RC.ROOT; C = json.load(open(os.path.join(ROOT, 'tools/rig/chars.json')))
    for who in (sys.argv[1].split(',') if len(sys.argv) > 1 else FULL):
        G = load_game(os.path.join(ROOT, C[who]['src'])); F = load_full(f'{FULL_DIR}/{FULL[who]}/{FULL[who]}_Final.glb')
        for s in ('l', 'r'):
            M, med, p95 = align(F, G, C[who]['joints'], s); print(who, s, 'fit: median %.2fmm, 95%% %.2fmm, scale %.4f' % (med * 1000, p95 * 1000, np.cbrt(np.linalg.det(M[:3, :3]))))
