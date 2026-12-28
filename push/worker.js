/* خادم إشعار الأذان والموقع مغلق (اعتمده 2026-12-04): Cloudflare Worker مع Durable Objects، مجاني.
   - لكل «مكان» (الإحداثيات مقرّبة + الطريقة + العصر + المنطقة الزمنية) كائن واحد يحفظ اشتراكات متصفحاته،
     ويضبط منبّهًا عند الأذان القادم بالضبط (لا تشغيل كل دقيقة)، فيرسل لهم ثم يضبط التالي.
   - الرسالة بلا محتوى (لا نحتاج تشفير المحتوى): عامل الخدمة في المتصفح يحسب الصلاة ويعرض الإشعار بلغة المستخدم.
   - المحفوظ: عنوان الاشتراك ومفاتيحه والمكان فقط، ويُحذف عند الإيقاف أو إذا رفضه مزوّد الإشعارات (404/410).
   - مفاتيح VAPID تُولَّد أول مرة داخل الخادم وتبقى فيه (لا أسرار في المستودع).
   - (2026-12-20) أنواع إشعارات التطبيق نفسها للموقع: لكل اشتراك أنواعه k (p الأذان، a الأذكار، g فضائل القرآن، e المناسبات، k الختمة، d التذكير اليومي بالختمة والحفظ ومعه dt دقائق اليوم (حتى 10 أوقات) وdz منطقة الجهاز)
     وتعديل التاريخ الهجري hj، والمواعيد من prayer/events.js الذي يقرؤه عامل الخدمة أيضًا فيعرض ما حان. الاشتراك القديم بلا k = الأذان. */
import '../prayer/core.js';
import '../prayer/events.js';
const C = globalThis.TrtelPrayerCore, E = globalThis.TrtelEvents;
const MOON = 'https://trtel.vip/app/moon.json';

const ORIGINS = ['https://trtel.vip', 'https://www.trtel.vip', 'https://trtel.pages.dev', 'https://trtelalquran.netlify.app', 'https://trtelalquran.github.io'];
const PUSH_HOSTS = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com|[a-z0-9.-]+\.push\.apple\.com)$/;
const MAX_SUBS = 50000;

const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const cors = req => {
  const o = req.headers.get('Origin') || '';
  const ok = ORIGINS.includes(o) || /^https:\/\/[a-z0-9-]+\.trtel\.pages\.dev$/.test(o) || /^http:\/\/localhost(:\d+)?$/.test(o);
  return { 'Access-Control-Allow-Origin': ok ? o : ORIGINS[0], 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
};
const json = (req, obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...cors(req) } });

/* المكان: نفس ما يحسب به المتصفح الأوقات */
function place(b) {
  const lat = +b.lat, lng = +b.lng, tz = String(b.tz || '');
  if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  if (!C.METHODS[b.method]) return null;
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); } catch (e) { return null; }
  return { lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100, tz, method: b.method, hanafi: !!b.hanafi };
}
const placeId = p => [p.lat.toFixed(2), p.lng.toFixed(2), p.method, p.hanafi ? 1 : 0, p.tz].join('|');

const kindsOf = s => (s && typeof s.k === 'string' ? s.k : 'p');
const hjOf = s => (s && s.hj) || 0;
/* هل هذا الموعد لهذا الاشتراك؟ */
const forSub = (s, e) => kindsOf(s).includes(e.k) && (e.k !== 'e' || e.hj === hjOf(s)) && (e.k !== 'd' || (s.dt.includes(e.dt) && e.dz === s.dz));
const okTz = z => { try { new Intl.DateTimeFormat('en', { timeZone: z }); return typeof z === 'string' && !!z; } catch (e) { return false; } };
/* المواعيد القادمة لمشتركي هذا المكان: اتحاد أنواعهم، والمناسبات لكل تعديل هجري عندهم */
function events(p, subs, now, moon) {
  const kinds = [...new Set(subs.map(kindsOf).join(''))].join('');
  const hjs = [...new Set(subs.filter(s => kindsOf(s).includes('e')).map(hjOf))];
  const ds = [...new Map(subs.filter(s => kindsOf(s).includes('d')).flatMap(s => s.dt.map(t => [t + '|' + s.dz, [t, s.dz]]))).values()];
  const out = [];
  if (ds.length) out.push(...E.list({ place: p, now, kinds: 'd', ds }));
  (hjs.length ? hjs : [0]).forEach(hj => out.push(...E.list({ place: p, now, kinds, hj, moon })));
  return out;
}
const nextAt = (list, now) => list.reduce((m, e) => (e.at > now + 30000 && e.at < m ? e.at : m), now + 6 * 3600000);

