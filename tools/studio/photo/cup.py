# the pint cup in his hand, 14.5 cm tall, a third full
import numpy as np, bpy; from fit import see
def ring(c, up, r, n=64): a = np.linspace(0, 2 * np.pi, n, endpoint=False); x = np.cross(up, [0, 0, 1.]); x /= np.linalg.norm(x); z = np.cross(x, up); return c + r * (np.cos(a)[:, None] * x + np.sin(a)[:, None] * z)
def cone(base, up, rows, cap=()):
    P = np.concatenate([ring(base + up * h, up, r) for h, r in rows]); n = 64; F = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n) for k in range(len(rows) - 1) for i in range(n)] + [(k * n + i, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(rows) - 1) for i in range(n)]
    for k in cap: P = np.r_[P, [base + up * rows[k][0]]]; F += [(len(P) - 1, k * n + i, k * n + (i + 1) % n) for i in range(n)]
    return P, np.array(F)
def put(base, up, D, h=.130, r0=.0315, r1=.0440, drink=.044):
    g = bpy.data.materials.new('cup'); g.use_nodes = True; t = g.node_tree; b = t.nodes['Principled BSDF']; tr = t.nodes.new('ShaderNodeBsdfTransparent'); mix = t.nodes.new('ShaderNodeMixShader'); fr = t.nodes.new('ShaderNodeLayerWeight'); fr.inputs[0].default_value = .22; mp = t.nodes.new('ShaderNodeMapRange'); mp.inputs[3].default_value = .0; mp.inputs[4].default_value = .42; mp.inputs[1].default_value = .12; b.inputs['Base Color'].default_value = (.55, .57, .64, 1); b.inputs['Roughness'].default_value = .15; t.links.new(fr.outputs[1], mp.inputs[0]); t.links.new(mp.outputs[0], mix.inputs[0]); t.links.new(tr.outputs[0], mix.inputs[1]); t.links.new(b.outputs[0], mix.inputs[2]); t.links.new(mix.outputs[0], t.nodes['Material Output'].inputs[0])
    rr = lambda y: r0 + (r1 - r0) * y / h; P, F = cone(base, up, [(0, r0), (h * .5, rr(h * .5)), (h - .004, r1), (h - .004, r1 + .002), (h, r1 + .002), (h, r1 - .0005)], cap=(0,)); D.add(P, F, g); P, F = cone(base, up, [(.002, rr(.002) - .0008), (drink, rr(drink) - .0008)], cap=(0, 1)); D.add(P, F, D.plain('cola', (.012, .006, .006), .12))
