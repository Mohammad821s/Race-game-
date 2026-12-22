// Everything a camera may not pass through, in one index: houses, bridges, stands, rocks, trees, lamps, signs, banners, barriers, boats.
// Read by the race cameras (scene.js, through boom) and by Photo Mode's drone (obstacles.js). The cars' own collisions know nothing of it.
import * as T from 'three'
const CELL=8,OUT=1                    // metres. A thing is entered in every cell it touches, OUT wider: one cell answers for a ball of up to OUT
export const HARD=1,THIN=2,LEAF=4     // THIN: poles, trunks, signs (the camera may look past them, not stand in them). LEAF: crowns
const ANY=HARD|THIN|LEAF
const key=(i,j)=>(i+5000)*10000+j+5000

// An outline with a floor and a top.  rings: flat lists x,z,x,z…
class Prism{
 constructor(rings,y0,y1){this.rings=rings;this.y0=y0;this.y1=y1;let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const r of rings)for(let i=0;i<r.length;i+=2){a=Math.min(a,r[i]);c=Math.max(c,r[i]);b=Math.min(b,r[i+1]);d=Math.max(d,r[i+1])}this.x0=a;this.z0=b;this.x1=c;this.z1=d}
 hit(x,y,z,r){
  if(y<this.y0-r||y>this.y1+r||x<this.x0-r||x>this.x1+r||z<this.z0-r||z>this.z1+r)return false
  let inside=false
  for(const c of this.rings)for(let i=0,n=c.length,j=n-2;i<n;j=i,i+=2){
   const ax=c[i],az=c[i+1],bx=c[j],bz=c[j+1],dx=bx-ax,dz=bz-az
   if((az>z)!==(bz>z)&&x<dx*(z-az)/dz+ax)inside=!inside
   const l=dx*dx+dz*dz;let t=l?((x-ax)*dx+(z-az)*dz)/l:0;t=t<0?0:t>1?1:t
   const u=ax+dx*t-x,v=az+dz*t-z;if(u*u+v*v<r*r)return true
  }
  return inside
 }
}
// A wall between two points whose foot and top may slope.
class Wall{
 constructor(ax,az,bx,bz,a0,a1,b0,b1){Object.assign(this,{ax,az,dx:bx-ax,dz:bz-az,a0,a1,d0:b0-a0,d1:b1-a1});this.l=this.dx**2+this.dz**2||1e-6}
 hit(x,y,z,r){let t=((x-this.ax)*this.dx+(z-this.az)*this.dz)/this.l;t=t<0?0:t>1?1:t;const u=this.ax+this.dx*t-x,v=this.az+this.dz*t-z;return u*u+v*v<r*r&&y>this.a0+this.d0*t-r&&y<this.a1+this.d1*t+r}
}
// A leaning triangle with a thickness below it.
class Slab{
 constructor(a,b,c,thick){const d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])||1e-6;Object.assign(this,{cx:c[0],cz:c[1],p:(b[1]-c[1])/d,q:(c[0]-b[0])/d,s:(c[1]-a[1])/d,t:(a[0]-c[0])/d,ya:a[2],yb:b[2],yc:c[2],thick})}
 hit(x,y,z,r){const u=(x-this.cx)*this.p+(z-this.cz)*this.q,v=(x-this.cx)*this.s+(z-this.cz)*this.t,w=1-u-v;if(u<-.001||v<-.001||w<-.001)return false;const h=u*this.ya+v*this.yb+w*this.yc;return y>h-this.thick-r&&y<h+r}
}
// A big model by its top alone, seen from above on a grid (rocks, stands, castles).
class Topped{
 constructor(roof,s,mid,base){Object.assign(this,{roof,s,mx:mid.x,mz:mid.z,base,sin:Math.sin(s.angle),cos:Math.cos(s.angle)})}
 hit(x,y,z,m){
  const {roof,s}=this,dx=x-s.x,dz=z-s.z,u=(dx*this.cos-dz*this.sin)/s.k+this.mx,v=(dx*this.sin+dz*this.cos)/s.k+this.mz,r=m/s.k
  const i0=Math.max(0,Math.floor((u-r-roof.x)/roof.cell)),i1=Math.min(roof.nx-1,Math.floor((u+r-roof.x)/roof.cell)),j0=Math.max(0,Math.floor((v-r-roof.z)/roof.cell)),j1=Math.min(roof.nz-1,Math.floor((v+r-roof.z)/roof.cell))
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)if(y<s.y+(roof.top[j*roof.nx+i]-this.base)*s.h+m)return true
  return false
 }
}
// A small model in small cubes, so one can fly under an arm or through a gate.  m: from the world into the model, three rows of four.
class Cubes{
 constructor(g,m,k){this.g=g;this.m=m;this.k=k}
 hit(x,y,z,r){
  if(this.off)return false                                                  // knocked away (zone/knock.js)
  const {g,m}=this,u=m[0]*x+m[1]*y+m[2]*z+m[3],v=m[4]*x+m[5]*y+m[6]*z+m[7],w=m[8]*x+m[9]*y+m[10]*z+m[11],R=r/this.k
  if(u<g.x-R||v<g.y-R||w<g.z-R||u>g.X+R||v>g.Y+R||w>g.Z+R)return false
  const c=g.cell,i0=Math.max(0,Math.floor((u-R-g.x)/c)),i1=Math.min(g.nx-1,Math.floor((u+R-g.x)/c)),j0=Math.max(0,Math.floor((v-R-g.y)/c)),j1=Math.min(g.ny-1,Math.floor((v+R-g.y)/c)),k0=Math.max(0,Math.floor((w-R-g.z)/c)),k1=Math.min(g.nz-1,Math.floor((w+R-g.z)/c))
  for(let k=k0;k<=k1;k++)for(let j=j0;j<=j1;j++)for(let i=i0,q=(k*g.ny+j)*g.nx+i0;i<=i1;i++,q++)if(g.on[q])return true
  return false
 }
}
// The trees of one kind that stand in one cell: a trunk, and a crown that is as wide at each height as the leaves of the model.
class Trees{
 constructor(p){this.p=p;this.list=[];this.kind=THIN|LEAF}
 hit(x,y,z,r,kinds){
  const p=this.p
  for(const s of this.list){
   const h=(y-(s.y||0))/(s.k*(s.tall??1));if(h<-.5||h>p.high+r)continue
   const dx=x-s.x,dz=z-s.z,d=dx*dx+dz*dz
   if(kinds&THIN&&h<p.leaf){const t=p.trunk*s.k+r;if(d<t*t)return true}
   if(kinds&LEAF&&h>=0){const w=p.wide[Math.min(p.wide.length-1,Math.floor(h/p.high*p.wide.length))];if(w){const t=w*s.k+r*.5;if(d<t*t)return true}}
  }
  return false
 }
}
// Meshes that stand in the world as they are, by the half metre cubes their upright faces touch.
class Marks{
 constructor(){this.on=new Set()}
 static key(i,j,k){return ((i+8192)*16384+k+8192)*1024+j+64}
 hit(x,y,z,r){const c=.5;for(let i=Math.floor((x-r)/c);i<=Math.floor((x+r)/c);i++)for(let k=Math.floor((z-r)/c);k<=Math.floor((z+r)/c);k++)for(let j=Math.floor((y-r)/c);j<=Math.floor((y+r)/c);j++)if(this.on.has(Marks.key(i,j,k)))return true;return false}
}

