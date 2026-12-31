'use strict';
const entry='index.html';
const release='4949fe4dc32a02f2';
const version='0.1.12';
const base=self.registration.scope;
const prefix='yacktail-'+base+'-';
const cacheName=prefix+release;
const speechStore='yacktail-speech-5b70db4fa8c56549063892c301a2d8131e7b5d07-'+base;
const hashes={"E5-MIT.txt": "854f5ba9b89cdc595e8c88103d2797b2983bb42af328fa5c4c768099f93679f9", "OFL.txt": "d31ddd9f2bed32fd7e302a205cf2380ba0de6529152d239ef99cfb6f261bfc04", "apple-touch-icon.png": "605894773e9414fb16d82073e2616f82af7766da85414dc61ffeac9d0dc89b7d", "context.bin": "cef8425e380404f5e2d15698e9ed17599d47663db5e3a703c04d9a1ce4743ee9", "index.html": "efef47aff67cec9869f0d379ff3312ef72d3282fe255550fe4c1339ed7b56761", "information.html": "72db500e9a66a08d0aab005cb23250335fb37deb75dbd6d43919e6edc3ee9806", "manifest.webmanifest": "d020b26f7167540f5821e9fdeeac1c64fe86ce48cbfe2511b926a7cbf1e5cbde", "offline.html": "4ad34ce92076d2562f4bc0bf15d4da83fc6e4c751cecc1b5c26ee7de901feaa6", "pwa-icon-192.png": "36954f5cb338e2bada35469e691de10135076a695a4c699198f12c5a8e49831a", "pwa-icon-512.png": "5e8e3fa30db0e700fcb7bd4c1284ae31cc4c30b16205d8a8b72c04def8d250a8", "pwa-icon-maskable.png": "1a27473ee374c7360c63dacbcba51fdf0529501f2bbd6df902bc129900e49260", "pwa.js": "21f382fb39a592c270279b2d9375e2324c57baae7c116446c22c3816ad64fb9b", "semantic.bin": "562c083a67ca749860038b570b2c6d1a2efcb36f84b3e1146ec0ee65f7a5afce", "sequence.bin": "380c6f884899dfafb8c8bf6661e0c04b906809fa8b59d33b7030f88313aa3d00", "voice-NOTICES.txt": "3fe2404bd1e3169171f37f23675fa839bd54ac62f8204720c8cf936d72683165", "voice-compute.js": "257062c3b6539cdf8f3ccb8eeb41879f15f231a464d9ae157efd4a32c27e0061", "voice-core.js": "04fe6a6d5d98875e679ac82369fb89cc10f32285b60996bc7aa2363eb894dddc", "voice-core.wasm": "3d3bbeb0d01adedf42cbaa008e885119f7c6d7eb2f140234a81229035c51014c", "voice-parallel.js": "f5c5800d71f124020f085eb340e97689b623dace0214ab6aff1ef31da27bc6eb", "voice-parallel.wasm": "e7e767fa0441b69befd7552d75a590f3c8ed7abeedf2d0a4638d3c7f239c9fc9", "voice-protocol.js": "2461f33fc7711854698196e8477a3de0c4b31360d56b6f52aeb5cc7eb306dc53", "voice-samples.bin": "649c2484dcaf75f70dcc31374ae828a78fbceef0ed1f725b6bde8b30cb08932a", "voice-worker.js": "1e8f55bc76dfea4e632de3f085f578f973d9d5eb8bfb87b5d695e578ba509724", "yacktail.html": "953e206e7aa680fdb9bc99c9c292f853c3c048fa2116684ef2c965858b2a86f6"};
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
  const files=Object.entries(hashes).filter(([name])=>name!=='yacktail.html');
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
// The standalone version embeds all model bytes as base64. Build it only
// on request, using the cached release. Do not fetch another ~80 MiB at
// install time or hold a second cache copy during updates.
const portableEdits=[["<link rel=\"icon\" href=\"data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgNDIgNDIiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMWEyMjMxIiBzdHJva2Utd2lkdGg9IjIuOSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBhcmlhLWhpZGRlbj0idHJ1ZSI+CiAgPGcgdHJhbnNmb3JtPSJyb3RhdGUoNDMgMTggMjMpIj4KICAgIDxyZWN0IHg9IjguNCIgeT0iNCIgd2lkdGg9IjE5LjIiIGhlaWdodD0iMzciIHJ4PSI5LjYiIGZpbGw9IiNmZmZlZmEiLz4KICAgIDxwYXRoIGQ9Ik04LjQgMjJWMTMuNmE5LjYgOS42IDAgMCAxIDE5LjIgMFYyMloiIGZpbGw9IiNmZmRmNDUiLz4KICAgIDxwYXRoIGQ9Ik0xMyAxNHEuMi00IDQtNSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIuNiIvPgogIDwvZz4KICA8cGF0aCBkPSJNMzUgMS44cS41IDYgNS4yIDYuN1EzNS42IDkgMzUgMTVxLS44LTUuOS01LjQtNi41UTM0IDcuNyAzNSAxLjhaIiBmaWxsPSIjMWEyMjMxIiBzdHJva2Utd2lkdGg9IjEuNiIvPgogIDxwYXRoIGQ9Ik0zMCAyOS44djhtLTQtNGg4IiBzdHJva2Utd2lkdGg9IjIuNiIvPgo8L3N2Zz4K\"><link rel=\"manifest\" href=\"./manifest.webmanifest\"><link rel=\"apple-touch-icon\" href=\"./apple-touch-icon.png\"><meta name=\"apple-mobile-web-app-capable\" content=\"yes\">","<link rel=\"icon\" href=\"data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgNDIgNDIiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMWEyMjMxIiBzdHJva2Utd2lkdGg9IjIuOSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBhcmlhLWhpZGRlbj0idHJ1ZSI+CiAgPGcgdHJhbnNmb3JtPSJyb3RhdGUoNDMgMTggMjMpIj4KICAgIDxyZWN0IHg9IjguNCIgeT0iNCIgd2lkdGg9IjE5LjIiIGhlaWdodD0iMzciIHJ4PSI5LjYiIGZpbGw9IiNmZmZlZmEiLz4KICAgIDxwYXRoIGQ9Ik04LjQgMjJWMTMuNmE5LjYgOS42IDAgMCAxIDE5LjIgMFYyMloiIGZpbGw9IiNmZmRmNDUiLz4KICAgIDxwYXRoIGQ9Ik0xMyAxNHEuMi00IDQtNSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIuNiIvPgogIDwvZz4KICA8cGF0aCBkPSJNMzUgMS44cS41IDYgNS4yIDYuN1EzNS42IDkgMzUgMTVxLS44LTUuOS01LjQtNi41UTM0IDcuNyAzNSAxLjhaIiBmaWxsPSIjMWEyMjMxIiBzdHJva2Utd2lkdGg9IjEuNiIvPgogIDxwYXRoIGQ9Ik0zMCAyOS44djhtLTQtNGg4IiBzdHJva2Utd2lkdGg9IjIuNiIvPgo8L3N2Zz4K\">"],["<script src=\"./pwa.js?build=21f382fb39a592c2\"></script>","<template id=\"portable-help\">\n<h1>약물과 증상 살펴보기</h1>\n<p><strong class=\"usage-label\">교육용, 참고용, 부작용 확인 및 <a href=\"#usage-info\" aria-haspopup=\"dialog\" aria-controls=\"usage-info\" title=\"복약 설명과 복약 지도의 차이 보기\">복약 설명</a>용</strong> 개인별 복약 지도는 제공하지 않습니다.</p>\n<p>정신건강의학과와 신경과에서 사용하는 약물을 중심으로 기대 효과와 알려진 부작용, 병용 시 주의할 점을 설명합니다. 검색한 증상이 약 때문에 생겼는지는 이 정보만으로 판단할 수 없습니다.</p>\n<p>내장 해설은 전문가 검토 전이며 진단이나 처방을 대신하지 않습니다. 복용량과 복용 시각, 약을 바꾸거나 중단할지는 의사 또는 약사와 상의하세요.</p>\n<h2>검색과 기록</h2>\n<ol><li><b>약물 검색</b>에서 성분명, 제품명, 영문명이나 한글 초성을 입력합니다. 이름 일부만 입력했다면 제안 목록에서 정확한 성분을 고르세요.</li>\n<li><b>타이레놀 #편두통</b>처럼 증상·질환 태그를 하나 붙이면 관찰된 효과와 가능한 이유, 근거의 한계를 나누어 읽을 수 있습니다.</li>\n<li>여러 약물은 쉼표로 나누고, 복용 시점과 정 수는 약 이름 옆에 적습니다. ‘2시간 전 타이레놀 1정, 1시간 전 이부프로펜 1정’은 입력 형식을 보여 주는 가상 기록입니다. 병용 또는 복용 방법을 권하는 예시가 아닙니다.</li>\n<li>인식된 성분명과 시점, 수량을 반드시 확인하고 <b>기록 수정</b>에서 고치세요. 같은 약을 여러 번 입력하면 성분은 한 번만 선택되고 복용 시점은 구분할 수 있습니다.</li>\n<li>직접 관찰한 내용을 입력할 수 있습니다. 개인의 반응이나 용량에 따른 혈중 농도는 계산하지 않습니다. 정 수만으로 함량을 알 수 없고 반감기는 다음 복용 시각이 아닙니다.</li></ol>\n<h2>누가 사용할지 선택하기</h2>\n<p>첫 화면과 결과 화면에 <b>환자 · 보호자 · 의사 · 약사</b> 탭이 있습니다. 한 번 입력하고 관점만 바꿔 볼 수 있습니다. 마지막 역할은 이 브라우저에 저장됩니다.</p>\n<ul>\n<li><b>환자</b>는 입력한 말, 약의 효과와 부작용, 진료 때 확인할 질문을 살펴봅니다.</li>\n<li><b>보호자</b>는 직접 본 변화와 전해 들은 말을 구분해 적습니다. 공유를 선택하면 이 창에서 의사·약사 화면과 해당 PDF에도 메모가 들어갑니다.</li>\n<li><b>의사</b>는 첫 발화에 이어 질문과 답변을 차례로 기록합니다. 앱의 다음 질문은 문진할 때 검토할 예시입니다.</li>\n<li><b>약사</b>는 제품별 성분, 함량과 방출 방식을 나란히 비교합니다. 비교 목록에 담았다는 사실만으로 복용 이력이 생기지는 않습니다.</li>\n</ul>\n<h3>의료인 이용권</h3>\n<p>환자·보호자와 응급 안내는 무료입니다. 의사와 약사 기능은 이용권 하나로 함께 사용합니다. <b>의료인 이용권 → 이용권 파일 등록</b>에서 판매자가 발급한 .ytpass 파일을 선택하세요. 이 기기에서 인터넷 없이 확인합니다. 파일은 타인에게 전달하지 마세요. 이용권은 의료인 자격 증명이 아닙니다.</p>\n<p>개별 구매는 자동 갱신되지 않습니다. 자동결제는 별도 신청이 필요하며 준비 중에는 청구되지 않습니다. 신청했다면 매번 새로 발급된 파일을 받아 등록하세요. <b>이 기기에서 해제</b>는 자동결제를 중단하지 않습니다. 해지는 결제 서비스의 이용권 관리에서 진행하세요.</p>\n<h3>PDF 저장</h3>\n<p>결과에서 역할을 고르고 <b>PDF 저장</b>을 눌러 A4 또는 Letter를 선택하세요. 환자·보호자는 한국어 한 부, 의사·약사는 한국어와 영어 두 부를 담은 ZIP을 기기에서 만듭니다. 영어 보고서에도 직접 입력한 기록은 원어로 남습니다.</p>\n<p>호환되는 PDF 뷰어에서 편집과 복사를 제한하고 인쇄를 허용합니다. 누구나 파일을 열 수 있고 다른 프로그램에서 변경될 수 있습니다. 저장·공유하기 전에 기록, 번역과 개인정보를 확인하세요.</p>\n<h2>허가 의약품 검색</h2>\n<p>식품의약품안전처 의약품안전나라의 2026-12-31 기준 정상 허가 완제의약품 35,188개를 조회합니다. 55개 품목은 목록에 주성분이 표시되지 않아 제품명이나 품목기준코드로 찾아야 합니다. 실제 유통 여부와 최신 허가 상태는 해당 품목의 허가정보를 확인하세요.</p>\n<p>예를 들어 ‘메틸페니데이트’를 검색하고 속방·서방을 함께 누르면 두 방식이 모두 확인된 제제가 남습니다. 메디키넷의 장용 펠렛은 뒤늦게 방출되므로 서방 검색에도 포함합니다. ‘울트라셋서방정’처럼 여러 성분이 들어 있으면 층별 구성량을 성분마다 확인하세요. 표의 함량은 복용 지시가 아닙니다.</p>\n<p>품목 검색과 성분별 해설은 범위가 다릅니다. 주성분이나 방출 방식이 확인되지 않은 제품을 임의로 다른 제품과 같다고 가정하지 마세요.</p>\n<h2>문장 입력기로 찾기</h2>\n<p>한국어 구문 분석기와 질문을 만드는 구문 생성기는 <a href=\"https://posty.yeon.at\" target=\"_blank\" rel=\"noopener noreferrer\" referrerpolicy=\"no-referrer\">Posty</a>에서 가져왔습니다. <a href=\"https://posty.yeon.at\" target=\"_blank\" rel=\"noopener noreferrer\" referrerpolicy=\"no-referrer\">Posty</a>는 개발자 본인이 만든 소설 집필 웹 앱입니다. Yacktail에서는 인용한 말과 직접 겪은 일, 다른 사람이 복용한 약과 본인이 복용한 약을 구분하는 데 사용합니다.</p>\n<p><b>문장 입력기</b>에 ‘두 시간 전 렉사프로 한 알을 먹었는데 자꾸 눈이 감겨요’처럼 적어 보세요. 약물과 증상 후보, 복용 표현과 시점을 한 번에 확인할 수 있습니다. 기본 모델 두 개는 약 31 MB이고 답변을 자세히 읽는 추가 모델은 약 27 MB입니다. 입력 문장은 서버로 보내지 않습니다.</p>\n<p>‘문맥 추정’은 문장에서 짐작한 검색 주제입니다. 과거 경험, 부정 표현, 다른 사람 이야기는 잘못 구분할 수 있습니다. 체크된 항목과 복용 기록을 검토한 뒤 <b>분석하기</b>를 누르세요. 새 문장으로 분석하면 이전 분석과 기록이 교체됩니다.</p>\n<p>‘에이스’처럼 간식과 약 이름이 겹치면 제품을 직접 확인하기 전까지 약에서 제외합니다. ‘이지엔6’의 6은 제품명에 들어가는 숫자입니다. ‘이지엔 6캅셀’처럼 수량으로도 읽힐 때는 두 가지를 나누어 확인합니다. 포장에 적힌 한 단위의 함량과 실제 복용량은 다릅니다.</p>\n<h2>말로 입력하고 답변 듣기</h2>\n<p>태그·문장 입력기, 진료 질문, 내 답변, 의약품 검색, 관찰한 변화에서 마이크를 누르세요. 인식 방식과 전송 안내를 확인하고 <b>말하기 시작</b>을 누릅니다. <b>말하기 마침</b>을 누르거나 한 문장이 끝나면 내용을 고칠 수 있습니다. 약 이름·함량·시각·수량을 확인한 뒤 <b>입력하기</b>를 누르세요. 기존 내용에는 말을 덧붙이며, 앱이 만든 예시 질문은 새 질문으로 바꿀 수 있습니다.</p>\n<p><b>답변 듣기</b>에서 읽을 부분과 속도를 고르세요. <b>목소리</b>에서 예문을 듣고 음색과 발음을 바꿀 수 있습니다. 앱의 설명과 질문을 읽으며 진료 메모와 관찰 기록은 읽지 않습니다. 공공장소에서는 이어폰 사용을 권합니다.</p>\n<p>음성 입력과 음성 합성(TTS)은 기기와 브라우저의 한국어 지원 여부에 따라 달라집니다. 기기 내 인식이 가능하면 우선 사용합니다. 일부 브라우저에는 <b>한국어 팩 설치</b>가 표시됩니다. 브라우저의 온라인 인식을 시작하면 음성이, 온라인 읽어주기에 동의하면 약 이름과 증상 등이 포함된 설명이 제공사에 전송될 수 있습니다. 외부 전송을 원치 않으면 해당 기능을 시작하지 마세요. Yacktail은 녹음 파일을 만들거나 저장하지 않습니다.</p>\n<h3>의사에게 할 말 연습하기</h3>\n<p>약과 관계없는 일도 말할 수 있습니다. <b>문장 입력기</b>에 “요즘 잠이 안 온다. 한밤중에 2번씩 깬다.”라고 적고 <b>진료실 말하기</b>를 누르세요. “요즘 잠이 안 와요. 한밤중에 두 번씩 깨요.”처럼 다듬어 읽습니다. 첫 문장과 내 답변을 따로 고르거나 함께 읽을 수 있습니다. 원문과 메모는 바뀌지 않습니다.</p>\n<p>말하기 전에 문장과 발음을 확인하세요. <b>원문 불러오기</b>로 돌아가거나 원하는 대로 고칠 수 있습니다. 내 말은 한국어 기기 음성이나 설치한 대화 음성으로만 재생합니다. 해당 음성이 없으면 화면에서 내용을 확인하세요.</p>\n<p>“저는 중학생이에요”처럼 직접 밝힌 단서가 있으면 연령대를 추정합니다. 단서가 없거나 엇갈리면 기본 목소리를 사용합니다. 연령대와 말투는 직접 고를 수 있고, 실제 나이나 성격을 판정하지 않습니다.</p>\n<p>mg 발음은 입력한 표현이나 직접 고른 값을 따릅니다. 부피나 농도와 헷갈릴 수 있는 문장에서는 ‘미리’ 또는 ‘밀리’로 줄이지 않습니다. 약 이름과 용량, 단위는 합성 음성에서 다르게 들릴 수 있으니 반드시 원문으로 확인하세요.</p>\n<h3>기기 내 대화 음성</h3>\n<p>웹 앱에서 <b>기기 내 대화 음성</b>을 열면 설치 전에 합성 목소리 샘플을 들을 수 있습니다. <b>설치</b>를 누르면 Hugging Face에서 Qwen3-TTS 모델 약 1.07GB를 받습니다. 이때 입력한 문장이나 음성은 보내지 않습니다. 설치 뒤에는 인터넷 없이 기기에서 합성합니다. 같은 메뉴에서 설치를 중지하거나 이어서 받고, 모델을 삭제할 수 있습니다.</p>\n<p>기기에 따라 메모리 부족으로 작동하지 않거나 한 문장에 몇 분씩 걸릴 수 있습니다. 바로 들어야 하면 한국어 기기 음성을 선택하세요. 위급하면 음성을 기다리지 말고 119에 연락하세요. 파일로 내려받은 단일 HTML에서는 기기와 브라우저의 음성 기능만 사용할 수 있습니다.</p>\n<h2>진료 질문과 내 답변</h2>\n<p>첫 문장 다음에 의사에게 실제로 들은 질문을 적거나 <b>질문 만들기</b>를 누르세요. 먼저 실제로 말씀하신 내용을 바탕으로 Posty 구문 생성기로 질문을 만듭니다. 단서가 한 가지뿐이면 기본 960문항에서, 거기에 맞는 주제가 없을 때는 기존 698문항에서 해당하는 질문만 찾습니다. 답변이 들어오면 다시 문맥에서 질문을 만듭니다. <b>다른 질문</b>과 <b>이전 질문</b>으로 살펴볼 수 있습니다. 응급 안내가 필요하거나 문맥이 부족하면 질문을 생략할 수 있습니다.</p>\n<p>“글씨를 쓸 때 왼손이 떨려요”라고 적으면 글씨를 쓰기 시작할 때부터 떨리는지 묻습니다. “10분쯤 쓰면 떨리기 시작해요”라고 답하면 쓰기를 멈춘 뒤에도 떨리는지 물어봅니다. <b>다른 추가 질문</b>을 눌러도 직접 입력한 대화는 그대로이고, 진료 메모에 표시되는 예시만 바뀝니다.</p>\n<p>질문에만 나온 약이나 증상은 복용 기록에 추가하지 않습니다. 답변을 적은 뒤 첫 문장을 수정하면 이전 대화와 연결할지 다시 확인합니다. 문답으로 약효나 플라시보 효과를 판별할 수 없습니다.</p>\n<h3>복용 뒤 편해진 이유가 궁금할 때</h3>\n<p>문장 입력기의 <b>호전과 기대감</b> 예시를 눌러 보세요. 약의 작용, 치료에 대한 기대나 이전 경험, 시간이 지나며 증상이 저절로 줄었을 가능성을 살펴봅니다. <b>이 질문에 답하기</b>를 누르면 약을 먹기 전 무엇을 예상했는지 묻습니다. 특별한 기대가 없었거나 기억나지 않아도 그대로 적어 주세요.</p>\n<p>답변에 따라 그런 예상을 하게 된 계기나 약을 먹기 직전의 증상 변화를 묻습니다. <b>연구에서는 어떻게 확인했나요?</b>를 열면 관련 연구를 볼 수 있습니다. 확인하려고 약을 임의로 거르거나 바꾸지 마세요.</p>\n<p>“약을 먹고 나서 아팠다”에서는 복용 뒤 통증을 느꼈다는 사실을 보고했습니다. ‘중립’은 약 때문인지에 대한 의견을 밝히지 않았다는 뜻입니다. 증상의 심각도와는 관계가 없습니다. “약 때문인 것 같다”는 본인의 추측입니다. <b>앱이 제시한 가설</b>은 별도로 표시합니다.</p>\n<p>가상 진료 예시에는 증상이 있을 때 주의할 행동, 진료 때 확인할 사항과 진료과가 나옵니다. 의료진에게 보여 줄 메모를 편집하고 복사할 수 있습니다. 복사한 내용은 기기의 클립보드에 남을 수 있습니다.</p>\n<h2>보고서를 해석할 때</h2>\n<p>같은 증상을 중심으로 약물이 달라질 때 생각해 볼 수 있는 기전을 설명합니다. 증상 자체가 시간에 따라 달라지거나 수면, 음식, 다른 약의 영향을 받으므로 실제 실험처럼 변인이 통제되지는 않습니다. 가설과 결과를 혼동하지 마세요.</p>\n<p>최대 10개 성분을 선택하고 30건까지 기록할 수 있습니다. 두 성분씩 일부 규칙을 대조하고, 세 성분 이상에서 특정 작용이 겹칠 때 추가 표시합니다. ‘자료 부족’은 안전을 뜻하지 않습니다. 모든 상호작용을 탐지하거나 여러 약의 종합적인 효과를 예측할 수 없습니다.</p>\n<p>제품명은 대표 예시입니다. 복합 감기약, 서방형, 주사제, 동일 브랜드의 다른 제품을 자동 구별하지 못합니다. 포장의 모든 유효성분을 확인하고 의사·약사에게 전체 목록을 알려 주세요. 임신·수유, 연령, 기저질환, 간·신장 기능은 반영하지 않습니다.</p>\n<h2>DSM-5와 증상 구분</h2>\n<p>미국정신의학회(APA)의 《정신질환의 진단 및 통계 편람》 제5판(권준수 대표역, 학지사, 2015)을 참고해 증상을 감별할 때 살펴볼 점을 정리했습니다. 쪽수는 한국어판 인쇄본 기준입니다. 진단을 내리거나 약의 치료 효과를 평가하는 데 쓰지 않습니다.</p>\n<p>문장 분석에는 자체 예문과 검색어, 개발자가 쓴 원고 1,728편과 가상 환자 1,440명의 사례를 활용했습니다. DSM-5 한국어판 제2편의 OCR 자료에서는 증상, 경과, 감별 등에 관한 단서 79개가 함께 나타나는 양상을 학습했습니다. 이 관계를 24개 수치로 요약하는 가중치를 사용합니다. 원문과 진단 기준을 검색하거나 생성하는 기능은 없습니다.</p>\n<h2>Posty와 E5가 대화를 읽는 방식</h2>\n<p>개발자가 만든 Posty의 한국어 트랜스포머를 원고 1,728편으로 추가 학습했습니다. 문장과 어휘를 나누고 구문, 표현 빈도, 시간 순서, 장소와 신체 부위 등을 읽습니다. <b>문장에서 찾은 단서</b>에서 복용 전은 0, 복용 후는 1로 표시합니다. 시점을 모르면 두 번호 모두 생략합니다.</p>\n<p>Hugging Face에서 제공하는 <b>multilingual-e5-small</b>은 발화, 질문, 답변을 각각 숫자 384개로 표현합니다. 이 모델 본체는 고정하고 Posty 등에서 추출한 단서를 함께 넣어 가상 사례의 주제를 고르는 부분을 학습했습니다. 분석은 기기 안에서 실행합니다. 이 점수로 약물·용량을 정하거나 응급 여부를 판단하지 않습니다.</p>\n<p>가상 사례를 다섯 그룹으로 나눠 한 그룹씩 학습에서 제외하고 평가했습니다. 리포트에서 기준 주제를 찾은 항목 중 답변 후 해석은 1,247건 중 705건(56.5%), 진료가 필요한 이유는 1,362건 중 861건(63.2%)에서 첫 번째로 고른 주제가 일치했습니다. 이 수치로 진단 정확도나 실제 진료의 안전성을 판단할 수 없습니다.</p>\n<p>관련 태그에서 <b>증상이 달라진 시점 비교하기</b>를 열면 특정 약의 사용 전후와 이전의 비슷한 경험을 정리할 수 있습니다. 비교할 약물이나 태그를 바꾸면 이 정보는 지워집니다. 실제로 노출 시점을 바꾸거나 다시 복용해 시험하지 마세요.</p>\n<h2>논문 미리보기</h2>\n<p>내장 문헌 90건에는 2026년 12월 31일 대조한 정정 공지 정보를 함께 표시합니다. 일부 공지는 문헌 번호 없이 학술지와 쪽수로만 확인할 수 있습니다. 별도 서지 파일은 문헌 자체의 유형과 내장 문헌의 정정 정보를 보여 줍니다. 다른 논문에 연결된 별도 공지는 빠질 수 있습니다. 실시간 조회에서는 검색 결과에 포함된 정정·철회·우려 표명 정보도 확인합니다.</p>\n<p><b>이 기기에서 찾기</b>에서 내장 문헌을 영문 제목 단어나 PMID로 찾을 수 있습니다. <b>서지 파일 열기</b>에서 별도 .ytlit 파일을 고르면 이 창에서 검색할 수 있는 범위가 넓어집니다. 파일과 검색어는 전송되지 않습니다. 새로고침하면 파일을 다시 선택하세요.</p>\n<p>서지 미리보기에는 제목, 발행 정보와 문헌 번호 등이 표시됩니다. 초록과 전문은 포함하지 않습니다. 인터넷이 연결돼 있을 때 PubMed에서 최신 정정·철회 여부와 연구 내용을 확인하세요. 실시간 조회는 검색식을 확인한 뒤 직접 실행합니다.</p>\n<h2>자료와 개인정보</h2>\n<p>내장 요약은 최신 허가사항을 실시간으로 가져온 자료가 아닙니다. 국내 제품은 <a href=\"https://nedrug.mfds.go.kr/searchDrug\" rel=\"noreferrer\">의약품안전나라</a>, 미국 설명서는 <a href=\"https://dailymed.nlm.nih.gov/dailymed/\" rel=\"noreferrer\">DailyMed</a>에서 다시 확인하세요. 국가와 제형에 따라 적응증과 경고가 다릅니다.</p>\n<p>검색과 분석은 이 창에서 처리합니다. 입력한 약물과 기록은 새로고침하거나 창을 닫으면 사라집니다. 기기에는 테마와 역할, 등록한 이용권, 오프라인 앱 파일, 선택한 음성 모델이 저장됩니다. 연습 중 만든 대화 음성은 잠시 메모리에서만 다시 쓰며 창을 닫거나 내용을 고치면 지웁니다. 보고서를 인쇄하거나 PDF로 저장하면 개인정보가 포함될 수 있습니다.</p>\n<p>PubMed 조회를 누르면 표시된 영문 검색식이 NCBI로 전달됩니다. 외부 검색 링크를 직접 열 때도 그 검색어가 해당 사이트로 전달됩니다. 검색 결과는 자동으로 검토된 근거가 아니므로 원문에서 연구 대상과 방법, 결과를 확인하세요.</p>\n<h2>자살사고와 자해, 도움을 받을 곳</h2>\n<p><strong>자살사고, 자살충동, 자살 의도, 자살계획, 자살시도, 자살, 자해, 자해충동, 비자살성 자해</strong>를 약 없이도 검색할 수 있습니다. 생각과 행동, 약물에 관한 관찰과 가설을 구분합니다. 검색어로 개인의 의도나 위험의 크기를 판정하지 않습니다.</p>\n<p>정신건강 관련 약이나 증상 검색에서는 <b>상담하기</b>를 누르면 한국의 상담 연락처 6곳이 열립니다. 자살·자해 관련 주제에서는 자동으로 펼쳐집니다. 자살예방상담은 <a href=\"tel:109\"><strong>109</strong></a>로 24시간 이용할 수 있습니다.</p>\n<h2>응급 신호</h2>\n<p><strong>과량 복용</strong>이 의심되거나 <strong>호흡 곤란, 발작, 실신, 깨우기 힘든 상태, 고열과 심한 경직·혼란, 즉각적인 자살·자해 위험</strong>이 있다면 한국에서는 <a href=\"tel:119\"><strong>119</strong></a>, 해외에서는 현지 응급 번호로 바로 연락하세요. 억지로 토하게 하지 마세요.</p>\n<h2>설치 및 오프라인 사용</h2>\n<p>HTTPS 또는 localhost에서 앱 설치 메뉴를 열고 오프라인 실행 준비 완료를 확인하세요. 업데이트 확인을 누르면 서버 버전과 준비 상태를 볼 수 있습니다. 필요한 기록을 보관한 다음 새 버전 적용을 누르세요. 기존에 열어 둔 다른 창은 자동으로 새로고침되지 않습니다. 설치하지 않아도 단일 파일 yacktail.html에서 내장 자료를 볼 수 있습니다.</p>\n<details><summary>서체 라이선스</summary><pre lang=\"en\" style=\"white-space:pre-wrap\">Copyright (c) 2021, Kil Hyung-jin (https://github.com/orioncactus/pretendard),\nwith Reserved Font Name Pretendard.\n\nThis Font Software is licensed under the SIL Open Font License, Version 1.1.\nThis license is copied below, and is also available with a FAQ at:\nhttps://scripts.sil.org/OFL\n\n\n-----------------------------------------------------------\nSIL OPEN FONT LICENSE Version 1.1 - 26 February 2007\n-----------------------------------------------------------\n\nPREAMBLE\nThe goals of the Open Font License (OFL) are to stimulate worldwide\ndevelopment of collaborative font projects, to support the font creation\nefforts of academic and linguistic communities, and to provide a free and\nopen framework in which fonts may be shared and improved in partnership\nwith others.\n\nThe OFL allows the licensed fonts to be used, studied, modified and\nredistributed freely as long as they are not sold by themselves. The\nfonts, including any derivative works, can be bundled, embedded, \nredistributed and/or sold with any software provided that any reserved\nnames are not used by derivative works. The fonts and derivatives,\nhowever, cannot be released under any other type of license. The\nrequirement for fonts to remain under this license does not apply\nto any document created using the fonts or their derivatives.\n\nDEFINITIONS\n&quot;Font Software&quot; refers to the set of files released by the Copyright\nHolder(s) under this license and clearly marked as such. This may\ninclude source files, build scripts and documentation.\n\n&quot;Reserved Font Name&quot; refers to any names specified as such after the\ncopyright statement(s).\n\n&quot;Original Version&quot; refers to the collection of Font Software components as\ndistributed by the Copyright Holder(s).\n\n&quot;Modified Version&quot; refers to any derivative made by adding to, deleting,\nor substituting -- in part or in whole -- any of the components of the\nOriginal Version, by changing formats or by porting the Font Software to a\nnew environment.\n\n&quot;Author&quot; refers to any designer, engineer, programmer, technical\nwriter or other person who contributed to the Font Software.\n\nPERMISSION &amp; CONDITIONS\nPermission is hereby granted, free of charge, to any person obtaining\na copy of the Font Software, to use, study, copy, merge, embed, modify,\nredistribute, and sell modified and unmodified copies of the Font\nSoftware, subject to the following conditions:\n\n1) Neither the Font Software nor any of its individual components,\nin Original or Modified Versions, may be sold by itself.\n\n2) Original or Modified Versions of the Font Software may be bundled,\nredistributed and/or sold with any software, provided that each copy\ncontains the above copyright notice and this license. These can be\nincluded either as stand-alone text files, human-readable headers or\nin the appropriate machine-readable metadata fields within text or\nbinary files as long as those fields can be easily viewed by the user.\n\n3) No Modified Version of the Font Software may use the Reserved Font\nName(s) unless explicit written permission is granted by the corresponding\nCopyright Holder. This restriction only applies to the primary font name as\npresented to the users.\n\n4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font\nSoftware shall not be used to promote, endorse or advertise any\nModified Version, except to acknowledge the contribution(s) of the\nCopyright Holder(s) and the Author(s) or with their explicit written\npermission.\n\n5) The Font Software, modified or unmodified, in part or in whole,\nmust be distributed entirely under this license, and must not be\ndistributed under any other license. The requirement for fonts to\nremain under this license does not apply to any document created\nusing the Font Software.\n\nTERMINATION\nThis license becomes null and void if any of the above conditions are\nnot met.\n\nDISCLAIMER\nTHE FONT SOFTWARE IS PROVIDED &quot;AS IS&quot;, WITHOUT WARRANTY OF ANY KIND,\nEXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF\nMERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT\nOF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE\nCOPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,\nINCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL\nDAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING\nFROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM\nOTHER DEALINGS IN THE FONT SOFTWARE.</pre></details><details><summary>E5 라이선스</summary><pre lang=\"en\" style=\"white-space:pre-wrap\">This distribution contains modified weights and a subset of the tokenizer\nof multilingual-e5-small by intfloat, published under the MIT License.\nhttps://huggingface.co/intfloat/multilingual-e5-small/tree/614241f622f53c4eeff9890bdc4f31cfecc418b3\nE5, Copyright (c) Microsoft Corporation and contributors.\nhttps://github.com/microsoft/unilm/tree/master/e5\n\nYacktail modifications: Korean sub-vocabulary, row-wise int8 quantization,\n128-token windows, separate locally fitted readouts for educational prompts.\nThe source authors do not endorse or medically validate Yacktail.\n\nMIT License\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the &quot;Software&quot;), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED &quot;AS IS&quot;, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.\n</pre></details></template>"]];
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
