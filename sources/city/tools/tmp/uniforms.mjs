// uniform vectors and texture units every shader of the picture needs: node tmp/uniforms.mjs phone|high light [rain] [old]     phones must offer 224 per fragment shader, 256 per vertex shader, 16 pictures, 15 varyings
const [,,prof='phone',light='day',rain,old]=process.argv;process.env.DIST=old?'D:/Projects/_shibuya/old/dist/':'D:/Projects/Race-game-/dist/'
const {open,race,draw,put,settle}=await import('../tools/game.mjs')
const P={phone:{width:844,height:390,dpr:2.5,mobile:true,quality:process.env.Q||'Performance'},high:{quality:process.env.Q||'High'}}[prof]
const g=await open({...P,light,rain:rain&&+rain?+rain:undefined,port:+process.env.PORT||8382})
try{await race(g.page);if(old)await draw(g.page,200);else await settle(g.page);await draw(g.page,60)
 const r=await g.page.evaluate(()=>{const R=window.__race.display.dbg.R,gl=R.getContext(),V={[gl.FLOAT_MAT4]:4,[gl.FLOAT_MAT3]:3,[gl.FLOAT_MAT2]:2},out=[]
  for(const p of R.info.programs){const g=p.program,n=gl.getProgramParameter(g,gl.ACTIVE_UNIFORMS);let all=0,frag=0,vert=0,tex=0;const [vs,fs]=gl.getAttachedShaders(g)||[],src=s=>s?gl.getShaderSource(s):'',Fs=src(fs),Vs=src(vs);const uses=(s,n)=>(s.match(new RegExp('\\b'+n+'\\b','g'))||[]).length>1
   const big=[]
   for(let i=0;i<n;i++){const u=gl.getActiveUniform(g,i),base=u.name.replace(/\[0\].*$/,'').split('.')[0],v=(V[u.type]||1)*u.size,s=[gl.SAMPLER_2D,gl.SAMPLER_CUBE,gl.SAMPLER_3D,gl.SAMPLER_2D_ARRAY,gl.SAMPLER_2D_SHADOW,gl.SAMPLER_CUBE_SHADOW,gl.INT_SAMPLER_2D,gl.UNSIGNED_INT_SAMPLER_2D].includes(u.type);all+=v;if(s)tex+=u.size;if(v>8)big.push(u.name+' '+v);if(uses(Fs,base))frag+=v;if(uses(Vs,base))vert+=v}
   const vary=(Fs.match(/^\s*(flat\s+)?(in|varying)\s+\S+\s+(\w+\s+)?\w+/gm)||[]).length
   out.push({name:p.name+' '+(p.cacheKey||'').slice(0,0),key:(p.cacheKey.match(/town-[A-Za-z0-9-]+|zone[A-Za-z0-9-]+|flora[A-Za-z0-9-]+/)||[''])[0],all,frag,vert,tex,vary,big:big.join(', ')})}
  return {max:[gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS),gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS),gl.getParameter(gl.MAX_VARYING_VECTORS)],list:out.sort((a,b)=>Math.max(b.frag,b.vert)-Math.max(a.frag,a.vert))}})
 console.log(prof,light,rain||'',old||'new','programs',r.list.length,'limits here',r.max.join('/'));for(const q of r.list.slice(0,+process.env.N||14))console.log(String(q.frag).padStart(5),'frag',String(q.vert).padStart(4),'vert',String(q.tex).padStart(3),'pictures',String(q.vary).padStart(3),'varyings',q.name,q.key,'|',q.big)
}finally{await g.close()}
