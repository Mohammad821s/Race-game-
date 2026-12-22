import sys
from PIL import Image,ImageChops,ImageStat
for a,b in zip(sys.argv[1::2],sys.argv[2::2]):
    x,y=Image.open(a).convert('RGB'),Image.open(b).convert('RGB');d=ImageChops.difference(x,y);s=ImageStat.Stat(d);m=[round(v,2) for v in s.mean]
    g=d.convert('L');big=sum(g.histogram()[24:])/(g.width*g.height)
    print(a.split('/')[-1],b.split('/')[-1],'mean',m,'share over 24:',round(big*100,2),'%')
