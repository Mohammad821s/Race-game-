import {D} from './distances.js'
import {bakeLit,cardField,meltSet,meltAt,partsOf} from './impostor.js'
import * as T from 'three'
import {GLTFLoader} from './GLTFLoader.js'
import {at,barriers,panel,buildings,bottles} from './circuit.js'
import {surface} from './texlib.js'
import {tallHaze} from './city.js'
import {day,decals,slices,meshes,cityReady,stripe} from './art.js'
export const bottleReady=new GLTFLoader().loadAsync('nitro.glb').then(({scene})=>{
 const bounds=new T.Box3().setFromObject(scene)
 const size=bounds.getSize(new T.Vector3())
 const center=bounds.getCenter(new T.Vector3())
 // Keep the pickup at the old bottle's scale and spin it around its center.
 const scale=1.6/size.y
 const bottle=new T.Group()
 scene.position.sub(center.multiplyScalar(scale))
 scene.scale.multiplyScalar(scale)
 scene.traverse(object=>{
  if(!object.isMesh||!object.material.isMeshStandardMaterial)return
  const material=object.material
  material.envMapIntensity=1.25
  material.emissive.setHex(0x49c8ff)
  material.emissiveMap=material.map
  material.emissiveIntensity=.22
 })
 bottle.add(scene)
 return bottle
})
// Tower facades for the track and the garage skyline: glass by day, lit rooms and neon by night.
export function towerGlass(night){
 const glass=new T.MeshStandardMaterial({vertexColors:true,roughness:.31,metalness:.32,side:T.DoubleSide,flatShading:true})
 glass.onBeforeCompile=s=>{
  tallHaze(s);s.uniforms.evening=night
  const varying='varying float towerSeed;varying vec3 blockLocal; varying vec3 blockWorld; varying float surfaceId;\n'
  s.vertexShader='attribute float surfaceKind;'+varying+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntowerSeed=modelMatrix[3].x;blockLocal=position;blockWorld=(modelMatrix*vec4(position,1.)).xyz;surfaceId=surfaceKind;')
  s.fragmentShader=varying+'uniform float evening;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float glazing=1.-step(.4,abs(surfaceId-1.));
   float trim=1.-step(.4,abs(surfaceId-2.));
   float metalTrim=step(2.6,surfaceId);
   vec2 axis=abs(dFdx(blockWorld.xz))+abs(dFdy(blockWorld.xz));
   float across=axis.x>axis.y?blockWorld.x:blockWorld.z;
   float storey=blockWorld.y/3.45;
   vec2 room=vec2(across*.43,storey);
   vec2 cell=fract(room);
   float floorSeed=fract(sin(floor(storey)*74.64+towerSeed*.81)*1845.24);
   float lampSeed=fract(sin(dot(floor(room),vec2(14.65,91.7)))*1456.15);
   float litRoom=smoothstep(.44,.55,lampSeed*.54+floorSeed*.65);
   float pane=smoothstep(.035,.095,cell.x)*smoothstep(.07,.15,cell.y)*(1.-smoothstep(.73,.88,cell.y));
   float edge=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
   vec3 tint=mix(vec3(.025,.065,.135),vec3(.14,.33,.47),blockLocal.y);
   vec3 sunset=mix(vec3(.36,.135,.084),vec3(.065,.18,.38),smoothstep(.04,.65,blockLocal.y));
   // Cyberpunk night: neon-tinted rooms in magenta, violet and cyan.
   vec3 interior=mix(mix(vec3(.95,.22,.72),vec3(.55,.3,1.),smoothstep(.3,.6,floorSeed)),vec3(.15,.85,1.),smoothstep(.62,.86,floorSeed));
   vec3 enamel=mix(vec3(.095,.54,.8),vec3(.91,.53,.25),step(.5,fract(towerSeed*.038)));
   vec3 afterDark=outgoingLight*.28+vec3(.007,.013,.034)+metalTrim*vec3(.03,.037,.065);
   afterDark+=glazing*(sunset*(.23+.64*edge)+litRoom*pane*interior*(.34+.85*cell.y));
   afterDark+=enamel*(trim*1.16+smoothstep(.965,.993,blockLocal.y)*.76);
   afterDark+=exp(-blockWorld.y*.32)*vec3(.62,.27,.086)*(.4+.5*pow(abs(cos(across*.44)),6.));
   // Neon: a bright band every few storeys and lit vertical edges, cyan or magenta per tower.
   vec3 neon=mix(vec3(0.,.95,1.),vec3(1.,.12,.75),step(.5,fract(towerSeed*.021)));
   float bandRow=step(.955,fract(storey/6.+fract(towerSeed*.07)));
   float column=step(.975,fract(across*.06+towerSeed*.013));
   float crown=smoothstep(.975,.995,blockLocal.y);
   afterDark+=neon*(bandRow*2.6+column*1.4*step(.4,fract(storey/2.))+crown*3.);
   outgoingLight=mix(outgoingLight*.86+glazing*(tint+edge*.31),afterDark,evening);
   #include <opaque_fragment>`)
 }
 // Concrete and steel trims take a photographed concrete surface (Poly Haven); glazing stays clean.
 surface(glass,'concrete_wall_006',.28,.55,'step(1.6,surfaceId)')
 return glass
}
export function raceDecor(S,pool,trees,renderer){
 const trackBuildings=buildings.slice(),trackBottles=bottles.slice()
 const verts=[],texcoords=[],indices=[]
 for(let side of [-1,1])for(const b of barriers){
  if(!b)continue
  const k=verts.length/3,index=stripe(b,side),[lo,h]=slices[index]
  for(let end of [-1,1]){
   const d=b.d+end*panel*.5
   const pos=at(d),f=at(d+.6),r=at(d-.6),a=Math.atan2(f.x-r.x,r.z-f.z)
   const x=pos.x+Math.cos(a)*side*12.23,z=pos.z+Math.sin(a)*side*12.23
   const u=(index===2?b.bend>0:side<0)?(end+1)*.5:(1-end)*.5
   for(let y of [0,1]){verts.push(x,y*1.24-.045,z);texcoords.push(.003+u*.994,1-(lo+h*(1-y))/724)}
  }
  indices.push(k,k+2,k+1,k+1,k+2,k+3)
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(texcoords,2));geo.setIndex(indices)
 const map=new T.Texture(decals);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;decals.decode().then(()=>map.needsUpdate=true)
 const ad=new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false,color:0xd6d8dd})
 S.add(new T.Mesh(geo,ad))
 const pickups=[],towers=[],night={value:0}
 const glass=towerGlass(night)
 // Split the promenade into small batches so hidden groves cost no triangles.
 const groves=[],foliage=[]
 const light=()=>{for(const m of foliage)m.emissive.set(day?0x000000:m.alphaTest?0x8aaf9c:0xffbc86)}
 let far=null
 if(trees.length)new GLTFLoader().load('palm.glb',({scene})=>{
  scene.traverse(node=>{
   if(!node.isMesh)return
   if(S.userData.disposed){
    node.geometry.dispose()
    node.material.map?.dispose()
    node.material.dispose()
    return
   }
   const mat=node.material
   mat.emissiveMap=mat.map;mat.map.anisotropy=4
   foliage.push(mat)
   for(let i=0;i<trees.length;i+=7){
    const group=trees.slice(i,i+7),inst=new T.InstancedMesh(node.geometry,mat,group.length)
    group.forEach((tree,j)=>inst.setMatrixAt(j,tree.matrix));inst.computeBoundingSphere()
    inst.castShadow=inst.receiveShadow=true;S.add(inst);groves.push([inst,group])
   }
  })
  // Far palms become pictures. While one melts into the other both are drawn.
  if(renderer&&!S.userData.disposed&&trees.length){
   light()
   const parts=partsOf(scene),baked=bakeLit(renderer,parts,{frames:16,size:128}),v=new T.Vector3()
   for(const tree of trees){
    v.copy(baked.foot).applyMatrix4(tree.matrix)
    tree.userData.spot={x:v.x,y:v.y,z:v.z,angle:tree.rotation.y,k:tree.scale.x,h:tree.scale.y,matrices:parts.map(q=>tree.matrix.clone().multiply(q.matrix))}
   }
   far={card:cardField(baked,trees.length),melt:meltSet(parts,trees.length)}
   for(const mesh of far.melt.meshes){foliage.push(mesh.material);mesh.castShadow=true}
   S.add(...far.card.meshes,...far.melt.meshes)
   for(const mesh of [...far.card.meshes,...far.melt.meshes])S.userData.warm?.(mesh)
   S.userData.impostorTargets=(S.userData.impostorTargets||[]).concat(baked.targets)
   ;(S.userData.rebake||=[]).push(baked.bake)
  }
 })
 cityReady.then(()=>{
  if(S.userData.disposed)return
  for(let b of trackBuildings){
   const g=meshes[b.type];if(!g)continue
   const dim=g.boundingBox.getSize(new T.Vector3())
   const o=new T.Mesh(g,glass);o.position.set(b.x,-.12,b.z);o.scale.set(2*b.w/dim.x,b.height/dim.y,2*b.h/dim.z);o.rotation.y=-b.a
   o.userData.sharedTrackGeometry=true
   o.castShadow=o.receiveShadow=true;S.add(o);towers.push(o)
  }
 })
 bottleReady.then(model=>{
  if(S.userData.disposed)return
  for(let p of trackBottles){
   const group=new T.Group(),can=model.clone()
   can.traverse(object=>{object.userData.sharedTrackAsset=true})
   group.add(can);can.scale.setScalar(1.16);can.rotation.z=-.17
   const aura=new T.Sprite(new T.SpriteMaterial({map:pool,color:0x1adfff,transparent:true,opacity:.46,blending:T.AdditiveBlending,depthWrite:false}))
   aura.scale.set(3.6,3.9,1);group.add(aura)
   const ring=new T.Mesh(new T.RingGeometry(.82,.91,36),new T.MeshBasicMaterial({color:0x5bf6ff,side:T.DoubleSide,toneMapped:false}))
   ring.rotation.x=-Math.PI/2;ring.position.set(p.x,.061,p.z)
   S.add(group,ring);pickups.push({p,group,ring,can,aura})
  }
 })
 return (driver,t)=>{
  light()
  for(const tree of trees)tree.userData.d=Math.hypot(tree.position.x-driver.x,tree.position.z-driver.z)
  for(const [mesh,group] of groves){
   let n=0,near=1e9
   for(const tree of group){
    near=Math.min(near,tree.userData.d)
    if(far?!meltAt(tree.userData.d,D.palm):tree.userData.d<D.scenery)mesh.setMatrixAt(n++,tree.matrix)
   }
   mesh.count=n;mesh.visible=n>0;mesh.castShadow=near<135
   if(n)mesh.instanceMatrix.needsUpdate=true
  }
  if(far){
   far.card.start();far.melt.start()
   for(const tree of trees){
    const gone=meltAt(tree.userData.d,D.palm);if(!gone)continue
    if(gone<1)far.melt.set(tree.userData.spot,gone,1)
    far.card.set(tree.userData.spot,gone,1)
   }
   far.card.done();far.melt.done()
  }
  night.value=day?0:1
  for(const o of towers)o.visible=(driver.x-o.position.x)**2+(driver.z-o.position.z)**2<D.towers**2
  for(const {p,group,ring,can,aura} of pickups){
   group.visible=ring.visible=driver.picked[p.i]<=0&&Math.hypot(p.x-driver.x,p.z-driver.z)<250
   group.position.set(p.x,1.55+.19*Math.sin(t*3+p.i),p.z)
   aura.material.opacity=(day?.24:.42)+.08*Math.sin(t*3+p.i)
   can.rotation.y=t*1.8+p.i
  }
 }
}
