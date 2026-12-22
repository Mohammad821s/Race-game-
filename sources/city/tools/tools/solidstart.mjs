// Is everything solid from the first picture on?  node solidstart.mjs <phone|high> [track]
import {open} from './game.mjs'
import {track as begin} from './track.mjs'
const [kind='high',track]=process.argv.slice(2),phone=kind==='phone',o={light:'day',quality:phone?'Performance':'High',width:phone?844:1280,height:phone?390:720,dpr:phone?2:1,mobile:phone,cpu:phone?6:0}
const g=track?await begin(+track,{...o,count:4}):await open(o)
if(!track)await g.page.waitForFunction(()=>window.__race?.state==='run',null,{timeout:120000})
const at=()=>g.page.evaluate(()=>{const s=window.__race.display.dbg.scene.userData.space;return {state:window.__race.state,ready:s.ready,work:!!s.work,count:s.count}})
const a=await at();await g.page.evaluate(()=>{window.__hold=false});await g.page.waitForTimeout(6000);const b=await at()
console.log(kind,track??'city','at the start',JSON.stringify(a),'after 6 s',JSON.stringify(b),g.log.filter(l=>!/sigmaRadians|log zone/.test(l)).join('\n').slice(0,600))
await g.close()
