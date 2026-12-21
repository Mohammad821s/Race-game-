export const terrain=t=>{if(t.enc==='mm-delta'){const q=new Float32Array(t.d.length);let a=0;for(let i=0;i<q.length;i++){a+=t.d[i];q[i]=a/10}t.d=q;t.enc=null}const {x,z,cell,w,h,d}=t;return (px,pz)=>{const X=Math.min(Math.max((px-x)/cell,0),w-1.001),Y=Math.min(Math.max((pz-z)/cell,0),h-1.001),i=X|0,j=Y|0,a=X-i,b=Y-j,k=j*w+i;return ((d[k]*(1-a)+d[k+1]*a)*(1-b)+(d[k+w]*(1-a)+d[k+w+1]*a)*b)/100}}


import {fronts} from './fronts.js'
const cache=new WeakMap()
const special={1350895889:['station',null],1391515604:['garage',null],136691386:['shop',10],136690966:['restaurant',4],60739635:['office',8],116806281:['shop',6],155807211:['station',null],142438894:['shop',12],155807209:['restaurant',2]}
function tenant(b){
 if(special[b.id])return special[b.id]
 if(/\u99c5$/.test(b.name||''))return ['station',7]
 if(b.kind==='parking'||/\u99d0\u8eca\u5834/.test(b.name||''))return ['garage',3]
 if(b.st==='apart')return ['home',null]
 if(['tower','office'].includes(b.st))return ['office',b.seed%2?8:3]
 if(b.seed%3===0)return ['restaurant',[1,2,4,5,9,13,14,15][b.seed%8]]
 return ['shop',[0,6,10,11,12][b.seed%5]]
}
export function entrances(Z){
 if(cache.has(Z))return cache.get(Z)
 const H=terrain(Z.terrain),ids=new Set()
 const list=fronts.map(([index,buildingId,edge,t,width,depth])=>{
  const b=Z.buildings[index],c=b.rings[0].c,[type,board]=tenant(b)
  if(b.id!==buildingId)throw Error('Rebake city entrances')
  const [a,d]=c[edge],[u,v]=c[(edge+1)%c.length],len=Math.hypot(v-d,u-a)
  const nx=(v-d)/len,nz=(a-u)/len,x=(a+t*(u-a))/100,z=(d+t*(v-d))/100
  const point=k=>[x+nx*k,H(x+nx*k,z+nz*k)+.13,z+nz*k]
  const id='tyo-'+buildingId+(ids.has(buildingId)?'-'+b.x+'-'+b.z:'-main')
  ids.add(buildingId)
  return {id,index,buildingId,edge,width,depth,position:point(.04),facing:[nx,nz],sidewalk:point(depth),type,interactive:false,board}
 })
 cache.set(Z,list)
 return list
}

// Reuse the facade kit and tenant atlas. Local x runs right as seen from the street.
export function portal(ch,e,sign,lights,L){
 const [x,y,z]=e.position,[nx,nz]=e.facing,n=[nx,0,nz]
 const P=(u,h,d)=>{
  u*=e.width/2.84
  d*=Math.min(1,(e.depth-.04)/.8)
  return [x+nz*u+nx*d,y+h,z-nx*u+nz*d]
 }
 const dark=[.19,.23,.28],metal=[.75,.76,.79],warm=e.type==='restaurant'
 const trim={restaurant:[.72,.21,.08],home:[.56,.38,.26],office:[.39,.49,.54],station:[.09,.72,.49],garage:[.96,.58,.07],shop:[.14,.29,.48]}[e.type]
 const single=e.width<2||e.type==='home'
 function panel(a,b,h,k,d,col,layer=L.pier){
  ch.extra.quad(P(a,h,d),P(b,h,d),P(b,k,d),P(a,k,d),n,[[0,0],[.16,0],[.16,.75],[0,.75]],col,layer)
 }
 panel(-1.36,1.36,-.14,2.76,0,dark)
 if(single){
  panel(-1.02,1.02,.02,2.31,.024,trim,e.type==='home'?L.tileBrown:L.curtainB)
  panel(-.76,.76,1.29,2.1,.041,metal,L.curtain)
  panel(.69,.78,.82,1.2,.064,metal)
 }else if(e.type==='garage'){
  for(let i=0;i<12;i++)panel(-1.07,1.07,i*.195,i*.195+.18,.03,metal,L.girder)
 }else for(const s of [-1,1]){
  const a=s*.51
  panel(a-.48,a+.48,.02,2.31,.024,metal,L.curtainB)
  panel(a-.47,a+.47,.9,.98,.05,trim)
  panel(s*.14-.025,s*.14+.025,.76,1.33,.07,metal)
 }
 for(const s of [-1,1]){
  panel(s*1.18-.12,s*1.18+.12,-.12,2.62,.06,trim)
 }
 panel(-1,1,0,.06,.05,metal)
 const uv=[[0,0],[.2,0],[.2,.1],[0,.1]]
 for(const h of [2.44,2.88]){
  const p=[P(-1.42,h,-.07),P(-1.42,h,.76),P(1.42,h,.76),P(1.42,h,-.07)]
  ch.extra.quad(...(h>2.5?p:p.reverse()),[0,h>2.5?1:-1,0],uv,metal,L.pier)
 }
 for(const s of [-1,1]){
  const p=[P(s*1.42,2.44,.76),P(s*1.42,2.44,-.07),P(s*1.42,2.88,-.07),P(s*1.42,2.88,.76)]
  ch.extra.quad(...(s>0?p:p.reverse()),[nz*s,0,-nx*s],uv,trim,L.pier)
 }
 panel(-1.42,1.42,2.44,2.88,.76,trim)
 const lamp=warm?[1,.64,.29]:[.72,.91,1]
 ch.signs.quad(P(-1.18,2.36,.74),P(1.18,2.36,.74),P(1.18,2.43,.74),P(-1.18,2.43,.74),n,uv,lamp,20)
 if(e.type==='station'){
  // Double green bands identify public station entrances at range.
  for(const h of [2.51,2.73])ch.signs.quad(P(-1.4,h,.78),P(1.4,h,.78),P(1.4,h+.08,.78),P(-1.4,h+.08,.78),n,uv,[.02,.92,.51],20)
 }
 if(sign&&e.width>=2){
 const [a,b,c,d]=sign.uv
 ch.signs.quad(P(-1.26,2.42,.78),P(1.26,2.42,.78),P(1.26,2.88,.78),P(-1.26,2.88,.78),n,[[a,b],[c,b],[c,d],[a,d]],[.86,.86,.86],0)
 }
 lights.push([x+nx,z+nz,...(warm?[1,.55,.23]:[.72,.89,1]),2])
}
