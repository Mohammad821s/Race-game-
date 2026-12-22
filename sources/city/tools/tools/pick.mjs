// node pick.mjs spot light x,y [x,y ...]  (picture 1600x900): what is drawn there
import {open,race,draw,put,cam,settle} from './game.mjs'
import {S,F} from './spots.mjs'
const [,,n,light,...px]=process.argv,g=await open({light,quality:'High'})
try{await race(g.page);const f=F[n],s=S[n];await put(g.page,s||f.car);await cam(g.page,f?.e,f?.t,f?.fov);await draw(g.page,30);await settle(g.page);await draw(g.page,4)
 for(const p of px){const [x,y]=p.split(',').map(Number);console.log(p,await g.page.evaluate(([x,y])=>{const {C,T,scene}=window.__race.display.dbg,r=new T.Raycaster();r.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),C);r.far=600
  const out=[];scene.traverseVisible(o=>{if(!o.isMesh||/ghost/.test(o.name)||!o.geometry?.attributes.position||o.material?.isShaderMaterial)return;try{const h=[];o.raycast(r,h);if(h.length){h.sort((a,b)=>a.distance-b.distance);out.push([h[0].distance,o.name,h[0].instanceId,h[0].point.toArray().map(v=>+v.toFixed(1)),o.material.name||o.material.type,h[0].uv?.toArray().map(v=>+v.toFixed(3)),h[0].face&&o.geometry.attributes.tone?[...o.geometry.attributes.tone.array.slice(h[0].face.a*4,h[0].face.a*4+4)]:null,o.material.color?.getHexString(),o.material.emissive?.getHexString()])}}catch{}})
  out.sort((a,b)=>a[0]-b[0]);return JSON.stringify(out.slice(0,3))},[x,y]))}
}finally{await g.close()}
