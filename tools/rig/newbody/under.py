#!/usr/bin/env python3
"""under.py [--try] <who>...: the cloth under the arms drawn in as they go up (bones.py armpits), put into a finished assets/squad/<who>_body.glb as it is: for bodies made before that was in make.py, or by carried/. Only what each bone's told changes: the points,
their shares, the picture and everything made for that body (holds, guns) stay good. --try says what would change. The far-off files don't have it in them and needn't be made again. who=1.3,.36: how much, how far out (make.py ARMPIT)"""
import json, os, struct, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import load, bones as BN
t = '--try' in sys.argv
for a in [x for x in sys.argv[1:] if x != '--try']:
    who, _, k = a.partition('='); k = [float(x) for x in k.split(',')] if k else [1, .32]; f = f'{load.ROOT}/assets/squad/{who}_body.glb'; b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; G = json.loads(b[20:20 + n]); R = next(x['extras']['rig'] for x in G['nodes'] if 'rig' in x.get('extras', {})); B = R['bones']
    nd = next(i for i, x in enumerate(B) if x.get('c')); C = np.zeros((len(B) - nd, nd))
    for i, x in enumerate(B[nd:]):
        for j, w in x.get('c') or []: C[i, j] += w
    C /= np.maximum(C.sum(1, keepdims=True), 1e-9); was = {i: x['p'].pop('up') for i, x in enumerate(B) if (x.get('p') or {}).get('up')}; BN.armpits(B, C, R['joints'], k[0], lambda s: print(who, s), k[1]); now = {i: x['p']['up'] for i, x in enumerate(B) if (x.get('p') or {}).get('up')}
    both = [i for i in was if i in now]; print(who, f'{len(was)} patches before, {len(now)} now', f'the same ones {1000 * max(np.abs(np.array(was[i][1:]) - now[i][1:]).max() for i in both):.1f} mm apart at most' if both else '')
    if t: continue
    j = json.dumps(G, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4); rest = b[20 + n:]; open(f, 'wb').write(struct.pack('<III', 0x46546C67, 2, 20 + len(j) + len(rest)) + struct.pack('<II', len(j), 0x4E4F534A) + j + rest); print(who, len(b), '->', 20 + len(j) + len(rest), 'bytes')
