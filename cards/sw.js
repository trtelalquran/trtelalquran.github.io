/* عامل خدمة «بطاقات ترتيل» (2027-01-02)، نطاقه /cards/ وحده. الشبكة أولًا، والمحفوظ عند الانقطاع أو بعد 4 ثوانٍ. الصوت لا يمر من هنا.
   اسم المخزن بلا البادئة trtel- لأن عامل الموقع ينظّف ما يبدأ بها. */
const RUN = 'cards-v3';
const CORE = ["/cards/", "/fonts/fonts.css?v=20261220", "/kit/kit.css?v=1", "/cards/app.css?v=2", "/kit/kit.js?v=3", "/makan/qr.js", "/cards/draw.js?v=2", "/cards/video.js?v=1", "/cards/app.js?v=2", "/cards/icon-192.png", "/mushaf/meta.json", "/mushaf/uthmanic_hafs_v22.ttf", "/app/audio-sources.json"];
self.addEventListener('install', e => e.waitUntil(caches.open(RUN).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cards-v') && k !== RUN).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || !/^\/(cards|fonts|kit)\/|^\/makan\/qr\.js$|^\/quran-tr\/(index|[a-z_]+\/\d+)\.json$|^\/mushaf\/(meta\.json|[qt]\/\d+\.json|uthmanic_hafs_v22\.ttf)$|^\/app\/audio-sources\.json$/.test(u.pathname)) return;
  const key = r.mode === 'navigate' ? '/cards/' : r;
  e.respondWith(caches.match(key).then(have => {
    const net = fetch(r).then(x => { if (x.ok && !x.redirected) { const y = x.clone(); e.waitUntil(caches.open(RUN).then(c => c.put(key, y)).catch(() => {})); } return x; });
    if (!have) return net;
    return Promise.race([net.then(x => x.ok ? x : have), new Promise(ok => setTimeout(() => ok(have), 4000))]).catch(() => have);
  }));
});
