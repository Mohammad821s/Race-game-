# python -I ringtrees.py : trees for the bare ground around the map (gardens, yards, parks between the far houses) -> tools/ringtrees.json  [x,z,height,kind]  kind 0 cherry, 1 round cherry, 2 oak
import json,math,random
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
z=json.load(open('D:/Projects/Race-game-/dist/zone/zone.json',encoding='utf8'));bx0,bz0,bx1,bz1=z['box'];S=1.0;O=125
X0,Z0=bx0-O,bz0-O;W,H=int((bx1-bx0+2*O)/S),int((bz1-bz0+2*O)/S)
im=Image.new('L',(W,H),0);d=ImageDraw.Draw(im);q=lambda c:[((x/100-X0)/S,(y/100-Z0)/S) for x,y in c]
for b in z['buildings']:
    if not b.get('gone'):d.polygon(q(b['rings'][0]['c']),fill=1)
def tris(g,fill):
    v,i=g['v'],g['i']
    for k in range(0,len(i),3):d.polygon(q([(v[a*2],v[a*2+1]) for a in i[k:k+3]]),fill=fill)
for g in (z['ground']['asphalt'] if isinstance(z['ground']['asphalt'],list) else z['ground']['asphalt'].values()):tris(g,2)
for l in z['tracks']:d.line([((a/100-X0)/S,(b/100-Z0)/S) for a,b,_ in l],fill=1,width=11)
for k in z['decks']:
    v,i=k['v'],k['i']
    for n in range(0,len(i),3):d.polygon(q([(v[a*3],v[a*3+1]) for a in i[n:n+3]]),fill=1)
A=np.array(im);zz,xx=np.mgrid[0:H,0:W];px=X0+(xx+.5)*S;pz=Z0+(zz+.5)*S
inside=(px>bx0-3)&(px<bx1+3)&(pz>bz0-3)&(pz<bz1+3)
free=np.minimum(np.minimum(nd.distance_transform_edt(A!=1)*S/1.0,nd.distance_transform_edt(A!=2)*S*1.25),nd.distance_transform_edt(~inside)*S*1.5)
print('cells free',int((free>5).sum()),'biggest room',free[free<1e8].max())
random.seed(2026);P=[];grid={}
cand=np.argwhere(free>4.6);idx=list(range(len(cand)));random.shuffle(idx)
ph=np.sin(px*.021+1.3)+np.sin(pz*.027+.4)+np.sin((px+pz)*.013)        # groves and clearings
for t in idx:
    j,i=cand[t];x,y=px[j,i],pz[j,i];edge=max(bx0-x,x-bx1,bz0-y,y-bz1);room=free[j,i]
    if room>9 and ph[j,i]<-.75:continue
    if edge>34 and room<7.5 or edge>70 and room<11:continue      # small yards far back are never seen
    gap=(7.5 if edge<45 else 10 if edge<80 else 14)*(1. if room>8 else 1.25)
    c=(int(x//14),int(y//14));near=[p for a in(-1,0,1) for b in(-1,0,1) for p in grid.get((c[0]+a,c[1]+b),[])]
    if any((p[0]-x)**2+(p[1]-y)**2<gap*gap for p in near):continue
    kind=2 if random.random()<(.86 if ph[j,i]<1.1 else .3) else random.choice([0,1]);h=random.uniform(8.5,13.5) if kind==2 else random.uniform(6.5,9.5)
    p=(round(x+random.uniform(-.8,.8),2),round(y+random.uniform(-.8,.8),2),round(h,1),kind);P.append(p);grid.setdefault(c,[]).append(p)
print(len(P),'trees; kinds',[sum(p[3]==k for p in P) for k in range(3)])
json.dump(P,open('D:/Projects/_shibuya/tools/ringtrees.json','w'))
v=np.stack([A*0+60]*3,-1).astype(np.uint8);v[A==1]=(150,140,130);v[A==2]=(90,90,100);v[inside]=(30,30,34);v=Image.fromarray(v);e=ImageDraw.Draw(v)
for x,y,h,k in P:e.ellipse([(x-X0)/S-3,(y-Z0)/S-3,(x-X0)/S+3,(y-Z0)/S+3],fill=[(240,150,190),(230,120,170),(80,170,80)][k])
v.save('D:/Projects/_shibuya/shots/ringtrees.png')
