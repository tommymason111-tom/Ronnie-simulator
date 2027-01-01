# bl.py: the bits of Blender these use: a mesh from plain arrays, a picture as a material, a camera and lights to look at things
import bpy, numpy as np, math
from mathutils import Vector
def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.render.threads_mode = 'FIXED'; import os; sc.render.threads = int(os.environ.get('THREADS', '2'))
    sc.view_settings.view_transform = 'Standard'; return sc
def yup(V): V = np.asarray(V, float); return np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1)      # (y up, facing +z -> Blender's z up, facing -y)
def mesh(name, V, F, FT=None, VT=None, mat=None, smooth=True, conv=True):
    """F: (n, 3 or 4) with a repeated corner for a triangle in a list of fours"""
    V = yup(V) if conv else np.asarray(V, float); F = np.asarray(F); me = bpy.data.meshes.new(name)
    L, start, tot, uv = [], [], [], []
    for i, f in enumerate(F.tolist()):
        n = len(f) if len(set(f)) == len(f) else 3; start.append(len(L)); tot.append(n); L += f[:n]
        if FT is not None: uv += FT[i][:n].tolist()
    me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(len(L)); me.loops.foreach_set('vertex_index', L); me.polygons.add(len(start)); me.polygons.foreach_set('loop_start', start)
    if FT is not None: u = me.uv_layers.new(name='uv'); u.data.foreach_set('uv', np.asarray(VT)[uv].ravel())
    me.update(calc_edges=True); me.validate(); me.polygons.foreach_set('use_smooth', [smooth] * len(me.polygons)); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if mat: me.materials.append(mat)
    return o
def material(name, pic=None, color=(0.8, 0.8, 0.8), rough=0.6, nrm=None, alpha=False, sss=0, spec=0.4, mult=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, K = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Specular IOR Level'].default_value = spec
    if pic:
        t = N.new('ShaderNodeTexImage'); t.image = pic if not isinstance(pic, str) else bpy.data.images.load(pic, check_existing=True); out = t.outputs[0]
        if mult: x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[7].default_value = (*mult, 1); K.new(out, x.inputs[6]); out = x.outputs[2]
        K.new(out, b.inputs['Base Color'])
        if alpha: K.new(t.outputs[1], b.inputs['Alpha'])
    if nrm: t = N.new('ShaderNodeTexImage'); t.image = nrm if not isinstance(nrm, str) else bpy.data.images.load(nrm, check_existing=True); t.image.colorspace_settings.name = 'Non-Color'; q = N.new('ShaderNodeNormalMap'); K.new(t.outputs[0], q.inputs[1]); K.new(q.outputs[0], b.inputs['Normal'])
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (1, .35, .2); b.inputs['Subsurface Scale'].default_value = .05
    return m
def lights(sc, k=1.0):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.58, 0.62, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.75 * k
    for d, e, a in (((-1.0, 1.2, -1.2), 2.6, 8), ((1.5, 0.6, -0.6), 0.8, 20)):
        l = bpy.data.lights.new('sun', 'SUN'); l.energy = e * k; l.angle = math.radians(a); o = bpy.data.objects.new('sun', l); bpy.context.collection.objects.link(o); o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler()
def shot(sc, path, at, frm, h, size=(500, 700), samples=24):
    """a flat (orthographic) picture h units high, centred on `at`, seen from direction `frm`"""
    at, frm = Vector(yup([at])[0]), Vector(yup([frm])[0]).normalized(); c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o)
    c.type = "PERSP"; c.sensor_fit = "VERTICAL"; c.angle_y = math.radians(18); d = h / 2 / math.tan(math.radians(9)); c.sensor_fit = 'VERTICAL'; o.location = at + frm * d; o.rotation_euler = (-frm).to_track_quat('-Z', 'Y').to_euler(); c.clip_end = 1e4; c.clip_start = .01
    sc.camera = o; sc.render.resolution_x, sc.render.resolution_y = size; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.render.filepath = path; sc.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)
def sheet(paths, out, cols=0):
    from PIL import Image
    im = [Image.open(p).convert('RGB') for p in paths]; cols = cols or len(im); rows = [im[i:i + cols] for i in range(0, len(im), cols)]; W = max(sum(i.width for i in r) for r in rows); H = sum(max(i.height for i in r) for r in rows)
    s = Image.new('RGB', (W, H)); y = 0
    for r in rows:
        x = 0
        for i in r: s.paste(i, (x, y)); x += i.width
        y += max(i.height for i in r)
    s.save(out, quality=90)
