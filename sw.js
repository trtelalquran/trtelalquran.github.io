/* عامل خدمة ترتيل (2026-11-28): تثبيت الموقع تطبيقًا يعمل بدون إنترنت.
   - الصفحات وملفات البيانات: من الشبكة أولًا (فيصل أي تحديث للموقع فورًا). وإن لم تصل كاملة خلال لحظة (الشبكة بطيئة، كأول فتح بعد
     تشغيل الجهاز) تُفتح النسخة المحفوظة فورًا، ويُحفظ الجديد في الخلفية للفتح التالي (2026-12-27). ومعها يعمل الموقع بلا إنترنت.
   - الملفات الثابتة (الخطوط والصور والسكربتات والمصحف): من المحفوظ فورًا ثم تُحدَّث في الخلفية.
   - التلاوات: لا يُخزَّن منها شيء تلقائيًا. ما يحفظه المستخدم (offline.js) يُشغَّل من الجهاز، مع دعم التقديم والتأخير (Range).
     وما لم يُحفظ يذهب للشبكة كما كان تمامًا (files.trtel.vip ثم cdn.trtel.vip ثم الأرشيف).
   - البث المباشر (radio.trtel.vip وlive.trtel.vip) لا يمر على التخزين أبدًا. */
const V = 'v14';
try { importScripts('prayer/core.js?v=1', 'prayer/events.js?v=2', 'wird/wird.js?v=3'); } catch (e) {}   // لحساب الصلاة ومواعيد الإشعارات عند وصول إشعار الخادم
// RUN ثابت الاسم: لا تضيع الصفحات التي زارها المستخدم عند كل تحديث لعامل الخدمة، وحجمه محدود بـ trim
const SHELL = 'trtel-shell-' + V, RUN = 'trtel-run-v3', AUDIO = 'trtel-audio-v1', KEEP = 'trtel-keep-v1';   // KEEP: المصحف المحفوظ بطلب المستخدم
const ARCH = 'https://archive.org/download/', SRV = 'https://files.trtel.vip/a/', CDN = 'https://cdn.trtel.vip/a/';
const CORE = ['./', 'index.html', 'offline.html', 'mushaf.html', 'surahs.html', 'reciters.html', 'manifest.webmanifest', 'offline.js', 'prayer/core.js?v=1', 'prayer/prayer.js?v=5', 'prayer/cities.json',
  'icon-192.png', 'icon-512.png', 'logo512.jpg?v=2', 'playlist.json', 'stations.json', 'lists.json', 'links.json',
  'mushaf/len.json', 'mushaf/meta.json', 'mushaf/uthmanic_hafs_v22.ttf'];

const BASE = new URL('./', self.location).href;
const abs = u => new URL(u, BASE).href;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => Promise.all(CORE.map(u => c.add(new Request(abs(u), { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('trtel-') && k !== SHELL && k !== RUN && k !== AUDIO && k !== KEEP).map(k => caches.delete(k))))
    .then(() => self.registration.navigationPreload && self.registration.navigationPreload.enable()).catch(() => {})   // يُطلب ملف الصفحة وعامل الخدمة ما زال يبدأ
    .then(() => self.clients.claim()).then(loadKeys).then(() => trim(true)));
});

/* مفاتيح التلاوات المحفوظة في الذاكرة: لنقرر فورًا هل نتدخل في طلب الصوت أم نتركه للشبكة كما هو */
let SAVED = null;
const loadKeys = () => caches.open(AUDIO).then(c => c.keys()).then(ks => { SAVED = new Set(ks.map(r => r.url)); }).catch(() => { SAVED = new Set(); });
loadKeys();
self.addEventListener('message', e => {
  const m = e.data || {};
  if (m.k === 'saved') { if (!SAVED) SAVED = new Set(); (m.add || []).forEach(u => SAVED.add(u)); (m.del || []).forEach(u => SAVED.delete(u)); }
  else if (m.k === 'reload') loadKeys();
  else if (m.k === 'warm' && Array.isArray(m.urls)) e.waitUntil(caches.open(RUN).then(c => Promise.all(m.urls.map(u => caches.match(u, { ignoreSearch: true }).then(r => r || c.add(u)).catch(() => {})))));
});

