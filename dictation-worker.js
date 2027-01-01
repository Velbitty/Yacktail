// Dedicated one-shot worker. Only an explicit model install uses the network
// beyond the local app. No recording, transcript, or app URL goes to the host.
import init from './dictation-core.js?build=5949c7bebc4f8b54';
const spec={"revision": "5359861c739e955e79d9a303bcbc70fb988958b1", "models": {"base": {"file": "ggml-base-q5_1.bin", "bytes": 59707625, "sha": "422f1ae452ade6f30a004d7e5c6a43195e4433bc370bf23fac9cc591f01a8898", "parts": ["af5b4d5c35b0d7094585ce0a2b5b699bc9c8e8c0668c8704b0ba523d42c6a045", "55b2eb463d1ee518e7b5652ef11b69b1115e2c381a519cdda6b44f83511c2c37", "0fd29ce6483ba4e4a64754afdc6d814b1022ebcb127cb3dca79580e8e7d92fae", "872feb8c175835a0d22ccadf3c69d3aab21c6f203eaea44b5fc35b25146f0c1a", "207aab2e8c6256d82b09263aa81b1cbfc13fb51305498d16779dca7b289b7f33", "bdcfe1ad245c7dcef930913fcc55ae40eab1483c5c87c140fde3bfc5c4e8588e", "983af5a81faf22d15896eeb597b2adbc909619ca15c64f36e288855370c6647f", "c0f88e6a04e952936ce09b3a1b8dfe7eb63904a1a8dbeb2626a546b72b7c8c84"]}, "small": {"file": "ggml-small-q5_1.bin", "bytes": 190085487, "sha": "ae85e4a935d7a567bd102fe55afc16bb595bdb618e11b2fc7591bc08120411bb", "parts": ["d28b358aa695ecb81bdb4269eaf5343ed8fea0e014151ea884755e0e40ad66e5", "16317b2e59e28e749973ce3115de912109d3cfd8d0286c436eb41984ccde54f9", "447ee466fd37428795702f7874b6041eb7aa53503f062883185e0a07b46c3b3e", "c96af8edcfa93d711bdd79f5abbdefdbc4f299cd285269e04affeef76a52ef77", "6fffcded3f68812ec4537ad6a8012e9964367b87dd51b86c383767485b5e5a35", "d8ff34f670b5507b68677af74db84450734c5754e034ab81e21b57040d0310e9", "675bf030263269005d2f59ac17000d2400559728c50f244190b283f9a5c9358f", "adb92ac0755b1e4d70b15943a9ceed724550b47d215d31125af86b73a31b1391", "30e36debc6e06db1f514d6c5470e1c206d16b4bf8193ccfbb0f87408c4c0c357", "f05251f94565c391c8f3b91a02d3d95dda33710e0c12eb72307941e13d3100d1", "7afd7cc4ff9e433064e5cb18a653d3231d5a5015121a49c0eb6deb79ec62a928", "61c3ccf9233d3f00bd41eda86eb3c06a8105d9ee69de6de0cc4d1cc583eef49a", "12b96b52cda411641dc8942725097f7a45b2c2b3b74f43771913223e0f33f6c4", "f006db483ee01a64a7d340d5d6fdac998ce2b6c55bf5b0b5337b16110b4affd2", "6e022c7e041b4ae951f05c3dab7b5b96fed85b48bd6911293477e26113cb5dd5", "19eac150067433c66f9271277e31f2fe850ccbdba0eece8bd5bfbbdef615b4cb", "1452cdb01e5a69c9c33f373ba9fc35a84f9a4ff56beafd3e94c21145807fc879", "a33f1533c24ce920136bed479531a30b80efa8b9e549cbd26452ab56dffbd098", "5fec6a40cbec79e82ebffe22e4d256f27e3b69b15bbbed68b04d965ce912c13b", "1c9583e373aae20baa315a8a64b13b0ffa208f683d399102466d6d582f5097bf", "9f4dee34de7757ff6a8988469391da143473c76d6c604922e1303e601c2eab69", "13fe3366d890932ae368453ebbd4a012f8b513f06f9abbe1141fcfe6d13e82b9", "4718c00bca13b4761439a47c6ef7f2dd414881d70219c9759ea81e005fd77028"]}}, "partBytes": 8388608, "js": "5949c7bebc4f8b54100ba815be2faa166927a68b861b773bd32164e90afeea2a", "wasm": "74ba1af1c0ef0d1add730a5e4e17a8d0acf519c0d93dee538eff3f129bb1f264"};
const base=new URL('./',self.location.href).href;
// Shared by window and dedicated worker. Keep the pre-0.1.16 cache name
// and whole-file key. The application updater must never delete this cache.
function dictationStore(scope,definition) {
  const name='yacktail-dictation-1-'+scope,whole=scope+'dictation-data/whisper';
  const {models,partBytes}=definition;
  const path=(info,i)=>scope+'dictation-data/'+info.sha+'/'+i;
  const size=(info,i)=>Math.min(partBytes,info.bytes-i*partBytes);
  const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
    b=>b.toString(16).padStart(2,'0')).join('');
  const invalid=()=>{throw Object.assign(Error('integrity'),{code:'integrity'});};
  function described(response,digest,bytes) {
    return response?.headers.get('X-Yacktail-SHA')===digest &&
      Number(response.headers.get('Content-Length'))===bytes;
  }
  const release=r=>r?.body?.cancel().catch(()=>{});
  // Recheck bytes during resume, install readback and inference. A browser
  // may omit Content-Length when restoring an older locally saved response.
  async function part(cache,info,i,verify=true) {
    const r=await cache.match(path(info,i));
    if (!r) return null;
    const length=size(info,i),sha=info.parts[i];
    if (!verify && described(r,sha,length)) {await release(r);return true;}
    const bytes=new Uint8Array(await r.arrayBuffer());
    return bytes.length===length && await hash(bytes)===sha?bytes:null;
  }
  async function save(cache,info,i,bytes) {
    if (bytes.length!==size(info,i) || await hash(bytes)!==info.parts[i]) invalid();
    await cache.put(path(info,i),new Response(bytes,{headers:{'Content-Type':'application/octet-stream',
      'Content-Length':String(bytes.length),'X-Yacktail-SHA':info.parts[i]}}));
    if (!await part(cache,info,i)) invalid();
  }
  async function legacy(r,verify,load=false) {
    const model=r.headers.get('X-Yacktail-Model');
    const info=Object.hasOwn(models,model) && models[model];
    if (!verify && info && described(r,info.sha,info.bytes)) {
      await release(r);
      return {model,bytes:info.bytes,saved:true,legacy:true};
    }
    const data=new Uint8Array(await r.arrayBuffer());
    for (const [id,def] of Object.entries(models)) {
      if (def.bytes===data.length && await hash(data)===def.sha)
        return {model:id,bytes:def.bytes,saved:true,legacy:true,...(load?{data}:{})};
    }
    return null;
  }
  async function inspect(verify=false) {
    const empty={saved:false,partial:false,model:'',bytes:0,count:0,damaged:false};
    // CacheStorage.match(cacheName) is not implemented consistently across
    // container browsers. Use the scoped Cache directly, without creating
    // an empty cache on every page load.
    if (!await caches.has(name)) return empty;
    const cache=await caches.open(name);
    const old=await cache.match(whole);
    if (old) {
      const result=await legacy(old,verify);
      if (result) return {...empty,...result};
      // Only invalidate after a completed read and a definitive mismatch.
      // A storage exception must leave previously installed files intact.
      if (verify) await cache.delete(whole);
      empty.damaged=true;
    }
    const paths=new Set((await cache.keys()).map(k=>k.url));
    let pending=empty;
    for (const [model,info] of Object.entries(models)) {
      if (!info.parts.some((_,i)=>paths.has(path(info,i)))) continue;
      const available=new Set();
      let bytes=0,damaged=false;
      for (let i=0;i<info.parts.length;i++) {
        if (!paths.has(path(info,i))) continue;
        if (await part(cache,info,i,verify)) {
          available.add(i);
          bytes+=size(info,i);
        } else {
          if (verify) await cache.delete(path(info,i));
          damaged=true;
        }
      }
      const saved=available.size===info.parts.length;
      const result={model,bytes,count:available.size,availableParts:available,saved,partial:!saved,damaged};
      if (saved) return result;
      if (!pending.partial || pending.bytes<bytes) pending=result;
    }
    return pending;
  }
  async function load() {
    const cache=await caches.open(name);
    const old=await cache.match(whole);
    if (old) {
      const result=await legacy(old,true,true);
      if (result) return result.data;
      await cache.delete(whole);
    }
    const state=await inspect();
    if (!state.saved || state.legacy) invalid();
    const info=models[state.model],bytes=new Uint8Array(info.bytes);
    for (let i=0;i<info.parts.length;i++) {
      const chunk=await part(cache,info,i);
      if (!chunk) {
        await cache.delete(path(info,i));
        invalid();
      }
      bytes.set(chunk,i*partBytes);
    }
    if (await hash(bytes)!==info.sha) invalid();
    return bytes;
  }
  return {name,part,size,save,inspect,load,invalid};
}

