/* بوت ترتيل في تليجرام (اعتمده المالك 2026-12-28): Cloudflare Worker مع Durable Objects، مجاني.
   - يرسل التلاوة بنسخ رسالتها من القناة الصوتية (copyMessage)، فلا رفع ولا مرور بالسيرفر. وإن تعذّر أعطى رابطي استماع.
   - Channel: كائن واحد يعرف رقم كل رسالة في القناة وملفها. يُملأ مرة بأمر /index من مالك القناة، ثم وحده من منشورات القناة وتعديلاتها.
   - Wird: كائن لكل محادثة فعّلت الورد اليومي، فيه رقمها والقارئ والوقت والموضع فقط، ويُحذف كله عند الإيقاف أو حظر البوت.
   - من لغة تطبيقه ليست عندنا (أو غير معروفة) تُعرض عليه اللغات: العربية ثم الإنجليزية ثم الأقرب لبلد لغته، ويُحفظ اختياره في كائن Wird نفسه حتى يحظر البوت.
   - Daily: كائن لكل قناة أضاف صاحبها البوت وضبط ساعات النشر بأمر /channel: ينشر سورة كاملة في كل موعد، ثم يبقيها أو يحذفها حسب اختياره.
     فيه معرّف القناة واسمها ومحادثة صاحبها والإعدادات فقط، ويُحذف كله عند الإيقاف أو إزالة البوت من القناة.
   - لا تُحفظ رسالة ولا بحث ولا اسم. العدّاد مجموع التلاوات المرسلة في اليوم فقط. */
import { DurableObject } from 'cloudflare:workers';
import * as S from './search.js';

const CHANNEL = '@trtelalquran_r';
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
const wird = (env, chat) => env.WIRD.get(env.WIRD.idFromName(String(chat)));

/* ---------- الأزرار ---------- */
const cb = (text, data) => ({ text, callback_data: data });
const kb = rows => ({ inline_keyboard: rows.filter(r => r.length) });
const chunk = (a, n) => a.reduce((o, x, i) => (i % n ? o[o.length - 1].push(x) : o.push([x]), o), []);
const siteUrl = l => 'https://trtel.vip/' + (l === 'ar' ? '' : l + '/');
const guideUrl = l => GUIDE + (l === 'ar' ? '' : '?lang=' + l);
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
  [cb(S.t(l, 'wird'), 'w'), cb(S.t(l, 'ch_btn'), 'c')],
  [{ text: S.t(l, 'radio'), url: 'https://radio.trtel.vip' }, { text: S.t(l, 'site'), url: siteUrl(l) }],
  [{ text: S.guide(l), url: guideUrl(l) }]]);

/* اللغات لمن لغته ليست عندنا (طلب المالك 2026-12-29). carry: ما كتبه قبل الاختيار، فيُجاب عنه بعده */
const LANG_BTN = 'اللغة / Language';
function langList(code, carry = '') {
  if (/^\/start$/i.test(carry) || new TextEncoder().encode(carry).length > 58) carry = '';
  return { text: 'اختر لغتك\nChoose your language', reply_markup: kb(S.langOrder(code).reduce((o, x, i) => { const b = cb(S.LANGS[x], `l:${x}${carry && ':' + carry}`); if (i < 2 || i % 2 === 0) o.push([b]); else o[o.length - 1].push(b); return o; }, [])) };
}
/* {l اللغة، pick: له أن يختار، ask: لم يختر بعد} */
async function userLang(env, from) {
  const c = from && from.language_code, k = S.ours(c);
  if (k || !from) return { l: k || 'ar' };
  const v = await wird(env, from.id).lang();
  return { l: v || S.langOf(c), pick: true, ask: !v };
}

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
  async lang(v) { // لغة من اختارها من القائمة
    if (!v) return (await this.ctx.storage.get('l')) || '';
    await this.ctx.storage.put('l', v);
    const w = await this.get(); if (w) await this.ctx.storage.put('w', { ...w, l: v });
    return v;
  }
  async stop() { await this.ctx.storage.deleteAlarm(); if (await this.lang()) await this.ctx.storage.delete('w'); else await this.ctx.storage.deleteAll(); }
  async forget() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
  async alarm() {
    const w = await this.get();
    if (!w) return this.stop();
    await this.ctx.storage.setAlarm(this.next(w));
    const r = await sendWird(this.env, w);
    if (!r.ok && r.error_code === 403) await this.forget();
  }
}

