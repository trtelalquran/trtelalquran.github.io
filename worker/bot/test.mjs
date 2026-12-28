/* اختبار البوت كاملًا على workerd مع تليجرام وهمي (لا شبكة ولا مفتاح حقيقي):
   python3 worker/bot/build.py && WRANGLER="npx wrangler@4" node worker/bot/test.mjs [--timers] */
import http from 'node:http';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const DIR = dirname(fileURLToPath(import.meta.url)), D = JSON.parse(readFileSync(DIR + '/data.json'));
const PORT = 8791, TOKEN = '1:TEST', calls = [], deleted = []; // deleted: كل ما حُذف طوال الاختبار
const CH = -1001234567890, PUB = -1009876543210;
let canPost = true, copyOk = true, blocked = false, waiter = null;
const pl = JSON.parse(readFileSync(DIR + '/../../playlist.json')).items;
const byPath = new Map(pl.map(i => [decodeURIComponent(i.u.split('/download/')[1]), i]));
/* قناة وهمية: 60 تلاوة في رسائل متفرقة */
const posts = new Map(); D.items.filter(i => i[2][0][0] === 18).slice(0, 60).forEach((it, n) => posts.set(10 + n * 2, it));
const audio = it => { const p = byPath.get(it[4]); return { file_id: 'F' + it[0], title: p.t, performer: p.r, duration: p.d }; };
const mock = http.createServer((q, r) => { let b = ''; q.on('data', c => b += c); q.on('end', () => {
  const m = q.url.split('/').pop(), a = JSON.parse(b || '{}'); let o = { ok: true, result: { message_id: 999 } };
  if (m === 'getMe') o.result = { username: 'trtel_test_bot' };
  if (m === 'getChatMember') o.result = { status: a.user_id === 1 ? 'creator' : a.user_id === 7 && a.chat_id === String(CH) ? 'administrator' : 'left' };
  if (m === 'getChat') o.result = { id: PUB, title: 'ترتيل' };
  if (!canPost && m === 'copyMessage' && a.chat_id < 0) o = { ok: false, error_code: 400, description: 'Bad Request: need administrator rights in the channel chat' };
  if (m === 'copyMessage' && !copyOk) o = { ok: false, error_code: 400 };
  if (m === 'sendAudio' && !copyOk) o = { ok: false, error_code: 400 };
  if (blocked && a.chat_id) o = { ok: false, error_code: 403 };
  if (m === 'forwardMessage') { const it = posts.get(a.message_id); o = it ? { ok: true, result: { message_id: 5000 + a.message_id, audio: audio(it) } } : { ok: false, error_code: 400 }; }
  for (const row of (a.reply_markup || {}).inline_keyboard || []) for (const k of row) { if (k.callback_data && Buffer.byteLength(k.callback_data) > 64) fail('callback_data طويل ' + k.callback_data); if (!k.text) fail('زر بلا نص'); }
  if (m === 'deleteMessages') deleted.push(...a.message_ids);
  calls.push([m, a]); r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify(o)); if (waiter) waiter(); }); }).listen(PORT + 1);
