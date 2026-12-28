/* بوت ترتيل في تليجرام (اعتمده المالك 2026-12-28): Cloudflare Worker مع Durable Objects، مجاني.
   - يرسل التلاوة بنسخ رسالتها من القناة الصوتية (copyMessage)، فلا رفع ولا مرور بالسيرفر. وإن تعذّر أعطى رابطي استماع.
   - Channel: كائن واحد يعرف رقم كل رسالة في القناة وملفها. يُملأ مرة بأمر /index من مالك القناة، ثم وحده من منشورات القناة وتعديلاتها.
   - Wird: كائن لكل محادثة فعّلت الورد اليومي، فيه رقمها والقارئ والوقت والموضع فقط، ويُحذف كله عند الإيقاف أو حظر البوت.
   - Daily: سورتان كل يوم في القناة العامة (6:00 صباحًا و9:00 مساءً بتوقيت الرياض)، كل واحدة تمسح التي قبلها. لا يعمل إلا بعد أن يشغّله مالك القناة بأمر /daily.
   - لا تُحفظ رسالة ولا بحث ولا اسم. العدّاد مجموع التلاوات المرسلة في اليوم فقط. */
import { DurableObject } from 'cloudflare:workers';
import * as S from './search.js';

const CHANNEL = '@trtelalquran_r';
const PUBLIC = '@trtelalquran';
const GUIDE = 'https://trtel.vip/bot/';
const PAGE = 8;
const FILES = ['https://files.trtel.vip/a/', 'https://archive.org/download/'];