const storage=dictationStore(base,spec);
const emit=(kind,data={})=>self.postMessage({kind,...data});
const fail=code=>{throw Object.assign(new Error(code),{code});};
async function install(model,file) {
  if (!Object.hasOwn(spec.models,model)) fail('model');
  const info=spec.models[model];
  if (file && (!(file instanceof Blob) || file.size!==info.bytes)) fail('integrity');
  const cache=await caches.open(storage.name);
  const state=await storage.inspect(true);
  if (state.model && state.model!==model) fail('changed');
  if (state.saved) return emit('installed',{model});
  const available=state.availableParts||new Set();
  const first=info.parts.findIndex((_,i)=>!available.has(i));
  const offset=first*spec.partBytes;
  let received=state.bytes,last=0;
  const progress=()=>{
    emit('progress',{percent:Math.min(99,Math.floor(100*received/info.bytes))});last=received;
  };
  progress();
  if (file) {
    for (let i=first;i<info.parts.length;i++) {
      if (available.has(i)) continue;
      const start=i*spec.partBytes;
      const bytes=new Uint8Array(await file.slice(start,start+storage.size(info,i)).arrayBuffer());
      await storage.save(cache,info,i,bytes);
      received+=bytes.length;progress();
    }
  } else {
    const url='https://huggingface.co/ggerganov/whisper.cpp/resolve/'+spec.revision+'/'+info.file+'?download=true';
    const get=range=>fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',
      headers:range?{Range:'bytes='+range+'-'}:{}});
    // Some CDNs ignore Range, and others do not expose Content-Range via
    // CORS. Fall back to the full stream while retaining verified parts.
    let response;
    if (offset) {
      try {response=await get(offset);} catch {}
      if (response && response.status!==200 && (response.status!==206 ||
          response.headers.get('Content-Range')!=='bytes '+offset+'-'+(info.bytes-1)+'/'+info.bytes)) {
        await response.body?.cancel().catch(()=>{});
        response=null;
      }
    }
    if (!response) response=await get(0);
    if (!response.ok || !response.body || response.status!==200 && !(offset && response.status===206)) fail('download');
    const reader=response.body.getReader();
    let index=response.status===206?first:0,at=0,chunk;
    try {
      for (;;) {
        const {value,done}=await reader.read();
        if (done) break;
        for (let start=0;start<value.length;) {
          if (index>=info.parts.length) fail('integrity');
          const length=storage.size(info,index),n=Math.min(length-at,value.length-start);
          if (!available.has(index)) {
            chunk ||= new Uint8Array(length);
            chunk.set(value.subarray(start,start+n),at);
            received+=n;
            if (received-last>=524288) progress();
          }
          at+=n;start+=n;
          if (at===length) {
            if (chunk) {await storage.save(cache,info,index,chunk);progress();}
            at=0;index++;chunk=null;
          }
        }
      }
    } finally {await reader.cancel().catch(()=>{});}
    if (index!==info.parts.length || at || received!==info.bytes) fail('download');
  }
  const saved=await storage.inspect();
  if (!saved.saved || saved.model!==model) fail('integrity');
  emit('installed',{model});
}
async function transcribe(pcm) {
  if (!(pcm instanceof Float32Array) || pcm.length<4000 || pcm.length>16000*31) fail('sound');
  let bytes=await storage.load();
  const runtime=await init({print:()=>{},printErr:()=>{},
    locateFile:()=>base+'dictation-core.wasm?build='+spec.wasm.slice(0,16)});
  runtime.FS.writeFile('/ko-model',bytes,{canOwn:true});bytes=null;
  const ctx=await runtime.__wasm_init_whisper('/ko-model',false,false,'',-1);
  runtime.FS.unlink('/ko-model');
  if (!ctx?.ok) fail('memory');
  try {
    const result=await runtime.__wasm_transcribe(ctx.id,pcm,{
      language:'ko',maxThreads:1,nProcessors:1,audioCtx:'auto',translate:false,
      beamSize:1,bestOf:1,temperature:0,temperatureInc:0,suppressBlank:true,suppressNst:true
    });
    if (!result?.ok || result.isAborted || typeof result.result!=='string') fail('decode');
    const text=result.result.trim();
    if (!text) fail('sound');
    emit('text',{text});
  } finally {runtime.__wasm_free_whisper(ctx.id);}
}
self.onmessage=async ({data})=>{
  self.onmessage=null;
  try {
    if (data.kind==='install') await install(data.model,data.file);
    else if (data.kind==='recognize') await transcribe(data.pcm);
    else fail('model');
  } catch (e) {
    emit('error',{code:e.name==='QuotaExceededError'?'quota':typeof e.code==='string'?e.code:
      data.kind==='install'?'download':'decode'});
  }
};
