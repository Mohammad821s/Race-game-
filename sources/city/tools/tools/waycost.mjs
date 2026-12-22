// What the line on the small map costs: 300 draws with and without a pin, processor 6 times slower.
import {open,race,put} from './game.mjs'
const g=await open({port:+process.env.PORT||8391,light:'day',width:844,height:390,mobile:true,dpr:2.5,quality:'Performance',cpu:6}),p=g.page
await race(p);await put(p,[31,9.2,274.8])
console.log(JSON.stringify(await p.evaluate(async()=>{
 const {cityHud}=await import('/zone/minimap.js'),{guide}=await import('/zone/route.js'),{zoneData}=await import('/zone/data.js'),Z=await zoneData(),G=guide(Z),c=document.getElementById('map'),car=window.__race.all[0],x=c.getContext('2d'),o={}
 const run=()=>{const t=performance.now();for(let i=0;i<300;i++)cityHud(c,car,true);x.getImageData(0,0,1,1);return +((performance.now()-t)/300).toFixed(3)}
 G.clear();run();o.without=[run(),run(),run()];const t=performance.now();G.set(-560,330,car);o.plan=+(performance.now()-t).toFixed(1);o.metres=Math.round(G.way.len);o.points=G.way.p.length;o.with=[run(),run(),run()];return o})))
await g.close()
