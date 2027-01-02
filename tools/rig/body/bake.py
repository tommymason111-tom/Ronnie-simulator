# HIS SKIN OVER THE NEW BODY: the fine detail of his own calves and forearms (unrolled flat, its broad light and shade taken off) laid over the new skin on top of a tone
# carried smoothly from his own at each join, painted into a picture of its own under his (one picture 4096 x 4096: his above, the new skin below). numpy, scipy and bpy.
import numpy as np, skin
from body import V3, unit, smooth, facing, along_skin, lap, spread, colours, split, LIN, SRGB
from scipy.ndimage import distance_transform_edt, gaussian_filter, label
def raster(tri, w, h, grow=0.):
    """which triangle covers each pixel, and where in it: (index or -1, barycentric). tri: n x 3 x 2 in pixels"""
    ix = np.full((h, w), -1, np.int32); bc = np.zeros((h, w, 3), np.float32); e1, e2 = tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]; det = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]
    lo = np.clip(np.floor(tri.min(1) - .5 - grow).astype(int), 0, [w - 1, h - 1]); hi = np.clip(np.ceil(tri.max(1) + .5 + grow).astype(int), 0, [w - 1, h - 1])
    for k in np.where(np.abs(det) > 1e-9)[0]:
        x = np.arange(lo[k, 0], hi[k, 0] + 1) + .5; y = np.arange(lo[k, 1], hi[k, 1] + 1) + .5; dx = x[None] - tri[k, 0, 0]; dy = y[:, None] - tri[k, 0, 1]; b = (dx * e2[k, 1] - dy * e2[k, 0]) / det[k]; c = (dy * e1[k, 0] - dx * e1[k, 1]) / det[k]; a = 1 - b - c; m = np.minimum(np.minimum(a, b), c) >= -1e-6
        if m.any(): s = np.s_[lo[k, 1]:hi[k, 1] + 1, lo[k, 0]:hi[k, 0] + 1]; ix[s][m] = k; bc[s][m] = np.stack([a, b, c], 2)[m]
    return ix, bc
def mask(uv, w, h):
    from PIL import Image, ImageDraw
    k = Image.new('L', (w, h)); d = ImageDraw.Draw(k); [d.polygon([tuple(p) for p in t], fill=255) for t in uv * [w, h]]; return np.array(k) > 0
def healed(im, uv, inside=2.2):
    """a picture's own seam lines gone: everything outside the pieces of it that are used, and a couple of pixels inside their edges, filled from the nearest good pixel"""
    a = np.array(im); h, w = a.shape[:2]; m = mask(uv, w, h); d = distance_transform_edt(np.pad(m, 1))[1:-1, 1:-1]; l, n = label(m); most = np.zeros(n + 1); np.maximum.at(most, l.ravel(), d.ravel()); j = distance_transform_edt(~((d > inside) | (m & (most[l] < inside * 2.5))), return_distances=False, return_indices=True); return a[j[0], j[1]]
def unrolled(mesh, pic, a, b, px=1400, up=None):
    """the skin round a line from a to b, flat: (length x round x 3, linear), px dots a metre"""
    import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
    P, F = mesh['P'], mesh['F']; T = BVHTree.FromPolygons(P.tolist(), F.tolist()); d = unit(b - a); u = unit(np.cross(d, [.13, .2, .97])); v = np.cross(d, u); L = np.linalg.norm(b - a); n = int(L * px); r = np.median(np.linalg.norm(np.cross(P - a, d), axis=1)[(((P - a) @ d) > 0) & (((P - a) @ d) < L)]); k = int(2 * np.pi * r * px); out = np.zeros((n, k, 2)); ok = np.zeros((n, k), bool); hit = np.zeros((n, k), int)
    st = 6; gi, gj = np.arange(0, n + st, st), np.arange(0, k + st, st); bz = np.zeros((len(gi), len(gj), 3)); C = np.zeros((n, k, 3))
    for i in range(n):
        o = a + d * i / px
        for j in range(k):
            t = 2 * np.pi * j / k; h = T.ray_cast(Vector((o + (np.cos(t) * u + np.sin(t) * v) * .3).tolist()), Vector((-(np.cos(t) * u + np.sin(t) * v)).tolist()), .3)
            if h[0] is not None: q = np.array(h[0]); f = F[h[2]]; A = np.c_[P[f[1]] - P[f[0]], P[f[2]] - P[f[0]]]; w = np.linalg.lstsq(A, q - P[f[0]], rcond=None)[0]; uv = mesh['uv'][h[2]]; out[i, j] = uv[0] * (1 - w.sum()) + uv[1] * w[0] + uv[2] * w[1]; ok[i, j] = 1
    return sample(pic, out), ok
