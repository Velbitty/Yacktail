'use strict';
const entry='index.html';
const release='da4599174a2e9ad3';
const version='0.1.18';
const base=self.registration.scope;
const prefix='yacktail-'+base+'-';
const cacheName=prefix+release;
const speechStore='yacktail-speech-5b70db4fa8c56549063892c301a2d8131e7b5d07-'+base;
const hashes={"E5-MIT.txt": "854f5ba9b89cdc595e8c88103d2797b2983bb42af328fa5c4c768099f93679f9", "OFL.txt": "d31ddd9f2bed32fd7e302a205cf2380ba0de6529152d239ef99cfb6f261bfc04", "apple-touch-icon.png": "605894773e9414fb16d82073e2616f82af7766da85414dc61ffeac9d0dc89b7d", "context.bin": "7cf3413783f5c97ff449b919c9adf30c92cf95bb4d1b19b3296e39d300c2403b", "dictation-NOTICES.txt": "ae9c8aea4753012c180ea590d6eb5c275fe60d714108ab9fe61d5382054ea78f", "dictation-capture.js": "733a187994a7ccb1681bc06fa22975f2118398bce5ffbbe67c1def1d5b1838b8", "dictation-core.js": "5949c7bebc4f8b54100ba815be2faa166927a68b861b773bd32164e90afeea2a", "dictation-core.wasm": "74ba1af1c0ef0d1add730a5e4e17a8d0acf519c0d93dee538eff3f129bb1f264", "dictation-worker.js": "07f944d3a0ed2fda09f4bd6836d107ee6af9feef4c045da0554d3d2e4c5a5716", "index.html": "ab2334da3ef85cf51fb3b146f136e678332d99f581fc24185039bddd15553567", "information.html": "2e4965e70434a8e3e6314691e8af9f4f5e688c36987c5531576e3650cfcb467a", "manifest.webmanifest": "e23d2eb17d90f7ad5ed795a45f5063f693dffac91eaba95ae93216f0354c0bd7", "offline.html": "4ad34ce92076d2562f4bc0bf15d4da83fc6e4c751cecc1b5c26ee7de901feaa6", "pwa-icon-192.png": "36954f5cb338e2bada35469e691de10135076a695a4c699198f12c5a8e49831a", "pwa-icon-512.png": "5e8e3fa30db0e700fcb7bd4c1284ae31cc4c30b16205d8a8b72c04def8d250a8", "pwa-icon-maskable.png": "1a27473ee374c7360c63dacbcba51fdf0529501f2bbd6df902bc129900e49260", "pwa.js": "0a1828d2dace270a589ef75c03a2231cf19cf515d2edfc7e5346face5786537e", "semantic.bin": "d4d2060e2a2c266274c9bc58f89ec9087326ca31e3bfd4a464aba7a4cd4f9ffc", "sequence.bin": "380c6f884899dfafb8c8bf6661e0c04b906809fa8b59d33b7030f88313aa3d00", "voice-NOTICES.txt": "04e50386eaa1bc9e42b72bdcfdceb4cf78050706f193e85998aad24449732db6", "voice-compute.js": "257062c3b6539cdf8f3ccb8eeb41879f15f231a464d9ae157efd4a32c27e0061", "voice-core.js": "04fe6a6d5d98875e679ac82369fb89cc10f32285b60996bc7aa2363eb894dddc", "voice-core.wasm": "3d3bbeb0d01adedf42cbaa008e885119f7c6d7eb2f140234a81229035c51014c", "voice-parallel.js": "f5c5800d71f124020f085eb340e97689b623dace0214ab6aff1ef31da27bc6eb", "voice-parallel.wasm": "e7e767fa0441b69befd7552d75a590f3c8ed7abeedf2d0a4638d3c7f239c9fc9", "voice-protocol.js": "2461f33fc7711854698196e8477a3de0c4b31360d56b6f52aeb5cc7eb306dc53", "voice-samples.bin": "ccb74b04ca461071d4a40add3ceaf37a860fb92027a704d7a34f97f6abb84204", "voice-worker.js": "6bc4ede17acee4c1e62525ab081c65a661371f5593f4bfdcf7abe0e479e28a8b", "yacktail.html": "4d99b94c6e1b2e2dec514754df9e0bca55446a1374aaa58d326078677b981991"};
const sizes={"E5-MIT.txt": 1609, "OFL.txt": 4418, "apple-touch-icon.png": 6502, "context.bin": 26406608, "dictation-NOTICES.txt": 10086, "dictation-capture.js": 740, "dictation-core.js": 129105, "dictation-core.wasm": 4732861, "dictation-worker.js": 12389, "index.html": 13173698, "information.html": 826949, "manifest.webmanifest": 891, "offline.html": 513, "pwa-icon-192.png": 6860, "pwa-icon-512.png": 19125, "pwa-icon-maskable.png": 16709, "pwa.js": 21869, "semantic.bin": 29872268, "sequence.bin": 4959612, "voice-NOTICES.txt": 14587, "voice-compute.js": 2228, "voice-core.js": 14285, "voice-core.wasm": 3951248, "voice-parallel.js": 18991, "voice-parallel.wasm": 3982335, "voice-protocol.js": 439, "voice-samples.bin": 2526376, "voice-worker.js": 128730};
const urlFor=name=>new URL(name,base).href;
// Inlined in both the page and the worker. The portable HTML is assembled
// locally. Optional libraries and the version check are not install assets.
function installFiles(hashes) {
  return Object.entries(hashes).filter(([name])=>name!=='yacktail.html');
}
async function matchesDigest(data,expected) {
  const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))]
    .map(n=>n.toString(16).padStart(2,'0')).join('');
  return hash===expected;
}
async function reusableFile(existing,url,expected,keep=false) {
  for (const cacheName of existing) {
    const response=await caches.match(url,{cacheName});
    if (!response?.ok || response.redirected) continue;
    // The estimate consumes one file at a time. Only the installer needs
    // a second copy to store in the new cache after verifying its content.
    const data=await (keep?response.clone():response).arrayBuffer();
    if (await matchesDigest(data,expected)) return response;
  }
  return null;
}


