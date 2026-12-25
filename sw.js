const CACHE_PREFIX = 'math-symbol-quiz-';
const CACHE_NAME = CACHE_PREFIX + 'v10';
const ASSETS = [
  './', './index.html', './styles.css', './app.js', './kakezan.js', './symbols.json', './symbols.js',
  './examples.js', './calc-questions.js', './calc-level2.js', './greek-questions.js', './records.js',
  './currency-questions.js', './manifest.webmanifest', './icon-192.png', './icon-512.png',
  './math-symbols.ttf', './math-fullwidth.ttf', './keisan-map.pdf', './keisan-map.html', './keisan-map-p1.png', './keisan-map-p2.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache =>
    cache.addAll(ASSETS.map(path => new Request(path, { cache: 'reload' })))
  ).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names => Promise.all(names
    .filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
    .map(name => caches.delete(name))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  const scope = new URL(self.registration.scope);
  if (request.method !== 'GET' || url.origin !== scope.origin) return;
  const isHome = request.mode === 'navigate' &&
    [scope.pathname, new URL('./index.html', scope).pathname].includes(url.pathname);
  const cachedUrl = isHome ? scope.href : url.href;
  if (!isHome && !ASSETS.some(path => new URL(path, scope).href === cachedUrl)) return;
  event.respondWith(caches.open(CACHE_NAME).then(async cache =>
    await cache.match(cachedUrl) || fetch(request)
  ));
});
