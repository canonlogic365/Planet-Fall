// Release cache stays separate from v22; no cache storage is cleared.
const CACHE='pf-v25-frontier-1';
const levels=['mesa','city','frost','jungle','acres','gorge','docks','neon','ironworks','outpost','relic','tidal','dropzone'];
const shell=['./','index.html','manifest.json','icon-192.png','icon-512.png','vendor/three.min.js','js/GLTFLoader.js','js/SkeletonUtils.js','js/post.js','js/suit.js','js/v24.js','js/v25.js','tex/asphalt.jpg','js/v23-visual.js','js/v23-selector.js','js/v23-selector.css',...levels.map(id=>'thumbs/'+id+'.jpg')];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(shell.map(p=>new Request(p,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const url=new URL(e.request.url);if(e.request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
 e.respondWith(caches.open(CACHE).then(cache=>fetch(e.request).then(r=>{if(r.ok){const saved=r.clone();e.waitUntil(cache.put(e.request,saved).catch(()=>{}));}return r;})
  .catch(async()=> (await cache.match(e.request,{ignoreSearch:e.request.mode==='navigate'})) || (e.request.mode==='navigate'?await cache.match('index.html'):null) || Response.error())));
});
