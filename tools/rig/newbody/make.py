# A NEW BODY, INTO THE GAME: python3 tools/rig/newbody/make.py <who> <finished, dressed model.glb> <work folder outside the repo> [triangles=52000]
# Everything from the finished model (natural body, own clothes) to assets/squad/<who>_body.glb and its line in js/bodies.js. README.md here has the whole recipe, and what to do after.
#   1. the stand-in (tools/rig/body/inside.py, under.py, tools/studio/emotes/body.py, fist.py): joints, turns and the hands' shapes   2. thin.py/.mjs: fewer triangles where nobody'd see
#   3. sheet.py: one picture and one relief, today's size   4. bones.py: the game's skeleton, and him arms out so that arms down he's as he was made   5. one file, today's format
import sys, os, json, io, inspect, struct, subprocess, time, pickle, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import load, thin, sheet, creases as CR, bones as BN, rig_character as RC
from load import unit, DIG, ROOT, Glb
HEM = {'chloe': CR.hem, 'ben': CR.straight, 'alfie': CR.level}      # (whose shirt ended lower than today's, or ragged, in the finished model)
EASED = {'ben'}      # (whose jacket's folded over itself behind the arms; and whose forearms are lined up with today's by themselves)
STITCHED = ('ronnie', 'chloe', 'alfie', 'ben', 'dylan')      # (the cuts along their armholes: thin.py stitched. Anybody's may be, it's only been looked at on these)
FLY = {'ben': (.45, 1.4, .13), 'dylan': (.55, 1.15, .03)}      # (whose trousers' front is read from today's right across: creases.py paint)
PRINTS = {'connor'}      # (whose shirt's badge is read from today's own picture, so its edges and its creases meet. Not Ethan's lettering: his chest today is puffed out, and it came out bent)
STRAIGHT = {'tommy': dict(front=[[.5, 0], [1.5, 0]], back=[[.5, 0], [1.5, 0]], waist=.8, top=1.45, collar=1.38, sleeves=1), 'joe': dict(front=[[.5, 0], [.78, 0], [.84, .005], [1, .005]], back=[[.5, 0], [1, 0]], waist=.9, top=1.4, collar=.5, dark=.02, shirt=False), 'ethan': dict(front=[[.5, .02], [.85, .022], [.862, .03], [1, .01], [1.15, 0], [1.3, .009], [1.44, .02], [1.474, .006], [1.5, 0]], back=[[.5, .013], [.875, .011], [1, 0]], waist=.91, top=1.42, collar=1.6),
    'harry': dict(front=[[.5, 0], [1.1, .006], [1.25, 0], [1.5, 0]], back=[[.5, 0], [1.5, 0]], waist=.93, top=1.4, collar=1.6, like=1),
    'aidan': dict(front=[[.5, .004], [1, .004]], back=[[.5, .014], [.73, .014], [.88, .008], [1, .008]], waist=.91, top=1.4, collar=.5, dark=.15, shirt=False)}      # (whose clothes' colours are all read from today's, creases.py laid: his came in scraps)
