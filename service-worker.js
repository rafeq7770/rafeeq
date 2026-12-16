// ═══════════════════════════════════════════════════════════════
// service-worker.js — رفيق
// - ملفات التطبيق: Network-first (عشان التحديثات توصل فوراً) + fallback للكاش أوفلاين
// - مكتبات CDN والخطوط: Cache-first (ثابتة)
// - Supabase وأي طلب غير GET: بدون كاش أبداً (بيانات الأطفال)
// ⚠️ غيّر رقم VERSION مع كل نشر جديد
// ═══════════════════════════════════════════════════════════════
const VERSION = 'v55-approved-report-immutable';
const APP_CACHE = `rafeeq-app-${VERSION}`;
const CDN_CACHE = `rafeeq-cdn-${VERSION}`;

const APP_SHELL = [
  './', './index.html', './landing.html', './join.html', './library.html', './style.css', './brand-theme.css', './ui-v2.css', './config.js', './security.js',
  './csp-bridge.js', './brands.js', './modules.js', './ais.js', './skills.js', './content-hub.js', './clinical-advanced.js', './inclusion-features.js', './academic-activities.js', './music-activities.js', './progress-timeline.js', './storage-guard.js', './system-health.js', './release-notes.js', './local-data.js', './crypto-vault.js', './password-reset.js', './additions.js', './sections.js', './referrals.js', './session.js', './app.js', './ui-v2.js', './integrations.js', './content-map.js',
  './clinical-features.js', './error-tracker.js', './landing.js', './join.js', './library.js',
  './manifest.json', './icon-192.png', './icon-512.png',
  './word-photos.js', './assets/words/word-photos.css', './assets/words/manifest.json',
  './assets/words/lam/lemon.webp', './assets/words/lam/milk.webp', './assets/words/lam/toy.webp', './assets/words/lam/tongue.webp', './assets/words/lam/painting.webp', './assets/words/lam/pen.webp', './assets/words/lam/spoon.webp', './assets/words/lam/phone.webp', './assets/words/lam/honey.webp', './assets/words/lam/camel.webp', './assets/words/lam/night.webp', './assets/words/lam/elephant.webp', './assets/words/lam/ant.webp',
  './vendor/supabase-js.js', './vendor/chart.umd.min.js', './vendor/html2pdf.bundle.min.js',
  './vendor/confetti.browser.min.js', './vendor/sentry.bundle.tracing.min.js',
  './vendor/fonts.css', './vendor/fontawesome/css/all.min.css',
  './vendor/fonts/Iurf6YBj_oCad4k1l4qkHrFpiQ.woff2', './vendor/fonts/Iurf6YBj_oCad4k1l4qkHrRpiYlJ.woff2',
  './vendor/fonts/Iurf6YBj_oCad4k1l5anHrFpiQ.woff2', './vendor/fonts/Iurf6YBj_oCad4k1l5anHrRpiYlJ.woff2',
  './vendor/fonts/Iurf6YBj_oCad4k1l8KiHrFpiQ.woff2', './vendor/fonts/Iurf6YBj_oCad4k1l8KiHrRpiYlJ.woff2',
  './vendor/fonts/SLXVc1nY6HkvangtZmpQdkhzfH5lkSscQyyS4J0.woff2', './vendor/fonts/SLXVc1nY6HkvangtZmpQdkhzfH5lkSscRiyS.woff2',
  './vendor/fonts/SLXVc1nY6HkvangtZmpQdkhzfH5lkSscSCyS4J0.woff2',
  './vendor/fontawesome/webfonts/fa-brands-400.woff2', './vendor/fontawesome/webfonts/fa-regular-400.woff2',
  './vendor/fontawesome/webfonts/fa-solid-900.woff2', './vendor/fontawesome/webfonts/fa-v4compatibility.woff2'
];
const CDN_ASSETS = [];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const app = await caches.open(APP_CACHE);
    await Promise.allSettled(APP_SHELL.map((u) => app.add(u)));
    const cdn = await caches.open(CDN_CACHE);
    await Promise.allSettled(CDN_ASSETS.map((u) => cdn.add(u)));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keep = [APP_CACHE, CDN_CACHE];
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => !keep.includes(k)).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

// تحديث آمن: التطبيق ما يناديش SKIP_WAITING إلا بعد موافقة المستخدم.
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

// Background Sync: يوقظ التطبيق لرفع الجلسات المعلّقة لما النت يرجع.
// لو المتصفح مش داعم، زر «إعادة مزامنة» اليدوي يفضل شغال كـ fallback.
self.addEventListener('sync', (e) => {
  if (e.tag !== 'rafeeq-sync-sessions') return;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    wins.forEach((c) => c.postMessage({ type: 'RAFEEQ_SYNC_PENDING' }));
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (!/^https?:$/.test(url.protocol)) return;
  // لا كاش لبيانات الأطفال ولا للتتبع
  if (/supabase\.co$|sentry\.io$|sentry-cdn\.com$|dicebear\.com$|twemoji/.test(url.hostname)) return;
  // لا نكاش روابط الدعوات/الإحالة التي تحمل كوداً في query string
  if (/(^|&)code=/.test(url.search.replace(/^\?/,''))) return;

  if (url.origin === self.location.origin) {
    e.respondWith(networkFirst(req));
  } else {
    e.respondWith(cacheFirst(req));
  }
});

async function networkFirst(req) {
  const cache = await caches.open(APP_CACHE);
  try {
    const res = await fetch(req);
    if (res && res.status === 200) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;
    if (req.mode === 'navigate') {
      const shell = await cache.match('./index.html');
      if (shell) return shell;
    }
    return new Response('', { status: 503, statusText: 'Offline' });
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(CDN_CACHE);
  const cached = await cache.match(req);
  if (cached) return cached;
  try {
    const res = await fetch(req);
    if (res && (res.status === 200 || res.type === 'opaque')) cache.put(req, res.clone());
    return res;
  } catch (err) {
    return new Response('', { status: 503, statusText: 'Offline' });
  }
}