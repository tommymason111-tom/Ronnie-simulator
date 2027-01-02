# THE SURFACE (docs/weapons/README.md): paint.py <gun> <work folder> <tier>. Every dot of the gun's picture knows where on the
# gun it is, which way it faces, how near an edge and how shut-in it is (bake.py); from that, in real millimetres: what it's
# made of, how the maker left it (milled, cast, moulded, checkered), what's cut into it (our own words), and what's happened
# to it since: bright edges, rubbed flats, soot, dust in the corners, scratches, fingers.
# Out: colour, slope (two ways, in the shader's own frame: js/weapons/mat.js wFrame), roughness, shade, how worn through.
import sys, os, math, time, importlib.util, types; import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage as nd
GUN, OUT, TIER = sys.argv[1], sys.argv[2], int(sys.argv[3]); HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); t00 = time.time()
say = lambda *a: print(f'[{time.time() - t00:5.0f}s]', *a, flush=True)
g = np.load(f'{OUT}/geo{TIER}.npz'); NH, AO = np.load(f'{OUT}/N{TIER}.npy').astype(np.float32), np.load(f'{OUT}/A{TIER}.npy').astype(np.float32); SIZE = NH.shape[0]; perM = float(g['perM']) * SIZE      # (dots a metre)
L = importlib.import_module(GUN + '_look'); PIECE = L.PIECES; mm = 1e-3

# ---- each dot's own place
P, N, U, PI = g['P'].astype(np.float32), g['N'].astype(np.float32), g['UV'].astype(np.float32) * SIZE, g['piece']; tid = np.full((SIZE, SIZE), -1, np.int32); bar = np.zeros((SIZE, SIZE, 2), np.float32)
import common; N = common.unoct8(common.oct8(N.reshape(-1, 3))).astype(np.float32).reshape(N.shape)      # (as the game will have them)
for i, t in enumerate(U):
    x0, y0 = np.floor(t.min(0) - 0.5).astype(int); x1, y1 = np.ceil(t.max(0) + 0.5).astype(int); x0, y0 = max(0, x0), max(0, y0); x1, y1 = min(SIZE, x1), min(SIZE, y1); d = (t[1, 0] - t[0, 0]) * (t[2, 1] - t[0, 1]) - (t[1, 1] - t[0, 1]) * (t[2, 0] - t[0, 0])
    if x1 <= x0 or y1 <= y0 or abs(d) < 1e-9: continue
    X, Y = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5); b = ((t[2, 0] - X) * (t[0, 1] - Y) - (t[2, 1] - Y) * (t[0, 0] - X)) / d; c = ((t[0, 0] - X) * (t[1, 1] - Y) - (t[0, 1] - Y) * (t[1, 0] - X)) / d; e = 1e-4; m = (b > -e) & (c > -e) & (1 - b - c > -e); s = tid[y0:y1, x0:x1]; m &= s < 0; s[m] = i; bar[y0:y1, x0:x1][m] = np.stack([b[m], c[m]], 1)
on = tid >= 0; T = tid[on]; b = bar[on]; w = np.stack([1 - b.sum(1), b[:, 0], b[:, 1]], 1)[:, :, None]; p = (P[T] * w).sum(1); nl = (N[T] * w).sum(1); nl /= np.linalg.norm(nl, axis=1)[:, None]; pi = PI[T]; say(len(T), 'dots')
e1, e2 = P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]; u1, u2 = U[:, 1] - U[:, 0], U[:, 2] - U[:, 0]; dt = u1[:, 0] * u2[:, 1] - u1[:, 1] * u2[:, 0]; dt[np.abs(dt) < 1e-9] = 1e-9
# the frame the shader works out from the picture's own directions: the way u grows, the way v grows, along the surface
dpu = (e1 * u2[:, 1:2] - e2 * u1[:, 1:2]) / dt[:, None]; dpv = (e2 * u1[:, 0:1] - e1 * u2[:, 0:1]) / dt[:, None]
fn = np.cross(e1, e2); fn /= np.maximum(np.linalg.norm(fn, axis=1), 1e-12)[:, None]; sgn = np.sign((np.cross(dpu, dpv) * fn).sum(1)); tu = np.cross(dpv, fn) * sgn[:, None]; tv = np.cross(fn, dpu) * sgn[:, None]
# (by the shader's own sum: with N the smoothed normal)
def frame(T, n):
    a, c = dpu[T], dpv[T]; A = np.cross(c, n); B = np.cross(n, a); s = np.sign((np.cross(a, c) * n).sum(1)); A *= s[:, None]; B *= s[:, None]; k = 1 / np.sqrt(np.maximum(np.maximum((A * A).sum(1), (B * B).sum(1)), 1e-20))[:, None]; return A * k, B * k
