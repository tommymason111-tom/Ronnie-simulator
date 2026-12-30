# (tools/rig/body/glb.py, for anybody.) One skinned mesh, one material: his picture times each point's own colour. Bound as it was made, its bones left standing.
import json, struct, io, numpy as np, skin
from geo import facing, V3, unpose
def write(path, m, BN, J, PA, T, X, name=None, who='tommy'):
    from PIL import Image
    names = [b for b in BN if b in J] ; face = [b for b in BN if b not in J]; BB = names + face; J = dict(J, **{b: J['head'] for b in face}); PA = dict(PA, **{b: 'head' for b in face}); T = dict(T, **{b: T['head'] for b in face}); order = sorted(BB, key=lambda b: depth(b, PA)); at = {b: i for i, b in enumerate(order)}
    N = facing(m, m['P']); k = np.concatenate([m['F'].reshape(-1, 1).astype(float), np.round(m['uv'].reshape(-1, 2), 6), np.round(m['col'].reshape(-1, 3), 3)], 1); u, ix, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); v = u[:, 0].astype(int); W = m['W'][v]; top = np.argsort(-W, 1)[:, :4]; ww = np.take_along_axis(W, top, 1); ww /= ww.sum(1, keepdims=True); wb = np.round(ww * 255).astype(int); wb[:, 0] += 255 - wb.sum(1); jm = np.array([at[b] for b in BN])[top]; jm[wb == 0] = 0
    out = io.BytesIO(); views, accs = [], []
    def add(b, tgt=None): o = out.tell(); out.write(b); out.write(b'\0' * (-len(b) % 4)); views.append(dict(buffer=0, byteOffset=o, byteLength=len(b), **({'target': tgt} if tgt else {}))); return len(views) - 1
    def acc(a, ct, ty, tgt=34962, norm=False, mm=False): i = add(a.tobytes(), tgt); accs.append(dict(bufferView=i, componentType=ct, count=len(a), type=ty, **({'normalized': True} if norm else {}), **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if mm else {}))); return len(accs) - 1
    at_ = dict(POSITION=acc(m['P'][v].astype('<f4'), 5126, 'VEC3', mm=True), NORMAL=acc(N[v].astype('<f4'), 5126, 'VEC3'), TEXCOORD_0=acc(u[:, 1:3].astype('<f4'), 5126, 'VEC2'), COLOR_0=acc(u[:, 3:].astype('<f4'), 5126, 'VEC3'), JOINTS_0=acc(jm.astype('u1'), 5121, 'VEC4'), WEIGHTS_0=acc(wb.astype('u1'), 5121, 'VEC4', norm=True)); idx = acc(inv.ravel().astype('<u4'), 5125, 'SCALAR', 34963)
    ib = np.tile(np.eye(4), (len(order), 1, 1)); ib[:, :3, 3] = -np.array([J[b] for b in order]); ibm = acc(ib.transpose(0, 2, 1).reshape(-1, 16).astype('<f4'), 5126, 'MAT4', None); nodes = [dict(name=who, mesh=0, skin=0)]
    glob = {b: T[b] @ about0(J[b]) for b in order}
    for b in order:
        L = glob[b] if not PA[b] else np.linalg.inv(glob[PA[b]]) @ glob[b]; nodes.append(dict(name=b, translation=[float(x) for x in L[:3, 3]], rotation=quat(L[:3, :3]), **({'children': [at[c] + 1 for c in order if PA[c] == b]} if any(PA[c] == b for c in order) else {})))
    ims = []
    for f in (('pic', 'nm') if name is None else (name, name + '_n')): im = io.BytesIO(); Image.open(f'{X}/{f}.png').convert('RGB').save(im, 'JPEG', quality=90); ims.append(add(im.getvalue()))
    g = dict(asset=dict(version='2.0', generator='tools/rig/body2'), scene=0, scenes=[dict(nodes=[0, 1])], nodes=nodes, meshes=[dict(name=who, primitives=[dict(attributes=at_, indices=idx, material=0)])], skins=[dict(joints=[i + 1 for i in range(len(order))], inverseBindMatrices=ibm, skeleton=1)], materials=[dict(name=who, doubleSided=True, normalTexture=dict(index=1, scale=.6), pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=.8))], textures=[dict(source=0), dict(source=1)], images=[dict(bufferView=i, mimeType='image/jpeg') for i in ims], accessors=accs, bufferViews=views, buffers=[dict(byteLength=out.tell())])
    j = json.dumps(g).encode(); j += b' ' * (-len(j) % 4); b = out.getvalue(); open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(b)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(b), 0x004E4942) + b)
