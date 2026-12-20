import {course,events,levels,difficulty,drivers,prize,configureRace} from './tour.js'
import {cars} from './cars.js'
const trace=(race,n)=>{
 const pts=race.curve.getSpacedPoints(n),x=pts.map(p=>p.x),y=pts.map(p=>p.z),left=Math.min(...x),top=Math.min(...y)
 return {box:[left-85,top-85,Math.max(...x)-left+170,Math.max(...y)-top+170].join(' '),line:'M'+pts.map(p=>p.x.toFixed(1)+','+p.z.toFixed(1)).join(' ')+'Z'}
}
const $=s=>document.getElementById(s)
export const usd=n=>'$'+n.toLocaleString('en-US')
export let balance=0
try{balance=Number(localStorage.rushCash)||0}catch{}
// Adds to the saved balance. The caller shows it.
export function earn(amount){
 try{balance=(Number(localStorage.rushCash)||0)+amount;localStorage.rushCash=balance}
 catch{balance+=amount}
}
export function award(id,place){
 const earned=prize(cars[id][4],course,difficulty,drivers,place)
 earn(earned)
 $('cash').textContent=usd(balance)
 return usd(earned)
}
export const fleet=f=>cars.map((_,i)=>i).filter(i=>(cars[i][4]===6)===f)
export let roster=fleet(course.formula)

export function refreshGarageSummary(){
 roster=fleet(course.formula)
 $('roster').querySelector('span').textContent=roster.length
 $('cash').textContent=usd(balance)
 $('rank').nextSibling.data=' / '+drivers
 $('lap').nextSibling.data=' / '+course.laps
 $('eventName').textContent=course.name
 $('details').textContent=(course.km*course.laps).toFixed(2)+' km, '+course.laps+' lap'+(course.laps>1?'s':'')+', '+drivers+' drivers'
 $('venue').textContent=course.region.split(' · ')[0]+', '+levels[difficulty].toLowerCase()
 $('seriesName').textContent=course.formula?'Formula':'Garage'
 $('switch').textContent=course.formula?'Road cars':'Formula'
}

export function lobby(current, onApply, canOpen){
 refreshGarageSummary()
 const panel=$('tour')
 let race,level,count,displayedSeries
 function render(){
  const list=events.filter(e=>e.formula===race.formula&&!e.free)
  panel.style.setProperty('--ink',race.color)
  for(let i of [0,1])$('series'+i).setAttribute('aria-pressed',+race.formula===i)
  const tracks=$('tracks')
  if(displayedSeries!==race.formula){
   displayedSeries=race.formula
   tracks.replaceChildren(...list.map(event=>{
    const button=document.createElement('button')
    const t=trace(event,90)
    button.innerHTML='<svg viewBox="'+t.box+'" aria-hidden="true"><path d="'+t.line+'"/></svg><span><b>'+event.name+'</b><small>'+(event.km*event.laps).toFixed(1)+' km, '+event.laps+' lap'+(event.laps>1?'s':'')+'</small></span>'
    button.style.setProperty('--ink',event.color)
    button.dataset.padRight='easier'
    button.onclick=()=>{race=event;render()}
    return button
   }))
  }
  for(const [index,button] of [...tracks.children].entries()){
   button.setAttribute('aria-pressed',String(list[index]===race))
  }
  const t=trace(race,260)
  $('trace').setAttribute('viewBox',t.box);$('outline').setAttribute('d',t.line)
  $('region').textContent=race.region
  $('distance').textContent=race.km.toFixed(2)+' km lap, '+race.laps+' lap'+(race.laps>1?'s':'')+', '+(race.km*race.laps).toFixed(2)+' km in total'
  $('countGrid').textContent=count
  $('minus').disabled=count===2;$('plus').disabled=count===10
  if(document.activeElement===$('minus')&&$('minus').disabled)$('plus').focus()
  if(document.activeElement===$('plus')&&$('plus').disabled)$('minus').focus()
  $('level').textContent=levels[level]
  const tier=race.formula?6:course.formula?cars[0][4]:cars[current()][4]
  $('reward').textContent=usd(prize(tier,race,level,count,1))
  $('paid').textContent=count===2?'Winner only':count===3?'Top 2 paid':'Top 3 paid'
 }
 function open(f){
  if(!canOpen()||panel.open)return
  count=drivers;level=difficulty;race=course.formula===f?course:events.find(e=>e.formula===f)
  render();panel.showModal()
  $('tracks').querySelector('[aria-pressed=true]')?.focus()
 }
 for(let i of [0,1])$('series'+i).onclick=()=>{if(+race.formula!==i){race=events.find(e=>+e.formula===i);render()}}
 $('minus').onclick=()=>{count--;render()};$('plus').onclick=()=>{count++;render()}
 $('easier').onclick=()=>{level=(level+3)%4;render()};$('harder').onclick=()=>{level=(level+1)%4;render()}
 $('cancelTour').onclick=()=>panel.close()
 $('apply').onclick=()=>{
  if(!canOpen())return
  const previous=course
  if(!configureRace(race,level,count))return
  refreshGarageSummary()
  panel.close()
  onApply(previous)
 }
 $('setup').onclick=()=>open(course.formula)
 $('route').onclick=$('eventName').onclick=$('details').onclick=$('setup').onclick
 $('switch').onclick=()=>open(!course.formula)
}
