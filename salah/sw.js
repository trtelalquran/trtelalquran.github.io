/* عامل خدمة «أول خطوة» (2026-12-24): الأساس والصوت يُحفظان عند أول فتح، وملفات لغة المستخدم وما يفتحه بعد ذلك.
   نطاقه مجلد التطبيق وحده، فلا يمس عامل خدمة ترتيل ولا مخازنه. الإصدار بصمة الملفات يكتبها tools/build_web.py. */
const V = '4994f729b0', NAME = 'salah-' + V, CORE = ["app.js", "audio/ar/amin.mp3", "audio/ar/bismillah.mp3", "audio/ar/ibrahimiya.mp3", "audio/ar/istiftah.mp3", "audio/ar/jalsa.mp3", "audio/ar/rafa.mp3", "audio/ar/rafa2.mp3", "audio/ar/ruku.mp3", "audio/ar/salah-1.mp3", "audio/ar/salah-10.mp3", "audio/ar/salah-11.mp3", "audio/ar/salah-12.mp3", "audio/ar/salah-13.mp3", "audio/ar/salah-2.mp3", "audio/ar/salah-3.mp3", "audio/ar/salah-4.mp3", "audio/ar/salah-5.mp3", "audio/ar/salah-6.mp3", "audio/ar/salah-7.mp3", "audio/ar/salah-8.mp3", "audio/ar/salah-9.mp3", "audio/ar/sujud.mp3", "audio/ar/taawwudh.mp3", "audio/ar/takbir.mp3", "audio/ar/tashahhud.mp3", "audio/ar/taslim.mp3", "audio/ar/wudu-1.mp3", "audio/ar/wudu-2.mp3", "audio/ar/wudu-3.mp3", "audio/ar/wudu-4.mp3", "audio/ar/wudu-5.mp3", "audio/ar/wudu-6.mp3", "audio/ar/wudu-7.mp3", "audio/ar/wudu-8.mp3", "audio/ar/wudu_shahada.mp3", "audio/ayyoub-001001.mp3", "audio/ayyoub-001002.mp3", "audio/ayyoub-001003.mp3", "audio/ayyoub-001004.mp3", "audio/ayyoub-001005.mp3", "audio/ayyoub-001006.mp3", "audio/ayyoub-001007.mp3", "audio/fatiha-ayyoub.mp3", "cities.json", "content/dhikr.json", "content/index.json", "core.js", "figures.js", "fonts/plex-arabic-400.woff2", "fonts/plex-arabic-700.woff2", "fonts/plex-latin.woff2", "img/apps/basir.png", "img/apps/dream.png", "img/apps/kids.png", "img/apps/maani.png", "img/apps/trtel.png", "img/apps/wamda.png", "", "style.css", "web-i18n.json", "web.css", "web.js"];
const ROOT = new URL('./', self.location).href;
const lang = (l) => ['content/', 'content/book/', 'content/hadith/'].map((d) => d + l + '.json').filter((f) => HAS.includes(f));
const HAS = ["content/am.json", "content/ar.json", "content/az.json", "content/bg.json", "content/bn.json", "content/book/ar.json", "content/book/bg.json", "content/book/bs.json", "content/book/en.json", "content/book/es.json", "content/book/fr.json", "content/book/ha.json", "content/book/hr.json", "content/book/id.json", "content/book/it.json", "content/book/ja.json", "content/book/kk.json", "content/book/ko.json", "content/book/mk.json", "content/book/nl.json", "content/book/pt.json", "content/book/ro.json", "content/book/ru.json", "content/book/so.json", "content/book/sq.json", "content/book/sw.json", "content/book/th.json", "content/book/tr.json", "content/book/uk.json", "content/book/vi.json", "content/bs.json", "content/de.json", "content/el.json", "content/en.json", "content/es.json", "content/fa.json", "content/fr.json", "content/ha.json", "content/hadith/am.json", "content/hadith/ar.json", "content/hadith/az.json", "content/hadith/bg.json", "content/hadith/bn.json", "content/hadith/bs.json", "content/hadith/de.json", "content/hadith/el.json", "content/hadith/en.json", "content/hadith/es.json", "content/hadith/fa.json", "content/hadith/fr.json", "content/hadith/ha.json", "content/hadith/hi.json", "content/hadith/id.json", "content/hadith/it.json", "content/hadith/ja.json", "content/hadith/mk.json", "content/hadith/ml.json", "content/hadith/ms.json", "content/hadith/nl.json", "content/hadith/ps.json", "content/hadith/pt.json", "content/hadith/ro.json", "content/hadith/ru.json", "content/hadith/so.json", "content/hadith/sq.json", "content/hadith/sr.json", "content/hadith/sv.json", "content/hadith/sw.json", "content/hadith/ta.json", "content/hadith/te.json", "content/hadith/th.json", "content/hadith/tl.json", "content/hadith/tr.json", "content/hadith/uk.json", "content/hadith/ur.json", "content/hadith/uz.json", "content/hadith/vi.json", "content/hadith/zh.json", "content/he.json", "content/hi.json", "content/hr.json", "content/id.json", "content/it.json", "content/ja.json", "content/kk.json", "content/ko.json", "content/mk.json", "content/ml.json", "content/ms.json", "content/nl.json", "content/ps.json", "content/pt.json", "content/ro.json", "content/ru.json", "content/so.json", "content/sq.json", "content/sr.json", "content/sv.json", "content/sw.json", "content/ta.json", "content/te.json", "content/th.json", "content/tl.json", "content/tr.json", "content/uk.json", "content/ur.json", "content/uz.json", "content/vi.json", "content/zh.json"];
const fresh = (f) => new Request(ROOT + f, { cache: 'no-cache' });

