#!/usr/bin/env python3
# LEWIS'S DOGS (js/dogs.js): makes assets/dogs/black.glb and assets/dogs/curly.glb from nothing but this file.
#
#   python3 tools/dogs/build.py [black|curly] [--fast] [--out dir]
#   needs numpy, scipy, pillow, scikit-image (marching cubes) and Blender's bpy (thinning the triangles, unwrapping)
#
# Each dog is a list of soft shapes (round cones and ellipsoids) on named bones (DOGS below), run together into one skin
# (a distance field, smooth unions). Its coat is thousands of locks of fur laid on that skin along the way the fur grows:
# each lock has a height, a bend, its own strands and its own shade. The big locks shape the mesh (so the outline is
# shaggy where the dog is); all of them are drawn into one colour picture (roughness in its alpha) and one surface-detail
# picture. Every point is weighted to the bones by the shapes it came from. Frame: metres, y up, +z ahead, +x his left.
import sys, os, json, struct, io, math, time
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from scipy.spatial import cKDTree
from PIL import Image

ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
FAST = '--fast' in sys.argv
OUT = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else os.path.join(os.path.dirname(__file__), '../../assets/dogs')
if '--out' in sys.argv: ARGS = [a for a in ARGS if a != OUT]
V = lambda *a: np.array(a, dtype=np.float64)
rgb = lambda h: np.array([(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255])

# ------------------------------------------------------------------------------------------------ the dogs
# bones: name: (parent, joint). shapes: (bone, kind, ..., blend). cone: a, b, ra, rb. ell: centre, radii, [turn x,y,z]
def mirror(name): return name.replace('L', 'R')
def both(bones, shapes):
    B = dict(); S = []
    for n, (p, j) in bones.items():
        B[n] = (p, V(*j))
        if n.endswith('L'): B[mirror(n)] = (mirror(p) if p.endswith('L') else p, V(-j[0], j[1], j[2]))
    for s in shapes:
        S.append(s)
        if s['bone'].endswith('L') or s.get('mir'):
            t = dict(s); t['bone'] = mirror(s['bone']) if s['bone'].endswith('L') else s['bone']
            for k in ('a', 'b', 'c'):
                if k in t: t[k] = (-t[k][0], t[k][1], t[k][2])
            if 'rot' in t: t['rot'] = (t['rot'][0], -t['rot'][1], -t['rot'][2])
            if 'flow' in t: t['flow'] = (-t['flow'][0], t['flow'][1], t['flow'][2])
            S.append(t)
    return B, S
def toes(bone, x, y, z, r): return [ell(bone, (x + (i - 1.5) * r * 1.22, y - 0.0015, z + (0.0035 if i in (1, 2) else -0.001)), (r * 0.86, r * 1.05, r * 1.35), 0.0022, grp=bone[0] + 'l') for i in range(4)]
def cone(bone, a, b, ra, rb, k=0.02, **o): return dict(bone=bone, kind='cone', a=a, b=b, ra=ra, rb=rb, k=k, **o)
def ell(bone, c, r, k=0.02, rot=(0, 0, 0), **o): return dict(bone=bone, kind='ell', c=c, r=r, rot=rot, k=k, **o)

def black():
    bones = {
        'hips': (None, (0, 0.225, -0.15)), 'spine': ('hips', (0, 0.235, -0.03)), 'chest': ('spine', (0, 0.235, 0.09)),
        'neck': ('chest', (0, 0.265, 0.185)), 'head': ('neck', (0, 0.355, 0.262)), 'jaw': ('head', (0, 0.352, 0.312)),
        'ear1L': ('head', (0.034, 0.424, 0.266)), 'ear2L': ('ear1L', (0.066, 0.427, 0.270)),
        'tail1': ('hips', (0, 0.270, -0.235)), 'tail2': ('tail1', (0, 0.318, -0.305)), 'tail3': ('tail2', (0, 0.385, -0.345)),
        'fuL': ('chest', (0.056, 0.205, 0.150)), 'flL': ('fuL', (0.062, 0.128, 0.122)), 'fpL': ('flL', (0.060, 0.046, 0.140)),
        'huL': ('hips', (0.052, 0.215, -0.165)), 'hlL': ('huL', (0.066, 0.132, -0.125)), 'hmL': ('hlL', (0.060, 0.076, -0.208)), 'hpL': ('hmL', (0.060, 0.026, -0.196)),
    }
    s = [
        # body: long, level, well covered
        ell('chest', (0, 0.212, 0.135), (0.079, 0.093, 0.105), 0.05), ell('chest', (0, 0.196, 0.195), (0.054, 0.066, 0.055), 0.04),
        ell('spine', (0, 0.216, 0.02), (0.076, 0.083, 0.13), 0.05), ell('spine', (0, 0.229, -0.08), (0.070, 0.071, 0.11), 0.05),
        ell('hips', (0, 0.224, -0.165), (0.074, 0.080, 0.085), 0.05), cone('spine', (0, 0.262, 0.12), (0, 0.262, -0.18), 0.045, 0.042, 0.05),
        # neck and its ruff
        cone('neck', (0, 0.245, 0.170), (0, 0.352, 0.258), 0.066, 0.052, 0.045), ell('neck', (0, 0.262, 0.222), (0.045, 0.062, 0.034), 0.035, rot=(-0.55, 0, 0)),
        # head: a broad flat skull, a stop, a middling muzzle, cheeks
        ell('head', (0, 0.392, 0.280), (0.0555, 0.044, 0.056), 0.03), ell('head', (0, 0.374, 0.260), (0.051, 0.048, 0.046), 0.03),
        ell('head', (0.026, 0.368, 0.302), (0.028, 0.028, 0.038), 0.02, mir=1), ell('head', (0.021, 0.4085, 0.315), (0.020, 0.012, 0.017), 0.014, mir=1),
        cone('head', (0, 0.382, 0.318), (0, 0.3695, 0.398), 0.034, 0.0235, 0.022), ell('head', (0.012, 0.3625, 0.388), (0.0165, 0.0165, 0.030), 0.012, mir=1),
        cone('jaw', (0, 0.343, 0.322), (0, 0.327, 0.385), 0.022, 0.0145, 0.004, grp='jaw'), ell('jaw', (0, 0.3245, 0.384), (0.0155, 0.0105, 0.017), 0.008, grp='jaw'),
        # ears: up and out from the corner of the skull, folded over, the flap hanging forward
        ell('ear1L', (0.0500, 0.4285, 0.268), (0.0230, 0.0095, 0.029), 0.016, rot=(0.12, 0.1, -0.10), grp='ear'),
        ell('ear2L', (0.0715, 0.3935, 0.279), (0.0072, 0.0440, 0.0345), 0.016, rot=(-0.28, 0.10, 0.17), grp='ear'), ell('ear2L', (0.0755, 0.3690, 0.287), (0.0070, 0.0310, 0.0255), 0.016, rot=(-0.28, 0.10, 0.12), grp='ear'),
        # tail: a plume, carried up
        cone('tail1', (0, 0.262, -0.215), (0, 0.316, -0.302), 0.021, 0.021, 0.03, grp='tail'), cone('tail2', (0, 0.316, -0.302), (0, 0.385, -0.345), 0.022, 0.026, 0.02, grp='tail'),
        ell('tail2', (0, 0.346, -0.352), (0.013, 0.045, 0.026), 0.02, rot=(-0.45, 0, 0), grp='tail'), ell('tail3', (0, 0.405, -0.366), (0.013, 0.050, 0.024), 0.02, rot=(-0.1, 0, 0), grp='tail'), cone('tail3', (0, 0.40, -0.35), (0, 0.468, -0.352), 0.022, 0.008, 0.02, grp='tail'),
        # front legs: short and straight, feathered behind
        ell('fuL', (0.054, 0.190, 0.142), (0.031, 0.056, 0.044), 0.03, grp='fl'), cone('fuL', (0.058, 0.180, 0.142), (0.062, 0.128, 0.124), 0.034, 0.0265, 0.02, grp='fl'),
        cone('flL', (0.062, 0.128, 0.126), (0.060, 0.046, 0.140), 0.0245, 0.0175, 0.012, grp='fl'), ell('flL', (0.062, 0.098, 0.112), (0.010, 0.036, 0.018), 0.012, grp='fl'),
        cone('fpL', (0.060, 0.046, 0.140), (0.060, 0.020, 0.150), 0.0175, 0.0185, 0.008, grp='fl'), ell('fpL', (0.060, 0.0165, 0.163), (0.0215, 0.0165, 0.0275), 0.008, grp='fl'),
        # back legs: a full thigh, a low hock, breeches
        ell('huL', (0.050, 0.200, -0.165), (0.036, 0.066, 0.060), 0.03, grp='hl'), cone('huL', (0.054, 0.190, -0.155), (0.066, 0.132, -0.130), 0.044, 0.030, 0.02, grp='hl'),
        ell('huL', (0.052, 0.160, -0.205), (0.017, 0.045, 0.028), 0.02, grp='hl'), cone('hlL', (0.066, 0.132, -0.130), (0.060, 0.076, -0.202), 0.030, 0.0185, 0.012, grp='hl'),
        cone('hmL', (0.060, 0.076, -0.204), (0.060, 0.026, -0.196), 0.0175, 0.0165, 0.008, grp='hl'), ell('hpL', (0.060, 0.0165, -0.180), (0.0205, 0.0165, 0.0285), 0.008, grp='hl'),
    ]
    s += toes('fpL', 0.060, 0.0125, 0.181, 0.0092) + toes('hpL', 0.060, 0.0125, -0.161, 0.0090)
    eyes = dict(at=(0.0290, 0.3925, 0.3245), r=0.0118, look=(0.52, 0.08, 0.85), iris=0x7a4216, lid=0x17141a, lift=0.34, rim=0x0d0b0c)
    nose = dict(at=(0, 0.3745, 0.4215), r=(0.0145, 0.0110, 0.0105))
    return dict(name='black', bones=bones, shapes=s, eyes=eyes, nose=nose, h=0.0024, tufts=460, tris=7600, tris1=1800, tex=1024,
        mouth=dict(z0=0.330, y0=0.3500, z1=0.415, y1=0.3425, open=0.0035, w=0.05), tongue=dict(a=(0, 0.3405, 0.345), b=(0, 0.3385, 0.405), r=0.0105))

def curly():
    bones = {
        'hips': (None, (0, 0.395, -0.135)), 'spine': ('hips', (0, 0.400, -0.03)), 'chest': ('spine', (0, 0.390, 0.07)),
        'neck': ('chest', (0, 0.430, 0.140)), 'head': ('neck', (0, 0.560, 0.205)), 'jaw': ('head', (0, 0.558, 0.255)),
        'ear1L': ('head', (0.050, 0.632, 0.205)), 'ear2L': ('ear1L', (0.077, 0.578, 0.207)),
        'tail1': ('hips', (0, 0.432, -0.195)), 'tail2': ('tail1', (0, 0.500, -0.248)), 'tail3': ('tail2', (0, 0.572, -0.262)),
        'fuL': ('chest', (0.046, 0.365, 0.112)), 'flL': ('fuL', (0.050, 0.258, 0.082)), 'fpL': ('flL', (0.049, 0.078, 0.098)),
        'huL': ('hips', (0.046, 0.385, -0.140)), 'hlL': ('huL', (0.058, 0.262, -0.085)), 'hmL': ('hlL', (0.052, 0.138, -0.192)), 'hpL': ('hmL', (0.052, 0.034, -0.168)),
    }
    s = [
        # body: lean, a deep narrow chest, the waist tucked right up
        ell('chest', (0, 0.372, 0.085), (0.057, 0.080, 0.082), 0.045), ell('chest', (0, 0.372, 0.130), (0.043, 0.060, 0.045), 0.035),
        ell('spine', (0, 0.398, 0.0), (0.050, 0.056, 0.090), 0.045), ell('spine', (0, 0.408, -0.075), (0.043, 0.042, 0.080), 0.04),
        ell('hips', (0, 0.398, -0.140), (0.052, 0.054, 0.062), 0.04), cone('spine', (0, 0.425, 0.09), (0, 0.422, -0.14), 0.032, 0.032, 0.04),
        # a long neck held up
        cone('neck', (0, 0.405, 0.125), (0, 0.560, 0.205), 0.050, 0.0385, 0.04),
        # head: small and round, a mop on top, a short square bearded muzzle
        ell('head', (0, 0.612, 0.214), (0.0535, 0.050, 0.054), 0.025), ell('head', (0, 0.640, 0.214), (0.043, 0.036, 0.045), 0.025), ell('head', (0.026, 0.590, 0.228), (0.028, 0.030, 0.034), 0.02, mir=1),
        ell('head', (0.021, 0.6335, 0.250), (0.022, 0.014, 0.016), 0.014, mir=1),
        cone('head', (0, 0.594, 0.250), (0, 0.586, 0.304), 0.0325, 0.0250, 0.018), ell('head', (0.0115, 0.578, 0.300), (0.0185, 0.0190, 0.024), 0.012, mir=1),
        cone('jaw', (0, 0.560, 0.258), (0, 0.553, 0.300), 0.0235, 0.0175, 0.004, grp='jaw'), ell('jaw', (0, 0.546, 0.296), (0.0205, 0.0145, 0.0185), 0.01, grp='jaw'),
        # ears: long, set level with the eyes, hanging past the jaw
        ell('ear1L', (0.0665, 0.606, 0.204), (0.0125, 0.040, 0.031), 0.014, rot=(0, 0, 0.42), grp='ear'),
        ell('ear2L', (0.0835, 0.546, 0.208), (0.0120, 0.055, 0.0385), 0.02, rot=(-0.05, 0, 0.13), grp='ear'),
        # tail: up, curling forward at the tip
        cone('tail1', (0, 0.425, -0.180), (0, 0.500, -0.246), 0.018, 0.0175, 0.025, grp='tail'), cone('tail2', (0, 0.500, -0.246), (0, 0.572, -0.260), 0.0205, 0.0265, 0.02, grp='tail'), cone('tail3', (0, 0.572, -0.260), (0, 0.628, -0.236), 0.0265, 0.0170, 0.02, grp='tail'),
        # long slim legs
        ell('fuL', (0.044, 0.345, 0.104), (0.023, 0.062, 0.036), 0.03, grp='fl'), cone('fuL', (0.046, 0.335, 0.104), (0.050, 0.258, 0.086), 0.0275, 0.0205, 0.02, grp='fl'),
        cone('flL', (0.050, 0.258, 0.086), (0.049, 0.078, 0.098), 0.0190, 0.0165, 0.012, grp='fl'), cone('fpL', (0.049, 0.078, 0.098), (0.049, 0.026, 0.106), 0.0170, 0.0185, 0.008, grp='fl'), ell('fpL', (0.049, 0.0195, 0.120), (0.0215, 0.0185, 0.0285), 0.01, grp='fl'),
        ell('huL', (0.043, 0.365, -0.142), (0.027, 0.066, 0.046), 0.03, grp='hl'), cone('huL', (0.046, 0.350, -0.130), (0.058, 0.262, -0.090), 0.0375, 0.0235, 0.02, grp='hl'),
        cone('hlL', (0.058, 0.262, -0.090), (0.052, 0.138, -0.188), 0.0235, 0.0155, 0.012, grp='hl'), cone('hmL', (0.052, 0.138, -0.190), (0.052, 0.034, -0.168), 0.0155, 0.0165, 0.008, grp='hl'), ell('hpL', (0.052, 0.0195, -0.152), (0.0210, 0.0185, 0.0285), 0.01, grp='hl'),
    ]
    s += toes('fpL', 0.049, 0.0140, 0.139, 0.0094) + toes('hpL', 0.052, 0.0140, -0.133, 0.0092)
    eyes = dict(at=(0.0255, 0.6150, 0.2585), r=0.0130, look=(0.34, 0.06, 0.94), iris=0x351a0a, rim=0x2a160c, lid=0x9a6334, lift=0.66)
    nose = dict(at=(0, 0.5985, 0.3285), r=(0.0165, 0.0125, 0.0110))
    # (drawn with his head high, then the whole head let down and forward on a shorter neck)
    HS = V(0, -0.036, 0.014); mv = lambda p: tuple(V(*p) + HS)
    for n in bones:
        if n[:3] in ('hea', 'jaw', 'ear'): bones[n] = (bones[n][0], mv(bones[n][1]))
    for q in s:
        if q['bone'][:3] in ('hea', 'jaw', 'ear'):
            for k in ('a', 'b', 'c'):
                if k in q: q[k] = mv(q[k])
        elif q['bone'] == 'neck': q['b'] = mv(q['b'])
    eyes['at'] = mv(eyes['at']); nose['at'] = mv(nose['at'])
    return dict(name='curly', bones=bones, shapes=s, eyes=eyes, nose=nose, hs=HS, h=0.0026, tufts=440, tris=8400, tris1=2000, tex=1024,
        mouth=dict(z0=0.274 + HS[2], y0=0.5655 + HS[1], z1=0.325 + HS[2], y1=0.5615 + HS[1], open=0.0024, w=0.05), tongue=dict(a=mv((0, 0.558, 0.272)), b=mv((0, 0.5570, 0.305)), r=0.0100),
        collar=dict(c=(0, 0.474, 0.1740), n=(0, 0.86, 0.51), r=0.0555, h=0.0205))

# ------------------------------------------------------------------------------------------------ the shapes, as distances
def rotm(r):
    x, y, z = r; cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    return np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
def sd(s, P):
    if s['kind'] == 'cone':
        a, b = V(*s['a']), V(*s['b']); ab = b - a; h = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
        return np.sqrt((((P - a) - h[..., None] * ab) ** 2).sum(-1)) - (s['ra'] + (s['rb'] - s['ra']) * h)
    q = (P - V(*s['c'])) @ rotm(s['rot']); r = V(*s['r']); k0 = np.sqrt(((q / r) ** 2).sum(-1)); k1 = np.sqrt(((q / (r * r)) ** 2).sum(-1))
    return np.where(k0 < 1e-6, -r.min(), k0 * (k0 - 1.0) / np.maximum(k1, 1e-6))
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * h * k / 6
def smax(a, b, k): return -smin(-a, -b, k)
JOIN = dict(jaw=0.010, ear=0.007, tail=0.022, fl=0.020, hl=0.022)      # (how softly a limb runs into the body)
def field(D, P):
    core = None; G = {}
    for s in D['S']:
        d = sd(s, P); g = s.get('grp')
        if not g: core = d if core is None else smin(core, d, s['k'] * 1.6)
        else:
            key = g + ('L' if s['bone'].endswith('L') else 'R' if s['bone'].endswith('R') else ''); G[key] = d if key not in G else smin(G[key], d, s['k'] * 1.6)
    # the mouth: a slot between the lips, wider at the front, the jaw below it
    m = D['mouth']; z = P[..., 2]; u = np.clip((z - m['z0']) / (m['z1'] - m['z0']), 0, 1.4); ym = m['y0'] + (m['y1'] - m['y0']) * u
    slot = np.maximum(np.abs(P[..., 1] - ym) - m['open'] * (0.25 + 0.75 * u), m['z0'] - z)
    jaw = G.pop('jaw'); body = smin(core, jaw, JOIN['jaw']); body = smax(body, -slot, 0.004)
    for e in (D['eyes'],):
        for sx in (1, -1):      # the eye sockets, and a lid round each
            c = V(e['at'][0] * sx, e['at'][1], e['at'][2]); de = np.sqrt(((P - c) ** 2).sum(-1)); lk = V(e['look'][0] * sx, e['look'][1], e['look'][2]); lk /= np.linalg.norm(lk)
            q = P - c; f = q @ lk; up = q[..., 1]; side = np.sqrt(np.maximum((q ** 2).sum(-1) - f * f, 0))
            lid = np.maximum(de - e['r'] * 1.20, np.minimum(e['r'] * 0.50 - np.sqrt(side ** 2 * 0.72 + (up - 0.0006) ** 2 * 1.55), 9)); body = smin(body, lid, 0.005); body = smax(body, -(de - e['r'] * 0.96), 0.0012)
    for k, d in G.items(): body = smin(body, d, JOIN[k[:-1] if k[-1] in 'LR' else k])
    return body
def seat_eyes(D):
    # (each eyeball sunk into the face where it's meant to be: this much of it showing)
    e = D['eyes']; lk = norm(V(*e['look'])); c = V(*e['at']); core = [s for s in D['S'] if s['bone'] == 'head']; t = np.linspace(-0.03, 0.05, 801); P = c + t[:, None] * lk; d = None
    for s in core: q = sd(s, P); d = q if d is None else smin(d, q, s['k'] * 1.6)
    k = np.nonzero(d < 0)[0][-1]; e['at'] = tuple(P[k] - lk * e['r'] * 0.50)
def weights(D, P, names):
    W = np.zeros((len(P), len(names)), np.float64); best = np.full((len(P), len(names)), 9.0)
    for s in D['S']: i = names.index(s['bone']); best[:, i] = np.minimum(best[:, i], sd(s, P))
    m = D['mouth']; u = np.clip((P[:, 2] - m['z0']) / (m['z1'] - m['z0']), 0, 1.4); ym = m['y0'] + (m['y1'] - m['y0']) * u; J, H = names.index('jaw'), names.index('head'); inm = P[:, 2] > m['z0'] - 0.004
    best[inm & (P[:, 1] > ym), J] = 9; low = inm & (P[:, 1] <= ym) & (best[:, J] < 0.02); best[low, H] = 9; best[low, names.index('neck')] = 9
    # a limb only bends its own side, and nothing on the head is moved by a leg
    for i, n in enumerate(names):
        if n[-1] in 'LR' and n not in (): best[(P[:, 0] if n[-1] == 'L' else -P[:, 0]) < -0.004, i] = 9
    dm = best.min(1, keepdims=True); sg = np.full(len(names), 0.0125)
    for i, n in enumerate(names):
        if n[:2] in ('fl', 'fp', 'hm', 'hp', 'hl'): sg[i] = 0.0055
        if n[:3] in ('ear', 'jaw'): sg[i] = 0.0045
    W = np.exp(-(best - dm) / sg); W[best > 5] = 0; return W / W.sum(1, keepdims=True)

class Grid:
    def __init__(s, D, h):
        lo = np.full(3, 9.0); hi = -lo
        for q in D['S']:
            if q['kind'] == 'cone': pts = [(V(*q['a']), q['ra']), (V(*q['b']), q['rb'])]
            else: pts = [(V(*q['c']), max(q['r']))]
            for c, r in pts: lo = np.minimum(lo, c - r); hi = np.maximum(hi, c + r)
        s.h = h; s.lo = lo - 0.022; n = np.ceil((hi + 0.022 - s.lo) / h).astype(int) + 1; s.n = n
        s.f = np.empty(tuple(n), np.float32); ax = [s.lo[i] + np.arange(n[i]) * h for i in range(3)]; Y, Z = np.meshgrid(ax[1], ax[2], indexing='ij')
        for i0 in range(0, n[0], 8):
            xs = ax[0][i0:i0 + 8]; P = np.stack([np.broadcast_to(xs[:, None, None], (len(xs),) + Y.shape), np.broadcast_to(Y, (len(xs),) + Y.shape), np.broadcast_to(Z, (len(xs),) + Y.shape)], -1); s.f[i0:i0 + 8] = field(D, P)
        s.f = gaussian_filter(s.f, 0.7)
    def at(s, P): return map_coordinates(s.f, ((P - s.lo) / s.h).T, order=1, mode='nearest')
    def grad(s, P, e=None):
        e = e or s.h; g = np.stack([s.at(P + V(e, 0, 0)) - s.at(P - V(e, 0, 0)), s.at(P + V(0, e, 0)) - s.at(P - V(0, e, 0)), s.at(P + V(0, 0, e)) - s.at(P - V(0, 0, e))], -1); return g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)

