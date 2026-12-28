/* عامل خدمة «ختمة ترتيل» (2026-12-28)، نطاقه /khatma/ وحده. الشبكة أولًا، والمحفوظ عند الانقطاع أو بعد 4 ثوانٍ.
   يُحفظ: ملفات الصفحة ولغة المستخدم وفهرس المصحف. الصوت لا يمر من هنا.
   اسم المخزن بلا البادئة trtel- لأن عامل الموقع ينظّف ما يبدأ بها. */
const RUN = 'khatma-v5';
const CORE = ['/khatma/', '/khatma/app.css?v=5', '/khatma/app.js?v=5', '/wird/wird.js?v=2', '/khatma/icon-192.png', '/mushaf/meta.json', '/app/audio-sources.json', '/fonts/fonts.css?v=20261220'];
self.addEventListener('install', e => e.waitUntil(caches.open(RUN).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('khatma-') && k !== RUN).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || !/^\/(khatma|fonts|wird)\/|^\/mushaf\/meta\.json$|^\/app\/audio-sources\.json$/.test(u.pathname)) return;
  const key = r.mode === 'navigate' ? '/khatma/' : r;
  e.respondWith(caches.match(key).then(have => {
    const net = fetch(r).then(x => { if (x.ok && !x.redirected) { const y = x.clone(); e.waitUntil(caches.open(RUN).then(c => c.put(key, y)).catch(() => {})); } return x; });
    if (!have) return net;
    return Promise.race([net.then(x => x.ok ? x : have), new Promise(ok => setTimeout(() => ok(have), 4000))]).catch(() => have);
  }));
});
