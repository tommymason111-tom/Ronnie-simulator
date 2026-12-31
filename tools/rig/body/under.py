# WHAT'S UNDER THE CLOTHES (31 December 2026: Ronnie's shoulders came through his sleeves in the Griddy, arms out):
#   python3 under.py <in.glb> <out.glb>
# On a finished, dressed model: skin well under cloth isn't drawn at all (nobody can see it, and it can't come through), and what's left just inside a sleeve,
# a hem or a collar is drawn in by up to a centimetre. What shows doesn't change. Head and hands are never touched, nor any skin that shows (the neck's root under a collar is
# drawn in too: it came through Ronnie's as he leaned back).
import sys, numpy as np
from scipy.spatial import cKDTree
from fingers import Glb
REACH, KEEP, IN = .08, .05, .010      # (how far out cloth counts as over it, how much skin's kept inside an opening, how far that's drawn in)
def dots(P, F, gap=.005):
    """the cloth as a cloud of points no further apart than that"""
    T = P[F]; n = np.maximum(1, np.ceil(np.max([np.linalg.norm(T[:, i] - T[:, i - 1], axis=1) for i in range(3)], 0) / gap).astype(int)); out = []
    for k in np.unique(n): i, j = np.meshgrid(range(k + 1), range(k + 1)); q = (i + j) <= k; a, b = i[q] / k, j[q] / k; t = T[n == k]; out.append((t[:, None, 0] * (1 - a - b)[None, :, None] + t[:, None, 1] * a[None, :, None] + t[:, None, 2] * b[None, :, None]).reshape(-1, 3))
    return np.concatenate(out)
def under(src, dst):
    g = Glb(src); M = g.g['meshes']; names = [g.g['nodes'][i]['name'] for i in g.g['skins'][0]['joints']]; body = M[0]['primitives'][0]; A = body['attributes']; P, N = g.get(A['POSITION']), g.get(A['NORMAL']); F = g.get(body['indices']).astype(int).reshape(-1, 3)
    C = [dots(g.get(p['attributes']['POSITION']), g.get(p['indices']).astype(int).reshape(-1, 3)) for m in M[1:] for p in m['primitives'] if m.get('name') in ('shirt', 'shorts', 'trousers', 'jacket', 'tshirt', 'hood', 'overshirt')]; tree = cKDTree(np.concatenate(C))
    J, W = g.get(A['JOINTS_0']).astype(int), g.get(A['WEIGHTS_0']); own = np.array([any(k in n for k in ('head', 'hand', 'thumb', 'index', 'middle', 'ring', 'little', 'pinky', 'foot', 'toe')) for n in names]); mine = (W * own[J]).sum(1) / np.maximum(W.sum(1), 1e-9) > .25
    N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); over = np.zeros(len(P), bool)
    for s in np.arange(0, REACH, .004): i = np.flatnonzero(~over & ~mine); d, _ = tree.query(P[i] + N[i] * s, distance_upper_bound=.0055); over[i[np.isfinite(d)]] = True
    open_ = cKDTree(P[~over]); far = open_.query(P)[0]; far[~over] = 0; gone = far > KEEP; f = gone[F].all(1); t = np.clip(far / .025, 0, 1); X = P - N * (IN * (t * t * (3 - 2 * t)) * over)[:, None]; g.put(A['POSITION'], X)
    # (fewer triangles in the same place: what's after them is left as it was)
    a = g.g['accessors'][body['indices']]; o = g.g['bufferViews'][a['bufferView']]; at = g.o + o.get('byteOffset', 0) + a.get('byteOffset', 0); dt = {5123: '<u2', 5125: '<u4'}[a['componentType']]; b = F[~f].astype(dt).tobytes(); g.b[at:at + len(b)] = b; a['count'] = int((~f).sum() * 3); g.save(dst)
    print(f'{dst.split("/")[-1]}: {len(F)} triangles of skin, {f.sum()} of them under the clothes and left out; {over.sum()} of {len(P)} points covered')
if __name__ == '__main__': under(*sys.argv[1:3])
