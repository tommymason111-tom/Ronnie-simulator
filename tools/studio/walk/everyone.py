# Do the same four movements fit everybody? Each of the sixteen's own arm, leg and body lengths (tools/rig/chars.json): python3 everyone.py <recordings> [--limits=limits.json]
import sys, os, json; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/..'); from tracks import *; from fit import *; import joints
kw = dict(x[2:].split('=', 1) for x in sys.argv[2:] if '=' in x); L = joints.limits(kw.get('limits')); A = json.load(open(HERE + '/../../rig/chars.json')); C, I = make(sys.argv[1])
for who, c in A.items():
    j = c.get('joints') if isinstance(c, dict) else None
    if not j: continue
    J = dict(thigh_l=j['hip'], shin_l=j['knee'], foot_l=j['ankle'], toe_l=j.get('ball', j['toe'])); p = Person(J); o = []; bad = set()
    for k, m in C.items():
        r = solve(p, m); a, b = dict(walk=(N, 2 * N), stop=(I['stop']['first'], len(m['hip'])), start=(0, I['start']['n'])).get(k, (0, len(m['hip']))); miss = 0
        for s, q in (('L', 1), ('R', -1)): h = r['H' + s]; t = r['K' + s]; miss = max(miss, float(np.abs(np.linalg.norm(r['F']['A' + s] - t, axis=1) - p.shin)[a:b].max())); o.append((k, float(r['knee' + s][a:b].min()), float(r['knee' + s][a:b].max()), 1000 * miss, 1000 * float(r['F']['low' + s][a:b].min())))
        P = {x: r[x][a:b] for x in ('pelvis', 'chest', 'head', 'uArmL', 'lArmL', 'uArmR', 'lArmR', 'handL', 'handR')}
        for s, q in (('L', 1), ('R', -1)): t = lambda n: p.J[n + '_l'] * [q, 1, 1]; h0 = ry(4. * q) @ LF; P['uLeg' + s] = r['uLeg' + s][a:b] @ bases(t('shin') - t('thigh'), h0) @ bases(-UP, LF).T; P['lLeg' + s] = r['lLeg' + s][a:b] @ bases(t('foot') - t('shin'), h0) @ bases(-UP, LF).T; fb = ry(q * p.splay); P['foot' + s] = r['foot' + s][a:b] @ fb; P['toe' + s] = r['toe' + s][a:b] @ fb
        bad |= {(k, x['joint'], x['move'], x['over_max'] and f"max +{x['over_max']}" or f"easy +{x['over_easy']}") for x in joints.check(joints.angles(P), L) if x['verdict'] != 'ok' and not x['joint'].startswith(('ankle', 'toes'))} | {(k, x['joint'], x['move'], f"max +{x['over_max']}") for x in joints.check(joints.angles(P), L) if x['verdict'] == 'max'}
    print(f"{who:<8} leg {100 * p.leg:.0f} cm, stride {100 * I['stride'] * p.leg:.0f} cm, {I['stride'] * p.leg * FPS / N:.2f} m/s | knees {min(x[1] for x in o):.0f} to {max(x[2] for x in o):.0f} | foot off where it should be {max(x[3] for x in o):.1f} mm, under the floor {max(0., -min(x[4] for x in o)):.1f} mm | outside: {sorted(bad) or 'nothing'}")
