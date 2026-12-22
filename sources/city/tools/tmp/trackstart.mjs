// A race on a track starts as it always did: briefing, flyover of ten seconds, Skip (or Enter), three lights, go. A tap or a driving key must not end the flyover there. In the city: the flight once, not again after the garage.   node tmp/trackstart.mjs
import {open} from '../tools/game.mjs'
const g=await open({fly:true,track:+process.argv[2]||0,query:'garage=1',light:'day',quality:'High',width:1280,height:720,uncapped:false,port:+process.env.PORT||8391}),p=g.page
const st=()=>p.evaluate(()=>window.__race.state),until=async(s,ms=40000)=>{const t=Date.now();while(Date.now()-t<ms){if((await st())===s)return Date.now()-t;await p.waitForTimeout(25)}throw Error('never '+s+', is '+await st())}
try{
 const seen=[];await p.exposeFunction('__note',s=>seen.push([Date.now(),s]));await p.evaluate(()=>{let was='';setInterval(()=>{const s=window.__race.state;if(s!==was)window.__note(was=s)},10)})
 await p.click('#start');await until('brief',90000);await p.waitForTimeout(700);await p.keyboard.press('Enter');await until('intro',90000);await p.waitForTimeout(900)
 await p.mouse.click(400,300);await p.keyboard.press('KeyW');await p.waitForTimeout(200);console.log('track: after a tap and W the flyover goes on:',await st())
 await p.click('#skipIntro');await p.waitForTimeout(60);const c=await st();const ms=await until('run');console.log('Skip ->',c,'-> run after',ms,'ms (lights)')
 await p.waitForTimeout(400);await p.evaluate(()=>document.getElementById('back').click());await until('garage')
 await p.click('#start');await until('brief',90000);await p.waitForTimeout(700);await p.keyboard.press('Enter');const a=await until('intro',60000);const full=await until('count',20000).catch(()=>until('run',20000));console.log('left alone the flyover takes',full,'ms, then',await st());await until('run')
 await p.evaluate(()=>document.getElementById('back').click());await until('garage')
 await p.click('#toCity');await until('intro',90000);console.log('city, first time: flight');await p.waitForTimeout(1200);await p.keyboard.press('KeyQ');await p.waitForTimeout(80);console.log('any key ends it:',await st())
 await p.waitForTimeout(500);await p.click('#toGarage');await until('garage');await p.click('#toCity');await until('run',90000);console.log('city, second time: no flight, states:',seen.slice(-3).map(s=>s[1]).join(' '))
 const e=g.log.filter(l=>/PAGEERROR|^error/.test(l));console.log(e.slice(0,4).join('\n').slice(0,900)||'no errors')
}finally{await g.close()}
