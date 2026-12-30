# Reading Tommy's skin (export.mjs), glb files and MakeHuman's mesh; small geometry helpers. numpy only.
import json, struct, base64, numpy as np
TY = {'Float32Array': np.float32, 'Uint16Array': np.uint16, 'Uint8Array': np.uint8, 'Uint32Array': np.uint32, 'Int8Array': np.int8, 'Int16Array': np.int16}
def dec(a): x = np.frombuffer(base64.b64decode(a['d']), TY[a['t']]); return x.reshape(-1, a['n']) if 'n' in a else x
def load_skin(path):
    j = json.load(open(path)); A = {k: dec(v) for k, v in j['attrs'].items()}
    for k, v in A.items():
        if j['attrs'][k]['norm'] or k == 'skinWeight': A[k] = v.astype(float) / (np.iinfo(v.dtype).max if v.dtype.kind in 'ui' else 1)
    F = dec(j['index']).astype(int).reshape(-1, 3); B = j['bones']; inv = np.array([b['inv'] for b in B]).reshape(-1, 4, 4).transpose(0, 2, 1); W = np.array([b['w'] for b in B]).reshape(-1, 4, 4).transpose(0, 2, 1)
    m = j['man']; man = (np.frombuffer(base64.b64decode(m['p']), np.float32).reshape(-1, 3).astype(float), np.frombuffer(base64.b64decode(m['i']), np.uint32).reshape(-1, 3).astype(int), m['j'])
    return dict(P=A['position'].astype(float), N=A['normal'].astype(float), uv=A['uv'].astype(float), si=A['skinIndex'].astype(int), sw=A['skinWeight'].astype(float), F=F, names=[b['name'] for b in B], parent=[b['parent'] for b in B], inv=inv, world=W, man=man, extra={k: v for k, v in A.items() if k not in ('position', 'normal', 'uv', 'skinIndex', 'skinWeight')})
def lbs(P, si, sw, M):
    H = np.c_[P, np.ones(len(P))]; w = sw / sw.sum(1, keepdims=True); return np.einsum('vk,vkij,vj->vi', w, M[si], H)[:, :3]
def load_glb(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bn = b[28 + n:]
    CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
    def acc(i): a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); c = NC[a['type']]; return np.frombuffer(bn, CT[a['componentType']], a['count'] * c, o).reshape(-1, c)
    p = j['meshes'][0]['primitives'][0]; imgs = [bn[(v := j['bufferViews'][im['bufferView']]).get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for im in j.get('images', [])]
    return dict(P=acc(p['attributes']['POSITION']).astype(float), N=acc(p['attributes']['NORMAL']).astype(float), uv=acc(p['attributes']['TEXCOORD_0']).astype(float), F=acc(p['indices']).astype(int).reshape(-1, 3), images=imgs, json=j, acc=acc)
def load_mh(folder):
    V, UV, quads, qt, groups = [], [], [], [], {}; g = None
    for l in open(folder + '/base.obj'):
        s = l.split()
        if not s: continue
        if s[0] == 'v': V.append([float(x) for x in s[1:4]])
        elif s[0] == 'vt': UV.append([float(x) for x in s[1:3]])
        elif s[0] == 'g': g = s[1]
        elif s[0] == 'f':
            c = [x.split('/') for x in s[1:]]; ids = [int(x[0]) - 1 for x in c]; groups.setdefault(g, set()).update(ids)
            if g == 'body': quads.append(ids); qt.append([int(x[1]) - 1 for x in c])
    V = np.array(V)
    return V, np.array(UV), quads, qt, groups
def target(folder, name, V, k=1.):
    for l in open(f'{folder}/{name}.target'):
        s = l.split()
        if len(s) == 4 and s[0][0] != '#': V[int(s[0])] += k * np.array([float(x) for x in s[1:]])
    return V
def normals(P, F):
    fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); N = np.zeros_like(P)
    for k in range(3): np.add.at(N, F[:, k], fn)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-20)
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
def weld(P, F, t=1e-5):
    """points in the same place made one: (points, faces on them, old -> new, faces kept)"""
    k = np.round(P / t).astype(np.int64); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); G = inv[F]; ok = (G[:, 0] != G[:, 1]) & (G[:, 1] != G[:, 2]) & (G[:, 0] != G[:, 2]); return P[i], G, inv, ok, i
def pieces(n, G):
    k, l = connected_components(coo_matrix((np.ones(len(G) * 2), (np.r_[G[:, 0], G[:, 1]], np.r_[G[:, 1], G[:, 2]])), shape=(n, n)), directed=False); return l
def edge_count(G):
    E = np.sort(np.r_[G[:, [0, 1]], G[:, [1, 2]], G[:, [2, 0]]], 1); return np.unique(E, axis=0, return_counts=True)
def loops(G):
    """the open edges, as chains of points in the order the faces run"""
    D = np.r_[G[:, [0, 1]], G[:, [1, 2]], G[:, [2, 0]]]; S = np.sort(D, 1); u, inv, c = np.unique(S, axis=0, return_inverse=True, return_counts=True); op = D[c[inv.ravel()] == 1]; nx = {}
    for a, b in op: nx.setdefault(int(a), []).append(int(b))
    out = []
    while nx:
        a = next(iter(nx)); ch = [a]
        while ch[-1] in nx:
            v = nx[ch[-1]]; b = v.pop(); 
            if not v: del nx[ch[-1]]
            if b == ch[0]: ch.append(b); break
            ch.append(b)
        out.append(ch)
    return out
