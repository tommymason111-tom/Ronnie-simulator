# the people doing their attacks, cut out like stickers: a cream edge with ink round it. python3 cut2.py [names]
import sys,os
import numpy as np
from PIL import Image,ImageFilter
S='/tmp/claude-0/-home-user-ronnie-simulator/f68db5ce-bb84-53a2-ab27-09aabf60dffa/scratchpad/ly2/'
A='/tmp/claude-0/-home-user-ronnie-simulator/f68db5ce-bb84-53a2-ab27-09aabf60dffa/scratchpad/sal/assets/'
# name: picture, (left, top, right, bottom of the person to keep, 0-1), height out, what to take away
J={
 'tommy_a':('film/e_tommy_ball_05.png',(0,0,1,.66),560,''),
 'noah_a':('film/e_noah_tryline_07.png',(0,0,1,1),520,'pitch'),
 'noah_b':('film/e_noah_tryline_05.png',(0,0,1,1),520,'pitch'),
 'aidan_a':('film/e_aidan_drunk_07.png',(0,0,1,.66),560,''),
 'aidan_b':('film/e_aidan_guinness_13.png',(0,0,1,.62),520,''),
 'harry_a':('film/e_harry_swipe_05.png',(0,0,1,.62),560,''),
 'harry_b':('film/e_harry_swipe_11.png',(0,0,1,.62),560,''),
 'ethan_a':('film/e_ethan_pepsi_01.png',(0,0,1,.62),560,'left'),
 'ethan_b':('film/e_ethan_pepsi_05.png',(0,0,1,.62),560,'left'),
 'connor_a':('film/e_connor_jig_05.png',(0,0,1,1),620,''),
 'connor_b':('film/e_connor_jig_01.png',(0,0,1,1),620,''),
 'lewis_a':('film/e_lewis_siu_09.png',(0,0,1,1),620,''),
 'lewis_b':('film/e_lewis_siu_04.png',(0,0,1,1),620,''),
 'ian_a':('film/e_ian_flip_08.png',(0,0,1,.8),600,''),
 'ian_b':('film/e_ian_flip_13.png',(0,0,1,.8),600,''),
 'ian_c':('film/e_ian_cast_05.png',(0,.0,1,1),600,'top'),
 'chloe_a':('film/e_chloe_calories_05.png',(0,0,1,.6),560,''),
 'chloe_b':('film/e_chloe_calories_08.png',(0,0,1,.6),560,''),
 'aidanw_a':('film/e_aidanw_knee_03.png',(0,0,1,1),620,''),
 'aidanw_b':('film/e_aidanw_knee_10.png',(0,0,1,1),420,''),
 'oliver_a':('film/e_oliver_live_05.png',(0,0,1,.62),560,''),
 'dylan_a':('film/e_dylan_airguitar_05.png',(0,0,1,.64),560,''),
 'dylan_b':('film/e_dylan_airguitar_09.png',(0,0,1,.64),560,''),
 'alfie_a':('film/e_alfie_topbins_g_05.png',(0,0,1,1),620,''),
 'joe_a':('film/e_joe_worm_10.png',(0,0,1,1),330,'only'),
 'joe_b':('film/e_joe_worm_13.png',(0,0,1,1),230,'only'),
 'joe_c':('film/e_joe_worm_17.png',(0,0,1,1),250,'only'),
 'joe_d':('film/e_joe_worm_05.png',(0,0,1,1),330,'only'),
 'ronnie_h':('../sal/assets/home/s_ronnie.webp',(0,0,1,.42),420,''),
 'ben_a':('film/e_ben_hairline_03.png',(0,0,1,.62),560,''),
 'ben_b':('film/e_ben_hairline_06.png',(0,0,1,.62),560,''),
}
def blob(a):
    # the biggest piece that's joined up
    from collections import deque
    s=6; m=(np.asarray(Image.fromarray(a).resize((a.shape[1]//s,a.shape[0]//s),Image.BOX))>40); seen=np.zeros(m.shape,int); best=(0,0); n=0
    for y in range(m.shape[0]):
        for x in range(m.shape[1]):
            if m[y,x] and not seen[y,x]:
                n+=1; q=deque([(y,x)]); seen[y,x]=n; c=0
                while q:
                    j,i=q.popleft(); c+=1
                    for dj,di in ((1,0),(-1,0),(0,1),(0,-1)):
                        u,v=j+dj,i+di
                        if 0<=u<m.shape[0] and 0<=v<m.shape[1] and m[u,v] and not seen[u,v]: seen[u,v]=n; q.append((u,v))
                if c>best[0]: best=(c,n)
    k=Image.fromarray(((seen==best[1])*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)).resize((a.shape[1],a.shape[0]),Image.BICUBIC); return np.minimum(a,np.where(np.asarray(k)>60,255,0).astype('uint8'))
def edge(im,cream=8,ink=5,cols=((255,246,224),(27,20,51))):
    p=cream+ink+4; w,h=im.size; o=Image.new('RGBA',(w+2*p,h+2*p)); o.paste(im,(p,p)); a=o.getchannel('A').point(lambda v:255 if v>90 else 0)
    def grow(a,r): 
        b=a
        while r>0: q=min(r,3); b=b.filter(ImageFilter.MaxFilter(2*q+1)) if q<3 else b.filter(ImageFilter.GaussianBlur(3)).point(lambda v:255 if v>8 else 0); r-=q if q<3 else 6
        return b.filter(ImageFilter.GaussianBlur(1.1))
    a1=grow(a,cream); a2=grow(a1.point(lambda v:255 if v>120 else 0),ink)
    r=Image.new('RGBA',o.size,cols[1]+(0,)); r.putalpha(a2); c=Image.new('RGBA',o.size,cols[0]+(0,)); c.putalpha(a1); r.alpha_composite(c); r.alpha_composite(o); return r
def light(im,k=1.0): return im
only=sys.argv[1:]
for n,(f,box,h,how) in J.items():
    if only and n not in only: continue
    if not os.path.exists(S+f): print('no',f); continue
    im=Image.open(S+f).convert('RGBA'); a=np.asarray(im).copy()
    if how=='pitch':
        r,g,b=[a[...,i].astype(int) for i in range(3)]; gr=(g>r+18)&(g>b+10); a[...,3][gr]=0; rows=(a[...,3]>40).sum(1); a[...,3][rows>a.shape[1]*.9]=0
    if how=='goal':
        c=a[...,:3].astype(int); sat=c.max(2)-c.min(2); x=np.arange(a.shape[1])[None,:]; g=(x>a.shape[1]*.62)&(sat<42); a[...,3][g]=0; a[...,3][:, int(a.shape[1]*.93):]=0
    if how=='left': a[...,3][int(a.shape[0]*.36):,:int(a.shape[1]*.30)]=0
    if how=='top': a[...,3][:int(a.shape[0]*.42),:]=0
    if how!='all': a[...,3]=blob(a[...,3])
    im=Image.fromarray(a); b=im.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox(); w0,h0=b[2]-b[0],b[3]-b[1]
    im=im.crop((int(b[0]+box[0]*w0),int(b[1]+box[1]*h0),int(b[0]+box[2]*w0),int(b[1]+box[3]*h0))); im=im.resize((int(im.width*h/im.height),h),Image.LANCZOS)
    im=edge(im)
    if box[3]<1: im=im.crop((0,0,im.width,im.height-17))
    im.save(S+f'cut/{n}.png'); print(n,im.size)
