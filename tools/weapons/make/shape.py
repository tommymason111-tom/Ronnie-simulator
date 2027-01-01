# THE GUN MAKER'S SHAPES (docs/weapons/README.md): what every gun's pieces are cut from, in Blender (run as a Python module, no window).
# Gun space throughout, in metres, as the game has it: +x right, +y up, -z down the barrel, the origin on the grip.
# Every shape is asked for at a quality q: -1 the high-detail one (only ever baked from), 0 your own gun, 1 near, 2 far.
import bpy, bmesh, math
from mathutils import Vector, Matrix, Euler

Q = 0            # (the quality being made now: set by make.py)
LATHE = 1        # (a face's material slot: 1 = the side of something turned, whose picture's laid out round it)

def seg(hi, a, b=None, c=None):
    """how many steps, by quality"""
    return hi if Q < 0 else a if Q == 0 else (b if b is not None else max(3, a // 2)) if Q == 1 else (c if c is not None else max(3, a // 4))

ERR = {-1: 0.000004, 0: 0.00006, 1: 0.0003, 2: 0.0011}      # (how far a curve may be from the true one, metres)
def steps(r, turn=2 * math.pi, lo=None):
    """how many straight bits make a bend of this radius look round"""
    e = ERR[Q]; a = 2 * math.acos(max(-1, 1 - e / r)) if r > e else math.pi; n = math.ceil(abs(turn) / max(a, 0.045) - 1e-6); return max(lo if lo is not None else 1, n)

def obj(me, name='p'):
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    while len(me.materials) < 2: me.materials.append(None)
    return o

def tidy(bm):      # (bends that met in the middle leave corners in all but the same place, and a cut through those goes wrong)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=3e-6); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
def from_bm(bm, name='p'):
    tidy(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return obj(me, name)

def place(o, at=(0, 0, 0), rot=(0, 0, 0)):
    o.data.transform(Matrix.Translation(Vector(at)) @ Euler(rot, 'XYZ').to_matrix().to_4x4()); return o

def rounded(pts, k=None):
    """an outline's corners rounded: each point is (a, b[, r])"""
    out = []; n = len(pts)
    for i, p in enumerate(pts):
        P = Vector(p[:2]); r = p[2] if len(p) > 2 else 0
        if r <= 0: out.append(P); continue
        A = Vector(pts[i - 1][:2]) - P; B = Vector(pts[(i + 1) % n][:2]) - P; la, lb = A.length, B.length
        if la < 1e-9 or lb < 1e-9: continue
        A /= la; B /= lb; c = max(-1, min(1, A.dot(B))); th = math.acos(c)
        if th > math.pi - 0.02: out.append(P); continue
        d = min(r / math.tan(th / 2), la * 0.499, lb * 0.499); rr = d * math.tan(th / 2); turn = math.pi - th
        m = k or steps(rr, turn); C = P + (A + B).normalized() * (rr / math.sin(th / 2))
        s, e = P + A * d - C, P + B * d - C; a0 = math.atan2(s.y, s.x); a1 = math.atan2(e.y, e.x); da = (a1 - a0 + math.pi) % (2 * math.pi) - math.pi
        for j in range(m + 1): a = a0 + da * j / m; out.append(C + Vector((math.cos(a), math.sin(a))) * rr)
    res = []
    for p in out:
        if not res or (p - res[-1]).length > 2e-6: res.append(p)
    if (res[0] - res[-1]).length < 2e-6: res.pop()
    return res

def _prism(pts2, w, to3, b=0, bs=None):
    """an outline pushed through a width, its rim bevelled by b"""
    bm = bmesh.new(); h = w / 2; bb = min(b, h * 0.98)
    vs = [bm.verts.new(to3(p.x, p.y, -h)) for p in pts2]; f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f]); top = [g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)]
    d = Vector(to3(0, 0, h)) - Vector(to3(0, 0, -h)); bmesh.ops.translate(bm, verts=top, vec=d)
    bm.faces.ensure_lookup_table(); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bb > 0:
        caps = [f for f in bm.faces if len(f.verts) == len(pts2)] if len(pts2) != 4 else [f for f in bm.faces if abs(f.normal.dot(d.normalized())) > 0.99]
        es = list({e for f in caps for e in f.edges}); bmesh.ops.bevel(bm, geom=es, offset=bb, segments=bs or seg(5, 2, 1, 1), profile=0.5, affect='EDGES', clamp_overlap=True)
    return from_bm(bm)

def ext(pts, w, x=0, b=0, bs=None):
    """a side view (z, y[, r]) pushed across the gun, w wide, centred on x"""
    return _prism(rounded(pts), w, lambda a, c, t: (t + x, c, a), b, bs)
