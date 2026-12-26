// جزء عمّ للأطفال (2026-12-21): السور، والاستماع والترديد والتسميع، والنجوم، وإعدادات الوالدين خلف بوابة.
// لا شبكة إلا لتلاوة الآية وقائمة روابطها، ولا تخزين إلا ما يحفظه الوالدان، والتقدم في هذا الجهاز فقط.
(() => {
'use strict';
const $ = id => document.getElementById(id);
const N = window.Amma || null;              // جسر أندرويد (MainActivity)، غائب في المتصفح
const TV = !!(N && N.isTv && N.isTv());      // التلفاز: tv.css وtv.js يُحمّلان فيه فقط (2026-12-25)
const LOCAL = window.AMMA_LOCAL || 'https://appassets.androidplatform.net/audio/';   // نسخة الويب تحفظ في المتصفح (web/web.js)
const LANGS = ['ar','am','az','bg','bn','bs','de','el','en','es','fa','fr','ha','he','hi','hr','id','it','ja','kk','ko',
  'mk','ml','ms','nl','ps','pt','ro','ru','so','sq','sr','sv','sw','ta','te','th','tl','tr','uk','ur','uz','vi','zh'];
const RTL = new Set(['ar','fa','he','ps','ur']);
const PALETTE = [['#bfe6ff','#8cc6ea'],['#9be3c4','#6cc39f'],['#ffd0a8','#ecaa75'],['#cdb8ff','#a690e6'],['#ffe68a','#e3c255'],['#ffc2d8','#e897b5'],['#a6e6ef','#73c6d2']];
const PAUSE = {s: .7, m: 1.1, l: 1.6};
const store = {
  get(k, d) { try { const v = localStorage.getItem('amma.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('amma.' + k, JSON.stringify(v)); } catch {} },
};
const prefs = Object.assign({lang: null, rep: 3, pause: 'm', meaning: true, qs: 1, rec: null}, store.get('prefs', {}));
let prog = store.get('prog', {});                      // {سورة: [استماع، ترديد، تسميع]}
let Q, AUD, NAMES = {}, TIMES = {}, T = {}, EN = {}, M = null;
let S = null, cur = 0, mode = 'listen', run = 0, playing = false, finished = false, revealed = new Set(), seen = new Set();
const aud = $('aud');

const pad = n => String(n).padStart(3, '0');
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const t = k => T[k] ?? EN[k] ?? k;
const json = p => fetch(p).then(r => { if (!r.ok) throw new Error(p); return r.json(); });
const sleep = ms => new Promise(r => setTimeout(r, ms));

function pickLang() {
  // نسخة الويب: ‎?lang=xx يفتح بتلك اللغة (ثم يُزال من العنوان ليبقى اختيار الإعدادات)، والزواحف تبقى على العربية لغة الرابط الأساسي
  const q = new URLSearchParams(location.search).get('lang');
  if (q && LANGS.includes(q)) { history.replaceState(null, '', location.pathname + location.hash); return q; }
  if (prefs.lang && LANGS.includes(prefs.lang)) return prefs.lang;
  if (/bot|crawl|spider|slurp|google|bing|yandex|baidu|lighthouse|preview/i.test(navigator.userAgent)) return 'ar';
  for (const l of (navigator.languages || [navigator.language || 'en'])) {
    const b = String(l).slice(0, 2).toLowerCase();
    if (LANGS.includes(b)) return b;
    if (l === 'fil') return 'tl';
  }
  return 'en';
}

async function loadLang(lang) {
  prefs.lang = lang; store.set('prefs', prefs);
  EN = await json('i18n/en.json');
  T = lang === 'en' ? EN : await json(`i18n/${lang}.json`).catch(() => ({}));
  M = await json(`data/m/${lang}.json`).catch(() => null);
  const dir = RTL.has(lang) ? 'rtl' : 'ltr';
  document.documentElement.lang = lang; document.documentElement.dir = dir;
  document.title = t('app');
  $('appTitle').textContent = t('app');
  $('parentsBtn').setAttribute('aria-label', t('parents'));
  $('backBtn').setAttribute('aria-label', t('back_home'));
  $('setBack').setAttribute('aria-label', t('back_home'));
  $('prevBtn').setAttribute('aria-label', t('prev'));
  $('nextBtn').setAttribute('aria-label', t('next'));
  $('playBtn').setAttribute('aria-label', t('listen'));
  $('meaningLbl').textContent = t('meaning');
  document.querySelectorAll('.mode').forEach(b => b.querySelector('.lbl').textContent = t(b.dataset.mode));
  $('gateClose').textContent = t('close');
  $('cheerAgain').textContent = t('again');
  $('cheerHome').textContent = t('back_home');
  document.documentElement.style.setProperty('--qs', prefs.qs);
  setPlaying(false);
}

// عدد الآيات بصيغة الجمع الصحيحة للغة: ayahs_<one|two|few|many> إن وُجدت وإلا ayahs
function ayahCount(n) {
  let cat = 'other'; try { cat = new Intl.PluralRules(prefs.lang).select(n); } catch {}
  const s = T['ayahs_' + cat] || t('ayahs');
  return s.includes('{n}') ? s.replace('{n}', n) : `${n} ${s}`;
}
const sName = s => (prefs.lang === 'ar' ? '' : (NAMES[prefs.lang]?.[s.n - 1] || s.en));
const stars = n => prog[n] || [0, 0, 0];

function renderHome() {
  const g = $('grid'); g.innerHTML = '';
  let total = 0;
  // الفاتحة ثم من الناس إلى النبأ، ترتيب الحفظ للصغار (طلب المالك 2026-12-22)
  [Q.s[0], ...Q.s.slice(1).reverse()].forEach((s, i) => {
    const st = stars(s.n); total += st.filter(Boolean).length;
    const [c, d] = PALETTE[i % PALETTE.length];
    const b = document.createElement('button');
    b.className = s.n === 1 ? 'tile hero' : 'tile'; b.style.setProperty('--c', c); b.style.setProperty('--d', d);
    b.innerHTML = `<span class="num">${s.n}</span><span class="ar">${esc(s.ar)}</span><span class="tr">${esc(sName(s))}</span>` +
      `<span class="st">${st.map(x => `<i class="${x ? 'on' : ''}">★</i>`).join('')}</span>`;
    b.setAttribute('aria-label', `${t('surah')} ${s.ar} ${sName(s)}, ${st.filter(Boolean).length}/3 ★`);
    b.onclick = () => openSurah(s);
    g.appendChild(b);
  });
  $('starCount').textContent = total; $('starMax').textContent = ' / ' + Q.s.length * 3;
}

function show(id) {
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === id));
  window.scrollTo(0, 0);
}

/* ===== السورة ===== */
function openSurah(s) {
  offClose(); stop(); S = s; cur = 0; finished = false; revealed = new Set(); seen = new Set(); openMeaning(false);
  $('sName').textContent = (prefs.lang === 'ar' ? t('surah') + ' ' : '') + s.ar;
  $('sSub').textContent = [sName(s), ayahCount(s.a.length)].filter(Boolean).join(' · ');
  $('bsm').textContent = s.n === 1 || s.n === 9 ? '' : Q.bsm;
  setMode(stars(s.n)[0] ? (stars(s.n)[1] ? 'recite' : 'repeat') : 'listen', true);
  refreshDl();
  show('surah'); drawAyah();       // بعد الإظهار ليُقاس حجم الآية
}

function drawAyah() {
  const a = S.a[cur];
  const el = $('ayah');
  // كل كلمة عنصر مستقل لتلوينها مع التلاوة
  el.innerHTML = a.split(' ').map(w => `<span class="w">${esc(w)}</span>`).join(' ') + ` <span class="an">${arNum(cur + 1)}</span>`;
  el.classList.remove('live', 'kids');
  const hide = mode === 'recite' && !revealed.has(cur);
  el.hidden = hide; $('recall').hidden = !hide; $('recallText').textContent = t('recite_hint');
  $('revealBtn').hidden = !hide; $('revealBtn').textContent = t('show_ayah');
  const d = $('dots'); d.innerHTML = '';
  S.a.forEach((_, i) => {
    const b = document.createElement('button');
    b.className = (i === cur ? 'cur ' : '') + (seen.has(i) ? 'done' : '');
    b.setAttribute('aria-label', String(i + 1));
    b.onclick = () => goTo(i);
    d.appendChild(b);
  });
  const m = meaningOf(S.n, cur);
  $('meaning').hidden = hide || !(prefs.meaning && m);       // لا يظهر المعنى والطفل يسمّع من حفظه
  if (m) $('meaningText').innerHTML = m;
  $('meaning').dir = RTL.has(prefs.lang) ? 'rtl' : 'ltr';
  fitAyah();
}
function goTo(i) { stop(); finished = false; cur = i; drawAyah(); }

// أكبر خط تسعه البطاقة؛ فإن لم تسعها الآية بأصغر خط مقروء مُرّرت مع الكلمة المقروءة
function fitAyah() {
  const card = $('card'), el = $('ayah'); if (el.hidden) return;
  let px = Math.round((TV ? 72 : Math.min(112, Math.max(38, card.clientWidth / 11))) * prefs.qs);      // الشاشة الواسعة تبدأ بخط أكبر
  for (; px >= 22; px -= 2) { el.style.fontSize = px + 'px'; if (card.scrollHeight <= card.clientHeight) break; }
  card.scrollTop = 0;
}
function openMeaning(on) { $('meaning').classList.toggle('open', on); $('meaning').setAttribute('aria-expanded', String(on)); if (S) fitAyah(); }

// علامة الآية ﴿١﴾ بالأرقام العربية داخل النص العثماني فقط
const arNum = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
function meaningOf(s, i) {
  const v = M?.s[s]?.[i]; if (!v) return '';
  return esc(v).replace(/_([^_]+)_/g, '<em>$1</em>');
}

function setMode(m, quiet) {
  mode = m; if (!quiet) stop();
  document.querySelectorAll('.mode').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  if (S) drawAyah();
}

/* ===== تلوين الكلمة مع التلاوة (توقيت الكلمات في data/times.json) ===== */
// لكل آية مقاطع: [أول كلمة، 0 القارئ أو 1 الأطفال، بداية كل كلمة…، نهاية المقطع] بأجزاء المئة من الثانية
let raf = 0;
function wordAt(segs, cs) {
  let hit = null;
  for (const g of segs) {
    if (cs < g[2]) break;
    let k = 2; while (k < g.length - 2 && cs >= g[k + 1]) k++;
    hit = {w: g[0] + k - 2, kids: g[1] === 1, from: g[0], off: cs >= g[g.length - 1]};
  }
  return hit;
}
function follow() {
  cancelAnimationFrame(raf);
  const segs = TIMES[REC().id]?.[S.n]?.[cur]; if (!segs) return;
  const el = $('ayah'), ws = el.querySelectorAll('.w'); let last = '';
  el.classList.add('live');
  const step = () => {
    const h = wordAt(segs, aud.currentTime * 100), key = h ? h.w + '|' + h.kids + '|' + h.off : '';
    if (key !== last) {
      last = key; el.classList.toggle('kids', !!h?.kids);
      ws.forEach((x, i) => {
        x.classList.toggle('now', !!h && !h.off && i === h.w);
        x.classList.toggle('read', !!h && (i < h.w || (h.off && i === h.w)));
      });
      const c = $('card');
      if (h && c.scrollHeight > c.clientHeight) c.scrollTop = ws[h.w].offsetTop - c.clientHeight / 2;
    }
    raf = requestAnimationFrame(step);
  };
  step();
}
function unfollow() {
  cancelAnimationFrame(raf); raf = 0;
  $('ayah').classList.remove('live', 'kids');
  $('ayah').querySelectorAll('.w').forEach(x => x.classList.remove('now', 'read'));
}

/* ===== التشغيل ===== */
// القارئ المختار (المنشاوي مع الأطفال أو الحصري المعلم)
const REC = () => AUD.reciters.find(r => r.id === prefs.rec) || AUD.reciters.find(r => r.id === AUD.default) || AUD.reciters[0];
/* مصادر الصوت وترتيبها من الموقع، فتتغير بلا تحديث للتطبيق (طلب المالك 2026-12-22).
   الأولوية: آخر نسخة سليمة محفوظة، ثم المضمّنة في audio.json. الطلب رابط الملف فقط بلا أي بيانات. */
const SRC_URL = 'https://trtel.vip/app/audio-sources.json', SRC_EVERY = 6 * 3600e3, SRC_RETRY = 600e3;
let srcTried = 0;
const okUrls = l => Array.isArray(l) && l.length > 0 &&
  l.every(u => typeof u === 'string' && u.startsWith('https://') && u.includes('{s}') && u.includes('{a}'));
function okSet(x) {
  return !!x && okUrls(x.urls) && (x.only == null || (typeof x.only === 'object' && Object.values(x.only).every(okUrls)));
}
function urlsOf(r) {
  const set = store.get('sources', null)?.set;
  if (!okSet(set)) return r.urls;
  return ((Object.prototype.hasOwnProperty.call(set.only || {}, r.folder) && set.only[r.folder]) || set.urls).map(u => u.split('{folder}').join(r.folder));
}
// يعيد true إن تغيّرت القائمة؛ وأي رد غير سليم يُهمل كله ويبقى ما قبله
async function readSources(force) {
  const now = Date.now(), old = store.get('sources', null);
  if (force ? now - srcTried < SRC_RETRY : old && now - old.at < SRC_EVERY && now >= old.at) return false;
  if (force) srcTried = now;
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 5000);
  try {
    const res = await fetch(SRC_URL, {signal: ctl.signal, cache: 'no-cache', credentials: 'omit', referrerPolicy: 'no-referrer'});
    if (res.status !== 200) return false;
    const j = await res.json(), x = j?.sets?.everyayah;
    if (j.v !== 1 || !okSet(x)) return false;
    const before = JSON.stringify(AUD.reciters.map(urlsOf));
    store.set('sources', {at: now, set: {urls: x.urls, only: x.only || {}}});
    if (JSON.stringify(AUD.reciters.map(urlsOf)) === before) return false;
    Object.assign(backup, {level: 0, until: 0, fails: 0, stalls: []});
    return true;
  } catch { return false; } finally { clearTimeout(timer); }
}

// المحفوظ أولًا، ثم المصدر الأساسي، ثم نسخة ترتيل الاحتياطية (لا اعتماد على مصدر واحد)
function srcsOf(s, a) {
  const r = REC();
  if (s === 1) return [`audio/${r.id}/${pad(s)}${pad(a)}.mp3`];       // الفاتحة مضمّنة في التطبيق
  if (N && N.has(r.id, s)) return [`${LOCAL}${r.id}/${pad(s)}${pad(a)}.mp3`];
  return urlsOf(r).map(u => u.replace('{s}', pad(s)).replace('{a}', pad(a)));
}
// عند عطل المصدر الأساسي أو بطئه يُكمل من النسخة الاحتياطية من الموضع نفسه، ثم يُعاد للأساسي بعد 10 دقائق ثم 20 ثم 40.
// البطء ينقل من الأساسي فقط: إن كان من إنترنت المستخدم فلا فائدة من التنقل ذهابًا وإيابًا (2026-12-22)
const SLOW_MS = 8000, STALL_WINDOW = 180000;
// صوت من الشبكة لم يتقدم خلال هذه المدة: يُفحص الاتصال نفسه، فتظهر شاشة الانقطاع خلال ثوانٍ لا بعد مهلة المشغّل (ملاحظة المالك 2026-12-27)
const IDLE_MS = 900, RECHECK_MS = 5000;
const backup = {level: 0, until: 0, fails: 0, stalls: []};
function useBackup(level) {
  if (Date.now() > backup.until) backup.until = Date.now() + [10, 20, 40][Math.min(backup.fails++, 2)] * 60000;
  backup.level = level; backup.stalls = [];
}
// إن فشلت كل المصادر تُقرأ القائمة من الموقع فورًا، وتُعاد المحاولة مرة واحدة إن تغيّرت
async function playAyah(token) {
  try { return await playOne(token); } catch (e) {
    if (e === 'stop' || e === 'offline' || e.name === 'NotAllowedError' || token !== run) throw e;
    if (!await reachable()) throw token === run ? 'offline' : 'stop';     // لا انتظار لقائمة المصادر بلا شبكة
    if (token !== run) throw 'stop';
    if (!await readSources(true) || token !== run) throw token === run ? e : 'stop';
    return playOne(token);
  }
}

// مهلة الطفل في «ردّد معي» (بالثواني) بطول قراءة الشيخ وحدها، لا بطول الملف: فيه ترديد الأطفال أو صمت بطول الآية.
// وcut نهاية القراءة عند الحصري: يبدأ دور الطفل عندها لا بعد الصمت (ملاحظة المالك 2026-12-27)
function turnOf(d) {
  const segs = TIMES[REC().id]?.[S.n]?.[cur] || [], own = segs.filter(g => g[1] === 0);
  const read = own.reduce((x, g) => x + g[g.length - 1] - g[2], 0) / 100 || d / 2;
  return Math.min(Math.max(read * PAUSE[prefs.pause] + 1, 3), 30);
}
function cutOf() {
  const segs = TIMES[REC().id]?.[S.n]?.[cur];
  if (mode !== 'repeat' || !segs || segs.some(g => g[1] === 1)) return Infinity;
  const g = segs[segs.length - 1]; return g[g.length - 1] / 100 + CUT_TAIL;
}
const CUT_TAIL = .4;

function playOne(token) {
  const list = srcsOf(S.n, cur + 1);
  const k = Date.now() < backup.until ? backup.level % list.length : 0;
  const order = [...list.slice(k), ...list.slice(0, k)];
  const remote = list[0].startsWith('https:') && !list[0].startsWith(LOCAL);
  let timer = 0;
  return new Promise((res, rej) => {
    let checked = 0, checking = false;
    const loaded = () => aud.readyState + (aud.buffered.length ? aud.buffered.end(aud.buffered.length - 1) : 0);
    const checkNet = async () => {
      if (checking || Date.now() - checked < RECHECK_MS) return;
      checking = true;
      const at = pos, had = loaded(), ok = await reachable();
      checking = false; checked = Date.now();
      if (ok || token !== run || settled || pos !== at || loaded() > had) return;    // وصل شيء أثناء الفحص: الشبكة بطيئة لا مقطوعة
      aud.pause(); done(false, 'offline');
    };
    let settled = false, i = 0, src = '', pos = 0, moved = Date.now(), starved = false;
    const done = (ok, why) => { settled = true; aud.onended = aud.onerror = aud.onplaying = aud.onwaiting = aud.ontimeupdate = null; ok ? res(aud.duration || 3) : rej(why || new Error('audio')); };
    const primary = () => list.length > 1 && src === list[0];
    const tryNext = () => {
      if (i >= order.length) return done(false);
      if (src && list.length > 1) useBackup(list.indexOf(order[i]));
      src = order[i++]; moved = Date.now(); starved = false;
      const from = pos;
      aud.src = src;
      aud.onloadedmetadata = from ? () => { aud.onloadedmetadata = null; aud.currentTime = from; } : null;
      aud.play().catch(e => { if (e && e.name === 'NotAllowedError') done(false); });
    };
    aud.onplaying = () => { if (!raf) follow(); starved = false; };
    aud.onended = () => { if (primary() && Date.now() > backup.until) backup.fails = 0; done(true); };
    aud.onerror = tryNext;
    const cut = cutOf();
    aud.ontimeupdate = () => { if (token === run && aud.currentTime >= cut) { aud.pause(); aud.onended(); } };
    aud.onwaiting = () => {                  // توقف بعد بدء الصوت؛ وقفتان خلال 3 دقائق تكفيان للانتقال
      if (starved || !pos || !primary()) return;
      starved = true; const now = Date.now();
      backup.stalls = backup.stalls.filter(x => now - x < STALL_WINDOW).concat(now);
      if (backup.stalls.length >= 2 && i < order.length) tryNext();
    };
    timer = setInterval(() => {
      if (token !== run) return clearInterval(timer);
      if (aud.currentTime > pos + .05) { pos = aud.currentTime; moved = Date.now(); }
      else if (primary() && i < order.length && Date.now() - moved > SLOW_MS) tryNext();
      if (remote && !settled && Date.now() - moved > IDLE_MS) checkNet();
    }, 500);
    $('card').classList.add('playing');
    tryNext();
    if (remote && noNet()) checkNet();
  }).finally(() => { clearInterval(timer); if (token === run) { unfollow(); $('card').classList.remove('playing'); } }).then(d => { if (token !== run) throw 'stop'; return d; });
}

const MIC = '<svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-6a3.5 3.5 0 0 0-7 0v6A3.5 3.5 0 0 0 12 15m6.5-3.5a6.5 6.5 0 0 1-5.5 6.42V21h-2v-3.08a6.5 6.5 0 0 1-5.5-6.42h2a4.5 4.5 0 0 0 9 0z"/></svg>';
const ICON = {listen: '▶', repeat: '↻', recite: MIC};
// الشاشة تبقى مضيئة ما دامت التلاوة أو مهلة الترديد جارية (2026-12-25)، وتعود لمهلة الجهاز عند أي توقف. بلا إذن.
function awake(on) { try { if (N && N.keepAwake) N.keepAwake(on); else if (window.ammaAwake) window.ammaAwake(on); } catch (e) {} }
function setPlaying(p) {
  if (p !== playing) awake(p);
  playing = p; $('playIc').textContent = p ? '❚❚' : '▶';
  document.querySelectorAll('.mode').forEach(b => b.querySelector('.ic').innerHTML = p && b.dataset.mode === mode ? '❚❚' : ICON[b.dataset.mode]);
}
function stop() { run++; aud.pause(); setPlaying(false); $('turn').hidden = true; $('card').classList.remove('turn-on', 'playing'); unfollow(); }

async function start() {
  if (finished) { finished = false; cur = 0; seen = new Set(); revealed = new Set(); drawAyah(); }   // من البداية بعد الختام
  const token = ++run; setPlaying(true);
  try {
    if (mode === 'recite') {           // التسميع: الطفل يقرأ ثم يُظهر الآية ويسمعها للتأكد
      revealed.add(cur); drawAyah(); await playAyah(token); seen.add(cur);
      if (revealed.size === S.a.length) { finished = true; award(2); }
      else if (cur < S.a.length - 1) { cur++; drawAyah(); }
      return;
    }
    while (cur < S.a.length) {
      const reps = mode === 'repeat' ? prefs.rep : 1;
      for (let r = 0; r < reps; r++) {
        const d = await playAyah(token);
        if (mode === 'repeat') {          // مهلة ليردد الطفل
          $('turn').hidden = false; $('turnText').textContent = t('your_turn'); $('card').classList.add('turn-on');
          await sleep(turnOf(d) * 1000);
          $('turn').hidden = true; $('card').classList.remove('turn-on');
          if (token !== run) throw 'stop';
        }
      }
      seen.add(cur);
      if (cur === S.a.length - 1) break;
      cur++; drawAyah();
    }
    drawAyah(); finished = true;
    if (seen.size === S.a.length) award(mode === 'repeat' ? 1 : 0);
  } catch (e) {
    if (e !== 'stop' && token === run) offline(start, e === 'offline');
  } finally { if (token === run) setPlaying(false); }
}

function award(k) {
  const st = stars(S.n).slice(); const fresh = !st[k]; st[k] = 1; prog[S.n] = st; store.set('prog', prog);
  $('cheerTitle').textContent = t('well_done');
  $('cheerText').textContent = (fresh ? t('got_star') + ': ' : '') + t(['star_listen', 'star_repeat', 'star_recite'][k]);
  $('cheer').hidden = false;
}

/* ===== شاشة انقطاع الإنترنت (2026-12-24) =====
   تظهر بعد فشل كل المصادر فعلًا، وتعيد المحاولة وحدها عند رجوع الشبكة وبعد 3 ثم 6 ثم 12 ثم كل 30 ثانية
   ما دامت أمام الطفل، ثم تكمل ما طلبه. المحفوظ والرجوع والإعدادات تبقى تعمل. */
const OFF_WAIT = [3, 6, 12, 30];
let offThen = null, offT = 0, offN = 0, offAyat = null;
// آية من فضائل القرآن (قائمة ترتيل)، تتغير كل 5 ساعات من ساعة الجهاز، وتُقرأ عند ظهور الشاشة فقط.
// الآية التي لا يسعها المكان تُتخطى إلى التي بعدها، ولا تُقصّ آية.
async function offAyah() {
  offAyat = offAyat || await json('data/offline-ayat.json').catch(() => []);
  const n = offAyat.length, box = $('offline');
  let k = Math.floor(Date.now() / 18e6) % (n || 1);
  for (let i = 0; i < n; i++, k = (k + 1) % n) {
    const e = offAyat[k];
    $('offAyah').textContent = e.u; $('offAyah').setAttribute('aria-label', e.i);
    $('offRef').textContent = `[${e.n}: ${e.a === e.b ? e.a : e.a + '-' + e.b}]`;
    if (box.scrollHeight <= box.clientHeight + 1) return;
  }
}
// الجهاز بلا أي شبكة؟ في التطبيق من الجسر (onLine في WebView يبقى صحيحًا دائمًا بلا إذن حالة الشبكة)
function noNet() { try { return navigator.onLine === false || !!(N && N.hasNet && !N.hasNet()); } catch (e) { return false; } }
async function reachable() {             // هل يصل أي مصدر؟ طلب صغير بلا قراءة للمحتوى
  if (navigator.onLine === false) return false;
  const wait = noNet() ? 800 : 3500;
  const urls = urlsOf(REC()).map(u => u.replace('{s}', pad(S.n)).replace('{a}', pad(cur + 1)));
  const one = u => { const c = new AbortController(), k = setTimeout(() => c.abort(), wait);
    return fetch(u, {method: 'HEAD', mode: 'no-cors', cache: 'no-store', signal: c.signal}).finally(() => clearTimeout(k)); };
  try { await Promise.any(urls.map(one)); return true; } catch (e) { return false; }
}
async function offline(then, sure) {      // sure: فُحص الاتصال قبل قليل فلا يُعاد
  if (!S || (!sure && await reachable())) return toast(t('no_net'));     // الشبكة سليمة والعطل في غيرها: الرسالة القصيرة
  if (!$('surah').classList.contains('on')) return;
  offThen = then; offN = 0;
  $('offText').textContent = t('offline'); $('offRetry').textContent = t('retry');
  $('offline').hidden = false; $('surah').classList.add('off');
  await offAyah();
  if (!offThen) return;
  offNext();
}
function offNext() { clearTimeout(offT); offT = setTimeout(offTry, OFF_WAIT[Math.min(offN++, 3)] * 1000); }
async function offTry() {
  if (!offThen) return;
  clearTimeout(offT);
  if (document.hidden) return;             // تُستأنف المحاولات عند رجوع الطفل للشاشة
  $('offRetry').classList.add('busy');
  const ok = await reachable();
  $('offRetry').classList.remove('busy');
  if (!offThen) return;
  if (!ok) return offNext();
  const go = offThen; offClose(); go();
}
function offClose() { offThen = null; clearTimeout(offT); $('offline').hidden = true; $('surah').classList.remove('off'); }
$('offRetry').onclick = offTry;
addEventListener('online', offTry);
document.addEventListener('visibilitychange', () => { if (!document.hidden && offThen) offTry(); });

let toastT;
function toast(msg) { const e = $('toast'); e.textContent = msg; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, 3500); }

/* ===== الحفظ بلا إنترنت (أندرويد فقط) ===== */
function refreshDl() {
  // المحفوظة (ومنها الفاتحة المضمّنة) بلا زر، ومكانه يبقى ليظل العنوان في الوسط (طلب المالك 2026-12-27)
  const b = $('dlBtn'); b.style.visibility = N && S.n !== 1 && !N.has(REC().id, S.n) ? '' : 'hidden';
  b.setAttribute('aria-label', t('download'));
}
$('dlBtn').onclick = async () => {
  if ($('dlBtn').classList.contains('busy')) return;
  const r = REC();
  if (!N || S.n === 1 || N.has(r.id, S.n)) { toast(t(N ? 'downloaded' : 'download')); return; }
  const list = urlsOf(r), s = S.n, urls = S.a.map((_, i) => list.map(u => u.replace('{s}', pad(s)).replace('{a}', pad(i + 1))));
  $('dlBtn').classList.add('busy'); toast(t('downloading'));
  if (!await reachable()) {              // بلا اتصال: الشاشة الآن لا بعد مهلة التنزيل
    $('dlBtn').classList.remove('busy'); $('toast').hidden = true;
    if (S && S.n === s) { stop(); offline(() => $('dlBtn').onclick(), true); }
    return;
  }
  N.download(r.id, s, JSON.stringify(urls));
};
window.ammaDl = (s, ok) => {           // يستدعيه الجسر عند انتهاء الحفظ
  $('dlBtn').classList.remove('busy');
  if (S && S.n === s) refreshDl();
  if (!ok) readSources(true);          // قائمة أحدث للمحاولة التالية
  if (ok || !S || S.n !== s) toast(t(ok ? 'downloaded' : 'no_net')); else offline(() => $('dlBtn').onclick());
};

/* ===== بوابة الوالدين والإعدادات ===== */
function gate(then) {
  const a = 3 + Math.floor(Math.random() * 7), b = 3 + Math.floor(Math.random() * 7), ans = a * b;
  const opts = new Set([ans]); while (opts.size < 4) opts.add(ans + (Math.floor(Math.random() * 9) - 4) * (1 + Math.floor(Math.random() * 3)) || ans + 7);
  const q = t('gate_q'), x = `${a} × ${b}`;
  $('gateQ').textContent = q.includes('{x}') ? q.replace('{x}', x) : `${q} ${x} ?`;
  const o = $('gateOpts'); o.innerHTML = '';
  [...opts].sort(() => Math.random() - .5).forEach(v => {
    const btn = document.createElement('button'); btn.textContent = v;
    btn.onclick = () => { if (v === ans) { $('gate').hidden = true; then(); } else { $('gate').hidden = true; toast(t('gate_wrong')); } };
    o.appendChild(btn);
  });
  $('gate').hidden = false;
}

function renderSettings() {
  $('setTitle').textContent = t('settings');
  const langOpts = LANGS.map(l => `<option value="${l}" ${l === prefs.lang ? 'selected' : ''}>${esc(LANG_NAMES[l] || l)}</option>`).join('');
  const seg = (k, vals) => `<div class="seg" data-k="${k}">${vals.map(([v, l]) => `<button data-v="${v}" class="${String(prefs[k]) === String(v) ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`;
  const src = M ? M.src : '';
  $('setBody').innerHTML = `
  <div class="group">
    <div class="row-s"><span>${esc(t('ui_lang'))}</span><select id="langSel">${langOpts}</select></div>
    <div class="row-s"><span>${esc(t('reciter'))}</span><select id="recSel">${AUD.reciters.map(r => `<option value="${r.id}" ${r.id === REC().id ? 'selected' : ''}>${esc(prefs.lang === 'ar' ? r.short_ar : r.short_en)}</option>`).join('')}</select></div>
    <div class="row-s"><span>${esc(t('repeat_count'))}</span>${seg('rep', [[1, '1'], [2, '2'], [3, '3'], [5, '5']])}</div>
    <div class="row-s"><span>${esc(t('pause'))}</span>${seg('pause', [['s', t('pause_short')], ['m', t('pause_mid')], ['l', t('pause_long')]])}</div>
    <div class="row-s"><span>${esc(t('show_meaning'))}</span><button class="sw ${prefs.meaning ? 'on' : ''}" id="swM" aria-label="${esc(t('show_meaning'))}"></button></div>
    <div class="row-s"><span>${esc(t('font_size'))}</span>${seg('qs', [[0.85, 'أ−'], [1, 'أ'], [1.2, 'أ+'], [1.45, 'أ++']])}</div>
  </div>
  ${N ? `<div class="group"><h3>${esc(t('storage'))}</h3>
    <div class="row-s"><span class="small">${esc(N.size())}</span><button class="btn-s warn" id="delA">${esc(t('delete_audio'))}</button></div></div>` : ''}
  <div class="group"><h3>${esc(t('about'))}</h3>
    <p class="small">${esc(t('about_text'))}</p>
    <p class="small"><b>${esc(t('sources'))}:</b><br>${esc(t('src_text'))}<br>${esc(t('src_audio'))}: ${esc(prefs.lang === 'ar' ? REC().name_ar : REC().name_en)}<br><bdi dir="ltr">quran-align, Colin Fair (CC BY 4.0)</bdi><br>${esc(t('src_meaning'))}: ${esc(src)}</p>
    <div class="row-s"><button class="btn-s" id="priv">${esc(t('privacy'))}</button><button class="btn-s" id="mail" dir="ltr">✉ info@trtel.vip</button></div>
    <div class="row-s"><button class="btn-s warn" id="reset">${esc(t('reset_progress'))}</button></div>
  </div>
  <div class="group"><h3>${esc(t('apps_title'))}</h3>
    ${APPS.map(([id, ar, en]) => `<button class="app-l" data-app="${id}"><img src="logos/${id}.png" alt="" width="52" height="52"><span class="app-t"><b><bdi>${esc(prefs.lang === 'ar' ? ar : en)}</bdi></b><small>${esc(t('app_' + id))}</small></span></button>`).join('')}
  </div>`;
  $('langSel').onchange = async e => { await loadLang(e.target.value); renderHome(); renderSettings(); };
  document.querySelectorAll('.seg').forEach(sg => sg.onclick = e => {
    const v = e.target.dataset.v; if (v == null) return;
    const k = sg.dataset.k; prefs[k] = k === 'pause' ? v : Number(v); store.set('prefs', prefs);
    document.documentElement.style.setProperty('--qs', prefs.qs); renderSettings();
  });
  $('recSel').onchange = e => { prefs.rec = e.target.value; store.set('prefs', prefs); renderSettings(); };
  $('swM').onclick = () => { prefs.meaning = !prefs.meaning; store.set('prefs', prefs); renderSettings(); };
  if ($('delA')) $('delA').onclick = () => { N.deleteAll(); toast(t('deleted')); renderSettings(); };
  const open = (u, b) => TV ? window.ammaTvLink(u, b.textContent) : N ? N.openUrl(u) : window.open(u, '_blank');
  document.querySelectorAll('.app-l').forEach(b => b.onclick = () => open(`https://trtel.vip/apps.html?${N && N.store() === 'hw' ? 's=hw&' : ''}t=kids&l=${prefs.lang}#${b.dataset.app}`, b.querySelector('b')));   // بلغة التطبيق لا الجهاز
  $('mail').onclick = () => TV ? open('mailto:info@trtel.vip', $('appTitle')) : N ? N.openUrl('mailto:info@trtel.vip') : (location.href = 'mailto:info@trtel.vip');   // تواصل أولياء الأمور
  $('priv').onclick = e => open('https://trtel.vip/privacy.html?t=kids#kids' + (prefs.lang === 'ar' ? '' : '-' + prefs.lang), e.target);   // بلغة التطبيق
  let armed = false;
  $('reset').onclick = e => {
    if (!armed) { armed = true; e.target.textContent = t('reset_confirm'); return; }
    prog = {}; store.set('prog', prog); renderHome(); toast(t('deleted')); renderSettings();
  };
}
// بقية تطبيقات ترتيل (طلب المالك 2026-12-23): خلف بوابة الوالدين فقط، والرابط صفحة على الموقع فيها روابط المتاجر
const APPS = [['trtel', 'ترتيل', 'Trtel'], ['wamda', 'ومضة ذكر', 'A Moment of Dhikr'], ['dream', 'شاشة آيات', 'Ayah Screensaver'],
  ['maani', 'إذاعة معاني القرآن', 'Quran Meanings Radio'], ['salah', 'أول خطوة: الطهارة والصلاة', 'First Step: Wudu & Salah'], ['basir', 'بصير', 'Basir']];
// أسماء اللغات بأسمائها الأصلية
const LANG_NAMES = {ar:'العربية',am:'አማርኛ',az:'Azərbaycanca',bg:'Български',bn:'বাংলা',bs:'Bosanski',de:'Deutsch',el:'Ελληνικά',en:'English',es:'Español',
  fa:'فارسی',fr:'Français',ha:'Hausa',he:'עברית',hi:'हिन्दी',hr:'Hrvatski',id:'Bahasa Indonesia',it:'Italiano',ja:'日本語',kk:'Қазақша',ko:'한국어',
  mk:'Македонски',ml:'മലയാളം',ms:'Bahasa Melayu',nl:'Nederlands',ps:'پښتو',pt:'Português',ro:'Română',ru:'Русский',so:'Soomaali',sq:'Shqip',
  sr:'Српски',sv:'Svenska',sw:'Kiswahili',ta:'தமிழ்',te:'తెలుగు',th:'ไทย',tl:'Filipino',tr:'Türkçe',uk:'Українська',ur:'اردو',uz:'Oʻzbekcha',vi:'Tiếng Việt',zh:'中文'};

/* ===== الأحداث ===== */
$('backBtn').onclick = () => { offClose(); stop(); renderHome(); show('home'); };
$('setBack').onclick = () => { renderHome(); show('home'); };
$('parentsBtn').onclick = () => gate(() => { renderSettings(); show('settings'); });
$('gateClose').onclick = () => $('gate').hidden = true;
$('playBtn').onclick = () => playing ? stop() : start();
$('revealBtn').onclick = () => start();       // تظهر الآية ويقرؤها القارئ للتأكد
$('meaning').onclick = () => openMeaning(!$('meaning').classList.contains('open'));
addEventListener('resize', () => { if (S && $('surah').classList.contains('on')) fitAyah(); });
$('nextBtn').onclick = () => goTo(Math.min(cur + 1, S.a.length - 1));
$('prevBtn').onclick = () => goTo(Math.max(cur - 1, 0));
document.querySelectorAll('.mode').forEach(b => b.onclick = () => {
  // ضغطة واحدة تختار الطريقة وتبدأ، والضغطة الثانية توقفها (طلب المالك 2026-12-22)
  if (playing && mode === b.dataset.mode) return stop();
  if (finished) goTo(0);
  if (b.dataset.mode === 'recite') { revealed = new Set(); setMode('recite'); return; }   // يبدأ الطفل أولًا
  setMode(b.dataset.mode); start();
});
$('cheerAgain').onclick = () => { $('cheer').hidden = true; cur = 0; finished = false; seen = new Set(); revealed = new Set(); drawAyah(); };
$('cheerHome').onclick = () => { $('cheer').hidden = true; renderHome(); show('home'); };
// زر الرجوع في أندرويد: يُرجع true إن عالجته الصفحة
window.ammaBack = () => {
  if (!$('gate').hidden) { $('gate').hidden = true; return true; }
  if (!$('cheer').hidden) { $('cheerHome').click(); return true; }
  if (!$('home').classList.contains('on')) { offClose(); stop(); renderHome(); show('home'); return true; }
  return false;
};
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

(async () => {
  [Q, AUD, NAMES, TIMES] = await Promise.all([json('data/quran.json'), json('audio.json'), json('data/names.json'), json('data/times.json').catch(() => ({}))]);
  await loadLang(pickLang());
  if (!M) M = await json('data/m/ar.json').catch(() => null);
  renderHome();
  if (TV) {
    document.documentElement.classList.add('tv');
    const l = document.createElement('link'), j = document.createElement('script');
    l.rel = 'stylesheet'; l.href = 'tv.css'; l.onload = () => document.body.appendChild(j); j.src = 'tv.js';
    document.head.appendChild(l);
  }
  readSources();                       // في الخلفية، ولا ينتظرها التشغيل
})();
})();
