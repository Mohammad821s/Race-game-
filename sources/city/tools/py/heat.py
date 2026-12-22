# python -I heat.py folder x_z out [r]   the five pictures of a spot: where it changes, first and second picture and heat beside each other round the worst place
import sys,numpy as np
from PIL import Image
d,key,out=sys.argv[1:4];r=int(sys.argv[4]) if len(sys.argv)>4 else 110
F=[np.asarray(Image.open(f'{d}/f_{key}_{k}.png').convert('RGB')).astype(float) for k in range(5)]
D=sum(np.abs(F[k-1]-2*F[k]+F[k+1]) for k in(1,2,3)).mean(2)/6
B=16;h,w=D.shape;S=D[:h//B*B,:w//B*B].reshape(h//B,B,w//B,B).mean((1,3));j,i=np.unravel_index(S.argmax(),S.shape);y,x=j*B+8,i*B+8
print(key,'worst block',round(S.max(),1),'at',x,y)
x0=min(max(x-r,0),w-2*r);y0=min(max(y-r,0),h-2*r);c=lambda a:Image.fromarray(np.clip(a[y0:y0+2*r,x0:x0+2*r],0,255).astype('uint8')).convert('RGB').resize((600,600),Image.NEAREST)
s=Image.new('RGB',(2412,600))
for n,a in enumerate((F[0],F[1],F[2],D*5)):s.paste(c(a),(n*604,0))
s.save(out)
