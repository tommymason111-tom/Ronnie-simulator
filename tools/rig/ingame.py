# A Tripo character as it comes (facing +X, arms along Z, about 1 unit tall, its body and its head two pieces with a
# picture each) made into the game's source model: facing +Z with their left +X, in metres, feet on the floor, one mesh
# and one material, both pictures side by side in one (the head the left half, the body the right half: handsrc.py's
# atlas), colour and normals only (the game sets how rough skin and cloth are). Everything else is kept as it came: every
# point, triangle and texel.
#   python3 -I tools/rig/ingame.py <who> <in.glb> <out.glb> <height in metres>
import io, json, os, struct, sys
import numpy as np
import cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rig_character as RC


def picture(js, binb, tex):
    v = js['bufferViews'][js['images'][js['textures'][tex]['source']]['bufferView']]; o = v.get('byteOffset', 0)
    return cv2.imdecode(np.frombuffer(bytes(binb[o:o + v['byteLength']]), np.uint8), cv2.IMREAD_COLOR)


def main():
    who, src, dst, H = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4])
    js, binb = RC.read_glb(src); prims = [pr for m in js['meshes'] for pr in m['primitives']]
    isHead = lambda pr: 'head' in js['materials'][pr['material']]['name']
    prims.sort(key=isHead); assert [isHead(p) for p in prims] == [False, True], 'one body and one head wanted'
    Ps, Ns, Us, Ts, col, nor, off = [], [], [], [], {}, {}, 0
    for pr in prims:
        a = pr['attributes']; P, N, U = (RC.accessor(js, binb, a[k]).astype(np.float64) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0'))
        T = RC.accessor(js, binb, pr['indices']).reshape(-1, 3).astype(np.int64); m = js['materials'][pr['material']]; h = isHead(pr)
        if U.min() < -1e-4 or U.max() > 1 + 1e-4: sys.exit('picture coordinates outside 0..1: %s' % [U.min(0), U.max(0)])
        U = np.clip(U, 0, 1); U = np.c_[U[:, 0] * 0.5 + (0.0 if h else 0.5), U[:, 1]]
        col[h] = picture(js, binb, m['pbrMetallicRoughness']['baseColorTexture']['index']); nor[h] = picture(js, binb, m['normalTexture']['index'])
        Ps.append(P); Ns.append(N); Us.append(U); Ts.append(T + off); off += len(P)
    P, N, U, T = (np.concatenate(x) for x in (Ps, Ns, Us, Ts))
    turn = lambda v: np.c_[-v[:, 2], v[:, 1], v[:, 0]]      # (+X to +Z about the upright axis: -Z, their left, to +X)
    y0 = P[:, 1].min(); s = H / (P[:, 1].max() - y0); P = turn(P - [0, y0, 0]) * s; N = turn(N); N /= np.maximum(1e-9, np.linalg.norm(N, axis=1))[:, None]
    enc = lambda im, q: cv2.imencode('.jpg', im, [cv2.IMWRITE_JPEG_QUALITY, q, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])[1].tobytes()
    nb = enc(np.hstack([nor[True], nor[False]]), 95); cb = enc(np.hstack([col[True], col[False]]), 95)
    blob = bytearray(); views = []; accs = []
    def view(d, target=None):
        while len(blob) % 4: blob.append(0)
        v = {'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(d)}
        if target: v['target'] = target
        blob.extend(d); views.append(v); return len(views) - 1
    def acc(a, comp, typ, target, mm=False):
        d = {'bufferView': view(a.tobytes(), target), 'componentType': comp, 'count': len(a), 'type': typ}
        if mm: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
        accs.append(d); return len(accs) - 1
    at = {'POSITION': acc(P.astype('<f4'), 5126, 'VEC3', 34962, True), 'NORMAL': acc(N.astype('<f4'), 5126, 'VEC3', 34962), 'TEXCOORD_0': acc(U.astype('<f4'), 5126, 'VEC2', 34962)}
    ii = acc(T.reshape(-1).astype('<u4' if len(P) > 65535 else '<u2'), 5125 if len(P) > 65535 else 5123, 'SCALAR', 34963)
    out = {'asset': {'version': '2.0', 'generator': 'tools/rig/ingame.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': who}],
           'meshes': [{'name': who, 'primitives': [{'attributes': at, 'indices': ii, 'material': 0}]}],
           'materials': [{'doubleSided': True, 'name': who, 'normalTexture': {'index': 0}, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 1}, 'metallicFactor': 0, 'roughnessFactor': 0.85}}],
           'textures': [{'sampler': 0, 'source': 0}, {'sampler': 0, 'source': 1}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}],
           'images': [{'bufferView': view(nb), 'mimeType': 'image/jpeg', 'name': who + '_normal_m'}, {'bufferView': view(cb), 'mimeType': 'image/jpeg', 'name': who + '_base_m'}],
           'accessors': accs, 'bufferViews': views}
    while len(blob) % 4: blob.append(0)
    out['buffers'] = [{'byteLength': len(blob)}]; j = json.dumps(out, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(dst, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(blob)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(blob), b'BIN\0') + bytes(blob))
    print(who, len(P), 'points', len(T), 'triangles', P.min(0).round(3), P.max(0).round(3), '%.2fMB' % (os.path.getsize(dst) / 1e6))


if __name__ == '__main__':
    main()
