# python -I stones.py : squares and car parks get one paving each, with a true distance to their edge -> dist/zone/stone.webp (r: distance, 128 = the edge, 5 cm a step; g: stone * 32 + turn)
import json,math,sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
Z='D:/Projects/Race-game-/dist/zone/'
z=json.load(open(Z+'zone.json',encoding='utf8'));B=z['raster'];col=np.array(Image.open(Z+'collide.png').convert('RGBA')).astype(int)
cell=B['cell'];kind=np.round(col[...,2]/60).astype(int);solid=(col[...,0]-80)/12.
GW,GH,X0,Z0=1243,796,-621.5,-398.1
foot=np.array(Image.open('D:/Projects/_shibuya/base/foot_v2.webp').convert('RGB')).astype(int)
# a working raster of half a metre over the box of the ground map
S=.5;W,H=int(GW/S),int(GH/S);xs=X0+(np.arange(W)+.5)*S;zs=Z0+(np.arange(H)+.5)*S
ix=np.floor((xs-B['x'])/cell).astype(int);iz=np.floor((zs-B['z'])/cell).astype(int)
inb=((ix>=0)&(ix<B['w']))[None,:]&((iz>=0)&(iz<B['h']))[:,None]
K=np.where(inb,kind[np.clip(iz,0,B['h']-1)][:,np.clip(ix,0,B['w']-1)],-1);SOL=np.where(inb,solid[np.clip(iz,0,B['h']-1)][:,np.clip(ix,0,B['w']-1)],-1)
print('cell',cell,'kinds',np.unique(K,return_counts=True))
house=(SOL<0)&(K!=0);road=K==0
far=nd.distance_transform_edt(~road)*S
P=far>4.2
R=int(3.2/S);yy,xx=np.mgrid[-R:R+1,-R:R+1];disc=xx*xx+yy*yy<=R*R
# opened: no thin arms
P=nd.distance_transform_edt(~(nd.distance_transform_edt(P)*S>3.2))*S<3.2
lots=json.load(open('D:/Projects/_shibuya/tools/lots.json'))
lab,n=nd.label(P&~house&(K>0));print('open places',n)
sizes=nd.sum(np.ones_like(lab),lab,range(1,n+1))*S*S
inner=nd.distance_transform_edt(P&~house)*S;rad=nd.maximum(inner,lab,range(1,n+1))
# car parks: the box round the bays of each lot, turned with them
lotm=np.zeros_like(P);lotid=np.zeros(P.shape,int);XX,ZZ=np.meshgrid(xs,zs)
angs={}
for l in sorted({b[3] for b in lots['bays']}):
    bb=[b for b in lots['bays'] if b[3]==l];a=bb[0][2];s,c=math.sin(a),math.cos(a)
    pts=[]
    for x,y,t,_ in bb:
        f=(math.sin(t),-math.cos(t));r=(math.cos(t),math.sin(t))
        for u in(-2.9,2.9):
            for v in(-1.6,1.6):pts.append((x+f[0]*u+r[0]*v,y+f[1]*u+r[1]*v))
    U=[p[0]*s-p[1]*c for p in pts];V=[p[0]*c+p[1]*s for p in pts]
    u=XX*s-ZZ*c;v=XX*c+ZZ*s;m=(u>min(U)-.3)&(u<max(U)+.3)&(v>min(V)-.3)&(v<max(V)+.3)&(K>0);lotm|=m;lotid[m]=l+1;angs[l+1]=a
    print('lot',l,'bays',len(bb),'x',round(min(p[0] for p in pts)),round(max(p[0] for p in pts)),'z',round(min(p[1] for p in pts)),round(max(p[1] for p in pts)),'m2',int(m.sum()*S*S))
code=np.zeros(P.shape,int);keep=np.zeros_like(P);out=[]
fb=foot[...,2];SB=fb[np.clip(((zs-Z0)).astype(int),0,GH-1)][:,np.clip(((xs-X0)).astype(int),0,GW-1)]
def district(x,y):
    return None
hsh=lambda a,b:(math.sin(a*127.1+b*311.7)*43758.5453)%1
for i in range(1,n+1):
    if sizes[i-1]<90 or rad[i-1]<3.4:continue
    m=lab==i
    if (lotm&m).sum()>.12*m.sum():continue      # a car park takes the whole yard
    zc,xc=nd.center_of_mass(m);x,y=X0+xc*S,Z0+zc*S;turn=np.bincount(SB[m]%32,minlength=32).argmax()
    h=hsh(round(x),round(y));d=math.hypot(x+4,y)
    st=6 if d<190 else [6,0,1,6,2,6][int(h*6)]
    keep|=m;code[m]=st*32+turn;out.append((round(sizes[i-1]),round(rad[i-1],1),round(x),round(y),st,int(turn)))
