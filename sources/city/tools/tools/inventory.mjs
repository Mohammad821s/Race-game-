// what stands on each track: node inventory.mjs 0,1,2   (env PORT)
import {track} from './track.mjs'
for(const i of process.argv[2].split(',').map(Number)){
 const g=await track(i,{quality:'High',width:800,height:450}).catch(e=>{console.log('ERR',i,e.message.slice(0,300));return null});if(!g)continue
 try{const r=await g.page.evaluate(()=>{const {scene:S,T}=window.__race.display.dbg;S.updateMatrixWorld(true);const out={},m=new T.Matrix4(),b=new T.Box3()
  S.traverse(o=>{if(!o.isMesh||!o.geometry)return;let p=o,path=[];while(p&&p!==S){path.unshift(p.name||p.type);p=p.parent}const key=path.join('/')
   const geo=o.geometry;if(!geo.boundingBox)geo.computeBoundingBox();const n=o.isBatchedMesh?o.instanceCount??o._instanceInfo?.length:o.isInstancedMesh?o.count:1;let top=-1e9,low=1e9,wide=0
   const one=()=>{top=Math.max(top,b.max.y);low=Math.min(low,b.min.y);wide=Math.max(wide,b.max.x-b.min.x,b.max.z-b.min.z)}
   if(o.isBatchedMesh){b.copy(o.boundingBox||(o.computeBoundingBox(),o.boundingBox));one()}else if(o.isInstancedMesh)for(let k=0;k<Math.min(n,400);k++){o.getMatrixAt(k,m);b.copy(geo.boundingBox).applyMatrix4(m).applyMatrix4(o.matrixWorld);one()}else{b.copy(geo.boundingBox).applyMatrix4(o.matrixWorld);one()}
   const e=out[key]||={meshes:0,n:0,cap:0,low:1e9,top:-1e9,wide:0};e.meshes++;e.n+=n;e.cap+=o.isInstancedMesh?o.instanceMatrix.count:1;e.low=Math.min(e.low,low);e.top=Math.max(e.top,top);e.wide=Math.max(e.wide,wide)})
  const U=S.userData;return {out,solids:(U.solids||[]).map(s=>[s.name||'',s.width,s.spots.length]),blocks:(U.blocks||[]).length,name:JSON.parse(localStorage.rushTour).track}})
  console.log('== track',i,'solids',JSON.stringify(r.solids),'blocks',r.blocks);for(const [k,e]of Object.entries(r.out))if(e.top-e.low>1)console.log(' ',k.slice(0,60).padEnd(60),'n',e.n,'/',e.cap,'y',e.low.toFixed(1),e.top.toFixed(1),'wide',e.wide.toFixed(0))
 }catch(e){console.log('ERR',i,e.message.slice(0,500))}finally{await g.close()}}
