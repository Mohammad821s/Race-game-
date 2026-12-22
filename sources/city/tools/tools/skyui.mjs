// The Sky window and Photo Mode's time of day in the city, through the real buttons. Args: out prefix, mobile|pc
import fs from 'node:fs'
import {open,race,settle,put} from './game.mjs'
const [out,kind='pc']=process.argv.slice(2),port=+process.env.PORT||8301,mobile=kind==='mobile'
const g=await open({port,light:'day',width:mobile?844:1280,height:mobile?390:720,mobile,dpr:mobile?2:1,quality:mobile?'Performance':'High'}),p=g.page
await race(p);await put(p,[8,30,0]);await settle(p);await p.evaluate(()=>{window.__hold=false})
const pic=async n=>fs.promises.writeFile(`${out}_${n}.png`,await p.screenshot({type:'png',timeout:60000}))
const wait=ms=>p.waitForTimeout(ms)
await wait(600);await pic('hud')
await p.keyboard.press('KeyT');await wait(350);await pic('window')
console.log('key T',await p.evaluate(()=>[document.getElementById('citySky').open,window.__race.state,document.activeElement.id]))
await p.keyboard.press('Escape');await wait(300)
console.log('escape',await p.evaluate(()=>[document.getElementById('citySky').open,window.__race.state]))
// the pause window
await p.keyboard.press('Escape');await wait(400);await pic('pause')
console.log('pause',await p.evaluate(()=>[window.__race.state,[...document.querySelectorAll('#overlay button')].filter(b=>b.offsetWidth).map(b=>b.textContent.trim())]))
await p.evaluate(()=>document.getElementById('pauseSky').click());await wait(300)
console.log('from pause',await p.evaluate(()=>[document.getElementById('citySky').open,window.__race.state,document.getElementById('overlay').hidden]))
await p.evaluate(()=>document.getElementById('skyClose').click());await wait(300)
// Photo Mode: day -> night -> back
await p.evaluate(()=>document.getElementById('photo').click())
await p.waitForFunction(()=>window.__race.state==='photo'&&document.getElementById('photoWait').hidden,null,{timeout:60000});await wait(900);await pic('photo_day')
await p.evaluate(()=>{const b=[...document.querySelectorAll('#photoTools button')];b.find(x=>x.textContent==='Light').click()});await wait(200)
const press=async n=>{await p.evaluate(n=>[...document.querySelectorAll('#photoTools button')].find(x=>x.textContent===n).click(),n);await wait(120);const seen=await p.evaluate(()=>!document.getElementById('cityLoad').hidden);await p.waitForFunction(()=>document.getElementById('cityLoad').hidden,null,{timeout:30000});await wait(700);console.log(n,'cover shown',seen)}
await press('Night');await pic('photo_night')
await press('Sunset');await pic('photo_sunset')
await p.evaluate(()=>document.getElementById('photoExit').click());await wait(150)
console.log('leaving',await p.evaluate(()=>[window.__race.state,!document.getElementById('cityLoad').hidden]))
await p.waitForFunction(()=>window.__race.state==='run',null,{timeout:30000});await wait(900);await pic('back')
console.log('back',await p.evaluate(()=>[window.__race.state,document.body.className,localStorage.marinaLight]))
console.log(g.log.filter(l=>!/sigmaRadians|X3577/.test(l)).map(l=>l.slice(0,400)).join('\n')||'no messages');await g.close()
