export {terrain} from './entrances.js'
import {terrain,entrances,portal} from './entrances.js'
// Tokyo zone: turns the compact zone source into merged meshes, one set per chunk. Plain arrays only (page, worker or Node).
export const L={konbini:0,izakaya:1,boutique:2,service:3,tileWhite:4,tileBrown:5,concrete:6,office:7,curtain:8,curtainB:9,apartment:10,blank:11,panel:12,karaoke:13,roofslab:14,mech:15,pier:16,girder:17,barrier:18,cafe:19,noodle:20,bright:21,backwall:22}
export const GROUND={asphalt:0,sett:1,pave:2,gravel:3,grass:4,kerb:5,paint:6,flower:7}
const FH=[3.6,3.6,3.6,3.6,3.3,3.3,3.3,3.6,3.9,3.9,3.0,3.3,3.6,3.6,3,3,3,2.4,3,3.6,3.6,3.6,3.6]
// Ground floors: open shops (0 konbini, 1 izakaya, 2 boutique, 19 cafe, 20 noodles, 21 bright shop), any street floor with a door, and the bay (of four) its door is in.
const isShop=l=>l<2.5||l>18.5&&l<21.5,isFloor=l=>l<3.5||l>18.5,DOOR={0:2,1:1,2:2,3:1,19:1,20:0,21:2,22:0}
// A front of one to three bays starts so that the bay with the door is in it.
const start=(layer,n,u)=>{const d=DOOR[layer];if(d===undefined||n>3)return u;const first=Math.round(u*4)%4,back=(d-first+4)%4;return (back<n?first:(d-back%n+4)%4)/4}
const W=10.8,BAY=2.7
// Sign atlas (2048 square): 16 blades 128x512, 16 boards 512x128, 8 billboards 512x256, 16 squares 256x256. v runs up.
const PAL=[[.85,.08,.11],[1,.82,.1],[1,1,1],[.08,.31,.78],[.04,.54,.29],[.07,.07,.07],[1,.31,.6],[1,.48,0],[1,1,1],[.42,.17,.82],[1,1,1],[0,.66,.78],[.91,.88,.78],[.07,.07,.07],[.96,.96,.96],[.69,.06,.19]]
const SIGN={
 V:i=>({uv:[i/16,.75,(i+1)/16,1],col:PAL[(i*5+1)%16]}),
 B:i=>({uv:[(i%4)/4,1-(768+(i>>2)*256)/2048,(i%4+1)/4,1-(512+(i>>2)*256)/2048],col:i>7?[.78,.9,1]:PAL[(i*3+2)%16]}),
 H:i=>({uv:[(i%4)/4,1-(1376+(i>>2)*96)/2048,(i%4+1)/4,1-(1280+(i>>2)*96)/2048],col:PAL[(i*7+3)%16]}),
 S:i=>({uv:[(i%8)/8,1-(1856+(i>>3)*192)/2048,(i%8+1)/8,1-(1664+(i>>3)*192)/2048],col:PAL[(i*11+4)%16]})}
