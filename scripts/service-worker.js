const scope=new URL(self.registration.scope)
const prefix='baghdad-rush:'+scope.pathname+':'
const assetCache=prefix+'assets-v1'

function assetUrl(file){
 // The host redirects /index.html to /. A redirected cached response
 // cannot be returned to a navigation with redirect mode manual.
 const url=new URL(file==='index.html'?'./':file,scope)
 url.searchParams.set('br',ASSETS[file])
 return url.href
}

self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const assets=await caches.open(assetCache)
  // Batch requests so install does not compete with every initial asset at once.
  for(let i=0;i<SHELL.length;i+=6){
   await Promise.all(SHELL.slice(i,i+6).map(async file=>{
    const key=assetUrl(file)
    if(await assets.match(key))return
    const response=await fetch(key,{cache:'reload',redirect:'error'})
    if(!response.ok)throw Error('Could not download '+file)
    await assets.put(key,response)
   }))
  }
 })())
})

self.addEventListener('message',event=>{
 if(event.data?.type==='APPLY_UPDATE')event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  await self.clients.claim()
  for(const key of await caches.keys()){
   if(key.startsWith(prefix+'release:'))await caches.delete(key)
  }
  const assets=await caches.open(assetCache)
  const current=new Set(Object.keys(ASSETS).map(assetUrl))
  for(const request of await assets.keys())if(!current.has(request.url))await assets.delete(request)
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
  const cached=await assets.match(key)
  if(cached)return cached
  const response=await fetch(key,{redirect:'error'})
  if(response.ok)await assets.put(key,response.clone()).catch(()=>{})
  return response
 })())
})
