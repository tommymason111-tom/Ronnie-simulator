# pack.py: a made person (make.py) turned into what the game wants: metres, stood on the floor, one point for each place on the picture, how much
# of the head's turn each follows, and their joints, fingers and eyes in js/xmas/family.js's form. python pack.py <id> <dir> <raw dir>
import sys, os, json, pickle; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np; from PIL import Image; from geo import *; from cast import CAST
def main(id, d, raw):
    m = np.load(f'{d}/{id}.mesh.npz'); k = pickle.load(open(f'{d}/{id}.marks.pkl', 'rb')); J = k['J']; os.makedirs(raw, exist_ok=True); P, F, U, N = m['P'], m['F'], m['U'], m['N']; pt = np.zeros(len(P), int); names = [str(n) for n in m['names']]
    for c in range(3): pt[F[:, c]] = m['part']
    lo = P[:, 1].min(); z0 = (J['spine02'][0][2] + J['upperarm01.L'][0][2] * 2) / 3 + 0.0; h = k['top'] - lo; G = lambda p: ((np.asarray(p) - [0, lo, z0]) * 0.1)
    # how much of the head's turn: all of the head, hats, hair and eyes; the neck easing; nothing of the clothes
    head = np.isin(pt, [i for i, n in enumerate(names) if n in ('hair', 'tache', 'bun', 'eyeL', 'eyeR', 'cap', 'peak', 'cord', 'badge', 'btn', 'band', 'helmet', 'boss', 'bowler')]); hw = np.where(head, 1.0, 0.0); hd = pt == names.index('head'); hw[hd] = m['share'][hd]
    # (a boot and the trouser leg from half way up the thigh down are one leg or the other's and nobody else's: js/legs.js bends them. The rest it works out for itself, as for the family)
    q = G(P); hy, ky = G(J['upperleg01.L'][0])[1], G(J['lowerleg01.L'][0])[1]; low = os.environ.get('LEGS', '1') == '1'; piece = np.where(low & np.isin(pt, [names.index('trousers'), names.index('boots')]) & (q[:, 1] < (hy + ky) / 2), np.where(q[:, 0] > 0, 2, 3), 0).astype('f4')
    # one point for each different (place, picture place)
    key = np.concatenate([np.repeat(np.arange(len(F)), 3)[:, None] * 0 + F.reshape(-1, 1), np.round(U.reshape(-1, 2) * 16384)], 1); u, i, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); v = F.reshape(-1)[i]; idx = inv.ravel().reshape(-1, 3); uv = U.reshape(-1, 2)[i]; W = lambda n, a, t: np.asarray(a, t).tofile(f'{raw}/{n}.bin')
    W('pos', G(P[v]), 'f4'); W('nrm', N[v], 'f4'); W('uv', np.stack([uv[:, 0], 1 - uv[:, 1]], 1), 'f4'); W('idx', idx, 'u4'); W('hw', np.stack([hw[v], np.ones(len(v)), piece[v] / 3, 0 * hw[v]], 1), 'f4')
    r = lambda a, n=4: [round(float(x), n) for x in a]; jm = lambda n, e=0: G(J[n][e]); s = lambda q: [abs(q[0]), q[1], q[2]]; H = h * 0.1; fing = {}
    for sd, nm in (('L', 'lArmL'), ('R', 'lArmR')):
        f = []
        for i in (2, 3, 4, 5, 1): a, b = (jm(f'finger{i}-1.{sd}'), jm(f'finger{i}-1.{sd}', 1)) if i > 1 else (jm(f'finger1-2.{sd}'), jm(f'finger1-2.{sd}', 1)); base = a + (b - a) * (0.42 if i > 1 else 0.1); f.append(r([*base, *jm(f'finger{i}-3.{sd}', 1)]))
        w = jm(f'wrist.{sd}'); al = np.mean([(np.array(q[:3]) + q[3:]) / 2 - w for q in f[1:3]], 0); al /= np.linalg.norm(al)      # (which way the hand points: from the wrist to half way along the middle fingers)
        fing[nm] = dict(r=round(0.0152 * H / 1.68 * (0.93 if CAST[id]['body']['gender'] < .5 else 1.05), 4), f=f, a=r(al, 3))
    eye = {sd: r(G(np.array(k['eye'][sd][0]) + [0, 0, k['eye'][sd][1]])) for sd in 'LR'}; sh, el, tip, hip, kn, an, hj = jm('upperarm01.L'), jm('lowerarm01.L'), jm('finger3-3.L', 1), jm('upperleg01.L'), jm('lowerleg01.L'), jm('foot.L'), jm('head')
    bind = dict(sh=r(sh, 3), el=r(el, 3), ha=r(tip, 3), hipX=round(hip[0] * 0.92, 3), hipY=round(hip[1] - 0.035 * H / 1.68, 3), kneeY=round(kn[1], 3), kneeX=round(kn[0], 3), ankX=round(an[0], 3), kneeZ=round(kn[2] - 0.01, 3), ankZ=round(an[2], 3), neckY=round(jm('neck01')[1] - 0.005, 3), topY=round(H, 3), headZ=round(float(G(k['c'])[2]), 3))
    g = CAST[id].get('girth', 1.0); bind.update({a: round(b * H * g, 3) for a, b in dict(chestW=.1, chestD=.072, pelvisW=.088, arm=.03, leg=.045).items()}); body = dict(shoulders='../dream/shoulders/' + id, fingers=fing, eyes=eye, h=round(H, 3), doubleSide=True, softShoulders=True, neckR=0.09, girth=g, bind=bind); json.dump(body, open(f'{raw}/body.json', 'w')); print(id, 'points', len(v), 'triangles', len(idx), 'height', round(H, 3)); print(json.dumps(body))
    c = Image.open(f'{d}/{id}.col.png'); n = np.asarray(Image.open(f'{d}/{id}.nrm.png')).copy(); n[:, :, 1] = 255 - n[:, :, 1]; n = Image.fromarray(n); c.save(f'{raw}/col.webp', quality=88, method=6); n.save(f'{raw}/nrm.webp', quality=86, method=6)      # (green the other way up: js/ragdoll.js draws them that way)
if __name__ == '__main__': main(*sys.argv[1:4])
