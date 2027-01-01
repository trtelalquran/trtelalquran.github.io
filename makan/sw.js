/* عامل خدمة «ترتيل لمكانك» (2026-12-28)، نطاقه /makan/ وحده: تفتح الشاشة ولو عاد الجهاز بعد انقطاع الكهرباء قبل الشبكة.
   الشبكة أولًا فيصل التحديث، والمحفوظ عند الانقطاع أو بعد 4 ثوانٍ. الصوت لا يمر من هنا. */
const RUN = 'makan-run-v9';
const CORE = ['/makan/', '/makan/app.css?v=6', '/makan/app.js?v=10', '/makan/qr.js?v=1', '/makan/data/ayat.json?v=3', '/prayer/core.js?v=1', '/stations/player.js?v=1', '/stations/data/stations.json?v=3', '/fonts/fonts.css?v=20261220'];
self.addEventListener('install', e => e.waitUntil(caches.open(RUN).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('makan-') && k !== RUN).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || r.headers.has('range') || u.origin !== location.origin || !/^\/(makan|stations|fonts|prayer)\/|^\/(icon-|playlist\.json$)/.test(u.pathname)) return;
  const key = r.mode === 'navigate' ? '/makan/' : r;
  e.respondWith((async () => {
    const have = await caches.match(key);
    if (have && u.pathname.startsWith('/fonts/')) return have;
    const net = fetch(r).then(async x => { if (x.ok && !x.redirected) { const c = await caches.open(RUN); await c.put(key, x.clone()).catch(() => {}); } return x; });
    if (!have) return net;
    e.waitUntil(net.catch(() => {}));
    return Promise.race([net.then(x => x.ok ? x : have, () => have), new Promise(f => setTimeout(() => f(have), 4000))]);
  })());
});
