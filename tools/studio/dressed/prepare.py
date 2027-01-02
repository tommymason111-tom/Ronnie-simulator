# The body to dress, from the work folder's .pkl: python3 prepare.py <arms094.pkl> <out .glb> [its picture's name: its own, else hips75] [flat: his shoes put flat on the floor]. (glb.py writes it; then the film's copy, as the emotes have it: knees, back and shoulders shared out evenly, trunks solid)
import sys, os, pickle, numpy as np; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE + '/../walk', HERE + '/../../rig/body']
import glb as _walk_glb, importlib.util as iu
def get(n, p): s = iu.spec_from_file_location(n, HERE + p); m = iu.module_from_spec(s); s.loader.exec_module(m); return m
import knees; E = get('emote_body', '/../emotes/body.py'); W = get('rig_glb', '/../../rig/body/glb.py')
def flat(P, J):
    """shoes that stand a few millimetres off the floor at the heel or the ball put flat on it (the turned-up toe stays)"""
    ease = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1)); g = np.arange(-.10, .27, .01)
    for s, q in (('l', 1), ('r', -1)):
        f, t = np.array(J['foot_' + s]), np.array(J['toe_' + s]); d = (t - f) * [1, 0, 1]; ball = np.linalg.norm(d); d /= ball; v = np.where((P[:, 0] * q > 0) & (P[:, 1] < .12) & (np.abs((P - f) @ d - .07) < .19))[0]; a = (P[v] - f) @ d; y = P[v, 1]; c = np.clip(g, a.min() + .02, ball + .015); low = np.array([y[np.abs(a - x) < .016].min() for x in c]); k = np.exp(-((g[:, None] - g) / .016) ** 2 / 2); low = k @ low / k.sum(1); P[v, 1] -= np.interp(a, g, low) * (1 - ease(y / .11)); P[v, 1] = np.maximum(P[v, 1], 0); print('shoe', s, 'was off the floor by %.1f mm at most, %.1f at the heel' % (1000 * low.max(), 1000 * low[4]))
src, out = sys.argv[1:3]; name = sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] != 'flat' else (lambda n: n if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(src)), n + '.png')) else 'hips75')(os.path.basename(src)[:-4]); w = pickle.load(open(src, 'rb')); raw = out[:-4] + '_raw.glb'
if 'flat' in sys.argv: flat(w['m']['P'], w['J'])
W.write(raw, w['m'], w['BN'], w['J'], w['PA'], w['T'], os.path.dirname(os.path.abspath(src)), name); knees.fix(raw, out); E.spine(out); E.shoulders(out); E.trunks(out); os.remove(raw)

# trunks() fills what the body doesn't use of the picture: his clothes' own part of it (the top half, the original's picture) is put back as it was
import io, json, struct, numpy as np; from PIL import Image
g, B = E.head(out); i = g['images'][g['textures'][g['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]; v = g['bufferViews'][i['bufferView']]; o = v.get('byteOffset', 0); A = np.array(Image.open(io.BytesIO(B[o:o + v['byteLength']])).convert('RGB')); P = np.array(Image.open(os.path.dirname(os.path.abspath(src)) + '/' + name + '.png').convert('RGB')); h = len(A) // 2; A[:h] = P[:h]
f = io.BytesIO(); Image.fromarray(A).save(f, 'JPEG', quality=94, subsampling=0); B = bytearray(B[:g['buffers'][0]['byteLength']]); B.extend(b'\0' * (-len(B) % 4)); v.update(byteOffset=len(B), byteLength=len(f.getvalue())); B.extend(f.getvalue()); B.extend(b'\0' * (-len(B) % 4)); g['buffers'][0]['byteLength'] = len(B); j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(out, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(B)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B))
