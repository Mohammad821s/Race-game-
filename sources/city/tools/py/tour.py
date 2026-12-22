import sys,glob,os
from PIL import Image,ImageDraw,ImageFont
light,cols,rows,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]);fs=sorted(glob.glob(f'shots/tour_{light}/*.jpg'));h=w*9//16;n=cols*rows
os.makedirs('shots/tours',exist_ok=True);font=ImageFont.truetype('arial.ttf',15)
for s in range(0,len(fs),n):
    im=Image.new('RGB',(cols*w,rows*h))
    d=ImageDraw.Draw(im)
    for i,f in enumerate(fs[s:s+n]):
        p=Image.open(f).convert('RGB').resize((w-2,h-2),Image.LANCZOS);x,y=i%cols*w,i//cols*h;im.paste(p,(x,y));t=os.path.basename(f)[:-4].replace('_',' ');d.rectangle((x,y,x+d.textlength(t,font)+6,y+17),fill=(0,0,0));d.text((x+3,y),t,(255,255,255),font)
    im.save(f'shots/tours/{light}_{s//n:02d}.jpg',quality=86)
print(len(fs),(len(fs)+n-1)//n,'sheets')