async function tg(env, method, body) {
  try {
    const r = await fetch(`${env.TG_API || 'https://api.telegram.org'}/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return await r.json();
  } catch (e) { return { ok: false, error_code: 0, description: 'network' }; }
}
async function hookSecret(token) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('webhook:' + token));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}
const channel = env => env.CHANNEL.get(env.CHANNEL.idFromName('main'));
const daily = env => env.DAILY.get(env.DAILY.idFromName('main'));
const wird = (env, chat) => env.WIRD.get(env.WIRD.idFromName(String(chat)));

/* ---------- الأزرار ---------- */
const cb = (text, data) => ({ text, callback_data: data });
const kb = rows => ({ inline_keyboard: rows.filter(r => r.length) });
const chunk = (a, n) => a.reduce((o, x, i) => (i % n ? o[o.length - 1].push(x) : o.push([x]), o), []);
const siteUrl = l => 'https://trtel.vip/' + (l === 'ar' ? '' : l + '/');
const homeRow = l => [cb(S.t(l, 'home'), 'h')];
function pager(prefix, page, total) {
  const n = Math.ceil(total / PAGE);
  if (n < 2) return [];
  const out = [];
  if (page > 0) out.push(cb(`« ${page}`, `${prefix}:${page - 1}`));
  out.push(cb(`${page + 1} / ${n}`, 'x'));
  if (page < n - 1) out.push(cb(`${page + 2} »`, `${prefix}:${page + 1}`));
  return out;
}
const pageOf = (a, p) => a.slice(p * PAGE, p * PAGE + PAGE);
const clampPage = (p, n) => Math.max(0, Math.min(p | 0, Math.max(0, Math.ceil(n / PAGE) - 1)));

const homeKb = l => kb([
  [cb(S.t(l, 'surahs'), 'q:0'), cb(S.t(l, 'reciters'), 'r:0')],
  [cb(S.t(l, 'tarawih'), 'y'), cb(S.t(l, 'random'), 'z')],
  [cb(S.t(l, 'wird'), 'w')],
  [{ text: S.t(l, 'radio'), url: 'https://radio.trtel.vip' }, { text: S.t(l, 'site'), url: siteUrl(l) }],
  l === 'ar' ? [{ text: 'طريقة الاستخدام', url: GUIDE }] : []]); // الصفحة عربية فقط الآن

const surahList = (l, page) => {
  const per = 24, n = Math.ceil(114 / per); page = Math.max(0, Math.min(page | 0, n - 1));
  const all = Array.from({ length: 114 }, (_, i) => i + 1).slice(page * per, page * per + per);
  const nav = [];
  if (page > 0) nav.push(cb(`« ${page}`, `q:${page - 1}`));
  nav.push(cb(`${page + 1} / ${n}`, 'x'));
  if (page < n - 1) nav.push(cb(`${page + 2} »`, `q:${page + 1}`));
  return { text: S.t(l, 'pick_surah'), reply_markup: kb([...chunk(all.map(s => cb(`${s}. ${S.surah(l, s)}`, `s:${s}:0:0:0`)), 3), nav, homeRow(l)]) };
};
const reciterList = (l, page, list = S.RECITERS, pre = 'r') => {
  page = clampPage(page, list.length);
  return { text: S.t(l, 'pick_reciter'), reply_markup: kb([...pageOf(list, page).map(g => [cb(S.groupName(l, g), `g:${S.GROUPS[g].id}:0`)]), pre ? pager(pre, page, list.length) : [], homeRow(l)]) };
};
const yearList = l => ({ text: S.t(l, 'pick_year'), reply_markup: kb([...chunk(S.YEARS.map(([y, g]) => cb(String(y), `g:${S.GROUPS[g].id}:0`)), 5), homeRow(l)]) });
const groupList = (l, gi, page) => {
  const a = S.G_ITEMS[gi]; page = clampPage(page, a.length);
  return { text: `${S.groupName(l, gi)}\n${S.t(l, 'pick')}`, reply_markup: kb([...pageOf(a, page).map(i => [cb(S.itemName(l, i), 'i:' + i.id)]), pager(`g:${S.GROUPS[gi].id}`, page, a.length), homeRow(l)]) };
};
/* نتائج سورة: القارئ على الزر، ومعه المدى إن لم تكن السورة كاملة وحدها */
const surahResults = (l, s, ayah, page, year = 0) => itemList(l, S.forSurah(s, ayah, null, year), `${S.surah(l, s)}${ayah ? ' ' + ayah : ''}`, `s:${s}:${ayah}:${year}`, page, s);
function itemList(l, items, title, prefix, page, s = 0) {
  page = clampPage(page, items.length);
  const label = i => { const n = S.itemName(l, i), w = S.whoName(l, i); return s && n === S.surah(l, s) ? w : `${w}: ${n}`; };
  return { text: S.t(l, 'who', { s: title }), reply_markup: kb([...pageOf(items, page).map(i => [cb(label(i), 'i:' + i.id)]), prefix ? pager(prefix, page, items.length) : [], homeRow(l)]) };
}
const itemKb = (l, i) => kb([
  [cb(S.t(l, 'other'), `s:${i.r[0][0]}:0:0:0`), cb(S.t(l, 'next'), 'n:' + i.id)],
  [{ text: S.t(l, 'share'), switch_inline_query: '#' + i.id }, { text: S.t(l, 'site'), url: siteUrl(l) }]]);

/* ---------- الإرسال ---------- */
async function sendItem(env, chat, l, i, markup = itemKb(l, i)) {
  const at = (await channel(env).locate([i.id], true))[i.id];
  if (at) {
    let r = await tg(env, 'copyMessage', { chat_id: chat, from_chat_id: CHANNEL, message_id: at.msg, reply_markup: markup });
    if (r.ok || r.error_code === 403) return r;
    r = await tg(env, 'sendAudio', { chat_id: chat, audio: at.fid, reply_markup: markup });
    if (r.ok) return r;
  }
  const path = i.p.split('/').map(encodeURIComponent).join('/');
  const row = FILES.map((b, n) => ({ text: `${S.t(l, 'listen')} ${n + 1}`, url: b + path }));
  return tg(env, 'sendMessage', { chat_id: chat, text: `${S.itemName(l, i)}\n${S.whoName(l, i)}\n\n${S.t(l, 'link')}`, reply_markup: { inline_keyboard: [row, ...markup.inline_keyboard] } });
}

/* ---------- الورد اليومي ---------- */
const OFFSETS = [-660, -600, -540, -480, -420, -360, -300, -240, -210, -180, -120, -60, 0, 60, 120, 180, 210, 240, 270, 300, 330, 345, 360, 390, 420, 480, 540, 570, 600, 660, 720, 780];
const hhmm = m => { m = ((m % 1440) + 1440) % 1440; return String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const wirdReciters = l => ({ text: S.t(l, 'pick_reciter'), reply_markup: kb([...S.FULL.map(g => [cb(S.groupName(l, g), 'wg:' + S.GROUPS[g].id)]), homeRow(l)]) });
const wirdNow = (l, gid) => { const now = Math.floor(Date.now() / 60000); return { text: S.t(l, 'w_now'), reply_markup: kb([...chunk(OFFSETS.map(o => cb(hhmm(now + o), `wo:${gid}:${o}`)), 4), homeRow(l)]) }; };
const wirdHour = (l, gid, o) => ({ text: S.t(l, 'w_hour'), reply_markup: kb([...chunk(Array.from({ length: 24 }, (_, h) => cb(hhmm(h * 60), `wh:${gid}:${o}:${h}`)), 4), homeRow(l)]) });
const wirdItem = w => S.G_ITEMS[S.G_IDX.get(w.g)][w.pos];
const wirdStatus = (l, w) => ({ text: S.t(l, 'w_on', { r: S.groupName(l, S.G_IDX.get(w.g)), h: hhmm(w.hour * 60), s: S.itemName(l, wirdItem(w)) }),
  reply_markup: kb([[cb(S.t(l, 'w_send'), 'ws')], [cb(S.t(l, 'w_change'), 'wr')], [cb(S.t(l, 'w_stop'), 'wx')], homeRow(l)]) });
async function wirdView(env, chat, l) {
  const w = await wird(env, chat).get();
  return w ? wirdStatus(l, w) : { text: S.t(l, 'w_intro'), reply_markup: kb([[cb(S.t(l, 'pick_reciter').replace(/[:：]$/, ''), 'wr')], homeRow(l)]) };
}
const sendWird = (env, w) => sendItem(env, w.chat, w.l, wirdItem(w), kb([[cb(S.t(w.l, 'w_done'), 'wd:' + w.pos)], [cb(S.t(w.l, 'wird'), 'w')]]));

/* أقرب موعد قادم للساعة hour في توقيت يسبق العالمي بـoff دقيقة */
function nextAt(off, hour) {
  const day = 86400000, local = Date.now() + off * 60000;
  let at = Math.floor(local / day) * day + hour * 3600000;
  if (at <= local + 30000) at += day;
  return at - off * 60000;
}

export class Wird extends DurableObject {
  async get() { const w = await this.ctx.storage.get('w'); return w && S.G_IDX.has(w.g) ? w : null; }
  next(w) {
    if (this.env.TEST_FAST) return Date.now() + 1500; // test.mjs فقط
    return nextAt(w.off, w.hour);
  }
  async set(v) {
    const old = await this.get();
    const w = { ...v, pos: old && old.g === v.g ? old.pos : 0 };
    await this.ctx.storage.put('w', w);
    await this.ctx.storage.setAlarm(this.next(w));
    return w;
  }
  async done(pos) { // الموضع في الزر يمنع التقدم مرتين بضغطتين
    const w = await this.get();
    if (!w) return null;
    let khatm = false;
    if (w.pos === pos) { w.pos++; if (w.pos > 113) { w.pos = 0; khatm = true; } await this.ctx.storage.put('w', w); }
    return { ...w, khatm };
  }
  async stop() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
  async alarm() {
    const w = await this.get();
    if (!w) return this.stop();
    await this.ctx.storage.setAlarm(this.next(w));
    const r = await sendWird(this.env, w);
    if (!r.ok && r.error_code === 403) await this.stop();
  }
}

/* ---------- سورتان كل يوم في القناة العامة (طلب المالك 2026-12-29) ---------- */
const HOURS = [6, 21]; // بتوقيت الرياض
const mmss = d => { const p = n => String(n).padStart(2, '0'), h = d / 3600 | 0; return (h ? h + ':' : '') + p((d % 3600) / 60 | 0) + ':' + p(d % 60); };
const dailyStatus = d => (d ? {
  text: `النشر اليومي: يعمل.\nالموعدان: 6:00 صباحًا و9:00 مساءً بتوقيت الرياض.\nالقادمة: سورة ${S.surah('ar', d.n)}.\nكل سورة جديدة تمسح التي قبلها.`,
  reply_markup: kb([[cb('انشرها الآن', 'dn')], [cb('إيقاف النشر', 'dx')]]) } : {
  text: 'النشر اليومي في القناة العامة متوقف.\nعند تشغيله تُنشر سورتان كل يوم، 6:00 صباحًا و9:00 مساءً بتوقيت الرياض، وكل سورة تمسح التي قبلها.', reply_markup: kb([[cb('تشغيل النشر', 'ds')]]) });
/* '' إن كان الطلب من مالك القناة والبوت يقدر ينشر فيها، وإلا السبب. null لغير المالك */
async function dailyCheck(env, user) {
  const own = await tg(env, 'getChatMember', { chat_id: CHANNEL, user_id: user });
  if (!own.ok || own.result.status !== 'creator') return null;
  const bot = await tg(env, 'getChatMember', { chat_id: PUBLIC, user_id: +env.TELEGRAM_BOT_TOKEN.split(':')[0] });
  return bot.ok && bot.result.can_post_messages ? '' : `أضف البوت مشرفًا في ${PUBLIC} بصلاحية «نشر الرسائل» فقط، ثم أرسل /daily مرة أخرى.`;
}

export class Daily extends DurableObject {
  async get() { return (await this.ctx.storage.get('d')) || null; }
  next() { return this.env.TEST_FAST ? Date.now() + 1500 : Math.min(...HOURS.map(h => nextAt(180, h))); }
  async start(chat) {
    const d = { n: 1, msg: 0, recent: [], ...(await this.ctx.storage.get('off')), ...(await this.get()), chat };
    await this.ctx.storage.put('d', d);
    await this.ctx.storage.setAlarm(this.next());
    return d;
  }
  async stop() { // يبقى الموضع لو أُعيد التشغيل
    const d = await this.get();
    await this.ctx.storage.deleteAlarm();
    if (d) { await this.ctx.storage.put('off', d); await this.ctx.storage.delete('d'); }
  }
  /* السورة كاملة وحدها من غير التراويح، ولها ملف في القناة، ولا يتكرر قارئ في خمس سور متتالية */
  async pick(d) {
    const all = S.forSurah(d.n).filter(i => i.r.length === 1 && !i.sel && !i.note && i.r[0][1] === 1 && i.r[0][2] === S.AYAT[d.n - 1] && !S.GROUPS[i.g].y);
    const at = await channel(this.env).locate(all.map(i => i.id), false), have = all.filter(i => at[i.id]);
    const fresh = have.filter(i => !d.recent.includes(S.whoName('ar', i))), from = fresh.length ? fresh : have;
    const i = from[Math.floor(Math.random() * from.length)];
    return i && { i, msg: at[i.id].msg };
  }
  async publish() {
    const d = await this.get();
    if (!d) return { ok: false };
    const p = await this.pick(d);
    if (!p) return { ok: false, description: 'لا ملف لهذه السورة' };
    const name = await botName(this.env), who = S.whoName('ar', p.i);
    const r = await tg(this.env, 'copyMessage', { chat_id: PUBLIC, from_chat_id: CHANNEL, message_id: p.msg,
      caption: `سورة ${S.surah('ar', d.n)}\n\nالقارئ: ${who.replace(/ - المصحف$/, '')}\nعدد الآيات: ${S.AYAT[d.n - 1]}\nالمدة: ${mmss(p.i.d)}`,
      reply_markup: kb([[{ text: 'استمع لقارئ آخر', url: `https://t.me/${name}?start=s_${d.n}` }], [{ text: 'طريقة استخدام البوت', url: GUIDE }]]) });
    if (!r.ok) return r;
    // يُحفظ الجديد قبل مسح القديم. ولا يُمسح إلا منشور نشره البوت هنا
    await this.ctx.storage.put('d', { ...d, n: d.n % 114 + 1, msg: r.result.message_id, recent: [who, ...d.recent].slice(0, 5) });
    if (d.msg) await tg(this.env, 'deleteMessage', { chat_id: PUBLIC, message_id: d.msg });
    return r;
  }
  async alarm() {
    const d = await this.get();
    if (!d) return;
    await this.ctx.storage.setAlarm(this.next());
    const r = await this.publish();
    if (!r.ok) await tg(this.env, 'sendMessage', { chat_id: d.chat, text: `لم تُنشر سورة ${S.surah('ar', d.n)} في ${PUBLIC}: ${r.description || ''}\nأعيد المحاولة في الموعد القادم، أو أرسل /daily لنشرها الآن.` });
  }
}

/* ---------- فهرس القناة ---------- */
export class Channel extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS posts (msg INTEGER PRIMARY KEY, k TEXT, d INTEGER, fid TEXT)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS posts_k ON posts (k)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS posts_d ON posts (d)');
    // العنوان والقارئ كما في القناة، لمن لم يطابق عنوانه playlist.json (أُضيفا 2026-12-28 بعد أول فهرسة)
    if (!this.sql.exec('PRAGMA table_info(posts)').toArray().some(c => c.name === 't')) {
      this.sql.exec('ALTER TABLE posts ADD COLUMN t TEXT');
      this.sql.exec('ALTER TABLE posts ADD COLUMN p TEXT');
    }
    this.sql.exec('CREATE TABLE IF NOT EXISTS stat (day TEXT PRIMARY KEY, n INTEGER)');
  }
  post(msg, a) {
    const k = S.fnv((a.title || '') + '|' + (a.performer || ''));
    this.sql.exec('INSERT OR REPLACE INTO posts (msg, k, d, fid, t, p) VALUES (?, ?, ?, ?, ?, ?)', msg, k, a.duration, a.file_id, a.title || a.file_name || '', a.performer || '');
  }
  find(i) {
    return this.sql.exec('SELECT msg, fid, d FROM posts WHERE k = ? AND abs(d - ?) <= 3 ORDER BY abs(d - ?), msg LIMIT 1', i.key, i.d, i.d).toArray()[0]
      || this.sql.exec('SELECT msg, fid, k, d, t, p FROM posts WHERE d BETWEEN ? AND ? AND t IS NOT NULL ORDER BY abs(d - ?), msg', i.d - 2, i.d + 2, i.d).toArray()
        .find(r => !S.claimed(r.k, r.d) && S.sameFile(i, r.t, r.p, Math.abs(r.d - i.d)));
  }
  locate(ids, count) {
    if (count) this.sql.exec('INSERT INTO stat VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET n = n + 1', new Date().toISOString().slice(0, 10));
    const out = {};
    for (const id of ids) { const i = S.BY_ID.get(id), r = i && this.find(i); if (r) out[id] = { msg: r.msg, fid: r.fid }; }
    return out;
  }
  report() {
    const missing = [], used = new Set(), by = new Map(); let shared = 0; // shared: ملف واحد لتلاوتين، ويجب أن يكون قليلًا
    for (const i of S.ITEMS) { const r = this.find(i); if (r) { if (used.has(r.msg)) shared++; used.add(r.msg); } else { missing.push(i); by.set(i.g, (by.get(i.g) || 0) + 1); } }
    const free = this.sql.exec('SELECT msg, k, d, t, p FROM posts').toArray().filter(r => !used.has(r.msg) && !S.claimed(r.k, r.d));
    const sample = [...by].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([g, n]) => `${S.groupName('ar', g)}: ${n}`);
    if (shared) sample.push(`تلاوات تشترك في ملف: ${shared}`);
    if (free.length) sample.push('', `ملفات في القناة بلا تلاوة: ${free.length}`, ...free.slice(0, 12).map(r => `${r.msg}: ${r.t === null ? '(لم يُقرأ عنوانه بعد، أرسل /index)' : `${r.t} | ${r.p}`} | ${r.d}`.slice(0, 200)));
    return { posts: this.sql.exec('SELECT count(*) n FROM posts').one().n, missing: missing.length, sample,
      stat: this.sql.exec('SELECT day, n FROM stat ORDER BY day DESC LIMIT 14').toArray() };
  }
  async index(chat) {
    await this.ctx.storage.put('idx', { cur: 1, miss: 0, chat });
    await this.ctx.storage.setAlarm(Date.now() + 1000);
  }
  /* يمر على رسائل القناة: يحوّل كل رسالة إلى محادثة المالك فيعرف ملفها وعنوانها، ثم يحذف المحوّل. 20 كل 22 ثانية لحد تليجرام للمحادثة الواحدة */
  async alarm() {
    const s = await this.ctx.storage.get('idx');
    if (!s) return;
    const sent = []; let wait = this.env.TEST_FAST ? 0 : 22;
    /* الإعادة لا تمر إلا على ما لم يُعرف: ما طابق أو قُرئ عنوانه يُتخطى */
    const known = new Set(this.sql.exec('SELECT msg, k, d, t FROM posts WHERE msg >= ?', s.cur).toArray().filter(r => r.t !== null || S.claimed(r.k, r.d)).map(r => r.msg));
    for (let n = 0; n < 20 && s.miss < 500; n++) {
      while (known.has(s.cur)) { s.cur++; s.miss = 0; }
      const r = await tg(this.env, 'forwardMessage', { chat_id: s.chat, from_chat_id: CHANNEL, message_id: s.cur, disable_notification: true });
      if (r.ok) { sent.push(r.result.message_id); if (r.result.audio) this.post(s.cur, r.result.audio); s.miss = 0; }
      else if (r.error_code === 400) s.miss++;
      else { wait = ((r.parameters && r.parameters.retry_after) || 60) + 5; s.fail = (s.fail || 0) + 1; break; }
      s.cur++; s.fail = 0;
    }
    if (sent.length) await tg(this.env, 'deleteMessages', { chat_id: s.chat, message_ids: sent });
    if (s.miss >= 500 || s.fail > 20) {
      await this.ctx.storage.delete('idx');
      const r = this.report();
      await tg(this.env, 'sendMessage', { chat_id: s.chat, text: `${s.fail > 20 ? 'توقفت الفهرسة لخطأ متكرر.' : 'اكتملت الفهرسة.'}\nملفات القناة: ${r.posts}\nتلاوات بلا رسالة: ${r.missing}\n${r.sample.join('\n')}` });
      return;
    }
    await this.ctx.storage.put('idx', s);
    await this.ctx.storage.setAlarm(Date.now() + wait * 1000);
  }
}