for l in angs:
    m=lotid==l;q=round((((angs[l]+math.pi/2)%math.pi)+math.pi)%math.pi/math.pi*32)%32;keep|=m;code[m]=7*32+q
out.sort(reverse=True);print(len(out),'squares, biggest',out[:24])
# what lies under a house belongs to the nearest open ground, so that no edge runs along a wall
_,ind=nd.distance_transform_edt(house|(K<0),return_indices=True);M=keep[ind[0],ind[1]]
near=nd.distance_transform_edt(house|(K<0))*S;M=np.where((house|(K<0))&(near<6),M,keep)
d=np.where(M,nd.distance_transform_edt(M)-.5,-(nd.distance_transform_edt(~M)-.5))*S;soft=np.clip(nd.distance_transform_edt(~lotm)*S/3-.4,0,1);d=nd.gaussian_filter(d,1.3)*(1-soft)+nd.gaussian_filter(d,5.)*soft      # squares have calm edges, car parks sharp corners
_,ci=nd.distance_transform_edt(code==0,return_indices=True);C=code[ci[0],ci[1]]
# every block between streets has one stone for its pavements: it changes only across a road
isl,m_=nd.label(~road&(K>=0),structure=np.ones((3,3)));walk=(K>0)&~house&~keep
SET={'night':[7,2,6,1,2],'shop':[0,6,0,2,6],'chic':[6,0,6,4,2],'work':[1,0,2,1,0],'home':[1,3,0,3,1]}
dist=lambda x,z:'chic' if x>290 and z<150 else 'night' if math.hypot(x,z)<150 or (-330<x<-30 and -240<z<250) else 'shop' if x>90 and z<-40 else 'home' if x<-330 or (z>300 and x<60) else 'work'
cen=nd.center_of_mass(np.ones_like(isl),isl,range(1,m_+1));nearc=nd.minimum(np.hypot(XX+4,ZZ),isl,range(1,m_+1));st=np.zeros(m_+1,int)
for i in range(1,m_+1):
    x,y=X0+cen[i-1][1]*S,Z0+cen[i-1][0]*S;st[i]=6 if nearc[i-1]<34 else SET[dist(x,y)][int(hsh(round(x/7),round(y/7))*5)]
side=np.where(walk,st[isl]*32+SB%32,0);_,wi=nd.distance_transform_edt(~walk,return_indices=True);side=side[wi[0],wi[1]]
print('blocks',m_,np.bincount(st[1:],minlength=8))
# to the one metre cells of the map
sx=np.arange(GW)*2;sz=np.arange(GH)*2;D=(d[sz][:,sx]+d[sz+1][:,sx]+d[sz][:,sx+1]+d[sz+1][:,sx+1])/4
o=np.zeros((GH,GW,3),np.uint8);o[...,0]=np.clip(np.round(128+D/.05),0,255);o[...,1]=C[sz][:,sx];o[...,2]=side[sz][:,sx]
Image.fromarray(o).save(Z+'stone.webp',lossless=True,quality=100,method=6)
import os;print('stone.webp',os.path.getsize(Z+'stone.webp')//1024,'KB')
# the streets keep their own marks (age of the tar), carried on under the kerbs
rd=road[sz][:,sx];_,ri=nd.distance_transform_edt(~rd,return_indices=True);f2=foot.copy();gr=np.array(Image.open('D:/Projects/_shibuya/light/ground.webp').convert('RGB')).astype(int);f2[...,:2]=gr[...,:2];f2[...,2]=foot[...,2][ri[0],ri[1]];f2[...,2]=np.where(f2[...,2]<64,f2[...,2],f2[...,2]%32);Image.fromarray(f2.astype(np.uint8)).save(Z+'foot.webp',lossless=True,quality=100,method=6);print('foot.webp',os.path.getsize(Z+'foot.webp')//1024,'KB')
v=np.zeros((GH,GW,3),np.uint8);k=K[::2,::2];hh=house[::2,::2]
v[k==0]=(60,60,66);v[k==1]=(150,150,150);v[k==2]=(150,140,120);v[k>=3]=(90,130,80);v[hh]=(30,30,34)
pal=np.array([(230,190,120),(120,190,230),(230,120,190),(230,90,70),(240,230,150),(150,110,230),(120,230,170),(20,20,120)],np.uint8)
mm=(D>0)&~hh;v[mm]=pal[(C[sz][:,sx]//32)][mm];w=walk[::2,::2];v[w]=(pal[side[sz][:,sx]//32]*.62).astype(np.uint8)[w];v[(np.abs(D)<.7)&~hh&(k!=0)]=(255,0,0)
Image.fromarray(v).resize((GW*2,GH*2)).save('D:/Projects/_shibuya/shots/stones.png')
