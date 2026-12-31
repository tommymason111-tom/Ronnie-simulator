# PICTURES OF A BODY WITH ITS HANDS IN ANY SHAPE: python3 tools/rig/body/hand_pics.py <work folder> <name> <out folder> <samples> <shot> [shot ...]   (stand:0 stand:90 stand:180, rest:out rest:front rest:back rest:in, fist:..., flat:..., elbow:..., with _r after the shape for his right hand)
import sys, os, pickle, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.append(os.path.dirname(os.path.abspath(__file__)) + '/../../studio/photo')
import tommy as T, hands as H, body as B, draw3 as D, skin
from body import *
WAYS = dict(out=(1, .0, .1), front=(.1, 0, 1), back=(.15, 0, -1), side=(1, 0, .1), palm=(-1, 0, -.1), like=(.55, .15, 1), under=(-.2, -1, .3), tips=(-.3, -.75, .6))
def shape(w, name):
    """every bone's place with both hands in that shape: knuckle, middle, end, measured from straight"""
    jt = w['hand']['joints']; g = lambda k, m, e, sp=1., th=None: {q: dict({f: dict(spread=a * sp, turn=b, knuckle=k, middle=m, end=e) for f, a, b in (('index', 6, 3), ('middle', 0, 0), ('ring', -5, -5), ('little', -10, -11))}, thumb=th or dict(out=45, forward=20, turn=80, knuckle=5, end=0), forearm=dict(roll=0)) for q in ('left', 'right')}
    if name == 'rest': return w['T']
    if name == 'elbow': D_ = {}; [D_.update(T.arms(w, q, 130 - bent_(w), 0)) for q in 'lr']; return T.bend(w, D_)
    h = dict(fist=g(80, 90, 60, .3, dict(out=26, forward=42, turn=100, knuckle=45, end=45)), flat=g(0, 0, 0, 1.6))[name]; return T.by_angles(w, T.wearer().fingers(T.asked(w), h))
def bent_(w): a = T.stood(w); return float(np.degrees(np.arccos(unit(a['forearm_l'] - a['upperarm_l']) @ unit(a['hand_l'] - a['forearm_l']))))
def light(n, sky=.96): sc = D.start(n, sky, (.32, .32, .27)); sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; D.lights([((-.35, .9, 1.2), 1., 60)]); return sc
def put(w, X, name, M, faces=None):
    P = posed(w['m'], w['BN'], M); m = w['m']; F = m['F'] if faces is None else m['F'][faces]; uv, col = (m[k] if faces is None else m[k][faces] for k in ('uv', 'col')); N = B.facing(m, P); mt = D.material('skin', f'{X}/{name}.png', f'{X}/{name}_n.png', True, .6); mt.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .62; mt.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .25
    return D.add(P[F].reshape(-1, 3), np.arange(len(F) * 3).reshape(-1, 3), mt, uv.reshape(-1, 2), N[F].reshape(-1, 3), col.reshape(-1, 3)), P
def white(f):
    from PIL import Image
    im = Image.open(f).convert('RGBA'); bg = Image.new('RGBA', im.size, 'white'); bg.alpha_composite(im); bg.convert('RGB').save(f)
if __name__ == '__main__':
    import bpy; X, name, out, n = sys.argv[1:5]; w = pickle.load(open(f'{X}/{name}.pkl', 'rb')); light(int(n)); last = None
    for s in sys.argv[5:]:
        a, v = s.split(':'); size = 900; a, sd = (a[:-2], 'r') if a.endswith('_r') else (a, 'l'); q = 1 if sd == 'l' else -1; k = 'rest' if a == 'stand' else a
        if last is None or last[0] != k:
            if last: bpy.data.objects.remove(last[1])
            M = shape(w, k); o, P = put(w, X, name, M); last = (k, o, P)
        at = lambda b: (M[b] @ np.r_[w['J'][b], 1])[:3]; f = f'{out}/{a}_{sd}_{v}.png'
        if a == 'stand': D.shoot(f, 760, 1500, 1, ortho=(0, P[:, 1].min() + .855, 1.75, float(v)))
        else: mid = at(f'middle_01_{sd}') * .8 + at(f'hand_{sd}') * .2 if a != 'elbow' else at(f'forearm_{sd}'); D.look(f, size, size, mid + ([0, -.025, 0] if a in ('rest', 'flat') else [0, 0, 0]), np.array(WAYS[v]) * [q, 1, 1], (0, 1, 0), .25 if a != 'elbow' else .5)
        white(f)
