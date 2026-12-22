// what the processor does while the city loads on the phone profile.   node tmp/loadprof.mjs
import {serve,chromium,GPU} from '../tools/lib.mjs'
import fs from 'node:fs'
const DIST=process.env.DIST,port=+process.env.PORT||8393,server=await serve({'/':DIST},port)
const browser=await chromium.launch({channel:'msedge',headless:true,args:[...GPU]})
const ctx=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:2.5,serviceWorkers:'block',isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 13; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'}),page=await ctx.newPage()
await page.addInitScript(()=>{try{navigator.serviceWorker.register=()=>new Promise(()=>{})}catch{}})
await page.addInitScript(s=>{for(const k in s)localStorage[k]=s[k]},{rushTour:JSON.stringify({track:8,level:1,count:2}),marinaLight:'night',marinaQuality:'Performance',rushDistance:'Normal',marinaGarage:JSON.stringify({id:0,paints:[],finishVersion:3}),rushDriver:'m'})
const c=await ctx.newCDPSession(page);await c.send('Emulation.setCPUThrottlingRate',{rate:6});await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:1000});await c.send('Profiler.start')
const t0=Date.now();await page.goto('http://127.0.0.1:'+port+'/?cloud=0&rain=0&wind=.2&direction=1&fog=0&lightning=0')
await page.waitForFunction(()=>window.__zone?.stream?.firstFrame,null,{timeout:180000,polling:50})
console.log('first frame after',Date.now()-t0,'ms',JSON.stringify(await page.evaluate(()=>({now:Math.round(performance.now()),...Object.fromEntries(['json','textures','sync','build','ring','total'].map(k=>[k,Math.round(window.__zone.stats[k])])),stream:window.__zone.stream}))))
const {profile:p}=await c.send('Profiler.stop')
const N=new Map(p.nodes.map(n=>[n.id,n])),self=new Map();p.samples.forEach((id,i)=>self.set(id,(self.get(id)||0)+(p.timeDeltas[i]||0)/1000))
const own={},incl={},name=n=>{const f=n.callFrame;return (f.functionName||'(anon)')+' '+f.url.split('/').pop().split('?')[0]+':'+(f.lineNumber+1)}
const walk=(n,seen)=>{const k=name(n),s=self.get(n.id)||0;own[k]=(own[k]||0)+s;let t=s;const s2=seen.has(k)?seen:new Set([...seen,k]);for(const id of n.children||[])t+=walk(N.get(id),s2);if(!seen.has(k))incl[k]=(incl[k]||0)+t;return t}
const kids=new Set(p.nodes.flatMap(n=>n.children||[]));for(const n of p.nodes)if(!kids.has(n.id))walk(n,new Set)
const top=(o,n)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>v.toFixed(0).padStart(6)+' ms  '+k).join('\n')
console.log('OWN\n'+top(own,22));console.log('WITH CALLEES\n'+top(incl,70))
await browser.close();server.close()
