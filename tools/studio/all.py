# Everybody's captured clips against the limits: python3 all.py <dir> [out folder]. Reads what everybody.mjs clips wrote; all.json has every move that goes past what's easy: person, clip, joint, worst angle, limit, how long it's over.
import sys, json, glob, numpy as np, joints; from everybody import *
D, L = sys.argv[1], joints.limits(); rows, seen, thumbs = [], {}, {}
for f in sorted(glob.glob(D + '/clips_*.json')) + sorted(glob.glob(D + '/guns_*.json')):
    J = json.load(open(f)); who = J['who']; G = json.load(open(f'{D}/geo_{who}.json')); odd = {S: hand(G, S)[1]['odd'] for S in 'LR'}; A16 = np.fromfile(f.replace('.json', '.i16'), np.int16).reshape(-1, 47, 4).astype(float)
    for c, m in J['clips'].items():
        Q = A16[m['at']:m['at'] + m['n']]
        if len(Q) < 2: print('nothing in', who, c); continue
        A = joints.angles(*parts(G, Q), G, L); seen[who] = seen.get(who, 0) + 1; thumbs[who] = [S for S in 'LR' if odd[S]]
        for x in joints.check(A, L):
            if x['verdict'] == 'ok': continue
            v = A[x['joint']][x['move']]; t = joints.HINGE if x['move'] == 'off_its_hinge' else dict(easy=[0, 0], max=[0, 0]) if isinstance(v, dict) else L[x['joint'].split()[0]][x['move']]; _, e, k = joints.over(v, t); r = dict(person=who, clip=c, move=m['label'], kind=m['kind'], holding=m.get('held', ''), joint=x['joint'], way=x['move'], worst=x['angle'], easy=x['easy'], max=x['max'], past_easy=x['over_easy'], past_max=x['over_max'], secs_past_max=round(float((k > .05).sum()) / J['fps'], 2), secs_past_easy=round(float((e > .05).sum()) / J['fps'], 2), secs=round(len(Q) / J['fps'], 2), at=round(x['at'] / J['fps'], 2)); 
            if x['joint'].startswith('shoulder') and x['move'] == 'raise': r['which_way'] = round(float(v['way'][x['at']])); 
            if x['joint'].split()[0] in ('thumb_base', 'thumb_knuckle') and odd[x['joint'][-1]]: r['trust'] = False      # (a thumb whose knuckle's in the wrong place in the model: what its first two joints do can't be told)
            if x['joint'].startswith('shoulder') and x['move'] == 'roll' and -100 <= r['worst'] < -70 and A[x['joint']]['raise']['v'][x['at']] > 60: r['tight'] = True      # (an arm up at shoulder height really does turn out this far: the table's 70 is for an arm down by the side)
            rows.append(r)
rows.sort(key=lambda r: (-r['past_max'], -r['past_easy']))
if len(sys.argv) > 2: json.dump(dict(limits='tools/rig/limits.json', people=seen, thumbs_not_trusted={k: v for k, v in thumbs.items() if v}, faults=rows), open(sys.argv[2] + '/all.json', 'w'), separators=(',', ':')); print(len(rows), 'lines,', sum(r['past_max'] > 0 for r in rows), 'past max')
else:
    from collections import defaultdict; g = defaultdict(list)
    for r in rows:
        if r['past_max'] > 0: g[r['joint'][:-2] if r['joint'][-2:] in (' L', ' R') else r['joint'], r['way']].append(r)
    for k, v in sorted(g.items(), key=lambda x: -len(x[1])): print(f"{k[0]:<22}{k[1]:<14}{len(v):>5} past max, worst {v[0]['worst']:7.1f} (max {v[0]['max']}) {v[0]['person']} {v[0]['clip']:<20} usual {np.median([r['past_max'] for r in v]):5.1f} over; clips {sorted({r['clip'] for r in v})[:6]}")
