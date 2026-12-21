// Guarda o app e os arquivos de rastreamento das mãos para funcionar sem internet.
const C='cordas-v1';
const APP=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(APP)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(/(^|\.)cdn\.jsdelivr\.net$|^storage\.googleapis\.com$|^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)){
    // Bibliotecas e modelo: usa a cópia guardada; se não houver, baixa e guarda.
    e.respondWith(caches.open(C).then(async c=>{const hit=await c.match(req);if(hit)return hit;const r=await fetch(req);if(r.ok||r.type==='opaque')c.put(req,r.clone());return r}));
    return;
  }
  if(url.origin===location.origin){
    // O próprio app: tenta a versão nova; sem internet, usa a guardada.
    e.respondWith(fetch(req).then(r=>{const cl=r.clone();caches.open(C).then(c=>c.put(req,cl));return r}).catch(()=>caches.match(req).then(r=>r||caches.match('./index.html'))));
  }
});
