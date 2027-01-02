#!/usr/bin/env python3
"""grain.py <who,...> [--try]: speckles on plain patches mended on a finished assets/squad/<who>_body.glb. A patch that's one flat colour (a sleeve's closing ring, a sewn-up armhole) had all its corners on ONE dot of the picture; the chip works out which way the cloth's relief runs from how the picture changes across a triangle, and from nothing it got noise. Its corners are spread over less than a dot, laid flat as the patch lies. Nothing else changes"""
import os, struct, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import load
for who in sys.argv[1].split(','):
    f = load.ROOT + f'/assets/squad/{who}_body.glb'; b = bytearray(open(f, 'rb').read()); n = struct.unpack('<I', b[12:16])[0]; g = load.Glb(f); G = g.g; pr = G['meshes'][0]['primitives'][0]; at = pr['attributes']; im = load.image(g, G['textures'][G['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']); w, h = im.size
    P = g.get(at['POSITION']).astype(float); a = G['accessors'][at['TEXCOORD_0']]; o = 28 + n + G['bufferViews'][a['bufferView']].get('byteOffset', 0) + a.get('byteOffset', 0); U = np.frombuffer(bytes(b[o:o + 4 * a['count']]), '<u2').reshape(-1, 2).astype(float); F = g.get(pr['indices']).astype(int).reshape(-1, 3); X = U / 65535 * [w, h]
    e1, e2 = X[F[:, 1]] - X[F[:, 0]], X[F[:, 2]] - X[F[:, 0]]; flat = np.maximum(np.abs(e1).max(1), np.abs(e2).max(1)) < .02; c = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); print(who, int(flat.sum()), 'triangles on one dot,', round(float(np.linalg.norm(c[flat], axis=1).sum() / 2 * 1e4)), 'cm2')
    if '--try' in sys.argv or not flat.any(): continue
    mine = np.ones(len(P), bool); mine[F[~flat]] = False; mine[np.setdiff1d(np.arange(len(P)), F)] = False; ax = np.zeros((len(P), 3))
    for k in range(3): np.add.at(ax, F[flat, k], np.abs(c[flat]))
    d = ax.argmax(1); v = np.flatnonzero(mine); pq = np.stack([P[v, (d[v] + 1) % 3], P[v, (d[v] + 2) % 3]], 1); dot = np.unique(U[v], axis=0, return_inverse=True)[1].ravel(); big = np.zeros(dot.max() + 1); mid = np.zeros((len(big), 2)); np.add.at(mid, dot, pq); mid /= np.bincount(dot)[:, None]; np.maximum.at(big, dot, np.abs(pq - mid[dot]).max(1)); off = (pq - mid[dot]) / np.maximum(big, .004)[dot][:, None] * .9
    U[v] = np.clip(np.round(U[v] + off / [w, h] * 65535), 0, 65535); r = U.astype('<u2'); b[o:o + r.nbytes] = r.tobytes(); open(f, 'wb').write(b)
