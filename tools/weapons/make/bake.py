# FROM THE HIGH-DETAIL GUN TO THE GAME'S (docs/weapons/README.md): bake.py <gun> <work folder> [tier] [size] [samples]
# tier 0: your own gun and the shop's, its own big picture. tier 1: everybody else's, near and far, in one small picture.
# Each piece is made twice, in full and for the game; faces nobody could ever see go; what's left is laid out flat; and the
# full one's shape (its bevels, screws, grooves) and how shut-in each spot is are cast onto it. paint.py puts the surface on.
import sys, os, math, time, importlib; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, shape as S
from mathutils import Vector
from mathutils.bvhtree import BVHTree
GUN, OUT, TIER, SIZE, SPP = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]) if len(sys.argv) > 5 else 16
os.makedirs(OUT, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; G = importlib.import_module(GUN); t00 = time.time()
say = lambda *a: print(f'[{time.time() - t00:5.0f}s]', *a, flush=True)
QS = [0] if TIER == 0 else [1, 2]; S.ERR[0] = getattr(G, 'ROUND', S.ERR[0])      # (a gun with room to spare can have its curves rounder)
import common
if os.environ.get('APART'): A_ = common.apart_of(GUN); G.PIECES = [(n, f, m, A_.get(n, b), w) for n, f, m, b, w in G.PIECES]; G.BONES = {b: dict(G.BONES.get(b, {}), alone=True, apart=True) for b in dict.fromkeys(x[3] for x in G.PIECES)}

def alone_(o, was):      # (a piece made together with another leaves that one behind: it'd shade the gun from where nothing is)
    for x in set(bpy.data.objects) - was - {o}: bpy.data.objects.remove(x)
def tri(o):
    import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3], quad_method='BEAUTY', ngon_method='BEAUTY'); bm.to_mesh(o.data); bm.free()
def shade(o, ang=0.6):
    me = o.data
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=ang)
low = []      # (object, its piece's number, its bone, its quality)
for q in QS:
    S.Q = q
    for i, (name, fn, mat, bone, worst) in enumerate(G.PIECES):
        if q > worst: continue
        was = set(bpy.data.objects); o = fn(); alone_(o, was); o.name = f'L{q}_{name}'
        import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=2e-6); bm.to_mesh(o.data); bm.free(); tri(o); low.append((o, i, bone, q))
say('made for the game:', {q: sum(len(o.data.polygons) for o, _, _, k in low if k == q) for q in QS})

# ---- what can't be seen goes
def soup(objs):
    V, F = [], []
    for o in objs: n = len(V); V += [v.co.copy() for v in o.data.vertices]; F += [[n + i for i in p.vertices] for p in o.data.polygons]
    return BVHTree.FromPolygons(V, F) if F else None
rng = np.random.default_rng(5); D = rng.normal(size=(4096, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; D = [Vector(d) for d in D]
B = G.BONES; apart = lambda b: B[b].get('apart'); EXPO = {}
for q in QS:
    L = [x for x in low if x[3] == q]; still = soup([x[0] for x in L if not apart(x[2])]); own = {b: soup([x[0] for x in L if x[2] == b]) for b in {x[2] for x in L}}; gone = 0
    for o, i, bone, _ in L:
        me = o.data; kill = []; ex = np.zeros(len(me.polygons)); di = 0; alone = B[bone].get('alone'); slides = [Vector((0, 0, z)) for z in B[bone].get('z', [0])]
        for p in me.polygons:
            a, b, c = [me.vertices[k].co for k in p.vertices]; n = p.normal; m = min(40, 4 + int(p.area / 9e-6)); hit = tot = 0
            for s in range(m * 2):
                if s >= m and hit: break
                if s < 3: w = [(0.9, 0.05, 0.05), (0.05, 0.9, 0.05), (0.05, 0.05, 0.9)][s]
                elif s == 3: w = (1 / 3, 1 / 3, 1 / 3)
                else: r = rng.random(2); r1 = math.sqrt(r[0]); w = (1 - r1, r1 * (1 - r[1]), r1 * r[1])
                at = a * w[0] + b * w[1] + c * w[2] + n * 4e-5
                for k in range(10 if s < m else 24):
                    di = (di + 1) & 4095; d = D[di]; d = d if d.dot(n) > 0 else -d; tot += 1
                    if own[bone].ray_cast(at, d, 2)[0] is not None: continue
                    if not alone and apart(bone) and all(still.ray_cast(at + z, d, 2)[0] is not None for z in slides): continue
                    if not apart(bone) and still.ray_cast(at, d, 2)[0] is not None: continue
                    hit += 1
            ex[p.index] = hit / tot
            if not hit: kill.append(p.index)
        at_ = me.attributes.new('expo', 'FLOAT', 'FACE'); at_.data.foreach_set('value', ex.astype(np.float32)); gone += len(kill)
        if kill: bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[k] for k in kill], context='FACES'); bm.to_mesh(me); bm.free()
    say(f'quality {q}: {gone} faces nobody could see, gone;', sum(len(x[0].data.polygons) for x in L), 'left')
