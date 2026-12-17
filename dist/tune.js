// TEMPORARY: live distance sliders, opened only with ?tune in the address. Remove this file, its import in race.js
// and "tuning" in scene.js once the owner has picked the final distances.
import {table,factory,D} from './distances.js'

const CSS=`
#tune{position:fixed;z-index:40;top:calc(8px + env(safe-area-inset-top));right:calc(8px + env(safe-area-inset-right));width:min(330px,46vw);color:var(--text);font:500 13px/1.3 var(--body);font-variant-numeric:tabular-nums;background:var(--panel);border:1px solid var(--line);border-radius:11px;user-select:none;-webkit-user-select:none;touch-action:pan-y}
#tune button{min-height:36px;padding:4px 12px;border:1px solid var(--line);border-radius:7px;background:var(--raise);color:inherit;font:inherit;cursor:pointer}
#tune button[aria-pressed=true]{background:var(--text);color:#10172a}
#tune .top{display:flex;gap:8px;align-items:center;padding:8px 10px}
#tune .top output{flex:1;white-space:pre-line}
#tune .rows{max-height:min(62vh,560px);overflow-y:auto;overscroll-behavior:contain;padding:0 10px 8px;border-top:1px solid var(--line)}
#tune .row{display:block;padding:7px 0 0}
#tune .row span{display:flex;justify-content:space-between;gap:8px}
#tune .row b{white-space:nowrap}
#tune .row.moved b{color:var(--lamp)}
#tune input{width:100%;height:30px;min-height:0;margin:0}
#tune .acts{display:flex;flex-wrap:wrap;gap:8px;padding:10px 0 4px}
#tune.shut{width:auto}#tune.shut .rows{display:none}
@media print{#tune{display:none}}`
const short=n=>n>=1e6?(n/1e6).toFixed(2)+' M':Math.round(n/1e3)+' k'

export function tunePanel(display,key='rushTune'){
 if(!display.tuning)return
 let saved={};try{saved=JSON.parse(localStorage[key]||'{}')}catch{}
 for(const k in saved)if(table[k]&&saved[k]>0)table[k].m=saved[k]
 const style=document.createElement('style');style.textContent=CSS;document.head.append(style)
 const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e}
 const out=el('output'),rows=el('div',{className:'rows'}),inputs={}
 const button=(text,run)=>el('button',{type:'button',textContent:text,onclick(){run(this);this.blur()}})
 const box=el('div',{id:'tune'},el('div',{className:'top'},out,button('Hide',b=>{b.textContent=box.classList.toggle('shut')?'Show':'Hide'})),rows)
 let held=null
 const keep=()=>{const moved={};for(const k in table){const m=held?.[k]??table[k].m;if(m!==factory[k])moved[k]=m}try{localStorage[key]=JSON.stringify(moved)}catch{}}
 const label=k=>{const {row,value,input}=inputs[k];input.value=table[k].m;input.style.setProperty('--at',(input.value-input.min)/(input.max-input.min)*100+'%');value.textContent=Math.round(table[k].m)+' m';row.classList.toggle('moved',table[k].m!==factory[k])}
 for(const k in table){
  const value=el('b'),input=el('input',{type:'range',min:10,max:table[k].max,step:5,ariaLabel:table[k].label})
  // Focus goes back to the game at once, so the arrow keys keep driving the car.
  input.oninput=()=>{const m=input.value;if(held&&k in held)full.click();input.value=m;table[k].m=+input.value;label(k);keep()};input.onchange=()=>input.blur()
  const row=el('label',{className:'row'},el('span',{},table[k].label,value),input)
  inputs[k]={row,value,input};rows.append(row);label(k)
 }
 const light=['carLod1','carLod2','house','temple','rock','skyline']
 const full=button('Full models',b=>{
  if(held){Object.assign(full,{ariaPressed:'false'});for(const k in held)table[k].m=held[k];held=null}
  else{held={};for(const k of light)if(table[k]){held[k]=table[k].m;table[k].m=1e5}full.ariaPressed='true'}
 });full.ariaPressed='false';full.title='Everything near and far as the full model, to compare'
 rows.append(el('div',{className:'acts'},full,
  button('Reset',()=>{if(held)full.click();for(const k in table){table[k].m=factory[k];label(k)}keep()}),
  button('Copy values',async b=>{
   const text=Object.keys(table).map(k=>k+' '+(held?.[k]??table[k].m)).join('\n')
   try{await navigator.clipboard.writeText(text);b.textContent='Copied'}catch{prompt('Values',text)}
   setTimeout(()=>{b.textContent='Copy values'},1200)
  })))
 // Touching the panel must not steer, look around or start anything underneath it.
 for(const type of ['pointerdown','pointermove','pointerup','touchstart','touchmove','click','wheel'])box.addEventListener(type,e=>e.stopPropagation(),{passive:true})
 document.body.append(box)
 // A phone has no room for both, so it starts folded.
 if(innerWidth<1000||innerHeight<560)box.querySelector('.top button').click()
 display.tuning.on(true)
 let start=performance.now(),frames=0,worst=0,last=start
 const tick=now=>{
  requestAnimationFrame(tick);frames++;worst=Math.max(worst,now-last);last=now
  if(now-start<500)return
  const ms=(now-start)/frames,r=display.tuning.read()
  out.textContent=`${Math.round(1000/ms)} FPS · ${ms.toFixed(1)} ms · worst ${worst.toFixed(0)} ms\n${short(r.triangles)} triangles · ${r.calls} draws\ncars: ${r.levels[0]} full, ${r.levels[1]} light, ${r.levels[2]} very light, ${r.levels[3]} gone\nin force now x${(D.carLod1/table.carLod1.m).toFixed(2)}`
  start=now;frames=0;worst=0
 }
 requestAnimationFrame(tick)
}
