# HIS WALKING BODY'S OWN ARM AND HAND, ROUND THE CUP AS IN THE PHOTO: run in the folder tools/studio/photo/ works in (dressed.glb, mh.pkl, clothes.json): WORK=<scratch> python3 <this> <work folder> <name> <pose.json> <out.png> [samples]
# everything else in the picture (clothes, cup, light, camera) is tools/studio/photo/still.py's, so the two hands can be laid side by side. Only what the camera sees of the hand is drawn, never the photo.
import sys, os, pickle, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); X, name, pose, out = sys.argv[1:5]; n = (sys.argv[5:6] or ['8'])[0]
s = open(HERE + '/../../studio/photo/still.py').read(); a, b = s.index('ARMS = []'), s.index('CUP = lambda: None'); c = s.index("if cam is None: D.lights("); extra = '''
ARMS = []; import pickle as pk_, skin as sk_
w_ = pk_.load(open(WHERE + '.pkl', 'rb')); mw = w_['m']; MADE = w_['hand']['made']; JT = w_['hand']['joints']; BN = w_['BN']; side_ = mw['W'][:, w_['I']['armcols']].sum(1) * np.where(MADE[:, 0] > 0, 1, -1)
def rigid(A, B_): a0, b0 = A.mean(0), B_.mean(0); U, _, V = np.linalg.svd((A - a0).T @ (B_ - b0)); R = V.T @ np.diag([1, 1, np.sign(np.linalg.det(V.T @ U.T))]) @ U.T; M = np.eye(4); M[:3, :3] = R; M[:3, 3] = b0 - R @ a0; return M, np.abs((A - a0) @ R.T + b0 - B_).max()
for sd, q_ in (('l', 1), ('r', -1)):
    ks = [k for k in JT if not k.endswith('_tip') and k != 'forearm_twist']; mine_ = np.array([JT[k] * [q_, 1, 1] for k in ks]); theirs = np.array([m.W0[m.ix[f'{k}_{sd}']][:3, 3] for k in ks]); S2, e2 = rigid(mine_, theirs); sh_ = w_['hand']['shoulder'] * [q_, 1, 1]; hx_ = np.cross(JT['forearm'] * [q_, 1, 1] - sh_, mine_[ks.index('hand')] - JT['forearm'] * [q_, 1, 1]); hy_ = np.cross(a_(f'forearm_{sd}') - a_(f'upperarm_{sd}'), a_(f'hand_{sd}') - a_(f'forearm_{sd}')); el_ = JT['forearm'] * [q_, 1, 1]; S1, e1 = rigid(np.array([sh_, el_, el_ + u(hx_) * .1]), np.array([el2 := m.W0[m.ix['forearm_' + sd]][:3, 3] - u(m.W0[m.ix['forearm_' + sd]][:3, 3] - a_('upperarm_' + sd)) * .27, m.W0[m.ix['forearm_' + sd]][:3, 3], m.W0[m.ix['forearm_' + sd]][:3, 3] + u(hy_) * .1])); print('laid on his own bones, off by mm', round(1000 * e2, 3), round(1000 * e1, 3))
    on_ = (side_ * q_ > .5)[mw['F']].all(1); Fm = mw['F'][on_]; H4 = np.c_[MADE, np.ones(len(MADE))]; P_ = np.zeros((len(MADE), 3)); W_n = mw['W'] / mw['W'].sum(1, keepdims=True)
    for i_, bn in enumerate(BN):
        k_ = W_n[:, i_] > 0
        if k_.any() and (side_ * q_ > .5)[k_].any(): k_ &= side_ * q_ > .5; P_[k_] += W_n[k_, i_:i_ + 1] * (H4[k_] @ ((G[m.ix[bn]] if bn in m.ix else np.eye(4)) @ (S1 if bn.startswith(('upperarm', 'clav', 'chest')) else S2)).T)[:, :3]
    N_ = np.zeros((len(P_), 3)); fn_ = np.cross(P_[Fm[:, 1]] - P_[Fm[:, 0]], P_[Fm[:, 2]] - P_[Fm[:, 0]]); [np.add.at(N_, Fm[:, k], fn_) for k in range(3)]; N_ /= np.maximum(np.linalg.norm(N_, axis=1, keepdims=True), 1e-12)
    mt_ = D.material('his' + sd, WHERE + '.png', WHERE + '_n.png', True, .6); pb_ = mt_.node_tree.nodes['Principled BSDF']; pb_.inputs['Roughness'].default_value = .62; pb_.inputs['Specular IOR Level'].default_value = .25; pb_.inputs['Subsurface Weight'].default_value = .12; pb_.inputs['Subsurface Radius'].default_value = (.012, .004, .002)
    D.add(P_[Fm].reshape(-1, 3), np.arange(len(Fm) * 3).reshape(-1, 3), mt_, mw['uv'][on_].reshape(-1, 2), N_[Fm].reshape(-1, 3), mw['col'][on_].reshape(-1, 3)); ua_ = mw['W'][:, [BN.index(f'upperarm_{sd}'), BN.index(f'upperarm_twist_{sd}')]].sum(1) > .5; ARMS.append((P_, Fm[ua_[Fm].any(1)]))
'''
end = '''
bpy.context.scene.render.threads_mode = 'FIXED'; bpy.context.scene.render.threads = 2; D.lights([((-.35, .9, 1.2), C.get('sun', .9), 60)])
if cam is None: K_ = 5; D.shoot(os.path.abspath(out), 240 * K_, 150 * K_, 1, cam=dict(c, F=c['F'] * K_, cx=(c['cx'] - 95) * K_, cy=(c['cy'] - 665) * K_))
'''
sys.path.insert(0, HERE + '/../../studio/photo'); sys.path.append(HERE); sys.argv = ['still.py', 'dressed.glb', pose, out, n, '1', 'photo']; exec(compile(s[:a] + extra + s[b:c] + end, 'still.py', 'exec'), dict(__name__='still', WHERE=os.path.abspath(f'{X}/{name}')))
