# still.py <model.glb> <pose.json> <out.png> [samples] [scale] [view]: him as in the photo, with the arms, legs and clothes the photo asks for; view: photo (its camera) or a turn in degrees
import sys, os, json; from fit import *; import draw3 as D, adjust as A, arm, cup, bpy; from PIL import Image
glb, pose, out = sys.argv[1:4]; n = int((sys.argv[4:5] or [6])[0]); sc = float((sys.argv[5:6] or [1])[0]); view = (sys.argv[6:7] or ['photo'])[0]
J = json.load(open(pose)); r = Rig(glb, *J['size']); v = np.array([J['v'][k] for k in r.names]); m = r.m; G = r.moved(v); c = r.cam(v); G0 = m.pose({}); tag = os.path.splitext(glb)[0]; C = json.load(open('clothes.json')) if os.path.exists('clothes.json') else {}
for i, im in enumerate(m.images):
    if not os.path.exists(f'{tag}_tex{i}.jpg'): im.convert('RGB').save(f'{tag}_tex{i}.jpg', quality=95)
if not os.path.exists(f'{tag}_skin.jpg') or os.path.getmtime('adjust.py') > os.path.getmtime(f'{tag}_skin.jpg'): A.colours(Image.open(f'{tag}_tex{m.mats[0]}.jpg')).save(f'{tag}_skin.jpg', quality=94); A.tile('check_tile.png')
names = [m.names[i] for i in m.joints]; K = np.array([G[i] for i in m.joints]); K0 = {}
def move(name, Q):      # (from where the standing model has it)
    q = m.meshes[name]; M = np.einsum('vk,vkij->vij', q['W'], K[q['J']]); return np.einsum('vij,vj->vi', M, np.c_[Q, np.ones(len(Q))])[:, :3]
def share(name, starts, ends=''): on = np.array([x.startswith(starts) and x.endswith(ends) for x in names]); q = m.meshes[name]; return (q['W'] * on[q['J']]).sum(1)
def normals(P, F, weld=True):
    key = np.unique(np.round(P, 5), axis=0, return_inverse=True)[1].ravel() if weld else np.arange(len(P)); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); N = np.zeros((key.max() + 1, 3)); [np.add.at(N, key[F[:, k]], fn) for k in range(3)]; N = N[key]; return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
cam = None if view == 'photo' else float(view)
S0 = {k: m.skin(G0, k)[0] for k in m.meshes}; D.start(n, C.get('sky', .85), C.get('ground'))
def smile(Q, much):      # (the corners of his mouth out, up and back a little, the lips a touch thinner, the cheeks lifted)
    k = m.meshes['body']; V0 = r.P0; mo = V0[r.V['mouth']]; Q = Q.copy(); hd = (Q[:, 1] > 1.43) & (Q[:, 2] > .02)
    for q_ in (1, -1):
        cn = mo + [q_ * .026, .001, -.010]; g = np.exp(-(np.linalg.norm((Q - cn) * [1, 1, .6], axis=1) / .013) ** 2) * hd; Q += g[:, None] * np.array([q_ * .0048, .0026, -.0030]) * much; ck = mo + [q_ * .036, .024, -.012]; g = np.exp(-(np.linalg.norm((Q - ck) * [1, 1, .6], axis=1) / .017) ** 2) * hd; Q += g[:, None] * np.array([q_ * .0012, .0018, .0016]) * much
    g = np.exp(-(((Q[:, 0] - mo[0]) / .020) ** 2 + ((Q[:, 1] - mo[1]) / .012) ** 2)) * hd; Q[:, 1] -= (Q[:, 1] - mo[1]) * .22 * g * much; return Q