const audioKey = u => u.startsWith(SRV) ? ARCH + u.slice(SRV.length) : u.startsWith(CDN) ? ARCH + u.slice(CDN.length) : u.startsWith(ARCH) ? u : null;

async function serveAudio(req, key) {
  const c = await caches.open(AUDIO), r = await c.match(key);
  if (!r) return fetch(req);
  const size = +r.headers.get('content-length') || 0, type = r.headers.get('content-type') || 'audio/mpeg';
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  if (!range) { const b = await r.blob(); return new Response(b, { status: 200, headers: { 'Content-Type': type, 'Content-Length': b.size, 'Accept-Ranges': 'bytes' } }); }
  const blob = await r.blob(), n = blob.size || size;
  let a = range[1] === '' ? Math.max(0, n - (+range[2] || 0)) : +range[1], z = range[1] !== '' && range[2] !== '' ? Math.min(+range[2], n - 1) : n - 1;
  if (a >= n) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + n } });
  const part = blob.slice(a, z + 1);
  return new Response(part, { status: 206, statusText: 'Partial Content',
    headers: { 'Content-Type': type, 'Content-Length': part.size, 'Content-Range': `bytes ${a}-${z}/${n}`, 'Accept-Ranges': 'bytes' } });
}

// سقف للمحفوظ التلقائي (الصفحات والملفات الثابتة): عند تجاوزه يُحذف الأقدم. المحفوظ بطلب المستخدم (AUDIO وKEEP) لا يُمس.
const MAXRUN = 400; let puts = 0;
async function trim(force) {
  if (!force && ++puts % 40) return;
  try { const c = await caches.open(RUN), ks = await c.keys(); if (ks.length > MAXRUN) await Promise.all(ks.slice(0, ks.length - MAXRUN + 80).map(k => c.delete(k))); } catch (e) {}
}
const put = (name, key, r) => caches.open(name).then(c => c.put(key, r)).then(() => name === RUN && trim()).catch(() => {});
// رد جاء بعد تحويل (301) لا يقبله المتصفح جوابًا لطلب تنقل من المحفوظ: نعيد بناءه بلا علامة التحويل
const clean = r => !r.redirected ? r : r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers }));

const timeout = (p, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('timeout')), ms); p.then(v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); no(e); }); });
const pageKey = u => { const x = new URL(u); x.search = ''; x.hash = ''; if (x.pathname.endsWith('/')) x.pathname += 'index.html'; return x.href; };

async function fromCache(key) { return (await caches.match(key, { ignoreSearch: true })) || null; }

