from PIL import Image, ImageDraw, ImageFont
F='/tmp/claude-0/-home-user-ronnie-simulator/f68db5ce-bb84-53a2-ab27-09aabf60dffa/scratchpad/ly/'
import glob
f=ImageFont.truetype(F+'ab.ttf',46)
L=['NOW','1 BIG CHARACTER','2 TILES','3 SIDE MENU','4 SWIPE CARDS','5 DRAWER']
for n,k in enumerate(['home','games','character','pause']):
    im=Image.open(F+'out/'+k+'.png').convert('RGB'); s=Image.new('RGB',(3*585+80,2*(1266+92)+20),'#05071c'); d=ImageDraw.Draw(s)
    for i in range(6):
        x=20+(i%3)*605; y=(i//3)*(1358)+12
        d.text((x+292,y+38),L[i],font=f,fill='#f0b440' if i else '#ffffff',anchor='mm'); s.paste(im.crop((i*585,0,(i+1)*585,1266)),(x,y+80))
    s.save(F+f'{n+1}_{k}.jpg',quality=90)
a=Image.new('RGB',(1840,1370)); 
for n,k in enumerate(['1_home','2_games']): a.paste(Image.open(F+k+'.jpg').resize((915,1366)),(n*922,0))
a.save(F+'c1.png'); 
for n,k in enumerate(['3_character','4_pause']): a.paste(Image.open(F+k+'.jpg').resize((915,1366)),(n*922,0))
a.save(F+'c2.png')
