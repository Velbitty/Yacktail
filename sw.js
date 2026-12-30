'use strict';
const entry='index.html';
const release='4e4e7cc80748a715';
const version='0.1.4';
const base=self.registration.scope;
const prefix='yacktail-'+base+'-';
const cacheName=prefix+release;
const hashes={"OFL.txt": "d31ddd9f2bed32fd7e302a205cf2380ba0de6529152d239ef99cfb6f261bfc04", "apple-touch-icon.png": "605894773e9414fb16d82073e2616f82af7766da85414dc61ffeac9d0dc89b7d", "context.bin": "cef8425e380404f5e2d15698e9ed17599d47663db5e3a703c04d9a1ce4743ee9", "index.html": "69d27e08af9b48b57c00f8aa76623c6bea9deda983d52fcc13eb28aec6602e9a", "information.html": "38ba1940c9472d70017beb9f6898a0cb7bc0c770237378e10ecfcb3f638107f4", "manifest.webmanifest": "d020b26f7167540f5821e9fdeeac1c64fe86ce48cbfe2511b926a7cbf1e5cbde", "offline.html": "4ad34ce92076d2562f4bc0bf15d4da83fc6e4c751cecc1b5c26ee7de901feaa6", "pwa-icon-192.png": "36954f5cb338e2bada35469e691de10135076a695a4c699198f12c5a8e49831a", "pwa-icon-512.png": "5e8e3fa30db0e700fcb7bd4c1284ae31cc4c30b16205d8a8b72c04def8d250a8", "pwa-icon-maskable.png": "1a27473ee374c7360c63dacbcba51fdf0529501f2bbd6df902bc129900e49260", "pwa.js": "f361e4abb9edb351d8919789d6a2ed632bf42b39d7f635cf5ef1095abcf24c1f", "yacktail.html": "769881c1e57529b584f989a480f303e4a367e748517b15e027cfe29ce24c1c9d"};
const urlFor=name=>new URL(name,base).href;

async function notify(type,detail={}) {
  const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for (const client of clients) {
    if (client.url.startsWith(base)) client.postMessage({type,version,release,...detail});
  }
}
async function checked(response,expected) {
  if (!response?.ok || response.redirected) return false;
  const data=await response.clone().arrayBuffer();
  const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))]
    .map(n=>n.toString(16).padStart(2,'0')).join('');
  return hash===expected;
}

self.addEventListener('install',event=>event.waitUntil((async()=>{
  const pinned=new URL(self.location.href).searchParams.get('release');
  if (pinned && pinned!==release) throw Error('Worker does not match the requested release');
  const existing=(await caches.keys()).filter(k=>k.startsWith(prefix));
  const cache=await caches.open(cacheName);
  const files=Object.entries(hashes);
  let completed=0;
  try {
    for (const [name,expected] of files) {
      const url=urlFor(name);
      await notify('YACKTAIL_PROGRESS',{name,completed,total:files.length});
      // Reuse verified immutable assets, including the model on a UI update.
      // Never alter or remove the old cache during installation.
      let response;
      for (const key of existing) {
        const prior=await caches.match(url,{cacheName:key});
        if (await checked(prior,expected)) {response=prior;break;}
      }
      if (!response) {
        // Request a different CDN cache key when the bytes change. Keep the
        // stored URL canonical so old bookmarks work without a connection.
        const asset=new URL(url);
        asset.searchParams.set('build',expected.slice(0,16));
        response=await fetch(asset,{cache:'no-store',credentials:'same-origin',redirect:'error'});
        if (!await checked(response,expected)) throw Error('Release mismatch: '+name);
      }
      await cache.put(url,response);
      completed++;
    }
    await notify('YACKTAIL_PROGRESS',{completed,total:files.length});
  } catch (error) {
    if (!existing.includes(cacheName)) await caches.delete(cacheName);
    await notify('YACKTAIL_FAILED',{name:files[completed]?.[0]});
    throw error;
  }
})()));

self.addEventListener('message',event=>{
  if (event.data?.type==='YACKTAIL_INFO') {
    event.ports[0]?.postMessage({release,version});
  }
  // Preserve all open pages by default. Only a user's explicit action in an
  // app window can promote the particular worker that was shown as ready.
  if (event.data?.type==='YACKTAIL_APPLY' && event.data.release===release &&
      event.source?.type==='window' && event.source.url.startsWith(base)) {
    event.waitUntil(self.skipWaiting());
  }
});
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
  // Version checks, recovery and service worker scripts must reach the network.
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
