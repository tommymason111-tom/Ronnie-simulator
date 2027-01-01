import sys
from PIL import Image
n=sys.argv[1]; L=sys.argv[2].split(','); s=Image.new('RGB',(1500,652*len(L)))
for i,k in enumerate(L): s.paste(Image.open('strip/'+k+'.png').convert('RGB').resize((1500,649)),(0,i*652))
s.save(n)
