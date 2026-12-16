// Two exponential stages soften both ends of a boost, even on a quick tap.
export function chase(p,dt){
 const target=p.time?0:p.draftBoost>0?1:.72*(p.draftCharge??0)+.18*(p.draft??0)
 p.airflow=(p.airflow??0)+(target-(p.airflow??0))*(-Math.expm1(-9*dt))
 const t=Math.min(dt,.065)
 p.cameraSpeed=(p.cameraSpeed??0)+(Math.max(0,p.v)-(p.cameraSpeed??0))*(-Math.expm1(-7*t))
 const k=-Math.expm1(-(p.boost?14:8)*t)
 p.pull=(p.pull??0)+(Number(!!p.boost)-(p.pull??0))*k
 p.zoom=(p.zoom??0)+(p.pull-(p.zoom??0))*k
}

export function draftMeter(el,p){
 const active=p.draftBoost>0
 el.hidden=!!p.time||(!active&&!p.draftCharge)
 if(el.hidden)return
 const fill=active?p.draftBoost/1.5:p.draftCharge
 el.classList.toggle('surge',active)
 el.textContent=active?'SLIPSTREAM BOOST':'SLIPSTREAM  '+Math.floor(fill*100)+'%'
 el.style.setProperty('--fill',fill*100+'%')
}

// Fixed trails with independent depth phases.
export function wind(canvas,split=false){
 const g=canvas.getContext('2d')
 // Enough trails for the highest quality setting (Ultra asks for 96).
 const rays=Array.from({length:128},(_,i)=>({
  side:i%2?1:-1, slope:((i*.61803399)%1)*1.32-.49,
  depth:(i*.37127)%1, strength:.35+.65*((i*.2741)%1),
  rate:.82+.35*((i*.14159)%1)
 }))
 let visible=false
 // Size the overlay once (and on resize), never in the middle of a boost.
 let width,height
 const fit=()=>{
  width=innerWidth;height=innerHeight
  const scale=Math.min(devicePixelRatio,1.5,1500/Math.max(innerWidth,innerHeight))
  canvas.width=Math.round(innerWidth*scale/(split?2:1));canvas.height=Math.round(innerHeight*scale)
  g.strokeStyle='#bfefff';g.lineCap='round'
 }
 fit();if(!split)addEventListener('resize',fit)
 return (p,dt,limit=rays.length,view=0)=>{
  const flow=p.airflow??0
  const z=Math.max(split?0:p.zoom??0,flow)*Math.max(0,Math.cos(view))**2
  if(z<.008){
   if(visible)g.clearRect(0,0,canvas.width,canvas.height)
   visible=false;return
  }
  if(split&&(width!==innerWidth||height!==innerHeight))fit()
  visible=true
  limit=Math.min(Math.ceil(limit*(1+.5*flow)),rays.length)
  const w=canvas.width,h=canvas.height,scale=w*(split?2:1)/Math.max(1,innerWidth)
  g.clearRect(0,0,w,h)
  const speed=Math.min(1,p.cameraSpeed/115)
  const cx=w*.5,cy=h*.39
  for(let i=0;i<limit;i++){
   const r=rays[i]
   r.depth=(r.depth+Math.min(.05,dt)*r.rate*(.94+speed*1.12+z*.34))%1
   const t=r.depth,front=.16+1.14*t*t
   const rear=front-(.018+.29*t*t)*(.65+speed*.35)*(1+.45*flow)
   const dx=r.side*w*.5,dy=r.slope*h
   const x=cx+dx*front,y=cy+dy*front
   const tailX=cx+dx*rear,tailY=cy+dy*rear
   // One flat colour per stroke: building 76 gradients a frame stalled phone GPUs.
   g.globalAlpha=z*r.strength*Math.min(1,t*t*2.3)*(.62+.32*flow)
   g.lineWidth=(.4+1.65*t*t*r.strength+1.6*flow)*scale
   g.beginPath();g.moveTo(tailX,tailY);g.lineTo(x,y);g.stroke()
  }
 }
}

// Stick direction is an angle around the car. Releasing a look input
// recenters along the shortest arc, including across the ±180° seam.
export function stickView(x=0,y=0){
 return Math.hypot(x,y)>.25?Math.atan2(x,-y):0
}

export function orbitView(current,target,rear,dt){
 if(rear)return Math.PI
 const delta=target-current
 const shortest=Math.atan2(Math.sin(delta),Math.cos(delta))
 if(Math.abs(shortest)<.003)return target
 return current-shortest*Math.expm1(-15*Math.min(dt,.065))
}