ARMPIT = {'tommy': (1.3, .36)}      # (the cloth under his arms drawn in further as they go up: how much, how far from the shoulder)
STAY = {'tommy'}      # (the pieces of his head left where they are on today's picture, sheet.py layout)
TWIN = {'joe': 'r'}      # (whose other sleeve came torn and in layers: this one's mirrored)
NECKLINE = {'tommy': (1.393, .05)}      # (a T-shirt's neck put level where today's is: its height, how far either side)
SKIRT = {'joe': (1.35, .12), 'tommy': (1.36, .2)}      # (a ragged neck edge that showed inside the hood, taken down: all his skin above this height; how far in it's drawn at the bottom)
TOUCH = {'tommy': dict(socks=(222, 224, 240), clean=[('body', -.01, .125, 1.35, 0), ('body', .12, .2, 9, 18), ('tshirt', .8, 1.5, 1.35, 0), ('tshirt', .8, .875, 1.12, 0), ('hands', 0, 9, 2.2, 0)]), 'joe': dict(socks=(24, 24, 27), hands=1, hem=(.84, .9, .17, 1.6)), 'aidanw': dict(socks=(30, 30, 33), neck=(1.38, 1.42), under=(.105, (48, 48, 51)))}      # (touched up on the picture: socks that came plain white and show under his trousers, black as today's; slivers of his throat that read the edge of his beard, between these heights; the skin well inside his sleeves, this near the shoulder, the polo's colour, or a fold in it with his arms up showed specks of skin; hands under long sleeves, the tone of today's; hem: between these heights, this far either side, in front, nothing darker than the cloth there over that; clean: specks on what's all one colour, [what, from, to this height, so many times darker, or this much redder], in the colour beside them)
CORNERS = {'harry': (.96, .2, .35, .884)}      # (a hem whose corners kicked out at the sides: below this height, past this far out, this much of the rest kept; and no lower than that there)
COLLARS = {'harry'}      # (a collar close up to the chin, put where today's is)
SQ = ROOT + '/assets/squad/'; now = time.time(); log = lambda *a: print(f'{time.time() - now:5.0f} s ', *a, flush=True)
def standin(src, X):
    """inside, under, body: into X"""
    if os.path.exists(X + '/body.json') and os.path.getmtime(X + '/body.json') > os.path.getmtime(src): return
    r = lambda *a, cwd: subprocess.run([sys.executable, *a], cwd=cwd, check=True, capture_output=True, text=True); b, s = HERE + '/../body', ROOT + '/tools/studio/emotes'; r('inside.py', src, X + '/i.glb', cwd=b); r('under.py', X + '/i.glb', X + '/u.glb', cwd=b); r('body.py', X + '/u.glb', X, cwd=s); os.remove(X + '/i.glb'); os.remove(X + '/u.glb')
def rig_in(g): return next(n for n in g.g['nodes'] if n.get('extras', {}).get('rig'))['extras']['rig']
def head_same(M, old):
    """which of his points are today's head's very own (the same place in today's picture, the same place in space but for where his head was put): and how far it was moved"""
    from scipy.spatial import cKDTree
    A = old.g['meshes'][0]['primitives'][0]['attributes']; P0, U0 = old.get(A['POSITION']), old.get(A['TEXCOORD_0']); q = np.flatnonzero((M['sheet'] == 0) & (M['UV'][:, 1] < .5) & (M['part'] == 0)); d, i = cKDTree(U0).query(M['UV'][q] * [1, 2]); k = d < 2e-4; D = (M['P'][q] - P0[i])[k & (M['CW'][q, M['order'].index('head')] > .95)]; sh = np.median(D, 0)
    near = np.linalg.norm(M['P'][q] - P0[i] - sh, axis=1) < .0006; same = np.zeros(len(M['P']), bool); same[q[k & near]] = True; return same, sh
def joints(new, old):
    """the game's joints: today's own wherever the new body's are within 12 mm of them (so how tall he is, where his head, eyes, hips and knees are, and where he can be hit, don't change), his new arms'"""
    J, moved = {}, []
    for k, v in old.items():
        if k in ('shoulder', 'elbow', 'wrist', 'knuckle', 'tip', 'sternoclavicular', 'acromion'): J[k] = new[k]; continue
        J[k] = list(v)
        if k in ('head', 'top', 'hip', 'knee', 'ankle', 'ball', 'neck') and np.linalg.norm(np.array(v)[1:2] - np.array(new[k])[1:2]) > .012: moved.append(f'{k} {1000 * (new[k][1] - v[1]):.0f} mm')
    return J, moved
