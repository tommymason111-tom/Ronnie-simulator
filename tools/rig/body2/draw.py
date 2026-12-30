# Pictures with Blender's own renderer (Cycles, on the processor): plain white, straight-on camera with no perspective, soft light.
import bpy, numpy as np, math, os
def scene(samples=24):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 3; sc.view_settings.view_transform = 'Standard'; sc.render.film_transparent = True; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .34
    return sc
def material(name, rgb=None, image=None, normal=None, rough=.75, spec=.25):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = spec
    if rgb is not None: b.inputs['Base Color'].default_value = (*rgb, 1)
    if image is not None:
        n = t.nodes.new('ShaderNodeTexImage'); n.image = image if not isinstance(image, str) else bpy.data.images.load(image); t.links.new(n.outputs[0], b.inputs['Base Color'])
    if normal is not None:
        n = t.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(normal) if isinstance(normal, str) else normal; n.image.colorspace_settings.name = 'Non-Color'; k = t.nodes.new('ShaderNodeNormalMap'); t.links.new(n.outputs[0], k.inputs['Color']); t.links.new(k.outputs[0], b.inputs['Normal'])
    return m
Z = lambda P: np.c_[P[:, 0], -P[:, 2], P[:, 1]]      # (the game's y up -> Blender's z up; the front, +z, faces -y)
def add(name, P, F, mat, uv=None, N=None, dx=0.):
    me = bpy.data.meshes.new(name); me.from_pydata((Z(np.asarray(P, float)) + [dx, 0, 0]).tolist(), [], np.asarray(F).tolist()); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    if uv is not None: l = me.uv_layers.new(name='u'); l.data.foreach_set('uv', np.asarray(uv)[np.asarray(F).ravel()].astype(np.float32).ravel())
    me.materials.append(mat)
    if N is not None: me.normals_split_custom_set_from_vertices(Z(np.asarray(N, float)).tolist())
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def camera(view, x0, x1, y0, y1, ppm, path, sky=.34, key=(2.5, -.95, 1.25, 14), fill=(.42, 1.1, .3, 50)):
    """view: front, side (his left), back, or an angle in degrees; x0..x1 across, y0..y1 up in metres"""
    sc = bpy.context.scene; a = {'front': 0, 'side': 90, 'back': 180, 'right': -90}.get(view, view); a = math.radians(a)
    for o in [o for o in sc.objects if o.type in ('CAMERA', 'LIGHT')]: bpy.data.objects.remove(o)
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); sc.camera = o
    d = np.array([math.sin(a), -math.cos(a), 0]); r = np.array([math.cos(a), math.sin(a), 0]); m = r * (x0 + x1) / 2 + [0, 0, (y0 + y1) / 2]
    o.location = m + d * 6; o.rotation_euler = (math.pi / 2, 0, a); w, h = round((x1 - x0) * ppm), round((y1 - y0) * ppm); sc.render.resolution_x, sc.render.resolution_y = w, h; sc.render.resolution_percentage = 100; c.ortho_scale = max(x1 - x0, y1 - y0)
    sc.world.node_tree.nodes['Background'].inputs[1].default_value = sky
    for e, s, ang in ((key[0], key[1:3], key[3]), (fill[0], fill[1:3], fill[3])):      # (a key light up and to the left of the camera, a soft fill)
        l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.angle = math.radians(ang); q = bpy.data.objects.new('s', l); sc.collection.objects.link(q)
        from mathutils import Vector
        v = Vector((d + r * s[0] + np.array([0, 0, s[1]])).tolist()); q.rotation_euler = v.to_track_quat('Z', 'Y').to_euler()
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)
    from PIL import Image
    im = Image.open(path).convert('RGBA'); bg = Image.new('RGBA', im.size, 'white'); bg.alpha_composite(im); bg.convert('RGB').save(path); return path
