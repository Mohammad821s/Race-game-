// what the page holds in numbers and pictures on the processor side, by kind of thing: node tmp/arrays.mjs phone|high light
import {open,race,draw,put,settle} from '../tools/game.mjs'
const [,,prof='phone',light='day']=process.argv,P={phone:{width:844,height:390,dpr:2.5,mobile:true,quality:'Performance'},high:{quality:'High'}}[prof]
const g=await open({...P,light,port:+process.env.PORT||8382})
try{await race(g.page);await settle(g.page);for(const s of ['scramble','meiji','dogenzaka','aoyama','r246'].slice(0,+process.env.N||1)){await put(g.page,{scramble:[8,30,0],meiji:[90,-150,20],dogenzaka:[-160,60,250],aoyama:[330,-40,80],r246:[60,190,90]}[s]);await settle(g.page);await draw(g.page,30)}
 console.log(await g.page.evaluate(()=>{const S=window.__race.display.dbg.scene,by={},seen=new Set,tx={};const add=(k,a)=>{if(!a||seen.has(a.buffer))return;seen.add(a.buffer);by[k]=(by[k]||0)+a.byteLength}
  const tex=(t,k)=>{if(!t?.isTexture||seen.has(t))return;seen.add(t);const src=t.source?.data;let b=0;for(const m of t.mipmaps||[])if(m.data){b+=m.data.byteLength}if(src?.data?.byteLength)b+=src.data.byteLength;if(b)tx[(t.name||k)+' '+(t.image?.width||0)+'x'+(t.image?.height||0)+'x'+(t.image?.depth||1)]=b}
  S.traverse(o=>{const k=(o.name||o.type).replace(/[0-9]+/g,'#').slice(0,24);if(o.geometry){const q=o.geometry;for(const a of [q.index,...Object.values(q.attributes)])if(a)add(k,(a.data||a).array)}if(o.instanceMatrix)add(k+' places',o.instanceMatrix.array);for(const m of [].concat(o.material||[])){for(const n in m)tex(m[n],n);for(const u of Object.entries(m.uniforms||{}))tex(u[1]?.value,u[0])}})
  const U=window.__zone.U;for(const n in U)tex(U[n]?.value,n)
  const f=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,22).map(([k,v])=>(v/1048576).toFixed(1)+' '+k).join('\n');return 'numbers '+(Object.values(by).reduce((a,b)=>a+b,0)/1048576).toFixed(0)+' MB\n'+f(by)+'\npictures '+(Object.values(tx).reduce((a,b)=>a+b,0)/1048576).toFixed(0)+' MB\n'+f(tx)}))
}finally{await g.close()}
