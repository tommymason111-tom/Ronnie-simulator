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
RAISE = dict(max=(170, 170, 40, 50), easy=(90, 120, 25, 30))      # (how far an arm lifts: out to the side, ahead, across the body, behind; between two of those, in between: from the table's raise_side and raise_forward)
def raised(d, q, L):
    """how far a hanging arm is lifted, and how far past what a shoulder does that way"""
    up = deg(np.arccos(np.clip(-d[:, 1], -1, 1))); way = deg(np.arctan2(d[:, 2], d[:, 0] * q)) % 360; t = way / 90; i = t.astype(int) % 4; f = t - np.floor(t); S = L['shoulder']; T = {k: (S['raise_side'][k][1], S['raise_forward'][k][1], max(-S['raise_side'][k][0], RAISE[k][2]), -S['raise_forward'][k][0]) for k in ('easy', 'max')}; lim = {k: np.array(v, float)[i] * (1 - f) + np.array(v, float)[(i + 1) % 4] * f for k, v in T.items()}; return dict(v=up, way=way, easy=lim['easy'], max=lim['max'])
def hinged(R, f, s, back=1):
    """a bent elbow or knee says which way its limb above is really rolled: how far round that is from how the limb above was turned (degrees), all of it past 25 degrees of bend, none by 10"""
    d = R @ DOWN; b = deg(np.arccos(np.clip(-d[:, 1], -1, 1))); a = np.arctan2(d[:, 0], d[:, 2] * back); k = np.clip((b - 10) / 15, 0, 1); return np.where(b < 10, 0, a) * k * k * (3 - 2 * k), b
def angles(P, R=None, G=None, L=None):
    """P: part -> n x 3 x 3, each turned from the T-pose (straight-limbed: everybody.py zero). Everything is measured from standing straight, arms by the sides, palms to the thighs.
    An upper arm's and a thigh's roll are what the elbow's and knee's bend need of them; off_its_hinge is how far sideways the elbow or knee looks bent, the limb above it not turned to match"""
    L = L or limits(); rel = lambda a, b: np.swapaxes(a, 1, 2) @ b; o = {}; b, s, t = tipped(rel(P['pelvis'], P['chest'])); o['spine'] = dict(bend=b, side=s, turn=t); b, s, t = tipped(rel(P['chest'], P['head'])); o['neck'] = dict(bend=b, side=s, turn=t); Ry = lambda a: Ro.from_rotvec(np.outer(a, Y)).as_matrix()
    for S, q in (('L', 1), ('R', -1)):
        H = Ro.from_rotvec([0, 0, q * np.pi / 2]).as_matrix(); U, F = P['uArm' + S] @ H, P['lArm' + S] @ H; M = rel(P['chest'], U); d = M @ DOWN; f, s, _ = ball(rel(U, F), q); a, bent = hinged(rel(U, F), f, s); U2 = U @ Ry(a); _, _, r = ball(rel(P['chest'], U2), q); e = np.where(a != 0, np.where(np.abs(a) > 0, bent, f), np.where(f < -150, f + 360, f)); k = np.clip((bent - 10) / 15, 0, 1); e = np.where(bent < 10, f, np.where(bent > 25, bent, f * (1 - k) + bent * k)); o['shoulder ' + S] = dict(**{'raise': raised(d, q, L)}, roll=np.where(d[:, 1] > .87, np.nan, r)); o['elbow ' + S] = dict(bend=e, off_its_hinge=s)
        if 'hand' + S in P: N = P['hand' + S] @ H; _, _, r1 = ball(rel(U2, F), q); r, _ = twist(rel(F, N), DOWN); d = rel(N, F) @ DOWN; o['forearm ' + S] = dict(roll=(r1 + r * q + 180) % 360 - 180); t = deg(np.arccos(np.clip(-d[:, 1], -1, 1))) / np.maximum(1e-9, np.hypot(d[:, 0], d[:, 2])); o['wrist ' + S] = dict(bend=t * d[:, 0] * q, side=t * d[:, 2])      # (how far it's bent altogether, shared out by which way)
        M = rel(P['uLeg' + S], P['lLeg' + S]); f, s, _ = ball(M, q); a, bent = hinged(M, f, s, -1); f2, s2, _ = ball(rel(P['pelvis'], P['uLeg' + S]), q); _, _, r = ball(rel(P['pelvis'], P['uLeg' + S] @ Ry(-a)), q); k = np.clip((bent - 10) / 15, 0, 1); wrong = (np.abs(r) > 150) & (bent > 10); o['hip ' + S] = dict(bend=f2, side=s2, roll=np.where(wrong, np.nan, -r)); o['knee ' + S] = dict(bend=np.where(wrong, -bent, np.where(bent < 10, -f, np.where(bent > 25, bent, -f * (1 - k) + bent * k))), off_its_hinge=np.where(wrong, 0, s))      # (a leg turned right round: that's a knee bent backwards)
        if 'foot' + S in P: M = rel(P['lLeg' + S], P['foot' + S]); d = M @ Z; o['ankle ' + S] = dict(bend=deg(np.arctan2(d[:, 1], np.hypot(d[:, 0], d[:, 2]))), side=-q * tipped(M)[1])
        if 'toe' + S in P: d = rel(P['foot' + S], P['toe' + S]) @ Z; o['toes ' + S] = dict(bend=deg(np.arctan2(d[:, 1], d[:, 2])))
    if G: import everybody; o.update(everybody.digits(G, R))
    return o
