# IS EACH BASE BODY THE SAME SIZE AS THEIR FINISHED ONE: python3 tools/rig/plain/check.py <folder of <who>.glb> [who...]   (1 cm at most, everywhere that shows on the finished one)
# Joints, height and arm length off both skeletons; forearms, hands, neck and bare lower legs by how far apart the two skins are (arms out, as both files have them), the tone of the hands by their pictures. Holes: sides of a triangle with no neighbour.
import sys, os, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../newbody'); sys.path.insert(1, HERE + '/../body'); import mend; from scipy.spatial import cKDTree
def tris(P, F, n=3):
    t = P[F]; w = [(a / n, b / n) for a in range(n + 1) for b in range(n + 1 - a)]; return np.concatenate([t[:, 0] * (1 - a - b) + t[:, 1] * a + t[:, 2] * b for a, b in w])
def one(who, d):
    a = mend.Body(who); b = mend.Body(who, os.path.relpath(f'{os.path.abspath(d)}/{who}', mend.load.ROOT + '/assets/squad')); A, B = a.rig['joints'], b.rig['joints']; out, bad = {}, []
    for k in ('shoulder', 'elbow', 'wrist', 'tip', 'neck', 'head', 'hip', 'knee', 'ankle'): out[k] = 1000 * float(np.linalg.norm(np.array(A[k]) - B[k]))
    out['height'] = 1000 * abs(float(np.ptp(a.P[:, 1]) - np.ptp(b.P[:, 1]))); out['arm'] = 1000 * abs((A['tip'][0] - A['shoulder'][0]) - (B['tip'][0] - B['shoulder'][0]))
    lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    def col(x): h, w = x.im.shape[:2]; uv = x.U[x.F].mean(1); return lin(x.im[(uv[:, 1] * h).astype(int).clip(0, h - 1), (uv[:, 0] * w).astype(int).clip(0, w - 1)] / 255.)
    ca, cb = a.P[a.F].mean(1), b.P[b.F].mean(1); ka, kb = col(a), col(b); skin = (ka[:, 0] > 1.25 * ka[:, 2]) & (ka[:, 0] > 1.1 * ka[:, 1]); t = cKDTree(tris(b.P, b.F)); x = np.abs(ca[:, 0]); el, wr = A['elbow'][0], A['wrist'][0]; fore = lambda c: (np.abs(c[:, 0]) > el + .03) & (np.abs(c[:, 0]) < wr - .03)
    hand = lambda c: np.abs(c[:, 0]) > wr + .02; neck = (x < .09) & (ca[:, 1] > A['neck'][1] + .05) & (ca[:, 1] < A['neck'][1] + .09); calf = (ca[:, 1] > A['ankle'][1] + .08) & (ca[:, 1] < A['knee'][1]) & (x < .3)
    for n, k in (('forearm', fore(ca)), ('hand', hand(ca)), ('neck', neck), ('calf', calf)):
        k = k & skin
        if k.sum() > 60: out[n + ' skin'] = 1000 * float(np.percentile(t.query(ca[k])[0], 90))
    u, i = np.unique(np.round(b.P * 1e5).astype(int), axis=0, return_inverse=True); f = i.ravel()[b.F]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); _, iv, n = np.unique(e, axis=0, return_inverse=True, return_counts=True); hi = np.maximum.reduce(np.stack([b.P[:, 1][np.unique(i.ravel(), return_index=True)[1]][e[:, q]] for q in (0, 1)])); n = (n[iv.ravel()] == 1) & (hi < B['neck'][1] + .06); low = (b.P[b.F].reshape(-1, 3)[:, 1].min())
    ho, hn = np.median(ka[hand(ca) & skin], 0), np.median(kb[hand(cb)], 0); fn = np.median(kb[fore(cb)], 0); sh = np.median(kb[(cb[:, 1] < B['knee'][1] - .05) & (cb[:, 1] > B['ankle'][1] + .05)], 0); pct = lambda p, q: 100 * float(np.abs(p / q - 1).max())
    print(f'{who:7s}', ' '.join(f'{k} {v:.0f}{"!" if v > 10 else ""}' for k, v in out.items()), f'| mm. Hands {pct(hn, ho):.0f}% off in tone, shins {pct(sh, hn):.0f}% off the hands | {len(b.F)} triangles, {int(n.sum())} open sides below the head, sole at {1000 * low:.0f} mm', flush=True)
if __name__ == '__main__':
    for w in sys.argv[2:] or [f[:-4] for f in sorted(os.listdir(sys.argv[1])) if f.endswith('.glb')]: one(w, sys.argv[1])
