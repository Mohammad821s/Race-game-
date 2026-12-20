// Is everything that grows and stands along the tracks still there? Eight places round every track, day and night, every tier.
// In each place the same frame is drawn again without the plants, the buildings, the mountains and the small things: the pixels that
// change are the ones they fill. Used by perf.mjs scenery, compared with scenery.json (the last release that was looked at).
import fs from 'node:fs'
import path from 'node:path'
import {open,race,tick,hold,sharp,CLEAR} from './kit.mjs'
export const KINDS=['plants','buildings','mountains','props'],SPOTS=8
// [names, what it draws] of one track, light and tier. folder: pictures go there.
export async function survey(browser,server,{track,quality,light,device='phone',folder=null}){
 const o=await open(browser,server,{device,quality,light,query:CLEAR,track,car:track>5?27:0,count:2}),p=o.page
 try{
  await hold(p);await race(p);await tick(p,10)
  await p.evaluate(spots=>{
   const R=__race.display.dbg.R,S=__race.display.dbg.scene,{at,length}=window.__c
   const kind=o=>{let q=o;while(q.parent&&q.parent!==S)q=q.parent;const n=q.name||''
    return n.startsWith('flora ')?'plants':/cliff|mountainside|boulder|rock_face|^stones/.test(n)?'mountains':/^(Lamp01|lantern|beds|bed lights)/.test(n)?'props':n||q.userData.sharedTrackGeometry?'buildings':null}
   const draw=R.renderBufferDirect;let tally=null
   R.renderBufferDirect=function(c,s,g,m,o,b){const r=R.info.render,a=r.calls,t=r.triangles;draw.call(R,c,s,g,m,o,b);const k=tally&&kind(o);if(k){tally[k].calls+=r.calls-a;tally[k].tris+=r.triangles-t}}
   const read=()=>{const gl=R.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,b=new Uint8Array(w*h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b);R.resetState();return b}
   window.__survey=i=>{
    const d=length*i/spots+3,q=at(d),me=__race.all[0];me.x=q.x;me.z=q.z;me.a=q.a;me.s=d
    window.__shot=C=>{const s=Math.sin(q.a),c=Math.cos(q.a);C.position.set(q.x,4,q.z);C.lookAt(q.x+s*20,5,q.z-c*20);C.fov=62;C.updateProjectionMatrix();C.updateMatrixWorld()}
    __tick();__tick()
    tally=Object.fromEntries(['plants','buildings','mountains','props'].map(k=>[k,{calls:0,tris:0,px:0}]));__tick(0);const out=tally;tally=null
    const url=R.domElement.toDataURL('image/png'),full=read()
    for(const k in out){
     const off=new Set;S.traverse(o=>{if(o.material&&kind(o)===k)for(const m of [].concat(o.material))if(m.visible){m.visible=false;off.add(m)}})
     if(!off.size)continue
     __tick(0);const b=read();for(const m of off)m.visible=true
     let n=0;for(let j=0;j<b.length;j+=4)if(Math.max(Math.abs(b[j]-full[j]),Math.abs(b[j+1]-full[j+1]),Math.abs(b[j+2]-full[j+2]))>6)n++
     out[k].px=+(n*400/b.length).toFixed(2)
    }
    return {url,out}
   }
  },SPOTS)
  const spots=[]
  for(let i=0;i<SPOTS;i++){const {url,out}=await p.evaluate(i=>__survey(i),i);spots.push(out);if(folder)fs.writeFileSync(path.join(folder,`${track} ${quality} ${light} ${i}.png`),Buffer.from(url.slice(22),'base64'))}
  // How many of each are planted, wherever the camera stands, and the kinds of picture they are drawn from.
  const planted=await p.evaluate(()=>{const n={};__race.display.dbg.scene.traverse(o=>{if(!o.isInstancedMesh&&!o.isBatchedMesh||!o.name||o.parent!==__race.display.dbg.scene)return;n[o.name]=Math.max(n[o.name]||0,o.isBatchedMesh?o.instanceCount??1:o.instanceMatrix.count)});return n})
  return {spots,planted,log:[...new Set(o.log)].filter(t=>!/KHR_parallel/.test(t))}
 }finally{await o.close()}
}
// What is gone or thinner, as lines of text. Pixels: in one place and over the whole lap; planted: every kind, every copy.
export function losses(was,now){
 const bad=[]
 for(const key in was){const a=was[key],b=now[key];if(!b)continue
  for(const n in a.planted)if((b.planted[n]??0)<a.planted[n])bad.push(`${key}: ${n} ${a.planted[n]} → ${b.planted[n]??0}`)
  for(const k of KINDS){
   const sum=s=>s.reduce((n,q)=>n+q[k].px,0)
   if(sum(b.spots)<sum(a.spots)*.97-.5)bad.push(`${key}: ${k} over the lap ${sum(a.spots).toFixed(1)} → ${sum(b.spots).toFixed(1)} % of a picture`)
   a.spots.forEach((s,i)=>{if(b.spots[i][k].px<s[k].px*.9-.4)bad.push(`${key} place ${i}: ${k} ${s[k].px} → ${b.spots[i][k].px} %`)})
  }
  if(b.log?.length)bad.push(key+': '+b.log[0].slice(0,200))
 }
 return bad
}
