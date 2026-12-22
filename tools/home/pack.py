#!/usr/bin/env python3
"""THE LOBBY'S PICTURES OF PEOPLE, step 2: python3 tools/home/pack.py <film folder> <who,who|all>
Takes what tools/home/film.mjs filmed and makes assets/home/s_ x_ t_ e_<who>.webp, with the emotes' sizes put into M in
js/lobbydata.js. Only what's in the folder is remade: standing pictures (s_, x_) need the 16 angles, e_ and t_ all four emotes."""
import json, os, re, sys
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); O = os.path.join(ROOT, 'assets/home/'); DATA = os.path.join(ROOT, 'js/lobbydata.js')
EM={
  'ronnie':'drum,loco,fridge,nap',
  'tommy':'ball,older,help,broccoli',
  'chloe':'ears,wagamama,calories,chester',
  'lewis':'siu,tall,legday,palace',
  'harry':'date,spike,swipe,van',
  'aidan':'guinness,splitg,drunk,kebab',
  'noah':'bellybounce,conversion,scrum,tryline',
  'oliver':'honest,live,security,unbox',
  'dylan':'acl,airguitar,oompa,bubbles',
  'connor':'ynwa,round,jig,slip',
  'ethan':'fifa,pepsi,kfc,hala',
  'ian':'abuse,cast,flip,boot',
  'alfie':'sugar,topbins,signing,tattoo',
  'aidanw':'knee,beard,spurs,year',
  'ben':'hairline,oldman,turkey,windy'}
WHEN = {'turkey': .3, 'knee': .3, 'acl': .3, 'fridge': .5, 'nap': .7}      # how far through an emote its button's picture is (else .55)
D = sys.argv[1]; WHO = list(EM) if sys.argv[2] == 'all' else sys.argv[2].split(',')
def save(im, k, q, aq=88): im.save(O + k + '.webp', 'WEBP', quality=q, method=5, alpha_quality=aq); print(k, im.size, os.path.getsize(O + k + '.webp') // 1024, 'KB')
def stand(w):
    F = [Image.open(f'{D}/{w}_{i:02d}.png').convert('RGBA') for i in range(16)]; save(F[0], 's_' + w, 86)
    S = Image.new('RGBA', (8 * 376, 2 * 720))
    for i, f in enumerate(F): S.paste(f.resize((376, 720), Image.LANCZOS), (i % 8 * 376, i // 8 * 720))
    save(S, 'x_' + w, 72)
def frames(w, e): j = json.load(open(f'{D}/e_{w}_{e}.json')); return j, [Image.open(f'{D}/e_{w}_{e}_{k:02d}.png').convert('RGBA') for k in range(j['n'])]
def emote(w, i, e):
    j, F = frames(w, e); Z = F[0].width; b = None
    for f in F:      # one box round the whole emote, so nobody jumps about
        q = f.getchannel('A').point(lambda v: 255 if v > 16 else 0).getbbox()
        if q: b = q if not b else (min(b[0], q[0]), min(b[1], q[1]), max(b[2], q[2]), max(b[3], q[3]))
    b = (max(0, b[0] - 2), max(0, b[1] - 2), min(Z, b[2] + 2), min(Z, b[3] + 2)); cw, ch = b[2] - b[0], b[3] - b[1]; C = 8; R = -(-len(F) // C)
    k0 = min(1, (22e6 / (C * cw * R * ch)) ** .5); w2, h2 = max(1, round(cw * k0)), max(1, round(ch * k0))      # a phone holds the whole sheet in memory: no more than 22 million dots
    S = Image.new('RGBA', (C * w2, R * h2))
    for k, f in enumerate(F): c = f.crop(b); S.paste(c if k0 == 1 else c.resize((w2, h2), Image.LANCZOS), (k % C * w2, k // C * h2))
    save(S, f'e_{w}_{i}', 70, 80); m = Z / j['vh']      # dots a metre; feet are .14 m up from the bottom of the frame
    return [w2, h2, j['n'], round(j['st'] / 30 * 1000), round((Z / 2 - b[0]) / cw, 4), round(ch / m, 4), round((Z - b[3]) / m - .14, 4)]
def box(f):      # leaves out thin bits (a rod, a flagpole), so the person fills the button
    a = np.asarray(f.getchannel('A')) > 40; r = np.where(a.sum(1) > f.width * .05)[0]; a = a[r[0]:r[-1] + 1]; c = np.where(a.sum(0) > f.height * .012)[0]
    return int(c[0]), int(r[0]), int(c[-1]) + 1, int(r[-1]) + 1
def buttons(w):
    S = Image.new('RGBA', (4 * 216, 264))
    for i, e in enumerate(EM[w].split(',')):
        j, F = frames(w, e); f = F[int(j['n'] * WHEN.get(e, .55))]; f = f.crop(box(f))
        if f.height > f.width * 1.22 and e != 'tall': f = f.crop((0, 0, f.width, round(f.width * 1.22)))
        k = min(212 / f.width, 262 / f.height); f = f.resize((max(1, round(f.width * k)), max(1, round(f.height * k))), Image.LANCZOS); S.paste(f, (i * 216 + (216 - f.width) // 2, 264 - f.height if f.height < 262 else 1))
    save(S, 't_' + w, 78)
data = open(DATA).read()
for w in WHO:
    if os.path.exists(f'{D}/{w}_15.png'): stand(w)
    es = EM[w].split(',')
    if all(os.path.exists(f'{D}/e_{w}_{e}.json') for e in es):
        buttons(w)
        for i, e in enumerate(es):
            v = emote(w, i, e); data, n = re.subn(rf'"e_{w}_{i}":\[[^\]]*\]', f'"e_{w}_{i}":' + json.dumps(v, separators=(',', ':')), data)
            if n != 1: sys.exit(f'e_{w}_{i} is not in js/lobbydata.js')
open(DATA, 'w').write(data)