def sample(pic, uv):
    """a picture read smoothly at uv (any shape x 2)"""
    h, w = pic.shape[:2]; s = uv.shape[:-1]; x = np.clip(uv[..., 0].ravel() * w - .5, 0, w - 1.001); y = np.clip(uv[..., 1].ravel() * h - .5, 0, h - 1.001); i, j = y.astype(int), x.astype(int); f, g = (y - i)[:, None], (x - j)[:, None]; return ((pic[i, j] * (1 - g) + pic[i, j + 1] * g) * (1 - f) + (pic[i + 1, j] * (1 - g) + pic[i + 1, j + 1] * g) * f).reshape(*s, -1)
# ---- the pieces of the new picture
def unwrap(P, F, part, w=4096, h=2048, gap=10, flat=(), scale=None):
    """the faces laid flat in pieces with little stretch, packed into w x h pixels: (corners x 2 in pixels, y down), pixels a metre. part: which limb each face is on, by number: each is done alone, or an arm would lie over the side of the trunk.
    flat: the parts that are one piece each already (the back of a hand, a palm), laid out whole; scale: {part: how many times as many pixels}"""
    import bpy; u_, F = np.unique(np.c_[F.reshape(-1), np.repeat(part, 3)], axis=0, return_inverse=True); F = F.ravel().reshape(-1, 3); P = P[u_[:, 0]]
    bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('u'); me.from_pydata(P.tolist(), [], F.tolist()); o = bpy.data.objects.new('u', me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=np.radians(72), island_margin=0, area_weight=.6, correct_aspect=False, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    uv = np.zeros(len(F) * 6, np.float32); o.data.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 3, 2).astype(float)
    for k in flat: uv[part == k] = whole_piece(P, F[part == k]) + [k * 9, 0]
    A3 = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1) / 2
    k = np.c_[F.reshape(-1, 1).astype(float), np.round(uv.reshape(-1, 2), 6)]; _, c = np.unique(k, axis=0, return_inverse=True); G = c.ravel().reshape(-1, 3); isl = skin.pieces(G.max() + 1, G)[G[:, 0]]; _, isl = np.unique(isl, return_inverse=True); n = isl.max() + 1; boxes = []
    for i in range(n):
        f = isl == i; q = uv[f]; e, g = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]; a = (e[:, 0] * g[:, 1] - e[:, 1] * g[:, 0]) / 2
        if a.sum() < 0: q[..., 0] *= -1
        q *= np.sqrt(A3[f].sum() / max(np.abs(a).sum(), 1e-12)) * (scale or {}).get(int(part[f][0]), 1.); p = q.reshape(-1, 2); best = min(((np.ptp(p @ R, 0).prod(), t, R) for t in np.radians(np.arange(0, 90, 3)) for R in [np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]])]), key=lambda z: z[0])[2]; q = q @ best
        if np.ptp(q[..., 1]) > np.ptp(q[..., 0]): q = q @ np.array([[0, -1], [1, 0]])
        q -= q.reshape(-1, 2).min(0); uv[f] = q; boxes.append(q.reshape(-1, 2).max(0))
    boxes = np.array(boxes); order = np.argsort(-boxes[:, 1])
    def pack(s):      # (the lowest place along the top edge of what's been put down)
        sky = np.zeros(w + 1); at = np.zeros((n, 2)); st = 8
        for i in order:
            bw, bh = np.ceil(boxes[i] * s).astype(int) + gap
            if bw >= w: return None
            from scipy.ndimage import maximum_filter1d
            xs = np.arange(0, w - bw, st); tops = np.array([sky[x:x + bw].max() for x in xs]); j = int(np.argmin(tops)); y = tops[j]
            if y + bh > h: return None
            sky[xs[j]:xs[j] + bw] = y + bh; at[i] = xs[j] + gap / 2, y + gap / 2
        return at
    lo, hi = 300., 4000.
    for _ in range(12):
        md = (lo + hi) / 2; r = pack(md)
        if r is None: hi = md
        else: lo, at = md, r
    uv = uv * lo + at[isl][:, None]; return uv, lo, n      # (y as it lies in the picture, going down: the pieces are turned over there, put right by the caller's own sign)
