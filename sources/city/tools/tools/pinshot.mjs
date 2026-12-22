// The pin and the way to it, by real taps: small map -> full map -> tap a place -> Drive.  node pinshot.mjs <out> [phone,upright,pc]
import {open,race,settle,put} from './game.mjs'
const [out,which='phone,upright']=process.argv.slice(2),base=+process.env.PORT||8375
const SIZE={phone:[844,390,1,2],upright:[390,844,1,2],pc:[1600,900,0,1],small:[667,375,1,2]}
await Promise.all(which.split(',').map(async(n,i)=>{const [width,height,m,dpr]=SIZE[n]
 const g=await open({port:base+i,light:process.env.L||'day',width,height,mobile:!!m,dpr,quality:m?'Performance':'High'}),p=g.page,wait=ms=>p.waitForTimeout(ms),pic=k=>p.screenshot({path:`${out}_${n}_${k}.png`,timeout:60000}),tap=(x,y)=>m?p.touchscreen.tap(x,y):p.mouse.click(x,y)
 try{await race(p);await put(p,[8,30,0]);await settle(p);await p.evaluate(()=>{window.__hold=false});await wait(700)
  const b=await p.locator('#map').boundingBox();await tap(b.x+b.width/2,b.y+b.height/2);await wait(700);await pic('map')
  console.log(n,'open',await p.evaluate(()=>[document.getElementById('cityMap').open,window.__race.state,document.querySelector('#cityMap .goal p').textContent]))
  await tap(width*.24,height*.32);await wait(500);await pic('pin')
  console.log(n,'pinned',await p.evaluate(()=>document.querySelector('#cityMap .goal p').textContent))
  await tap(width*.7,height*.62);await wait(300);console.log(n,'moved',await p.evaluate(()=>document.querySelector('#cityMap .goal p').textContent));await pic('pin2')
  const d=await p.locator('#cityMap .goal .primary').boundingBox();await tap(d.x+d.width/2,d.y+d.height/2);await wait(900);await pic('hud')
  console.log(n,'driving',await p.evaluate(()=>[document.getElementById('cityMap').open,window.__race.state,document.getElementById('way').hidden,document.getElementById('way').textContent]))
 }catch(e){console.log(n,'ERR',e.message.slice(0,400))}finally{const l=g.log.filter(l=>!/sigmaRadians|X3577|log zone/.test(l));if(l.length)console.log(n,l.slice(0,4).join('\n').slice(0,900));await g.close()}}))
