# shot.py <glb> <out prefix> [samples]: front, side, back at one scale (4 px a cm... 900 x 1800 for 0.9 x 1.8 m), see-through behind him
import bpy, sys, math; from mathutils import Vector
glb, out = sys.argv[1:3]; n = int((sys.argv[3:4] or [6])[0]); bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=glb); sc = bpy.context.scene
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o.name.startswith('Icosphere'): bpy.data.objects.remove(o)
for a in bpy.data.objects:
    if a.animation_data: a.animation_data_clear()
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = n; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 2; sc.view_settings.view_transform = 'Standard'; sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .85
l = bpy.data.lights.new('s', 'SUN'); l.energy = 1.; l.angle = 1; q = bpy.data.objects.new('s', l); sc.collection.objects.link(q); q.rotation_euler = Vector((-.35, -1.2, .9)).to_track_quat('Z', 'Y').to_euler()
c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); sc.camera = o; c.type = 'ORTHO'; c.ortho_scale = 1.8; sc.render.resolution_x, sc.render.resolution_y = 450, 900
for k, d in (('front', 0), ('side', 90), ('back', 180)): a = math.radians(d); o.location = (6 * math.sin(a), -6 * math.cos(a), .87); o.rotation_euler = (math.pi / 2, 0, a); sc.render.filepath = f'{out}_{k}.png'; bpy.ops.render.render(write_still=True)
