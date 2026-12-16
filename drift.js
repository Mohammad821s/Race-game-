// Drift score. Every threshold, payout and effect strength lives in this one table: change numbers here only.
//  score: points that earn the grade. pay: money when the drift ends, times the car's tier below.
//  shake: share of the screen. shakeFor: seconds. zoom: punch towards the car. ring: how far the shockwave travels,
//  in screen heights. bend: how strongly it bends the view. volume, pitch: the grade sound.
export const GRADES=[
 {key:'D',  score:100, pay:50,  shake:0,    shakeFor:0,  zoom:.008,ring:.30,bend:.010,volume:.40,pitch:1},
 {key:'C',  score:200, pay:100, shake:.002, shakeFor:.15,zoom:.014,ring:.42,bend:.014,volume:.50,pitch:.97},
 {key:'B',  score:350, pay:250, shake:.005, shakeFor:.2, zoom:.022,ring:.56,bend:.019,volume:.60,pitch:.94},
 {key:'A',  score:600, pay:500, shake:.009, shakeFor:.25,zoom:.032,ring:.72,bend:.025,volume:.70,pitch:.91},
 {key:'S',  score:1000,pay:1000,shake:.015, shakeFor:.3, zoom:.046,ring:.92,bend:.032,volume:.85,pitch:.88},
 {key:'SSS',score:1600,pay:2500,shake:.028, shakeFor:.4, zoom:.070,ring:1.25,bend:.044,volume:1,  pitch:.84}
]
// Same order as `tiers` in cars.js:  Street Sport Rare Elite Legend GOD Formula
export const TIER_PAY=              [.5,    1,    2,   3,    4,     6,  5]
export const RULES={
 minSpeed:45,        // km/h, no points below
 minAngle:8,         // degrees between where the car points and where it goes. Normal cornering stays under 4
 maxAngle:75,        // past this it is a spin
 rate:100,           // points a second at the angle and speed below
 angle:20,maxAngleBonus:2,
 speed:150,maxSpeedBonus:1.8,
 perSecond:.25,maxTimeBonus:2.5, // a long drift is worth more each second
 link:.8             // seconds without sliding before the drift ends, so corners can be linked
}
export const payout=(grade,tier)=>grade<0?0:GRADES[grade].pay*TIER_PAY[tier]

// How far the car slides sideways, in degrees, and its speed in km/h. Null when it does not count.
export function slide(b){
 const s=Math.sin(b.a),c=Math.cos(b.a),ahead=b.vx*s-b.vz*c,side=b.vx*c+b.vz*s
 const speed=Math.hypot(ahead,side)*3.6,angle=Math.atan2(Math.abs(side),ahead)*180/Math.PI
 if(ahead<=0||b.wrong||b.off||b.miss||speed<RULES.minSpeed||angle<RULES.minAngle||angle>RULES.maxAngle)return null
 return {angle,speed}
}
// One physics step at a time. It only reads the car.
export function driftScore(){
 let live=null,walls=0,cool=0
 const end=type=>{const e={type,grade:live.grade,points:live.points};live=null;return e}
 return {
  get live(){return live},
  reset(){live=null;walls=cool=0},
  bank:()=>live?end('end'):null,
  step(b,dt=1/120){
   const hit=(b.walls||0)>walls,moved=b.cool>cool
   walls=b.walls||0;cool=b.cool
   if(live&&(hit||moved))return end('lost')
   const now=slide(b)
   if(!now){
    if(live&&(live.idle+=dt)>=RULES.link)return end('end')
    return null
   }
   live??={points:0,time:0,idle:0,grade:-1}
   live.idle=0;live.time+=dt
   live.points+=dt*RULES.rate*Math.min(RULES.maxAngleBonus,now.angle/RULES.angle)*Math.min(RULES.maxSpeedBonus,now.speed/RULES.speed)*Math.min(RULES.maxTimeBonus,1+RULES.perSecond*live.time)
   if(live.grade+1<GRADES.length&&live.points>=GRADES[live.grade+1].score){live.grade++;return {type:'grade',grade:live.grade,points:live.points}}
   return null
  }
 }
}