export class Solids{
 constructor(){this.cells=new Map();this.marks=new Marks();this.ready=false;this.count=0;this.seen={};this.known=new WeakSet();this.next=0;this.work=null}
 // Has scenery arrived that is not in here yet?  Asked every picture, looked up every two seconds.
 wants(S){const now=performance.now();if(this.ready&&now<this.next)return false;this.next=now+2000
  const U=S.userData,s=this.seen;return !this.ready||s.scan!==S.children.length||['blocks','solids','plants','posts','fillSolids'].some(k=>(U[k]?.length||0)>(s[k]||0))}
 // Reads what is new for at most ms milliseconds and goes on from there the next time. all: until everything is in.
 read(S,towers,ms=1.4,all=false){
  if(all)this.next=0
  if(!this.work&&this.wants(S))this.work=fill(this,S,towers)
  const t=performance.now();while(this.work&&(all||performance.now()-t<ms))if(this.work.next().done)this.work=null
  return this
 }
 // Boxes standing upright, as one flat list: four corners x,z, floor, top (signs and roof machines of a chunk of the town).
 quads(list){for(let i=0;i<list.length;i+=10)this.prism([list.slice(i,i+8)],list[i+8],list[i+9],THIN)}
 put(q,x0,z0,x1,z1,kind=HARD){
  q.kind=kind;this.count++
  for(let i=Math.floor((x0-OUT)/CELL),I=Math.floor((x1+OUT)/CELL);i<=I;i++)for(let j=Math.floor((z0-OUT)/CELL),J=Math.floor((z1+OUT)/CELL);j<=J;j++){const k=key(i,j),l=this.cells.get(k);l?l.push(q):this.cells.set(k,[q])}
  return q
 }
 prism(rings,y0,y1,kind){const p=new Prism(rings,y0,y1);return this.put(p,p.x0,p.z0,p.x1,p.z1,kind)}
 // centre, bearing, half sizes across and along
 box(x,z,a,w,h,y0,y1,kind){const s=Math.sin(a),c=Math.cos(a),P=(u,v)=>[x+c*u+s*v,z+s*u-c*v];return this.prism([[...P(-w,-h),...P(w,-h),...P(w,h),...P(-w,h)]],y0,y1,kind)}
 wall(a,b,a0,a1,b0,b1,kind){return this.put(new Wall(a[0],a[1],b[0],b[1],a0,a1,b0,b1),Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1]),kind)}
 slab(a,b,c,thick){return this.put(new Slab(a,b,c,thick),Math.min(a[0],b[0],c[0]),Math.min(a[1],b[1],c[1]),Math.max(a[0],b[0],c[0]),Math.max(a[1],b[1],c[1]))}
 topped(roof,s,mid,base){const r=roof.reach*s.k;return this.put(new Topped(roof,s,mid,base),s.x-r,s.z-r,s.x+r,s.z+r)}
 // matrix: where the model stands in the world
 cubes(g,matrix,kind=THIN){
  const e=matrix.elements,k=Math.cbrt(Math.abs(matrix.determinant()))||1,i=inverse.copy(matrix).invert().elements,m=Float32Array.of(i[0],i[4],i[8],i[12],i[1],i[5],i[9],i[13],i[2],i[6],i[10],i[14])
  let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(let n=0;n<8;n++){const x=n&1?g.X:g.x,y=n&2?g.Y:g.y,z=n&4?g.Z:g.z,u=e[0]*x+e[4]*y+e[8]*z+e[12],w=e[2]*x+e[6]*y+e[10]*z+e[14];x0=Math.min(x0,u);x1=Math.max(x1,u);z0=Math.min(z0,w);z1=Math.max(z1,w)}
  return this.put(new Cubes(g,m,k),x0,z0,x1,z1,kind)
 }
 trees(shape,spots){
  const own=new Map();let most=0;for(const w of shape.wide)most=Math.max(most,w)
  for(const s of spots){const r=most*s.k+OUT
   for(let i=Math.floor((s.x-r)/CELL),I=Math.floor((s.x+r)/CELL);i<=I;i++)for(let j=Math.floor((s.z-r)/CELL),J=Math.floor((s.z+r)/CELL);j<=J;j++){const k=key(i,j);let t=own.get(k);if(!t){own.set(k,t=new Trees(shape));const l=this.cells.get(k);l?l.push(t):this.cells.set(k,[t])}t.list.push(s)}}
  this.count+=spots.length
 }
 hit(x,y,z,r=.3,kinds=ANY){
  const l=this.cells.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))
  if(l)for(const q of l)if(q.kind&kinds&&q.hit(x,y,z,r,kinds))return true
  return !!(kinds&HARD)&&this.marks.on.size>0&&this.marks.hit(x,y,z,r)
 }
 // How far a ball gets on the way from a to b, 1 = all the way. What already holds the start (a car against a wall) is let go once.
 reach(ax,ay,az,bx,by,bz,r=.3,kinds=HARD){
  const dx=bx-ax,dy=by-ay,dz=bz-az,l=Math.hypot(dx,dy,dz),n=Math.max(1,Math.ceil(l/(r*.9)));let free=!this.hit(ax,ay,az,r,kinds)
  for(let i=1;i<=n;i++){const f=i/n,h=this.hit(ax+dx*f,ay+dy*f,az+dz*f,r,kinds)
   if(!h)free=true
   else if(free||f*l>1.6){let lo=(i-1)/n,hi=f;for(let k=0;k<4;k++){const m=(lo+hi)/2;this.hit(ax+dx*m,ay+dy*m,az+dz*m,r,kinds)?hi=m:lo=m}return free?lo:1}}
  return 1
 }
}
const inverse=new T.Matrix4(),back=new T.Matrix4(),at=new T.Vector3(),size=new T.Vector3(),turn=new T.Quaternion(),UP=new T.Vector3(0,1,0)