def write(path, who, P, N, UV, SJ, SW, F, bones, rig, pics, q=(90, 88)):
    out = io.BytesIO(); views, acc = [], []
    def view(b, t=None): out.write(b'\0' * (-out.tell() % 4)); views.append(dict(buffer=0, byteOffset=out.tell(), byteLength=len(b), **({'target': t} if t else {}))); out.write(b); return len(views) - 1
    def put(a, typ, ct, t=34962, norm=False, mm=False): acc.append(dict(bufferView=view(a.tobytes(), t), componentType=ct, count=a.size if typ == 'SCALAR' else len(a), type=typ, **({'normalized': True} if norm else {}), **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if mm else {}))); return len(acc) - 1
    w = np.floor(SW * 65535).astype(int); w[np.arange(len(w)), SW.argmax(1)] += 65535 - w.sum(1)
    at = dict(POSITION=put(P.astype('<f4'), 'VEC3', 5126, mm=True), NORMAL=put(N.astype('<f4'), 'VEC3', 5126), TEXCOORD_0=put(np.round(UV * 65535).clip(0, 65535).astype('<u2'), 'VEC2', 5123, norm=True), JOINTS_0=put(SJ.astype('<u2'), 'VEC4', 5123), WEIGHTS_0=put(w.astype('<u2'), 'VEC4', 5123, norm=True)); idx = put(F.astype('<u2' if len(P) < 65536 else '<u4').ravel(), 'SCALAR', 5123 if len(P) < 65536 else 5125, 34963)
    ib = np.tile(np.eye(4), (len(bones), 1, 1)); ib[:, 3, :3] = -np.array([b['head'] for b in bones]); ibm = put(ib.reshape(-1, 16).astype('<f4'), 'MAT4', 5126, None); im = []
    for p, k in zip(pics, q): f = io.BytesIO(); p.save(f, 'JPEG', quality=k, subsampling=0 if k > 95 else 2, optimize=True); im.append(dict(bufferView=view(f.getvalue()), mimeType='image/jpeg'))
    G = dict(asset=dict(version='2.0', generator='tools/rig/newbody'), scene=0, scenes=[dict(nodes=[0] + list(range(1, len(bones) + 1)))], nodes=[dict(name=who, mesh=0, skin=0, extras=dict(rig=rig))] + [dict(name=b['name'], translation=b['head']) for b in bones], meshes=[dict(name=who, primitives=[dict(attributes=at, indices=idx, material=0)])], skins=[dict(joints=list(range(1, len(bones) + 1)), inverseBindMatrices=ibm)],
             materials=[dict(name=who, doubleSided=True, normalTexture=dict(index=1), pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=.5))], textures=[dict(source=0, sampler=0), dict(source=1, sampler=0)], samplers=[dict(magFilter=9729, minFilter=9987)], images=im, accessors=acc, bufferViews=views, buffers=[dict(byteLength=out.tell())])
    b = out.getvalue(); b += b'\0' * (-len(b) % 4); G['buffers'][0]['byteLength'] = len(b); j = json.dumps(G, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(b)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(b), b'BIN\0') + b); return 28 + len(j) + len(b), [v['byteLength'] for v in views[-2:]]
