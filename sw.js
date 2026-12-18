// 앱 설치와 빠른 실행용. 항상 새 파일을 먼저 받고, 인터넷이 없을 때만 저장본을 씀
const C='stamp-board-v1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  const lib=u.hostname==='www.gstatic.com'&&u.pathname.startsWith('/firebasejs/');
  if(e.request.method!=='GET'||(u.origin!==location.origin&&!lib))return;
  e.respondWith(fetch(e.request).then(r=>{
    if(r.ok||r.type==='opaque'){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}
    return r;
  }).catch(async x=>{const m=await caches.match(e.request);if(m)return m;throw x}));
});