// ---- shapes read from models, once each.  All of them stop now and then (yield), so a race never waits for them
// The top of a model, seen from above, on a grid: one number per cell.
function* roofs(solid){
 if(solid.roof)return solid.roof
 const {parts,width}=solid,box=new T.Box3(),meshes=[]
 for(const {geometry,matrix} of parts){
  if(!geometry.boundingBox)geometry.computeBoundingBox()
  const b=geometry.boundingBox.clone();if(matrix)b.applyMatrix4(matrix)
  box.union(b);meshes.push([geometry,matrix])
 }
 const size=Math.max(box.max.x-box.min.x,box.max.z-box.min.z),n=Math.max(20,Math.min(96,Math.ceil(width/1.2))),cell=size/n
 const nx=Math.max(1,Math.ceil((box.max.x-box.min.x)/cell-1e-6)),nz=Math.max(1,Math.ceil((box.max.z-box.min.z)/cell-1e-6)),top=new Float32Array(nx*nz).fill(-1e9)
 for(const [g,m] of meshes)yield* walk(g,m,cell*.5,200,(x,y,z)=>{const i=Math.min(nx-1,Math.max(0,Math.floor((x-box.min.x)/cell))),j=Math.min(nz-1,Math.max(0,Math.floor((z-box.min.z)/cell))),k=j*nx+i;if(y>top[k])top[k]=y})
 return solid.roof={top,nx,nz,cell,x:box.min.x,z:box.min.z,reach:Math.hypot(box.max.x-box.min.x,box.max.z-box.min.z)/2}
}
// Points all over the triangles of a mesh, no further apart than step.
function* walk(g,m,step,most,put,upright=false){
 const p=g.attributes.position,idx=g.index,count=idx?idx.count:p.count,e=m?.elements,q=[0,0,0,0,0,0,0,0,0];let work=0
 for(let t=0;t+2<count;t+=3){
  for(let c=0;c<3;c++){const i=idx?idx.getX(t+c):t+c,x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(e){q[c*3]=e[0]*x+e[4]*y+e[8]*z+e[12];q[c*3+1]=e[1]*x+e[5]*y+e[9]*z+e[13];q[c*3+2]=e[2]*x+e[6]*y+e[10]*z+e[14]}else{q[c*3]=x;q[c*3+1]=y;q[c*3+2]=z}}
  const ux=q[3]-q[0],uy=q[4]-q[1],uz=q[5]-q[2],vx=q[6]-q[0],vy=q[7]-q[1],vz=q[8]-q[2]
  if(upright&&Math.max(q[1],q[4],q[7])<.6)continue                         // ground, paint, kerbs
  const n=Math.max(1,Math.min(most,Math.ceil(Math.max(Math.hypot(ux,uy,uz),Math.hypot(vx,vy,vz),Math.hypot(ux-vx,uy-vy,uz-vz))/step)))
  for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){const a=i/n,b=j/n;put(q[0]+ux*a+vx*b,q[1]+uy*a+vy*b,q[2]+uz*a+vz*b)}
  if((work+=n*n/2+4)>9000){work=0;yield}
 }
}
// A model in cubes.  parts: [geometry, matrix?]
const grids=new WeakMap()
function* cubesOf(parts,finest=.12,fine=56){
 const first=parts[0][0];if(grids.has(first))return grids.get(first)
 const box=new T.Box3();for(const [g,m]of parts){if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox.clone();if(m)b.applyMatrix4(m);box.union(b)}
 const {min:a,max:b}=box,cell=Math.max(finest,Math.max(b.x-a.x,b.y-a.y,b.z-a.z)/fine),nx=Math.max(1,Math.ceil((b.x-a.x)/cell)),ny=Math.max(1,Math.ceil((b.y-a.y)/cell)),nz=Math.max(1,Math.ceil((b.z-a.z)/cell)),on=new Uint8Array(nx*ny*nz),at=(v,n)=>v<0?0:v>=n?n-1:v
 for(const [g,m]of parts)yield* walk(g,m,cell*.7,200,(x,y,z)=>{on[(at(Math.floor((z-a.z)/cell),nz)*ny+at(Math.floor((y-a.y)/cell),ny))*nx+at(Math.floor((x-a.x)/cell),nx)]=1})
 const out={on,nx,ny,nz,cell,x:a.x,y:a.y,z:a.z,X:b.x,Y:b.y,Z:b.z};grids.set(first,out);return out
}
// A plant as a trunk and a crown.  The corners know what they are: mixin.z is 1 on bark.
const shapes=new WeakMap()
export function crownOf(g){
 if(shapes.has(g))return shapes.get(g)
 const p=g.attributes.position,mix=g.attributes.mixin,N=14,high=g.boundingBox.max.y,wide=new Float32Array(N),far=Array.from({length:N},()=>[]);let trunk=0,leaf=high
 for(let i=0;i<p.count;i++){const y=p.getY(i),d=Math.hypot(p.getX(i),p.getZ(i)),bark=mix&&mix.getZ(i)>.5;if(bark){if(y<high*.12&&y>high*.02)trunk=Math.max(trunk,d)}else if(y>0){far[Math.min(N-1,Math.floor(y/high*N))].push(d)}}
 // nine of ten leaves count: a single long twig does not stop anybody
 far.forEach((l,i)=>{if(l.length<6)return;l.sort((a,b)=>a-b);wide[i]=l[Math.floor(l.length*.9)]*.9;leaf=Math.min(leaf,(i+1)/N*high)})
 const out={high,wide,trunk:Math.min(trunk||.12,.6),leaf:Math.max(leaf,high*.2)};shapes.set(g,out);return out
}