# --- his body: calves to the photo's, his arms cut off half way up (the new ones start under the sleeves)
B = m.meshes['body']; Q = smile(A.legs(S0['body'], None), C.get('smile', 1.)); P = move('body', Q); NB = normals(P, B['F']); a_ = r.a; up = u(a_('forearm_l') - a_('upperarm_l')); far = np.zeros(len(P), bool); L = np.linalg.norm(a_('forearm_l') - a_('upperarm_l'))
for sd, q in (('l', 1), ('r', -1)): s_ = np.array([q, 1, 1]); far |= (((Q * s_ - a_('upperarm_l')) @ up) > L * .68) & (share('body', ('upperarm', 'forearm', 'hand', 'thumb', 'index', 'middle', 'ring', 'little'), sd) > .5)
F_ = B['F'][~far[B['F']].any(1)]; skin = D.material('skin', os.path.abspath(f'{tag}_skin.jpg'), vc=True); D.add(P, F_, skin, B['uv'], NB, B['col'])
# --- his arms and hands
T_ = C.get('skin', [.60, .335, .275]); sk = bpy.data.materials.new('arm'); sk.use_nodes = True; t = sk.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .62; b.inputs['Specular IOR Level'].default_value = .25; b.inputs['Subsurface Weight'].default_value = .12; b.inputs['Subsurface Radius'].default_value = (.012, .004, .002)
vc = t.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'c'; tc = t.nodes.new('ShaderNodeTexCoord'); mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
no = t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 90; no.inputs['Detail'].default_value = 6; no.inputs['Roughness'].default_value = .65; cr = t.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (.86, .80, .78, 1); cr.color_ramp.elements[1].color = (1.10, 1.10, 1.10, 1); cr.color_ramp.elements[0].position = .3; cr.color_ramp.elements[1].position = .7
t.links.new(tc.outputs['Object'], no.inputs['Vector']); t.links.new(no.outputs[0], cr.inputs[0]); t.links.new(vc.outputs[0], mx.inputs[6]); t.links.new(cr.outputs[0], mx.inputs[7]); t.links.new(mx.outputs[2], b.inputs['Base Color'])
f2 = t.nodes.new('ShaderNodeTexVoronoi'); f2.inputs['Scale'].default_value = 900; bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .10; bu.inputs['Distance'].default_value = .0006; t.links.new(tc.outputs['Object'], f2.inputs['Vector']); t.links.new(f2.outputs[0], bu.inputs['Height']); t.links.new(bu.outputs[0], b.inputs['Normal'])
ARMS = []
for sd in 'lr':
    PP, F, W = r.arms[sd]; X = arm.moved(PP, W, G, m.ix); hw = sum(w for k, w in W.items() if k.startswith(('hand', 'thumb', 'index', 'middle', 'ring', 'little', 'forearm_twist'))); far_ = hw[F].min(1) > .3; F2, (X2,) = A.finer(F[far_], [X]); F = np.r_[F[~far_], F2]; X = X2; col = np.tile(np.array(T_), (len(X), 1)); at = lambda b_: m.at(G, b_ + '_' + sd); tp = lambda f: (G[m.ix[r.tips[f'{f}_tip_{sd}'][0]]] @ np.r_[r.tips[f'{f}_tip_{sd}'][1], 1])[:3]; NX = normals(X, F)
    back = -u(np.cross(at('middle_01') - at('hand'), at('index_01') - at('little_01'))) * (1 if sd == 'l' else -1)      # (which way the back of his hand faces)
    dors = np.clip(NX @ back * 1.4, 0, 1)
    for f in ('thumb', 'index', 'middle', 'ring', 'little'):
        for k, rad, red in (('_01', .011, .10), ('_02', .008, .16), ('_03', .006, .10)): g = np.exp(-(np.linalg.norm(X - at(f + k), axis=1) / rad / 1.5) ** 2) * (.35 + .65 * dors); col *= 1 - g[:, None] * np.array([red * .25, red * 1.1, red * 1.0])
        g = np.exp(-(np.linalg.norm(X - tp(f), axis=1) / .010) ** 2); col *= 1 - g[:, None] * np.array([.0, .10, .08])
    al_ = u(at('middle_01') - at('hand')); ac_ = u(np.cross(back, al_)) * (1 if (np.cross(back, al_) @ (at('index_01') - at('little_01'))) > 0 else -1); O = at('hand'); LH = np.linalg.norm(at('middle_01') - O); co_ = np.c_[(X - O) @ al_ / LH, (X - O) @ ac_ / LH]; lift = np.zeros(len(X))
    def line(pts, wide, high):      # (a raised line on the back of the hand: along the hand from the wrist (0) to the middle knuckle (1), across towards the first finger)
        p = np.array(pts, float); g = np.full(len(X), 9.)
        for a0, b0 in zip(p[:-1], p[1:]): e = b0 - a0; t_ = np.clip(((co_ - a0) @ e) / (e @ e), 0, 1); g = np.minimum(g, np.linalg.norm(co_ - a0 - t_[:, None] * e, axis=1) * LH)
        return high * np.exp(-(g / wide) ** 2)
    kn = {f: np.array([(at(f + '_01') - O) @ al_, (at(f + '_01') - O) @ ac_]) / LH for f in ('index', 'middle', 'ring', 'little')}
    for f in kn: lift += line([[.35, kn[f][1] * .45], kn[f] * [.93, 1]], .0026, .0007)      # tendons
    for f in kn: p_ = co_ - kn[f]; lift += (.0030 if f != 'little' else .0022) * np.exp(-((p_[:, 0] * LH + .001) / .0105) ** 2 - (p_[:, 1] * LH / .0072) ** 2)      # knuckles
    for f, g_ in (('index', 'middle'), ('middle', 'ring'), ('ring', 'little')): p_ = co_ - (kn[f] + kn[g_]) / 2; lift -= .0016 * np.exp(-((p_[:, 0] * LH - .004) / .011) ** 2 - (p_[:, 1] * LH / .0042) ** 2)      # and the dips between them
    def soft(p):      # (corners rounded off)
        p = np.array(p, float)
        for _ in range(3): p = np.concatenate([p[:1]] + [np.array([a0 * .75 + b0 * .25, a0 * .25 + b0 * .75]) for a0, b0 in zip(p[:-1], p[1:])] + [p[-1:]])
        return p
    for pts, hi_ in (([[.86, -.25], [.60, -.15], [.44, -.11], [.23, .03], [-.04, .16], [-.35, .24], [-.7, .22]], .00085), ([[.74, -.36], [.58, -.27], [.44, -.13]], .0007), ([[.90, .04], [.76, .14], [.55, .20]], .00055), ([[-.05, -.24], [-.4, -.20], [-.8, -.10]], .0005)): v_ = line(soft(pts), .0021, 1.) * np.clip(NX @ back * 1.6 - .2, 0, 1); lift += v_ * hi_; col *= 1 - v_[:, None] * np.array([.035, .012, .0]) * hi_ / .0008      # veins
    for f in ('index', 'middle', 'ring', 'little'):
        for k, hi_ in (('_02', .0015), ('_03', .0008)): a0, b0, c0 = at(f + ('_01' if k == '_02' else '_02')), at(f + k), (tp(f) if k == '_03' else at(f + '_03')); o_ = u(b0 - a0) - u(c0 - b0); o_ = o_ / max(np.linalg.norm(o_), 1e-6); q_ = X - b0 - o_ * .008; lift += hi_ * np.exp(-(np.linalg.norm(q_, axis=1) / .0075) ** 2) * np.clip(NX @ o_ * 1.5, 0, 1)
    X = X + NX * (lift * np.clip(NX @ back * 1.6 + .1, 0, 1))[:, None]
    for f in ('index', 'middle', 'ring', 'little', 'thumb'):
        tip, j3 = tp(f), at(f + '_03'); d_ = u(tip - j3); Lb = np.linalg.norm(tip - j3); side = u(np.cross(d_, back)); nb = u(np.cross(side, d_)); nb = nb if nb @ back > 0 else -nb; q_ = X - j3; along_, over, wide_ = q_ @ d_ / Lb, q_ @ nb, q_ @ side; nail = np.clip((along_ - .42) / .06, 0, 1) * np.clip((1.06 - along_) / .06, 0, 1) * np.clip((.0056 - np.abs(wide_)) / .001, 0, 1) * (NX @ nb > .45) * (np.abs(over) < .0105); col = col * (1 - nail[:, None]) + nail[:, None] * np.array(T_) * [1.12, 1.18, 1.22]
        for k in ('_02', '_03'):      # creases over the finger's joints
            p_ = at(f + k); d2_ = u(tp(f) - p_); t_ = (X - p_) @ d2_; near = np.linalg.norm(X - p_, axis=1) < .013; cr_ = sum(np.exp(-((t_ - o_) / .0006) ** 2) for o_ in (-.0024, -.0006, .0012, .0028)) * near * np.clip(NX @ nb, 0, 1); X = X - NX * (.00022 * cr_)[:, None]; col *= 1 - .10 * np.clip(cr_, 0, 1)[:, None] * [.6, 1, 1]
    NX = normals(X, F); D.add(X, F, sk, None, NX, col); PP_, F_a, Wa = r.arms[sd]; X_ = arm.moved(PP_, Wa, G, m.ix); ua_ = sum(w for k_, w in Wa.items() if k_.startswith('upperarm')) > .5; ARMS.append((X_, F_a[ua_[F_a].any(1)]))
