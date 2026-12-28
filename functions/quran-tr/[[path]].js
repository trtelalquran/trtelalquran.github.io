// Cloudflare Pages Function: ترجمات المعاني /quran-tr/* (مستودع quran-tr مستقل، فليس ضمن ملفات هذا الموقع).
// تُجلب من المصادر في worker/qtr.mjs، وتُحفظ في ذاكرة Cloudflare يومًا، فتبقى تعمل وقت تعطل GitHub لما سبق طلبه.
// GitHub Pages يتجاهل هذا المجلد (_config.yml exclude).
import { QTR_SOURCES } from '../../worker/qtr.mjs';
const TYPES = { json: 'application/json; charset=utf-8', txt: 'text/plain; charset=utf-8', md: 'text/plain; charset=utf-8' };
const TTL = 86400;

export async function onRequest({ request, params, waitUntil }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
  const p = [].concat(params.path || []).map(encodeURIComponent).join('/');
  if (!p) return new Response('Not found', { status: 404 });
  const key = new Request(new URL('/quran-tr/' + p, request.url).toString());
  const cache = caches.default;
  const hit = await cache.match(key);
  if (hit) return hit;
  let missing = false;
  for (const b of QTR_SOURCES) {
    const u = b + p;
    try {
      const r = await fetch(u, { redirect: 'manual', cf: { cacheTtl: TTL, cacheEverything: true } });
      if (r.status === 200) {
        const ext = (p.split('.').pop() || '').toLowerCase();
        const res = new Response(r.body, { headers: {
          'content-type': TYPES[ext] || r.headers.get('content-type') || 'application/octet-stream',
          'cache-control': 'public, max-age=' + TTL,
          'access-control-allow-origin': '*',
        } });
        waitUntil(cache.put(key, res.clone()));
        return res;
      }
      if (r.status === 404) missing = true;
    } catch (e) { /* المصدر التالي */ }
  }
  return new Response(missing ? 'Not found' : 'Unavailable', { status: missing ? 404 : 503, headers: { 'cache-control': 'no-store' } });
}
