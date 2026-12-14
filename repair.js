const button=document.getElementById('repair')
const status=document.getElementById('status')
const launch=document.getElementById('launch')
const sw=navigator.serviceWorker
const home=new URL('./',location.href)

function installComplete(worker){
 if(!worker||worker.state==='installed'||worker.state==='activated')return Promise.resolve()
 return new Promise((resolve,reject)=>{
  function change(){
   if(worker.state==='installed'||worker.state==='activated')finish(resolve)
   else if(worker.state==='redundant')finish(()=>reject(Error('Download failed')))
  }
  function finish(callback){
   clearTimeout(timer)
   worker.removeEventListener('statechange',change)
   callback()
  }
  const timer=setTimeout(()=>finish(()=>reject(Error('Download timed out'))),20000)
  worker.addEventListener('statechange',change)
  change()
 })
}

button.onclick=async()=>{
 button.disabled=true
 status.textContent='Downloading the current game version…'
 try{
  if(!sw){location.replace(home);return}
  const reg=await sw.register('./sw.js',{updateViaCache:'none'})
  await reg.update()
  await installComplete(reg.installing)
  if(reg.waiting){
   await new Promise((resolve,reject)=>{
    function finish(callback){
     clearTimeout(timer)
     sw.removeEventListener('controllerchange',changed)
     callback()
    }
    const changed=()=>finish(resolve)
    const timer=setTimeout(()=>finish(()=>reject(Error('Activation timed out'))),12000)
    sw.addEventListener('controllerchange',changed)
    reg.waiting.postMessage({type:'APPLY_UPDATE'})
   })
  }
  location.replace(home)
 }catch{
  status.textContent='Could not finish the repair. Check your connection and try again.'
  button.disabled=false
  launch.hidden=false
 }
}
