// The city with the service worker in charge: first visit, second visit from the store, third visit without a network. Does the builder beside the page work each time?
// DIST = the published files (out of a commit, not out of the folder: the store checks every file).   node tmp/swtest.mjs
import {serve,chromium,GPU} from '../tools/lib.mjs'
const DIST=process.env.DIST,port=+process.env.PORT||8397,server=await serve({'/':DIST},port)
const browser=await chromium.launch({channel:'msedge',headless:true,args:GPU}),ctx=await browser.newContext({viewport:{width:1000,height:560}}),page=await ctx.newPage(),log=[]
page.on('console',m=>{if(m.type()==='error')log.push(m.text().slice(0,200))});page.on('pageerror',e=>log.push('PAGEERROR '+e.message))
await page.addInitScript(s=>{for(const k in s)localStorage[k]=s[k]},{marinaLight:'day',marinaQuality:'High',rushDistance:'Normal'})
const visit=async(name,go)=>{const t=Date.now();await go();await page.waitForFunction(()=>window.__zone?.stream?.firstFrame&&window.__zone.stream.pending===0,null,{timeout:60000,polling:100})
 console.log(name,Date.now()-t,'ms',JSON.stringify(await page.evaluate(()=>({controlled:!!navigator.serviceWorker.controller,byWorker:window.__zone.side.built,gone:window.__zone.side.gone,built:window.__zone.stream.built,label:document.getElementById('build')?.textContent}))),log.splice(0).join(' | ').slice(0,500)||'no errors')}
const stop=setTimeout(()=>{console.log('too long',log.join(' | ').slice(0,900));process.exit(1)},230000)
try{
 const url='http://127.0.0.1:'+port+'/?noflight'
 await visit('first visit',()=>page.goto(url))
 const got=await page.evaluate(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));let r;for(let i=0;i<120&&!r;i++){r=await navigator.serviceWorker.getRegistration();if(!r)await wait(500)}
  if(!r)return 'never registered';for(let i=0;i<180&&!r.active;i++)await wait(500);for(let i=0;i<20&&!navigator.serviceWorker.controller;i++)await wait(500)
  return (r.active?'active ':'not active ')+(navigator.serviceWorker.controller?'and in charge':'but not in charge')})
 console.log('service worker',got);await page.waitForTimeout(6000)
 await visit('second visit',()=>page.reload())
 await page.waitForTimeout(3000)
 console.log('kept in the store:',await page.evaluate(async()=>{let n=0,b=[];for(const k of await caches.keys())for(const r of await (await caches.open(k)).keys()){n++;if(/zone\/(builder|beside|flight|tokyo-build)\.js|zone\.json/.test(r.url))b.push(r.url.split('/').pop().split('?')[0])}return n+' files, '+b.join(' ')}))
 server.closeAllConnections?.();server.close();await ctx.setOffline(true)
 await visit('no network at all',()=>page.reload())
}catch(e){console.log('FAILED',e.message.slice(0,300),log.join(' | ').slice(0,900))}
clearTimeout(stop);await browser.close();process.exit(0)
