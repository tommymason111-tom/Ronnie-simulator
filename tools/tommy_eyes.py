#!/usr/bin/env python3
"""Tommy's eyes, baked into his model (assets/tommy.glb).

His model (32k triangles, re-baked from the 2M-triangle original) has small openings cut in the face where the eyes go
(a smooth mask in the occlusion slot). This adds the eyes to the SAME mesh, so they are part of the model: no separate
eye objects, nothing to float, blink or drift. They are skinned with the rest of his head when the game loads him
(js/ragdoll.js loadModel: everything above the jaw follows the head bone) and drawn in the same single draw call.

Per eye, in the frame the old separate eyes used (head bone + (+-0.0268, 0.0075, 0.0808), scale 1.1, turned 0.08 rad
with the face):
  - an eyeball (front 112 degrees of a sphere, rings packed round the iris so its edge stays round)
  - a heavy upper lid and a lower lid (tilted spherical caps: their edges make the almond shape), the lash line and the
    lower lid's wet rim painted on the lids' edges
  - the back of the socket (so a steep view past the eyeball never sees into his head)
The pictures for them are painted into a new 256-pixel strip under his colour map (the map grows from 1536 x 1536 to
1536 x 1792 and every old texture coordinate is squeezed to match): a sclera with soft shading and the upper lid's
shadow, a blue-grey iris (his photo) with fibres, a darker collarette and limbal ring, the pupil and a catchlight.
The normal map gets a flat strip, the eye-opening mask an opaque one. The material's extras say where the eyeball's
picture is (below eyeV, left of eyeU), so the game's skin paint and cloth detail leave the eyeballs alone.

  python3 tools/tommy_eyes.py [source.glb] [out.glb]
  (source: his model before the eyes, default `git show fb3da7a:assets/tommy.glb`; out: assets/tommy.glb)
"""
import io, json, math, struct, subprocess, sys
import numpy as np
from PIL import Image

SRC_REV = 'fb3da7a:assets/tommy.glb'
HEAD = np.array([0.0, 1.53, 0.02])          # his head bone at bind (ragdoll.js partDefs for h = 1.68)
EYE_OFF, EYE_SCALE, EYE_TURN = np.array([0.0268, 0.0075, 0.0808]), 1.1, 0.08
EYE_R, LID_R = 0.0118, 0.0133
W, H0, STRIP = 1536, 1536, 256
H = H0 + STRIP
SS = 3                                       # supersampling for the painted strip

# ---------------------------------------------------------------- glb in
def read_glb(b):
    L = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + L]); B = b[20 + L + 8:]
    def acc(i):
        a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; o = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        dt = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}[a['componentType']]; sz = np.dtype(dt).itemsize
        st = bv.get('byteStride') or n * sz
        raw = np.lib.stride_tricks.as_strided(np.frombuffer(B, np.uint8, offset=o), shape=(a['count'], n * sz), strides=(st, 1))
        r = raw.copy().view(dt)
        return r if n > 1 else r.reshape(-1)
    def img(i):
        bv = j['bufferViews'][j['images'][i]['bufferView']]; o = bv.get('byteOffset', 0)
        return Image.open(io.BytesIO(B[o:o + bv['byteLength']]))
    return j, acc, img

# ---------------------------------------------------------------- geometry
def sphere(r, ws, rings, phi0=0.0, phil=2 * math.pi):
    """three.js SphereGeometry layout around +Y at the given polar angles (rings: list of theta); returns pos, nrm, (ix, iy) grid, idx"""
    pos, nrm, grid = [], [], []
    for iy, th in enumerate(rings):
        row = []
        for ix in range(ws + 1):
            ph = phi0 + ix / ws * phil
            n = np.array([-math.cos(ph) * math.sin(th), math.cos(th), math.sin(ph) * math.sin(th)])
            row.append(len(pos)); pos.append(n * r); nrm.append(n)
        grid.append(row)
    idx = []
    for iy in range(len(rings) - 1):
        for ix in range(ws):
            a, b, c, d = grid[iy][ix + 1], grid[iy][ix], grid[iy + 1][ix], grid[iy + 1][ix + 1]
            if iy != 0 or rings[0] > 0: idx.append((a, b, d))
            if iy != len(rings) - 2 or rings[-1] < math.pi - 1e-6: idx.append((b, c, d))
    return np.array(pos), np.array(nrm), idx

