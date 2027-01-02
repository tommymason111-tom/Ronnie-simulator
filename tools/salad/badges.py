#!/usr/bin/env python3
# TWO BADGES, drawn by us stroke by stroke: the Ford oval's script (cars/dylan6.mjs, the Focus) and the Liver bird (cars/joe5.mjs, THE KOPITE). python3 tools/salad/badges.py <folder> draws both big; then, from the top of the repo,
#   FINE=0.004,0.011 node tools/salad/trace.mjs <folder>/ford.png fordword words '' 000000,f4f6fa      and the same with FINE=0.0035,0.012 for <folder>/liver.png liverbird
# turns them into triangles in logos.json. logos.mjs lays them on a car, in any colour (o.c)
import sys
from math import *
from PIL import Image, ImageDraw
OUT=sys.argv[1]; S=1000
def spline(L,n=16):
    P=[L[0]]+L+[L[-1]];R=[]
    for i in range(1,len(P)-2):
        a,b,c,d=P[i-1:i+3]
        for j in range(n):
            t=j/n;R.append(tuple(.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t**3) for k in range(len(b))))
    return R+[tuple(L[-1])]
class Pic:
    def __init__(s,w,h,bg='white'): s.w=w;s.h=h;s.im=Image.new('RGB',(int(w*S),int(h*S)),bg);s.d=ImageDraw.Draw(s.im)
    def px(s,x,y): return ((x+s.w/2)*S,(s.h/2-y)*S)
    def rib(s,L,c,smooth=True):
        M=spline(L) if smooth else L
        for i,(x,y,w) in enumerate(M):
            a,b=s.px(x,y);r=w/2*S;s.d.ellipse((a-r,b-r,a+r,b+r),fill=c)
            if i:
                q=M[i-1];l=hypot(x-q[0],y-q[1]) or 1;nx,ny=-(y-q[1])/l,(x-q[0])/l
                s.d.polygon([s.px(x+nx*w/2,y+ny*w/2),s.px(x-nx*w/2,y-ny*w/2),s.px(q[0]-nx*q[2]/2,q[1]-ny*q[2]/2),s.px(q[0]+nx*q[2]/2,q[1]+ny*q[2]/2)],fill=c)
    def poly(s,L,c): s.d.polygon([s.px(*p) for p in L],fill=c)
# FORD: the script, one unit = half the oval across
p=Pic(1.9,.8,'black'); W='#f4f6fa'
T=.050
# F: the long top stroke, curled in at its left end
p.rib([(-.575,.055,.020),(-.625,.030,.036),(-.680,.060,.046),(-.695,.120,.050),(-.655,.185,.054),(-.560,.222,.056),(-.440,.218,.054),(-.320,.200,.052),(-.215,.200,.050),(-.130,.228,.040),(-.080,.268,.016)],W)
# F: its stem, with the foot curled up to the left
p.rib([(-.330,.190,.040),(-.365,.120,.062),(-.395,.020,.072),(-.430,-.080,.070),(-.485,-.155,.056),(-.560,-.185,.044),(-.630,-.170,.040),(-.665,-.125,.034),(-.650,-.085,.022)],W)
# F: the bar
p.rib([(-.510,.005,.016),(-.460,.032,.034),(-.380,.030,.040),(-.300,.022,.038),(-.245,.045,.022),(-.225,.080,.012)],W)
# o
def ring(cx,cy,a,b,sl,w0,w1,t0=0,t1=360):
    L=[]
    for i in range(49):
        t=radians(t0+(t1-t0)*i/48);x=a*cos(t);y=b*sin(t);L.append((cx+x+sl*y,cy+y,w0+(w1-w0)*abs(cos(t+.35))))
    p.rib(L,W,False)
ring(-.140,-.060,.078,.100,.30,.026,.058)
# the stroke out of the o, over into the r
p.rib([(-.130,.035,.022),(-.080,.020,.026),(-.030,.030,.030),(.010,.055,.034),(.040,.050,.040)],W)
# r
p.rib([(.050,.062,.028),(.040,.010,.056),(.015,-.075,.060),(-.010,-.160,.050)],W)
p.rib([(.030,-.030,.022),(.075,.030,.034),(.130,.060,.046),(.185,.045,.048),(.205,.010,.034)],W)
# d: bowl, then the tall stroke, looped over to the left at the top and flicked out at the foot
ring(.345,-.055,.082,.100,.30,.026,.058)
p.rib([(.250,.215,.016),(.290,.262,.030),(.370,.280,.040),(.450,.250,.050),(.490,.180,.058),(.485,.090,.062),(.460,-.010,.062),(.440,-.095,.058),(.460,-.150,.046),(.520,-.160,.036),(.590,-.125,.026),(.640,-.075,.014)],W)
p.im.save(OUT+'/ford.png')
p=Pic(1.1,1.2,'black'); W='#f4f6fa'; O='black'
def leaf(a,b,c,w): # a feather: from a by b to a point at c
    p.rib([(a[0],a[1],w*.55),(b[0],b[1],w),((b[0]+c[0]*1.6)/2.6,(b[1]+c[1]*1.6)/2.6,w*.80),(c[0],c[1],.006)],W)
