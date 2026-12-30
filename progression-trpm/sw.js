/* Progressions pédagogiques · fonctionnement en application installée.
   Toujours la version en ligne la plus récente ; la dernière copie sert seulement si le réseau manque. */
const CACHE = 'progression-trpm-v24';
const BASE = ['./', 'index.html', 'js/config.js', 'js/store.js', 'js/maj.js', 'js/supabase.js', 'data/seed-trpm.js', 'logo.png', 'entree-admin.png', 'entree-prof.png', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('progression-trpm-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return; // base de données : jamais en cache
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)).catch(() => {}); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: r.mode === 'navigate' }).then(m => m || caches.match('index.html'))));
});
