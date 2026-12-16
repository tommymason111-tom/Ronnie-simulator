# Retarget motion clips onto the game's skeleton: writes assets/anim/clips.json (js/rig.js plays them).
#
#   python3 tools/rig/retarget.py <UAL .gltf> <CMU BVH release's data folder>          (the sources: docs/characters/plan.md)
#   python3 tools/rig/retarget.py <UAL .gltf> <CMU BVH release's data folder> --probe   (prints hand heights over a CMU take, to pick a moment)
#   python3 tools/rig/retarget.py <UAL .gltf> --only=fall,land                          (just those clips again, the rest kept)
#
# The sources (both free to use and share, assets/models/CREDITS.md):
#   - Quaternius' Universal Animation Library (CC0): idle, walk, jog, sprint
#   - the CMU Graphics Lab Motion Capture Database (free for any use; the cgspeed BVH release): a drink (hand to the mouth:
#     eating) and an overhand throw
# How: every source here starts from a T-pose (UAL's A_TPose clip; the first frame of a cgspeed BVH), and the game's
# characters are bound in a T-pose too (or turned into one: rig.js). So each body part's turn in the game is the source
# bone's turn away from its own T-pose, after first lining the game's limb up with the source's T-pose limb:
#     Q_part(t) = W_src(t) * W_src(T)^-1 * A,   A = the turn taking the game's bind direction onto the source's T-pose one
# all in the game's frame (metres, Y up, facing +Z, the character's left +X). The clip's own heading is taken out (each
# clip faces +Z), and the hips' movement is kept as an offset (scaled by leg length) for the bob and sway.
# Output per clip: 30 frames a second, a quaternion per part (pelvis, chest, head, upper/lower arms and legs) plus the
# hands (their turn at the wrist, relative to the forearm), and the hips' offset.
import json, math, os, re, sys
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FPS = 30
PARTS = ['pelvis', 'chest', 'head', 'uArmL', 'lArmL', 'uArmR', 'lArmR', 'uLegL', 'lLegL', 'uLegR', 'lLegR', 'handL', 'handR']
# the game's bind directions (ragdoll.js partDefs: a T-pose)
BIND = {'uArmL': (1, 0, 0), 'lArmL': (1, 0, 0), 'uArmR': (-1, 0, 0), 'lArmR': (-1, 0, 0), 'handL': (1, 0, 0), 'handR': (-1, 0, 0),
        'uLegL': (0, -1, 0), 'lLegL': (0, -1, 0), 'uLegR': (0, -1, 0), 'lLegR': (0, -1, 0)}
UAL_MAP = {'pelvis': ('DEF-hips', None), 'chest': ('DEF-spine.003', None), 'head': ('DEF-head', None),
           'uArmL': ('DEF-upper_arm.L', 'DEF-forearm.L'), 'lArmL': ('DEF-forearm.L', 'DEF-hand.L'), 'handL': ('DEF-hand.L', 'DEF-f_middle.01.L'),
           'uArmR': ('DEF-upper_arm.R', 'DEF-forearm.R'), 'lArmR': ('DEF-forearm.R', 'DEF-hand.R'), 'handR': ('DEF-hand.R', 'DEF-f_middle.01.R'),
           'uLegL': ('DEF-thigh.L', 'DEF-shin.L'), 'lLegL': ('DEF-shin.L', 'DEF-foot.L'), 'uLegR': ('DEF-thigh.R', 'DEF-shin.R'), 'lLegR': ('DEF-shin.R', 'DEF-foot.R')}
CMU_MAP = {'pelvis': ('Hips', None), 'chest': ('Spine1', None), 'head': ('Head', None),
           'uArmL': ('LeftArm', 'LeftForeArm'), 'lArmL': ('LeftForeArm', 'LeftHand'), 'handL': ('LeftHand', 'LeftHandIndex1'),
           'uArmR': ('RightArm', 'RightForeArm'), 'lArmR': ('RightForeArm', 'RightHand'), 'handR': ('RightHand', 'RightHandIndex1'),
           'uLegL': ('LeftUpLeg', 'LeftLeg'), 'lLegL': ('LeftLeg', 'LeftFoot'), 'uLegR': ('RightUpLeg', 'RightLeg'), 'lLegR': ('RightLeg', 'RightFoot')}