CUP = lambda: None
if os.environ.get('HAND'):      # (only his hand and the cup, close up: as in the photo, from above, from the finger ends, from below)
    exec(open('cupat.py').read()); D.lights([((-.35, .9, 1.2), C.get('sun', .9), 60)]); K_ = 5; D.shoot(os.path.abspath(out), 240 * K_, 150 * K_, 1, cam=dict(c, F=c['F'] * K_, cx=(c['cx'] - 95) * K_, cy=(c['cy'] - 665) * K_)); mid = (m.at(G, 'middle_01_l') * .7 + m.at(G, 'hand_l') * .3); ims = [out]
    for k_, (way, up2, mid_) in enumerate(() if os.environ['HAND'] == '1' else (((0, 1, .12), (0, 0, -1), mid), ((-1, .25, .5), (0, 1, 0), mid), ((-.55, .15, 1), (0, 1, 0), m.at(G, 'middle_01_r') * .8 + m.at(G, 'hand_r') * .2))): f_ = out.replace('.png', f'_{k_}.png'); D.look(os.path.abspath(f_), 800, 600, mid_, way, up2, .26); ims.append(f_)
    P_ = [Image.open(x).convert('RGBA') for x in ims]; w = Image.new('RGBA', (2400, 750 if len(ims) == 1 else 1350), (232, 234, 240, 255)); w.paste(P_[0], (0, 0), P_[0]); ph = Image.open(os.environ['PHOTO']).convert('RGBA').crop((95, 665, 335, 815)).resize((1200, 750), 3); w.paste(ph, (1200, 0)); [w.paste(p, (800 * i, 750), p) for i, p in enumerate(P_[1:])]; w.convert('RGB').save(out.replace('.png', '.jpg'), quality=90); sys.exit()