/* ---------- النشر اليومي في القنوات (طلب المالك 2026-12-29) ---------- */
const mmss = d => { const p = n => String(n).padStart(2, '0'), h = d / 3600 | 0; return (h ? h + ':' : '') + p((d % 3600) / 60 | 0) + ':' + p(d % 60); };
/* ما يُفعل بالمنشور: 0 يبقى، -1 يُحذف عند نشر التالي، أو بعد ساعات. تليجرام لا يحذف ما مضى عليه 48 ساعة */
const KEEP = [0, -1, 12, 24, 36], MAX_HOURS = 4, MAX_CHANNELS = 10;
const denied = r => r.error_code === 400 || r.error_code === 403;
const daily = (env, ch) => env.DAILY.get(env.DAILY.idFromName(String(ch)));
const keepText = (l, k) => (k > 0 ? S.t(l, 'ch_kh', { n: k }) : S.t(l, k ? 'ch_kn' : 'ch_k0'));
const chBack = (l, id) => [cb('«', `c:v:${id}`)];
const chStatus = (l, d) => ({ text: S.t(l, 'ch_on', { c: d.title, h: d.hours.map(h => hhmm(h * 60)).join(S.comma(l)), s: S.surah(l, d.n), k: keepText(l, d.keep) }),
  reply_markup: kb([[cb(S.t(l, 'ch_now'), `c:n:${d.id}`)], [cb(S.t(l, 'ch_time'), `c:t:${d.id}`)], [cb(S.t(l, 'ch_keep'), `c:k:${d.id}`)], [cb(S.t(l, 'ch_stop'), `c:x:${d.id}`)], [cb('«', 'c')]]) });
const chClock = (l, id) => { const now = Math.floor(Date.now() / 60000); return { text: S.t(l, 'w_now'), reply_markup: kb([...chunk(OFFSETS.map(o => cb(hhmm(now + o), `c:o:${id}:${o}`)), 4), [cb('«', 'c')]]) }; };
const chHours = (l, d) => ({ text: S.t(l, 'ch_hours', { ok: S.t(l, 'ch_ok') }), reply_markup: kb([...chunk(Array.from({ length: 24 }, (_, h) => cb((d.hours.includes(h) ? '✓ ' : '') + hhmm(h * 60), `c:h:${d.id}:${h}`)), 4), [cb(S.t(l, 'ch_ok'), `c:v:${d.id}`)]]) });
const chKeep = (l, d) => ({ text: S.t(l, 'ch_kq'), reply_markup: kb([...KEEP.map(k => [cb((d.keep === k ? '✓ ' : '') + keepText(l, k), `c:s:${d.id}:${k}`)]), chBack(l, d.id)]) });
const chView = (l, d) => (!d.set ? chClock(l, d.id) : d.hours.length ? chStatus(l, d) : chHours(l, d));
async function chList(env, l, user) {
  await adopt(env, user);
  const list = await channel(env).channels(user), name = await botName(env);
  return { text: S.t(l, 'ch_intro', { add: S.t(l, 'ch_add') }), reply_markup: kb([...list.map(c => [cb(c.title.slice(0, 60), `c:v:${c.id}`)]),
    [{ text: S.t(l, 'ch_add'), url: `https://t.me/${name}?startchannel&admin=post_messages` }], homeRow(l)]) };
}
/* قناة المالك العامة: أُضيف إليها البوت قبل أمر /channel، فتدخل مرة واحدة بما اختاره: 6:00 و21:00 بتوقيت الرياض، وكل سورة تحذف التي قبلها.
   كائن main هو نسختها الأولى (أمر /daily)، يُنقل موضعه ثم يُفرغ */
