# largest empty paved places inside the play box: distance to the nearest house, carriageway or thing
import json,pickle,numpy as np,cv2
from scipy import ndimage as nd
Z=json.load(open('D:/Projects/Race-game-/dist/zone/zone.json'));K=json.load(open('D:/Projects/Race-game-/dist/zone/kit.json'))
bx0,bz0,bx1,bz1=Z['box'];S=2;W,Hh=int((bx1-bx0)*S)+2,int((bz1-bz0)*S)+2
m=np.zeros((Hh,W),np.uint8);px=lambda x,z:(int((x-bx0)*S),int((z-bz0)*S))
def fill(ring,v):cv2.fillPoly(m,[np.array([px(x,z) for x,z in ring],np.int32)],v)
for b in Z['buildings']:
    if b.get('gone') or b['mn']>50 or b['st']=='roof':continue
    fill([(x/100,z/100) for x,z in b['rings'][0]['c']],1)
road=np.zeros_like(m)
for key,a in Z['ground']['asphalt'].items():
    v,I=a['v'],a['i']
    for i in range(0,len(I),3):cv2.fillPoly(road,[np.array([px(v[j*2]/100,v[j*2+1]/100) for j in I[i:i+3]],np.int32)],1)
m|=road
for name,L in K.items():
    if name in('meta',) or not isinstance(L,list):continue
    for q in L:
        try:x,z=q[0]/100,q[1]/100
        except Exception:continue
        cv2.circle(m,px(x,z),1,1,-1)
for t in Z['trees']:cv2.circle(m,px(t[0],t[1]),2,1,-1)
for t in Z['pill']:cv2.circle(m,px(t[0],t[1]),1,1,-1)
# under decks counts as taken
for d in Z['decks']:
    v=d['v']
    for i in range(0,len(d['i']),3):fill([(v[j*3]/100,v[j*3+1]/100) for j in d['i'][i:i+3]],1)
g=nd.distance_transform_edt(m==0)/S;out=[]
q=g.copy()
for _ in range(45):
    j=int(q.argmax());y,x=divmod(j,W);r=q[y,x]
    if r<6:break
    out.append((round(x/S+bx0),round(y/S+bz0),round(float(r),1)));cv2.circle(q,(x,y),int((r*1.3+4)*S),0,-1)
print(out);print('area emptier than 6 m from anything',int((g>6).sum()/S/S),'m2')
im=np.stack([255-m*255]*3,-1).astype(np.uint8);im[road>0]=(120,120,120);h=np.clip(g/14,0,1);im[...,0]=np.where(g>4,255-(h*255),im[...,0]);im[...,1]=np.where(g>4,255-(h*200),im[...,1])
for x,z,r in out:cv2.circle(im,px(x,z),int(r*S),(255,0,0),2);cv2.putText(im,f'{x},{z}',(px(x,z)[0]-30,px(x,z)[1]),0,.6,(200,0,0),2)
cv2.imwrite('D:/Projects/_shibuya/shots/empty.png',im[...,::-1])
