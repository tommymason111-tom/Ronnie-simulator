# HOW FAR EVERY JOINT BENDS in a movement, against the table for everybody (tools/rig/limits.json: easy = ordinary moves, max = never past).
#   python3 joints.py <clip.json> [--limits=<limits.json>] [--clip=<name>] [--all]
# clip.json is any of these; every turn is a quaternion [x, y, z, w] away from the T-pose, in the world, so it's the same for all sixteen people and every emote:
#   - what capture.mjs records from the game: {who, fps, parts: {pelvis: [[x,y,z,w], ...], chest, head, uArmL, lArmL, handL, uLegL, lLegL, footL, toeL, ... R}}
#   - a file of clips as assets/anim/clips.json has them (hands there are turned from the forearm: it knows)
# From another script: angles(parts) -> {joint: {move: degrees, picture by picture}}, check(angles, limits) -> the list, the worst first.
import json, os, sys, numpy as np
from scipy.spatial.transform import Rotation as Ro
HERE = os.path.dirname(os.path.abspath(__file__)); DOWN = np.array([0, -1., 0]); X, Y, Z = np.eye(3); deg = np.degrees
def twist(R, ax):
    """how far R rolls about ax, and what's left of it"""
    q = Ro.from_matrix(R).as_quat(); a = 2 * np.arctan2(q[:, :3] @ ax, q[:, 3]); a = (a + np.pi) % (2 * np.pi) - np.pi; return deg(a), R @ np.swapaxes(Ro.from_rotvec(np.outer(a, ax)).as_matrix(), 1, 2)
def ball(R, q):
    """a limb hanging down from a ball joint: raised forward, raised out to its own side, rolled inwards"""
    d = R @ DOWN; f, s = deg(np.arctan2(d[:, 2], -d[:, 1])), deg(np.arcsin(np.clip(d[:, 0] * q, -1, 1))); f = np.where(np.abs(s) > 75, 0, f); c = np.cross(np.repeat(DOWN[None], len(d), 0), d); w = np.linalg.norm(c, axis=1, keepdims=True); S = Ro.from_rotvec(np.where(w > 1e-6, c / np.maximum(w, 1e-9), 0) * np.arctan2(w, (d @ DOWN)[:, None])).as_matrix(); r, _ = twist(np.swapaxes(S, 1, 2) @ R, DOWN); return f, s, r * q
def tipped(R): e = Ro.from_matrix(R).as_euler('YXZ', degrees=True); return e[:, 1], e[:, 2], e[:, 0]      # (bent forward, to the side, turned)
def angles(P):
    """P: part -> n x 3 x 3, each turned from the T-pose. Everything is measured from standing straight, arms by the sides, palms to the thighs"""
    rel = lambda a, b: np.swapaxes(a, 1, 2) @ b; o = {}; b, s, t = tipped(rel(P['pelvis'], P['chest'])); o['spine'] = dict(bend=b, side=s, turn=t); b, s, t = tipped(rel(P['chest'], P['head'])); o['neck'] = dict(bend=b, side=s, turn=t)
    for S, q in (('L', 1), ('R', -1)):
        H = Ro.from_rotvec([0, 0, q * np.pi / 2]).as_matrix(); U, F = P['uArm' + S] @ H, P['lArm' + S] @ H; f, s, r = ball(rel(P['chest'], U), q); o['shoulder ' + S] = dict(raise_forward=f, raise_side=s, roll=r); f, s, r = ball(rel(U, F), q); o['elbow ' + S] = dict(bend=np.where(f < -150, f + 360, f), off_its_hinge=s); roll = r
        if 'hand' + S in P: r, W = twist(rel(F, P['hand' + S] @ H), DOWN); d = W @ DOWN; o['forearm ' + S] = dict(roll=roll + r * q); o['wrist ' + S] = dict(bend=deg(np.arctan2(-d[:, 0] * q, -d[:, 1])), side=-deg(np.arcsin(np.clip(d[:, 2], -1, 1))))
        f, s, r = ball(rel(P['pelvis'], P['uLeg' + S]), q); o['hip ' + S] = dict(bend=f, side=s, roll=-r); f, s, r = ball(rel(P['uLeg' + S], P['lLeg' + S]), q); o['knee ' + S] = dict(bend=-f, off_its_hinge=s)
        if 'foot' + S in P: M = rel(P['lLeg' + S], P['foot' + S]); d = M @ Z; o['ankle ' + S] = dict(bend=deg(np.arctan2(d[:, 1], np.hypot(d[:, 0], d[:, 2]))), side=-q * tipped(M)[1])
        if 'toe' + S in P: d = rel(P['foot' + S], P['toe' + S]) @ Z; o['toes ' + S] = dict(bend=deg(np.arctan2(d[:, 1], d[:, 2])))
        for k in ('index', 'middle', 'ring', 'little'):      # (fingers, when they're there: each bone's curl from the one before, towards the palm)
            for i, (n, up) in enumerate((('finger_knuckle', 'hand'), ('finger_middle', k + '1'), ('finger_end', k + '2'))):
                if k + str(i + 1) + S in P and up + S in P: M = np.swapaxes(H[None], 1, 2) @ rel(P[up + S], P[k + str(i + 1) + S]) @ H; d = M @ DOWN; o[f'{n} {k} {S}'] = dict(bend=deg(np.arctan2(-d[:, 0] * q, -d[:, 1])))
    return o