# ------------------------------------------------------------------------------------------------ the coat
def norm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def flow(D, P):
    # the way the fur lies: nose to tail along the back, down the sides and the legs, out along the ears and the tail
    names = D['names']; W = weights(D, P, names); F = np.zeros((len(P), 3)); mid = V(*D['bones']['spine'][1])
    dirs = {'head': (0, 0.35, -1), 'jaw': (0, -0.35, -1), 'neck': (0, -0.75, -0.65), 'chest': (0, -0.45, -0.9), 'spine': (0, -0.35, -1), 'hips': (0, -0.45, -0.9)}
    B = D['B']
    for i, n in enumerate(names):
        kid = next((k for k, (p, j) in B.items() if p == n), None)
        if n == 'lid': continue
        if n in dirs: d = V(*dirs[n])
        elif kid: d = B[kid][1] - B[n][1]
        else: d = {'ear2': V(0.15, -1, 0.1), 'tail': V(0, 0.8, -0.5), 'fp': V(0, -0.6, 0.8), 'hp': V(0, -0.6, 0.8)}[next(k for k in ('ear2', 'tail', 'fp', 'hp') if n.startswith(k))]
        F += W[:, i:i + 1] * norm(d)
    side = np.sign(P[:, 0]) * np.clip(np.abs(P[:, 0]) / 0.03, 0, 1); body = W[:, [names.index(k) for k in ('chest', 'spine', 'hips', 'neck')]].sum(1); F[:, 0] += side * 0.25 * body
    return F, W
