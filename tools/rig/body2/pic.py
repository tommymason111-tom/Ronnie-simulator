# The body and clothes in Blender: a material with his picture and the points' own colours, and a way to turn a person round
import numpy as np, bpy, draw, skin
def mats(X, normal=.45):
    clay = draw.material('clay', rgb=(.5, .47, .45)); m = draw.material('skin', image=X + '/pic.png', normal=X + '/nm.png', rough=.62); t = m.node_tree; b = t.nodes['Principled BSDF']; a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'c'; x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; p = [n for n in t.nodes if n.type == 'TEX_IMAGE'][0]
    t.links.new(p.outputs[0], x.inputs[6]); t.links.new(a.outputs[0], x.inputs[7]); t.links.new(x.outputs[2], b.inputs['Base Color']); [setattr(n.inputs['Strength'], 'default_value', normal) for n in t.nodes if n.type == 'NORMAL_MAP']; d = m.copy(); d.name = 'cloth'; q = d.node_tree.nodes['Principled BSDF']; q.inputs['Roughness'].default_value = 1; q.inputs['Specular IOR Level'].default_value = 0; m['cloth'] = 'cloth'; return clay, m
def put(m, P, mat, deg=0, dx=0., dy=0., N=None):
    """a mesh of body.py, standing at dx, turned deg (0 front, 90 his left side to the camera, 180 back)"""
    r = np.radians(-deg); c, s = np.cos(r), np.sin(r); Q = np.c_[c * P[:, 0] + s * P[:, 2], P[:, 1] + dy, -s * P[:, 0] + c * P[:, 2]]; turned = None if N is None else np.c_[c * N[:, 0] + s * N[:, 2], N[:, 1], -s * N[:, 0] + c * N[:, 2]]; o = draw.add('m', Q, m['F'], mat, N=turned, dx=dx); e = o.data; l = e.uv_layers.new(name='u'); uv = m['uv'].reshape(-1, 2).copy(); uv[:, 1] = 1 - uv[:, 1]; l.data.foreach_set('uv', uv.astype(np.float32).ravel())
    a = e.color_attributes.new('c', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.c_[m['col'].reshape(-1, 3), np.ones(len(m['F']) * 3)].astype(np.float32).ravel())
    if mat.name.startswith('skin') and 'tag' in m: e.materials.append(bpy.data.materials['cloth']); e.polygons.foreach_set('material_index', np.isin(m['tag'], ['trunks', 'hem', 'cloth']).astype(np.int32))
    return o