/* ---------- الطلبات ---------- */
let me = '';
async function botName(env) { if (!me) { const r = await tg(env, 'getMe', {}); me = r.ok ? r.result.username : ''; } return me; }
const home = l => ({ text: S.t(l, 'welcome', { ex: S.examples(l) }), reply_markup: homeKb(l) });
const randomItem = () => S.ITEMS[Math.floor(Math.random() * S.ITEMS.length)];

/* نتيجة البحث: {item} تلاوة واحدة، أو قائمة */
function answer(l, text) {
  const q = S.parse(l, text);
  if (!q) return null;
  if (q.surah) {
    const items = S.forSurah(q.surah, q.ayah, q.groups, q.year);
    if (!items.length) return null;
    if (items.length === 1) return { item: items[0] };
    if (!q.groups || q.year) {
      const v = surahResults(l, q.surah, q.ayah || 0, 0, q.year || 0);
      if (q.also && q.also.length) v.reply_markup.inline_keyboard.splice(-1, 0, ...q.also.slice(0, 4).map(g => [cb(S.groupName(l, g), `g:${S.GROUPS[g].id}:0`)]));
      return { view: v };
    }
    // سورة وقارئ: لا ترقيم في الأزرار لأن القارئ لا تسعه بيانات الزر، فتُعرض أول 20 تلاوة
    const v = itemList(l, items, S.surah(l, q.surah), '', 0, q.surah);
    v.reply_markup = kb([...items.slice(0, 20).map(i => [cb(`${S.whoName(l, i)}: ${S.itemName(l, i)}`, 'i:' + i.id)]), homeRow(l)]);
    return { view: v };
  }
  return { view: q.groups.length === 1 ? groupList(l, q.groups[0], 0) : reciterList(l, 0, q.groups.slice(0, PAGE), '') };
}

