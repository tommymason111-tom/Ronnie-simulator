# FURTHER OFF: the same pieces with fewer corners. For the near (1) and far (2) versions the small bevels and roundings go (the
# surface is still baked from the full piece, so they're still seen) and what's turned has fewer sides.
#   ext, runz, plan, box, hull, lathe = lean.tools()      and at the end      lean.all(globals(), keep=('stock', ...))
import shape as S
ON = [False]; R = 0.0045; SIDES = {1: 14, 2: 6}
def _flat(P, r): return [tuple(p[:-1]) if len(p) == 3 and p[2] < r else p for p in P]
def tools():
    def f(name):
        g = getattr(S, name)
        def h(pts, *a, **k):
            if ON[0] and S.Q > 0:
                k.pop('b', None); k.pop('bs', None)
                if name in ('ext', 'runz', 'plan'): a = a[:2]; pts = _flat(pts, R if S.Q == 1 else 1)
                elif name == 'hull': a = ()
                elif name == 'lathe': pts = _flat(pts, 1); k['n'] = min(k.get('n') or 99, SIDES[S.Q]) if k.get('n') != 6 else 6
                elif name == 'box': a = a[:4]
            elif S.Q == 0 and name == 'lathe': pts = _flat(pts, 0.0007)      # (your own: only the roundings under half a millimetre)
            return g(pts, *a, **k)
        return h
    return [f(n) for n in ('ext', 'runz', 'plan', 'box', 'hull', 'lathe')]
def _wrap(fn):
    def h(*a, **k):
        was = ON[0]; ON[0] = True
        try: return fn(*a, **k)
        finally: ON[0] = was
    return h
def all(G, keep=()):
    G['PIECES'][:] = [(n, f if n in keep else _wrap(f), *r) for n, f, *r in G['PIECES']]
