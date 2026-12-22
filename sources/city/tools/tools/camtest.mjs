// node camtest.mjs city|0,1,2…   : is everything tall solid, is the road free, does the race camera stay outside of things?   env PORT
import {track} from './track.mjs'
import {open,race,draw,settle} from './game.mjs'
// the page forgets the shapes of the houses once they are on the graphics card (tokyo.js, handOver); a test that measures them keeps them
const KEEP=[{file:'zone/tokyo.js',from:'a.onUpload(up);return m}',to:'0;return m}'}]
for(const id of process.argv[2].split(',')){
 const city=id==='city',t0=Date.now(),g=city?await open({patch:KEEP,quality:process.env.Q||'High',width:640,height:360}):await track(+id,{quality:process.env.Q||'High',width:640,height:360}).catch(e=>{console.log('ERR',id,e.message.slice(0,300));return null});if(!g)continue
 try{
  if(city){await race(g.page);await settle(g.page)}
  await g.page.evaluate(()=>{window.__race.display.intro?.(null)});await draw(g.page,20)
  const r=await g.page.evaluate(async city=>{
   const D=window.__race.display.dbg,{T}=D,S=D.scene,m=await import('/solid.js'),circuit=await import('/circuit.js'),out={}
   // 1. how long the index takes, step by step
   {const space=new m.Solids(),steps=[],t=performance.now();let was=performance.now();space.read(S,city?[]:circuit.buildings,0);for(;;){const d=space.work.next().done,n=performance.now();steps.push(n-was);was=n;if(d){space.work=null;break}}out.fill={ms:+(performance.now()-t).toFixed(0),steps:steps.length,longest:+Math.max(...steps).toFixed(1),over4:steps.filter(s=>s>4).length,things:space.count,cells:space.cells.size,marks:space.marks.on.size};window.__space=space}
   const space=S.userData.space;for(let i=0;i<3;i++)space.read(S,city?[]:circuit.buildings,0,true)
   // 2. is what one sees solid?  corners of all tall things near the car, by name
   const H=city?window.__zone.H:()=>0,v=new T.Vector3(),M=new T.Matrix4(),seen={};let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
   S.updateMatrixWorld(true)
   S.traverse(o=>{if(!o.isMesh||o.isBatchedMesh||!o.visible||!o.geometry?.attributes.position)return;for(let p=o;p;p=p.parent)if(p.userData.isCar||!p.visible||p.userData.sharedTrackAsset)return
    const mat=Array.isArray(o.material)?o.material[0]:o.material;if(mat.isShaderMaterial&&!/flora|imp/.test(o.name)||mat.blending===T.AdditiveBlending)return
    const p=o.geometry.attributes.position,n=o.isInstancedMesh?o.count:1,name=(o.name||'(no name)').replace(/ chunk.*/,'')+(o.isInstancedMesh?' *':'');if(!n||/^sky|^zone (road|ground|paint|shade|wires)/.test(o.name))return
    const e=seen[name]||={points:0,held:0};const b0=e.points,h0=e.held;setTimeout(()=>{},0);if(/^flora/.test(o.name)&&p.count<40)return
    for(let k=0;k<Math.min(400,o.isInstancedMesh?n*12:p.count);k++){const i=Math.floor(rnd()*p.count);v.fromBufferAttribute(p,i);if(o.isInstancedMesh){o.getMatrixAt(Math.floor(rnd()*n),M);v.applyMatrix4(M)}v.applyMatrix4(o.matrixWorld);if(!(v.y-H(v.x,v.z)>1.3)||v.y>400||Math.abs(v.x)>1500||Math.abs(v.z)>1500)continue;e.points++;if(space.hit(v.x,v.y,v.z,.34))e.held++}
    if(!o.name&&e.points-b0>5&&(e.held-h0)/(e.points-b0)<.6){const b=o.geometry.boundingBox||(o.geometry.computeBoundingBox(),o.geometry.boundingBox);(out.odd||=[]).push([o.type,o.geometry.type,n,o.isInstancedMesh?o.instanceMatrix.count:1,mat.type,mat.transparent?'transparent':'',(e.held-h0)+'/'+(e.points-b0),[b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z].map(v=>+v.toFixed(1)).join('x'),o.parent?.name||o.parent?.type].join(' '))}})
   out.seen=Object.fromEntries(Object.entries(seen).filter(([,e])=>e.points>5).map(([k,e])=>[k,[e.points,Math.round(e.held/e.points*100)]]))
   // 3. the way of the car: free, and the camera behind it outside of everything
   const arm=m.boom(),C=new T.PerspectiveCamera(),look=new T.Vector3(),blocked=[],st={steps:0,short:0,inside:0,leaf:0,least:9,jump:0,over:[0,0,0],ms:0,away:[]}
   const ride=(pts,wide)=>{ // pts: x,z,y; 60 pictures a second at 18 m/s
    let last=null,lastRel=null,yaw=null
    for(let i=0;i+1<pts.length;i++){const [ax,az,ay]=pts[i],[bx,bz,by]=pts[i+1],l=Math.hypot(bx-ax,bz-az),a=Math.atan2(bx-ax,-(bz-az));if(yaw===null)yaw=a
     for(let d=0;d<l;d+=.3){const f=d/l,x=ax+(bx-ax)*f,z=az+(bz-az)*f,y=ay+(by-ay)*f;yaw+=Math.atan2(Math.sin(a-yaw),Math.cos(a-yaw))*(1-Math.exp(-7/60))
      if(space.hit(x,y+.9,z,.6,m.HARD)&&blocked.length<4000)blocked.push([+x.toFixed(1),+z.toFixed(1)])
      const s=Math.sin(yaw),c=Math.cos(yaw);C.position.set(x-s*7.4,y+3.04,z+c*7.4);const wx=C.position.x,wy=C.position.y,wz=C.position.z;C.lookAt(look.set(x+s*7,y+.95,z-c*7))
      const t=performance.now();arm(space,C,x,y+1.2,z,1/60,look);st.ms+=performance.now()-t;st.steps++
      const q=C.position,dist=Math.hypot(q.x-x,q.y-y-1.2,q.z-z),rel=[q.x-x,q.y-y,q.z-z];if(dist<7.4)st.short++;st.least=Math.min(st.least,dist)
      if(space.hit(q.x,q.y,q.z,.12,m.HARD)){st.inside++;if(st.away.length<12)st.away.push([+x.toFixed(0),+z.toFixed(0),+dist.toFixed(1)])}else if(space.hit(q.x,q.y,q.z,.05))st.leaf++
      if(lastRel){const j=Math.hypot(rel[0]-lastRel[0],rel[1]-lastRel[1],rel[2]-lastRel[2]);if(j>st.jump)st.jump=j;if(j>.3)st.over[0]++;if(j>.8)st.over[1]++;if(j>2)st.over[2]++}lastRel=rel}}}
   if(city){const Z=window.__zone.Z,col=await import('/zone/collide.js');for(const w of Z.net){if(w.k==='motorway'||w.k==='ped')continue;for(const back of[0,1]){const c=back?w.c.slice().reverse():w.c,run=[];let part=[];for(const [x,z]of c){if(Math.abs(x)<590&&Math.abs(z)<370&&col.gap(x,z)>1)part.push([x,z,H(x,z)]);else{if(part.length>1)run.push(part);part=[]}}if(part.length>1)run.push(part);for(const p of run)ride(p)}}}
   else{const L=circuit.length||circuit.spline.getLength();for(const o of[0,-9,9])for(const dir of[1,-1]){const p=[];for(let d=0;d<L;d+=4){const q=circuit.at(dir>0?d:L-d,o);p.push([q.x,q.z,0])}ride(p)}}
   st.ms=+(st.ms/st.steps*1000).toFixed(1);st.jump=+st.jump.toFixed(2);st.least=+st.least.toFixed(2);out.blocked=[blocked.length,blocked.filter((_,i)=>i%Math.max(1,Math.floor(blocked.length/10))===0)];out.camera=st
   return out},city)
  console.log('==',id,((Date.now()-t0)/1000).toFixed(0)+'s','fill',JSON.stringify(r.fill));console.log('  solid %',Object.entries(r.seen).map(([k,[n,p]])=>k+' '+p).join(', '));if(r.odd)console.log('  odd',r.odd.slice(0,14).join(' | '));console.log('  road blocked at',JSON.stringify(r.blocked));console.log('  camera',JSON.stringify(r.camera))
  const bad=[...new Set(g.log)].filter(l=>!/sigmaRadians|X3577|^log zone/.test(l)).join('\n').slice(0,700);if(bad)console.log(bad)
 }catch(e){console.log('ERR',id,e.message.slice(0,900))}finally{await g.close()}}
