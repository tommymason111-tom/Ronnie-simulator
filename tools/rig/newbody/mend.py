"""mend.py: a finished assets/squad/<who>_body.glb opened as plain lists, changed, and written back (used by ends.py and the others that mend in place). B = Body(who): P N U (0 to 1) J W F, pictures im and nm, Q and W0 (points that are one place), part (each triangle's piece), of (each point's). B.save()"""
import io, json, os, struct, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import load
from PIL import Image, JpegImagePlugin
from scipy.spatial import cKDTree
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
T = {5126: '<f4', 5123: '<u2', 5125: '<u4', 5121: 'u1'}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
class Body:
    def __init__(s, who, key=None, path=None):
        s.who = who; s.f = path or load.ROOT + f'/assets/squad/{key or who + "_body"}.glb'; b = open(s.f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; s.G = json.loads(b[20:20 + n]); s.B = b[28 + n:]; s.size = len(b); G = s.G; s.pr = G['meshes'][0]['primitives'][0]; at = s.pr['attributes']
        s.P, s.N = s.raw(at['POSITION']).astype(float), s.raw(at['NORMAL']).astype(float); s.U = s.raw(at['TEXCOORD_0']) / 65535.; s.J = s.raw(at['JOINTS_0']).astype(int); s.W = s.raw(at['WEIGHTS_0']).astype(float); s.W /= s.W.sum(1, keepdims=True); s.F = s.raw(s.pr['indices']).astype(int).reshape(-1, 3)
        m = G['materials'][0]; s.pics = {}; s.im, s.nm = (s.pic(x) for x in (m['pbrMetallicRoughness']['baseColorTexture']['index'], m['normalTexture']['index'])); s.rig = next(x['extras']['rig'] for x in G['nodes'] + G['meshes'] + G['scenes'] if 'rig' in x.get('extras', {})); s.was = [s.im.copy(), s.nm.copy()]; s.weld()
    def raw(s, i):
        a = s.G['accessors'][i]; o = s.G['bufferViews'][a['bufferView']].get('byteOffset', 0) + a.get('byteOffset', 0); return np.frombuffer(s.B, T[a['componentType']], a['count'] * K[a['type']], o).reshape(a['count'], -1).copy()
    def pic(s, t):
        t = s.G['textures'][t]; i = t.get('source', t.get('extensions', {}).get('EXT_texture_webp', {}).get('source')); v = s.G['bufferViews'][s.G['images'][i]['bufferView']]; o = v.get('byteOffset', 0); im = Image.open(io.BytesIO(s.B[o:o + v['byteLength']])); s.pics[len(s.pics)] = (s.G['images'][i]['bufferView'], im.format, getattr(im, 'quantization', None), JpegImagePlugin.get_sampling(im) if im.format == 'JPEG' else None); return np.asarray(im.convert('RGB')).copy()
    def weld(s):
        N = len(s.P); p = cKDTree(s.P).query_pairs(2e-4, output_type='ndarray'); k, s.W0 = connected_components(csr_matrix((np.ones(len(p)), (p[:, 0], p[:, 1])), (N, N)), directed=False); s.Q = np.zeros((k, 3)); s.Q[s.W0] = s.P; t = s.T = s.W0[s.F]; c = connected_components(csr_matrix((np.ones(2 * len(t)), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), (k, k)), directed=False)[1]; s.part = c[t[:, 0]]; s.of = c[s.W0]
    def col(s, F=None):
        u = s.U[s.F if F is None else F].mean(1); h, w = s.im.shape[:2]; return s.im[(u[:, 1] * h).astype(int).clip(0, h - 1), (u[:, 0] * w).astype(int).clip(0, w - 1)].astype(float)
    def open_edges(s, tri):      # (pairs of places that only one of these triangles has)
        t = s.T[tri]; e = np.r_[t[:, :2], t[:, 1:], t[:, [2, 0]]]; q = np.sort(e, 1); _, i, c = np.unique(q, axis=0, return_index=True, return_counts=True); return e[i[c == 1]]
    def normals(s, on):      # (the light on these points worked out again from their triangles, sharp turns kept)
        c = np.cross(s.P[s.F[:, 1]] - s.P[s.F[:, 0]], s.P[s.F[:, 2]] - s.P[s.F[:, 0]]); t = np.flatnonzero(np.isin(s.F, np.flatnonzero(np.isin(s.W0, np.unique(s.W0[on])))).any(1)); by = {}
        for i in t:
            for v in s.F[i]: by.setdefault(s.W0[v], []).append(i)
        for v in np.flatnonzero(on):
            q = np.array(by.get(s.W0[v], [])); 
            if not len(q): continue
            u = unit(c[q]); ok = u @ s.N[v] > .3; r = c[q][ok].sum(0)
            if ok.any() and np.linalg.norm(r) > 1e-12: s.N[v] = unit(r)
    def bones(s, w, on):      # (w: shares of every bone for the points `on`, back to the four biggest)
        j = np.argsort(-w, 1)[:, :4]; x = np.take_along_axis(w, j, 1); s.J[on] = np.where(x > 0, j, 0); s.W[on] = x / x.sum(1, keepdims=True)
    def full(s, on):
        w = np.zeros((len(on), s.J.max() + 1)); np.add.at(w, (np.arange(len(on))[:, None], s.J[on]), s.W[on]); return w
    def save(s, tell=''):
        at = s.pr['attributes']; W = np.round(s.W * 65535).astype(int); W[np.arange(len(W)), W.argmax(1)] += 65535 - W.sum(1); used = np.unique(s.F); back = np.zeros(len(s.P), int); back[used] = np.arange(len(used)); assert len(used) < 65536
        for h in s.rig.get('hands', {}).values():      # (each hand is a run of points, by number: js/rig.js rebindDigits)
            if 'made' in h and 'v' in h['made']: h['made']['v'] = [int(np.searchsorted(used, x)) for x in h['made']['v']]
        new = {at['POSITION']: s.P.astype('<f4'), at['NORMAL']: unit(s.N).astype('<f4'), at['TEXCOORD_0']: np.clip(np.round(s.U * 65535), 0, 65535).astype('<u2'), at['JOINTS_0']: s.J.astype('<u2'), at['WEIGHTS_0']: W.astype('<u2')}; new = {k: v[used] for k, v in new.items()}; ia = s.pr['indices']; A = s.G['accessors']; new[ia] = back[s.F].ravel().astype(T[A[ia]['componentType']])[:, None]; swap = {A[i]['bufferView']: (i, x) for i, x in new.items()}; out = b''
        for k, im in ((0, s.im), (1, s.nm)):
            if not np.array_equal(im, s.was[k]): v, fm, q, sub = s.pics[k]; r = io.BytesIO(); assert fm == 'JPEG'; Image.fromarray(im).save(r, 'JPEG', qtables=q, subsampling=sub, optimize=True); swap[v] = (None, r.getvalue())
        for q, v in enumerate(s.G['bufferViews']):
            o = v.get('byteOffset', 0); d = s.B[o:o + v['byteLength']]
            if q in swap:
                i, x = swap[q]; d = x if i is None else x.tobytes()
                if i is not None: A[i]['count'] = len(x); A[i].pop('byteOffset', None)
            out += b'\0' * (-len(out) % 4); v['byteOffset'] = len(out); v['byteLength'] = len(d); out += d
        a = A[at['POSITION']]; a['min'], a['max'] = [float(x) for x in new[at['POSITION']].min(0)], [float(x) for x in new[at['POSITION']].max(0)]; out += b'\0' * (-len(out) % 4); s.G['buffers'][0]['byteLength'] = len(out); J = json.dumps(s.G, separators=(',', ':'), ensure_ascii=False).encode(); J += b' ' * (-len(J) % 4)
        open(s.f, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(J) + len(out)) + struct.pack('<II', len(J), 0x4E4F534A) + J + struct.pack('<II', len(out), 0x004E4942) + out); print(s.who, tell, 'points', len(s.P), '->', len(used), 'bytes', s.size, '->', 28 + len(J) + len(out))
