const prefix='hikerun:'+self.registration.scope+':',version=prefix+'forest-24'
const files=['images/forest-title.png','images/bluebird-logo09.png','images/forest-cover.png','index.html','style.css','manifest.webmanifest','images/crest.svg','images/swipe.svg','images/icon192.png','images/icon512.png',...['lib/three.module.min','lib/firebase','history','stats','member','main','audio','chase','canyon','biomes','art','model','run','touch','trees','swing','wildlife','world'].map(n=>'src/'+n+'.js')]
const url=f=>new URL(f,self.registration.scope).href
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll(files.map(f=>new Request(url(f),{cache:'reload'})))
})()))
self.addEventListener('message',e=>{if(e.data==='update')e.waitUntil(self.skipWaiting())})
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key)
 await self.clients.claim()
 const cache=await caches.open(version)
 for(const key of ['trail','forest','wild'])await cache.add(url('audio/'+key+'.mp3')).catch(()=>{})
})()))
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
 const f=req.url.slice(self.registration.scope.length).split('?')[0]||'index.html'
 if(!files.includes(f)&&!/^audio\/(trail|forest|wild)\.mp3$/.test(f))return
 e.respondWith((async()=>{
  const cache=await caches.open(version),cached=await cache.match(url(f))
  if(cached)return cached
  const res=await fetch(req)
  if(res.ok&&res.status===200)await cache.put(url(f),res.clone()).catch(()=>{})
  return res
 })())
})