HINGE = dict(easy=[-12, 12], max=[-20, 20])      # (a hinge with this much sideways in it reads as broken)
def check(A, L):
    """one line a joint's move: how low, how high, how far outside easy and max (degrees), and in which picture. The worst first"""
    o = []
    for j, mv in A.items():
        for m, v in mv.items():
            t = HINGE if m == 'off_its_hinge' else L[j.split()[0]][m]; lo, hi = float(v.min()), float(v.max()); past = lambda r: max(r[0] - lo, hi - r[1], 0.); k = 'max' if past(t['max']) > .05 else 'easy' if past(t['easy']) > .05 else 'ok'; at = int(v.argmin() if t['easy'][0] - lo > hi - t['easy'][1] else v.argmax()); room = min(lo - t['easy'][0], t['easy'][1] - hi); o.append(dict(joint=j, move=m, low=round(lo, 1), high=round(hi, 1), easy=t['easy'], max=t['max'], over_easy=round(past(t['easy']), 1), over_max=round(past(t['max']), 1), room=round(room, 1), at=at, verdict=k))
    return sorted(o, key=lambda x: (-x['over_max'], -x['over_easy'], x['room']))
def mats(q): return Ro.from_quat(np.asarray(q, float).reshape(-1, 4)).as_matrix()
def read(path, only=None):
    """name -> parts, from either kind of file"""
    d = json.load(open(path)); o = {}
    if 'clips' in d:
        for n, c in d['clips'].items():
            if only and n != only: continue
            P = {k: mats(v) for k, v in c.items() if isinstance(v, list) and k != 'root' and len(v) == 4 * c['n']}; [P.__setitem__(k, P['lArm' + k[-1]] @ P[k]) for k in ('handL', 'handR') if k in P]; o[n] = P
    else: o[d.get('name') or d.get('who') or 'clip'] = {k: mats(v) for k, v in d['parts'].items()}
    return o
def limits(path=None):
    for p in (path, HERE + '/../rig/limits.json', os.environ.get('LIMITS')):
        if p and os.path.exists(p): return json.load(open(p))
    sys.exit('no limits.json: --limits=<file>')
def lines(o, n=None): return [f"{x['joint']:<22}{x['move']:<14}{x['low']:>7} to {x['high']:>6}   easy {str(x['easy']):<11} max {str(x['max']):<11} " + ('ok' if x['verdict'] == 'ok' else f"PAST {x['verdict'].upper()} by {x['over_max'] or x['over_easy']} in picture {x['at']}") for x in o[:n]]
if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; kw = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--') and '=' in x); L = limits(kw.get('limits')); bad = 0
    for n, P in read(a[0], kw.get('clip')).items(): r = check(angles(P), L); k = [x for x in r if x['verdict'] != 'ok']; bad += sum(x['verdict'] == 'max' for x in r); print(f"== {n}: {len(k)} of {len(r)} moves outside easy, {sum(x['verdict'] == 'max' for x in r)} outside max"); print('\n'.join(lines(r if '--all' in sys.argv else k or r[:3])))
    sys.exit(1 if bad else 0)
