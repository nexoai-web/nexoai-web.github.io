// Page: network first, cached copy when offline. Models: cache first, they change only with the version below.
const CACHE='nexo-dialogue-c076a8e-1';
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.add('./')).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('nexo-')&&x!=='nexo-paint-models'&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 const save=r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(CACHE).then(x=>x.put(e.request,c)))}return r};
 if(u.pathname.includes('/models/'))e.respondWith(caches.match(e.request).then(h=>h||fetch(e.request).then(save)));
 else if(e.request.mode==='navigate')e.respondWith(fetch(e.request).then(save).catch(()=>caches.match(e.request).then(h=>h||caches.match('./'))));
});
