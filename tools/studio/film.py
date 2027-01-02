import subprocess, json, sys; from sheet import *; from functools import lru_cache
W,H=1080,1440; ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart','tommy_walk_now.mp4'],stdin=subprocess.PIPE)
T=lambda k,i: Image.open(f'w1/{k}_{i:04d}.jpg').convert('RGB'); M=lru_cache(200)(lambda k,i: Image.open(f'm1/{k}_{i%65:03d}.jpg').convert('RGB'))
@lru_cache(20)
def head(a,b,c=''):
    o=Image.new('RGB',(W,H),'white'); d=ImageDraw.Draw(o); text(d,W//2,40,a,F(54)); text(d,W//2,112,b,F(38,False),(90,94,104)); 
    if c: x,y=c.split('|'); text(d,W//4,220,x,F(40)); text(d,3*W//4,220,y,F(40),BLUE)
    return o
J=json.load(open('w1/bones.json')); D=json.load(open('man_07_01.json')); a,b=D['hs']; m=lambda v:sum(v)/len(v); PX=1200/(2*4.3*0.24933); tz=m([(q['hipl'][2]+q['hipr'][2])/2-q['root'][2] for q in J]); tx=m([(q['hipl'][0]+q['hipr'][0])/2-q['root'][0] for q in J]); mx=m([q['hipC'][0] for q in D['f'][a:b]]); OFF={'side':(round(-tz*PX),0),'front':(round((tx-mx)*PX),0)}; print(OFF)
put=lambda o: ff.stdin.write(o.tobytes()); SC=int(sys.argv[1]) if len(sys.argv)>1 else 1
for k,n in (('front','FROM THE FRONT'),('side','FROM THE SIDE'),('back','FROM BEHIND')):
    for i in range(0,150,SC): o=head('TOMMY NOW',n).copy(); o.paste(T(k,i).resize((960,1280)),(60,160)); put(o)
for k,n in (('side','from the side'),('front','from the front')):
    for i in range(0,150,SC):
        o=head('SIDE BY SIDE',n,'TOMMY|REAL PERSON').copy()
        for q,im in enumerate((T(k,i),M(k,i*2))): o.paste(im.crop((132,60,767,1200)).resize((540,969)),(540*q,330))
        put(o)
for k,n in (('side','slowed down, same moment of the step'),('front','slowed down, same moment of the step')):
    L=[over(T(k,17+i),lift(M(k,round(4+65*i/31)),*OFF[k])).resize((960,1280)) for i in range(31)]
    for r in range(3):
        for i in range(0,62,SC): o=head('ONE OVER THE OTHER',n).copy(); o.paste(L[i//2],(60,160)); put(o)
ff.stdin.close(); ff.wait()
