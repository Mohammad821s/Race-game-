// Two exponential stages soften both ends of a boost, even on a quick tap.
export function chase(p,dt){
 const t=Math.min(dt,.065)
 p.cameraSpeed=(p.cameraSpeed??0)+(Math.max(0,p.v)-(p.cameraSpeed??0))*(-Math.expm1(-7*t))
 const k=-Math.expm1(-(p.boost?14:8)*t)
 p.pull=(p.pull??0)+(Number(!!p.boost)-(p.pull??0))*k
 p.zoom=(p.zoom??0)+(p.pull-(p.zoom??0))*k
}

// A fixed set of air trails moves from the vanishing point toward the viewer.
// Each trail has its own depth phase, so no frame needs fresh random positions.
export function wind(canvas){
 const g=canvas.getContext('2d')
 // Enough trails for the highest quality setting (Ultra asks for 96).
 const rays=Array.from({length:128},(_,i)=>({
  side:i%2?1:-1, slope:((i*.61803399)%1)*1.32-.49,
  depth:(i*.37127)%1, strength:.35+.65*((i*.2741)%1),
  rate:.82+.35*((i*.14159)%1)
 }))
 let visible=false
 // Size the overlay once (and on resize), never in the middle of a boost.
 const fit=()=>{
  const scale=Math.min(devicePixelRatio,1.5,1500/Math.max(innerWidth,innerHeight))
  canvas.width=Math.round(innerWidth*scale);canvas.height=Math.round(innerHeight*scale)
  g.strokeStyle='#bfefff';g.lineCap='round'
 }
 fit();addEventListener('resize',fit)
 return (p,dt,limit=rays.length,view=0)=>{
  const z=(p.zoom??0)*Math.max(0,Math.cos(view))**2
  if(z<.008){
   if(visible)g.clearRect(0,0,canvas.width,canvas.height)
   visible=false;return
  }
  visible=true
  limit=Math.min(limit,rays.length)
  const w=canvas.width,h=canvas.height,scale=w/Math.max(1,innerWidth)
  g.clearRect(0,0,w,h)
  const speed=Math.min(1,p.cameraSpeed/115)
  const cx=w*.5,cy=h*.39
  for(let i=0;i<limit;i++){
   const r=rays[i]
   r.depth=(r.depth+Math.min(.05,dt)*r.rate*(.94+speed*1.12+z*.34))%1
   const t=r.depth,front=.16+1.14*t*t
   const rear=front-(.018+.29*t*t)*(.65+speed*.35)
   const dx=r.side*w*.5,dy=r.slope*h
   const x=cx+dx*front,y=cy+dy*front
   const tailX=cx+dx*rear,tailY=cy+dy*rear
   // One flat colour per stroke: building 76 gradients a frame stalled phone GPUs.
   g.globalAlpha=z*r.strength*Math.min(1,t*t*2.3)*.62
   g.lineWidth=(.4+1.65*t*t*r.strength)*scale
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