class Coat:
    """locks of fur on the skin: at(P) gives each point's height, shade and which lock it's on"""
    def __init__(s, D, G, pts, nrm, rng):
        s.D = D; s.G = G; F, W = flow(D, pts); names = D['names']; w = {n: W[:, i] for i, n in enumerate(names)}; ear = w['ear1L'] + w['ear2L'] + w['ear1R'] + w['ear2R']; tail = w['tail1'] + w['tail2'] + w['tail3']; hd = w['head'] + w['jaw']
        legs = sum(w[n] for n in names if n[:2] in ('fl', 'fp', 'hl', 'hm', 'hp')); paw = sum(w[n] for n in names if n[:2] in ('fp', 'hp')) * (pts[:, 1] < 0.045)
        N = len(pts); T = norm(F - (F * nrm).sum(-1, keepdims=True) * nrm)
        muz = np.clip((pts[:, 2] - D['mouth']['z0']) / (D['mouth']['z1'] - D['mouth']['z0']) * 1.3, 0, 1) * hd
        ey = np.minimum(*[np.linalg.norm(pts - V(D['eyes']['at'][0] * q, *D['eyes']['at'][1:]), axis=1) for q in (1, -1)]); near = np.clip((ey - D['eyes']['r'] * (1.25 if D['name'] == 'curly' else 1.05)) / 0.016, 0, 1)
        if D['name'] == 'curly':
            L = 0.034 + 0 * ear; Wd = np.full(N, 0.0105); H = np.full(N, 0.0105); bend = np.full(N, 1.0)
            H *= 1 - 0.38 * muz; L *= 1 - 0.30 * muz; Wd *= 1 - 0.50 * muz; H *= 1 - 0.35 * paw; H += 0.0035 * np.clip((pts[:, 1] - D['hs'][1] - 0.640) / 0.025, 0, 1) * hd
            L = L * (1 - ear) + 0.044 * ear; Wd = Wd * (1 - ear) + 0.0100 * ear; H = H * (1 - ear) + 0.0095 * ear; bend = bend * (1 - 0.40 * ear) * (1 - 0.70 * muz); H *= 0.10 + 0.90 * near; L *= 0.55 + 0.45 * near; q = D['collar']; dc = pts - V(*q['c']); H *= 1 - 0.85 * w['neck'] * (1 - sst(np.abs(dc @ norm(V(*q['n']))), 0.008, 0.020))
            turn = rng.normal(0, 0.75, N) * (1 - 0.72 * ear) * (1 - 0.70 * muz)
        else:
            L = np.full(N, 0.032); Wd = np.full(N, 0.0048); H = np.full(N, 0.0023); bend = np.full(N, 0.10)
            brk = sum(w[n] for n in ('huL', 'huR')) * np.clip((-pts[:, 2] - 0.19) / 0.03, 0, 1) + sum(w[n] for n in ('flL', 'flR')) * np.clip((0.120 - pts[:, 2]) / 0.012, 0, 1); fea = np.clip(tail * np.clip((-pts[:, 2] - 0.26) / 0.05, 0, 1) + 0.75 * brk + 0.55 * w['neck'] * np.clip((pts[:, 2] - 0.20) / 0.03, 0, 1) + 0.5 * ear * np.clip((0.40 - pts[:, 1]) / 0.03, 0, 1), 0, 1)
            L += 0.030 * fea; Wd += 0.0050 * fea; H += 0.0085 * fea; bend += 0.35 * fea; L *= 1 - 0.55 * hd * (1 - ear); Wd *= 1 - 0.35 * hd; H *= 1 - 0.35 * hd * (1 - ear); H *= 0.4 + 0.6 * near; L *= 1 - 0.4 * paw
            turn = rng.normal(0, 0.16, N) + rng.normal(0, 0.18, N) * fea
        c, sn = np.cos(turn)[:, None], np.sin(turn)[:, None]; Bn = np.cross(nrm, T); T2 = T * c + Bn * sn
        s.c = pts; s.n = nrm; s.t = T2; s.b = np.cross(nrm, T2); s.L = L; s.W = Wd; s.H = H; s.bend = bend * rng.choice([-1, 1], N); s.lay = rng.random(N); s.ph = rng.random(N) * 6.283; s.tone = rng.normal(0, 1, N); s.R = np.where(rng.random(N) < (0.80 * (1 - 1.0 * ear) * (1 - 0.95 * muz) * (0.25 + 0.75 * near) if D['name'] == 'curly' else 0), rng.uniform(0.0075, 0.0135, N), 0); s.spin = rng.choice([-1, 1], N); s.tree = cKDTree(pts); s.big = None
        if D['name'] == 'curly':      # (the coat bunches into soft lumps, an inch or so across: the scalloped outline)
            cell = np.unique(np.floor(pts / 0.0250).astype(int), axis=0, return_index=True)[1]; s.big = (cKDTree(pts[cell]), rng.uniform(0.0150, 0.0200, len(cell)), ((1 - 0.85 * muz) * (1 - 0.7 * ear) * (0.05 + 0.95 * near) * np.where(H < 0.004, 0.2, 1) * (1 - 0.35 * legs) * (1 - 0.7 * paw) * near ** 2 * (1 - 0.8 * w['neck']))[cell] * 0.0085, rng.normal(0, 1, len(cell)))
        s.K = 14 if D['name'] == 'curly' else 12
    def lumps(s, P):
        d, I = s.big[0].query(P, k=5); h = s.big[2][I] * np.sqrt(np.clip(1 - (d / s.big[1][I]) ** 2, 0, 1)); j = h.argmax(1); r = np.arange(len(P)); return h[r, j], h[r, j] / np.maximum(s.big[2][I[r, j]], 1e-5), s.big[3][I[r, j]]
    def at(s, P, strands=True):
        d, I = s.tree.query(P, k=s.K); n = len(P); top = np.full(n, -1.0); sh = np.zeros(n); who = I[:, 0].copy(); e2 = np.zeros(n); curlyd = s.D['name'] == 'curly'
        for j in range(s.K):
            i = I[:, j]; q = P - s.c[i]; u = (q * s.t[i]).sum(-1); v = (q * s.b[i]).sum(-1); L = s.L[i]; W = s.W[i]; x = u / L + 0.18      # (rooted near its middle, lying back)
            u0, v0 = u, v
            if curlyd: v = v - s.bend[i] * W * (1.25 * np.sin(x * 7.5 + s.ph[i]) + 1.2 * x * x)
            else: v = v - s.bend[i] * W * 2.0 * x * x
            tap = np.clip(1 - np.abs(x * 1.55) ** 2.2, 0, 1) ** 0.75; ww = W * (0.25 + 0.75 * tap); y = v / ww; on = (np.abs(y) < 1) & (np.abs(x) < 0.64); flat = np.abs((q * s.n[i]).sum(-1)) < 0.007 + 0.25 * L; on = on & flat
            
            if curlyd:      # (most of his coat: ringlets. A lock wound round on itself, thinning to its end in the middle)
                R = s.R[i]; g = R > 0; Rr = np.maximum(R, 1e-6); rad = np.hypot(u0, v0); a = np.mod(s.spin[i] * np.arctan2(v0, u0) + s.ph[i], 6.2832) / 6.2832; Rs = Rr * (1.0 - 0.62 * a); wr = Rr * (0.46 - 0.16 * a); y2 = (rad - Rs) / wr; far = (rad - Rs - Rr * 0.62) / wr
                y = np.where(g, y2, y); tap = np.where(g, np.clip(a / 0.10, 0, 1) ** 0.6 * (1 - 0.35 * a), tap); on = np.where(g, (np.abs(y2) < 1) & flat, on); x = np.where(g, (a - 0.5) * 0.9, x)
            prof = np.sqrt(np.clip(1 - y * y, 0, 1)); h = s.H[i] * tap * (0.42 + 0.58 * prof) * (0.62 + 0.55 * s.lay[i])
            if strands:
                st = np.sin(y * (8.5 if curlyd else 5.0) + s.ph[i] + np.sin(x * 4 + s.ph[i]) * 0.8) * (0.65 + 0.35 * np.sin(y * 17 + s.ph[i] * 3 + x * 6) if curlyd else 1); h = h + s.H[i] * (0.085 if curlyd else 0.16) * st * tap
            else: st = 0
            h = np.where(on, h, 0); b = h > top; top = np.where(b, h, top); who = np.where(b, i, who); sh = np.where(b, (0.35 + 0.65 * prof) * (0.45 + 0.55 * tap) + (0.17 if curlyd else 0.10) * st, sh); e2 = np.where(b, x, e2)
        top = np.maximum(top, 0)
        if curlyd: lh, lk, lt = s.lumps(P); top = np.maximum(top + lh - 0.0042 * (lh > 0), 0); sh = sh * (0.60 + 0.40 * lk) + 0.03 * lt
        return top, sh, who, e2

