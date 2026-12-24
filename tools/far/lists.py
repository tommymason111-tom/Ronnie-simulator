# One character's shorter lists (js/farpeople.js), from the body the game itself finished (tools/far/build.mjs writes it).
#   python3 tools/far/lists.py <body.json> <body.bin> <out.far>
# meshoptimizer (MESHOPT_LIB=its shared library, or Blender's own copy in the bpy module) takes triangles away while the slip
# stays under what's half a pixel on a phone at that distance, counting the shape, which way it faces, its picture, the swollen
# belly and five real poses (two strides, eating with the mouth open and the eyes shut, fists, knocked down), so a knee, a
# mouth or a finger keeps what it needs to bend. Only the list changes: every corner stays as it is.
import json, sys, os, gzip, struct, glob, sysconfig, ctypes as C, numpy as np
def lib():
    for p in [os.environ.get('MESHOPT_LIB')] + [os.path.join(d, 'bpy', 'lib', 'libmeshoptimizer.so') for d in sys.path + [sysconfig.get_paths()['purelib']] + glob.glob('/usr/local/lib/python3*/dist-packages')]:
        if p and os.path.exists(p): return C.CDLL(p)
    sys.exit('no meshoptimizer: set MESHOPT_LIB to its shared library')
L = lib(); L.meshopt_simplifyWithAttributes.restype = C.c_size_t; u32 = C.POINTER(C.c_uint32); fp = C.POINTER(C.c_float); Z = C.c_size_t; as32 = lambda a: a.ctypes.data_as(u32)
PX = 620.0    # (pixels to a radian on a phone held upright, 682 x 1477: farpeople.js FAR_PX)
# good for how far off (m); how much a turned face and a moved pose count; how much of half a pixel it may slip
LEVELS = [(3.0, .2, 2, .5), (7.0, .2, 2, .7), (16.0, .2, 1, .7)]
m = json.load(open(sys.argv[1])); b = open(sys.argv[2], 'rb').read(); g = lambda k, t, w: np.frombuffer(b, t, m['parts'][k][1] // np.dtype(t).itemsize, m['parts'][k][0]).reshape(-1, w)
P, N, U, I = g('P', np.float32, 3), g('N', np.float32, 3), g('U', np.float32, 2), np.ascontiguousarray(g('I', np.uint32, 3).ravel()); n = len(P); M = g('M', np.float32, 3) if 'M' in m['parts'] else np.zeros((n, 3), np.float32); Q = [g('Q%d' % i, np.float32, 3) for i in range(5)]; T = I.reshape(-1, 3)
area = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1).sum(); a, c = U[T[:, 1]] - U[T[:, 0]], U[T[:, 2]] - U[T[:, 0]]; uvs = float(np.sqrt(area / max(np.abs(a[:, 0] * c[:, 1] - a[:, 1] * c[:, 0]).sum(), 1e-12)))    # (metres to one of the picture's sides)
at = np.ascontiguousarray(np.hstack([N, U, M] + Q), np.float32); pos = np.ascontiguousarray(P, np.float32); err = C.c_float(0); zig = lambda d: ((d << 1) ^ (d >> 31)).astype(np.uint32); head = b''; body = b''; say = []
for far, wn, wq, k in LEVELS:
    w = [wn] * 3 + [.5 * uvs] * 2 + [1] * 3 + [wq] * 15; w = (C.c_float * len(w))(*w); out = np.zeros(len(I), np.uint32)
    c = L.meshopt_simplifyWithAttributes(as32(out), as32(I), Z(len(I)), pos.ctypes.data_as(fp), Z(n), Z(12), at.ctypes.data_as(fp), Z(at.shape[1] * 4), w, Z(len(w)), None, Z(0), C.c_float(k * .5 * far / PX), C.c_uint(4), C.byref(err)); s = np.ascontiguousarray(out[:c])
    o = np.zeros_like(s); L.meshopt_optimizeVertexCache(as32(o), as32(s), Z(c), Z(n)); u, first = np.unique(o, return_index=True); order = u[np.argsort(first)]; num = np.zeros(n, np.int64); num[order] = np.arange(len(order)); f = num[o]; top = np.maximum.accumulate(np.concatenate([[-1], f]))[:-1]; back = (top + 1 - f).astype(np.uint32)
    assert back.max() < 65536 and c % 3 == 0; od = zig(np.diff(np.concatenate([[0], order.astype(np.int64)])).astype(np.int32)); head += struct.pack('<fII', far, c, len(order)); body += b''.join([((od >> q) & 255).astype(np.uint8).tobytes() for q in (0, 8, 16)] + [((back >> q) & 255).astype(np.uint8).tobytes() for q in (0, 8)]); say.append('%gm %.1fk' % (far, c / 3e3))
z = gzip.compress(b'FAR1' + struct.pack('<IIII', n, len(I), m['print'], len(LEVELS)) + head + body, 9, mtime=0); open(sys.argv[3], 'wb').write(z); print(m['ch'], '%.1fk ->' % (len(I) / 3e3), ' '.join(say), '%dkB' % (len(z) / 1e3))
