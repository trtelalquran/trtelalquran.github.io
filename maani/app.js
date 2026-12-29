/* واجهة موقع «إذاعة معاني القرآن» (2026-12-24): صفحة واحدة بلا مكتبات، تتبع تطبيق أندرويد (MainActivity) في الشاشات والقواعد.
   كل ما يختاره المستخدم يُحفظ في جهازه فقط (localStorage بالبادئة maani.)، ولا تحليلات ولا تتبّع. */
(function () {
  'use strict';
  const IC = {
    back: 'M20,11H7.83l5.59,-5.59L12,4l-8,8 8,8 1.41,-1.41L7.83,13H20v-2z',
    book: 'M18,2H6c-1.1,0 -2,0.9 -2,2v16c0,1.1 0.9,2 2,2h12c1.1,0 2,-0.9 2,-2V4c0,-1.1 -0.9,-2 -2,-2zM6,4h5v8l-2.5,-1.5L6,12V4z',
    check: 'M9,16.17L4.83,12l-1.42,1.41L9,19 21,7l-1.41,-1.41z',
    chev: 'M10,6L8.59,7.41 13.17,12l-4.58,4.59L10,18l6,-6z',
    down: 'M7.41,8.59L12,13.17l4.59,-4.58L18,10l-6,6 -6,-6z',
    full: 'M7,14H5v5h5v-2H7v-3zM5,10h2V7h3V5H5v5zM17,17h-3v2h5v-5h-2v3zM14,5v2h3v3h2V5h-5z',
    full_exit: 'M5,16h3v3h2v-5H5v2zM8,8H5v2h5V5H8v3zM14,19h2v-3h3v-2h-5v5zM16,8V5h-2v5h5V8h-3z',
    fwd: 'M12,5V1l5,5 -5,5V7c-3.31,0 -6,2.69 -6,6s2.69,6 6,6 6,-2.69 6,-6h2c0,4.42 -3.58,8 -8,8s-8,-3.58 -8,-8 3.58,-8 8,-8z',
    lang: 'M11.99,2C6.47,2 2,6.48 2,12s4.47,10 9.99,10C17.52,22 22,17.52 22,12S17.52,2 11.99,2zM18.92,8h-2.95c-0.32,-1.25 -0.78,-2.45 -1.38,-3.56 1.84,0.63 3.37,1.91 4.33,3.56zM12,4.04c0.83,1.2 1.48,2.53 1.91,3.96h-3.82c0.43,-1.43 1.08,-2.76 1.91,-3.96zM4.26,14C4.1,13.36 4,12.69 4,12s0.1,-1.36 0.26,-2h3.38c-0.08,0.66 -0.14,1.32 -0.14,2 0,0.68 0.06,1.34 0.14,2L4.26,14zM5.08,16h2.95c0.32,1.25 0.78,2.45 1.38,3.56 -1.84,-0.63 -3.37,-1.9 -4.33,-3.56zM8.03,8L5.08,8c0.96,-1.66 2.49,-2.93 4.33,-3.56C8.81,5.55 8.35,6.75 8.03,8zM12,19.96c-0.83,-1.2 -1.48,-2.53 -1.91,-3.96h3.82c-0.43,1.43 -1.08,2.76 -1.91,3.96zM14.34,14L9.66,14c-0.09,-0.66 -0.16,-1.32 -0.16,-2 0,-0.68 0.07,-1.35 0.16,-2h4.68c0.09,0.65 0.16,1.32 0.16,2 0,0.68 -0.07,1.34 -0.16,2zM14.59,19.56c0.6,-1.11 1.06,-2.31 1.38,-3.56h2.95c-0.96,1.65 -2.49,2.93 -4.33,3.56zM16.36,14c0.08,-0.66 0.14,-1.32 0.14,-2 0,-0.68 -0.06,-1.34 -0.14,-2h3.38c0.16,0.64 0.26,1.31 0.26,2s-0.1,1.36 -0.26,2h-3.38z',
    list: 'M3,13h2v-2H3v2zM3,17h2v-2H3v2zM3,9h2V7H3v2zM7,13h14v-2H7v2zM7,17h14v-2H7v2zM7,7v2h14V7H7z',
    pause: 'M6,19h4V5H6v14zM14,5v14h4V5h-4z',
    play: 'M8,5v14l11,-7z',
    radio: 'M3.24,6.15C2.51,6.43 2,7.17 2,8v12c0,1.1 0.89,2 2,2h16c1.11,0 2,-0.9 2,-2V8c0,-1.11 -0.89,-2 -2,-2H8.3l8.26,-3.34L15.88,1 3.24,6.15zM7,20c-1.66,0 -3,-1.34 -3,-3s1.34,-3 3,-3 3,1.34 3,3 -1.34,3 -3,3zM20,12h-2v-2h-2v2H4V8h16v4z',
    rew: 'M12,5V1L7,6l5,5V7c3.31,0 6,2.69 6,6s-2.69,6 -6,6 -6,-2.69 -6,-6H4c0,4.42 3.58,8 8,8s8,-3.58 8,-8 -3.58,-8 -8,-8z',
    settings: 'M19.14,12.94c0.04,-0.3 0.06,-0.61 0.06,-0.94c0,-0.32 -0.02,-0.64 -0.07,-0.94l2.03,-1.58c0.18,-0.14 0.23,-0.41 0.12,-0.61l-1.92,-3.32c-0.12,-0.22 -0.37,-0.29 -0.59,-0.22l-2.39,0.96c-0.5,-0.38 -1.03,-0.7 -1.62,-0.94L14.4,2.81c-0.04,-0.24 -0.24,-0.41 -0.48,-0.41h-3.84c-0.24,0 -0.43,0.17 -0.47,0.41L9.25,5.35C8.66,5.59 8.12,5.92 7.63,6.29L5.24,5.33c-0.22,-0.08 -0.47,0 -0.59,0.22L2.74,8.87C2.62,9.08 2.66,9.34 2.86,9.48l2.03,1.58C4.84,11.36 4.8,11.69 4.8,12s0.02,0.64 0.07,0.94l-2.03,1.58c-0.18,0.14 -0.23,0.41 -0.12,0.61l1.92,3.32c0.12,0.22 0.37,0.29 0.59,0.22l2.39,-0.96c0.5,0.38 1.03,0.7 1.62,0.94l0.36,2.54c0.05,0.24 0.24,0.41 0.48,0.41h3.84c0.24,0 0.44,-0.17 0.47,-0.41l0.36,-2.54c0.59,-0.24 1.13,-0.56 1.62,-0.94l2.39,0.96c0.22,0.08 0.47,0 0.59,-0.22l1.92,-3.32c0.12,-0.22 0.07,-0.47 -0.12,-0.61L19.14,12.94zM12,15.6c-1.98,0 -3.6,-1.62 -3.6,-3.6s1.62,-3.6 3.6,-3.6s3.6,1.62 3.6,3.6S13.98,15.6 12,15.6z',
    share: 'M18,16.08c-0.76,0 -1.44,0.3 -1.96,0.77L8.91,12.7c0.05,-0.23 0.09,-0.46 0.09,-0.7s-0.04,-0.47 -0.09,-0.7l7.05,-4.11c0.54,0.5 1.25,0.81 2.04,0.81 1.66,0 3,-1.34 3,-3s-1.34,-3 -3,-3 -3,1.34 -3,3c0,0.24 0.04,0.47 0.09,0.7L8.04,9.81C7.5,9.31 6.79,9 6,9c-1.66,0 -3,1.34 -3,3s1.34,3 3,3c0.79,0 1.5,-0.31 2.04,-0.81l7.12,4.16c-0.05,0.21 -0.08,0.43 -0.08,0.65 0,1.61 1.31,2.92 2.92,2.92s2.92,-1.31 2.92,-2.92 -1.31,-2.92 -2.92,-2.92z'
  };
  const NAMES = {
    ar: 'العربية', en: 'English', am: 'አማርኛ', as: 'অসমীয়া', az: 'Azərbaycanca', bg: 'Български', bn: 'বাংলা', bs: 'Bosanski', de: 'Deutsch', el: 'Ελληνικά',
    es: 'Español', fa: 'فارسی', fr: 'Français', ha: 'Hausa', he: 'עברית', hi: 'हिन्दी', hr: 'Hrvatski', id: 'Bahasa Indonesia', it: 'Italiano', ja: '日本語',
    kk: 'Қазақша', ko: '한국어', mk: 'Македонски', ml: 'മലയാളം', ms: 'Bahasa Melayu', nl: 'Nederlands', ps: 'پښتو', pt: 'Português', ro: 'Română', ru: 'Русский',
    si: 'සිංහල', so: 'Soomaali', sq: 'Shqip', sr: 'Српски', sv: 'Svenska', sw: 'Kiswahili', ta: 'தமிழ்', te: 'తెలుగు', th: 'ไทย', tl: 'Filipino', tr: 'Türkçe',
    uk: 'Українська', ur: 'اردو', uz: 'Oʻzbekcha', vi: 'Tiếng Việt', zh: '中文' };
  const RTL = ['ar', 'fa', 'he', 'ps', 'ur'], THEMES = { light: '#F6F1E6', navy: '#0F1F36', black: '#000000', green: '#0E2A22' };
  const SANS = 'en fr pt nl az tl vi so de es it tr id ms ru sw uz kk bg bs hr sr mk sq el ro sv uk'.split(' ');
  const FONTS = { ar: 'arabic', fa: 'arabic', ur: 'arabic', ps: 'arabic', he: 'hebrew', hi: 'devanagari', th: 'thai', ja: 'jp', ko: 'kr', zh: 'sc' };
  const fontOf = l => FONTS[l] || (SANS.includes(l) ? 'sans' : null);
  const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const HOME = 'https://trtel.vip/maani/', KEEP = 'maani-keep-v1';

  const st = {
    get(k, d) { try { const v = localStorage.getItem('maani.' + k); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { v === null ? localStorage.removeItem('maani.' + k) : localStorage.setItem('maani.' + k, v); } catch (e) {} } };
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
  const app = $('#app');

  let D, L, SN, lang, loc, num, ALL = [], srcSets = null, P;
  let route = '', readSurah = 1, readAt = 0, follow = true, page = 1, meaning = null, tafsir = null, textFailed = false, timing = null, ayat = [], nowA = -1, nowM = false;
  let book = null, marked = null, pagedSurah = 0, playT = null, playing = 0, sheetFill = null, bare = false, stripDay = '', cities = null, setY = 0, listY = 0;

  const T = (k, ...a) => { let i = 0; return (L[k] || k).replace(/%(\d)\$s|%s/g, (m, n) => a[n ? n - 1 : i++]); };
  const ar = () => lang === 'ar';
  const cur = () => ALL.find(t => t.slug === st.get('last'));
  const webLang = () => ['as', 'si'].includes(lang) ? 'en' : lang; // صفحات الموقع بـ44 لغة، وليست فيها الآسامية والسنهالية
  const name = n => num.format(n) + '. ' + SN[n - 1];
  const label = t => ar() ? t.title_ar : t.title;
  const credit = t => { const s = label(t), i = s.indexOf(' - '); return i < 0 ? s : s.slice(i + 3); };
  const duo = () => innerWidth >= 720 && innerWidth < 900 && innerHeight >= 1000; // تابلت بالطول: المصحف وتحته المعاني، وبجانبهما الإذاعة والسور
  const wide = () => innerWidth >= 900 || duo();
  const trio = () => wide() && innerHeight >= 560; // (2026-12-27) الإذاعة وتحتها السور، والمصحف في الوسط، وترجمة المعاني بعده
  const following = () => follow && !!P.t && P.t === cur(); // المصحف والمعاني يتبعان الصوت
  const pagesOn = () => st.get('pages', '1') === '1';
  const zoom = () => Math.min(2.5, Math.max(1, +st.get('zoom', 1) || 1));
  const p2 = n => num.format(n).padStart(2, num.format(0));
  const dur = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? num.format(h) + ':' + p2(m) + ':' + p2(s % 60) : num.format(m) + ':' + p2(s % 60); };
  const aNum = n => String(n).replace(/\d/g, d => String.fromCharCode(0x660 + +d));
  const getPos = slug => { const v = st.get('pos.' + slug); if (!v) return null; const [n, ms] = v.split(':').map(Number); return n >= 1 && n <= 114 ? { n, ms: ms || 0 } : null; };
  const heard = slug => (st.get('heard.' + slug, '') + '0'.repeat(114)).slice(0, 114);
  const toast = s => { $$('.toast').forEach(x => x.remove()); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = s; document.body.append(d); setTimeout(() => d.remove(), 2600); };

  // ───── البيانات ─────
  const mem = new Map();
  /* هل يصل الموقع؟ طلب صغير لا يمر بالمحفوظ (2026-12-27) */
  const ping = () => { if (navigator.onLine === false) return Promise.resolve(false); const c = new AbortController(), x = setTimeout(() => c.abort(), 3000); return fetch('/maani/sw.js', { method: 'HEAD', cache: 'no-store', signal: c.signal }).then(() => true, () => false).finally(() => clearTimeout(x)); };
  /* طلب تأخر 3 ثوانٍ والموقع لا يصل: لا ننتظر مهلة المتصفح الطويلة */
  const quick = p => new Promise((ok, no) => { const x = setTimeout(async () => { if (!(await ping())) no(Object.assign(new Error('offline'), { off: true })); }, 3000); p.then(ok, no).finally(() => clearTimeout(x)); });
  const flying = new Set(); // طلبات لم تنتهِ: المحاولة الجديدة لا تنتظرها
  const json = u => {
    if (mem.has(u)) return mem.get(u);
    const p = quick(fetch(u).then(r => { if (!r.ok) throw Object.assign(new Error(r.status), { reached: true }); return r.json(); })).catch(e => { if (mem.get(u) === p) mem.delete(u); throw e; }).finally(() => { if (mem.get(u) === p || !mem.has(u)) flying.delete(u); });
    mem.set(u, p); flying.add(u); return p;
  };
  const quran = n => json('/mushaf/q/' + n + '.json');
  const plain = n => json('/mushaf/i/' + n + '.json').then(o => o.v);
  const QTR = ['/quran-tr/', 'https://raw.githubusercontent.com/trtelalquran/quran-tr/main/'];
  // صيغة المصدر كما طلبها QuranEnc: اسم الترجمة ورقم إصدارها والموقع. الإصدار من فهرس الترجمات، ويصل بعد العرض فلا يؤخره. وعلامة الاتجاه تحفظ الترتيب في العربية.
  let vers = {};
  const ver = (t, r) => (vers[t.slug] && vers[t.slug].version ? 'v' + vers[t.slug].version + (r ? '\u200F' : '') + ' · ' : '') + 'QuranEnc.com';
  const from = t => ' · ' + ver(t, ar());
  // إن ضاق السطر نزل الإصدار والموقع معًا، والنقطة الفاصلة تختفي
  const rtl = () => document.documentElement.dir === 'rtl';
  const credEl = t => `<span class="co"><span><span>${esc(credit(t))}</span> <span class="from" data-v="${t.slug}">${esc(ver(t, rtl()))}</span></span></span>`;
  (async () => { for (const b of QTR) try { vers = await json(b + 'index.json'); break; } catch (e) {} $$('.from').forEach(x => { x.textContent = ver({ slug: x.dataset.v }, rtl()); }); })();
  /* نص كل آية بلا أرقام الحواشي */
  async function text(key, n) {
    let reached = false;
    for (const b of QTR) try { return (await json(b + key + '/' + n + '.json')).map(x => (Array.isArray(x) ? x[0] : x).replace(/\s*\[\d+\]/g, '')); } catch (e) { if (e.off) throw e; if (e.reached) reached = true; }
    throw Object.assign(new Error('text'), { reached });
  }
  const times = (slug, n) => json('/maani/data/t/' + slug + '.json?v=1').then(o => o[n] || null).catch(() => null);
  /* الآية (من 0) عند الموضع وهل يُقرأ معناها الآن */
  function at(t, ms) {
    let best = -1, r = [-1, false];
    t.forEach(([a, m, e = -1], i) => {
      if (a >= 0 && a <= ms && a >= best) { best = a; r = [i, false]; }
      if (m >= 0 && m <= ms && m >= best) { best = m; r = [i, true]; }
      if (e >= 0 && e <= ms && e >= best) { best = e; r = [-1, false]; }
    });
    return r;
  }
  const startOf = x => x[0] >= 0 ? x[0] : x[1];
  const sources = t => { const s = srcSets && srcSets.maani; return s && (s.only && s.only[t.slug] || s.urls) || [D.url, ...D.mirrors]; };

  const pageOf = (s, a) => { let lo = 1, hi = 604; while (lo < hi) { const m = (lo + hi + 1) >> 1, [x, y] = D.pages[m - 1]; if (x < s || (x === s && y <= a)) lo = m; else hi = m - 1; } return lo; };
  const juzOf = p => { let j = 0; while (j < 29 && D.juz[j + 1] <= p) j++; return j + 1; };

  // ───── انقطاع الإنترنت (المواصفة المشتركة لتطبيقات ترتيل) ─────
  class Watch {
    constructor(show, retry) { this.show = show; this.doRetry = retry; this.shown = false; this.waiting = false; this.tries = 0; }
    failed(now) {
      const fast = now || navigator.onLine === false, first = !this.waiting; this.waiting = true;
      const say = () => { clearTimeout(this.say); this.say = 0; this.shown = true; this.show(true); };
      if (!this.shown) { if (fast) say(); else if (!this.say) this.say = setTimeout(say, 2500); }
      if (first) this.plan();
    }
    clear() { clearTimeout(this.say); clearTimeout(this.again); this.say = 0; this.waiting = false; this.tries = 0; if (this.shown) { this.shown = false; this.show(false); } }
    now() { this.tries = 0; this.run(); }
    run() { clearTimeout(this.again); this.waiting = false; flying.forEach(u => mem.delete(u)); flying.clear(); this.doRetry(); }
    plan(ms) { clearTimeout(this.again); if (document.hidden || !this.waiting) return; this.again = setTimeout(() => this.run(), ms || Math.min(30000, 3000 << Math.min(this.tries++, 4))); }
  }
  let offAyah = null;
  const offA = new Watch(on => { if (on && !offT.shown) offAyah = null; swap('a', on); refresh(); }, () => P.retry());
  const offT = new Watch(on => { if (on && !offA.shown) offAyah = null; swap('t', on); }, () => { const t = cur(); if (t) loadTexts(t); });
  /* لا إذن ولا طلب: حدث المتصفح نفسه عند رجوع الشبكة، والمحاولة والصفحة أمام المستخدم فقط */
  /* الصوت ينتظر: بلا شبكة تظهر الشاشة فورًا، وإن كانت موصولة ننتظر 3 ثوانٍ ثم نتأكد من الإنترنت */
  let tryT = 0;
  function trying() {
    clearTimeout(tryT);
    if (navigator.onLine === false) return offA.failed();
    tryT = setTimeout(async () => { if (P.busy && !(await ping()) && P.busy) offA.failed(true); }, 3000);
  }
  addEventListener('online', () => [offA, offT].forEach(w => w.waiting && w.plan(500)));
  document.addEventListener('visibilitychange', () => { [offA, offT].forEach(w => { w.tries = 0; document.hidden ? clearTimeout(w.again) : w.plan(); }); if (document.hidden) savePos(); else tick(); });
  function slot() { // يزيد واحدًا مع كل صلاة في مدينة المستخدم، وقبل تحميل المدن كل 5 ساعات من ساعة الجهاز
    const now = Date.now(), c = cities && city();
    if (!c) return Math.floor((now - new Date().getTimezoneOffset() * 60000) / 18000000);
    const [y, m, d] = ymd(c.tz, now), t = prayer(c, now);
    return Date.UTC(y, m - 1, d) / 86400000 * 5 + PRAYERS.filter((k, i) => i !== 1 && t[k] <= now).length;
  }
  async function offView(box, w) {
    let i = offAyah === null ? slot() % D.fadail.length : offAyah;
    box.innerHTML = `<div><div><img src="/maani/icons/192.png" alt="${esc(T('app_name'))}"><span class="q"></span><small></small></div><div><p role="status">${esc(T('offline'))}</p><button data-act="retry">${esc(T('retry'))}</button></div></div>`;
    $('button', box).onclick = () => w.now();
    // نص الآية من المحفوظ: إن لم تكن سورتها محفوظة فالتي بعدها، وما يطول عن المكان يُتخطى ولا يُقصّ
    for (let k = 0; k < D.fadail.length && box.isConnected; k++, i = (i + 1) % D.fadail.length) {
      const [s, a, b] = D.fadail[i]; let q, im;
      try { q = await quran(s); im = await plain(s); } catch (e) { continue; }
      $('.q', box).textContent = q.slice(a - 1, b).join(' '); $('.q', box).setAttribute('aria-label', im.slice(a - 1, b).join(' '));
      $('small', box).textContent = SN[s - 1] + ' · ' + num.format(a) + (b > a ? '–' + num.format(b) : '');
      if (box.scrollHeight <= box.clientHeight + 1) { offAyah = i; return; }
    }
  }
  function swap(kind, on) {
    $$(`[data-off=${kind}]`).forEach(x => {
      const n = x.nextElementSibling; if (n && n.classList.contains('off')) n.remove();
      x.hidden = on;
      if (on) { const b = document.createElement('div'); b.className = 'off'; x.after(b); offView(b, kind === 'a' ? offA : offT); }
    });
  }

  // ───── التشغيل ─────
  function savePos() { if (P && P.t && !P.live) st.set('pos.' + P.t.slug, P.n + ':' + Math.round(P.pos)); }
  function start(kind, t, n, ms) {
    savePos(); st.set('last', t.slug); st.set('live', kind === 'radio' ? '1' : '0');
    if (kind === 'radio') P.playLive(t);
    else { const s = kind === 'seq' ? getPos(t.slug) || { n: 1, ms: 0 } : { n, ms: ms || 0 }; P.start(t, s.n, s.ms, false); savePos(); }
    media();
  }
  const isLive = () => st.get('live', '1') === '1';
  function toggle() {
    const t = cur(); if (!t) return;
    if (P.active) P.pause();
    else if (isLive() || P.t !== t) start(isLive() ? 'radio' : 'seq', t);
    else P.resume();
  }
  const jump = s => { if (P.t && !P.live) P.seek(P.pos + s * 1000); };
  async function listen(s, a) {
    const t = cur(), tm = await times(t.slug, s), from = a > 1 && tm && tm[a - 1] ? Math.max(0, startOf(tm[a - 1])) : 0;
    follow = true; pagedSurah = 0;
    if (P.t === t && !P.live && P.n === s) { P.seek(from); if (!P.active) P.resume(); } else start('sura', t, s, from);
  }
  /* شاشة القفل ومركز التحكم */
  function media() {
    const m = navigator.mediaSession; if (!m || !P.t) return;
    m.metadata = new MediaMetadata({ title: name(P.n), artist: P.t.native + (P.live ? ' · ' + T('live') : ''), album: T('app_name'),
      artwork: [{ src: '/maani/icons/512.png', sizes: '512x512', type: 'image/png' }, { src: '/maani/icons/192.png', sizes: '192x192', type: 'image/png' }] });
    const own = !P.live, on = (k, f) => { try { m.setActionHandler(k, f); } catch (e) {} };
    on('play', () => P.resume()); on('pause', () => P.pause());
    on('previoustrack', own ? () => start('sura', P.t, P.pos > 5000 ? P.n : (P.n + 112) % 114 + 1) : null);
    on('nexttrack', own ? () => start('sura', P.t, P.n % 114 + 1) : null);
    on('seekto', own ? e => P.seek(e.seekTime * 1000) : null);
    state();
  }
  function state() {
    const m = navigator.mediaSession; if (!m || !P.t) return;
    m.playbackState = P.active ? 'playing' : 'paused';
    try { P.live ? m.setPositionState() : m.setPositionState({ duration: P.dur / 1000, position: Math.min(P.pos, P.dur) / 1000, playbackRate: P.a.playbackRate || 1 }); } catch (e) {}
  }

  // ───── بناء الصفحة ─────
  const ib = (i, act, desc, cls = '') => `<button class="ib ${cls}" data-act="${act}" aria-label="${esc(desc)}" title="${esc(desc)}">${icon(i)}</button>`;
  function render() {
    const t = cur(), w = wide(), w3 = trio(); let h = '';
    if (w3 && !readAt) { if ($('#ayat')) readAt = topAyah() + 1; else if (book && !following()) [readSurah, readAt] = D.pages[page - 1]; } // عاد من ملء الشاشة: المعاني على صفحته
    document.body.classList.toggle('wide', w); book = null; pagedSurah = 0; stripDay = ''; marked = null;
    if (!t) h = picker();
    else if (route === 'settings') h = head(T('settings')) + `<div class="body"><div class="pane"><div class="scroll" id="setb">${settings(t)}</div></div></div>`;
    else if (route === 'full') h = `<div class="full"><div class="book" id="book"></div><button class="fol" data-act="fol" hidden>${esc(T('follow_page'))}</button><div class="top">${pageHead(true)}</div><div class="bot">${mini()}</div></div>`;
    else {
      const rd = pagesOn() && !w && route === 'read';
      if (!rd) h += head() + strip();
      h += `<div class="body${w3 ? ' trio' : ''}">` + (w3 ? `<div class="one" data-off="a">${radio(t)}${surahs(t)}</div>` + mushaf() + means(t) : w ? radio(t) + surahs(t) + read(t) : route === 'surahs' ? surahs(t) : route === 'read' ? read(t) : radio(t)) + '</div>';
      if (!w) h += (route ? mini() : '') + tabs();
    }
    app.innerHTML = h;
    if (offA.shown) swap('a', true);
    if (route === 'settings' && $('#setb')) { $('#setb').scrollTop = setY; $('#setb').onscroll = e => { setY = e.target.scrollTop; }; savedRow(t); }
    if (t && $('#suras')) { const l = $('#suras'); if (listY) l.scrollTop = listY; else if (P.t === t && P.n > 3) l.scrollTop = $$('.sura', l)[P.n - 3].offsetTop; l.onscroll = () => { listY = l.scrollTop; }; }
    if ($('#book')) { makeBook(); bare = false; if (route === 'full') setTimeout(() => { if (route === 'full') { bare = true; $('.full').classList.add('bare'); } }, 3000); }
    if ($('#ayat') && $('#book') && !following() && !parts(page).some(x => x[0] === readSurah)) [readSurah, readAt] = D.pages[page - 1];
    if (t && ($('#ayat') || $('#book'))) openSurah($('#ayat') ? readSurah : D.pages[page - 1][0]);
    const sk = $('#seek'); if (sk) { sk.oninput = () => { sk.busy = true; $('#pos').textContent = dur(+sk.value); }; sk.onchange = () => { sk.busy = false; P.seek(+sk.value); }; }
    refresh(); tick();
  }
  const head = back => `<header class="head">${back ? `<button class="ib ac" data-act="back" aria-label="←">${icon('back').replace('<svg', '<svg class="flip"')}</button>` : ''}<h1>${esc(back || T('app_name'))}</h1>${back ? '' : ib('settings', 'settings', T('settings'), 'ac')}</header>`;
  function order() { const t = cur(), m = ALL.find(x => x.iso === lang); return [...new Set([t, m, ...ALL].filter(Boolean))]; }
  const picker = () => `<div class="scroll"><div class="pick"><div class="row"><h1>${esc(T('app_name'))}</h1>${ib('lang', 'uilang', T('app_lang'), 'ac')}</div><p>${esc(T('tagline'))}</p><div class="lb">${esc(T('choose_listen'))}</div>
    <div class="grid">${order().map(t => `<button data-act="first" data-v="${t.slug}"><b lang="${t.iso}">${esc(t.native)}</b><small>${esc(label(t))}</small></button>`).join('')}</div><p class="src abt">${esc(T('about_body'))}</p></div></div>`;
  function strip() {
    if (st.get('strip', '1') !== '1') return '';
    const ln = st.get('line', '0') === '1';
    return `<button class="strip" data-act="city" aria-label="${esc(T('prayer_strip'))}"><span class="t"><span class="clock"></span><span class="s"><span class="next"></span><br><span class="date"></span></span></span>
      <span class="times ${ln ? 'ln' : 'sq'}">${PRAYERS.map(k => `<div data-p="${k}"><i>${esc(T('p_' + k))}</i>${ln ? '<span class="dot"></span>' : ''}<i class="h">&nbsp;</i></div>`).join('')}</span></button>`;
  }
  function radio(t) {
    const chip = (i, ic, a, b, act) => `<button class="chip" data-chip="${i}" data-act="${act}">${icon(ic)}<b>${esc(a)}</b><span>${esc(b)}</span></button>`;
    const w3 = trio(), chips = `<div class="chips">${chip(0, 'radio', T('radio_live'), T('mode_live_sub'), 'live')}${chip(1, 'play', T('from_start'), T('mode_start_sub'), 'seq')}${wide() ? '' : chip(2, 'list', T('surahs'), T('mode_surahs_sub'), 'surahs')}</div>`;
    return `<section class="pane"><div class="scroll" data-off="${w3 ? 'x' : 'a'}">${w3 ? chips : ''}<div class="hero"><div class="row"><button class="pill" data-act="listen" aria-label="${esc(T('listen_lang') + ': ' + t.native)}"><span lang="${t.iso}">${esc(t.native)}</span>${icon('down')}</button><span class="sp"></span><span class="badge" id="badge">● ${esc(T('live'))}</span>${ib('share', 'shareapp', T('share'))}</div>
      <h2 id="ht"></h2><p id="hs"></p><div class="ctl"><button class="ib own" data-act="rew" aria-label="-15">${icon('rew')}</button><button class="big" data-act="toggle"></button><button class="ib own" data-act="fwd" aria-label="+15">${icon('fwd')}</button></div>
      <div id="sbox"><input type="range" id="seek" min="0" step="1000" aria-label="${esc(T('surahs'))}"><div class="row tm"><span id="pos"></span><span class="sp"></span><button class="pill" data-act="speed" id="spd" dir="ltr">1×</button><span class="sp"></span><span id="dur"></span></div></div></div>
      ${w3 ? '' : chips + `<p class="src">${esc(T('source_line'))}</p>`}</div></section>`;
  }
  const surahs = t => { const hd = heard(t.slug); return `<section class="pane box"><div class="scroll" id="suras" data-off="${wide() ? 'x' : 'a'}">${SN.map((s, i) => `<div class="sura" data-n="${i + 1}"><button class="go" data-act="sura" data-v="${i + 1}"><span class="num">${num.format(i + 1)}</span><span class="sp"><b>${esc(s)}</b><small>${dur(t.dur[i] * 1000)}</small></span>${hd[i] === '1' ? `<span class="ok" role="img" aria-label="${esc(T('heard'))}">${icon('check')}</span>` : ''}</button>${wide() ? '' : `<button class="ib" data-act="book" data-v="${i + 1}" aria-label="${esc(T('tab_read'))}">${icon('book')}</button>`}</div>`).join('')}</div></section>`; };
  const views = () => `<div class="vw"><div class="seg">${[['1', 'mushaf'], ['0', 'meanings']].map(([v, k]) => `<button data-act="view" data-v="${v}" class="${pagesOn() === (v === '1') ? 'cur' : ''}" aria-pressed="${pagesOn() === (v === '1')}">${esc(T(k))}</button>`).join('')}</div>${pagesOn() && !wide() ? ib('settings', 'settings', T('settings'), 'ac') : ''}</div>`;
  const pageHead = full => `<div class="rh"><button class="nm" data-act="goto"><b id="pt"></b><small id="ps"></small></button>${ib('list', 'goto', T('surahs'))}<button class="ib az" data-act="zoom" aria-label="${esc(T('text_size'))}">${ar() ? 'أ+' : 'A+'}</button>${ib('play', 'playpage', T('play'))}${ib(full ? 'full_exit' : 'full', 'full', T(full ? 'full_off' : 'full_on'))}</div>`;
  const mushaf = () => `<section class="pane box">${trio() ? '' : views()}${pageHead(false)}<div class="book" id="book"></div><button class="fol" data-act="fol" hidden>${esc(T('follow_page'))}</button></section>`;
  function means(t) {
    const w3 = trio(), on = st.get('tafsir', '1') === '1';
    const tf = D.tafsir[t.slug] ? `<button class="tf ${on ? 'cur' : ''}" data-act="tafsir" aria-pressed="${on}">${esc(T('tafsir'))}</button>` : '', sh = ib('share', 'sharesura', T('share_audio'));
    // بجانب المصحف: العنوان مكان اختيار العرض، ومعه التفسير والمشاركة لأن العمود أضيق
    return `<section class="pane box">${w3 ? `<div class="rh mh"><span>${esc(T('meanings'))}</span>${tf}${sh}</div>` : views()}<div class="rh"><button class="ib" data-act="prev" aria-label="‹">${icon('chev').replace('<svg', '<svg class="rot"')}</button><div class="nm mid"><b id="rt"></b></div><button class="ib" data-act="next" aria-label="›">${icon('chev').replace('<svg', '<svg class="flip"')}</button>
      ${w3 ? '' : tf}${ib('play', 'playsura', T('play'))}${w3 ? '' : sh}</div><p class="note" id="rn" hidden>${esc(T('no_text'))}</p><div class="scroll" id="ayat" data-off="t"></div>${w3 ? `<p class="src">${esc(T('source_line'))}</p>` : ''}</section>`;
  }
  const read = t => pagesOn() ? mushaf() : means(t);
  const mini = () => `<div class="mini" id="mini" hidden><button class="nm" data-act="home"><b id="mt"></b><small id="ms"></small></button><button class="pl" data-act="toggle"></button></div>`;
  const tabs = () => `<nav class="tabs">${[['', 'radio', 'radio_live'], ['surahs', 'list', 'surahs'], ['read', 'book', 'tab_read']].map(([r, i, k]) => `<button data-act="tab" data-v="${r}" class="${route === r ? 'cur' : ''}" ${route === r ? 'aria-current="page"' : ''}>${icon(i)}<span>${esc(T(k))}</span></button>`).join('')}</nav>`;

  function refresh() {
    const t = cur(); if (!t || !P) return;
    const has = !!P.t, live = isLive(), on = P.active, n = P.n, own = has && !live;
    if (has && n !== playing) { playing = n; $$('.sura').forEach(x => x.classList.toggle('sel', +x.dataset.n === n && P.t === t)); if (follow && P.t === t && n !== readSurah && $('#ayat')) openSurah(n); }
    $$('.sura.sel').forEach(x => { if (+x.dataset.n !== n || P.t !== t) x.classList.remove('sel'); });
    if (has && P.t === t) { const x = $(`.sura[data-n="${n}"]`); if (x) x.classList.add('sel'); }
    $$('[data-act=toggle]').forEach(b => { const k = on ? 'pause' : 'play'; if (b.dataset.k !== k) { b.dataset.k = k; b.innerHTML = icon(k); b.setAttribute('aria-label', T(k)); } b.classList.toggle('load', P.busy && !P.lost); });
    if ($('#ht')) {
      const s = has && P.t === t ? { n } : P.spot(t), lv = live || !has || P.t !== t;
      $('#ht').textContent = name(s.n); $('#hs').textContent = lv ? T('next_up', name(s.n % 114 + 1)) : label(t);
      $('#badge').hidden = !lv; $('#sbox').hidden = !own; $$('.own').forEach(b => b.classList.toggle('hid', !own));
      $('#spd').textContent = P.rate === 1 ? '1×' : new Intl.NumberFormat(loc).format(P.rate) + '×';
      const sv = getPos(t.slug), c = $('[data-chip="1"]');
      $('b', c).textContent = T(sv ? 'resume' : 'from_start'); $('span', c).textContent = sv ? T('stopped_at', dur(sv.ms), name(sv.n)) : T('mode_start_sub');
      $$('.chip').forEach((x, i) => x.classList.toggle('sel', has && P.t === t && (i === 0 && live || i === 1 && !live)));
    }
    const m = $('#mini'); if (m) { m.hidden = !has; if (has) { $('#mt').textContent = name(n); $('#ms').textContent = offA.shown ? T('offline') : P.t.native + (live ? ' · ' + T('live') : ''); } }
    if ($('.fol')) $('.fol').hidden = follow || !on;
    awake(); follower();
  }
  let lock = null;
  async function awake() { // من يقرأ مع الصوت في ملء الشاشة لا تنطفئ شاشته
    const want = route === 'full' && P.active && !document.hidden;
    try { if (want && !lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => { lock = null; }; } else if (!want && lock) { lock.release(); lock = null; } } catch (e) { lock = null; }
  }
  /* موضع التشغيل وتلوين الآية */
  function follower() {
    if (!P || !P.t) return;
    const ms = P.pos, t = cur(), sk = $('#seek');
    if (sk && !P.live) { if (!sk.busy) { sk.max = Math.round(P.dur); sk.value = ms; $('#pos').textContent = dur(ms); } $('#dur').textContent = dur(P.dur); }
    const key = P.t.slug + ':' + P.n;
    if (!playT || playT.key !== key) { const x = playT = { key, tm: null }; times(P.t.slug, P.n).then(tm => { x.tm = tm; if (playT === x) follower(); }); }
    const [a, m] = P.t === t && playT.tm ? at(playT.tm, ms) : [-1, false];
    if ($('#ayat')) {
      const [x, y] = P.n === readSurah && timing ? [a, m] : [-1, false];
      if (x !== nowA || y !== nowM) {
        const moved = x !== nowA; nowA = x; nowM = y;
        $$('.ay.now').forEach(e => e.classList.remove('now', 'rec', 'mean'));
        const e = x >= 0 && $('#ayat').children[x]; if (e) { e.classList.add('now', y ? 'mean' : 'rec'); if (follow && moved) $('#ayat').scrollTo({ top: e.offsetTop - 8, behavior: Math.abs(e.offsetTop - $('#ayat').scrollTop) < 2500 ? 'smooth' : 'auto' }); }
      }
    }
    if (book && P.t === t) {
      const now = a >= 0 ? [P.n, a + 1, m] : null, fresh = pagedSurah !== P.n;
      if (String(now) === String(marked) && !fresh) return;
      if (fresh && !playT.tm && !now) { if (!playT.w) { playT.w = 1; setTimeout(() => { if (pagedSurah !== P.n && follow && book && !marked) { pagedSurah = P.n; book.go(pageOf(P.n, 1)); } }, 1500); } return; }
      marked = now; pagedSurah = P.n;
      if (follow && (now || fresh)) book.go(pageOf(P.n, now ? now[1] : 1));
      book.mark();
    }
  }

  // ───── الساعة والمواقيت ─────
  const ymd = (tz, ms) => { const o = {}; new Intl.DateTimeFormat('en-u-ca-gregory-nu-latn', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(ms).forEach(x => { o[x.type] = +x.value; }); return [o.year, o.month, o.day]; };
  function city() {
    let i = +st.get('city', -1); const c = cities.c;
    if (!(i >= 0 && i < c.length)) { let z = ''; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {} const zi = cities.tz.indexOf(z); i = zi < 0 ? -1 : c.findIndex(x => x[5] === zi); if (i < 0) i = c.findIndex(x => x[1] === 'Makkah'); }
    const x = c[i]; return { i, name: ar() && x[0] || x[1] || x[0], cc: x[2], lat: x[3], lng: x[4], tz: cities.tz[x[5]] };
  }
  function prayer(c, ms) {
    const C = window.TrtelPrayerCore, m = st.get('method', 'auto'), [y, mo, d] = ymd(c.tz, ms);
    const hm = +new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { timeZone: c.tz, month: 'numeric' }).formatToParts(ms).find(x => x.type === 'month').value;
    return C.times({ lat: c.lat, lng: c.lng, method: m === 'auto' ? C.BY_CC[c.cc] || 'mwl' : m, hanafi: !!C.HANAFI_CC[c.cc], ramadan: hm === 9 }, y, mo, d);
  }
  const h24 = (() => { try { return /^h2/.test(new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hourCycle); } catch (e) { return true; } })(); // حسب إعداد الجهاز
  const hm = (ms, tz) => new Intl.DateTimeFormat(loc, { timeZone: tz, hour: h24 ? '2-digit' : 'numeric', minute: '2-digit', hourCycle: h24 ? 'h23' : 'h12' }).formatToParts(ms).filter(x => 'hour minute'.includes(x.type)).map(x => x.value).join(':');
  function tickStrip() {
    if (!$('.clock')) return;
    if (!cities) { json('/prayer/cities.json').then(o => { cities = o; tickStrip(); }).catch(() => {}); return; }
    const c = city(), now = Date.now();
    // ص/م لساعة الآن فقط، بموضعها في كل لغة
    $('.clock').innerHTML = new Intl.DateTimeFormat(loc, { timeZone: c.tz, hour: h24 ? '2-digit' : 'numeric', minute: '2-digit', second: '2-digit', hourCycle: h24 ? 'h23' : 'h12' }).formatToParts(now).map(x => x.type === 'dayPeriod' ? '<small>' + esc(x.value) + '</small>' : esc(x.value)).join('');
    const today = prayer(c, now); let k = PRAYERS.find((x, i) => i !== 1 && today[x] > now), when = today[k];
    if (!k) { k = 'fajr'; when = prayer(c, now + 86400000).fajr; }
    const l = Math.max(0, Math.floor((when - now) / 1000));
    $('.next').textContent = T('left', num.format(Math.floor(l / 3600)) + ':' + p2(Math.floor(l / 60) % 60) + ':' + p2(l % 60));
    const key = ymd(c.tz, now) + k + c.i; if (key === stripDay) return; stripDay = key;
    const hj = new Intl.DateTimeFormat(loc.map(x => x + (x.includes('-u-') ? '-ca-islamic-umalqura' : '-u-ca-islamic-umalqura')), { timeZone: c.tz, day: 'numeric', month: 'long', year: 'numeric', era: 'short' })
      .formatToParts(now + (+st.get('hijri', 0) || 0) * 86400000).map(x => x.type === 'era' && lang === 'bn' ? 'হিজরি' : x.value).join('');
    $('.date').innerHTML = '<bdi>' + esc(c.name) + '</bdi> · <bdi>' + esc(hj) + '</bdi>';
    $$('.times [data-p]').forEach(e => { $('.h', e).textContent = hm(today[e.dataset.p], c.tz); e.className = e.dataset.p === k ? 'on' : today[e.dataset.p] < now ? 'past' : ''; });
  }
  let tk = 0, sec = 0;
  function tick() { clearTimeout(tk); if (document.hidden) return; tickStrip(); follower(); if (!P.t && ++sec % 20 === 0) refresh(); tk = setTimeout(tick, 1000 - Date.now() % 1000); }
  setInterval(() => { if (P && P.active) { savePos(); state(); } }, 5000);

  // ───── القراءة ─────
  async function openSurah(n) {
    const t = cur(); if (!t) return;
    readSurah = n; meaning = tafsir = null; textFailed = false; nowA = -1; timing = null;
    const list = $('#ayat'); if (list) { $('#rt').textContent = name(n); $('#rn').hidden = true; }
    if (!list || !offT.shown) offT.clear();
    try { ayat = await quran(n); } catch (e) { if (list) offT.failed(e.off); return; }
    if (readSurah !== n) return;
    if ($('#ayat')) { drawAyat(); toAyah(readAt - 1); readAt = 0; }
    timing = await times(t.slug, n); if (timing && timing.length !== ayat.length) timing = null;
    if (readSurah === n) { loadTexts(t); follower(); }
  }
  /* أول آية ظاهرة، والانتقال إلى آية */
  const topAyah = () => { const l = $('#ayat'), i = [...l.children].findIndex(e => e.offsetTop + e.offsetHeight > l.scrollTop + 9); return i < 0 ? 0 : i; };
  const toAyah = i => { const l = $('#ayat'), e = l.children[i]; l.scrollTop = i > 0 && e ? e.offsetTop - 8 : 0; };
  async function showAyah(s, a) { if (s === readSurah && $('#ayat').children.length) toAyah(a - 1); else { readAt = a; await openSurah(s); } }
  let turning = false; // ينتقل المصحف إلى سورة اختيرت، فلا تُعاد المعاني إلى أول صفحته
  /* يفتح السورة في المعاني والمصحف معًا */
  function turn(n) { readAt = 0; openSurah(n); if (book) { turning = true; book.go(pageOf(n, 1)); turning = false; } refresh(); }
  function drawAyat() {
    const l = $('#ayat'); if (!l) return; const top = topAyah(), y = l.scrollTop - (l.children[top] ? l.children[top].offsetTop : 0), tf = st.get('tafsir', '1') === '1';
    l.innerHTML = ayat.map((q, i) => `<button class="ay" data-act="ayah" data-v="${i}"><span class="q" lang="ar">${esc(q)}\u00A0${aNum(i + 1)}</span>${meaning && meaning[i] ? `<span class="m">${esc(meaning[i])}</span>` : ''}${tf && tafsir && tafsir[i] ? `<span class="x">${esc(tafsir[i])}</span>` : ''}</button>`).join('');
    nowA = -1; if (top) l.scrollTop = l.children[top] ? l.children[top].offsetTop + y : 0; else l.scrollTop = Math.max(0, y + (l.children[0] ? l.children[0].offsetTop : 0));
  }
  async function loadTexts(t) {
    const n = readSurah, same = () => readSurah === n && cur() === t;
    if (!ayat.length || ayat.n !== n) try { ayat = await quran(n); ayat.n = n; } catch (e) { if ($('#ayat')) offT.failed(e.off); return; }
    const key = D.tafsir[t.slug];
    const a = text(t.slug, n).then(x => { if (same()) { meaning = x; textFailed = false; offT.clear(); if ($('#rn')) $('#rn').hidden = true; } },
      e => { if (!same()) return; textFailed = true; if ($('#ayat') && !e.reached) offT.failed(e.off); else { offT.clear(); if ($('#rn')) $('#rn').hidden = false; } });
    const b = key ? text(key, n).then(x => { if (same()) tafsir = x; }, () => {}) : null;
    a.then(() => { if (same()) { drawAyat(); follower(); sheetFill && sheetFill(); } });
    if (b) b.then(() => { if (same() && tafsir) { drawAyat(); follower(); sheetFill && sheetFill(); } });
  }

  // ───── صفحات المصحف: النص العثماني بترتيب صفحات المدينة، والتقليب بالسحب كالورقي ─────
  function parts(p) {
    const [s0, a0] = D.pages[p - 1], end = D.pages[p] || [115, 1], out = [];
    for (let s = s0, a = a0; s < end[0] || (s === end[0] && a < end[1]); s++, a = 1) out.push([s, a, s === end[0] ? end[1] - 1 : 999]);
    return out;
  }
  function makeBook() {
    const box = $('#book'), els = new Map(); let drag = null, w = 0;
    async function fill(e, p) {
      const ps = parts(p); let q;
      try { q = await Promise.all(ps.map(x => quran(x[0]))); } catch (err) { e.innerHTML = `<div class="in"><p class="note" style="margin:auto;text-align:center">${esc(T('offline'))}<br><br><button class="cta">${esc(T('retry'))}</button></p></div>`; $('button', e).onclick = x => { x.stopPropagation(); fill(e, p); }; e.bad = true; return; }
      e.bad = false;
      e.innerHTML = `<div class="in"><div class="hd"><span>${esc(SN[ps[0][0] - 1])}</span><span>${esc(T('juz'))} ${num.format(juzOf(p))}</span></div><div class="tx" lang="ar">${ps.map(([s, a, b], i) =>
        (a === 1 ? `<div class="st">سورة ${esc(ARN[s - 1])}</div>` + (s !== 1 && s !== 9 ? `<p class="bs">${esc(D.bsm)}</p>` : '') : '') +
        '<p>' + q[i].slice(a - 1, b).map((x, j) => `<span data-s="${s}" data-a="${a + j}">${esc(x)}\u00A0${aNum(a + j)}</span>`).join(' ') + '</p>').join('')}</div><div class="ft">${num.format(p)}</div></div>`;
      e.setAttribute('aria-label', T('page_of', num.format(p)));
      if (document.fonts) try { await document.fonts.load('24px Uthmanic', 'بسم'); } catch (err) {}
      fit(e); mark();
    }
    /* أكبر خط تتسع به الصفحة كاملة، وإن لم تتسع بأصغر خط مقروء تُمرَّر رأسيًّا */
    function fit(e) {
      const x = $('.tx', e); if (!x || !box.clientHeight) return;
      const room = box.clientHeight - 62, tw = x.clientWidth, ok = f => { x.style.fontSize = f + 'px'; return x.offsetHeight <= room; };
      let hi = Math.min(40, Math.max(26, tw / 16)), lo = 18, f = hi;
      if (!ok(hi)) { f = lo; if (ok(lo)) { while (hi - lo > .4) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; } f = lo; } }
      const z = zoom(); if (z > 1) f = Math.max(f, Math.min(f * z, 80, tw / 5));
      x.style.fontSize = f + 'px'; x.style.textAlign = z > 1.2 ? 'start' : '';
    }
    const place = (dx = 0, anim) => els.forEach((e, p) => { e.style.transition = anim ? 'transform .22s ease-out' : 'none'; e.style.transform = `translateX(${(page - p) * w + dx}px)`; e.inert = p !== page; });
    function show() {
      w = box.clientWidth;
      for (const p of [page, page + 1, page - 1]) if (p >= 1 && p <= 604 && !els.has(p)) { const e = document.createElement('div'); e.className = 'pg'; els.set(p, e); box.append(e); fill(e, p); }
      place();
      els.forEach((e, p) => { if (Math.abs(p - page) > 1) { e.remove(); els.delete(p); } });
      title();
    }
    function title() { const [s] = D.pages[page - 1]; if ($('#pt')) { $('#pt').textContent = name(s); $('#ps').textContent = T('juz') + ' ' + num.format(juzOf(page)) + ' · ' + T('page_of', num.format(page)); } }
    function go(p, user) {
      p = Math.min(604, Math.max(1, p)); if (p === page) { place(0, true); return; }
      const near = Math.abs(p - page) === 1; page = p; st.set('page', p);
      if (user) { follow = false; if ($('.fol')) $('.fol').hidden = !P.active; }
      if (near && els.has(p)) { place(0, true); title(); setTimeout(() => { if (book && page === p) show(); }, 230); } else { els.forEach(e => e.remove()); els.clear(); show(); }
      const e = els.get(p); if (e) e.scrollTop = 0;
      if ($('#ayat') && !following() && !turning) showAyah(...D.pages[p - 1]); // المعاني بجانب المصحف تبدأ من أول آية في صفحته
    }
    function mark() {
      $$('.on,.rc', box).forEach(e => e.classList.remove('on', 'rc'));
      if (!marked) return; const e = $(`[data-s="${marked[0]}"][data-a="${marked[1]}"]`, box); if (!e) return;
      e.classList.add('on'); if (!marked[2]) e.classList.add('rc');
      const pg = e.closest('.pg'); if (follow && pg.scrollHeight > pg.clientHeight + 4) { const r = e.getBoundingClientRect(), b = pg.getBoundingClientRect(); if (r.top < b.top + 30 || r.bottom > b.bottom - 30) pg.scrollBy({ top: r.top - b.top - 40, behavior: 'smooth' }); }
    }
    // اللمس: سحب للتقليب، وإصبعان للتكبير
    const two = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    box.addEventListener('touchstart', e => { drag = e.touches.length === 2 ? { z: zoom(), d: two(e) } : drag && drag.z ? drag : { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() }; }, { passive: true });
    box.addEventListener('touchmove', e => {
      if (!drag) return;
      if (drag.z) { if (e.touches.length === 2) { e.preventDefault(); const z = drag.z * two(e) / drag.d; if (Math.abs(z - zoom()) >= .05) setZoom(z); } return; }
      const dx = e.touches[0].clientX - drag.x, dy = e.touches[0].clientY - drag.y;
      if (drag.on === undefined && Math.hypot(dx, dy) > 8) drag.on = Math.abs(dx) > Math.abs(dy);
      if (drag.on) { e.preventDefault(); drag.dx = dx; place((page === 604 && dx > 0) || (page === 1 && dx < 0) ? dx / 4 : dx); }
    }, { passive: false });
    const up = e => { if (e.touches && e.touches.length) return; const d = drag; drag = null; if (d && d.on) { const fast = Date.now() - d.t < 300 && Math.abs(d.dx) > 30; if (Math.abs(d.dx) > w / 3 || fast) go(page + (d.dx > 0 ? 1 : -1), true); else place(0, true); } };
    box.addEventListener('touchend', up); box.addEventListener('touchcancel', up);
    box.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > 40 && Math.abs(e.deltaX) > Math.abs(e.deltaY) && !box.wait) { box.wait = 1; setTimeout(() => { box.wait = 0; }, 450); go(page + (e.deltaX < 0 ? 1 : -1), true); } }, { passive: true });
    box.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a) return ayahSheet(+a.dataset.s, +a.dataset.a); if (route === 'full') { bare = !bare; $('.full').classList.toggle('bare', bare); } });
    book = { go, mark, fit: () => { w = box.clientWidth; place(); els.forEach(fit); }, again: () => els.forEach((e, p) => { if (e.bad) fill(e, p); }) };
    show();
  }
  const setZoom = z => { z = Math.round(Math.min(2.5, Math.max(1, z)) * 100) / 100; st.set('zoom', z); if (book) book.fit(); const x = $('.zoom span'); if (x) x.textContent = num.format(Math.round(z * 100)) + '%'; };
  addEventListener('online', () => book && book.again());

  // ───── النوافذ ─────
  function dialog(html, cls) {
    $$('dialog').forEach(d => d.remove());
    const d = document.createElement('dialog'); d.className = cls || ''; d.innerHTML = html; document.body.append(d);
    d.addEventListener('close', () => { d.remove(); if (sheetFill && sheetFill.d === d) sheetFill = null; });
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) d.close(); });
    d.showModal(); const c = $('.cur', d); if (c) c.scrollIntoView({ block: 'center' });
    return d;
  }
  const X = '<button data-x class="ib" aria-label="×">✕</button>';
  function choose(title, items, now, f, extra) { // items: [نص، تفصيل]
    const d = dialog(`<h3><span>${esc(title)}</span>${X}</h3>${extra && extra.search ? `<input type="search" placeholder="${esc(T('search'))}" aria-label="${esc(T('search'))}">` : ''}<div class="ls"></div>${extra && extra.end ? `<div class="end"><button data-e>${esc(extra.end)}</button></div>` : ''}`);
    const draw = q => { const l = items.map((x, i) => [x, i]).filter(([x]) => !q || (x[2] || x[0]).toLowerCase().includes(q)).slice(0, extra && extra.search ? 300 : 999); $('.ls', d).innerHTML = l.map(([x, i]) => `<button data-i="${i}" class="${i === now ? 'cur' : ''}"><span>${esc(x[0])}</span>${x[1] ? `<span>${esc(x[1])}</span>` : ''}</button>`).join(''); };
    draw(''); const c = $('.cur', d); if (c) c.scrollIntoView({ block: 'center' });
    $('.ls', d).onclick = e => { const b = e.target.closest('[data-i]'); if (b) { d.close(); f(+b.dataset.i); } };
    if (extra && extra.search) $('input', d).oninput = e => draw(e.target.value.trim().toLowerCase());
    if (extra && extra.end) $('[data-e]', d).onclick = () => { d.close(); extra.go(); };
  }
  async function ayahSheet(s, a) {
    if ($('#ayat')) { await showAyah(s, a); return ayahMenu(a - 1); } // المعنى ظاهر بجانب الصفحة
    const t = cur(), i = a - 1; if (readSurah !== s || !meaning) openSurah(s);
    const d = dialog(`<h3><span>${esc(name(s))} · ${num.format(a)}</span><button class="ib" data-p aria-label="${esc(T('listen_ayah'))}">${icon('play')}</button><button class="ib" data-sh aria-label="${esc(T('share'))}">${icon('share')}</button>${X}</h3><div class="ls"></div>`, 'sheet');
    $('[data-p]', d).onclick = () => { d.close(); listen(s, a); };
    $('[data-sh]', d).onclick = () => { d.close(); choose(name(s) + ' · ' + num.format(a), [[T('copy')], [T('share')], [T('share_image')]], -1, k => shareAyah(k, i)); };
    sheetFill = () => { $('.ls', d).innerHTML = (meaning && meaning[i] ? `<p class="m">${esc(meaning[i])}</p><small class="cr" style="margin:0">${credEl(t)}</small>` : `<p class="m">${esc(textFailed ? T('no_text') : '…')}</p>`) + (tafsir && tafsir[i] ? `<div class="lb" style="margin:14px 0 4px">${esc(T('tafsir'))}</div><p class="x">${esc(tafsir[i])}</p>` : ''); };
    sheetFill.d = d; sheetFill();
  }
  function ayahMenu(i) {
    const from = timing && timing[i] ? startOf(timing[i]) : -1, it = [[T('copy')], [T('share')], [T('share_image')]];
    if (from >= 0) it.unshift([T('listen_ayah')]);
    choose(name(readSurah) + ' · ' + num.format(i + 1), it, -1, k => { if (from >= 0) { if (k === 0) return listen(readSurah, i + 1); k--; } shareAyah(k, i); });
  }
  const send = async o => { try { if (navigator.share) return await navigator.share(o); } catch (e) { if (e.name === 'AbortError') return; } copy([o.text, o.url].filter(Boolean).join('\n')); };
  const copy = async s => { try { await navigator.clipboard.writeText(s); } catch (e) { const x = document.createElement('textarea'); x.value = s; document.body.append(x); x.select(); document.execCommand('copy'); x.remove(); } toast(T('copied')); };
  async function shareAyah(k, i) {
    const t = cur(), s = readSurah, m = meaning && meaning[i], x = st.get('tafsir', '1') === '1' && tafsir && tafsir[i];
    if (k === 2) return shareImage(t, s, i, m);
    let q; try { q = (await plain(s))[i]; } catch (e) { return toast(T('offline')); }
    const body = `﴿${q}﴾ [${ARN[s - 1]}: ${i + 1}]` + (m ? '\n\n' + m : '') + (x ? '\n\n' + T('tafsir') + ': ' + x : '') + '\n\n' + label(t) + from(t);
    k === 0 ? copy(body) : send({ text: body });
  }
  /* صورة الآية طولية 1080×2340 بمظهر المستخدم، والأطول من الشاشة تخرج بطولها */
  async function shareImage(t, s, i, m) {
    await document.fonts.load('70px Uthmanic', 'بسم');
    const cs = getComputedStyle(document.documentElement), C = k => cs.getPropertyValue('--' + k).trim(), W = 1080, pad = 47, inn = 68, tw = W - 2 * (pad + inn), font = getComputedStyle(document.body).fontFamily;
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    const lines = (txt, f) => { g.font = f; const out = []; let l = ''; const words = /[\u3040-\u9fff\u0e00-\u0e7f]/.test(txt) ? [...txt] : txt.split(/( )/); for (const w of words) { if (g.measureText(l + w).width > tw && l.trim()) { out.push(l.trim()); l = w; } else l += w; } if (l.trim()) out.push(l.trim()); return out; };
    const isR = x => /^[^A-Za-z\u0400-\u9fff]*[\u0591-\u08ff]/.test(x);
    const B = [[name(s), `600 40px ${font}`, 'accent', 62, 0], [ayat[i] + '\u00A0' + aNum(i + 1), '72px Uthmanic', 'ink', 132, 50]];
    if (m) B.push([m, `400 42px ${font}`, 'ink', 66, 46]);
    const sf = `400 29px ${font}`, one = label(t) + from(t);
    B.push(...(lines(one, sf).length > 1 ? [[label(t), sf, 'muted', 44, 46], [ver(t), sf, 'muted', 44, 0]] : [[one, sf, 'muted', 44, 46]]), ['www.Trtel.Vip/maani', `400 29px ${font}`, 'accent', 44, 6]);
    let h = 2 * 62; B.forEach(b => { b.l = lines(b[0], b[1]); h += b.l.length * b[3] + b[4]; });
    const H = Math.max(2340, h + 190); cv.width = W; cv.height = H;
    g.fillStyle = C('bg'); g.fillRect(0, 0, W, H);
    let y = H > 2340 ? 95 : (H - h) / 4; const gr = g.createLinearGradient(pad, y, W - pad, y + h); gr.addColorStop(0, C('hero')); gr.addColorStop(1, C('card'));
    g.beginPath(); g.roundRect ? g.roundRect(pad, y, W - 2 * pad, h, 72) : g.rect(pad, y, W - 2 * pad, h); g.fillStyle = gr; g.fill(); g.strokeStyle = C('dim'); g.lineWidth = 3; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; y += 62;
    B.forEach(b => { y += b[4]; g.font = b[1]; g.fillStyle = C(b[2]); g.direction = isR(b[0]) ? 'rtl' : 'ltr'; b.l.forEach(l => { g.fillText(l, W / 2, y + b[3] / 2); y += b[3]; }); });
    const blob = await new Promise(r => cv.toBlob(r, 'image/png')), f = new File([blob], `maani-${s}-${i + 1}.png`, { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  }
  function goTo(juz) {
    const l = juz ? D.juz.map((p, i) => [T('juz') + ' ' + num.format(i + 1), num.format(p), , p]) : SN.map((s, i) => [name(i + 1), num.format(pageOf(i + 1, 1)), , pageOf(i + 1, 1)]);
    choose(T(juz ? 'juz' : 'surahs'), l, juz ? juzOf(page) - 1 : D.pages[page - 1][0] - 1, i => { follow = false; if (!juz && $('#ayat')) return turn(i + 1); book && book.go(l[i][3]); refresh(); }, { end: T(juz ? 'surahs' : 'juz'), go: () => goTo(!juz) });
  }
  function pickCity() {
    json('/prayer/cities.json').then(o => { cities = o;
      choose(T('city'), o.c.map(x => [ar() && x[0] || x[1] || x[0], x[2], x[0] + ' ' + x[1]]), city().i, i => { st.set('city', i); render(); }, { search: true }); }).catch(() => toast(T('offline')));
  }
  function pickListen() {
    choose(T('listen_lang'), ALL.map(t => [t.native]), ALL.indexOf(cur()), i => {
      const was = P.active, lv = isLive(); if (ALL[i] === cur()) return;
      if (!was && P.t) { savePos(); P.a.removeAttribute('src'); P.t = null; playing = 0; }
      st.set('last', ALL[i].slug); readSurah = 1; follow = true; listY = 0; render(); if (was) start(lv ? 'radio' : 'seq', ALL[i]); });
  }
  function pickLang() {
    const c = [null, ...Object.keys(NAMES)];
    choose(T('app_lang'), [[T('lang_auto')], ...Object.values(NAMES).map(x => [x])], Math.max(0, c.indexOf(visit || st.get('ui', null))), async i => { st.set('ui', c[i]); visit = null; try { sessionStorage.removeItem('maani.lang'); } catch (e) {} try { await setLang(); } catch (e) { toast(T('offline')); } render(); media(); });
  }

  // ───── الإعدادات ─────
  const alone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let prompt = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; if (route === 'settings') render(); });
  addEventListener('appinstalled', () => { prompt = null; if (route === 'settings') render(); });
  const signed = d => '\u200E' + (d > 0 ? '+' : d < 0 ? '−' : '') + num.format(Math.abs(d));
  const methods = () => [['auto', T('calc_auto')], ...D.methods.map(m => [m.id, ar() ? m.ar : m.en])];
  function settings(t) {
    const it = (act, title, v, small) => `<button class="it" data-act="${act}"><span>${esc(title)}${small ? `<small>${esc(small)}</small>` : ''}</span>${v === undefined ? '' : `<span class="v" ${act === 'save' ? 'id="sv" dir="ltr"' : ''}>${esc(v)}</span>`}${act === 'save' ? '' : icon('chev').replace('<svg', '<svg class="flip"')}</button>`;
    const th = st.get('theme', 'light'), on = st.get('strip', '1') === '1', ln = st.get('line', '0') === '1', M = st.get('method', 'auto');
    return `<div class="set">${(prompt || ios) && !alone() ? it('install', T('instIosA')) : ''}${it('listen', T('listen_lang'), t.native)}<p class="cr">${credEl(t)}</p>${window.caches ? it('save', T('save_offline'), '', [t.native, T('meanings'), D.tafsir[t.slug] && T('tafsir')].filter(Boolean).join(' · ')) : ''}
      ${it('uilang', T('app_lang'), NAMES[visit || st.get('ui', '')] || T('lang_auto'))}<div class="lb">${esc(T('theme'))}</div><div class="th">${Object.keys(THEMES).map(k => `<button data-act="theme" data-v="${k}" data-theme="${k}" class="${k === th ? 'cur' : ''}" aria-pressed="${k === th}"><i></i>${esc(T('th_' + k))}</button>`).join('')}</div>
      ${fontOf(lang) ? `<div class="lb">${esc(T('font'))}</div><div class="fo">${[['1', 'font_app', fontOf(lang)], ['0', 'font_phone', 'sys']].map(([v, k, f]) => `<button data-act="font" data-v="${v}" data-f="${f}" class="${st.get('font', '1') === v ? 'cur' : ''}" aria-pressed="${st.get('font', '1') === v}">${esc(T(k))}</button>`).join('')}</div>` : ''}
      <button class="it" data-act="strip" role="switch" aria-checked="${on}"><span>${esc(T('prayer_strip'))}</span><i class="sw"></i></button>
      ${on ? `<div class="shape">${[0, 1].map(l => `<button data-act="shape" data-v="${l}" class="${l ? 'l' : ''} ${ln === !!l ? 'cur' : ''}" aria-label="${esc(T('prayer_strip'))} ${l + 1}" aria-pressed="${ln === !!l}">${[0, 1, 2, 3].map(i => `<span class="${l ? i === 1 ? 'on' : i ? '' : 'past' : ''}">${l ? '<span class="dot"></span>' : ''}</span>`).join('')}</button>`).join('')}</div>
      ${it('city', T('city'), cities ? city().name : '')}${it('method', T('calc_method'), (methods().find(x => x[0] === M) || [])[1])}${it('hijri', T('hijri_adjust'), signed(+st.get('hijri', 0) || 0))}` : ''}${it('apps', T('apps'))}${it('about', T('about'))}${it('privacy', T('privacy'))}</div>`;
  }
  const files = t => [...Array(114).keys()].flatMap(i => ['/mushaf/q/' + (i + 1) + '.json', '/mushaf/i/' + (i + 1) + '.json', '/quran-tr/' + t.slug + '/' + (i + 1) + '.json', ...(D.tafsir[t.slug] ? ['/quran-tr/' + D.tafsir[t.slug] + '/' + (i + 1) + '.json'] : [])])
    .concat('/maani/data/t/' + t.slug + '.json?v=1', '/mushaf/uthmanic_hafs_v22.ttf', '/prayer/cities.json');
  let saving = null;
  async function savedRow(t) {
    const e = $('#sv'); if (!e || saving) return;
    let ok = false; try { const ks = new Set((await (await caches.open(KEEP)).keys()).map(r => r.url)); ok = files(t).every(u => ks.has(new URL(u, location.href).href)); } catch (x) {}
    if ($('#sv')) $('#sv').textContent = ok ? '✓' : new Intl.NumberFormat(loc, { maximumFractionDigits: 1 }).format((D.kb[t.slug] + D.qkb) / 1000) + ' MB';
  }
  async function save(t) {
    if (saving || $('#sv').textContent === '✓') return; saving = t.slug;
    const show = n => { if ($('#sv')) $('#sv').textContent = num.format(n) + '%'; }; show(0);
    let bad = 0, done = 0;
    try {
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      const c = await caches.open(KEEP), have = new Set((await c.keys()).map(r => r.url)), all = files(t), q = all.filter(u => !have.has(new URL(u, location.href).href)); done = all.length - q.length;
      await Promise.all([1, 2, 3, 4].map(async () => { while (q.length && bad < 5) { try { const u = q.shift(), r = await fetch(u, { headers: { 'x-keep': '1' } }); if (!r.ok) throw 0; await c.put(u, r); done++; show(Math.floor(done * 100 / all.length)); } catch (e) { bad++; } } }));
    } catch (e) { bad++; }
    saving = null; if (bad) toast(T('no_text')); savedRow(cur());
  }
  function install() {
    if (prompt) { const p = prompt; prompt = null; p.prompt(); return; }
    const K = s => `<span class="k">${s}</span>`, f = (k, m) => esc(T(k)).replace(/\{(\w+)\}/g, (x, n) => m[n] || '');
    dialog(`<h3><span>${esc(T('instIosA'))}</span>${X}</h3><ol class="steps"><li>${f('instIos1', { share: K('<svg viewBox="0 0 24 24"><path d="M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg>') })}</li><li>${f('instIos2', { add: K(esc(T('instIosA'))) })}</li><li>${f('instIos3', { ok: K(esc(T('instAdd'))) })}</li></ol>`);
  }

  // ───── الأوامر ─────
  /* كل شاشة داخلية خطوة في سجل التصفح، فالرجوع بالزر أو بالسحب يعيد إلى الشاشة التي فُتحت منها (2026-12-25).
     الإذاعة أول السجل والرجوع منها يخرج. d عمق الشاشة فوقها */
  const depth = () => (history.state && history.state.d) || 0;
  const push = r => { history.pushState({ d: depth() + 1 }, '', '#/' + r); onRoute(); };
  const top = () => { history.replaceState(null, '', location.pathname); onRoute(); };
  const go = r => { if (r === route) return; if (r) push(r); else if (depth()) history.go(-depth()); else top(); };
  const back = () => { if (depth()) history.back(); else top(); };
  const A = {
    back, settings: () => { setY = 0; go('settings'); }, home: () => go(''), tab: v => go(v), toggle, live: () => start('radio', cur()), seq: () => { if (P.t === cur() && !P.live && P.active) return; start('seq', cur()); },
    surahs: () => go('surahs'), sura: v => { if ($('#ayat')) turn(+v); readSurah = +v; follow = true; start('sura', cur(), +v); }, book: v => { readSurah = +v; readAt = 0; page = pageOf(+v, 1); follow = false; go('read'); },
    rew: () => jump(-15), fwd: () => jump(15), speed: () => { const s = [1, 1.25, 1.5, .75]; P.setRate(s[(s.indexOf(P.rate) + 1) % 4]); }, listen: pickListen, uilang: pickLang, city: pickCity, first: v => { st.set('last', v); render(); },
    shareapp: () => send({ text: T('app_name') + ' · ' + cur().native + '\n' + T('tagline'), url: HOME }),
    view: v => { if (pagesOn() === (v === '1')) return; if (v === '1') { if (!(P.active && follow)) page = pageOf(readSurah, 1); } else readSurah = P.active && follow && P.t === cur() ? P.n : D.pages[page - 1][0]; st.set('pages', v); render(); },
    goto: () => goTo(false), fol: () => { follow = true; pagedSurah = 0; refresh(); }, full: () => route === 'full' ? back() : openFull(), playpage: () => listen(...D.pages[page - 1]),
    zoom: () => { const z = $('.zoom'); if (z) return z.remove(); const d = document.createElement('div'), a = ar() ? 'أ' : 'A'; d.className = 'zoom'; d.innerHTML = `<button data-act="zout" aria-label="${esc(T('smaller'))}">${a}−</button><span></span><button data-act="zin" aria-label="${esc(T('larger'))}">${a}+</button>`; $('#book').parentElement.append(d); setZoom(zoom()); },
    zin: () => setZoom(zoom() + .15), zout: () => setZoom(zoom() - .15),
    prev: () => { if (readSurah > 1) { follow = false; turn(readSurah - 1); } }, next: () => { if (readSurah < 114) { follow = false; turn(readSurah + 1); } },
    tafsir: () => { st.set('tafsir', st.get('tafsir', '1') === '1' ? '0' : '1'); const b = $('.tf'), on = st.get('tafsir') === '1'; b.classList.toggle('cur', on); b.setAttribute('aria-pressed', on); drawAyat(); follower(); }, playsura: () => { follow = true; start('sura', cur(), readSurah); },
    sharesura: () => { const t = cur(), n = String(readSurah).padStart(3, '0'); send({ text: name(readSurah) + ' · ' + t.native + '\n' + sources(t)[0].replace('{slug}', t.slug).replace('{iso}', t.iso).replace(/\{[sn]\}/, n) + '\n' + T('source_line') }); },
    ayah: v => ayahMenu(+v), save: () => save(cur()), theme: v => { st.set('theme', v); theme(); render(); }, font: v => { st.set('font', v); face(); render(); },
    strip: () => { st.set('strip', st.get('strip', '1') === '1' ? '0' : '1'); render(); }, shape: v => { st.set('line', v); render(); },
    method: () => { const m = methods(); choose(T('calc_method'), m.map(x => [x[1]]), m.findIndex(x => x[0] === st.get('method', 'auto')), i => { st.set('method', m[i][0]); render(); }); },
    hijri: () => choose(T('hijri_adjust'), [-2, -1, 0, 1, 2].map(d => [signed(d)]), (+st.get('hijri', 0) || 0) + 2, i => { st.set('hijri', i - 2); render(); }), install,
    apps: () => { open('/apps.html?t=' + skin() + '&l=' + webLang(), '_blank'); },
    about: () => { const d = dialog(`<h3><span>${esc(T('about'))}</span>${X}</h3><div class="tx2">${esc(T('about_body'))}</div>`); return d; }, privacy: () => { open('/privacy.html?t=' + skin() + '#maani' + (ar() ? '' : '-' + webLang()), '_blank'); }
  };
  app.addEventListener('click', e => { if (!e.target.closest('.zoom') && !e.target.closest('[data-act=zoom]')) $$('.zoom').forEach(x => x.remove()); const b = e.target.closest('[data-act]'); if (b && A[b.dataset.act] && b.dataset.act !== 'retry') A[b.dataset.act](b.dataset.v); });
  addEventListener('keydown', e => {
    if (e.target.closest('input,dialog') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); toggle(); }
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && book) { book.go(page + (e.key === 'ArrowLeft' ? 1 : -1), true); }
    else if (e.key === 'Escape' && route === 'full') A.full();
  });
  function openFull() { push('full'); const e = document.documentElement; if (e.requestFullscreen && !ios) e.requestFullscreen().catch(() => {}); }
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && route === 'full') back(); });
  function onRoute() { const r = location.hash.replace(/^#\/?/, ''); route = ['surahs', 'read', 'settings', 'full'].includes(r) ? r : ''; if (wide() && (route === 'surahs' || route === 'read')) route = ''; if (route === 'full' && !pagesOn() && !trio()) route = wide() ? '' : 'read'; if (route !== 'full' && document.fullscreenElement) document.exitFullscreen().catch(() => {}); $$('dialog').forEach(d => d.close()); render(); }
  addEventListener('popstate', onRoute);
  const shape = () => [wide(), trio(), duo()].join(); let last = shape(), rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (document.activeElement && document.activeElement.matches('dialog input')) return; if (last !== shape()) { last = shape(); if (route === 'full' && book) book.fit(); else onRoute(); } else if (book) book.fit(); }, 150); });

  // ───── اللغة والمظهر والبداية ─────
  /* صفحتا التطبيقات والخصوصية تأخذان المظهر من ?t= (ألوانه في doc.css) */
  function skin() { return THEMES[st.get('theme')] ? st.get('theme') : 'light'; }
  function theme() { const k = skin(); document.documentElement.dataset.theme = k; $('meta[name=theme-color]').content = THEMES[k]; }
  function face() { document.documentElement.dataset.f = st.get('font', '1') === '1' && fontOf(lang) || 'sys'; }
  const BOT = /bot|crawl|spider|slurp|google-|preview|lighthouse/i.test(navigator.userAgent);
  let ARN, linked = false, visit = null; try { visit = sessionStorage.getItem('maani.lang'); } catch (e) {}
  async function setLang() {
    const alias = { iw: 'he', in: 'id', fil: 'tl' }, fix = x => { x = x.toLowerCase().split('-')[0]; return alias[x] || x; };
    // رابط بلغة محددة ‎?lang=xx: لغة الواجهة لهذه الزيارة، ولغة الاستماع إن وُجدت. ثم يُزال من العنوان ليبقى ما يختاره المستخدم بعده
    const q = new URLSearchParams(location.search).get('lang'), want = q && fix(q);
    if (NAMES[want]) {
      visit = want; try { sessionStorage.setItem('maani.lang', want); } catch (e) {}
      linked = true; history.replaceState(history.state, '', location.pathname + location.hash);
    }
    // محركات البحث ترسل الإنجليزية: تبقى العربية على الرابط الأساسي كالصفحة الرئيسية
    const auto = BOT ? ['ar'] : (navigator.languages || [navigator.language || 'en']).map(fix);
    const l = [visit, st.get('ui'), ...auto].find(x => NAMES[x]) || 'en';
    const o = await json('/maani/i18n/' + l + '.json?v=2'); if (!ARN) ARN = l === 'ar' ? o.n : null;
    lang = l; L = o.s; SN = o.n; loc = [l === 'ar' ? 'ar-u-nu-latn' : l === 'tl' ? 'fil' : l, 'en']; num = new Intl.NumberFormat(loc, { useGrouping: false });
    const h = document.documentElement; h.lang = l; h.dir = RTL.includes(l) ? 'rtl' : 'ltr'; face(); document.title = L.app_name;
    $('meta[name=apple-mobile-web-app-title]').content = L.app_name; $('meta[name=description]').content = L.tagline;
    let m = $('link[rel=manifest]'); if (!m) { m = document.createElement('link'); m.rel = 'manifest'; document.head.append(m); } m.href = '/maani/i18n/' + l + '.webmanifest';
  }
  async function boot() {
    theme();
    try {
      const [d, meta] = await Promise.all([json('/maani/data/app.json?v=1'), json('/mushaf/meta.json'), setLang()]);
      D = d; ALL = d.translations; if (linked) { const t = ALL.find(x => x.iso === lang); if (t) st.set('last', t.slug); } ARN = meta.surahs.map(x => x[0]);
    } catch (e) { app.innerHTML = '<div class="off"><div><img src="/maani/icons/192.png" alt=""><button>↻</button></div></div>'; $('button', app).onclick = () => location.reload(); addEventListener('online', () => location.reload()); return; }
    json('/app/audio-sources.json').then(o => { srcSets = o.sets; }).catch(() => {});
    page = Math.min(604, Math.max(1, +st.get('page', 1) || 1));
    P = new window.MaaniPlayer({ epoch: Date.parse(D.epoch), sources, onState: () => { refresh(); state(); }, onLost: () => offA.failed(), onTry: trying, onOk: () => offA.clear(),
      onEnd: (t, n, full) => { if (full) { const h = heard(t.slug); st.set('heard.' + t.slug, h.slice(0, n - 1) + '1' + h.slice(n)); const x = $(`.sura[data-n="${n}"] .go`); if (x && cur() === t && !$('.ok', x)) x.insertAdjacentHTML('beforeend', `<span class="ok">${icon('check')}</span>`); } savePos(); media(); } });
    P.setRate(1); onRoute();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/maani/sw.js', { scope: '/maani/' }).catch(() => {});
      // أول زيارة: ما حُمّل قبل أن يعمل عامل الخدمة (لغة الواجهة وخطها) يُحفظ الآن، فتفتح الصفحة بلا إنترنت من الزيارة الثانية
      if (!navigator.serviceWorker.controller && window.caches) navigator.serviceWorker.ready.then(async () => {
        const c = await caches.open('maani-run-v1');
        for (const { name: u } of performance.getEntriesByType('resource')) if (u.startsWith(location.origin) && /\/(maani|mushaf|quran-tr|fonts)\//.test(u) && !await caches.match(u)) await c.add(u).catch(() => {});
      }).catch(() => {});
    }
    if (cities === null && route !== '') json('/prayer/cities.json').then(o => { cities = o; if (route === 'settings') render(); }).catch(() => {});
    window.maani = { P, D };
  }
  boot();
})();
