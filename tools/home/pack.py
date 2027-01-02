#!/usr/bin/env python3
"""THE LOBBY'S PICTURES OF PEOPLE, step 2: python3 tools/home/pack.py <film folder> <who,who|all>
Takes what tools/home/film.mjs filmed and makes assets/home/s_, b_ and t_<who>.webp. Only what's in the folder is remade: s_ needs
the standing picture, b_ the head and shoulders, t_ all four emotes."""
import json, os, sys
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); O = os.path.join(ROOT, 'assets/home/')
EM={
  'ronnie':'drum,loco,fridge,stutter',
  'tommy':'ball,older,help,broccoli',
  'chloe':'ears,wagamama,calories,chester',
  'lewis':'siu,tall,legday,palace',
  'harry':'date,spike,swipe,van',
  'aidan':'guinness,splitg,drunk,kebab',
  'noah':'bellybounce,onebite,reddevil,tryline',
  'oliver':'honest,live,security,unbox',
  'dylan':'acl,airguitar,oompa,bubbles',
  'connor':'ynwa,round,jig,slip',
  'ethan':'fifa,pepsi,kfc,hala',
  'ian':'abuse,cast,flip,boot',
  'alfie':'sugar,topbins,signing,tattoo',
  'aidanw':'knee,beard,spurs,year',
  'ben':'hairline,oldman,turkey,windy',
  'joe':'worm,reds,scout,aisle4'}
WHEN = {'turkey': .3, 'knee': .3, 'acl': .3, 'fridge': .54, 'stutter': .39, 'onebite': .285, 'reddevil': .67}      # how far through an emote its button's picture is (else .55)
D = sys.argv[1]; WHO = list(EM) if sys.argv[2] == 'all' else sys.argv[2].split(',')
def save(im, k, q, aq=88): im.save(O + k + '.webp', 'WEBP', quality=q, method=5, alpha_quality=aq); print(k, im.size, os.path.getsize(O + k + '.webp') // 1024, 'KB')
def stand(w): save(Image.open(f'{D}/{w}_00.png').convert('RGBA'), 's_' + w, 86)
def bust(w): save(Image.open(f'{D}/{w}_bust.png').convert('RGBA'), 'b_' + w, 84)
def frames(w, e): j = json.load(open(f'{D}/e_{w}_{e}.json')); return j, [Image.open(f'{D}/e_{w}_{e}_{k:02d}.png').convert('RGBA') for k in range(j['n'])]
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
for w in WHO:
    if os.path.exists(f'{D}/{w}_00.png'): stand(w)
    if os.path.exists(f'{D}/{w}_bust.png'): bust(w)
    if all(os.path.exists(f'{D}/e_{w}_{e}.json') for e in EM[w].split(',')): buttons(w)
