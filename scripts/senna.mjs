// New McLaren Senna (Black Snow, CC BY 4.0): one mesh per material for the body, each wheel and the steering wheel.
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
const L='D:/Projects/_lod-tools/node_modules/',imp=async p=>import(pathToFileURL(createRequire(L+'x.js').resolve(p)).href)
const {NodeIO,Document}=await imp('@gltf-transform/core'),{ALL_EXTENSIONS,KHRMaterialsClearcoat}=await imp('@gltf-transform/extensions'),F=await imp('@gltf-transform/functions'),{MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier}=await imp('meshoptimizer')
await MeshoptEncoder.ready;await MeshoptSimplifier.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
// name: colour, metal, rough (the export lost the surface maps, everything was a perfect mirror)
const look={a_carbon:[[.018,.019,.021],.25,.36],senna_raceparts:[[.022,.022,.024],.2,.5],blacksenna:[[.02,.02,.02],.2,.5],scintilla_engine:[[.03,.03,.03],.5,.5],scintilla_main:[[.025,.025,.025],.4,.55],skidplate:[[.03,.03,.03],.2,.6],senna_chrome:[[.42,.42,.43],.95,.3],material:[[.02,.02,.02],.3,.5],intbadges:[[.5,.5,.5],.9,.35],stitching:[[0,.1,.8],.1,.6],'amdb11_misc_chrome.002':[[.2,.2,.2],.9,.4],'amdb11_brake.002':[[.2,.2,.2],.85,.38],'amdb11_caliper.002':[[.62,0,0],.3,.35],'mirror.004':[[.75,.75,.78],1,.05],signal_L:[[.1,.1,.1],.2,.4],dot1:[[.12,.12,.12],.5,.4],a_intscreen2:[[.01,.01,.015],.1,.15],senna_glass:[[.05,.055,.06],0,.06],rim:[[.05,.05,.055],.85,.34]}
for(const [dir,ratio,error] of [['fleet',.42,.0012],['fleet-hq',1,0]]){
 const s=await io.read('dl/senna-new.glb'),root=s.getRoot(),groups=new Map()
 const put=(key,p)=>{if(!groups.has(key))groups.set(key,[]);groups.get(key).push(p)}
 const scene=root.listScenes()[0],mats=new Map(root.listMaterials().map(m=>[m.getName(),m]))
 const clone=(from,name)=>{if(!mats.has(name)){const m=mats.get(from).clone().setName(name);mats.set(name,m)}return mats.get(name)}
 const prims=[]
 scene.traverse(n=>{const mesh=n.getMesh();if(!mesh)return
  let a=n;const names=[];while(a&&a.getName){names.push(a.getName());a=a.getParentNode?.()}
  const path=names.join('/')
  if(/seat_FL_stig/.test(path)||(/euansenna_display/.test(path)&&!/euansenna_displayN/.test(path)))return
  for(const p of mesh.listPrimitives())prims.push({p,path,M:n.getWorldMatrix()})})
 // the axles: the middle of each tyre
 const wheels=[]
 for(const q of prims)for(const a of q.p.listAttributes())0
 for(const q of prims){const c=q.p.clone();for(const sem of c.listSemantics()){if(sem!=='POSITION'&&sem!=='NORMAL')c.setAttribute(sem,null);else c.setAttribute(sem,c.getAttribute(sem).clone())}
  c.setIndices(c.getIndices().clone());F.transformPrimitive(c,q.M);q.c=c
  const A=c.getAttribute('POSITION');q.min=A.getMinNormalized([]);q.max=A.getMaxNormalized([])
  if(c.getMaterial().getName()==='Scene_-_Root.002')wheels.push({x:(q.min[0]+q.max[0])/2,y:(q.min[1]+q.max[1])/2,z:(q.min[2]+q.max[2])/2})}
 const near=q=>wheels.findIndex(w=>Math.sign(w.x)===Math.sign(q.min[0]+q.max[0])&&Math.abs(w.z-(q.min[2]+q.max[2])/2)<.4)
 for(const q of prims){const name=q.c.getMaterial().getName()
  if(/wheel1paint/.test(q.path)||name==='Scene_-_Root.002'){if(name==='senna_raceparts')q.c.setMaterial(clone('senna_raceparts','rim'));put('wheel'+near(q),q.c)}
  else if(/brakedisc/.test(q.path)){const k=near(q),w=wheels[k]
   if(name==='amdb11_caliper.002'){put('body',q.c);continue}
   // discs spin, pads and caliper bolts stay: by loose piece, how far it reaches from the axle
   const pos=q.c.getAttribute('POSITION'),idx=[...q.c.getIndices().getArray()],par=new Map(),key=i=>pos.getElement(i,[]).map(v=>Math.round(v*1e4)).join()
   const ids=new Map(),id=i=>{const s=key(i);if(!ids.has(s))ids.set(s,ids.size);return ids.get(s)},up=[];const find=i=>{up[i]??=i;while(up[i]!==i)i=up[i]=up[up[i]]??up[i];return i}
   for(let i=0;i<idx.length;i+=3){const [a,b,c]=[id(idx[i]),id(idx[i+1]),id(idx[i+2])];up[find(a)]=find(b);up[find(b)]=find(c)}
   const reach=new Map();for(const i of idx){const e=pos.getElement(i,[]),f=find(id(i)),r=reach.get(f)||{far:0,y0:9,y1:-9,z0:9,z1:-9};r.far=Math.max(r.far,Math.hypot(e[1]-w.y,e[2]-w.z));r.y0=Math.min(r.y0,e[1]);r.y1=Math.max(r.y1,e[1]);r.z0=Math.min(r.z0,e[2]);r.z1=Math.max(r.z1,e[2]);reach.set(f,r)}
   const spin=f=>{const r=reach.get(f);return r.far<.118||Math.hypot((r.y0+r.y1)/2-w.y,(r.z0+r.z1)/2-w.z)<.012},split=[[],[]]
   for(let i=0;i<idx.length;i+=3)split[spin(find(id(idx[i])))?0:1].push(idx[i],idx[i+1],idx[i+2])
   if(dir==='fleet')console.log(name,k,'spin',split[0].length/3,'still',split[1].length/3)
   for(const [j,part] of split.entries())if(part.length){const c=q.c.clone();for(const sem of c.listSemantics())c.setAttribute(sem,c.getAttribute(sem).clone());c.setIndices(s.createAccessor().setType('SCALAR').setArray(new Uint32Array(part)).setBuffer(root.listBuffers()[0]));put(j?'body':'wheel'+k,c)}}
  else if(/euansenna_steer(?!ingrack)/.test(q.path))put('helm',q.c)
  else{
   // lamps get names of their own: front units, tail strips. The small bits in the cabin stay plain silver.
   if(name==='euansenna_headlight')q.c.setMaterial(clone(name,/flank_hardtop/.test(q.path)?'senna__tail':/headlight_[LR]/.test(q.path)?'senna_headlamp':'silver'))
   if(name==='a_red')q.c.setMaterial(clone(name,'senna_reflector'))
   if(name==='senna_glass'&&/headlight/.test(q.path))q.c.setMaterial(clone(name,'senna_lens'))
   put('body',q.c)}
 }
 for(const n of scene.listChildren())n.dispose();for(const m of root.listMeshes())m.dispose()
 for(const [g,list] of [...groups].sort(([a],[b])=>a<b?-1:1)){
  const node=s.createNode(g),by=new Map();scene.addChild(node)
  for(const p of list){const m=p.getMaterial();if(!by.has(m))by.set(m,[]);by.get(m).push(p)}
  for(const [m,ps] of by){const n=g+'_'+m.getName();node.addChild(s.createNode(n).setMesh(s.createMesh(n).addPrimitive(ps.length>1?F.joinPrimitives(ps):ps[0])))}
 }
 for(const m of root.listMaterials()){const k=m.getName(),v=look[k]||(k==='senna_lens'?[[.8,.8,.8],0,.05]:k==='silver'?[[.5,.5,.5],.8,.35]:/__tail/.test(k)?[[.45,.01,.01],.1,.3]:k==='senna_headlamp'?[[.75,.75,.78],.6,.2]:null)
  if(v)m.setBaseColorFactor([...v[0],k==='senna_glass'?.34:k==='senna_lens'?.12:1]).setMetallicFactor(v[1]).setRoughnessFactor(v[2])
  if(k==='sennapaint')m.setBaseColorFactor(mats.get('sennapaintmain').getBaseColorFactor())
  if(/sennapaint/.test(k))m.setMetallicFactor(.5).setRoughnessFactor(.35)
  if(k==='senna_lens')m.setAlphaMode('BLEND')
  if(k!=='sennapaintmain'&&k!=='sennapaint'){m.setExtension('KHR_materials_clearcoat',null)}
  m.setExtension('KHR_materials_specular',null)}
 await s.transform(F.dedup(),F.prune({keepAttributes:true}),F.weld())
 if(ratio<1)for(const m of root.listMeshes())for(const p of m.listPrimitives())if(!/^(body_senna_chrome|.*intbadges|body_senna__tail|body_senna_headlamp|body_a_red)$/.test(m.getName())){F.simplifyPrimitive(p,{simplifier:MeshoptSimplifier,ratio,error});if(p.getIndices().getCount()===0){p.dispose();if(!m.listPrimitives().length)m.dispose()}else F.compactPrimitive(p)}
 await s.transform(F.prune({keepAttributes:true}))
 let t=0;for(const m of root.listMeshes())for(const p of m.listPrimitives())t+=p.getIndices().getCount()/3
 await s.transform(F.meshopt({encoder:MeshoptEncoder,level:'high'}))
 const b=await io.writeBinary(s);fs.writeFileSync('D:/Projects/Race-game-/dist/'+dir+'/mclaren-18-senna.glb',b);console.log(dir,b.length,'meshes',root.listMeshes().length,'tris',t)
}