/* توقيع VAPID (ES256) */
async function vapidHeader(keys, endpoint) {
  const aud = new URL(endpoint).origin;
  const enc = s => b64u(new TextEncoder().encode(JSON.stringify(s)));
  const unsigned = enc({ typ: 'JWT', alg: 'ES256' }) + '.' + enc({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'mailto:info@trtel.vip' });
  const key = await crypto.subtle.importKey('jwk', keys.priv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(unsigned));
  return 'vapid t=' + unsigned + '.' + b64u(sig) + ', k=' + keys.pub;
}

/* المفاتيح: كائن واحد ثابت الاسم يولّدها أول مرة ويحفظها */
export class Keys {
  constructor(ctx) { this.ctx = ctx; }
  async fetch() {
    let k = await this.ctx.storage.get('vapid');
    if (!k) {
      const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
      k = { priv: await crypto.subtle.exportKey('jwk', pair.privateKey), pub: b64u(await crypto.subtle.exportKey('raw', pair.publicKey)) };
      await this.ctx.storage.put('vapid', k);
    }
    return Response.json(k);
  }
}

export class Place {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; }
  async fetch(req) {
    const b = await req.json();
    if (b.op === 'sub') {
      await this.ctx.storage.put('place', b.place);
      const n = (await this.ctx.storage.get('n')) || 0;
      const had = await this.ctx.storage.get('s:' + b.sub.endpoint);
      if (!had && n >= MAX_SUBS) return new Response('full', { status: 507 });
      await this.ctx.storage.put('s:' + b.sub.endpoint, { endpoint: b.sub.endpoint, k: b.k, hj: b.hj, dt: b.dt, dz: b.dz });
      if (!had) await this.ctx.storage.put('n', n + 1);
      // المنبّه لأقرب موعد بعد إضافة أنواع هذا الاشتراك (ولا يؤخّر منبّهًا أقرب)
      const now = Date.now(), at = nextAt(events(b.place, [{ k: b.k, hj: b.hj, dt: b.dt, dz: b.dz }], now, await this.moon()), now), cur = await this.ctx.storage.getAlarm();
      if (!cur || at < cur) await this.ctx.storage.setAlarm(at);
    } else if (b.op === 'test') {
      /* تجربة: إرسال فوري لاشتراك موجود فقط، بعد ثوانٍ يحددها (حتى 120) ليغلق المستخدم المتصفح */
      const s = await this.ctx.storage.get('s:' + b.endpoint);
      if (!s) return new Response('none', { status: 404 });
      await this.ctx.storage.put('test', s.endpoint);
      await this.ctx.storage.setAlarm(Date.now() + Math.min(120, Math.max(0, +b.delay || 0)) * 1000);
    } else if (b.op === 'unsub') {
      if (await this.ctx.storage.delete('s:' + b.endpoint)) await this.ctx.storage.put('n', Math.max(0, ((await this.ctx.storage.get('n')) || 1) - 1));
    }
    return new Response('ok');
  }
  /* ملف الرؤية (app/moon.json في الموقع): يُقرأ كل ساعة على الأكثر، ويبقى آخر ما قُرئ إن تعذّر */
  async moon() {
    const c = await this.ctx.storage.get('moon');
    if (c && Date.now() - c.at < 3600000) return c.m;
    try { const r = await fetch(MOON, { cf: { cacheTtl: 600 } }); if (r.ok) { const m = (await r.json()).m || {}; await this.ctx.storage.put('moon', { at: Date.now(), m }); return m; } } catch (e) {}
    return c ? c.m : {};
  }
  async alarm() {
    const p = await this.ctx.storage.get('place');
    const test = await this.ctx.storage.get('test');
    if (test) {
      await this.ctx.storage.delete('test');
      const keys = await (await this.env.KEYS.get(this.env.KEYS.idFromName('vapid')).fetch('https://k/')).json();
      const r = await fetch(test, { method: 'POST', headers: { Authorization: await vapidHeader(keys, test), TTL: '900', Urgency: 'high', 'Content-Length': '0' } }).catch(e => ({ status: 'err ' + e }));
      console.log('test push', r.status);
      if (p) { const now = Date.now(); await this.ctx.storage.setAlarm(nextAt(events(p, [...(await this.ctx.storage.list({ prefix: 's:' })).values()], now, await this.moon()), now)); }
      return;
    }
    const subs = await this.ctx.storage.list({ prefix: 's:' });
    if (!p || !subs.size) { await this.ctx.storage.deleteAll(); return; }   // لا مشتركين: لا منبّه ولا بيانات
    const all = [...subs.values()], now = Date.now(), moon = await this.moon(), evs = events(p, all, now, moon);
    // ما حان الآن ولم يُرسل: من آخر إرسال (وحتى 20 دقيقة للخلف إن تأخر المنبّه) إلى 30 ثانية قادمة
    const last = Math.max((await this.ctx.storage.get('last')) || 0, now - 20 * 60000);
    const due = evs.filter(e => e.at > last && e.at <= now + 30000);
    const list = all.filter(s => due.some(e => forSub(s, e)));
    if (due.length) await this.ctx.storage.put('last', Math.max(...due.map(e => e.at)));
    const keys = list.length ? await (await this.env.KEYS.get(this.env.KEYS.idFromName('vapid')).fetch('https://k/')).json() : null;
    const dead = [];
    for (let i = 0; i < list.length; i += 50) {
      await Promise.all(list.slice(i, i + 50).map(async s => {
        try {
          const ttl = due.some(e => e.k === 'd' && forSub(s, e)) ? '10800' : '900';   // التذكير اليومي ينفع بعد ساعات، والأذان لا
          const only = due.every(e => e.k === 'd' || !forSub(s, e)) ? { Topic: 'wird' } : {};   // الجهاز المقفل ساعات يستلم آخر تذكير وحده لا كلها
          const r = await fetch(s.endpoint, { method: 'POST', headers: { Authorization: await vapidHeader(keys, s.endpoint), TTL: ttl, Urgency: 'high', ...only, 'Content-Length': '0' } });
          if (r.status === 404 || r.status === 410) dead.push('s:' + s.endpoint);
          console.log('push', r.status);
        } catch (e) {}
      }));
    }
    if (dead.length) { await this.ctx.storage.delete(dead); await this.ctx.storage.put('n', Math.max(0, subs.size - dead.length)); }
    if (subs.size > dead.length) await this.ctx.storage.setAlarm(nextAt(dead.length ? events(p, all.filter(s => !dead.includes('s:' + s.endpoint)), now, moon) : evs, now));
    else await this.ctx.storage.deleteAll();
  }
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
    const url = new URL(req.url);
    if (url.pathname === '/key' && req.method === 'GET') {
      const k = await (await env.KEYS.get(env.KEYS.idFromName('vapid')).fetch('https://k/')).json();
      return json(req, { key: k.pub });
    }
    if ((url.pathname === '/sub' || url.pathname === '/unsub' || url.pathname === '/test') && req.method === 'POST') {
      let b; try { b = await req.json(); } catch (e) { return json(req, { ok: false }, 400); }
      const p = place(b || {}), ep = b && (b.sub ? b.sub.endpoint : b.endpoint);
      let host = ''; try { const u = new URL(ep); host = u.protocol === 'https:' ? u.hostname : ''; } catch (e) {}
      if (!p || !PUSH_HOSTS.test(host)) return json(req, { ok: false }, 400);
      const stub = env.PLACE.get(env.PLACE.idFromName(placeId(p)));
      const dt = [...new Set([].concat(b.dt).map(t => Math.round(+t / 15) * 15).filter(t => t >= 0 && t < 1440))].slice(0, 10), dz = b.dz, day = dt.length > 0 && okTz(dz);
      const k = typeof b.k === 'string' ? [...new Set(b.k.replace(day ? /[^pgeakd]/g : /[^pgeak]/g, ''))].join('') : 'p', hj = Math.max(-2, Math.min(2, Math.round(+b.hj || 0)));
      const r = await stub.fetch('https://p/', { method: 'POST', body: JSON.stringify(url.pathname === '/sub' ? { op: 'sub', place: p, sub: { endpoint: ep }, k, hj, ...(k.includes('d') ? { dt, dz } : {}) } : url.pathname === '/test' ? { op: 'test', endpoint: ep, delay: b.delay } : { op: 'unsub', endpoint: ep }) });
      return json(req, { ok: r.ok }, r.ok ? 200 : 503);
    }
    return new Response('ترتيل', { headers: cors(req) });
  },
  // مراقب الأعطال كل 15 دقيقة (2026-12-27): جدولة GitHub تتأخر ساعات، فيُطلب تشغيل uptime.yml من هنا في موعده.
  // GH_DISPATCH مفتاح GitHub محصور بتشغيل Actions في مستودع الموقع (يضعه push-worker.yml)؛ بدونه لا يُطلب شيء وتبقى جدولة GitHub.
  async scheduled(ev, env) {
    if (!env.GH_DISPATCH) return;
    const r = await fetch('https://api.github.com/repos/trtelalquran/trtelalquran.github.io/actions/workflows/uptime.yml/dispatches', { method: 'POST',
      headers: { Authorization: 'Bearer ' + env.GH_DISPATCH, Accept: 'application/vnd.github+json', 'User-Agent': 'trtel-push', 'Content-Type': 'application/json' }, body: '{"ref":"main"}' });
    if (r.status !== 204 && r.status !== 200) throw new Error('uptime dispatch HTTP ' + r.status);
  }
};
