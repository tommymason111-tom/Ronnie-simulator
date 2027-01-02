# HIS CHEST AND BACK, for an emote that has his top off (Alfie's THE BACK PIECE):
#   python3 chest.py <the undressed model.glb> <body.glb, changed in place>
# The film's model has no skin under its clothes (under.py). This puts what's missing above the waist back, as a mesh of its own called 'chest', hidden till it's wanted
# (tools/studio/emotes/page.js garb). Same bones, same skin, same picture. His shorts stay on: nothing below their waistband is ever in it.
import sys, json, struct, numpy as np
from scipy.spatial import cKDTree
def load(f): b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + n]), bytearray(b[28 + n:])
TY = {5126: '<f4', 5123: '<u2', 5125: '<u4', 5121: 'u1'}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(j, B, i): a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; k = K[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); assert not v.get('byteStride') or v['byteStride'] == k * np.dtype(TY[a['componentType']]).itemsize; return np.frombuffer(bytes(B), TY[a['componentType']], a['count'] * k, o).reshape(-1, k)
def main(src, dst):
    a, A = load(src); b, B = load(dst); b['meshes'] = [m for m in b['meshes'] if m.get('name') != 'chest']
    for n in b['nodes']:
        if 'mesh' in n and n['mesh'] >= len(b['meshes']): n.pop('mesh'), n.pop('skin', None)
    names = lambda g: [g['nodes'][k]['name'] for k in g['skins'][0]['joints']]; assert names(a) == names(b), 'not the same bones'
    p, q = a['meshes'][0]['primitives'][0], b['meshes'][0]['primitives'][0]; P, F = acc(a, A, p['attributes']['POSITION']), acc(a, A, p['indices']).reshape(-1, 3).astype(int); P2, F2 = acc(b, B, q['attributes']['POSITION']), acc(b, B, q['indices']).reshape(-1, 3).astype(int)
    belt = max(acc(b, B, x['attributes']['POSITION'])[:, 1].max() for m in b['meshes'] if m.get('name') in ('shorts', 'trousers') for x in m['primitives'])
    c = P[F].mean(1); d, _ = cKDTree(P2[F2].mean(1)).query(c); f = F[(d > 1e-4) & (c[:, 1] > belt - .035)]; use, inv = np.unique(f, return_inverse=True); f = inv.reshape(-1, 3)
    def add(raw): B.extend(b'\0' * (-len(B) % 4)); b['bufferViews'].append({'buffer': 0, 'byteOffset': len(B), 'byteLength': len(raw)}); B.extend(raw); return len(b['bufferViews']) - 1
    def put(x, like, **k): b['accessors'].append({'bufferView': add(x.tobytes()), 'componentType': like['componentType'], 'count': len(x), 'type': like['type'], **({'normalized': True} if like.get('normalized') else {}), **k}); return len(b['accessors']) - 1
    at = {}
    for n, i in p['attributes'].items(): x = acc(a, A, i)[use]; at[n] = put(x, a['accessors'][i], **({'min': x.min(0).tolist(), 'max': x.max(0).tolist()} if n == 'POSITION' else {}))
    m = json.loads(json.dumps(a['materials'][p['material']])); m['name'] = 'chest'
    def tex(t):
        if not t: return
        o = a['textures'][t['index']]; im = a['images'][o['source']]; v = a['bufferViews'][im['bufferView']]; r = bytes(A[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]); b['images'].append({'bufferView': add(r), 'mimeType': im['mimeType']}); s = {'source': len(b['images']) - 1}
        if 'sampler' in o: b.setdefault('samplers', []).append(a['samplers'][o['sampler']]); s['sampler'] = len(b['samplers']) - 1
        b['textures'].append(s); t['index'] = len(b['textures']) - 1
    for t in (m.get('pbrMetallicRoughness', {}).get('baseColorTexture'), m.get('pbrMetallicRoughness', {}).get('metallicRoughnessTexture'), m.get('normalTexture')): tex(t)
    b['materials'].append(m); b['meshes'].append({'name': 'chest', 'primitives': [{'attributes': at, 'indices': put(f.astype('<u4').ravel()[:, None], {'componentType': 5125, 'type': 'SCALAR'}), 'material': len(b['materials']) - 1}]})
    b['nodes'].append({'name': 'chest', 'mesh': len(b['meshes']) - 1, 'skin': 0}); b['scenes'][b.get('scene', 0)]['nodes'].append(len(b['nodes']) - 1)
    b['buffers'][0]['byteLength'] = len(B); B.extend(b'\0' * (-len(B) % 4)); js = json.dumps(b, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); open(dst, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(B)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(B), b'BIN\0') + B)
    print('chest', len(f), 'triangles, waistband', round(float(belt), 3))
main(*sys.argv[1:])
