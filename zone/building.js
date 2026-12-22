// One building of the town: its storeys, the shops at the street, signs with real thickness, ledges, parapets and roofs. Plain arrays only (page or Node).
import {SG} from './signs.js'
// ---- the wall pictures, in the order of the packed strips (sources/city/tools/bake: 48 modules of 10.8 m by one storey, modelled and baked from CC0 material photos)
const NAMES=['mart','izakaya','boutique','lobby','cafe','noodle','drug','shut','game','rest','bank','lux','oldshop','gback','garage','hall',
 'tile2','tileB','tileN','tileD','conc','concR','spandrel','grid','fins','curtA','curtB','aptG','aptT','aptR','panel','perf','louver','stone','show','old','siding','blank','back','brick','retro','tin',
 'mech','pier','girder','barrier','roofslab','kawara']
export const L=Object.fromEntries(NAMES.map((n,i)=>[n,i]))
export const HIGH=[4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,3.2,3.2,3.2,3.4,3.4,3.4,3.7,3.8,3.8,3.9,3.9,3,3,3,3.8,3.8,3.6,3.9,3.6,3.2,2.9,3.3,3.3,3.5,3.2,3,3.6,3.6,2.4,2.4,2.7,2.7]
export const STREET=16,LAYERS=NAMES.length
const W=10.8,BAY=2.7,SHOPW=5.4
// ---- shops: picture, which half of it, the boards that fit, the light it throws on the pavement
const SHOP={konbini:[L.mart,0,'mart',[.92,1,.96],1],mobile:[L.mart,.5,'mobile',[1,.93,.95],.8],izakaya:[L.izakaya,0,'izakaya',[1,.5,.22],.9],tavern:[L.izakaya,.5,'tavern',[1,.55,.28],.9],wear:[L.boutique,0,'wear',[1,.94,.85],.8],street:[L.boutique,.5,'street',[1,.95,.9],.8],
 cafe:[L.cafe,0,'cafe',[1,.72,.42],.8],bakery:[L.cafe,.5,'bakery',[1,.76,.46],.8],ramen:[L.noodle,0,'ramen',[1,.6,.32],.9],curry:[L.noodle,.5,'curry',[1,.8,.42],.9],drug:[L.drug,0,'drug',[1,1,.95],1.1],hyaku:[L.drug,.5,'hyaku',[1,.9,.95],1],shut:[L.shut,0,null,null,0],shut2:[L.shut,.5,'misc',null,0],
 game:[L.game,0,'game',[.8,.42,1],1.2],prize:[L.game,.5,'game',[.55,.8,1],1.1],stairs:[L.rest,0,'stairs',[.85,.92,1],.5],grill:[L.rest,.5,'grill',[1,.6,.32],.8],luxA:[L.lux,0,'lux',[1,.82,.58],.7],luxB:[L.lux,.5,'lux',[1,.86,.66],.7],old:[L.oldshop,0,'old',[1,.75,.45],.4],barber:[L.oldshop,.5,'barber',[.95,.97,1],.5],roll:[L.garage,0,null,null,0],gate:[L.garage,.5,null,[.8,.92,1],.3]}
const MIX={
 night:{konbini:5,mobile:4,izakaya:12,tavern:10,wear:4,street:6,cafe:4,bakery:2,ramen:9,curry:6,drug:6,hyaku:4,game:6,prize:5,stairs:10,grill:9,shut2:1,barber:1},
 shop:{konbini:4,mobile:4,izakaya:2,tavern:2,wear:17,street:13,cafe:11,bakery:6,ramen:3,curry:3,drug:6,hyaku:3,game:2,stairs:6,grill:5,luxA:4,luxB:4,barber:2},
 chic:{wear:19,street:14,luxA:10,luxB:10,cafe:14,bakery:9,stairs:5,grill:6,konbini:4,barber:3,shut:1,drug:2,mobile:2},
 work:{konbini:9,mobile:5,izakaya:6,tavern:6,street:4,cafe:11,bakery:4,ramen:8,curry:7,drug:4,stairs:14,grill:9,shut:2,shut2:3,barber:3,old:2},
 home:{konbini:4,izakaya:7,tavern:3,cafe:9,bakery:6,ramen:5,curry:3,stairs:9,grill:5,shut:8,shut2:8,barber:9,old:13,roll:5,gate:4}}
const UPPER={
 night:{tile2:12,tileB:9,tileN:10,tileD:11,conc:6,concR:5,show:10,perf:6,panel:6,retro:6,old:7,brick:4,louver:3,spandrel:6,stone:2},
 shop:{tile2:9,tileB:7,tileN:6,tileD:9,conc:10,concR:4,show:5,perf:8,panel:9,louver:7,spandrel:6,stone:7,brick:6,grid:5,curtA:5},
 chic:{conc:13,louver:10,stone:10,panel:8,perf:9,curtA:8,tileD:8,brick:8,tile2:6,grid:7,tileN:5},
 work:{tile2:12,tileB:12,tileN:8,tileD:9,conc:7,concR:9,spandrel:12,grid:7,retro:5,old:6,brick:4,stone:4,panel:3},
 home:{tile2:13,tileB:13,tileN:10,old:12,retro:8,siding:5,aptG:8,aptT:8,aptR:8,brick:6,conc:5},
 tower:{curtA:24,curtB:22,fins:22,spandrel:14,grid:10,stone:7},retail:{panel:14,show:13,perf:15,curtA:14,louver:10,grid:10,stone:9,brick:5,conc:5,fins:6},office:{spandrel:18,grid:14,concR:12,conc:8,tileD:11,fins:10,stone:8,curtA:8,curtB:5,tileB:6},apart:{aptG:34,aptT:34,aptR:26,tile2:6},low:{siding:26,old:18,tile2:12,brick:10,retro:9,louver:6,tin:8,tileB:9}}