async function onMessage(env, m) {
  const chat = m.chat.id, l = S.langOf(m.from && m.from.language_code), priv = m.chat.type === 'private';
  const send = v => tg(env, 'sendMessage', { chat_id: chat, ...v });
  const text = (m.text || '').trim(), c = text.match(/^\/([a-z]+)(?:@(\w+))?(?:\s+(.*))?$/i);
  if (!c) {
    if (!priv || !text) return;
    const a = answer(l, text);
    if (!a) return send({ text: S.t(l, 'none'), reply_markup: homeKb(l) });
    return a.item ? sendItem(env, chat, l, a.item) : send(a.view);
  }
  if (c[2] && c[2].toLowerCase() !== (await botName(env)).toLowerCase()) return;
  const cmd = c[1].toLowerCase(), arg = c[3] || '';
  if (cmd === 'start' && arg.startsWith('i_') && S.BY_ID.has(arg.slice(2))) return sendItem(env, chat, l, S.BY_ID.get(arg.slice(2)));
  if (cmd === 'start' && /^s_\d+$/.test(arg) && +arg.slice(2) >= 1 && +arg.slice(2) <= 114) return send(surahResults(l, +arg.slice(2), 0, 0));
  if (cmd === 'daily' && priv) { // لمالك القناة وحده
    const no = await dailyCheck(env, m.from.id);
    if (no !== null) return send(no ? { text: no } : dailyStatus(await daily(env).get()));
  }
  if (cmd === 'random') return sendItem(env, chat, l, randomItem());
  if (cmd === 'privacy') return send({ text: S.t(l, 'privacy') });
  if (cmd === 'wird' || (cmd === 'start' && arg === 'wird')) return send(priv ? await wirdView(env, chat, l) : { text: S.t(l, 'w_private') });
  if ((cmd === 'index' || cmd === 'stats') && priv) { // لمالك القناة وحده
    const r = await tg(env, 'getChatMember', { chat_id: CHANNEL, user_id: m.from.id });
    if (r.ok && r.result.status === 'creator') {
      if (cmd === 'index') { await channel(env).index(chat); return send({ text: 'بدأت فهرسة القناة. تصلك رسائل محوّلة ثم تُحذف وحدها، وأخبرك عند الاكتمال.' }); }
      const s = await channel(env).report();
      return send({ text: `ملفات القناة: ${s.posts}\nتلاوات بلا رسالة: ${s.missing}\n${s.sample.join('\n')}\n\nالتلاوات المرسلة يوميًا:\n${s.stat.map(x => `${x.day}: ${x.n}`).join('\n')}` });
    }
  }
  return send(home(l));
}

