/* Versioned public assets only. API requests and user data never enter this cache. */
const RELEASE='app20261211-1';
const CACHE='wenye-zhihu-offline-'+RELEASE;
const FILES=['app-router.js','app-router.css','interaction.css','onboarding-core.js','onboarding.js','workflow-core.js','workflow.js','workflow.css','locale.js','vendor/opencc.js','trip.html','trip.js','trip-data.js','trip.css','trips.js','checklist.js','journal.css','mobile.css','teams.css','team-core.js','config.js','index.html','styles.css','app.js','mobile.js','journal.html','journal.js','reviews.js','backup.html','backup.css','backup.js','backup-model.js','vendor/fflate.js','vendor/qrcode.js','adoption-core.js','adoption.js','adoption.css','journey-core.js','journey.js','journey.css','organize-core.js','organize.js','organize.css','safety.js','quality-core.js','quality.js','quality.css','flow-core.js','flow.js','flow.css','wenye-walk.js','wenye-walk.css','wenye-passport.js','wenye-passport.css','wenye-glass.css','wenye-inspiration.js','trail-catalog.json','wenye-ui.css','wenye-ui.js','wenye-memory.js','wenye-kanshan.js','wenye-kanshan.css','wenye-sky.js','wenye-sky.css','wenye-access.js','trail-insights.js','teams.html','待机_5秒_320x320_20fps_透明.gif','打招呼_4秒_320x320_20fps_透明.gif','晃悠_320x320_3秒_20fps_透明.gif','电脑_6秒_320x320_20fps_透明.gif','瞌睡_5秒_320x320_20fps_透明.gif','运球_4秒_320x320_20fps_透明.gif'];
const base=new URL('./',self.location.href);
function assetURL(name){const url=new URL(name,base);if(!name.endsWith('.html'))url.searchParams.set('v',RELEASE);return url.href;}
const precache=FILES.map(assetURL);
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(precache.map(url=>new Request(url,{cache:'reload'})));await self.skipWaiting();})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('wenye-zhihu-offline-')&&key!==CACHE)await caches.delete(key);await self.clients.claim();})()));
self.addEventListener('message',event=>{const type=event.data?.type;if(!['VERIFY_OFFLINE','GET_VERSION'].includes(type)||!event.ports?.[0])return;event.waitUntil((async()=>{const cache=await caches.open(CACHE);const found=type==='VERIFY_OFFLINE'?await Promise.all(precache.map(url=>cache.match(url))):[];event.ports[0].postMessage({ok:type!=='VERIFY_OFFLINE'||found.every(Boolean),version:CACHE,release:RELEASE});})());});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==base.origin||!url.pathname.startsWith(base.pathname))return;
 let name=decodeURIComponent(url.pathname.slice(base.pathname.length));if(!name)name='index.html';
 const photo=/^assets\/trails\/(wugong|huangshan|jinbian|jiuxi|changping|jiuzhai|taishan|longji)\.webp$/.test(name);
 if(!FILES.includes(name)&&!photo)return;
 const html=name.endsWith('.html'),config=name==='config.js';
 // HTML query parameters select local views/trips; scripts and styles retain their exact version.
 const key=html||photo?new URL(name,base).href:url.search?url.href:assetURL(name);
 event.respondWith((async()=>{const cache=await caches.open(CACHE);
  if(!html&&!config){const saved=await cache.match(key);if(saved)return saved;}
  try{const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),8000);let response;
   try{response=await fetch(request,{signal:abort.signal,cache:html||config?'no-store':'reload'});}finally{clearTimeout(timer);}
   if(!response.ok)throw Error('Asset unavailable');
   try{await cache.put(key,response.clone());}catch{/* Online content remains usable when storage is full. */}
   return response;
  }catch{const saved=await cache.match(key);return saved||new Response('此版本的离线资源尚未保存，请联网后刷新。',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});}
 })());
});
