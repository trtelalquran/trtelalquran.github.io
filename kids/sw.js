/* عامل خدمة «جزء عمّ للأطفال» على الويب (2026-12-24): الصفحة تفتح بلا إنترنت، والسور المحفوظة تُشغَّل من الجهاز.
   - ملفات الصفحة: من المحفوظ أولًا. الإصدار يتغير مع أي تعديل (build_site.py)، فيُجلب الجديد ويُحذف القديم.
   - التلاوات من مصادرها لا تمر من هنا ولا يُخزَّن منها شيء تلقائيًا؛ ما يحفظه الطفل (web.js) يُقرأ من saved/ مع دعم Range.
   الأسماء لا تبدأ بـtrtel- حتى لا يحذفها عامل خدمة موقع ترتيل. */
const V = '038c847aac39', SHELL = 'amma-shell-' + V, AUDIO = 'amma-audio-v1';
const CORE = ["app.css", "app.js", "audio.json", "audio/husary/001001.mp3", "audio/husary/001002.mp3", "audio/husary/001003.mp3", "audio/husary/001004.mp3", "audio/husary/001005.mp3", "audio/husary/001006.mp3", "audio/husary/001007.mp3", "audio/minshawi/001001.mp3", "audio/minshawi/001002.mp3", "audio/minshawi/001003.mp3", "audio/minshawi/001004.mp3", "audio/minshawi/001005.mp3", "audio/minshawi/001006.mp3", "audio/minshawi/001007.mp3", "data/m/ar.json", "data/m/en.json", "data/names.json", "data/offline-ayat.json", "data/quran.json", "data/times.json", "fonts/OFL-elmessiri.txt", "fonts/el-messiri-arabic.woff2", "fonts/el-messiri-cyrillic.woff2", "fonts/el-messiri-latin-ext.woff2", "fonts/el-messiri-latin.woff2", "fonts/fonts.css", "fonts/uthmanic_hafs_v22.ttf", "i18n/ar.json", "i18n/en.json", "icon-180.png", "icon-192.png", "icon-512.png", "", "logos/basir.png", "logos/dream.png", "logos/kids.png", "logos/maani.png", "logos/salah.png", "logos/trtel.png", "logos/wamda.png", "manifest.webmanifest", "web.js"];
const BASE = new URL('./', self.location).href, SAVED = BASE + 'saved/';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL)
    .then(c => Promise.all(CORE.map(u => fetch(new Request(BASE + u, {cache: 'reload'}))
      .then(r => r.ok ? c.put(BASE + u, plain(r)) : null).catch(() => {}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('amma-shell-') && k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// المتصفح يرفض فتح صفحة من رد محفوظ جاء بعد تحويل (بعض المضيفين يحوّل index.html إلى المجلد)، فيُحفظ الرد بلا أثر التحويل،
// والصفحة تُحفظ بعنوان المجلد نفسه لا index.html (2026-12-24)
const plain = r => r.redirected ? new Response(r.body, {status: r.status, statusText: r.statusText, headers: r.headers}) : r;

// سفاري يطلب الصوت بـRange وينتظر 206
async function ranged(req, res) {
  const h = req.headers.get('range'), m = h && /^bytes=(\d*)-(\d*)$/.exec(h);
  if (!res || !m) return res;
  const blob = await res.blob(), size = blob.size;
  let start = m[1] === '' ? Math.max(size - Number(m[2]), 0) : Number(m[1]);
  let end = m[1] === '' || m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  if (start >= size || start > end) return new Response(null, {status: 416, headers: {'content-range': 'bytes */' + size}});
  return new Response(blob.slice(start, end + 1), {status: 206, headers: {
    'content-type': res.headers.get('content-type') || 'application/octet-stream',
    'content-range': `bytes ${start}-${end}/${size}`, 'content-length': String(end - start + 1), 'accept-ranges': 'bytes'}});
}

async function shell(req, url) {
  const c = await caches.open(SHELL);
  const page = req.mode === 'navigate' || url.href === BASE || url.href === BASE + 'index.html';
  const key = page ? BASE : url.href;
  const hit = await c.match(key, {ignoreSearch: true});
  if (hit) return ranged(req, hit);
  // مضيف الموقع يتجاهل Range ويرد بالملف كاملًا، وسفاري لا يشغّل الصوت إلا بـ206: يُجلب الملف كاملًا ثم يُقطع هنا
  const res = await fetch(req.headers.has('range') ? new Request(url.href) : req);
  if (res.status !== 200 || res.type !== 'basic') return res;
  c.put(key, plain(res.clone())).catch(() => {});
  return ranged(req, res);
}

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || !url.href.startsWith(BASE)) return;       // المصادر الخارجية وباقي الموقع كما هي
  if (url.href.startsWith(SAVED)) {
    e.respondWith(caches.open(AUDIO).then(c => c.match(url.href)).then(r => r ? ranged(req, r) : new Response(null, {status: 404})));
    return;
  }
  e.respondWith(shell(req, url));
});
