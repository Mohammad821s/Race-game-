import {forecast} from './weather.js'
import {course,levels,difficulty} from './tour.js'
import {day,sunset} from './mode.js'
import {cars} from './cars.js'

const panel=document.createElement('section')
panel.id='briefing'
panel.hidden=true
document.body.append(panel)
let advance,pressed=false
function close(){
 if(!advance)return
 const next=advance
 advance=null
 panel.hidden=true
 next()
}
window.addEventListener('keydown',event=>{
 if(!advance)return
 event.stopImmediatePropagation()
 event.preventDefault()
 if(!event.repeat&&['Enter','Space','Escape'].includes(event.code))close()
},true)
function padDown(){
 return Array.from(navigator.getGamepads?.()||[]).some(p=>p?.buttons[0]?.pressed||p?.buttons[0]?.value>.14)
}
export function pollBrief(){
 const down=padDown()
 const tapped=down&&!pressed
 if(tapped)close()
 pressed=down
 return tapped
}
export function briefing(field,music,split,next){
 const [start,span]=sunset?[900,211]:day?[360,360]:[1200,421]
 const mins=(start+Math.floor(Math.random()*span))%1440
 const clock=[Math.floor(mins/60),mins%60].map(n=>String(n).padStart(2,'0')).join(':')
 const icon=forecast.name==='Storm'?'cloud-storm':forecast.rain?'cloud-rain':forecast.cloud>=.2?'cloud':day?'sun':'moon'
 const car=b=>cars[b.id].slice(1,3).join(' ')
 const drivers=split?field:[field[0]]
 panel.innerHTML=`<button class="dismiss" aria-label="Close briefing">&times;</button>
  <article><small>${split?'Split screen':'Solo / '+levels[difficulty]} &nbsp; &middot; &nbsp; ${course.laps} laps &nbsp; &middot; &nbsp; ${field.length-1} ${field.length===2?'rival':'rivals'}</small>
  <h1>${course.name}</h1>
  <div class="conditions"><img alt="" src="icons/weather-${icon}.svg">${forecast.name} &nbsp; / &nbsp; ${clock}</div>
  ${drivers.map(b=>`<div class="entry"><b>GRID ${b.gridSlot+1}</b> ${car(b)}</div>`).join('')}
  <p>Music &nbsp; / &nbsp; <span></span></p>
  <button class="continue">Continue &nbsp; &rarr;</button></article>`
 const title=panel.querySelector('span')
 title.textContent=music.title()
 panel.querySelectorAll('button').forEach(btn=>btn.onclick=close)
 panel.hidden=false
 panel.querySelector('.continue').focus({preventScroll:true})
 pressed=padDown()
 advance=next
}
