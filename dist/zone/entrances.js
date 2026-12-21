export const terrain=t=>{if(t.enc==='mm-delta'){const q=new Float32Array(t.d.length);let a=0;for(let i=0;i<q.length;i++){a+=t.d[i];q[i]=a/10}t.d=q;t.enc=null}const {x,z,cell,w,h,d}=t;return (px,pz)=>{const X=Math.min(Math.max((px-x)/cell,0),w-1.001),Y=Math.min(Math.max((pz-z)/cell,0),h-1.001),i=X|0,j=Y|0,a=X-i,b=Y-j,k=j*w+i;return ((d[k]*(1-a)+d[k+1]*a)*(1-b)+(d[k+w]*(1-a)+d[k+w+1]*a)*b)/100}}


// OSM building, outer edge in the v16.47 bake, fraction along it, use, fascia.
const fronts=[
 [136691386,2,.64,'shop',10],
 [136690966,0,.43,'restaurant',4],
 [60739635,2,.5,'office',8],
 [116806281,6,.5,'shop',6],
 [155807211,3,.5,'station',7],
 [142438894,0,.5,'shop',12],
 [155807209,1,.42,'restaurant',2]
]
export function entrances(Z){
 const H=terrain(Z.terrain)
 return fronts.map(([buildingId,edge,t,type,board])=>{
  const b=Z.buildings.find(b=>b.id===buildingId),c=b.rings[0].c
  const [a,d]=c[edge],[u,v]=c[(edge+1)%c.length],len=Math.hypot(v-d,u-a)
  const nx=(v-d)/len,nz=(a-u)/len,x=(a+t*(u-a))/100,z=(d+t*(v-d))/100
  const point=k=>[x+nx*k,H(x+nx*k,z+nz*k)+.13,z+nz*k]
  return {id:'tyo-'+buildingId+'-main',buildingId,position:point(.07),facing:[nx,nz],sidewalk:point(1.25),type,interactive:false,board}
 })
}

// Reuse the facade kit and tenant atlas. Local x runs right as seen from the street.
export function portal(ch,e,sign,lights,L){
 const [x,y,z]=e.position,[nx,nz]=e.facing,n=[nx,0,nz]
 const P=(u,h,d)=>[x+nz*u+nx*d,y+h,z-nx*u+nz*d]
 const dark=[.19,.23,.28],metal=[.75,.76,.79],warm=e.type==='restaurant'
 const trim=warm?[.66,.23,.09]:e.type==='station'?[.09,.72,.49]:[.14,.29,.48]
 function panel(a,b,h,k,d,col,layer=L.pier){
  ch.walls.quad(P(a,h,d),P(b,h,d),P(b,k,d),P(a,k,d),n,[[0,0],[.16,0],[.16,.75],[0,.75]],col,layer)
 }
 panel(-1.36,1.36,-.14,2.76,0,dark)
 for(const s of [-1,1]){
  const a=s*.51
  panel(a-.48,a+.48,.02,2.31,.024,metal,L.curtainB)
  panel(a-.47,a+.47,.9,.98,.05,trim)
  panel(s*.14-.025,s*.14+.025,.76,1.33,.07,metal)
  panel(s*1.18-.12,s*1.18+.12,-.12,2.62,.06,trim)
 }
 panel(-1,1,0,.06,.05,metal)
 const uv=[[0,0],[.2,0],[.2,.1],[0,.1]]
 for(const h of [2.44,2.88]){
  const p=[P(-1.42,h,-.07),P(-1.42,h,.76),P(1.42,h,.76),P(1.42,h,-.07)]
  ch.walls.quad(...(h>2.5?p:p.reverse()),[0,h>2.5?1:-1,0],uv,metal,L.pier)
 }
 for(const s of [-1,1]){
  const p=[P(s*1.42,2.44,.76),P(s*1.42,2.44,-.07),P(s*1.42,2.88,-.07),P(s*1.42,2.88,.76)]
  ch.walls.quad(...(s>0?p:p.reverse()),[nz*s,0,-nx*s],uv,trim,L.pier)
 }
 panel(-1.42,1.42,2.44,2.88,.76,trim)
 const lamp=warm?[1,.64,.29]:[.72,.91,1]
 ch.signs.quad(P(-1.18,2.36,.74),P(1.18,2.36,.74),P(1.18,2.43,.74),P(-1.18,2.43,.74),n,uv,lamp,20)
 const [a,b,c,d]=sign.uv
 ch.signs.quad(P(-1.26,2.42,.78),P(1.26,2.42,.78),P(1.26,2.88,.78),P(-1.26,2.88,.78),n,[[a,b],[c,b],[c,d],[a,d]],[.86,.86,.86],0)
 lights.push([x+nx,z+nz,...(warm?[1,.55,.23]:[.72,.89,1]),2])
}