async function onButton(env, q) {
  const l = S.langOf(q.from.language_code), m = q.message, [op, ...a] = (q.data || '').split(':');
  let note;
  try {
    if (!m || op === 'x') return;
    const chat = m.chat.id, priv = m.chat.type === 'private';
    /* القوائم تتبدّل في مكانها، وما تحت التلاوة يفتح رسالة جديدة */
    const show = v => (m.text ? tg(env, 'editMessageText', { chat_id: chat, message_id: m.message_id, ...v }) : tg(env, 'sendMessage', { chat_id: chat, ...v }));
    const item = S.BY_ID.get(a[0]), gi = S.G_IDX.get(a[0]);
    if (op === 'h') await show(home(l));
    else if (op === 'q') await show(surahList(l, +a[0]));
    else if (op === 'r') await show(reciterList(l, +a[0]));
    else if (op === 'y') await show(yearList(l));
    else if (op === 'g' && gi !== undefined) await show(groupList(l, gi, +a[1]));
    else if (op === 's' && +a[0] >= 1 && +a[0] <= 114) await show(surahResults(l, +a[0], +a[1], +a[3], +a[2]));
    else if (op === 'z') await sendItem(env, chat, l, randomItem());
    else if (op === 'i' && item) await sendItem(env, chat, l, item);
    else if (op === 'n' && item) await sendItem(env, chat, l, S.nextItem(item));
    else if (op === 'ds' || op === 'dn' || op === 'dx') {
      const no = priv ? await dailyCheck(env, q.from.id) : null, DY = daily(env);
      if (no === null) return;
      if (op === 'dx') await DY.stop();
      else if (no) { await show({ text: no }); return; }
      else if (op === 'ds') await DY.start(chat);
      else if (op === 'dn') { const r = await DY.publish(); note = r.ok ? 'نُشرت في القناة.' : `لم تُنشر: ${r.description || ''}`.slice(0, 190); }
      await show(dailyStatus(await DY.get()));
    }
    else if (op[0] === 'w') {
      if (!priv) { note = S.t(l, 'w_private'); return; }
      const W = wird(env, chat), full = gi !== undefined && S.GROUPS[gi].full;
      if (op === 'w') await show(await wirdView(env, chat, l));
      else if (op === 'wr') await show(wirdReciters(l));
      else if (op === 'wg' && full) await show(wirdNow(l, a[0]));
      else if (op === 'wo' && full && OFFSETS.includes(+a[1])) await show(wirdHour(l, a[0], +a[1]));
      else if (op === 'wh' && full && OFFSETS.includes(+a[1]) && +a[2] >= 0 && +a[2] < 24) await show(wirdStatus(l, await W.set({ chat, l, g: a[0], off: +a[1], hour: +a[2] })));
      else if (op === 'wx') { await W.stop(); await show({ text: S.t(l, 'w_off'), reply_markup: kb([homeRow(l)]) }); }
      else if (op === 'ws') { const w = await W.get(); if (w) await sendWird(env, w); else await show(await wirdView(env, chat, l)); }
      else if (op === 'wd') {
        const w = await W.done(+a[0]);
        if (!w) { await show(await wirdView(env, chat, l)); return; }
        await tg(env, 'editMessageReplyMarkup', { chat_id: chat, message_id: m.message_id, reply_markup: kb([[cb(S.t(l, 'wird'), 'w')]]) });
        await tg(env, 'sendMessage', { chat_id: chat, text: w.khatm ? S.t(l, 'w_khatm') : S.t(l, 'w_next', { s: S.itemName(l, wirdItem(w)) }), reply_markup: kb([[cb(S.t(l, 'w_send'), 'ws')]]) });
      }
    } else await show(home(l)); // زر قديم لتلاوة لم تعد في الفهرس
  } catch (e) { note = S.t(l, 'error'); throw e; }
  finally { await tg(env, 'answerCallbackQuery', { callback_query_id: q.id, ...(note ? { text: note, show_alert: true } : {}) }); }
}

