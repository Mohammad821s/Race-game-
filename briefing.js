import {forecast} from './weather.js'
import {course,levels,difficulty} from './tour.js'
import {day,sunset} from './mode.js'
import {cars} from './cars.js'
import {icon} from './controls.js'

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
 const mark=forecast.name==='Storm'?'cloud-storm':forecast.rain?'cloud-rain':forecast.cloud>=.2?'cloud':day?'sun':'moon'
 const car=b=>cars[b.id].slice(1,3).join(' ')
 const drivers=split?field:[field[0]]
 const rivals=field.length-1
 const fact=(name,value)=>'<div><dt>'+name+'</dt><dd>'+value+'</dd></div>'
 panel.innerHTML=`<article class="win" role="dialog" aria-modal="true" aria-labelledby="briefTrack">
  <div class="win-head"><div><h2 id="briefTrack">${course.name}</h2><p>${split?'Split screen':levels[difficulty]+' race'} in ${course.region.split(' · ')[0]}</p></div>
  <button class="icon dismiss" aria-label="Close briefing">${icon('close')}</button></div>
  <div class="win-body"><div class="conditions"><img alt="" src="icons/weather-${mark}.svg"><strong>${forecast.name}</strong><span>${clock}</span></div>
  <dl class="facts">${fact('Distance',(course.km*course.laps).toFixed(1)+' km')}${fact('Laps',course.laps)}${fact('Rivals',rivals)}</dl>
  <ol class="standings">${drivers.map((b,i)=>`<li class="you"><b>P${b.gridSlot+1}</b><span>${car(b)}</span><time>${split?(i?'Right':'Left'):'Your grid slot'}</time></li>`).join('')}</ol></div>
  <div class="win-foot"><p class="playing">${icon('music')}<span></span></p><button class="primary continue">To the grid</button></div></article>`
 const title=panel.querySelector('.playing span')
 title.textContent=music.title()
 panel.querySelectorAll('button').forEach(btn=>btn.onclick=close)
 panel.hidden=false
 panel.querySelector('.continue').focus({preventScroll:true})
 pressed=padDown()
 advance=next
}
