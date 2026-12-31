# THE CHECKS FOR ANYBODY'S WALKING BODY (README.md says when):
#   python3 tools/rig/body/checks.py pictures <who> <folder>      their own pictures out of the game's model: <folder>/orig_1.jpg (skin and clothes) and orig_0.jpg (relief), for original.py
#   python3 tools/rig/body/checks.py hung  <who> <folder with <who>_stands.json> <body .pkl>    their original's arms hung exactly as the new body's: how far down each reaches, cm. The arm's length is judged by this and nothing else
#   python3 tools/rig/body/checks.py look  <body .pkl> <out.png>      a plain grey drawing, front, side and back, in seconds (works on SHAPE='s file, before any painting)
#   python3 tools/rig/body/checks.py bend  <body .pkl> <out.png>      the same, caught in mid-stride with bent elbows: tears and dents show here
#   python3 tools/rig/body/checks.py close <body .glb> <out.jpg> ["((x, height, size, degrees), ...)"]      eight close pictures of the skin, a minute (metres; degrees round them, 0 the front)
import sys, os, math, pickle, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
VIEWS = ((.24, .80, .26, 75), (.19, 1.14, .40, 20), (-.19, 1.14, .40, -20), (.09, .10, .26, 40), (.09, .45, .34, 10), (0, 1.42, .30, 20), (-.09, .30, .40, 180), (0, 1.25, .60, 180))      # (hand, both arms, ankle, knee, neck, calves, back)
def turn(a, b):
    from body import unit
    a, b = unit(a), unit(b); v = np.cross(a, b); K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + a @ b)
def hung(who, folder, pk):
    from original import Original; from arms import stood; import body
    O = Original(f'{folder}/{who}_stands.json'); w = pickle.load(open(pk, 'rb')); at = stood(w); Q, W, BN = w['Q'], w['m']['W'], w['BN']; low = Q[:, 1].min(); cm = lambda v: np.round(100 * np.asarray(v), 1).tolist(); long = lambda a, b, c: round(100 * float(np.linalg.norm(b - a) + np.linalg.norm(c - b)), 1); F = ('index', 'middle', 'ring', 'little')
    for s in 'lr':
        a, b, c = (O.J[f'{k}_{s}'] for k in ('upperarm', 'forearm', 'hand')); n = [at[f'{k}_{s}'] for k in ('upperarm', 'forearm', 'hand')]; R = turn(b - a, n[1] - n[0]); e, h = (a + R @ (v - a) for v in (b, c)); R2 = turn(h - e, n[2] - n[1]); up = O.of('upperarm', '_' + s)[:, None]; lo = O.of(('forearm', 'hand', 'thumb', *F), '_' + s)[:, None]
        A = a + (O.Q - a) @ R.T; B = e + (A - e) @ R2.T; P = O.Q * (1 - up - lo) + A * up + B * lo; f = O.of(F, '_' + s) > .6; g = W[:, [i for i, k in enumerate(BN) if k.startswith(F) and k.endswith('_' + s)]].sum(1) > .6
        print(s, '| whole arm', long(a, b, c), 'new', long(*n), '| shoulder joint from the middle', round(abs(100 * a[0]), 1), 'new', round(abs(100 * n[0][0]), 1), '| wrist up', cm((e + R2 @ (h - e))[1]), 'new', cm(n[2][1] - low), '| fingertips up', cm(P[f][:, 1].min()), 'new', cm(Q[g][:, 1].min() - low))