# --- the clothes, each edge pulled to where it is in the photo (hang.py)
import hang as H; F_px = c['F']; cloth = D.material('cloth', os.path.abspath(f'{tag}_tex{m.mats[1]}.jpg'))
def shift(P, d): z = (np.array([0, c['H'], c['D']]) - P) @ np.array([0, math.sin(c['pit']), math.cos(c['pit'])]); up_ = np.array([0, math.cos(c['pit']), -math.sin(c['pit'])]); return P + (d[:, :1] * np.array([1., 0, 0]) - d[:, 1:] * up_) * (z / F_px)[:, None]
def crumple(mt, scale, much):      # (soft creases in the cloth)
    t = mt.node_tree; no = t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = scale; no.inputs['Detail'].default_value = 2; tc = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.6, 1.6, .55); mp.inputs['Rotation'].default_value = (0, .35, 0); bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Distance'].default_value = much; bu.inputs['Strength'].default_value = .8; t.links.new(tc.outputs['Object'], mp.inputs[0]); t.links.new(mp.outputs[0], no.inputs['Vector']); t.links.new(no.outputs[0], bu.inputs['Height']); t.links.new(bu.outputs[0], t.nodes['Principled BSDF'].inputs['Normal'])
crumple(cloth, 7, .012)
q = m.meshes['shorts']; Q = S0['shorts'].copy(); down = C.get('shorts_down', .042) * A.sm((.850 - Q[:, 1]) / .075); Q[:, 1] -= down; P = move('shorts', Q); P = shift(P, H.shorts(S0['shorts'], q['F'], see(c, P))[0]); FS = q['F'][(S0['shorts'][q['F']][..., 1] < .93).all(1)]; PS = P; uvs = q['uv'].copy()
from scipy.spatial import cKDTree
def borrow(sh0, uvs, FS):      # (cloth the T-shirt always hid: each little piece takes the picture of the piece mirrored below it)
    uf = uvs[FS].copy(); f3 = sh0[FS]; fy = f3[:, :, 1]; bad = np.ptp(uf, axis=1).max(1) > .05; lo_ = np.where((fy.max(1) < .832) & (fy.min(1) > .70) & ~bad)[0]; hi = np.where((fy.max(1) >= .832) | bad)[0]
    mir = f3[hi].copy(); up3 = mir[:, :, 1].max(1) >= .832; mir[up3, :, 1] = 1.664 - mir[up3, :, 1]; TX = np.asarray(Image.open(os.path.abspath(f'{tag}_tex{m.mats[1]}.jpg')).convert('RGB').resize((1024, 1024))).astype(int)
    def denim(q): px = TX[np.clip((q[:, :, 1] * 1024).astype(int), 0, 1023), np.clip((q[:, :, 0] * 1024).astype(int), 0, 1023)]; px = np.concatenate([px, TX[np.clip((q.mean(1)[:, 1] * 1024).astype(int), 0, 1023), np.clip((q.mean(1)[:, 0] * 1024).astype(int), 0, 1023)][:, None]], 1); return ((px[:, :, 2] - px[:, :, 0] > 18) & (px[:, :, 0] < 200)).all(1)
    print('denim', denim(uf[lo_]).mean().round(3)); lo_ = lo_[denim(uf[lo_])]; src = lo_[cKDTree(f3[lo_].mean(1)).query(mir.mean(1))[1]]; a_, b_, c_ = f3[src, 0], f3[src, 1], f3[src, 2]; e1, e2 = b_ - a_, c_ - a_; d11, d12, d22 = (e1 * e1).sum(1), (e1 * e2).sum(1), (e2 * e2).sum(1); dt = d11 * d22 - d12 * d12 + 1e-18
    for q_ in range(3): w_ = mir[:, q_] - a_; p1, p2 = (w_ * e1).sum(1), (w_ * e2).sum(1); s1, s2 = np.clip((d22 * p1 - d12 * p2) / dt, -3, 4), np.clip((d11 * p2 - d12 * p1) / dt, -3, 4); uf[hi, q_] = uf[src, 0] + s1[:, None] * (uf[src, 1] - uf[src, 0]) + s2[:, None] * (uf[src, 2] - uf[src, 0])
    no = hi[~denim(uf[hi])]; uf[no] = uf[src[~denim(uf[hi])]]; print('pieces put right', len(no)); return uf