def runz(pts, z0, z1, b=0, bs=None):
    """a cross-section (x, y[, r]) run along the gun from z0 to z1"""
    m = (z0 + z1) / 2; return _prism(rounded(pts), abs(z1 - z0), lambda a, c, t: (a, c, t + m), b, bs)
def plan(pts, y0, y1, b=0, bs=None):
    """a shape from above (x, z[, r]) from y0 up to y1"""
    m = (y0 + y1) / 2; return _prism(rounded(pts), abs(y1 - y0), lambda a, c, t: (a, t + m, c), b, bs)
def box(sx, sy, sz, at=(0, 0, 0), rot=(0, 0, 0), b=0, bs=None):
    return place(_prism([Vector(p) for p in ((-sz / 2, -sy / 2), (sz / 2, -sy / 2), (sz / 2, sy / 2), (-sz / 2, sy / 2))], sx, lambda a, c, t: (t, c, a), b, bs), at, rot) if not b else place(_allbev(sx, sy, sz, b, bs), at, rot)
def _allbev(sx, sy, sz, b, bs):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, verts=bm.verts, vec=(sx, sy, sz))
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(b, min(sx, sy, sz) * 0.49), segments=bs or seg(4, 2, 1, 1), profile=0.5, affect='EDGES', clamp_overlap=True); return from_bm(bm)
def hull(points, b=0, bs=None):
    """the tightest skin round some points: wedges, lugs, tapered blocks"""
    bm = bmesh.new(); [bm.verts.new(p) for p in points]; r = bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.delete(bm, geom=list({g for g in r['geom_interior'] + r['geom_unused'] if isinstance(g, bmesh.types.BMVert) and g.is_valid}), context='VERTS')
    bmesh.ops.dissolve_limit(bm, angle_limit=0.02, verts=bm.verts, edges=bm.edges)
    if b: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=b, segments=bs or seg(4, 2, 1, 1), profile=0.5, affect='EDGES', clamp_overlap=True)
    return from_bm(bm)

AX = {'z': Matrix.Identity(3), 'x': Matrix(((0, 0, 1), (0, 1, 0), (-1, 0, 0))), 'y': Matrix(((1, 0, 0), (0, 0, 1), (0, -1, 0)))}
def lathe(prof, at=(0, 0, 0), axis='z', n=None, rot=(0, 0, 0), ring=False, start=0.0):
    """something turned: its profile (radius, along[, corner]) spun round the axis. ring: a band with a hole down it (the profile's closed)"""
    P = rounded(prof) if ring else _open(prof); R = max(p[0] for p in prof); n = n or steps(R, lo={-1: 32, 0: 10, 1: 6, 2: 5}[Q])
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); rings = []
    for p in P:
        if p.x < 1e-7: rings.append([bm.verts.new((0, 0, p.y))]); continue
        rings.append([bm.verts.new((math.sin(start + i / n * 2 * math.pi) * p.x, -math.cos(start + i / n * 2 * math.pi) * p.x, p.y)) for i in range(n)])
    m = len(P); s = [0.0]
    for i in range(1, m + 1): s.append(s[-1] + (P[i % m] - P[i - 1]).length)
    chart = 0; prev = None
    for i in range(m if ring else m - 1):
        a, b = rings[i], rings[(i + 1) % m]; pa, pb = P[i], P[(i + 1) % m]; flat = abs(pb.x - pa.x) > abs(pb.y - pa.y) * 1.2; d = (pb - pa).normalized() if (pb - pa).length > 1e-9 else Vector((0, 1))
        if prev is not None and (flat != prev[0] or d.dot(prev[1]) < 0.75): chart += 1
        prev = (flat, d); rr = max(pa.x, pb.x)
        for j in range(n):
            k = (j + 1) % n; q = [a[j % len(a)], a[k % len(a)], b[k % len(b)], b[j % len(b)]]; q2 = []
            [q2.append(v) for v in q if v not in q2]
            if len(q2) < 3: continue
            try: f = bm.faces.new(q2)
            except ValueError: continue
            f.material_index = LATHE; f.smooth = True
            for l in f.loops:
                v = l.vert.co
                if flat: l[uv].uv = (v.x + chart * 0.5, v.y)
                else: t = j if (l.vert is a[j % len(a)] or l.vert is b[j % len(b)]) and not (len(a) == 1 and l.vert is a[0]) else j + 1; l[uv].uv = (t / n * 2 * math.pi * rr + chart * 0.5, s[i] if l.vert in a else s[i + 1])
    bm.verts.index_update(); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('l'); bm.to_mesh(me); bm.free(); o = obj(me)
    o.data.transform((Matrix.Translation(Vector(at)) @ Euler(rot, 'XYZ').to_matrix().to_4x4() @ AX[axis].to_4x4())); return o
