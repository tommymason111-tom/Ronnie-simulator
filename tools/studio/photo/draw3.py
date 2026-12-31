# Draws posed meshes with Blender's own renderer through a given camera
import bpy, numpy as np, math, os; from mathutils import Vector
Z = lambda P: np.c_[P[:, 0], -P[:, 2], P[:, 1]]
def start(n=8, sky=.75, ground=None):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = n; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3; sc.view_settings.view_transform = 'Standard'; sc.render.film_transparent = True; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (1, 1, 1, 1); b.inputs[1].default_value = sky
    if ground:      # (outdoors: bright from the sky, darker and a little green from the grass, so round things look round)
        t = w.node_tree; g = t.nodes.new('ShaderNodeNewGeometry'); s = t.nodes.new('ShaderNodeSeparateXYZ'); r = t.nodes.new('ShaderNodeValToRGB'); mr = t.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -1; mr.inputs[2].default_value = 1; t.links.new(g.outputs['Incoming'], s.inputs[0]); neg = t.nodes.new('ShaderNodeMath'); neg.operation = 'MULTIPLY'; neg.inputs[1].default_value = -1; t.links.new(s.outputs[2], neg.inputs[0]); t.links.new(neg.outputs[0], mr.inputs[0]); t.links.new(mr.outputs[0], r.inputs[0]); e = r.color_ramp.elements; e[0].position, e[0].color = .30, (*ground, 1); e[1].position, e[1].color = .78, (1.28, 1.30, 1.36, 1); m_ = e.new(.52); m_.color = (.80, .80, .80, 1); t.links.new(r.outputs[0], b.inputs[0])
    return sc
def material(name, path, normal=None, vc=False, strength=.6, both=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .85; b.inputs['Specular IOR Level'].default_value = .12; n = t.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(path)
    if vc: a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'c'; x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; t.links.new(n.outputs[0], x.inputs[6]); t.links.new(a.outputs[0], x.inputs[7]); t.links.new(x.outputs[2], b.inputs['Base Color'])
    else: t.links.new(n.outputs[0], b.inputs['Base Color'])
    if normal: q = t.nodes.new('ShaderNodeTexImage'); q.image = bpy.data.images.load(normal); q.image.colorspace_settings.name = 'Non-Color'; k = t.nodes.new('ShaderNodeNormalMap'); k.inputs['Strength'].default_value = strength; t.links.new(q.outputs[0], k.inputs['Color']); t.links.new(k.outputs[0], b.inputs['Normal'])
    return m
def plain(name, rgb, rough=.5, alpha=1., glass=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Alpha'].default_value = alpha; return m
def add(P, F, mat, uv=None, N=None, col=None):
    me = bpy.data.meshes.new('m'); me.from_pydata(Z(P).tolist(), [], np.asarray(F).tolist()); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); fl = np.asarray(F).ravel()
    if uv is not None: l = me.uv_layers.new(name='u'); u = uv[fl].copy(); u[:, 1] = 1 - u[:, 1]; l.data.foreach_set('uv', u.astype('f4').ravel())
    if col is not None: a = me.color_attributes.new('c', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.c_[col[fl], np.ones(len(fl))].astype('f4').ravel())
    me.materials.append(mat)
    if N is not None: me.normals_split_custom_set_from_vertices(Z(N).tolist())
    o = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(o); return o
def lights(L):
    for v, e, ang in L: l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.angle = math.radians(ang); q = bpy.data.objects.new('s', l); bpy.context.scene.collection.objects.link(q); q.rotation_euler = Vector((v[0], -v[2], v[1])).to_track_quat('Z', 'Y').to_euler()
def shoot(path, W, H, scale=1., cam=None, ortho=None):
    """cam: F, D, H, pit (rad), cx, cy in the W x H picture; ortho: (x middle, y middle, height in m, turn in degrees)"""
    sc = bpy.context.scene; c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); sc.camera = o
    if cam: c.type = 'PERSP'; c.sensor_fit = 'VERTICAL'; c.sensor_height = 24; c.lens = 24 * cam['F'] / H; c.shift_x = (W / 2 - cam['cx']) / H; c.shift_y = (cam['cy'] - H / 2) / H; o.location = (0, -cam['D'], cam['H']); o.rotation_euler = (math.pi / 2 - cam['pit'], 0, 0)
    else: a = math.radians(ortho[3]); c.type = 'ORTHO'; c.ortho_scale = ortho[2] * max(1, W / H); d = np.array([math.sin(a), -math.cos(a), 0]); r = np.array([math.cos(a), math.sin(a), 0]); o.location = r * ortho[0] + [0, 0, ortho[1]] + d * 6; o.rotation_euler = (math.pi / 2, 0, a)
    sc.render.resolution_x, sc.render.resolution_y = round(W * scale), round(H * scale); sc.render.filepath = path; bpy.ops.render.render(write_still=True)

def look(path, W, H, target, way, up, size):
    """a close look, no perspective: way points from the target to the eye (his own axes: x left, y up, z forwards)"""
    sc = bpy.context.scene; c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); sc.camera = o; c.type = 'ORTHO'; c.ortho_scale = size; z = np.array(way, float); z /= np.linalg.norm(z); x = np.cross(up, z); x /= np.linalg.norm(x); y = np.cross(z, x); q = Z(np.array([x, y, z])); from mathutils import Matrix; M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2] = q; M[:3, 3] = Z(np.array([np.array(target) + z * 1.])).ravel(); o.matrix_world = Matrix(M.tolist()); sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.filepath = path; bpy.ops.render.render(write_still=True)
