// The way back: city, garage, a race, the city again. The car has to come back whole and the graphics card may refuse nothing. (Until
// v16.55 a car was without its body after a race: its shader for the town was the old one, its pictures were those of the track.)
//   node scripts/perf/back.mjs [--dist folder] [--shots folder]
import fs from 'node:fs'
import path from 'node:path'
import {launch,serve,DIST} from './kit.mjs'
const opt={};process.argv.slice(2).forEach((a,i,l)=>{if(a.startsWith('--'))opt[a.slice(2)]=l[i+1]})
const server=await serve(path.resolve(opt.dist||DIST)+path.sep),browser=await launch(),home='http://localhost:'+server.address().port+'/';let bad=0
if(opt.shots)fs.mkdirSync(opt.shots,{recursive:true})
const say=(name,wrong)=>{console.log((wrong?'FAIL ':'ok   ')+name,wrong||'');if(wrong)bad++}
// Materials of the scene whose shader asks for something their own list of values does not hold. three.js sets the left-out names itself.
const missing=()=>{const {R,scene}=__race.display.dbg,out={},own=/^(modelMatrix|modelViewMatrix|normalMatrix|projectionMatrix|viewMatrix|cameraPosition|toneMappingExposure|bindMatrix|bindMatrixInverse|boneTexture|batching\w*Texture|gl_DrawID|_gl_DrawID|receiveShadow|isOrthographic|logDepthBufFC|morph\w+)$/
 scene.traverse(m=>{for(const a of [].concat(m.isMesh?m.material:[])){const q=R.properties.get(a);if(!q.currentProgram||!q.uniforms)continue;const l=q.currentProgram.getUniforms().seq.map(u=>u.id).filter(n=>!own.test(n)&&q.uniforms[n]===undefined);if(l.length)out[a.name||m.name||a.type]=l.length}})
 const n=Object.keys(out);return n.length?n.length+' materials without their values: '+n.slice(0,6).join(', '):''}
async function trip(name,{light,quality,rain=0,track}){
 const ctx=await browser.newContext({viewport:{width:960,height:540},serviceWorkers:'block'}),p=await ctx.newPage();let refused=0,first=''
 p.on('console',m=>{if(/GL_INVALID|GL_OUT_OF/.test(m.text())){refused++;first||=m.text().slice(0,160)}});p.on('pageerror',e=>{refused++;first||=e.message})
 await p.addInitScript(s=>{for(const k in s)localStorage[k]=s[k]},{rushTour:JSON.stringify({track,level:1,count:2}),marinaLight:light,marinaQuality:quality})
 const city=()=>p.waitForFunction(()=>window.__race?.state==='run'&&document.body.classList.contains('city'),null,{timeout:90000}),garage=()=>p.waitForFunction(()=>!document.body.classList.contains('city')&&!document.getElementById('start').disabled,null,{timeout:60000})
 const check=async where=>{await p.waitForTimeout(1500);say(name+', '+where,await p.evaluate(missing)||(refused?refused+' refused: '+first:''));refused=0;first='';if(opt.shots)await p.screenshot({path:path.join(opt.shots,name.replace(/\W+/g,'-')+'-'+where.replace(/\W+/g,'-')+'.png')})}
 try{await p.goto(home+`?noflight&cloud=${rain}&rain=${rain}&wind=.2&fog=0&lightning=0`);await city();await check('city')
  await p.click('#toGarage');await garage();await p.click('#start')
  for(let i=0;i<150&&await p.evaluate(()=>__race.state)!=='run';i++){if(await p.evaluate(()=>__race.state)==='brief')await p.keyboard.press('Enter');await p.waitForTimeout(300)}
  await check('race');await p.keyboard.press('Escape');await p.waitForTimeout(300);await p.click('#back');await garage();await p.click('#toCity');await city();await check('city again')
 }catch(e){say(name,e.message.slice(0,300))}await ctx.close()
}
await Promise.all([trip('day, Balanced',{light:'day',quality:'Balanced',track:0}),trip('night and rain, Performance',{light:'night',quality:'Performance',rain:.8,track:5})])
await browser.close();server.close();console.log(bad?bad+' wrong':'Back in the city with everything');process.exitCode=bad?1:0