// Which part of town a place belongs to: the lanes west of the crossing, the fashion streets, Aoyama, the offices, the quiet hills.
export const district=(x,z)=>x>290&&z<150?'chic':Math.hypot(x,z)<150||x<-30&&x>-330&&z>-240&&z<250?'night':x>90&&z<-40?'shop':x<-330||z>300&&x<60?'home':'work'
const pickW=(o,r)=>{let s=0;for(const k in o)s+=o[k];let q=r()*s;for(const k in o)if((q-=o[k])<0)return k;return Object.keys(o)[0]}
const NEUTRAL=[[1,1,1],[1.04,1.02,.97],[.94,.95,.97],[1.05,.98,.9],[.86,.86,.88],[.97,.93,.86],[.78,.78,.8],[.72,.7,.68],[.9,.84,.76],[.68,.73,.78],[.6,.6,.62]]
const CLAY=[[1,.95,.88],[.95,.8,.66],[.8,.6,.5],[1,1,1],[.82,.84,.88],[.68,.55,.48],[1,.92,.76],[.6,.6,.64],[.74,.8,.76]]
const BOLD=[[.14,.15,.17],[.8,.81,.82],[.62,.12,.1],[.12,.22,.42],[.8,.5,.24],[.18,.34,.29],[.84,.77,.62],[.4,.41,.45],[.66,.36,.3],[.46,.6,.7],[.86,.8,.69]]
const tintFor=(l,r)=>{const set=l===L.panel||l===L.perf||l===L.show?BOLD:l===L.tileB||l===L.tileN||l===L.brick||l>=L.aptG&&l<=L.aptR?CLAY:NEUTRAL,j=.92+r()*.14;return set[Math.floor(r()*set.length)].map(v=>Math.min(1.27,v*j))}
const isGlass=l=>l===L.curtA||l===L.curtB||l===L.fins
const uvOf=([x,y,w,h])=>[x/SG.W[0],1-(y+h)/SG.W[1],(x+w)/SG.W[0],1-y/SG.W[1]]
// Corners at the crossing that have a face of their own: which screen loop plays on which edge.
const CORNER={60739635:{1:2,2:3,3:4},116806281:{5:5,6:6,7:7},136690966:{0:8,6:9}}
// The windowless fronts of the big shops: their sign, a screen or a printed board and cloth banners make them what they are.
// The big houses that carry their (invented) name: which one of the atlas.
const GRAND=new Set([L.panel,L.perf])
const CROWN={617560918:0,810356690:1,904652357:1,55441040:2,521569263:3,521569265:3,521569267:3,1200029947:4,521438304:4,55441047:5,680254745:6,1493582798:6,1246201081:7,451564412:7}
function crowns(b,S,lights,k,top,high,solid){
 const art=SG.T[k],c=b.rings[0].c,E=b.rings[0].e,N=c.length,sides=E.map(([q,nh],i)=>{const a=c[i],d=c[(i+1)%N];return [Math.hypot(d[0]-a[0],d[1]-a[1])/100,i,q===0||q===2&&nh<b.h*.7]}).filter(q=>q[2]&&q[0]>11).sort((p,q)=>q[0]-p[0]).slice(0,3),uv=uvOf(art),ZERO=[[0,0],[0,0],[0,0],[0,0]],rim=[.09,.1,.11]
 for(const [l,i]of sides){const a=c[i].map(v=>v/100),d=c[(i+1)%N].map(v=>v/100),nx=(d[1]-a[1])/l,nz=-(d[0]-a[0])/l,wd=Math.min(l*.66,high>40?34:22),ht=wd/4,y1=high>40?top-1:top-(high-ht)*.42,y0=y1-ht,at=(f,o)=>[a[0]+(d[0]-a[0])*f+nx*o,a[1]+(d[1]-a[1])*f+nz*o],e=wd/2/l,p=at(.5+e,.5),q=at(.5-e,.5),s=at(.5-e,-.05),t=at(.5+e,-.05);solid(p,q,s,t,y0,y1)
  S.quad([p[0],y0,p[1]],[q[0],y0,q[1]],[q[0],y1,q[1]],[p[0],y1,p[1]],[nx,0,nz],[[uv[0],uv[1]],[uv[2],uv[1]],[uv[2],uv[3]],[uv[0],uv[3]]],[1.15,1.15,1.15],0)
  for(const [u,v,n]of[[q,s,[nz,0,-nx]],[t,p,[-nz,0,nx]]])S.quad([u[0],y0,u[1]],[v[0],y0,v[1]],[v[0],y1,v[1]],[u[0],y1,u[1]],n,ZERO,rim,30)
  S.quad([p[0],y0,p[1]],[t[0],y0,t[1]],[s[0],y0,s[1]],[q[0],y0,q[1]],[0,-1,0],ZERO,rim,30);S.quad([q[0],y1,q[1]],[s[0],y1,s[1]],[t[0],y1,t[1]],[p[0],y1,p[1]],[0,1,0],ZERO,rim,30)
  const g=at(.5,1.2);lights.push([g[0],g[1],art[4],art[5],art[6],wd*ht*.35,(y0+y1)/2,nx,nz])}}
const rand=s=>{s=(s*48271+11)%2147483647||7;return ()=>(s=(s*16807)%2147483647)/2147483647}
// Closed shops: the colour of the shutter, and what somebody painted or pasted on it. Without S: only the colour.
const STEEL=[[.62,.64,.67],[.84,.8,.7],[.46,.55,.64],[.4,.5,.43],[.7,.64,.55],[.44,.32,.27],[.27,.34,.48],[.8,.8,.79],[.55,.22,.18],[.35,.36,.38]]
const crop=(q,top,ht)=>[q[0],q[1],q[2],top,ht],MURAL=[crop(SG.Q[0],60,368),crop(SG.Q[0],300,368),crop(SG.Q[0],528,368),crop(SG.Q[1],118,368),...SG.M.map(q=>crop(q,40,257)),...SG.B.map(q=>crop(q,4,248))]
const PAINTED=['izakaya','tavern','old','barber','ramen','curry','bakery','cafe','misc','wear','grill','street','hyaku']
function shutter(b,i,q,key,S,face,Pt,n,f0,f1,l,cut,y,high){
 const u=rand(b.seed*9+i*31+q*7+5),steel=STEEL[Math.floor(u()*STEEL.length)],k=key==='shut'?u():0
 const kind=PAINTED[Math.floor(u()*PAINTED.length)],j=Math.floor(u()*SG.H[kind].length),named=k>=.3&&k<.6,c=named?SG.K[kind][j]:steel;if(!S||k<.3)return c
 const wd=(f1-f0)*l,sc=cut*W/wd,x0=.35/sc,x1=Math.min(5.05/sc,wd),w=x1-x0,h=2.72*high/4,y0=y+.08*high/4,y1=y0+h,at=X=>f1-X/wd*(f1-f0);if(w<2)return c
 const lay=(a,d,s,t,o,uv,col,code)=>face(S,Pt(at(a),o),Pt(at(d),o),s,t,n,uv,col,code)
 if(named){const e=SG.H[kind][j],bw=Math.min(w*.92,4.3),bh=bw*72/468,m=(x0+x1)/2,yc=y0+h*(.5+u()*.16);lay(x0,x1,y0,y1,.012,[0,0,1,1],c,33);lay(m-bw/2,m+bw/2,yc-bh/2,yc+bh/2,.022,uvOf([e[0]+22,e[1]+12,468,72]),[1,1,1],31)}
 else if(k<.84){const [X,Y,pw,top,ht]=MURAL[Math.floor(u()*MURAL.length)],cw=Math.min(pw,ht*w/h);lay(x0,x1,y0,y1,.012,uvOf([X+(pw-cw)/2,Y+top,cw,ht]),[.9,.9,.9],31)}
 // posters, never quite straight
 else{const m=2+Math.floor(u()*3),pw=Math.min(1.1,w/(m+.4))/2,ph=pw*320/224,first=Math.floor(u()*9),step=u()<.5?0:2;for(let e=0;e<m;e++){const X=x0+w*(e+.5)/m+(u()-.5)*.12,Y=y0+h*.52+(u()-.5)*.25,t=(u()-.5)*.07,ca=Math.cos(t),sa=Math.sin(t),v=uvOf(SG.P[(first+e*step)%9]),P=(a,d)=>{const g=Pt(at(X+a*pw*ca-d*ph*sa),.016);return [g[0],Y+a*pw*sa+d*ph*ca,g[1]]};S.quad(P(-1,-1),P(1,-1),P(1,1),P(-1,1),n,[[v[0],v[1]],[v[2],v[1]],[v[2],v[3]],[v[0],v[3]]],[.95,.95,.95],32)}}
 return c}
