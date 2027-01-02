#!/usr/bin/env python3
"""neck.py <who> [--in=a.glb --out=b.glb] [--up=metres]: SOMEBODY'S NECK LOOKS TOO LONG (the owner, 2 January 2027, of Joe: "bring his shoulders up or head down"). His shoulders, collarbones and arms go up, all of them together, and the slope from his neck rises with them, less and less towards the neck and down the ribs; his head, face, hands, arms' length, waist and legs stay where they are. Points, joints, bones and the hands' frames together, so every walk, emote and hold is as it was, that much higher.
Works on a body in the game (assets/squad/<who>_body.glb) and on a plain one (tools/rig/plain) alike, from the same numbers (NECK). NOT safe to run twice: start from the one in git (the rig says `neck` once it's done, and it stops)."""
import sys, numpy as np
import mend
NECK = {'joe': dict(up=.026)}      # (he had the thinnest neck of the sixteen, next to the lowest shoulders and nearly the steepest slope: 6.4% of his height from chin to shoulder, the others' middle 6.6; but 2.1% of slope against 1.5)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); opt = lambda k, d=None: next((a.split('=', 1)[1] for a in sys.argv if a.startswith(k + '=')), d)
def rise(p, sh, nk):      # (how much of it each place gets, 0 to 1, arms straight out. sh, nk: his shoulder and neck joints)
    p = np.atleast_2d(p); x = np.abs(p[:, 0]); s = abs(sh[0]); out = ss(.018, s * .72, x); arm = ss(s * .80, s * 1.12, x); ribs = ss(sh[1] - .24, sh[1] - .01, p[:, 1]); return out * np.maximum(ribs, arm)
def raise_(b, up):
    R = b.rig; J = R['joints']; sh, nk = np.array(J['shoulder'], float), np.array(J['neck'], float); B = R['bones']; names = [q['name'] for q in B]
    at = lambda p: float(rise(p, sh, nk)[0]) * up; hd = [i for i, q in enumerate(B) if q['name'] == 'head' or q.get('kind') == 'face']; hw = (b.W * np.isin(b.J, hd)).sum(1)
    # his head never moves: face, jaw, hair and glasses by their own bones (the jaw's and mouth's aren't 'head': left out, they were dragged up 25 mm and his face was squashed), and any skin joined to them from just under his chin up
    face = (b.W * np.isin(b.J, [i for i in hd if B[i].get('kind') == 'face'])).sum(1) > .5; skin = np.isin(b.of, np.unique(b.of[face])); hj = J['head'][1]; still = np.maximum(ss(.3, .75, hw), np.where(skin, ss(hj - .025, hj + .012, b.P[:, 1]), 0)); k = rise(b.P, sh, nk) * up * (1 - still); firm = hw > .75
    for q in B:      # (bones and patches go with the skin round them; an arm's own all the way)
        arm = q['name'].startswith(('upperarm', 'forearm', 'hand', 'fingers', 'middle')) or q.get('kind') == 'finger'
        if q.get('kind') == 'face' or q['name'] == 'head' or q['name'] in ('neck', 'chest') or q['name'].startswith('spine'): continue
        d = up if arm else at(q['head']) * (1 - float(ss(hj - .025, hj + .012, q['head'][1])) if q['name'].startswith('neck') else 1); q['head'] = [q['head'][0], round(q['head'][1] + d, 5), q['head'][2]]
        if q.get('tail'): d = up if arm or q['name'].startswith('clavicle') else at(q['tail']); q['tail'] = [q['tail'][0], round(q['tail'][1] + d, 5), q['tail'][2]]
    for j in ('shoulder', 'elbow', 'wrist', 'knuckle', 'tip', 'acromion'): J[j] = [J[j][0], round(J[j][1] + up, 5), J[j][2]]
    J['sternoclavicular'][1] = round(J['sternoclavicular'][1] + at(J['sternoclavicular']), 5)
    def hands(o):      # (places, not directions)
        if isinstance(o, dict):
            for n, v in o.items():
                if n in ('wrist', 'knuckle', 'mcp', 'pip', 'dip', 'tip', 'cmc', 'ip') and isinstance(v, list) and len(v) == 3 and isinstance(v[0], (int, float)): o[n] = [v[0], v[1] + up, v[2]]
                else: hands(v)
    hands(R['hands']); R['stock'] = [R['stock'][0], round(R['stock'][1] - up, 4), R['stock'][2]]; R['neck'] = up
    was = b.P.copy(); b.P[:, 1] += k; assert np.abs(b.P - was)[firm].max() < 1e-9, 'his head moved'; on = np.abs(b.P - was).max(1) > 1e-5; b.weld(); b.normals(on); return on
if __name__ == '__main__':
    who = sys.argv[1]; src, out = opt('--in'), opt('--out'); b = mend.Body(who) if not src else mend.Body(who, path=src)
    if b.rig.get('neck'): sys.exit(f'{who}: done already ({1000 * b.rig["neck"]:.0f} mm). Start from the one in git')
    up = float(opt('--up', NECK[who]['up'])); on = raise_(b, up)
    if out: b.f = out
    b.save('neck'); J = b.rig['joints']; print(who, f'{1000 * up:.0f} mm up, {int(on.sum())} points; shoulder joint now {J["shoulder"]}')
