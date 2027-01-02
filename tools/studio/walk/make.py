# TOMMY'S STAND AND WALK, all of it: python3 make.py <recordings> <body.glb> <out> [--hands=relaxed.json] [--limits=limits.json] [--clothes=clothes.npz: the arms kept clear of his clothes, not only his skin] [--shoe=-.048,.198: where the sole touches at the heel and at the tip, from the ankle, metres: Tommy's] [--give=.006,.018: how far his arms may sink into his clothes, walking and standing, metres: less for close trousers, below 0 for room]
# Out: tracks.json (the four movements, clips.json's form), <name>.f32 (every bone, 60 pictures a second, for stage.mjs) and film.json (which picture of which follows which), and what was measured, printed.
import os, sys, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/..')
from tracks import *; from fit import *; from glb import load; from wear import *; from clear import clear, gaps; import joints
kw = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--') and '=' in x); src, body, out = [x for x in sys.argv[1:] if not x.startswith('--')]; np.set_printoptions(linewidth=200, precision=1, suppress=True)
hands = json.load(open(kw['hands'])) if kw.get('hands') and os.path.exists(kw['hands']) else None; g = load(body); g['cloth'] = dict(np.load(kw['clothes'])) if kw.get('clothes') else None; g['give'] = [float(x) for x in kw.get('give', '.006,.018').split(',')]; p = Person(g['J'], *(float(x) for x in kw.get('shoe', '-.048,.198').split(','))); C, I = make(src)
for c in C.values(): c['hang'] = {s: dict(roll=hands[k]['forearm']['roll'], **hands[k]['wrist']) for s, k in (('L', 'left'), ('R', 'right'))} if hands else {}
if not hands: [c.pop('hang') for c in C.values()]
def back(M, s, q): J = g['J']; b = unit(np.cross(J['index_01_' + s] - J['little_01_' + s], J['middle_01_' + s] - J['hand_' + s])) * q; w = M[g['names'].index('hand_' + s), :, :3] @ b; w = w * np.sign(w[0] * q); return float(np.degrees(np.arctan2(w[2], w[0] * q)))
want = {s: c_['roll'] for s, c_ in C['stand']['hang'].items()} if hands else {}
for _ in range(3 * bool(hands)):      # (this body's own hand sits a little turned on its forearm: the forearm's roll is set so the back of the hand really comes that far round, standing)
    m = wear(g, solve(p, C['stand']), C['stand']['breath'], hands)[0]
    for s, q in (('L', 1), ('R', -1)): d = want[s] - back(m, s.lower(), q); [c['hang'][s].__setitem__('roll', c['hang'][s]['roll'] + d) for c in C.values()]
g['most'] = float(kw.get('most', 90)); clear(g, p, C, I, hands=hands);      # (--most=3: no arm moved out by more than that, degrees, whatever it touches)
SPAN = dict(stand=(0, 480), start=(0, I['start']['n']), walk=(N + 3, 2 * N + 3), stop=(I['stop']['first'], I['stop']['first'] + I['stop']['n'])); GAME = .815      # (the hips above the ankles of the body clips.json's places are written for)
OUTB = {}; R = {}; T = {}
for k, c in C.items():
    r = R[k] = solve(p, c); M = OUTB[k] = wear(g, r, c['breath'], hands); a, b = SPAN[k]; M[a:b + (k in ('start', 'stop'))].astype('<f4').tofile(f'{out}/{k}.f32'); q = {x: r[x][a:b + 1 if k != 'stand' else b] for x in ('pelvis', 'chest', 'head', 'uArmL', 'lArmL', 'uArmR', 'lArmR', 'handL', 'handR', 'footL', 'footR', 'toeL', 'toeR')}
    for s, m in (('L', 1), ('R', -1)):      # (legs told from straight down, knees forward)
        t = lambda n: p.J[n + '_l'] * [m, 1, 1]; h0 = ry(4. * m) @ LF; q['uLeg' + s] = r['uLeg' + s][a:b + 1] @ bases(t('shin') - t('thigh'), h0) @ bases(-UP, LF).T; q['lLeg' + s] = r['lLeg' + s][a:b + 1] @ bases(t('foot') - t('shin'), h0) @ bases(-UP, LF).T; fb = ry(m * p.splay); q['foot' + s], q['toe' + s] = q['foot' + s] @ fb, q['toe' + s] @ fb
    T[k] = q
# ---- the joints against the table
L = joints.limits(kw.get('limits')); worst = []
for k, q in T.items():
    c = joints.check(joints.angles(q), L); worst += [dict(x, clip=k) for x in c]; bad = [x for x in c if x['verdict'] != 'ok']; print(f'== joints, {k}: {len(bad)} of {len(c)} outside easy, {sum(x["verdict"] == "max" for x in c)} outside max'); print('\n'.join(joints.lines(bad)))
