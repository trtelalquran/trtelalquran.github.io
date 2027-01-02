/* عامل خدمة «مسابقة ترتيل» (2027-01-02)، نطاقه /quiz/ وحده. الشبكة أولًا، والمحفوظ عند الانقطاع أو بعد 4 ثوانٍ. الصوت لا يمر من هنا.
   اسم المخزن بلا البادئة trtel- لأن عامل الموقع ينظّف ما يبدأ بها. */
const RUN = 'quiz-v1';
const CORE = ["/quiz/", "/fonts/fonts.css?v=20261220", "/kit/kit.css?v=1", "/quiz/app.css?v=1", "/kit/kit.js?v=3", "/quiz/app.js?v=1", "/quiz/icon-192.png", "/quiz/bank.json", "/quiz/i18n/ar.json", "/mushaf/meta.json", "/app/audio-sources.json"];
self.addEventListener('install', e => e.waitUntil(caches.open(RUN).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('quiz-v') && k !== RUN).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || !/^\/(quiz|fonts|kit)\/|^\/mushaf\/(meta\.json|i\/\d+\.json)$|^\/app\/audio-sources\.json$/.test(u.pathname)) return;
  const key = r.mode === 'navigate' ? '/quiz/' : r;
  e.respondWith(caches.match(key).then(have => {
    const net = fetch(r).then(x => { if (x.ok && !x.redirected) { const y = x.clone(); e.waitUntil(caches.open(RUN).then(c => c.put(key, y)).catch(() => {})); } return x; });
    if (!have) return net;
    return Promise.race([net.then(x => x.ok ? x : have), new Promise(ok => setTimeout(() => ok(have), 4000))]).catch(() => have);
  }));
});
