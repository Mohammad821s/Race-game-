// Driver's eye pictures along every street of the city. node tools/tour.mjs <light> <part> <parts> [step m]   env PORT Q ONLY=1,2,3
// pictures: shots/tour_<light>/NNN_x_z_a.jpg
import fs from 'node:fs'
import {open,race,draw,put,cam,settle} from './game.mjs'
const [light,part='0',parts='1',step='42']=process.argv.slice(2),dir='shots/tour_'+light;fs.mkdirSync(dir,{recursive:true})
const rain=/rain/.test(light)?.75:undefined,g=await open({light:/night/.test(light)?'night':/sunset/.test(light)?'sunset':'day',rain,quality:process.env.Q||'High',width:960,height:540})
try{
 await race(g.page)
 const views=await g.page.evaluate(step=>{
  const {Z}=window.__zone,out=[];let flip=0
  const near=(x,z,a)=>out.some(o=>Math.hypot(o[0]-x,o[1]-z)<step*.62&&Math.abs(Math.cos((o[2]-a)*Math.PI/180))>.8)
  for(const e of Z.graph.e){
   const p=e[4];let total=0;const L=[0];for(let i=1;i<p.length;i++)L.push(total+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]))
   if(total<9)continue
   const n=Math.max(1,Math.round(total/step))
   for(let k=0;k<n;k++){
    const s=total*(k+.5)/n;let i=1;while(i<p.length-1&&L[i]<s)i++
    const t=(s-L[i-1])/(L[i]-L[i-1]||1),x=p[i-1][0]+(p[i][0]-p[i-1][0])*t,z=p[i-1][1]+(p[i][1]-p[i-1][1])*t
    let a=Math.atan2(p[i][0]-p[i-1][0],-(p[i][1]-p[i-1][1]))*180/Math.PI;if(flip++&1)a+=180;a=((a+540)%360)-180
    if(!near(x,z,a))out.push([+x.toFixed(1),+z.toFixed(1),Math.round(a)])
   }
  }
  out.sort((a,b)=>Math.floor((a[1]+400)/130)-Math.floor((b[1]+400)/130)||a[0]-b[0])
  return out
 },+step)
 const only=process.env.ONLY?.split(',').map(Number)
 console.log('views',views.length)
 for(let i=0;i<views.length;i++){
  if(only?!only.includes(i):i%+parts!==+part)continue
  const [x,z,a]=views[i],r=a*Math.PI/180,f=`${dir}/${String(i).padStart(3,'0')}_${x}_${z}_${a}.jpg`
  await put(g.page,[x-Math.sin(r)*6,z+Math.cos(r)*6,a]);await cam(g.page,[x,2.4,z],[x+Math.sin(r)*30,3.6,z-Math.cos(r)*30],64);await draw(g.page,8);await settle(g.page,5000);await draw(g.page,6)
  const b=await g.page.evaluate(()=>{const r=window.__race;r.display.drive(r.all,1/60,window.innerWidth,window.innerHeight,null,r.currentProfile(),0);return r.display.dbg.R.domElement.toDataURL('image/jpeg',.9)});fs.writeFileSync(f,Buffer.from(b.split(',')[1],'base64'))
 }
}catch(e){console.log('ERR',e.message.slice(0,600))}
finally{const l=[...new Set(g.log)].filter(l=>!/sigmaRadians|X3577|log zone/.test(l)).join('\n').slice(0,1500);if(l)console.log(l);await g.close()}