lerp = lambda a, b, t: a + (b - a) * np.asarray(t)[..., None]
sst = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def noise3(P, f, seed):
    r = np.random.default_rng(seed); o = 0
    for k in range(5): d = norm(r.normal(size=3)); o = o + np.sin((P @ d) * f * (0.7 + 0.25 * k) + r.random() * 6.28)
    return o / 5
def paint(D, P, N, H, SH, who, x, coat, ao):
    """colour (sRGB 0..1) and roughness of the coat at each point"""
    c = coat.c[who]; names = D['names']; Wc = weights(D, c, names); w = {n: Wc[:, i] for i, n in enumerate(names)}; ear = w['ear1L'] + w['ear2L'] + w['ear1R'] + w['ear2R']; hd = w['head'] + w['jaw']; m = D['mouth']; e = D['eyes']
    ey = np.minimum(*[np.linalg.norm(P - V(e['at'][0] * q, *e['at'][1:]), axis=1) for q in (1, -1)]); lidk = 1 - sst(ey, e['r'] * 1.06, e['r'] * (1.38 if D['name'] == 'black' else 1.14))
    u = np.clip((P[:, 2] - m['z0']) / (m['z1'] - m['z0']), 0, 1.3); ym = m['y0'] + (m['y1'] - m['y0']) * u; inside = (field_in := (np.abs(P[:, 1] - ym) < m['open'] * (0.25 + 0.75 * u) * 1.05 + 0.0006)) & (P[:, 2] > m['z0'] - 0.002)
    lip = (P[:, 2] > m['z0'] - 0.002) * (1 - sst(np.abs(P[:, 1] - ym) - m['open'] * (0.25 + 0.75 * u), 0.0004, 0.0026)) * hd
    nz = D['nose']; dn = np.linalg.norm((P - V(*nz['at'])) / V(*nz['r']), axis=1); nk = 1 - sst(dn, 1.12, 1.45)
    if D['name'] == 'curly':
        cb = c; c = c - D['hs']
        root, mid, tip = rgb(0x70401f), rgb(0xb5733f), rgb(0xd69a60); t = np.clip(SH, 0, 1) ** 1.35 + coat.tone[who] * 0.055; t = np.clip(t + 0.04, 0, 1); C = np.where((t < 0.5)[:, None], lerp(root, mid, sst(t, 0.02, 0.5)), lerp(mid, tip, sst(t, 0.5, 1.0)))
        er, em, et = rgb(0x3c1b0d), rgb(0x6c3318), rgb(0x935128); E = np.where((t < 0.5)[:, None], lerp(er, em, sst(t, 0.02, 0.5)), lerp(em, et, sst(t, 0.5, 1.0)))
        ek = np.clip(sst(ear, 0.35, 0.65) * (0.72 + 0.4 * sst(c[:, 1], 0.625, 0.56)), 0, 1); C = lerp2(C, E, ek)
        # the muzzle: darker, redder, darkest under the nose and round the mouth
        mz = np.clip(sst(c[:, 2], 0.262, 0.295) * hd * (0.55 + 0.45 * sst(c[:, 1], 0.612, 0.585)) + 0.55 * w['jaw'], 0, 1); mr, mm, mt = rgb(0x3f2010), rgb(0x7a4222), rgb(0xa2683a); M_ = np.where((t < 0.5)[:, None], lerp(mr, mm, sst(t, 0.02, 0.5)), lerp(mm, mt, sst(t, 0.5, 1.0))); C = lerp2(C, M_, mz * 0.85)
        pale = np.clip(sst(c[:, 1], 0.628, 0.655) * hd * (1 - ear), 0, 1); C = lerp2(C, np.clip(C * 1.08 + 0.02, 0, 1), pale)
        ends = sum(w[n] for n in ('fpL', 'fpR', 'hpL', 'hpR')); C = lerp2(C, C * np.array([1.0, 0.95, 0.88]), ends * 0.6)
        C = C * (1 + 0.05 * noise3(c, 26, 5))[:, None]; rough = np.full(len(P), 0.86) - 0.10 * SH
    else:
        t = np.clip(SH + coat.tone[who] * 0.08, 0, 1); C = lerp(rgb(0x0b0a0c), rgb(0x2a2830), t); brown = np.clip(0.5 + 0.8 * noise3(c, 11, 3), 0, 1) * 0.35; C = lerp2(C, C * np.array([1.22, 1.02, 0.86]), brown)
        # white: the bib, the tip of the muzzle and the chin, a thin blaze, a few toes. Whole locks are white or black, so the edge is fur
        ax = np.abs(c[:, 0]); bz = c[:, 2]; by = c[:, 1]; n1 = noise3(c, 95, 7)
        bib = sst(1.0 - np.sqrt((ax / (0.043 + 0.004 * n1)) ** 2 + ((by - 0.222) / 0.078) ** 2), 0, 0.10) * (bz > 0.165) * (1 - hd)
        thr = (w['neck'] > 0.4) * (bz > 0.235) * (ax < 0.024) * (by < 0.335)
        muz = sst(bz + 0.004 * n1 - 0.18 * np.maximum(by - 0.366, 0), 0.384, 0.390) * hd * (by > 0.3)
        chin = (w['jaw'] > 0.5) * sst(bz + 0.004 * n1, 0.350, 0.358)
        zz = np.clip((bz - 0.262) / 0.13, 0, 1); bl = (ax < 0.0040 + 0.0030 * np.abs(zz - 0.5) * 2 + 0.0012 * n1) * (by > 0.375) * (bz > 0.300) * hd
        wt = np.clip(bib + thr + muz + chin + bl, 0, 1); wt = np.where(wt > 0.5, 1.0, 0.0); Wt = lerp(rgb(0xb9b2a8), rgb(0xf6f3ec), np.clip(t * 1.25, 0, 1)); C = lerp2(C, Wt, wt)
        rough = 0.46 + 0.18 * (1 - t) + 0.22 * wt
        C = lerp2(C, lerp2(rgb(0xc79a92) * np.ones((len(P), 1)), C, sst(dn, 1.2, 1.7)), nk * 0.35)
    C = C * lerp(np.array([0.42, 0.36, 0.36]), np.ones(3), ao)
    rim = rgb(e['rim']); C = lerp2(C, rim * np.ones((len(P), 1)), lidk * 0.96); rough = rough * (1 - lidk) + 0.42 * lidk
    lipc = rgb(0x1a1112) if D['name'] == 'black' else rgb(0x2b1510); C = lerp2(C, lipc * np.ones((len(P), 1)), lip * (0.85 if D['name'] == 'black' else 0.30)); mouthc = rgb(0x5a1f26); deep = inside & (np.abs(P[:, 0]) < 0.030)
    C = np.where(deep[:, None], mouthc * np.array([0.8, 0.7, 0.7]), C); rough = np.where(deep, 0.45, rough)
    return np.clip(C, 0, 1), np.clip(rough, 0.05, 1)
def lerp2(a, b, t): t = np.asarray(t)[..., None]; return a + (b - a) * t

# ------------------------------------------------------------------------------------------------ Blender: fewer triangles, unwrapping
def decimate(vv, ff, target, keep):
    import bpy
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    me = bpy.data.meshes.new('m'); me.from_pydata(vv.tolist(), [], ff.tolist()); me.update(); ob = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(ob)
    vg = ob.vertex_groups.new(name='k'); q = np.round(keep * 20).astype(int)
    for k in range(21):
        idx = np.nonzero(q == k)[0]
        if len(idx): vg.add(idx.tolist(), k / 20, 'REPLACE')
    md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, target / len(ff)); md.vertex_group = 'k'; md.invert_vertex_group = True; md.vertex_group_factor = 1.0
    m2 = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); m2.calc_loop_triangles()
    v = np.empty(len(m2.vertices) * 3); m2.vertices.foreach_get('co', v); f = np.empty(len(m2.loop_triangles) * 3, np.int32); m2.loop_triangles.foreach_get('vertices', f); return v.reshape(-1, 3), f.reshape(-1, 3)
def unwrap(v, f, scale, margin, inside):
    import bpy
    # (the inside of the mouth cut free first: its roof and the chin both face down, and came out on top of each other)
    f = f.copy(); own = np.unique(f[inside]); at = np.full(len(v), -1); at[own] = len(v) + np.arange(len(own)); f[inside] = at[f[inside]]; v = np.r_[v, v[own]]; scale = np.r_[scale, scale[own]]
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    me = bpy.data.meshes.new('u'); me.from_pydata(v.tolist(), [], f.tolist()); me.update(); ob = bpy.data.objects.new('u', me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=0.002, area_weight=0.6, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    uv = np.empty(len(me.loops) * 2); me.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 3, 2)
    # islands (triangles joined by an edge with the same uv at both ends), the face's made bigger, packed again
    key = {}; par = np.arange(len(f))
    def find(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    ru = np.round(uv * 1e5).astype(int)
    for t in range(len(f)):
        for i in range(3):
            a, b = i, (i + 1) % 3; ka = (f[t, a], *ru[t, a]); kb = (f[t, b], *ru[t, b]); k = (min(ka, kb), max(ka, kb)); o = key.setdefault(k, t); par[find(t)] = find(o)
    isl = np.array([find(t) for t in range(len(f))])
    for k in np.unique(isl):
        q = isl == k; c = uv[q].reshape(-1, 2).mean(0); uv[q] = (uv[q] - c) * scale[f[q]].mean() + c
    me.uv_layers.active.data.foreach_set('uv', uv.reshape(-1)); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=margin, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    uv = np.empty(len(me.loops) * 2); me.uv_layers.active.data.foreach_get('uv', uv); return uv.reshape(-1, 3, 2), len(np.unique(isl))
def inmouth(D, P):
    m = D['mouth']; u = np.clip((P[:, 2] - m['z0']) / (m['z1'] - m['z0']), 0, 1.3); ym = m['y0'] + (m['y1'] - m['y0']) * u; return (np.abs(P[:, 1] - ym) < m['open'] * (0.25 + 0.75 * u) + 0.0012) & (P[:, 2] > m['z0'] - 0.004) & (np.abs(P[:, 0]) < 0.03)
def cross2(a, b): return a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0]
def vnormals(v, f, group=None):
    n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); o = np.zeros_like(v); g = f if group is None else group[f]
    for i in range(3): np.add.at(o, g[:, i], n)
    o = norm(o); return o if group is None else o[group]

