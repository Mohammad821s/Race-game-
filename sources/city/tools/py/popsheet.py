# python -I py/popsheet.py folder out.jpg [n=20] [cols=4] [scale=1]    the worst pops of tools/poptest.mjs: before | after
import sys,glob,os
from PIL import Image,ImageDraw
f,out=sys.argv[1:3];n=int(sys.argv[3]) if len(sys.argv)>3 else 20;cols=int(sys.argv[4]) if len(sys.argv)>4 else 4
L=sorted((p for d in f.split(',') for p in glob.glob(d+'/*.jpg')),key=lambda p:-int(os.path.basename(p)[:5]))[:n]
I=[Image.open(p).convert('RGB') for p in L];w,h=I[0].size;rows=(len(I)+cols-1)//cols
s=Image.new('RGB',(cols*(w+6),rows*(h+18)));d=ImageDraw.Draw(s)
for i,(p,im) in enumerate(zip(L,I)):
    x,y=(i%cols)*(w+6),(i//cols)*(h+18);s.paste(im,(x,y+14));d.text((x+2,y+1),os.path.basename(p)[:-4],fill=(255,255,255))
s.save(out,quality=88);print(s.size)
