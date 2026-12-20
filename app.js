import {ring} from './controls.js'
let registration,installPrompt,watching=null,checking=false,applying=false
let status=''
const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true
const supported='serviceWorker' in navigator
let currentInstall,currentUpdate,currentStatus
const help=document.getElementById('help')

function render(){
 const pending=Boolean(registration?.waiting&&navigator.serviceWorker?.controller)
 help.classList.toggle('update-ready',pending)
 if(currentInstall)currentInstall.hidden=installed()
 if(currentUpdate){
  currentUpdate.hidden=!supported
  currentUpdate.textContent=pending?'Apply update':'Check for updates'
  currentUpdate.disabled=checking||applying
  currentUpdate.classList.toggle('loading',checking||applying)
  if(checking||applying)ring(currentUpdate,null)
 }
 if(currentStatus)currentStatus.textContent=status||(pending?'Update ready to install.':'Installed: '+(document.getElementById('build')?.textContent||''))
}
function watch(worker){
 if(!worker||worker===watching)return
 watching=worker
 const complete=()=>{
  if(worker.state==='installed'){
   status=navigator.serviceWorker.controller?'Update downloaded. Apply it from the garage.':'App ready to install.'
  }else if(worker.state==='redundant'){
   status='Download interrupted. Check for updates again.'
  }else return
  checking=false
  render()
 }
 worker.addEventListener('statechange',complete)
 complete()
}

// The app's own download waits until the garage stands (race.js), so it does not slow the first picture down.
let start
const started=new Promise(r=>{start=r})
export const startUpdates=start
setTimeout(start,30000)
const ready=supported?started.then(()=>navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})).then(value=>{
 registration=value
 registration.addEventListener('updatefound',()=>watch(registration.installing))
 watch(registration.installing)
 render()
 return registration
}).catch(()=>{
 status='App updates are unavailable in this browser.'
 render()
}):Promise.resolve()

// Files the page loaded without the service worker, handed over once it runs.
const given=new Set()
export async function keepFiles(){
 if(!supported)return
 const worker=(await navigator.serviceWorker.ready).active,base=new URL('./',location.href).href
 const files=performance.getEntriesByType('resource').filter(e=>!e.workerStart&&e.name.startsWith(base)).map(e=>decodeURIComponent(e.name.slice(base.length).split('?')[0])).filter(f=>f&&!given.has(f))
 for(const f of files)given.add(f)
 if(files.length)worker.postMessage({type:'KEEP',files:[...new Set(files)]})
}

window.addEventListener('beforeinstallprompt',event=>{
 event.preventDefault()
 installPrompt=event
 render()
})
window.addEventListener('appinstalled',()=>{
 installPrompt=null
 status='Installed on your device.'
 render()
})
if(supported)navigator.serviceWorker.addEventListener('controllerchange',()=>{
 if(applying)location.reload()
 else render()
})

async function check(){
 if(checking||applying)return
 start()
 const reg=await ready
 if(!reg)return
 if(reg.waiting&&navigator.serviceWorker.controller){
  applying=true
  status='Applying update…'
  render()
  reg.waiting.postMessage({type:'APPLY_UPDATE'})
  return
 }
 checking=true
 status='Checking for updates…'
 render()
 try{
  await reg.update()
  if(reg.installing){
   status='Downloading update…'
   watch(reg.installing)
   render()
   return
  }
  status=reg.waiting?'Update downloaded. Ready to apply.':'Game is up to date.'
 }catch{
  status='Could not check for updates. Try again when connected.'
 }
 checking=false
 render()
}

export function appControls(container){
 const section=document.createElement('div')
 section.className='app-controls'
 currentInstall=document.createElement('button');currentInstall.type='button';currentInstall.textContent='Install app'
 currentInstall.onclick=async()=>{
  if(installPrompt){
   const prompt=installPrompt
   installPrompt=null
   try{
    await prompt.prompt()
    const choice=await prompt.userChoice
    if(choice.outcome==='accepted'){status='Installing Baghdad Rush…';render();return}
   }catch{}
  }
  status='Open this page in Chrome and choose Install app or Add to Home screen from the browser menu.'
  render()
 }
 currentUpdate=document.createElement('button');currentUpdate.type='button';currentUpdate.onclick=check
 currentStatus=document.createElement('small');currentStatus.setAttribute('role','status')
 section.append(currentInstall,currentUpdate,currentStatus)
 container.prepend(section)
 render()
}
