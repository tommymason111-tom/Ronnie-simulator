# The palm side of each hand in the character's own skin tone (the owner's hand brief, 2026-12-13): a few scans made
# the palms up a dark red-brown that's nobody's skin (Aidan W, Dylan: the backs of their hands pale, the palms, the
# insides of the fingers and of the wrist brick red). Here: the hand's skin split by which way it faces (its palm side
# against its back, by the hand's own plane), each side's tone measured in the texture, and the palm side's texture
# shifted to the back's tone (Lab: lightness and colour moved by the difference of the two sides' middles, each texel's
# own light and dark kept), eased in over the hand's edges by which way each point faces, so no line shows.
#   python3 tools/rig/palmtone.py <who> <in.glb> <out.glb> [--show out.png]
# Only the base colour image changes: every other byte of the model (mesh, weights, normal map) is written back as is.
import io, json, os, struct, sys
import numpy as np
import cv2
sys.path.insert(0, os.path.dirname(__file__))
import rig_character as RC
from handmesh import hand_frames


def glb_parts(path):
    d = open(path, 'rb').read(); jl = struct.unpack('<I', d[12:16])[0]; js = json.loads(d[20:20 + jl]); b = d[20 + jl + 8:]
    return js, b


def write_glb(path, js, b, replace):          # replace: {bufferView index: new bytes}
    views = js['bufferViews']; out = bytearray(); newoff = []
    for i, v in enumerate(views):
        data = replace[i] if i in replace else b[v.get('byteOffset', 0): v.get('byteOffset', 0) + v['byteLength']]
        while len(out) % 4: out += b'\0'
        newoff.append(len(out)); out += data
    for i, v in enumerate(views): v['byteOffset'] = newoff[i]; v['byteLength'] = len(replace[i]) if i in replace else v['byteLength']
    while len(out) % 4: out += b'\0'
    js['buffers'][0]['byteLength'] = len(out)
    jb = json.dumps(js, separators=(',', ':')).encode()
    while len(jb) % 4: jb += b' '
    total = 12 + 8 + len(jb) + 8 + len(out)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total)); f.write(struct.pack('<II', len(jb), 0x4E4F534A)); f.write(jb)
        f.write(struct.pack('<II', len(out), 0x004E4942)); f.write(out)