async function onInline(env, q) {
  const l = S.langOf(q.from.language_code), text = q.query.trim();
  let items = [];
  if (text[0] === '#') items = [S.BY_ID.get(text.slice(1))].filter(Boolean);
  else {
    const p = S.parse(l, text);
    if (p && p.surah) items = S.forSurah(p.surah, p.ayah, p.groups, p.year);
    else if (p) items = p.groups.flatMap(g => S.G_ITEMS[g]);
  }
  items = items.slice(0, 30);
  const at = items.length ? await channel(env).locate(items.map(i => i.id), false) : {}, name = await botName(env);
  const results = items.map(i => {
    const url = `https://t.me/${name}?start=i_${i.id}`, reply_markup = kb([[{ text: S.t(l, 'listen'), url }]]);
    return at[i.id] ? { type: 'audio', id: i.id, audio_file_id: at[i.id].fid }
      : { type: 'article', id: i.id, title: S.itemName(l, i), description: S.whoName(l, i), input_message_content: { message_text: `${S.itemName(l, i)}\n${S.whoName(l, i)}` }, reply_markup };
  });
  await tg(env, 'answerInlineQuery', { inline_query_id: q.id, results, cache_time: 300, is_personal: true });
}

async function handle(env, u) {
  const post = u.channel_post || u.edited_channel_post;
  if (post) { if (post.audio && '@' + (post.chat.username || '').toLowerCase() === CHANNEL) await channel(env).post(post.message_id, post.audio); }
  else if (u.message) await onMessage(env, u.message);
  else if (u.callback_query) await onButton(env, u.callback_query);
  else if (u.inline_query) await onInline(env, u.inline_query);
  else if (u.my_chat_member && u.my_chat_member.chat.type === 'private' && u.my_chat_member.new_chat_member.status === 'kicked') await wird(env, u.my_chat_member.chat.id).stop();
}

export default {
  async fetch(req, env, ctx) {
    const path = new URL(req.url).pathname;
    if (path === '/') return new Response('ok');
    if (path !== '/hook' || req.method !== 'POST') return new Response('not found', { status: 404 });
    if (!env.TELEGRAM_BOT_TOKEN || req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== await hookSecret(env.TELEGRAM_BOT_TOKEN)) return new Response('forbidden', { status: 403 });
    let u; try { u = await req.json(); } catch (e) { return new Response('bad', { status: 400 }); }
    ctx.waitUntil(handle(env, u).catch(e => console.error(e && e.message)));
    return new Response('ok');
  },
};
