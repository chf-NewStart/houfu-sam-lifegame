/* Life Game service worker — offline app shell.
   Bump CACHE on each release so clients pick up new files. */
const CACHE = 'lifegame-v129';
const CORE = [
  '/',
  '/index.html',
  '/arcade.html',
  '/life.html',
  '/game/rope.html',
  '/game/qi.html',
  // Qi: every module the page loads (tools/qi-version.sh keeps the ?v= in step).
  '/game/qi/qi.css?v=14',
  '/game/qi/app.js?v=14',
  '/game/qi/main.js?v=14',
  '/game/qi/art.js?v=14',
  '/game/qi/boards.js?v=14',
  '/game/qi/models.js?v=14',
  '/game/qi/gomoku.js?v=14',
  '/game/qi/chess.js?v=14',
  '/game/qi/sound.js?v=14',
  '/game/qi/synth-worklet.js?v=14',
  '/game/qi/worker.js?v=14',
  '/game/qi/room.js?v=14',
  '/game/qi/online.js?v=14',
  '/game/qi/online-ui.js?v=14',
  '/game/qi/scene3d.js?v=14',
  '/game/qi/mahjong.js?v=14',
  '/game/qi/mahjong-room.js?v=14',
  '/game/qi/mahjong-keys.js?v=14',
  '/game/qi/mahjong-ui.js?v=14',
  '/game/qi/tiles.js?v=14',
  '/game/qi/glyphs.js?v=14',
  '/game/qi/ownership.js?v=14',
  '/game/qi/three/three.js?v=14',
  '/game/qi/three/voxels.js?v=14',
  '/game/qi/three/world.js?v=14',
  '/game/qi/three/creatures.js?v=14',
  '/game/qi/three/grid3d.js?v=14',
  '/game/qi/three/chess3d.js?v=14',
  '/game/qi/three/mahjong3d.js?v=14',
  '/game/go-engine.js?v=46',
  '/game/plank-pixel.woff',
  '/game/qi/ink/tulong.png',
  '/game/qi/ink/zhanshe.png',
  '/game/qi/ink/seal-qi.png',
  '/game/qi/ink/chi.png',
  '/game/qi/ink/peng.png',
  '/game/qi/ink/gang.png',
  '/game/qi/ink/hu.png',
  '/game/qi/ink/zimo.png',
  '/game/qi/ink/he.png',
  '/game/qi/ink/twkai-banner.ttf',
  '/game/truco.html',
  '/game/truco-engine.js?v=3',
  '/game/truco-online.js?v=5',
  '/game/thumbs/truco.png?v=1',
  '/game/undercover.html',
  '/game/undercover.css?v=5',
  '/game/undercover-room.js?v=4',
  '/game/undercover-portraits.png',
  '/game/undercover-local.html',
  '/game/undercover-words.js?v=2',
  '/game/undercover-online.js?v=2',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/gameicon.png',
  '/training/',
  '/training/index.html',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      // addAll fails the whole install if any URL 404s, so add individually
      .then((c) => Promise.all(CORE.map((u) => c.add(u).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Never cache cross-origin calls (leaderboard / gallery APIs) — straight to network.
  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    // Pages: network-first AND bypass the HTTP cache so edits show on a normal
    // reload (GitHub Pages sets max-age=600 on HTML, which otherwise hides updates
    // for ~10 min). Falls back to cache only when offline.
    e.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('/index.html')))
    );
  } else {
    // Static assets (images, etc.): stale-while-revalidate. Serve the cached copy
    // immediately for speed, but always refetch in the background and update the
    // cache — so updated thumbnails/assets self-heal on the next visit instead of
    // sticking until a hard reset.
    e.respondWith(
      caches.match(req).then((cached) => {
        const fresh = fetch(req)
          .then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
            return res;
          })
          .catch(() => cached);
        return cached || fresh;
      })
    );
  }
});
