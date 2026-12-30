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

// رابط مشاركة لمقطع: /clips/<رقم المنشور> (2026-12-31). الصفحة نفسها، ومعاينتها في واتساب وغيره صورة المقطع وسورته وآياته.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export async function clipPage(url, get) {
  const ids = [...new Set(url.pathname.split('/')[2].split('-').map(Number))], id = ids[0], q = url.searchParams.get('lang') || 'ar', lang = /^[a-z]{2}$/.test(q) ? q : 'ar';
  const [page, list, verses, l] = await Promise.all(['/clips/index.html', '/clips/list.json', '/clips/verses.json', `/clips/i18n/${lang}.json`].map(get));
  if (!page || !list || !verses) return null;
  const xs = (await list.json()).filter(r => ids.includes(r.i)), x = xs[0], one = ids.length === 1;
  if (!x) return Response.redirect(url.origin + '/clips/', 302);   // حُذف المقطع من المكتبة
  const L = await (l || await get('/clips/i18n/ar.json')).json(), V = await verses.json();
  const ref = r => `${L.s[r.s - 1]} ${r.a}${r.b > r.a ? '-' + r.b : ''}`;
  const title = one ? `${ref(x)} · ${L.t.title}` : `${L.t.title} · Trtel`;
  let text = one ? '' : xs.slice(0, 8).map(ref).join(' · ');   // آيات كاملة ما اتسع الوصف، ولأكثر من مقطع أسماؤها
  if (one) for (let n = x.a; n <= x.b; n++) { const t = `${V[x.s + ':' + n]} (${n})`; if (text && text.length + t.length > 280) break; text += (text ? ' ' : '') + t; }
  const og = { type: 'website', site_name: 'Trtel', url: `https://trtel.vip/clips/${ids.join('-')}${lang === 'ar' ? '' : '?lang=' + lang}`, title, description: text, ...(one ? { image: `https://trtel.vip/clips/j/${id}.jpg`, 'image:type': 'image/jpeg', 'image:width': 400, 'image:height': 711 } : { image: 'https://trtel.vip/logo1200.jpg?v=2' }) };
  const head = '<meta name="robots" content="noindex">' + Object.entries(og).map(([k, v]) => `<meta property="og:${k}" content="${esc(v)}">`).join('') + '<meta name="twitter:card" content="summary_large_image">';
  const html = (await page.text()).replace(/<!--og-->[^]*?<!--\/og-->/, () => head).replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`);
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' } });
}
