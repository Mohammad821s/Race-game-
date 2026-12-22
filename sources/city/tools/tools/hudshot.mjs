// The display of the city at several window sizes, through the real page.  node hudshot.mjs <out> [phone,upright,pc,tablet]
import {open,race,settle,put} from './game.mjs'
const [out,which='phone,upright,pc,small']=process.argv.slice(2),base=+process.env.PORT||8371
const SIZE={phone:[844,390,1,2],upright:[390,844,1,2],pc:[1600,900,0,1],small:[667,375,1,2],tablet:[1024,768,1,1.5]}
await Promise.all(which.split(',').map(async(n,i)=>{const [width,height,m,dpr]=SIZE[n]
 const g=await open({port:base+i,light:process.env.L||'day',width,height,mobile:!!m,dpr,quality:m?'Performance':'High'}),p=g.page
 try{await race(p);await put(p,[8,30,0]);await settle(p);await p.evaluate(()=>{window.__hold=false})
  if(process.env.JS)await p.evaluate(process.env.JS)
  await p.waitForTimeout(+process.env.MS||900);await p.screenshot({path:`${out}_${n}.png`,timeout:60000});console.log(n,'ok')
 }catch(e){console.log(n,'ERR',e.message.slice(0,300))}finally{const l=g.log.filter(l=>!/sigmaRadians|X3577/.test(l));if(l.length)console.log(n,l.slice(0,4).join('\n').slice(0,900));await g.close()}}))
