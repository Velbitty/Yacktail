'use strict';
const entry='index.html';
const prefix='yacktail-'+self.registration.scope+'-';
const cacheName=prefix+'6f61daa71887874b';
const hashes={"OFL.txt": "d31ddd9f2bed32fd7e302a205cf2380ba0de6529152d239ef99cfb6f261bfc04", "apple-touch-icon.png": "605894773e9414fb16d82073e2616f82af7766da85414dc61ffeac9d0dc89b7d", "context.bin": "9ad840eb84991c74bac6897c93fc92d3fa6ec9dcbb02fdc860130495898467a3", "index.html": "3efa31b95671a59177e641c4b6a65c34d6f963410f2684d1f8393d6215996e31", "information.html": "a7809cf1e79dba83d5088b81d37c4320d36ba7828d1cd2de6fec04368e514118", "manifest.webmanifest": "d020b26f7167540f5821e9fdeeac1c64fe86ce48cbfe2511b926a7cbf1e5cbde", "offline.html": "4ad34ce92076d2562f4bc0bf15d4da83fc6e4c751cecc1b5c26ee7de901feaa6", "pwa-icon-192.png": "36954f5cb338e2bada35469e691de10135076a695a4c699198f12c5a8e49831a", "pwa-icon-512.png": "5e8e3fa30db0e700fcb7bd4c1284ae31cc4c30b16205d8a8b72c04def8d250a8", "pwa-icon-maskable.png": "1a27473ee374c7360c63dacbcba51fdf0529501f2bbd6df902bc129900e49260", "pwa.js": "df79b5b5e81898b00a9263dfef3cb68b2c6d1bf5168a89e5642b4c2d0a540424", "yacktail.html": "dbe36fd761396bd64b83107459723ef88bee3c1b840ec109dcde9583ca65d082"};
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
