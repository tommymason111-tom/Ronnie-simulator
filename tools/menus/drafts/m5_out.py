# the page's pictures: <id>.webp (now), s_<id>.webp (the five), t_<id>.webp (all six small)
from PIL import Image
import os
S='/tmp/claude-0/-home-user-ronnie-simulator/f68db5ce-bb84-53a2-ab27-09aabf60dffa/scratchpad/'; O=S+'mb/page2/'; os.makedirs(O,exist_ok=True)
N=dict(tommy='tommy_trip',chloe='chloe_diet',lewis='lewis_siu',harry='harry_dating',aidan='aidan_beer',noah='noah_tackle',oliver='oliver_flash',dylan='dylan_oasis',connor='connor_jig',ethan='ethan_pepsi',ian='ian_bbq',ian2='ian_rod',alfie='alfie_nutmeg',aidanw='aidanw_knee',ben='ben_turkey',joe='joe_worm')
J=[('at_'+k,S+f'ly2/now/{n}.png') for k,n in N.items()]+[('sndscore',S+'mb/picked/sndplay_now.png')]
for k,f in J:
    a=Image.open(f).convert('RGB'); a=a if a.size==(780,1688) else a.resize((780,1688),Image.LANCZOS); b=Image.open(S+f'ly2/strip/{k}.png').convert('RGB'); assert b.size==(3900,1688)
    a.save(O+k+'.webp',quality=86,method=6); b.save(O+'s_'+k+'.webp',quality=86,method=6)
    t=Image.new('RGB',(2340,844)); t.paste(a.resize((390,844),Image.LANCZOS),(0,0)); t.paste(b.resize((1950,844),Image.LANCZOS),(390,0)); t.save(O+'t_'+k+'.webp',quality=82,method=6)
print(len(J),'rows')
