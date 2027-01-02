# A BASE BODY, GAME-READY: python3 tools/rig/plain/make.py <who> <full base .glb> <work folder outside the repo> <out .glb> [triangles=52000]
# From the full-quality base (tools/rig/body/person.py with PLAIN=1) to the game's own skeleton and format, as tools/rig/newbody/make.py writes a dressed one: the very same steps, less everything to do with clothes.
# What's added: every triangle is in one of REGIONS, sorted by it: extras.rig.regions = {name: [first index, how many]}, so an outfit says which to leave out (wear.py).
import sys, os, json, subprocess, time, pickle, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); NB = HERE + '/../newbody'; sys.path.insert(0, NB); sys.path.insert(1, HERE)
import load, thin, sheet, bones as BN, rig_character as RC, make as MK
from load import unit, DIG, ROOT, Glb
SQ = ROOT + '/assets/squad/'; now = time.time(); log = lambda *a: print(f'{time.time() - now:5.0f} s ', *a, flush=True)
REGIONS = ('head', 'neck', 'chest', 'back', 'belly', 'hips', *(f'{k}_{s}' for k in ('shoulder', 'upperarm', 'forearm', 'hand', 'thigh', 'shin', 'foot') for s in 'lr'))
def standin(src, X):
    """the finished model's stand-in (joints, each bone's turn, the hands' shapes), as newbody/make.py, with no clothes to see to"""
    if os.path.exists(X + '/body.json') and os.path.getmtime(X + '/body.json') > os.path.getmtime(src): return
    subprocess.run([sys.executable, 'body.py', os.path.abspath(src), os.path.abspath(X)], cwd=ROOT + '/tools/studio/emotes', check=True, capture_output=True, text=True)
def regions(c, n, CW, order, J):
    """which part of the body each triangle is: c its middle, n its facing (as they stand), CW its shares of the driving bones, J the joints standing. Arms and legs by where along the bone they are, the trunk by height and facing"""
    own = lambda *k: CW[:, [i for i, b in enumerate(order) if b.startswith(k)]].sum(1); out = np.full(len(c), REGIONS.index('chest')); hip, neck = J['thigh_l'][1], J['neck']; sh = J['upperarm_l'][1]; waist = hip + .36 * (sh - hip); ri = REGIONS.index
    out[n[:, 2] < 0] = ri('back'); out[(c[:, 1] < waist) & (n[:, 2] >= 0)] = ri('belly'); out[c[:, 1] < hip + .06] = ri('hips')
    for s, x in (('l', 1), ('r', -1)):
        side = c[:, 0] * x > 0; A, E, W = (np.array(J[k + s]) for k in ('upperarm_', 'forearm_', 'hand_')); d = unit(E - A); t = ((c - A) @ d) / np.linalg.norm(E - A); f = ((c - E) @ unit(W - E)) / np.linalg.norm(W - E); a = own('upperarm', 'forearm', 'hand', 'fingers', 'middle'); arm = side & (a > .5)
        out[side & (own('clavicle_' + s, 'upperarm') > .35) & (c[:, 1] > sh - .09)] = ri('shoulder_' + s); out[arm & (t < .22)] = ri('shoulder_' + s); out[arm & (t >= .22)] = ri('upperarm_' + s); out[arm & (f > 0) & (t > .8)] = ri('forearm_' + s); out[side & (own('hand', 'fingers', 'middle') > .5)] = ri('hand_' + s)
        k, an = J['shin_' + s][1], J['foot_' + s][1]; leg = side & (c[:, 1] < hip - .055 + .25 * np.clip(np.abs(c[:, 0]) - .05, 0, .12)) & (a < .3); out[leg] = ri('thigh_' + s); out[leg & (c[:, 1] < k)] = ri('shin_' + s); out[leg & (c[:, 1] < an + .012)] = ri('foot_' + s)
    up = (c - np.array(neck)) @ unit(np.array([0, 1., .35])); nk = own('neck', 'head'); out[(nk > .5) & (up > -.02)] = ri('neck'); out[own('head') > .5] = ri('head'); return out
def tone(who, im, F, V, M, lock):
    """one skin from face to feet, and the finished body's own: what the plain body's forearms and hands have to be multiplied by to be the ones in the game"""
    import mend
    b = mend.Body(who); dr = b.rig['bones']; lin, srgb = sheet.lin, sheet.srgb
    def mid(im, uv, k): h, w = im.shape[:2]; c = im[(uv[k, 1] * h).astype(int).clip(0, h - 1), (uv[k, 0] * w).astype(int).clip(0, w - 1)] / 255.; return np.median(lin(c), 0)
    ends = [i for i, x in enumerate(dr) if x['name'].startswith(('hand_', 'fingers_', 'middle_', 'thumb', 'index', 'ring', 'little'))]; hw = (np.isin(b.J, ends) * b.W).sum(1); k0 = np.flatnonzero((hw > .95)[b.F].all(1)); was = mid(b.im, b.U[b.F].mean(1), k0)
    k = (M['CW'][F][:, :, [M['order'].index('hand_l'), M['order'].index('hand_r')]].sum(2).min(1) > .95); a = np.asarray(im); mine = mid(a, V.mean(1) / [a.shape[1], a.shape[0]], np.flatnonzero(k)); return was / np.maximum(mine, 1e-3), was, mine
