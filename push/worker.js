/* خادم إشعار الأذان والموقع مغلق (اعتمده أيوب 2026-12-04): Cloudflare Worker مع Durable Objects، مجاني.
   - لكل «مكان» (الإحداثيات مقرّبة + الطريقة + العصر + المنطقة الزمنية) كائن واحد يحفظ اشتراكات متصفحاته،
     ويضبط منبّهًا عند الأذان القادم بالضبط (لا تشغيل كل دقيقة)، فيرسل لهم ثم يضبط التالي.
   - الرسالة بلا محتوى (لا نحتاج تشفير المحتوى): عامل الخدمة في المتصفح يحسب الصلاة ويعرض الإشعار بلغة المستخدم.
   - المحفوظ: عنوان الاشتراك ومفاتيحه والمكان فقط، ويُحذف عند الإيقاف أو إذا رفضه مزوّد الإشعارات (404/410).
   - مفاتيح VAPID تُولَّد أول مرة داخل الخادم وتبقى فيه (لا أسرار في المستودع). */
import '../prayer/core.js';
const C = globalThis.TrtelPrayerCore;

const ORIGINS = ['https://trtel.vip', 'https://www.trtel.vip', 'https://trtel.pages.dev', 'https://trtelalquran.netlify.app', 'https://trtelalquran.github.io'];
const PUSH_HOSTS = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com|[a-z0-9.-]+\.push\.apple\.com)$/;
const FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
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

function ymd(ms, tz) {
  const p = new Intl.DateTimeFormat('en-US-u-ca-gregory-nu-latn', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date(ms));
  const g = k => +p.find(x => x.type === k).value; return [g('year'), g('month'), g('day')];
}
function ramadan(ms, tz) {
  try { return new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura-nu-latn', { timeZone: tz, month: 'numeric' }).format(new Date(ms)) === '9'; } catch (e) { return false; }
}
/* أقرب أذان بعد now (اليوم أو غدًا أو بعده) */
function nextAdhan(p, now) {
  for (let d = 0; d < 3; d++) {
    const ms = now + d * 86400000, [y, m, dd] = ymd(ms, p.tz);
    const T = C.times({ lat: p.lat, lng: p.lng, method: p.method, hanafi: p.hanafi, ramadan: ramadan(ms, p.tz) }, y, m, dd);
    for (const k of FIVE) if (T[k] > now + 1000) return T[k];
  }
  return now + 3600000;
}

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
      await this.ctx.storage.put('s:' + b.sub.endpoint, { endpoint: b.sub.endpoint });
      if (!had) await this.ctx.storage.put('n', n + 1);
      if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(nextAdhan(b.place, Date.now()));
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
  async alarm() {
    const p = await this.ctx.storage.get('place');
    const test = await this.ctx.storage.get('test');
    if (test) {
      await this.ctx.storage.delete('test');
      const keys = await (await this.env.KEYS.get(this.env.KEYS.idFromName('vapid')).fetch('https://k/')).json();
      const r = await fetch(test, { method: 'POST', headers: { Authorization: await vapidHeader(keys, test), TTL: '900', Urgency: 'high', 'Content-Length': '0' } }).catch(e => ({ status: 'err ' + e }));
      console.log('test push', r.status);
      if (p) await this.ctx.storage.setAlarm(nextAdhan(p, Date.now()));
      return;
    }
    const subs = await this.ctx.storage.list({ prefix: 's:' });
    if (!p || !subs.size) { await this.ctx.storage.deleteAll(); return; }   // لا مشتركين: لا منبّه ولا بيانات
    const keys = await (await this.env.KEYS.get(this.env.KEYS.idFromName('vapid')).fetch('https://k/')).json();
    const dead = [];
    const list = [...subs.values()];
    for (let i = 0; i < list.length; i += 50) {
      await Promise.all(list.slice(i, i + 50).map(async s => {
        try {
          const r = await fetch(s.endpoint, { method: 'POST', headers: { Authorization: await vapidHeader(keys, s.endpoint), TTL: '900', Urgency: 'high', 'Content-Length': '0' } });
          if (r.status === 404 || r.status === 410) dead.push('s:' + s.endpoint);
          console.log('push', r.status);
        } catch (e) {}
      }));
    }
    if (dead.length) { await this.ctx.storage.delete(dead); await this.ctx.storage.put('n', Math.max(0, subs.size - dead.length)); }
    if (subs.size > dead.length) await this.ctx.storage.setAlarm(nextAdhan(p, Date.now()));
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
      const r = await stub.fetch('https://p/', { method: 'POST', body: JSON.stringify(url.pathname === '/sub' ? { op: 'sub', place: p, sub: { endpoint: ep } } : url.pathname === '/test' ? { op: 'test', endpoint: ep, delay: b.delay } : { op: 'unsub', endpoint: ep }) });
      return json(req, { ok: r.ok }, r.ok ? 200 : 503);
    }
    return new Response('ترتيل', { headers: cors(req) });
  }
};
