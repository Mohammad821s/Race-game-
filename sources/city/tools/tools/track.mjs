// opens a race on one of the eight tracks (0-7) in the real game, stops the clock at the start
import {open} from './game.mjs'
export async function track(i,o={}){
 const g=await open({track:i,query:'garage=1'+(o.query?'&'+o.query:''),...o,...(o.query?{query:'garage=1&'+o.query}:{})})
 await g.page.evaluate(()=>document.getElementById('start').click())
 await g.page.waitForFunction(()=>['brief','intro','count','countdown','run'].includes(window.__race.state)&&window.__race.display.dbg.rigs[0]?.body,null,{timeout:90000,polling:200})
 await g.page.evaluate(()=>{window.__hold=true})
 return g
}
