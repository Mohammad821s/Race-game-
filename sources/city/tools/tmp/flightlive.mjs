// the opening flight in real time: how it starts, how long its frames take, what ends it.   node tmp/flightlive.mjs pc|phone let|key|tap|skip
import {open} from '../tools/game.mjs'
const [,,prof='pc',how='let']=process.argv,phone=prof==='phone'
const g=await open({fly:true,light:'night',port:+process.env.PORT||8391,width:phone?844:1280,height:phone?390:720,mobile:phone,dpr:phone?2.5:1,cpu:phone?6:0,quality:phone?'Performance':'High',uncapped:false})
try{
 await g.page.waitForFunction(()=>['intro','run'].includes(window.__race?.state),null,{timeout:180000})
 const a=await g.page.evaluate(()=>({state:window.__race.state,pending:window.__zone?.stream.pending,built:window.__zone?.stream.built,skip:!document.getElementById('skipIntro').hidden,race:document.getElementById('race').hidden,cover:document.getElementById('cityLoad').hidden}))
 const run=g.page.evaluate(()=>new Promise(ok=>{const T=[],P=[];let last=performance.now(),first=last;const f=()=>{const t=performance.now();T.push(t-last);last=t;P.push(window.__zone.stream.pending);if(window.__race.state==='intro'&&t-first<15000)requestAnimationFrame(f);else{T.sort((a,b)=>a-b);ok({seconds:+((t-first)/1000).toFixed(2),frames:T.length,median:+T[T.length>>1].toFixed(1),p95:+T[Math.floor(T.length*.95)].toFixed(1),worst:+T[T.length-1].toFixed(0),pendingAt:P.filter((_,i)=>i%Math.ceil(P.length/8)===0),state:window.__race.state,end:window.__zone.stream.pending})}};requestAnimationFrame(f)}))
 if(how!=='let')await g.page.waitForTimeout(1500)
 if(how==='key')await g.page.keyboard.down('KeyW');if(how==='tap')await (phone?g.page.touchscreen.tap(400,150):g.page.mouse.click(400,300));if(how==='skip')await g.page.click('#skipIntro')
 const r=await run;await g.page.waitForTimeout(1200)
 const b=await g.page.evaluate(()=>({state:window.__race.state,v:+window.__race.all[0].v.toFixed(1),race:document.getElementById('race').hidden,skip:document.getElementById('skipIntro').hidden}))
 await g.page.screenshot({path:`tmp/fl_${prof}_${how}.png`})
 console.log(prof,how,'start',JSON.stringify(a),'flight',JSON.stringify(r),'after',JSON.stringify(b));const e=g.log.filter(l=>/PAGEERROR|^error/.test(l));if(e.length)console.log(e.slice(0,4).join('\n').slice(0,700))
}finally{await g.close()}