// A newly opened window can join a transfer between stream chunks.
let latestProgress;
async function notify(type,detail={}) {
  const message={type,version,release,...detail};
  if (type==='YACKTAIL_PROGRESS') latestProgress=message;
  if (type==='YACKTAIL_FAILED') latestProgress=null;
  const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for (const client of clients) {
    if (client.url.startsWith(base)) client.postMessage(message);
  }
}
async function readWithProgress(body,size,report) {
  // Count decoded asset bytes, so compressed and uncompressed hosting give
  // the same denominator. No partial response ever enters the release cache.
  const bytes=new Uint8Array(size);
  const reader=body.getReader();
  let at=0,last=performance.now(),reported=0;
  try {
    for (;;) {
      const {done,value}=await reader.read();
      if (done) break;
      if (at+value.byteLength>size) throw Error('Release size mismatch');
      bytes.set(value,at);
      at+=value.byteLength;
      if (at>=100000 && at<size && (performance.now()-last>=180 || at-reported>=2000000)) {
        await report(at);
        reported=at;
        last=performance.now();
      }
    }
  } finally {reader.releaseLock();}
  if (at!==size) throw Error('Incomplete release asset');
  if (reported) await report(0); // The remaining work is validation, not download.
  return bytes;
}
async function checked(response,expected,size,report) {
  if (!response?.ok || response.redirected) return false;
  const copy=response.clone();
  const data=report && size>=1000000 && copy.body?.getReader?
    await readWithProgress(copy.body,size,report):await copy.arrayBuffer();
  return matchesDigest(data,expected);
}

// On a cold start the first client may already be fetching the same
// language models. An absent, old or closed window never blocks installation.
async function initialModel(name,digest) {
  if (name!=='context.bin' && name!=='sequence.bin') return null;
  const pages=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const page=pages.find(c=>c.url.startsWith(base) && ['',entry].includes(new URL(c.url).pathname.slice(new URL(base).pathname.length)));
  if (!page) return null;
  const channel=new MessageChannel();
  try {
    const bytes=await new Promise(resolve=>{
      let timer=setTimeout(()=>resolve(null),1200),pending=false;
      const finish=value=>{clearTimeout(timer);resolve(value);};
      channel.port1.onmessage=e=>{
        if (!pending && e.data==='loading') {
          pending=true;
          clearTimeout(timer);
          timer=setTimeout(()=>resolve(null),45000);
        } else finish(e.data);
      };
      channel.port1.onmessageerror=()=>finish(null);
      try {page.postMessage({type:'YACKTAIL_MODEL',name,digest},[channel.port2]);}
      catch {finish(null);}
    });
    if (!(bytes instanceof ArrayBuffer)) return null;
    const response=new Response(bytes,{headers:{'Content-Type':'application/octet-stream'}});
    return await checked(response,digest)?response:null;
  } finally {channel.port1.close();}
}

