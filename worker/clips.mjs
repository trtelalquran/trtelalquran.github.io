// «مكتبة المقاطع» (2026-12-28): /clips/v/<رقم المنشور>.mp4 يحوّل إلى ملف المقطع في قناة تليجرام، ومع ?dl=1 ينزّله باسمه.
// رابط الملف في تليجرام مؤقت، فيُقرأ من صفحة المنشور ويُحفظ دقائق. ولا يُخدم إلا مقطع موجود في clips/list.json.
const CH = 'trtelalquran', TTL = 300;
const fail = s => new Response(null, { status: s, headers: { 'cache-control': 'no-store' } });

async function fileUrl(id, origin, ctx) {
  const key = new Request(origin + '/clips/_u/' + id), cache = globalThis.caches?.default;
  const hit = await cache?.match(key);
  if (hit) return hit.text();
  const r = await fetch(`https://t.me/${CH}/${id}?embed=1`);
  const m = r.ok && (await r.text()).match(/<video[^>]*\ssrc="(https:\/\/[^"]+)"/);
  if (!m) return null;
  const u = m[1].replace(/&amp;/g, '&');
  if (!new URL(u).hostname.endsWith('.telesco.pe')) return null;
  if (cache) ctx.waitUntil(cache.put(key, new Response(u, { headers: { 'cache-control': 'max-age=' + TTL } })));
  return u;
}

export async function clip(request, url, data, ctx) {
  const id = +(url.pathname.match(/^\/clips\/v\/(\d+)\.mp4$/) || [])[1];
  const row = id && (await data())?.find(x => x.i === id && x.w);
  if (!row) return fail(404);
  let u;
  try { u = await fileUrl(id, url.origin, ctx); } catch (e) { /* تعذر الوصول إلى تليجرام */ }
  if (!u) return fail(502);
  if (!url.searchParams.has('dl')) return new Response(null, { status: 302, headers: { location: u, 'cache-control': 'no-store' } });
  const r = await fetch(u);
  if (!r.ok) return fail(502);
  const h = new Headers({ 'content-type': 'video/mp4', 'cache-control': 'no-store', 'x-robots-tag': 'noindex',
    'content-disposition': `attachment; filename="trtel-${row.s}-${row.a}${row.b > row.a ? '-' + row.b : ''}.mp4"` });
  const n = r.headers.get('content-length');
  if (n) h.set('content-length', n);
  return new Response(request.method === 'HEAD' ? null : r.body, { headers: h });
}
