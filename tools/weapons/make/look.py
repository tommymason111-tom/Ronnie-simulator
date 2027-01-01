# A quick look at a gun's shape while it's being made (Blender's own light, no pictures on it): look.py <gun> <out.png> [q] [az el zoom tx ty tz] ...
import sys, os, math, importlib; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, shape as S
from mathutils import Vector
gun, out, q = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 0
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; S.Q = q; G = importlib.import_module(gun)
COL = {'anod': (.03, .031, .034), 'anod2': (.04, .04, .043), 'poly': (.055, .06, .045), 'poly2': (.03, .03, .03), 'polyM': (.02, .02, .02), 'phos': (.06, .06, .062), 'park': (.07, .07, .072), 'bolt': (.35, .35, .35), 'bare': (.4, .4, .4), 'bright': (.5, .5, .5), 'rubber': (.012, .012, .012), 'brass': (.6, .4, .12), 'copper': (.5, .22, .12), 'optic': (.022, .022, .024), 'glassF': (.02, .05, .09), 'glassB': (.02, .05, .09)}
mats = {}; tot = 0; only = os.environ.get('ONLY', '').split(',') if os.environ.get('ONLY') else None
for name, fn, mat, bone, worst in G.PIECES:
    if q > worst or (only and name not in only): continue
    o = fn(); o.name = name; me = o.data; me.calc_loop_triangles(); n = len(me.loop_triangles); tot += n
    if os.environ.get('SAY'): print(f'{name:12s} {n}')
    bad = sum(1 for e in me.edges if 0) 
    if mat not in mats:
        m = bpy.data.materials.new(mat); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*COL.get(mat, (.05, .05, .055)), 1); b.inputs['Metallic'].default_value = 1 if mat in ('bolt', 'bare', 'bright', 'brass', 'copper') else 0; b.inputs['Roughness'].default_value = 0.42
        v = m.node_tree.nodes.new('ShaderNodeBevel'); v.inputs['Radius'].default_value = 0.0004; v.samples = 4; m.node_tree.links.new(v.outputs['Normal'], b.inputs['Normal']); mats[mat] = m
    me.materials.clear(); me.materials.append(mats[mat]); me.materials.append(mats[mat])
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=0.55)
print('triangles', tot)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.35, .4, .48, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.7
def area(loc, size, e):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.size = size; o = bpy.data.objects.new('a', l); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector((0, 0.05, -0.1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
area((0.9, 1.5, 0.4), 0.5, 22); area((-1.2, 0.9, -0.9), 0.4, 18); area((-0.6, 0.5, 1.4), 0.8, 12); area((1.3, 0.1, -0.5), 0.7, 8)
sc.render.engine = 'CYCLES'; sc.cycles.samples = int(os.environ.get('SPP', 24)); sc.cycles.use_denoising = True; sc.cycles.device = 'CPU'; sc.render.resolution_x, sc.render.resolution_y = [int(v) for v in os.environ.get('SIZE', '1400x620').split('x')]; sc.view_settings.view_transform = 'AgX'
views = sys.argv[4:] or ['-90,4,0.95,0,0.02,-0.13', '90,4,0.95,0,0.02,-0.13']
for i, v in enumerate(views):
    az, el, wd, tx, ty, tz = [float(x) for x in v.split(',')]; cam = bpy.data.cameras.new('c'); cam.lens = 85; c = bpy.data.objects.new('c', cam); sc.collection.objects.link(c); a, e = math.radians(az), math.radians(el); d = wd * 85 / 36
    dv = Vector((math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e))); c.location = Vector((tx, ty, tz)) + dv * d
    z = dv; x = Vector((0, 1, 0)).cross(z).normalized(); y = z.cross(x); from mathutils import Matrix; c.matrix_world = Matrix(((x.x, y.x, z.x, c.location.x), (x.y, y.y, z.y, c.location.y), (x.z, y.z, z.z, c.location.z), (0, 0, 0, 1)))
    sc.camera = c; cam.clip_start = 0.01; sc.render.filepath = out.replace('.png', f'_{i}.png'); bpy.ops.render.render(write_still=True)
