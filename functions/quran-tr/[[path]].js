// Cloudflare Pages Function: ترجمات المعاني /quran-tr/* (مستودع quran-tr مستقل، فليس ضمن ملفات هذا الموقع).
// منذ صار trtel.vip يُخدم من Cloudflare Pages (2026-12-10) تُجلب من GitHub Pages (trtelalquran.github.io/quran-tr)
// ثم raw.githubusercontent.com، وتُحفظ في ذاكرة Cloudflare يومًا، فتبقى تعمل وقت تعطل GitHub لما سبق طلبه.
// GitHub Pages يتجاهل هذا المجلد (_config.yml exclude).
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
  const sources = [
    'https://trtelalquran.github.io/quran-tr/' + p,
    'https://raw.githubusercontent.com/trtelalquran/quran-tr/main/' + p,
  ];
  let missing = false;
  for (const u of sources) {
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
