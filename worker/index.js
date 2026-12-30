// Worker موقع trtel.vip على Cloudflare (Workers Static Assets)، بديل GitHub Pages وقت أعطاله.
// الملفات الثابتة تُخدم مباشرة بلا تشغيل هذا الكود (html_handling: none يبقي روابط .html كما هي بلا تحويل، كما في GitHub Pages).
// هذا الكود يعمل لصوت kids/ وsalah/، وما عداه حين لا يطابق الطلب ملفًا: المجلدات (/ و/en/)، والروابط بلا .html، وترجمات /quran-tr/، و404.
import { partOf } from './langs.mjs';
import { status } from './status.mjs';
import { QTR_SOURCES } from './qtr.mjs';
import { clip, clipPage } from './clips.mjs';
const QTR_TTL = 86400;
const TYPES = { json: 'application/json; charset=utf-8', txt: 'text/plain; charset=utf-8' };

async function asset(env, request, path) {
  const u = new URL(request.url);
  u.pathname = path;
  u.search = '';
  const r = await env.ASSETS.fetch(new Request(u, { method: request.method === 'HEAD' ? 'HEAD' : 'GET', headers: request.headers }));
  return r.status === 200 || r.status === 304 ? r : null;
}

/* سفاري لا يشغّل الصوت إلا إذا رد الخادم على طلب جزء منه (Range) بـ206، والملفات الثابتة ترد بالملف كاملًا (200).
   فصوت «جزء عمّ» و«أول خطوة» (ملفات صغيرة) يمر من هنا أولًا: run_worker_first في wrangler.jsonc (2026-12-28) */
const AUDIO = /^\/(kids|salah)\/audio\/.+\.mp3$/;
async function audio(request, env) {
  const range = request.headers.get('range'), h = new Headers(request.headers);
  h.delete('range');
  if (range) { h.delete('if-none-match'); h.delete('if-modified-since'); }
  const r = await env.ASSETS.fetch(new Request(request.url, { method: 'GET', headers: h }));
  if (r.status !== 200) return r;
  const out = new Headers(r.headers);
  out.set('accept-ranges', 'bytes');
  const head = request.method === 'HEAD', m = /^bytes=(\d*)-(\d*)$/.exec((range || '').trim());
  const ir = request.headers.get('if-range');
  if (!m || (!m[1] && !m[2]) || (ir && ir !== r.headers.get('etag'))) return new Response(head ? null : r.body, { status: 200, headers: out });
  const buf = await r.arrayBuffer(), n = buf.byteLength;
  const a = m[1] ? +m[1] : Math.max(0, n - +m[2]), b = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (a >= n || a > b) { out.set('content-range', 'bytes */' + n); out.delete('content-length'); return new Response(null, { status: 416, headers: out }); }
  out.set('content-range', `bytes ${a}-${b}/${n}`);
  out.set('content-length', String(b - a + 1));
  return new Response(head ? null : buf.slice(a, b + 1), { status: 206, headers: out });
}

async function quranTr(request, path, ctx) {
  const p = path.slice('/quran-tr/'.length);
  if (!p) return null;
  const cache = caches.default;
  const key = new Request(new URL('/quran-tr/' + p, request.url).toString());
  const hit = await cache.match(key);
  if (hit) return hit;
  let missing = false;
  for (const b of QTR_SOURCES) {
    const u = b + p;
    try {
      const r = await fetch(u, { redirect: 'manual', cf: { cacheTtl: QTR_TTL, cacheEverything: true } });
      if (r.status === 200) {
        const ext = (p.split('.').pop() || '').toLowerCase();
        const res = new Response(r.body, { headers: {
          'content-type': TYPES[ext] || r.headers.get('content-type') || 'application/octet-stream',
          'cache-control': 'public, max-age=' + QTR_TTL,
          'access-control-allow-origin': '*',
        } });
        ctx.waitUntil(cache.put(key, res.clone()));
        return res;
      }
      if (r.status === 404) missing = true;
    } catch (e) { /* المصدر التالي */ }
  }
  return new Response(missing ? 'Not found' : 'Unavailable', { status: missing ? 404 : 503, headers: { 'cache-control': 'no-store' } });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (AUDIO.test(url.pathname) && (request.method === 'GET' || request.method === 'HEAD')) return audio(request, env);
    // بيانات يقرؤها موقع مفتوح من www (مجلد «المواقع» من داخل التطبيق، 2026-12-26): بلا تحويل، فالمتصفح يرفض تحويلها لنطاق آخر
    const data = url.pathname === '/status.json' || url.pathname.startsWith('/quran-tr/') ||
      url.pathname.startsWith('/clips/');   // «مكتبة المقاطع» يفتحها التطبيق في المتصفح من www، فرابط trtel.vip يعود إلى التطبيق (2026-12-31)
    if (url.hostname === 'www.trtel.vip' && !data) { url.hostname = 'trtel.vip'; return Response.redirect(url.toString(), 301); }
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
    let path;
    try { path = decodeURIComponent(url.pathname); } catch (e) { path = url.pathname; }

    if (path === '/status.json') return status(request, ctx);
    if (path.startsWith('/quran-tr/')) { const r = await quranTr(request, url.pathname, ctx); if (r) return r; }

    if (path.startsWith('/clips/v/')) return clip(request, url, async () => (await asset(env, new Request(url), '/clips/list.json'))?.json(), ctx);
    if (/^\/clips\/\d+(-\d+)*\/?$/.test(path)) { const r = await clipPage(url, async p => asset(env, new Request(url), p)); if (r) return r; }

    if (path.endsWith('/')) {
      const r = await asset(env, request, path + 'index.html');
      if (r) return r;
    } else {
      // مثل GitHub Pages: /reciters يعرض reciters.html، و/en يحوّل إلى /en/
      const r = await asset(env, request, path + '.html');
      if (r) return r;
      if (await asset(env, request, path + '/index.html')) { url.pathname += '/'; return Response.redirect(url.toString(), 301); }
      // /en بلا شرطة: مجلد اللغة في جزء آخر (worker/langs.mjs)، فيُحوَّل إلى /en/ ليخدمه ذلك الجزء (2026-12-22)
      if (partOf(path.slice(1))) { url.pathname += '/'; return Response.redirect(url.toString(), 301); }
    }
    const nf = await asset(env, request, '/404.html');
    return new Response(nf ? nf.body : 'Not found', { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
  },
};
