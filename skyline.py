import numpy as np,glob,os
from PIL import Image,ImageDraw
os.chdir('dist/river')
for f in open('../architecture.txt').read().strip().splitlines()[1:]:
 name=f.split('/')[-1].split('-near')[0]
 f=name+'.bin'
 n=int(np.fromfile(f,'<u4',1)[0]);a=np.fromfile(f,'<u4',n*4,offset=4).reshape(-1,4);ix=np.fromfile(f,'<u4',offset=n*16+4).reshape(-1,3)
 x,y,z=a[:,:3].view('f').T
 c=a[:,3];k=c>>24
 pos=np.stack([x*.908+z*.418,y,z*.908-x*.418],1)
 tris=pos[ix];norm=np.cross(tris[:,1]-tris[:,0],tris[:,2]-tris[:,0]);norm/=np.linalg.norm(norm,axis=1)[:,None]+1e-9
 rgb=np.stack([(c>>16)&255,(c>>8)&255,c&255],1)[ix[:,0]].astype(float)
 t=tris.mean(1);kind=k[ix[:,0]]
 sx=2*min(405,488/np.ptp(pos[:,0]))
 pts=np.stack([520+pos[:,0]*sx,837-pos[:,1]*825],1)[ix].astype(int).reshape(-1,6).tolist()
 order=t[:,2].argsort()
 for day in [0,1]:
  im=Image.new('RGBA',(1040,840));g=ImageDraw.Draw(im)
  shade=(.7+norm[:,0]*.27+t[:,1]*.29)[:,None]
  col=(rgb*.67+np.array([36,48,59]))*shade
  if not day:
   col=col*[.32,.38,.52]+[3,3,8]
   lit=(kind==2)|((kind==1)&(np.sin(np.floor(t[:,1]*34)*843+np.floor(t[:,0]*17)*43)>.42))
   col[lit]=np.where((np.cos(t[lit,1]*82)>.43)[:,None],[112,184,222],[248,183,118])*shade[lit]
   col[t[:,1]>.986]+=[70,78,86]
  colors=col.clip(0,255).astype('uint8').tolist()
  for j in order:g.polygon(pts[j],tuple(colors[j]))
  im.resize((520,420),Image.Resampling.LANCZOS).save(name+str(day)+'.webp',quality=92)
