// Is the picture after a trip to night (Photo Mode, Sky window) the same as before? Fixed ads: Date and race clock held.
import fs from 'node:fs'
import {open,race,settle,put,draw} from './game.mjs'
const [out]=process.argv.slice(2),port=+process.env.PORT||8301
const g=await open({port,light:'day',width:1280,height:720}),p=g.page
await race(p);await put(p,[8,30,0]);await settle(p);await draw(p,200)
const pic=async n=>fs.promises.writeFile(`${out}_${n}.png`,await p.screenshot({type:'png',timeout:60000}))
await pic('0')
const lights=()=>p.evaluate(()=>{const d=window.__race.display.dbg,l=[];d.scene.traverse(o=>{if(o.isLight)l.push([o.type,+o.intensity.toFixed(3),o.color.getHexString(),o.visible])});return JSON.stringify({l,exp:d.R.toneMappingExposure,env:d.scene.environmentIntensity,fog:d.scene.fog&&[d.scene.fog.color.getHexString(),d.scene.fog.density,d.scene.fog.near,d.scene.fog.far],bg:d.scene.backgroundIntensity,dome:Object.fromEntries(Object.entries(d.dome.material.uniforms).filter(([k,u])=>typeof u.value==='number').map(([k,u])=>[k,+u.value.toFixed(4)]))})})
console.log(await lights())
await p.evaluate(()=>window.__race.display.sky('night'));await draw(p,30);await p.evaluate(()=>window.__race.display.sky('day'))
for(const n of [10,60,200]){await put(p,[8,30,0]);await draw(p,n);await pic('b'+n)}
console.log(await lights())
await g.close()