TT, BB = frame(T, nl)
nh = NH[on] * 2 - 1; missed = NH[on].sum(1) < 0.05; l = np.linalg.norm(nh, axis=1); nh /= np.maximum(l, 1e-6)[:, None]; missed |= (l < 0.3) | ((nh * nl).sum(1) < 0.05); nh[missed] = nl[missed]
def calm(a, s):      # (the casting's own speckle out of it, never across from one piece of the picture to another)
    k = on.astype(np.float32); w_ = nd.gaussian_filter(k, s); return np.stack([nd.gaussian_filter(a[:, :, c] * k, s) / np.maximum(w_, 1e-4) for c in range(a.shape[2])], 2)
ok_ = NH.sum(2) > 0.05; AO[~ok_ & on] = np.median(AO[ok_ & on], axis=0); AO = calm(AO, 1.1 if TIER == 0 else 0.6); ao = AO[on]; edge, crev, shade = np.clip((1 - ao[:, 0]) / 0.38, 0, 1), 1 - ao[:, 1], ao[:, 2]; edge[missed] = 0; crev[missed] = 0.4; shade[missed] = np.median(shade)
say(f'{missed.mean() * 100:.1f}% missed the full one')

# ---- noise, in real sizes
rng = np.random.default_rng(L.SEED); VOL = rng.random((64, 64, 64), np.float32)
from concurrent.futures import ThreadPoolExecutor
POOL = ThreadPoolExecutor(4)
def noise(f, s=0, q=None):
    """smooth noise, f lumps a metre (one number, or one each way)"""
    Q = (p if q is None else q) * np.asarray(f, np.float32) + s * 7.31 + 1000; return np.concatenate(list(POOL.map(lambda a: nd.map_coordinates(VOL, a.T % 64, order=1, mode='grid-wrap', prefilter=False), np.array_split(Q, 8))))
def fbm(f, o=3, s=0): r = 0; a = 0.5; n = 0; f = np.asarray(f, np.float32); return sum(noise(f * 2 ** i, s + i * 3) * 0.5 ** i for i in range(o)) / sum(0.5 ** i for i in range(o))
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
mix = lambda a, b, k: a + (np.asarray(b, np.float32) - a) * (k[:, None] if np.ndim(a) > 1 or np.ndim(b) > 0 and np.ndim(k) else k)
lin = lambda h: np.array([((v / 255 + 0.055) / 1.055) ** 2.4 if v / 255 > 0.04045 else v / 255 / 12.92 for v in (h >> 16 & 255, h >> 8 & 255, h & 255)], np.float32)
def scratches(n, lo, hi, wide, seed, bend=0.15, angle=None, spread=3.2):
    """fine lines across the picture, lo to hi mm long"""
    r = np.random.default_rng(seed); k = 2; im = Image.new('L', (SIZE * k, SIZE * k)); d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y = r.random(2) * SIZE * k; a = r.random() * spread + (angle or 0); ln = (lo + (hi - lo) * r.random() ** 2) * mm * perM * k; pts = []; b = (r.random() - 0.5) * bend
        for i in range(7): pts.append((x, y)); x += math.cos(a) * ln / 6; y += math.sin(a) * ln / 6; a += b
        d.line(pts, fill=int(70 + 185 * r.random()), width=max(1, round(wide * mm * perM * k * (0.5 + r.random()))))
    return np.asarray(im.resize((SIZE, SIZE), Image.BOX), np.float32)[on] / 255