def rot_to(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = float(np.dot(a, b))
    if np.linalg.norm(v) < 1e-9: return np.eye(3)
    vx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + vx + vx @ vx * (1 / (1 + c))

Y2Z = rot_to(np.array([0, 1, 0]), np.array([0, 0, 1]))
WS = 48                                      # segments round each piece

# eyeball: polar angle from +Z (its pole is the middle of the pupil), rings dense round the pupil and iris edge
BALL_RINGS = [0, 0.05, 0.1, 0.14, 0.17, 0.21, 0.26, 0.31, 0.36, 0.4, 0.43, 0.455, 0.475, 0.5, 0.55, 0.63, 0.74, 0.88, 1.04, 1.22, 1.42, 1.64, 1.95]
BALL_A, BALL_P = 1.95, 0.7                   # texture radius = R * (a / BALL_A) ** BALL_P
# lids, as the old separate lids: (tilt, edge elevation, painted band past the edge)
UP_LID, LO_LID = (0.42, 0.235, 0.085), (0.45, -0.43, 0.035)
def lid_theta(l): return l[0] + math.pi / 2 - abs(l[1])

# texture blocks in the strip (pixels in the full 1536 x 1792 map)
BALL_BOX = (0, H0, 256, 256)                 # x, y, w, h
UP_BOX, LO_BOX, SOCK_BOX = (272, H0 + 8, 1248, 72), (272, H0 + 96, 1248, 56), (272, H0 + 168, 1248, 72)

def ball_uv(a, az):
    x, y, w, h = BALL_BOX; R = w / 2 - 6; r = R * (a / BALL_A) ** BALL_P
    return (x + w / 2 + r * math.cos(az)) / W, (y + h / 2 - r * math.sin(az)) / H

def build_eye(side):
    """one eye's vertices (bind space), normals, uvs and triangles"""
    P, N, U, I = [], [], [], []
    def add(pos, nrm, uv, idx):
        o = sum(len(p) for p in P); P.append(pos); N.append(nrm); U.append(uv); I.extend([(a + o, b + o, c + o) for a, b, c in idx])
    # eyeball
    pos, nrm, idx = sphere(EYE_R, WS, BALL_RINGS)
    pos, nrm = pos @ Y2Z.T, nrm @ Y2Z.T
    uv = []
    for n in nrm:
        a = math.acos(max(-1, min(1, n[2]))); az = math.atan2(n[1], n[0]) if a > 1e-6 else 0
        uv.append(ball_uv(a, az))
    add(pos, nrm, np.array(uv), idx)
    # lids: a cap round a pole tilted back from straight up (or down); u round the cap, v from the pole to the edge
    for lid, box, upper in ((UP_LID, UP_BOX, True), (LO_LID, LO_BOX, False)):
        tilt, edge, band = lid; th = lid_theta(lid) + band; n_r = 10
        rings = [th * (k / n_r) ** 0.55 for k in range(n_r + 1)]          # (rings bunch up at the edge, where it shows)
        pos, nrm, idx = sphere(LID_R, WS, rings)
        Rm = rot_to(np.array([0, 1, 0]), np.array([0, math.cos(tilt) if upper else -math.cos(tilt), -math.sin(tilt)]))
        pos, nrm = pos @ Rm.T, nrm @ Rm.T
        x, y, w, h = box; uv = []
        for iy, t in enumerate(rings):
            for ix in range(WS + 1): uv.append(((x + 4 + ix / WS * (w - 8)) / W, (y + 4 + t / th * (h - 8)) / H))
        add(pos, nrm, np.array(uv), idx)
    # the back of the socket: the half of a wide, deep egg that lies behind the eyeball's middle
    t0 = math.acos(0.0195 / 0.03 * 1.0)
    rings = [t0 + (math.pi - t0) * k / 8 for k in range(9)]
    pos, nrm, idx = sphere(1.0, 24, rings)
    pos, nrm = pos @ Y2Z.T, nrm @ Y2Z.T
    pos = pos * np.array([0.021, 0.014, 0.03]) + np.array([0, 0, -0.0195])
    nrm = nrm / np.array([0.021, 0.014, 0.03]); nrm /= np.linalg.norm(nrm, axis=1, keepdims=True)
    x, y, w, h = SOCK_BOX; uv = []
    for iy in range(len(rings)):
        for ix in range(25): uv.append(((x + 4 + ix / 24 * (w - 8)) / W, (y + 4 + iy / 8 * (h - 8)) / H))
    add(pos, nrm, np.array(uv), idx)
    pos, nrm, uv = np.concatenate(P), np.concatenate(N), np.concatenate(U)
    # eye frame: scale, turn with the face, place on the head
    c, s = math.cos(side * EYE_TURN), math.sin(side * EYE_TURN); Ry = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    pos = (pos * EYE_SCALE) @ Ry.T + HEAD + EYE_OFF * np.array([side, 1, 1]); nrm = nrm @ Ry.T
    return pos, nrm, uv, np.array(I)

# ---------------------------------------------------------------- painting
def smooth(e0, e1, x): t = np.clip((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * t[..., None]
def col(*c): return np.array(c, np.float64) / 255.0

def paint_ball(size, skin):
    """the eyeball picture: an azimuthal map round the pupil (ball_uv), supersampled"""
    n = size * SS; R = (size / 2 - 6) * SS
    yy, xx = np.mgrid[0:n, 0:n] + 0.5; dx, dy = xx - n / 2, -(yy - n / 2)
    r = np.hypot(dx, dy); az = np.arctan2(dy, dx); a = BALL_A * np.clip(r / R, 0, 1.2) ** (1 / BALL_P)
    # direction on the ball (eye frame: +Z forward, +Y up)
    d = np.stack([np.sin(a) * np.cos(az), np.sin(a) * np.sin(az), np.cos(a)], -1); elev = np.arcsin(np.clip(d[..., 1], -1, 1))
    rng = np.random.default_rng(7)
    # sclera: warm off-white, pinker and darker toward the corners, a few faint veins out at the sides
    sc = mix(col(224, 217, 209), col(198, 172, 164), smooth(0.5, 1.45, a))
    vein = np.zeros_like(a)
    for k in range(9):
        ang0 = rng.uniform(-0.6, 0.6) + (0 if k % 2 else math.pi); w = rng.uniform(5, 9)
        wig = ang0 + 0.12 * np.sin(a * w + k)
        dist = np.abs(np.angle(np.exp(1j * (az - wig))))
        vein = np.maximum(vein, (1 - smooth(0.0, 0.025, dist)) * smooth(0.8, 1.4, a) * rng.uniform(0.25, 0.5))
    sc = mix(sc, col(190, 110, 105), vein)
    # iris: blue-grey with a little green (his photo), fibres, a darker warm collarette round the pupil and a dark limbal ring
    t = np.clip((a - 0.16) / (0.47 - 0.16), 0, 1)
    fib = np.zeros_like(a)
    for k in range(40):
        f = rng.uniform(20, 90); ph = rng.uniform(0, 6.3); amp = rng.uniform(0.3, 1.0)
        fib += amp * np.sin(az * round(f) + ph + 2.5 * t * rng.uniform(-1, 1))
    fib = fib / 40 * 2.2
    ir = mix(col(70, 96, 104), col(118, 146, 152), smooth(0.15, 0.75, t))
    ir = mix(ir, col(112, 118, 84), (1 - smooth(0.1, 0.32, t)) * 0.55)                # warm green-amber round the pupil
    ir = ir * (1 + 0.16 * fib)[..., None]
    ring = smooth(0.3, 0.33, t) * (1 - smooth(0.33, 0.38, t))                            # collarette ridge
    ir = ir * (1 - 0.14 * ring)[..., None] + 0.05 * ring[..., None]
    ir = ir * (1 - 0.6 * smooth(0.78, 1.0, t))[..., None]                                # limbal ring
    crypt = np.zeros_like(a)
    for k in range(14):
        ca, ct = rng.uniform(-math.pi, math.pi), rng.uniform(0.35, 0.8)
        crypt = np.maximum(crypt, 1 - smooth(0.0, 0.05, np.hypot(np.angle(np.exp(1j * (az - ca))) * 0.4, t - ct)))
    ir = ir * (1 - 0.25 * crypt)[..., None]
    c = mix(ir, sc, smooth(0.462, 0.482, a))                                             # (soft iris edge)
    c = mix(c, col(8, 9, 11), 1 - smooth(0.145, 0.165, a))                               # pupil
    # shading: round at the edges, and the heavy upper lid's shadow over the top of the iris
    c = c * (1 - 0.3 * smooth(0.5, 1.6, a))[..., None]
    lid = smooth(UP_LID[1] - 0.24, UP_LID[1] + 0.02, elev)
    c = c * (1 - 0.42 * lid)[..., None]
    c = c * (1 - 0.12 * smooth(LO_LID[1] + 0.12, LO_LID[1] - 0.02, elev))[..., None]    # (a little under the lower lid)
    # catchlights: a soft window up and to one side, a faint one opposite (same place in both eyes)
    def spot(el, az0, rad):
        dd = np.arccos(np.clip(d[..., 0] * math.cos(el) * math.sin(az0) + d[..., 1] * math.sin(el) + d[..., 2] * math.cos(el) * math.cos(az0), -1, 1))
        return 1 - smooth(rad * 0.55, rad, dd)
    c = mix(c, col(255, 255, 255), spot(0.13, -0.17, 0.05) * 0.95)
    c = mix(c, col(235, 240, 245), spot(-0.2, 0.2, 0.022) * 0.45)
    img = np.clip(c * 255, 0, 255).astype(np.uint8)
    return Image.fromarray(img, 'RGB').resize((size, size), Image.LANCZOS)

def paint_lid(box, lid, skin, upper):
    """a lid strip: u round the cap, v from its pole (hidden under his skin) to the painted band at its edge"""
    w, h = box[2], box[3]; n_w, n_h = w * SS, h * SS
    yy, xx = np.mgrid[0:n_h, 0:n_w] + 0.5
    th_end = lid_theta(lid) + lid[2]; th = np.clip((yy / SS - 4) / (h - 8), 0, 1) * th_end
    ph = np.clip((xx / SS - 4) / (w - 8), 0, 1) * 2 * math.pi
    past = th - lid_theta(lid)                                                           # > 0: beyond the lid's edge (the band)
    # how far round from the front of the eye: the pole's frame puts the front at phi = pi/2 (x = -cos(phi) sin, z = sin(phi) sin)
    front = np.abs(np.angle(np.exp(1j * (ph - math.pi / 2))))
    c = np.broadcast_to(skin, (n_h, n_w, 3)).copy()
    c = c * (1 - 0.08 * smooth(-0.25, 0.0, past))[..., None]                             # skin a touch darker toward the edge
    if upper:
        rng = np.random.default_rng(3); lash = np.zeros_like(ph)
        for k in range(160):
            p0 = rng.uniform(0, 2 * math.pi); lash = np.maximum(lash, (1 - smooth(0.0, 0.012, np.abs(np.angle(np.exp(1j * (ph - p0 - past * 0.6)))))) * rng.uniform(0.5, 1))
        line = smooth(-0.03, 0.012, past)
        c = mix(c, col(34, 22, 15), line * 0.95)
        c = mix(c, col(20, 13, 9), smooth(-0.005, 0.03, past) * (0.6 + 0.4 * lash))
        c = c * (1 + 0.15 * smooth(0.55, 1.1, front) * line)[..., None]                    # (thinner toward the corners)
    else:
        rim = smooth(-0.01, 0.006, past)
        c = mix(c, col(170, 104, 94), rim * 0.9)
        c = mix(c, col(214, 160, 150), (1 - smooth(0.0, 0.012, np.abs(past - 0.022))) * 0.45)     # wet line
        c = mix(c, col(70, 48, 40), smooth(-0.06, -0.012, past) * (1 - smooth(-0.012, -0.002, past)) * 0.35)   # fine lower lashes
    img = np.clip(c * 255, 0, 255).astype(np.uint8)
    return Image.fromarray(img, 'RGB').resize((w, h), Image.LANCZOS)

def eye_frame(p, side):
    """bind-space points -> the eye's own frame (unscaled: the lids' and the ball's radii apply)"""
    c, s = math.cos(side * EYE_TURN), math.sin(side * EYE_TURN); Ry = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    return ((p - HEAD - EYE_OFF * np.array([side, 1, 1])) @ Ry) / EYE_SCALE

def opening_margin(q):
    """> 0: this point (eye frame) is in front of the open eye as seen from straight ahead: the point of the lids' sphere
    behind it is between the two lids' edges (radians to the nearer edge)"""
    r2 = q[..., 0] ** 2 + q[..., 1] ** 2; inside = r2 < LID_R ** 2 * 0.995
    qn = np.stack([q[..., 0], q[..., 1], np.sqrt(np.maximum(LID_R ** 2 - r2, 1e-12))], -1) / LID_R; out = []
    for lid, upper in ((UP_LID, True), (LO_LID, False)):
        tilt = lid[0]; pole = np.array([0, math.cos(tilt) if upper else -math.cos(tilt), -math.sin(tilt)])
        cut = lid_theta(lid) + lid[2] * (0.55 if upper else 0.6)       # (his skin ends over the lash line / the wet rim)
        out.append(np.arccos(np.clip(qn @ pole, -1, 1)) - cut)
    m = np.minimum(out[0], out[1])
    return np.where(inside & (q[..., 2] > 0), m, -1.0)

def clean_openings(pos, uv, idx, base, mask):
    """the eye openings re-cut from the eyes themselves: his skin is see-through exactly where it would cover the open
    eye (between the lids' edges, seen from the front), with a soft, smooth edge; skin texels the old,
    ragged cut had opened outside that are closed again and painted from the skin round them"""
    col = np.asarray(base.convert('RGB'), np.float64).copy(); old = np.asarray(mask.convert('L').resize((W, H0), Image.BILINEAR), np.float64) / 255
    new = old.copy(); best = np.full((H0, W), np.inf); P3 = np.zeros((H0, W, 3)); near = np.zeros((H0, W), bool)
    for side in (-1, 1):
        e = HEAD + EYE_OFF * np.array([side, 1, 1])
        sel = np.all(np.linalg.norm(pos[idx] - e, axis=2) < 0.035, axis=1) & np.all(pos[idx][:, :, 2] > e[2] - 0.012, axis=1)
        for t in idx[sel]:
            A = uv[t] * np.array([W, H0]); x0, y0 = np.floor(A.min(0) - 2).astype(int); x1, y1 = np.ceil(A.max(0) + 2).astype(int)
            x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, W - 1), min(y1, H0 - 1)
            if x1 < x0 or y1 < y0: continue
            ys, xs = np.mgrid[y0:y1 + 1, x0:x1 + 1] + 0.5
            T = np.array([[A[0, 0] - A[2, 0], A[1, 0] - A[2, 0]], [A[0, 1] - A[2, 1], A[1, 1] - A[2, 1]]])
            if abs(np.linalg.det(T)) < 1e-9: continue
            Ti = np.linalg.inv(T); l0 = Ti[0, 0] * (xs - A[2, 0]) + Ti[0, 1] * (ys - A[2, 1]); l1 = Ti[1, 0] * (xs - A[2, 0]) + Ti[1, 1] * (ys - A[2, 1]); l2 = 1 - l0 - l1
            outside = -np.minimum(np.minimum(l0, l1), l2)                 # 0 inside; how far outside otherwise (in barycentric units)
            Lc = np.stack([l0, l1, l2], -1); Lc = np.clip(Lc, 0, None); Lc /= Lc.sum(-1, keepdims=True)
            p3 = Lc @ pos[t]
            win = (slice(y0, y1 + 1), slice(x0, x1 + 1)); better = outside < best[win]
            best[win] = np.where(better, outside, best[win]); P3[win] = np.where(better[..., None], p3, P3[win]); near[win] |= outside < 0.6
    near &= best < 0.6
    m = np.full((H0, W), -1.0)
    for side in (-1, 1):
        q = eye_frame(P3, side); close = np.linalg.norm(q, axis=-1) < 0.03
        m = np.where(near & close, np.maximum(m, opening_margin(q)), m)
    soft = np.clip(0.5 - m / 0.16, 0, 1)                                  # (linear across the edge: bilinear filtering keeps it smooth)
    new[near] = soft[near]
    # skin the old cut had opened that is skin again: filled in from the skin round it
    fill = near & (old < 0.5) & (new >= 0.5); good = ~(old < 0.5) & ~fill
    print('re-cut texels', int((near & (soft < 0.5)).sum()), 'closed again', int(fill.sum()), 'old holes left', int(((old < 0.5) & ~near).sum()))
    todo = fill.copy()
    for _ in range(40):
        if not todo.any(): break
        acc = np.zeros_like(col); cnt = np.zeros((H0, W))
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                g = np.roll(np.roll(good, dy, 0), dx, 1); acc += np.roll(np.roll(col, dy, 0), dx, 1) * g[..., None]; cnt += g
        ok = todo & (cnt > 0); col[ok] = acc[ok] / cnt[ok][:, None]; good |= ok; todo &= ~ok
    return Image.fromarray(np.clip(col, 0, 255).astype(np.uint8), 'RGB'), Image.fromarray(np.clip(new * 255, 0, 255).astype(np.uint8), 'L')

def skin_near_eyes(pos, uv, base):
    """his own skin colour round the eye openings (the face's vertices 4-9mm from each eye's centre)"""
    px = np.asarray(base.convert('RGB'), np.float64) / 255; cs = []
    for side in (-1, 1):
        e = HEAD + EYE_OFF * np.array([side, 1, 1]); dd = np.linalg.norm(pos - e, axis=1)
        sel = (dd > 0.016) & (dd < 0.024) & (pos[:, 2] > e[2] - 0.004)
        for u, v in uv[sel]: cs.append(px[min(H0 - 1, int(v * H0)), min(W - 1, int(u * W))])
    return np.median(np.array(cs), axis=0)

# ---------------------------------------------------------------- main
def main():
    src = sys.argv[1] if len(sys.argv) > 1 else None; out = sys.argv[2] if len(sys.argv) > 2 else 'assets/tommy.glb'
    b = open(src, 'rb').read() if src else subprocess.run(['git', 'show', SRC_REV], capture_output=True, check=True).stdout
    j, acc, img = read_glb(b)
    pr = j['meshes'][0]['primitives'][0]; at = pr['attributes']
    pos, nrm, uv, idx = acc(at['POSITION']), acc(at['NORMAL']), acc(at['TEXCOORD_0']), acc(pr['indices']).reshape(-1, 3)
    m = j['materials'][0]; tex = lambda k: j['textures'][k]['source']
    base, normal, mask = img(tex(m['pbrMetallicRoughness']['baseColorTexture']['index'])), img(tex(m['normalTexture']['index'])), img(tex(m['occlusionTexture']['index']))
    assert base.size == (W, H0) and normal.size == (W, H0), (base.size, normal.size)
    skin = skin_near_eyes(pos, uv, base)
    print('skin round the eyes', (skin * 255).round())
    base, mask = clean_openings(pos.astype(np.float64), uv.astype(np.float64), idx.astype(np.int64), base, mask)
    # old coordinates squeezed into the top of the taller map
    uv = uv.astype(np.float64).copy(); uv[:, 1] *= H0 / H
    P, N, U, I = [pos.astype(np.float64)], [nrm.astype(np.float64)], [uv], [idx.astype(np.int64)]
    o = len(pos)
    for side in (-1, 1):
        p, n_, u, i = build_eye(side); P.append(p); N.append(n_); U.append(u); I.append(i + o); o += len(p)
    pos, nrm, uv, idx = np.concatenate(P), np.concatenate(N), np.concatenate(U), np.concatenate(I)
    assert len(pos) < 65536
    print('vertices', len(pos), 'triangles', len(idx), '(eyes', len(idx) - len(I[0]), ')')
    # pictures
    col_img = Image.new('RGB', (W, H), tuple(int(x * 255) for x in skin)); col_img.paste(base.convert('RGB'), (0, 0))
    sock = np.broadcast_to(skin * np.array([0.55, 0.45, 0.45]), (SOCK_BOX[3], SOCK_BOX[2], 3))
    col_img.paste(paint_ball(BALL_BOX[2], skin), BALL_BOX[:2])
    col_img.paste(paint_lid(UP_BOX, UP_LID, skin, True), UP_BOX[:2])
    col_img.paste(paint_lid(LO_BOX, LO_LID, skin, False), LO_BOX[:2])
    col_img.paste(Image.fromarray(np.clip(sock * 255, 0, 255).astype(np.uint8), 'RGB'), SOCK_BOX[:2])
    nrm_img = Image.new('RGB', (W, H), (128, 128, 255)); nrm_img.paste(normal.convert('RGB'), (0, 0))
    mask_img = Image.new('L', (W, H), 255); mask_img.paste(mask, (0, 0))
    def enc(im, fmt, **kw): bb = io.BytesIO(); im.save(bb, fmt, **kw); return bb.getvalue()
    imgs = [('tommy_baked', 'image/jpeg', enc(col_img, 'JPEG', quality=93, subsampling=0)),
            ('tommy_eye_openings_alpha', 'image/png', enc(mask_img, 'PNG', optimize=True)),
            ('tommy_normal_threejs', 'image/jpeg', enc(nrm_img, 'JPEG', quality=92))]
    # glb out: plain (non-interleaved) buffers
    chunks, views = [], []
    def put(data, target=None):
        off = sum(len(c) for c in chunks); views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(data), **({'target': target} if target else {})})
        chunks.append(data + b'\0' * (-len(data) % 4)); return len(views) - 1
    p32, n32, u32, i16 = pos.astype(np.float32), nrm.astype(np.float32), uv.astype(np.float32), idx.astype(np.uint16).reshape(-1)
    acc_out = [{'bufferView': put(p32.tobytes(), 34962), 'componentType': 5126, 'count': len(p32), 'type': 'VEC3', 'min': p32.min(0).tolist(), 'max': p32.max(0).tolist()},
               {'bufferView': put(n32.tobytes(), 34962), 'componentType': 5126, 'count': len(n32), 'type': 'VEC3'},
               {'bufferView': put(u32.tobytes(), 34962), 'componentType': 5126, 'count': len(u32), 'type': 'VEC2'},
               {'bufferView': put(i16.tobytes(), 34963), 'componentType': 5123, 'count': len(i16), 'type': 'SCALAR'}]
    images = [{'name': nm, 'mimeType': mt, 'bufferView': put(d)} for nm, mt, d in imgs]
    bin_ = b''.join(chunks)
    g = {'asset': {'version': '2.0', 'generator': 'tools/tommy_eyes.py'}, 'scene': 0, 'scenes': [{'name': 'Scene', 'nodes': [0]}], 'nodes': [{'name': 'tommy', 'mesh': 0}],
         'meshes': [{'name': 'tommy', 'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2}, 'indices': 3, 'mode': 4, 'material': 0}]}],
         'materials': [{'name': 'tommy', 'pbrMetallicRoughness': {'roughnessFactor': 0.85, 'metallicFactor': 0, 'baseColorTexture': {'index': 0}},
                        'normalTexture': {'index': 1}, 'occlusionTexture': {'index': 2}, 'extras': {'eyeV': H0 / H, 'eyeU': (BALL_BOX[0] + BALL_BOX[2] + 8) / W}}],
         'textures': [{'source': 0, 'sampler': 0}, {'source': 2, 'sampler': 0}, {'source': 1, 'sampler': 0}], 'samplers': [{'wrapS': 10497, 'wrapT': 10497}],
         'images': images, 'accessors': acc_out, 'bufferViews': views, 'buffers': [{'byteLength': len(bin_)}]}
    js = json.dumps(g, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    glb = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bin_), 0x004E4942) + bin_
    open(out, 'wb').write(glb); print('wrote', out, len(glb), 'bytes')

if __name__ == '__main__':
    main()
