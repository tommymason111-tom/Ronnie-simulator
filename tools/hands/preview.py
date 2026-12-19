# A QUICK LOOK AT A SPEC WITHOUT THE GAME: python3 tools/hands/preview.py <who> <out.png> [--spec file.json]
# Makes the hands with tools/hands/preview.mjs (Node, a second or two) and draws both, from the back, the palm, the
# thumb's side and the fingertips, lit from above the camera. Not the game's picture: the shape and the colours only.
import io, json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import fit as F
who, out = sys.argv[1], sys.argv[2]; ROOT = F.ROOT; env = dict(os.environ)
if '--spec' in sys.argv: env['SPEC'] = sys.argv[sys.argv.index('--spec') + 1]
chars = json.load(open(os.path.join(ROOT, 'tools/rig/chars.json'))); pos, idx, uv, tex = F.glb(os.path.join(ROOT, chars[who]['out'])); Hh, Ww = tex.shape[:2]
tmp = tempfile.mkdtemp(); raw = os.path.join(tmp, 't.rgba'); open(raw, 'wb').write(np.dstack([(tex * 255).astype(np.uint8), np.full((Hh, Ww), 255, np.uint8)]).tobytes()); js = os.path.join(tmp, 'o.json')
print(subprocess.run(['node', os.path.join(ROOT, 'tools/hands/preview.mjs'), who, raw, str(Ww), str(Hh), js], env=env, capture_output=True, text=True).stdout[:3000] if '-q' not in sys.argv else subprocess.run(['node', os.path.join(ROOT, 'tools/hands/preview.mjs'), who, raw, str(Ww), str(Hh), js], env=env, capture_output=True, text=True).returncode)
D = json.load(open(js)); SC = int(os.environ.get('SC', 330)); U0, U1 = float(os.environ.get('U0', -0.55)), float(os.environ.get('U1', 1.12))
def srgb(c): c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
def view(h, ax, sgn, wire=False):
    # ax: (right, up, towards the eye) as rows of a 3x3 over (u, v, w)
    R = np.array(ax, float); W, H = int((U1 - U0) * SC), int(1.3 * SC); T = np.array([[t[0], t[1], t[2]] for t in h['tris']]); C = np.array([[t[3], t[4], t[5]] for t in h['tris']]); new = np.array([t[6] for t in h['tris']])
    P = T @ R.T; n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]) * h['hs'] * np.sign(np.linalg.det(R)); nl = n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
    z = np.zeros((H, W)) - 1e9; img = np.zeros((H, W, 3)) + np.array([0.16, 0.18, 0.22]); L = np.array([0.25, 0.35, 0.9]); L /= np.linalg.norm(L)
    for k in np.argsort(P[:, :, 2].mean(axis=1)):
        if nl[k, 2] <= 0: continue
        p = P[k]; x = (p[:, 0] - U0) * SC; y = H - (p[:, 1] + 0.65) * SC; x0, x1 = int(max(0, np.floor(x.min()))), int(min(W - 1, np.ceil(x.max()))); y0, y1 = int(max(0, np.floor(y.min()))), int(min(H - 1, np.ceil(y.max())))
        if x1 < x0 or y1 < y0: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5); den = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2])
        if abs(den) < 1e-9: continue
        a = ((y[1] - y[2]) * (gx - x[2]) + (x[2] - x[1]) * (gy - y[2])) / den; b = ((y[2] - y[0]) * (gx - x[2]) + (x[0] - x[2]) * (gy - y[2])) / den; c = 1 - a - b; m = (a >= -0.01) & (b >= -0.01) & (c >= -0.01)
        zz = a * p[0, 2] + b * p[1, 2] + c * p[2, 2]; sub = z[y0:y1 + 1, x0:x1 + 1]; m &= zz > sub; sub[m] = zz[m]
        col = a[..., None] * C[k, 0] + b[..., None] * C[k, 1] + c[..., None] * C[k, 2]; sh = 0.45 + 0.55 * max(0, float(nl[k] @ L))
        if wire and new[k]: e = np.minimum(np.minimum(a, b), c) < 0.04; col = np.where(e[..., None], col * 0.55, col)
        img[y0:y1 + 1, x0:x1 + 1][m] = (srgb(col) * sh)[m]
    return Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
V = {'back': ([1, 0, 0], [0, 1, 0], [0, 0, -1]), 'palm': ([1, 0, 0], [0, -1, 0], [0, 0, 1]), 'thumb': ([1, 0, 0], [0, 0, -1], [0, 1, 0]), 'qb': ([0.94, 0.2, -0.28], [-0.1, 0.94, 0.33], [0.33, -0.28, -0.9])}
names = os.environ.get('VIEWS', 'back,palm,thumb').split(','); wire = '--wire' in sys.argv; rows = []
for S in 'LR': rows.append([view(D['hands'][S], V[v], 1, wire) for v in names])
W, H = rows[0][0].size; sheet = Image.new('RGB', (W * len(names), H * 2))
for r, row in enumerate(rows):
    for c, im in enumerate(row): sheet.paste(im, (c * W, r * H))
ImageDraw.Draw(sheet).text((6, 4), '%s preview (not the game): L above, R below; %s' % (who, ', '.join(names)), fill=(255, 255, 255)); sheet.save(out)
