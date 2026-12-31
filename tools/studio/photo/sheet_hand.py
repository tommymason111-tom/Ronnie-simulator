import sys, os; R=__import__('os').environ['WORK']; sys.path.insert(0,R+'/sal/tools/studio')
from PIL import Image, ImageDraw; import sheet as Sh
F,INK,text,BLUE=Sh.F,Sh.INK,Sh.text,Sh.BLUE; X=R+'/studio/photo/fit/'; ph=Image.open(os.environ['PHOTO']).convert('RGB'); o=Image.open(X+'s10_white.png'); n=Image.open(X+'s12_white.png'); w,h,g=820,560,26; bx=(98,672,318,822)
crop=lambda im,k: im.crop(tuple(round(v*k) for v in bx)).resize((w,h),3); V=[Image.open(X+f'h5_{i}.png').convert('RGBA') for i in (0,1,2)]
def on(im,b): im=im.crop(b).resize((w,h),1); q=Image.new('RGBA',(w,h),(232,234,240,255)); q.alpha_composite(im); return q.convert('RGB')
A=[(crop(ph,1),'YOUR PHOTO',INK),(crop(o,o.width/1012),'BEFORE: FLAT',INK),(crop(n,n.width/1012),'NOW: CURVED',BLUE)]; B=[(on(V[0],(0,70,732,570)),'NOW, FROM ABOVE',BLUE),(on(V[1],(0,40,732,540)),'FROM THE FINGERTIPS',BLUE),(on(V[2],(68,90,800,590)),'HIS OTHER HAND',BLUE)]
im=Image.new('RGB',(3*w+4*g,170+2*(h+130)),'white'); d=ImageDraw.Draw(im); text(d,im.width//2,34,"TOMMY'S HANDS, CURVED",F(100))
for r,row in enumerate((A,B)):
    for i,(p,t,c) in enumerate(row): x=g+i*(w+g); y=170+r*(h+130); im.paste(p,(x,y)); text(d,x+w//2,y+h+24,t,F(54),c)
im.save(R+'/studio/photo/tommy_hands.jpg',quality=91); print(im.size)