# ------------------------------------------------------------------------------------------------ the hard little parts: eyes, nose, collar
def sphere(c, r, n=14, m=10):
    v = []; f = []
    for j in range(m + 1):
        for i in range(n + 1): t = math.pi * j / m; p = 2 * math.pi * i / n; v.append((math.sin(t) * math.cos(p), math.sin(t) * math.sin(p), math.cos(t)))
    for j in range(m):
        for i in range(n):
            a = j * (n + 1) + i; b = a + n + 1
            if j > 0: f.append((a, b, a + 1))
            if j < m - 1: f.append((a + 1, b, b + 1))
    v = np.array(v); return v, np.array(f)
def frame(z, up=V(0, 1, 0)): z = norm(V(*z)); x = norm(np.cross(up, z)); y = np.cross(z, x); return np.stack([x, y, z], 1)
def parts(D):
    """extra pieces: (bone, points, triangles, normals, colour per point, roughness, metal)"""
    out = []; e = D['eyes']
    for sx, S in ((1, 'L'), (-1, 'R')):
        v, f = sphere(0, 1, 16, 12); f = f[(v[f][:, :, 2] > -0.05).all(1)]; M = frame((e['look'][0] * sx, e['look'][1], e['look'][2])); a = np.arccos(np.clip(v[:, 2], -1, 1)); ir, bk = rgb(e['iris']), rgb(0x040303)
        c = lerp(np.broadcast_to(bk, (len(v), 3)), np.broadcast_to(ir, (len(v), 3)), sst(a, 0.46, 0.60)); c = lerp2(c, np.broadcast_to(ir * 0.30, (len(v), 3)), sst(a, 0.74, 0.90)); c = lerp2(c, np.broadcast_to(rgb(0x2a201c), (len(v), 3)), sst(a, 0.95, 1.15))
        out.append(('head', (v * e['r'] * (1, 1, 1.0)) @ M.T + V(e['at'][0] * sx, *e['at'][1:]), f, v @ M.T, c, 0.06, 0.0))
        # the lids: two curved shells over the ball, almond-shaped between them, dark along the edge (the top one on its own bone: a blink)
        for up in (1, -1):
            nu, nv = 10, 4; q = []; k = []
            for i in range(nu + 1):
                th = (i / nu - 0.5) * math.pi * 0.98; edge = up * (e['lift'] if up > 0 else 0.62) * (1 - (2 * i / nu - 1) ** 2 * 0.55)
                for j in range(nv + 1): ph = edge + up * (2.2 - abs(edge)) * (j / nv) ** 1.4; q.append((math.sin(th), math.cos(th) * math.sin(ph), math.cos(th) * math.cos(ph))); k.append(j / nv)
            q = np.array(q); k = np.array(k); f2 = []
            for i in range(nu):
                for j in range(nv): a_ = i * (nv + 1) + j; b_ = a_ + nv + 1; f2 += [(a_, b_, a_ + 1), (a_ + 1, b_, b_ + 1)] if up > 0 else [(a_, a_ + 1, b_), (a_ + 1, b_ + 1, b_)]
            ld, rm = rgb(e['lid']), rgb(e['rim']); out.append(('lid' if up > 0 else 'head', (q * e['r'] * (1.10 + 0.05 * np.sin(k * math.pi))[:, None]) @ M.T + V(e['at'][0] * sx, *e['at'][1:]), np.array(f2), q @ M.T, lerp2(np.broadcast_to(rm * 0.8, (len(q), 3)), np.broadcast_to(ld, (len(q), 3)), sst(k, 0.02, 0.30)), 0.6, 0.0))
    # the nose: a wet black button, broad on top, with nostrils
    q = D['nose']; v, f = sphere(0, 1, 20, 13); w = v.copy(); w[:, 0] *= 1 - 0.30 * np.clip(-v[:, 1], 0, 1); 
    dent = np.zeros(len(v))
    for sx in (1, -1): dent = np.maximum(dent, np.exp(-(((v[:, 0] - sx * 0.46) / 0.20) ** 2 + ((v[:, 1] + 0.12) / 0.17) ** 2)) * (v[:, 2] > 0))
    dent = np.maximum(dent, 0.45 * np.exp(-(v[:, 0] / 0.07) ** 2) * (v[:, 1] < 0.1) * (v[:, 2] > 0)); w = w * (1 - 0.34 * dent)[:, None]; p = w * V(*q['r']); n = vnormals(p, f); n = norm(n + v * 1e-3)
    seam = np.abs(p[:, None, 0] - p[None, :, 0]) + np.abs(p[:, None, 1] - p[None, :, 1]) + np.abs(p[:, None, 2] - p[None, :, 2]) < 1e-7; n = norm(seam @ n)
    c = lerp(np.broadcast_to(rgb(0x1c1719), (len(v), 3)), np.broadcast_to(rgb(0x030202), (len(v), 3)), np.clip(dent * 1.4, 0, 1)); out.append(('head', p + V(*q['at']), f, n, c, 0.24, 0.0))
    # the tongue
    t = D['tongue']; a, b = V(*t['a']), V(*t['b']); v, f = sphere(0, 1, 12, 8); p = v * V(t['r'], t['r'] * 0.32, np.linalg.norm(b - a) / 2 + t['r'] * 0.6); p[:, 1] -= np.exp(-(p[:, 0] / 0.003) ** 2) * 0.0012 * (v[:, 1] > 0); M = frame(b - a); p = p @ M.T + (a + b) / 2
    out.append(('jaw', p, f, norm((v / V(1, 0.32, 3)) @ M.T), lerp(np.broadcast_to(rgb(0xb8505c), (len(v), 3)), np.broadcast_to(rgb(0xe88a92), (len(v), 3)), sst(v[:, 2], -0.6, 0.8)), 0.38, 0.0))
    return out
def collar(D, G):
    """grey tweed, folded edges, a gold buckle and keeper, a gold bone tag on a ring: hugging the neck's real shape"""
    q = D['collar']; c = V(*q['c']); M = frame(q['n'], V(0, 0, 1)); n = 44; out = []
    ang = np.arange(n + 1) / n * 2 * math.pi; ring = np.cos(ang)[:, None] * M[:, 0] + np.sin(ang)[:, None] * M[:, 1]; R = np.zeros(n + 1)
    for i in range(n + 1):
        rr = np.linspace(0.02, 0.09, 141); d = G.at(c + rr[:, None] * ring[i]); k = np.nonzero(d > 0)[0]; R[i] = rr[k[0]] if len(k) else 0.05
    R[-1] = R[0]; R = np.convolve(np.r_[R[-6:-1], R, R[1:6]], np.ones(5) / 5, 'same')[5:-5] + 0.0072; R[-1] = R[0]; D['collarR'] = R
    prof = [(-0.5, -0.0024), (-0.5, 0.0004), (-0.42, 0.0017), (-0.2, 0.0022), (0.2, 0.0022), (0.42, 0.0017), (0.5, 0.0004), (0.5, -0.0024)]; v = []; nn = []; col = []; f = []; m = len(prof)
    for i in range(n + 1):
        for j, (h, o) in enumerate(prof):
            v.append(c + ring[i] * (R[i] + o) + M[:, 2] * h * q['h']); a, b = prof[max(0, j - 1)], prof[min(m - 1, j + 1)]; t = V((b[0] - a[0]) * q['h'], b[1] - a[1]); no = V(t[1] * -1, t[0]); nn.append(norm(ring[i] * no[1] + M[:, 2] * no[0]))
    for i in range(n):
        for j in range(m - 1): a = i * m + j; b = a + m; f += [(a, b, a + 1), (a + 1, b, b + 1)]
    v, nn, f = np.array(v), np.array(nn), np.array(f); fn = np.cross(v[f[0, 1]] - v[f[0, 0]], v[f[0, 2]] - v[f[0, 0]])
    if fn @ nn[f[0]].mean(0) < 0: f = f[:, ::-1]
    uvt = np.array([(i / n, h + 0.5) for i in range(n + 1) for h, o in prof]); out.append(('neck', v, f, nn, uvt, 0.92, 0.0))      # (its picture: tweed, below)
    gold, dark = rgb(0xe0a93a), rgb(0xa87420); front = lambda a: (lambda i: (c + ring[i] * (R[i] + 0.0030), ring[i]))(int(round(a / (2 * math.pi) * n)) % n)
    def tube(pts, r, closed, k=8):
        pts = np.array(pts); N = len(pts); v = []; nn = []; f = []
        for i in range(N):
            d = norm(pts[(i + 1) % N] - pts[i - 1]) if closed else norm(pts[min(N - 1, i + 1)] - pts[max(0, i - 1)]); u = norm(np.cross(d, V(0.3, 0.2, 0.93))); w = np.cross(d, u)
            for j in range(k): a = 2 * math.pi * j / k; o = u * math.cos(a) + w * math.sin(a); v.append(pts[i] + o * r); nn.append(o)
        for i in range(N if closed else N - 1):
            for j in range(k): a, b = i * k + j, ((i + 1) % N) * k + j; a2, b2 = i * k + (j + 1) % k, ((i + 1) % N) * k + (j + 1) % k; f += [(a, a2, b), (a2, b2, b)]
        return np.array(v), np.array(f), np.array(nn)
    def add(v, f, nn, col, bone='neck'): 
        fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); fl = (fn * nn[f].mean(1)).sum(-1) < 0; f = f.copy(); f[fl] = f[fl][:, ::-1]; out.append((bone, v, f, nn, np.broadcast_to(col, (len(v), 3)), 0.26, 1.0))
    # which way is ahead on the ring: the buckle a little to his right of it, the tag in the middle
    ahead = int(np.argmax(ring[:-1] @ V(0, 0, 1))); fa = ang[ahead]; D['tagAt'] = None
    p, o = front(fa + 0.62); X = norm(np.cross(M[:, 2], o)); Y = M[:, 2]; sq = []
    for a in np.linspace(0, 2 * math.pi, 24, endpoint=False): ca, sa = math.cos(a), math.sin(a); k = (abs(ca) ** 5 + abs(sa) ** 5) ** (-1 / 5); sq.append(p + o * 0.0016 + X * ca * k * 0.0098 + Y * sa * k * 0.0135)
    add(*tube(sq, 0.0019, True), gold); add(*tube([p + o * 0.0030 - X * 0.0098, p + o * 0.0042, p + o * 0.0034 + X * 0.0098], 0.0014, False), gold)
    for a in (0.95, 1.12): p2, o2 = front(fa + a); v, f = sphere(0, 1, 10, 6); K = frame(o2); add((v * V(0.0030, 0.0030, 0.0011)) @ K.T + p2, f, norm(v / V(1, 1, 0.4)) @ K.T, gold)
    p, o = front(fa); lo = p - M[:, 2] * (q['h'] * 0.5 - 0.001) + o * 0.0032; rg = [lo + V(0, -0.0042, 0) + V(0, math.cos(a), 0) * 0.0048 + o * math.sin(a) * 0.0048 for a in np.linspace(0, 2 * math.pi, 14, endpoint=False)]; add(*tube(rg, 0.0009, True, 6), gold)
    # the bone: a bar with two knobs each end, a fat little thing
    bc = lo + V(0, -0.0165, 0.0035); BX = norm(V(1, 0.22, 0)); BY = norm(np.cross(V(0, 0.05, 1), BX)); BZ = np.cross(BX, BY); from skimage.measure import marching_cubes as mc
    gx = np.linspace(-0.0165, 0.0165, 56); gy = np.linspace(-0.0095, 0.0095, 34); gz = np.linspace(-0.0032, 0.0032, 14); Q = np.stack(np.meshgrid(gx, gy, gz, indexing='ij'), -1)
    d = sd(cone('', (-0.0085, 0, 0), (0.0085, 0, 0), 0.0030, 0.0030), Q)
    for sx in (1, -1):
        for sy in (1, -1): d = smin(d, sd(cone('', (sx * 0.0105, sy * 0.0036, 0), (sx * 0.0106, sy * 0.0037, 0), 0.0041, 0.0041), Q), 0.0022)
    d = smax(d, np.abs(Q[..., 2]) - 0.0017, 0.0012); v, f, _, _ = mc(d, 0); v = v * [gx[1] - gx[0], gy[1] - gy[0], gz[1] - gz[0]] + [gx[0], gy[0], gz[0]]; v, f = decimate(v, f, 420, np.zeros(len(v))); nn = vnormals(v, f); K = np.stack([BX, BY, BZ], 1); v = v @ K.T + bc; nn = nn @ K.T
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); 
    if ((v[f].mean(1) - bc) * fn).sum() < 0: f = f[:, ::-1]; nn = -nn
    out.append(('neck', v, f, nn, np.broadcast_to(gold, (len(v), 3)), 0.24, 1.0)); return out