# ---- what's cut or printed on it: words and marks, seen square on from one side
FONT = {'b': '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 'c': '/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf', 'm': '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf'}; FONT = {k: (v if os.path.exists(v) else '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf') for k, v in FONT.items()}
def decal(mk):
    """(a mark: who it's on, which way it faces, where its middle is, how tall its letters, what it says) -> how much of it is at each dot"""
    D = 24 if TIER == 0 else 8; who = np.isin(pi, [i for i, x in enumerate(PIECE) if x[0] in mk['on']]); ax = mk['face']; h = mk['h']; f = ImageFont.truetype(FONT[mk.get('font', 'c')], max(6, round(h * D * 1.38)))
    if 'draw' in mk: W, H = mk['size']; im = Image.new('L', (round(W * D), round(H * D))); mk['draw'](ImageDraw.Draw(im), D)
    else: x0, y0, x1, y1 = f.getbbox(mk['text']); im = Image.new('L', (x1 - x0 + D, y1 - y0 + D)); ImageDraw.Draw(im).text((D // 2 - x0, D // 2 - y0), mk['text'], font=f, fill=255)
    R = {'L': (np.array([0, 0, 1.]), np.array([0, 1., 0]), np.array([-1., 0, 0])), 'R': (np.array([0, 0, -1.]), np.array([0, 1., 0]), np.array([1., 0, 0])), 'T': (np.array([1., 0, 0]), np.array([0, 0, -1.]), np.array([0, 1., 0])), 'B': (np.array([0., 0, 1]), np.array([1., 0, 0]), np.array([0, -1., 0])), 'K': (np.array([1., 0, 0]), np.array([0, 1., 0]), np.array([0, 0, 1.]))}[ax]; r, u, n = R
    if mk.get('turn'): a = math.radians(mk['turn']); r, u = r * math.cos(a) + u * math.sin(a), u * math.cos(a) - r * math.sin(a)
    if 'n' in mk: n = np.array(mk['n'], float); n /= np.linalg.norm(n); u = u - n * (u @ n); u /= np.linalg.norm(u); r = np.cross(u, n)
    q = p - np.asarray(mk['at'], np.float32); x = (q @ r.astype(np.float32)) / mm * D + im.width / 2; y = im.height / 2 - (q @ u.astype(np.float32)) / mm * D; ok = who & (nh @ n.astype(np.float32) > 0.6) & (x > 0) & (x < im.width - 1) & (y > 0) & (y < im.height - 1); out = np.zeros(len(p), np.float32)
    if ok.any():
        k = max(0.3, D / (perM * mm) * 0.38); a = np.asarray(im.filter(ImageFilter.GaussianBlur(k)), np.float32) / 255; out[ok] = nd.map_coordinates(a, (y[ok], x[ok]), order=1)
    elif TIER == 0: print('   a mark that lands nowhere:', mk.get('text', '(drawn)'), mk['on'])
    return out

ctx = types.SimpleNamespace(**{k: v for k, v in globals().items() if not k.startswith('__')})
piece = lambda *names: np.isin(pi, [i for i, x in enumerate(PIECE) if x[0] in names]); ctx.piece = piece
mat = np.array([x[1] for x in PIECE])[pi]; ctx.mat = mat
col = np.zeros((len(p), 3), np.float32); rough = np.full(len(p), 0.5, np.float32); metal = np.zeros(len(p), np.float32); worn = np.zeros(len(p), np.float32); hgt = np.zeros(len(p), np.float32)      # (hgt: metres, up out of the surface)
S = types.SimpleNamespace(col=col, rough=rough, metal=metal, worn=worn, hgt=hgt); L.paint(ctx, S); say('painted')

# ---- its bumps: the full one's shape and what's been cut in since, as slopes in the shader's own frame
H = np.zeros((SIZE, SIZE), np.float32); H[on] = S.hgt; idx = nd.distance_transform_edt(~on, return_distances=False, return_indices=True); H = H[idx[0], idx[1]]
gx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) * 0.5 * perM; gy = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) * 0.5 * perM; gx, gy = np.clip(gx[on], -1.2, 1.2), np.clip(gy[on], -1.2, 1.2)
M = np.stack([TT, BB, nl], 2); s = np.linalg.solve(M + np.eye(3) * 1e-7, nh[:, :, None])[:, :, 0]; z = np.maximum(s[:, 2], 0.12); sx, sy = s[:, 0] / z - gx, s[:, 1] / z - gy; k = 1 / np.sqrt(1 + sx * sx + sy * sy); nx, ny = sx * k, sy * k
d_ = nd.distance_transform_edt(~on); NEAR = d_ <= (6 if TIER == 0 else 4)
def full(v, d=0):
    """back out into the picture: each piece's own edge carried on a few dots, then a soft nothing in between (it packs smaller)"""
    o = np.zeros((SIZE, SIZE) + v.shape[1:], np.float32); o[on] = v; o = o[idx[0], idx[1]]; one = o.ndim == 2; o = o[:, :, None] if one else o; k = NEAR.astype(np.float32)[:, :, None]; lv = [(o * k, k)]
    while lv[-1][0].shape[0] % 2 == 0: a, b = lv[-1]; f = lambda x: (x[0::2, 0::2] + x[1::2, 0::2] + x[0::2, 1::2] + x[1::2, 1::2]) / 4; lv.append((f(a), f(b)))
    r = lv[-1][0] / np.maximum(lv[-1][1], 1e-6)
    for a, b in lv[-2::-1]: r = np.repeat(np.repeat(r, 2, 0), 2, 1); r = nd.uniform_filter(r, (3, 3, 1)) if len(r) > 2 else r; h = b > 0.5 if a is lv[0][0] else b > 0; r = np.where(h, a / np.maximum(b, 1e-6), r)
    r = np.where(NEAR[:, :, None], o, r); return r[:, :, 0] if one else r
def srgb(c): c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
shade2 = np.clip(shade, 0, 1) ** 1.15
np.savez(f'{OUT}/maps{TIER}.npz', col=(srgb(full(S.col)) * 255 + 0.5).astype(np.uint8), nx=((full(nx) * 0.5 + 0.5) * 255 + 0.5).astype(np.uint8), ny=((full(ny) * 0.5 + 0.5) * 255 + 0.5).astype(np.uint8), rough=(np.clip(full(S.rough), 0.02, 1) * 255).astype(np.uint8), ao=(np.clip(full(shade2), 0, 1) * 255).astype(np.uint8), metal=(np.clip(full(S.metal), 0, 1) * 255).astype(np.uint8), worn=(np.clip(full(S.worn), 0, 1) * 255).astype(np.uint8)); say('written')
