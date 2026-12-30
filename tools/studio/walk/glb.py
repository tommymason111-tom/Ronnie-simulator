# the bones and the skin of a .glb with one skinned mesh
import json, struct, numpy as np
def load(path, skin=True):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + n]); B = b[28 + n:]
    def acc(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; dt = {5121: '<u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or k * np.dtype(dt).itemsize; w = np.dtype(dt).itemsize
        x = np.lib.stride_tricks.as_strided(np.frombuffer(B, np.uint8, offset=o), (a['count'], k * w), (st, 1)).copy().view(dt).astype(float); return x / 255 if a.get('normalized') else x
    sk = g['skins'][0]; ib = acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); names = [g['nodes'][i]['name'] for i in sk['joints']]; par = {}
    for i, q in enumerate(g['nodes']):
        for c in q.get('children', []): par[g['nodes'][c]['name']] = q.get('name')
    bind = np.linalg.inv(ib); o = dict(names=names, J={k: bind[i][:3, 3] for i, k in enumerate(names)}, par={k: par.get(k) if par.get(k) in names else None for k in names}, still={g['nodes'][i]['name']: np.array(g['nodes'][i].get('rotation', [0, 0, 0, 1.])) for i in sk['joints']}, plain=float(np.abs(bind[:, :3, :3] - np.eye(3)).max()))
    if skin: p = g['meshes'][0]['primitives'][0]; a = p['attributes']; o.update(P=acc(a['POSITION']), Jo=acc(a['JOINTS_0']).astype(int), W=acc(a['WEIGHTS_0']), F=acc(p['indices']).astype(int).reshape(-1, 3))
    return o
