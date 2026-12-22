// node tools/ablate.mjs <tier> <light> [name,name] : pixel cost of the town's shaders with one part left out at a time (milliseconds at 3840x1774 less those at 64x32)
import {open,race,draw,put} from './game.mjs'
const [,,tier='Performance',light='day',only]=process.argv,W='zone/walls.js',L='zone/light.js',G='zone/land.js'
const V={
 whole:[],
 sun:[{file:W,from:'float zSun=1.;float farSun(){',to:'float zSun=1.;float farSun(){return 1.;}float farSun_(){'}],
 volume:[{file:L,from:'void zoneRead(vec3 p){',to:'void zoneRead(vec3 p){zSky4=vec4(.6,.5,.7,.5);zExt=vec3(.4);zSide=vec3(0.,.3,0.);}void zoneRead_(vec3 p){'}],
 sky:[{file:W,from:'vec3 skyFrom(vec3 d){',to:'vec3 skyFrom(vec3 d){return vec3(.5)*envMapIntensity;}vec3 skyFrom_(vec3 d){'},{file:W,from:'bool glossy=${shiny};',to:'bool glossy=false;'}],
 fog:[{file:W,from:".replace('#include <fog_fragment>',FOG)",to:".replace('#include <fog_fragment>','')"}],
 plainwalls:[{file:W,from:'vec4 wall=textureGrad(wallCol,AT(uv),gX,gY),deep=textureGrad(wallNor,AT(uv),gX,gY);',to:'vec4 wall=vec4(.5),deep=vec4(.5,.5,.8,1.);'}],
 plainland:[{file:G,from:'vec4 land=textureGrad(landCol,vec3(q/size,layer),gx/size,gy/size),deep=textureGrad(landNor,vec3(q/size,layer),gx/size,gy/size);',to:'vec4 land=vec4(.4),deep=vec4(.5,.5,.8,1.);'},{file:G,from:'float k=stoneAt(p);',to:'float k=64.;gEdge=-3.;gPlace=0.;'}],
 plainroad:[{file:G,from:'float k=tarAt(p),a=',to:'float k=3.,a='},{file:G,from:'tar*=mix(1.,texture(landCol,vec3(p.yx/33.,0.)).g*13.,.4)*(.72+.5*broad);',to:''}],
 roadmirror:[{file:G,from:'else show=mix(town,skySeen(up),seen);',to:'else show=town;'}],
}
const names=only?only.split(','):Object.keys(V),S=(process.env.SPOTS||'48/4/-90,-40/-4/-95,409/30/35').split(',')
for(const n of names){const g=await open({...(process.env.PC?{}:{width:844,height:390,dpr:2.5,mobile:true}),quality:tier,light,port:+process.env.PORT||8389,patch:V[n]})
 try{await race(g.page);for(let k=0;k<400;k++){if(await g.page.evaluate(()=>window.__zone.stream.pending===0))break;await draw(g.page,4)}
  const o=[];for(const s of S){await put(g.page,s.split('/').map(Number));await draw(g.page,20);o.push(await g.page.evaluate(()=>{const r=window.__race,p=r.currentProfile(),gl=r.display.dbg.R.getContext(),px=new Uint8Array(4),t=(w,h,n=50)=>{const l=[];for(let i=0;i<n;i++){const a=performance.now();r.display.drive(r.all,1/60,w,h,null,p,0);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);l.push(performance.now()-a)}return l.sort((a,b)=>a-b)[n>>2]};t(3840,1774,10);const b=t(3840,1774),s=t(64,32);return b-s}))}
  console.log(n.padEnd(12),o.map(v=>v.toFixed(2)).join('  '),' mean',(o.reduce((a,b)=>a+b)/o.length).toFixed(2),g.log.filter(l=>/PAGEERROR|^error/.test(l)).slice(0,1).join('').slice(0,300))
 }finally{await g.close()}}
