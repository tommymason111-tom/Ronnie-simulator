#!/usr/bin/env python3
"""hems.py <who,...> [--try]: shirts, T-shirts and jackets whose bottom went with a leg. A new body's weights were worked out by what each point lies nearest to, so a long shirt's hem was told by the thigh under it: the back of Noah's dipped to a point with each step (and hung down when he sat), where today's stays level on his hips.
Each point of the new cloth from the waist to the hem is looked up on today's body: the nearest cloth of the same colour facing the same way. Where today's goes with a leg a fifth less than the new one does, the new one takes today's shares, eased in round the edges. Nothing else in the file changes"""
import json, os, struct, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import load
from scipy.spatial import cKDTree
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def read(f):
    g = load.Glb(f); pr = g.g['meshes'][0]['primitives'][0]; A = pr['attributes']; P, N, UV = (g.get(A[k]).astype(float) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0')); UV = UV / 65535 if UV.max() > 2 else UV; J, W = g.get(A['JOINTS_0']).astype(int), g.get(A['WEIGHTS_0']).astype(float); W = W / W.sum(1, keepdims=True)
    im = np.asarray(load.image(g, g.g['textures'][g.g['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']).convert('RGB')).astype(float) / 255; H, Q = im.shape[:2]; names = [g.g['nodes'][i].get('name', '') for i in g.g['skins'][0]['joints']]
    leg = np.array([any(k in n for k in ('thigh', 'shin', 'knee', 'foot', 'calf')) for n in names]); return g, pr, P, unit(N), im[(UV[:, 1] * H).astype(int).clip(0, H - 1), (UV[:, 0] * Q).astype(int).clip(0, Q - 1)], J, W, names, leg, (W * leg[J]).sum(1)
for who in sys.argv[1].split(','):
    f = load.ROOT + f'/assets/squad/{who}_body.glb'; b = bytearray(open(f, 'rb').read()); n = struct.unpack('<I', b[12:16])[0]
    g, pr, P, N, C, J, W, names, leg, L = read(f); _, _, P0, N0, C0, J0, W0, names0, leg0, L0 = read(load.ROOT + f'/assets/squad/{who}_rig.glb'); ys = P[:, 1].max()
    # (which of it's the top: nearer in colour to the chest's than to the thighs')
    def top(P, N, C, L): chest, legs = (np.median(C[(P[:, 1] > lo * ys) & (P[:, 1] < hi * ys) & (np.abs(P[:, 0]) < .16)], 0) for lo, hi in ((.6, .7), (.38, .43))); return np.abs(C - chest).sum(1) < .6 * np.abs(C - legs).sum(1), np.abs(chest - legs).sum()
    (t, gap), (t0, _) = top(P, N, C, L), top(P0, N0, C0, L0); band = lambda P: (P[:, 1] > .36 * ys) & (P[:, 1] < .6 * ys) & (np.abs(P[:, 0]) < .36)
    V = np.unique(np.round(P * 1e4).astype(int), axis=0, return_inverse=True)[1].ravel(); F = V[g.get(pr['indices']).astype(int).reshape(-1, 3)]; u = np.zeros(V.max() + 1, bool); u[V[t]] = True      # (and what's sewn to it: the turned-up edge can be dark)
    for _ in range(3): k9 = (u[F].sum(1) == 2); u[F[k9].ravel()] = True
    t = u[V]
    if gap < .25: print(who, 'top and bottoms the same colour: not looked at'); continue
    z, z0 = np.flatnonzero(t & band(P)), np.flatnonzero(t0 & band(P0)); d, j = cKDTree(P0[z0]).query(P[z], 40, distance_upper_bound=.09); ok = np.isfinite(d); j = z0[np.where(ok, j, 0)]; g9 = ok * np.exp(-np.where(ok, d, 9) ** 2 / (2 * .02 ** 2)) * ((N0[j] * N[z][:, None]).sum(2) > .2); any9 = ok * np.exp(-np.where(ok, d, 9) ** 2 / (2 * .03 ** 2)); g9 = np.where(g9.sum(1, keepdims=True) > 1e-3, g9, any9); has = g9.sum(1) > 1e-4; want = (g9 * L0[j]).sum(1) / np.maximum(g9.sum(1), 1e-9)
    low = P[z, 1] < np.percentile(P[z, 1], 30); over = np.where(has, L[z] - want, 0); bad = over > .1; rows = lambda r: f'{L[z][r].mean():.2f} v {want[r].mean():.2f}' if r.any() else '-'
    print(who, f'{len(z)} points of the top from the waist down; their lowest go with a leg by (new v today) front {rows(low & has & (N[z][:, 2] > .2))}, back {rows(low & has & (N[z][:, 2] < -.2))}; {int(bad.sum())} by a tenth or more too much')
    if '--try' in sys.argv or not bad.any(): continue
    # (the leg's part of each cut to today's, what's left over given to the hips)
    hips = names.index('hips'); new = W.copy(); JJ = J.copy(); q = z[over > 0]; k = (want[over > 0] / np.maximum(L[q], 1e-9))[:, None]; lg = leg[J[q]]; give = (new[q] * lg * (1 - k)).sum(1); new[q] = np.where(lg, new[q] * k, new[q]); at = (JJ[q] == hips) & (new[q] > 0); slot = np.where(at.any(1), at.argmax(1), new[q].argmin(1)); r = np.arange(len(q)); lost = np.where(at.any(1), 0, new[q, slot]); new[q, slot] = np.where(at.any(1), new[q, slot], 0) + give + lost; JJ[q, slot] = hips
    A = pr['attributes']
    for key, v in (('JOINTS_0', JJ), ('WEIGHTS_0', new)):
        a = g.g['accessors'][A[key]]; ty = {5121: 'u1', 5123: '<u2', 5126: '<f4'}[a['componentType']]
        if key == 'WEIGHTS_0' and ty != '<f4': full = {'u1': 255, '<u2': 65535}[ty]; v = np.round(v / v.sum(1, keepdims=True) * full); v[np.arange(len(v)), v.argmax(1)] += full - v.sum(1)
        o = 28 + n + g.g['bufferViews'][a['bufferView']].get('byteOffset', 0) + a.get('byteOffset', 0); x = np.frombuffer(bytes(b[o:o + v.size * np.dtype(ty).itemsize]), ty).reshape(v.shape).copy(); x[q] = v[q].astype(ty); b[o:o + x.nbytes] = x.tobytes()
    open(f, 'wb').write(b)
