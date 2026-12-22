import sys,glob
from PIL import Image,ImageDraw
d,out=sys.argv[1],sys.argv[2];n=int(sys.argv[3]) if len(sys.argv)>3 else 18
fs=sorted(glob.glob(d+'/*.jpg'),reverse=True)[:n];W=548;H=184
s=Image.new('RGB',(W*3,H*((len(fs)+2)//3 or 1)));q=ImageDraw.Draw(s)
for i,f in enumerate(fs):
    m=Image.open(f).convert('RGB');x=(i%3)*W;y=(i//3)*H;s.paste(m,(x,y));q.text((x+4,y+2),f.replace('\\','/').split('/')[-1],fill=(255,255,0))
s.save(out);print(s.size,len(fs))
