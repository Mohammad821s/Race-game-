import {open,race,draw} from '../tools/game.mjs'
const g=await open({light:process.argv[2]||'night',quality:process.env.Q||'High',rain:+process.env.RAIN||undefined,mobile:!!process.env.MOBILE})
try{await race(g.page);await draw(g.page,20)
 console.log(await g.page.evaluate(()=>{const R=window.__race.display.dbg.R,gl=R.getContext(),S=new Set([gl.SAMPLER_2D,gl.SAMPLER_CUBE,gl.SAMPLER_3D,gl.SAMPLER_2D_ARRAY,gl.SAMPLER_2D_SHADOW,gl.SAMPLER_2D_ARRAY_SHADOW,gl.SAMPLER_CUBE_SHADOW]),out=[]
  for(const p of R.info.programs){const n=gl.getProgramParameter(p.program,gl.ACTIVE_UNIFORMS);let k=0,l=[];for(let i=0;i<n;i++){const u=gl.getActiveUniform(p.program,i);if(S.has(u.type)){k+=u.size;l.push(u.name+(u.size>1?'x'+u.size:''))}}out.push([k,p.name,p.cacheKey.slice(0,60).replace(/\s+/g,' '),l.join(' ')])}
  out.sort((a,b)=>b[0]-a[0]);return 'limit '+gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)+'\n'+out.slice(0,7).map(o=>o.join(' | ')).join('\n')}))
}finally{await g.close()}