// ---- the whole track or town, in short steps.  S: the scene; towers: what the course itself knows (the marina)
// Called again when more scenery has arrived: it goes on where it stopped.
function* fill(space,S,towers=[]){
 const U=S.userData,m=new T.Matrix4(),fresh=k=>{const l=U[k]||[],from=space.seen[k]||0;space.seen[k]=l.length;return l.slice(from)}
 if(!space.seen.towers){space.seen.towers=1;for(const b of towers)space.box(b.x,b.z,b.a,b.w,b.h,-1,b.height)}
 for(const b of fresh('blocks'))space.box(b.x,b.z,b.a,b.w,b.h,b.bottom,b.top)
 yield
 for(const s of fresh('solids')){
  const mid=s.mid??{x:0,z:0},base=s.base??0
  // Mountains by their top alone. Buildings and stands in cubes: one may pass under a roof or through a gate.
  if(s.width>90){const roof=yield* roofs(s);for(const p of s.spots)space.topped(roof,p,mid,base);yield;continue}
  const g=yield* cubesOf(s.parts.map(p=>[p.geometry,p.matrix]),.3,72);let n=0
  for(const p of s.spots){space.cubes(g,m.compose(at.set(p.x,p.y,p.z),turn.setFromAxisAngle(UP,p.angle),size.set(p.k,p.h,p.k)).multiply(back.makeTranslation(-mid.x,-base,-mid.z)),HARD);if(++n%60===0)yield}
  yield}
 for(const {near,spots,kind} of fresh('plants')){if(kind==='ground')continue;const shape=crownOf(near),tall=spots.filter(s=>shape.high*s.k*(s.tall??1)>2.1);for(let i=0;i<tall.length;i+=400){space.trees(shape,tall.slice(i,i+400));yield}}
 for(const {parts,places} of fresh('posts')){const g=yield* cubesOf(parts);let n=0;for(const q of places){q.solid=space.cubes(g,q);if(++n%150===0)yield}yield}
 for(const f of fresh('fillSolids'))yield* f(space)
 space.ready=true
 space.seen.scan=S.children.length
 // what is left: single meshes of the course (banner, posts, barriers, boats)
 const skip=/^(flora |city|stones|beds|bed lights|zone |oak_|shadow|sky)/,todo=[]
 S.updateMatrixWorld(true)
 S.traverse(o=>{
  if(!o.isMesh||space.known.has(o)||o.isBatchedMesh||o.isSkinnedMesh||!o.geometry?.attributes.position||o.geometry.isInstancedBufferGeometry||skip.test(o.name)||!o.visible)return
  space.known.add(o)
  for(let p=o;p;p=p.parent)if(p.userData.sharedTrackAsset||p.userData.sharedTrackGeometry||p.userData.isCar)return
  const mat=Array.isArray(o.material)?o.material[0]:o.material;if(!mat||mat.blending===T.AdditiveBlending||mat.transparent&&mat.opacity<.95||mat.isShaderMaterial)return
  const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox.clone().applyMatrix4(o.matrixWorld)
  if(o.isInstancedMesh){if(o.name||o.count!==o.instanceMatrix.count||!o.count||o.count>6000)return;todo.push([o,true]);return}
  if(b.max.y<.9||b.max.x-b.min.x>3000||b.max.y-b.min.y>300)return
  todo.push([o,false])})
 for(const [o,many]of todo){
  const mark=(x,y,z)=>{if(y>.35&&y<450)space.marks.on.add(Marks.key(Math.floor(x*2),Math.floor(y*2),Math.floor(z*2)))}
  if(many)for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);yield* walk(o.geometry,m,.4,120,mark,true);if(i%12===11)yield}
  else{const p=o.geometry.index?.count??o.geometry.attributes.position.count;if(p>400000)continue;yield* walk(o.geometry,o.matrixWorld,.4,120,mark,true)}
  yield
 }
}