def whole_piece(P, F):
    """one open piece of skin laid flat in one, with as little stretch as can be"""
    import bpy; u, G = np.unique(F, return_inverse=True); G = G.reshape(-1, 3); me = bpy.data.meshes.new('w'); me.from_pydata(P[u].tolist(), [], G.tolist()); o = bpy.data.objects.new('w', me); bpy.context.scene.collection.objects.link(o); [x.select_set(False) for x in bpy.context.selected_objects]; bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=0); bpy.ops.object.mode_set(mode='OBJECT'); q = np.zeros(len(G) * 6, np.float32); me.uv_layers.active.data.foreach_get('uv', q); bpy.data.objects.remove(o); return q.reshape(-1, 3, 2).astype(float)
class Grain:
    """his skin's fine detail as a cloth without end: patches of the unrolled samples at random places, run into each other without losing contrast"""
    def __init__(s, samples, px=1400., cell=.062, seed=5): s.S, s.px, s.cell, s.rng = samples, px, cell, np.random.default_rng(seed); s.T = s.rng.random((4096, 4))
    def flat(s, a, b, salt):
        u = a / s.cell - b / s.cell / np.sqrt(3); v = b / s.cell * 2 / np.sqrt(3); i, j = np.floor(u).astype(int), np.floor(v).astype(int); f, g = u - i, v - j; up = f + g > 1; w = np.stack([np.where(up, f + g - 1, 1 - f - g), np.where(up, 1 - g, f), np.where(up, 1 - f, g)], 1) ** 1.6; w /= w.sum(1, keepdims=True); I = np.stack([np.where(up, i + 1, i), i + 1, i], 1); J = np.stack([np.where(up, j + 1, j), np.where(up, j, j), j + 1], 1)
        o = np.zeros((len(a), 3))
        for k in range(3):
            r = s.T[(I[:, k] * 7919 + J[:, k] * 104729 + salt * 1299721) % 4096]; ca = (I[:, k] + J[:, k] * .5) * s.cell; cb = J[:, k] * s.cell * np.sqrt(3) / 2; which = (r[:, 0] * len(s.S)).astype(int)
            for n, S in enumerate(s.S):
                q = which == n
                if not q.any(): continue
                H, W = S.shape[:2]; R = s.cell * s.px + 2; fl = np.where(r[q, 3] > .5, 1., -1.); y = R + r[q, 1] * (H - 2 * R) + (b[q] - cb[q]) * s.px; x = R + r[q, 2] * (W - 2 * R) + (a[q] - ca[q]) * s.px * fl; o[q] += w[q, k:k + 1] * sample(S, np.stack([(x + .5) / W, (y + .5) / H], 1))
        return o / np.sqrt((w ** 2).sum(1))[:, None]
    def at(s, P, N, size=1.):
        t = np.abs(N) ** 5; t /= t.sum(1, keepdims=True); o = np.zeros_like(P)
        for k, (a, b) in enumerate(((2, 1), (0, 2), (0, 1))):
            q = t[:, k] > .02
            if q.any(): o[q] += t[q, k:k + 1] * s.flat(P[q, a] / size, P[q, b] / size, k + 1)
        return o / np.sqrt((t ** 2).sum(1))[:, None]
def noise(P, wave, seed):
    """soft random blotches about `wave` metres across, about -1 to 1"""
    r = np.random.default_rng(seed); k = r.normal(size=(10, 3)); k = k / np.linalg.norm(k, axis=1)[:, None] * 2 * np.pi / wave * r.uniform(.6, 1.5, (10, 1)); return np.sin(P @ k.T + r.uniform(0, 6.28, 10)).sum(1) / 2.6
