/* «ختمة ترتيل» (2026-12-28): صفحة واحدة بلا مكتبات.
   خطة وأوراد تُحفظ في المتصفح فقط (localStorage بالبادئة khatma.). التواريخ هجرية (أم القرى) أو ميلادية باختيار المستخدم. */
(function () {
  'use strict';
  const DAY = 864e5, TOTAL = 6236;
  const NAMES = {
    ar: 'العربية', en: 'English', am: 'አማርኛ', az: 'Azərbaycanca', bg: 'Български', bn: 'বাংলা', bs: 'Bosanski', de: 'Deutsch', el: 'Ελληνικά', es: 'Español', fa: 'فارسی', fr: 'Français',
    ha: 'Hausa', he: 'עברית', hi: 'हिन्दी', hr: 'Hrvatski', id: 'Bahasa Indonesia', it: 'Italiano', ja: '日本語', kk: 'Қазақша', ko: '한국어', mk: 'Македонски', ml: 'മലയാളം', ms: 'Bahasa Melayu',
    nl: 'Nederlands', ps: 'پښتو', pt: 'Português', ro: 'Română', ru: 'Русский', so: 'Soomaali', sq: 'Shqip', sr: 'Српски', sv: 'Svenska', sw: 'Kiswahili', ta: 'தமிழ்', te: 'తెలుగు', th: 'ไทย',
    tl: 'Filipino', tr: 'Türkçe', uk: 'Українська', ur: 'اردو', uz: 'Oʻzbekcha', vi: 'Tiếng Việt', zh: '中文' };
  const RTL = ['ar', 'fa', 'he', 'ps', 'ur'], THEMES = { paper: '#f5efe2', blue: '#e4edf6', dark: '#0f1a26', black: '#000000' };
  const RECS = ['Saood_ash-Shuraym_128kbps', 'Muhammad_Ayyoub_128kbps', 'Husary_128kbps', 'Minshawy_Murattal_128kbps', 'Alafasy_128kbps', 'Abdurrahmaan_As-Sudais_192kbps'];
  const IC = {
    back: 'M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z', gear: 'M19.4 13a7.8 7.8 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-1.7-1L15 3.500h-4l-.4 2.500a7 7 0 0 0-1.700 1l-2.400-1-2 3.400 2 1.600a7.800 7.800 0 0 0 0 2l-2 1.600 2 3.400 2.400-1a7 7 0 0 0 1.700 1l.4 2.500h4l.4-2.500a7 7 0 0 0 1.700-1l2.400 1 2-3.400zM13 15.500a3.500 3.500 0 1 1 0-7 3.500 3.500 0 0 1 0 7z',
    check: 'M9 16.200 4.800 12l-1.400 1.400L9 19 21 7l-1.400-1.400z', book: 'M12 6.500C10.500 5.200 8.300 4.500 5.500 4.500c-1.200 0-2.400.2-3.500.5v14c1.100-.3 2.300-.5 3.500-.5 2.800 0 5 .7 6.500 2 1.500-1.300 3.700-2 6.500-2 1.200 0 2.400.2 3.500.5V5c-1.100-.3-2.300-.5-3.500-.5-2.800 0-5 .7-6.500 2zm8 10.200c-.5-.1-1-.1-1.500-.1-2 0-4 .4-5.500 1.300V8c1.200-1 3.200-1.500 5.500-1.500.5 0 1 0 1.500.1z',
    play: 'M8 5v14l11-7z', pause: 'M6 19h4V5H6zm8-14v14h4V5z', prev: 'M6 6h2v12H6zm3.500 6 8.500 6V6z', next: 'M16 6h2v12h-2zM6 18l8.500-6L6 6z', x: 'M19 6.400 17.600 5 12 10.600 6.400 5 5 6.400 10.600 12 5 17.600 6.400 19 12 13.400 17.600 19 19 17.600 13.400 12z',
    prev1: 'M14 6l1.400 1.400L10.800 12l4.600 4.600L14 18l-6-6z', cal: 'M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 16H5V9h14z',
    chev: 'M10 6 8.600 7.400 13.200 12l-4.600 4.600L10 18l6-6z' };

  const st = {
    get(k, d) { try { const v = localStorage.getItem('khatma.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { v === null ? localStorage.removeItem('khatma.' + k) : localStorage.setItem('khatma.' + k, JSON.stringify(v)); } catch (e) {} } };
  if (st.get('rec', null) !== null) st.set('who', RECS[(st.get('rec') + 2) % 6]); // كان القارئ يُحفظ برقمه في الترتيب الأول
  ['rec', 'groups', 'mine'].forEach(k => st.set(k, null));
  const rec = () => Math.max(0, RECS.indexOf(st.get('who', '')));
  const raw = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const icon = (n, c = '') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
  const json = (u, o) => fetch(u, o).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const app = $('#app'), bar = $('#bar'), dlg = $('#dlg'), say = $('#say');

  const IN = window.parent !== window; // داخل قسم «الختمة والحفظ» في الموقع، فاللغة والمظهر والرجوع منه
  let L, lang, num, META, AT = [0], srcs = null; // AT[s] = عدد الآيات قبل نهاية السورة s
  const T = (k, o = {}) => L.t[k].replace(/\{(\w)\}/g, (m, x) => o[x] === undefined ? m : typeof o[x] === 'number' ? num.format(o[x]) : o[x]);
  const query = new URLSearchParams(location.search);

  // ───── المصحف: كل موضع رقم آية من 0 إلى 6236 ─────
  const idx = ([s, a]) => AT[s - 1] + a - 1;
  const ref = g => { let s = 1; while (AT[s] <= g) s++; return [s, g - AT[s - 1] + 1]; };
  const pageStart = p => p > 604 ? TOTAL : idx(META.pages[p - 1]);
  const juzStart = j => j > 30 ? TOTAL : idx(META.juz[j - 1]);
  const pageOf = g => { let lo = 1, hi = 604; while (lo < hi) { const m = (lo + hi + 1) >> 1; pageStart(m) <= g ? lo = m : hi = m - 1; } return lo; };
  const juzOf = g => { let j = 1; while (j < 30 && juzStart(j + 1) <= g) j++; return j; };
  /* يقسم ما بقي من الموضع g على n يومًا: بالأجزاء الكاملة إن قُسمت عليها، وإلا بالصفحات. هذه القاعدة نفسها في صفحة رمضان */
  function split(g, n) {
    const j = juzOf(g), left = 31 - j;
    if (juzStart(j) === g && left % n === 0) return Array.from({ length: n }, (_, i) => juzStart(j + left / n * (i + 1)));
    const p = pageOf(g), P = 605 - p; n = Math.min(n, P);
    return Array.from({ length: n }, (_, i) => pageStart(p + Math.round(P * (i + 1) / n)));
  }

  // ───── التاريخ: رقم اليوم بساعة الجهاز ─────
  const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY; };
  const iso = n => new Date(n * DAY).toISOString().slice(0, 10);
  const day = s => { const n = /^\d{4}-\d\d-\d\d$/.test(s || '') ? Date.parse(s + 'T00:00:00Z') / DAY : NaN; return Number.isFinite(n) ? n : null; };
  const HF = (() => { try { const f = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' }); return f.resolvedOptions().calendar === 'islamic-umalqura' ? f : null; } catch (e) { return null; } })();
  const hij = n => { const o = {}; HF.formatToParts(new Date(n * DAY)).forEach(x => { o[x.type] = +x.value; }); return { y: o.year, m: o.month, d: o.day }; };
  const hijri = () => !!HF && st.get('cal', 'h') !== 'g'; // الهجري هو الأصل، والميلادي باختيار المستخدم
  const put3 = (f, d, m, y) => f.replace('{d}', num.format(d)).replace('{m}', m).replace('{y}', y === undefined ? '' : num.format(y));
  const date = n => { if (hijri()) { const h = hij(n); return put3(L.d.h, h.d, L.d.hm[h.m - 1], h.y); } const d = new Date(n * DAY); return put3(L.d.g, d.getUTCDate(), L.d.gm[d.getUTCMonth()], d.getUTCFullYear()); };

  // ───── الختمة الشخصية: {cuts: حدود الأوراد, done: كم أُتم, base: {i, d} الورد i موعده اليوم d} ─────
  const plan = () => { const p = st.get('plan', null); return p && Array.isArray(p.cuts) && p.cuts.length > 1 ? p : null; };
  const size = p => p.cuts.length - 1;
  const due = (p, k) => p.base.d + k - p.base.i;
  const late = p => Math.max(0, Math.min(size(p), p.base.i + today() - p.base.d) - p.done);
  const begin = (d, start) => st.set('plan', { cuts: [0, ...split(0, d)], done: 0, base: { i: 0, d: start } });
  function setDone(k) {
    const p = plan(), was = p.done; p.done = k;
    if (k >= size(p) && was < size(p)) { p.end = today(); st.set('count', st.get('count', 0) + 1); }
    else if (k < size(p) && p.end) { delete p.end; st.set('count', Math.max(0, st.get('count', 0) - 1)); }
    st.set('plan', p);
  }
  function spread() { // النهاية كما هي، والباقي على الأيام الباقية ومنها اليوم
    const p = plan(), n = Math.max(1, due(p, size(p) - 1) - today() + 1), g = p.cuts[p.done];
    p.cuts = [...p.cuts.slice(0, p.done + 1), ...split(g, n)]; p.base = { i: p.done, d: today() }; st.set('plan', p); moved(p);
  }
  function shift() { const p = plan(); p.base = { i: p.done, d: today() }; st.set('plan', p); moved(p); }
  const moved = p => { render(); toast(T('moved', { d: date(due(p, size(p) - 1)) })); };

  // ───── أوصاف المقاطع ─────
  const span = (a, b, one, many) => a === b ? T(one, { n: a, a }) : T(many, { a, b });
  const juzText = (g, e) => span(juzOf(g), juzOf(e - 1), 'juz', 'juzs');
  const pageText = (g, e) => span(pageOf(g), pageOf(e - 1), 'page', 'pages');
  function ayat(g, e) {
    const [s, a] = ref(g), [z, b] = ref(e - 1), n = x => `<b>${esc(L.s[x - 1])}</b>&nbsp;${num.format(a && x === s && !n.x ? (n.x = 1, a) : b)}`; n.x = 0;
    return s === z ? `${n(s)}–${num.format(b)}` : `${n(s)} <i class="to">${icon('back')}</i> ${n(z)}`;
  }
  const mushaf = (s, a) => `/${lang === 'ar' ? '' : lang + '/'}mushaf.html#s=${s}&a=${a}`;
  /* آخر موضع في مصحف الموقع إن كان داخل المقطع، ليتابع منه */
  function readAt(g, e) {
    let last = null; try { last = JSON.parse(raw('mushaf:last')); } catch (x) {}
    const i = last && last.s >= 1 && last.s <= 114 ? AT[last.s - 1] + (last.a || 1) - 1 : -1;
    return i > g && i < e ? { on: true, to: ref(i) } : { on: false, to: ref(g) };
  }
  function actions(g, e, tag) {
    const r = readAt(g, e), ps = st.get('pos', null), on = ps && ps.g > g && ps.g < e;
    return `<div class="two"><a class="btn" href="${mushaf(...r.to)}"${IN ? '' : ' target="_blank" rel="opener"'}>${icon('book')}${esc(T(r.on ? 'read_on' : 'read'))}</a>
      <button class="btn" data-act="listen" data-g="${g}" data-e="${e}" data-tag="${tag}">${icon('play')}${esc(T(on ? 'listen_on' : 'listen'))}</button></div>`;
  }

  /* الحلقة: ثلاثون قوسًا بعدد الأجزاء. f(j) تعيد نسبة المقروء أو صنفًا للون */
  function ring(f, mid) {
    const R = 88, gap = 3.2, seg = 360 / 30; let out = '';
    const arc = (a, b) => { const p = t => { const r = (t - 90) * Math.PI / 180; return (100 + R * Math.cos(r)).toFixed(2) + ' ' + (100 + R * Math.sin(r)).toFixed(2); }; return `M${p(a)}A${R} ${R} 0 0 1 ${p(b)}`; };
    for (let j = 0; j < 30; j++) {
      const a = j * seg + gap / 2, b = (j + 1) * seg - gap / 2, v = f(j + 1);
      out += `<path d="${arc(a, b)}"${typeof v === 'string' ? ` class="${v}"` : ''}/>`;
      if (typeof v === 'number' && v > 0) out += `<path class="r2" d="${arc(a, a + (b - a) * Math.min(1, v))}"/>`;
    }
    return `<div class="ring"><svg viewBox="0 0 200 200" aria-hidden="true">${out}</svg><div>${mid}</div></div>`;
  }

  // ───── الشاشة الرئيسية ─────
  let form = null;
  function setupView() {
    if (!form) {
      const n = Math.min(10, Math.max(1, parseInt(query.get('n'), 10) || 1)), d = parseInt(query.get('d'), 10), s = day(query.get('s'));
      form = { d: d >= 1 && d <= 365 ? Math.max(1, Math.round(d / n)) : 30, s: s !== null && s > today() ? s : today() };
    }
    if (form.s < today()) form.s = today();
    const cuts = [0, ...split(0, form.d)], n = cuts.length - 1, whole = 30 % n === 0, sets = [7, 10, 15, 30, 60], own = form.own || !sets.includes(form.d), c = st.get('count', 0);
    return `<section class="card"><h2>${esc(T('setup'))}</h2>
      <div class="lb" id="dl">${esc(T('days'))}</div>
      <div class="chips" role="group" aria-labelledby="dl">${sets.map(x => `<button data-act="days" data-d="${x}" aria-pressed="${!own && x === form.d}">${num.format(x)}</button>`).join('')}<button class="w" data-act="own" aria-pressed="${own}">${esc(T('other'))}</button></div>
      ${own ? `<input id="own" type="number" inputmode="numeric" min="1" max="365" value="${form.d}" aria-label="${esc(T('days'))}">` : ''}
      <div class="lbs"><span class="lb" id="fl">${esc(T('from'))}</span>${HF ? `<span class="seg" role="group" aria-label="${esc(T('cal'))}">${['h', 'g'].map(c => `<button data-act="cal" data-v="${c}" aria-pressed="${hijri() === (c === 'h')}">${esc(T('cal_' + c))}</button>`).join('')}</span>` : ''}</div>
      <button class="btn from" id="from" data-act="calendar" aria-labelledby="fl from">${icon('cal')}${esc(date(form.s))}</button>
      <p class="sum" id="sum">${sum(n, whole)}</p>
      <button class="btn main" data-act="begin">${esc(T('start'))}</button>
      ${c ? `<p class="mut c">${esc(T('count', { n: c }))}</p>` : ''}</section>`;
  }
  /* التقويم: شهر كامل في شبكة، بالهجري أو الميلادي. m رقم اليوم الأول من الشهر المعروض */
  const LAST = 400, W0 = l => /^(ar|en|he|hi|ja|ko|zh|pt|th|tl|bn|ml|ta|te|ur|am|id)$/.test(l) ? 0 : /^(fa|ps)$/.test(l) ? 6 : 1; // أول الأسبوع
  const first = n => n + 1 - (hijri() ? hij(n).d : new Date(n * DAY).getUTCDate());
  const days = m => { if (hijri()) return hij(m + 29).d === 30 ? 30 : 29; const d = new Date(m * DAY); return Math.round((Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - d) / DAY); };
  const monthName = m => { if (hijri()) { const h = hij(m); return put3(L.d.my, 0, L.d.hm[h.m - 1], h.y); } const d = new Date(m * DAY); return put3(L.d.gy, 0, (L.d.gn || L.d.gm)[d.getUTCMonth()], d.getUTCFullYear()); };
  function calendar(m) {
    const t = today(), end = Math.max(t + LAST, form.s), n = days(m), w0 = W0(lang), wf = new Intl.DateTimeFormat(loc(), { weekday: 'narrow', timeZone: 'UTC' });
    const pad = ((m + 4) % 7 - w0 + 7) % 7; // اليوم 0 (1970-01-01) خميس
    const to = (x, ic, ok) => `<button class="ib" data-act="month" data-m="${x}" aria-label="${esc(monthName(x))}"${ok ? '' : ' disabled'}>${icon(ic, 'flip')}</button>`;
    const cell = (_, i) => { const x = m + i; return `<button data-act="pick" data-n="${x}"${i ? '' : ` style="grid-column-start:${pad + 1}"`} aria-label="${esc(date(x))}" aria-pressed="${x === form.s}"${x === t ? ' class="now" aria-current="date"' : ''}${x < t || x > end ? ' disabled' : ''}>${num.format(i + 1)}</button>`; };
    sheet(T('from'), `<div class="mh">${to(first(m - 1), 'prev1', m > t)}<b aria-live="polite">${esc(monthName(m))}</b>${to(m + n, 'chev', m + n <= end)}</div>
      <div class="cg">${Array.from({ length: 7 }, (_, i) => `<i aria-hidden="true">${esc(L.d.wd ? L.d.wd[(w0 + i) % 7] : wf.format(new Date((3 + w0 + i) * DAY)))}</i>`).join('')}${Array.from({ length: n }, cell).join('')}</div>`);
  }
  const sum = (n, whole) => `<b>${esc(whole ? T('per_juz', { n: 30 / n }) : T('per_pages', { n: Math.max(1, Math.round(604 / n)) }))}</b><br>${esc(T('ends', { d: date(form.s + n - 1) }))}`;
  function planView() {
    const p = plan(); if (!p) return setupView();
    const N = size(p), g = p.cuts[Math.min(p.done, N)], pct = Math.floor(g / TOTAL * 100), full = p.done >= N;
    const r = ring(j => { const a = juzStart(j), b = juzStart(j + 1); return g >= b ? 1 : g <= a ? 0 : (g - a) / (b - a); },
      full ? `<b class="big">${icon('check')}</b>` : `<b class="big">${new Intl.NumberFormat(loc(), { style: 'percent' }).format(pct / 100)}</b><span>${esc(T('ends', { d: date(Math.max(due(p, N - 1), today())) }))}</span>`);
    if (full) return `<section class="card c">${r}<h2>${esc(T('done_t'))}</h2><p>${esc(T('done_s'))}</p><p class="mut">${esc(T('count', { n: st.get('count', 1) }))}</p><button class="btn main" data-act="fresh">${esc(T('again'))}</button><button class="lnk" data-act="undo1">${esc(T('undo'))}</button></section>`;
    const e = p.cuts[p.done + 1], when = due(p, p.done), t = today(), n = late(p), wait = p.done === 0 && when > t;
    return `<section class="card">${r}
      ${when > t ? `<p class="ok">${wait ? esc(T('starts_in', { d: date(when) })) : icon('check') + esc(T('today_ok'))}</p>` : ''}
      ${n ? `<div class="late"><p>${esc(T('late', { n }))}</p><button data-act="spread">${esc(T('spread'))}</button><button data-act="shift">${esc(T('shift'))}</button></div>` : ''}
      <div class="wird"><div class="lb">${esc(T(when > t ? 'next' : 'today'))} <span>${esc(T('wird_n', { a: p.done + 1, b: N }))}</span></div>
      <h2>${esc(juzText(g, e))}</h2><p class="rng">${ayat(g, e)}</p><p class="mut">${esc(pageText(g, e))}${when > t ? ' · ' + esc(T('due', { d: date(when) })) : ''}</p></div>
      ${actions(g, e, 'me')}
      <button class="btn main" data-act="finish">${icon('check')}${esc(T('finish'))}</button>
      <button class="lnk" data-act="go" data-to="plan">${esc(T('all'))}</button></section>`;
  }
  const head = (title, back) => `<header${back ? '' : ' class="top0"'}>${back ? `<button class="ib bk" data-act="go" data-to="" aria-label="${esc(T('back'))}">${icon('back', 'flip')}</button>` : '<img src="/khatma/icon-192.png" width="36" height="36" alt="">'}<h1>${esc(title)}</h1><button class="ib" data-act="settings" aria-label="${esc(T('settings'))}">${icon('gear')}</button></header>`;
  const foot = () => `<footer><a href="https://trtel.vip/${lang === 'ar' ? '' : lang + '/'}">${esc(T('home'))}</a></footer>`;

  // ───── كل الأوراد ─────
  function listView() {
    const p = plan(); if (!p) return leave();
    const t = today();
    app.innerHTML = head(T('all'), 1) + `<main class="col all"><section class="card list">${Array.from({ length: size(p) }, (_, k) => {
      const g = p.cuts[k], e = p.cuts[k + 1], ok = k < p.done;
      return `<button class="row${ok ? ' did' : ''}${k === p.done ? ' cur' : ''}" data-act="upto" data-k="${k}" aria-pressed="${ok}"><span class="n">${ok ? icon('check') : num.format(k + 1)}</span><span><b>${esc(juzText(g, e))}</b> <small>${esc(pageText(g, e))}</small><span class="rng">${ayat(g, e)}</span></span><small class="d${!ok && due(p, k) < t ? ' l' : ''}">${ok ? '' : esc(date(due(p, k)))}</small></button>`; }).join('')}</section>
      </main>` + foot();
    const c = $('.cur'); if (c && p.done > 4) c.scrollIntoView({ block: 'center' });
  }

  // ───── التلاوة: آية بآية بعنصر صوت واحد ─────
  const au = new Audio(), warm = new Audio(); au.preload = 'auto'; warm.preload = 'auto'; document.body.append(au); // في الصفحة ليراه الموقع، فلا يعمل صوتان معًا
  let P = null; // {g الموضع, e النهاية, b البسملة الآن, tag, on, lv مصدر الصوت}
  const urls = f => srcs && (srcs.only && srcs.only[f] || srcs.urls) || ['https://everyayah.com/data/{folder}/{s}{a}.mp3', 'https://cdn.trtel.vip/everyayah/{folder}/{s}{a}.mp3'];
  const p3 = n => String(n).padStart(3, '0');
  const file = (g, b, lv) => { const f = RECS[rec()], [s, a] = b ? [1, 1] : ref(g); return (urls(f)[lv] || urls(f)[0]).replace('{folder}', f).replace('{s}', p3(s)).replace('{a}', p3(a)); };
  const opens = g => { const [s, a] = ref(g); return a === 1 && s !== 1 && s !== 9; }; // قبلها بسملة
  let slow = 0;
  function put(play) {
    clearTimeout(slow);
    au.src = file(P.g, P.b, P.lv); P.on = play; st.set('pos', { g: P.g });
    if (play) au.play().catch(e => { if (e.name === 'NotAllowedError') { P.on = false; mini(); } });
    media(); mini();
  }
  function start(g, e, tag) {
    const ps = st.get('pos', null), at = ps && ps.g > g && ps.g < e ? ps.g : g;
    P = { a: g, g: at, e, tag, b: opens(at), lv: 0, on: true }; put(true);
  }
  function step(d) {
    if (!P) return; const g = P.g + d;
    if (g < P.a || (d < 0 && P.b && g < P.a)) return;
    if (g >= P.e) { P = null; au.removeAttribute('src'); au.load(); st.set('pos', null); mini(); toast(T('aud_end')); return render(); }
    P.g = g; P.b = d > 0 && opens(g); P.lv = Math.min(P.lv, 1); put(P.on);
  }
  function toggle() { if (!P) return; if (P.err) { P.err = false; P.lv = 0; return put(true); } P.on = !P.on; P.on ? au.play().catch(() => {}) : au.pause(); mini(); }
  au.addEventListener('ended', () => { if (P.b) { P.b = false; put(true); } else step(1); });
  au.addEventListener('playing', () => { clearTimeout(slow); if (!P) return; P.err = false; if (P.b) warm.src = file(P.g, false, P.lv); else if (P.g + 1 < P.e) warm.src = file(P.g + 1, opens(P.g + 1), P.lv); mini(); });
  au.addEventListener('pause', () => { if (P && !au.ended && P.on && au.currentTime > 0 && !au.seeking && au.readyState > 2) { P.on = false; mini(); } });
  const fall = () => { if (!P || !P.on) return; if (P.lv + 1 < urls(RECS[rec()]).length) { P.lv++; put(true); } else { P.on = false; P.err = true; mini(); toast(T('aud_err')); } };
  au.addEventListener('error', () => { if (P && au.getAttribute('src')) fall(); });
  au.addEventListener('waiting', () => { clearTimeout(slow); slow = setTimeout(() => { if (P && P.lv === 0) fall(); }, 8000); });
  function media() {
    const m = navigator.mediaSession; if (!m || !P) return; const [s, a] = ref(P.g);
    try {
      m.metadata = new MediaMetadata({ title: T('ayah', { s: L.s[s - 1], a }), artist: L.r[rec()], album: T('app'), artwork: [{ src: '/khatma/icon-512.png', sizes: '512x512', type: 'image/png' }] });
      m.setActionHandler('play', toggle); m.setActionHandler('pause', toggle); m.setActionHandler('nexttrack', () => step(1)); m.setActionHandler('previoustrack', () => step(-1));
    } catch (e) {}
  }
  function mini() {
    document.body.classList.toggle('playing', !!P);
    if (!P) { bar.innerHTML = ''; return; }
    if (navigator.mediaSession) navigator.mediaSession.playbackState = P.on ? 'playing' : 'paused';
    const [s, a] = ref(P.g), ib = (i, act, t, c = '') => `<button class="ib ${c}" data-act="${act}" aria-label="${esc(T(t))}">${icon(i, c === 'pl' ? '' : 'flip')}</button>`;
    if (!bar.firstChild) bar.innerHTML = `<div class="play"><span class="nm"><b></b><small></small><i></i></span><span class="ct">${ib('prev', 'aprev', 'prev')}<button class="ib pl" data-act="toggle"></button>${ib('next', 'anext', 'nxt')}</span>${ib('x', 'aclose', 'close')}</div>`;
    $('.nm b', bar).textContent = T('ayah', { s: L.s[s - 1], a }); $('.nm small', bar).textContent = L.r[rec()];
    $('.nm i', bar).style.width = ((P.g - P.a + 1) / (P.e - P.a) * 100).toFixed(1) + '%';
    const b = $('.pl', bar); b.innerHTML = icon(P.on ? 'pause' : 'play'); b.setAttribute('aria-label', T(P.on ? 'pause' : 'play'));
  }

  // ───── النوافذ ─────
  function sheet(title, body) { dlg.innerHTML = `<div class="sh"><div class="sht"><h2>${esc(title)}</h2><button class="ib" data-act="close" aria-label="${esc(T('close'))}">${icon('x')}</button></div>${body}</div>`; if (!dlg.open) dlg.showModal(); }
  let tT = 0;
  function toast(s, undo) {
    clearTimeout(tT); say.innerHTML = `<div><span>${esc(s)}</span>${undo !== undefined ? `<button data-act="back1">${esc(T('undo'))}</button>` : ''}</div>`; undone = undo === undefined ? null : undo;
    tT = setTimeout(() => { say.innerHTML = ''; undone = null; }, undo !== undefined ? 7000 : 4500);
  }
  let undone = null;
  function settings() {
    const opt = (v, t, c) => `<option value="${v}"${c ? ' selected' : ''}>${esc(t)}</option>`;
    sheet(T('settings'), `${IN ? '' : `<label class="lb" for="sl">${esc(T('language'))}</label><select id="sl">${Object.keys(NAMES).filter(k => LANGS.includes(k)).map(k => opt(k, NAMES[k], k === lang)).join('')}</select>
      <div class="lb">${esc(T('theme'))}</div><div class="th">${Object.keys(THEMES).map(k => `<button data-act="theme" data-v="${k}" aria-pressed="${k === theme()}"><i style="background:${THEMES[k]}"></i>${esc(T('th_' + k))}</button>`).join('')}</div>`}
      <label class="lb" for="sr">${esc(T('reciter'))}</label><select id="sr">${L.r.map((n, i) => opt(i, n, i === rec())).join('')}</select>
      ${HF ? `<label class="lb" for="sc">${esc(T('cal'))}</label><select id="sc">${['h', 'g'].map(c => opt(c, T('cal_' + c), hijri() === (c === 'h'))).join('')}</select>` : ''}
      ${plan() ? `<button class="btn dl" data-act="stop">${esc(T('stop'))}</button>` : ''}
      <p class="mut">${esc(T('privacy'))}</p><p class="mut">${esc(T('sources'))}</p>`);
  }
  const site = () => { try { const h = parent.document.documentElement.dataset; return h.skin || h.theme; } catch (e) { return raw('theme'); } };
  const theme = () => { const s = IN ? site() : st.get('theme', null) || raw('theme'); return s === 'blue' || s === 'black' || s === 'dark' ? s : s === 'gold' ? 'dark' : 'paper'; };
  function paint() { const t = theme(); document.documentElement.dataset.theme = t; $('meta[name=theme-color]').content = THEMES[t]; }

  // ───── التنقل والأحداث ─────
  /* خطوة واحدة في السجل عند فتح «كل الأوراد»، والعودة ترجع إليها ولا تضيف غيرها: سحبة واحدة بعدها تخرج من الصفحة */
  function leave() { if (history.state && history.state.in) history.back(); else { history.replaceState(null, '', location.pathname + location.search); render(); } }
  function render() {
    if (location.hash === '#plan') return listView();
    app.innerHTML = head(T('app')) + `<main class="col">${planView()}</main>` + foot();
  }
  addEventListener('hashchange', () => { if (dlg.open) dlg.close(); render(); scrollTo(0, 0); });
  let shownDay = 0;
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (!dlg.open && (!form || !$('#fl') || shownDay !== today())) { shownDay = today(); render(); } });
  if (IN) try { new MutationObserver(paint).observe(parent.document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-skin'] }); document.documentElement.classList.add('in'); } catch (e) {}
  addEventListener('storage', e => { if (/^(khatma\.(plan|cal)|mushaf:last)$/.test(e.key || '') && L && !dlg.open) render(); });
  const ACT = {
    go: d => { if (!d.to) return leave(); history.pushState({ in: 1 }, '', '#' + d.to); render(); scrollTo(0, 0); },
    settings, close: () => dlg.close(),
    days: d => { form.d = +d.d; form.own = false; render(); }, own: () => { form.own = true; render(); const i = $('#own'); i.focus(); i.select(); },
    begin: () => { begin(form.d, form.s); form = null; if (query.get('lang')) st.set('lang', lang); if (location.search) history.replaceState(null, '', location.pathname); ['d', 'n', 's', 'lang'].forEach(k => query.delete(k)); render(); scrollTo(0, 0); },
    finish: () => { const k = plan().done; setDone(k + 1); render(); toast(T('marked', { n: k + 1 }), k); scrollTo(0, 0); },
    back1: () => { const k = undone; say.innerHTML = ''; if (k !== null) { setDone(k); render(); } },
    undo1: () => { setDone(plan().done - 1); render(); }, fresh: () => { st.set('plan', null); render(); },
    upto: d => { const p = plan(), was = p.done, k = +d.k < was ? +d.k : +d.k + 1, y = scrollY; setDone(k); if (k >= size(p)) return leave(); render(); scrollTo(0, y); toast(T('marked', { n: k }), was); },
    stop: () => sheet(T('stop'), `<p>${esc(T('stop_q'))}</p><button class="btn danger" data-act="stop2">${esc(T('stop_yes'))}</button><button class="btn" data-act="close">${esc(T('cancel'))}</button>`),
    stop2: () => { st.set('plan', null); dlg.close(); au.pause(); P = null; mini(); location.hash ? leave() : render(); }, spread, shift,
    listen: d => { if (dlg.open) dlg.close(); start(+d.g, +d.e, d.tag); }, toggle, anext: () => step(1), aprev: () => step(-1), aclose: () => { au.pause(); P = null; mini(); render(); },
    cal: d => { st.set('cal', d.v); render(); },
    calendar: () => { calendar(first(form.s)); const b = $('.cg [aria-pressed=true]', dlg); if (b) b.focus(); },
    month: d => { const back = +d.m < +$('.cg button', dlg).dataset.n; calendar(+d.m); const b = $$('.mh button', dlg)[back ? 0 : 1]; (b.disabled ? $('.cg button:enabled', dlg) : b).focus(); },
    pick: d => { form.s = +d.n; dlg.close(); render(); $('#from').focus(); },
    theme: d => { st.set('theme', d.v); paint(); settings(); } };
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && ACT[b.dataset.act]) ACT[b.dataset.act](b.dataset, b); else if (e.target === dlg) dlg.close(); });
  document.addEventListener('input', e => {
    const x = e.target;
    if (x.id === 'own') {
      const v = parseInt(x.value, 10); if (!(v >= 1 && v <= 365)) return; form.d = v;
      const n = split(0, form.d).length; $('#sum').innerHTML = sum(n, 30 % n === 0);
    }
  });
  document.addEventListener('change', async e => {
    const x = e.target;
    if (x.id === 'sl') { st.set('lang', x.value); query.delete('lang'); await loadLang(x.value); render(); mini(); settings(); }
    if (x.id === 'sc') { st.set('cal', x.value); render(); }
    if (x.id === 'sr') { st.set('who', RECS[+x.value]); if (P) { P.lv = 0; put(P.on); } }
  });

  // ───── البدء ─────
  const LANGS = Object.keys(NAMES);
  const code = l => { l = String(l || '').toLowerCase().split('-')[0]; return { in: 'id', iw: 'he', fil: 'tl' }[l] || l; };
  const loc = () => [lang === 'ar' ? 'ar-u-nu-latn' : lang === 'tl' ? 'fil' : lang, 'en'];
  async function loadLang(l) {
    try { L = await json(`/khatma/i18n/${l}.json`); lang = l; } catch (e) { if (l === 'en') throw e; return loadLang('en'); }
    num = new Intl.NumberFormat(loc(), { useGrouping: false });
    const h = document.documentElement; h.lang = lang; h.dir = RTL.includes(lang) ? 'rtl' : 'ltr'; document.title = T('app'); $('meta[name=description]').content = T('tagline');
  }
  function pick() {
    const q = code(query.get('lang')); if (query.get('lang')) return LANGS.includes(q) ? q : 'en';
    const own = st.get('lang', null) || raw('lang'); if (own) return LANGS.includes(own) ? own : 'en';
    if (/bot|crawl|spider|slurp|google|bing|yandex|baidu|lighthouse|preview/i.test(navigator.userAgent)) return 'ar';
    return (navigator.languages || [navigator.language]).map(code).find(x => LANGS.includes(x)) || 'en';
  }
  paint();
  async function boot() {
    try {
      const [, m] = await Promise.all([loadLang(pick()), json('/mushaf/meta.json')]);
      META = m; m.surahs.forEach((s, i) => { AT[i + 1] = AT[i] + s[2]; });
    } catch (e) { const ar = pick() === 'ar'; app.innerHTML = `<main class="col"><section class="card c"><p>${ar ? 'تعذّر الاتصال. تحقق من الإنترنت ثم أعد المحاولة.' : 'Could not connect. Check your internet connection and try again.'}</p><button class="btn main" onclick="location.reload()">${ar ? 'إعادة المحاولة' : 'Try again'}</button></section></main>`; return; }
    shownDay = today(); render();
    fetch('/app/audio-sources.json').then(r => r.json()).then(o => { const s = o.v === 1 && o.sets.everyayah; if (s && Array.isArray(s.urls) && s.urls.length && s.urls.every(u => /^https:\/\/.*\{s\}.*\{a\}/.test(u))) srcs = s; }).catch(() => {});
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/khatma/sw.js', { scope: '/khatma/' }).then(() => navigator.serviceWorker.ready).then(() => caches.open('khatma-v5')).then(c => { const u = `/khatma/i18n/${lang}.json`; return c.match(u).then(x => x || c.add(u)); }).catch(() => {});
  }
  boot();
})();
