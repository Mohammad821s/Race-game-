# pairs of pictures under each other, with how far they differ.   python pair.py out.jpg width dirA dirB name...
import sys
from PIL import Image,ImageChops,ImageDraw
import numpy as np
out,w,a,b,*names=sys.argv[1:];w=int(w);cells=[]
for n in names:
    A=Image.open(f'{a}/{n}.jpg').convert('RGB');B=Image.open(f'{b}/{n}.jpg').convert('RGB');d=np.abs(np.asarray(A,float)-np.asarray(B,float)).max(axis=2)
    print(n,'mean',round(d.mean(),2),'p95',round(np.percentile(d,95),1),'p99',round(np.percentile(d,99),1),'over 25:',round((d>25).mean()*100,2),'%')
    h=round(A.height*w/A.width);cells.append((A.resize((w,h)),B.resize((w,h)),n))
cols=3;rows=-(-len(cells)//cols);h=cells[0][0].height;S=Image.new('RGB',(cols*(w+4),rows*(2*h+8)))
for i,(A,B,n) in enumerate(cells):
    x=(i%cols)*(w+4);y=(i//cols)*(2*h+8);S.paste(A,(x,y));S.paste(B,(x,y+h));D=ImageDraw.Draw(S);D.text((x+6,y+4),n+' A',fill='yellow');D.text((x+6,y+h+4),n+' B',fill='yellow')
S.save(out,quality=88)
