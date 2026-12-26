// Worker موقع trtel.vip على Cloudflare (Workers Static Assets)، بديل GitHub Pages وقت أعطاله.
// الملفات الثابتة تُخدم مباشرة بلا تشغيل هذا الكود (html_handling: none يبقي روابط .html كما هي بلا تحويل، كما في GitHub Pages).
// هذا الكود يعمل فقط حين لا يطابق الطلب ملفًا: المجلدات (/ و/en/)، والروابط بلا .html، وترجمات /quran-tr/، و404.
import { partOf } from './langs.mjs';
const QTR_TTL = 86400;
const TYPES = { json: 'application/json; charset=utf-8', txt: 'text/plain; charset=utf-8' };

async function asset(env, request, path) {
  const u = new URL(request.url);
  u.pathname = path;
  u.search = '';
  const r = await env.ASSETS.fetch(new Request(u, { method: request.method === 'HEAD' ? 'HEAD' : 'GET', headers: request.headers }));
  return r.status === 200 || r.status === 304 ? r : null;
}

async function quranTr(request, path, ctx) {
  const p = path.slice('/quran-tr/'.length);
  if (!p) return null;
  const cache = caches.default;
  const key = new Request(new URL('/quran-tr/' + p, request.url).toString());
  const hit = await cache.match(key);
  if (hit) return hit;
  let missing = false;
  for (const u of ['https://trtelalquran.github.io/quran-tr/' + p, 'https://raw.githubusercontent.com/trtelalquran/quran-tr/main/' + p]) {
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

// حالة الخدمات لصفحة الثقة (2026-12-20): يكتبها مراقب uptime.yml ملفًا في إصدار «status» على GitHub كل 15 دقيقة،
// وتُخدم هنا من نطاقنا (لا يتصل متصفح الزائر بأي طرف آخر). تُحفظ دقيقتين، وآخر نسخة سليمة تبقى احتياطًا إن تعذّر الجلب.
const STATUS_SRC = 'https://github.com/trtelalquran/trtelalquran.github.io/releases/download/status/status.json';
async function status(request, ctx) {
  const cache = caches.default, key = new Request(new URL('/status.json', request.url).toString()), keep = new Request(key.url + '?last');
  const hit = await cache.match(key);
  if (hit) return hit;
  const hdr = { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*' };
  try {
    const r = await fetch(STATUS_SRC, { redirect: 'follow', cf: { cacheTtl: 60 } });
    if (r.status === 200) {
      const body = await r.text();
      JSON.parse(body);
      const res = new Response(body, { headers: { ...hdr, 'cache-control': 'public, max-age=120' } });
      ctx.waitUntil(Promise.all([cache.put(key, res.clone()), cache.put(keep, new Response(body, { headers: { ...hdr, 'cache-control': 'public, max-age=604800' } }))]));
      return res;
    }
  } catch (e) { /* النسخة الاحتياطية */ }
  const old = await cache.match(keep);
  if (old) return new Response(old.body, { headers: { ...hdr, 'cache-control': 'no-store' } });
  return new Response('{}', { status: 503, headers: { ...hdr, 'cache-control': 'no-store' } });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // بيانات يقرؤها موقع مفتوح من www (مجلد «المواقع» من داخل التطبيق، 2026-12-26): بلا تحويل، فالمتصفح يرفض تحويلها لنطاق آخر
    const data = url.pathname === '/status.json' || url.pathname.startsWith('/quran-tr/');
    if (url.hostname === 'www.trtel.vip' && !data) { url.hostname = 'trtel.vip'; return Response.redirect(url.toString(), 301); }
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
    let path;
    try { path = decodeURIComponent(url.pathname); } catch (e) { path = url.pathname; }

    if (path === '/status.json') return status(request, ctx);
    if (path.startsWith('/quran-tr/')) { const r = await quranTr(request, url.pathname, ctx); if (r) return r; }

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
