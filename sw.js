// アプリのファイルを保存し、通信がなくても盤を開けるようにする。
'use strict';
const VERSION = '2026-12-02-14';
const CACHE_PREFIX = 'hikari-board-';
const CACHE_NAME = CACHE_PREFIX + VERSION;
const AUDIO_CACHE = 'hikari-board-audio-v1';
const PRECACHE = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/config.js', 'js/geometry.js', 'js/optics.js', 'js/sound.js', 'js/force.js', 'js/matter.js', 'js/chem.js', 'js/elec.js', 'js/weather.js', 'js/ion.js', 'js/motion.js', 'js/space.js', 'js/picture.js', 'js/scene.js', 'js/boards.js',
  'js/entry.js', 'js/view-math.js', 'content/scripts-light.js', 'content/scripts-sound.js',
  'content/scripts-force.js', 'content/scripts-bio1.js', 'content/scripts-earth1.js', 'content/voice-earth1.js',
  'assets/images/earth1/volcano-1-c2.jpg', 'assets/images/earth1/volcano-2-c4.jpg',
  'assets/images/earth1/strata-1-c3.jpg', 'assets/images/earth1/strata-2-c1.jpg',
  'assets/images/earth1/deposit-gravel.svg', 'assets/images/earth1/deposit-sand.svg', 'assets/images/earth1/deposit-mud.svg',
  'content/scripts-matter1.js', 'content/scripts-chem2.js', 'content/voice-chem2.js', 'content/scripts-elec2.js', 'content/voice-elec2.js', 'content/scripts-weather2.js', 'content/voice-weather2.js', 'content/scripts-motion3.js', 'content/voice-motion3.js', 'content/scripts-space3.js', 'content/voice-space3.js', 'content/scripts-ion3.js', 'content/voice-ion3.js', 'content/scripts-bio2.js', 'content/scripts-life3.js', 'content/scripts-eco3.js', 'content/voice-light.js', 'content/voice-sound.js', 'content/voice-force.js', 'content/voice-bio1.js', 'content/voice-matter1.js', 'content/voice-bio2.js', 'content/voice-life3.js', 'content/voice-eco3.js',
  'js/explain.js', 'js/prefs.js', 'js/voice.js', 'js/board-view.js', 'js/app.js',
  'assets/mascots/mascot_A.svg', 'assets/mascots/mascot_B.svg', 'assets/mascots/mascot_C.svg',
  'assets/mascots/mascot_D.svg', 'assets/mascots/mascot_E.svg', 'assets/mascots/mascot_F.svg',
  'assets/pen.svg',
  'assets/images/eco3/carbon-all.svg', 'assets/images/eco3/carbon-decompose.svg', 'assets/images/eco3/carbon-eat.svg', 'assets/images/eco3/carbon-photosynthesis.svg', 'assets/images/eco3/carbon-respiration.svg', 'assets/images/eco3/nature-1-c1.jpg', 'assets/images/eco3/nature-2-c1.jpg', 'assets/images/eco3/pyramid-base.svg', 'assets/images/eco3/pyramid-carn-1.svg', 'assets/images/eco3/pyramid-carn-2.svg', 'assets/images/eco3/pyramid-carn-3.svg', 'assets/images/eco3/pyramid-carn-4.svg', 'assets/images/eco3/pyramid-herb-1.svg', 'assets/images/eco3/pyramid-herb-2.svg', 'assets/images/eco3/pyramid-herb-3.svg', 'assets/images/eco3/pyramid-herb-4.svg',
  'assets/images/life3/life-1-c1.jpg', 'assets/images/life3/life-2-c1.jpg', 'assets/images/life3/life-2-c3.jpg', 'assets/images/life3/life-3-c1.jpg', 'assets/images/life3/punnett.svg',
  'assets/images/bio2/body-2-c2.jpg', 'assets/images/bio2/conscious.svg', 'assets/images/bio2/digestion.svg', 'assets/images/bio2/heart.svg', 'assets/images/bio2/reflex.svg', 'assets/images/bio2/villus.svg',
  'assets/images/bio1/plants-1-c1.jpg', 'assets/images/bio1/plants-1-c2.jpg',
  'assets/images/bio1/plants-2-c2.jpg', 'assets/images/bio1/plants-2-r1.jpg',
  'assets/images/bio1/plants-3-c1.jpg', 'assets/images/bio1/plants-3-c2.jpg', 'assets/images/bio1/plants-3-c3.jpg',
  'assets/images/bio1/plants-4-c1.jpg', 'assets/images/bio1/plants-4-c2.jpg', 'assets/images/bio1/animals-1-c2.jpg',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME && key !== AUDIO_CACHE)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  const scope = self.registration.scope;
  if (url.pathname.startsWith(new URL('assets/audio/', scope).pathname)) {
    event.respondWith(caches.open(AUDIO_CACHE).then(async cache => {
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.status === 200) {
        try {
          await cache.put(request, response.clone());
          const current = new URL(url.href);
          current.searchParams.delete('h');
          for (const key of await cache.keys()) {
            const previous = new URL(key.url), hash = previous.searchParams.get('h');
            previous.searchParams.delete('h');
            if (previous.href === current.href && hash !== url.searchParams.get('h')) await cache.delete(key);
          }
        } catch (error) { console.warn('音声のキャッシュを更新できませんでした。', error); }
      }
      return response;
    }));
    return;
  }
  const entry = new URL('index.html', scope).href;
  const home = new URL('./', scope).href;
  const isEntry = request.mode === 'navigate' && [new URL(entry).pathname, new URL(home).pathname].includes(url.pathname);
  event.respondWith(caches.open(CACHE_NAME).then(async cache => {
    const cached = await cache.match(isEntry ? entry : request);
    return cached || fetch(request);
  }));
});
