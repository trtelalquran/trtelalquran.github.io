/* «حفظ ومراجعة» (2026-12-28): صفحة واحدة بلا مكتبات. كل شيء في المتصفح (localStorage بالبادئة hifz.)، والحساب في core.js.
   النص والتفسير من ملفات مصحف الموقع، والتلاوة آية بآية من المصادر في app/audio-sources.json. */
(function () {
  'use strict';
  const DAY = 864e5, TOTAL = 6236, AUDIO = 'hifz-audio', C0 = self.HifzCore, G = C0.GAPS;
  const NAMES = {
    ar: 'العربية', en: 'English', am: 'አማርኛ', az: 'Azərbaycanca', bg: 'Български', bn: 'বাংলা', bs: 'Bosanski', de: 'Deutsch', el: 'Ελληνικά', es: 'Español', fa: 'فارسی', fr: 'Français',
    ha: 'Hausa', he: 'עברית', hi: 'हिन्दी', hr: 'Hrvatski', id: 'Bahasa Indonesia', it: 'Italiano', ja: '日本語', kk: 'Қазақша', ko: '한국어', mk: 'Македонски', ml: 'മലയാളം', ms: 'Bahasa Melayu',
    nl: 'Nederlands', ps: 'پښتو', pt: 'Português', ro: 'Română', ru: 'Русский', so: 'Soomaali', sq: 'Shqip', sr: 'Српски', sv: 'Svenska', sw: 'Kiswahili', ta: 'தமிழ்', te: 'తెలుగు', th: 'ไทย',
    tl: 'Filipino', tr: 'Türkçe', uk: 'Українська', ur: 'اردو', uz: 'Oʻzbekcha', vi: 'Tiếng Việt', zh: '中文' };
  const LANGS = Object.keys(NAMES), IN = window.parent !== window; // IN: داخل قسم «الختمة والحفظ» في الموقع، فاللغة والمظهر والرجوع منه
  const RTL = ['ar', 'fa', 'he', 'ps', 'ur'], THEMES = { paper: '#f5efe2', blue: '#e4edf6', dark: '#0f1a26', black: '#000000' };
  const RECS = ['Husary_128kbps', 'Husary_Muallim_128kbps', 'Minshawy_Murattal_128kbps', 'Alafasy_128kbps', 'Abdurrahmaan_As-Sudais_192kbps', 'Saood_ash-Shuraym_128kbps', 'Muhammad_Ayyoub_128kbps'], MUALLIM = 1;
  const IC = {
    back: 'M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z', check: 'M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z',
    gear: 'M19.4 13a7.8 7.8 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7 7 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.8 7.8 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7 7 0 0 0 1.7-1l2.4 1 2-3.400zM13 15.500a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z',
    play: 'M8 5v14l11-7z', pause: 'M6 19h4V5H6zm8-14v14h4V5z', prev: 'M6 6h2v12H6zm3.5 6 8.5 6V6z', next: 'M16 6h2v12h-2zM6 18l8.5-6L6 6z',
    x: 'M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z', chev: 'M10 6 8.6 7.4 13.2 12l-4.6 4.600L10 18l6-6z',
    rep: 'M7 7h10v3l4-4-4-4v3H5v6h2zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2z', tune: 'M3 17v2h6v-2zM3 5v2h10V5zm10 16v-2h8v-2h-8v-2h-2v6zM7 9v2H3v2h4v2h2V9zm14 4v-2H11v2zm-6-4h2V7h4V5h-4V3h-2z',
    down: 'M19 9h-4V3H9v6H5l7 7zM5 18v2h14v-2z', eye: 'M12 5C7 5 2.7 8.1 1 12c1.7 3.9 6 7 11 7s9.3-3.1 11-7c-1.7-3.9-6-7-11-7zm0 11.500a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm0-2.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4z' };

  let broken = false;
  const st = {
    get(k, d) { try { const v = localStorage.getItem('hifz.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { v === null ? localStorage.removeItem('hifz.' + k) : localStorage.setItem('hifz.' + k, JSON.stringify(v)); } catch (e) { if (!broken) { broken = true; toast(T('full')); } } } };
  const raw = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const icon = (n, c = '') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
  const json = u => fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const app = $('#app'), bar = $('#bar'), dlg = $('#dlg'), say = $('#say');

  let L, lang, num, rel, META, C, AT = [0], srcs = null;
  const T = (k, o = {}) => L.t[k].replace(/\{(\w)\}/g, (m, x) => o[x] === undefined ? m : typeof o[x] === 'number' ? num.format(o[x]) : o[x]);
  const query = new URLSearchParams(location.search);
  const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY; };
  const when = d => rel.format(Math.max(0, d - today()), 'day');
  const ref = g => { const s = C.surah(g); return [s, g - AT[s - 1] + 1]; };
  const juz = j => j > 30 ? TOTAL : AT[META.juz[j - 1][0] - 1] + META.juz[j - 1][1] - 1;
  const total = l => l.reduce((n, x) => n + x.e - x.g, 0);
  const range = (g, e) => { const [s, a] = ref(g), b = a + e - g - 1; return `<b>${esc(L.s[s - 1])}</b> <span class="nb">${num.format(a)}${b > a ? '–' + num.format(b) : ''}</span>`; };

  // ───── التخزين ─────
  const items = () => st.get('items', []), keep = l => st.set('items', l), cfg = () => C0.cfg(st.get('cfg', null));
  const log = () => { const l = st.get('log', null); return l && l.d === today() ? l : { d: today(), n: 0, r: 0, x: 0 }; }; // n جديد، r مراجعة، x زيادة على الحد
  const bump = (k, n = 1) => { const l = log(); l[k] += n; st.set('log', l); };
  const rep = () => ({ each: 5, whole: 3, gap: false, rate: 1, ...st.get('rep', {}) });
  const rec = () => RECS[st.get('rec', MUALLIM)] ? st.get('rec', MUALLIM) : MUALLIM;
  function todo() { // ما حان وقته وما يُعرض منه اليوم
    const l = log(), all = C0.due(items(), today()); return { all, now: all.slice(0, Math.max(0, cfg().cap + l.x - l.r)) };
  }
  const cur = () => { // المقطع الجديد الجاري يثبت ولو تغير المقدار
    const c = st.get('cur', null), l = items();
    if (c && Number.isInteger(c.g) && c.g >= 0 && c.e <= TOTAL && c.e > c.g && C.surah(c.g) === C.surah(c.e - 1) && (c.own || !l.some(x => x.g < c.e && c.g < x.e))) return c;
    const n = C.next(l, cfg()); st.set('cur', n); return n;
  };

  // ───── الخطة ─────
  let form = null;
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const alone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const opt = (v, t, c) => `<option value="${v}"${c ? ' selected' : ''}>${esc(t)}</option>`;
  const surahs = s => L.s.map((n, i) => opt(i + 1, `${num.format(i + 1)}. ${n}`, i + 1 === s)).join('');
  const seg = (act, list, now, label) => `<div class="chips" role="group" aria-label="${esc(label)}" style="--n:${list.length}">${list.map(([v, t]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${String(v) === String(now)}">${esc(t)}</button>`).join('')}</div>`;
  function planView(first) {
    const c = cfg() || { from: 114, dir: -1, size: 5, cap: 10 }; form = form || { ...c, own: !(c.from === 114 && c.dir === -1) && !(c.from === 2 && c.dir === 1) };
    const f = form, way = f.own ? 'own' : f.dir === 1 ? 'down' : 'up';
    app.innerHTML = head(T(first ? 'app' : 'plan'), !first) + `<main class="col">${first ? `<p class="lead">${esc(T('intro'))}</p>` : ''}${first && ios && !alone() ? `<p class="note">${esc(T('ios'))}</p>` : ''}
      <section class="card"><h2>${esc(T('setup'))}</h2>
      <div class="lb">${esc(T('from'))}</div><div class="opts" role="group" aria-label="${esc(T('from'))}">${[['up', 'up'], ['down', 'down'], ['own', 'pick']].map(([v, t]) => `<button data-act="way" data-v="${v}" aria-pressed="${v === way}">${esc(T(t))}</button>`).join('')}</div>
      ${f.own ? `<select id="fs" aria-label="${esc(T('surah'))}">${surahs(f.from)}</select>` : ''}
      <div class="lb">${esc(T('amount'))}</div>${seg('size', [3, 5, 10].map(n => [n, `${num.format(n)} ${T('ayat')}`]).concat([['half', T('half')], ['page', T('page')]]), f.size, T('amount'))}
      <div class="lb">${esc(T('cap'))}</div>${seg('cap', [5, 10, 20].map(n => [n, num.format(n)]), f.cap, T('cap'))}<p class="mut">${esc(T('cap_s'))}</p>
      <button class="btn main" data-act="begin">${esc(T(first ? 'start' : 'save'))}</button></section>
      ${first ? `<button class="lnk" data-act="imp">${esc(T('imp'))}</button>` : `<button class="btn" data-act="old">${icon('check')}${esc(T('old'))}</button>`}</main>` + foot();
  }

  // ───── الرئيسية ─────
  const head = (title, back) => `<header${back ? '' : ' class="top0"'}>${back ? `<button class="ib" data-act="back" aria-label="${esc(T('back'))}">${icon('back', 'flip')}</button>` : '<img src="/hifz/icon-192.png" width="36" height="36" alt="">'}<h1>${title}</h1><button class="ib" data-act="settings" aria-label="${esc(T('settings'))}">${icon('gear')}</button></header>`;
  const foot = () => `<footer><a href="https://trtel.vip/${lang === 'ar' ? '' : lang + '/'}">${esc(T('home'))}</a></footer>`;
  function homeView() {
    const l = items(), d = todo(), g = log(), c = cfg(), n = cur(), next = l.reduce((m, x) => x.due > today() ? Math.min(m, x.due) : m, Infinity), heavy = d.all.length > c.cap * 2 && !st.get('any', 0);
    const fresh = !n ? `<p>${esc(T('new_end'))}</p>`
      : g.n && !(n.on || n.own) ? `<p class="ok">${icon('check')}${esc(T('new_ok'))}</p><button class="btn" data-act="new">${esc(T('new_more'))}</button>`
      : `<p class="big">${range(n.g, n.e)}</p>${heavy && !n.on ? `<p class="note">${esc(T('new_wait'))}</p><button class="btn" data-act="new">${esc(T('new_any'))}</button>` : `<button class="btn ${d.now.length ? '' : 'main'}" data-act="new">${esc(T(n.on ? 'new_on' : 'new_go'))}</button>`}`;
    const rev = d.now.length ? `<div class="rows">${d.now.slice(0, 5).map(row).join('')}</div>${d.now.length > 5 ? `<p class="mut c">+${num.format(d.now.length - 5)}</p>` : ''}<button class="btn main" data-act="review">${esc(T('rev_go'))}</button>`
      : `<p class="${g.r ? 'ok' : 'mut'}">${g.r ? icon('check') : ''}${esc(T(g.r ? 'rev_ok' : 'rev_none'))}</p>${d.all.length ? `<p class="mut">${esc(T('rev_left', { n: d.all.length }))}</p><button class="btn" data-act="more">${esc(T('rev_more'))}</button>` : next < Infinity ? `<p class="mut">${esc(T('rev_next', { d: when(next) }))}</p>` : ''}`;
    const have = total(l);
    app.innerHTML = head(esc(T('app'))) + `<main class="duo"><section class="card"><h2>${esc(T('rev'))}${d.now.length ? ` <span class="pill">${num.format(d.now.length)}</span>` : ''}</h2>${rev}</section>
      <section class="card"><h2>${esc(T('new'))}</h2>${fresh}<button class="lnk" data-act="own">${esc(T('own'))}</button></section>
      <section class="card wide"><h2>${esc(T('prog'))}</h2><div class="track"><i style="width:${(have / TOTAL * 100).toFixed(2)}%"></i></div><p>${esc(T('prog_a', { a: have, b: TOTAL }))}</p>
      <div class="two"><button class="btn" data-act="go" data-to="map">${esc(T('prog_all'))}</button><button class="btn" data-act="old">${esc(T('old'))}</button></div></section></main>` + foot();
  }
  const row = x => `<button class="row" data-act="open" data-g="${x.g}"><span>${range(x.g, x.e)}${x.re ? `<small class="l">${esc(T('again'))}</small>` : ''}</span>${icon('chev', 'flip')}</button>`;

  // ───── السور ─────
  function mapView() {
    const l = items(), t = today();
    app.innerHTML = head(esc(T('prog')), 1) + `<main class="wideCol"><p class="c">${esc(T('prog_a', { a: total(l), b: TOTAL }))}</p><div class="map">${L.s.map((n, i) => {
      const mine = l.filter(x => x.g >= AT[i] && x.e <= AT[i + 1]), p = total(mine) / (AT[i + 1] - AT[i]), late = mine.some(x => x.due <= t);
      return `<button data-act="surah" data-s="${i + 1}" class="${late ? 'late' : ''}"><small>${num.format(i + 1)}</small><b>${esc(n)}</b><span class="track"><i style="width:${(p * 100).toFixed(1)}%"></i></span>${late ? `<span class="sr">${esc(T('map_due'))}</span>` : ''}</button>`; }).join('')}</div></main>` + foot();
  }
  function surahSheet(s) {
    const l = items().filter(x => x.g >= AT[s - 1] && x.e <= AT[s]), full = total(l) === AT[s] - AT[s - 1];
    sheet(L.s[s - 1], `<p class="mut">${esc(T('prog_a', { a: total(l), b: AT[s] - AT[s - 1] }))}</p>${l.length ? `<div class="rows">${l.map(x => `<button class="row" data-act="open" data-g="${x.g}"><span>${range(x.g, x.e)}<small>${esc(x.due <= today() ? T('map_due') : T('due_at', { d: when(x.due) }))}</small></span>${icon('chev', 'flip')}</button>`).join('')}</div>` : ''}
      ${full ? '' : `<button class="btn" data-act="sadd" data-s="${s}">${icon('check')}${esc(T('map_add'))}</button>`}${l.length ? `<button class="lnk red" data-act="sdel" data-s="${s}">${esc(T('map_del'))}</button>` : ''}`);
  }
  let chosen = new Set();
  function oldSheet() {
    const l = items();
    sheet(T('old'), `<p>${esc(T('old_s'))}</p><div class="grid">${Array.from({ length: 30 }, (_, i) => {
      const a = juz(i + 1), b = juz(i + 2); let n = 0; for (const x of l) n += Math.max(0, Math.min(x.e, b) - Math.max(x.g, a));
      return `<button data-act="oj" data-j="${i + 1}" aria-label="${esc(T('juz', { n: i + 1 }))}" ${n >= b - a ? 'disabled class="did"' : `aria-pressed="${chosen.has(i + 1)}"`}>${num.format(i + 1)}</button>`; }).join('')}</div>
      <button class="btn main" data-act="oadd" ${chosen.size ? '' : 'disabled'}>${esc(T('old_add'))}</button>`);
  }
  const addOld = (l, g, e) => C.old(l, g, e, today(), Math.max(3, Math.round(cfg().cap * .7)));
  function ownSheet(o) {
    const n = AT[o.s] - AT[o.s - 1]; o.a = Math.min(Math.max(1, o.a), n); o.b = Math.min(Math.max(o.a, o.b), n, o.a + 39);
    const nums = (a, b, v) => Array.from({ length: b - a + 1 }, (_, i) => opt(a + i, num.format(a + i), a + i === v)).join('');
    pickd = o; sheet(T('own'), `<label class="lb" for="os">${esc(T('surah'))}</label><select id="os">${surahs(o.s)}</select><div class="two"><div><label class="lb" for="oa">${esc(T('from_a'))}</label><select id="oa">${nums(1, n, o.a)}</select></div><div><label class="lb" for="ob">${esc(T('to_a'))}</label><select id="ob">${nums(o.a, Math.min(n, o.a + 39), o.b)}</select></div></div><button class="btn main" data-act="osave">${esc(T('new_go'))}</button>`);
  }
  let pickd = null;

  // ───── شاشة المقطع ─────
  let S = null; // {g, e, s, mode: 'new'|'rev', item, lv درجة الإخفاء, words نصوص الآيات}
  const texts = {};
  const text = s => texts[s] || (texts[s] = json(`/mushaf/q/${s}.json`).catch(e => { delete texts[s]; throw e; }));
  const ARN = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  async function openPart(x, mode) {
    stop(); const s = C.surah(x.g), me = S = { g: x.g, e: x.e, s, mode, item: mode === 'rev' ? x : null, lv: mode === 'rev' ? 4 : 1 };
    app.innerHTML = head(range(x.g, x.e), 1) + `<main class="col"><div class="wait"></div></main>`;
    try { me.words = (await text(s)).slice(x.g - AT[s - 1], x.e - AT[s - 1]).map(t => t.split(' ')); }
    catch (e) { if (S === me) app.innerHTML = head(range(x.g, x.e), 1) + `<main class="col"><section class="card c"><p>${esc(T('net'))}</p><button class="btn main" data-act="again">${esc(T('retry'))}</button></section></main>`; return; }
    if (S !== me) return;
    partView(); findKept();
  }
  const letter = /[\u0621-\u064a\u0671]/;
  const hides = (i, lv, first) => lv === 4 || (lv === 3 && i !== first) || (lv === 2 && (i - first) % 2 === 1);
  function ayahs() {
    const bsm = S.g === AT[S.s - 1] && S.s !== 1 && S.s !== 9 ? `<p class="bsm">${META.bsm}</p>` : '';
    return bsm + `<p class="ayat">${S.words.map((w, k) => { const first = w.findIndex(x => letter.test(x)), a = S.g + k - AT[S.s - 1] + 1;
      return `<span class="ay" data-k="${k}">${w.map((x, i) => letter.test(x) && hides(i, S.lv, first) ? `<span class="h" aria-hidden="true">${x}</span>` : `<span>${x}</span>`).join(' ')}&nbsp;<button class="an" data-act="ayah" data-a="${a}" aria-label="${esc(T('ayah', { s: L.s[S.s - 1], a }))}">${ARN(a)}</button></span>`; }).join(' ')}</p>`;
  }
  function partView() {
    const re = S.mode === 'rev', x = S.item, day = h => when(C0.rate(x, h, today()).due);
    app.innerHTML = head(range(S.g, S.e), 1) + `<main class="part"><section class="card page"><div class="lb">${esc(T('lv'))}</div>${seg('lv', [1, 2, 3, 4].map(n => [n, T('lv' + n)]), S.lv, T('lv'))}
      <div id="text" lang="ar" dir="rtl">${ayahs()}</div><div id="peek"></div></section>
      <div class="side"><section class="card"><h2>${esc(T('rep'))}</h2><button class="btn ${re ? '' : 'main'}" data-act="rep">${icon('rep')}${esc(T('rep_go'))}</button><button class="btn" data-act="once">${icon('play')}${esc(T('once'))}</button>
      <div class="two"><button class="lnk ic" data-act="repset">${icon('tune')}${esc(T('rep_set'))}</button><span id="kept"></span></div></section>
      <section class="card">${re ? `<h2>${esc(T('how'))}</h2><div class="rate"><button class="btn main" data-act="rate" data-h="good">${esc(T('good'))}<small>${esc(day('good'))}</small></button><button class="btn" data-act="rate" data-h="slip">${esc(T('slip'))}<small>${esc(day('slip'))}</small></button><button class="btn" data-act="rate" data-h="redo">${esc(T('redo'))}<small>${esc(T('redo_d'))}</small></button></div>`
        : `<button class="btn main" data-act="saved">${icon('check')}${esc(T('saved'))}</button><p class="mut c">${esc(T('saved_s', { d: when(today() + 1) }))}</p>`}</section></div></main>`;
    peek(); keptView();
  }
  const peek = () => { const n = $$('#text .h').length; $('#peek').innerHTML = S.lv === 1 ? '' : `<button class="btn" data-act="peek" ${n ? '' : 'disabled'}>${icon('eye')}${esc(T('peek'))}</button><p class="mut c">${esc(T('peek_s'))}</p>`; };
  const show = w => { w.classList.remove('h'); w.removeAttribute('aria-hidden'); const b = $('[data-act=peek]'); if (b) b.disabled = !$('#text .h'); };
  function level(n) { S.lv = n; $('#text').innerHTML = ayahs(); $$('[data-act=lv]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(n))); peek(); mark(); }
  function leave() { stop(); S = null; for (const u of blobs.values()) URL.revokeObjectURL(u); blobs.clear(); }
  function saved() {
    const redo = items().some(x => x.g === S.g && x.e === S.e && x.re), x = C0.fresh(S.g, S.e, today()); keep(C.put(items(), x)); bump(redo ? 'r' : 'n');
    if (!redo) st.set('cur', null); st.set('any', 0);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    go('', 1); toast(T('saved_t', { d: when(x.due) }));
  }
  function rate(how) {
    const x = C0.rate(S.item, how, today()), l = items().map(y => y.g === x.g && y.e === x.e ? x : y); keep(l);
    if (how === 'redo') { go('r=' + x.g, 1); toast(T('redo_s')); return; }
    bump('r'); const n = todo().now[0];
    toast(n ? T('rated', { d: when(x.due) }) : T('fin')); go(n ? 'r=' + n.g : '', 1);
  }
  async function ayahSheet(a) {
    const s = S.s, b = `<button class="btn" data-act="hear" data-a="${a}">${icon('play')}${esc(T('hear'))}</button><a class="btn" href="/${lang === 'ar' ? '' : lang + '/'}mushaf.html#s=${s}&a=${a}" ${IN ? '' : 'target="_blank" rel="opener"'}>${esc(T('mushaf'))}</a>`, title = T('ayah', { s: L.s[s - 1], a });
    sheet(title, b); const box = $('.sh');
    if (lang !== 'ar') { // ترجمة المعاني المعتمدة للغة، بنصها واسمها وإصدارها من QuranEnc، من الموقع أو من مستودع الترجمات
      const m = L.m, q = f => json('/quran-tr/' + f).catch(() => json('https://raw.githubusercontent.com/trtelalquran/quran-tr/main/' + f));
      try {
        const [t, x] = await Promise.all([q(`${m.k}/${s}.json`), q('index.json').catch(() => ({}))]), v = t[a - 1], [txt, note] = Array.isArray(v) ? v : [v], fl = x[m.k] && x[m.k].fill, k = fl && fl.surahs.includes(s) ? fl.from : m.k, ver = x[k] && x[k].version, nm = k !== m.k ? x[k].title : fl ? fl.title : x[k] ? x[k].title : m.n; /* fill: سورة مأخوذة من مترجم آخر حتى تكتمل */ if (!txt || $('.sh') !== box || !dlg.open) return;
        box.insertAdjacentHTML('beforeend', `<div class="lb">${esc(T('meaning'))}</div><p lang="${m.l}" dir="${m.d}" class="mean">${esc(txt)}</p>${note ? `<p lang="${m.l}" dir="${m.d}" class="mut mean">${esc(note)}</p>` : ''}<p class="mut"><a href="https://quranenc.com/en/browse/${k}/${s}" target="_blank" rel="noopener"><bdi>${esc(nm)}</bdi>${ver ? ` <bdi>(${esc(ver)})</bdi>` : ''}</a></p>`);
      } catch (e) {}
      return;
    }
    try {
      const t = (await json(`/mushaf/t/${s}.json`))[a - 1], many = Array.isArray(t); if (!t || $('.sh') !== box || !dlg.open) return;
      box.insertAdjacentHTML('beforeend', `<div class="lb">${esc(T('meaning'))}</div>${many ? `<p class="mut">${esc(`تفسير الآيات من ${t[0]} إلى ${t[1]}`)}</p>` : ''}<p>${esc((many ? t[2] : t).replace(/_/g, ''))}</p><p class="mut">المختصر في تفسير القرآن الكريم، مركز تفسير للدراسات القرآنية</p>`);
    } catch (e) {}
  }

  // ───── التلاوة: عنصر صوت واحد، وQ خطوات من core.steps ─────
  const au = new Audio(), warm = new Audio(); au.preload = 'auto'; warm.preload = 'auto'; document.body.append(au); // في الصفحة ليراه الموقع، فلا يعمل صوتان معًا
  let Q = null, slow = 0; // {l الخطوات, i, on, lv المصدر, kind}
  const blobs = new Map(); // ما حمّله المستخدم من هذا المقطع
  const urls = f => srcs && (srcs.only && srcs.only[f] || srcs.urls) || ['https://everyayah.com/data/{folder}/{s}{a}.mp3', 'https://cdn.trtel.vip/everyayah/{folder}/{s}{a}.mp3'];
  const p3 = n => String(n).padStart(3, '0');
  const path = (g, b) => { const [s, a] = b ? [1, 1] : ref(g); return `${RECS[rec()]}/${p3(s)}${p3(a)}`; };
  const net = (p, lv) => { const [f, n] = p.split('/'); return (urls(f)[lv] || urls(f)[0]).replace('{folder}', f).replace('{s}', n.slice(0, 3)).replace('{a}', n.slice(3)); };
  const file = x => { const p = path(x.g, x.k === 'b'); return blobs.get(p) || net(p, Q.lv); };
  const sid = x => x.k + (x.k === 'j' ? x.to : x.k === 'w' ? x.i : x.g);
  function play(l, kind) { if (!l.length) return; stop(); Q = { l, i: 0, on: true, lv: 0, kind }; put(); }
  function stop() { clearTimeout(slow); Q = null; au.pause(); au.muted = false; if (au.getAttribute('src')) { au.removeAttribute('src'); au.load(); } mini(); mark(); }
  function put() {
    clearTimeout(slow); const x = Q.l[Q.i], u = file(x);
    au.muted = !!x.q; // صمت بطول الآية: تُشغَّل بلا صوت، فتبقى التلاوة حية والشاشة مطفأة
    if (au.src === u && !au.error) au.currentTime = 0; else au.src = u;
    au.defaultPlaybackRate = au.playbackRate = rep().rate;
    if (Q.on) au.play().catch(e => { if (Q && e.name === 'NotAllowedError') { Q.on = false; mini(); } });
    media(); mini(); mark(true);
  }
  function step(d) { // زرا السابق والتالي ينقلان إلى الآية أو الوصل أو الإعادة، لا إلى المرة
    if (!Q) return; const id = sid(Q.l[Q.i]); let i = Q.i;
    if (d > 0) { while (i < Q.l.length && sid(Q.l[i]) === id) i++; if (i >= Q.l.length) return stop(); }
    else { while (i > 0 && sid(Q.l[i - 1]) === id) i--; if (i > 0) { const p = sid(Q.l[--i]); while (i > 0 && sid(Q.l[i - 1]) === p) i--; } }
    Q.i = i; put();
  }
  function toggle() { if (!Q) return; if (Q.err) { Q.err = false; Q.lv = 0; Q.on = true; au.removeAttribute('src'); return put(); } Q.on = !Q.on; Q.on ? au.play().catch(() => {}) : au.pause(); mini(); }
  au.addEventListener('ended', () => { if (!Q) return; if (Q.i + 1 >= Q.l.length) return stop(); Q.i++; put(); });
  au.addEventListener('playing', () => {
    clearTimeout(slow); if (!Q) return; Q.err = false;
    const now = Q.l[Q.i], n = Q.l.slice(Q.i + 1).find(x => x.g !== now.g || x.k === 'b' !== (now.k === 'b')); if (n) { const u = file(n); if (warm.src !== u) warm.src = u; } mini();
  });
  au.addEventListener('pause', () => { if (Q && !au.ended && Q.on && au.currentTime > 0 && !au.seeking && au.readyState > 2) { Q.on = false; mini(); } });
  const fall = () => { if (!Q || !Q.on) return; if (Q.lv + 1 < urls(RECS[rec()]).length) { Q.lv++; put(); } else { Q.on = false; Q.err = true; mini(); toast(T('err')); } };
  au.addEventListener('error', () => { if (Q && au.getAttribute('src')) fall(); });
  au.addEventListener('waiting', () => { clearTimeout(slow); slow = setTimeout(() => { if (Q && Q.lv === 0) fall(); }, 8000); });
  const label = x => { const a = ref(x.g)[1]; return x.q ? T('k_q', { a }) : x.k === 'b' ? T('k_b') : x.k === 'j' ? T('k_j', { a: ref(x.to)[1] - 1 }) : x.k === 'w' ? T('k_w', { i: x.i, n: x.n }) : Q.kind === 'rep' ? T('k_a', { a, i: x.i, n: x.n }) : T(Q.kind === 'once' ? 'k_s' : 'k_o', { a }); };
  function media() {
    const m = navigator.mediaSession; if (!m || !Q) return; const [s, a] = ref(Q.l[Q.i].g);
    try {
      m.metadata = new MediaMetadata({ title: T('ayah', { s: L.s[s - 1], a }), artist: L.r[rec()], album: T('app'), artwork: [{ src: '/hifz/icon-512.png', sizes: '512x512', type: 'image/png' }] });
      m.setActionHandler('play', toggle); m.setActionHandler('pause', toggle); m.setActionHandler('nexttrack', () => step(1)); m.setActionHandler('previoustrack', () => step(-1));
    } catch (e) {}
  }
  function mark(move) {
    const x = Q && Q.l[Q.i], k = x && S && x.k !== 'b' ? x.g - S.g : -1;
    $$('#text .ay').forEach((n, i) => { const on = i === k; if (on && move && !n.classList.contains('on')) { const r = n.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 110) n.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); } n.classList.toggle('on', on); });
  }
  function mini() {
    document.body.classList.toggle('playing', !!Q);
    if (navigator.mediaSession) navigator.mediaSession.playbackState = !Q ? 'none' : Q.on ? 'playing' : 'paused';
    if (!Q) { bar.innerHTML = ''; return; }
    const ib = (i, act, t) => `<button class="ib" data-act="${act}" aria-label="${esc(T(t))}">${icon(i, 'flip')}</button>`;
    if (!bar.firstChild) bar.innerHTML = `<div class="play"><span class="nm"><b></b><small></small><i></i></span><span class="ct">${ib('prev', 'aprev', 'prev')}<button class="ib pl" data-act="toggle"></button>${ib('next', 'anext', 'nxt')}</span>${ib('x', 'aclose', 'close')}</div>`;
    $('.nm b', bar).textContent = label(Q.l[Q.i]); $('.nm small', bar).textContent = L.r[rec()]; $('.nm i', bar).style.width = ((Q.i + 1) / Q.l.length * 100).toFixed(1) + '%';
    const b = $('.pl', bar), w = Q.on ? 'pause' : 'play'; if (b.dataset.w !== w) { b.dataset.w = w; b.innerHTML = icon(w); b.setAttribute('aria-label', T(w)); }
  }
  function repSheet() {
    const r = rep(), m = rec() === MUALLIM, n = l => l.map(x => [x, num.format(x)]);
    sheet(T('rep_set'), `<label class="lb" for="sr">${esc(T('reciter'))}</label>${recSelect()}<div class="lb">${esc(T('each'))}</div>${seg('rs-each', n([1, 3, 5, 7, 10]), r.each, T('each'))}<div class="lb">${esc(T('whole'))}</div>${seg('rs-whole', n([0, 1, 3, 5]), r.whole, T('whole'))}
      <div class="lb">${esc(T('rate'))}</div>${seg('rs-rate', [.75, 1, 1.25].map(x => [x, num.format(x) + '×']), r.rate, T('rate'))}
      ${m ? `<p class="mut">${esc(T('gap_in'))}</p>` : `<label class="chk"><input type="checkbox" id="gap"${r.gap ? ' checked' : ''}><span>${esc(T('gap'))}</span></label>`}`);
  }
  const recSelect = () => `<select id="sr">${L.r.map((n, i) => opt(i, n, i === rec())).join('')}</select>`;

  // ───── صوت المقطع بلا إنترنت: بطلب المستخدم فقط ─────
  const parts = () => { const l = []; if (S.g === AT[S.s - 1] && S.s !== 1 && S.s !== 9) l.push(path(S.g, true)); for (let g = S.g; g < S.e; g++) l.push(path(g)); return l; };
  const kkey = p => '/hifz/audio/' + p + '.mp3';
  async function findKept() {
    if (!('caches' in self)) return; const me = S, l = parts(), got = [];
    try { if (!await caches.has(AUDIO)) return keptView(); const c = await caches.open(AUDIO); for (const p of l) { const r = await c.match(kkey(p)); if (r) got.push([p, await r.blob()]); } } catch (e) { return; }
    if (S !== me) return; for (const [p, b] of got) if (!blobs.has(p)) blobs.set(p, URL.createObjectURL(b)); keptView();
  }
  function keptView(t) { const x = $('#kept'); if (!x || !S || !('caches' in self)) return; x.innerHTML = t ? `<small>${esc(t)}</small>` : parts().every(p => blobs.has(p)) ? `<small class="ok">${icon('check')}${esc(T('kept'))}</small>` : `<button class="lnk ic" data-act="keep">${icon('down')}${esc(T('keep'))}</button>`; }
  async function download() {
    const me = S, l = parts(); let i = 0;
    try {
      const c = await caches.open(AUDIO);
      for (const p of l) {
        if (S === me) keptView(T('keep_n', { i: ++i, n: l.length })); if (blobs.has(p)) continue;
        let r = null; for (let k = 0; k < urls(RECS[0]).length && !r; k++) r = await fetch(net(p, k)).then(x => x.ok ? x : null).catch(() => null);
        if (!r) throw new Error('net'); const b = await r.blob(); await c.put(kkey(p), new Response(b, { headers: { 'Content-Type': 'audio/mpeg' } })); if (S === me) blobs.set(p, URL.createObjectURL(b));
      }
    } catch (e) { toast(T('keep_err')); }
    if (S === me) keptView();
  }

  // ───── النوافذ والإعدادات ─────
  function sheet(title, body) { const top = dlg.open ? dlg.scrollTop : 0; dlg.innerHTML = `<div class="sh"><div class="sht"><h2>${esc(title)}</h2><button class="ib" data-act="close" aria-label="${esc(T('close'))}">${icon('x')}</button></div>${body}</div>`; if (!dlg.open) dlg.showModal(); dlg.scrollTop = top; }
  let tT = 0;
  function toast(s) { clearTimeout(tT); say.innerHTML = `<div>${esc(s)}</div>`; tT = setTimeout(() => { say.innerHTML = ''; }, 4500); }
  async function settings() {
    const kept = 'caches' in self && await caches.has(AUDIO).catch(() => false);
    sheet(T('settings'), `${!IN ? `<label class="lb" for="sl">${esc(T('language'))}</label><select id="sl">${LANGS.map(k => opt(k, NAMES[k], k === lang)).join('')}</select>
      <div class="lb">${esc(T('theme'))}</div><div class="th">${Object.keys(THEMES).map(k => `<button data-act="theme" data-v="${k}" aria-pressed="${k === theme()}"><i style="background:${THEMES[k]}"></i>${esc(T('th_' + k))}</button>`).join('')}</div>` : ''}
      <div class="lb">${esc(T('size'))}</div><div class="two"><button class="btn" data-act="fs" data-d="-2">${esc(T('small'))}</button><button class="btn" data-act="fs" data-d="2">${esc(T('large'))}</button></div>
      <label class="lb" for="sr">${esc(T('reciter'))}</label>${recSelect()}
      ${cfg() ? `<button class="btn" data-act="plan">${esc(T('plan'))}</button>` : ''}${kept ? `<button class="btn" data-act="kdel">${esc(T('keep_del'))}</button>` : ''}
      <div class="lb">${esc(T('move'))}</div><p>${esc(T('move_s'))}</p><ol class="mv"><li>${esc(T('move_1'))}</li><li>${esc(T('move_2'))}</li></ol><div class="two">${items().length ? `<button class="btn" data-act="exp">${esc(T('exp'))}</button>` : ''}<button class="btn" data-act="imp">${esc(T('imp'))}</button></div>
      <p class="mut">${esc(T('privacy'))}</p><p class="mut">${esc(T('sources'))}</p>`);
  }
  async function exportFile() {
    const name = `trtel-hifz-${new Date(today() * DAY).toISOString().slice(0, 10)}.json`, body = JSON.stringify({ app: 'trtel-hifz', v: 1, items: items(), cfg: cfg() }), N = window.TrtelNative;
    if (N && N.saveText) return void N.saveText(name, body); // التطبيق: نافذة الحفظ من النظام، والنتيجة في trtel:saved
    const f = new File([body], name, { type: 'application/json' });
    if (ios && navigator.canShare && navigator.canShare({ files: [f] })) try { return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); toast(T('exp_ok')); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  let incoming = null;
  function importFile() {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
    i.onchange = async () => {
      let o = null; try { if (i.files[0].size < 2e6) o = C0.clean(JSON.parse(await i.files[0].text())); } catch (e) {}
      if (!o || o.items.some(x => C.surah(x.g) !== C.surah(x.e - 1))) return toast(T('imp_bad'));
      incoming = o; sheet(T('imp'), `<p>${esc(T('imp_q', { n: total(o.items) }))}</p><button class="btn main" data-act="impyes">${esc(T('imp_yes'))}</button><button class="btn" data-act="close">${esc(T('cancel'))}</button>`);
    };
    i.click();
  }
  const site = () => { try { const h = parent.document.documentElement.dataset; return h.skin || h.theme; } catch (e) { return raw('theme'); } };
  const theme = () => { const s = IN ? site() : st.get('theme', null) || raw('theme'); return s === 'blue' || s === 'black' || s === 'dark' ? s : s === 'gold' ? 'dark' : 'paper'; };
  function paint() { const t = theme(), h = document.documentElement; h.dataset.theme = t; h.style.setProperty('--fs', st.get('fs', 28) + 'px'); $('meta[name=theme-color]').content = THEMES[t]; }

  // ───── التنقل والأحداث ─────
  const depth = () => history.state && history.state.d || 0; // كم صفحة فتحها المستخدم من داخلها، ليكون الرجوع رجوعًا حقيقيًا
  function go(h, replace) {
    if (replace && !h && depth()) return history.back();
    history[replace ? 'replaceState' : 'pushState']({ d: depth() + (replace ? 0 : 1) }, '', location.pathname + location.search + (h ? '#' + h : '')); render(); scrollTo(0, 0);
  }
  function render() {
    const h = location.hash.slice(1), r = /^r=(\d{1,4})$/.exec(h); if (S) leave();
    if (!cfg()) return planView(true);
    if (h === 'plan') return planView(); form = null;
    if (h === 'map') return mapView();
    if (h === 'new') { const c = cur(); if (c) { if (!c.on) { c.on = 1; st.set('cur', c); } return void openPart(c, 'new'); } }
    if (r) { const x = items().find(y => y.g === +r[1]); if (x) return void openPart(x, x.re ? 'new' : 'rev'); }
    homeView();
  }
  let shown = 0;
  addEventListener('popstate', () => { if (dlg.open) dlg.close(); render(); scrollTo(0, 0); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && L && !S && !form && !dlg.open && shown !== today()) { shown = today(); render(); } });
  addEventListener('trtel:saved', e => toast(T(e.detail && e.detail.ok ? 'exp_ok' : 'exp_no')));
  if (IN) try { new MutationObserver(paint).observe(parent.document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-skin'] }); document.documentElement.classList.add('in'); } catch (e) {}
  addEventListener('storage', e => { if (/^hifz\.(items|cfg|cur)$/.test(e.key || '') && L && C && !S && !form && !dlg.open) render(); });
  const upRep = (k, v) => { st.set('rep', { ...rep(), [k]: v }); if (Q) Q.kind === 'rep' && k !== 'rate' ? stop() : au.playbackRate = rep().rate; repSheet(); };
  const ACT = {
    back: () => go('', 1), go: d => go(d.to), settings, close: () => dlg.close(),
    way: d => { form.own = d.v === 'own'; if (!form.own) { form.dir = d.v === 'up' ? -1 : 1; form.from = d.v === 'up' ? 114 : 2; } else form.dir = 1; planView(!cfg()); },
    size: d => { form.size = +d.v || d.v; planView(!cfg()); }, cap: d => { form.cap = +d.v; planView(!cfg()); },
    begin: () => { const c = st.get('cur', null); st.set('cfg', { from: form.from, dir: form.dir, size: form.size, cap: form.cap }); form = null; if (!(c && c.own)) st.set('cur', null); go('', 1); },
    plan: () => { dlg.close(); form = null; go('plan'); },
    new: () => go('new'), review: () => { const n = todo().now[0]; if (n) go('r=' + n.g); }, more: () => { bump('x', 5); const n = todo().now[0]; if (n) go('r=' + n.g); }, open: d => { if (dlg.open) dlg.close(); go('r=' + d.g); },
    own: () => { const n = cur(), [s, a] = n ? ref(n.g) : [1, 1]; ownSheet({ s, a, b: a + 4 }); },
    osave: () => { const g = AT[pickd.s - 1] + pickd.a - 1; st.set('cur', { g, e: g + pickd.b - pickd.a + 1, own: 1 }); dlg.close(); go('new'); },
    old: () => { chosen = new Set(); oldSheet(); }, oj: d => { const j = +d.j; chosen.has(j) ? chosen.delete(j) : chosen.add(j); oldSheet(); const b = $(`[data-act=oj][data-j="${j}"]`); if (b) b.focus(); },
    oadd: () => { let l = items(); [...chosen].sort((a, b) => b - a).forEach(j => { l = addOld(l, juz(j), juz(j + 1)); }); keep(l); dlg.close(); render(); toast(T('old_done')); },
    surah: d => surahSheet(+d.s), sadd: d => { keep(addOld(items(), AT[d.s - 1], AT[d.s])); dlg.close(); render(); toast(T('added')); },
    sdel: d => sheet(L.s[d.s - 1], `<p>${esc(T('map_del_q'))}</p><button class="btn danger" data-act="sdel2" data-s="${d.s}">${esc(T('del'))}</button><button class="btn" data-act="close">${esc(T('cancel'))}</button>`),
    sdel2: d => { keep(items().filter(x => x.g < AT[d.s - 1] || x.g >= AT[d.s])); dlg.close(); render(); toast(T('removed')); },
    lv: d => level(+d.v), peek: () => { const w = $('#text .h'); if (w) show(w); }, again: () => render(),
    rep: () => { const r = rep(); play(C.steps(S.g, S.e, { ...r, gap: r.gap && rec() !== MUALLIM }), 'rep'); }, once: () => play(C.steps(S.g, S.e, { each: 1, whole: 0 }), 'once'),
    repset: repSheet, 'rs-each': d => upRep('each', +d.v), 'rs-whole': d => upRep('whole', +d.v), 'rs-rate': d => upRep('rate', +d.v),
    ayah: d => ayahSheet(+d.a), hear: d => { dlg.close(); play([{ k: 'a', g: AT[S.s - 1] + +d.a - 1, i: 1, n: 1 }], 'one'); },
    toggle, anext: () => step(1), aprev: () => step(-1), aclose: stop, saved, rate: d => rate(d.h), keep: download,
    kdel: async () => { await caches.delete(AUDIO); for (const u of blobs.values()) URL.revokeObjectURL(u); blobs.clear(); stop(); keptView(); dlg.close(); toast(T('keep_no')); },
    exp: exportFile, imp: importFile, impyes: () => { keep(incoming.items); if (incoming.cfg || !cfg()) st.set('cfg', incoming.cfg || { from: 114, dir: -1, size: 5, cap: 10 }); st.set('cur', null); st.set('log', null); incoming = null; form = null; dlg.close(); go('', 1); toast(T('imp_ok')); },
    theme: d => { st.set('theme', d.v); paint(); settings(); }, fs: d => { st.set('fs', Math.min(44, Math.max(20, st.get('fs', 28) + +d.d))); paint(); } };
  document.addEventListener('click', e => { const w = e.target.closest('#text .h'); if (w) return show(w); const b = e.target.closest('[data-act]'); if (b && ACT[b.dataset.act]) ACT[b.dataset.act](b.dataset, b); else if (e.target === dlg) dlg.close(); });
  document.addEventListener('change', async e => {
    const x = e.target, v = +x.value;
    if (x.id === 'fs') form.from = v;
    if (x.id === 'os') ownSheet({ s: v, a: 1, b: 5 }); if (x.id === 'oa') ownSheet({ ...pickd, a: v, b: v + pickd.b - pickd.a }); if (x.id === 'ob') pickd.b = v;
    if (x.id === 'gap') { st.set('rep', { ...rep(), gap: x.checked }); if (Q && Q.kind === 'rep') stop(); }
    if (x.id === 'sr') { stop(); st.set('rec', v); if (S) { keptView(); findKept(); } if ($('#gap') || $('[data-act=rs-each]')) repSheet(); }
    if (x.id === 'sl') { st.set('lang', x.value); query.delete('lang'); await loadLang(x.value); render(); settings(); }
  });

  // ───── البدء ─────
  const code = l => { l = String(l || '').toLowerCase().split('-')[0]; return { in: 'id', iw: 'he', fil: 'tl' }[l] || l; };
  async function loadLang(l) {
    try { L = await json(`/hifz/i18n/${l}.json`); } catch (e) { if (l === 'en') throw e; return loadLang('en'); } lang = l; const loc = [l === 'ar' ? 'ar-u-nu-latn' : l === 'tl' ? 'fil' : l, 'en'];
    num = new Intl.NumberFormat(loc, { useGrouping: false }); rel = new Intl.RelativeTimeFormat(loc, { numeric: 'auto' });
    const h = document.documentElement; h.lang = l; h.dir = RTL.includes(l) ? 'rtl' : 'ltr'; document.title = T('app'); $('meta[name=description]').content = T('tagline');
  }
  function pick() {
    const q = query.get('lang'), own = st.get('lang', null) || raw('lang'), ok = l => LANGS.includes(code(l)) ? code(l) : 'en'; if (q || own) return ok(q || own);
    if (/bot|crawl|spider|slurp|google|bing|yandex|baidu|lighthouse|preview/i.test(navigator.userAgent)) return 'ar';
    return (navigator.languages || [navigator.language]).map(code).find(x => LANGS.includes(x)) || 'en';
  }
  paint();
  async function boot() {
    try {
      const [, m, len] = await Promise.all([loadLang(pick()), json('/mushaf/meta.json'), json('/mushaf/len.json')]);
      META = m; m.surahs.forEach((s, i) => { AT[i + 1] = AT[i] + s[2]; }); C = C0.make(AT, len);
    } catch (e) { const ar = pick() === 'ar'; app.innerHTML = `<main class="col"><section class="card c"><p>${ar ? 'تعذّر الاتصال. تحقق من الإنترنت ثم أعد المحاولة.' : 'Could not connect. Check your internet connection and try again.'}</p><button class="btn main" onclick="location.reload()">${ar ? 'إعادة المحاولة' : 'Try again'}</button></section></main>`; return; }
    shown = today(); render();
    json('/app/audio-sources.json').then(o => { const s = o.v === 1 && o.sets.everyayah; if (s && Array.isArray(s.urls) && s.urls.length && s.urls.every(u => /^https:\/\/.*\{s\}.*\{a\}/.test(u))) srcs = s; }).catch(() => {});
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/hifz/sw.js', { scope: '/hifz/' }).then(() => navigator.serviceWorker.ready).then(() => caches.open('hifz-v3')).then(c => { const u = `/hifz/i18n/${lang}.json`; return c.match(u).then(x => x || c.add(u)); }).catch(() => {});
  }
  boot();
})();
