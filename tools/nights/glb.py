# the squad's models read into numpy: points, ways out, picture places, triangles, and which bone each point hangs on most (tools/nights/build.py)
import json, struct, io, numpy as np
def read(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]
    T = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; C = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = np.dtype(T[a['componentType']]); c = C[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', 0) or t.itemsize * c
        q = np.ndarray((a['count'], c), t, B, o, (st, t.itemsize)).astype(np.float64 if t == np.float32 else np.int64)
        if a.get('normalized'): q = q / np.iinfo(t).max
        return q
    p = j['meshes'][0]['primitives'][0]; A = p['attributes']; sk = j['skins'][0]; names = [j['nodes'][k].get('name', '') for k in sk['joints']]
    ibm = acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); at = np.linalg.inv(ibm)[:, :3, 3]
    par = {c: i for i, nd in enumerate(j['nodes']) for c in nd.get('children', [])}; idx = {k: i for i, k in enumerate(sk['joints'])}
    def image(k): im = j['images'][k]; v = j['bufferViews'][im['bufferView']]; return bytes(B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])
    mat = j['materials'][p.get('material', 0)]; base = j['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]['source']
    return dict(P=acc(A['POSITION']), N=acc(A['NORMAL']), U=acc(A['TEXCOORD_0']), J=acc(A['JOINTS_0']), W=acc(A['WEIGHTS_0']), I=acc(p['indices']).reshape(-1, 3), names=names, at=at, parent=[idx.get(par.get(k), -1) for k in sk['joints']], pic=image(base), pics=[image(k) for k in range(len(j['images']))], mat=mat)