WINDOWS = (('l', (0, 250, 268, 485)), ('l', (0, 330, 0, 178)), ('r', (0, 300, 48, 250)), ('r', (0, 260, 190, 440)))      # (Tommy's: which leg, from which row to which, from which column to which)
def samples(r, SC, pic, wide=.022, px=1400., windows=None):
    """the clean parts of his calves and forearms, flat, as fine detail only: the log of the colour less its own broad tone. r: scan()'s pieces, SC: body.SCAN, pic: his picture, healed, linear"""
    o = []; M = V3(-1, 1, 1); cut = lambda a, y0, y1, x0, x1: a[y0:y1, x0:x1]; L = unrolled(r['leg_l'], pic, SC['ankle'] + [0, .11, 0], SC['knee'] + [0, .02, 0])[0]; R = unrolled(r['leg_r'], pic, (SC['ankle'] + [0, .11, 0]) * M, (SC['knee'] + [0, .02, 0]) * M)[0]
    for a, b in ((dict(l=L, r=R)[k], b) for k, b in windows or WINDOWS): q = np.log(np.clip(cut(a, *b), .01, 1)); s = wide * px; o.append((q, s))
    out = []
    for q, s in o: d = q - np.dstack([gaussian_filter(q[..., k], s, mode='reflect') for k in range(3)]); d = np.clip(d, -3.2 * d.std((0, 1)), 2.6 * d.std((0, 1))); out.append(d - d.mean((0, 1)))
    k = np.mean([d.std((0, 1)) for d in out], 0); return [d * (k / d.std((0, 1))) for d in out], k
def light(P, F, ids, N, rays=64, far=.20):
    """how open to the light each of those points is: 1 out in the open, less in a fold"""
    import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
    T = BVHTree.FromPolygons(P.tolist(), F.tolist()); g = np.random.default_rng(3).normal(size=(rays, 3)); g /= np.linalg.norm(g, axis=1)[:, None]; ao = np.ones(len(P))
    for i in ids: d = g + N[i] * 1.02; d /= np.linalg.norm(d, axis=1)[:, None]; o = Vector((P[i] + N[i] * .0025).tolist()); ao[i] = np.mean([1. if (h := T.ray_cast(o, Vector(v.tolist()), far))[0] is None else (h[3] / far) ** .7 for v in d])
    L = lap(len(P), F); [ao.__iadd__(.5 * (L @ ao)) for _ in range(3)]; return ao
