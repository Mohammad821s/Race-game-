const scope=new URL(self.registration.scope)
const prefix='baghdad-rush:'+scope.pathname+':'
// Only files whose content was checked against ASSETS. v1 (up to v16.38) was filled without a look.
const assetCache=prefix+'assets-v2',unchecked=prefix+'assets-v1'

function assetUrl(file){
 // The host redirects /index.html to /. A redirected cached response
 // cannot be returned to a navigation with redirect mode manual.
 const url=new URL(file==='index.html'?'./':file,scope)
 url.searchParams.set('br',ASSETS[file])
 return url.href
}

// The host's network keeps a file for up to ten minutes and ignores the ?br= in its address, so right after a release it can
// still hand out the old one. Kept under the new name it stays in the phone for good: an old script beside new models
// took the trees away (v16.38). So nothing is kept before its content is the one this release was built with.
async function right(response,file){
 const sum=new Uint8Array(await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer()))
 return Array.from(sum.subarray(0,10),b=>b.toString(16).padStart(2,'0')).join('')===ASSETS[file]
}
// What this device has already, or nothing.
async function kept(assets,file){
 const key=assetUrl(file),have=await assets.match(key)
 if(have)return have
 const old=await (await caches.open(unchecked)).match(key)
 if(!old||!await right(old,file))return
 await assets.put(key,old.clone()).catch(()=>{})
 return old
}
const pause=s=>new Promise(r=>setTimeout(r,s*1000))

// From the network. The browser asks the host whether its own copy is still the right one, so what the page has just loaded is not
// downloaded a second time. The address is the page's own: the host ignores ?br= anyway.
const download=(file,again)=>fetch(new URL(file==='index.html'?'./':file,scope),{cache:again?'reload':'no-cache',redirect:'error'})

self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const assets=await caches.open(assetCache)
  // Batch requests so install does not compete with every initial asset at once.
  for(let i=0;i<SHELL.length;i+=6){
   await Promise.all(SHELL.slice(i,i+6).map(async file=>{
    if(await kept(assets,file))return
    for(const wait of [0,5,20,45]){
     await pause(wait)
     const response=await download(file,wait)
     if(!response.ok)throw Error('Could not download '+file)
     if(await right(response,file))return assets.put(assetUrl(file),response)
    }
    // The version on this device stays whole. The next visit tries again.
    throw Error('Still the old '+file)
   }))
  }
 })())
})

self.addEventListener('message',event=>{
 if(event.data?.type==='APPLY_UPDATE')event.waitUntil(self.skipWaiting())
 // What the page loaded before this worker was there: kept too, or the next visit downloads it again.
 if(event.data?.type==='KEEP')event.waitUntil((async()=>{
  const assets=await caches.open(assetCache)
  for(const file of event.data.files){
   if(!Object.hasOwn(ASSETS,file)||file.endsWith('.html')||await kept(assets,file))continue
   const response=await download(file).catch(()=>null)
   if(response?.ok&&await right(response,file))await assets.put(assetUrl(file),response).catch(()=>{})
  }
 })())
})

self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  await self.clients.claim()
  for(const key of await caches.keys()){
   if(key.startsWith(prefix+'release:'))await caches.delete(key)
  }
  const assets=await caches.open(assetCache),old=await caches.open(unchecked)
  const current=new Set(Object.keys(ASSETS).map(assetUrl)),have=new Set
  for(const request of await assets.keys())if(current.has(request.url))have.add(request.url);else await assets.delete(request)
  // The rest of the old store moves over file by file, when it is asked for.
  for(const request of await old.keys())if(!current.has(request.url)||have.has(request.url))await old.delete(request)
 })())
})

self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url)
 if(request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname)||request.headers.has('range'))return
 let file=url.pathname.slice(scope.pathname.length)
 if(!file&&request.mode==='navigate')file='index.html'
 if(!Object.hasOwn(ASSETS,file)||(file!=='index.html'&&file.endsWith('.html')))return
 event.respondWith((async()=>{
  const key=assetUrl(file)
  const assets=await caches.open(assetCache)
  const cached=await kept(assets,file)
  if(cached)return cached
  const response=await download(file)
  // Played at once, kept only when it is the right one.
  if(response.ok){const copy=response.clone();event.waitUntil((async()=>{
   // For the Performance report: this one came over the network.
   (await self.clients.get(event.clientId))?.postMessage({type:'DOWNLOADED',file})
   if(await right(copy,file))await assets.put(key,copy)
  })().catch(()=>{}))}
  return response
 })())
})
