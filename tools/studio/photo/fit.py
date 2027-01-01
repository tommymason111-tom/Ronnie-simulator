# HIS POSE FROM THE PHOTO: every joint turned until his eyes, ears, shoulders, elbow, wrist, knuckles, fingertips, hips, knees and shoes land where they are in the picture.
# fit.py <model.glb> <pose out.json>: the camera (3.2 m away, at chest height: from the shed's straight lines the horizon is at y 500), the pose, and his arms' lengths
import sys, json, numpy as np, math; from model import *; from scipy.optimize import least_squares; from scipy.spatial.transform import Rotation as Ro
u = lambda v: v / np.linalg.norm(v); rv = lambda a, d: Ro.from_rotvec(np.asarray(a, float) * d).as_matrix(); W_, H_ = 1012, 1888; F = 3160.
class Rig:
    def __init__(s, path, up=.27, fo=.245, hand=.97, thick=1., fthick=1.):
        import arm; s.m = m = Model(path); G = m.pose({}); a = lambda n: m.at(G, n); s.ax = {}; s.a = a; s.size = (up, fo, hand); s.tips = {}; s.arms = {}
        hx = u(np.cross(a('forearm_l') - a('upperarm_l'), a('hand_l') - a('forearm_l'))); st = {n: a(n) for n in ('upperarm_l', 'forearm_l', 'hand_l')}; PP, FF, WW, jt, _ = arm.place(st, hx, up, fo, hand, thick, fthick); mir = np.array([-1., 1, 1])
        for sd, q in (('l', 1), ('r', -1)):
            for n, p in jt.items():
                p = p * (mir if q < 0 else 1)
                if n.endswith('_tip'): s.tips[f'{n}_{sd}'] = (n[:-4] + '_03_' + sd, p)
                else:
                    for k in [n] + ([n.replace('_0', '_j')] if '_0' in n else []): m.W0[m.ix[f'{k}_{sd}']][:3, 3] = p
            s.arms[sd] = (tuple(P * (mir if q < 0 else 1) for P in PP), FF if q > 0 else FF[:, ::-1], {f'{k}_{sd}': w for k, w in WW.items()})
        for sd in 'lr':
            s.ax['forearm_' + sd] = u(np.cross(a('forearm_' + sd) - a('upperarm_' + sd), a('hand_' + sd) - a('forearm_' + sd)))
            s.ax['roll_' + sd] = u(a('hand_' + sd) - a('forearm_' + sd)); s.ax['shin_' + sd] = np.array([1., 0, 0]); ac = a('index_01_' + sd) - a('little_01_' + sd)
            
            s.ax['wrist' + sd] = (lambda d: (lambda x: x if sd == 'l' else -x)(u(ac - d * (ac @ d))))(u(a(f'index_02_{sd}') - a(f'index_01_{sd}')))
            for f in ('index', 'middle', 'ring', 'little'):      # (each finger's own hinge, turned with the arch of the hand)
                d = u(a(f'{f}_02_{sd}') - a(f'{f}_01_{sd}')); x = u(ac - d * (ac @ d)); bk = np.cross(x, d); w_ = u(np.array([1., 0, 0]) * (1 if sd == 'l' else -1)); bk = bk if bk @ w_ > 0 else -bk; x = arm.turn(d, arm.ROLL[f] * (1 if np.cross(d, bk) @ ac < 0 else -1)) @ x; s.ax[f + sd] = -x if sd == 'l' else x      # (+ curls towards the palm)
        B = m.meshes['body']; P = m.skin(G, 'body')[0]; s.P0 = P; near = lambda x, y: (lambda k: k[P[k, 2] > P[k, 2].max() - .012][np.hypot(P[k[P[k, 2] > P[k, 2].max() - .012], 0] - x, P[k[P[k, 2] > P[k, 2].max() - .012], 1] - y).argmin()])(np.where(np.hypot(P[:, 0] - x, P[:, 1] - y) < .010)[0]); px = lambda X, Y: near((X - 350) * .0005, 1.5 + (450 - Y) * .0005)
        hd = np.where(P[:, 1] > 1.44)[0]; ear = lambda q, y: hd[(np.abs(P[hd, 1] - y) < .004).nonzero()[0]][(q * P[hd[(np.abs(P[hd, 1] - y) < .004).nonzero()[0]], 0]).argmax()]
        s.V = dict(eye_r=px(290, 345), eye_l=px(412, 345), nose=px(350, 400), mouth=px(350, 465), chin=px(350, 548), ear_r=ear(-1, 1.5525), ear_l=ear(1, 1.5525), lobe_r=ear(-1, 1.506), lobe_l=ear(1, 1.506), top=P[:, 1].argmax())
        sh = np.where(P[:, 1] < .10)[0]; s.shoe = {sd: sh[(P[sh, 0] > 0) == (sd == 'l')] for sd in 'lr'}; s.shoe = {k: v[::3] for k, v in s.shoe.items()}; s.sole = {}
        for sd, v in s.shoe.items(): Q = P[v]; low = v[Q[:, 1] < .012]; L = P[low]; s.sole[sd] = [low[L[:, 2].argmin()], low[L[:, 2].argmax()], low[L[:, 0].argmin()], low[L[:, 0].argmax()]]; s.V['toe_' + sd] = v[Q[:, 2].argmax()]; s.V['heel_' + sd] = v[(Q[:, 2] + 9 * (Q[:, 1] > .03)).argmin()]
        T = m.meshes['tee']; Pt = m.skin(G, 'tee')[0]; k = np.where((np.abs(Pt[:, 0]) < .012) & (Pt[:, 2] > .02))[0]; s.pit = k[Pt[k, 1].argmax()]
        s.names = ['D', 'H', 'pit', 'x', 'y', 'yaw', 'lean', 'side'] + [f'{b}{i}' for b in ('sp', 'nk') for i in 'xyz'] + [f'cl{sd}{i}' for sd in 'lr' for i in 'yz'] + [f'ua{sd}{i}' for sd in 'lr' for i in 'xyz'] + [f'{n}{sd}' for sd in 'lr' for n in ('el', 'ro', 'wb', 'ws')] + [f'{f}{i}l' for f in ('in', 'mi', 'ri', 'li') for i in '1s2'] + [f'{n}{sd}' for sd in 'lr' for n in ('tx', 'ty', 'tz', 'kn', 'fx', 'fy', 'fz')] + ['t1x', 't1y', 't1z', 't2', 't3', 'spare']
        s.i = {n: k for k, n in enumerate(s.names)}
        s.sub = {}; ids = sorted(set(s.V.values()) | {x for v in s.sole.values() for x in v} | {x for v in s.shoe.values() for x in v}); s.sub = np.array(ids); s.back = {v: k for k, v in enumerate(ids)}
        s.R0 = {n: a(n) for n in ('upperarm_l', 'forearm_l', 'hand_l', 'upperarm_r', 'forearm_r', 'hand_r')}; s.dig = {'in': 'index', 'mi': 'middle', 'ri': 'ring', 'li': 'little'}
    def turns(s, v):
        g = lambda n: v[s.i[n]]; D = {}; E = lambda *n: Ro.from_rotvec([g(k) for k in n]).as_matrix()
        third = Ro.from_rotvec(np.array([g('spx'), g('spy'), g('spz')]) / 3).as_matrix()
        for b in ('spine_01', 'spine_02', 'chest'): D[b] = third
        D['neck'] = Ro.from_rotvec(np.array([g('nkx'), g('nky'), g('nkz')]) * .4).as_matrix(); D['head'] = Ro.from_rotvec(np.array([g('nkx'), g('nky'), g('nkz')]) * .6).as_matrix()
        for sd in 'lr':
            D['clavicle_' + sd] = Ro.from_rotvec([0, g('cl' + sd + 'y'), g('cl' + sd + 'z')]).as_matrix(); R = E('ua' + sd + 'x', 'ua' + sd + 'y', 'ua' + sd + 'z'); D['upperarm_' + sd] = R; d = u(s.R0['forearm_' + sd] - s.R0['upperarm_' + sd]); e = u(R @ d); c = np.cross(d, e); D['upperarm_twist_' + sd] = Ro.from_rotvec(c / max(np.linalg.norm(c), 1e-9) * math.atan2(np.linalg.norm(c), d @ e)).as_matrix()
            D['forearm_' + sd] = rv(s.ax['forearm_' + sd], g('el' + sd)); D['forearm_twist_' + sd] = rv(s.ax['roll_' + sd], g('ro' + sd) * .75); ac = s.ax['wrist' + sd]; r = s.ax['roll_' + sd]; pn = u(np.cross(ac, r)); D['hand_' + sd] = rv(r, g('ro' + sd)) @ rv(ac, g('wb' + sd)) @ rv(pn, g('ws' + sd))
            R = E('tx' + sd, 'ty' + sd, 'tz' + sd); D['thigh_' + sd] = R; d = np.array([0, -1., 0]); e = R @ d; c = np.cross(d, e); D['thigh_twist_' + sd] = Ro.from_rotvec(c / max(np.linalg.norm(c), 1e-9) * math.atan2(np.linalg.norm(c), d @ e)).as_matrix()
            D['shin_' + sd] = rv([1, 0, 0], g('kn' + sd)); D['foot_' + sd] = E('fx' + sd, 'fy' + sd, 'fz' + sd)
        d2, d3 = u(s.a('thumb_02_l') - s.a('thumb_01_l')), u(s.a('thumb_03_l') - s.a('thumb_02_l')); tx = u(np.cross(d2, d3)); D['thumb_01_l'] = E('t1x', 't1y', 't1z'); D['thumb_02_l'] = rv(tx, g('t2')); D['thumb_03_l'] = rv(tx, g('t3'))
        for i in (1, 2, 3): D[f'thumb_j{i}_l'] = Ro.from_rotvec(Ro.from_matrix(D[f'thumb_0{i}_l']).as_rotvec() * .5).as_matrix()
        for k, f in s.dig.items():
            x = s.ax[f + 'l']; d = u(s.a(f + '_02_l') - s.a(f + '_01_l')); D[f + '_01_l'] = rv(u(np.cross(x, d)), g(k + 'sl')) @ rv(x, g(k + '1l')); D[f + '_02_l'] = rv(x, g(k + '2l')); D[f + '_03_l'] = rv(x, g(k + '2l') * .75)
            k_ = {'in': 0, 'mi': 1, 'ri': 2, 'li': 3}[k]; xr = s.ax[f + 'r']      # (the hidden hand hangs loosely curled, more towards the little finger)
            for i, dg in ((1, (16, 20, 24, 27)[k_]), (2, (28, 33, 36, 36)[k_]), (3, (17, 20, 22, 22)[k_])): D[f'{f}_0{i}_r'] = rv(xr, math.radians(dg))
            for sd in 'lr':
                for i in (1, 2, 3): D[f'{f}_j{i}_{sd}'] = Ro.from_rotvec(Ro.from_matrix(D[f'{f}_0{i}_{sd}']).as_rotvec() * .5).as_matrix()
        return D
    def root(s, v): g = lambda n: v[s.i[n]]; p = s.a('hips'); A = np.eye(4); R = rv([0, 1, 0], g('yaw')) @ rv([1, 0, 0], g('lean')) @ rv([0, 0, 1], g('side')); A[:3, :3] = R; A[:3, 3] = np.array([g('x'), g('y'), 0]) - R @ p; return A
    def moved(s, v):
        """every bone's moving matrix, the arm's length let out along it"""
        m = s.m; D = s.turns(v); G = {}; root = s.root(v); L = {}
        for i in m.order:
            up = G[m.parent[i]] if m.parent[i] >= 0 else root; n = m.names[i]; l = L.get(n)
            if l: a, b = s.R0[l[1]], s.R0[l[2]]; T = np.eye(4); T[:3, 3] = u(b - a) * (l[0] - np.linalg.norm(b - a)); up = up @ T
            R = D.get(n)
            if R is None: G[i] = up; continue
            p = m.W0[i][:3, 3]; A = np.eye(4); A[:3, :3] = R; A[:3, 3] = p - R @ p; G[i] = up @ A
        return G
    def cam(s, v): return dict(F=F, D=float(v[s.i['D']]), H=float(v[s.i['H']]), pit=float(v[s.i['pit']]), cx=506., cy=944.)
