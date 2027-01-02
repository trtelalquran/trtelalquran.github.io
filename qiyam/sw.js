/* عامل خدمة «ليالي القيام» (2027-01-02)، نطاقه /qiyam/ وحده، وملفات الموقع في /tarawih/. الشبكة أولًا، والمحفوظ عند الانقطاع أو بعد 4 ثوانٍ. الصوت لا يمر من هنا.
   اسم المخزن بلا البادئة trtel- لأن عامل الموقع ينظّف ما يبدأ بها. */
const RUN = 'qiyam-v1';
const CORE = ["/qiyam/", "/fonts/fonts.css?v=20261220", "/kit/kit.css?v=1", "/tarawih/app.css?v=2", "/kit/kit.js?v=3", "/tarawih/app.js?v=2", "/qiyam/icon-192.png", "/tarawih/data.json", "/mushaf/meta.json"];
self.addEventListener('install', e => e.waitUntil(caches.open(RUN).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('qiyam-v') && k !== RUN).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || !/^\/(qiyam|tarawih|fonts|kit)\/|^\/mushaf\/meta\.json$|^\/data\/v1\/collections\/tarawih-[a-z0-9-]+\.json$/.test(u.pathname)) return;
  const key = r.mode === 'navigate' ? '/qiyam/' : r;
  e.respondWith(caches.match(key).then(have => {
    const net = fetch(r).then(x => { if (x.ok && !x.redirected) { const y = x.clone(); e.waitUntil(caches.open(RUN).then(c => c.put(key, y)).catch(() => {})); } return x; });
    if (!have) return net;
    return Promise.race([net.then(x => x.ok ? x : have), new Promise(ok => setTimeout(() => ok(have), 4000))]).catch(() => have);
  }));
});
