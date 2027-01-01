// Dedicated one-shot worker. Only an explicit model install uses the network
// beyond the local app. No recording, transcript, or app URL goes to the host.
import init from './dictation-core.js?build=5949c7bebc4f8b54';
const spec={"revision": "5359861c739e955e79d9a303bcbc70fb988958b1", "models": {"base": {"file": "ggml-base-q5_1.bin", "bytes": 59707625, "sha": "422f1ae452ade6f30a004d7e5c6a43195e4433bc370bf23fac9cc591f01a8898"}, "small": {"file": "ggml-small-q5_1.bin", "bytes": 190085487, "sha": "ae85e4a935d7a567bd102fe55afc16bb595bdb618e11b2fc7591bc08120411bb"}}, "js": "5949c7bebc4f8b54100ba815be2faa166927a68b861b773bd32164e90afeea2a", "wasm": "74ba1af1c0ef0d1add730a5e4e17a8d0acf519c0d93dee538eff3f129bb1f264"};
const base=new URL('./',self.location.href).href;
const storage='yacktail-dictation-1-'+base;
const key=base+'dictation-data/whisper';
const emit=(kind,data={})=>self.postMessage({kind,...data});
const fail=code=>{throw Object.assign(new Error(code),{code});};
const sha=async data=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))]
  .map(n=>n.toString(16).padStart(2,'0')).join('');
async function install(model,file) {
  if (!Object.hasOwn(spec.models,model)) fail('model');
  const info=spec.models[model];
  if (file && (!(file instanceof Blob) || file.size!==info.bytes)) fail('integrity');
  const url='https://huggingface.co/ggerganov/whisper.cpp/resolve/'+spec.revision+'/'+info.file+'?download=true';
  const response=file?new Response(file):await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
  if (!response.ok || !response.body) fail('download');
  const reader=response.body.getReader(), bytes=new Uint8Array(info.bytes);
  let at=0,last=0;
  try {
    for (;;) {
      const {value,done}=await reader.read();
      if (done) break;
      if (at+value.length>info.bytes) fail('integrity');
      bytes.set(value,at);at+=value.length;
      if (at-last>=524288 || at===info.bytes) {
        emit('progress',{percent:Math.min(99,Math.floor(100*at/info.bytes))});last=at;
      }
    }
  } finally { await reader.cancel().catch(()=>{}); }
  if (at!==info.bytes || await sha(bytes)!==info.sha) fail('integrity');
  const cache=await caches.open(storage);
  // Cache.put replaces the previous complete model only on success.
  await cache.put(key,new Response(bytes,{headers:{'Content-Type':'application/octet-stream',
    'Content-Length':String(at),'X-Yacktail-Model':model,'X-Yacktail-SHA':info.sha}}));
  emit('installed',{model});
}
async function transcribe(pcm) {
  if (!(pcm instanceof Float32Array) || pcm.length<4000 || pcm.length>16000*31) fail('sound');
  const cached=await caches.match(key,{cacheName:storage});
  const model=cached?.headers.get('X-Yacktail-Model');
  if (!cached || !Object.hasOwn(spec.models,model)) fail('model');
  let bytes=new Uint8Array(await cached.arrayBuffer());
  const info=spec.models[model];
  if (bytes.length!==info.bytes || await sha(bytes)!==info.sha) fail('integrity');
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