low = [x for x in low if len(x[0].data.polygons)]
# ---- and down to its share: near and far have a limit each, shared out by how big a piece is and how much shape it has
LIMIT = {1: 6800, 2: 870, **getattr(G, "LIMITS", {})}      # (a gun can ask for your own one to be held to a number too)
for q in QS:
    if q not in LIMIT: continue
    L = [x[0] for x in low if x[3] == q]; n = np.array([len(o.data.polygons) for o in L], float); ar = np.array([sum(p.area for p in o.data.polygons) for o in L]); w = n ** 0.55 * ar ** 0.45; k = 1.0; want = n
    for _ in range(60): want = np.minimum(n, np.maximum(10 if q == 1 else 4, k * w)); k *= (LIMIT[q] / want.sum()) ** 0.7
    for o, a, b in zip(L, n, want):
        if b > a * 0.97: continue
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = b / a; m.use_collapse_triangulate = True; me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.remove(m); o.data = me; tri(o)
    say(f'quality {q} down to', sum(len(o.data.polygons) for o in L))
low = [x for x in low if len(x[0].data.polygons)]

# ---- laid out flat: what's turned has its own layout (shape.py), the rest is cut where it bends; the same scale all over, less where it's out of sight
def flat(o):
    me = o.data
    if not me.uv_layers: me.uv_layers.new(name='UVMap')
    me.uv_layers[0].name = 'UVMap'
    while len(me.uv_layers) > 1: me.uv_layers.remove(me.uv_layers[-1])
    mi = np.zeros(len(me.polygons), np.int32); me.polygons.foreach_get('material_index', mi)
    if (mi != S.LATHE).any():
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; me.polygons.foreach_set('select', mi != S.LATHE); bpy.ops.object.mode_set(mode='EDIT'); bpy.context.tool_settings.mesh_select_mode = (False, False, True)
        bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0, area_weight=0.6, correct_aspect=False, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    n = len(me.loops); uv = np.zeros(n * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2).astype(np.float64); li = np.zeros(n, np.int32); me.loops.foreach_get('vertex_index', li)
    F = li.reshape(-1, 3); par = np.arange(len(F))
    def find(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    seen = {}; U = uv.reshape(-1, 3, 2); fn_ = np.zeros(len(F) * 3, np.float32); me.polygons.foreach_get('normal', fn_); fn_ = fn_.reshape(-1, 3)      # (never joined across a sharp corner: two walls facing the same way, one behind the other, would lie on top of each other)
    for f in range(len(F)):
        for k in range(3):
            a, b = k, (k + 1) % 3; e = tuple(sorted([(F[f][a], round(U[f][a][0], 5), round(U[f][a][1], 5)), (F[f][b], round(U[f][b][0], 5), round(U[f][b][1], 5))]))
            if e in seen and (mi[f] == S.LATHE or fn_[f] @ fn_[seen[e]] > 0.62): par[find(f)] = find(seen[e])
            else: seen[e] = f
    root = np.array([find(f) for f in range(len(F))]); co = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); P = co.reshape(-1, 3)[F]; A = 0.5 * np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1)
    Au = 0.5 * np.abs((U[:, 1, 0] - U[:, 0, 0]) * (U[:, 2, 1] - U[:, 0, 1]) - (U[:, 1, 1] - U[:, 0, 1]) * (U[:, 2, 0] - U[:, 0, 0])); ex = np.zeros(len(F), np.float32); me.attributes['expo'].data.foreach_get('value', ex); piece = G.PIECES[int(o['pi'])]
    for r in np.unique(root):
        m = root == r; k = math.sqrt(A[m].sum() / max(Au[m].sum(), 1e-12)); e = float((ex[m] * A[m]).sum() / max(A[m].sum(), 1e-12)); k *= 0.35 if e < 0.05 else 0.6 if e < 0.13 else 1; k *= G.DENSITY.get(piece[0], 1) if hasattr(G, 'DENSITY') else 1
        if o.name.startswith('L2_'): k *= 0.5
        c = U[m].reshape(-1, 2).mean(0); U[m] = (U[m] - c) * k + np.array([(r * 0.37) % 3, (r * 0.73) % 3])
    me.uv_layers[0].data.foreach_set('uv', U.astype(np.float32).ravel())
