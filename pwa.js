(() => {
  'use strict';
  const el=id=>document.getElementById(id);
  const recovery=!!el('update-center');
  const open=el('install-open');
  const supported=window.isSecureContext && 'serviceWorker' in navigator;
  const installed=()=>matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const scope=new URL('./',location.href).href;
  const pageView=recovery?updateView({el,scope,supported}):null;
  const version=el('home')?.querySelector('small').textContent.slice(1);
  let promptEvent,registration,latest,active,ready,progress,issue='';
  let checking=false,applying=false,confirmed=false,manual=false,reloadNeeded=false;
  let offer=null,comparing=false;
  const running=()=>registration?.active?.state==='activated';
  // A navigation may revalidate the *old* pinned sw.js against new server
  // bytes. Its install event will reject the mismatched pin. It is not the
  // requested update and must not displace a preview or block a real check.
  const installing=()=>{
    const worker=registration?.installing;
    return worker && worker.scriptURL!==registration.active?.scriptURL?worker:null;
  };
  let readyWorker=null,lastFailure;
  const failedNotice='새 파일을 확인할 수 없습니다. 기존 버전을 유지합니다. 잠시 후 다시 확인하세요.';
  const waiting=()=>!!(registration?.waiting && registration.waiting===readyWorker && running() && ready);
  // A worker can finish install before its optional metadata reply arrives.
  // Trust only an installed waiting worker whose exact script is pinned to
  // the release just fetched. sw.js already verified its pin and every file.
  function pinned(worker,info) {
    if (!worker || !valid(info)) return false;
    const expected=new URL('sw.js',scope);
    expected.searchParams.set('release',info.release);
    return worker.scriptURL===expected.href;
  }
  function verifiedWaiting(worker) {
    if (worker?.state!=='installed' || worker!==registration?.waiting || !pinned(worker,latest)) return null;
    return {version:latest.version,release:latest.release};
  }
  const valid=info=>/^\d+\.\d+\.\d+$/.test(info?.version) && /^[0-9a-f]{16}$/.test(info?.release);
  const seen=new WeakSet();
  function compare(a,b) {
    const v=b.split('.').map(Number);
    for (const [i,value] of a.split('.').map(Number).entries()) if (value!==v[i]) return value-v[i];
    return 0;
  }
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

  // No asset requests or worker registration during preview. A cache hit
  // by URL alone is insufficient if the file changed or was damaged.
  async function downloadPlan(info) {
    const {files,sizes,release}=info;
    try {
      const entries=installFiles(files);
      if (!entries.length || !sizes || entries.length!==Object.keys(sizes).length) return {release};
      const existing=(await caches.keys()).filter(key=>key.startsWith('yacktail-'+scope+'-'));
      let bytes=0,count=0;
      for (const [name,hash] of entries) {
        const size=sizes[name];
        if (!/^[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)+$/.test(name) || !/^[a-f0-9]{64}$/.test(hash) ||
            !Number.isSafeInteger(size) || size<0) return {release};
        if (await reusableFile(existing,new URL(name,scope).href,hash)) continue;
        bytes+=size;
        count++;
      }
      if (Number.isSafeInteger(bytes)) return {release,bytes,count,reused:entries.length-count};
    } catch { /* A blocked cache or older manifest has no reliable total. */ }
    return {release};
  }
  function formatBytes(bytes) {
    if (bytes<1000) return bytes+' B';
    if (bytes<1e6) return (bytes/1000).toFixed(1)+' KB';
    return (bytes/1e6).toFixed(1)+' MB';
  }
  function showOffer(plan) {
    const box=el('install-size'),button=el('install-download');
    box.hidden=button.hidden=!plan;
    if (!plan) return;
    const {bytes,count,reused}=plan;
    const known=bytes!==undefined;
    box.querySelector('span').textContent=known?'새로 받을 파일 '+count+'개':'새로 받을 파일';
    const size=box.querySelector('strong');
    size.textContent=known?'총 '+formatBytes(bytes):'용량 미확인';
    size.title=known?bytes.toLocaleString('ko-KR')+' 바이트':'';
    box.querySelector('small').textContent=known?
      '기존 파일 '+reused+'개 재사용 · 압축 전 기준':
      '용량을 계산할 수 없습니다. 다시 확인하거나 다운로드를 진행하세요.';
    button.textContent=count===0?'업데이트 준비':'업데이트 받기';
    button.disabled=navigator.onLine===false;
  }
  function describe(worker) {
    if (!worker) return Promise.resolve(null);
    // Older installations cannot respond. They must still be upgradable.
    return new Promise(resolve=>{
      const channel=new MessageChannel();
      function finish(info) {
        clearTimeout(timer);
        channel.port1.close();
        resolve(valid(info)?info:null);
      }
      const timer=setTimeout(()=>finish(null),1200);
      channel.port1.onmessage=e=>finish(e.data);
      try {worker.postMessage({type:'YACKTAIL_INFO'},[channel.port2]);}
      catch {finish(null);}
    });
  }
  function paint() {
    const pending=offer && !checking && !issue && !installing() && !reloadNeeded &&
      latest?.release===offer.release && active?.release!==offer.release && ready?.release!==offer.release;
    const apply=!pending && (waiting() || reloadNeeded);
    const fetching=(installing() || (registration?.waiting && !waiting() && !issue)) && !apply && !pending;
    const busy=applying || checking || !!fetching;
    const next=pending?latest.version:ready?.version || (fetching && progress?.version) || latest?.version;
    if (!recovery) {
      const updating=apply || pending || comparing || (running() && fetching) || (checking && open.title==='업데이트');
      const title=updating?'업데이트':installed()?'앱 정보':'앱 설치';
      open.querySelector('span').textContent=title;
      open.title=title;
      open.setAttribute('aria-label',title);
    }
    const state=el('install-state');
    if (!state) return;
    showOffer(pending && offer);
    const preview=comparing?'기기에 저장된 파일과 새 버전을 비교하고 있습니다.':
      pending && offer.changed?'받을 파일 정보가 바뀌었습니다. 용량을 다시 확인하세요.':
      pending?'새 버전이 있습니다 · v'+next:'';
    if (pageView) {
      pageView({active,latest,ready,busy,apply,applying,fetching:!!fetching,checking,issue,running:running(),progress,preview});
      return;
    }
    const heading=el('modal-heading');
    const title='Yacktail · '+open.title;
    if (heading.textContent!==title) heading.textContent=title;
    const installedVersion=active?.version || version;
    el('install-version').textContent=[
      version?'이 창 v'+version:installedVersion?'설치된 버전 v'+installedVersion:'',
      next?'서버 v'+next:''
    ].filter(Boolean).join('  ·  ');
    const amount=progress?' · '+progress.completed+'/'+progress.total:'';
    const asset=progress?.name==='context.bin'?' · 문맥 모델':progress?.name==='semantic.bin'?' · 상세 문맥 모델':progress?.name==='sequence.bin'?' · 문진 모델':'';
    const newer=version && next && compare(next,version)>0;
    state.textContent=!supported?'업데이트 확인에는 HTTPS 또는 localhost와 서비스 워커를 지원하는 브라우저가 필요합니다.':
      applying?'새 버전을 적용하고 있습니다.':
      issue?issue:
      pending && navigator.onLine===false?'오프라인 상태입니다. 인터넷 연결 후 업데이트를 받으세요.':
      preview?preview:
      waiting()?'새 버전 준비 완료 · v'+ready.version:
      reloadNeeded?'새 버전이 설치되었습니다. 이 창을 다시 열면 적용됩니다.':
      fetching || (checking && next && active?.release!==latest?.release)?
        (newer?'새 버전 v'+next+' 준비 중':'오프라인 파일을 준비하고 있습니다.')+amount+asset:
      checking?'서버에서 최신 버전을 확인하고 있습니다.':
      running()?(manual?'최신 버전'+(installedVersion?' v'+installedVersion:'')+' · ':'')+'오프라인 실행 준비 완료':
      '오프라인 파일을 준비하고 있습니다.';
    const bar=el('install-progress');
    bar.hidden=!busy || !!issue;
    if (progress && !applying) {bar.max=progress.total;bar.value=progress.completed;}
    else bar.removeAttribute('value');
    const check=el('install-check');
    check.hidden=!supported || (apply && !issue);
    check.disabled=busy;
    check.textContent=busy?(fetching?'준비 중…':'확인 중…'):issue?'다시 확인':'업데이트 확인';
    const button=el('install-apply');
    button.hidden=!apply;
    button.disabled=busy;
    button.textContent=confirmed?'기록 지우고 적용':reloadNeeded?'새 버전으로 다시 열기':'새 버전 적용';
    el('install-warning').hidden=!confirmed;
    el('install-confirm').hidden=!promptEvent || installed() || apply || !!preview;
  }
  function currentController() {
    const worker=navigator.serviceWorker.controller;
    return worker && new URL(worker.scriptURL).pathname===new URL('sw.js',scope).pathname;
  }
  async function refresh() {
    if (!registration) return;
    const {active:current,waiting:next}=registration;
    const [currentInfo,nextInfo]=await Promise.all([describe(current),describe(next)]);
    if (registration.active!==current || registration.waiting!==next) return;
    active=currentInfo;
    readyWorker=next;
    ready=nextInfo || verifiedWaiting(next);
    if (next && !ready && !checking && !issue)
      issue='설치된 업데이트의 버전을 확인하지 못했습니다. 다시 확인하세요.';
    if (!recovery && active && currentController() && version!==active.version) reloadNeeded=true;
    paint();
  }
  function requestProgress(worker) {
    const release=new URL(worker.scriptURL).searchParams.get('release');
    if (progress?.release!==release) progress=null;
    try {worker.postMessage({type:'YACKTAIL_PROGRESS_REQUEST',release});}
    catch { /* Workers without replay support still send the next progress event. */ }
  }
  function watch(worker) {
    if (!worker || seen.has(worker)) return;
    seen.add(worker);
    if (worker===installing()) requestProgress(worker);
    if (offer && pinned(worker,latest)) offer=null;
    // Another window (including update.html) may start a different build
    // after this window saw a failed deployment. Re-check the server pin
    // once for that worker, without starting another installation.
    if (worker===registration.installing && !pinned(worker,latest) && running()) {
      fetchRelease().then(info=>{
        if ((worker!==registration.installing && worker!==registration.waiting) || !pinned(worker,info)) return;
        latest=info;
        issue='';
        if (worker===registration.waiting) refresh();
        else paint();
      }).catch(()=>{ /* The worker can still supply verified metadata after install. */ });
    }
    worker.addEventListener('statechange',()=>{
      const pin=new URL(worker.scriptURL).searchParams.get('release');
      if (worker.state==='redundant' && !registration.waiting && worker!==registration.active &&
          (!latest || !pin || latest.release===pin)) {
        if (!issue) issue='업데이트 파일을 확인하지 못했습니다. 기존 버전을 유지합니다. 잠시 후 다시 확인하세요.';
      }
      // The registration's waiting and active slots change asynchronously.
      if (['installed','activated','redundant'].includes(worker.state)) setTimeout(refresh,0);
      paint();
    });
  }
  function bind(reg) {
    if (registration!==reg) {
      registration=reg;
      reg.addEventListener('updatefound',()=>{watch(installing());paint();});
    }
    watch(installing());
    watch(reg.waiting);
  }
  async function fetchRelease() {
    // Neither the old precache nor a CDN entry for a prior sw.js may decide
    // whether the current installation is up to date.
    const url=new URL('pwa-release.json',scope);
    url.searchParams.set('check',Date.now().toString(36));
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),15000);
    try {
      const response=await fetch(url,{cache:'no-store',redirect:'error',credentials:'omit',signal:controller.signal});
      if (!response.ok) throw Error('No release');
      const info=await response.json();
      if (!valid(info)) throw Error('Invalid release');
      return info;
    } finally {clearTimeout(timeout);}
  }
  async function check(byUser=false,approved=null) {
    if (!supported || checking || applying) return;
    if (installing()) {
      requestProgress(installing());
      return refresh();
    }
    if (byUser) manual=true;
    checking=true;confirmed=false;progress=null;issue='';latest=null;offer=null;
    paint();
    try {
      const reg=await navigator.serviceWorker.getRegistration(scope);
      if (reg?.scope===scope) bind(reg);
      const [info]=await Promise.all([fetchRelease(),refresh()]);
      latest=info;
      if (registration?.waiting && !waiting()) {
        readyWorker=registration.waiting;
        ready=verifiedWaiting(readyWorker);
      }
      if (active?.release===latest.release || ready?.release===latest.release ||
          pinned(registration?.active,latest) || installing() || reloadNeeded) return;
      // Reconnecting can race a manual check after a partial release.
      // Back off only automatic retries of that exact rejected build.
      if (!byUser && running() && lastFailure?.release===latest.release &&
          Date.now()-lastFailure.at<60000) {
        issue=failedNotice;
        return;
      }
      if ([version,active?.version,ready?.version].some(v=>v && compare(latest.version,v)<0)) {
        issue='서버가 이전 버전을 응답했습니다. 현재 버전을 유지합니다. 잠시 후 다시 확인하세요.';
        return;
      }
      // First-run offline setup stays automatic. A previously installed app
      // needs an explicit download choice, including after reconnecting.
      if (registration?.active) {
        comparing=true;
        paint();
        const plan=await downloadPlan(info);
        comparing=false;
        if (latest!==info || installing() || pinned(registration.waiting,info) ||
            pinned(registration.active,info) || reloadNeeded) return;
        // Recheck the release and local cache on click. Never transfer an
        // unseen build or silently charge for a larger set of files.
        if (!approved || approved.release!==plan.release || approved.bytes!==plan.bytes ||
            approved.count!==plan.count) {
          offer={...plan,changed:!!approved};
          return;
        }
      }
      paint();
      const script=new URL('sw.js',scope);
      script.searchParams.set('release',latest.release);
      bind(await navigator.serviceWorker.register(script,{scope,updateViaCache:'none'}));
      if (!registration.installing) await refresh();
      if (!registration.installing && !registration.waiting && !registration.active)
        throw Error('Registration failed');
    } catch {
      if (byUser || recovery || !running()) issue=latest?
        '새 버전을 준비하지 못했습니다. 인터넷 연결과 저장 공간을 확인하고 다시 시도하세요.':
        '서버에서 버전을 확인할 수 없습니다. 인터넷 연결을 확인하고 다시 시도하세요.';
    } finally {
      checking=false;comparing=false;
      if (registration?.waiting && !waiting() && !registration.installing && !issue) refresh();
      paint();
    }
  }
  function openUpdatedApp() {
    if (recovery) location.replace(el('update-back').href);
    else location.reload();
  }
  async function apply() {
    if (applying || (!waiting() && !reloadNeeded)) return;
    const hasInput=!recovery && (el('selected').childElementCount || el('query').value || el('sentence-input').value);
    if (hasInput && !confirmed) {
      confirmed=true;paint();
      el('install-warning').focus();
      return;
    }
    if (reloadNeeded && !waiting()) {openUpdatedApp();return;}
    applying=true;issue='';paint();
    const worker=registration.waiting;
    try {
      await new Promise((resolve,reject)=>{
        const timeout=setTimeout(()=>finish(false),30000);
        function changed() {
          if (worker.state==='activated' && navigator.serviceWorker.controller===worker) finish(true);
          else if (worker.state==='redundant') finish(false);
        }
        function finish(ok) {
          clearTimeout(timeout);
          navigator.serviceWorker.removeEventListener('controllerchange',changed);
          worker.removeEventListener('statechange',changed);
          if (ok) resolve();else reject(Error('Activation failed'));
        }
        navigator.serviceWorker.addEventListener('controllerchange',changed);
        worker.addEventListener('statechange',changed);
        try {worker.postMessage({type:'YACKTAIL_APPLY',release:ready.release});}
        catch {finish(false);}
      });
      openUpdatedApp();
    } catch {
      applying=false;
      issue='적용을 마치지 못했습니다. 기록을 보관한 뒤 앱 창을 모두 닫고 다시 열어 주세요.';
      await refresh();
      paint();
    }
  }
  function controls() {
    el('install-check').onclick=()=>check(true);
    el('install-download').onclick=()=>{if (offer) check(true,offer);};
    el('install-apply').onclick=apply;
    paint();
  }
  window.addEventListener('offline',paint);
  if (recovery) controls();
  else {
    open.hidden=false;
    open.onclick=()=>{
      confirmed=false;
      el('modal-body').innerHTML='<div class="prose"><div class="install-info"><p id="install-version"></p>'+
        '<p id="install-state" role="status"></p><div id="install-size" hidden><span></span><strong></strong><small></small></div>'+
        '<progress id="install-progress" aria-label="업데이트 준비" hidden></progress></div>'+
        '<p id="install-warning" class="hypothesis" role="alert" tabindex="-1" hidden>새 버전을 적용하면 이 창의 입력과 기록이 사라집니다. 필요한 기록은 창을 닫기 전에 인쇄하거나 PDF로 보관하세요. 다른 창의 내용은 그대로 유지됩니다.</p>'+
        '<div class="form-controls"><button class="primary" id="install-download" aria-describedby="install-size" hidden>업데이트 받기</button><button class="primary" id="install-apply" hidden>새 버전 적용</button><button class="sample" id="install-check">업데이트 확인</button><button id="install-confirm" class="primary" hidden>설치하기</button></div>'+
        '<p>'+el('usage').innerHTML+'</p><h3>홈 화면에 추가</h3><p>Chrome 또는 Edge에서는 브라우저 메뉴의 앱 설치를 선택하세요. iPhone과 iPad에서는 Safari의 공유 메뉴에서 홈 화면에 추가를 선택하세요.</p>'+
        '<p>처음에는 온라인으로 열어 준비 완료를 확인하세요. 오프라인에서는 약물 검색과 문장 분석을 이용할 수 있습니다. PubMed 실시간 조회와 외부 문서에는 인터넷이 필요합니다.</p>'+
        '<p>입력한 약물과 관찰 기록은 창을 닫거나 새로고침하면 사라집니다.</p><p><a href="./update.html" target="_blank" rel="noopener noreferrer">업데이트 페이지 열기</a></p></div>';
      el('install-confirm').onclick=async()=>{
        if (!promptEvent) return;
        const request=promptEvent;
        promptEvent=null;
        try { await request.prompt(); } finally {paint();}
      };
      controls();
      el('modal').showModal();
    };
    window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;paint();});
    window.addEventListener('appinstalled',()=>{promptEvent=null;paint();});
    paint();
  }
  if (!supported) return;
  navigator.serviceWorker.addEventListener('message',e=>{
    const data=e.data;
    if (!pinned(e.source,data)) return;
    if (latest && data.release!==latest.release && e.source!==registration?.installing) return;
    if (data.type==='YACKTAIL_PROGRESS') {
      offer=null;progress=data;issue='';
      if (data.completed===data.total) {
        // The completion message can precede updatefound/statechange.
        // Attach to the registering worker and re-read the slot once more.
        watch(installing());
        setTimeout(refresh,250);
      }
    }
    if (data.type==='YACKTAIL_FAILED') {
      progress=null;
      lastFailure={release:data.release,at:Date.now()};
      issue=failedNotice;
    }
    paint();
  });
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if (!applying) refresh();
  });
  window.addEventListener('pageshow',e=>{if(e.persisted)check();});
  window.addEventListener('online',()=>check());
  check();
})();
