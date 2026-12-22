import glob,os,sys
import numpy as np
from PIL import Image
def cmp(A,B):
    for p in sorted(glob.glob(f'tmp/samelook/{A}/*.png')):
        n=os.path.basename(p);q=f'tmp/samelook/{B}/{n}'
        if not os.path.exists(q):continue
        a=np.asarray(Image.open(p).convert('RGB')).astype(int);b=np.asarray(Image.open(q).convert('RGB')).astype(int);d=np.abs(a-b).max(2)
        g=d[400:]
        print(f'{A}-{B} {n[:-4]:44s} mean {d.mean():.3f}  over 12: {100*(d>12).mean():.2f}%  ground mean {g.mean():.3f} over 12: {100*(g>12).mean():.2f}%')
for a in sys.argv[1:]:
    cmp(*a.split('-'))
