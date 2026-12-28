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
let canPost = false, copyOk = true, blocked = false, waiter = null;
const pl = JSON.parse(readFileSync(DIR + '/../../playlist.json')).items;
const byPath = new Map(pl.map(i => [decodeURIComponent(i.u.split('/download/')[1]), i]));
/* قناة وهمية: 60 تلاوة في رسائل متفرقة */
const posts = new Map(); D.items.filter(i => i[2][0][0] === 18).slice(0, 60).forEach((it, n) => posts.set(10 + n * 2, it));
const audio = it => { const p = byPath.get(it[4]); return { file_id: 'F' + it[0], title: p.t, performer: p.r, duration: p.d }; };
const mock = http.createServer((q, r) => { let b = ''; q.on('data', c => b += c); q.on('end', () => {
  const m = q.url.split('/').pop(), a = JSON.parse(b || '{}'); let o = { ok: true, result: { message_id: 999 } };
  if (m === 'getMe') o.result = { username: 'trtel_test_bot' };
  if (m === 'getChatMember') o.result = a.chat_id === '@trtelalquran' ? { status: 'administrator', can_post_messages: canPost } : { status: a.user_id === 1 && a.chat_id === '@trtelalquran_r' ? 'creator' : 'left' };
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
  ok(a.text.startsWith(W('ar')) && /المعيقلي/.test(a.text) && btn(a).length === 8, 'الترحيب وأزراره');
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
  for (const d of ['h', 'q:0', 'q:4', 'r:0', 'r:4', 'y', 'g:tarawih-1445:0', 'g:mushaf-ibrahim-al-akhdar:14', 's:2:255:0:3', 's:18:0:1440:0', 'wr', 'zz', 'g:nope:0', 's:999:0:0:0', 'i:nope'])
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
  /* سورة كل يوم: المستخدم 1 هو المالك */
  const own = d => { const u = press(d); u.callback_query.from.id = 1; return u; };
  c = await run(msg('/daily'), 'sendMessage'); ok(find(c, 'sendMessage').text.startsWith(W('ar')), '/daily لغير المالك مرفوض');
  c = await run(press('ds'), 'answerCallbackQuery'); ok(!find(c, 'editMessageText'), 'أزرار النشر لغير المالك لا تعمل');
  a = find(await run(msg('/daily', 'ar', 1), 'sendMessage'), 'sendMessage'); ok(/مشرفًا/.test(a.text), '/daily قبل الصلاحية يشرح المطلوب'); canPost = true;
  a = find(await run(msg('/daily', 'ar', 1), 'sendMessage'), 'sendMessage'); ok(/متوقف/.test(a.text), '/daily متوقف حتى يُشغَّل');
  if (!FAST) { // المنبّه السريع يسبق الخطوات اليدوية
  a = find(await run(own('ds'), 'answerCallbackQuery'), 'editMessageText'); ok(/يعمل/.test(a.text) && /الفاتحة/.test(a.text), 'تشغيل النشر اليومي');
  for (const [id, s] of [[8001, 1], [8002, 2]]) { const it = D.items.find(i => i[2][0][0] === s && D.groups[i[1]].id === 'mushaf-maher-al-muaiqly');
    await run({ channel_post: { message_id: id, chat: { username: 'trtelalquran_r' }, audio: audio(it) } }, 'none'); }
  c = await run(own('dn'), 'answerCallbackQuery'); a = find(c, 'copyMessage');
  ok(a && a.chat_id === '@trtelalquran' && a.message_id === 8001 && /الفاتحة/.test(a.caption) && /عدد الآيات: 7/.test(a.caption) && !find(c, 'deleteMessage'), 'أول سورة: ' + (a && a.caption.replace(/\n+/g, ' | ')));
  c = await run(own('dn'), 'answerCallbackQuery'); ok(find(c, 'copyMessage').message_id === 8002 && find(c, 'deleteMessage').message_id === 999 && find(c, 'deleteMessage').chat_id === '@trtelalquran', 'الثانية تمسح الأولى بعد نشرها');
  c = await run(own('dn'), 'answerCallbackQuery'); ok(!find(c, 'deleteMessage') && /آل عمران/.test(find(c, 'editMessageText').text), 'إن لم تُنشر الجديدة لا تُمسح القديمة ولا يتقدم الموضع');
  a = find(await run(msg('/start s_18'), 'sendMessage'), 'sendMessage'); ok(btn(a).some(b => b.callback_data.startsWith('i:')), 'زر «استمع لقارئ آخر» يفتح قرّاء السورة');
  await run(own('dx'), 'answerCallbackQuery'); a = find(await run(own('ds'), 'answerCallbackQuery'), 'editMessageText'); ok(/يعمل/.test(a.text) && /آل عمران/.test(a.text), 'الإيقاف ثم التشغيل يبقي الموضع');
  await run(own('dx'), 'answerCallbackQuery');
  }
  if (FAST) {
    c = [];
    for (let i = 0; i < 100 && !c.length; i++) { await run(msg('/index', 'ar', 1), 'sendMessage'); for (let j = 0; j < 80; j++) { await sleep(500); c = calls.filter(x => x[0] === 'sendMessage' && /اكتملت/.test(x[1].text)); if (c.length) break; } }
    ok(/ملفات القناة: 66/.test(c[0][1].text) && deleted.length === 60 && new Set(deleted).size === 60, 'الفهرسة: ' + c[0][1].text.split('\n').slice(0, 3).join(' '));
    await run(press(`wh:${g}:180:5`), 'answerCallbackQuery'); calls.length = 0; await sleep(4000);
    ok(calls.filter(x => /wd:0/.test(JSON.stringify(x[1]))).length >= 2, 'منبّه الورد يرسل كل موعد ويعيد ما لم يُتم');
    await run(own('ds'), 'answerCallbackQuery'); calls.length = 0; await sleep(4000); c = calls.slice(); await run(own('dx'), 'answerCallbackQuery');
    ok(c.some(x => x[0] === 'sendMessage' && /لم تُنشر سورة الفاتحة/.test(x[1].text)), 'منبّه النشر اليومي يعمل ويبلّغ المالك إن تعذّر');
    calls.length = 0; await sleep(2500); ok(!calls.some(x => /لم تُنشر/.test(x[1].text)), 'الإيقاف يوقف المنبّه');
    blocked = true; await sleep(3000); blocked = false; calls.length = 0; await sleep(3000); ok(!calls.length, 'رفض تليجرام للمحادثة يوقف الورد ويحذفه');
  }
} catch (e) { fail(e.stack); } finally { try { process.kill(-w.pid); } catch (e) {} mock.close(); }
if (/\[ERROR\]|Uncaught/.test(log)) fail(log.slice(-1500));
console.log(bad ? `فشل ${bad}` : 'نجح الكل'); process.exit(bad ? 1 : 0);