for o, i, _, _ in low: o['pi'] = i; flat(o)
import fit
AU = []; AF = []; base = 0
for o, *_ in low:
    me = o.data; n = len(me.loops); uv = np.zeros(n * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); li = np.zeros(n, np.int32); me.loops.foreach_get('vertex_index', li); uv = uv.reshape(-1, 2).astype(np.float64)
    ids = np.unique(np.concatenate([li[:, None], np.round(uv * 1e5).astype(np.int64)], 1), axis=0, return_inverse=True)[1].reshape(-1); AF.append(ids.reshape(-1, 3) + base); base += ids.max() + 1; AU.append(uv.reshape(-1, 3, 2))
NU, _ = fit.pack(np.concatenate(AU), fit.islands(np.concatenate(AF)), SIZE if TIER == 0 else 512, 5 if TIER == 0 else 4, 1024 if TIER == 0 and SIZE > 1024 else 512, say, OUT, 0.68 if TIER == 0 else 0.5); c = 0
for o, *_ in low: n = len(o.data.polygons); o.data.uv_layers[0].data.foreach_set('uv', NU[c:c + n].astype(np.float32).ravel()); c += n
say('laid out')

# ---- the game's shapes, out as plain numbers
geo = {k: [] for k in ('P', 'N', 'UV', 'piece', 'q', 'expo')}
for o, i, bone, q in low:
    shade(o); m = o.modifiers.new('w', 'WEIGHTED_NORMAL'); m.keep_sharp = True; m.weight = 60; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='w'); me = o.data
    n = len(me.loops); li = np.zeros(n, np.int32); me.loops.foreach_get('vertex_index', li); co = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); nr = np.zeros(n * 3, np.float32); me.corner_normals.foreach_get('vector', nr); uv = np.zeros(n * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv)
    assert n == len(me.polygons) * 3; geo['P'].append(co.reshape(-1, 3)[li].reshape(-1, 3, 3)); geo['N'].append(nr.reshape(-1, 3, 3)); geo['UV'].append(uv.reshape(-1, 3, 2)); geo['piece'].append(np.full(n // 3, i)); geo['q'].append(np.full(n // 3, q)); ex = np.zeros(n // 3, np.float32); me.attributes['expo'].data.foreach_get('value', ex); geo['expo'].append(ex)
geo = {k: np.concatenate(v) for k, v in geo.items()}; A3 = 0.5 * np.linalg.norm(np.cross(geo['P'][:, 1] - geo['P'][:, 0], geo['P'][:, 2] - geo['P'][:, 0]), axis=1).sum(); U = geo['UV']; Au = 0.5 * np.abs((U[:, 1, 0] - U[:, 0, 0]) * (U[:, 2, 1] - U[:, 0, 1]) - (U[:, 1, 1] - U[:, 0, 1]) * (U[:, 2, 0] - U[:, 0, 0]))
big = geo['expo'] > 0.2; a3 = 0.5 * np.linalg.norm(np.cross(geo['P'][:, 1] - geo['P'][:, 0], geo['P'][:, 2] - geo['P'][:, 0]), axis=1); perM = math.sqrt(Au[big].sum() / a3[big].sum()); say(f'{len(U)} triangles, {A3 * 1e4:.0f} cm2, {Au.sum() * 100:.0f}% of the picture used, {1000 / (perM * SIZE):.3f} mm a dot')
np.savez(os.path.join(OUT, f'geo{TIER}.npz'), **geo, perM=perM)
if os.environ.get('NOBAKE'): sys.exit()

# ---- the full-detail ones, and the casting
S.Q = -1; high = {}
for i, (name, fn, mat, bone, worst) in enumerate(G.PIECES):
    was = set(bpy.data.objects); o = fn(); alone_(o, was); o.name = 'H_' + name; tri(o); shade(o, 0.5); high[i] = o
say('in full:', sum(len(o.data.polygons) for o in high.values()), 'triangles')
def material(kind):
    m = bpy.data.materials.new(kind); m.use_nodes = True; N = m.node_tree.nodes; K = m.node_tree.links; N.clear(); out = N.new('ShaderNodeOutputMaterial')
    if kind == 'normal':
        b = N.new('ShaderNodeBsdfDiffuse'); v = N.new('ShaderNodeBevel'); v.samples = 12; v.inputs['Radius'].default_value = 0.00035; K.new(v.outputs[0], b.inputs['Normal']); K.new(b.outputs[0], out.inputs['Surface'])
    else:
        e = N.new('ShaderNodeEmission'); c = N.new('ShaderNodeCombineColor')
        for k, (dist, inside, local) in enumerate(((0.0016, True, True), (0.0045, False, False), (0.045, False, False))): a = N.new('ShaderNodeAmbientOcclusion'); a.samples = 8; a.inside = inside; a.only_local = local or bool(os.environ.get('APART')); a.inputs['Distance'].default_value = dist; K.new(a.outputs['AO'], c.inputs[k])
        K.new(c.outputs[0], e.inputs['Color']); K.new(e.outputs[0], out.inputs['Surface'])
    return m
MN, MA = material('normal'), material('ao')
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False; sc.cycles.use_adaptive_sampling = False; sc.render.bake.margin = 0; sc.render.use_persistent_data = True
w = bpy.data.worlds.new('w'); sc.world = w
def image(name): im = bpy.data.images.new(name, SIZE, SIZE, alpha=False, float_buffer=True, is_data=True); return im
imN, imA = image('N'), image('A'); ML = bpy.data.materials.new('low'); ML.use_nodes = True; TN = ML.node_tree.nodes.new('ShaderNodeTexImage'); ML.node_tree.nodes.active = TN
for o, *_ in low: o.data.materials.clear(); o.data.materials.append(ML); o.hide_render = True; o.data.polygons.foreach_set('material_index', np.zeros(len(o.data.polygons), np.int32))
def phase(bone): a = B[bone].get('alone'); return 3 if a == 3 else 2 if a else 1 if apart(bone) else 0
def seen(ph):
    for i, o in high.items(): p = phase(G.PIECES[i][3]); o.hide_render = not ((ph == 0 and p == 0) or (ph == 1 and p < 2) or (ph == 2 and p == 2) or (ph == 3 and p == 3))      # (3: what slides out of something that's on its own itself)
# pieces that are nowhere near each other go in one turn
def boxof(o): c = [Vector(v) for v in o.bound_box]; return np.array([min(v[k] for v in c) for k in range(3)]) - 0.004, np.array([max(v[k] for v in c) for k in range(3)]) + 0.004
def turns(L):
    T = []
    for x in L:
        b = boxof(high[x[1]])
        for t in T:
            if all((b[0] > c[1]).any() or (b[1] < c[0]).any() for c in t[1]): t[0].append(x); t[1].append(b); break
        else: T.append(([x], [b]))
    return [t[0] for t in T]
import bmesh
def cast(kind, im, M, spp):
    TN.image = im; sc.cycles.samples = spp
    for o in high.values(): o.data.materials.clear(); o.data.materials.append(M); o.data.materials.append(M)
    for q in QS:
        ce, mr = {0: (0.0007, 0.0016), 1: (0.0030, 0.0090), 2: (0.006, 0.016)}[q]; sc.render.bake.cage_extrusion = ce; sc.render.bake.max_ray_distance = mr
        for ph in (0, 1, 2, 3):
            L = [x for x in low if x[3] == q and phase(x[2]) == ph]
            if not L: continue
            seen(ph)
            for T in turns(L):
                # (one shape to cast onto at a time: these ones, for this turn, as one)
                bpy.ops.object.select_all(action='DESELECT'); bm = bmesh.new()
                for x in T: bm.from_mesh(x[0].data); high[x[1]].select_set(True)
                me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); me.materials.append(ML); o = bpy.data.objects.new('t', me); sc.collection.objects.link(o); o.hide_render = False; o.select_set(True); bpy.context.view_layer.objects.active = o
                bpy.ops.object.bake(type='NORMAL' if kind == 'n' else 'EMIT', normal_space='OBJECT', use_selected_to_active=True, use_clear=False, cage_extrusion=ce, max_ray_distance=mr, margin=0, target='IMAGE_TEXTURES'); bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
        say(kind, 'quality', q, 'cast')
    a = np.zeros(SIZE * SIZE * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(SIZE, SIZE, 4)[:, :, :3].astype(np.float16)
np.save(os.path.join(OUT, f'N{TIER}.npy'), cast('n', imN, MN, max(4, SPP))); np.save(os.path.join(OUT, f'A{TIER}.npy'), cast('a', imA, MA, SPP)); say('done')
