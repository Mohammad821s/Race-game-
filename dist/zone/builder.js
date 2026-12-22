// A worker of the town: works out the shapes of its chunks next to the page, with the page's own code, so that a chunk comes out the same whoever builds it. The page's side of it: beside.js.
import {zoneIndex,buildChunk} from './tokyo-build.js'
let town=null
const load=async size=>{const r=await fetch('zone.json');if(!r.ok)throw Error('zone.json '+r.status);const Z=await r.json();return {Z,cells:zoneIndex(Z,{size}).cells}}
// The ball round a shape, as three.js works it out: the middle of its box, and the farthest point from there.
const ball=p=>{let a=1/0,b=1/0,c=1/0,d=-1/0,e=-1/0,f=-1/0,m=0;for(let i=0;i<p.length;i+=3){const x=p[i],y=p[i+1],z=p[i+2];if(x<a)a=x;if(x>d)d=x;if(y<b)b=y;if(y>e)e=y;if(z<c)c=z;if(z>f)f=z}
 const x=(a+d)*.5,y=(b+e)*.5,z=(c+f)*.5;for(let i=0;i<p.length;i+=3){const u=x-p[i],v=y-p[i+1],w=z-p[i+2],q=u*u+v*v+w*w;if(q>m)m=q}return [x,y,z,Math.sqrt(m)]}
onmessage=async({data:{key,size,opts,body,det}})=>{
 try{
  const {Z,cells}=await (town??=load(size)),g=buildChunk(Z,cells.get(key),{...opts,want:{walls:body,ground:body,extra:det,signs:det}});let r;do r=g.next();while(!r.done)
  const o=r.value,move=[];for(const k in o)if(o[k]?.position){o[k].ball=ball(o[k].position);for(const n of['position','normal','uv','tone','index'])move.push(o[k][n].buffer)}
  postMessage({key,body,det,o},move)
 }catch(e){postMessage({error:String(e?.message||e)})}
}
