// node who.mjs spot light x,y : hides one object after another and tells which one was painting that point
import {open,race,draw,put,cam,settle} from './game.mjs'
import {S,F} from './spots.mjs'
const [,,n,light,px]=process.argv,g=await open({light,quality:'High'})
try{await race(g.page);const f=F[n],s=S[n];await put(g.page,s||f.car);await cam(g.page,f?.e,f?.t,f?.fov);await draw(g.page,30);await settle(g.page);await draw(g.page,4)
 const [x,y]=px.split(',').map(Number)
 console.log(await g.page.evaluate(([x,y])=>{const {R,C,T,scene}=window.__race.display.dbg,rt=new T.WebGLRenderTarget(1600,900),b=new Uint8Array(4),look=()=>{R.setRenderTarget(rt);R.render(scene,C);R.readRenderTargetPixels(rt,x,899-y,1,1,b);R.setRenderTarget(null);return [...b].join()}
  const list=[];scene.traverseVisible(o=>{if(o.isMesh||o.isLine||o.isPoints||o.isSprite)list.push(o)});const was=look(),out=['base '+was]
  for(const o of list){o.visible=false;const c=look();o.visible=true;if(c!==was)out.push([o.name,o.type,o.material.type,o.material.name,o.material.color?.getHexString(),o.parent?.name,o.count,Object.keys(o.geometry.attributes).join('/'),c].join(' | '))}return out.slice(0,12).join('\n')},[x,y]))
}finally{await g.close()}
