// The pin by mouse, keys, double click and a controller, then a drive along the line to the arrival.  node pintest.mjs [out]
import {open,race,settle,put,draw} from './game.mjs'
const out=process.argv[2]
const g=await open({port:+process.env.PORT||8381,light:'day',width:1280,height:720,quality:'High',hook:()=>{window.__pad=null;navigator.getGamepads=()=>window.__pad?[window.__pad]:[]}}),p=g.page,wait=ms=>p.waitForTimeout(ms),bad=[]
const is=(n,a,b)=>{const ok=JSON.stringify(a)===JSON.stringify(b);console.log(ok?'ok  ':'BAD ',n,ok?'':JSON.stringify(a)+' instead of '+JSON.stringify(b));if(!ok)bad.push(n)}
const st=()=>p.evaluate(async()=>{const {guide}=await import('/zone/route.js'),{zoneData}=await import('/zone/data.js'),G=guide(await zoneData());return {open:!!document.getElementById('cityMap')?.open,state:window.__race.state,pin:G.pin&&[Math.round(G.pin.x),Math.round(G.pin.z)],len:G.way&&Math.round(G.way.len),text:document.querySelector('#cityMap .goal p')?.textContent,hud:document.getElementById('way').hidden?null:document.getElementById('way').innerText.replace(/\s+/g,' '),icon:document.querySelector('#way use').getAttribute('href').split('#')[1]}})
await race(p);await put(p,[31,9.2,274.8]);await settle(p);await p.evaluate(()=>{window.__hold=false});await wait(500)
let s=await st();is('no pin, no sign',[s.pin,s.hud],[null,null])
await p.keyboard.press('KeyM');await wait(500);s=await st();is('M opens the map',[s.open,s.state,s.text],[true,'map','Click a place to set a pin'])
await p.mouse.click(400,250);await wait(120);s=await st();const first=s.pin;is('a click sets a pin',!!s.pin&&s.len>50,true)
await p.mouse.click(700,500);await wait(700);s=await st();const second=s.pin;is('another click moves it',JSON.stringify(first)!==JSON.stringify(second),true)
await p.mouse.dblclick(300,400);await wait(500);s=await st();is('a double click zooms and leaves the pin',s.pin,second)
await p.keyboard.press('Delete');await wait(100);s=await st();is('Delete takes it away',[s.pin,s.text],[null,'Click a place to set a pin'])
await p.mouse.dblclick(500,300);await wait(500);s=await st();is('a double click sets none',s.pin,null)
await p.mouse.move(600,360);await p.mouse.down();await p.mouse.move(660,390,{steps:5});await p.mouse.up();await wait(100);s=await st();is('dragging sets none',s.pin,null)
await p.keyboard.press('ArrowRight');await wait(100);s=await st();is('arrow keys bring the cross',s.text,'Enter sets a pin here');if(out)await p.screenshot({path:out+'_cross.png'})
await p.keyboard.press('Enter');await wait(100);s=await st();is('Enter sets a pin',!!s.pin,true)
await p.mouse.move(640,200);const at=await p.evaluate(()=>{const c=document.querySelector('#cityMap canvas').getBoundingClientRect();return [c.width/2,c.height/2]});await wait(600)
await p.mouse.click(at[0]+80,at[1]+60);await wait(700);await p.mouse.click(at[0]+80,at[1]+60-24);await wait(150);s=await st();is('a click on the pin itself takes it away',s.pin,null)
await p.keyboard.press('KeyM');await wait(400);s=await st();is('M closes it',[s.open,s.state],[false,'run'])
// a controller
const btn=(n,ms=120)=>p.evaluate(async([n,ms])=>{const b=Array.from({length:17},()=>({pressed:false,value:0}));window.__pad??={mapping:'standard',connected:true,index:0,id:'test',axes:[0,0,0,0],buttons:b};window.__pad.buttons=b.map((q,i)=>({pressed:i===n,value:i===n?1:0}));await new Promise(r=>setTimeout(r,ms));window.__pad.buttons=b;await new Promise(r=>setTimeout(r,140))},[n,ms])
await btn(12);await wait(300);s=await st();is('D-pad up opens the map',[s.open,s.state],[true,'map'])
await btn(15,300);await btn(0);s=await st();is('A sets a pin under the cross',[!!s.pin,s.text.startsWith('Pin')||/\d/.test(s.text)],[true,true])
await btn(2);s=await st();is('X takes it away',[s.pin,s.text],[null,'A sets a pin here'])
await btn(0);await btn(1);await wait(300);s=await st();is('B closes the map, the pin stays',[s.open,s.state,!!s.pin,!!s.hud],[false,'run',true,true])
await p.evaluate(()=>{window.__pad=null});await wait(100)
// a drive along the line
const goal=await p.evaluate(async()=>{const {guide}=await import('/zone/route.js'),{zoneData}=await import('/zone/data.js'),G=guide(await zoneData());G.set(-295,87,window.__race.all[0],'Dogenzaka');window.__G=G;return Math.round(G.way.len)})
console.log('way',goal,'m');let seen=[],lastHud=''
await p.evaluate(()=>{window.__hold=true})
for(let d=0;d<=goal+4;d+=6){
 const r=await p.evaluate(d=>{const G=window.__G,w=G.way;if(!w)return null;let k=1;while(k<w.p.length-1&&w.S[k]<d)k++;const a=w.p[k-1],b=w.p[k],f=Math.min(1,(d-w.S[k-1])/(w.S[k]-w.S[k-1]));return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,Math.atan2(b[0]-a[0],a[1]-b[1])*180/Math.PI]},d)
 if(!r)break
 await put(p,[...r,0]);await p.evaluate(()=>{window.__hold=false});await wait(60);await p.evaluate(()=>{window.__hold=true});s=await st();if(s.hud!==lastHud){seen.push(`${d}: ${s.icon} ${s.hud}`);lastHud=s.hud}
 if(out&&d===60)await p.screenshot({path:out+'_drive.png'})
}
console.log(seen.filter((_,i)=>i%6===0||i>seen.length-4).join('\n'))
s=await st();is('arrived',[s.pin,s.hud],[null,'Arrived']);if(out)await p.screenshot({path:out+'_there.png'})
await p.evaluate(()=>{window.__hold=false});await wait(4200);s=await st();is('the sign goes away',s.hud,null)
console.log(g.log.filter(l=>!/sigmaRadians|X3577|log zone/.test(l)).join('\n').slice(0,1200)||'no messages');console.log(bad.length?bad.length+' BAD':'all good');await g.close()
