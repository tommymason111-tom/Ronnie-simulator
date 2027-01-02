# A .glb read plainly: its bones, its meshes, and the skin moved by the bones
import json, struct, numpy as np, io
from PIL import Image
CT = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def quat(q): x, y, z, w = q; return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
class Model:
    def __init__(s, path):
        b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; s.j = j = json.loads(b[20:20 + n]); B = b[28 + n:]
        def acc(i):
            a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; k = NC[a['type']]; t = np.dtype(CT[a['componentType']]); o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', 0) or t.itemsize * k
            r = np.lib.stride_tricks.as_strided(np.frombuffer(B, t, count=(st * (a['count'] - 1) + t.itemsize * k) // t.itemsize, offset=o), (a['count'], k), (st, t.itemsize)).copy()
            return r.astype(float) / {'i1': 127, 'u1': 255, '<i2': 32767, '<u2': 65535}.get(CT[a['componentType']], 1) if a.get('normalized') else r
        N = j['nodes']; s.names = [x.get('name', str(i)) for i, x in enumerate(N)]; s.parent = [-1] * len(N)
        for i, x in enumerate(N):
            for c in x.get('children', []): s.parent[c] = i
        s.local = []
        for x in N:
            M = np.eye(4)
            if 'matrix' in x: M = np.array(x['matrix'], float).reshape(4, 4).T
            else: M[:3, :3] = quat(x.get('rotation', [0, 0, 0, 1])) * np.array(x.get('scale', [1, 1, 1])); M[:3, 3] = x.get('translation', [0, 0, 0])
            s.local.append(M)
        s.order = []; seen = set()
        def go(i):
            if i in seen: return
            if s.parent[i] >= 0: go(s.parent[i])
            seen.add(i); s.order.append(i)
        [go(i) for i in range(len(N))]
        s.W0 = s.world(); s.ix = {n: i for i, n in enumerate(s.names)}; sk = j['skins'][0]; s.joints = sk['joints']; s.ibm = acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); s.meshes = {}
        for m in j['meshes']:
            p = m['primitives'][0]; a = p['attributes']; w = acc(a['WEIGHTS_0']).astype(float); w /= w.sum(1, keepdims=True); s.meshes[m['name']] = dict(P=acc(a['POSITION']).astype(float), N=acc(a['NORMAL']).astype(float), uv=acc(a['TEXCOORD_0']).astype(float), J=acc(a['JOINTS_0']).astype(int), W=w, F=acc(p['indices']).reshape(-1, 3).astype(int), col=acc(a['COLOR_0'])[:, :3].astype(float) if 'COLOR_0' in a else None, mat=p['material'])
        s.images = []
        for i in j['images']: v = j['bufferViews'][i['bufferView']]; o = v.get('byteOffset', 0); s.images.append(Image.open(io.BytesIO(B[o:o + v['byteLength']])))
        s.mats = [s.j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source'] for m in j['materials']]
    def world(s, D=None):
        """every node's place; D: {node: 3x3 turn in the world's axes, about the node's own place, as the model stands}"""
        W = [None] * len(s.local)
        for i in s.order: W[i] = (W[s.parent[i]] if s.parent[i] >= 0 else np.eye(4)) @ s.local[i]
        return np.array(W)
    def pose(s, D, root=np.eye(4)):
        """D: {bone name: 3x3}: a turn in the standing model's own axes about that bone's place, carried down to everything after it. Gives every bone's moving matrix (from the standing place to the new one)."""
        G = {}
        for i in s.order:
            up = G[s.parent[i]] if s.parent[i] >= 0 else root; R = D.get(s.names[i])
            if R is None: G[i] = up; continue
            p = s.W0[i][:3, 3]; A = np.eye(4); A[:3, :3] = R; A[:3, 3] = p - R @ p; G[i] = up @ A
        return G
    def at(s, G, n): i = s.ix[n]; return (G[i] @ np.r_[s.W0[i][:3, 3], 1])[:3]
    def skin(s, G, name, extra=None):
        m = s.meshes[name]; K = np.array([G[i] @ s.W0[i] for i in s.joints]) @ s.ibm; M = np.einsum('vk,vkij->vij', m['W'], K[m['J']]); P = np.einsum('vij,vj->vi', M, np.c_[m['P'], np.ones(len(m['P']))])[:, :3]; N = np.einsum('vij,vj->vi', M[:, :3, :3], m['N']); return P, N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
