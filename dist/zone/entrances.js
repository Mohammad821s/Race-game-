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
  return {id,index,buildingId,edge,t,width,depth,position:point(.04),facing:[nx,nz],sidewalk:point(depth),type,interactive:false,board}
 })
 cache.set(Z,list)
 return list
}
