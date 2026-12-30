'use strict';
const entry='index.html';
const prefix='yacktail-'+self.registration.scope+'-';
const cacheName=prefix+'73385f2a92f08e52';
const hashes={"OFL.txt": "d31ddd9f2bed32fd7e302a205cf2380ba0de6529152d239ef99cfb6f261bfc04", "apple-touch-icon.png": "605894773e9414fb16d82073e2616f82af7766da85414dc61ffeac9d0dc89b7d", "index.html": "b9a59a341fc2a665bbb64c0676ef3f56d740828e834dcf7b9f2bee47ca638c7d", "information.html": "7a57232333b243956325cb234a5c4539b60123573711d9d5894ed95de0407556", "manifest.webmanifest": "36217302b2fdae841c555412743559820d57eb543ce61f95946db36def63cd0c", "offline.html": "0713b721b38c3d077f9b32daaa009762f9ea7da4750f83800fa8c41395d628e2", "pwa-icon-192.png": "36954f5cb338e2bada35469e691de10135076a695a4c699198f12c5a8e49831a", "pwa-icon-512.png": "5e8e3fa30db0e700fcb7bd4c1284ae31cc4c30b16205d8a8b72c04def8d250a8", "pwa-icon-maskable.png": "1a27473ee374c7360c63dacbcba51fdf0529501f2bbd6df902bc129900e49260", "pwa.js": "df79b5b5e81898b00a9263dfef3cb68b2c6d1bf5168a89e5642b4c2d0a540424", "yacktail.html": "761c8d8309a71c931fe78abc364141de916473d803a2ebeb5a70d9f524163f06"};
const base=self.registration.scope;
const urlFor=name=>new URL(name,base).href;

self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  for(const [name,expected] of Object.entries(hashes)){
    const url=urlFor(name);
    const response=await fetch(url,{cache:'reload',credentials:'same-origin'});
    if (!response.ok || response.redirected) throw Error('Asset unavailable: '+name);
    const data=await response.clone().arrayBuffer();
    const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))]
      .map(n=>n.toString(16).padStart(2,'0')).join('');
    if (hash!==expected) throw Error('Release mismatch: '+name);
    await cache.put(url,response);
  }
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for (const name of await caches.keys()) {
    if(name.startsWith(prefix) && name!==cacheName) await caches.delete(name);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if (request.method!=='GET'||request.headers.has('authorization')||request.headers.has('range')) return;
  const url=new URL(request.url);
  if (!url.href.startsWith(base)) return;
  const name=url.pathname.slice(new URL(base).pathname.length)||entry;
  if (!Object.hasOwn(hashes,name)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    const asset=await cache.match(urlFor(name));
    if (asset) return asset;
    try {return await fetch(request);}
    catch {
      if(request.mode==='navigate') return (await cache.match(urlFor('offline.html'))) || Response.error();
      return Response.error();
    }
  })());
});
