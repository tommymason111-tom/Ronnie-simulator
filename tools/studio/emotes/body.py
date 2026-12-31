# TOMMY'S NEW BODY AS THE GAME WANTS HIS BODY: python3 body.py <body.glb> <out folder>
# The game's emotes, holds and joint limits run on a stand-in made here from the new body (stood with his arms straight out, as the
# game's people are made; its bones in the game's order; the game's own remade hands' joints put where this body's are): <out>/game.glb. What's
# filmed is the new body itself, moved by that one's bones: <out>/body.glb (his knees through walk/knees.py), and <out>/body.json has
# his joints, what the game is told about him, and each bone's turn from arms-out to how the new body stands.
import sys, os, json, struct, gzip, base64, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../walk')
from glb import load
import knees
ROOT = HERE + '/../../..'
unit = lambda v: v / np.linalg.norm(v)
def between(a, b):
    a, b = unit(a), unit(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def about(p, R, to=None): M = np.eye(4); M[:3, :3] = R; M[:3, 3] = (p if to is None else to) - R @ p; return M
def head(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + n]), b[28 + n:]
def attr(g, B, name):
    a = g['accessors'][g['meshes'][0]['primitives'][0]['attributes'][name]]; v = g['bufferViews'][a['bufferView']]; dt = {5121: '<u1', 5123: '<u2', 5126: '<f4'}[a['componentType']]; k = {'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    return np.frombuffer(B, dt, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k).astype(float)
def similar(A, B):
    """the turn, size and place that bring points A nearest B"""
    a, b = A.mean(0), B.mean(0); U, S, V = np.linalg.svd((A - a).T @ (B - b)); d = np.diag([1, 1, np.sign(np.linalg.det(V.T @ U.T))]); R = V.T @ d @ U.T; s = (S * np.diag(d)).sum() / ((A - a) ** 2).sum(); return R, s, b - s * R @ a
DIG = ('thumb', 'index', 'middle', 'ring', 'little')

def main(src, out):
    os.makedirs(out, exist_ok=True); knees.fix(src, out + '/body.glb'); g = load(out + '/body.glb'); hg, B = head(out + '/body.glb'); J = g['J']; N = attr(hg, B, 'NORMAL'); UV = attr(hg, B, 'TEXCOORD_0'); P, Jo, W = g['P'], g['Jo'], g['W'] / g['W'].sum(1, keepdims=True); names = g['names']
    old, _ = head(ROOT + '/assets/squad/tommy_rig.glb'); rig0 = next(n for n in old['nodes'] if n.get('extras', {}).get('rig'))['extras']['rig']; b0 = {b['name']: b for b in rig0['bones']}
    # ---- arms straight out
    T = {k: np.eye(4) for k in names}; JT = dict(J)
    for s, q in (('l', 1), ('r', -1)):
        x = np.array([q, 0, 0.]); sh, el, wr = J['upperarm_' + s], J['forearm_' + s], J['hand_' + s]; e2 = sh + np.linalg.norm(el - sh) * x; w2 = e2 + np.linalg.norm(wr - el) * x; Ru, Rf = between(el - sh, x), between(wr - el, x)
        for k in names:
            if not k.endswith('_' + s): continue
            r = k[:-2]
            if r in ('upperarm', 'upperarm_twist'): T[k] = about(sh, Ru)
            elif r in ('forearm', 'forearm_twist'): T[k] = about(el, Rf, e2)
            elif r == 'hand' or r.split('_')[0] in DIG: T[k] = about(wr, Rf, w2)
            else: continue
            JT[k] = (T[k] @ np.r_[J[k], 1])[:3]
    A = np.array([T[k] for k in names]); H = np.c_[P, np.ones(len(P))]; PT = np.einsum('vk,vkij,vj->vi', W, A[Jo], H)[:, :3]; NT = np.einsum('vk,vkij,vj->vi', W, A[Jo][..., :3, :3], N); NT /= np.linalg.norm(NT, axis=1, keepdims=True) + 1e-9
    # ---- the game's order of bones: its 32 first, then his face's and fingers'
    drv = [b['name'] for b in rig0['bones'][:rig0['drivers']]]; rest = [k for k in names if k not in drv]; order = drv + rest; at = {k: i for i, k in enumerate(order)}; lift = J['head'] - np.array(rig0['joints']['head']); bones = []
    hand_of = lambda k: 'hand_' + k[-1]
    for k in order:
        if k in drv:
            o = dict(b0[k]); h = JT[k] if k in names else JT['middle_01_' + k[-1]]; o['head'] = h.round(5).tolist(); o.pop('tail', None); bones.append(o); continue
        r = k[:-2]; d = r.split('_')[0]
        if d in DIG and k[-2] == '_' and k[-1] in 'lr': i = DIG.index(d); half = '_j' in k; n = int(r[-1]); bones.append(dict(name=k, head=JT[k].round(5).tolist(), parent=hand_of(k), kind='finger', c=[[at[hand_of(k)], 1.]], n=[0, 1, 0], p=dict(seg=n - 1, mid=False, side=k[-1])))
        else: o = dict(b0[k]) if k in b0 else dict(name=k, kind='face', n=[0, 0, 1], p={}, head=rig0['joints']['head']); o.update(kind='face', c=[[at['head'], 1.]], parent='head', head=(np.array(o['head']) + lift).round(5).tolist()); bones.append(o)
    # ---- his hands: the joints the game's remade hands have (assets/squad/tommy_rig.hands2), put where this body's are
    z = open(ROOT + '/assets/squad/tommy_rig.hands2', 'rb').read(); z = gzip.decompress(z) if z[:2] == b'\x1f\x8b' else z; i = z.find(b'{'); H2 = json.JSONDecoder().raw_decode(z[i:].decode('utf8', 'ignore'))[0]['rig']; hv = np.isin(Jo, [names.index(k) for k in names if k[:-2].split('_')[0] in DIG or k[:-2] == 'hand']); own = (hv * W).sum(1); left = PT[:, 0] > 0
    seq = np.argsort(np.where(own > .5, np.where(left, 1, 2), 0), kind='stable'); inv = np.empty(len(seq), int); inv[seq] = np.arange(len(seq)); n0 = int((own <= .5).sum()); nl = int(((own > .5) & left).sum()); J2, HA = {}, {}; tip = {}
    for S, s in (('L', 'l'), ('R', 'r')):
        j = H2[S]; F = dict(j['fingers'], thumb=j['thumb']); jn = lambda d: ('cmc', 'mcp', 'ip') if d == 'thumb' else ('mcp', 'pip', 'dip'); a = np.array([F[d][c] for d in DIG for c in jn(d)]); b = np.array([JT[f'{d}_0{q + 1}_{s}'] for d in DIG for q in range(3)]); R, k, t = similar(a, b); off = np.linalg.norm(k * a @ R.T + t - b, axis=1).max()
        pt = lambda v: (k * R @ np.array(v) + t).tolist(); dr = lambda v: (R @ np.array(v)).tolist(); print(f'hand {S}: {k:.3f} times the size, {1000 * off:.1f} mm off at most, turned {np.degrees(np.arccos((np.trace(R) - 1) / 2)):.1f} degrees')
        def dig(f): return {c: (pt(v) if c in ('cmc', 'mcp', 'pip', 'dip', 'ip', 'tip') else dr(v) if isinstance(v, list) and len(v) == 3 else v * k if isinstance(v, (int, float)) and c in ('r', 'len', 'w', 'L') else v) for c, v in f.items()}
        fr0 = json.load(open(HERE + '/hand_frame.json'))[S]; fr = {c: (pt(v) if c in ('wrist', 'knuckle') else dr(v) if isinstance(v, list) else v * k if c == 'HL' else v) for c, v in fr0.items()}; fr['wrist'] = JT['hand_' + s].tolist()
        J2[S] = dict(j, fingers={d: dig(F[d]) for d in DIG[1:]}, thumb=dig(j['thumb']), HL=j['HL'] * k, half=[at[f'{d}_j{q}_{s}'] for d in DIG for q in (1, 2, 3)], v=[n0, n0 + nl] if S == 'L' else [n0 + nl, len(P)]); tip[S] = J2[S]['fingers']['middle']['tip']
        HA[S] = dict(S=S, frame=fr, fingers=J2[S]['fingers'], thumb=J2[S]['thumb'], roles={f'{d}{q}': at[f'{d}_0{q + 1}_{s}'] for d in DIG for q in range(3)}, hand=at['hand_' + s], stats={})
    # ---- the stand-in's file
    m = {names.index(k): at[k] for k in names}; J1 = np.vectorize(m.get)(Jo)[seq].astype(np.uint8); W1 = np.round(W[seq] * 255).astype(int); W1[np.arange(len(W1)), W1.argmax(1)] += 255 - W1.sum(1); F1 = inv[g['F']]
    if 'COLOR_0' in hg['meshes'][0]['primitives'][0]['attributes']: pass
    L = lambda k: JT[k + '_l']; kn, an, toe = L('shin'), L('foot'), L('toe'); tp = np.array(tip['L']); hip = L('thigh'); top = float(P[:, 1].max())
    joints = {k: np.round(v, 5).tolist() for k, v in dict(pelvis=J['hips'], waist=J['spine_01'], spine1=J['spine_01'], spine2=J['spine_02'], neck=J['neck'], head=J['head'], top=[0, top - .02, J['head'][2]], shoulder=L('upperarm'), elbow=L('forearm'), wrist=L('hand'), knuckle=L('middle_01'), tip=tp, sternoclavicular=J['clavicle_l'], acromion=L('upperarm') + [0, .045, 0], hip=hip, knee=kn, ankle=an, ball=toe, toe=toe + [.006, 0, .07]).items()}
    rig = dict(v=2, who='tommy', joints=joints, drivers=len(drv), soft={}, parts=[], bones=bones); up = lambda v, n=5: [round(float(x), n) for x in v]
    bind = dict(sh=up(L('upperarm')), el=up(L('forearm')), ha=up([tp[0], L('hand')[1], L('hand')[2]]), hipX=float(hip[0]), hipY=float(hip[1]), kneeY=float(kn[1]), kneeX=float(kn[0]), kneeZ=float(kn[2]), ankX=float(an[0]), neckY=float(J['head'][1]), topY=top - .02, headZ=float(J['head'][2]), zOff=float(hip[2]), chestW=.155, chestD=.1, pelvisW=.15, arm=.045, leg=.07)
    buf = b''; views, acc = [], []
    def put(a, typ, ct, norm=False):
        nonlocal buf; raw = a.tobytes(); views.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(raw))); buf += raw + b'\0' * (-len(raw) % 4); x = dict(bufferView=len(views) - 1, componentType=ct, count=len(a), type=typ)
        if norm: x['normalized'] = True
        if typ == 'VEC3' and ct == 5126: x.update(min=a.min(0).tolist(), max=a.max(0).tolist())
        acc.append(x); return len(acc) - 1
    fa = lambda a: a.astype('<f4'); at_ = dict(POSITION=put(fa(PT[seq]), 'VEC3', 5126), NORMAL=put(fa(NT[seq]), 'VEC3', 5126), TEXCOORD_0=put(fa(UV[seq]), 'VEC2', 5126), JOINTS_0=put(J1, 'VEC4', 5121), WEIGHTS_0=put(W1.astype(np.uint8), 'VEC4', 5121, True)); ix = put(F1.astype('<u4').ravel(), 'SCALAR', 5125)
    ib = np.array([np.linalg.inv(about(np.zeros(3), np.eye(3), np.array(b['head']))).T for b in bones]); ibm = put(fa(ib.reshape(-1, 16)), 'MAT4', 5126)
    from PIL import Image; import io
    im = Image.new('RGB', (64, 64), (205, 150, 120)); f = io.BytesIO(); im.save(f, 'JPEG'); raw = f.getvalue(); views.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(raw))); buf += raw + b'\0' * (-len(raw) % 4)
    G = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[0, 1])], nodes=[dict(name='tommy', mesh=0, skin=0, extras=dict(rig=rig))] + [dict(name=b['name'], translation=b['head']) for b in bones], meshes=[dict(name='tommy', primitives=[dict(attributes=at_, indices=ix, material=0)])], skins=[dict(joints=list(range(1, len(bones) + 1)), inverseBindMatrices=ibm)],
             materials=[dict(name='tommy', doubleSided=True, pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=.85))], textures=[dict(source=0)], images=[dict(bufferView=len(views) - 1, mimeType='image/jpeg')], accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(buf))]); G['scenes'][0]['nodes'] = list(range(0, len(bones) + 1))
    js = json.dumps(G).encode(); js += b' ' * (-len(js) % 4); open(out + '/game.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(buf)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(buf), 0x004E4942) + buf)
    json.dump(dict(src=os.path.abspath(src), bind=bind, names=names, turn={k: T[k][:3].round(7).ravel().tolist() for k in names}, J={k: up(v) for k, v in J.items()}, hands=J2, found=HA, n0=n0, sc=up(J['clavicle_l'])), open(out + '/body.json', 'w')); print(f"{len(P)} points, {len(bones)} bones; hips {hip[1]:.3f} m, knees {kn[1]:.3f}, shoulders {L('upperarm')[1]:.3f}; {out}/game.glb {os.path.getsize(out + '/game.glb') / 1e6:.1f} MB")
if __name__ == '__main__': main(*sys.argv[1:3])