def _open(prof):
    ext_ = [(prof[0][0] , prof[0][1])] + [tuple(p) for p in prof[1:-1]] + [(prof[-1][0], prof[-1][1])]; return rounded_open(ext_)
def rounded_open(pts):
    out = [Vector(pts[0][:2])]
    for i in range(1, len(pts) - 1):
        p = pts[i]
        if len(p) < 3 or p[2] <= 0: out.append(Vector(p[:2])); continue
        r = rounded([pts[i - 1][:2], p, pts[i + 1][:2]]); out += r[1:-1]
    out.append(Vector(pts[-1][:2])); return out
def cyl(r, L, at=(0, 0, 0), axis='z', n=None, ch=0.0003, rot=(0, 0, 0)):
    """a plain cylinder, its ends eased, its middle at `at`"""
    h = L / 2; c = min(ch, r * 0.4, h * 0.6); return lathe([(0, -h), (r - c, -h), (r, -h + c), (r, h - c), (r - c, h), (0, h)], at, axis, n, rot)
def tube(r, ri, z0, z1, at=(0, 0, 0), axis='z', n=None, ch=0.0004):
    return lathe([(ri, z0), (r - ch, z0), (r, z0 + ch), (r, z1 - ch), (r - ch, z1), (ri, z1)], at, axis, n, ring=True)
def torus(R, r, at=(0, 0, 0), axis='z', n=None, m=None, arc=1.0, rot=(0, 0, 0)):
    m = m or seg(20, 8, 5, 3); pts = [(R + math.cos(a) * r, math.sin(a) * r) for a in [-i / m * 2 * math.pi for i in range(m)]]; return lathe(pts, at, axis, n, rot, ring=True)
def sweep(path, r, n=None, up=(0, 1, 0), flat=None):
    """a round (or flat: (w, h)) bar bent along some points"""
    n = n or (4 if flat else seg(20, 10, 6, 4)); bm = bmesh.new(); P = [Vector(p) for p in path]; rings = []; U = Vector(up)
    for i, p in enumerate(P):
        t = ((P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)])).normalized(); s = t.cross(U).normalized(); u = s.cross(t).normalized()
        if flat: cs = [s * a * flat[0] / 2 + u * b * flat[1] / 2 for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        else: cs = [(s * math.cos(a) + u * math.sin(a)) * r for a in [j / n * 2 * math.pi for j in range(n)]]
        rings.append([bm.verts.new(p + c) for c in cs])
    for a, b in zip(rings, rings[1:]):
        for j in range(n): bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1]); return from_bm(bm)
def smoothpath(P, k=None):
    """points on a smooth curve through these"""
    k = k or seg(10, 5, 3, 2); V = [Vector(p) for p in P]; out = []
    for i in range(len(V) - 1):
        a, b, c, d = V[max(0, i - 1)], V[i], V[i + 1], V[min(len(V) - 1, i + 2)]
        for j in range(k): t = j / k; out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    out.append(V[-1]); return out
def loft(secs, n=None, caps=True):
    """a skin over cross-sections, each a list of the same number of points; closed at the ends"""
    bm = bmesh.new(); R = [[bm.verts.new(p) for p in s] for s in secs]; n = len(R[0])
    for a, b in zip(R, R[1:]):
        for j in range(n): bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]))
    if caps: bm.faces.new(R[0][::-1]); bm.faces.new(R[-1])
    return from_bm(bm)
def superell(cx, cz, hw, hd, e, n):
    """a squared-off oval, hw by hd, e its squareness (2 an ellipse, 4 nearly a box): (x, z) points"""
    out = []
    for i in range(n):
        a = (i + 0.5) / n * 2 * math.pi; c, s = math.cos(a), math.sin(a); out.append((cx + hw * math.copysign(abs(c) ** (2 / e), c), cz + hd * math.copysign(abs(s) ** (2 / e), s)))
    return out

def mirror(o):
    """the same thing on the other side (x turned round)"""
    c = copy(o); c.data.transform(Matrix.Scale(-1, 4, (1, 0, 0))); c.data.flip_normals(); return c
def copy(o): c = o.copy(); c.data = o.data.copy(); bpy.context.scene.collection.objects.link(c); return c
def kill(*os):
    for o in os: m = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(m)
def join(*os):
    """several in one, just put together"""
    os = [o for o in os if o]; bm = bmesh.new(); bm.loops.layers.uv.new('UVMap')
    for o in os: bm.from_mesh(o.data)
    me = bpy.data.meshes.new('j'); bm.to_mesh(me); bm.free(); kill(*os); return obj(me)