def tweed(w, h):
    y, x = np.mgrid[0:h, 0:w]; r = np.random.default_rng(4); a = (x // 3 + np.where((x // 12) % 2 == 0, y // 2, -(y // 2))) % 4 < 2      # (a herringbone)
    c = np.where(a[..., None], rgb(0x8f9190), rgb(0x4d5150)) + r.normal(0, 0.045, (h, w, 1)) + (r.random((h, w, 1)) < 0.03) * 0.18; e = np.minimum(y, h - 1 - y) / h; c = c * (0.62 + 0.38 * np.clip(e / 0.12, 0, 1))[..., None]; return np.clip(c, 0, 1)

def tufts(D, G, coat, rng):
    """loose locks standing off the coat where it's long: little curved blades with a ridge, painted with strands"""
    names = D['names']; W = weights(D, coat.c, names); w = {n: W[:, i] for i, n in enumerate(names)}; c, n = coat.c, coat.n; cur = D['name'] == 'curly'; ear = w['ear1L'] + w['ear2L'] + w['ear1R'] + w['ear2R']; hd = w['head'] + w['jaw']; S = lambda x, a, b: sst(x, a, b)
    ey = np.minimum(*[np.linalg.norm(c - V(D['eyes']['at'][0] * q, *D['eyes']['at'][1:]), axis=1) for q in (1, -1)])
    if cur:
        h = c - D['hs']; mz = S(h[:, 2], 0.262, 0.300) * hd; p = 0.30 + 0.9 * hd * S(h[:, 1], 0.630, 0.660) + 0.5 * ear * S(h[:, 1], 0.57, 0.52) + 0.8 * (w['tail2'] + w['tail3']) + 0.3 * sum(w[k] for k in ('huL', 'huR', 'fuL', 'fuR')); p *= S(ey, 0.020, 0.030); q = D['collar']; p *= 1 - (w['neck'] > 0.3) * (np.abs((c - V(*q['c'])) @ norm(V(*q['n']))) < 0.026); p *= c[:, 1] > 0.02; p *= 1 - np.clip(1.2 * S(h[:, 2], 0.235, 0.262) * hd, 0, 1); p *= 1 - 0.6 * ear * S(h[:, 1], 0.575, 0.60); want = D['tufts']; Ln = 0.022 + 0.008 * ear; Wt = 0.0046 + 0 * ear; Lf = 0.55 - 0.25 * ear; bend = 1.0 - 0.4 * ear; ref = np.where(ear + 0.75 * mz > 0.5, 1, 0)
    else:
        z, y = c[:, 2], c[:, 1]; tl = w['tail1'] + w['tail2'] + w['tail3']; p = 1.6 * tl * S(-n[:, 2] - 0.2 * n[:, 1] + 0.35, 0, 0.6) * S(-z, 0.27, 0.32) + 0.4 * tl * S(y, 0.40, 0.46) + 0.55 * (w['huL'] + w['huR']) * S(-z, 0.185, 0.215) * S(-n[:, 2], 0.2, 0.7) + 0.5 * (w['flL'] + w['flR'] + w['fuL'] + w['fuR']) * S(-n[:, 2], 0.3, 0.8) * (y < 0.16) + 0.50 * (w['neck'] + w['chest']) * S(n[:, 2], 0.45, 0.8) * (z > 0.16) + 0.35 * ear * S(y, 0.385, 0.36) + 0.30 * (w['spine'] + w['chest']) * S(-n[:, 1], 0.55, 0.95)
        want = D['tufts']; Ln = 0.024 + 0.030 * tl; Wt = 0.0050 + 0.0036 * tl; Lf = 0.28 + 0.30 * tl; bend = np.full(len(c), 0.45); col = paint(D, c, n, coat.H, np.full(len(c), 0.7), np.arange(len(c)), 0 * y, coat, np.ones(len(c)))[0]; ref = np.where(col.mean(1) > 0.45, 1, 0)
    p = np.clip(p, 0, None); I = rng.choice(len(c), size=min(want, int((p > 0.02).sum())), replace=False, p=p / p.sum()); P = []; N = []; U = []; F = []; WW = []; nb = 0; seg = 3 if cur else 2
    for i in I:
        L, wd, b, t, nn = Ln[i] * rng.uniform(0.8, 1.25), Wt[i] * rng.uniform(0.8, 1.2), coat.b[i], coat.t[i], n[i]; bs = bend[i] * rng.choice([-1, 1]) * rng.uniform(0.6, 1.2); root = c[i] + nn * (coat.H[i] * 0.35 if not cur else coat.at(c[i:i + 1])[0][0] * 0.75); tone = rng.random(); lf = Lf[i] * rng.uniform(0.7, 1.25)
        for k in range(seg + 1):
            u = k / seg; x = root + t * L * (u - 0.2) + nn * (coat.H[i] * 0.4 * math.sin(math.pi * min(1, u * 1.2)) + L * lf * u ** 1.5) + b * bs * L * (0.55 * u * u if not cur else 0.45 * math.sin(u * 3.4)); hw = wd * (0.75 + 0.6 * u - 1.30 * u * u) if u < 1 else 0
            if cur and not ref[i]:      # (a loop of a ringlet, standing off the coat)
                a = u * 2.5; R_ = 0.0080 * (0.7 + 0.5 * tone); out_ = norm(nn + t * 0.45); x = root + out_ * R_ * math.sin(min(a, 9)) * 1.25 + (b * bs * 0.8 + t * 0.5) * R_ * (1 - math.cos(a)); hw = wd * 1.15 * (1 - 0.60 * u * u) if u < 1 else 0
            if k == seg: P.append(x); N.append(norm(nn + t * 0.2)); U.append((ref[i], 0.5, 1.0, tone))
            else:
                for j, o in enumerate((-1, 0, 1)): P.append(x + b * o * hw + nn * (0 if o else hw * 0.75)); N.append(norm(nn + b * o * 0.75)); U.append((ref[i], 0.5 + 0.46 * o, u, tone))
        for k in range(seg - 1):
            for j in (0, 1): a = nb + k * 3 + j; F += [(a, a + 1, a + 3), (a + 1, a + 4, a + 3)]
        a = nb + (seg - 1) * 3; F += [(a, a + 1, a + 3), (a + 1, a + 2, a + 3)]; nb += seg * 3 + 1; WW += [W[i]] * (seg * 3 + 1)
    P, N, U, F, WW = map(np.array, (P, N, U, F, WW)); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); fl = (fn * N[F].mean(1)).sum(-1) < 0; F[fl] = F[fl][:, ::-1]; return P, N, U, F, WW
def strands(D, h, w, kind, tone):
    """a lock's picture: strands from root (bottom) to tip, and their surface detail"""
    r = np.random.default_rng(3 + kind * 7 + tone); X, Y = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h); f = np.zeros((h, w))
    for k in range(5): f += np.sin(X * (14 + 9 * k) + r.random() * 6.3 + np.sin(Y * (2 + k) + r.random() * 6) * 0.9) / (1 + 0.4 * k)
    f = f / 3.0; t = np.clip((0.46 + 0.34 * Y if D['name'] == 'curly' else 0.30 + 0.50 * Y) + 0.20 * f + 0.10 * (tone - 1), 0, 1)
    ramp = {'curly': ((0x84502a, 0xb8763f, 0xd2955a), (0x43200f, 0x713619, 0x94532a)), 'black': ((0x070608, 0x18161a, 0x2e2b33), (0xa9a298, 0xe6e1d8, 0xfaf8f2))}[D['name']][kind]; a, b, c = map(rgb, ramp); C = np.where((t < 0.5)[..., None], lerp(a, b, t * 2), lerp(b, c, t * 2 - 1)); gx = np.gradient(f, axis=1) * w * 0.02; nn = norm(np.stack([-gx, 0 * gx, np.ones_like(gx)], -1)); return C, nn * 0.5 + 0.5
