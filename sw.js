'use strict';
const entry='index.html';
const prefix='yacktail-'+self.registration.scope+'-';
const cacheName=prefix+'ea88161c98356074';
const hashes={"OFL.txt": "d31ddd9f2bed32fd7e302a205cf2380ba0de6529152d239ef99cfb6f261bfc04", "apple-touch-icon.png": "605894773e9414fb16d82073e2616f82af7766da85414dc61ffeac9d0dc89b7d", "index.html": "8477daa2570b8acb2de793872c18d441ab1d308977beca3852e8b3dfa10545aa", "information.html": "26447f6a8b097d0e4301c04a85e03aee3a2335a92e8f84d06524a0091042b6dc", "manifest.webmanifest": "36217302b2fdae841c555412743559820d57eb543ce61f95946db36def63cd0c", "offline.html": "0713b721b38c3d077f9b32daaa009762f9ea7da4750f83800fa8c41395d628e2", "pwa-icon-192.png": "36954f5cb338e2bada35469e691de10135076a695a4c699198f12c5a8e49831a", "pwa-icon-512.png": "5e8e3fa30db0e700fcb7bd4c1284ae31cc4c30b16205d8a8b72c04def8d250a8", "pwa-icon-maskable.png": "1a27473ee374c7360c63dacbcba51fdf0529501f2bbd6df902bc129900e49260", "pwa.js": "df79b5b5e81898b00a9263dfef3cb68b2c6d1bf5168a89e5642b4c2d0a540424", "yacktail.html": "f91f9dedbdedd0513b0d3a3a1163b077d73e92ca0612d5938244eba62c70ab26"};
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
