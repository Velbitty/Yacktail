'use strict';
const entry='index.html';
const prefix='yacktail-'+self.registration.scope+'-';
const cacheName=prefix+'d7c32c04a03a3508';
const hashes={"OFL.txt": "d31ddd9f2bed32fd7e302a205cf2380ba0de6529152d239ef99cfb6f261bfc04", "apple-touch-icon.png": "605894773e9414fb16d82073e2616f82af7766da85414dc61ffeac9d0dc89b7d", "index.html": "7658c876d6762e3f9856dc21205d759ef29579534b6e712c7e3945630aa24b2e", "information.html": "c760e545ad35dd66684505d8a70bae663088d44c0b3cb968b3ec72713e0f9e55", "manifest.webmanifest": "e8925ff5143607a39e5f35f25a6c0d0abc0637ad17fa23381c7480c9d42979f3", "offline.html": "0713b721b38c3d077f9b32daaa009762f9ea7da4750f83800fa8c41395d628e2", "pwa-icon-192.png": "36954f5cb338e2bada35469e691de10135076a695a4c699198f12c5a8e49831a", "pwa-icon-512.png": "5e8e3fa30db0e700fcb7bd4c1284ae31cc4c30b16205d8a8b72c04def8d250a8", "pwa-icon-maskable.png": "1a27473ee374c7360c63dacbcba51fdf0529501f2bbd6df902bc129900e49260", "pwa.js": "6260aa2ff7f1d9e37cdf6d48f9c100faca041770e77e613a12ec639b2a0495dd", "yacktail.html": "eb10ecf56cf29983f642351f72522f50cf52493dee8ce2eae14a4473968a7c8f"};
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