# what the game plays: name -> (source, take, start s, end s, loop[, mirrored])
CLIPS = {
    'idle': ('ual', 'Idle_Loop', None, None, True),
    'walk': ('ual', 'Walk_Loop', None, None, True),
    'jog': ('ual', 'Jog_Fwd_Loop', None, None, True),
    'run': ('ual', 'Sprint_Loop', None, None, True),
    'eat': ('cmu', '13_09', 1.0, 4.2, False),
    'throw': ('cmu', '34_01', 10.8, 12.1, False, True),      # (a left-handed overhand throw, mirrored to the right hand)
    # (Tommy's state machine, js/tommystates.js: in the air, and landing)
    'fall': ('ual', 'Jump_Loop', None, None, True),
    'land': ('ual', 'Jump_Land', None, None, False),
}

# ---------------------------------------------------------------- quaternions (x, y, z, w)
def qmul(a, b):
    ax, ay, az, aw = np.moveaxis(a, -1, 0); bx, by, bz, bw = np.moveaxis(b, -1, 0)
    return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)
def qinv(q): return q * np.array([-1, -1, -1, 1.0])
def qrot(q, v):
    u = q[..., :3]; w = q[..., 3:4]; t = 2 * np.cross(u, v); return v + w * t + np.cross(u, t)
def qaxis(ax, ang): s = math.sin(ang / 2); return np.array([ax[0] * s, ax[1] * s, ax[2] * s, math.cos(ang / 2)])
def qfrom(a, b):
    a = np.asarray(a, float) / np.linalg.norm(a); b = np.asarray(b, float) / np.linalg.norm(b); d = a @ b
    if d < -0.999999: ax = np.cross([1, 0, 0], a); ax = ax if np.linalg.norm(ax) > 1e-6 else np.cross([0, 1, 0], a); return qaxis(ax / np.linalg.norm(ax), math.pi)
    q = np.array([*np.cross(a, b), 1 + d]); return q / np.linalg.norm(q)
def qeuler(order, angs):        # intrinsic, as BVH channels are listed
    q = np.array([0, 0, 0, 1.0])
    for ax, a in zip(order, angs): q = qmul(q, qaxis({'X': (1, 0, 0), 'Y': (0, 1, 0), 'Z': (0, 0, 1)}[ax], math.radians(a)))
    return q
def slerp(a, b, t):
    d = (a * b).sum(-1, keepdims=True); b = np.where(d < 0, -b, b); d = np.abs(d)
    r = a + (b - a) * t; return r / np.linalg.norm(r, axis=-1, keepdims=True)

# ---------------------------------------------------------------- sources -> world turns and positions per frame
def load_gltf(path):
    js = json.load(open(path)); base = os.path.dirname(path)
    bufs = [open(os.path.join(base, b['uri']), 'rb').read() for b in js['buffers']]
    def acc(i):
        a = js['accessors'][i]; bv = js['bufferViews'][a['bufferView']]; n = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
        off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        return np.frombuffer(bufs[bv['buffer']][off:off + 4 * n * a['count']], dtype=np.float32).reshape(a['count'], n).astype(float)
    return js, acc

def ual_take(js, acc, name):
    nodes = js['nodes']; parent = {}
    for i, n in enumerate(nodes):
        for c in n.get('children', []): parent[c] = i
    anim = next(a for a in js['animations'] if a['name'] == name)
    tracks = {}; dur = 0
    for ch in anim['channels']:
        s = anim['samplers'][ch['sampler']]; t = acc(s['input'])[:, 0]; v = acc(s['output']); dur = max(dur, t[-1])
        tracks[(ch['target']['node'], ch['target']['path'])] = (t, v)
    nf = max(2, int(round(dur * FPS)) + 1); times = np.linspace(0, dur, nf)
    def local(i, path, default):
        if (i, path) not in tracks: return np.tile(np.array(default, float), (nf, 1))
        t, v = tracks[(i, path)]
        k = np.clip(np.searchsorted(t, times) - 1, 0, len(t) - 2) if len(t) > 1 else np.zeros(nf, int)
        if len(t) == 1: return np.tile(v[0], (nf, 1))
        f = np.clip((times - t[k]) / np.maximum(1e-9, t[k + 1] - t[k]), 0, 1)[:, None]
        return slerp(v[k], v[k + 1], f) if path == 'rotation' else v[k] + (v[k + 1] - v[k]) * f
    names = {n.get('name'): i for i, n in enumerate(nodes)}; cache = {}
    def world(i):
        if i in cache: return cache[i]
        n = nodes[i]; R = local(i, 'rotation', n.get('rotation', [0, 0, 0, 1])); T = local(i, 'translation', n.get('translation', [0, 0, 0])); S = local(i, 'scale', n.get('scale', [1, 1, 1]))
        if i in parent: PR, PT, PS = world(parent[i]); W = (qmul(PR, R), PT + qrot(PR, PS * T), PS * S)
        else: W = (R, T, S)
        cache[i] = W; return W
    return {nm: world(i) for nm, i in names.items() if nm}, nf

