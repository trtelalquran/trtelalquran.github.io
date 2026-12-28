/* عامل خدمة «حفظ ومراجعة» (2026-12-28)، نطاقه /hifz/ وحده. الشبكة أولًا، والمحفوظ عند الانقطاع أو بعد 4 ثوانٍ.
   يُحفظ: ملفات الصفحة وفهرس المصحف وما فُتح من السور وتفسيرها. الصوت لا يمر من هنا: تحمّله الصفحة بطلب المستخدم في مخزن hifz-audio.
   اسم المخزن بلا البادئة trtel- لأن عامل الموقع ينظّف ما يبدأ بها. */
const RUN = 'hifz-v2';
const CORE = ['/hifz/', '/hifz/app.css?v=2', '/hifz/core.js?v=1', '/wird/wird.js?v=1', '/hifz/app.js?v=2', '/hifz/icon-192.png', '/mushaf/meta.json', '/mushaf/len.json', '/mushaf/uthmanic_hafs_v22.ttf', '/app/audio-sources.json', '/fonts/fonts.css?v=20261220'];
self.addEventListener('install', e => e.waitUntil(caches.open(RUN).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('hifz-v') && k !== RUN).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || !/^\/(hifz|fonts|wird)\/|^\/quran-tr\/(index|[a-z_]+\/\d+)\.json$|^\/mushaf\/((meta|len)\.json|[qt]\/\d+\.json|uthmanic_hafs_v22\.ttf)$|^\/app\/audio-sources\.json$/.test(u.pathname)) return;
  const key = r.mode === 'navigate' ? '/hifz/' : r;
  e.respondWith(caches.match(key).then(have => {
    const net = fetch(r).then(x => { if (x.ok && !x.redirected) { const y = x.clone(); e.waitUntil(caches.open(RUN).then(c => c.put(key, y)).catch(() => {})); } return x; });
    if (!have) return net;
    return Promise.race([net.then(x => x.ok ? x : have), new Promise(ok => setTimeout(() => ok(have), 4000))]).catch(() => have);
  }));
});