def main():
    who, src, dst = sys.argv[1:4]
    C = json.load(open(os.path.join(RC.ROOT, 'tools/rig/chars.json')))
    js, b = glb_parts(src); pr = js['meshes'][0]['primitives'][0]
    P = RC.accessor(js, b, pr['attributes']['POSITION']).astype(float); UV = RC.accessor(js, b, pr['attributes']['TEXCOORD_0']).astype(float)
    T = RC.accessor(js, b, pr['indices']).astype(np.int64).reshape(-1, 3)
    mat = js['materials'][pr['material']]; ti = mat['pbrMetallicRoughness']['baseColorTexture']['index']; ii = js['textures'][ti]['source']; bv = js['images'][ii]['bufferView']
    v = js['bufferViews'][bv]; raw = b[v.get('byteOffset', 0): v.get('byteOffset', 0) + v['byteLength']]
    img = cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_COLOR); H, W = img.shape[:2]
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32)
    # the triangles' facing, and where each sits on the hand
    fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); fa = np.linalg.norm(fn, axis=1); fn /= np.maximum(fa, 1e-12)[:, None]; fc = P[T].mean(1)
    HF = hand_frames(C[who]['joints']); wmax = np.zeros(len(T)); report = {}
    texel = lambda uv: (np.clip((uv[..., 0] % 1) * W, 0, W - 1).astype(int), np.clip((uv[..., 1] % 1) * H, 0, H - 1).astype(int))
    for s in ('l', 'r'):
        f = HF[s]; q = fc - f['wr']; t = q @ f['ax']; r = np.linalg.norm(q - np.outer(t, f['ax']), axis=1)
        hand = (t > 0.0) & (t < f['L'] + 0.05) & (r < 0.13); arm = (t > -0.3) & (t <= 0.0) & (r < 0.09)
        Hp = fc[hand]; n = np.linalg.svd(Hp - Hp.mean(0), full_matrices=False)[2][2]      # (the hand's own plane)
        side = fn @ n
        # (which side is the palm: the darker of the two, in the texture)
        uvc = UV[T].mean(1); x, y = texel(uvc); L = lab[y, x, 0]
        a_ = hand & (side > 0.5); b_ = hand & (side < -0.5)
        if L[a_].mean() > L[b_].mean(): n = -n; side = -side; a_, b_ = b_, a_
        palm, back = a_, b_
        report[s] = (len(np.where(palm)[0]), len(np.where(back)[0]))
        # each texel's ease: by facing (palm side whole past 0.35, none by -0.1), and in from the forearm
        ease = np.clip((side + 0.1) / 0.45, 0, 1); ease = ease * ease * (3 - 2 * ease)
        reach = np.where(hand, 1.0, np.where(arm, np.clip((t + 0.3) / 0.08, 0, 1), 0.0))
        wmax = np.maximum(wmax, ease * reach)
        # the two sides' tones (their middles, from the texels under each side's triangles)
        def tone(mask):
            ids = np.where(mask)[0]; pts = []
            for k in ids[:: max(1, len(ids) // 4000)]:
                for bc in ((1 / 3, 1 / 3, 1 / 3), (0.6, 0.2, 0.2), (0.2, 0.6, 0.2), (0.2, 0.2, 0.6)):
                    uv = bc[0] * UV[T[k, 0]] + bc[1] * UV[T[k, 1]] + bc[2] * UV[T[k, 2]]; xx, yy = texel(uv); pts.append(lab[yy, xx])
            return np.median(np.array(pts), axis=0)
        report[s] += (tone(palm), tone(back))
    # the shift: the palm sides' middle onto the backs' (both hands together: one skin), a touch lighter and pinker (a palm is)
    pm = (report['l'][2] + report['r'][2]) / 2; bm = (report['l'][3] + report['r'][3]) / 2; d = bm - pm; d[0] += 2; d[1] += 4
    print(who, 'palm Lab', pm.round(1), 'back Lab', bm.round(1), 'shift', d.round(1), 'tris palm/back', [report[s][:2] for s in 'lr'])
    # the weight map in the texture: every triangle with a share drawn in with its share (each texel the most it's given)
    wt = np.zeros((H, W), np.float32)
    vw = np.zeros(len(P)); np.maximum.at(vw, T.reshape(-1), np.repeat(wmax, 3))
    for k in np.where(wmax > 0.01)[0]:
        tri = np.stack(texel(UV[T[k]]), 1).astype(np.int32)
        if np.abs(UV[T[k]] - UV[T[k]].mean(0)).max() > 0.2: continue                      # (a triangle across the texture's wrap)
        cv2.fillConvexPoly(wt, tri, float(wmax[k]))
    wt = cv2.dilate(wt, np.ones((5, 5), np.uint8))                                          # (the texels at the islands' edges too)
    wt = cv2.GaussianBlur(wt, (0, 0), 1.5)
    out = lab + wt[..., None] * d[None, None, :]
    res = cv2.cvtColor(np.clip(out, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)
    ok, enc = cv2.imencode('.jpg', res, [cv2.IMWRITE_JPEG_QUALITY, 93])
    write_glb(dst, js, b, {bv: enc.tobytes()})
    if '--show' in sys.argv:
        o = sys.argv[sys.argv.index('--show') + 1]; m = (wt > 0.02)
        ys, xs = np.where(m); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
        cv2.imwrite(o, np.hstack([img[y0:y1, x0:x1], res[y0:y1, x0:x1]]))


if __name__ == '__main__':
    main()