self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(CORE.map(fresh))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  // لغات المستخدم تنتقل للإصدار الجديد قبل حذف القديم، فلا يفقدها إن انقطع الإنترنت
  const old = (await caches.keys()).filter((k) => k.startsWith('salah-') && k !== NAME), now = await caches.open(NAME);
  for (const k of old) {
    const c = await caches.open(k);
    for (const r of await c.keys()) {
      const f = r.url.slice(ROOT.length);
      if (HAS.includes(f) && !(await now.match(r.url))) { try { await now.add(fresh(f)); } catch (x) { await now.put(r.url, await c.match(r)); } }
    }
    await caches.delete(k);
  }
  await self.clients.claim();
})()));
self.addEventListener('message', (e) => {
  const l = e.data && e.data.lang; if (typeof l !== 'string') return;
  e.waitUntil(caches.open(NAME).then((c) => Promise.all(lang(l).map(async (f) => { if (!(await c.match(ROOT + f))) try { await c.add(fresh(f)); } catch (x) {} }))));
});
// سفاري يطلب الصوت أجزاءً (Range) ولا يشغّله إلا برد 206
async function part(res, range) {
  const m = /^bytes=(\d+)-(\d*)$/.exec(range || ''); if (!m) return res;
  const b = await res.arrayBuffer(), from = +m[1], to = m[2] ? Math.min(+m[2], b.byteLength - 1) : b.byteLength - 1;
  if (from > to) return new Response(null, { status: 416, headers: { 'content-range': 'bytes */' + b.byteLength } });
  return new Response(b.slice(from, to + 1), { status: 206, headers: { 'content-type': res.headers.get('content-type') || 'audio/mpeg', 'accept-ranges': 'bytes', 'content-range': `bytes ${from}-${to}/${b.byteLength}`, 'content-length': String(to - from + 1) } });
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); u.search = ''; u.hash = '';
  if (e.request.method !== 'GET' || !u.href.startsWith(ROOT)) return;
  // الصفحة تُحفظ بعنوان المجلد: Cloudflare Pages يحوّل index.html إليه، والرد المحوَّل لا يُقبل لفتح صفحة
  const url = u.href === ROOT + 'index.html' ? ROOT : u.href;
  e.respondWith((async () => {
    const c = await caches.open(NAME), hit = await c.match(url);
    if (hit) return part(hit, e.request.headers.get('range'));
    const r = await fetch(e.request);
    if (r.status === 200) e.waitUntil(c.put(url, r.clone()));
    return r;
  })());
});