// note: only for the tools (furnish.mjs), it hears what stands where.  H: height of the ground. cs: what runs through a chunk (last shop, sign counters).  door: edge -> where along it the entrance is.
export function building(ch,b,cs,lights,detail,H,door){
 const solid=(p,q,s,t,y0,y1)=>{ch.solid?.push(p[0],p[1],q[0],q[1],s[0],s[1],t[0],t[1],y0,y1)}
 const r=rand(b.seed+1),w=ch.walls,x=detail?ch.extra:null,S=ch.signs,h=b.h/100,mn=b.mn/100,st=b.st,yb=(b.y||0)/100-.5,yg=(b.yt??b.y??0)/100,top=yg+h,seed=(b.seed*37)%255-127
 ch.top=Math.max(ch.top,top);w.s=seed;if(x)x.s=seed
 const centre=Math.hypot(b.x,b.z),zone=district(b.x,b.z),tall=h>45,seq=cs.seq
 if(st==='kiosk'&&centre<70)return
 const pick=o=>L[pickW(o,r)]
 let upper=b.lm?L.curtA:st==='pencil'?pick(UPPER[zone]):pick(UPPER[st]||UPPER.work),tint=tintFor(upper,r);if(isGlass(upper))tint=[.94+r()*.12,.96+r()*.08,1]
 if(b.lm)tint=[1,1.03,1.06]
 if(b.kind==='train_station'){upper=mn>.5?L.fins:L.curtB;tint=[1.02,1.04,1.06]}
 const shops=st==='pencil'||st==='retail'||st==='low'||st==='office'&&r()<.45||st==='apart'&&r()<.45||st==='tower'&&r()<.35
 // whole fronts of 10.8 m for the big ones, shops of 5.4 m for the rest
 const whole=st==='tower'||st==='office'?[L.lobby,L.lobby,L.bank,L.lobby][Math.floor(r()*4)]:st==='apart'?L.hall:st==='kiosk'?L.gback:L.lobby
 const g0=st==='kiosk'?h:b.lm?Math.min(h,7.2):tall?5.2:Math.min(h,4),g=st!=='roof'&&mn<=.5&&h<=g0+1.4?h:g0,podium=tall&&r()<.75?Math.min(h*.32,11+Math.floor(r()*4)*3.8):0,crown=tall&&!b.lm&&r()<.7?3.6+Math.floor(r()*2)*3.6:0
 const rows=[];if(mn>.5)rows.push([upper,yg+mn,top]);else if(st!=='roof'&&st!=='kiosk'&&h>g+1.4){let y=yg+g;if(podium){const l=pick({stone:3,grid:3,show:3,panel:2,louver:2,perf:3});rows.push([l,y,y+podium,tintFor(l,r)]);y+=podium}rows.push([upper,y,top-crown]);if(crown)rows.push([L.mech,top-crown,top,[.8,.82,.85]])}
 const grand=GRAND.has(upper)&&!tall&&!b.far&&mn<=.5&&h>11,house=rand(b.seed*7+5),mark=Math.floor(house()*4)
 const floors=rows.length?Math.max(1,Math.round((top-yg-g)/HIGH[upper])):0
 const wallQuad=(m,A,B,n,y,t,u0,u1,v0,v1,col,layer)=>m.quad([B[0],y,B[1]],[A[0],y,A[1]],[A[0],t,A[1]],[B[0],t,B[1]],n,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],col,layer)
 const nextShop=()=>{let k,i=0;do k=pickW(MIX[st==='low'&&zone==='work'?'home':zone],r);while(k===cs.lastShop&&++i<4);return cs.lastShop=k}
 let lmRing=null
 for(const ring of b.rings){
  let c=ring.c.map(([a,d])=>[a/100,d/100]),E=ring.e;const outer=ring===b.rings[0]
  // The landmark turns its corner at the crossing in a curve, as the real glass front does.
  if(b.lm&&outer&&c.length>2){
   let v=0;c.forEach((q,i)=>{if(Math.hypot(q[0],q[1])<Math.hypot(c[v][0],c[v][1]))v=i})
   const n0=c.length,P=c[(v+n0-1)%n0],V=c[v],Q=c[(v+1)%n0],lp=Math.hypot(P[0]-V[0],P[1]-V[1]),lq=Math.hypot(Q[0]-V[0],Q[1]-V[1]),R=Math.min(9,lp*.4,lq*.4)
   const T1=[V[0]+(P[0]-V[0])/lp*R,V[1]+(P[1]-V[1])/lp*R],T2=[V[0]+(Q[0]-V[0])/lq*R,V[1]+(Q[1]-V[1])/lq*R],arc=[]
   for(let q=0;q<=6;q++){const t=q/6,u=1-t;arc.push([u*u*T1[0]+2*u*t*V[0]+t*t*T2[0],u*u*T1[1]+2*u*t*V[1]+t*t*T2[1]])}
   c=[...c.slice(0,v),...arc,...c.slice(v+1)];E=[...E.slice(0,v),...Array(6).fill(E[v]),...E.slice(v)];lmRing={c,mid:v+3}
  }
  const N=c.length;let run=0
  for(let i=0;i<E.length;i++){
   if(st==='roof')continue
   const [k,nh]=E[i],A=c[i],B=c[(i+1)%N],l=Math.hypot(B[0]-A[0],B[1]-A[1]);if(l<.05)continue
   const nx=(B[1]-A[1])/l,nz=-(B[0]-A[0])/l,n=[nx,0,nz],at=f=>[A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f]
   const wall=(y,t,u0,u1,v0,v1,col,layer)=>wallQuad(w,A,B,n,y,t,u0,u1,v0,v1,col,layer)
   // the parapet: seen from above and across the street
   if(x&&!b.far&&h>6&&l>.6&&mn<.5&&st!=='kiosk'){const o=.24,a=[A[0]-nx*o,A[1]-nz*o],d=[B[0]-nx*o,B[1]-nz*o],q=[.36,.36,.365];x.quad([A[0]+nx*.05,top+.02,A[1]+nz*.05],[a[0],top+.02,a[1]],[d[0],top+.02,d[1]],[B[0]+nx*.05,top+.02,B[1]+nz*.05],[0,1,0],[[0,0],[0,.09],[l/W,.09],[l/W,0]],q,L.roofslab);x.quad([a[0],top-.95,a[1]],[d[0],top-.95,d[1]],[d[0],top+.02,d[1]],[a[0],top+.02,a[1]],[-nx,0,-nz],[[0,0],[l/W,0],[l/W,.28],[0,.28]],[.55,.55,.56],L.blank)}
   if(k===2){const from=Math.max(mn>.5?yg+mn:yb,yg+nh/100),plain=(y,t)=>{if(t-y>.05)wall(y,t,0,l/W,0,(t-y)/3.3,[tint[0]*.55+.4,tint[1]*.55+.4,tint[2]*.55+.4],L.blank)};let y0=from
    // high over a neighbour's roof the front goes on with its windows; a low strip and the thin houses stay plain there
    if(st!=='pencil'&&st!=='low'&&top-from>9&&l>=2.4){const u=(i*5+b.seed)%4/4,m=Math.max(1,Math.round(l/BAY))/4;for(const [layer,y,t,tn]of rows){if(t<from+2)continue;const n=Math.max(1,Math.round((t-y)/HIGH[layer])),e=(t-y)/n,skip=Math.min(n-1,Math.max(0,Math.ceil((from-y)/e-.05))),y1=y+skip*e;plain(y0,y1);wall(y1,t,u,u+m,0,n-skip,tn||tint,layer);y0=t}}
    if(y0<top-.3)plain(y0,top)
    // a bare wall over the neighbours' roofs is never left empty here: a printed board on it, a column of letters, now and then a painting
    const bare=top-Math.max(from,y0<top-.3?y0:top),q=rand(b.seed*11+i*5+3);if(x&&!b.far&&bare>7.5&&l>6&&q()<(centre<330?.55:.3)){const free=bare-1.6,s=q(),paint=s<.24&&free>8&&l>7.5,tallOne=!paint&&s<.5,ar=paint?SG.Q[(b.seed+i)%2]:tallOne?SG.V[(b.seed*3+i)%64]:SG.B[(b.seed+i*3)%SG.B.length],rat=ar[3]/ar[2],wd=paint?Math.min(l-1.6,free/rat,10):tallOne?Math.min(2,free/rat):Math.min(l*.8,free/rat,9),ht=wd*rat,cx=.5+(q()-.5)*Math.max(0,1-(wd+1.4)/l),t1=top-.8-(free-ht)*q()*.4,o=paint?.03:.16,P=(e,d)=>[A[0]+(B[0]-A[0])*e+nx*d,A[1]+(B[1]-A[1])*e+nz*d],d2=wd/2/l,a=P(cx+d2,o),d=P(cx-d2,o),u=uvOf(ar),g=paint?.8:.95
     S.quad([a[0],t1-ht,a[1]],[d[0],t1-ht,d[1]],[d[0],t1,d[1]],[a[0],t1,a[1]],n,[[u[0],u[1]],[u[2],u[1]],[u[2],u[3]],[u[0],u[3]]],[g,g,g],0);const e=P(cx,1.6);lights.push([e[0],e[1],ar[4],ar[5],ar[6],wd*ht*.3,t1-ht/2,nx,nz])
     if(!paint)for(const [f0,f1,ya,yb2]of[[cx-d2-.08/l,cx+d2+.08/l,t1,t1+.09],[cx-d2-.08/l,cx+d2+.08/l,t1-ht-.09,t1-ht],[cx-d2-.08/l,cx-d2,t1-ht,t1],[cx+d2,cx+d2+.08/l,t1-ht,t1]]){const p=P(f1,.2),s2=P(f0,.2);S.quad([p[0],ya,p[1]],[s2[0],ya,s2[1]],[s2[0],yb2,s2[1]],[p[0],yb2,p[1]],n,[[0,0],[0,0],[0,0],[0,0]],[.12,.12,.13],30)}}
    continue}
   const nb=Math.max(1,Math.round(l/BAY)),u0=Math.floor(r()*4)/4
   if(l<1.5||k===1&&l<2.4){
    // a round front is many short pieces: the picture runs on over them.  A cut corner is a pier of dark stone below and plain wall above
    const len=q=>Math.hypot(c[(q+1)%N][0]-c[q][0],c[(q+1)%N][1]-c[q][1]),from=mn>.5?yg+mn:yb,round=k===0&&(len((i+N-1)%N)<1.5||len((i+1)%N)<1.5),u=round?(run+=l)/W:0
    if(round)for(const [layer,y,t,tn]of rows)wall(y,t,u-l/W,u,0,Math.max(1,Math.round((t-y)/HIGH[layer])),tn||tint,layer)
    if(mn>.5){if(!round)wall(from,top,0,l/W,0,(top-from)/3.3,tint,L.blank)}
    else{const low=Math.min(top,yg+g),dark=k===0?tint.map(v=>v*.5+.08):tint;wall(from,low,0,l/W,0,(low-from)/3.6,dark,L.blank);if(!round&&top>low+.05)wall(low,top,0,l/W,0,(top-low)/3.3,tint,L.blank)
     // an upright board, lit from inside, on the cut corner of a shop
     if(k===0&&!round&&x&&l>.72&&g>3.2&&!b.lm&&!b.far){const q=rand(b.seed*7+i*13+5),art=SG.V[Math.floor(q()*SG.V.length)],wd=Math.min(.62,l*.66),ht=Math.min(g-1.5,wd*3.75),y0=yg+1.05,d=wd/2/l,o=(f,e)=>{const p=at(f);return [p[0]+nx*e,p[1]+nz*e]},p=o(.5+d,.14),s=o(.5-d,.14),p1=o(.5+d,0),s1=o(.5-d,0),uv=uvOf(art),rim=[.1,.1,.11],zero=[[0,0],[0,0],[0,0],[0,0]],c0=nz,c1=-nx
      S.quad([p[0],y0,p[1]],[s[0],y0,s[1]],[s[0],y0+ht,s[1]],[p[0],y0+ht,p[1]],n,[[uv[0],uv[1]],[uv[2],uv[1]],[uv[2],uv[3]],[uv[0],uv[3]]],[.95,.95,.95],0)
      S.quad([s[0],y0,s[1]],[s1[0],y0,s1[1]],[s1[0],y0+ht,s1[1]],[s[0],y0+ht,s[1]],[c0,0,c1],zero,rim,30);S.quad([p1[0],y0,p1[1]],[p[0],y0,p[1]],[p[0],y0+ht,p[1]],[p1[0],y0+ht,p1[1]],[-c0,0,-c1],zero,rim,30);S.quad([p[0],y0+ht,p[1]],[s[0],y0+ht,s[1]],[s1[0],y0+ht,s1[1]],[p1[0],y0+ht,p1[1]],[0,1,0],zero,rim,30)
      lights.push([(p[0]+s[0])/2+nx*.6,(p[1]+s[1])/2+nz*.6,art[4]??.8,art[5]??.8,art[6]??.8,wd*ht*.32,y0+ht/2,nx,nz])}}
    continue}
   // ---- the storeys
   const side=k===1&&!tall&&!b.far?r():1
   for(const [layer,y,t,tn]of rows){const court=side<.3&&layer!==L.mech&&st!=='apart'&&st!=='retail'?L.back:side<.5&&(st==='pencil'||st==='low')?L.old:layer,times=Math.max(1,Math.round((t-y)/HIGH[court]));wall(y,t,u0,u0+nb/4,0,times,court===layer?tn||tint:tintFor(court,r),court)}
   if(mn>.5)continue
   // ---- the street floor, piece by piece, each standing on the pavement before it
   const foot=f=>{const p=at(f);return Math.max(yb+.4,Math.min(yg+.3,H(p[0]+nx*.7,p[1]+nz*.7)+.12))}
   const front=(f0,f1,ua,ub,layer,col=[.8,.8,.8])=>{const y=(foot(f0+(f1-f0)*.15)+foot(f1-(f1-f0)*.15))/2,a=at(f0),d=at(f1);wallQuad(w,a,d,n,y,yg+g,ua,ub,0,1,col,layer);if(y>yb+.05)wallQuad(w,a,d,n,yb,y,0,(f1-f0)*l/W,0,(y-yb)/3.6,[.8,.8,.8],L.pier);return y}
   const segs=[]
   if(k===1||b.far){if(b.far&&k===0)front(0,1,u0,u0+nb/4,whole);else{const y=front(0,1,u0,u0+nb/4,L.gback,[1,1,1]);ch.note?.('yard',{b,a:A,d:B,n:[nx,nz],l,y,g:yg+g,top,st,tall,rows})}if(b.far||!x)continue}
   else if(!shops||b.lm){const m=Math.max(1,Math.round(l/W*2)/2),d=door?.[i],s=d!==undefined&&whole!==L.bank?((.39-m+d*m)%1+1)%1:l<8?.14:0;front(0,1,s,s+(l<8?l/W:m),b.lm?L.boutique:whole,b.lm?[1,1,1]:tintFor(whole,r));ch.note?.('hall',{b,a:A,d:B,n:[nx,nz],l,y:foot(.5),g:yg+g,st,door:door?.[i]})}
   else{const m=Math.max(1,Math.round(l/SHOPW));for(let q=0;q<m;q++){const key=l<3.4?pickW({stairs:3,shut2:1,izakaya:3,cafe:2,ramen:2,wear:2},r):nextShop(),s=SHOP[key],wd=l/m,cut=Math.min(.5,wd/W*1.06),ua=s[1]+(key==='stairs'||key==='izakaya'||key==='ramen'||key==='old'?(.5-cut)*.5:key==='cafe'||key==='wear'?.5-cut:0);segs.push([q/m,(q+1)/m,key,front(q/m,(q+1)/m,ua,ua+cut,s[0],s[0]===L.shut?shutter(b,i,q,key):tint.map(v=>v*.35+.6)),cut,q]);ch.note?.('shop',{b,key,a:at(q/m),d:at((q+1)/m),n:[nx,nz],l:wd,y:segs[segs.length-1][3],g:yg+g,far:!!b.far})}}
   if(k!==0||st==='kiosk'||!x)continue
   // ---- things that stand out from the wall, all on the street side
   const Pt=(f,o)=>[A[0]+(B[0]-A[0])*f+nx*o,A[1]+(B[1]-A[1])*f+nz*o],tx=nz,tz=-nx
   const face=(m,p,q,y0,y1,nn,uv,col,code)=>m.quad([p[0],y0,p[1]],[q[0],y0,q[1]],[q[0],y1,q[1]],[p[0],y1,p[1]],nn,[[uv[0],uv[1]],[uv[2],uv[1]],[uv[2],uv[3]],[uv[0],uv[3]]],col,code)
   const ZERO=[0,0,0,0],flatTop=(m,p,q,s,t,y,dn,col,code)=>m.quad(...(dn>0?[[p[0],y,p[1]],[t[0],y,t[1]],[s[0],y,s[1]],[q[0],y,q[1]]].reverse():[[p[0],y,p[1]],[t[0],y,t[1]],[s[0],y,s[1]],[q[0],y,q[1]]]),[0,dn,0],[[0,0],[0,.1],[.3,.1],[.3,0]],col,code)
   // a box on the wall: front with a picture, painted sides
   const boxed=(f,wd,y0,y1,o0,o1,art,gain,{code=0,rim=[.1,.1,.11],glow=1}={})=>{const d=wd/2/l,p=Pt(f+d,o1),q=Pt(f-d,o1),s=Pt(f-d,o0),t=Pt(f+d,o0);if(o1>.3||o0<0)solid(p,q,s,t,y0,y1);face(S,p,q,y0,y1,n,code?[0,0,1,1]:art?uvOf(art):ZERO,[gain,gain,gain],code);face(S,q,s,y0,y1,[tx,0,tz],ZERO,rim,30);face(S,t,p,y0,y1,[-tx,0,-tz],ZERO,rim,30)
    S.quad([p[0],y0,p[1]],[t[0],y0,t[1]],[s[0],y0,s[1]],[q[0],y0,q[1]],[0,-1,0],[[0,0],[0,0],[0,0],[0,0]],rim,30);S.quad([q[0],y1,q[1]],[s[0],y1,s[1]],[t[0],y1,t[1]],[p[0],y1,p[1]],[0,1,0],[[0,0],[0,0],[0,0],[0,0]],rim,30)
    if(glow&&art){const e=Pt(f,o1+.6);lights.push([e[0],e[1],art[4]??.8,art[5]??.8,art[6]??.8,glow*wd*(y1-y0)*.35,(y0+y1)/2,nx,nz])}}
   // a blade across the pavement, both sides
   const blade=(f,y0,ht,wd,art,o0=.16)=>{const d=.09/l,a0=Pt(f-d,o0),a1=Pt(f-d,o0+wd),c0=Pt(f+d,o0),c1=Pt(f+d,o0+wd),rim=[.13,.13,.14],uv=uvOf(art);solid(a0,a1,c1,c0,y0,y0+ht);face(S,a1,a0,y0,y0+ht,[tx,0,tz],uv,[.9,.9,.9],0);face(S,c0,c1,y0,y0+ht,[-tx,0,-tz],uv,[.9,.9,.9],0);face(S,c1,a1,y0,y0+ht,n,ZERO,rim,30)
    S.quad([a0[0],y0,a0[1]],[a1[0],y0,a1[1]],[c1[0],y0,c1[1]],[c0[0],y0,c0[1]],[0,-1,0],[[0,0],[0,0],[0,0],[0,0]],rim,30);for(const yy of[y0+ht*.12,y0+ht*.86]){const p=Pt(f,0),q=Pt(f,o0);face(S,q,p,yy,yy+.06,[tx,0,tz],ZERO,rim,30);face(S,p,q,yy,yy+.06,[-tx,0,-tz],ZERO,rim,30)}
    for(const s of[-1,1]){const e=Pt(f,o0+wd/2);lights.push([e[0]+tx*s*.9,e[1]+tz*s*.9,art[4],art[5],art[6],wd*ht*.3,y0+ht/2,tx*s,tz*s])}}
   const strip=(f0,f1,o,y0,y1,ink)=>{face(S,Pt(f1,o),Pt(f0,o),y0,y1,n,ZERO,ink,20)}
   // a ledge or a canopy
   const ledge=(f0,f1,y,th,out,col=[.82,.82,.84],lay=L.blank)=>{y-=.007;const p=Pt(f1,out),q=Pt(f0,out),s=Pt(f0,0),t=Pt(f1,0),u=(f1-f0)*l/W;if(out>.5)solid(p,q,s,t,y,y+th);x.quad([p[0],y,p[1]],[q[0],y,q[1]],[q[0],y+th,q[1]],[p[0],y+th,p[1]],n,[[0,.3],[u,.3],[u,.3+th/3.3],[0,.3+th/3.3]],col,lay);x.quad([q[0],y+th,q[1]],[s[0],y+th,s[1]],[t[0],y+th,t[1]],[p[0],y+th,p[1]],[0,1,0],[[0,0],[0,out/3],[u,out/3],[u,0]],col,L.roofslab);x.quad([p[0],y,p[1]],[t[0],y,t[1]],[s[0],y,s[1]],[q[0],y,q[1]],[0,-1,0],[[0,0],[0,out/3],[u,out/3],[u,0]],col.map(v=>v*.75),L.roofslab)
    if(out>.3)for(const [f,s2]of[[f0,1],[f1,-1]]){const e=Pt(f,out),i0=Pt(f,0),q2=s2>0?[e,i0]:[i0,e];x.quad([q2[0][0],y,q2[0][1]],[q2[1][0],y,q2[1][1]],[q2[1][0],y+th,q2[1][1]],[q2[0][0],y+th,q2[0][1]],[tx*s2,0,tz*s2],[[0,.3],[out/W,.3],[out/W,.4],[0,.4]],col,lay)}}
   const art=(k,n)=>SG[k][seq(k,SG[k].length)],board=k=>{const a=SG.H[k]||SG.H.misc;return a[seq('h'+k,a.length)]},floorY=q=>yg+g+q*(top-yg-g)/floors
   // ---- corners at the crossing with a face of their own
   const corner=CORNER[b.id]?.[i]
   if(corner){const cyan=corner%2===0,ink=cyan?[.03,.78,1]:[1,.035,.26],width=Math.min(l*.94,25),base=yg+6.6,cap=base+width*.5
    boxed(.5,width,base,cap,0,.34,[0,0,1,1,.8,.85,1],.95,{code:corner,glow:2.5});for(const y of[base-.24,cap+.1,yg+3.98,top-.4])strip(.01,.99,.36,y,y+.12,ink);strip(.012,.012+.14/l,.36,yg+4,top-.3,ink)
    const n2=Math.min(4,Math.floor((top-cap-.8)/4.4));for(let j=0;j<n2;j++){const y=cap+.6+j*4.4;blade(.04,y,4.1,1.1,SG.V[(corner*7+j*5)%64]);const wd=Math.min(8,l*.6);boxed(.58,wd,y+.3,y+.3+wd/5.33,0,.24,SG.H[['tavern','stairs','game','grill','izakaya','drug'][(corner+j)%6]][j%3],.95)}
    if(i!==6||b.id!==116806281)for(const [f0,f1,key,y]of segs)boxed((f0+f1)/2,Math.min(4.7,(f1-f0)*l*.9),y+2.98,y+3.76,0,.2,board(SHOP[key][2]||'misc'),.95);continue}
   for(const [f0,f1,key,y,cut,q]of segs){const s=SHOP[key],wd=(f1-f0)*l,m=(f0+f1)/2;if(key==='shut')shutter(b,i,q,key,S,face,Pt,n,f0,f1,l,cut,y,yg+g-y);if(s[3]){const e=Pt(m,1.6);lights.push([e[0],e[1],...s[3],s[4]*Math.min(2.2,wd*.36),y+1.5,nx,nz])}
    if(s[2]&&wd>2.2){const bw=Math.min(4.8,wd*.9);boxed(m,bw,yg+g-1.04,yg+g-1.04+Math.min(.78,bw/5.33*.98),0,.2,board(s[2]),.92,{glow:.8})}
    // cloth over the window, flags by the door
    if((key==='cafe'||key==='bakery'||key==='tavern'||key==='old'&&r()<.5)&&wd>3){const a=art('A'),u=uvOf(a),p=Pt(f1-.25/l,1.05),q=Pt(f0+.25/l,1.05),s2=Pt(f0+.25/l,.02),t=Pt(f1-.25/l,.02),y1=yg+g-1.12,y0=y1-.42;solid(p,q,s2,t,y0-.2,y1);const rp=Math.max(.2,wd/5.4);const U=[[u[0],u[1]],[u[0]+(u[2]-u[0])*rp,u[1]],[u[0]+(u[2]-u[0])*rp,u[3]],[u[0],u[3]]];S.quad([p[0],y0,p[1]],[q[0],y0,q[1]],[s2[0],y1,s2[1]],[t[0],y1,t[1]],[nx*.38,.92,nz*.38],U,[.9,.9,.9],0);S.quad([q[0],y0,q[1]],[p[0],y0,p[1]],[t[0],y1,t[1]],[s2[0],y1,s2[1]],[-nx*.38,-.92,-nz*.38],U,[.55,.55,.55],0);S.quad([p[0],y0-.2,p[1]],[q[0],y0-.2,q[1]],[q[0],y0,q[1]],[p[0],y0,p[1]],n,U,[.9,.9,.9],0);S.quad([q[0],y0-.2,q[1]],[p[0],y0-.2,p[1]],[p[0],y0,p[1]],[q[0],y0,q[1]],[-nx,0,-nz],U,[.6,.6,.6],0)}
    if((key==='ramen'||key==='curry'||key==='tavern'||key==='drug'||key==='game'||key==='izakaya')&&r()<.55&&wd>3)for(let q=0,nq=1+Math.floor(r()*2);q<nq;q++){const f=f0+(.06+q*.86)*(f1-f0),a=art('N'),u=uvOf(a),o=.4,p=Pt(f,o),e=Pt(f+.5/l,o),yy=y+.5;face(S,e,p,yy,yy+1.65,n,u,[.95,.95,.95],0);face(S,p,e,yy,yy+1.65,[-nx,0,-nz],[u[2],u[1],u[0],u[3]],[.7,.7,.7],0);for(const s of[1,-1])face(S,Pt(f+s*.02/l,o+s*.012),Pt(f-s*.02/l,o+s*.012),y,yy+1.72,[nx*s,0,nz*s],ZERO,[.75,.76,.78],30)}}      // the pole stands clear of its cloth, or the two flicker
   // a ledge between the shops and the storeys, and what hangs over the pavement
   if(l>3&&h>6&&!b.lm){const deep=st==='tower'?1.5:st==='office'||st==='retail'?.55+r()*.7:r()<.6?.22+r()*.3:0;if(deep)ledge(.004,.996,yg+g-.14,st==='tower'?.34:.2,deep,tint.map(v=>v*.6+.25));if(podium)ledge(0,1,yg+g+podium-.2,.4,.5)
    if(!tall&&r()<.35&&floors>2)for(let q=1;q<floors;q++)ledge(0,1,floorY(q)-.09,.16,.14,tint.map(v=>v*.7+.2))}
   if(b.lm){if(l>8){boxed(.5,Math.min(9,l*.5),top-2.3,top-.7,0,.2,SG.H.game[0],1)}continue}
   if(!shops&&st!=='office'&&st!=='tower')continue
   if(grand&&l>=8.5&&floors>=2){
    const q=rand(b.seed*3+i*7+77),room=top-yg-g,y0=yg+g+.7,wide=l>=21,first=Math.floor(q()*12),lamp=[1,.86,.62]
    let mid=0,low=y0
    if(wide){mid=Math.min(l*.42,17,(room-3.2)*2);const yb2=top-1.5-mid/2,scr=q()<.5;if(mid>6)boxed(.5,mid,yb2,yb2+mid/2,0,.42,scr?[0,0,1,1,.75,.8,1]:art('B'),.95,scr?{code:1+(b.seed+i*7)%12,glow:2.2}:{});else mid=0}
    const em=Math.min(5,l*.3,room*.42),emAt=!wide||room>mid/2+em+3.4;if(emAt&&em>1.8){const y1=wide&&mid?top-1.5-mid/2-1.1:top-1.1;boxed(.5,em,y1-em,y1,0,.28,SG.M[mark],1,{glow:1.4})}
    const hb=Math.min(room-1.9,8+q()*3.2),wb=hb*160/896,step=Math.max(2.5,wb+1.3),keep=wide?mid/2+1.4:em/2+.9;if(hb>4)for(let s=keep+wb/2,n3=0;s<l/2-wb/2-.7&&n3<(wide?4:3);s+=step,n3++)for(const e of[-1,1])boxed(.5+e*s/l,wb,top-1.2-hb,top-1.2,.1,.17,SG.F[(first+n3*2+(e>0?1:0))%12],1,{rim:[.5,.5,.52]})
    // the edges of the house drawn in light, a warm line over the show windows
    strip(.002,.998,.05,top-.42,top-.28,lamp);strip(.002,.998,.05,yg+g+.12,yg+g+.2,lamp);if(l>12){strip(.06/l,.2/l,.05,yg+g+.5,top-.6,lamp);strip(1-.2/l,1-.06/l,.05,yg+g+.5,top-.6,lamp)}
    continue}
   const hot=centre<135,lane=zone==='night',busy=hot?1:lane?.8:zone==='home'?.28:zone==='chic'?.35:.5
   // tenants' directory beside the stairs, blades up the edges of the house
   if(shops&&floors>=1&&l>3&&!tall)for(const f of l>11?[.035,.965]:[r()<.5?.05:.95])if(r()<busy*.95){const nS=1+Math.floor(r()*Math.min(5,floors*.9));let y=yg+g+.35;for(let q=0;q<nS;q++){const ht=2.6+Math.floor(r()*3)*.65,wd=ht/3.75;if(y+ht>top+.4)break;blade(f,y,ht,Math.min(1.15,wd),art('V'));y+=ht+.18}}
   if(shops&&floors>=3&&l>6&&r()<busy*.6){const y0=yg+g+.6+r()*1.5;if(y0+5<top)boxed(.2+r()*.6,1.4,y0,y0+5.25,0,.26,art('V'),.95)}
   if(shops&&floors>=2&&l>5&&r()<busy*.6){const y0=floorY(1+Math.floor(r()*Math.min(3,floors-1)))+.4;boxed(.25+r()*.5,1.5,y0,y0+1.5,.12,.46,art('S'),.95)}
   // tenant boards, one per floor
   if(floors>=3&&l>6.5&&r()<busy*.8&&!tall&&upper!==L.show){const nT=Math.min(floors-1,hot?8:lane?5:3),wd=Math.min(5.6,l*.42),ht=wd/5.33,kinds=['tavern','game','stairs','grill','street','drug','curry','misc','izakaya','barber'];for(const fx of l>16?[wd/2/l+.05,1-wd/2/l-.05]:[r()<.5?wd/2/l+.07:1-wd/2/l-.07])for(let q=0;q<nT;q++){const y0=floorY(q)+.06;if(y0+ht<top-.5&&(hot||r()<.75))boxed(fx,wd,y0,y0+ht,0,.2,board(kinds[Math.floor(r()*kinds.length)]),.95)}}
   // big pictures: screens and printed boards on frames
   if(h>16&&l>8.5&&r()<(hot?.95:lane?.3:zone==='shop'?.22:.07)){const wd=Math.min(l*.82,hot?18:11),y0=yg+Math.max(7.4,h*.3);if(y0+wd/2<top-.5){const scr=r()<(hot?.8:.4);if(scr)boxed(.5,wd,y0,y0+wd/2,0,.42,[0,0,1,1,.75,.8,1],.95,{code:1+(b.seed+i*7)%12,glow:2.2});else boxed(.5,wd,y0,y0+wd/2,.1,.34,art('B'),1)}}
   if(h>10&&l>6.5&&!tall&&r()<(hot?.85:lane?.35:.12)){const wd=Math.min(l*.84,10),y0=top+1.2,rim=[.2,.2,.21];boxed(.5,wd,y0,y0+wd/2,-.7,-.42,art('B'),1,{rim});const back=Pt(.5-wd/2/l,-.7),bq=Pt(.5+wd/2/l,-.7);face(S,back,bq,y0,y0+wd/2,[-nx,0,-nz],ZERO,rim,30)
    for(let q=0;q<4;q++){const f=.5+(q/3-.5)*wd*.92/l,p=Pt(f,-.56);for(const [ox,oz]of[[0,0],[-nx*1.5,-nz*1.5]]){const P0=[p[0]+ox,p[1]+oz];for(const s of[1,-1])S.quad([P0[0]+tx*.05*s,top-.9,P0[1]+tz*.05*s],[P0[0]-tx*.05*s,top-.9,P0[1]-tz*.05*s],[p[0]-tx*.05*s,y0+(ox||oz?wd*.36:.1),p[1]-tz*.05*s],[p[0]+tx*.05*s,y0+(ox||oz?wd*.36:.1),p[1]+tz*.05*s],[nx*s,0,nz*s],[[0,0],[0,0],[0,0],[0,0]],rim,30)}}}
   // lines of light on the tops and edges round the crossing
   if(hot&&h>18&&r()<.5){const ink=[[.05,.6,1],[1,.12,.45],[1,.72,.3],[.4,1,.8]][b.seed%4];strip(.005,.995,.06,top-.22,top-.1,ink);if(r()<.6){strip(0,.12/l,.06,yg+g+.5,top-.3,ink);strip(1-.12/l,1,.06,yg+g+.5,top-.3,ink)}}
   if(tall&&l>12){const ink=[.75,.88,1];strip(0,1,.05,top-.5,top-.32,ink);if(podium)strip(0,1,.53,yg+g+podium-.24,yg+g+podium-.19,[1,.84,.6]);strip(0,1,st==='tower'?1.52:.6,yg+g-.17,yg+g-.13,[1,.86,.64])}
  }
 }
 // ---- the landmark's one big picture, carried round the curve: every piece of wall shows its own slice of it
 if(lmRing&&x){const c=lmRing.c,N=c.length,len=i=>Math.hypot(c[(i+1)%N][0]-c[i][0],c[(i+1)%N][1]-c[i][1]);let per=0;for(let i=0;i<N;i++)per+=len(i)
  const wide=Math.min(per*.42,46),y0=yg+g+1.6,y1=Math.min(top-3.2,y0+wide*.5);let i=lmRing.mid,back=wide/2;while(back>0){i=(i+N-1)%N;back-=len(i)}
  let skip=-back,u=0;for(let n=0;n<N&&u<wide-.01;n++,i=(i+1)%N){const A=c[i],B=c[(i+1)%N],l=len(i);if(l<.05)continue
   const nx=(B[1]-A[1])/l,nz=-(B[0]-A[0])/l,f0=n?0:skip/l,f1=Math.min(1,f0+(wide-u)/l),o=.3,P=f=>{let [mx,mz]=[nx,nz];if(f<1e-6||f>1-1e-6){const j=f<.5?(i+N-1)%N:(i+1)%N,C=c[j],E=c[(j+1)%N],m=len(j)||1,ax=nx+(E[1]-C[1])/m,az=nz-(E[0]-C[0])/m,k=2/(ax*ax+az*az);if(k<1.2){mx=ax*k;mz=az*k}}return [A[0]+(B[0]-A[0])*f+mx*o,A[1]+(B[1]-A[1])*f+mz*o]},p=P(f1),q=P(f0),ua=1-(u+(f1-f0)*l)/wide,ub=1-u/wide
   S.quad([p[0],y0,p[1]],[q[0],y0,q[1]],[q[0],y1,q[1]],[p[0],y1,p[1]],[nx,0,nz],[[ua,0],[ub,0],[ub,1],[ua,1]],[1,1,1],1)
   for(const [y,t]of[[y0-.35,y0-.05],[y1+.05,y1+.35]])S.quad([p[0],y,p[1]],[q[0],y,q[1]],[q[0],t,q[1]],[p[0],t,p[1]],[nx,0,nz],[[0,0],[0,0],[0,0],[0,0]],[.08,.55,1],20)
   lights.push([(p[0]+q[0])/2+nx*1.5,(p[1]+q[1])/2+nz*1.5,.7,.8,1,(f1-f0)*l*(y1-y0)*.12,(y0+y1)/2,nx,nz]);u+=(f1-f0)*l}}
 if(S&&CROWN[b.id]!==undefined&&h-mn>6)crowns(b,S,lights,CROWN[b.id],top,h-mn,solid)
 // a house that bridges a street shows its underside, with lamps let into it
 if(b.cap&&mn>.5){const {v,i:ix}=b.cap,k=w.p.length/3,y=yg+mn+.034;for(let q=0;q<v.length;q+=2)w.v(v[q]/100,y,v[q+1]/100,0,-1,0,v[q]/100/W,v[q+1]/100/2.7,[.62,.61,.6],L.roofslab);for(let q=0;q<ix.length;q+=3)w.i.push(k+ix[q],k+ix[q+2],k+ix[q+1])}
 if(b.cap)roof(ch,b,{r,w,x,S,top,yg,h,st,tint,tall,lights,zone})
}
// Flat roofs of the town: bare concrete, the green and grey coats that keep the rain out, a few red ones.
const ROOFS=[[.17,.17,.176],[.21,.21,.208],[.145,.15,.163],[.082,.145,.105],[.1,.158,.133],[.077,.13,.11],[.115,.148,.168],[.175,.1,.075],[.095,.1,.11],[.26,.26,.25]]
// ---- roofs: slabs behind a parapet, tiled roofs on small houses, machines, stair heads
function roof(ch,b,{r,w,x,S,top,yg,h,st,tint,tall,zone}){
 const {v,i:ix}=b.cap,out=b.rings[0].c.map(([a,d])=>[a/100,d/100]),span=Math.sqrt(Math.abs(out.reduce((s,p,i)=>{const q=out[(i+1)%out.length];return s+p[0]*q[1]-q[0]*p[1]},0))/2),sunk=st!=='roof'&&st!=='kiosk'&&!b.far&&h>6&&b.mn<50
 const gable=out.length===4&&b.rings.length===1&&h<10.5&&span<13&&(st==='low'||st==='pencil'&&h<8)&&r()<.75
 if(gable){let [a,c,d,e]=out;if(Math.hypot(a[0]-c[0],a[1]-c[1])<Math.hypot(c[0]-d[0],c[1]-d[1]))[a,c,d,e]=[c,d,e,a]   // the ridge runs along the longer side
  const m1=[(a[0]+e[0])/2,(a[1]+e[1])/2],m2=[(c[0]+d[0])/2,(c[1]+d[1])/2],half=Math.hypot(a[0]-m1[0],a[1]-m1[1]),rise=Math.min(2.6,half*.52),col=[[1,1,1],[1,.85,.75],[.85,.9,1.05]][Math.floor(r()*3)],k=.45/half,L0=Math.hypot(c[0]-a[0],c[1]-a[1]),ov=.35/L0
  const mix=(p,q,f)=>[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f],R1=mix(m1,m2,-ov),R2=mix(m2,m1,-ov)
  for(const [p,q]of[[a,c],[d,e]]){const P0=mix(p,q,-ov),Q0=mix(q,p,-ov),RP=p===a?R1:R2,RQ=p===a?R2:R1,P=[P0[0]+(P0[0]-RP[0])*k,P0[1]+(P0[1]-RP[1])*k],Q=[Q0[0]+(Q0[0]-RQ[0])*k,Q0[1]+(Q0[1]-RQ[1])*k],lo=top-rise*k,sl=Math.hypot(half+.45,rise*(1+k)),nn=[(p[0]-(p===a?m1:m2)[0])/half,0,(p[1]-(p===a?m1:m2)[1])/half],q2=Math.hypot(rise,half),N=[nn[0]*rise/q2,half/q2,nn[2]*rise/q2],U=[[0,0],[L0/W,0],[L0/W,sl/2.7],[0,sl/2.7]]
   w.quad([Q[0],lo,Q[1]],[P[0],lo,P[1]],[RP[0],top+rise,RP[1]],[RQ[0],top+rise,RQ[1]],N,U,col,L.kawara);w.quad([P[0],lo-.1,P[1]],[Q[0],lo-.1,Q[1]],[RQ[0],top+rise-.1,RQ[1]],[RP[0],top+rise-.1,RP[1]],[-N[0],-N[1],-N[2]],U,[.5,.45,.4],L.siding)}
  for(const [p,q,m]of[[e,a,m1],[c,d,m2]]){const l=Math.hypot(q[0]-p[0],q[1]-p[1]),n=[(q[1]-p[1])/l,0,-(q[0]-p[0])/l],o=w.p?.length/3,T=[[q[0],top,q[1],0,0],[p[0],top,p[1],l/W,0],[m[0],top+rise,m[1],l/W/2,rise/3.3]];if(w.p){for(const t of T)w.v(t[0],t[1],t[2],...n,t[3],t[4],tint,L.blank);w.i.push(o,o+1,o+2)}}
  ch.solid?.push(...a,...c,...d,...e,top,top+rise*.55);return}
 const k=w.p.length/3,y=st==='roof'?top:sunk?top-.95:top-.02,paint=ROOFS[Math.floor(((b.seed*.6180339)%1)*ROOFS.length)],col=paint.map(q=>q*(.85+r()*.25))
 for(let q=0;q<v.length;q+=2)w.v(v[q]/100,y,v[q+1]/100,0,1,0,v[q]/100/W,v[q+1]/100/2.7,col,L.roofslab);for(const q of ix)w.i.push(k+q)
 if(!x||span<7||st==='roof'||st==='kiosk')return
 const busy=[];ch.note?.('roof',{b,y,top,span,st,tall,h,out,busy})
 const n2=span>26?4:span>15?2:1;for(let e=0;e<n2;e++){const hu=1.3+r()*Math.min(3.4,span*.13),hv=1.1+r()*Math.min(2.8,span*.11),y1=y+2.4+r()*2.2,X=b.x+(r()-.5)*span*.36,Z=b.z+(r()-.5)*span*.36,P=(a,c,t)=>[X+a*hu,t,Z+c*hv],U=hu=>[[0,0],[hu*2/W,0],[hu*2/W,(y1-y)/3.6],[0,(y1-y)/3.6]],m=r()<.6?L.mech:L.blank,q=[r(),r(),r()],c0=[.44,.44,.45].map(v=>v*(.7+q[0]*.7));busy.push([X,Z,hu,hv]);ch.solid?.push(X-hu,Z-hv,X+hu,Z-hv,X+hu,Z+hv,X-hu,Z+hv,y,y1)
  x.quad(P(-1,1,y),P(1,1,y),P(1,1,y1),P(-1,1,y1),[0,0,1],U(hu),c0,m);x.quad(P(1,-1,y),P(-1,-1,y),P(-1,-1,y1),P(1,-1,y1),[0,0,-1],U(hu),c0,m);x.quad(P(1,1,y),P(1,-1,y),P(1,-1,y1),P(1,1,y1),[1,0,0],U(hv),c0,m);x.quad(P(-1,-1,y),P(-1,1,y),P(-1,1,y1),P(-1,-1,y1),[-1,0,0],U(hv),c0,m);x.quad(P(-1,1,y1),P(1,1,y1),P(1,-1,y1),P(-1,-1,y1),[0,1,0],[[0,0],[hu*2/W,0],[hu*2/W,hv*2/2.7],[0,hv*2/2.7]],[.2,.2,.205],L.roofslab)}
}