def load_bvh(path):
    txt = open(path).read(); head, motion = txt.split('MOTION')
    toks = re.findall(r'\{|\}|[^\s{}]+', head); i = 0; joints = []; stack = []
    while i < len(toks):
        t = toks[i]
        if t in ('ROOT', 'JOINT'): joints.append({'name': toks[i + 1], 'parent': stack[-1] if stack else None, 'ch': []}); i += 2; continue
        if t == 'End': joints.append({'name': None, 'parent': stack[-1], 'ch': []}); i += 2; continue
        if t == '{': stack.append(len(joints) - 1)
        elif t == '}': stack.pop()
        elif t == 'OFFSET': joints[-1]['off'] = np.array([float(x) for x in toks[i + 1:i + 4]]); i += 4; continue
        elif t == 'CHANNELS': n = int(toks[i + 1]); joints[-1]['ch'] = toks[i + 2:i + 2 + n]; i += 2 + n; continue
        i += 1
    lines = motion.strip().split('\n'); ft = float(lines[1].split(':')[1]); data = np.array([[float(x) for x in l.split()] for l in lines[2:] if l.strip()])
    return joints, data, ft

def bvh_world(joints, data, frames):
    nf = len(frames); col = 0; W = {}
    for j in joints:
        n = len(j['ch']); vals = data[frames][:, col:col + n] if n else np.zeros((nf, 0)); col += n
        rot_ch = [c[0] for c in j['ch'] if c.endswith('rotation')]; rv = np.stack([vals[:, k] for k, c in enumerate(j['ch']) if c.endswith('rotation')], 1) if rot_ch else np.zeros((nf, 0))
        R = np.array([qeuler(rot_ch, r) for r in rv]) if rot_ch else np.tile([0, 0, 0, 1.0], (nf, 1))
        T = np.tile(j.get('off', np.zeros(3)), (nf, 1))
        if any(c.endswith('position') for c in j['ch']): T = T + np.stack([vals[:, k] for k, c in enumerate(j['ch']) if c.endswith('position')], 1)
        if j['parent'] is None: Wr, Wt = R, T
        else: PR, PT = W[id(joints[j['parent']])]; Wr, Wt = qmul(PR, R), PT + qrot(PR, T)
        W[id(j)] = (Wr, Wt)
    return {j['name']: W[id(j)] for j in joints if j['name']}

# ---------------------------------------------------------------- retarget
def retarget(Wt, ref, MAP, loop, hipH):
    """Wt/ref: name -> (rot (n,4), pos (n,3)). Returns tracks (part -> (n,4)), root offset (n,3)."""
    # facing: the T-pose's left arm points +X when it faces +Z; otherwise turn the source round
    la = ref[MAP['uArmL'][0]][1][0]; ra = ref[MAP['uArmR'][0]][1][0]
    F = np.array([0, 0, 0, 1.0]) if la[0] > ra[0] else qaxis((0, 1, 0), math.pi)
    rot = lambda nm, src: qmul(F, src[nm][0]); pos = lambda nm, src: qrot(F, src[nm][1])
    out = {}
    for part, (b, child) in MAP.items():
        W = rot(b, Wt); R0 = rot(b, ref)[0]
        A = np.array([0, 0, 0, 1.0])
        if child:
            d = pos(child, ref)[0] - pos(b, ref)[0]
            if np.linalg.norm(d) > 1e-6: A = qfrom(BIND[part], d)
        out[part] = qmul(qmul(W, qinv(R0)[None]), A[None])
    # the clip's heading out: the hips' forward, averaged
    fw = qrot(out['pelvis'], np.array([0, 0, 1.0])); h = math.atan2(fw[:, 0].mean(), fw[:, 2].mean())
    Hq = qaxis((0, 1, 0), -h)
    for k in out: out[k] = qmul(Hq[None], out[k])
    # hands: their turn at the wrist, in the forearm's frame
    for S in 'LR': out['hand' + S] = qmul(qinv(out['lArm' + S]), out['hand' + S])
    # the hips' offset: from where they stand in the T-pose (up/down) and the clip's middle (sideways, forwards)
    hp = qrot(Hq, pos(MAP['pelvis'][0], Wt)); h0 = pos(MAP['pelvis'][0], ref)[0]
    k = 0.815 / hipH      # (the game's hips above its ankles: 0.9 - 0.085 for a 1.80m body; rig.js scales by height)
    root = np.stack([(hp[:, 0] - hp[:, 0].mean()) * k, (hp[:, 1] - h0[1]) * k, (hp[:, 2] - hp[:, 2].mean()) * k], 1)
    # (sign continuity, so the player's interpolation never goes the long way round)
    for kk in out:
        q = out[kk]
        for i in range(1, len(q)):
            if (q[i] * q[i - 1]).sum() < 0: q[i] = -q[i]
    return out, root

