// Retire the old precacher. Do not evict a working offline install or interrupt
// an active race. Online navigations always fetch the move page.
'use strict';
const prefix = 'gully-rush-offline-';
const releases = async () => (await caches.keys()).filter(key => key.startsWith(prefix));
self.addEventListener('activate', event => event.waitUntil((async () => {
  if (!(await releases()).length) await self.registration.unregister();
})()));
self.addEventListener('fetch', event => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || req.headers.has('Authorization')) return;
  const page = req.mode === 'navigate';
  const path = url.pathname.replace(/\/index\.html$/, '/').replace(/^\/(race|blr|kol|mum|del)$/, '/$1/');
  if (page ? !/^\/(?:race\/|blr\/|kol\/|mum\/|del\/)?$/.test(path)
           : url.search || !/\.(?:webp|png|jpg|ico|mp3|webmanifest)$/.test(path)) return;
  event.respondWith((async () => {
    let response;
    try {
      response = await fetch(req);
      if (response.status !== 404 && response.status < 500) return response;
    } catch { /* offline */ }
    for (const key of (await releases()).reverse()) {
      const cached = await (await caches.open(key)).match(new URL(path, url.origin).href);
      if (cached) return cached;
    }
    return response || Response.error();
  })());
});

// Keep the old game's status indicator accurate until a successful online move.
self.addEventListener('message', event => {
  const port=event.ports?.[0];
  if(!port || !['offline-check','offline-repair'].includes(event.data))return;
  event.waitUntil((async()=>{
    const required=['/','/blr/','/kol/','/mum/','/del/','/race/','/manifest.webmanifest'];
    for(const key of await releases()){
      const cache=await caches.open(key);
      const existing=new Set((await cache.keys()).map(item=>item.url));
      if(required.every(path=>existing.has(new URL(path,self.location.origin).href)))return true;
    }
    return false;
  })().then(ok=>port.postMessage(ok),()=>port.postMessage(false)));
});
