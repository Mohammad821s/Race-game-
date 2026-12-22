import sys
from PIL import Image,ImageChops,ImageStat
rows=[]
for n in sys.argv[2:]:
    a=Image.open(f'D:/Projects/_shibuya/tmp/lose/{n}_a.png').convert('RGB');b=Image.open(f'D:/Projects/_shibuya/tmp/lose/{n}_b.png').convert('RGB')
    print(n,'mean difference',[round(v,2) for v in ImageStat.Stat(ImageChops.difference(a,b)).mean],'light',[round(v,1) for v in ImageStat.Stat(a).mean],[round(v,1) for v in ImageStat.Stat(b).mean])
    w=900;h=round(a.height*w/a.width);rows.append((a.resize((w,h)),b.resize((w,h)),h))
S=Image.new('RGB',(1804,sum(r[2]+4 for r in rows)));y=0
for a,b,h in rows:S.paste(a,(0,y));S.paste(b,(904,y));y+=h+4
S.save(sys.argv[1],quality=88)