def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    gltf, cmu = args[0], (args[1] if len(args) > 1 else None)
    # (--only=a,b: just those clips made again, the rest kept as they are in assets/anim/clips.json; UAL clips need no CMU)
    only = next((a.split('=', 1)[1].split(',') for a in sys.argv[1:] if a.startswith('--only=')), None)
    js, acc = load_gltf(gltf)
    refU, _ = ual_take(js, acc, 'A_TPose'); refU = {k: (v[0][:1], v[1][:1]) for k, v in refU.items()}
    # (the library's T-pose has the back arched: its trunk is taken as upright where it stands at rest, the idle's average,
    # so standing reads as standing up straight, not hunched 15 degrees forward)
    idl, _ = ual_take(js, acc, 'Idle_Loop')
    for b in ('DEF-hips', 'DEF-spine.003', 'DEF-head'):
        q = idl[b][0].copy(); q[q @ q[0] < 0] *= -1; m = q.mean(0); m /= np.linalg.norm(m)
        refU[b] = (m[None], refU[b][1])
    hipU = refU['DEF-hips'][1][0][1] - min(refU['DEF-foot.L'][1][0][1], refU['DEF-foot.R'][1][0][1])      # (hips above the ankles)
    if '--probe' in sys.argv:
        for take in ('13_09', '33_01'):
            joints, data, ft = load_bvh(os.path.join(cmu, '%03d' % int(take.split('_')[0]), take + '.bvh')); step = int(round(0.1 / ft))
            W = bvh_world(joints, data, list(range(0, len(data), step)))
            hd = W['Head'][1]; rh = W['RightHand'][1]; lh = W['LeftHand'][1]
            print(take, 'every 0.1s: right hand height - head, left hand - head, right hand speed')
            sp = np.r_[0, np.linalg.norm(np.diff(rh, axis=0), axis=1)]
            print(' '.join(f'{i * 0.1:.1f}:{rh[i, 1] - hd[i, 1]:+.0f}/{lh[i, 1] - hd[i, 1]:+.0f}/{sp[i]:.0f}' for i in range(len(hd))))
        return
    out = {'fps': FPS, 'parts': PARTS, 'clips': {}}
    if only: out = json.load(open(os.path.join(ROOT, 'assets/anim/clips.json')))
    for name, (src, take, t0, t1, loop, *mir) in CLIPS.items():
        if only and name not in only: continue
        if src == 'ual':
            W, nf = ual_take(js, acc, take); tr, root = retarget(W, refU, UAL_MAP, loop, hipU)
        else:
            joints, data, ft = load_bvh(os.path.join(cmu, '%03d' % int(take.split('_')[0]), take + '.bvh')); step = 1 / FPS / ft
            frames = [int(round(t0 / ft + i * step)) for i in range(int((t1 - t0) * FPS) + 1)]
            W = bvh_world(joints, data, frames); R = bvh_world(joints, data, [0])
            hipC = R['Hips'][1][0][1] - min(R['LeftFoot'][1][0][1], R['RightFoot'][1][0][1])
            tr, root = retarget(W, R, CMU_MAP, loop, hipC)
        if mir and mir[0]:      # left <-> right: across the body's middle (x -> -x)
            other = lambda p: p[:-1] + {'L': 'R', 'R': 'L'}[p[-1]] if p[-1] in 'LR' else p
            tr = {other(p): q * np.array([1, -1, -1, 1.0]) for p, q in tr.items()}; root = root * np.array([-1, 1, 1.0])
        n = len(tr['pelvis'])
        clip = {'n': n, 'loop': loop, 'root': np.round(root, 4).reshape(-1).tolist()}
        for p in PARTS: clip[p] = np.round(tr[p], 4).reshape(-1).tolist()
        out['clips'][name] = clip
        print(f'{name}: {n} frames ({(n - 1) / FPS:.2f}s) from {src} {take}')
    os.makedirs(os.path.join(ROOT, 'assets/anim'), exist_ok=True)
    p = os.path.join(ROOT, 'assets/anim/clips.json'); open(p, 'w').write(json.dumps(out, separators=(',', ':')))
    print('wrote', p, os.path.getsize(p) // 1024, 'KB')

if __name__ == '__main__':
    main()
