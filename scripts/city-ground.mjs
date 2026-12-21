// Part 6 of city-check: the ground as the game draws it, on both levels of detail.
//  - kerbs: road, kerb face, kerb top and pavement meet along every kerb (a slit showed daylight under the kerb on slopes until v16.46);
//  - trees stand on the ground or on the roof park, never in it or over it.
import {pathToFileURL} from 'node:url'
const SLIT=.08,G=4,key=(x,z)=>Math.floor(x/G)*4096+Math.floor(z/G)
export async function ground(dist,Z){
 const B=await import(pathToFileURL(dist+'/zone/tokyo-build.js')),run=g=>{let r;do r=g.next();while(!r.done);return r.value},fails=[],H=B.terrain(Z.terrain),out={}
 for(const step of[9,14]){
  const top=new Map(),side=new Map();let triangles=0
  const put=(m,xs,zs,v)=>{for(let i=Math.floor(Math.min(...xs)/G);i<=Math.floor(Math.max(...xs)/G);i++)for(let j=Math.floor(Math.min(...zs)/G);j<=Math.floor(Math.max(...zs)/G);j++){const k=i*4096+j;let c=m.get(k);if(!c)m.set(k,c=[]);c.push(v)}}
  const read=(m,only)=>{if(!m)return;const {position:P,index:I,tone:T}=m;triangles+=I.length/3
   for(let q=0;q<I.length;q+=3){const ids=[I[q],I[q+1],I[q+2]],l=only??T[ids[0]*4+3],kind=l<2?'road':l===B.GROUND.kerb?'kerb':l===B.GROUND.pave?'pave':null;if(!kind)continue
    const p=ids.map(i=>[P[i*3],P[i*3+1],P[i*3+2]]),xs=p.map(e=>e[0]),zs=p.map(e=>e[2])
    if(kind==='kerb'&&Math.abs((xs[1]-xs[0])*(zs[2]-zs[0])-(xs[2]-xs[0])*(zs[1]-zs[0]))<1e-4)put(side,xs,zs,ids[1]===ids[0]+1?[p[0],p[1]]:[p[1],p[2]])   // an upright face: its lower or its upper edge
    else put(top,xs,zs,[kind,...p])}}
  const o={detail:true,step};read(B.buildRing(Z,o).road,0);const ix=B.zoneIndex(Z,{size:250});for(const c of (ix.cells||ix).values())read(run(B.buildChunk(Z,c,{...o,want:{ground:1}})).ground)
  const at=(x,z,k)=>{let best=null;for(const [l,a,b,c]of top.get(key(x,z))||[]){if(l!==k)continue;const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]),u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d;if(u<-.01||v<-.01||u+v>1.01)continue;const y=u*a[1]+v*b[1]+(1-u-v)*c[1];if(best===null||y>best)best=y}return best}
  const face=(x,z)=>{let lo=null,hi=null;for(const [A,C]of side.get(key(x,z))||[]){const dx=C[0]-A[0],dz=C[2]-A[2],l=Math.hypot(dx,dz),t=((x-A[0])*dx+(z-A[2])*dz)/l/l;if(t<-.001||t>1.001||Math.abs((x-A[0])*dz-(z-A[2])*dx)/l>.02)continue;const y=A[1]+t*(C[1]-A[1]);lo=lo===null?y:Math.min(lo,y);hi=hi===null?y:Math.max(hi,y)}return lo===null?null:[lo,hi]}
  let n=0,worst=0,where='';const bad=[]
  for(const r of Z.kerbs)for(let i=0;i+1<r.length;i++){const [a,b]=[r[i],r[i+1]].map(q=>[q[0]/100,q[1]/100]),l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.6)continue;const nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l
   for(let s=.5;s<l;s+=1){const x=a[0]+(b[0]-a[0])*s/l,z=a[1]+(b[1]-a[1])*s/l,g=[1,-1].find(g=>at(x+nx*g*.08,z+nz*g*.08,'road')!==null&&at(x-nx*g*.15,z-nz*g*.15,'kerb')!==null);if(!g)continue
    const q=(d,k)=>at(x+nx*g*d,z+nz*g*d,k),road=q(.03,'road'),k1=q(-.03,'kerb'),k2=q(-.27,'kerb'),pave=q(-.33,'pave'),f=face(x,z);n++
    let slit=f&&road!==null?Math.max(0,f[0]-road)+(k1!==null?Math.max(0,k1-f[1]):0):road!==null&&!f?1:0;if(k2!==null&&pave!==null&&Math.abs(pave-k2)<2)slit=Math.max(slit,Math.abs(k2-pave)-.005)
    if(slit>worst){worst=slit;where=`${x.toFixed(0)},${z.toFixed(0)}`}if(slit>SLIT)bad.push(`${x.toFixed(0)},${z.toFixed(0)} open ${slit.toFixed(2)} m`)}}
  out['step'+step]={kerbPoints:n,widestSlit:+worst.toFixed(2),at:where,triangles};if(!n||bad.length)fails.push(`kerbs at detail ${step}: ${bad.length} of ${n} points open more than ${SLIT} m (${bad.slice(0,5).join('; ')})`)
 }
 const roof=(x,z)=>{let y=null;for(const d of Z.roofs||[])for(let i=0;i<d.i.length;i+=3){const [a,b,c]=[0,1,2].map(j=>{const k=d.i[i+j]*2;return [d.v[k]/100,d.v[k+1]/100]}),s=(p,q)=>(q[0]-p[0])*(z-p[1])-(q[1]-p[1])*(x-p[0]),u=s(a,b),v=s(b,c),w=s(c,a);if(u>=0&&v>=0&&w>=0||u<=0&&v<=0&&w<=0)y=Math.max(y??-99,d.y/100)}return y}
 const off=[];let up=0;for(const t of Z.trees){const y=B.treeFoot(t,H),r=t.length>5?roof(t[0],t[1]):null;if(t.length>5)up++;const want=r??H(t[0],t[1]);if(Math.abs(y-want)>.25)off.push(`${t[0]},${t[1]} stands ${(y-want).toFixed(1)} m off`)}
 out.trees={all:Z.trees.length,onRoofs:up,off:off.length};if(off.length)fails.push(`trees: ${off.length} not standing on anything (${off.slice(0,5).join('; ')})`)
 return {fails,out}
}