def main(who, src, X, out, want=52000):
    from PIL import Image
    os.makedirs(X, exist_ok=True); standin(src, X); M = load.dressed(X); M['parts'] = ['body'] * len(M['parts']); B = M['B']; log('stand-in'); H = {k: np.array(v) for k, v in B['J'].items()}; T = {k: np.vstack([np.array(v).reshape(3, 4), [0, 0, 0, 1]]) for k, v in B['turn'].items()}
    old = Glb(SQ + who + '_rig.glb'); R0, R1 = MK.rig_in(old), MK.rig_in(Glb(X + '/game.glb')); same, shift = MK.head_same(M, old); log(f"{len(M['F'])} triangles; the head is today's, {int(same.sum())} points of it, put {(shift * 1000).round(1).tolist()} mm over"); assert same.sum() > 2000
    thin.necks(M, H, old, shift, False, log); made = X + '/drawn.pkl'; key = [want, os.path.getmtime(X + '/body.json'), *(os.path.getmtime(f'{NB}/{f}') for f in ('thin.py', 'thin.mjs', 'sheet.py'))]; D = pickle.load(open(made, 'rb')) if os.path.exists(made) else {}
    if D.get('key') != key:
        F = thin.thin(M, want, X, H, log); none, none0 = np.zeros(len(F), bool), np.zeros(len(M['F']), bool); lock = (M['UV'][F][:, :, 1].max(1) < .5) & same[F].any(1); hd = M['CW'][F][:, :, [M['order'].index('hand_l'), M['order'].index('hand_r')]].sum(2).mean(1); dots = np.full(len(F), 800.); dots[hd > .5] = 1000
        mt = old.g['materials'][0]; im = lambda t: load.image(old, old.g['textures'][t['index']]['source']); today = im(mt['pbrMetallicRoughness']['baseColorTexture']), im(mt['normalTexture']); size = (2048, 2048); V = sheet.layout(M, F, none, lock, dots, size, log=log, head=today[0].size)[0]; pics = sheet.bake(M, F, M['F'], none0, none, V, lock, today, size, None); log(f'drawn: {100 * pics[2]:.0f}% of the picture used'); D = dict(key=key, F=F, V=V, pics=pics[:2], lock=lock); pickle.dump(D, open(made, 'wb'))
    F, V, lock = D['F'], D['V'], D['lock']; im, nm = D['pics']; gain, was, mine = tone(who, im, F, V, M, lock); log(f'skin: the hands in the game {was.round(3).tolist()}, here {mine.round(3).tolist()}: times {gain.round(2).tolist()}')
    # (that, all over but the head, which is today's dot for dot; run in over the neck; the cloth of the trunks or vest left alone)
    import raster; I = raster.ids(V, *im.size); y, x = np.nonzero(I >= 0); t = I[y, x]; a, b = raster.bary(V[t], x[:, None] + .5, y[:, None] + .5); p = (M['P'][F[t]] * np.c_[1 - a - b, a, b][..., None]).sum(1); A = np.asarray(im).copy(); c = sheet.lin(A[y, x] / 255.); skin_ = (c[:, 0] > 1.25 * c[:, 2]) & (c[:, 0] > .05); g = np.clip((H['neck'][1] + .05 - p[:, 1]) / .07, 0, 1); g = (g * g * (3 - 2 * g) * skin_ * ~lock[t])[:, None]; A[y, x] = (255 * sheet.srgb(np.clip(c * (1 + g * (gain - 1)), 0, 1)) + .5).astype(np.uint8)
    from scipy.ndimage import distance_transform_edt; q = distance_transform_edt(I < 0, return_distances=False, return_indices=True); A = A[q[0], q[1]]; pics = Image.fromarray(A), nm; V = V / im.size
    BN.shoulders(M, F, T, log); P1, N1 = BN.spread(M, T); J, moved = MK.joints(R1['joints'], R0['joints']); log("joints: today's but for the arms" + (': NOT TODAY\'S NOW, ' + ', '.join(moved) if moved else '')); drv = [dict(name=b['name'], head=b['head'], tail=b['tail'], parent=b['parent']) for b in RC.bones_for(J)]; BN.firm(M, M['CW'], J)
    hp = {b['name']: b['head'] for b in R1['bones']}; fing = [(n, hp[n], int(n[-3]) - 1, '_j' in n, n[-1]) for d in DIG for s in 'lr' for q in (1, 2, 3) for n in (f'{d}_0{q}_{s}', f'{d}_j{q}_{s}')]; gap = BN.GAP; quiet = lambda *a: None
    while len(BN.rig(M, F, P1, N1, J, drv, R0, shift, fing, quiet, gap)[0]) > len(R0['bones']) and gap < .03: gap += .001
    bones, SJ, SW, C, hand = BN.rig(M, F, P1, N1, J, drv, R0, shift, fing, log, gap); BN.behind(bones, C, J, log=log); BN.armpits(bones, C, J, 1, log, .32); A = BN.shaped(M, SJ, SW, C, T, drv, len(bones)); at = {b['name']: i for i, b in enumerate(bones)}
    for b in bones[len(drv) + len(C):]: A[at[b['name']]] = np.linalg.inv(T['hand_' + b['name'][-1]]) if b['kind'] == 'finger' else np.eye(4)
    for s in 'lr':
        for k in ('fingers_', 'middle_'): A[at[k + s]] = np.linalg.inv(T['hand_' + s])
    L = np.einsum('vk,vkij->vij', SW, A[SJ]); use = np.unique(F); Li = np.tile(np.eye(4), (len(L), 1, 1)); Li[use] = np.linalg.inv(L[use]); P = np.einsum('vij,vj->vi', Li, np.c_[M['P'], np.ones(len(L))])[:, :3]; N = unit(np.einsum('vij,vj->vi', Li[:, :3, :3], M['N']))
    # ---- the triangles sorted by part of the body, then one list of points as newbody/make.py has it
    c3 = M['P'][F]; fn = unit(np.cross(c3[:, 1] - c3[:, 0], c3[:, 2] - c3[:, 0])); reg = regions(c3.mean(1), fn, M['CW'][F].mean(1), M['order'], H); o = np.argsort(reg, kind='stable'); F, V, reg = F[o], V[o], reg[o]; runs = {n: [int(3 * np.searchsorted(reg, i)), int(3 * (reg == i).sum())] for i, n in enumerate(REGIONS)}
    cor = np.c_[F.ravel(), np.round(V.reshape(-1, 2) * 65535).astype(int)]; u, inv = np.unique(cor, axis=0, return_inverse=True); inv = inv.ravel(); v = u[:, 0]; own = np.isin(v, hand); left = P[v, 0] > 0; q = np.where(own, np.where(left, 1, 2), 0); o = np.argsort(q, kind='stable'); to = np.empty(len(o), int); to[o] = np.arange(len(o)); v, uv, Ft = v[o], u[o, 1:] / 65535, to[inv].reshape(-1, 3); n0, nl = int((q == 0).sum()), int((q == 1).sum()); hands = {}
    for S, s, r in (('L', 'l', [n0, n0 + nl]), ('R', 'r', [n0 + nl, len(v)])):
        f = B['found'][S]; fr = f['frame']; HL = float(max(((P[v[r[0]:r[1]]] - np.array(fr['wrist'])) @ np.array(fr['along'])).max(), np.linalg.norm(np.array(J['tip']) - np.array(J['wrist'])))); f['frame'] = fr = dict(fr, HL=HL); log(f'{S} hand {1000 * HL:.0f} mm, wrist to fingertip'); h = dict(B['hands'][S], HL=HL, half=[at[f'{d}_j{k}_{s}'] for d in DIG for k in (1, 2, 3)], v=r); hands[S] = dict(frame=f['frame'], roles={f'{d}{k}': at[f'{d}_0{k + 1}_{s}'] for d in DIG for k in range(3)}, hand=at['hand_' + s], made=h)
    rig = dict(v=2, who=who, key=who + '_plain', own=1, tone=1, stock=[round(float(a - b), 4) for a, b in zip(R0['joints']['shoulder'], J['shoulder'])], joints=J, drivers=len(drv), soft=BN.SOFT, parts=[], tpart='', bones=bones, hands=hands, regions=runs)
    size, px = MK.write(out, who, P[v], N[v], uv, SJ[v], SW[v], Ft, bones, rig, pics); up = lambda a: [round(float(x), 4) for x in a]; log(f'{out}: {size / 1e6:.2f} MB, {len(Ft)} triangles, {len(v)} points, {len(bones)} bones'); print({k: n[1] // 3 for k, n in runs.items()})
    line = dict(model=os.path.basename(out), bind=dict(sh=up(J['shoulder']), el=up(J['elbow']), ha=up([J['tip'][0], *(J['elbow'][i] + (J['wrist'][i] - J['elbow'][i]) * (J['tip'][0] - J['elbow'][0]) / (J['wrist'][0] - J['elbow'][0]) for i in (1, 2))]), wr=up(J['wrist']), rest=dict(uArmOut=9, uArmFwd=2, elbow=14, palmBack=12)))
    json.dump(line, open(out[:-4] + '.json', 'w')); np.savez_compressed(X + '/stood.npz', P=M['P'][v], N=M['N'][v], F=Ft, reg=reg, J=json.dumps(B['J'])); return line      # (stood.npz: the same points as they stand, for the measuring)
if __name__ == '__main__': print(json.dumps(main(*sys.argv[1:5], *(int(a) for a in sys.argv[5:6]))))
