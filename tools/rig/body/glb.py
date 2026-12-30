# One skinned mesh, one material: his picture times each point's own colour. Bound as it was made, its bones left standing.
import json, struct, io, numpy as np, skin
from body import facing
def write(path, m, BN, J, PA, T, X, name=None):
    from PIL import Image
    names = [b for b in BN if b in J] ; face = [b for b in BN if b not in J]; BB = names + face; J = dict(J, **{b: J['head'] for b in face}); PA = dict(PA, **{b: 'head' for b in face}); T = dict(T, **{b: T['head'] for b in face}); order = sorted(BB, key=lambda b: depth(b, PA)); at = {b: i for i, b in enumerate(order)}
    N = facing(m, m['P']); k = np.concatenate([m['F'].reshape(-1, 1).astype(float), np.round(m['uv'].reshape(-1, 2), 6), np.round(m['col'].reshape(-1, 3), 3)], 1); u, ix, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); v = u[:, 0].astype(int); W = m['W'][v]; top = np.argsort(-W, 1)[:, :4]; ww = np.take_along_axis(W, top, 1); ww /= ww.sum(1, keepdims=True); wb = np.round(ww * 255).astype(int); wb[:, 0] += 255 - wb.sum(1); jm = np.array([at[b] for b in BN])[top]; jm[wb == 0] = 0
    out = io.BytesIO(); views, accs = [], []
    def add(b, tgt=None): o = out.tell(); out.write(b); out.write(b'\0' * (-len(b) % 4)); views.append(dict(buffer=0, byteOffset=o, byteLength=len(b), **({'target': tgt} if tgt else {}))); return len(views) - 1
    def acc(a, ct, ty, tgt=34962, norm=False, mm=False): i = add(a.tobytes(), tgt); accs.append(dict(bufferView=i, componentType=ct, count=len(a), type=ty, **({'normalized': True} if norm else {}), **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if mm else {}))); return len(accs) - 1
    at_ = dict(POSITION=acc(m['P'][v].astype('<f4'), 5126, 'VEC3', mm=True), NORMAL=acc(N[v].astype('<f4'), 5126, 'VEC3'), TEXCOORD_0=acc(u[:, 1:3].astype('<f4'), 5126, 'VEC2'), COLOR_0=acc(u[:, 3:].astype('<f4'), 5126, 'VEC3'), JOINTS_0=acc(jm.astype('u1'), 5121, 'VEC4'), WEIGHTS_0=acc(wb.astype('u1'), 5121, 'VEC4', norm=True)); idx = acc(inv.ravel().astype('<u4'), 5125, 'SCALAR', 34963)
    ib = np.tile(np.eye(4), (len(order), 1, 1)); ib[:, :3, 3] = -np.array([J[b] for b in order]); ibm = acc(ib.transpose(0, 2, 1).reshape(-1, 16).astype('<f4'), 5126, 'MAT4', None); nodes = [dict(name='tommy', mesh=0, skin=0)]
    glob = {b: T[b] @ about0(J[b]) for b in order}
    for b in order:
        L = glob[b] if not PA[b] else np.linalg.inv(glob[PA[b]]) @ glob[b]; nodes.append(dict(name=b, translation=[float(x) for x in L[:3, 3]], rotation=quat(L[:3, :3]), **({'children': [at[c] + 1 for c in order if PA[c] == b]} if any(PA[c] == b for c in order) else {})))
    ims = []
    for f in (('pic', 'nm') if name is None else (name, name + '_n')): im = io.BytesIO(); Image.open(f'{X}/{f}.png').convert('RGB').save(im, 'JPEG', quality=90); ims.append(add(im.getvalue()))
    g = dict(asset=dict(version='2.0', generator='tools/rig/body'), scene=0, scenes=[dict(nodes=[0, 1])], nodes=nodes, meshes=[dict(name='tommy', primitives=[dict(attributes=at_, indices=idx, material=0)])], skins=[dict(joints=[i + 1 for i in range(len(order))], inverseBindMatrices=ibm, skeleton=1)], materials=[dict(name='tommy', doubleSided=True, normalTexture=dict(index=1, scale=.6), pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=.8))], textures=[dict(source=0), dict(source=1)], images=[dict(bufferView=i, mimeType='image/jpeg') for i in ims], accessors=accs, bufferViews=views, buffers=[dict(byteLength=out.tell())])
    j = json.dumps(g).encode(); j += b' ' * (-len(j) % 4); b = out.getvalue(); open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(b)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(b), 0x004E4942) + b)
def depth(b, PA): n = 0; return depth(PA[b], PA) + 1 if PA[b] else 0
def about0(p): M = np.eye(4); M[:3, 3] = p; return M
def quat(R):
    K = np.array([[R[0, 0] - R[1, 1] - R[2, 2], 0, 0, 0], [R[0, 1] + R[1, 0], R[1, 1] - R[0, 0] - R[2, 2], 0, 0], [R[0, 2] + R[2, 0], R[1, 2] + R[2, 1], R[2, 2] - R[0, 0] - R[1, 1], 0], [R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1], R.trace()]]) / 3; w, v = np.linalg.eigh(K); return [float(x) for x in v[:, -1]]