const FAST = process.argv.includes('--timers'); // الفهرسة ومنبّه الورد بلا انتظار
const W = l => D.texts[l].welcome.split('{')[0];
let bad = 0; const fail = s => { bad++; console.log('✗', s); }, ok = (c, s) => (c ? console.log('✓', s) : fail(s));
const [cmd, ...pre] = (process.env.WRANGLER || 'npx wrangler@4').split(' ');
const STATE = '/tmp/trtel-bot-test'; rmSync(STATE, { recursive: true, force: true });
const w = spawn(cmd, [...pre, 'dev', '--config', DIR + '/wrangler.toml', '--port', PORT, '--persist-to', STATE, '--var', `TELEGRAM_BOT_TOKEN:${TOKEN}`, '--var', `TG_API:http://127.0.0.1:${PORT + 1}`, ...(FAST ? ['--var', 'TEST_FAST:1'] : []), '--show-interactive-dev-session=false'], { stdio: ['ignore', 'pipe', 'pipe'], detached: true });
let log = ''; w.stdout.on('data', d => log += d); w.stderr.on('data', d => log += d);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const secret = createHash('sha256').update('webhook:' + TOKEN).digest('hex');
const hook = (u, s = secret) => fetch(`http://127.0.0.1:${PORT}/hook`, { method: 'POST', headers: { 'X-Telegram-Bot-Api-Secret-Token': s }, body: JSON.stringify(u) });
async function run(u, last) { calls.length = 0; await hook(u); for (let i = 0; i < 60; i++) { await sleep(50); if (calls.some(c => c[0] === last)) { await sleep(60); break; } } return calls.slice(); }
const user = (l, id = 7) => ({ id, language_code: l });
const msg = (text, l = 'ar', id = 7, type = 'private') => ({ message: { message_id: 1, from: user(l, id), chat: { id, type }, text } });
const press = (data, l = 'ar', text = 'x') => ({ callback_query: { id: 'c', from: user(l), data, message: { message_id: 2, chat: { id: 7, type: 'private' }, ...(text ? { text } : { audio: {} }) } } });
const find = (c, m) => (c.find(x => x[0] === m) || [])[1];
const btn = a => a.reply_markup.inline_keyboard.flat();
try {
  for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch (e) {} await sleep(500); if (i === 119) throw new Error(log); }
  ok((await hook(msg('الكهف'), 'wrong')).status === 403, 'طلب بلا سر صحيح يُرفض');
  let c = await run(msg('/start'), 'sendMessage'), a = find(c, 'sendMessage');
  ok(a.text.startsWith(W('ar')) && /المعيقلي/.test(a.text) && btn(a).length === 9, 'الترحيب وأزراره');
  a = find(await run(msg('/start', 'en-US'), 'sendMessage'), 'sendMessage'); ok(a.text.startsWith(W('en')), 'الإنجليزية');
  a = find(await run(msg('الكهف'), 'sendMessage'), 'sendMessage'); ok(btn(a).filter(b => b.callback_data.startsWith('i:')).length === 8, 'نتائج السورة');
  c = await run(msg('/index', 'ar', 5), 'sendMessage'); ok(find(c, 'sendMessage').text.startsWith(W('ar')), 'الفهرسة لغير المالك مرفوضة');
  c = await run(msg('الكهف المعيقلي'), 'sendMessage'); ok(/files\.trtel\.vip/.test(JSON.stringify(c)) && !find(c, 'copyMessage'), 'قبل الفهرسة: رابطا الاستماع');
  const target = D.items.find(i => i[2][0][0] === 18 && D.groups[i[1]].id === 'mushaf-maher-al-muaiqly');
  c = await run({ channel_post: { message_id: 4321, chat: { username: 'trtelalquran_r' }, audio: audio(target) } }, 'none');
  c = await run({ channel_post: { message_id: 6666, chat: { username: 'other' }, audio: audio(target) } }, 'none');
  a = find(await run(msg('الكهف المعيقلي'), 'copyMessage'), 'copyMessage'); ok(a && (FAST || a.message_id === 4321) && a.from_chat_id === '@trtelalquran_r', 'منشور جديد في القناة يُنسخ منها');
  const har = D.items.find(i => i[2][0][0] === 18 && D.groups[i[1]].id === 'mushaf-salah-al-budair-haramain');
  await run({ channel_post: { message_id: 7000, chat: { username: 'trtelalquran_r' }, audio: { file_id: 'X', title: 'سورة مريم', performer: 'د. صلاح بن محمد البدير', duration: har[3] } } }, 'none');
  a = find(await run(msg('/start i_' + har[0]), 'sendMessage'), 'sendMessage'); ok(FAST || /files\.trtel\.vip/.test(JSON.stringify(a)), 'سورة أخرى بالمدة نفسها لا تُطابق');
  await run({ channel_post: { message_id: 7001, chat: { username: 'trtelalquran_r' }, audio: { file_id: 'H', title: 'سورة الكهف', performer: 'د. صلاح بن محمد البدير - مصحف الحرمين', duration: har[3] + 1 } } }, 'none');
  a = find(await run(msg('/start i_' + har[0]), 'copyMessage'), 'copyMessage'); ok(a && (FAST || a.message_id === 7001), 'عنوان مختلف عن القائمة يُطابق بالسورة والقارئ والمدة');
  const tar = y => D.items.find(i => i[2][0][0] === 44 && D.groups[i[1]].id === 'tarawih-' + y), [t44, t33] = [tar(1444), tar(1433)];
  const post = (id, y, d) => run({ channel_post: { message_id: id, chat: { username: 'trtelalquran_r' }, audio: { file_id: 'T' + y, title: `سورة الدخان - تراويح المسجد النبوي ${y}هـ`, performer: 'أحمد بن طالب حميد', duration: d } } }, 'none');
  await post(7010, 1433, t44[3]); await post(7011, 1444, t44[3] - 1);
  a = find(await run(msg('/start i_' + t44[0]), 'copyMessage'), 'copyMessage'); ok(a && a.message_id === 7011, 'التراويح باسم الإمام: السنة نفسها ولو كانت مدة سنة أخرى أقرب');
  const sel = D.items.find(i => i[9] === 8 && i[4].includes('011-042'));
  await run({ channel_post: { message_id: 7020, chat: { username: 'trtelalquran_r' }, audio: { file_id: 'S', title: 'سورة مختارات من 8 سورة – أولها هود 42', performer: 'خالد الجليل', duration: sel[3] } } }, 'none');
  a = find(await run(msg('/start i_' + sel[0]), 'copyMessage'), 'copyMessage'); ok(a && a.message_id === 7020, 'مختارات من عدة سور باسم مختصر للقارئ');
  a = find(await run(msg('/stats', 'ar', 1), 'sendMessage'), 'sendMessage'); ok(/ملفات القناة: \d+/.test(a.text) && a.text.length < 4096, '/stats: ' + a.text.length);
  copyOk = false; c = await run(msg('الكهف المعيقلي'), 'sendMessage'); ok(find(c, 'sendAudio').audio === 'F' + target[0] && find(c, 'sendMessage'), 'عند تعذر النسخ: الملف ثم الرابط'); copyOk = true;
  c = await run({ inline_query: { id: 'q', from: user('ar'), query: '#' + target[0] } }, 'answerInlineQuery'); ok(find(c, 'answerInlineQuery').results[0].audio_file_id === 'F' + target[0], 'المشاركة داخل المحادثات');
  c = await run({ inline_query: { id: 'q', from: user('en'), query: 'kahf' } }, 'answerInlineQuery'); ok(find(c, 'answerInlineQuery').results.length === 30, 'البحث داخل المحادثات');
  a = find(await run(msg('/start i_' + target[0]), 'copyMessage'), 'copyMessage'); ok(a && (FAST || a.message_id === 4321), 'رابط المشاركة يفتح التلاوة');
  c = await run(msg('الكهف', 'ar', 7, 'group'), 'none'); ok(!c.length, 'لا رد على كلام المجموعات' + (c.length ? ': ' + JSON.stringify(c).slice(0, 300) : ''));
  for (const d of ['c', 'c:x:1', 'c:zz:-5', 'h', 'q:0', 'q:4', 'r:0', 'r:4', 'y', 'g:tarawih-1445:0', 'g:mushaf-ibrahim-al-akhdar:14', 's:2:255:0:3', 's:18:0:1440:0', 'wr', 'zz', 'g:nope:0', 's:999:0:0:0', 'i:nope'])
    { c = await run(press(d), 'answerCallbackQuery'); ok(find(c, 'editMessageText'), 'زر ' + d); }
  c = await run(press('n:' + target[0], 'ar', ''), 'answerCallbackQuery'); ok(/الإسراء|مريم/.test(JSON.stringify(c)), 'التالية بعد الكهف');
  a = find(await run(press('w'), 'answerCallbackQuery'), 'editMessageText'); ok(a.text === D.texts.ar.w_intro, 'تعريف الورد');
  const g = 'mushaf-abdulaziz-bin-saleh-and-al-jabarti';
  a = find(await run(press('wg:' + g), 'answerCallbackQuery'), 'editMessageText'); ok(btn(a).length === 33, 'توقيت المستخدم');
  a = find(await run(press(`wo:${g}:180`), 'answerCallbackQuery'), 'editMessageText'); ok(btn(a).length === 25, 'ساعة الورد');
  a = find(await run(press(`wh:${g}:180:5`), 'answerCallbackQuery'), 'editMessageText'); ok(/05:00/.test(a.text) && /الفاتحة/.test(a.text), 'تفعيل الورد');
  c = await run(press('ws'), 'answerCallbackQuery'); ok(/wd:0/.test(JSON.stringify(c)), 'إرسال الورد الآن');
  c = await run(press('wd:0', 'ar', ''), 'answerCallbackQuery'); ok(/البقرة/.test(find(c, 'sendMessage').text), 'أتممتها: التالي البقرة');
  c = await run(press('wd:0', 'ar', ''), 'answerCallbackQuery'); ok(/البقرة/.test(find(c, 'sendMessage').text), 'ضغطة ثانية لا تتقدم');
  a = find(await run(press(`wh:${g}:180:6`), 'answerCallbackQuery'), 'editMessageText'); ok(/06:00/.test(a.text) && /البقرة/.test(a.text), 'تغيير الوقت يبقي الموضع');
  await run(press('wx'), 'answerCallbackQuery'); a = find(await run(press('w'), 'answerCallbackQuery'), 'editMessageText'); ok(a.text === D.texts.ar.w_intro, 'الإيقاف يحذف الورد');
  await run(press(`wh:${g}:180:5`), 'answerCallbackQuery');
  await run({ my_chat_member: { chat: { id: 7, type: 'private' }, new_chat_member: { status: 'kicked' } } }, 'none');
  a = find(await run(press('w'), 'answerCallbackQuery'), 'editMessageText'); ok(a.text === D.texts.ar.w_intro, 'حظر البوت يحذف الورد');
  /* لغة ليست عندنا: تُعرض اللغات */
  const lp = (d, l) => ({ callback_query: { id: 'c', from: user(l, 31), data: d, message: { message_id: 2, chat: { id: 31, type: 'private' }, text: 'x' } } });
  a = find(await run(msg('/start', 'pl', 31), 'sendMessage'), 'sendMessage'); ok(btn(a).length === 44 && btn(a).slice(0, 5).map(b => b.callback_data).join() === 'l:ar,l:en,l:uk,l:de,l:ru', 'البولندية: ' + btn(a).slice(0, 5).map(b => b.text).join('، '));
  a = find(await run(msg('الكهف المعيقلي', 'pl', 31), 'sendMessage'), 'sendMessage'); ok(btn(a)[3].callback_data === 'l:de:الكهف المعيقلي', 'ما كتبه يبقى مع الزر');
  c = await run(lp(btn(a)[3].callback_data, 'pl'), 'answerCallbackQuery'); ok(find(c, 'editMessageText').text.startsWith(W('de')) && btn(find(c, 'editMessageText')).at(-1).callback_data === 'l' && c.some(x => x[0] === 'copyMessage' || x[0] === 'sendMessage'), 'الاختيار يرحب بلغته ويجيب عما كتبه');
  a = find(await run(msg('/start', 'pl', 31), 'sendMessage'), 'sendMessage'); ok(a.text.startsWith(W('de')), 'والاختيار محفوظ');
  await run(lp('wh:' + g + ':180:5', 'pl'), 'answerCallbackQuery'); await run(lp('wx', 'pl'), 'answerCallbackQuery'); a = find(await run(msg('/start', 'pl', 31), 'sendMessage'), 'sendMessage'); ok(a.text.startsWith(W('de')), 'إيقاف الورد لا يمسح اللغة');
  a = find(await run(lp('l', 'pl'), 'answerCallbackQuery'), 'editMessageText'); ok(btn(a).length === 44, 'زر تغيير اللغة');
  await run({ my_chat_member: { chat: { id: 31, type: 'private' }, new_chat_member: { status: 'kicked' } } }, 'none'); a = find(await run(msg('/start', 'pl', 31), 'sendMessage'), 'sendMessage'); ok(btn(a).length === 44, 'حظر البوت يمسح اللغة');
  a = find(await run(msg('/start', undefined, 32), 'sendMessage'), 'sendMessage'); ok(a.text.startsWith(W('ar')), 'user() الافتراضي عربي');
  a = find(await run({ message: { message_id: 1, from: { id: 33 }, chat: { id: 33, type: 'private' }, text: '/start' } }, 'sendMessage'), 'sendMessage'); ok(btn(a).length === 44, 'بلا لغة معروفة: القائمة');
  for (const k of Object.keys(D.texts)) { a = find(await run(msg('/privacy', k, 34), 'sendMessage'), 'sendMessage'); if (!a.text.includes(D.texts[k].lang_priv)) fail('لغة ' + k); }
  /* النشر في القنوات: المستخدم 7 مشرف في CH، والمستخدم 1 صاحب القناة العامة PUB */
  const as = (id, d) => { const u = press(d); u.callback_query.from.id = id; return u; }, edit = async u => find(await run(u, 'answerCallbackQuery'), 'editMessageText');
  const member = (status, post = true, id = CH) => ({ my_chat_member: { from: user('ar'), chat: { id, type: 'channel', title: 'قناة تجربة' }, new_chat_member: { status, can_post_messages: post } } });
  a = find(await run(msg('/channel'), 'sendMessage'), 'sendMessage'); ok(btn(a).length === 2 && /startchannel&admin=post_messages/.test(btn(a)[0].url), '/channel: زر الإضافة ولا قنوات');
  a = find(await run(member('administrator', false), 'sendMessage'), 'sendMessage'); ok(/فعّل له صلاحية/.test(a.text), 'إضافة بلا صلاحية النشر تشرح المطلوب');
  a = find(await run(member('administrator'), 'sendMessage'), 'sendMessage'); ok(a.chat_id === 7 && btn(a).length === 33, 'إضافة البوت مشرفًا ترسل الإعدادات لمن أضافه');
  c = await run(member('administrator'), 'none'); ok(!find(c, 'sendMessage'), 'تعديل الصلاحيات لاحقًا لا يعيد الإعداد');
  a = await edit(as(5, `c:v:${CH}`)); ok(!a.text.includes('قناة تجربة'), 'من ليس مشرفًا لا يرى الإعدادات');
  a = await edit(as(5, `c:x:${CH}`)); a = await edit(press('c')); ok(btn(a).some(b => b.text === 'قناة تجربة'), 'ولا يوقفها، والقناة في قائمة صاحبها');
  a = await edit(press(`c:o:${CH}:180`)); ok(btn(a).length === 25, 'ساعات النشر');
  if (!FAST) { // المنبّه السريع يسبق الخطوات اليدوية
  for (const h of [21, 6, 9, 12, 15]) a = await edit(press(`c:h:${CH}:${h}`)); ok(btn(a).filter(b => /✓/.test(b.text)).length === 4, 'أربع ساعات على الأكثر');
  for (const h of [9, 12]) await edit(press(`c:h:${CH}:${h}`));
  a = await edit(press(`c:v:${CH}`)); ok(/06:00، 21:00/.test(a.text) && /الفاتحة/.test(a.text) && /تبقى دائمًا/.test(a.text), 'الحالة: ' + a.text.replace(/\n/g, ' | '));
  for (const [id, s] of [[8001, 1], [8002, 2], [8003, 3]]) { const it = D.items.find(i => i[2][0][0] === s && D.groups[i[1]].id === 'mushaf-maher-al-muaiqly');
    await run({ channel_post: { message_id: id, chat: { username: 'trtelalquran_r' }, audio: audio(it) } }, 'none'); }
  c = await run(press(`c:n:${CH}`), 'answerCallbackQuery'); a = find(c, 'copyMessage');
  ok(a && a.chat_id === CH && a.message_id === 8001 && /الفاتحة/.test(a.caption) && /عدد الآيات: 7/.test(a.caption) && !a.caption_entities && !find(c, 'deleteMessage') && /نُشرت/.test(find(c, 'answerCallbackQuery').text), 'أول سورة: ' + (a && a.caption.replace(/\n+/g, ' | ')));
  a = await edit(press(`c:s:${CH}:-1`)); ok(/تُحذف عند نشر التالية/.test(a.text), 'اختيار الحذف');
  canPost = false; c = await run(press(`c:n:${CH}`), 'answerCallbackQuery'); ok(/لا يستطيع البوت/.test(find(c, 'answerCallbackQuery').text) && !find(c, 'deleteMessage') && /البقرة/.test(find(c, 'editMessageText').text), 'إن لم تُنشر الجديدة لا تُحذف القديمة ولا يتقدم الموضع'); canPost = true;
  c = await run(press(`c:n:${CH}`), 'answerCallbackQuery'); a = find(c, 'copyMessage'); { const e = a.caption_entities[0]; ok(e.url === 'https://t.me/trtelalquran_r/8002' && a.caption.substr(e.offset, e.length) === 'رابط التلاوة' && a.caption.endsWith('رابط التلاوة'), 'منشور سيُحذف: «رابط التلاوة» يفتح رابطه الدائم'); } ok(find(c, 'copyMessage').message_id === 8002 && find(c, 'deleteMessage').message_id === 999 && find(c, 'deleteMessage').chat_id === CH, 'الثانية تحذف الأولى بعد نشرها');
  a = await edit(press(`c:s:${CH}:0`)); c = await run(press(`c:n:${CH}`), 'answerCallbackQuery'); ok(find(c, 'copyMessage').message_id === 8003 && !find(c, 'deleteMessage'), 'الإبقاء لا يحذف شيئًا');
  a = find(await run(msg('/start s_18'), 'sendMessage'), 'sendMessage'); ok(btn(a).some(b => b.callback_data.startsWith('i:')), 'زر «قارئ آخر» يفتح قرّاء السورة');
  a = await edit(press(`c:x:${CH}`)); ok(/توقف النشر/.test(a.text), 'الإيقاف'); a = await edit(press('c')); ok(btn(a).length === 2, 'والقناة تخرج من القائمة');
  await run(member('administrator'), 'sendMessage'); await run(member('left'), 'none'); a = await edit(press('c')); ok(btn(a).length === 2, 'إزالة البوت من القناة تحذف إعداداتها');
  a = find(await run(msg('/daily', 'ar', 1), 'sendMessage'), 'sendMessage'); ok(btn(a)[0].callback_data === `c:v:${PUB}`, 'قناة المالك العامة تدخل وحدها');
  a = await edit(as(1, `c:v:${PUB}`)); ok(/06:00، 21:00/.test(a.text) && /عند نشر التالية/.test(a.text) && /الفاتحة/.test(a.text), 'بإعداداته: ' + a.text.replace(/\n/g, ' | '));
  await edit(as(1, `c:x:${PUB}`)); a = await edit(as(1, 'c')); ok(btn(a).length === 2, 'وإيقافها لا يعيدها');
  }
  if (FAST) {
    c = [];
    for (let i = 0; i < 100 && !c.length; i++) { await run(msg('/index', 'ar', 1), 'sendMessage'); for (let j = 0; j < 80; j++) { await sleep(500); c = calls.filter(x => x[0] === 'sendMessage' && /اكتملت/.test(x[1].text)); if (c.length) break; } }
    ok(/ملفات القناة: 66/.test(c[0][1].text) && deleted.length === 60 && new Set(deleted).size === 60, 'الفهرسة: ' + c[0][1].text.split('\n').slice(0, 3).join(' '));
    await run(press(`wh:${g}:180:5`), 'answerCallbackQuery'); calls.length = 0; await sleep(4000);
    ok(calls.filter(x => /wd:0/.test(JSON.stringify(x[1]))).length >= 2, 'منبّه الورد يرسل كل موعد ويعيد ما لم يُتم');
    for (const s of [1, 2, 3, 4]) { const it = D.items.find(i => i[2][0][0] === s && D.groups[i[1]].id === 'mushaf-maher-al-muaiqly'); await run({ channel_post: { message_id: 8000 + s, chat: { username: 'trtelalquran_r' }, audio: audio(it) } }, 'none'); }
    await edit(press(`c:s:${CH}:12`)); await edit(press(`c:h:${CH}:6`)); calls.length = 0; await sleep(6000); c = calls.filter(x => x[1].chat_id === CH).map(x => x[0]);
    ok(c.filter(x => x === 'copyMessage').length >= 2 && c.includes('deleteMessage') && c[0] === 'copyMessage', 'المنبّه ينشر في كل موعد، ويحذف بعد المدة: ' + c.join(' '));
    canPost = false; calls.length = 0; await sleep(9000); canPost = true; { const n = calls.filter(x => x[0] === 'sendMessage' && /لا يستطيع البوت|تعذّر نشر السورة/.test(x[1].text)).length; ok(n === 3, 'عند التعذر يُبلَّغ ثلاث مرات فقط: ' + n); }
    await edit(press(`c:x:${CH}`)); calls.length = 0; await sleep(2500); ok(!calls.some(x => x[1].chat_id === CH), 'الإيقاف يوقف المنبّه');
    blocked = true; await sleep(3000); blocked = false; calls.length = 0; await sleep(3000); ok(!calls.length, 'رفض تليجرام للمحادثة يوقف الورد ويحذفه');
  }
} catch (e) { fail(e.stack); } finally { try { process.kill(-w.pid); } catch (e) {} mock.close(); }
if (/\[ERROR\]|Uncaught/.test(log)) fail(log.slice(-1500));
console.log(bad ? `فشل ${bad}` : 'نجح الكل'); process.exit(bad ? 1 : 0);