def see(c, p): p = np.atleast_2d(p); d = p - [0, c['H'], c['D']]; q = c['pit']; up = np.array([0, math.cos(q), -math.sin(q)]); fw = np.array([0, -math.sin(q), -math.cos(q)]); z = d @ fw; return np.c_[c['cx'] + c['F'] * d[:, 0] / z, c['cy'] - c['F'] * (d @ up) / z]
def part(m, G, name, ids): q = m.meshes[name]; K = np.array([G[i] @ m.W0[i] for i in m.joints]) @ m.ibm; M = np.einsum('vk,vkij->vij', q['W'][ids], K[q['J'][ids]]); return np.einsum('vij,vj->vi', M, np.c_[q['P'][ids], np.ones(len(ids))])[:, :3]
# where things are in the photo, and how sure (pixels)
T = json.load(open('targets.json'))
def errors(v, r, T=T, full=False):
    m = r.m; G = r.moved(v); c = r.cam(v); at = lambda n: m.at(G, n); e = {}; V = part(m, G, 'body', r.sub); g = lambda n: v[r.i[n]]; q = lambda k: V[r.back[k]]
    for n, (x, y, sx, sy) in T['points'].items():
        if n == 'pit': p = part(m, G, 'tee', np.array([r.pit]))[0]
        elif n == 'hipmid': p = (at('thigh_l') + at('thigh_r')) / 2
        elif n in r.tips: b_, p_ = r.tips[n]; p = (G[m.ix[b_]] @ np.r_[p_, 1])[:3]
        elif n in r.V: p = q(r.V[n])
        else: p = at(n)
        s_ = see(c, p)[0]; e[n] = [(s_[0] - x) / sx, (s_[1] - y) / sy]
    for n, (y, x, sx) in T['shins'].items(): a, b = see(c, at('shin_' + n))[0], see(c, at('foot_' + n))[0]; t = (y - a[1]) / (b[1] - a[1]); e['shin' + n] = [(a[0] + (b[0] - a[0]) * t - x) / sx]
    for sd in 'lr': s_ = see(c, V[[r.back[k] for k in r.shoe[sd]]]); t = T['shoes'][sd]; e['shoe' + sd] = [(s_[:, 0].min() - t[0]) / 3, (s_[:, 0].max() - t[1]) / 3, (s_[:, 1].max() - t[2]) / 4]; e['flat' + sd] = [q(k)[1] / .002 for k in r.sole[sd]]
    hz = c['cy'] - F * math.tan(c['pit']); e['horizon'] = [(hz - 500) / 12]
    for n, (val, sd) in T['prior'].items(): e['~' + n] = [(g(n) - val) / sd]
    if 'round' in T:      # (his fingers go round the cup: the first length comes a little towards the camera, the middle joints are well bent)
        for f, (dz, sg) in T['round'].items(): e['round_' + f] = [(at(f + '_02_l')[2] - at(f + '_01_l')[2] - dz) / sg]
    if 'thumb' in T: x, y, z = T['thumb']; tp = lambda n: (G[m.ix[r.tips[n][0]]] @ np.r_[r.tips[n][1], 1])[:3]; p = tp('thumb_tip_l'); s_ = see(c, p)[0]; k = tp('middle_tip_l')[2] * .5 + at('middle_01_l')[2] * .5; e['thumb'] = [(s_[0] - x) / 6, (s_[1] - y) / 6, (p[2] - (k - z)) / .005]
    if 'depth' in T:
        for n, (z, sd) in T['depth'].items(): e['z' + n] = [((r.root(np.where(np.arange(len(v)) >= 0, v, v))[:3, :3].T @ (at(n) - at('hips')))[2] - z) / sd]
    return e if full else np.concatenate([np.ravel(x) for x in e.values()])
