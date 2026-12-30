(() => {
  'use strict';
  const open=document.getElementById('install-open');
  const modal=document.getElementById('modal');
  const body=document.getElementById('modal-body');
  let event,registration;
  const supported=window.isSecureContext && 'serviceWorker' in navigator;
  const installed=()=>matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const running=()=>registration?.active?.state==='activated';
  const waiting=()=>registration?.waiting && running();
  let failed=false;
  function paint() {
    const title=waiting()?'업데이트':installed()?'앱 정보':'앱 설치';
    open.querySelector('span').textContent=title;
    open.title=title;
    open.setAttribute('aria-label',title);
    const state=document.getElementById('install-state');
    if (!state) return;
    state.textContent= !supported?'오프라인 설치에는 HTTPS 또는 localhost와 서비스 워커를 지원하는 브라우저가 필요합니다.':
      waiting()?'새 버전 준비 완료 · 필요한 기록을 먼저 인쇄하고 이 앱의 모든 창을 닫은 다음 다시 열어 주세요.':
      failed?'오프라인 파일을 준비하거나 업데이트를 확인할 수 없습니다. 연결과 저장 공간을 확인하세요.':
      running()?'오프라인 실행 준비 완료':'오프라인 파일을 준비하고 있습니다.';
    document.getElementById('install-confirm').hidden=!event || installed();
    document.getElementById('install-check').hidden=!supported;
  }
  open.hidden=false;
  open.onclick=()=>{
    document.getElementById('modal-heading').textContent='Yacktail · 앱 설치';
    body.innerHTML='<div class="prose"><p class="hypothesis" id="install-state" role="status"></p><p>'+document.getElementById('usage').innerHTML+'</p><h3>홈 화면에 추가</h3><p>Chrome 또는 Edge에서는 브라우저 메뉴의 앱 설치를 선택하세요. iPhone과 iPad에서는 Safari의 공유 메뉴에서 홈 화면에 추가를 선택하세요.</p><p>처음에는 온라인으로 열어 준비 완료를 확인하세요. 설치 후에는 인터넷 없이도 약물 검색과 내장 해설을 이용할 수 있습니다. PubMed와 외부 문서에는 인터넷이 필요합니다.</p><p>입력한 약물과 관찰 기록은 창을 닫거나 새로고침하면 사라집니다.</p><div class="form-controls"><button class="sample" id="install-check">업데이트 확인</button><button id="install-confirm" class="primary" hidden>설치하기</button></div></div>';
    document.getElementById('install-confirm').onclick=async()=>{
      if (!event) return;
      const request=event;
      event=null;
      try { await request.prompt(); } finally {paint();}
    };
    document.getElementById('install-check').onclick=async()=>{
      const button=document.getElementById('install-check');
      button.disabled=true;
      try {
        if (!registration) await start();
        else await registration.update();
        failed=false;
        button.textContent='확인 완료';
      } catch {failed=true;button.textContent='다시 확인';}
      finally {button.disabled=false;paint();}
    };
    paint();
    modal.showModal();
  };
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();event=e;paint();});
  window.addEventListener('appinstalled',()=>{event=null;paint();});
  async function start() {
    registration=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
    function watch() {
      const worker=registration.installing;
      if (!worker) return;
      worker.addEventListener('statechange',()=>{
        failed=worker.state==='redundant';
        setTimeout(paint,0);
      });
    }
    watch();
    registration.addEventListener('updatefound',watch);
    navigator.serviceWorker.ready.then(paint);
    paint();
  }
  paint();
  if (supported) start().catch(()=>{failed=true;paint();});
})();
