import sys,os
from PIL import Image,ImageDraw,ImageFont
src,out=sys.argv[1:3]; os.makedirs(out,exist_ok=True)
F=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',n)
for g,name,f in (('salad','THE SALAD BOWL','salad'),('oyster','THE OYSTERFLEET (car park)','oyster'),('waterside','WATERSIDE','waterside')):
    W=1800;pw=584;ph=round(pw*844/390);ww=W-24;wh=round(ww*9/16)
    im=Image.new('RGB',(W,90+ph+12+wh+12),(20,22,26));d=ImageDraw.Draw(im);d.text((16,18),name,font=F(46),fill='white')
    def put(k,x,y,w,h,n):
        im.paste(Image.open(f'{src}/{g}_{k}.png').convert('RGB').resize((w,h),Image.LANCZOS),(x,y))
        b=(x+w-92,y+h-92,x+w-12,y+h-12) if n>1 else (x+12,y+h-700,x+92,y+h-620);d.ellipse(b,fill=(255,221,0),outline='black',width=4);d.text(((b[0]+b[2])/2,(b[1]+b[3])/2),str(n),font=F(50),fill='black',anchor='mm')
    for i,k in enumerate(('kick','above','goal')): put(k,12+i*(pw+12),90,pw,ph,i+1)
    put('wide',12,90+ph+12,ww,wh,4)
    q=88
    while 1:
        im.save(f'{out}/now_{f}.jpg',quality=q,optimize=True)
        if os.path.getsize(f'{out}/now_{f}.jpg')<950000: break
        q-=4
    print(f,im.size,q,os.path.getsize(f'{out}/now_{f}.jpg'))
