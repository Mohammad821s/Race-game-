// A race that cannot start has to say why. Plays it in headless Edge: no WebGL 2, the in-app browsers, graphics lost while a race
// loads (once, and for good), a file that does not arrive (once, and for good). Exits with 1 when a message is missing.
//   node scripts/perf/start.mjs [--dist folder] [--shots folder]
import fs from 'node:fs'
import path from 'node:path'
import {launch,serve,open,DIST} from './kit.mjs'
const opt={};process.argv.slice(2).forEach((a,i,l)=>{if(a.startsWith('--'))opt[a.slice(2)]=l[i+1]})
const server=await serve(path.resolve(opt.dist||DIST)+path.sep),browser=await launch();let bad=0
if(opt.shots)fs.mkdirSync(opt.shots,{recursive:true})
const check=(name,ok,more='')=>{console.log((ok?'ok   ':'FAIL ')+name,ok?'':more);if(!ok)bad++}
const note=p=>p.evaluate(()=>{const d=document.getElementById('startNotice');return d?.open?d.innerText.replace(/\s+/g,' '):''})
const shot=async(p,n)=>{if(opt.shots)await p.screenshot({path:path.join(opt.shots,n+'.png')})}
const report=p=>p.evaluate(async()=>{const f=await import('./perf.js'),s=await import('./startup.js');const r=f.report({canvas:document.querySelector('#stage canvas'),game:()=>({version:'x'}),browser:()=>({name:s.browserName(),inApp:s.inApp(),webgl2:!!f&&!document.body.classList.contains('flat')}),failure:s.lastFailure});return f.asText(r).split('\n').slice(0,-1).join('\n')})
const ANDROID='Mozilla/5.0 (Linux; Android 14; ALI-NX1) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/141.0.0.0 Mobile Safari/537.36',IPHONE='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'
const agents={Instagram:ANDROID+' Instagram 390.0.0.0 Android',Facebook:ANDROID+' [FB_IAB/FB4A;FBAV/500.0.0.0;]',TikTok:ANDROID+' musical_ly_2024 BytedanceWebview/d8a21c6',Snapchat:ANDROID+' Snapchat/13.0',Telegram:ANDROID+' Telegram-Android/11.2 (Honor; SDK 34)','another app':ANDROID.replace('ALI-NX1)','ALI-NX1; wv)'),'another app (iPhone)':IPHONE}
const noGl=p=>p.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){if(/webgl/.test(k)){const e=new Event('webglcontextcreationerror');e.statusMessage='test: no graphics';this.dispatchEvent(e);return null}return get.call(this,k,...a)}})
const asPhone=ua=>async p=>{await p.addInitScript(u=>Object.defineProperty(navigator,'userAgent',{get:()=>u}),ua)}
// The software garage has no 3D canvas for the kit to wait for, so these pages are opened by hand.
async function plain(prepare){const ctx=await browser.newContext({viewport:{width:800,height:360},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await ctx.newPage();await prepare(p);await p.goto('http://localhost:'+server.address().port+'/');await p.waitForFunction(()=>document.getElementById('startNotice')?.open||window.__race?.active,null,{timeout:60000});await p.waitForTimeout(800);return {p,close:()=>ctx.close()}}

// ---- a browser that cannot, or should not
{const {p,close}=await plain(noGl);let t=await note(p);check('no WebGL 2: says so in both languages',/WebGL 2/.test(t)&&/الرسوميات/.test(t)&&/Copy link/.test(t)&&/test: no graphics/.test(t),t);await shot(p,'no-webgl')
 await p.evaluate(()=>document.getElementById('startNotice').close());await p.waitForFunction(()=>!document.getElementById('start').disabled,null,{timeout:60000});await shot(p,'no-webgl-garage')
 check('no WebGL 2: the button does not promise a race',await p.evaluate(()=>document.getElementById('start').textContent)==='Open in browser')
 await p.evaluate(()=>document.getElementById('start').click());check('no WebGL 2: the button explains',/WebGL 2/.test(await note(p)));const r=await report(p);check('no WebGL 2: in the report',/painted garage only/.test(r)&&/In-app browser: no/.test(r),r);await close()}
{const {p,close}=await plain(async p=>{await noGl(p);await asPhone(agents.Instagram)(p)});const t=await note(p);check('Instagram without WebGL 2',/Instagram/.test(t)&&/Chrome/.test(t)&&/cannot start/.test(t),t);await shot(p,'instagram-no-webgl');await close()}
for(const [name,ua] of Object.entries(agents)){const {p,close}=await plain(asPhone(ua)),t=await note(p);check('in-app: '+name,t.includes('inside '+name.replace(' (iPhone)',''))&&/Continue here/.test(t)&&t.includes(/iPhone/.test(name)?'Safari':'Chrome'),t)
 if(name==='Instagram'){await shot(p,'instagram');const r=await report(p);check('in-app: in the report',/In-app browser: yes \(Instagram\)/.test(r),r)}await close()}
for(const [name,ua] of Object.entries({Chrome:ANDROID.replace('Version/4.0 ',''),Safari:IPHONE.replace('Mobile/','Version/18.0 Mobile/')+' Safari/604.1'})){const {p,close}=await plain(asPhone(ua));check('real browser, no message: '+name,await note(p)==='');await close()}

// ---- a race that does not get ready
const go=async(name,set,look)=>{const o=await open(browser,server,{quality:'Performance',track:1,count:2});await o.page.evaluate(()=>localStorage.removeItem('rushStartError'));await set(o.page);await o.page.evaluate(()=>document.getElementById('start').click())
 await o.page.waitForFunction(()=>__race.state==='brief'||document.getElementById('startNotice')?.open,null,{timeout:90000}).catch(()=>{});await look(o.page,await note(o.page),await o.page.evaluate(()=>__race.state),await report(o.page));await o.close()}
// times: how often the graphics go. back: whether the device gives them back.
const lose=(times,back)=>p=>p.evaluate(([times,back])=>{const gl=__race.display.dbg.R.getContext(),x=gl.getExtension('WEBGL_lose_context'),start=document.getElementById('start');let n=0
 const t=setInterval(()=>{if(n<times&&!gl.isContextLost()&&/track/i.test(start.textContent)){n++;x.loseContext();if(back)setTimeout(()=>x.restoreContext(),600);setTimeout(()=>{},0)}},30)},[times,back])
await go('once',lose(1,true),async(p,t,s,r)=>{check('graphics lost once: the race starts by itself',s==='brief'&&!t,s+' '+t);check('graphics lost once: in the report',/WebGL context lost\).*tried 1x/.test(r),r);await p.evaluate(()=>{document.querySelector('#briefing button.continue,.continue')?.click();__race.countdown()});await p.waitForTimeout(2500);await shot(p,'after-reset')})
await go('for good',lose(1,false),async(p,t,s,r)=>{check('graphics lost for good: the reason',/WebGL context lost/.test(t)&&/الذاكرة/.test(t)&&/Step:/.test(t)&&s==='garage',s+' '+t);check('graphics lost for good: in the report',/Last race that did not start: .*WebGL context lost.*tried 2x/.test(r),r);await shot(p,'lost')})
const block=times=>async p=>{let n=0;await p.route(/fleet-lod|fleet\/(?!kral)/,q=>/fleet\//.test(q.request().url())&&n++<times?q.abort():q.continue())}
await go('file once',block(1),async(p,t,s)=>check('a file missing once: the race starts by itself',s==='brief'&&!t,s+' '+t))
await go('file never',block(99),async(p,t,s,r)=>{check('a file missing for good: the reason',/connection/.test(t)&&/الإنترنت/.test(t)&&s==='garage'&&/step: rivals/.test(r),s+' '+t+r);await shot(p,'file')
 // And it works again once the line is back.
 await p.unrouteAll();await p.evaluate(()=>document.querySelector('#startNotice .win-foot .primary:last-child').click());await p.waitForFunction(()=>__race.state==='brief',null,{timeout:60000}).catch(()=>{});check('Try again starts the race',await p.evaluate(()=>__race.state)==='brief')})
await browser.close();server.close();console.log(bad?bad+' wrong':'Every failure says why');process.exitCode=bad?1:0