HINGE = dict(easy=[-12, 12], max=[-20, 20])      # (a hinge with this much sideways in it reads as broken)
def over(v, t):
    """degrees past easy and past max, picture by picture"""
    if isinstance(v, dict): return v['v'], np.maximum(0, v['v'] - v['easy']), np.maximum(0, v['v'] - v['max'])
    v = np.nan_to_num(v, nan=(t['easy'][0] + t['easy'][1]) / 2); return v, *(np.maximum(0, np.maximum(t[k][0] - v, v - t[k][1])) for k in ('easy', 'max'))
def give(mv, m, v, t):
    """an upper arm turns further out the higher it's lifted (the table's out_with_arm_level): its roll less what that adds"""
    if isinstance(v, dict) or 'out_with_arm_level' not in t: return v
    return np.where(v < 0, np.minimum(0, v + (t['max'][0] - t['out_with_arm_level']) * np.clip(mv['raise']['v'] / 90, 0, 1)), v)
def check(A, L):
    """one line a joint's move: how low, how high, how far outside easy and max (degrees), and in which picture. The worst first"""
    o = []
    for j, mv in A.items():
        for m, v in mv.items():
            t = HINGE if m == 'off_its_hinge' else dict(easy=[0, 0], max=[0, 0]) if isinstance(v, dict) else L[j.split()[0]][m]; x, e, k = over(give(mv, m, v, t), t); x = v['v'] if isinstance(v, dict) else np.where(np.isnan(v), x, v); at = int((k * 1000 + e).argmax()) if e.max() > 0 else int(x.argmax()); lim = {n: [0, round(float(v[n][at]))] if isinstance(v, dict) else t[n] for n in ('easy', 'max')}; lo, hi = float(x.min()), float(x.max()); room = min(lo - lim['easy'][0], lim['easy'][1] - hi); o.append(dict(joint=j, move=m, low=round(lo, 1), high=round(hi, 1), angle=round(float(x[at]), 1), easy=lim['easy'], max=lim['max'], over_easy=round(float(e.max()), 1), over_max=round(float(k.max()), 1), share_max=round(float((k > .05).mean()), 3), room=round(room, 1), at=at, verdict='max' if k.max() > .05 else 'easy' if e.max() > .05 else 'ok'))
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
    for n, P in read(a[0], kw.get('clip')).items(): r = check(angles(P, L=L), L); k = [x for x in r if x['verdict'] != 'ok']; bad += sum(x['verdict'] == 'max' for x in r); print(f"== {n}: {len(k)} of {len(r)} moves outside easy, {sum(x['verdict'] == 'max' for x in r)} outside max"); print('\n'.join(lines(r if '--all' in sys.argv else k or r[:3])))
    sys.exit(1 if bad else 0)
