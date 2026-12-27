/* خادم «الختمة الجماعية» (2026-12-28): Cloudflare Worker مع Durable Objects، مجاني.
   - لكل ختمة كائن واحد باسم رمزها العشوائي، يحفظ ثلاثة أشياء فقط: حالة الأجزاء الثلاثين (0 متاح، 1 محجوز، 2 مقروء)، ورقم الجولة، ووقت بدايتها.
   - لا اسم ولا حساب ولا عنوان ولا أي أثر لمن حجز. من معه الرابط يعدّل، ومن ليس معه لا يصل.
   - الحذف تلقائي بعد 90 يومًا من بداية الجولة (منبّه الكائن نفسه).
   - التعديل مشروط بالحالة السابقة: لو سبقك غيرك إلى الجزء رُدّ بـ409 مع الحالة الحالية، فلا يُحجز جزء مرتين.
   POST /new · GET /<الرمز> · POST /<الرمز> {i, from, to, r} · POST /<الرمز> {again: true, r} */
import { DurableObject } from 'cloudflare:workers';

const ORIGINS = ['https://trtel.vip', 'https://www.trtel.vip', 'https://trtel.pages.dev', 'https://trtelalquran.netlify.app', 'https://trtelalquran.github.io'];
const DAY = 86400000, KEEP = 90 * DAY, EMPTY = '0'.repeat(30);
const ABC = 'abcdefghjkmnpqrstuvwxyz23456789'; // بلا الحروف المتشابهة
const CODE = /^[a-hjkmnp-z2-9]{12}$/;

const newCode = () => {
  let s = '';
  while (s.length < 12) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 248 && s.length < 12) s += ABC[b % 31];
  return s;
};

export class Khatma extends DurableObject {
  view(k) { return { p: k.p, r: k.r, left: Math.max(0, Math.ceil((k.t + KEEP - Date.now()) / DAY)) }; }
  async save(k) { await this.ctx.storage.put('k', k); return this.view(k); }
  async create() {
    if (await this.ctx.storage.get('k')) return null;
    const t = Date.now();
    await this.ctx.storage.setAlarm(t + KEEP);
    return this.save({ p: EMPTY, r: 1, t });
  }
  async read() { const k = await this.ctx.storage.get('k'); return k ? this.view(k) : null; }
  async set({ i, from, to, r }) {
    const k = await this.ctx.storage.get('k');
    if (!k) return null;
    if (k.r !== r || k.p[i] !== String(from)) return { clash: true, ...this.view(k) };
    k.p = k.p.slice(0, i) + to + k.p.slice(i + 1);
    return this.save(k);
  }
  /* جولة جديدة بعد اكتمال الثلاثين، ويبدأ معها حساب التسعين يومًا */
  async again(r) {
    const k = await this.ctx.storage.get('k');
    if (!k) return null;
    if (k.r !== r || /[01]/.test(k.p)) return { clash: true, ...this.view(k) };
    const t = Date.now();
    await this.ctx.storage.setAlarm(t + KEEP);
    return this.save({ p: EMPTY, r: k.r + 1, t });
  }
  async alarm() { await this.ctx.storage.deleteAll(); }
}

const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '', ok = ORIGINS.includes(origin) || (env.DEV && /^http:\/\/localhost:\d+$/.test(origin));
    const head = { 'content-type': 'application/json', 'cache-control': 'no-store', vary: 'Origin', ...(ok ? { 'access-control-allow-origin': origin } : {}) };
    const say = (x, status = 200) => new Response(JSON.stringify(x), { status, headers: head });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...head, 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type' } });
    if (req.method !== 'GET' && req.method !== 'POST') return say({ error: 'method' }, 405);
    if (req.method === 'POST' && !ok) return say({ error: 'origin' }, 403);
    const path = new URL(req.url).pathname.slice(1);

    if (path === '' && req.method === 'GET') return say({ ok: true }); // للمراقبة وفحص الروابط
    if (path === 'new') {
      if (req.method !== 'POST') return say({ error: 'method' }, 405);
      // حد لإنشاء الختمات من الاتصال الواحد. العنوان للعدّ اللحظي في Cloudflare فقط ولا يُحفظ
      if (env.LIMIT && !(await env.LIMIT.limit({ key: req.headers.get('cf-connecting-ip') || '-' })).success) return say({ error: 'limit' }, 429);
      for (let n = 0; n < 3; n++) {
        const code = newCode(), k = await env.KHATMA.getByName(code).create();
        if (k) return say({ code, ...k });
      }
      return say({ error: 'retry' }, 503);
    }
    if (!CODE.test(path)) return say({ error: 'none' }, 404);
    const it = env.KHATMA.getByName(path);
    if (req.method === 'GET') { const k = await it.read(); return k ? say(k) : say({ error: 'none' }, 404); }

    let b;
    try { const t = await req.text(); b = t.length < 200 ? JSON.parse(t) : null; } catch (e) { b = null; }
    if (!b || !int(b.r, 1, 1e6)) return say({ error: 'bad' }, 400);
    let k;
    if (b.again === true) k = await it.again(b.r);
    else if (int(b.i, 0, 29) && int(b.from, 0, 2) && int(b.to, 0, 2) && b.from !== b.to) k = await it.set({ i: b.i, from: b.from, to: b.to, r: b.r });
    else return say({ error: 'bad' }, 400);
    return k ? say(k, k.clash ? 409 : 200) : say({ error: 'none' }, 404);
  },
};
