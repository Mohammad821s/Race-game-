// What stands at the edge of the map where lanes leave or come in.  node edgeshot.mjs <out> [lane,lane,...] [back] [up] [ahead]
import {open,race,settle,draw,cam,put} from './game.mjs'
import fs from 'node:fs'
const [out,list,back='30',up='5',ahead='30']=process.argv.slice(2),g=await open({port:+process.env.PORT||8391,light:process.env.L||'day',quality:process.env.Q||'Balanced',width:960,height:540}),p=g.page
const {network,way}=await import('file:///D:/Projects/_shibuya/wt/dist/zone/traffic.js'),N=network(JSON.parse(fs.readFileSync('D:/Projects/_shibuya/wt/dist/zone/lanes.json')))
try{await race(p)
 for(const i of list.split(',').map(Number)){const l=N.lanes[i],e=l.leave?l.x.length-1:0,a=way(l,l.leave?l.len:0)+(l.leave?0:Math.PI),x=l.x[e],z=l.z[e],s=Math.sin(a),c=-Math.cos(a)
  await put(p,[x-s*(+back+12),z-c*(+back+12),a*57.3]);await cam(p,[x-s*back,+up,z-c*back],[x+s*ahead,1,z+c*ahead],60);await settle(p,7000);await draw(p,2);await p.screenshot({path:`${out}_${i}.png`})}
}catch(e){console.log('ERR',e.message.slice(0,400))}finally{await g.close()}