uf = borrow(S0['shorts'], uvs, FS)      # (cloth the T-shirt always hid has no picture of its own: it borrows what's just below)
NS = normals(P, q['F']); D.add(P[FS].reshape(-1, 3), np.arange(len(FS) * 3).reshape(-1, 3), cloth, uf.reshape(-1, 2), NS[FS].reshape(-1, 3))
q = m.meshes['tee']; P = move('tee', S0['tee']); P = shift(P, H.tee(S0['tee'], q['F'], see(c, P))[0]); FT, (PT, uvt, QT) = A.finer(q['F'], [P, q['uv'], S0['tee']]); PT = H.in_front(PT, normals(PT, FT), FT, [(PS, FS)], c, .006); PT = H.all_round(PT, FT, [(PS, FS)], c, .006, normals, QT[:, 2] < -.02, (180,)); D.add(PT, FT, cloth, uvt, normals(PT, FT))
# the overshirt: cut at the armholes, sides, shoulders and collar as a real one is, each piece with its threads running straight
q = m.meshes['shirt']; Q = S0['shirt']; P = move('shirt', Q); al, ar, nk = share('shirt', ('upperarm', 'forearm', 'hand'), '_l'), share('shirt', ('upperarm', 'forearm', 'hand'), '_r'), share('shirt', ('neck', 'head')); s_ = see(c, P)
db, _ = H.shirt(Q, q['F'], s_, al, ar); ds, _ = H.sleeve(Q, s_, al, a_('upperarm_l'), up, L); k = A.sm((al - .25) / .5)[:, None]; kr = A.sm((ar - .1) / .5)[:, None]; P = shift(P, (db * (1 - k) + ds * k) * (1 - kr))
F = q['F']; zs = Q[:, 2] + .008; X = [P, Q, al, ar, nk, zs]; F, X = A.finer(F, X)
for g, lv in ((2, .5), (3, .5), (4, .55), (5, 0)): F, _, X = A.cut(F, X[g] - lv, X)
P, Q = X[:2]; P = H.in_front(P, normals(P, F), F, [(PT, FT)], c, .007); P = H.all_round(P, F, [(PT, FT)], c, .006, normals, X[5] < -.02, (180,)); P = H.all_round(P, F, ARMS, c, .004, normals, ((X[2] > .5) | (X[3] > .5)) & (X[5] < .0), (180,)); P = H.all_round(P, F, ARMS, c, .004, normals, X[2] > .5, (0,)); N = normals(P, F); mean = lambda g: X[g][F].mean(1); sl, sr = mean(2) > .5, mean(3) > .5; co = (mean(4) > .55) & ~sl & ~sr; fr = mean(5) > 0; per = .0134; UV = np.zeros((len(F), 3, 2)); body_ = ~(sl | sr | co)
for on, d_, sd_ in ((body_ & fr, (0, 1., -.55), 1), (body_ & ~fr, (0, 1., .55), 1), (co, (0, 1., 0), 1)): UV[on] = H.unroll(Q, F[on], lambda n, p, d_=d_: np.tile(np.array(d_, float), (len(n), 1)), sd_)
Qf = Q[F]
for on, q_ in ((sl, 1), (sr, -1)): U = Qf[on] * [q_, 1, 1] - a_('upperarm_l'); e1 = up; e2 = u(np.array([1., 0, 0]) - e1 * e1[0]); e3 = np.cross(e1, e2); th = np.arctan2(U @ e3, U @ e2); th[:] = th[:, :1] + (th - th[:, :1] + np.pi) % (2 * np.pi) - np.pi; UV[on] = np.stack([th * C.get('sleeve_r', .092 if q_ > 0 else .078), U @ e1], -1)
UV /= per * 4; fm = D.material('check', os.path.abspath('check_tile.png')); crumple(fm, 9, .010); idx = np.arange(len(F) * 3).reshape(-1, 3); D.add(P[F].reshape(-1, 3), idx, fm, UV.reshape(-1, 2), N[F].reshape(-1, 3))
# --- the cup
if C.get('cup', 1):
    exec(open('cupat.py').read())
if cam is None: D.lights([((-.35, .9, 1.2), C.get('sun', .9), 60)]); D.shoot(os.path.abspath(out), 1012, 1888, sc, cam=c)
else: D.lights([((-.35, .9, 1.2), C.get('sun', .9), 60)]); D.shoot(os.path.abspath(out), 1100, 1888, sc, ortho=(float(v[r.i['x']]) * math.cos(math.radians(cam)), .87, 1.9, cam))
im = Image.open(out).convert('RGBA'); w = Image.new('RGBA', im.size, 'white'); w.alpha_composite(im); w.convert('RGB').save(out.replace('.png', '_white.png'))
