// node flytest.mjs city|0|1…  : the drone's own rules (photo.js travel) flown in random directions; every flight is checked with rays against the real meshes. Also the intro flight.
import {track} from './track.mjs'
import {open,race,draw,settle,put} from './game.mjs'
const CITY=[[48,4,-90],[-52,-52,-60],[190,-14,80],[30,246,65],[-462,117,-10],[218,177,-104]]
// the page forgets the shapes of the houses once they are on the graphics card (tokyo.js, handOver); a test that measures them keeps them
const KEEP=[{file:'zone/tokyo.js',from:'a.onUpload(up);return m}',to:'0;return m}'}]
for(const id of process.argv[2].split(',')){
 const city=id==='city',t0=Date.now(),g=city?await open({patch:KEEP,quality:'High',width:480,height:270}):await track(+id,{quality:'High',width:480,height:270});let sum={flights:0,stopped:0,through:0},names={},intro=''
 try{
  if(city)await race(g.page)
  else intro=await g.page.evaluate(async()=>{const R=window.__race,D=R.display.dbg,sp=D.scene.userData.space,c=await import('/circuit.js'),bad=[];for(let i=0;i<3;i++)sp.read(D.scene,c.buildings,0,true);for(let i=0;i<=200;i++){R.display.intro(i/200);R.display.drive(R.all,1/20,480,270,null,R.currentProfile(),0);const p=D.C.position;if(sp.hit(p.x,p.y,p.z,.15))bad.push([i/200,...p.toArray().map(v=>+v.toFixed(1))])}R.display.intro(null);return 'intro inside '+bad.length+(bad.length?' '+JSON.stringify(bad.slice(0,6)):'')})
  await draw(g.page,10)
  const places=city?CITY:await g.page.evaluate(async()=>{const c=await import('/circuit.js'),L=c.length;return [.02,.25,.5,.75].map(f=>{const p=c.at(L*f,0);return [p.x,p.z,p.a*180/Math.PI]})})
  for(const p of places){await put(g.page,p);await draw(g.page,30);if(city)await settle(g.page)
   const r=await g.page.evaluate(async([city,seed])=>{const R=window.__race,D=R.display.dbg,{T}=D,S=D.scene,ph=R.display.photo;ph.open(R.all);S.updateMatrixWorld(true)
    const car=R.all[0],ray=new T.Raycaster(),out={flights:0,stopped:0,through:0,names:{}},rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,meshes=[];ray.layers.enableAll()
    S.traverseVisible(o=>{if(!o.isMesh||/^(flora|sky|stones|beds|bed lights)|^zone (paint|shade|wires|ground|road)/.test(o.name)||o.geometry?.isInstancedBufferGeometry)return;for(let p=o;p;p=p.parent)if(p.userData.isCar||p.userData.sharedTrackAsset||!p.visible)return;const m=Array.isArray(o.material)?o.material[0]:o.material;if(m.isShaderMaterial||m.blending===T.AdditiveBlending)return;if(!o.isInstancedMesh&&!o.isBatchedMesh){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const b=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);if(b.max.y-b.min.y<.5||b.max.x-b.min.x>2500)return}m.side=T.DoubleSide;if(o.isInstancedMesh)o.computeBoundingSphere();meshes.push(o)})
    for(let n=0;n<70;n++){let x=car.x+(rnd()-.5)*50,z=car.z+(rnd()-.5)*50,y=ph.over(x,z)+1+rnd()*(city?25:9);if(ph.blocked(x,y,z))continue
     const a=rnd()*6.283,e=(rnd()-.45)*.9,d=[Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)],from=new T.Vector3(x,y,z);let gone=0;while(gone<70&&!ph.blocked(x+d[0]*.35,y+d[1]*.35,z+d[2]*.35)){x+=d[0]*.35;y+=d[1]*.35;z+=d[2]*.35;gone+=.35}
     out.flights++;if(gone<70)out.stopped++;if(gone<.5)continue;ray.set(from,new T.Vector3(...d));ray.far=gone;ray.near=0;const h=ray.intersectObjects(meshes,false).filter(q=>q.object.count!==0)[0];if(h){out.through++;const k=(h.object.name||h.object.geometry.type)+' '+h.point.toArray().map(v=>v.toFixed(0)).join(',');out.names[k]=(out.names[k]||0)+1}}
    ph.close();return out},[city,Math.abs(Math.round(p[0]*31+p[1]*17))+7])
   sum.flights+=r.flights;sum.stopped+=r.stopped;sum.through+=r.through;for(const k in r.names)names[k]=(names[k]||0)+r.names[k]}
  console.log('==',id,((Date.now()-t0)/1000).toFixed(0)+'s',JSON.stringify(sum),JSON.stringify(names).slice(0,900),intro)
  const bad=[...new Set(g.log)].filter(l=>!/sigmaRadians|X3577|^log zone/.test(l)).join('\n').slice(0,500);if(bad)console.log(bad)
 }catch(e){console.log('ERR',id,e.message.slice(0,700))}finally{await g.close()}}
