const CACHE='nomina-__VERSION__';
const FILES=['./','index.html','src/text-search.js','src/app-v3.js','src/month-model-v3.js','src/strike-deductions.js','src/strike-extra-forecast.js','src/entitlement-rules.js','src/vacation-history.js','src/resolved-rules-v3.js','src/payroll-rates.js','src/personal-profile.js','src/profile-sync.js','src/dictionary-v2.js','src/economics-v2.js','src/computo-cloud-v2.js','src/style.css','manifest.webmanifest','assets/nomina-192.png','assets/nomina-512.png','assets/nomina-180.png','assets/tmb-agent-192.png?v=3'].map(p=>p.startsWith('src/')?p+'?v=__VERSION__':p);
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(p=>new URL(p,self.registration.scope).href)))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('nomina-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// Cache only this app's static allowlist. Never cache other miniapps, APIs or
// private data, and never clear another application's cache.
self.addEventListener('fetch',event=>{
  const allowed=new Set(FILES.map(p=>new URL(p,self.registration.scope).href));
  if(event.request.method!=='GET'||!allowed.has(event.request.url))return;
  event.respondWith(fetch(event.request).catch(()=>caches.match(event.request).then(r=>r||Response.error())));
});
