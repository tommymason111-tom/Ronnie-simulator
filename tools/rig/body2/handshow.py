# THE HAND PICTURES: the same six angles of somebody's hand as it hangs, beside the ordinary hand in the same pose, light and scale; and them standing. On white, for a phone.
import sys, os, pickle, numpy as np, bpy, skin, draw, pic as PC, handpose as H, handfit as FT, hands as HD
from geo import *
from PIL import Image, ImageDraw
LIGHT = dict(sky=.30, key=(2.6, -.9, 1.0, 9), fill=(.45, 1.1, .3, 50))
# (which way the camera looks from, as the person stands, for a left hand: right along the hand's own frame there; up is up)
ANGLES = (('front', 'FRONT', 0), ('outside', 'OUTSIDE', 90), ('behind', 'BEHIND', 180), ('inside', 'PALM SIDE', 270), ('thumb', 'THUMB SIDE', 325), ('below', 'FROM BELOW', None))
def view(name, ang, q):
    """(right, up, towards the camera) in the world, for the left hand (q 1) or the right (-1)"""
    if name == 'below': d = unit(V3(q * .35, -1, .55)); up = unit(V3(0, 0, 1) - V3(0, 0, 1) @ d * d)
    elif name == 'thumb': a = np.radians(-28); d = unit(V3(q * np.sin(a), .12, np.cos(a))); up = unit(Y - (Y @ d) * d)
    else: a = np.radians(ang); d = V3(q * np.sin(a), 0, np.cos(a)); up = Y
    return np.cross(up, d), up, d
Y = V3(0, 1, 0)
def only_hand(m, Q, wrist, tip, long=.062):
    """the hand and a bit of wrist, cut straight across, off whatever's near it"""
    d = unit(tip - wrist); near = (np.linalg.norm(Q - wrist, axis=1) < .27) & (((Q - wrist) @ d) > -long); f = near[m['F']].all(1); g = take(dict(m, P=Q), f); g = keep_side(g, (g['P'] - wrist) @ d + long - .006); l = skin.pieces(len(g['P']), g['F'])[g['F'][:, 0]]; near_ = np.array([np.linalg.norm(g['P'][g['F'][l == k]].mean((0, 1)) - (wrist + d * .06)) if (l == k).sum() > 300 else 9 for k in range(l.max() + 1)]); return take(g, l == near_.argmin())
def shiny(mt):
    n = bpy.data.materials.get('nails')
    if n is None: n = mt.copy(); n.name = 'nails'; b = n.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .32; b.inputs['Specular IOR Level'].default_value = .45
    return n
def shoot(items, X, size=700, wide=.245, samples=28, path='/h.png', thigh=None):
    """items: [(mesh, right-up-to frame, middle)] in one row, each in its own square"""
    draw.scene(samples); clay, mt = PC.mats(X, .30); ppm = size / wide
    for i, (m, (r, u, d), c, big) in enumerate(items):
        R = np.stack([r, u, d], 0); P = (m['P'] - c) @ R.T * big + [(i + .5) * wide, 0, 0]; N = facing(m, m['P']) @ R.T; o = PC.put(m, P, mt, 0, 0, 0, N=N); o.data.materials.append(shiny(mt)); o.data.polygons.foreach_set('material_index', np.where(m['tag'] == 'nail', 2, 0).astype(np.int32))
    draw.camera('front', 0, wide * len(items), -wide / 2, wide / 2, ppm, X + path, **LIGHT); return Image.open(X + path).convert('RGB')
def six(m, Q, wrist, tip, q, X, size=700, wide=.245, samples=28):
    long = only_hand(m, Q, wrist, tip, .10); short = only_hand(m, Q, wrist, tip); it = []
    for n, w, a in ANGLES:
        f = view(n, a, q); h = short if n == 'below' else long; p = (h['P'] - wrist) @ np.stack(f, 1); hand = ((h['P'] - wrist) @ unit(tip - wrist)) > -.03; lo, hi = p[hand].min(0), p[hand].max(0); c = wrist + np.stack(f, 1) @ ((lo + hi) / 2); big = dict(thumb=.98, below=1.2).get(n, 1.); it.append((h, f, c, big))
    return shoot(it, X, size, wide, samples)

def ordinary(T, B, W, K_, A, frame, wrist, q, size, tone, pic, BN=None):
    """the ordinary hand (MakeHuman's, CC0, its own proportions, the size given) in the same place and pose, in a plain skin colour"""
    J = {d: p * size for d, p in T['J'].items()}; P = (T['P'] + skin.normals(T['P'], T['F']) * K_['up'][:, None] * .001) * size; S = H.solve(J, A, H.wristed(A['wrist'])); X = H.bend(P, T['F'], W, B, J, S); e = V3(q, 1, 1); X = (X @ frame.T + wrist * e) * e; F = T['F'] if q > 0 else T['F'][:, ::-1]; m = mesh(X, F, tag='hand'); m['tag'][K_['nail'][F].min(1) > .5] = 'nail'; c = HD.painted_skin(np.ones((len(X), 1)) * tone, K_); m['col'] = c[F] / MEAN; tiled(m, X, np.ones(len(F), bool), pic, 0); return m, (frame @ S['middle_tip'] + wrist * e) * e
def labelled(title, rows, path, words=ANGLES, size=700, sub=None):
    """rows of six squares (three across) with the angle's name under each; rows: [(picture six wide, its name)]"""
    sys.path.insert(0, os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../../studio')); import sheet; n = 3; W = n * size; f, g, h = sheet.F(118), sheet.F(66), sheet.F(96); tall = 210 + sum(130 + 2 * (size + 92) + 50 for _ in rows); o = Image.new('RGB', (W, tall), 'white'); d = ImageDraw.Draw(o); sheet.text(d, W // 2, 40, title, f); y = 205
    for im, name in rows:
        d.rectangle((0, y, W, y + 124), fill=(236, 239, 244)); sheet.text(d, W // 2, y + 8, name, h, sheet.INK); y += 134
        for r in range(2):
            o.paste(im.crop((r * n * size, 0, (r + 1) * n * size, size)), (0, y))
            for i in range(n): sheet.text(d, int((i + .5) * size), y + size + 4, words[r * n + i][1], g, sheet.INK)
            y += size + 92
        y += 46
    o.crop((0, 0, W, y)).save(path, quality=90); return path
