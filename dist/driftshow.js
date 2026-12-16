import {GRADES,TIER_PAY,payout} from './drift.js'
import {tiers} from './cars.js'
import {balance,earn,usd} from './lobby.js'
import {CountUp} from './countup/countUp.min.js'
// Everything the player sees of a drift: letter, live score, money. The view itself (ring, shake, glass) is in shatter.js.
const $=id=>document.getElementById(id)
const COUNT=.8 // seconds the bonus takes to count up
const ADD=.45 // seconds the balance takes to count up
// One counter per number. The game's own money stays the only balance, this only draws it.
const counter=(el,from,to,duration,prefix)=>{const c=new CountUp(el,to,{startVal:from,duration,prefix,smartEasingThreshold:Infinity,easingFn:(t,b,c,d)=>c*(1-(1-Math.min(1,t/d))**3)+b});c.start();return c}
const LEAD=.2 // seconds from the grade to the boom when there is no sound to follow
export function driftShow({display,motor,shaken}){
 const box=$('drift'),letter=$('driftLetter'),score=$('driftScore'),pay=$('driftPay'),cash=$('cash'),sum=pay.querySelector('strong'),note=pay.querySelector('small')
 // 3D letters. The plain font stands in if one has not arrived.
 const art={}
 for(const {key} of GRADES){const i=new Image();i.src='drift/grade_'+key+'.webp';i.alt='';i.decode().then(()=>{art[key]=i}).catch(()=>{})}
 new FontFace('RacingSans','url(drift/RacingSansOne.woff2)').load().then(f=>document.fonts.add(f)).catch(()=>{})
 let pending=null,shown=-1,leaving=0,money=null,total=0,broken=false
 const show=text=>{if(score.textContent!==text)score.textContent=text}
 function hide(){box.hidden=true;shown=-1;leaving=0;letter.textContent='';box.className=''}
 // The exact frame of the boom: letter, ring, zoom and shake start together.
 function land(grade){
  const g=GRADES[grade],on=shaken()
  box.hidden=false;leaving=0;shown=grade
  box.className='g'+g.key;letter.dataset.k=g.key
  letter.classList.toggle('art',!!art[g.key]);letter.replaceChildren(art[g.key]||g.key)
  // Measured before the slam-in tilts it, so the ring starts at the letter's centre.
  const r=letter.getBoundingClientRect()
  letter.animate([{transform:`perspective(900px) translateZ(${260+45*grade}px) rotateX(24deg) rotateY(-26deg)`,filter:'brightness(2)'},{transform:'perspective(900px) translateZ(-50px) rotateX(-5deg) rotateY(6deg)',filter:'brightness(1.25)',offset:.55},{transform:'none',filter:'none'}],{duration:230+14*grade,easing:'cubic-bezier(.2,.7,.3,1)'})
  display.effects?.hit({...g,shake:on?g.shake:0,x:(r.left+r.right)/2/innerWidth,y:(r.top+r.bottom)/2/innerHeight})
  if(g.key==='SSS'&&on){display.effects?.smash();motor()?.slow(true);broken=true}
 }
 function grade(index,test=false){
  // A new grade replaces one whose boom has not come yet.
  const g=GRADES[index]
  pending={grade:index,left:LEAD/g.pitch,boom:motor()?.grade(g.volume,g.pitch)??null,test}
 }
 function settle(){
  if(!money)return
  money.counter.onDestroy();money=null;pay.hidden=true;document.body.classList.remove('paying');cash.textContent=usd(balance)
 }
 function reward(index,tier){
  const amount=payout(index,tier)
  if(!amount)return
  settle()
  const from=balance
  earn(amount);total+=amount
  pay.hidden=false;pay.style.opacity=1;note.style.visibility=''
  // Room for the final number from the start, so nothing moves while it counts.
  sum.style.width='';sum.textContent='+'+usd(amount);sum.style.width=Math.ceil(sum.offsetWidth+1)+'px'
  money={amount,from,t:0,phase:'count',counter:counter(sum,0,amount,COUNT,'+$')}
  note.textContent=GRADES[index].key+' × '+TIER_PAY[tier]+' '+tiers[tier]
  cash.textContent=usd(from);document.body.classList.add('paying')
 }
 function payment(dt){
  if(!money)return
  money.t+=dt
  if(money.phase==='count'){
   if(money.t<COUNT+.35)return
   const a=pay.getBoundingClientRect(),b=cash.parentElement.getBoundingClientRect()
   const dx=(b.left+b.right-a.left-a.right)/2,dy=(b.top+b.bottom-a.top-a.bottom)/2
   note.style.visibility='hidden'
   pay.animate([{transform:'none',opacity:1},{transform:`translate(${dx*.35}px,${dy*.2-20}px) scale(1.05)`,opacity:1,offset:.4},{transform:`translate(${dx}px,${dy}px) scale(.4)`,opacity:.5}],{duration:480,easing:'cubic-bezier(.5,0,.8,.6)',fill:'none'})
   money.phase='fly';money.t=0
  }else if(money.phase==='fly'){
   if(money.t<.47)return
   pay.style.opacity=0;money.phase='add';money.t=0
   money.counter.onDestroy();money.counter=counter(cash,money.from,money.from+money.amount,ADD,'$')
   cash.parentElement.animate([{transform:'scale(1.18)'},{transform:'none'}],{duration:320,easing:'ease-out'})
  }else if(money.t>1.5)settle()
 }
 return {
  grade,
  get total(){return total},
  event(e,tier){
   if(!e)return
   if(e.type==='grade')return grade(e.grade)
   show(Math.round(e.points).toLocaleString('en-US'))
   if(pending&&!pending.test)pending=null
   if(e.type==='lost'){
    if(box.hidden)return
    box.classList.add('lost');show('Drift lost');leaving=.9
   }else{
    // The letter stays above the money while it counts up.
    reward(e.grade,tier);leaving=money?COUNT+.45:.5;if(money)show('')
   }
  },
  // Called once per drawn frame, before the 3D picture.
  update(dt,live){
   if(pending){
    pending.left-=dt
    const due=pending.boom?pending.boom():null
    // Follow the audio clock. If it stands still, the frame clock takes over.
    if(due===null?pending.left<=0:due<=dt*.5||pending.left<-.5){const p=pending;pending=null;land(p.grade);if(p.test&&!live)leaving=p.grade===5?2.4:1.3}
   }
   if(live&&live.points>=GRADES[0].score*.4){
    if(box.hidden||leaving&&box.classList.contains('lost')){hide();box.hidden=false}
    leaving=0
    // A new drift starts without the last one's letter.
    if(shown>live.grade){box.className='';letter.textContent='';shown=-1}
    show(Math.round(live.points).toLocaleString('en-US'))
   }else if(leaving>0&&(leaving-=dt)<=0)hide()
   box.style.opacity=leaving>0?Math.min(1,leaving/.3):1
   payment(dt)
   if(broken&&!display.effects?.broken()){broken=false;motor()?.slow(false)}
  },
  clear(race=false){
   pending=null;hide();settle();display.effects?.clear()
   if(broken){broken=false;motor()?.slow(false)}
   if(race)total=0
  }
 }
}
