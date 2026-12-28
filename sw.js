const C='wallora-v2';
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','app.js','manifest.json','icon-192.png','icon-512.png']))));
self.addEventListener('fetch',e=>/\/img\/(pc|phone)\//.test(e.request.url)||e.respondWith(fetch(e.request).then(r=>{const k=r.clone();caches.open(C).then(c=>c.put(e.request,k));return r}).catch(()=>caches.match(e.request))));
