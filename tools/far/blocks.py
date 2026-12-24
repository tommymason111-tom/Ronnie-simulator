# A place's shorter lists (js/levels/farblocks.js), from its shapes as the game packed them (tools/far/blocks.mjs writes them).
#   python3 tools/far/blocks.py <shapes.json> <shapes.bin> <out.far>
# meshoptimizer takes triangles away from each block while the slip stays under what's half a pixel on a phone at that distance,
# counting the shape, which way it faces, its colour, its picture and what it's made of (surf). A block's edges are locked, so it still
# meets its neighbours exactly. Only the list changes: every corner stays as it is. A list that saves too little isn't kept.
import json, sys, os, gzip, struct, ctypes as C, numpy as np
sys.argv, args = [sys.argv[0]], sys.argv[1:]; HERE = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(HERE, 'lists.py')).read(); ns = {}; exec(compile(src[:src.index('L = lib()')], 'lists.py', 'exec'), ns); L = ns['lib']()    # (the same library, found the same way)
L.meshopt_simplifyWithAttributes.restype = C.c_size_t; u32 = C.POINTER(C.c_uint32); fp = C.POINTER(C.c_float); Z = C.c_size_t; PX = 620.0
FARS = [float(x) for x in os.environ.get('FARS', '5,9,18').split(',')]; K = float(os.environ.get('FARK', '.7')); W = dict(normal=float(os.environ.get('WN', '.1')), color=float(os.environ.get('WC', '.05')), surf=.2); KEEP = .8
DT = {'Float32Array': (np.float32, 1), 'Int16ArrayN': (np.int16, 32767), 'Uint16ArrayN': (np.uint16, 65535), 'Int8ArrayN': (np.int8, 127), 'Uint8ArrayN': (np.uint8, 255), 'Uint32Array': (np.uint32, 1), 'Uint16Array': (np.uint16, 1), 'Int16Array': (np.int16, 1), 'Uint8Array': (np.uint8, 1)}
def shapes(j, b):
    B = np.memmap(b, np.uint8, 'r')
    for m in json.load(open(j)):
        A = {}
        for k, (t, s, at, n) in m['parts'].items(): d, q = DT[t]; a = np.frombuffer(B[at:at + n].tobytes(), d); A[k] = a if k == 'I' else a.reshape(-1, s).astype(np.float32) / q
        yield m, A
def shorter(A, I, far, lock):
    un, inv = np.unique(I, return_inverse=True); J = np.ascontiguousarray(inv.reshape(-1).astype(np.uint32)); P = np.ascontiguousarray(A['position'][un], np.float32); at, w = [], []
    for k in A:
        if k in W: at.append(A[k][un]); w += [W[k]] * A[k].shape[1]
    if 'uv' in A:
        U = A['uv'][un]; T = J.reshape(-1, 3); a = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1).sum(); x, y = U[T[:, 1]] - U[T[:, 0]], U[T[:, 2]] - U[T[:, 0]]; s = float(np.sqrt(a / max(np.abs(x[:, 0] * y[:, 1] - x[:, 1] * y[:, 0]).sum(), 1e-9))); at.append(U); w += [.5 * min(s, 20)] * 2    # (metres to one of the picture's sides)
    at = np.ascontiguousarray(np.hstack(at) if at else np.zeros((len(un), 1), np.float32), np.float32); w = w or [0]; ww = (C.c_float * len(w))(*w); out = np.zeros(len(J), np.uint32); err = C.c_float(0)
    n = L.meshopt_simplifyWithAttributes(out.ctypes.data_as(u32), J.ctypes.data_as(u32), Z(len(J)), P.ctypes.data_as(fp), Z(len(P)), Z(12), at.ctypes.data_as(fp), Z(at.shape[1] * 4), ww, Z(len(w)), None, Z(0), C.c_float(K * .5 * far / PX), C.c_uint(5 if lock else 4), C.byref(err))
    o = np.zeros(n, np.uint32)
    if n: s = np.ascontiguousarray(out[:n]); L.meshopt_optimizeVertexCache(o.ctypes.data_as(u32), s.ctypes.data_as(u32), Z(n), Z(len(P)))
    return un[o].astype(np.int64)
if __name__ == '__main__':
    table, orders, backs, full, short, seen = [], [], [], 0, [0] * len(FARS), set()
    for m, A in shapes(args[0], args[1]):
        for i, pr in enumerate(m['prints']):
            s, c = (m['K']['start'][i], m['K']['count'][i]) if m['K'] else (0, len(A['I'])); full += c
            if pr in seen: continue
            seen.add(pr); I = A['I'][s:s + c].astype(np.uint32); row, any_, best = [], False, c
            for l, far in enumerate(FARS):
                o = shorter(A, I, far, not m['row']); n = len(o)
                if n < 3 or n > best * KEEP or best - n < 60: row += [0, 0]; short[l] += best; continue      # (all gone: a thing under half a pixel: kept as it is, so nothing's ever missing)
                best = n; short[l] += n; u, first = np.unique(o, return_index=True); order = u[np.argsort(first)]; num = {}; f = np.searchsorted(u, o); rank = np.empty(len(u), np.int64); rank[np.argsort(first)] = np.arange(len(u)); f = rank[f]; top = np.maximum.accumulate(np.concatenate([[-1], f]))[:-1]; back = top + 1 - f
                assert back.max() < 65536; orders.append(order); backs.append(back.astype(np.uint32)); row += [n, len(order)]; any_ = True
            if any_: table.append(struct.pack('<I', pr) + struct.pack('<%dI' % len(row), *row))
            elif sum(row): raise SystemExit('?')
    O = np.concatenate(orders); E = np.concatenate(backs); d = np.diff(np.concatenate([[0], O])); od = (d.astype(np.int64) << 1 ^ d.astype(np.int64) >> 63).astype(np.uint64)
    assert od.max() < 2 ** 32; body = b''.join([((od >> np.uint64(q)) & np.uint64(255)).astype(np.uint8).tobytes() for q in (0, 8, 16, 24)] + [((E >> q) & 255).astype(np.uint8).tobytes() for q in (0, 8)])
    z = gzip.compress(b'FARB' + struct.pack('<IIII', len(table), len(FARS), len(O), len(E)) + struct.pack('<%df' % len(FARS), *FARS) + b''.join(table) + body, 9, mtime=0); open(args[2], 'wb').write(z)
    print('%dk triangles ->' % (full / 3e3), ' '.join('%gm %dk' % (f, x / 3e3) for f, x in zip(FARS, short)), '| %d blocks, %.1fMB on the chip, %.2fMB to fetch' % (len(table), len(E) * 4 / 1e6, len(z) / 1e6))