worst.sort(key=lambda x: (-x['over_max'], -x['over_easy'], x['room'])); print('the five nearest their limit:'); [print('  ', x['clip'], l) for x, l in zip(worst[:5], joints.lines(worst[:5]))]
# ---- the clips, small: 30 a second (the stand 10), arms and hands as clips.json has them
clips = {}
for k, q in T.items():
    a, b = SPAN[k]; every = 6 if k == 'stand' else 2; n0 = b - a; j = np.arange(0, n0 + 1, every); r = R[k]; c = C[k]; d = dict(n=len(j), fps=FPS // every, loop=k in ('stand', 'walk')); w = lambda x: np.concatenate([x, x[:1]]) if len(x) == n0 else x
    root = r['root'][a:b + 1]; root = np.concatenate([root, root[:1]]) if len(root) == n0 else root; base = root[0] * [0, 0, 1]; v = np.arange(n0 + 1) / n0 * (root[-1, 2] - root[0, 2]) if k == 'walk' else np.zeros(n0 + 1); y0 = p.J['thigh_l'][1]; o = (root - base - [0, y0, 0]); o[:, 2] -= v; d['root'] = [round(float(x), 4) for x in (o[j] * GAME / (y0 - p.ah)).ravel()]
    for x, m in q.items():
        m = np.swapaxes(q['lArm' + x[-1]], 1, 2) @ m if x.startswith('hand') else m; e = Ro.from_matrix(w(m)[j]).as_quat(); [e.__setitem__(i, -e[i]) for i in range(1, len(e)) if e[i] @ e[i - 1] < 0]; d[x] = [round(float(y), 4) for y in e.ravel()]
    d['go'] = round(float((root[-1, 2] - root[0, 2]) / p.leg), 4); d['feet'] = {s: [[round((max(x[0], a - 1) - a) / FPS, 3), round((min(x[1], b + 1) - a) / FPS, 3), round(float(x[2]), 4), round(float(x[3] - root[0, 2] / p.leg), 4), round(float(x[4]), 1)] for x in c['stands' + s] if x[1] > a and x[0] < b] for s in 'LR'}; d['breath'] = [round(float(x), 2) for x in w(c['breath'][a:b + 1] if k != 'stand' else c['breath'][:n0])[j]] if k == 'stand' else None; clips[k] = {x: y for x, y in d.items() if y is not None}
about = "Tommy's stand, first steps, walk and last steps (tools/studio/walk). Turns as assets/anim/clips.json has them, plus feet and toes. go: how far it travels, in leg lengths. feet: when each foot is down (seconds from, to), where (across, along, leg lengths) and how far turned out: fit.py puts any person's own feet there"
json.dump(dict(about=about, fps=30, parts=list(T['walk']), hands='relaxed.json', clips=clips), open(out + '/tracks.json', 'w'), separators=(',', ':')); print('tracks.json', os.path.getsize(out + '/tracks.json') // 1024, 'KB', {k: (c['n'], c['fps']) for k, c in clips.items()})
# ---- for the film: stand, start, strides, stop, stand, end to end
seq = []; x = z = 0.
def add(k, a, b):
    global x, z
    s0 = SPAN[k][0]; r = R[k]['root']; [seq.append([k, i, round(x, 5), round(z, 5), round(float(C[k]['breath'][s0 + i]), 3)]) for i in range(a, b)]
def play(lead, strides, tail):
    """pictures at 60 a second: he stands, sets off, walks this many whole strides and a half, stops, stands"""
    global x, z, seq
    seq, x, z = [], 0., 0.; add('stand', 480 - lead, 480); add('start', 0, SPAN['start'][1]); z += R['start']['root'][SPAN['start'][1], 2] - R['walk']['root'][SPAN['walk'][0], 2]; st = I['stride'] * p.leg
    for i in range(strides): add('walk', 0, N); z += st
    add('walk', 0, N // 2); z += R['walk']['root'][SPAN['walk'][0] + N // 2, 2] - R['stop']['root'][SPAN['stop'][0], 2]; add('stop', 0, SPAN['stop'][1] - SPAN['stop'][0]); x += R['stop']['root'][SPAN['stop'][1], 0] - R['stand']['root'][0, 0]; z += R['stop']['root'][SPAN['stop'][1], 2] - R['stand']['root'][0, 2]; add('stand', 0, tail); return seq
film = play(60, int(kw.get('strides', 1)), 90); H = np.array([OUTB[k][SPAN[k][0] + i, :, :, 3] + [dx, 0, dz] for k, i, dx, dz, _ in film]); v = np.diff(H, axis=0) * 60; ac = np.linalg.norm(np.diff(v, axis=0), axis=2) * 60; hand = [i for i, (a, b) in enumerate(zip(film, film[1:])) if a[0] != b[0]]; print('where one hands over to the next, the biggest jump of any joint, mm:', [round(1000 * float((np.linalg.norm(v[i] - (v[i - 1] + v[min(i + 1, len(v) - 1)]) / 2, axis=1) / 60).max()), 2) for i in hand])
json.dump(dict(names=g['names'], film=film, span=SPAN, stride=I['stride'] * p.leg, leg=p.leg, walk0=float(R['walk']['root'][SPAN['walk'][0], 2]), hips=[[round(float(v), 4) for v in H[i, g['names'].index('hips')]] for i in range(len(film))]), open(out + '/film.json', 'w'))
print('standing, the back of each hand turned forwards from straight out to the side:', [round(back(OUTB['stand'][0], s, q), 1) for s, q in (('l', 1), ('r', -1))], 'forearms rolled', {s: round(v['roll'], 1) for s, v in C['stand'].get('hang', {}).items()})
import pickle; pickle.dump(dict(R=R, C=C, I=I, SPAN=SPAN, T=T), open(out + '/fit.pkl', 'wb'))
