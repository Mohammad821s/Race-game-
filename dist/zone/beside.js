// The shapes of the town's chunks are worked out beside the page, in a worker (builder.js): the page asks for the nearest ones, takes what has come and only sets it up.
// It is a help, not a need: where there is no such worker, or once it fails or falls silent, `gone` is true and the page works the shapes out itself, a slice in every frame (tokyo.js, work).
const REST=30000,SILENT=600,MANY=12
export function beside(size,opts){
 const asked=new Map,made=new Map,s={asked,made,gone:false,built:0}
 let w=null,still=0,rest=0,done=0
 const stop=()=>{clearTimeout(rest);w?.terminate();w=null}
 const fail=why=>{if(s.gone)return;s.gone=true;stop();console.warn('city: the page builds the town itself,',why);const l=[...asked.values()];asked.clear();for(const tell of l)tell?.()}
 const start=()=>{
  w=new Worker(new URL('./builder.js',import.meta.url),{type:'module'});still=done=0
  w.onerror=e=>fail(e.message||'the worker does not start');w.onmessageerror=()=>fail('its message cannot be read')
  w.onmessage=({data:m})=>{
   if(m.error)return fail(m.error)
   still=0;done++;s.built++;const tell=asked.get(m.key);asked.delete(m.key);made.set(m.key,m);tell?.()
   clearTimeout(rest);rest=setTimeout(()=>{if(!asked.size)stop()},done>MANY?3000:REST)   // nothing asked for a while: its memory goes back (after the whole town that is 150 MB of scraps, so soon), the next question starts it again
  }
 }
 s.ask=(key,body,det)=>{if(s.gone)return;try{w||start();asked.set(key,null);w.postMessage({key,size,opts,body,det})}catch(e){fail(e.message)}}
 // Once a frame while something is outstanding: a worker that says nothing for hundreds of frames is given up.
 s.tick=()=>{if(asked.size&&++still>SILENT)fail('no answer')}
 // Before the first picture the page waits for the chunks round the start, but no longer than this: then it builds them itself, and what comes late is left.
 s.come=(key,ms)=>asked.has(key)&&ms>0?new Promise(ok=>{asked.set(key,ok);setTimeout(ok,ms)}):Promise.resolve()
 s.dispose=()=>{s.gone=true;asked.clear();made.clear();stop()}   // the town is left
 return s
}