def main(who, src, X, want=52000):
    os.makedirs(X, exist_ok=True); standin(src, X); log('stand-in'); M = load.dressed(X); B = M['B']; leg = M['P'][np.isin(M['part'], [i for i, n in enumerate(M['parts']) if n.startswith('shorts')]), 1]; short = len(leg) > 0 and leg.min() > B['J']['shin_l'][1] - .12
    if short: thin.calm(M, log); thin.patched(M, log)      # (shorts have cloth put in between the legs by hand. Trousers have their own there, as it was in their film: done to Lewis's it was a dark patch down the front)
    thin.tuck(M, log); H = {k: np.array(v) for k, v in B['J'].items()}; T = {k: np.vstack([np.array(v).reshape(3, 4), [0, 0, 0, 1]]) for k, v in B['turn'].items()}
    old = Glb(SQ + who + '_rig.glb'); R0 = rig_in(old); R1 = rig_in(Glb(X + '/game.glb')); same, shift = head_same(M, old); log(f'{len(M["F"])} triangles; his head is today\'s, {int(same.sum())} points of it, put {(shift * 1000).round(1).tolist()} mm over')
    if who in HEM: HEM[who](M, CR.today(old, R0, T, [b['name'] for b in R0['bones'][:R0['drivers']]]), log); same = np.r_[same, np.zeros(len(M['P']) - len(same), bool)]
    if who in EASED: thin.eased(M, H, log)
    if who in TWIN: thin.twin(M, TWIN[who], log); same = np.r_[same, np.zeros(len(M['P']) - len(same), bool)]
    thin.necks(M, H, old, shift, who in COLLARS, log)
    if who in NECKLINE: thin.neckline(M, *NECKLINE[who], log)
    if who in SKIRT: thin.skirted(M, SKIRT[who][0], log, SKIRT[who][1]); same = np.r_[same, np.zeros(len(M['P']) - len(same), bool)]
    thin.joined(M, log, whole=STRAIGHT.get(who, {'shirt': False}).get('shirt', True)); Fsrc = M.get('Fsrc', M['F']); same = np.r_[same, np.zeros(len(M['P']) - len(same), bool)]
    if who in CORNERS:
        h9, x9, k9, y9 = CORNERS[who]; P9 = M['P']; q9 = np.flatnonzero((M['part'] == M['parts'].index('shirt')) & (P9[:, 1] < h9) & (np.abs(P9[:, 0]) > x9) & (M['CW'][:, [i for i, n in enumerate(M['order']) if any(k in n for k in ('arm', 'hand'))]].sum(1) < .05)); e9 = np.clip((h9 - P9[q9, 1]) / .04, 0, 1); P9[q9, 0] -= np.sign(P9[q9, 0]) * (np.abs(P9[q9, 0]) - x9) * (1 - k9) * e9; P9[q9, 1] = np.maximum(P9[q9, 1], y9); log(f'hem: {len(q9)} points at its corners drawn in')
    # ---- thinner, and its picture (both kept in the work folder: only made again if the model or the code did)
    made = X + '/drawn.pkl'; key = [want, os.path.getmtime(X + '/body.json'), *(os.path.getmtime(f'{HERE}/{f}') for f in ('thin.py', 'thin.mjs', 'sheet.py', 'raster.py', 'creases.py')), (len(M['P']), len(M['F']), round(float(np.abs(M['P']).sum()), 4))]; D = pickle.load(open(made, 'rb')) if os.path.exists(made) else {}
    if D.get('key') != key:
        src = ''.join(inspect.getsource(f) for f in (sheet.pieces, sheet.pack, sheet.layout)); k0 = [*key[:4], key[-1], src]; laid = X + '/laid.pkl'; L = pickle.load(open(laid, 'rb')) if os.path.exists(laid) else {}; was = L.get('key') == k0      # (the slow half: where everything goes on the picture)
        F = L['F'] if was else thin.thin(M, want, X, H, log); ih, il = thin.lining(dict(M, F=Fsrc)), thin.lining(dict(M, F=F)); part = np.array(M['parts'])[M['part'][F[:, 0]]]; hd = M['CW'][F][:, :, [M['order'].index('hand_l'), M['order'].index('hand_r')]].sum(2).mean(1); y = M['P'][F][:, :, 1]; lock = (M['part'][F[:, 0]] == 0) & (M['sheet'][F[:, 0]] == 0) & (M['UV'][F][:, :, 1].max(1) < .5) & same[F].any(1)
        dots = np.full(len(F), 800.); dots[hd > .5] = 1000; dots[np.isin(part, ['watch', 'face', 'glasses'])] = 1500; mt = old.g['materials'][0]; im = lambda t: load.image(old, old.g['textures'][t['index']]['source']); today = im(mt['pbrMetallicRoughness']['baseColorTexture']), im(mt['normalTexture']); size = today[0].size; V, k = (L['V'], L['k']) if was else sheet.layout(M, F, il, lock, dots, size, log=log, stay=who in STAY)[::2]; was or pickle.dump(dict(key=k0, F=F, V=V, k=k), open(laid, 'wb')); tone = json.load(open(HERE + '/tones.json')).get(who); pics = sheet.bake(M, F, Fsrc, ih, il, V, lock, today, size, CR.laid(old, R0, T, [b['name'] for b in R0['bones'][:R0['drivers']]], log, tone=tone, prints=who in PRINTS, straight=dict(STRAIGHT[who], arms=H) if who in STRAIGHT else None, shorts=(short or who in FLY) and who not in STRAIGHT, fly=FLY.get(who), bare=short, cuffs=who in EASED))
        log(f'drawn: {100 * pics[2]:.0f}% of the picture used'); D = dict(key=key, F=F, V=V, pics=pics[:2], lock=lock, k=k); pickle.dump(D, open(made, 'wb'))
    if who in STAY:      # (his head's dots and what's between them: today's own, every one. Flecks of white showed along his hairline where two pieces met)
        import raster; from PIL import Image; from scipy.ndimage import binary_dilation; im = [load.image(old, old.g['textures'][old.g['materials'][0][a]['index'] if a == 'normalTexture' else old.g['materials'][0][a]['baseColorTexture']['index']]['source']).convert('RGB') for a in ('pbrMetallicRoughness', 'normalTexture')]; new = raster.ids(D['V'][~D['lock']], *D['pics'][0].size) >= 0; new = binary_dilation(new, np.ones((3, 3)), iterations=2); both = []
        for a, b in zip(D['pics'], im): x, y = np.array(a.convert('RGB')), np.asarray(b.resize(a.size) if b.size != a.size else b); x[:, :x.shape[1] // 2][~new[:, :x.shape[1] // 2]] = y[:, :x.shape[1] // 2][~new[:, :x.shape[1] // 2]]; both.append(Image.fromarray(x))
        # (and the slivers the finished model filled the cracks in his head with, which have no colour at all: that of the nearest corner of his own skin or hair)
        from scipy.spatial import cKDTree; V9 = D['V'].copy(); c9 = M['P'][D['F']]; lk = D['lock']; q9 = np.flatnonzero(~lk & (M['part'][D['F'][:, 0]] == 0) & (c9[:, :, 1].mean(1) > M['B']['J']['neck'][1]) & (np.ptp(V9, axis=1).max(1) < .5)); i9 = cKDTree(c9[lk].reshape(-1, 3)).query(c9[q9].mean(1))[1]; V9[q9] = (V9[lk].reshape(-1, 2)[i9] * .9 + V9[lk][i9 // 3].mean(1) * .1)[:, None]; D = dict(D, V=V9); log(f'{len(q9)} slivers in the cracks of his head coloured')
        D = dict(D, pics=tuple(both)); log(f'head: {int((~new[:, :new.shape[1] // 2]).sum())} dots just as today\'s picture has them')
    if who in TOUCH:
        from PIL import Image, ImageDraw
        im9 = np.array(D['pics'][0].convert('RGB')); h9, w9 = im9.shape[:2]; c9, X9 = M['P'][D['F']].mean(1), D['V']; e1, e2 = X9[:, 1] - X9[:, 0], X9[:, 2] - X9[:, 0]; dot = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]) / 2; at9 = X9.mean(1).astype(int).clip(2, [w9 - 3, h9 - 3]); seen = im9[at9[:, 1], at9[:, 0]].astype(int)
        X0 = TOUCH[who]; s9 = np.flatnonzero((c9[:, 1] < .2) & (seen.min(1) > 245) & (dot < 2)); n9, u9, skin9 = [], [], None
        if 'neck' in X0: z9 = (c9[:, 1] > X0['neck'][0]) & (c9[:, 1] < X0['neck'][1]) & (np.abs(c9[:, 0]) < .05) & (M['part'][D['F'][:, 0]] == 0); skin9 = np.median(seen[z9 & (seen.sum(1) > 420)], 0); n9 = np.flatnonzero(z9 & (dot < 2) & (seen.sum(1) < 330))
        if 'hem' in X0:
            y0, y1, x1, k1 = X0['hem']; q9 = np.flatnonzero((c9[:, 1] > y0) & (c9[:, 1] < y1) & (np.abs(c9[:, 0]) < x1) & (c9[:, 2] > 0) & (np.array(M['parts'])[M['part'][D['F'][:, 0]]] == 'shirt') & (seen.sum(1) > 0)); mask = Image.new('L', (w9, h9)); pen = ImageDraw.Draw(mask)
            for j in q9: pen.polygon([tuple(x) for x in X9[j].tolist()], fill=255, outline=255)
            m8 = np.array(mask) > 0; c8 = np.median(im9[m8], 0); b8 = m8 & (im9.sum(2) < c8.sum() / k1); im9[b8] = c8.round(); log(f'hem: {int(b8.sum())} dark dots of {int(m8.sum())}')
        for what, y0, y1, k1, red in X0.get('clean', ()):
            hw = M['CW'][D['F']][:, :, [M['order'].index('hand_l'), M['order'].index('hand_r')]].sum(2).min(1) > .5; nm = np.array(M['parts'])[M['part'][D['F'][:, 0]]]; q9 = np.flatnonzero((hw if what == 'hands' else (nm == what) & ~hw) & (c9[:, 1] > y0) & (c9[:, 1] < y1)); mask = Image.new('L', (w9, h9)); pen = ImageDraw.Draw(mask)
            for j in q9: pen.polygon([tuple(x) for x in X9[j].tolist()], fill=255, outline=255)
            from scipy.ndimage import binary_dilation, distance_transform_edt; m8 = np.array(mask) > 0; v8 = im9.astype(int); c8 = np.median(v8[m8], 0); b8 = m8 & ((v8.sum(2) < c8.sum() / k1) | ((v8[..., 0] - v8[..., 2] > c8[0] - c8[2] + red) if red else False)); b8 = binary_dilation(b8, iterations=2) & m8; near = distance_transform_edt(b8 | ~m8, return_distances=False, return_indices=True); im9[b8] = im9[near[0][b8], near[1][b8]]; log(f'clean: {what} {y0} to {y1}: {int(b8.sum())} dots of {int(m8.sum())}')
        if 'hands' in X0:
            hw = M['CW'][D['F']][:, :, [M['order'].index('hand_l'), M['order'].index('hand_r')]].sum(2).min(1); q9 = np.flatnonzero((hw > .3) & (M['part'][D['F'][:, 0]] == 0)); pr9 = old.g['meshes'][0]['primitives'][0]['attributes']; P8, U8 = old.get(pr9['POSITION']), old.get(pr9['TEXCOORD_0']).astype(float); U8 = U8 / 65535 if U8.max() > 2 else U8; im8 = np.array(load.image(old, old.g['textures'][old.g['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']).convert('RGB')); h8 = np.abs(P8[:, 0]) > abs(R0['joints']['wrist'][0]) + .03
            x8 = (U8[h8] * [im8.shape[1], im8.shape[0]]).astype(int).clip(0, [im8.shape[1] - 1, im8.shape[0] - 1]); a8 = sheet.lin(np.median(im8[x8[:, 1], x8[:, 0]] / 255., 0)) * np.array(json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/tones.json')).get(who, {}).get('arm', [1, 1, 1])); b8 = sheet.lin(np.median(seen[q9] / 255., 0)); k8 = (a8 / b8).clip(.7, 1.4); mask = Image.new('L', (w9, h9)); pen = ImageDraw.Draw(mask)
            for j in q9: pen.polygon([tuple(x) for x in X9[j].tolist()], fill=255, outline=255)
            from scipy.ndimage import binary_dilation; m8 = binary_dilation(np.array(mask) > 0, iterations=2); im9[m8] = (255 * sheet.srgb(np.clip(sheet.lin(im9[m8] / 255.) * k8, 0, 1))).round(); log(f'hands: today\'s are {k8.round(2).tolist()} of the finished model\'s')
        for q9, k9 in ((s9, X0['socks']), (n9, skin9)):
            for x, y in np.unique(X9[q9].reshape(-1, 2).round().astype(int), axis=0): im9[max(y - 2, 0):y + 3, max(x - 2, 0):x + 3] = k9
        im9 = Image.fromarray(im9); pen = ImageDraw.Draw(im9); jn = lambda k: np.array(M['B']['J'][k])
        for s in 'lr' if 'under' in X0 else '': a9, b9 = jn('upperarm_' + s), jn('forearm_' + s); d9 = c9 - a9; u9 += np.flatnonzero((M['part'][D['F'][:, 0]] == 0) & (np.linalg.norm(d9, axis=1) < .17) & (c9[:, 1] < jn('neck')[1] - .03) & (np.abs(c9[:, 0]) > .12) & (d9 @ unit((b9 - a9)[None])[0] < TOUCH[who]['under'][0])).tolist()
        for j in u9: pen.polygon([tuple(x) for x in X9[j].tolist()], fill=TOUCH[who]['under'][1], outline=TOUCH[who]['under'][1])
        D = dict(D, pics=(im9, D['pics'][1])); log(f'{len(u9)} triangles of skin inside his sleeves'); log(f'touched up: {len(s9)} triangles of sock, {len(n9)} slivers of throat')
    F, V = D['F'], D['V'] / D['pics'][0].size
    # ---- arms out, and the skeleton
    BN.shoulders(M, F, T, log); P1, N1 = BN.spread(M, T); J, moved = joints(R1['joints'], R0['joints']); log('joints: today\'s but for his arms' + (': NOT TODAY\'S NOW, ' + ', '.join(moved) if moved else '')); drv = [dict(name=b['name'], head=b['head'], tail=b['tail'], parent=b['parent']) for b in RC.bones_for(J)]
    BN.firm(M, M['CW'], J)
    hp = {b['name']: b['head'] for b in R1['bones']}; fing = [(n, hp[n], int(n[-3]) - 1, '_j' in n, n[-1]) for d in DIG for s in 'lr' for q in (1, 2, 3) for n in (f'{d}_0{q}_{s}', f'{d}_j{q}_{s}')]
    gap = BN.GAP; quiet = lambda *a: None
    while len(BN.rig(M, F, P1, N1, J, drv, R0, shift, fing, quiet, gap)[0]) > len(R0['bones']) and gap < .03: gap += .001      # (no more bones than today's to work out each picture: a slighter body gets them a little further apart)
    log(f'bones no nearer than {1000 * gap:.0f} mm to each other, today\'s has {len(R0["bones"])}'); bones, SJ, SW, C, hand = BN.rig(M, F, P1, N1, J, drv, R0, shift, fing, log, gap); BN.behind(bones, C, J, log=log); BN.armpits(bones, C, J, ARMPIT.get(who, (1, .32))[0], log, ARMPIT.get(who, (1, .32))[1]); BN.under(M, F, SJ, SW, log); A = BN.shaped(M, SJ, SW, C, T, drv, len(bones)); at = {b['name']: i for i, b in enumerate(bones)}
    for b in bones[len(drv) + len(C):]:
        if b['kind'] == 'finger': A[at[b['name']]] = np.linalg.inv(T['hand_' + b['name'][-1]])
        else: A[at[b['name']]] = np.eye(4)
    for s in 'lr':
        for k in ('fingers_', 'middle_'): A[at[k + s]] = np.linalg.inv(T['hand_' + s])
    L = np.einsum('vk,vkij->vij', SW, A[SJ]); use = np.unique(F); Li = np.tile(np.eye(4), (len(L), 1, 1)); Li[use] = np.linalg.inv(L[use]); P = np.einsum('vij,vj->vi', Li, np.c_[M['P'], np.ones(len(L))])[:, :3]; N = unit(np.einsum('vij,vj->vi', Li[:, :3, :3], M['N'])); d = np.linalg.norm(P - P1, axis=1)[use]; log(f'arms out: {1000 * np.median(d):.1f} mm from a plain turn, {1000 * np.percentile(d, 99):.1f} at most but for one in a hundred')
    if who in STITCHED: F, V = thin.stitched(P, F, V, log, 9 if who in EASED else .005)
    # ---- one list: a point for each corner that's its own in the picture; his left hand's last but one, his right hand's last
    cor = np.c_[F.ravel(), np.round(V.reshape(-1, 2) * 65535).astype(int)]; u, inv = np.unique(cor, axis=0, return_inverse=True); inv = inv.ravel(); v = u[:, 0]; own = np.isin(v, hand); left = P[v, 0] > 0; q = np.where(own, np.where(left, 1, 2), 0); o = np.argsort(q, kind='stable'); to = np.empty(len(o), int); to[o] = np.arange(len(o)); v, uv, Ft = v[o], u[o, 1:] / 65535, to[inv].reshape(-1, 3); n0, nl = int((q == 0).sum()), int((q == 1).sum()); hands = {}
    # (how long his hand is, measured on the finished skin. The stand-in's, 14 cm of an 18 cm hand, came with the shape it was made from, and everything that holds goes by it: palms met things too near the wrist)
    for S, s, r in (('L', 'l', [n0, n0 + nl]), ('R', 'r', [n0 + nl, len(v)])):
        f = B['found'][S]; fr = f['frame']; HL = float(max(((P[v[r[0]:r[1]]] - np.array(fr['wrist'])) @ np.array(fr['along'])).max(), np.linalg.norm(np.array(J['tip']) - np.array(J['wrist'])))); f['frame'] = fr = dict(fr, HL=HL); log(f'{S} hand {1000 * HL:.0f} mm, wrist to fingertip'); h = dict(B['hands'][S], HL=HL, half=[at[f'{d}_j{k}_{s}'] for d in DIG for k in (1, 2, 3)], v=r); hands[S] = dict(frame=f['frame'], roles={f'{d}{k}': at[f'{d}_0{k + 1}_{s}'] for d in DIG for k in range(3)}, hand=at['hand_' + s], made=h)
    # (triangles in the order the game's own thinner and the graphics chip like: near ones together)
    # (stock: from his new shoulder joint to where today's is: a rifle's put in his shoulder by it, js/tphold.js, and his chest hasn't moved)
    rig = dict(v=2, who=who, key=who + '_body', own=1, tone=1, stock=[round(float(a - b), 4) for a, b in zip(R0['joints']['shoulder'], J['shoulder'])], joints=J, drivers=len(drv), soft=BN.SOFT, parts=[], tpart='', bones=bones, hands=hands); size, px = write(SQ + who + '_body.glb', who, P[v], N[v], uv, SJ[v], SW[v], Ft, bones, rig, D['pics']); log(f'assets/squad/{who}_body.glb: {size / 1e6:.2f} MB (pictures {px[0] / 1e3:.0f} and {px[1] / 1e3:.0f} KB), {len(Ft)} triangles, {len(v)} points, {len(bones)} bones')
    # (ha: as far as his fingertips, but along the forearm's own line: the game points that line where the arm's to go, and his fingers, relaxed, hang below it: to their tips, and his forearms splayed out 4 degrees as he walked)
    up = lambda a: [round(float(x), 4) for x in a]; return dict(model=f'./assets/squad/{who}_body.glb', bind=dict(sh=up(J['shoulder']), el=up(J['elbow']), ha=up([J['tip'][0], *(J['elbow'][i] + (J['wrist'][i] - J['elbow'][i]) * (J['tip'][0] - J['elbow'][0]) / (J['wrist'][0] - J['elbow'][0]) for i in (1, 2))]), wr=up(J['wrist']), rest=dict(uArmOut=9, uArmFwd=2, elbow=14, palmBack=12)))
CARRIED = ('ian', 'oliver', 'noah')      # (made by carried/make.py: their clothes' picture carried over from today's another way. README.md)
if __name__ == '__main__':
    if sys.argv[1] in CARRIED: sys.exit(subprocess.run([sys.executable, HERE + '/carried/make.py', *sys.argv[1:]]).returncode)
    print(json.dumps(main(*sys.argv[1:4], *(int(a) for a in sys.argv[4:5]))))
