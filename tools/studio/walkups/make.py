# THE SQUAD PAGE'S WALK-UPS (js/walkups.js): real people turning round, each in a mood of their own, as numbers: python3 make.py <folder for the .bvh files> -> js/walkups/moves.js
# A move: from stood with their back to you to stood facing you. Lengths are in legs, turns in degrees, 30 a second. What's kept: where the middle of the hips goes, how the hips, chest and
# head are turned, how each arm swings, and where and when each foot's down (which way it points as it lands, half way and as it leaves). js/walkups.js puts it on a body.
import json, sys, os
from take import *
src = sys.argv[1]; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')
# name: the recording, from and to (seconds)
MOVES = dict(
    cool=('91_23', 8.55, 11.2), lavish=('91_11', 6.95, 9.0), toocool=('91_12', 13.7, 16.7), sad=('91_13', 10.8, 13.0), quick=('91_17', 5.15, 7.1), march=('91_19', 6.75, 8.7), shy=('91_20', 10.3, 12.7),
    casual=('91_22', 7.5, 9.5), swagger=('91_28', 12.7, 15.0), normal=('91_31', 5.4, 7.7), macho=('91_33', 9.3, 11.9), careful=('91_35', 12.3, 14.5), strut=('91_30', 13.1, 15.3), jump=('91_53', 2.0, 4.3),
    stepup=('36_02', 2.6, 6.5), swivel=('36_02', 10.1, 13.2), twosteps=('36_02', 15.2, 19.2), slow=('36_03', 3.2, 6.6), brisk=('38_04', 2.2, 4.7), backin=('69_40', 2.6, 6.3))
def move(name, a, b):
    P, M, n = load(name, src); a, b = int(a * 60), min(n, int(b * 60)); L = np.mean([np.linalg.norm(P[s + 'Leg'] - P[s + 'UpLeg'], axis=1).mean() + np.linalg.norm(P[s + 'Foot'] - P[s + 'Leg'], axis=1).mean() for s in ('Left', 'Right')])
    l = P['LeftUpLeg'] - P['RightUpLeg']; yaw = soft(np.degrees(np.unwrap(np.arctan2(-l[:, 2], l[:, 0]))), .12); end = yaw[b - 8:b].mean(); e = np.radians(end); F = np.array([np.sin(e), 0, np.cos(e)]); S = np.array([np.cos(e), 0, -np.sin(e)])
    hip = (P['LeftUpLeg'] + P['RightUpLeg']) / 2 / L; o = np.mean([(P[s + 'ToeBase'][b - 8:b] / L).mean(0) for s in ('Left', 'Right')], 0); put = lambda p: np.stack([(p - o) @ S, p[:, 1], (p - o) @ F], 1)
    h = soft(put(hip), .1); high = np.median(h[:, 1]); t = {}; c = {}
    for k, j in (('p', 'Hips'), ('c', 'Spine1'), ('h', 'Head')):
        y, p, r = (soft(v, .14) for v in ypr(M[j])); y = y + 360 * np.round((yaw[a] - y[a]) / 360); t[k] = y; c[k + 'y'] = (y - yaw if k != 'p' else y - end); c[k + 'p'] = p - p[b - 10:b].mean(); c[k + 'r'] = r - r[b - 10:b].mean()
    c['cy'] -= c['cy'][b - 10:b].mean(); c['hy'] -= c['hy'][b - 10:b].mean(); c['py'] = yaw - end; c['x'], c['y'], c['z'] = h[:, 0], h[:, 1] - h[b - 10:b, 1].mean(), h[:, 2]
    # an arm in the chest's own frame: how far forward and out its top half is, how bent its elbow is, and the forearm across; from how it hangs at the end
    cy = np.radians(t['c']); G = lambda v: np.stack([v[:, 0] * np.cos(cy) - v[:, 2] * np.sin(cy), v[:, 1], v[:, 0] * np.sin(cy) + v[:, 2] * np.cos(cy)], 1)
    for s, q in (('Left', 1), ('Right', -1)):
        u, f = G(unit(P[s + 'ForeArm'] - P[s + 'Arm'])), G(unit(P[s + 'Hand'] - P[s + 'ForeArm'])); k = 'a' + s[0]
        for n_, v in (('f', np.arctan2(u[:, 2], -u[:, 1])), ('o', np.arctan2(u[:, 0] * q, np.hypot(u[:, 1], u[:, 2]))), ('e', np.arccos(np.clip((u * f).sum(1), -1, 1))), ('c', np.arctan2(-f[:, 0] * q, np.hypot(f[:, 1], f[:, 2])) + np.arctan2(u[:, 0] * q, np.hypot(u[:, 1], u[:, 2])))):
            v = soft(np.degrees(np.unwrap(v)), .12); c[k + n_] = v - v[b - 10:b].mean()
    fl = np.percentile(np.r_[P['LeftToeBase'][:, 1], P['RightToeBase'][:, 1]], 3) / L; feet = {}
    for s in ('Left', 'Right'):
        q = put(P[s + 'ToeBase'] / L); d = P[s + 'ToeBase'] - P[s + 'Foot']; fy = soft(np.degrees(np.unwrap(np.arctan2(d[:, 0], d[:, 2]))), .1) - end; fy += 360 * np.round((c['py'][b - 1] - fy[b - 1]) / 360); v = np.linalg.norm(np.gradient(soft(q, .08), axis=0), axis=1) * 60; on = (v < .5) & (q[:, 1] - fl < .07)
        for i in range(a, b - 6):      # (a hair's gap in a stance isn't a step)
            if on[i] and not on[i + 1] and on[i + 2:i + 7].any(): on[i + 1] = True
        R_, i = [], a
        while i < b:
            if not on[i]: i += 1; continue
            j = i
            while j < b and on[j]: j += 1
            if j - i >= 6: m = (i + j) // 2; R_.append([round((i - a) / 60, 3), round((j - a) / 60, 3), *[round(float(x), 3) for x in (q[i:j, 0].mean(), q[i:j, 2].mean())], *[round(float(fy[k])) for k in (i, m, j - 1)]])
            i = j
        feet[s[0]] = R_
    r = dict(n=len(range(a, b, 2)), feet=feet)
    for k, v in c.items(): g = 1000 if k in 'xyz' else 10; r[k] = [int(round(float(x) * g)) for x in v[a:b:2]]
    return r
out = {k: move(*v) for k, v in MOVES.items()}
j = '{\n' + ',\n'.join(f'{k}: ' + json.dumps(v, separators=(',', ':')).replace('"', '') for k, v in out.items()) + ' }'
os.makedirs(ROOT + '/js/walkups', exist_ok=True); open(ROOT + '/js/walkups/moves.js', 'w').write('// REAL PEOPLE TURNING ROUND, as numbers: made by tools/studio/walkups/make.py (which says whose), played by js/walkups.js. Nothing to change by hand.\n// Thousandths of a leg for places (x, y, z: the middle of the hips), tenths of a degree for turns, 30 a second. feet: [down, up, x, z, pointing as it lands, half way, as it goes].\nexport const MOVES = ' + j + ';\n')
for k, v in out.items(): print(k, v['n'] / 30, 'turns', v['py'][0] / 10, 'L', [(f[0], f[1], f[2], f[3], f[4], f[6]) for f in v['feet']['L']], 'R', [(f[0], f[1], f[2], f[3], f[4], f[6]) for f in v['feet']['R']])