_RAYS = None
def unsound(me):
    """how much of it is inside out: looking in at it from far off, skins must go in, out, in, out (a cut that's gone wrong leaves some the wrong way round, and they're cast black)"""
    global _RAYS; import numpy as np; from mathutils.bvhtree import BVHTree
    if _RAYS is None: r = np.random.default_rng(1); d = r.normal(size=(90, 3)); _RAYS = [Vector(v).normalized() for v in d]
    t = BVHTree.FromPolygons([v.co for v in me.vertices], [p.vertices[:] for p in me.polygons]); n = len(me.polygons); order_ = sorted(range(n), key=lambda i: -me.polygons[i].area)[:45]; bad = tot = 0
    for j, i in enumerate(order_ + [k * 7919 % n for k in range(45)]):
        d = _RAYS[j]; at = me.polygons[i].center + d * 3; want = -1; ok = True
        for _ in range(60):
            h = t.ray_cast(at, -d)
            if h[0] is None: break
            s = h[1].dot(-d)
            if abs(s) > 0.02 and (s < 0) != (want < 0): ok = False; break
            want = -want; at = h[0] - d * 1e-6
        bad += not ok; tot += 1
    return bad / max(1, tot)

def _bool(a, bs, op):
    was = unsound(a.data)
    for b in bs:
        if b is None: continue
        best = None
        for k, solver in enumerate(('MANIFOLD', 'EXACT', 'MANIFOLD', 'EXACT')):
            if k == 2: b.data.transform(Matrix.Translation((3.1e-6, -2.3e-6, 2.7e-6)))      # (two faces in just the same place: a hair to one side, and again)
            m = a.modifiers.new('b', 'BOOLEAN'); m.operation = op; m.object = b; m.solver = solver
            dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(a.evaluated_get(dg)); a.modifiers.remove(m)
            if not len(me.polygons) or (k < 3 and not _changed(a.data, me)): bpy.data.meshes.remove(me); continue
            bm = bmesh.new(); bm.from_mesh(me); tidy(bm); whole = all(len(e.link_faces) == 2 for e in bm.edges); bm.to_mesh(me) if whole else None; bm.free(); u = unsound(me)
            if u > was + 0.02: bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); u = unsound(me)      # (every face there, only some turned round: turned back)
            u += (0 if _bulk(a.data, b.data, me, op) else 1)
            if best is None or u < best[0]:
                if best: bpy.data.meshes.remove(best[1])
                best = (u, me)
            else: bpy.data.meshes.remove(me)
            if best[0] <= was + 0.02: break
        if not best: print('   boolean failed', op, a.name); kill(b); continue
        if best[0] > was + 0.04: print(f'   inside out after a cut: {was:.2f} to {best[0]:.2f}', op, a.name)
        was, me = best; old = a.data; a.data = me; bpy.data.meshes.remove(old); kill(b)
        while len(me.materials) < 2: me.materials.append(None)
    return a
def _vol(me): b = bmesh.new(); b.from_mesh(me); v = abs(b.calc_volume()); b.free(); return v
def _bulk(a, b, c, op):
    """what's left is about as big as it could be: nothing's gone altogether, nothing's come from nowhere"""
    A, B_, C = _vol(a), _vol(b), _vol(c); e = A * 0.02 + 1e-12; return A - B_ - e <= C <= A + e if op == 'DIFFERENCE' else A - e <= C <= A + B_ + e if op == 'UNION' else C <= A + e
def _changed(a, b): return len(a.polygons) != len(b.polygons) or len(a.vertices) != len(b.vertices)
def cut(a, *bs): return _bool(a, bs, 'DIFFERENCE')
def add(a, *bs): return _bool(a, bs, 'UNION')
def both(a, *bs): return _bool(a, bs, 'INTERSECT')
def fine(*a):
    """only in the high-detail one and your own gun"""
    return Q <= 0
def slotcut(x, y, z0, z1, h, depth, face='x'):
    """a cutter for a long round-ended slot down the gun: z0 to z1, h high, through a side (x) or the underside (y)"""
    r = h / 2; lo, hi = min(z0, z1), max(z0, z1); P = [(lo, -r, r * 0.999), (hi, -r, r * 0.999), (hi, r, r * 0.999), (lo, r, r * 0.999)]
    if face == 'x': o = ext(P, depth, 0); return place(o, (x, y, 0))
    return place(plan([(p[1], p[0], p[2]) for p in P], -depth / 2, depth / 2), (x, y, 0))