# (tone by place, on top of his one tone: middle (across, up, front), how far round it, how much; + redder and a touch darker, - paler. The blood shows at the chest's top, shoulders, elbows, knees; the belly and the small of the back see no sun)
FLUSH = [((0, 1.375, .06), (.075, .050, .08), .55), ((.045, 1.31, .10), (.07, .05, .06), .30), ((.205, 1.345, .0), (.045, .055, .07), .62), ((.088, 1.215, .11), (.05, .035, .05), .22), ((.205, 1.085, -.055), (.05, .045, .035), .85), ((.10, 1.36, -.09), (.07, .05, .05), .40), ((0, 1.30, -.10), (.05, .09, .05), .22), ((0, .955, .11), (.022, .020, .04), .35), ((.105, .475, .06), (.05, .045, .05), .60), ((.10, .60, .08), (.06, .08, .05), .18), ((.165, 1.10, .11), (.03, .06, .06), .12)]
PALE = [((0, 1.06, .11), (.11, .11, .08), .75), ((0, .99, -.08), (.13, .09, .08), .60), ((.14, 1.12, .0), (.05, .12, .08), .45), ((.155, 1.22, .0), (.03, .07, .05), .40), ((.075, .64, .0), (.09, .07, .12), .35)]
CHEST = (.0905, 1.219, .0118, .0096)      # (an ordinary man's: how far out, how high, half its width and height; pale, small and flat)
DARK = V3(.020, .024, .034)
def paint(m, Q, src, out, near=.055, w=4096, h=2048, strong=.62, own_seam=5., hands=None, tint=None, tone=None, windows=None, legs=False, wide=.022, wear=None, gentle=None, shade=None, bare=False):
    """m with its skin repainted: standing at Q. Writes <out>.png and <out>_n.png (4096 x 4096: his picture above, this below) and gives back the mesh with the pieces' places in them.
    hands (handskin.py): the hands' own pieces and what's drawn on them; tint: the photo's skin colour, from his picture's; tone: his one tone, if it isn't to be read from what's his own here; legs: his calves painted new too, in that tone (their own picture has seams and a dark side); wide: how broad, in metres, the skin's fine detail goes before it counts as light and shade; wear: a vest over shorts (people.py cloth: the waist's height, both colours) instead of one dark cloth; gentle: soft even skin (people.py gentle: how much of the mottling, the redder and paler places and the fine grain, which is a man's calf with its hairs, and how high above the floor nothing of the shoe's shade is painted on her); shade (shins.py): the light and shade on bare knees, shins and calves; bare: no socks, dark shoes straight on his skin; none: all of it"""
    soft = {**dict(mottle=1., places=1., grain=1., shoe=None, moles=34, pores=1.), **(gentle or {})}
    from PIL import Image
    r, BN, M, pic, dg, SC, HP, HN = src; low = Q[:, 1].min(); P = Q - [0, low, 0]; F, tag = m['F'], m['tag']; N = facing(m, P)
    if legs: so = np.isin(np.arange(len(P)), np.unique(F[tag == 'sock'])) & (legs != 2); tag = np.where((tag == 'leg') & ~so[F].any(1), 'body', tag.astype(str)).astype(object)
    rim = (tag == 'sock') & np.isin(F, np.unique(F[m['tag'] == 'leg'])).any(1) if legs and legs != 2 else np.zeros(len(F), bool)      # (legs 2: the mesh is cut along the sock's edge, whole.py sock_edge) (the sock's top edge: each dot of it sock or skin, by what his picture shows there)
    if bare: rim |= (m['tag'] == 'leg') & np.isin(F, np.unique(F[tag == 'sock'])).any(1)
    new = np.isin(tag, ['body', 'join', 'trunks', 'hand']); un = np.zeros(len(P), bool); un[np.unique(F[new])] = 1; ow = np.zeros(len(P), bool); ow[np.unique(F[~new])] = 1; skin_ = np.isin(tag, ['head', 'arm', 'leg', 'body', 'join', 'trunks', 'hand']); ring = np.where(un & ow)[0]; sock = np.zeros(len(P), bool); sock[np.unique(F[tag == 'sock'])] = 1; ring = ring[~sock[ring]]
    D = along_skin(P, F[skin_], ring); D[ring] = 0; hand = m['W'][:, [i for i, b in enumerate(BN) if b.startswith(('hand', 'thumb', 'index', 'middle', 'ring', 'little'))]].sum(1); arm = tag == 'arm'; new &= ~sock[F].any(1) | (legs == 2); use = new | (tag == 'leg') | (arm & (hand[F].max(1) < .25)) | ((tag == 'head') & (D[F].min(1) < .045)) | rim; ix = np.where(use)[0]
    # by point: the broad tone, his own near a join and carried on from it, then his one tone with its places
    c0 = colours(m, pic); L = lap(len(P), F[skin_]); b = c0.copy(); fix = un & ~ow
    A = np.unique(F[use]); lab = ow & ~sock
    Lo = lap(len(P), F[np.isin(tag, ['head', 'arm', 'leg'])]); b[fix] = 0
    for _ in range(14): b[lab] = (b + .6 * (Lo @ b))[lab]
    if legs or soft['shoe'] is not None: b[P[:, 1] < .62] = tone      # (or the dark inside of the shoe runs up the ankle)
    if soft.get('neck') is not None: k = np.isin(np.arange(len(P)), np.unique(F[tag == 'head'])) & (D < .05); b[k] = .15 * b[k] + .85 * np.asarray(soft['neck'])      # (people.py gentle neck: his neck's own clean colour, or the collar's shade and the hair by the join run into the skin below)
    q = P * [1, 1, 1]; q[:, 0] = np.abs(q[:, 0]); place = lambda T: sum(k * np.exp(-.5 * (((q - c) / s) ** 2).sum(1)) for c, s, k in T); red, pale = place(FLUSH), place(PALE); mott = .55 * noise(P, .11, 1) + .40 * noise(P, .055, 2) + .30 * noise(P, .028, 3); hue = noise(P, .085, 4); red, pale, mott, hue = red * soft['places'], pale * soft['places'], mott * soft['mottle'], hue * soft['mottle']
    far = np.where(fix & (D > .15))[0]; f2 = F[new]; idx, inv = np.unique(f2, return_inverse=True); fx = np.r_[ring, far]; tone = spread(len(idx), inv.reshape(-1, 3), P[idx], np.searchsorted(idx, fx), np.r_[b[ring], np.tile(src_tone(b, D, lab, F, tag) if tone is None else tone, (len(far), 1))], 1); base = b.copy(); base[idx] = tone; into = np.zeros(len(P)); into[idx] = smooth(D[idx] / .07)
    [base.__setitem__(idx, (base + .5 * (L @ base))[idx]) for _ in range(6)]; ao = light(P, F, np.unique(f2), N); ao = np.where(un, ao, 1.); ao = ao if hands is None else hands.open(ao, m); clear = 1. if soft['shoe'] is None else smooth((P[:, 1] - soft['shoe']) / .09); fold = ((1 - ao) * clear)[:, None]; s1 = P.copy()
    for _ in range(9): s1 = s1 + .6 * (L @ s1)
    cv = ((P - s1) * N).sum(1) * 1000; [cv.__iadd__(.5 * (L @ cv)) for _ in range(3)]; cv = np.clip(cv, -1.2, .8) * into * clear * soft['places']      # (a shade darker where it dips, lighter where it stands out)
    g = np.exp(into[:, None] * (red[:, None] * [.012, -.085, -.095] + pale[:, None] * [.055, .115, .125] + mott[:, None] * [.020, .034, .036] + hue[:, None] * [.004, -.014, .016] + cv[:, None] * [.045, .060, .062]) - fold * [.20, .33, .36] * np.where(ow, 0, smooth(D / .02))[:, None]); base = base * g
    # the pieces, and what lies under every pixel of them
    side = lambda k: m['W'][:, [i for i, b_ in enumerate(BN) if b_.startswith(k[0]) and b_.endswith(k[1])]].sum(1); up, lo_ = ('upperarm', 'forearm', 'hand'), ('thigh', 'shin', 'foot'); lim = np.stack([side((up, '_l')), side((up, '_r')), side((lo_, '_l')) * (P[:, 1] < .72), side((lo_, '_r')) * (P[:, 1] < .72)], 1)[F[ix]].mean(1); part = np.where(lim.max(1) > .5, 1 + lim.argmax(1), 0); part, flat, scale = (part, (), None) if hands is None else hands.pieces(part, ix, m); uv, ppm, n = unwrap(P, F[ix], part, w, h, 10, flat, scale); tri, bc = raster(uv, w, h); yy, xx = np.where(tri >= 0); t = tri[yy, xx]; bc_ = bc[yy, xx].astype(float); f = F[ix][t]; mix = lambda a: np.einsum('ij,ij...->i...', bc_, a[f]); p, nn = mix(P), unit(mix(N)); col = mix(base); Dp = mix(D); tg = tag[ix][t]; edge_ = rim[ix][t]; mine = np.isin(tg, ['head', 'arm', 'leg']) | edge_; cloth = tg == 'trunks'; H = np.zeros((h, w)); C = np.zeros((h, w, 3)); NM = np.zeros((h, w, 2))
    S_, k = samples(r, SC, HP, wide, windows=windows); G = Grain(S_); amp = np.where(np.abs(p[:, 1] - 1.2) < .45, strong, .9); amp = np.where(m['W'][:, [i for i, b_ in enumerate(BN) if b_.startswith(('upperarm', 'forearm', 'thigh', 'shin'))]].sum(1) > .5, .95, strong); amp = mix(amp if hands is None else hands.grain(amp)) * soft['grain']; det = np.zeros_like(p)
    for a in range(0, len(p) if soft['grain'] else 0, 400000): det[a:a + 400000] = G.at(p[a:a + 400000], nn[a:a + 400000], .92)
    rn = np.random.default_rng(8); pore = np.zeros((h, w)); z = gaussian_filter(rn.normal(size=(h, w)), .9); pore = z / z.std(); z = gaussian_filter(rn.normal(size=(h, w)), 2.4); pore = (.6 * pore + .4 * z / z.std())[yy, xx]
    syn = col * np.exp(det * amp[:, None]) * np.exp(pore[:, None] * soft['pores'] * [.008, .013, .014]); lum = det.mean(1) * amp
    if shade is not None: s_, d_ = shade(p); syn *= np.exp(np.where(cloth[:, None], 0, s_)); d_ = np.where(cloth, 0, d_); H[yy, xx] += d_
    # (a few faint freckles and moles; the chest)
    for i in range(soft['moles']):
        s = rn.integers(len(p)); 
        if cloth[s] or mine[s]: continue
        size = rn.uniform(.0007, .0017); d = np.linalg.norm(p - p[s], axis=1); a = np.exp(-(d / size) ** 4) * rn.uniform(.18, .5); syn *= np.exp(-a[:, None] * [.55, .95, 1.05])
    for q_ in (1, -1):
        a = (p - V3(q_ * CHEST[0], CHEST[1], 0)) / [CHEST[2], CHEST[3], 1]; d = np.hypot(a[:, 0], a[:, 1]) + .05 * noise(p, .010, 21); a = np.where(p[:, 2] > .05, 1 - smooth((d - .45) / .85), 0); syn *= np.exp(-a[:, None] * [.17, .36, .34] * (1 + .10 * pore[:, None])); H[yy, xx] += .0005 * a; e = np.where(p[:, 2] > .05, np.exp(-(d / .27) ** 4), 0); syn *= np.exp(-e[:, None] * [.06, .10, .10]); H[yy, xx] += .0011 * e
    # his own picture where it's his own skin, run into the new over a hand's width with a broken edge, and the lines at its seams filled
    own = np.where(mine)[0]; ou = np.einsum('ij,ijk->ik', bc_[own], m['uv'][ix][t[own]]); oc = np.einsum('ij,ijk->ik', bc_[own], m['col'][ix][t[own]]); hd = tg[own] == 'head'; real = np.where((hd | bare)[:, None], sample(HN['raw'], ou), sample(HP, ou)) * oc; pl = np.abs(ou - pic.white).max(1) < 1e-4; real[pl] = oc[pl]; ed = HN['edge']; e = ed[np.clip((ou[:, 1] * ed.shape[0]).astype(int), 0, ed.shape[0] - 1), np.clip((ou[:, 0] * ed.shape[1]).astype(int), 0, ed.shape[1] - 1)]
    wide = np.where(tg[own] == 'head', .030, near); k_ = smooth((Dp[own] / wide + .30 * noise(p[own], .022, 31) + .18 * noise(p[own], .009, 32)) / 1.) * np.where(tg[own] == 'head', 1., smooth((e - 2) / own_seam)); k_ = np.where(legs & (tg[own] == 'leg'), 0, k_); k_ = np.where(edge_[own], smooth((1.5 - real[:, 0] / np.maximum(real[:, 2], .01)) / .25) * (1. if bare else smooth((real.mean(1) - .10) / .12)), k_); syn[own] = np.exp(np.log(np.maximum(syn[own], .004)) * (1 - k_)[:, None] + np.log(np.maximum(real, .004)) * k_[:, None])
    if hands is not None: syn, up_ = hands.draw(syn, t, bc_, F[ix], base, col); H[yy, xx] += up_
    knit = .5 * np.sin(p[:, 0] * 2 * np.pi / .0016 + 2.5 * nn[:, 0]) * np.sin(p[:, 1] * 2 * np.pi / .0016); dk = DARK if wear is None else np.where((p[:, 1] > wear['waist'])[:, None], wear['vest'], wear['shorts']) * (1 - .45 * np.exp(-((wear['waist'] - .0025 - p[:, 1]) / .002) ** 2))[:, None]; syn[cloth] = (dk * np.exp((.035 * noise(p, .05, 41) + .09 * pore + .05 * knit)[:, None] - fold[f].mean(1) * .25))[cloth]
    C[yy, xx] = syn; H[yy, xx] += np.where(cloth, .00006 * knit + .00004 * pore, .0011 * lum + .000022 * soft['pores'] * pore); out_ = tri < 0; j = distance_transform_edt(out_, return_distances=False, return_indices=True); C = C[j[0], j[1]]; H = H[j[0], j[1]]; H = gaussian_filter(H, .6); PM = np.full((h, w), ppm); PM[yy, xx] *= np.array([(scale or {}).get(k, 1.) for k in range(part.max() + 1)])[part[t]]; gx, gy = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) * PM / 2, (np.roll(H, -1, 0) - np.roll(H, 1, 0)) * PM / 2; seam = distance_transform_edt(~out_); NM = np.stack([-gx, gy], 2) * np.clip((seam - 1) / 2, 0, 1)[..., None]
    # (his own relief, turned to how the pieces lie now)
    ou_ = m['uv'][ix] * [HN['pic'].shape[1], HN['pic'].shape[0]]; a1, a2 = ou_[:, 1] - ou_[:, 0], ou_[:, 2] - ou_[:, 0]; b1, b2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; de = a1[:, 0] * a2[:, 1] - a1[:, 1] * a2[:, 0]; de = np.where(np.abs(de) < 1e-9, 1, de); J = np.stack([np.stack([(b1[:, i] * a2[:, 1] - b2[:, i] * a1[:, 1]) / de, (b2[:, i] * a1[:, 0] - b1[:, i] * a2[:, 0]) / de], 1) for i in (0, 1)], 1); an = np.arctan2(J[:, 1, 0] - J[:, 0, 1], J[:, 0, 0] + J[:, 1, 1])[t[own]]
    v = sample(HN['pic'], ou) / 127.5 - 1; vz = np.maximum(v[:, 2], .3); x, y = v[:, 0] / vz, -v[:, 1] / vz; x, y = np.cos(an) * x - np.sin(an) * y, np.sin(an) * x + np.cos(an) * y; o2 = NM[yy[own], xx[own]]; NM[yy[own], xx[own]] = o2 * (1 - k_)[:, None] + np.stack([x, -y], 1) * k_[:, None]
    n3 = np.dstack([NM, np.ones((h, w))]); n3 /= np.linalg.norm(n3, axis=2, keepdims=True); n3 = n3[j[0], j[1]]
    save = lambda top, a, name: Image.fromarray(np.concatenate([np.asarray(top.convert('RGB').resize((w, 4096 - h))), a])).save(name, compress_level=1)
    top_ = pic.im
    if tint is not None:      # (his face and neck in the picture above: only where they lie, his clothes' own part of it left as it is)
        A = np.asarray(pic.im.convert('RGB').resize((w, 4096 - h))).copy(); left = np.setdiff1d(np.where(tag == 'head')[0], ix); k = distance_transform_edt(~mask(m['uv'][left], w, 4096 - h)) < 3; A[k] = np.clip(SRGB(tint(LIN(A[k] / 255.))) * 255 + .5, 0, 255).astype(np.uint8); top_ = Image.fromarray(A); C = tint(C.reshape(-1, 3)).reshape(C.shape)
    save(top_, np.clip(SRGB(np.clip(C, 0, 1)) * 255 + rn.uniform(-.5, .5, (h, w, 1)) + .5, 0, 255).astype(np.uint8), out + '.png'); save(pic.nm, np.clip(n3 * 127.5 + 128, 0, 255).astype(np.uint8), out + '_n.png')
    top = (4096 - h) / 4096; U = m['uv'].copy(); U[..., 1] *= top; U[ix] = uv / [w, 4096] + [0, top]; col = m['col'].copy()
    if tint is not None: k = np.abs(m['uv'] - pic.white).max((1, 2)) < 1e-4; k &= tag == 'head'; col[k] = tint(col[k].reshape(-1, 3)).reshape(-1, 3, 3)
    col[ix] = 1; return dict(m, uv=U, col=col), dict(ppm=ppm, pieces=n, detail=k, real=real, ownc=syn[own])
def src_tone(b, D, lab, F, tag):
    """his one tone: the middle of his own arms and legs a little way from the joins"""
    k = np.zeros(len(b), bool); k[np.unique(F[np.isin(tag, ['arm', 'leg'])])] = 1; return np.median(b[k & lab & (D > .01) & (D < .12)], 0)
def ready(X, src, SCAN):
    """body.sources() with his picture healed, for paint()"""
    from PIL import Image
    from body import scan
    s = skin.load_skin(X + '/skin.json'); uv = s['uv'][s['F']]; pi, nm = Image.open(X + '/orig_1.jpg').convert('RGB'), Image.open(X + '/orig_0.jpg').convert('RGB'); a, b = healed(pi, uv, 3.), healed(nm, uv, 3.); k = mask(uv, *pi.size); e = distance_transform_edt(np.pad(k, 1))[1:-1, 1:-1].astype(np.float32); return (*src, SCAN, LIN(a / 255.).astype(np.float32), dict(pic=b.astype(np.float32), edge=e, raw=LIN(np.array(pi) / 255.).astype(np.float32)))
