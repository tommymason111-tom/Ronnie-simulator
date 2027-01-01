# A FINISHED, DRESSED BODY READ IN: the stand-in's folder (tools/studio/emotes/body.py) -> one list of points and triangles, its clothes and all,
# each point with its picture place, its own colour and how much of it each of the game's 32 driving bones has.
import os, sys, json, io, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../../..'); sys.path[:0] = [HERE + '/../body', HERE + '/..']
from fingers import Glb
import rig_character as RC
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
DIG = ('thumb', 'index', 'middle', 'ring', 'little')
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def image(g, n):
    v = g.g['bufferViews'][g.g['images'][n]['bufferView']]; o = g.o + v.get('byteOffset', 0); return Image.open(io.BytesIO(bytes(g.b[o:o + v['byteLength']]))).convert('RGB')
def drivers(names, order):
    """each of the new body's bones -> the driving bone it goes with (a finger's: the hand; the face's: the head)"""
    def of(k):
        if k in order: return order.index(k)
        d = k.split('_')[0]; return order.index('hand_' + k[-1]) if d in DIG and k[-2:] in ('_l', '_r') else order.index('head')
    return np.array([of(k) for k in names])
def dressed(folder):
    g = Glb(folder + '/body.glb'); B = json.load(open(folder + '/body.json')); names = [g.g['nodes'][i]['name'] for i in g.g['skins'][0]['joints']]; order = [b['name'] for b in RC.bones_for(json.load(open(HERE + '/../chars.json'))['tommy']['joints'])]
    sheets, out, n0 = [], [], 0; to = drivers(names, order)
    for m in g.g['meshes']:
        for p in m['primitives']:
            A = p['attributes']; P = g.get(A['POSITION']); mt = g.g['materials'][p['material']]; tx = mt['pbrMetallicRoughness']['baseColorTexture']['index']; nt = mt.get('normalTexture'); key = (g.g['textures'][tx]['source'], g.g['textures'][nt['index']]['source'] if nt else None, nt.get('scale', 1) if nt else 0)
            if key not in sheets: sheets.append(key)
            J, W = g.get(A['JOINTS_0']).astype(int), g.get(A['WEIGHTS_0']); W = W / np.maximum(W.sum(1, keepdims=True), 1e-9)
            out.append(dict(P=P, N=unit(g.get(A['NORMAL'])), UV=g.get(A['TEXCOORD_0']), C=g.get(A['COLOR_0'])[:, :3] if 'COLOR_0' in A else np.ones((len(P), 3)), J=J, W=W, F=g.get(p['indices']).astype(int).reshape(-1, 3) + n0, sheet=np.full(len(P), sheets.index(key)), part=np.full(len(P), len(out)), name=m.get('name', ''))); n0 += len(P)
    M = {k: np.concatenate([x[k] for x in out]) for k in ('P', 'N', 'UV', 'C', 'J', 'W', 'F', 'sheet', 'part')}; M['parts'] = [x['name'] for x in out]; M['names'] = names; M['order'] = order; M['to'] = to
    CW = np.zeros((n0, len(order))); np.add.at(CW, (np.arange(n0)[:, None], to[M['J']]), M['W']); M['CW'] = CW; M['sheets'] = [(image(g, a), image(g, b) if b is not None else None, s) for a, b, s in sheets]; M['B'] = B
    for i in range(len(out)):      # (a thing of its own made inside out, its skin facing in (Chloe's wristband): turned round, or it's lit from behind)
        q = np.flatnonzero(M['part'][M['F'][:, 0]] == i); a, b, c = (M['P'][M['F'][q, k]] - M['P'][M['F'][q]].mean((0, 1)) for k in range(3))
        if (np.cross(a, b) * c).sum() < 0: M['F'][q] = M['F'][q][:, ::-1]; M['N'][M['part'] == i] *= -1
    f = M['F']; M['F'] = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; return M
def bounds(M):
    """px and metres of every triangle on its own sheet"""
    P, F = M['P'], M['F']; wh = np.array([x[0].size for x in M['sheets']])[M['sheet']]; u = M['UV'] * wh; e1, e2 = P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]; a, b = u[F[:, 1]] - u[F[:, 0]], u[F[:, 2]] - u[F[:, 0]]; return np.linalg.norm(np.cross(e1, e2), axis=1) / 2, (a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]) / 2
if __name__ == '__main__':
    M = dressed(sys.argv[1]); a, p = bounds(M); print(M['parts'], len(M['P']), len(M['F']), 'flipped pictures', [(n, int((p[M['part'][M['F'][:, 0]] == i] < 0).sum()), int((p[M['part'][M['F'][:, 0]] == i] > 0).sum())) for i, n in enumerate(M['parts'])])
    # do two pieces share a place in the picture?
    import cv2
    for s, (im, _, _) in enumerate(M['sheets']):
        w, h = im.size; c = np.zeros((h, w), np.uint8); F = M['F'][M['sheet'][M['F'][:, 0]] == s]; U = M['UV'][F] * [w, h]
        for t in U: x0, y0 = np.floor(t.min(0)).astype(int); q = np.zeros((int(np.ceil(t[:, 1].max())) - y0 + 1, int(np.ceil(t[:, 0].max())) - x0 + 1), np.uint8); cv2.fillConvexPoly(q, np.round((t - [x0, y0] - .5) * 256).astype(np.int32), 1, shift=8); c[y0:y0 + q.shape[0], x0:x0 + q.shape[1]][:] += q[:c.shape[0] - y0, :c.shape[1] - x0]
        print('sheet', s, (w, h), 'used', (c > 0).mean().round(3), 'used by three or more', (c > 2).sum() / max(1, (c > 0).sum()))