# ------------------------------------------------------------------------------------------------ all together
def raster(uvpx, size):
    """for every texel: its triangle and where in it (each triangle grown a hair, so no edge is missed)"""
    tri = np.full((size, size), -1, np.int32); bc = np.zeros((size, size, 3), np.float32)
    for t, q in enumerate(uvpx):
        x0, y0 = np.floor(q.min(0) - 1).astype(int); x1, y1 = np.ceil(q.max(0) + 1).astype(int); x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, size - 1), min(y1, size - 1)
        X, Y = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5); a, b, c = q; d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-9: continue
        l0 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / d; l1 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / d; l2 = 1 - l0 - l1
        e = 0.75 * np.array([np.hypot(*(b - c)), np.hypot(*(c - a)), np.hypot(*(a - b))]) / abs(d); inn = (l0 >= -e[0]) & (l1 >= -e[1]) & (l2 >= -e[2]); core = (l0 >= 0) & (l1 >= 0) & (l2 >= 0); yy, xx = np.nonzero(inn & (core | (tri[y0:y1 + 1, x0:x1 + 1] < 0)))
        tri[yy + y0, xx + x0] = t; L = np.stack([l0, l1, l2], -1)[yy, xx]; bc[yy + y0, xx + x0] = L
    return tri, bc
def build(D):
    from skimage.measure import marching_cubes
    T0 = time.time(); say = lambda *a: print(f'  [{time.time() - T0:5.1f}s]', *a, flush=True); rng = np.random.default_rng(11)
    D['B'], D['S'] = both(D['bones'], D['shapes']); seat_eyes(D); D['B']['lid'] = ('head', V(0, *D['eyes']['at'][1:])); D['bones'] = D['B']; D['names'] = names = list(D['B'].keys()); h = D['h'] * (1.5 if FAST else 1)
    G = Grid(D, h); v, f, _, _ = marching_cubes(G.f, 0); v = v * h + G.lo; f = f[:, ::-1]; n = G.grad(v)
    if (np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]) * n[f[:, 0]]).sum() < 0: f = f[:, ::-1]
    say(D['name'], 'skin', len(v), 'points', len(f), 'triangles')
    # where the locks grow: evenly over the skin
    sp = 0.0074 if D['name'] == 'curly' else 0.0036; order = rng.permutation(len(v)); pick = []; seen = {}
    cell = np.floor(v / sp).astype(int)
    for i in order:
        k = (cell[i, 0], cell[i, 1], cell[i, 2])
        if k in seen: continue
        seen[k] = 1; pick.append(i)
    pick = np.array(pick); coat = Coat(D, G, v[pick], n[pick], rng); say(len(pick), 'locks')
    H, SH, who, x = coat.at(v, False); hv = v + n * H[:, None]
    # (a stitch of smoothing: the mesh carries the locks' lumps, the picture their edges)
    nb = np.zeros_like(hv); cnt = np.zeros(len(hv))
    for _ in range(2):
        nb[:] = 0; cnt[:] = 0
        for a, b in ((0, 1), (1, 2), (2, 0)): np.add.at(nb, f[:, a], hv[f[:, b]]); np.add.at(cnt, f[:, a], 1); 
        hv = hv * 0.5 + 0.5 * nb / np.maximum(cnt, 1)[:, None]
    W0 = weights(D, v, names); hd = W0[:, names.index('head')] + W0[:, names.index('jaw')]; ey = np.minimum(*[np.linalg.norm(v - V(D['eyes']['at'][0] * q, *D['eyes']['at'][1:]), axis=1) for q in (1, -1)])
    keep = np.clip(0.30 * hd + 0.65 * np.clip(1 - (ey - 0.012) / 0.02, 0, 1) + 0.25 * hd * (v[:, 2] > D['mouth']['z0']) + 0.30 * sum(W0[:, names.index(k)] for k in ('ear1L', 'ear2L', 'ear1R', 'ear2R', 'tail2', 'tail3')), 0, 1)
    lv, lf = decimate(hv, f, D['tris'], keep); lv1, lf1 = decimate(hv, f, D['tris1'], keep * 0.8); say('thinned to', len(lf), 'and', len(lf1))
    Wl = weights(D, lv - norm(G.grad(lv)) * 0, names); hl = Wl[:, names.index('head')] + Wl[:, names.index('jaw')]
    uv, ni = unwrap(lv, lf, 1 + 0.75 * hl, 0.004, inmouth(D, lv[lf].mean(1))); say('unwrapped,', ni, 'pieces, filling', round(float(np.abs(cross2(uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0])).sum() / 2), 2)); return finish(D, G, coat, lv, lf, uv, lv1, lf1, say, tufts(D, G, coat, rng))