def depth(b, PA): n = 0; return depth(PA[b], PA) + 1 if PA[b] else 0
def about0(p): M = np.eye(4); M[:3, 3] = p; return M
def quat(R):
    K = np.array([[R[0, 0] - R[1, 1] - R[2, 2], 0, 0, 0], [R[0, 1] + R[1, 0], R[1, 1] - R[0, 0] - R[2, 2], 0, 0], [R[0, 2] + R[2, 0], R[1, 2] + R[2, 1], R[2, 2] - R[0, 0] - R[1, 1], 0], [R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1], R.trace()]]) / 3; w, v = np.linalg.eigh(K); return [float(x) for x in v[:, -1]]

def with_hands(path, w, BN, J, PA, T, X, who, low=0.):
    """somebody standing with their new hands: the skin and every finger's joint taken back to how the model is bound, each new finger bound as it hangs at rest"""
    J, T, PA = dict(J), dict(T), dict(PA); up = V3(0, low, 0)
    for sd in 'lr':
        i = w['hands'][sd]; inv = np.linalg.inv(T['hand_' + sd]); back = lambda p: (inv @ np.r_[p + up, 1])[:3]; J['hand_' + sd] = back(i['wrist'])
        for d in ('thumb', 'index', 'middle', 'ring', 'little'):
            for k in (1, 2, 3):
                for n in (f'{d}_0{k}_{sd}', f'{d}_j{k}_{sd}'):
                    if n in J or n in BN: J[n] = back(i['bones'][f'{d}{k}'][1]); T[n] = T['hand_' + sd]; PA[n] = PA.get(n) or (f'hand_{sd}' if k == 1 else f'{d}_0{k - 1}_{sd}')
    m = dict(w['m']); Q = w['Q'] + up; W = m['W'].copy(); np.put_along_axis(W, np.argsort(-W, 1)[:, 4:], 0, 1); m['W'] = W / W.sum(1, keepdims=True); m['P'] = Q; N = facing(m, Q); T0 = {b: T.get(b, T['head']) for b in BN}; m['P'] = unpose(m, BN, T0, Q); write(path, m, BN, J, PA, T, X, None, who)
def check(path, Q, low=0.):
    """how far the model, stood by its own bones, is from the points it was made from (mm)"""
    from scipy.spatial import cKDTree
    g = skin.load_glb(path); j = g['json']; nd = j['nodes']; par = {c: i for i, n in enumerate(nd) for c in n.get('children', [])}
    def R(q): x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    def G(i): M = np.eye(4); M[:3, :3] = R(nd[i].get('rotation', [0, 0, 0, 1])); M[:3, 3] = nd[i].get('translation', [0, 0, 0]); return (G(par[i]) if i in par else np.eye(4)) @ M
    sk = j['skins'][0]; ib = g['acc'](sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); M = np.array([G(i) for i in sk['joints']]) @ ib; a = j['meshes'][0]['primitives'][0]['attributes']; P = skin.lbs(g['P'], g['acc'](a['JOINTS_0']).astype(int), g['acc'](a['WEIGHTS_0']) / 255., M) - [0, low, 0]; d = cKDTree(Q).query(P)[0]; return 1000 * float(d.max()), len(g['F'])
