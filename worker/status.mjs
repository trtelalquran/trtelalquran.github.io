// حالة الخدمات لصفحة الثقة (2026-12-20): يكتبها مراقب uptime.yml ملفًا في إصدار «status» على GitHub كل 15 دقيقة،
// وتُخدم هنا من نطاقنا (لا يتصل متصفح الزائر بأي طرف آخر). تُحفظ دقيقتين، وآخر نسخة سليمة تبقى احتياطًا إن تعذّر الجلب.
const STATUS_SRC = 'https://github.com/trtelalquran/trtelalquran.github.io/releases/download/status/status.json';
export async function status(request, ctx) {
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
