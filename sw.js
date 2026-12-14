// Network first, cache as fallback, so the app opens with poor gym signal.
// Workout data is never cached here: it goes straight to Supabase.
const CACHE = 'gym-log-v1';
const KEEP = ['/', '/index.html', '/api/config', '/manifest.webmanifest'];
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  const mine = u.origin === location.origin && (KEEP.includes(u.pathname) || u.pathname.startsWith('/icons/'));
  const lib = /(^|\.)(jsdelivr\.net|gstatic\.com|googleapis\.com)$/.test(u.hostname);
  if (!mine && !lib) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request)));
});
