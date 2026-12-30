# SOMEBODY'S BODY ON ITS OWN, THEIR CLOTHES APART FROM IT, AND THE PICTURES: python3 tools/rig/body2/build.py <who> <work folder> <MakeHuman folder> <pictures folder> [body|clothes|pictures ...]
# Models and pictures only: nothing in the game is touched.
import sys, os, pickle, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import skin, whole as H, people, wear
who, X, MHF, OUT = sys.argv[1:5]; TODO = sys.argv[5:] or ['body', 'clothes', 'pictures']; ROOT = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../../..'); os.makedirs(X, exist_ok=True); os.makedirs(OUT, exist_ok=True)
C = people.PEOPLE[who]; C['upper'] = C['elbow'][0] - C['shoulder'][0]; C['fore'] = float(np.linalg.norm(C['wrist'] - C['elbow'])); save = lambda n, o: pickle.dump(o, open(f'{X}/{n}.pkl', 'wb')); load = lambda n: pickle.load(open(f'{X}/{n}.pkl', 'rb')); say = lambda *a: print(*a, flush=True)
if 'body' in TODO or 'clothes' in TODO:
    for i, b in enumerate(skin.load_glb(f'{ROOT}/assets/squad/{who}.glb')['images']): open(f'{X}/orig_{i}.jpg', 'wb').write(b)
    src = H.sources(C, ROOT, X, MHF); src[3].im.save(X + '/pic.png'); src[3].nm.save(X + '/nm.png')
if 'body' in TODO:
    w = H.whole(C, src, say); w['I'].pop('maps'); F = w['m']['F']; w['measured'] = H.measured(w); save('body', w); say('triangles', len(F), '| open edges', int((skin.edge_count(F)[1] == 1).sum()), '| height %.1f cm' % (100 * np.ptp(w['Q'][:, 1])), '|', w['measured'])
if 'clothes' in TODO: w = load('body'); O = wear.finish_clothes(who, wear.original_clothes(C, ROOT, src[3]), w, src[2], src[3], say); save('wear', O); say({k: len(g['F']) for k, g in O.items()}, '| room, cm:', wear.room(O, w))
if 'pictures' in TODO: import show; show.make(who, C, X, OUT, ROOT)
