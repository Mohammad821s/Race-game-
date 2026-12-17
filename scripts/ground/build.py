# The ground pictures of a track, stacked in one file. python -I build.py <folder with ambientCG zips unpacked> <out.webp> name:mean ...
# mean: the brightness (0-255) the picture is brought to, so the game's lighting finds them all at the same level.
import sys
from PIL import Image
src,out,*names=sys.argv[1:]
S=1024;im=Image.new('RGB',(S,S*len(names)))
for i,n in enumerate(names):
    name,mean=n.split(':');p=Image.open(f'{src}/{name}/{name}_1K-JPG_Color.jpg').convert('RGB').resize((S,S))
    now=sum(p.convert('L').resize((1,1),Image.BOX).getpixel((0,0)) for _ in [0]);k=float(mean)/now
    im.paste(p.point(lambda v:min(255,round(v*k))),(0,S*i))
im.save(out,quality=66,method=6)