const PUBLIC = '@trtelalquran';
async function adopt(env, user, old) {
  if (await channel(env).adopted()) return null;
  const own = await tg(env, 'getChatMember', { chat_id: PUBLIC, user_id: user });
  if (!own.ok || own.result.status !== 'creator') return null;
  const c = await tg(env, 'getChat', { chat_id: PUBLIC });
  if (!c.ok) return null;
  old = old || await daily(env, 'main').legacy() || {};
  const D = daily(env, c.result.id);
  await channel(env).addChannel(c.result.id, c.result.title, user); await channel(env).adopted(true);
  if (!await D.get()) await D.create({ id: c.result.id, title: c.result.title, chat: user, l: 'ar', set: true, off: 180, hours: [6, 21], keep: -1, n: old.n || 1, last: old.msg || 0 });
  await daily(env, 'main').stop();
  return D;
}
/* الإعدادات لمشرفي القناة وحدهم، ويُتأكد من تليجرام مع كل ضغطة */
async function isAdmin(env, ch, user) {
  const r = await tg(env, 'getChatMember', { chat_id: ch, user_id: user });
  return r.ok && ['creator', 'administrator'].includes(r.result.status);
}
async function onChannelMember(env, u) {
  const c = u.chat, m = u.new_chat_member, { l } = await userLang(env, u.from), D = daily(env, c.id);
  if (m.status !== 'administrator') { await channel(env).dropChannel(c.id); return D.stop(); }
  if (await D.get()) return;
  if (!m.can_post_messages) return tg(env, 'sendMessage', { chat_id: u.from.id, text: S.t(l, 'ch_perm', { c: c.title }) });
  if (!await channel(env).addChannel(c.id, c.title, u.from.id)) return;
  return tg(env, 'sendMessage', { chat_id: u.from.id, ...chView(l, await D.create({ id: c.id, title: c.title, chat: u.from.id, l })) });
}
async function onChannelButton(env, q, l, a, show) { // يعيد نص التنبيه إن وُجد
  const [op, id, v] = a;
  if (!op) return void await show(await chList(env, l, q.from.id));
  if (!/^-\d+$/.test(id || '') || !await isAdmin(env, id, q.from.id)) return void await show(await chList(env, l, q.from.id));
  const D = daily(env, id); let d = await D.get(), note;
  if (!d) return void await show(await chList(env, l, q.from.id));
  if (op === 'x') { await D.stop(); await channel(env).dropChannel(+id); return void await show({ text: S.t(l, 'ch_off', { c: d.title }), reply_markup: kb([[cb('«', 'c')]]) }); }
  if (op === 't') return void await show(chClock(l, d.id));
  if (op === 'k') return void await show(chKeep(l, d));
  if (op === 'o' && OFFSETS.includes(+v)) { d = await D.save({ off: +v, set: true, l }); return void await show(chHours(l, d)); }
  if (op === 'h' && +v >= 0 && +v < 24) return void await show(chHours(l, await D.toggle(+v)));
  if (op === 's' && KEEP.includes(+v)) d = await D.save({ keep: +v });
  if (op === 'n') { const r = await D.publish(); note = r.ok ? S.t(l, 'ch_sent') : S.t(l, denied(r) ? 'ch_perm' : 'ch_fail', { c: d.title }).slice(0, 190); d = await D.get(); }
  await show(chView(l, d));
  return note;
}

