# the pictures for the page: name on the page <- the shot
from PIL import Image
import os
import sys
R=sys.argv[1]+'/'
M={'words':'play_pub_classic','talk':'play_pub_roam','pause':'g_pause','pauseset':'g_pause_settings','receipt':'g_end','sweep':'play_shop_sweep','bbq':'play_garden_bbq','date':'play_restaurant_date','eatoff':'play_pub_eatoff','runpub':'play_pub_runpub','prophunt':'play_pub_prophunt','imposter':'play_pub_imposter','shop':'s_shop','sndplay':'s_play'}
import re
ids=re.findall(r"\['(\w+)', '",open(os.path.dirname(os.path.abspath(__file__))+'/page.html').read()); ids=[i for i in ids if i.islower()]; tot=0; bad=[]; os.makedirs(R+'img',exist_ok=True)
for i in ids:
    f=R+M.get(i,i)+'.png'
    if not os.path.exists(f): bad.append(i+' missing'); continue
    im=Image.open(f).convert('RGB')
    if im.size!=(780,1688): bad.append(f'{i} {im.size}')
    im.save(R+'img/'+i+'.webp',quality=80,method=5); tot+=os.path.getsize(R+'img/'+i+'.webp')
print(len(ids),'pictures',tot//1024,'KB','not right:',bad)
