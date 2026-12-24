/* عامل خدمة «بصير» على الويب (2026-12-24): الصفحة تفتح بلا إنترنت بعد زيارة واحدة.
   - الشبكة أولًا دائمًا (فلا يبقى أحد على نسخة قديمة)، والمحفوظ عند انقطاعها فقط.
   - يُحفظ: ملفات الصفحة، وبيانات المصحف ونصوص السور والتفسير والترجمة التي فُتحت. التلاوات لا تُحفظ ولا تمر من هنا.
   - الصفحة تُحفظ بعنوان المجلد لا index.html، وبلا أثر التحويل (بعض المضيفين يحوّل index.html إلى المجلد،
     والمتصفح يرفض فتح صفحة من رد محفوظ جاء بعد تحويل).
   الاسم لا يبدأ بـtrtel- حتى لا يحذفه عامل خدمة موقع ترتيل. */
const CACHE = 'basir-v1';
const BASE = new URL('./', self.location).href, SITE = new URL('../', self.location).href;
const CORE = ['', 'basir.css', 'basir.js', 'manifest.webmanifest', 'icon-192.png', '../mushaf/meta.json', '../app/audio-sources.json'];
const KEEP = [BASE, SITE + 'mushaf/meta.json', SITE + 'mushaf/i/', SITE + 'mushaf/t/', SITE + 'quran-tr/', SITE + 'app/audio-sources.json'];

const plain = r => r.redirected ? new Response(r.body, {status: r.status, statusText: r.statusText, headers: r.headers}) : r;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.all(CORE.map(u => { const k = new URL(u, BASE).href;
      return fetch(new Request(k, {cache: 'reload'})).then(r => r.ok ? c.put(k, plain(r)) : null).catch(() => {}); })))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('basir-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || req.headers.has('range') || !KEEP.some(p => url.href.startsWith(p))) return;
  const page = req.mode === 'navigate' || url.pathname === new URL(BASE).pathname + 'index.html';
  const key = page ? BASE : url.origin + url.pathname;          // بلا ‎?lang= وأمثالها
  e.respondWith(caches.open(CACHE).then(c =>
    fetch(req).then(res => {
      if (res.status === 200 && res.type === 'basic') c.put(key, plain(res.clone())).catch(() => {});
      return res;
    }).catch(() => c.match(key).then(hit => hit || Response.error()))));
});

// الصفحة ترسل عناوين ما جلبته قبل تسلّم العامل (الزيارة الأولى) ليُحفظ: ملف اللغة وبيانات المصحف
self.addEventListener('message', e => {
  const list = e.data && e.data.keep;
  if (!Array.isArray(list)) return;
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(list.slice(0, 40).map(u => {
    let url; try { url = new URL(u); } catch (x) { return null; }
    const key = url.origin + url.pathname;
    if (url.origin !== self.location.origin || !KEEP.some(p => key.startsWith(p))) return null;
    return c.match(key).then(hit => hit || fetch(key).then(r => r.status === 200 && r.type === 'basic' ? c.put(key, plain(r)) : null)).catch(() => {});
  }))));
});
