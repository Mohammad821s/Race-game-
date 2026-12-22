// varyings each shader really uses, after its #if lines are worked out: node tmp/varyings.mjs phone|high light rain|0 [old]     phones offer at least 15 rows of four numbers (Mali), 16 to 31 on others
const [,,prof='phone',light='day',rain,old]=process.argv;process.env.DIST=old?'D:/Projects/_shibuya/old/dist/':'D:/Projects/Race-game-/dist/'
const {open,race,draw,put,settle}=await import('../tools/game.mjs')
const P={phone:{width:844,height:390,dpr:2.5,mobile:true,quality:process.env.Q||'Performance'},high:{quality:process.env.Q||'High'}}[prof]
const g=await open({...P,light,rain:rain&&+rain?+rain:undefined,port:+process.env.PORT||8382})
const clean=src=>{const D=new Map,out=[],st=[];const on=()=>st.every(s=>s.on)
 const val=e=>{e=e.replace(/\/\/.*$/,'').replace(/defined\s*\(\s*(\w+)\s*\)|defined\s+(\w+)/g,(_,a,b)=>D.has(a||b)?1:0);for(let i=0;i<6;i++)e=e.replace(/\b[A-Za-z_]\w*\b/g,n=>D.has(n)?(D.get(n)||0):0);try{return !!Function('return ('+e+')')()}catch{return false}}
 for(const raw of src.replace(/\\\n/g,' ').replace(/\/\*[\s\S]*?\*\//g,'').split('\n')){const l=raw.trim();let m
  if(m=l.match(/^#\s*ifdef\s+(\w+)/)){const v=on()&&D.has(m[1]);st.push({on:v,done:v,up:on()});continue}
  if(m=l.match(/^#\s*ifndef\s+(\w+)/)){const v=on()&&!D.has(m[1]);st.push({on:v,done:v,up:on()});continue}
  if(m=l.match(/^#\s*if\s+(.*)/)){const v=on()&&val(m[1]);st.push({on:v,done:v,up:on()});continue}
  if(m=l.match(/^#\s*elif\s+(.*)/)){const s=st[st.length-1];s.on=false;const up=st.slice(0,-1).every(s=>s.on);if(up&&!s.done&&val(m[1])){s.on=s.done=true}continue}
  if(/^#\s*else/.test(l)){const s=st[st.length-1];s.on=!s.done;s.done=true;continue}
  if(/^#\s*endif/.test(l)){st.pop();continue}
  if(!on())continue
  if(m=l.match(/^#\s*define\s+(\w+)(?:\s+(.*))?$/)){D.set(m[1],(m[2]||'').replace(/\/\/.*$/,'').trim());continue}
  if(/^#/.test(l))continue
  out.push(raw.replace(/\/\/.*$/,''))}
 return out.join('\n')}
const count=src=>{const t=clean(src),V=[];for(const m of t.matchAll(/(?:^|[;{}\n])\s*(?:flat\s+|centroid\s+)?(?:in|varying)\s+(?:highp\s+|mediump\s+|lowp\s+)?(float|vec2|vec3|vec4|mat3|mat4)\s+([^;]+);/g))for(const q of m[2].split(',')){const a=q.trim().match(/^(\w+)(?:\s*\[\s*(\d+)\s*\])?/);if(!a)continue;const n=(t.match(new RegExp('\\b'+a[1]+'\\b','g'))||[]).length;if(n>1)V.push({name:a[1],n:{float:1,vec2:2,vec3:3,vec4:4,mat3:3,mat4:4}[m[1]],rows:({mat3:3,mat4:4}[m[1]]||1)*(+a[2]||1)})}
 const c=[0,0,0,0,0];for(const v of V)c[v.n]+=v.rows;let rows=c[4]+c[3]+Math.ceil(c[2]/2),one=c[1]-c[3]-(c[2]%2?2:0);if(one>0)rows+=Math.ceil(one/4);return {rows,V}}
try{await race(g.page);if(old)await draw(g.page,200);else await settle(g.page);await draw(g.page,60)
 const L=await g.page.evaluate(()=>{const R=window.__race.display.dbg.R,gl=R.getContext();return R.info.programs.map(p=>{const fs=(gl.getAttachedShaders(p.program)||[]).find(s=>gl.getShaderParameter(s,gl.SHADER_TYPE)===gl.FRAGMENT_SHADER);return {name:p.name,key:(p.cacheKey.match(/town-[A-Za-z0-9-]+|zone[A-Za-z0-9-]+|flora[A-Za-z0-9-]+/)||[''])[0],src:fs?gl.getShaderSource(fs):''}})})
 const out=L.map(p=>({...p,...count(p.src)})).sort((a,b)=>b.rows-a.rows)
 console.log(prof,light,rain||'',old||'new','programs',out.length);for(const q of out.slice(0,+process.env.N||12))console.log(String(q.rows).padStart(3),'rows',String(q.V.length).padStart(3),'varyings',q.name,q.key,'|',q.V.map(v=>v.name+':'+v.n+(v.rows>1?'x'+v.rows:'')).join(' '))
}finally{await g.close()}
