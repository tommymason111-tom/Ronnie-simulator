import sys; from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
F=lambda s,b=True: ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-%s.otf'%('Bold' if b else 'Medium'),s)
BLUE=(38,104,214); INK=(24,26,32); RED=(214,52,40)
def mask(im):
    r,gg,b=im.convert('RGB').split(); return ImageChops.subtract(b,r).point(lambda v:255 if v>22 else 0).filter(ImageFilter.MedianFilter(5))
def mask0(im): g=ImageChops.difference(im.convert('RGB'),Image.new('RGB',im.size,'white')).convert('L'); return g.point(lambda v:255 if v>9 else 0)
def over(t,m,a=.42):
    k=mask(m); e=ImageChops.subtract(k.filter(ImageFilter.MaxFilter(7)),k.filter(ImageFilter.MinFilter(3))); o=t.convert('RGB').copy(); tint=Image.new('RGB',o.size,(92,150,235)); o.paste(tint,(0,0),k.point(lambda v:int(v*a))); o.paste(Image.new('RGB',o.size,BLUE),(0,0),e); return o
def lift(im,x,y): o=Image.new('RGB',im.size,'white'); o.paste(im,(x,y)); return o
def text(d,x,y,s,f,c=INK,an='ma'): d.text((x,y),s,font=f,fill=c,anchor=an)
def sheet(out,t,m,cols,notes,crop=(150,60,850,1300)):
    w,h=crop[2]-crop[0],crop[3]-crop[1]; W=w*3; top=120; gap=20; foot=150; o=Image.new('RGB',(W,top+2*h+gap+foot),'white'); d=ImageDraw.Draw(o)
    for i,(s,c) in enumerate(cols): text(d,w*i+w//2,36,s,F(46),c)
    for r,k in enumerate(('front','side')):
        a=Image.open(t%k).convert('RGB'); b=lift(Image.open(m%k).convert('RGB'),0,-21)
        for i,im in enumerate((a,b,over(a,b))): o.paste(im.crop(crop),(w*i,top+r*(h+gap)))
    for i,s in enumerate(notes): text(d,W//2,top+2*h+gap+14+i*62,s,F(42,False))
    return o,d,(w,h,top,gap,crop)
Y=lambda y,g,r: int(g[2]+r*(g[1]+g[3])+(1.86-y)*650-g[4][1])