self.addEventListener('install',event=>event.waitUntil((async()=>{
  const pinned=new URL(self.location.href).searchParams.get('release');
  if (pinned && pinned!==release) throw Error('Worker does not match the requested release');
  const existing=(await caches.keys()).filter(k=>k.startsWith(prefix));
  const cache=await caches.open(cacheName);
  const files=installFiles(hashes);
  let completed=0;
  const progress=(name,received=0)=>notify('YACKTAIL_PROGRESS',{
    name,completed,total:files.length,
    ...(received?{fileReceived:received,fileSize:sizes[name]}:{})
  });
  try {
    for (const [name,expected] of files) {
      const url=urlFor(name);
      await progress(name);
      // Reuse verified immutable assets, including the model on a UI update.
      // Never alter or remove the old cache during installation.
      let response=await reusableFile(existing,url,expected,true);
      if (!response && !self.registration.active) response=await initialModel(name,expected);
      if (!response) {
        // Request a different CDN cache key when the bytes change. Keep the
        // stored URL canonical so old bookmarks work without a connection.
        const asset=new URL(url);
        asset.searchParams.set('build',expected.slice(0,16));
        response=await fetch(asset,{cache:'no-store',credentials:'same-origin',redirect:'error'});
        if (!await checked(response,expected,sizes[name],bytes=>progress(name,bytes))) throw Error('Release mismatch: '+name);
      }
      await cache.put(url,response);
      completed++;
    }
    await progress();
  } catch (error) {
    if (!existing.includes(cacheName)) await caches.delete(cacheName);
    await notify('YACKTAIL_FAILED',{name:files[completed]?.[0]});
    throw error;
  }
})()));