def finish(D, G, coat, lv, lf, uv, lv1, lf1, say, TF):
    names = D['names']; SZ = D['tex'] // (2 if FAST else 1); strip = 0.94      # (the top 6% of the picture: the eyes', nose's and collar's colours)
    uv = uv.copy(); uv[..., 1] *= strip; N = vnormals(lv, lf)
    # split into points with one uv each
    key = {}; vi = []; vu = []; F = np.empty_like(lf)
    for t in range(len(lf)):
        for i in range(3):
            k = (lf[t, i], round(uv[t, i, 0], 5), round(uv[t, i, 1], 5))
            if k not in key: key[k] = len(vi); vi.append(lf[t, i]); vu.append(uv[t, i])
            F[t, i] = key[k]
    vi = np.array(vi); vu = np.array(vu); P = lv[vi]; Nv = N[vi]
    # each point's tangent (its u direction), so the surface detail needs nothing worked out per pixel (and no phone splits on it)
    e1, e2 = P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]; d1, d2 = vu[F[:, 1]] - vu[F[:, 0]], vu[F[:, 2]] - vu[F[:, 0]]; det = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]; det = np.where(np.abs(det) < 1e-14, 1e-14, det)
    tu = (e1 * d2[:, 1:2] - e2 * d1[:, 1:2]) / det[:, None]; tv = (e2 * d1[:, 0:1] - e1 * d2[:, 0:1]) / det[:, None]; ar = np.linalg.norm(np.cross(e1, e2), axis=1)[:, None]; Tg = np.zeros_like(P); Bt = np.zeros_like(P)
    for i in range(3): np.add.at(Tg, F[:, i], norm(tu) * ar); np.add.at(Bt, F[:, i], norm(tv) * ar)
    Tg = norm(Tg - (Tg * Nv).sum(-1, keepdims=True) * Nv); hand = np.where((np.cross(Nv, Tg) * Bt).sum(-1) < 0, -1.0, 1.0)
    # the pictures
    tri, bc = raster(vu[F] * SZ, SZ); yy, xx = np.nonzero(tri >= 0); t = tri[yy, xx]; b = bc[yy, xx]; say(len(t), 'texels;', int(np.abs(cross2(*[(vu[F[:, i]] - vu[F[:, 0]]) * SZ for i in (1, 2)])).sum() / 2) - int(((bc[tri >= 0] >= 0).all(-1)).sum()), 'drawn on twice'); C = np.zeros((SZ, SZ, 4)); NM = np.zeros((SZ, SZ, 3)); NM[:] = (0.5, 0.5, 1); C[..., 3] = 0.8
    for q in np.array_split(np.arange(len(t)), max(1, len(t) // 120000)):
        tt, bb = t[q], b[q][..., None]; p = (P[F[tt]] * bb).sum(1); p0 = p.copy()
        for _ in range(4): p0 = p0 - G.grad(p0) * G.at(p0)[:, None]      # (down to the skin under it)
        n = G.grad(p0); up = np.where(np.abs(n[:, 1:2]) < 0.9, V(0, 1, 0), V(1, 0, 0)); a = norm(np.cross(up, n)); c = np.cross(n, a); e = 0.00055; H, SH, who, x = coat.at(p0)
        ha, hc = coat.at(p0 + a * e)[0], coat.at(p0 + c * e)[0]; k = 0.55 if D['name'] == 'curly' else 0.9; g = np.clip(np.stack([(ha - H) / e, (hc - H) / e], -1) * k, -1.7, 1.7); nn = norm(n - a * g[:, :1] - c * g[:, 1:])
        ao = 1.0
        for r, w in ((0.010, 0.30), (0.025, 0.35), (0.05, 0.25)): ao = ao - w * np.clip(1 - G.at(p0 + n * r) / r, 0, 1)
        col, ro = paint(D, p0, n, H, SH, who, x, coat, np.clip(ao, 0, 1)); vn = norm((Nv[F[tt]] * bb).sum(1)); tg = (Tg[F[tt]] * bb).sum(1); hh = hand[F[tt][:, 0]]; bn = np.cross(vn, tg) * hh[:, None]
        # (as three.js: vNormal, vTangent and their cross, each made one long before use)
        tg = norm(tg); bn = norm(bn); A = np.stack([tg, bn, vn], 1); loc = np.einsum('nij,nj->ni', A, nn); loc[:, 2] = np.maximum(loc[:, 2], 0.12); loc = norm(loc); C[yy[q], xx[q], :3] = col; C[yy[q], xx[q], 3] = ro; NM[yy[q], xx[q]] = loc * 0.5 + 0.5
    say('painted'); mask = tri >= 0
    from scipy.ndimage import distance_transform_edt
    ix = distance_transform_edt(~mask, return_distances=False, return_indices=True); C = C[ix[0], ix[1]]; NM = NM[ix[0], ix[1]]
    # the hard parts: their colours in the strip along the top, a few texels each
    y0 = int(SZ * strip) + 2; C[y0 - 1:] = (0, 0, 0, 0.8); NM[y0 - 1:] = (0.5, 0.5, 1); sx = [2]; px = SZ; pts = [P]; nrm = [Nv]; uvs = [vu]; tan = [np.c_[Tg, hand]]; Wb = weights(D, P, names); wts = [Wb]; idx = [F]; met = [np.zeros(len(P))]; base = len(P); X = parts(D) + (collar(D, G) if 'collar' in D else [])
    nx = 2; hh = SZ - y0 - 3; pw = max(12, int(SZ * 0.040)); boxes = {}
    for kd in (0, 1):
        for tn_ in range(3): cc, nn_ = strands(D, hh, pw, kd, tn_); C[y0:y0 + hh, nx:nx + pw, :3] = cc; C[y0:y0 + hh, nx:nx + pw, 3] = 0.8 if D['name'] == 'curly' else 0.48; NM[y0:y0 + hh, nx:nx + pw] = nn_; boxes[kd, tn_] = nx; nx += pw + 2
    tp, tn2, tu_, tf, tw_ = TF; bx = np.array([boxes[int(k), min(2, int(t * 3))] for k, t in zip(tu_[:, 0], tu_[:, 3])]); U = np.c_[(bx + 1 + tu_[:, 1] * (pw - 2)) / SZ, (y0 + 1 + tu_[:, 2] * (hh - 2)) / SZ]; tt_ = norm(np.cross(np.where(np.abs(tn2[:, 1:2]) < 0.9, V(0, 1, 0), V(1, 0, 0)), tn2))
    pts.append(tp); nrm.append(tn2); uvs.append(U); tan.append(np.c_[tt_, np.ones(len(tp))]); wts.append(tw_); idx.append(tf + base); met.append(np.zeros(len(tp))); base += len(tp); nb_t = (len(tp), len(tf))
    for bone, v, f, n, col, ro, me in X:
        w = np.zeros((len(v), len(names))); w[:, names.index(bone)] = 1; tn = norm(np.cross(np.where(np.abs(n[:, 1:2]) < 0.9, V(0, 1, 0), V(1, 0, 0)), n))
        if col.shape[1] == 2: tw = int(SZ * 0.36); tex = tweed(tw, hh); C[y0:y0 + hh, nx:nx + tw, :3] = tex; C[y0:y0 + hh, nx:nx + tw, 3] = ro; U = np.c_[(nx + 1 + col[:, 0] * (tw - 2)) / SZ, (y0 + 1 + col[:, 1] * (hh - 2)) / SZ]; nx += tw + 3
        else:      # (one texel block a colour: the few the part has, as a ramp)
            lum = col.sum(1); o = np.argsort(lum); lo_, hi_ = lum.min(), max(lum.max(), lum.min() + 1e-6); tw = 34 if hi_ - lo_ > 1e-3 else 6; k = (lum - lo_) / (hi_ - lo_); ramp = np.array([np.interp(np.linspace(0, 1, tw), k[o], col[o, j]) for j in range(3)]).T; id_ = (tuple(np.round(ramp.reshape(-1), 2)), ro); at_ = boxes.get(id_)
            if at_ is None: at_ = boxes[id_] = nx; C[y0:y0 + hh, nx:nx + tw, :3] = ramp; C[y0:y0 + hh, nx:nx + tw, 3] = ro; nx += tw + 3; assert nx < SZ, 'the strip is full'
            U = np.c_[(at_ + 0.5 + k * (tw - 1)) / SZ, np.full(len(v), (y0 + hh / 2) / SZ)]
        pts.append(v); nrm.append(n); uvs.append(U); tan.append(np.c_[tn, np.ones(len(v))]); wts.append(w); idx.append(f + base); met.append(np.full(len(v), me)); base += len(v)
    # far away: fewer triangles, the same pictures (each point takes the nearest close-up point's uv on the same side of a cut: whole triangles)
    say('far shape'); tr = cKDTree(P[F].mean(1)); d, near = tr.query(lv1[lf1].mean(1)); 
    A, B_, C_ = [lv1[lf1[:, i]] for i in range(3)]; a, e1, e2 = P[F[near, 0]], P[F[near, 1]] - P[F[near, 0]], P[F[near, 2]] - P[F[near, 0]]; g11, g12, g22 = (e1 * e1).sum(-1), (e1 * e2).sum(-1), (e2 * e2).sum(-1); dt = np.maximum(g11 * g22 - g12 * g12, 1e-16); N1 = vnormals(lv1, lf1); qv = []; qu = []; qn = []
    for i in range(3):
        r = lv1[lf1[:, i]] - a; r1, r2 = (r * e1).sum(-1), (r * e2).sum(-1); s_, t_ = (g22 * r1 - g12 * r2) / dt, (g11 * r2 - g12 * r1) / dt; s_, t_ = np.clip(s_, -1.5, 2.5), np.clip(t_, -1.5, 2.5); q = vu[F[near]]; qu.append(q[:, 0] + (q[:, 1] - q[:, 0]) * s_[:, None] + (q[:, 2] - q[:, 0]) * t_[:, None]); qv.append(lv1[lf1[:, i]]); qn.append(N1[lf1[:, i]])
    return dict(P=np.concatenate(pts), N=np.concatenate(nrm), U=np.concatenate(uvs), T=np.concatenate(tan), W=np.concatenate(wts), M=np.concatenate(met), I=np.concatenate(idx), far=(np.stack(qv, 1).reshape(-1, 3), np.stack(qu, 1).reshape(-1, 2), np.stack(qn, 1).reshape(-1, 3)), hard=[(b_, v, f, n) for b_, v, f, n, *_ in X], C=C, NM=NM, coat=(len(P) + nb_t[0], len(F) + nb_t[1]), say=say)

# ------------------------------------------------------------------------------------------------ the .glb
def write(D, R, path):
    names = D['names']; B = D['B']; say = R['say']; buf = bytearray(); views = []; acc = []
    def add(arr, ctype, typ, norm_=False, target=34962, mm=False):
        while len(buf) % 4: buf.append(0)
        o = len(buf); buf.extend(arr.tobytes()); views.append(dict(buffer=0, byteOffset=o, byteLength=arr.nbytes, target=target)); n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[typ]
        if arr.ndim == 2 and arr.shape[1] * arr.itemsize % 4 == 0 and target == 34962: views[-1]['byteStride'] = arr.shape[1] * arr.itemsize
        a = dict(bufferView=len(views) - 1, componentType=ctype, count=len(arr) if arr.ndim > 1 else arr.size, type=typ)
        if target is None: del views[-1]['target']
        if norm_: a['normalized'] = True
        if mm: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        acc.append(a); return len(acc) - 1
    def prim(P, N, U, T, W, M, I):
        o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w[w < 0.02] = 0; w /= w.sum(1, keepdims=True); wq = np.floor(w * 255).astype(int); wq[:, 0] += 255 - wq.sum(1)
        at = dict(POSITION=add(P.astype(np.float32), 5126, 'VEC3', mm=True), NORMAL=add(np.c_[np.round(np.clip(N, -1, 1) * 127), np.zeros(len(N))].astype(np.int8), 5120, 'VEC3', True), TANGENT=add(np.round(np.clip(T, -1, 1) * 127).astype(np.int8), 5120, 'VEC4', True), TEXCOORD_0=add(np.round(np.clip(U, 0, 1) * 65535).astype(np.uint16), 5123, 'VEC2', True), JOINTS_0=add(o.astype(np.uint8), 5121, 'VEC4'), WEIGHTS_0=add(wq.astype(np.uint8), 5121, 'VEC4', True), COLOR_0=add(np.c_[np.full((len(P), 3), 255), 255 - np.round(M * 255)].astype(np.uint8), 5121, 'VEC4', True))
        acc[at['NORMAL']]['type'] = 'VEC3'
        return dict(attributes=at, indices=add(I.reshape(-1).astype(np.uint16 if len(P) < 65536 else np.uint32), 5123 if len(P) < 65536 else 5125, 'SCALAR', target=34963), material=0)
    p0 = prim(R['P'], R['N'], R['U'], R['T'], R['W'], R['M'], R['I'])
    # the far shape: its points joined back up where nothing differs; the hard parts thinned
    fp, fu, fn = R['far']; nC, nT = R['coat']; keep = R['I'][nT:]; hp, hu, hn, hw, hm = [R[k][nC:] for k in ('P', 'U', 'N', 'W', 'M')]
    tt = decimate_hard(hp, keep - nC); P1 = np.r_[fp, hp]; U1 = np.r_[np.clip(fu, 0, 0.9999), hu]; N1 = np.r_[fn, hn]; W1 = np.r_[weights(D, fp, names), hw]; M1 = np.r_[np.zeros(len(fp)), hm]; I1 = np.r_[np.arange(len(fp)).reshape(-1, 3), tt + len(fp)]
    q = np.c_[np.round(P1 * 2e5), np.round(U1 * 2000)].astype(np.int64); _, first, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); used = np.unique(inv[I1]); mp = np.full(len(first), -1); mp[used] = np.arange(len(used)); first = first[used]; I1 = mp[inv[I1]]; tn = norm(np.cross(np.where(np.abs(N1[first][:, 1:2]) < 0.9, V(0, 1, 0), V(1, 0, 0)), N1[first]))
    p1 = prim(P1[first], N1[first], U1[first], np.c_[tn, np.ones(len(first))], W1[first], M1[first], I1)
    ib = np.stack([np.array([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [*(-B[n][1]), 1]], np.float32).reshape(-1) for n in names]); ibm = add(ib, 5126, 'MAT4', target=None); ims = []
    a = lambda x: (np.clip(x, 0, 1) * 255 + 0.5).astype(np.uint8)
    for im, ql in ((Image.fromarray(a(R['C'][..., :3])), 90), (Image.fromarray(a(np.dstack([R['NM'][..., :2], R['C'][..., 3]]))), 90)):
        b = io.BytesIO(); im.save(b, 'WEBP', quality=ql, method=6)
        while len(buf) % 4: buf.append(0)
        views.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(b.getvalue()))); buf.extend(b.getvalue()); ims.append(dict(bufferView=len(views) - 1, mimeType='image/webp'))
        if '--png' in sys.argv: im.save(path + ['.c', '.n'][len(ims) - 1] + '.png')
    nodes = [dict(name=n, translation=[float(x) for x in (B[n][1] - (B[B[n][0]][1] if B[n][0] else 0))], children=[names.index(k) for k in names if B[k][0] == n]) for n in names]
    for n in nodes:
        if not n['children']: del n['children']
    k = len(nodes); nodes += [dict(name='near', mesh=0, skin=0), dict(name='far', mesh=1, skin=0)]
    J = dict(asset=dict(version='2.0', generator='tools/dogs/build.py'), extensionsUsed=['KHR_mesh_quantization', 'EXT_texture_webp'], extensionsRequired=['KHR_mesh_quantization', 'EXT_texture_webp'], scene=0, scenes=[dict(nodes=[0, k, k + 1])], nodes=nodes, meshes=[dict(name='near', primitives=[p0]), dict(name='far', primitives=[p1])],
        skins=[dict(joints=list(range(len(names))), inverseBindMatrices=ibm, skeleton=0)], materials=[dict(name=D['name'], pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=1), normalTexture=dict(index=1))], textures=[dict(extensions=dict(EXT_texture_webp=dict(source=i)), sampler=0) for i in (0, 1)], samplers=[dict(magFilter=9729, minFilter=9987)], images=ims, accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(buf))])
    while len(buf) % 4: buf.append(0)
    J['buffers'][0]['byteLength'] = len(buf); js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    with open(path, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(buf)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf))
    say(path, f'{os.path.getsize(path) / 1024:.0f} KB;', 'near', len(R['I']), 'triangles', len(R['P']), 'points; far', len(I1), 'triangles')
def decimate_hard(v, f):
    """the eyes, nose and collar far away: points snapped to a 5mm grid, what's left of the triangles"""
    k = np.round(v / 0.005).astype(int); _, first, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); g = first[inv.reshape(-1)][f]; ok = (g[:, 0] != g[:, 1]) & (g[:, 1] != g[:, 2]) & (g[:, 0] != g[:, 2]); return np.unique(g[ok], axis=0)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for n in ARGS or ['black', 'curly']: D = dict(black=black, curly=curly)[n](); write(D, build(D), os.path.join(OUT, n + '.glb'))
