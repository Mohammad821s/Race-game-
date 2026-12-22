# lgrid.py in.png out.jpg metres cols x,z x,z ...   : squares of the lane drawing side by side
import sys,cv2,numpy as np
im=cv2.imread(sys.argv[1]);m=float(sys.argv[3]);cols=int(sys.argv[4]);K=6;N=int(1500/cols);T=[]
for a in sys.argv[5:]:
    x,z=map(float,a.split(','));i=int((x-m/2+601.5)*K);j=int((z-m/2+378.1)*K);s=int(m*K);p=np.full((s,s,3),20,np.uint8);y0,x0=max(0,j),max(0,i);c=im[y0:j+s,x0:i+s];p[y0-j:y0-j+c.shape[0],x0-i:x0-i+c.shape[1]]=c
    p=cv2.resize(p,(N,N),interpolation=cv2.INTER_LINEAR if s<N else cv2.INTER_AREA);cv2.putText(p,a,(8,22),0,.6,(0,255,255),2,cv2.LINE_AA);T.append(p)
while len(T)%cols:T.append(np.zeros((N,N,3),np.uint8))
cv2.imwrite(sys.argv[2],np.vstack([np.hstack(T[i:i+cols]) for i in range(0,len(T),cols)]),[1,88])