const PAGE_MS = 700, DATA_MS = 1500;   // أقصى انتظار للشبكة ما دامت عندنا نسخة
const whole = r => r.ok && r.type === 'basic' ? r.clone().arrayBuffer().then(() => r) : r;   // وصل الرد كله لا رأسه فقط
// أحدث نسخة محفوظة من الصفحة: قد تكون في المحفوظ عند التثبيت وفي محفوظ الزيارات معًا
async function savedPage(key) {
  const l = (await Promise.all([RUN, SHELL].map(n => caches.open(n).then(c => c.match(key)).catch(() => null)))).filter(Boolean);
  const at = r => Date.parse(r.headers.get('date')) || 0;
  return l.length ? l.sort((a, b) => at(b) - at(a))[0] : fromCache(key);
}
// الصفحات: الشبكة أولًا (مع مهلة قصيرة إن كانت عندنا نسخة)، ثم المحفوظ، ثم صفحة «تحميلاتي»
async function page(e) {
  const key = pageKey(e.request.url), saved = savedPage(key).catch(() => null);
  let keep;   // حفظ النسخة الجديدة يكتمل ولو فُتحت المحفوظة
  const net = Promise.resolve(e.preloadResponse).then(r => r || fetch(e.request), () => fetch(e.request)).then(r => { if (r.ok && r.type === 'basic') { const cp = r.clone(); keep = Promise.resolve(clean(cp)).then(x => put(RUN, key, x)); } return r; });
  e.waitUntil(net.then(() => keep).catch(() => {}));
  const have = await saved;
  try { return await (have ? timeout(net.then(whole), PAGE_MS) : net); }
  catch (err) {
    if (have) return clean(have);
    return (await fromCache(abs('offline.html'))) || new Response('<meta charset="utf-8"><p dir="rtl">لا يوجد اتصال بالإنترنت.</p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }
}
// البيانات المتغيرة (json): الشبكة أولًا ثم المحفوظ
async function data(e) {
  const h = await caches.match(e.request, { ignoreSearch: !new URL(e.request.url).search });
  const net = fetch(e.request).then(r => { if (r.ok) put(RUN, e.request, r.clone()); return r; });
  try { return await (h ? timeout(net.then(whole), DATA_MS) : net); }   // شبكة بطيئة: لا تعلق الصفحة ما دام عندنا نسخة
  catch (err) { if (h) { e.waitUntil(net.catch(() => {})); return h; } throw err; }
}
// الثابت: المحفوظ فورًا، ويُحدَّث في الخلفية
async function swr(e) {
  const h = await caches.match(e.request);
  const keep = /\/(mushaf|quran-tr)\//.test(new URL(e.request.url).pathname) && h && await caches.open(KEEP).then(c => c.match(e.request)).catch(() => null);
  const net = fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') put(keep ? KEEP : RUN, e.request, r.clone()); return r; });
  if (h) { e.waitUntil(net.catch(() => {})); return h; }
  try { return await net; }
  catch (err) { const o = await caches.match(e.request, { ignoreSearch: true }); if (o) return o; throw err; }   // نسخة أقدم من الملف نفسه أفضل من لا شيء
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = req.url;
  const ak = audioKey(u);
  if (ak) { // تلاوة: من الجهاز إن حُفظت، وإلا تُترك للشبكة كما هي
    if (SAVED && !SAVED.has(ak)) return;
    e.respondWith(serveAudio(req, ak).catch(() => fetch(req)));
    return;
  }
  const url = new URL(u);
  if (url.origin === self.location.origin) {
    if (req.mode === 'navigate') return e.respondWith(page(e));
    const p = url.pathname;
    if (/\.(mp3|m4a|aac|m3u|txt|xml)$/i.test(p)) return;                        // القوائم وروابط التحميل كما هي
    // ملفات المصحف والترجمات ثابتة (تتغير نادرًا): من المحفوظ فورًا
    if (/\/(mushaf|quran-tr)\//.test(p) || /\.(png|jpe?g|svg|ico|ttf|woff2?|webmanifest)$/i.test(p) || (/\.(js|css)$/i.test(p) && url.search)) return e.respondWith(swr(e));
    if (/\.(json|js|css|html)$/i.test(p)) return e.respondWith(data(e));
    return;
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') return e.respondWith(swr(e));
});

/* يُكتب المنجز لتأخذه الصفحة (wird/wird.js)، ويُحدَّث ما يقرؤه التذكير التالي إن بقي الموقع مغلقًا */
async function wirdDone(k) {
  if (!k) return; const c = await caches.open(KEEP), put = (u, o) => c.put(u, new Response(JSON.stringify(o), { headers: { 'Content-Type': 'application/json' } }));
  await put(self.TrtelWird.DONE, { to: k.done + 1, n: k.n, i: k.i, d: k.d });
  const s = await c.match('/__wird.json').then(r => r && r.json()).catch(() => null);
  if (s && s.kh && s.kh.done === k.done && s.kh.n === k.n && s.kh.d === k.d) { s.kh.done++; await put('/__wird.json', s); }
  (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).forEach(w => w.postMessage({ k: 'wird' }));
}

/* إشعار الأذان من الموقع (2026-12-04): الضغط عليه يفتح الموقع أو يعيد تبويبه المفتوح؛
   وإشعار فيه رابط (أذكار الصباح والمساء، آية الجمعة في المصحف) يفتح الرابط (2026-12-20) */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  let url = e.notification.data && e.notification.data.url;
  // زرّا التذكير بالورد (2026-12-28): «أتممت الورد» يسجّله بلا فتح الموقع، و«اقرأ» يفتح المصحف عند الورد
  if (e.action === 'done') return e.waitUntil(wirdDone(e.notification.data.kh));
  if (e.action === 'read' || e.action === 'rev') url = url.replace('wird=1', 'wird=' + e.action);
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const w = l.find(c => c.url.startsWith(BASE));
    if (!url) return w ? w.focus() : self.clients.openWindow(BASE);
    return w && w.navigate ? w.focus().then(c => c.navigate(url)).catch(() => self.clients.openWindow(url)) : self.clients.openWindow(url);
  }));
});

