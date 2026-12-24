/* عامل خدمة «إذاعة معاني القرآن» (2026-12-24)، نطاقه /maani/ وحده ولا يمس عامل خدمة الموقع.
   - ملفات الصفحة: الشبكة أولًا فيصل التحديث فورًا، والمحفوظ عند الانقطاع أو بعد 4 ثوانٍ.
   - المصحف والمعاني والخطوط والتوقيت: من المحفوظ أولًا. وما حفظه المستخدم بطلبه (maani-keep) لا يُمس.
   - الصوت لا يمر من هنا أبدًا. أسماء المخازن بلا البادئة trtel- لأن عامل الموقع ينظّف ما يبدأ بها. */
const RUN = 'maani-run-v1', KEEP = 'maani-keep-v1';
const CORE = ['/maani/', '/maani/app.css?v=3', '/maani/app.js?v=4', '/maani/player.js?v=1', '/maani/data/app.json?v=1', '/maani/icons/192.png', '/prayer/core.js?v=1', '/prayer/cities.json',
  '/fonts/fonts.css?v=20261220', '/mushaf/meta.json', '/mushaf/uthmanic_hafs_v22.ttf', '/mushaf/q/50.json', '/mushaf/i/50.json', '/mushaf/q/17.json', '/mushaf/i/17.json', '/app/audio-sources.json']; // سورتا ق والإسراء: لتجد شاشة الانقطاع آية
self.addEventListener('install', e => e.waitUntil(caches.open(RUN).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('maani-') && k !== RUN && k !== KEEP).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const put = async (k, r) => { const c = await caches.open(RUN); await c.put(k, r); const ks = await c.keys(); if (ks.length > 700) await Promise.all(ks.slice(CORE.length, 100).map(x => c.delete(x))); };
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || r.headers.has('range') || u.origin !== location.origin || !/^\/(maani|mushaf|quran-tr|fonts|prayer|app)\//.test(u.pathname)) return;
  const key = r.mode === 'navigate' ? '/maani/' : r, fixed = /^\/(mushaf|quran-tr|fonts)\/|^\/maani\/(f|icons|data\/t)\//.test(u.pathname);
  if (r.headers.has('x-keep')) return; // حفظ المستخدم بطلبه يذهب لمخزنه وحده
  const net = () => fetch(r).then(x => { if (x.ok && !x.redirected) e.waitUntil(put(key, x.clone()).catch(() => {})); return x; });
  e.respondWith(caches.match(key).then(have => {
    if (!have) return net();
    if (fixed) { // ما مضى عليه أسبوع يُحدَّث في الخلفية في مخزنه نفسه، فتصل تصحيحات النصوص
      if (Date.now() - Date.parse(have.headers.get('date')) > 6048e5) e.waitUntil(fetch(r).then(async x => { if (!x.ok) return; const k = await caches.open(KEEP); await (await k.match(key) ? k : await caches.open(RUN)).put(key, x); }).catch(() => {}));
      return have;
    }
    return Promise.race([net().then(x => x.ok ? x : have), new Promise(ok => setTimeout(() => ok(have), 4000))]).catch(() => have);
  }));
});
