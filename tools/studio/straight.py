# Is the check right on everybody? Known bends put on each person's own body in the game, and read back two ways: from the bones, and from the skin alone. everybody.mjs check runs it.
#   python3 straight.py build <geo.json> -> their poses;  python3 straight.py read <dir> -> the table
import sys, json, glob, numpy as np; from scipy.spatial.transform import Rotation as Ro; from everybody import *; import joints
W = [dict(L={}, R={}), dict(L=dict(elbow=60, out=18, forearm=20, wrist=35, hip=30, knee=60, ankle=10, knuckle=45, middle=60, end=30, thumb_out=30, thumb_across=15, thumb_knuckle=25, thumb_end=40), R=dict(elbow=100, out=25, forearm=-25, wrist=-30, wrist_side=12, hip=60, knee=100, ankle=-20, knuckle=70, middle=85, end=45, thumb_out=20, thumb_across=30, thumb_knuckle=45, thumb_end=20)), dict(L=dict(elbow=20, out=40, **{'raise': 0}, knee=15, knuckle=20, middle=25, end=12, thumb_out=45, wrist=-15), R=dict(elbow=130, out=10, knee=30, hip=20, knuckle=-10, middle=5, end=3, wrist=10, forearm=50, thumb_out=10, thumb_across=5)), dict(L=dict(out=60), R=dict(out=60))]      # (the last: everything straight, the arms held off, to be looked at: PICS=1)
SEE = {'elbow': ('elbow', 'bend'), 'forearm': ('forearm', 'roll'), 'wrist': ('wrist', 'bend'), 'wrist_side': ('wrist', 'side'), 'hip': ('hip', 'bend'), 'knee': ('knee', 'bend'), 'ankle': ('ankle', 'bend'), 'thumb_out': ('thumb_base', 'out'), 'thumb_across': ('thumb_base', 'across'), 'thumb_knuckle': ('thumb_knuckle', 'bend'), 'thumb_end': ('thumb_end', 'bend')}
def fit(A, B): a, b = A - A.mean(0), B - B.mean(0); return Ro.align_vectors(b, a)[0].as_matrix()
if sys.argv[1] == 'build': G = json.load(open(sys.argv[2])); json.dump([build(G, w) for w in W], sys.stdout); sys.exit()
rows = []
for f in sorted(glob.glob(sys.argv[2] + '/geo_*.json')):
    G = json.load(open(f)); T = json.load(open(f.replace('geo_', 'put_'))); who = G['who']; Q = np.array(T['turns'], float).reshape(-1, 47, 4); A = joints.angles(*parts(G, Q), G); worst = {}
    for i, w in enumerate(W):
        for S in 'LR':
            for k, v in w[S].items():
                for j, m in ([(f'finger_{k} {d} {S}'.replace('_knuckle', '_knuckle'), 'bend') for d in DIG[1:]] if k in ('knuckle', 'middle', 'end') else [(SEE[k][0] + ' ' + S, SEE[k][1])] if k in SEE else []): e = float(A[j][m][i] - v); key = j.split()[0] + ' ' + m; worst[key] = max(worst.get(key, 0), abs(e), key=abs)
    sk = [{k: [np.array(x).reshape(-1, 3) for x in v] for k, v in s.items() if not k.startswith('whole')} for s in T['skin']]; whole = {k[6:]: np.array(v[0]).reshape(-1, 3) for k, v in T['skin'][0].items() if k.startswith('whole')}; seen = {}      # (the skin's own turn: how far each limb's skin has bent from the one before, against pose 0)
    for i in (1, 2):
        R = {k: fit(*v) for k, v in sk[i].items()}; 
        for n, a, b, want in (('elbow', 'upperarm_l', 'forearm_l', W[i]['L']['elbow']), ('wrist', 'forearm_l', 'hand_l', abs(W[i]['L']['wrist'])), ('knee', 'thigh_l', 'shin_l', W[i]['L']['knee'])):
            C = zero(G); d = {'upperarm_l': X, 'forearm_l': X, 'hand_l': X, 'thigh_l': DOWN, 'shin_l': DOWN}[a]; c = {'upperarm_l': 'uArmL', 'forearm_l': 'lArmL', 'hand_l': 'handL', 'thigh_l': 'uLegL', 'shin_l': 'lLegL'}; got = deg(np.arccos(clip1((R[a] @ C[c[a]] @ d) @ (R[b] @ C[c[b]] @ d)))); seen[n] = max(seen.get(n, 0), got - want, key=abs)
    p = lambda k: np.array(G['parts'][k]['a']); wr = np.array(G['hand']['L']['wrist']); an = np.array(G['foot']['L']['ankle']); o = {}      # (the rest pose: how bent it was made, by its joints and by the middle of its skin, and how far each joint is from the middle of the limb)
    for n, k, (a, b, c), ax, q in (('elbow', 'arm', (p('uArmL'), p('lArmL'), wr), 0, 1), ('knee', 'leg', (p('uLegL'), p('lLegL'), an), 1, -1)):
        L = np.array(G['line'][k]); sl = lambda a, b: np.degrees(np.arctan((b[2] - a[2]) / abs(b[ax] - a[ax]))); u, v, off = skinline(L, ax); o[n] = q * (sl(b, c) - sl(a, b)); o[n + '_skin'] = q * (v - u); o[n + '_off'] = 100 * (b[2] - off)
    rows.append((who, worst, seen, o)); json.dump(dict(who=who, worst=worst, skin=seen, rest={k: round(float(v), 1) for k, v in o.items()}), open(f.replace('geo_', 'check_'), 'w'))
print('who       put on and read back: the most out, degrees (bones)                                    | from the skin: elbow wrist knee | as made, by joints and by skin: elbow, knee | joint ahead of the middle, cm: elbow knee')
for who, w, s, o in rows: t = sorted(w.items(), key=lambda x: -x[1])[:3]; print(f"{who:<9}" + ', '.join(f'{k} {v:.2f}' for k, v in t).ljust(88), '|', ' '.join(f'{s[k]:5.1f}' for k in ('elbow', 'wrist', 'knee')), '|', ' '.join(f"{o.get(k, np.nan):6.1f}" for k in ('elbow', 'elbow_skin', 'knee', 'knee_skin')), '|', f"{o['elbow_off']:5.1f} {o['knee_off']:5.1f}")