/* إشعارات خادم ترتيل والموقع مغلق: الرسالة بلا محتوى، فيحسب عامل الخدمة ما حان الآن من الأنواع التي فعّلها المستخدم
   (prayer/events.js، المواعيد نفسها التي يرسل بها الخادم) ويبني النص بلغة المستخدم من إعداده المحفوظ في /__prayer_push.json.
   الأذان (2026-12-04)، ومنذ 2026-12-20 أنواع التطبيق: أذكار الصباح والمساء، وفضائل القرآن، والمناسبات، وتذكير الختمة.
   ومنذ 2026-12-28 التذكير اليومي بالختمة والحفظ (d): ما بقي على المستخدم من /__wird.json الذي تكتبه الصفحة (wird/wird.js).
   الآيات بالرسم الإملائي (prayer/notif_web.json) لأنها خارج المصحف، والنصوص والترجمات من app/notif نفسها التي في التطبيق. */
const getJ = u => fetch(abs(u)).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(() => caches.match(abs(u), { ignoreSearch: true }).then(r => r ? r.json() : null)).catch(() => null);
const SURAH = ['الفاتحة','البقرة','آل عمران','النساء','المائدة','الأنعام','الأعراف','الأنفال','التوبة','يونس','هود','يوسف','الرعد','إبراهيم','الحجر','النحل','الإسراء','الكهف','مريم','طه','الأنبياء','الحج','المؤمنون','النور','الفرقان','الشعراء','النمل','القصص','العنكبوت','الروم','لقمان','السجدة','الأحزاب','سبأ','فاطر','يس','الصافات','ص','الزمر','غافر','فصلت','الشورى','الزخرف','الدخان','الجاثية','الأحقاف','محمد','الفتح','الحجرات','ق','الذاريات','الطور','النجم','القمر','الرحمن','الواقعة','الحديد','المجادلة','الحشر','الممتحنة','الصف','الجمعة','المنافقون','التغابن','الطلاق','التحريم','الملك','القلم','الحاقة','المعارج','نوح','الجن','المزمل','المدثر','القيامة','الإنسان','المرسلات','النبأ','النازعات','عبس','التكوير','الانفطار','المطففين','الانشقاق','البروج','الطارق','الأعلى','الغاشية','الفجر','البلد','الشمس','الليل','الضحى','الشرح','التين','العلق','القدر','البينة','الزلزلة','العاديات','التكاثر','العصر','الهمزة','الفيل','قريش','الماعون','الكوثر','الكافرون','النصر','المسد','الإخلاص','الفلق','الناس'];
async function pushNote(cfg, ev, now) {
  const ar = cfg.lang === 'ar', icon = { icon: 'icon-192.png', badge: 'icon-192.png', lang: cfg.lang || 'ar', dir: cfg.dir || 'rtl' };
  if (ev.k === 'p') {
    let time = '';
    try { time = new Intl.DateTimeFormat(cfg.loc, { timeZone: cfg.tz, hour: cfg.h24 ? '2-digit' : 'numeric', minute: '2-digit', hour12: !cfg.h24 }).format(new Date(ev.at)); } catch (err) {}
    return [cfg.title.replace('{p}', cfg.names[ev.p]), { body: [time, cfg.city].filter(Boolean).join(' · '), tag: 'trtel-prayer', renotify: true, ...icon }];
  }
  if (ev.k === 'k') {
    if (!cfg.kh || !cfg.khT) return null;
    return [cfg.khT, { body: cfg.khL.replace('{s}', cfg.kh.s) + (cfg.kh.r ? '\n' + cfg.kh.r : ''), tag: 'trtel-khatma', data: { url: cfg.home }, ...icon }];
  }
  if (ev.k === 'd') {
    const s = await caches.open(KEEP).then(c => c.match('/__wird.json')).then(r => r.json());
    const more = ev.dt !== cfg.dt, w = more && (s.x.xm || []).find(x => x[0] === ev.dt), l = self.TrtelWird.lines(s, self.TrtelWird.today(), s.x, w ? w[1] : 0);   // more: وقت مضاف، ومن أتم ما فيه يُغلق إشعاره فورًا
    return [s.x.t, { body: l.length ? l.join('\n') : s.x.ok, silent: !l.length, tag: 'trtel-wird', renotify: l.length > 0, actions: self.TrtelWird.acts(s, self.TrtelWird.today(), s.x, w ? w[1] : 0), data: { url: s.x.u, kh: s.kh }, ...icon }, more && !l.length];   // المتصفح يلزم بإشعار لكل رسالة، فمن أتم ما عليه يصله سطر صامت
  }
  const [L, X, W] = await Promise.all([getJ('app/notif/' + (cfg.code || 'ar') + '.json'), getJ('app/notif/index.json'), getJ('prayer/notif_web.json')]);
  if (!L || !X || !W) return null;
  const range = e => e[1] === e[2] ? '' + e[1] : e[1] + '-' + e[2];
  // الآية بالرسم الإملائي، ثم مرجعها بالعربية، أو ترجمة معناها ثم المرجع والمصدر لغير العربية
  const verse = (text, s, rg, tr) => '﴿' + text + '﴾\n' + (ar ? '[' + SURAH[s - 1] + ': ' + rg + ']'
    : (tr ? tr + '\n' : '') + '[' + ((cfg.sn && cfg.sn[s - 1]) || '') + ' ' + s + ':' + rg + ']' + (tr && L.qsrc ? ' · ' + L.qsrc : ''));
  const brand = cfg.brand || 'ترتيل';
  if (ev.k === 'a') {
    const k = ev.w === 'm' ? 0 : 1, pool = X.adh.map((e, i) => i).filter(i => ar || (!X.adh[i][4] && L.adhq && L.adhq[i]));
    if (!pool.length) return null;
    const i = pool[((ev.d * 2 + k) % pool.length + pool.length) % pool.length], e = X.adh[i];
    return [(L.adh && L.adh[k]) || (k ? 'أذكار المساء' : 'أذكار الصباح'), { body: verse(W.adh[i], e[0], range(e), L.adhq && L.adhq[i]), tag: 'trtel-adh', data: { url: cfg.home + '?adh=' + ev.w }, ...icon }];
  }
  if (ev.k === 'g' && ev.w === 'fri') {
    let i = Math.floor(ev.d / 7) % X.qv.length; const h = self.TrtelEvents.hijriOf(ev.d);
    if (h[1] === 9 && h[2] <= 7) X.qv.forEach((e, j) => { if (e[0] === 2 && e[1] === 185) i = j; });   // أول جمعة من رمضان: آية شهر رمضان
    const e = X.qv[i];
    return [brand, { body: verse(W.qv[i], e[0], range(e), L.q && L.q[i]), tag: 'trtel-weekly', data: { url: BASE + 'mushaf.html#s=' + e[0] + '&a=' + e[1] }, ...icon }];
  }
  if (ev.k === 'g') return [brand, { body: verse(W.salah, 33, '56', L.salah), tag: 'trtel-weekly', data: { url: BASE + 'mushaf.html#s=33&a=56' }, ...icon }];
  // المناسبات: نفس نصوص التطبيق، و<b> حول «حسب تقويم أم القرى» يُزال (الإشعار نص بلا تنسيق)
  const x = ev.x || {}, loc = cfg.loc || 'ar-u-nu-latn';
  const wd = d => { try { return new Intl.DateTimeFormat(loc, { weekday: 'long', timeZone: 'UTC' }).format(new Date(d * 86400000 + 43200000)); } catch (err) { return ''; } };
  const dd = (d, n) => ar ? wd(d) + ' ' + n + ' ذي الحجة' : (() => { try { return new Intl.DateTimeFormat(loc, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(d * 86400000 + 43200000)); } catch (err) { return wd(d); } })();
  const t = (k, o) => { let s = (L.t[k] || ''); Object.keys(o || {}).forEach(n => { s = s.split('{' + n + '}').join(o[n]); }); return s.replace(/<\/?b>/g, ''); };
  const hd = k => { const a = L.h && L.h[k]; return a ? a[0] + (a[1] ? ' ' + a[1] : '') : ''; };
  const y = String(x.hy || ''), day = x.start != null ? wd(x.start) : '';
  let parts;
  switch (x.w) {
    case 'ramSeen': parts = [t('nRamSeen', { day, year: y }), t('nRamDua')]; break;
    case 'shaban': parts = [t('nShaban', { day, year: y }), hd('shaban')]; break;
    case 'ramUQ': parts = [t('nRamUQ', { year: y })]; break;
    case 'ashr': { const A = ar ? L : await getJ('app/notif/ar.json'); parts = [A && A.t.nAfw, ar ? '' : t('nAfw'), hd('ashr')]; break; }
    case 'fitrSeen': parts = [t('nFitrSeen', { day, year: y }), t('nEid')]; break;
    case 'fitrNot': parts = [t('nFitrNot', { day, year: y }), hd('fitr')]; break;
    case 'eid': parts = [t('nEid')]; break;
    case 'fitrUQ': parts = [t('nFitrUQ')]; break;
    case 'adhaUQ': parts = [t('nAdhaUQ')]; break;
    case 'hijja': parts = [t('nHijja', { arafah: dd(x.start + 8, 9), adha: dd(x.start + 9, 10) }), ar ? '﴿' + W.fajr + '﴾ [الفجر: 1-2]' : (L.fajr ? '﴿' + W.fajr + '﴾\n' + L.fajr + ' [89:1-2]' + (L.qsrc ? ' · ' + L.qsrc : '') : '')]; break;
    case 'arafah': parts = [hd('arafah')]; break;
    default: return null;
  }
  const body = parts.filter(Boolean).join('\n');
  return body ? [brand, { body, tag: 'trtel-' + ev.id, data: { url: cfg.home }, ...icon }] : null;
}
self.addEventListener('push', e => {
  e.waitUntil(caches.open(KEEP).then(c => c.match('/__prayer_push.json')).then(r => r ? r.json() : null).catch(() => null).then(async cfg => {
    const now = Date.now(), show = n => n && self.registration.showNotification(n[0], n[1]).then(() => n[2] && self.registration.getNotifications({ tag: n[1].tag }).then(l => l.forEach(x => x.close())));
    if (!cfg) return show(['ترتيل', { icon: 'icon-192.png', badge: 'icon-192.png' }]);
    // الإعداد القديم (قبل 2026-12-20) فيه on للأذان فقط
    const kinds = typeof cfg.k === 'string' ? cfg.k : (cfg.on ? 'p' : '');
    if (!kinds || !self.TrtelEvents) return;   // أوقفه المستخدم وما زال الاشتراك قائمًا لحظة الإيقاف
    const moon = kinds.includes('e') ? ((await getJ('app/moon.json')) || {}).m || {} : {};
    let evs = [];
    try { evs = self.TrtelEvents.list({ place: cfg, now, kinds, hj: cfg.hj, moon, ds: [cfg.dt, ...(cfg.dx || [])].map(t => [t, cfg.dz]) }).filter(v => v.k === 'd' ? now > v.at - 15 * 60000 && now < v.until : Math.abs(v.at - now) < 15 * 60000); } catch (err) {}
    // التذكير اليومي: واحد فقط، وهو آخر ما حان (الأوقات قد تتقارب ربع ساعة)
    const ds = evs.filter(v => v.k === 'd').sort((a, b) => a.at - b.at), d1 = ds.filter(v => v.at <= now + 120000).pop() || ds[0];
    evs = evs.filter(v => v.k !== 'd' || v === d1);
    const notes = (await Promise.all(evs.map(v => pushNote(cfg, v, now).catch(() => null)))).filter(Boolean);
    // لا بد من إشعار ظاهر لكل رسالة (وإلا أظهر المتصفح إشعارًا عامًا): إن لم يُطابق شيء (ساعة الجهاز مختلفة) فإشعار باسم ترتيل كما كان
    return notes.length ? Promise.all(notes.map(show)) : show([cfg.brand || 'ترتيل', { icon: 'icon-192.png', badge: 'icon-192.png' }]);
  }));
});
