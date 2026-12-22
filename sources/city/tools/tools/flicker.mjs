// Does anything flicker while driving? Time stands still, the car creeps 1 mm a picture; what is drawn properly changes evenly, two faces in one place jump to and fro.
// node tools/flicker.mjs <out folder> <phone|high> <light> [a spot every so many metres=60] [part/of]
import fs from 'node:fs'
import {open,race,draw,put,settle} from './game.mjs'
const [,,out='tmp/flicker',prof='high',light='day',every='60',part='0/1']=process.argv,ph=prof==='phone',[pi,pn]=part.split('/').map(Number)
fs.mkdirSync(out,{recursive:true})
const g=await open({light:/night/.test(light)?'night':/sunset/.test(light)?'sunset':'day',rain:/rain/.test(light)?.75:undefined,quality:process.env.Q||(ph?'Performance':'High'),width:ph?844:1280,height:ph?390:720,dpr:ph?2:1,mobile:ph,hook:()=>{const n=performance.now.bind(performance);window.__still=null;performance.now=()=>window.__still??n()}})
const list=[]
try{
 await race(g.page)
 // along every lane of the map, a spot each so many metres, both ways in turn
 const V=await g.page.evaluate(step=>{
  const {Z}=window.__zone,out=[];let flip=0
  const near=(x,z,a)=>out.some(o=>Math.hypot(o[0]-x,o[1]-z)<step*.62&&Math.abs(Math.cos((o[2]-a)*Math.PI/180))>.8)
  for(const e of Z.graph.e){
   const p=e[4];let total=0;const L=[0];for(let i=1;i<p.length;i++)L.push(total+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]))
   if(total<9)continue
   const n=Math.max(1,Math.round(total/step))
   for(let k=0;k<n;k++){
    const s=total*(k+.35)/n;let i=1;while(i<p.length-1&&L[i]<s)i++
    const t=(s-L[i-1])/(L[i]-L[i-1]||1),x=p[i-1][0]+(p[i][0]-p[i-1][0])*t,z=p[i-1][1]+(p[i][1]-p[i-1][1])*t
    let a=Math.atan2(p[i][0]-p[i-1][0],-(p[i][1]-p[i-1][1]))*180/Math.PI;if(flip++&1)a+=180;a=((a+540)%360)-180
    if(!near(x,z,a))out.push([+x.toFixed(1),+z.toFixed(1),Math.round(a)])
   }
  }
  out.sort((a,b)=>Math.floor((a[1]+400)/130)-Math.floor((b[1]+400)/130)||a[0]-b[0])
  return out
 },+every)
 if(process.env.SPOT)V.splice(0,V.length,...process.env.SPOT.split(' ').map(s=>s.split(',').map(Number)))
 let n=0;console.log('views',V.length)
 await g.page.evaluate(()=>{
  const {R,C}=window.__race.display.dbg,gl=R.getContext()
  window.__see=()=>{const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,b=new Uint8Array(w*h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b);return {w,h,b}}
  window.__creep=(x,z,a,step,shots)=>{const r=window.__race,p=r.currentProfile(),b=r.all[0],s=Math.min(devicePixelRatio,p.scale,Math.sqrt(p.pixels/(innerWidth*innerHeight))),W=Math.round(innerWidth*s),H=Math.round(innerHeight*s),F=[];window.__still=performance.now()
   for(let k=0;k<shots;k++){Object.assign(b,{x:x+Math.sin(a)*step*k,z:z-Math.cos(a)*step*k,a,v:0,vx:0,vz:0});r.display.drive(r.all,1e-6,W,H,null,p,0);F.push(window.__see())}
   window.__still=null;const {w,h}=F[0],B=16,cw=w/B|0,ch=h/B|0,sum=new Float32Array(cw*ch)
   for(let k=1;k<shots-1;k++){const a0=F[k-1].b,a1=F[k].b,a2=F[k+1].b;for(let j=0;j<ch*B;j++)for(let i=0;i<cw*B;i++){const o=(j*w+i)*4;sum[(j/B|0)*cw+(i/B|0)]+=Math.abs(a0[o]-2*a1[o]+a2[o])*.3+Math.abs(a0[o+1]-2*a1[o+1]+a2[o+1])*.6+Math.abs(a0[o+2]-2*a1[o+2]+a2[o+2])*.1}}
   const top=[];for(let q=0;q<sum.length;q++)top.push([sum[q]/(B*B*2*(shots-2)),q%cw,ch-1-(q/cw|0)]);top.sort((a,b)=>b[0]-a[0]);window.__frames=F
   return {top:top.slice(0,6).map(t=>[+t[0].toFixed(1),t[1]*B+8,t[2]*B+8]),mean:+(sum.reduce((a,b)=>a+b,0)/sum.length/(B*B*2*(shots-2))).toFixed(2),w,h}}
  window.__cut=(px,py,r)=>{const F=window.__frames,c=document.createElement('canvas');c.width=r*2*3+8;c.height=r*2;const x=c.getContext('2d');for(let k=0;k<3;k++){const {w,h,b}=F[k],im=x.createImageData(r*2,r*2);for(let j=0;j<r*2;j++)for(let i=0;i<r*2;i++){const X=Math.min(w-1,Math.max(0,px-r+i)),Y=Math.min(h-1,Math.max(0,h-1-(py-r+j))),o=(Y*w+X)*4,q=(j*r*2+i)*4;im.data[q]=b[o];im.data[q+1]=b[o+1];im.data[q+2]=b[o+2];im.data[q+3]=255}x.putImageData(im,k*(r*2+4),0)}return c.toDataURL('image/jpeg',.9)}
 })
 for(const v of V){if(n++%pn!==pi)continue
  const [x,z,deg]=v;await put(g.page,[x,z,deg]);await draw(g.page,14);await settle(g.page,4000);await draw(g.page,4)
  const r=await g.page.evaluate(([x,z,a,s])=>window.__creep(x,z,a,s,5),[x,z,deg*Math.PI/180,+(process.env.STEP||.001)])
  list.push({x,z,deg,...r})
  if(process.env.SAVE){for(let k=0;k<5;k++){const u=await g.page.evaluate(k=>{const {w,h,b}=window.__frames[k],c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h);for(let j=0;j<h;j++)im.data.set(b.subarray((h-1-j)*w*4,(h-j)*w*4),j*w*4);for(let i=3;i<im.data.length;i+=4)im.data[i]=255;x.putImageData(im,0,0);return c.toDataURL('image/png')},k);fs.writeFileSync(`${out}/f_${Math.round(x)}_${Math.round(z)}_${k}.png`,Buffer.from(u.split(',')[1],'base64'))}}
  if(r.top[0][0]>+(process.env.MIN||9)){const u=await g.page.evaluate(([x,y])=>window.__cut(x,y,90),[r.top[0][1],r.top[0][2]]);fs.writeFileSync(`${out}/${String(Math.round(r.top[0][0]*10)).padStart(4,'0')}_${Math.round(x)}_${Math.round(z)}_${Math.round(deg)}.jpg`,Buffer.from(u.split(',')[1],'base64'))}
 }
}catch(e){console.log('ERR',e.message.slice(0,600))}finally{await g.close()}
list.sort((a,b)=>b.top[0][0]-a.top[0][0]);fs.writeFileSync(`${out}/list_${pi}.json`,JSON.stringify(list))
console.log(prof,light,list.length,'spots; worst block each:',list.slice(0,14).map(l=>`${l.top[0].join(',')} @${l.x.toFixed(0)},${l.z.toFixed(0)},${l.deg.toFixed(0)}`).join('  '))
const q=list.map(l=>l.top[0][0]).sort((a,b)=>a-b);console.log('median worst',q[q.length>>1],'p90',q[Math.floor(q.length*.9)],'over 9:',q.filter(v=>v>9).length)