def draw(w, out, pp=520., W_=500, H_=960):      # (pp: dots a metre)
    from body import V3, unit, facing; from PIL import Image
    m, Q = w['m'], w['Q'] - [0, w['Q'][:, 1].min(), 0]; F = m['F']; N = facing(m, Q); tone = dict(trunks=.45, fill=.3, leg=.8, join=.8, head=.92, hand=.95, sock=1., shoe=1.); T = np.array([tone.get(t, .87) for t in m['tag'].astype(str)]); o = []
    for ax, dp in ((V3(1, 0, 0), V3(0, 0, 1)), (V3(0, 0, -1), V3(1, 0, 0)), (V3(-1, 0, 0), V3(0, 0, -1))):
        x = Q @ ax * pp + W_ / 2; y = H_ - 10 - Q[:, 1] * pp; z = Q @ dp; sh = np.clip(N @ unit(dp - .45 * ax + V3(0, .5, 0)), 0, 1) * .75 + .25; img = np.ones((H_, W_)); zb = np.full((H_, W_), -9.)
        for i in np.where(N[F].mean(1) @ dp > -.2)[0]:
            f = F[i]; px, py = x[f], y[f]; x0, x1, y0, y1 = int(max(px.min(), 0)), int(min(px.max() + 1, W_ - 1)), int(max(py.min(), 0)), int(min(py.max() + 1, H_ - 1)); d = (px[1] - px[0]) * (py[2] - py[0]) - (px[2] - px[0]) * (py[1] - py[0])
            if x1 < x0 or y1 < y0 or abs(d) < 1e-9: continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); b = ((gx - px[0]) * (py[2] - py[0]) - (px[2] - px[0]) * (gy - py[0])) / d; c = ((px[1] - px[0]) * (gy - py[0]) - (gx - px[0]) * (py[1] - py[0])) / d; a = 1 - b - c; k = (a >= -.02) & (b >= -.02) & (c >= -.02); zz = a * z[f[0]] + b * z[f[1]] + c * z[f[2]]; sl = np.s_[y0:y1 + 1, x0:x1 + 1]; k &= zz > zb[sl]; zb[sl] = np.where(k, zz, zb[sl]); img[sl] = np.where(k, (a * sh[f[0]] + b * sh[f[1]] + c * sh[f[2]]) * T[i], img[sl])
        o.append(img)
    Image.fromarray((np.hstack(o) * 255).clip(0, 255).astype(np.uint8)).save(out)
def bend(w):
    from body import about, posed, unit; from arms import stood
    at, PA, T = stood(w), w['PA'], dict(w['T']); down = lambda n: [n] + [c for k in PA if PA[k] == n for c in down(k)]
    def by(n, deg):
        p = (T[n] @ np.r_[w['J'][n], 1])[:3]; t = np.radians(deg); R = about(p, np.array([[1, 0, 0], [0, np.cos(t), -np.sin(t)], [0, np.sin(t), np.cos(t)]]))
        for c in down(n): T[c] = R @ T[c]
    for s, h, k, a, e in (('l', -35, 55, 30, -35), ('r', 25, 35, -35, -95)): by('thigh_' + s, h); by('shin_' + s, k); by('upperarm_' + s, a); by('forearm_' + s, e)
    return dict(w, T=T, Q=posed(w['m'], w['BN'], T))
def close(glb, out, views=VIEWS, n=560):
    import bpy; from mathutils import Vector; from PIL import Image
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=glb); sc = bpy.context.scene; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type == 'MESH' and o.name.startswith('Icosphere')]; [o.animation_data_clear() for o in bpy.data.objects if o.animation_data]
    r = sc.render; r.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 2; sc.view_settings.view_transform = 'Standard'; r.threads_mode = 'FIXED'; r.threads = 2; r.resolution_x = r.resolution_y = n; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background'].inputs; b[0].default_value = (1, 1, 1, 1); b[1].default_value = .6
    l = bpy.data.lights.new('s', 'SUN'); l.energy = 1.9; l.angle = .6; q = bpy.data.objects.new('s', l); sc.collection.objects.link(q); q.rotation_euler = Vector((-.7, -1., 1.)).to_track_quat('Z', 'Y').to_euler(); c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); sc.camera = o; c.type = 'ORTHO'; im = Image.new('RGB', (n * 4, n * ((len(views) + 3) // 4)))
    for i, (x, z, s, d) in enumerate(views): t = math.radians(d); c.ortho_scale = s; o.location = Vector((x + 4 * math.sin(t), -4 * math.cos(t), z)); o.rotation_euler = (math.pi / 2, 0, t); r.filepath = f'{out}_{i}.png'; bpy.ops.render.render(write_still=True); im.paste(Image.open(r.filepath).convert('RGB'), (n * (i % 4), n * (i // 4))); os.remove(r.filepath)
    im.save(out, quality=92)
if __name__ == '__main__':
    do, a = sys.argv[1], sys.argv[2:]
    if do == 'pictures': import skin; os.makedirs(a[1], exist_ok=True); [open(f'{a[1]}/orig_{i}.jpg', 'wb').write(b) for i, b in enumerate(skin.load_glb(f'{HERE}/../../../assets/squad/{a[0]}_rig.glb')['images'])]
    elif do == 'hung': hung(*a)
    elif do == 'close': close(a[0], a[1], eval(a[2], {}) if len(a) > 2 else VIEWS)
    else: w = pickle.load(open(a[0], 'rb')); draw(bend(w), a[1], W_=800) if do == 'bend' else draw(w, a[1])