# THE LIVER BIRD: stood facing left, its wings up, a bit of seaweed in its beak
# its wings, up and out: the long feathers first, then the arm along the top
for b,c in [((.215,.250),(.215,.505)),((.255,.230),(.315,.475)),((.275,.185),(.395,.405)),((.275,.130),(.440,.310)),((.255,.075),(.445,.205)),((.220,.030),(.415,.105)),((.175,-.010),(.350,.020))]: leaf((.07,.06),b,c,.066)
p.rib([(.020,.100,.10),(.090,.155,.085),(.160,.240,.070),(.195,.330,.050)],W)
for b,c in [((-.320,.130),(-.440,.330)),((-.335,.080),(-.490,.235)),((-.320,.030),(-.490,.130)),((-.285,-.015),(-.455,.025)),((-.235,-.045),(-.385,-.065))]: leaf((-.12,.03),b,c,.066)
p.rib([(-.100,.030,.09),(-.180,.050,.080),(-.265,.100,.060),(-.335,.190,.040)],W)
# body, chest out; neck; head; beak
p.rib([(-.062,.385,.080),(-.025,.270,.092),(-.050,.110,.165),(-.065,.010,.225),(-.030,-.085,.205),(.015,-.150,.130),(.030,-.190,.090)],W)
D=.075
p.rib([(-.050,.318+D,.100),(-.085,.335+D,.105)],W)
p.poly([(-.105,.385+D),(-.170,.375+D),(-.225,.335+D),(-.238,.285+D),(-.222,.270+D),(-.205,.300+D),(-.160,.308+D),(-.110,.290+D)],W)
for a,b in [((-.040,.370+D),(-.020,.440+D)),((-.020,.350+D),(.030,.405+D)),((-.005,.325+D),(.060,.350+D))]: p.rib([(a[0],a[1],.040),((a[0]+b[0])/2,(a[1]+b[1])/2,.026),(b[0],b[1],.006)],W)
# its tail
for c in [(.300,-.330),(.245,-.400),(.175,-.440),(.105,-.440)]: p.rib([(.020,-.150,.05),((.020+c[0])/2+.01,(-.150+c[1])/2,.060),(c[0],c[1],.010)],W)
# legs: feathered at the top, three toes and one behind
for x,y in [(-.095,-.470),(.020,-.485)]:
    p.rib([(x+.030,-.160,.090),(x+.030,-.235,.070),(x+.020,-.300,.034),(x+.010,y+.03,.030)],W)
    for t in [(-.110,-.010),(-.055,-.045),(.030,-.045)]: p.rib([(x+.010,y+.03,.030),(x+t[0]*.6,y+t[1]*.4,.028),(x+t[0],y+t[1],.010)],W)
# its eye; what it's got in its beak
p.d.ellipse((*p.px(-.110,.358+D),*p.px(-.086,.334+D)),fill=O)
for a,b in [((-.215,.262+D),(-.285,.300+D)),((-.225,.245+D),(-.300,.235+D)),((-.215,.235+D),(-.262,.170+D)),((-.200,.240+D),(-.195,.165+D))]: p.rib([(a[0],a[1],.014),((a[0]+b[0])/2,(a[1]+b[1])/2,.034),(b[0],b[1],.008)],W)
p.rib([(-.205,.290+D,.016),(-.212,.240+D,.016)],W)
# its feathers, one from the next
for c,f in [((.06,.07),[(.255,.345),(.315,.300),(.335,.235),(.330,.165),(.290,.090),(.235,.030)]),((-.11,.02),[(-.375,.165),(-.395,.100),(-.370,.045),(-.325,-.010)])]:
    for x,y in f: u=.42; p.rib([(c[0]+(x-c[0])*u,c[1]+(y-c[1])*u,.004),(c[0]+(x-c[0])*.75,c[1]+(y-c[1])*.75,.011),(x+(x-c[0])*.12,y+(y-c[1])*.12,.014)],O)
# lines let into it: breast feathers
for L in [[(-.130,.120),(-.085,.085),(-.035,.110)],[(-.150,.045),(-.090,.005),(-.020,.040)],[(-.125,-.035),(-.065,-.070),(.000,-.040)]]: p.rib([(L[0][0],L[0][1],.006),(L[1][0],L[1][1],.014),(L[2][0],L[2][1],.006)],O)
p.im.save(OUT+'/liver.png')