// ---- the arm the race camera hangs on.  It gives way when something solid is behind the car, and comes back slowly.
const RISE=[0,.25,.45,.65,.9]              // how far it may climb instead, radians
const FEEL=[[.13,.24],[.3,.52],[.52,.78]] // feelers to both sides: angle, and how little a wall there counts. They let the arm shorten before the wall is reached
export function boom(){
 let long=1,up=0,goal=0,x=0,z=0
 const at=new T.Vector3(),want=new T.Vector3(),aim=new T.Vector3(),was=new T.Quaternion()
 // C: the camera where it would like to be.  car: x, z and the height of its roof.  look: what it looks at, if the picture has to be aimed again
 return (space,C,cx,cy,cz,dt,look)=>{
  if(!space?.ready)return false
  want.copy(C.position);const dx=want.x-cx,dy=want.y-cy,dz=want.z-cz,flat=Math.hypot(dx,dz)||1e-3,L=Math.hypot(flat,dy),tilt=Math.atan2(dy,flat),k=Math.min(dt||0,.05)
  if(Math.hypot(cx-x,cz-z)>25){long=1;up=goal=0}x=cx;z=cz                  // the car was put somewhere else
  const go=(a,side=0)=>{const e=Math.min(1.45,tilt+a),c=Math.cos(e)*L/flat,s=Math.sin(side),q=Math.cos(side);at.set(cx+(dx*q-dz*s)*c,cy+Math.sin(e)*L,cz+(dx*s+dz*q)*c)}
  const soon=a=>{let f=1;for(const [w,m]of FEEL)for(const s of[-w,w]){go(a,s);const h=space.reach(cx,cy,cz,at.x,at.y,at.z,.3,HARD);if(h<1)f=Math.min(f,h+(1-h)*m)}return f}
  const free=a=>{go(a);let f=space.reach(cx,cy,cz,at.x,at.y,at.z,.32,HARD);
   // not inside a pole or a crown either: a little nearer, until the place is empty
   for(let i=0;i<12&&f*L>1.8&&space.hit(cx+(at.x-cx)*f,cy+(at.y-cy)*f,cz+(at.z-cz)*f,.28,THIN|LEAF);i++)f-=.3/L
   return f}
  const straight=free(0)
  let near=soon(0)
  if(straight>.999&&near>.999&&long>.999&&up<.004){long=1;up=goal=0;return false}
  // the lowest way that leaves room enough; the present one is kept as long as it is about as good
  let best=0,most=-1;for(const a of RISE){const f=a?free(a):straight,s=Math.min(f*L,4.8)-a*1.25+(a===goal?.3:0);if(s>most+.01){most=s;best=a}if(!a&&f>.97)break}
  goal=best;up+=(goal-up)*(1-Math.exp(-6*k))
  if(up>.02)near=soon(up)
  const f=free(up),to=Math.min(f,near);long+=(to-long)*(1-Math.exp(-(to<long?9:2.2)*k));if(long>f)long=f
  go(up);C.position.set(cx+(at.x-cx)*long,cy+(at.y-cy)*long,cz+(at.z-cz)*long)
  C.fov+=13*(1-long)
  // The nearer, the more it looks at the car itself; the turn grows with it, so nothing jumps.
  if(look){const w=Math.max(.14,Math.min(1,long*1.15-up*.8-.1));aim.set(cx+(look.x-cx)*w,cy-.35+(look.y-cy+.35)*w,cz+(look.z-cz)*w);was.copy(C.quaternion);C.lookAt(aim);C.quaternion.slerp(was,1-Math.min(1,(1-long)*4+up*3))}
  return true
 }
}
