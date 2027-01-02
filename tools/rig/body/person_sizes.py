# ANYBODY'S NEW BODY AGAINST THEIR ORIGINAL: python3 tools/rig/body/person_sizes.py <who> <body .pkl> <body .glb> <the original's .glb, standing (original.py)> <folder with <who>_stands.json> <out.jpg>
# The same numbers off both, printed side by side, then a sheet: front, side and back with the original's outline in green. (Its arms are held away from it and bent, so theirs isn't where a hanging arm is; the numbers are what to go by there.)
import sys, os, math, pickle, re, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
who, pk, new, orig, X, out = sys.argv[1:7]; H, W, PX = 1.94, 1.02, 520
def shots(glb, pre, n=20):
    import bpy; from mathutils import Vector
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=glb); sc = bpy.context.scene; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type == 'MESH' and o.name.startswith('Icosphere')]; [a.animation_data_clear() for a in bpy.data.objects if a.animation_data]
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = n; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 2; sc.view_settings.view_transform = 'Standard'; sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background'].inputs; b[0].default_value = (1, 1, 1, 1); b[1].default_value = .85; l = bpy.data.lights.new('s', 'SUN'); l.energy = 1.; l.angle = 1; q = bpy.data.objects.new('s', l); sc.collection.objects.link(q); q.rotation_euler = Vector((-.35, -1.2, .9)).to_track_quat('Z', 'Y').to_euler()
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); sc.camera = o; c.type = 'ORTHO'; c.ortho_scale = H; sc.render.resolution_x, sc.render.resolution_y = round(W * PX), round(H * PX)
    for k, d in (('front', 0), ('side', 90), ('back', 180)): a = math.radians(d); o.location = (6 * math.sin(a), -6 * math.cos(a), H / 2 - .04); o.rotation_euler = (math.pi / 2, 0, a); sc.render.filepath = f'{pre}_{k}.png'; bpy.ops.render.render(write_still=True)
def sheet(a_, b_):
    from PIL import Image, ImageDraw, ImageFont
    f = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', n); w, h = round(W * PX), round(H * PX); K = 3 / 2; w2, h2 = round(w * K), round(h * K); o = Image.new('RGB', (3 * w2, h2 + 100), 'white'); d = ImageDraw.Draw(o)
    for i, v in enumerate(('front', 'side', 'back')):
        a, b = (Image.open(f'{p}_{v}.png').convert('RGBA').resize((w2, h2), Image.LANCZOS) for p in (a_, b_)); im = Image.new('RGBA', a.size, 'white'); im.alpha_composite(a); p = np.asarray(im.convert('RGB')).copy(); g = np.asarray(b.getchannel('A')) > 128; e = np.zeros_like(g)
        for r in (1, 2):
            for ax in (0, 1): e |= g & ~(np.roll(g, r, ax) & np.roll(g, -r, ax))
        p[e] = (0, 190, 60); o.paste(Image.fromarray(p), (w2 * i, 56)); d.text((w2 * i + w2 // 2, h2 + 76), v.capitalize(), font=f(26), fill=(40, 40, 40), anchor='mm')
    d.text((24, 14), f'{who.title()}: the new body. Green line: the original model, dressed', font=f(28), fill=(40, 40, 40)); o.save(out, quality=90); print(out)
if __name__ == '__main__':
    import original as O; from arms import stood
    o = O.Original(f'{X}/{who}_stands.json'); w = pickle.load(open(pk, 'rb')); BN, wt = w['BN'], w['m']['W']; rx = lambda names, s: [i for i, b in enumerate(BN) if b.startswith(names) and b.endswith(s)]; low = w['Q'][:, 1].min(); at = {k: v - [0, low, 0] for k, v in stood(w).items()}
    a, b = O.sizes(o.Q, o.F, o.of, o.J), O.sizes(w['Q'] - [0, low, 0], w['m']['F'], lambda n, s: wt[:, rx(n, s)].sum(1), at)
    for k in a: print(k, a[k], '| new', b[k]) if not isinstance(a[k], dict) else [print('  ', k, q, a[k][q], '| new', b[k][q]) for q in a[k]]
    T = os.path.dirname(out) + f'/_{who}'; shots(new, T + '_new'); shots(orig, T + '_orig'); sheet(T + '_new', T + '_orig'); [os.remove(f'{T}_{n}_{v}.png') for n in ('new', 'orig') for v in ('front', 'side', 'back')]