self.addEventListener('message',event=>{
  if (event.data?.type==='YACKTAIL_PROGRESS_REQUEST' && event.data.release===release &&
      event.source?.type==='window' && event.source.url.startsWith(base) && latestProgress) {
    event.source.postMessage(latestProgress);
  }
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
// The standalone version embeds all model bytes as base64. Build it only
// on request, using the cached release. Do not fetch another ~80 MiB at
// install time or hold a second cache copy during updates.
const portableEdits=[["<link rel=\"icon\" href=\"data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgNDIgNDIiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMWEyMjMxIiBzdHJva2Utd2lkdGg9IjIuOSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBhcmlhLWhpZGRlbj0idHJ1ZSI+CiAgPGcgdHJhbnNmb3JtPSJyb3RhdGUoNDMgMTggMjMpIj4KICAgIDxyZWN0IHg9IjguNCIgeT0iNCIgd2lkdGg9IjE5LjIiIGhlaWdodD0iMzciIHJ4PSI5LjYiIGZpbGw9IiNmZmZlZmEiLz4KICAgIDxwYXRoIGQ9Ik04LjQgMjJWMTMuNmE5LjYgOS42IDAgMCAxIDE5LjIgMFYyMloiIGZpbGw9IiNmZmRmNDUiLz4KICAgIDxwYXRoIGQ9Ik0xMyAxNHEuMi00IDQtNSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIuNiIvPgogIDwvZz4KICA8cGF0aCBkPSJNMzUgMS44cS41IDYgNS4yIDYuN1EzNS42IDkgMzUgMTVxLS44LTUuOS01LjQtNi41UTM0IDcuNyAzNSAxLjhaIiBmaWxsPSIjMWEyMjMxIiBzdHJva2Utd2lkdGg9IjEuNiIvPgogIDxwYXRoIGQ9Ik0zMCAyOS44djhtLTQtNGg4IiBzdHJva2Utd2lkdGg9IjIuNiIvPgo8L3N2Zz4K\"><link rel=\"manifest\" href=\"./manifest.webmanifest\"><link rel=\"apple-touch-icon\" href=\"./apple-touch-icon.png\"><meta name=\"apple-mobile-web-app-capable\" content=\"yes\">","<link rel=\"icon\" href=\"data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgNDIgNDIiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMWEyMjMxIiBzdHJva2Utd2lkdGg9IjIuOSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBhcmlhLWhpZGRlbj0idHJ1ZSI+CiAgPGcgdHJhbnNmb3JtPSJyb3RhdGUoNDMgMTggMjMpIj4KICAgIDxyZWN0IHg9IjguNCIgeT0iNCIgd2lkdGg9IjE5LjIiIGhlaWdodD0iMzciIHJ4PSI5LjYiIGZpbGw9IiNmZmZlZmEiLz4KICAgIDxwYXRoIGQ9Ik04LjQgMjJWMTMuNmE5LjYgOS42IDAgMCAxIDE5LjIgMFYyMloiIGZpbGw9IiNmZmRmNDUiLz4KICAgIDxwYXRoIGQ9Ik0xMyAxNHEuMi00IDQtNSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIuNiIvPgogIDwvZz4KICA8cGF0aCBkPSJNMzUgMS44cS41IDYgNS4yIDYuN1EzNS42IDkgMzUgMTVxLS44LTUuOS01LjQtNi41UTM0IDcuNyAzNSAxLjhaIiBmaWxsPSIjMWEyMjMxIiBzdHJva2Utd2lkdGg9IjEuNiIvPgogIDxwYXRoIGQ9Ik0zMCAyOS44djhtLTQtNGg4IiBzdHJva2Utd2lkdGg9IjIuNiIvPgo8L3N2Zz4K\">"],["<script src=\"./pwa.js?build=0a1828d2dace270a\"></script>","<template id=\"portable-help\"><div class=\"help-licenses\"><details><summary>서체 라이선스</summary><pre lang=\"en\" style=\"white-space:pre-wrap\">Copyright (c) 2021, Kil Hyung-jin (https://github.com/orioncactus/pretendard),\nwith Reserved Font Name Pretendard.\n\nThis Font Software is licensed under the SIL Open Font License, Version 1.1.\nThis license is copied below, and is also available with a FAQ at:\nhttps://scripts.sil.org/OFL\n\n\n-----------------------------------------------------------\nSIL OPEN FONT LICENSE Version 1.1 - 26 February 2007\n-----------------------------------------------------------\n\nPREAMBLE\nThe goals of the Open Font License (OFL) are to stimulate worldwide\ndevelopment of collaborative font projects, to support the font creation\nefforts of academic and linguistic communities, and to provide a free and\nopen framework in which fonts may be shared and improved in partnership\nwith others.\n\nThe OFL allows the licensed fonts to be used, studied, modified and\nredistributed freely as long as they are not sold by themselves. The\nfonts, including any derivative works, can be bundled, embedded, \nredistributed and/or sold with any software provided that any reserved\nnames are not used by derivative works. The fonts and derivatives,\nhowever, cannot be released under any other type of license. The\nrequirement for fonts to remain under this license does not apply\nto any document created using the fonts or their derivatives.\n\nDEFINITIONS\n&quot;Font Software&quot; refers to the set of files released by the Copyright\nHolder(s) under this license and clearly marked as such. This may\ninclude source files, build scripts and documentation.\n\n&quot;Reserved Font Name&quot; refers to any names specified as such after the\ncopyright statement(s).\n\n&quot;Original Version&quot; refers to the collection of Font Software components as\ndistributed by the Copyright Holder(s).\n\n&quot;Modified Version&quot; refers to any derivative made by adding to, deleting,\nor substituting -- in part or in whole -- any of the components of the\nOriginal Version, by changing formats or by porting the Font Software to a\nnew environment.\n\n&quot;Author&quot; refers to any designer, engineer, programmer, technical\nwriter or other person who contributed to the Font Software.\n\nPERMISSION &amp; CONDITIONS\nPermission is hereby granted, free of charge, to any person obtaining\na copy of the Font Software, to use, study, copy, merge, embed, modify,\nredistribute, and sell modified and unmodified copies of the Font\nSoftware, subject to the following conditions:\n\n1) Neither the Font Software nor any of its individual components,\nin Original or Modified Versions, may be sold by itself.\n\n2) Original or Modified Versions of the Font Software may be bundled,\nredistributed and/or sold with any software, provided that each copy\ncontains the above copyright notice and this license. These can be\nincluded either as stand-alone text files, human-readable headers or\nin the appropriate machine-readable metadata fields within text or\nbinary files as long as those fields can be easily viewed by the user.\n\n3) No Modified Version of the Font Software may use the Reserved Font\nName(s) unless explicit written permission is granted by the corresponding\nCopyright Holder. This restriction only applies to the primary font name as\npresented to the users.\n\n4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font\nSoftware shall not be used to promote, endorse or advertise any\nModified Version, except to acknowledge the contribution(s) of the\nCopyright Holder(s) and the Author(s) or with their explicit written\npermission.\n\n5) The Font Software, modified or unmodified, in part or in whole,\nmust be distributed entirely under this license, and must not be\ndistributed under any other license. The requirement for fonts to\nremain under this license does not apply to any document created\nusing the Font Software.\n\nTERMINATION\nThis license becomes null and void if any of the above conditions are\nnot met.\n\nDISCLAIMER\nTHE FONT SOFTWARE IS PROVIDED &quot;AS IS&quot;, WITHOUT WARRANTY OF ANY KIND,\nEXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF\nMERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT\nOF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE\nCOPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,\nINCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL\nDAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING\nFROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM\nOTHER DEALINGS IN THE FONT SOFTWARE.</pre></details><details><summary>E5 라이선스</summary><pre lang=\"en\" style=\"white-space:pre-wrap\">This distribution contains modified weights and a subset of the tokenizer\nof multilingual-e5-small by intfloat, published under the MIT License.\nhttps://huggingface.co/intfloat/multilingual-e5-small/tree/614241f622f53c4eeff9890bdc4f31cfecc418b3\nE5, Copyright (c) Microsoft Corporation and contributors.\nhttps://github.com/microsoft/unilm/tree/master/e5\n\nYacktail modifications: Korean sub-vocabulary, row-wise int8 quantization,\n128-token windows, separate locally fitted readouts for educational prompts.\nThe source authors do not endorse or medically validate Yacktail.\n\nMIT License\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the &quot;Software&quot;), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED &quot;AS IS&quot;, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.\n</pre></details></div></template>"]];
async function* portableParts(cache,shell) {
  const enc=new TextEncoder();
  for (const [old,value] of portableEdits) shell=shell.replace(old,()=>value);
  let at=0;
  for (const marker of shell.matchAll(/id="(context|sequence|semantic)-weights">/g)) {
    const end=marker.index+marker[0].length;
    yield enc.encode(shell.slice(at,end));
    at=end;
    const response=await cache.match(urlFor(marker[1]+'.bin'));
    if (!response) throw Error('Model missing from cache');
    const bytes=new Uint8Array(await response.arrayBuffer());
    const block=3*8192;
    for(let i=0;i<bytes.length;i+=block) {
      const chunk=bytes.subarray(i,i+block);
      const ascii=chunk.toBase64?chunk.toBase64():btoa(String.fromCharCode(...chunk));
      yield enc.encode(ascii);
    }
  }
  yield enc.encode(shell.slice(at));
}
async function portable(cache) {
  const source=await cache.match(urlFor(entry));
  if (!source) return Response.error();
  const iterator=portableParts(cache,await source.text());
  const stream=new ReadableStream({
    async pull(out) {
      const chunk=await iterator.next();
      if (chunk.done) out.close(); else out.enqueue(chunk.value);
    },
    cancel(){return iterator.return();}
  });
  return new Response(stream,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}
// Shared WASM memory needs a cross-origin isolated document and workers.
// Only opt in on a fresh navigation with a locally installed model. Never
// reload existing tabs, rewrite third-party responses or change cached bytes.
async function speechPolicy(request,name,response) {
  const page=name===entry && request.mode==='navigate';
  if (!page && !['voice-worker.js','voice-compute.js'].includes(name)) return response;
  try {
    if (!await caches.has(speechStore)) return response;
    if (page && (await (await caches.open(speechStore)).keys()).length!==21) return response;
    const headers=new Headers(response.headers);
    if (page && !headers.has('Cross-Origin-Opener-Policy')) headers.set('Cross-Origin-Opener-Policy','same-origin');
    if (!headers.has('Cross-Origin-Embedder-Policy')) headers.set('Cross-Origin-Embedder-Policy','require-corp');
    headers.delete('Content-Encoding');
    headers.delete('Content-Length');
    return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
  } catch {return response;}
}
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
    if (name==='yacktail.html') return portable(cache);
    const asset=await cache.match(urlFor(name));
    if (asset) return speechPolicy(request,name,asset);
    try {return await fetch(request);}
    catch {
      if(request.mode==='navigate') return (await cache.match(urlFor('offline.html'))) || Response.error();
      return Response.error();
    }
  })());
});