// Shop boards by what the shop under them sells.
const HS={0:[0],1:[4,5,9,13,14],2:[6,10,11],3:[8,3,7],19:[1],20:[2,15],21:[12,0]}
// The sign picker and the shop alternation run per chunk, started from the chunk's own number, so a chunk comes out the same whatever order chunks are built in.
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0}
const SHOPS=[0,19,1,21,2,20]
const state=key=>{const h=hash(key),turn={};return {lastShop:-1,turn,seq:(k,n)=>{turn[k]=((turn[k]??((hash(k)^h)>>>0)%n-1)+1)%n;return (turn[k]*7+3)%n}}}
// Heights arrive as millimetre steps from one grid point to the next (enc 'mm-delta'); undone once, into centimetres.
class Mesh{
 constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[]}
 v(x,y,z,nx,ny,nz,u,v,c,layer){this.p.push(x,y,z);this.n.push(nx*127,ny*127,nz*127,0);this.u.push(u,v);this.c.push(c[0]*200,c[1]*200,c[2]*200,layer)}
 quad(a,b,c,d,n,uv,col,layer){const k=this.p.length/3;[a,b,c,d].forEach((q,i)=>this.v(q[0],q[1],q[2],n[0],n[1],n[2],uv[i][0],uv[i][1],col,layer));this.i.push(k,k+1,k+2,k,k+2,k+3)}
 pack(){return finish(this.packing())}
 // The same in steps, one array at a time.
 *packing(){const n=this.p.length/3,o={},cp=(A,src,f)=>{const a=new A(src.length);if(f)for(let i=0;i<src.length;i++)a[i]=f(src[i]);else for(let i=0;i<src.length;i++)a[i]=src[i];return a}
  o.position=cp(Float32Array,this.p);yield;o.normal=cp(Int8Array,this.n,Math.round);yield;o.uv=cp(Float32Array,this.u);yield
  o.tone=cp(Uint8Array,this.c,v=>Math.max(0,Math.min(255,Math.round(v))));yield;o.index=cp(n>65535?Uint32Array:Uint16Array,this.i);return o}
}
const rand=s=>{s=(s*48271+11)%2147483647||7;return ()=>(s=(s*16807)%2147483647)/2147483647}
const TINT=[[1,1,1],[1.04,1.02,.97],[.94,.95,.97],[1.05,.98,.9],[.88,.88,.9],[1.02,1.04,1.06],[.97,.93,.86],[.8,.8,.82],[.72,.7,.68],[.9,.84,.76],[.78,.82,.86],[.66,.66,.68]]
// Splits every edge longer than L (or one the hill bends away from: the paint lies 3 cm over the street and must not sink into it), the same way on both sides of it, so the ground can follow the hills without cracks.
// One triangle at a time down to its smallest pieces (at most 8 splits deep), midpoints shared by edge: a generator that stops every few hundred triangles.
function* refine(V,I,Lm,out,H){
 const tol=Lm>10?.03:.018
 const mid=new Map(),st=[];let last=0
 const m=(a,b)=>{const k=a<b?a*1e6+b:b*1e6+a;let i=mid.get(k);if(i===undefined){i=V.length/2;V.push((V[a*2]+V[b*2])/2,(V[a*2+1]+V[b*2+1])/2);mid.set(k,i)}return i}
 const long=(a,b)=>{const ax=V[a*2],az=V[a*2+1],bx=V[b*2],bz=V[b*2+1],l=Math.hypot(ax-bx,az-bz);return l>Lm||H&&l>2.6&&Math.abs(H((ax+bx)/2,(az+bz)/2)-(H(ax,az)+H(bx,bz))/2)>tol}
 for(let t=0;t<I.length;t+=3){
  st.push(I[t],I[t+1],I[t+2],0)
  while(st.length){const d=st.pop(),c=st.pop(),b=st.pop(),a=st.pop(),ab=d<8&&long(a,b),bc=d<8&&long(b,c),ca=d<8&&long(c,a),n=ab+bc+ca,e=d+1
   if(!n){out.push(a,b,c);continue}
   if(n===3){const x=m(a,b),y=m(b,c),z=m(c,a);st.push(a,x,z,e,x,b,y,e,z,y,c,e,x,y,z,e)}
   else if(n===1){if(ab){const x=m(a,b);st.push(a,x,c,e,x,b,c,e)}else if(bc){const y=m(b,c);st.push(a,b,y,e,a,y,c,e)}else{const z=m(c,a);st.push(a,b,z,e,z,b,c,e)}}
   else if(!ab){const y=m(b,c),z=m(c,a);st.push(c,z,y,e,a,b,y,e,a,y,z,e)}
   else if(!bc){const x=m(a,b),z=m(c,a);st.push(a,x,z,e,x,b,c,e,x,c,z,e)}
   else{const x=m(a,b),y=m(b,c);st.push(b,y,x,e,a,x,y,e,a,y,c,e)}}
  if(out.length-last>3000){last=out.length;yield}
 }
}
const PARTS=['walls','extra','ground','road','signs']
// What a part that is not wanted this time writes into: nothing. The building code runs the same either way, so its dice fall the same.
const NOWHERE={get p(){return {length:0}},i:{push(){}},v(){},quad(){}}
const hills=new WeakMap(),H_=zone=>{let h=hills.get(zone);if(!h)hills.set(zone,h=terrain(zone.terrain));return h}
// ---- which chunk owns what: worked out once at load from the plain arrays (cheap), so one chunk can be built on its own
export function zoneIndex(zone,{size=250}={}){
 const cells=new Map(),CH=zone.chunk,[ox,oz]=zone.origin,m=Math.max(1,Math.round(size/CH))
 const at=(i,j)=>{const a=Math.floor(i/m),b=Math.floor(j/m),k=a+','+b;let c=cells.get(k);if(!c)cells.set(k,c={key:k,x:ox+(a+.5)*m*CH,z:oz+(b+.5)*m*CH,top:0,b:[],g:[],kerb:[],paint:[],tact:[],roofs:[],deck:[],stair:[],track:[],pill:[],bents:[],boxes:[]});return c}
 const here=(x,z)=>at(Math.floor((x-ox)/CH),Math.floor((z-oz)/CH))
 for(const e of entrances(zone)){const b=zone.buildings[e.index];(here(b.x,b.z).doors??=[]).push(e)}
 zone.buildings.forEach((b,n)=>{const c=here(b.x,b.z);c.b.push(n);c.top=Math.max(c.top,(b.yt??b.y??0)/100+b.h/100)})
 for(const k in zone.ground)if(k!=='asphalt')for(const key in zone.ground[k]){const [i,j]=key.split(',').map(Number);at(i,j).g.push(k,key)}
 zone.kerbs.forEach((r,n)=>{for(let i=0;i+1<r.length;i++)here((r[i][0]+r[i+1][0])/200,(r[i][1]+r[i+1][1])/200).kerb.push(n,i)})
 zone.paint.forEach(([x,z],n)=>here(x/100,z/100).paint.push(n))
 ;(zone.tact||[]).forEach(([x,z],n)=>here(x,z).tact.push(n))
 // decks: every triangle, edge and wall belongs to the square it lies in (deck, kind 0 top / 1 edge / 2 middle wall, which one)
 ;(zone.decks||[]).forEach((d,n)=>{const v=d.v,put=(x,z,y,k,i)=>{const o=here(x/100,z/100);o.deck.push(n,k,i);o.top=Math.max(o.top,(y+d.par)/100+.3)}
  for(let i=0;i<d.i.length;i+=3){const a=d.i[i]*3,b=d.i[i+1]*3,c=d.i[i+2]*3;put((v[a]+v[b]+v[c])/3,(v[a+1]+v[b+1]+v[c+1])/3,v[a+2],0,i)}
  for(let i=0;i<d.e.length;i+=7)put((d.e[i]+d.e[i+3])/2,(d.e[i+1]+d.e[i+4])/2,d.e[i+2],1,i)
  d.m.forEach((l,j)=>{for(let i=0;i+1<l.length;i++)put(l[i][0],l[i][1],l[i][2],2,j*1e5+i)})})
 ;(zone.stairs||[]).forEach(([,c],n)=>{const o=here(c[0][0]/100,c[0][1]/100);o.stair.push(n);o.top=Math.max(o.top,Math.max(c[0][2],c[c.length-1][2])/100+1.3)})
 ;(zone.tracks||[]).forEach((c,n)=>{for(let i=0;i+1<c.length;i++)here((c[i][0]+c[i+1][0])/200,(c[i][1]+c[i+1][1])/200).track.push(n,i)})
 ;(zone.roofs||[]).forEach((r,n)=>{for(let i=0;i<r.i.length;i+=3)here(r.v[r.i[i]*2]/100,r.v[r.i[i]*2+1]/100).roofs.push(n,i)})
 ;(zone.bents||[]).forEach(([x,z,top],n)=>{const o=here(x,z);o.bents.push(n);o.top=Math.max(o.top,top)})
 ;(zone.pill||[]).forEach(([x,z,top],n)=>{const o=here(x,z);o.pill.push(n);o.top=Math.max(o.top,top+1.4)})
 ;(zone.boxes||[]).forEach(([x,z,y,,,sy],n)=>{const o=here(x,z);o.boxes.push(n);o.top=Math.max(o.top,y+sy)})
 return {cells,size:m*CH}
}
const pack=(o,c)=>{for(const k of PARTS)if(c[k]?.i?.length)o[k]=c[k].pack();return o}
// ---- the town beyond the zone, and every carriageway: one chunk, built whole at load and never let go
export function buildRing(zone,{detail=true,step=9}={}){
 const H=H_(zone),ring={key:'ring',x:0,z:0,top:0,walls:new Mesh,ground:new Mesh,road:new Mesh},up=[0,1,0]
 // ---- plain blocks on the same hills, so the city does not end at an edge. One mesh, no signs.
 {const [bx0,bz0,bx1,bz1]=zone.box,IN=86,OUT=detail?360:300,cell=detail?34:46,r=rand(90210),w=ring.walls,g=ring.ground
  const kinds=[L.tileWhite,L.tileBrown,L.concrete,L.office,L.apartment,L.tileWhite,L.panel]
  for(let x=bx0-OUT;x<bx1+OUT;x+=cell)for(let z=bz0-OUT;z<bz1+OUT;z+=cell){
   if(x+cell>bx0-IN&&x<bx1+IN&&z+cell>bz0-IN&&z<bz1+IN){r();continue}
   const n=r()<.3?2:1
   for(let q=0;q<n;q++){
    const wx=(cell-7)*(n>1?.46:.6+r()*.34),wz=(cell-7)*(.55+r()*.4),cx=x+3.5+(n>1?q*(cell-7)*.52:r()*(cell-7-wx))+wx/2,cz=z+3.5+r()*(cell-7-wz)+wz/2
    const tall=r(),h=tall>.965?60+r()*70:tall>.8?28+r()*22:9+r()*17,layer=h>55?(r()<.5?L.curtain:L.curtainB):kinds[Math.floor(r()*kinds.length)],fl=Math.max(1,Math.round(h/FH[layer]))
    const y=Math.min(H(cx-wx/2,cz-wz/2),H(cx+wx/2,cz+wz/2),H(cx-wx/2,cz+wz/2),H(cx+wx/2,cz-wz/2))-1,top=H(cx,cz)+h,t=TINT[Math.floor(r()*TINT.length)],c=[[cx-wx/2,cz-wz/2],[cx+wx/2,cz-wz/2],[cx+wx/2,cz+wz/2],[cx-wx/2,cz+wz/2]]
    ring.top=Math.max(ring.top,top)
    for(let i=0;i<4;i++){const A=c[i],B=c[(i+1)%4],l=Math.hypot(B[0]-A[0],B[1]-A[1]),nb=Math.max(1,Math.round(l/BAY)),u0=Math.floor(r()*4)/4;w.quad([B[0],y,B[1]],[A[0],y,A[1]],[A[0],top,A[1]],[B[0],top,B[1]],[(B[1]-A[1])/l,0,-(B[0]-A[0])/l],[[u0,0],[u0+nb/4,0],[u0+nb/4,fl],[u0,fl]],t,layer)}
    w.quad([c[0][0],top,c[0][1]],[c[3][0],top,c[3][1]],[c[2][0],top,c[2][1]],[c[1][0],top,c[1][1]],up,[[0,0],[0,wz/30],[wx/W,wz/30],[wx/W,0]],[.78,.78,.8],L.roofslab)
   }
  }
  // its ground: a coarse sheet on the hills, tucked just under the zone's own ground
  const gs=detail?30:60,P=(x,z)=>[x,H(x,z)-.06,z]
  for(let x=bx0-OUT;x<bx1+OUT;x+=gs)for(let z=bz0-OUT;z<bz1+OUT;z+=gs){
   if(x>=bx0-120&&x+gs<=bx1+120&&z>=bz0-120&&z+gs<=bz1+120)continue   // the zone's own ground reaches 150 m past its box: a coarse sheet under it comes up through the streets on a slope
   g.quad(P(x,z),P(x,z+gs),P(x+gs,z+gs),P(x+gs,z),up,[[x,z],[x,z+gs],[x+gs,z+gs],[x+gs,z]],[.62,.62,.64],GROUND.pave)
  }
 }
 // ---- all asphalt, laid on the hills
 for(const key in zone.ground.asphalt||{})finish(lay(zone.ground.asphalt[key],ring.road,0,GROUND.asphalt,H,step))
 return pack({key:'ring',x:0,z:0,top:ring.top},ring)
}
const FOLD=l=>l<2||l===GROUND.kerb||l===GROUND.pave
// The same rule along one straight kerb: its face bends where the road beside it bends.
function fold(H,Lm,ax,az,bx,bz,d=0){const l=Math.hypot(ax-bx,az-bz),x=(ax+bx)/2,z=(az+bz)/2
 if(d<8&&(l>Lm||l>2.6&&Math.abs(H(x,z)-(H(ax,az)+H(bx,bz))/2)>(Lm>10?.03:.018)))return [...fold(H,Lm,ax,az,x,z,d+1).slice(0,-1),...fold(H,Lm,x,z,bx,bz,d+1)]
 return [[ax,az],[bx,bz]]
}
function* lay(src,g,y,Lr,H,step){
 const V=src.v.map(v=>v/100),ix=[];yield* refine(V,src.i,step,ix,FOLD(Lr)?H:null)   // the streets, where the paint lies, and what meets them at the kerb: all three bend at the same places, or a slit opens between them
 ;const base=g.p.length/3
 for(let q=0;q<V.length;q+=2){const x=V[q],z=V[q+1];g.v(x,y+H(x,z),z,0,1,0,x,z,[1,1,1],Lr)}
 for(const q of ix)g.i.push(base+q)
}
// What a tree stands on: a roof (its own height in the sixth place), or the ground.
export const treeFoot=(t,H)=>t.length>5?t[5]:H(t[0],t[1])+.05
const GY={asphalt:0,sett:0,pave:.13,gravel:.12,grass:.17,kerb:.135,flower:.2}
// ---- one chunk on its own. A generator: it stops after every building or piece of ground, so the caller can spread it over frames.
// want: which parts to keep (walls, extra, ground, signs); what is not wanted is still worked out, so every chunk comes out the same.
// Returns {key,x,z,top,lights,...packed parts}.
export function* buildChunk(zone,cell,{detail=true,step=9,want=null}={}){
 const H=H_(zone),up=[0,1,0],lights=[],cs=state(cell.key),keep=k=>!want||want[k]
 const ch={key:cell.key,x:cell.x,z:cell.z,top:0}
 for(const k of['walls','extra','ground','signs'])ch[k]=keep(k)?new Mesh:NOWHERE
 if(detail)for(const e of cell.doors||[])portal(ch,e,e.board==null?null:SIGN.H(e.board),lights,L)
 for(const n of cell.b){building(ch,zone.buildings[n],cs,lights,detail);yield}
 // ---- ground, laid on the hills
 if(keep('ground')){
  for(let q=0;q<cell.g.length;q+=2){const k=cell.g[q];yield* lay(zone.ground[k][cell.g[q+1]],ch.ground,GY[k],GROUND[k],H,step);yield}
  for(let q=0;q<cell.kerb.length;q+=2){
   const r=zone.kerbs[cell.kerb[q]],i=cell.kerb[q+1],[x0,z0]=r[i],[x1,z1]=r[i+1],ax=x0/100,az=z0/100,bx=x1/100,bz=z1/100,l=Math.hypot(bx-ax,bz-az);if(l<.02)continue
   const n=[-(bz-az)/l,0,(bx-ax)/l],F=fold(H,step,ax,az,bx,bz)
   for(let e=0;e+1<F.length;e++){const [px,pz]=F[e],[qx,qz]=F[e+1],ha=H(px,pz),hb=H(qx,qz),u=l*e/(F.length-1),t=l*(e+1)/(F.length-1);ch.ground.quad([px,ha-.06,pz],[qx,hb-.06,qz],[qx,hb+.136,qz],[px,ha+.136,pz],n,[[u,-.06],[t,-.06],[t,.14],[u,.14]],[.8,.8,.8],GROUND.kerb)}
   if(q%256===254)yield
  }
  yield
  for(const n of cell.paint){
   const [x,z,a,l,w]=zone.paint[n],X=x/100,Z=z/100,s=Math.sin(a/1000),c=Math.cos(a/1000),h=l/200,k=w/200,q=(u,v)=>{const px=X+s*u+c*v,pz=Z-c*u+s*v;return [px,H(px,pz)+.03,pz]}
   const N=h>1.3&&Math.abs(H(X,Z)-(q(-h,0)[1]+q(h,0)[1])/2+.03)>.008?Math.ceil(h/1.1):1   // a long bar follows the hill too
   for(let i=0;i<N;i++){const u=-h+2*h*i/N,t=u+2*h/N,z0=Z+(u+h),z1=Z+(t+h);ch.ground.quad(q(u,-k),q(u,k),q(t,k),q(t,-k),up,[[X,z0],[X+w/100,z0],[X+w/100,z1],[X,z1]],[1,1,1],GROUND.paint)}
  }
  for(const n of cell.tact){const [x,z,a,l,w]=zone.tact[n],s=Math.sin(a),c=Math.cos(a),h=l/2,k=w/2,q=(u,v)=>{const px=x+s*u+c*v,pz=z-c*u+s*v;return [px,H(px,pz)+.165,pz]};ch.ground.quad(q(-h,-k),q(-h,k),q(h,k),q(h,-k),up,[[x,z],[x+w,z],[x+w,z+l],[x,z+l]],[1,.74,.08],GROUND.paint)}
  yield
 }
 // ---- everything raised (decks.py): one surface per deck, barriers along its outer edge only, stairs, tracks, and their columns
 if(keep('ground'))raisedGround(zone,cell,ch.ground)
 if(keep('walls')){
  raised(zone,cell,ch.walls,H,detail);yield
  for(const n of cell.pill){
   const [x,z,top,wd,a,k]=zone.pill[n],w=ch.walls,y0=H(x,z)-1,s=Math.sin(a),c=Math.cos(a),thin=k==='foot'||k==='col',hx=thin?.35:wd/2,hz=thin?.35:.9
   const box=(hu,hv,ya,yb,col)=>{const P=(u,v,y)=>[x+c*u+s*v,y,z+s*u-c*v],U=hu=>[[0,0],[hu*2/W,0],[hu*2/W,(yb-ya)/3],[0,(yb-ya)/3]]
    w.quad(P(hu,hv,ya),P(-hu,hv,ya),P(-hu,hv,yb),P(hu,hv,yb),[s,0,-c],U(hu),col,L.pier);w.quad(P(-hu,-hv,ya),P(hu,-hv,ya),P(hu,-hv,yb),P(-hu,-hv,yb),[-s,0,c],U(hu),col,L.pier)
    w.quad(P(hu,-hv,ya),P(hu,hv,ya),P(hu,hv,yb),P(hu,-hv,yb),[c,0,s],U(hv),col,L.pier);w.quad(P(-hu,hv,ya),P(-hu,-hv,ya),P(-hu,-hv,yb),P(-hu,hv,yb),[-c,0,-s],U(hv),col,L.pier)}
   box(hx,hz,y0,top,[1,1,1]);if(!thin&&k!=='bent')box(hx*2.6,hz*1.1,top-.2,top+1.4,[.96,.96,.96])
  }
  // Cross beams of the expressway: a hammerhead on one column, or a frame over the carriageway on two.  Middle, underside of the deck, bearing across, from, to, columns.
  for(const n of cell.bents){
   const [x,z,top,a,s0,s1,off,wd]=zone.bents[n],w=ch.walls,s=Math.sin(a),c=Math.cos(a),h=1.05,P=(u,v,y)=>[x+c*u+s*v,y,z+s*u-c*v],o=off[0]
   const q=off.length>1?[[s0,1.9],[s1,1.9]]:[[s0,.9],[o-wd/2,2.5],[o+wd/2,2.5],[s1,.9]],U=(m,l)=>[[0,0],[m/W,0],[m/W,l/3],[0,l/3]]
   for(let i=0;i+1<q.length;i++){const [u,d]=q[i],[t,e]=q[i+1],l=t-u,g=Math.hypot(l,e-d);if(l<.05)continue
    w.quad(P(t,h,top-e),P(u,h,top-d),P(u,h,top),P(t,h,top),[s,0,-c],[[0,0],[l/W,0],[l/W,d/3],[0,e/3]],[1,1,1],L.pier);w.quad(P(u,-h,top-d),P(t,-h,top-e),P(t,-h,top),P(u,-h,top),[-s,0,c],[[0,0],[l/W,0],[l/W,e/3],[0,d/3]],[1,1,1],L.pier)
    w.quad(P(t,-h,top-e),P(u,-h,top-d),P(u,h,top-d),P(t,h,top-e),[c*(d-e)/g*-1,-l/g,s*(d-e)/g*-1],U(l,2*h),[.72,.72,.74],L.pier)}
   w.quad(P(s0,-h,top),P(s1,-h,top),P(s1,h,top),P(s0,h,top),[0,1,0],U(s1-s0,2*h),[.9,.9,.9],L.pier)
   for(const [u,d,k]of[[s0,q[0][1],-1],[s1,q[q.length-1][1],1]])w.quad(P(u,-h*k,top-d),P(u,h*k,top-d),P(u,h*k,top),P(u,-h*k,top),[c*k,0,s*k],U(2*h,d),[1,1,1],L.pier)
  }
  // Plain boxes from the bake (road closures, tunnel mouths, shutters, bollards): centre, base height, bearing, size across / up / along, layer, tone.
  for(const n of cell.boxes){
   const [x,z,y,a,sx,sy,sz,layer,r,g,bl]=zone.boxes[n],w=ch.walls,s=Math.sin(a),c=Math.cos(a),hu=sx/2,hv=sz/2,y1=y+sy,col=[r,g,bl],P=(u,v,yy)=>[x+c*u+s*v,yy,z+s*u-c*v],U=(m,h)=>[[0,0],[m/W,0],[m/W,h/3],[0,h/3]]
   w.quad(P(hu,hv,y),P(-hu,hv,y),P(-hu,hv,y1),P(hu,hv,y1),[s,0,-c],U(sx,sy),col,layer);w.quad(P(-hu,-hv,y),P(hu,-hv,y),P(hu,-hv,y1),P(-hu,-hv,y1),[-s,0,c],U(sx,sy),col,layer)
   w.quad(P(hu,-hv,y),P(hu,hv,y),P(hu,hv,y1),P(hu,-hv,y1),[c,0,s],U(sz,sy),col,layer);w.quad(P(-hu,hv,y),P(-hu,-hv,y),P(-hu,-hv,y1),P(-hu,hv,y1),[-c,0,-s],U(sz,sy),col,layer)
   w.quad(P(-hu,-hv,y1),P(hu,-hv,y1),P(hu,hv,y1),P(-hu,hv,y1),[0,1,0],U(sx,sz),col,layer)
  }
 }
 yield
 const o={key:ch.key,x:ch.x,z:ch.z,top:ch.top,lights}
 for(const k of['walls','extra','ground','signs'])if(ch[k]!==NOWHERE&&ch[k].i.length){o[k]=yield* ch[k].packing();yield}
 return o
}
const finish=g=>{let r;do r=g.next();while(!r.done);return r.value}
// Everything at once, as before (tools, tests): the ring, then every chunk.
export function buildZone(zone,{size=250,detail=true,step=9}={}){
 const {cells}=zoneIndex(zone,{size}),chunks=[],lights=[]
 for(const c of cells.values()){const o=finish(buildChunk(zone,c,{detail,step}));lights.push(...o.lights);delete o.lights;if(PARTS.some(k=>o[k]))chunks.push(o)}
 chunks.push(buildRing(zone,{detail,step}))
 return {chunks,lights}
}
// Tops that carry a ground surface: ballast under the tracks, paving on the footbridges, the park on a roof.
function raisedGround(zone,cell,g){
 const T=(q,l,f)=>{const k=g.p.length/3;for(const [x,y,z]of q)g.v(x,y,z,0,1,0,x,z,f,l);g.i.push(k,k+1,k+2)}
 for(let q=0;q<cell.deck.length;q+=3){if(cell.deck[q+1])continue;const d=zone.decks[cell.deck[q]],i=cell.deck[q+2];if(d.k==='road')continue
  T([0,1,2].map(j=>{const a=d.i[i+j]*3;return [d.v[a]/100,d.v[a+2]/100,d.v[a+1]/100]}),d.k==='foot'?GROUND.pave:GROUND.gravel,d.k==='foot'?[.95,.95,.97]:[.46,.49,.58])}
 for(let q=0;q<cell.roofs.length;q+=2){const r=zone.roofs[cell.roofs[q]],i=cell.roofs[q+1];T([0,1,2].map(j=>{const a=r.i[i+j]*2;return [r.v[a]/100,r.y/100,r.v[a+1]/100]}),GROUND[r.k],[1,1,1])}
}
function raised(zone,cell,w,H,detail){
 const up=[0,1,0],flip=q=>[q[1],q[0],q[3],q[2]],U=(l,h,s=3)=>[[0,0],[l/W,0],[l/W,h/s],[0,h/s]]
 // a wall between two points, looking away from the deck: heights at a and at b
 const face=(a,b,a0,a1,b0,b1,n,col,layer,back)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),N=back?[-n[0],0,-n[2]]:n,q=[[a[0],a0,a[1]],[b[0],b0,b[1]],[b[0],b1,b[1]],[a[0],a1,a[1]]],u=layer===L.pier?U(l,Math.max(a1-a0,b1-b0)):[[0,0],[l/W,0],[l/W,1],[0,1]];w.quad(...(back?q:flip(q)),N,u,col,layer)}
 for(let q=0;q<cell.deck.length;q+=3){
  const d=zone.decks[cell.deck[q]],k=cell.deck[q+1],i=cell.deck[q+2],gd=d.gd/100,par=d.par/100,skin=d.k==='rail'?L.pier:L.barrier
  if(k===0){const V=[0,1,2].map(j=>{const a=d.i[i+j]*3;return [d.v[a]/100,d.v[a+2]/100,d.v[a+1]/100]}),b=w.p?.length/3
   if(d.k==='road'){for(const v of V)w.v(v[0],v[1],v[2],0,1,0,v[0]/W,v[2]/3,[.42,.42,.44],L.roofslab);w.i.push(b,b+1,b+2)}
   const c=w.p.length/3;for(const v of V)w.v(v[0],v[1]-gd,v[2],0,-1,0,v[0]/W,v[2]/3,[.5,.5,.52],L.pier);w.i.push(c,c+2,c+1)}
  else if(k===1){const e=d.e,a=[e[i]/100,e[i+1]/100],b=[e[i+3]/100,e[i+4]/100],ya=e[i+2]/100,yb=e[i+5]/100,f=e[i+6],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.03)continue
   const n=[(b[1]-a[1])/l,0,-(b[0]-a[0])/l]
   if(f===3){face(a,b,H(...a)-1,ya-.02,H(...b)-1,yb-.02,n,[.92,.92,.9],L.pier);continue}
   if(f===2)face(a,b,H(...a)-1,ya,H(...b)-1,yb,n,[.95,.95,.92],L.pier)
   else face(a,b,ya-gd,ya,yb-gd,yb,n,d.k==='foot'?[.95,.95,.97]:[1,1,1],L.girder)
   if(f){face(a,b,ya,ya+par,yb,yb+par,n,[1,1,1],skin);face(a,b,ya,ya+par,yb,yb+par,n,[.9,.9,.9],skin,true)}}
  else{const l=d.m[Math.floor(i/1e5)],a=l[i%1e5],b=l[i%1e5+1],p=[a[0]/100,a[1]/100],r=[b[0]/100,b[1]/100],s=Math.hypot(r[0]-p[0],r[1]-p[1])||1,n=[(r[1]-p[1])/s,0,-(r[0]-p[0])/s];face(p,r,a[2]/100,a[2]/100+.9,b[2]/100,b[2]/100+.9,n,[.9,.9,.9],L.pier);face(p,r,a[2]/100,a[2]/100+.9,b[2]/100,b[2]/100+.9,n,[.9,.9,.9],L.pier,true)}
 }
 for(const n of cell.stair){const [wd,c]=zone.stairs[n],h=wd/200
  for(let i=0;i+1<c.length;i++){
   const a=[c[i][0]/100,c[i][1]/100],b=[c[i+1][0]/100,c[i+1][1]/100],ya=c[i][2]/100,yb=c[i+1][2]/100,l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.03)continue
   const nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l,P=(f,o,y)=>[a[0]+(b[0]-a[0])*f+nx*o,y,a[1]+(b[1]-a[1])*f+nz*o],dy=yb-ya,m=detail?Math.max(1,Math.round(Math.abs(dy)/.17)):1,tr=[.8,.8,.8]
   if(Math.abs(dy)<.1||!detail)w.quad(P(0,-h,ya),P(0,h,ya),P(1,h,yb),P(1,-h,yb),up,U(wd/100,l),tr,L.pier)
   else for(let s=0;s<m;s++){const f=s/m,g=(s+1)/m,y=ya+dy*(dy>0?g:f),y0=ya+dy*(dy>0?f:g),e=dy>0?f:g,k=dy>0?-1:1
    w.quad(P(f,-h,y),P(f,h,y),P(g,h,y),P(g,-h,y),up,U(wd/100,l/m),tr,L.pier)
    w.quad(P(e,-h*k,y0),P(e,h*k,y0),P(e,h*k,y),P(e,-h*k,y),[(b[0]-a[0])/l*k,0,(b[1]-a[1])/l*k],U(wd/100,y-y0),[.55,.55,.56],L.pier)}
   w.quad(P(0,h,ya-.42),P(0,-h,ya-.42),P(1,-h,yb-.42),P(1,h,yb-.42),[0,-1,0],U(wd/100,l),[.5,.5,.52],L.pier)
   for(const s of[1,-1]){const p=P(0,h*s,0),q=P(1,h*s,0),A=[p[0],p[2]],B=[q[0],q[2]],N=[nx*s,0,nz*s],[u,v,yu,yv]=s>0?[A,B,ya,yb]:[B,A,yb,ya]
    face(u,v,yu-.42,yu+.12,yv-.42,yv+.12,N,[.95,.95,.97],L.girder);face(u,v,yu+.12,yu+1.1,yv+.12,yv+1.1,N,[1,1,1],L.barrier);face(u,v,yu+.12,yu+1.1,yv+.12,yv+1.1,N,[.9,.9,.9],L.barrier,true)}
  }}
 // rails, and sleepers where there is power for them
 for(let q=0;q<cell.track.length;q+=2){const c=zone.tracks[cell.track[q]],i=cell.track[q+1],a=c[i],b=c[i+1],ax=a[0]/100,az=a[1]/100,ya=a[2]/100,bx=b[0]/100,bz=b[1]/100,yb=b[2]/100,l=Math.hypot(bx-ax,bz-az);if(l<.05)continue
  const nx=(bz-az)/l,nz=-(bx-ax)/l,P=(f,o,h)=>[ax+(bx-ax)*f+nx*o,ya+(yb-ya)*f+h,az+(bz-az)*f+nz*o],iron=[.46,.42,.4]
  for(const o of[-.57,.57]){w.quad(P(0,o-.05,.2),P(0,o+.05,.2),P(1,o+.05,.2),P(1,o-.05,.2),up,U(.1,l),[.8,.8,.82],L.pier)
   if(detail)for(const s of[1,-1]){const Q=[P(0,o+.05*s,.03),P(1,o+.05*s,.03),P(1,o+.05*s,.2),P(0,o+.05*s,.2)];w.quad(...(s>0?flip(Q):Q),[nx*s,0,nz*s],U(l,.17),iron,L.pier)}}
  if(detail)for(let s=.35;s<l;s+=.8)w.quad(P((s-.12)/l,-1,.06),P((s-.12)/l,1,.06),P((s+.12)/l,1,.06),P((s+.12)/l,-1,.06),up,U(2,.24),[.74,.72,.68],L.pier)}
}
function building(ch,b,cs,lights,detail){
 const seq=cs.seq
 const r=rand(b.seed+1),w=ch.walls,x=detail?ch.extra:null,h=b.h/100,mn=b.mn/100,st=b.st,yb=(b.y||0)/100-.5,yg=(b.yt??b.y??0)/100,top=yg+h
 ch.top=Math.max(ch.top,top)
 const pick=(...p)=>{let q=r();for(let i=0;i<p.length;i+=2)if((q-=p[i+1])<0)return p[i];return p[p.length-2]}
 let shop,upper
 if(st==='tower'){shop=pick(L.boutique,.3,L.cafe,.2,L.curtain,.5);upper=pick(L.curtain,.6,L.curtainB,.4)}
 else if(st==='retail'){shop=pick(L.boutique,.36,L.bright,.18,L.konbini,.16,L.cafe,.12,L.izakaya,.1,L.noodle,.08);upper=pick(L.panel,.6,L.tileWhite,.1,L.office,.3)}
 else if(st==='office'){shop=pick(L.service,.35,L.boutique,.17,L.bright,.18,L.konbini,.15,L.cafe,.15);upper=pick(L.office,.45,L.concrete,.2,L.curtain,.2,L.tileWhite,.15)}
 else if(st==='apart'){shop=pick(L.service,.6,L.izakaya,.1,L.noodle,.1,L.bright,.1,L.konbini,.1);upper=L.apartment}
 else if(st==='low'){shop=pick(L.izakaya,.2,L.noodle,.2,L.service,.35,L.cafe,.12,L.konbini,.13);upper=pick(L.tileWhite,.4,L.tileBrown,.3,L.blank,.3)}
 else{shop=pick(L.service,.12,L.izakaya,.18,L.noodle,.16,L.konbini,.12,L.bright,.12,L.cafe,.12,L.boutique,.18);upper=pick(L.tileWhite,.34,L.tileBrown,.22,L.concrete,.2,L.panel,.06,L.office,.18)}
 let tint=TINT[Math.floor(r()*TINT.length)];const j=.9+r()*.16;tint=tint.map(v=>v*j);if(upper===L.curtain||upper===L.curtainB)tint=[.92+r()*.16,.95+r()*.1,1]
 if(b.lm){shop=L.boutique;upper=L.curtain;tint=[1.02,1.08,1.16]}
 else if(!b.far){if(isShop(shop)&&shop===cs.lastShop)shop=SHOPS[(SHOPS.indexOf(shop)+1)%6];cs.lastShop=shop}   // no two neighbours with the same shop
 let lastH=-1;const anyH=()=>{let i;do{i=Math.floor(r()*16)}while(i===lastH);return lastH=i},hs=s=>{const t=HS[s]?s:2;return SIGN.H(HS[t][seq('h'+t,HS[t].length)])}
 const g=b.lm?Math.min(h,7.6):Math.min(h,3.9),rows=[]
 if(st==='roof'){}
 else if(st==='kiosk')rows.push([L.service,yb,top,1])
 else if(mn>.5)rows.push([upper,yg+mn,top,Math.max(1,Math.round((h-mn)/FH[upper]))])
 else{rows.push([shop,yb,yg+g,b.lm?2:1]);if(h>g+1.6)rows.push([upper,yg+g,top,Math.max(1,Math.round((h-g)/FH[upper]))])}
 const floors=rows.length>1?rows[1][3]:0,commercial=st==='pencil'||st==='retail'||st==='low'||st==='office'&&r()<.6||st==='tower'&&r()<.4,centre=Math.hypot(b.x,b.z)
 if(st==='kiosk'&&centre<70)return
 let lmRing=null
 for(const ring of b.rings){
  let c=ring.c.map(([a,d])=>[a/100,d/100]),E=ring.e
  // The landmark turns its corner at the crossing in a curve, as the real glass front does.
  if(b.lm&&ring===b.rings[0]&&c.length>2){
   let v=0;c.forEach((q,i)=>{if(Math.hypot(q[0],q[1])<Math.hypot(c[v][0],c[v][1]))v=i})
   const n0=c.length,P=c[(v+n0-1)%n0],V=c[v],Q=c[(v+1)%n0],lp=Math.hypot(P[0]-V[0],P[1]-V[1]),lq=Math.hypot(Q[0]-V[0],Q[1]-V[1]),R=Math.min(9,lp*.4,lq*.4)
   const T1=[V[0]+(P[0]-V[0])/lp*R,V[1]+(P[1]-V[1])/lp*R],T2=[V[0]+(Q[0]-V[0])/lq*R,V[1]+(Q[1]-V[1])/lq*R],arc=[]
   for(let q=0;q<=6;q++){const t=q/6,u=1-t;arc.push([u*u*T1[0]+2*u*t*V[0]+t*t*T2[0],u*u*T1[1]+2*u*t*V[1]+t*t*T2[1]])}
   c=[...c.slice(0,v),...arc,...c.slice(v+1)];E=[...E.slice(0,v),...Array(6).fill(E[v]),...E.slice(v)];lmRing={c,mid:v+3}
  }
  const N=c.length
  for(let i=0;i<E.length;i++){
   const [k,nh]=E[i],A=c[i],B=c[(i+1)%N],l=Math.hypot(B[0]-A[0],B[1]-A[1]);if(l<.05)continue
   const nx=(B[1]-A[1])/l,nz=-(B[0]-A[0])/l,n=[nx,0,nz]
   const wall=(y,t,u0,u1,v0,v1,col,layer)=>w.quad([B[0],y,B[1]],[A[0],y,A[1]],[A[0],t,A[1]],[B[0],t,B[1]],n,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],col,layer)
   if(st==='roof')continue
   const base=rows[0][1]
   if(k===2){const from=yg+nh/100;if(from<top-.3)wall(Math.max(base,from),top,0,l/W,0,(top-from)/3.3,tint,L.blank);continue}
   const nb=Math.max(1,Math.round(l/BAY)),u0=Math.floor(r()*4)/4
   if(b.lm&&l<4){for(const [layer,a,t,times] of rows)wall(a,t,0,l/BAY/4,0,times,isFloor(layer)?[.8,.8,.8]:tint,layer);continue}
   if(l<1.7||k===1&&l<2.6){wall(base,top,0,l/W,0,(top-base)/3.3,tint,L.blank);continue}
   const seg=(f0,f1,y,t,ua,ub,v0,v1,col,layer)=>{const p=[A[0]+(B[0]-A[0])*f1,A[1]+(B[1]-A[1])*f1],q=[A[0]+(B[0]-A[0])*f0,A[1]+(B[1]-A[1])*f0];w.quad([p[0],y,p[1]],[q[0],y,q[1]],[q[0],t,q[1]],[p[0],t,p[1]],n,[[ua,v0],[ub,v0],[ub,v1],[ua,v1]],col,layer)}
   let segs=null
   if(k===0&&!b.far&&!b.lm&&mn<.5&&l>13&&rows.length>1&&(st==='pencil'||st==='office'||st==='retail')){segs=[];let f=0,was=-1;const other=q=>was=isShop(q)&&q===was?SHOPS[(SHOPS.indexOf(q)+1)%6]:q;while(f<1-1e-6){let wd=BAY*(2+Math.floor(r()*3));if(l*(1-f)-wd<BAY*2)wd=l*(1-f);const f1=Math.min(1,f+wd/l),ul=pick(L.tileWhite,.25,L.tileBrown,.2,L.concrete,.18,L.office,.17,L.panel,.08,L.curtain,.12),sh=other(pick(L.service,.12,L.izakaya,.18,L.noodle,.16,L.konbini,.12,L.bright,.12,L.cafe,.12,L.boutique,.18)),jj=.82+r()*.24,tn=ul===L.curtain?[.95,.98,1]:TINT[Math.floor(r()*TINT.length)].map(v=>v*jj),nbs=Math.max(1,Math.round(wd/BAY)),uu=Math.floor(r()*4)/4
     const us=start(sh,nbs,uu);seg(f,f1,rows[0][1],rows[0][2],us,us+nbs/4,0,1,[.8,.8,.8],sh);segs.push([f,f1,sh]);seg(f,f1,rows[1][1],rows[1][2],uu,uu+nbs/4,0,Math.max(1,Math.round((top-rows[1][1])/FH[ul])),tn,ul);f=f1}}
   else for(const [layer,a,t,times] of rows){const court=k===1&&isFloor(layer),lay=court?nb>1?L.backwall:L.blank:layer,ub=start(lay,nb,u0);wall(a,t,ub,ub+nb/4,0,court&&lay===L.blank?(t-a)/3.3:times,isFloor(layer)&&!court?[.8,.8,.8]:tint,lay)}
   if(k!==0||b.far||mn>.5||st==='kiosk'||!x)continue
   // ---- signs: all on the street side
   const S=ch.signs,Pt=(f,o)=>[A[0]+(B[0]-A[0])*f+nx*o,A[1]+(B[1]-A[1])*f+nz*o]
   const face=(p,q,y0,y1,s,gain)=>{S.quad([p[0],y0,p[1]],[q[0],y0,q[1]],[q[0],y1,q[1]],[p[0],y1,p[1]],n,[[s.uv[0],s.uv[1]],[s.uv[2],s.uv[1]],[s.uv[2],s.uv[3]],[s.uv[0],s.uv[3]]],[gain,gain,gain],s.screen||0);lights.push([(p[0]+q[0])/2+nx*1.5,(p[1]+q[1])/2+nz*1.5,...s.col,gain*Math.min(3,Math.hypot(q[0]-p[0],q[1]-p[1])*(y1-y0)*.25+.6)])}
   const flat=(f,wd,y0,y1,s,gain=.8,o=.14)=>{const d=wd/2/l;face(Pt(f+d,o),Pt(f-d,o),y0,y1,s,gain)}
   // Distinct corner treatments. Skip the generic tenant layout on these faces.
   const corner=({60739635:{1:2,2:3,3:4},116806281:{5:5,6:6,7:7},136690966:{0:8,6:9}})[b.id]?.[i]
   if(corner){
    const cyan=corner%2===0,ink=cyan?[.03,.78,1]:[1,.035,.26]
    const strip=(lo,hi,y,t)=>{
     const p=Pt(hi,.27),q=Pt(lo,.27)
     S.quad([p[0],y,p[1]],[q[0],y,q[1]],[q[0],t,q[1]],[p[0],t,p[1]],n,[[0,0],[1,0],[1,1],[0,1]],ink,20)
    }
    const width=Math.min(l*.94,25),base=yg+6.6,cap=base+width*.5
    flat(.5,width,base,cap,{...SIGN.B(0),screen:corner},.95,.21)
    for(const y of [base-.2,cap+.08,yg+3.95,top-.4])strip(.01,.99,y,y+.12)
    strip(.012,.012+.14/l,yg+4,top-.3)
    const blades=Math.min(3,Math.floor((top-cap-.8)/5.8))
    for(let j=0;j<blades;j++){
     const y=cap+.5+j*5.8
     flat(.13,1.4,y,y+5.6,SIGN.V((corner*3+j)%16),.94,.25)
     flat(.63,Math.min(7,l*.55),y,y+Math.min(7,l*.55)/5.33,SIGN.H((corner+j*5)%16),.89,.25)
    }
    if(i!==6||b.id!==116806281)for(let j=0;j<Math.floor(l/5);j++)flat((j+.5)/Math.floor(l/5),4,yg+3.02,yg+3.77,SIGN.H((corner+j*3)%16),.78,.16)
    lights.push([...Pt(.5,2),...ink,3])
    continue
   }
   if(isShop(shop))lights.push([...Pt(.5,2.2),...(shop===L.izakaya||shop===L.noodle||shop===L.cafe?[1,.7,.38]:[1,.95,.86]),Math.min(3,l*.22)])
   if(b.lm){if(l>8)flat(.5,l*.9,top-2.2,top-.5,SIGN.H(10),1.1,.2);continue}
   if(!commercial)continue
   if(segs){for(const [f0,f1,sh] of segs)if((f1-f0)*l>3.2&&r()<.85)flat((f0+f1)/2,Math.min(2.8,(f1-f0)*l*.8),yg+2.86,yg+3.56,hs(sh))}
   else if(l>3.4)for(let q=0,nq=shop===L.service?1:Math.min(3,Math.floor(l/4.2));q<nq;q++)if(r()<.75)flat((q+.5)/nq,2.8,yg+2.86,yg+3.56,hs(shop))
   if(floors>=1&&l>3)for(const f of l>11?[.06,.94]:[r()<.5?.07:.93])if(r()<(centre<260?.8:.5)){
    const nS=1+Math.floor(r()*Math.min(5,floors));for(let q=0;q<nS;q++){const s=SIGN.V(seq('V',16)),y0=yg+g+.3+q*3.8,p=Pt(f,.18),o=Pt(f,1.12);if(y0+3.6>top+.5)break;face(p,o,y0,y0+3.6,s,.85);face(o,p,y0,y0+3.6,s,.85)}}
   if(floors>=3&&l>6&&centre<260&&r()<.55){const wd=1.5,y0=yg+g+.8+r()*2;if(y0+6<top)flat(.2+r()*.6,wd,y0,y0+6,SIGN.V(seq('V',16)),.9)}
   if(floors>=2&&l>5&&r()<.4){const s=SIGN.S(seq('S',16)),y0=yg+g+1+Math.floor(r()*Math.min(3,floors-1))*FH[upper];flat(.25+r()*.5,1.7,y0,y0+1.7,s)}
   const hot=centre<130,stack=hot&&h>20&&l>9
   // Tenant boards, one per floor and as wide as a window bay or two: the stacked ads of the blocks round the crossing.
   if(centre<210&&floors>=3&&l>7){const nT=Math.min(floors-1,hot?8:5),wd=Math.min(6.4,l*.44),ht=wd/5.33;for(const fx of stack?(l>20?[1-wd/2/l-.03]:[]):l>15?[wd/2/l+.03,1-wd/2/l-.03]:[r()<.5?wd/2/l+.04:1-wd/2/l-.04])for(let q=0;q<nT;q++){const y0=yg+g+.3+q*FH[upper];if(y0+ht<top-.4&&(hot||r()<.7))flat(fx,wd,y0,y0+ht,SIGN.H(anyH()),.95)}}
   // The big blocks facing the crossing: a tall red panel, one large advert, a pair of boards on the roof.
   if(stack){const ad=seq("ad",3),f0=.2,f1=l>20?1-6.4/l-.08:.97,wd=Math.min((f1-f0)*l,18),y0=yg+Math.max(7.5,h*.3)
    if(y0+wd/2<top)flat((f0+f1)/2,wd,y0,y0+wd/2,{...SIGN.B(0),screen:1+(b.seed+i*7)%12},.94,.2)
    const ph=Math.min(12,top-yg-g-2);if(ph>6)flat(.09,ph/4,yg+g+.8,yg+g+.8+ph,SIGN.V([3,6,0][ad]),1,.22)
    const rw=Math.min(l*.4,9);[[3,6],[11,7],[0,4]][ad].forEach((bi,j)=>flat(.5+(j-.5)*(rw+.6)/l,rw,top+.15,top+.15+rw/2,SIGN.B(bi),1,-.35))
    continue}
   if(h>17&&l>9&&r()<(hot?.85:centre<300?.16:.05)){const wd=Math.min(l*.8,hot?17:11),y0=yg+Math.max(7.5,h*.32);if(y0+wd/2<top)flat(.5,wd,y0,y0+wd/2,{...SIGN.B(0),screen:1+(b.seed+i*7)%12},.94,.2)}
   if(h>11&&l>7&&r()<(hot?.7:centre<350?.2:.07)){const wd=Math.min(l*.8,11),s=SIGN.B(seq('B',8));flat(.5,wd,top+.9,top+.9+wd/2,s,1,-.35)
    const p=Pt(.5-wd/2/l,-.35),q=Pt(.5+wd/2/l,-.35);for(const e of[p,q,Pt(.5,-.35)])w.quad([e[0]-nz*.08,top,e[1]+nx*.08],[e[0]+nz*.08,top,e[1]-nx*.08],[e[0]+nz*.08,top+.9,e[1]-nx*.08],[e[0]-nz*.08,top+.9,e[1]+nx*.08],n,[[0,0],[.01,0],[.01,.2],[0,.2]],[.3,.3,.32],L.pier)}
  }
 }
 // ---- the landmark's one big picture, carried round the curve: every piece of wall shows its own slice of it
 if(lmRing&&x){
  const c=lmRing.c,N=c.length,S=ch.signs,sg=SIGN.B(9),len=i=>Math.hypot(c[(i+1)%N][0]-c[i][0],c[(i+1)%N][1]-c[i][1])
  let per=0;for(let i=0;i<N;i++)per+=len(i)
  const wide=Math.min(per*.42,46),y0=yg+g+3.5,y1=Math.min(top-3.2,y0+wide*.42)
  // start half the width before the middle of the curve
  let i=lmRing.mid,back=wide/2;while(back>0){i=(i+N-1)%N;back-=len(i)}
  let skip=-back,u=0
  for(let n=0;n<N&&u<wide-.01;n++,i=(i+1)%N){
   const A=c[i],B=c[(i+1)%N],l=len(i);if(l<.05)continue
   const nx=(B[1]-A[1])/l,nz=-(B[0]-A[0])/l,f0=n?0:skip/l,f1=Math.min(1,f0+(wide-u)/l),o=.3
   const P=f=>[A[0]+(B[0]-A[0])*f+nx*o,A[1]+(B[1]-A[1])*f+nz*o],p=P(f1),q=P(f0),ua=1-(u+(f1-f0)*l)/wide,ub=1-u/wide
   const U=t=>sg.uv[0]+(sg.uv[2]-sg.uv[0])*t
   S.quad([p[0],y0,p[1]],[q[0],y0,q[1]],[q[0],y1,q[1]],[p[0],y1,p[1]],[nx,0,nz],[[U(ua),sg.uv[1]],[U(ub),sg.uv[1]],[U(ub),sg.uv[3]],[U(ua),sg.uv[3]]],[1,1,1],1)
   lights.push([(p[0]+q[0])/2+nx*1.5,(p[1]+q[1])/2+nz*1.5,...sg.col,Math.min(3,(f1-f0)*l*(y1-y0)*.05+.6)])
   u+=(f1-f0)*l
  }
 }
 // ---- flat roofs with their machines
 if(b.cap){
  const {v,i:ix}=b.cap,k=w.p.length/3,col=[.78,.78,.8]
  for(let q=0;q<v.length;q+=2)w.v(v[q]/100,st==='roof'?top:top-.02,v[q+1]/100,0,1,0,v[q]/100/W,v[q+1]/300,col,L.roofslab);for(const q of ix)w.i.push(k+q)
  const out=b.rings[0].c,span=Math.sqrt(Math.abs(out.reduce((s,p,i)=>{const q=out[(i+1)%out.length];return s+p[0]*q[1]-q[0]*p[1]},0))/2)/100
  if(x&&span>8&&st!=='roof'&&st!=='kiosk'){const n2=span>22?3:span>12?2:1;for(let e=0;e<n2;e++){const hu=1.2+r()*Math.min(3,span*.12),hv=1+r()*Math.min(2.5,span*.1),y1=top+1.8+r()*1.6,X=b.x+(r()-.5)*span*.3,Z=b.z+(r()-.5)*span*.3,P=(a,c,y)=>[X+a*hu,y,Z+c*hv],U=[[0,0],[hu*2/W,0],[hu*2/W,1],[0,1]],c0=[.95,.95,.95],Lm=r()<.6?L.mech:L.blank
   x.quad(P(-1,1,top),P(1,1,top),P(1,1,y1),P(-1,1,y1),[0,0,1],U,c0,Lm);x.quad(P(1,-1,top),P(-1,-1,top),P(-1,-1,y1),P(1,-1,y1),[0,0,-1],U,c0,Lm);x.quad(P(1,1,top),P(1,-1,top),P(1,-1,y1),P(1,1,y1),[1,0,0],U,c0,Lm);x.quad(P(-1,-1,top),P(-1,1,top),P(-1,1,y1),P(-1,-1,y1),[-1,0,0],U,c0,Lm);x.quad(P(-1,1,y1),P(1,1,y1),P(1,-1,y1),P(-1,-1,y1),[0,1,0],U,[.7,.7,.72],L.roofslab)}}
 }
}