def start(r): v = np.zeros(len(r.names)); v[r.i['D']], v[r.i['H']], v[r.i['pit']], v[r.i['x']], v[r.i['y']], v[r.i['yaw']] = 3.2, 1.29, math.radians(8), -.25, .87, -.2; v[r.i['ell']] = 1.4; v[r.i['ual' + 'x']] = -.1; v[r.i['tyl']], v[r.i['tyr']] = .75, -.4; return v
if __name__ == '__main__':
    import time; t = time.time(); r = Rig(sys.argv[1], *[float(x) for x in sys.argv[3:6]]); v = start(r) if len(sys.argv) < 7 else np.array([json.load(open(sys.argv[6]))['v'][k] for k in r.names]); [v.__setitem__(r.i[k + '2l'], .8) for k in ('in', 'mi', 'ri', 'li')]; 
    on = np.array([k for k, n in enumerate(r.names) if len(sys.argv) < 7 or n in ('ell', 'rol', 'wbl', 'wsl', 'ualx', 'ualy', 'ualz', 'clly', 'cllz', 't1x', 't1y', 't1z', 't2', 't3', 'spare') or n[:2] in ('in', 'mi', 'ri', 'li') and n[-1] == 'l']); lo = np.array([-math.radians(8) if r.names[k][:2] in ('in', 'mi', 'ri', 'li') and r.names[k][2] == '1' else math.radians(12) if r.names[k][:2] in ('in', 'mi', 'ri', 'li') and r.names[k][2] == '2' else -np.inf for k in on])      # (given a pose to start from: only his left arm and hand are fitted again)
    for k in ('in', 'mi', 'ri', 'li'): v[r.i[k + '1l']] = .1
    def some(x): w = v.copy(); w[on] = x; return errors(w, r)
    s_ = least_squares(some, np.maximum(v[on], lo + 1e-3), bounds=(lo, np.inf), x_scale=.1, loss='soft_l1', max_nfev=45); v[on] = s_.x; e = errors(v, r, full=True)
    json.dump(dict(size=r.size, v=dict(zip(r.names, v.tolist())), cam=r.cam(v)), open(sys.argv[2], 'w'), indent=0); print(round(time.time() - t), 's, cost', round(s_.cost, 1)); c = r.cam(v); G = r.moved(v)
    print({k: round(float(x), 3) for k, x in zip(r.names, v)}); print('off by, pixels:', {n: [round(e[n][0] * T['points'][n][2]), round(e[n][1] * T['points'][n][3])] for n in T['points']}); print({n: np.round(x, 1).tolist() for n, x in e.items() if n.startswith(('sh', 'fl', 'ho', 'z'))}); print('leaning on a guess:', {n: round(x[0], 1) for n, x in e.items() if n[0] == '~' and abs(x[0]) > 1})
