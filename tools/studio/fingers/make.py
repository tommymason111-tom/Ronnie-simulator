# the pictures put together: make.py <TITLE> <fps> <out.mp4>: upright, his palm on the left, the side on the right, the angles against their limits under them
import json,sys,subprocess,numpy as np; from PIL import Image,ImageDraw,ImageFont
T_,fps,out=sys.argv[1],int(sys.argv[2]),sys.argv[3]; W=json.load(open('words.json')); F=lambda s,w='Bold':ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{w}.otf',s); A=[F(58),F(40,'SemiBold'),F(34,'Medium'),F(50),F(30,'Medium')]
LUT=np.clip(255*(np.arange(256)/255*1.42)**.94,0,255).astype('u1'); full='index middle ring little'.split(); BL,GR,DK='#2563c9','#5a5e68','#18181f'
LIM=dict(finger=(('KNUCKLE','knuckle',-20,90),('MIDDLE JOINT','middle',0,105),('END JOINT','end',-5,80)),thumb=(('AWAY FROM HAND','out',0,60),('KNUCKLE','knuckle',-10,60),('END JOINT','end',-15,80)))
def frame(i):
    r=W[i]; im=Image.new('RGB',(1080,1440),'white'); d=ImageDraw.Draw(im); d.text((540,34),f"{T_}'S FINGERS, HOW FAR THEY BEND",font=A[1],fill=GR,anchor='mt'); d.text((540,92),r['head'],font=A[0],fill=DK,anchor='mt'); d.text((540,168),r['note'],font=A[1],fill=BL,anchor='mt')
    for v,x in (('palm',0),('side',540)): im.paste(Image.fromarray(LUT[np.asarray(Image.open(f'pics/{v}_{i:04d}.jpg').convert('RGB'))]),(x,235))
    y=1035; f=r['f']
    if f in full or f=='thumb':
        for n,k,a,b in LIM['thumb' if f=='thumb' else 'finger']:
            v=r['q'][f][k]; x0,x1=400,960; X=lambda t:x0+(x1-x0)*(t-a)/(b-a); d.text((380,y+22),n,font=A[2],fill=DK,anchor='rm'); d.rounded_rectangle((x0,y+10,x1,y+34),12,fill='#e6e8ee'); z=X(0); d.rounded_rectangle((min(z,X(v))-1,y+10,max(z,X(v))+1,y+34),8,fill=BL); d.line((z,y+4,z,y+40),fill=DK,width=3); d.ellipse((X(v)-17,y+5,X(v)+17,y+39),fill=BL); d.text((x0,y+50),f'{a}°',font=A[4],fill=GR,anchor='mt'); d.text((x1,y+50),f'limit {b}°',font=A[4],fill=GR,anchor='rt'); d.text((X(v),y-4),f'{round(v)}°',font=A[4],fill=DK,anchor='mb'); y+=122
    else: d.text((540,y+40),{'side':'Up to 20° each side of straight','fist':'Knuckles up to 90°, middle joints up to 105°'}[f],font=A[2],fill=DK,anchor='mt')
    return im
if __name__=='__main__':
    if len(sys.argv)>4: [frame(int(i)).save(f'f{i}.png') for i in sys.argv[4:]]; sys.exit()
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1440','-r',str(fps),'-i','-','-c:v','libx264','-threads','2','-preset','medium','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',out],stdin=subprocess.PIPE); [p.stdin.write(frame(i).tobytes()) for i in range(len(W))]; p.stdin.close(); assert p.wait()==0; print(out,len(W)/fps,'s')
