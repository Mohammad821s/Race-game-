export {terrain} from './entrances.js'
import {terrain,entrances} from './entrances.js'
import {L,HIGH,building} from './building.js'
import {SG} from './signs.js'
export {L} from './building.js'
// Tokyo zone: turns the compact zone source into merged meshes, one set per chunk. Plain arrays only (page, worker or Node).
// The layers of the ground pictures (land.js).  pave: the stone comes from the paving map.
export const GROUND={asphalt:0,sett:3,pave:4,kerb:10,gravel:11,grass:12,flower:12,paint:14,lids:15,marks:16,tactile:17}
const W=10.8,BAY=2.7
// The sign picker and the shop alternation run per chunk, started from the chunk's own number, so a chunk comes out the same whatever order chunks are built in.
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0}
const state=key=>{const h=hash(key),turn={};return {lastShop:'',turn,seq:(k,n)=>{turn[k]=((turn[k]??((hash(k)^h)>>>0)%n-1)+1)%n;return (turn[k]*7+3)%n}}}
// Heights arrive as millimetre steps from one grid point to the next (enc 'mm-delta'); undone once, into centimetres.
class Mesh{
 constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[];this.s=0}   // s: the number of the house, in the fourth place of the normal
 v(x,y,z,nx,ny,nz,u,v,c,layer){this.p.push(x,y,z);this.n.push(nx*127,ny*127,nz*127,this.s);this.u.push(u,v);this.c.push(c[0]*200,c[1]*200,c[2]*200,layer)}
 quad(a,b,c,d,n,uv,col,layer){const k=this.p.length/3;[a,b,c,d].forEach((q,i)=>this.v(q[0],q[1],q[2],n[0],n[1],n[2],uv[i][0],uv[i][1],col,layer));this.i.push(k,k+1,k+2,k,k+2,k+3)}
 pack(){return finish(this.packing())}
 // The same in steps, one array at a time.
 *packing(){const n=this.p.length/3,o={},cp=(A,src,f)=>{const a=new A(src.length);if(f)for(let i=0;i<src.length;i++)a[i]=f(src[i]);else for(let i=0;i<src.length;i++)a[i]=src[i];return a}
  o.position=cp(Float32Array,this.p);yield;o.normal=cp(Int8Array,this.n,Math.round);yield;o.uv=cp(Float32Array,this.u);yield
  o.tone=cp(Uint8Array,this.c,v=>Math.max(0,Math.min(255,Math.round(v))));yield;o.index=cp(n>65535?Uint32Array:Uint16Array,this.i);return o}
}
// Signs and what holds them: pictures and lamps are seen from far, the thin sides, tops and brackets only from near by, so those go to parts of their own, one for each quarter of the chunk (trim0 to trim3).
class Boards extends Mesh{
 constructor(trims,x,z){super();this.trims=trims;this.x=x;this.z=z}
 quad(a,b,c,d,n,uv,col,layer){const s=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;if(layer===30&&this.trims&&Math.min(s(a,b),s(a,d))<.36)this.trims[(a[0]>this.x)+(a[2]>this.z)*2].quad(a,b,c,d,n,uv,col,layer);else super.quad(a,b,c,d,n,uv,col,layer)}
}
const rand=s=>{s=(s*48271+11)%2147483647||7;return ()=>(s=(s*16807)%2147483647)/2147483647}
const TINT=[[1,1,1],[1.04,1.02,.97],[.94,.95,.97],[1.05,.98,.9],[.88,.88,.9],[.97,.93,.86],[.8,.8,.82],[.72,.7,.68],[.9,.84,.76],[.66,.66,.68]]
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
export const TRIM=['trim0','trim1','trim2','trim3']
const PARTS=['walls','extra','ground','road','signs',...TRIM]
// What a part that is not wanted this time writes into: nothing. The building code runs the same either way, so its dice fall the same.
const NOWHERE={get p(){return {length:0}},i:{push(){}},v(){},quad(){},s:0}
const hills=new WeakMap(),H_=zone=>{let h=hills.get(zone);if(!h)hills.set(zone,h=terrain(zone.terrain));return h}
// ---- which chunk owns what: worked out once at load from the plain arrays (cheap), so one chunk can be built on its own
export function zoneIndex(zone,{size=250}={}){
 const cells=new Map(),CH=zone.chunk,[ox,oz]=zone.origin,m=Math.max(1,Math.round(size/CH))
 const at=(i,j)=>{const a=Math.floor(i/m),b=Math.floor(j/m),k=a+','+b;let c=cells.get(k);if(!c)cells.set(k,c={key:k,x:ox+(a+.5)*m*CH,z:oz+(b+.5)*m*CH,top:0,b:[],g:[],kerb:[],roofs:[],deck:[],stair:[],track:[],pill:[],bents:[],boxes:[],tubes:[]});return c}
 const here=(x,z)=>at(Math.floor((x-ox)/CH),Math.floor((z-oz)/CH))
 const doors={};for(const e of entrances(zone))(doors[e.index]??={})[e.edge]=e.t   // the front of a house turns its door to where the entrance is
 zone.doors=doors
 zone.buildings.forEach((b,n)=>{if(b.gone)return;const c=here(b.x,b.z);c.b.push(n);c.top=Math.max(c.top,(b.yt??b.y??0)/100+b.h/100)})
 for(const k in zone.ground)if(k!=='asphalt')for(const key in zone.ground[k]){const [i,j]=key.split(',').map(Number);at(i,j).g.push(k,key)}
 zone.kerbs.forEach((r,n)=>{for(let i=0;i+1<r.length;i++)here((r[i][0]+r[i+1][0])/200,(r[i][1]+r[i+1][1])/200).kerb.push(n,i)})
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
 ;(zone.tubes||[]).forEach(([x,z],n)=>here(x/100,z/100).tubes.push(n))
 ;(zone.boxes||[]).forEach(([x,z,y,,,sy],n)=>{const o=here(x,z);o.boxes.push(n);o.top=Math.max(o.top,y+sy)})
 return {cells,size:m*CH}
}
const pack=(o,c)=>{for(const k of PARTS)if(c[k]?.i?.length)o[k]=c[k].pack();return o}
// ---- the town beyond the zone, and every carriageway: one chunk, built whole at load and never let go
export function buildRing(zone,{detail=true,step=9}={}){
 const H=H_(zone),ring={key:'ring',x:0,z:0,top:0,walls:new Mesh,ground:new Mesh,road:new Mesh},up=[0,1,0]
 // ---- plain blocks on the same hills, so the city does not end at an edge. One mesh, no signs.
 {const [bx0,bz0,bx1,bz1]=zone.box,IN=150,OUT=detail?400:330,cell=detail?34:46,r=rand(90210),w=ring.walls,g=ring.ground
  const kinds=[L.tile2,L.tileB,L.conc,L.spandrel,L.aptG,L.aptT,L.tileN,L.panel,L.concR,L.grid]
  for(let x=bx0-OUT;x<bx1+OUT;x+=cell)for(let z=bz0-OUT;z<bz1+OUT;z+=cell){
   if(x+cell>bx0-IN&&x<bx1+IN&&z+cell>bz0-IN&&z<bz1+IN){r();continue}
   const n=r()<.3?2:1
   for(let q=0;q<n;q++){
    const wx=(cell-7)*(n>1?.46:.6+r()*.34),wz=(cell-7)*(.55+r()*.4),cx=x+3.5+(n>1?q*(cell-7)*.52:r()*(cell-7-wx))+wx/2,cz=z+3.5+r()*(cell-7-wz)+wz/2
    const tall=r(),h=tall>.965?60+r()*70:tall>.8?28+r()*22:9+r()*17,layer=h>55?[L.curtA,L.curtB,L.fins][Math.floor(r()*3)]:kinds[Math.floor(r()*kinds.length)],fl=Math.max(1,Math.round(h/HIGH[layer]))
    const y=Math.min(H(cx-wx/2,cz-wz/2),H(cx+wx/2,cz+wz/2),H(cx-wx/2,cz+wz/2),H(cx+wx/2,cz-wz/2))-1,top=H(cx,cz)+h,t=TINT[Math.floor(r()*TINT.length)],c=[[cx-wx/2,cz-wz/2],[cx+wx/2,cz-wz/2],[cx+wx/2,cz+wz/2],[cx-wx/2,cz+wz/2]]
    ring.top=Math.max(ring.top,top);w.s=Math.floor(r()*250)-125
    for(let i=0;i<4;i++){const A=c[i],B=c[(i+1)%4],l=Math.hypot(B[0]-A[0],B[1]-A[1]),nb=Math.max(1,Math.round(l/BAY)),u0=Math.floor(r()*4)/4;w.quad([B[0],y,B[1]],[A[0],y,A[1]],[A[0],top,A[1]],[B[0],top,B[1]],[(B[1]-A[1])/l,0,-(B[0]-A[0])/l],[[u0,0],[u0+nb/4,0],[u0+nb/4,fl],[u0,fl]],t,layer)}
    w.quad([c[0][0],top,c[0][1]],[c[3][0],top,c[3][1]],[c[2][0],top,c[2][1]],[c[1][0],top,c[1][1]],up,[[0,0],[0,wz/2.7],[wx/W,wz/2.7],[wx/W,0]],[.18,.183,.19],L.roofslab)
   }
  }
  // beyond them the rest of the great town, one plain block to a quarter, out into the haze
  {const FARO=1240,step=detail?74:104;for(let x=bx0-FARO;x<bx1+FARO;x+=step)for(let z=bz0-FARO;z<bz1+FARO;z+=step){const a=r(),d=r(),e=r(),q=r(),k=r();if(x+step>bx0-OUT&&x<bx1+OUT&&z+step>bz0-OUT&&z<bz1+OUT)continue
   const wx=step*(.42+a*.4),wz=step*(.42+d*.4),cx=x+wx/2+e*(step-wx),cz=z+wz/2+q*(step-wz),h=k>.975?90+a*110:k>.86?34+d*36:12+k*20,y=H(cx,cz)-8,top=y+8+h,layer=h>70?L.curtA:kinds[Math.floor(q*kinds.length)],fl=Math.max(1,Math.round((h+8)/HIGH[layer])),t=TINT[Math.floor(e*TINT.length)],c=[[cx-wx/2,cz-wz/2],[cx+wx/2,cz-wz/2],[cx+wx/2,cz+wz/2],[cx-wx/2,cz+wz/2]];w.s=Math.floor(a*250)-125
   for(let i=0;i<4;i++){const A=c[i],B=c[(i+1)%4],l=Math.hypot(B[0]-A[0],B[1]-A[1]),nb=Math.max(1,Math.round(l/BAY));w.quad([B[0],y,B[1]],[A[0],y,A[1]],[A[0],top,A[1]],[B[0],top,B[1]],[(B[1]-A[1])/l,0,-(B[0]-A[0])/l],[[0,0],[nb/4,0],[nb/4,fl],[0,fl]],t,layer)}
   const g=.12+.15*d;w.quad([c[0][0],top,c[0][1]],[c[3][0],top,c[3][1]],[c[2][0],top,c[2][1]],[c[1][0],top,c[1][1]],up,[[0,0],[0,wz/2.7],[wx/W,wz/2.7],[wx/W,0]],[g,g,g*1.03],L.roofslab)}}
  // its ground: a coarse sheet on the hills, tucked just under the zone's own ground
  const gs=detail?30:60,P=(x,z)=>[x,H(x,z)-.06,z]
  for(let x=bx0-OUT;x<bx1+OUT;x+=gs)for(let z=bz0-OUT;z<bz1+OUT;z+=gs){
   if(x>=bx0-120&&x+gs<=bx1+120&&z>=bz0-120&&z+gs<=bz1+120)continue   // the zone's own ground reaches 150 m past its box: a coarse sheet under it comes up through the streets on a slope
   g.quad(P(x,z),P(x,z+gs),P(x+gs,z+gs),P(x+gs,z),up,[[x,z],[x,z+gs],[x+gs,z+gs],[x+gs,z]],[.2,.21,.225],GROUND.pave)
  }
 }
 // ---- all asphalt, laid on the hills
 for(const key in zone.ground.asphalt||{})finish(lay(zone.ground.asphalt[key],ring.road,0,GROUND.asphalt,H,step))
 return pack({key:'ring',x:0,z:0,top:ring.top},ring)
}
// ---- everything painted on the streets or let into them: one mesh for the whole town, drawn from the first to the last (wear, lids, bars, letters).
// kind: layer, picture corner to corner, length and width in metres.  marks: [x cm, z cm, bearing mrad, kind, size %] (tools: pavemap.mjs)
const cell16=(i,l,w=l)=>[GROUND.lids,i%4/4,(i>>2)/4,i%4/4+.25,(i>>2)/4+.25,l,w],MARK={20:[GROUND.marks,0,0,.25,1,5.2,1.3],21:[GROUND.marks,.25,0,.5,.5,3.6,1.5],22:[GROUND.marks,.25,.5,.5,1,3.6,1.5],23:[GROUND.marks,.5,0,.75,.5,4.8,2],24:[GROUND.marks,.5,.5,.75,1,4.8,2],25:[GROUND.marks,.75,0,1,.5,4.8,2],26:[GROUND.marks,.75,.5,1,1,2.6,1.1]}
;[.92,.92,.92,.92,.92,.92,.92,.6,1.3,1.3,.62,.62,3,2.2,1.6,4].forEach((l,i)=>{MARK[i]=cell16(i,l,i===15?2.2:l)})
export function buildPaint(zone,marks=[]){
 const H=H_(zone),parts=new Map,at=(x,z)=>{const k=Math.floor(x/210)*100+Math.floor(z/195);let p=parts.get(k);if(!p)parts.set(k,p=new Mesh);return p},up=[0,1,0],WHITE=[.98,.98,.98]
 const lie=(X,Z,a,l,w,lift,uv,col,layer,most=1.1)=>{const m=at(X,Z),s=Math.sin(a),c=Math.cos(a),h=l/2,k=w/2,q=(u,v)=>{const px=X+s*u+c*v,pz=Z-c*u+s*v;return [px,H(px,pz)+lift,pz]}
  const N=h>.65&&Math.abs(H(X,Z)-(q(-h,0)[1]+q(h,0)[1])/2+lift)>.008?Math.ceil(l/most):1   // long things follow the hill
  for(let i=0;i<N;i++){const f=i/N,g=(i+1)/N,u=-h+l*f,t=-h+l*g;m.quad(q(u,-k),q(u,k),q(t,k),q(t,-k),up,uv(f,g),col,layer)}}
 const put=([x,z,a,kind,size])=>{const [layer,u0,v0,u1,v1,l,w]=MARK[kind],k=size/100;lie(x/100,z/100,a/1000,l*k,w*k,kind===8||kind===9?.15:kind<16?.018:.034,(f,g)=>[[u0,v1+(v0-v1)*f],[u1,v1+(v0-v1)*f],[u1,v1+(v0-v1)*g],[u0,v1+(v0-v1)*g]],WHITE,layer)}
 for(const q of marks)if(q[3]<16)put(q)
 for(const [x,z,a,l,w,up]of zone.paint)lie(x/100,z/100,a/1000,l/100,w/100,up?.165:.03,()=>[[0,0],[0,0],[0,0],[0,0]],WHITE,GROUND.paint)
 for(const q of marks)if(q[3]>=16)put(q)
 // yellow lines for the blind: bars along the way, studs where one has to stop
 for(const [x,z,a,l,w]of zone.tact||[]){const s=Math.sin(a),c=Math.cos(a),n=Math.max(1,Math.round(l/.6)),bars=l>1.4;for(let i=0;i<n;i++){const u=-l/2+(i+.5)*l/n,v=bars&&i&&i<n-1?.5:0;lie(x+s*u,z-c*u,a,l/n,w,.163,()=>[[0,v+.5],[w/1.2,v+.5],[w/1.2,v],[0,v]],[.98,.98,.98],GROUND.tactile)}}
 return [...parts.values()].filter(m=>m.i.length).map(m=>m.pack())
}
const FOLD=l=>l<5||l===GROUND.kerb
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
export function* buildChunk(zone,cell,{detail=true,step=9,want=null,note=null}={}){
 const H=H_(zone),up=[0,1,0],lights=[],cs=state(cell.key),keep=k=>!want||want[k]
 const ch={key:cell.key,x:cell.x,z:cell.z,top:0,solid:!want||want.extra?[]:null,note}
 for(const k of['walls','extra','ground'])ch[k]=keep(k)?new Mesh:NOWHERE
 for(const k of TRIM)ch[k]=keep('signs')?new Mesh:null;ch.signs=keep('signs')?new Boards(TRIM.map(k=>ch[k]),cell.x,cell.z):NOWHERE
 for(const n of cell.b){building(ch,zone.buildings[n],cs,lights,detail,H,zone.doors?.[n]);yield}
 for(const k of['walls','extra','signs'])ch[k].s=0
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
 }
 // ---- everything raised (decks.py): one surface per deck, barriers along its outer edge only, stairs, tracks, and their columns
 if(keep('ground'))raisedGround(zone,cell,ch.ground)
 if(keep('walls')){
  raised(zone,cell,ch.walls,H,detail,ch.signs);yield
  for(const n of cell.pill){
   const [x,z,top,wd,a,k]=zone.pill[n],w=ch.walls,y0=H(x,z)-1,s=Math.sin(a),c=Math.cos(a),thin=k==='foot'||k==='col'||k==='ad',hx=thin?.35:wd/2,hz=thin?.35:.9
   // a column with posters, lit from inside
   if(k==='ad'){const S=ch.signs;if(!S)continue;const yf=H(x,z),e=.36,P=(u,v,y)=>[x+u*e,y,z+v*e],O=[[0,0],[0,0],[0,0],[0,0]],rim=[.1,.1,.11];[[1,1,-1,1,0,1],[-1,-1,1,-1,0,-1],[1,-1,1,1,1,0],[-1,1,-1,-1,-1,0]].forEach(([u0,v0,u1,v1,nx,nz],q)=>{const [ax,ay,aw,ah]=SG.P[(n*2+q)%SG.P.length],g=[1-(ay+ah)/SG.W[1],1-ay/SG.W[1]],U=[[ax/SG.W[0],g[0]],[(ax+aw)/SG.W[0],g[0]],[(ax+aw)/SG.W[0],g[1]],[ax/SG.W[0],g[1]]],N=[nx,0,nz],hi=yf+2.5,k2=.93
     S.quad(P(u1,v1,yf-.4),P(u0,v0,yf-.4),P(u0,v0,hi+.45),P(u1,v1,hi+.45),N,O,rim,30);S.quad(P(u1*k2+nx*.12,v1*k2+nz*.12,hi-1.32),P(u0*k2+nx*.12,v0*k2+nz*.12,hi-1.32),P(u0*k2+nx*.12,v0*k2+nz*.12,hi-.36),P(u1*k2+nx*.12,v1*k2+nz*.12,hi-.36),N,U,[1,1,1],0)
     S.quad(P(u1*k2+nx*.12,v1*k2+nz*.12,hi+.1),P(u0*k2+nx*.12,v0*k2+nz*.12,hi+.1),P(u0*k2+nx*.12,v0*k2+nz*.12,hi+.18),P(u1*k2+nx*.12,v1*k2+nz*.12,hi+.18),N,O,[1,.8,.55],20)});S.quad(P(-1,1,yf+2.95),P(1,1,yf+2.95),P(1,-1,yf+2.95),P(-1,-1,yf+2.95),[0,1,0],O,rim,30);lights?.push?.([x,z,1,.85,.7,1.6,yf+1.8,0,0]);continue}
   const box=(hu,hv,ya,yb,col)=>{const P=(u,v,y)=>[x+c*u+s*v,y,z+s*u-c*v],U=hu=>[[0,0],[hu*2/W,0],[hu*2/W,(yb-ya)/3],[0,(yb-ya)/3]]
    w.quad(P(hu,hv,ya),P(-hu,hv,ya),P(-hu,hv,yb),P(hu,hv,yb),[s,0,-c],U(hu),col,L.pier);w.quad(P(-hu,-hv,ya),P(hu,-hv,ya),P(hu,-hv,yb),P(-hu,-hv,yb),[-s,0,c],U(hu),col,L.pier)
    w.quad(P(hu,-hv,ya),P(hu,hv,ya),P(hu,hv,yb),P(hu,-hv,yb),[c,0,s],U(hv),col,L.pier);w.quad(P(-hu,hv,ya),P(-hu,-hv,ya),P(-hu,-hv,yb),P(-hu,hv,yb),[-c,0,-s],U(hv),col,L.pier)}
   box(hx,hz,y0,top,[1,1,1]);if(!thin&&k!=='bent')box(hx*2.6,hz*1.1,top-.2,top+1.4,[.96,.96,.96])
  }
  // tubes of light under bridges and passages
  if(ch.signs)for(const n of cell.tubes){const [x,z,y0,a]=zone.tubes[n].map((v,i)=>v/(i<3?100:1000)),S=ch.signs,s=Math.sin(a),c=Math.cos(a),O=[[0,0],[0,0],[0,0],[0,0]],P=(u,v,y)=>[x+s*u+c*v,y,z-c*u+s*v],y=y0-.11,h=.75,k=.075
   S.quad(P(-h,-k,y),P(-h,k,y),P(h,k,y),P(h,-k,y),[0,-1,0],O,[1,.96,.86],21);for(const e of[-1,1])S.quad(P(-h*e,k*e,y),P(h*e,k*e,y),P(h*e,k*e,y+.07),P(-h*e,k*e,y+.07),[c*e,0,s*e],O,[1,.96,.86],21)
   S.quad(P(-h-.12,-.17,y+.07),P(-h-.12,.17,y+.07),P(h+.12,.17,y+.07),P(h+.12,-.17,y+.07),[0,-1,0],O,[.5,.5,.5],30);lights.push([x,z,1,.93,.8,2.6,y-.6,0,0])}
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
   const [x,z,y,a,sx,sy,sz,,r,g,bl]=zone.boxes[n],layer=L.pier,w=ch.walls,s=Math.sin(a),c=Math.cos(a),hu=sx/2,hv=sz/2,y1=y+sy,col=[r,g,bl],P=(u,v,yy)=>[x+c*u+s*v,yy,z+s*u-c*v],U=(m,h)=>[[0,0],[m/W,0],[m/W,h/3],[0,h/3]]
   w.quad(P(hu,hv,y),P(-hu,hv,y),P(-hu,hv,y1),P(hu,hv,y1),[s,0,-c],U(sx,sy),col,layer);w.quad(P(-hu,-hv,y),P(hu,-hv,y),P(hu,-hv,y1),P(-hu,-hv,y1),[-s,0,c],U(sx,sy),col,layer)
   w.quad(P(hu,-hv,y),P(hu,hv,y),P(hu,hv,y1),P(hu,-hv,y1),[c,0,s],U(sz,sy),col,layer);w.quad(P(-hu,hv,y),P(-hu,-hv,y),P(-hu,-hv,y1),P(-hu,hv,y1),[-c,0,-s],U(sz,sy),col,layer)
   w.quad(P(-hu,-hv,y1),P(hu,-hv,y1),P(hu,hv,y1),P(-hu,hv,y1),[0,1,0],U(sx,sz),col,layer)
  }
 }
 yield
 const o={key:ch.key,x:ch.x,z:ch.z,top:ch.top,lights,solid:ch.solid}
 for(const k of['walls','extra','ground','signs',...TRIM])if(ch[k]&&ch[k]!==NOWHERE&&ch[k].i.length){o[k]=yield* ch[k].packing();yield}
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
  T([0,1,2].map(j=>{const a=d.i[i+j]*3;return [d.v[a]/100,d.v[a+2]/100,d.v[a+1]/100]}),d.k==='foot'?GROUND.pave:GROUND.gravel,d.k==='foot'?[.95,.95,.97]:[.52,.485,.45])}
 // the bed of every track: heaped up under the sleepers, brown from the brakes
 for(let q=0;q<cell.track.length;q+=2){const c=zone.tracks[cell.track[q]],i=cell.track[q+1],a=c[i],b=c[i+1],ax=a[0]/100,az=a[1]/100,bx=b[0]/100,bz=b[1]/100,ya=a[2]/100,yb=b[2]/100,l=Math.hypot(bx-ax,bz-az);if(l<.05)continue
  const nx=(bz-az)/l,nz=-(bx-ax)/l,o=[[-1.62,.005,.62],[-1.2,.07,1],[-.3,.07,.8],[.3,.07,.8],[1.2,.07,1],[1.62,.005,.62]],k=g.p.length/3
  for(const [w,h,t]of o){const f=[.4*t+.06,.315*t+.06,.25*t+.06],s=w<-1.3?-.18:w>1.3?.18:0;g.v(ax+nx*w,ya+h,az+nz*w,nx*s,.98,nz*s,ax+nx*w,az+nz*w,f,GROUND.gravel);g.v(bx+nx*w,yb+h,bz+nz*w,nx*s,.98,nz*s,bx+nx*w,bz+nz*w,f,GROUND.gravel)}
  for(let e=0;e<5;e++){const u=k+e*2;g.i.push(u,u+1,u+2,u+1,u+3,u+2)}}
 for(let q=0;q<cell.roofs.length;q+=2){const r=zone.roofs[cell.roofs[q]],i=cell.roofs[q+1];T([0,1,2].map(j=>{const a=r.i[i+j]*2;return [r.v[a]/100,r.y/100,r.v[a+1]/100]}),GROUND[r.k],[1,1,1])}
}
function raised(zone,cell,w,H,detail,S){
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
   if(f===2){face(a,b,H(...a)-1,ya,H(...b)-1,yb,n,[.95,.95,.92],L.pier)
    // the wall beside the tracks: a painted stripe along its foot, framed posters, now and then a mural
    if(S&&S!==NOWHERE&&l>5){const ga=H(...a)+.13,gb=H(...b)+.13,room=Math.min(ya-ga,yb-gb),at=(t,o)=>[a[0]+(b[0]-a[0])*t+n[0]*o,a[1]+(b[1]-a[1])*t+n[2]*o],O=[[0,0],[0,0],[0,0],[0,0]],k=Math.round(i/7),north=a[1]<0
     const flat=(t0,t1,y0,y1,z0,z1,o,uv,col,code)=>{const p=at(t1,o),q=at(t0,o);S.quad([p[0],y0,p[1]],[q[0],z0,q[1]],[q[0],z1,q[1]],[p[0],y1,p[1]],n,uv,col,code)},pic=(t,wd,ht,y,ar,g)=>{const base=ga+(gb-ga)*t+y,d=wd/2/l,e=.07/l,[x0,y0,w0,h0]=ar,u=[x0/SG.W[0],1-(y0+h0)/SG.W[1],(x0+w0)/SG.W[0],1-y0/SG.W[1]];flat(t-d-e,t+d+e,base-.07,base+ht+.07,base-.07,base+ht+.07,.045,O,[.13,.13,.14],30);flat(t-d,t+d,base,base+ht,base,base+ht,.07,[[u[0],u[1]],[u[2],u[1]],[u[2],u[3]],[u[0],u[3]]],[g,g,g],0)}
     if(room>2.4){flat(0,1,gb+.42,gb+.98,ga+.42,ga+.98,.03,O,north?[.1,.3,.42]:[.6,.26,.12],30);flat(0,1,gb+1.06,gb+1.16,ga+1.06,ga+1.16,.03,O,[.82,.81,.77],30)}
     if(room>4.3&&k%6===2){const ar=SG.Q[(k/6|0)%SG.Q.length],ht=Math.min(room-1.7,5);pic(.5,ht*ar[2]/ar[3],ht,1.35,ar,.85)}
     else if(room>3.7&&k%6!==5)for(let j=0;j<3;j++){if((k*3+j)%7===4)continue;pic(.2+j*.3,1.36,1.94,1.42,SG.P[(k*5+j*2)%SG.P.length],.9)}}}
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
  const nx=(bz-az)/l,nz=-(bx-ax)/l,P=(f,o,h)=>[ax+(bx-ax)*f+nx*o,ya+(yb-ya)*f+h,az+(bz-az)*f+nz*o],iron=[.3,.2,.145]
  for(const o of[-.57,.57]){w.quad(P(0,o-.045,.2),P(0,o+.045,.2),P(1,o+.045,.2),P(1,o-.045,.2),up,U(.1,l),[1.25,1.27,1.32],L.pier)
   if(detail)for(const s of[1,-1]){const Q=[P(0,o+.05*s,.07),P(1,o+.05*s,.07),P(1,o+.05*s,.2),P(0,o+.05*s,.2)];w.quad(...(s>0?flip(Q):Q),[nx*s,0,nz*s],U(l,.17),iron,L.pier)}}
  if(detail)for(let s=.35;s<l;s+=.8)w.quad(P((s-.12)/l,-1,.105),P((s-.12)/l,1,.105),P((s+.12)/l,1,.105),P((s+.12)/l,-1,.105),up,U(2,.24),[.98,.95,.9],L.pier)}
}