export class Daily extends DurableObject {
  async get() { return (await this.ctx.storage.get('c')) || null; }
  async put(d) { await this.ctx.storage.put('c', d); await this.plan(d); return d; }
  async create(v) { return this.put({ n: 1, recent: [], hours: [], keep: 0, off: 0, last: 0, del: [], ...v }); }
  async legacy() { return (await this.ctx.storage.get('d')) || null; }
  async save(v) { const d = await this.get(); return this.put({ ...d, ...v }); }
  async toggle(h) {
    const d = await this.get(), on = d.hours.includes(h);
    return this.put({ ...d, hours: on ? d.hours.filter(x => x !== h) : d.hours.length < MAX_HOURS ? [...d.hours, h].sort((a, b) => a - b) : d.hours });
  }
  async stop() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
  /* المنبّه الواحد لأقرب موعد: نشر أو حذف. next محفوظ كي لا يُنشر عند موعد الحذف */
  async plan(d) {
    d.next = d.set && d.hours.length ? (this.env.TEST_FAST ? Date.now() + 1500 : Math.min(...d.hours.map(h => nextAt(d.off, h)))) : 0;
    await this.ctx.storage.put('c', d); await this.arm(d);
  }
  async arm(d) {
    const at = [d.next, ...d.del.map(x => x.at)].filter(Boolean);
    if (at.length) await this.ctx.storage.setAlarm(Math.min(...at)); else await this.ctx.storage.deleteAlarm();
  }
  /* السورة كاملة وحدها من غير التراويح، ولها ملف في القناة، ولا يتكرر قارئ في خمس سور متتالية */
  async pick(d, skip) {
    const all = S.forSurah(d.n).filter(i => i.r.length === 1 && !i.sel && !i.note && i.r[0][1] === 1 && i.r[0][2] === S.AYAT[d.n - 1] && !S.GROUPS[i.g].y);
    const at = await channel(this.env).locate(all.map(i => i.id), false), have = all.filter(i => at[i.id] && !skip.includes(at[i.id].msg));
    const fresh = have.filter(i => !d.recent.includes(S.GROUPS[i.g].t)), from = fresh.length ? fresh : have;
    const i = from[Math.floor(Math.random() * from.length)];
    return i && { i, msg: at[i.id].msg };
  }
  async publish(skip = []) {
    const d = await this.get();
    if (!d) return { ok: false };
    const p = await this.pick(d, skip);
    if (!p) return { ok: false, description: 'no file' };
    const l = d.l, name = await botName(this.env);
    let caption = S.t(l, 'ch_cap', { s: S.surah(l, d.n), r: S.reciter(l, p.i.g), n: S.AYAT[d.n - 1], d: mmss(p.i.d) }), caption_entities;
    if (d.keep) { // منشور سيُحذف: «رابط التلاوة» يفتح التلاوة الباقية في القناة الصوتية، فلا ينقطع على من حُوّل إليه
      const w = S.t(l, 'ch_link'); caption += '\n\n';
      caption_entities = [{ type: 'text_link', offset: caption.length, length: w.length, url: `https://t.me/${CHANNEL.slice(1)}/${p.msg}` }];
      caption += w;
    }
    const r = await tg(this.env, 'copyMessage', { chat_id: d.id, from_chat_id: CHANNEL, message_id: p.msg, caption, caption_entities,
      reply_markup: kb([[{ text: S.t(l, 'other'), url: `https://t.me/${name}?start=s_${d.n}` }], [{ text: S.guide(l), url: guideUrl(l) }]]) });
    if (!r.ok) return /to copy/.test(r.description) && skip.length < 3 ? this.publish([...skip, p.msg]) : r; // حُذف الملف من قناة التلاوات: يُجرَّب غيره
    // يُحفظ الجديد قبل حذف القديم. ولا يُحذف إلا منشور نشره البوت هنا
    const msg = r.result.message_id, old = d.keep === -1 ? d.last : 0;
    const v = { ...d, fails: 0, n: d.n % 114 + 1, last: msg, recent: [S.GROUPS[p.i.g].t, ...d.recent].slice(0, 5), del: d.keep > 0 ? [...d.del, { msg, at: Date.now() + (this.env.TEST_FAST ? 1000 : d.keep * 3600000) }] : d.del };
    await this.ctx.storage.put('c', v); await this.arm(v);
    if (old) await tg(this.env, 'deleteMessage', { chat_id: d.id, message_id: old });
    return r;
  }
  async alarm() {
    let d = await this.get(); const now = Date.now();
    if (!d) {
      const o = await this.legacy(), D = o && await adopt(this.env, o.chat, o);
      if (D) await D.publish(); else if (o && !await channel(this.env).adopted()) throw new Error('adopt'); // يُعاد المنبّه تلقائيًا
      return;
    }
    for (const x of d.del.filter(x => x.at <= now)) await tg(this.env, 'deleteMessage', { chat_id: d.id, message_id: x.msg });
    const due = d.next && d.next <= now;
    d = { ...d, del: d.del.filter(x => x.at > now) };
    if (!due) { await this.ctx.storage.put('c', d); return this.arm(d); }
    await this.plan(d); // الموعد القادم أولًا، فلا تتكرر السورة لو أُعيد المنبّه
    const r = await this.publish();
    if (r.ok) return;
    d = await this.get(); if (!d) return;
    d.fails = (d.fails || 0) + 1; await this.ctx.storage.put('c', d);
    if (d.fails > 3) return; // يُبلَّغ صاحب القناة ثلاث مرات متتالية فقط
    await tg(this.env, 'sendMessage', { chat_id: d.chat, text: S.t(d.l, denied(r) ? 'ch_perm' : 'ch_fail', { c: d.title }), reply_markup: kb([[cb(S.t(d.l, 'ch_btn'), `c:v:${d.id}`)]]) });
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
    this.sql.exec('CREATE TABLE IF NOT EXISTS chans (id INTEGER PRIMARY KEY, title TEXT, user INTEGER)'); // القنوات التي ينشر فيها البوت، ومن ضبطها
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
  channels(user) { return this.sql.exec('SELECT id, title FROM chans WHERE user = ? ORDER BY title', user).toArray(); }
  addChannel(id, title, user) {
    if (this.channels(user).length >= MAX_CHANNELS) return false;
    this.sql.exec('INSERT OR REPLACE INTO chans VALUES (?, ?, ?)', id, title, user); return true;
  }
  async adopted(v) { if (v) await this.ctx.storage.put('adopted', 1); return !!await this.ctx.storage.get('adopted'); }
  dropChannel(id) { this.sql.exec('DELETE FROM chans WHERE id = ?', id); }
  report() {
    const missing = [], used = new Set(), by = new Map(); let shared = 0; // shared: ملف واحد لتلاوتين، ويجب أن يكون قليلًا
    for (const i of S.ITEMS) { const r = this.find(i); if (r) { if (used.has(r.msg)) shared++; used.add(r.msg); } else { missing.push(i); by.set(i.g, (by.get(i.g) || 0) + 1); } }
    const free = this.sql.exec('SELECT msg, k, d, t, p FROM posts').toArray().filter(r => !used.has(r.msg) && !S.claimed(r.k, r.d));
    const sample = [...by].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([g, n]) => `${S.groupName('ar', g)}: ${n}`);
    if (shared) sample.push(`تلاوات تشترك في ملف: ${shared}`);
    if (free.length) sample.push('', `ملفات في القناة بلا تلاوة: ${free.length}`, ...free.slice(0, 12).map(r => `${r.msg}: ${r.t === null ? '(لم يُقرأ عنوانه بعد، أرسل /index)' : `${r.t} | ${r.p}`} | ${r.d}`.slice(0, 200)));
    sample.push('', `قنوات تنشر يوميًا: ${this.sql.exec('SELECT count(*) n FROM chans').one().n}`);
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
const home = (l, pick) => { const k = homeKb(l); if (pick) k.inline_keyboard.push([cb(LANG_BTN, 'l')]); return { text: S.t(l, 'welcome', { ex: S.examples(l) }), reply_markup: k }; };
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

async function onMessage(env, m, chosen) {
  const chat = m.chat.id, priv = m.chat.type === 'private';
  if (!priv && !/^\//.test(m.text || '')) return;
  const { l, pick, ask } = chosen || await userLang(env, m.from);
  const send = v => tg(env, 'sendMessage', { chat_id: chat, ...v });
  const text = (m.text || '').trim(), c = text.match(/^\/([a-z]+)(?:@(\w+))?(?:\s+(.*))?$/i);
  if (priv && ask && text) return send(langList(m.from.language_code, text));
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
  if ((cmd === 'channel' || cmd === 'daily' || (cmd === 'start' && arg === 'channel')) && priv) return send(await chList(env, l, m.from.id));
  if (cmd === 'random') return sendItem(env, chat, l, randomItem());
  if (cmd === 'privacy') return send({ text: `${S.t(l, 'privacy')}\n\n${S.t(l, 'ch_priv')}\n\n${S.t(l, 'lang_priv')}` });
  if (cmd === 'lang' && pick) return send(langList(m.from.language_code));
  if (cmd === 'wird' || (cmd === 'start' && arg === 'wird')) return send(priv ? await wirdView(env, chat, l) : { text: S.t(l, 'w_private') });
  if ((cmd === 'index' || cmd === 'stats') && priv) { // لمالك القناة وحده
    const r = await tg(env, 'getChatMember', { chat_id: CHANNEL, user_id: m.from.id });
    if (r.ok && r.result.status === 'creator') {
      if (cmd === 'index') { await channel(env).index(chat); return send({ text: 'بدأت فهرسة القناة. تصلك رسائل محوّلة ثم تُحذف وحدها، وأخبرك عند الاكتمال.' }); }
      const s = await channel(env).report();
      return send({ text: `ملفات القناة: ${s.posts}\nتلاوات بلا رسالة: ${s.missing}\n${s.sample.join('\n')}\n\nالتلاوات المرسلة يوميًا:\n${s.stat.map(x => `${x.day}: ${x.n}`).join('\n')}` });
    }
  }
  return send(home(l, pick));
}

async function onButton(env, q) {
  const { l, pick } = await userLang(env, q.from), m = q.message, [op, ...a] = (q.data || '').split(':');
  let note;
  try {
    if (!m || op === 'x') return;
    const chat = m.chat.id, priv = m.chat.type === 'private';
    /* القوائم تتبدّل في مكانها، وما تحت التلاوة يفتح رسالة جديدة */
    const show = v => (m.text ? tg(env, 'editMessageText', { chat_id: chat, message_id: m.message_id, ...v }) : tg(env, 'sendMessage', { chat_id: chat, ...v }));
    const item = S.BY_ID.get(a[0]), gi = S.G_IDX.get(a[0]);
    if (op === 'l' && priv && pick) {
      if (!S.LANGS[a[0]]) return void await show(langList(q.from.language_code));
      const v = { l: await wird(env, q.from.id).lang(a[0]), pick: true }, carry = a.slice(1).join(':');
      await show(home(v.l, true));
      if (carry) await onMessage(env, { chat: m.chat, from: q.from, text: carry }, v);
    }
    else if (op === 'h') await show(home(l, pick));
    else if (op === 'q') await show(surahList(l, +a[0]));
    else if (op === 'r') await show(reciterList(l, +a[0]));
    else if (op === 'y') await show(yearList(l));
    else if (op === 'g' && gi !== undefined) await show(groupList(l, gi, +a[1]));
    else if (op === 's' && +a[0] >= 1 && +a[0] <= 114) await show(surahResults(l, +a[0], +a[1], +a[3], +a[2]));
    else if (op === 'z') await sendItem(env, chat, l, randomItem());
    else if (op === 'i' && item) await sendItem(env, chat, l, item);
    else if (op === 'n' && item) await sendItem(env, chat, l, S.nextItem(item));
    else if (op === 'c') { if (priv) note = await onChannelButton(env, q, l, a, show); }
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
    } else await show(home(l, pick)); // زر قديم لتلاوة لم تعد في الفهرس
  } catch (e) { note = S.t(l, 'error'); throw e; }
  finally { await tg(env, 'answerCallbackQuery', { callback_query_id: q.id, ...(note ? { text: note, show_alert: true } : {}) }); }
}

async function onInline(env, q) {
  const { l } = await userLang(env, q.from), text = q.query.trim();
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
  else if (u.my_chat_member && u.my_chat_member.chat.type === 'channel') await onChannelMember(env, u.my_chat_member);
  else if (u.my_chat_member && u.my_chat_member.chat.type === 'private' && u.my_chat_member.new_chat_member.status === 'kicked') await wird(env, u.my_chat_member.chat.id).forget();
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
