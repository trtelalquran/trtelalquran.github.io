/* محطات ترتيل (2026-12-28). البيانات من build.py، والموضع من الساعة، والصوت من السيرفر ثم R2 ثم الأرشيف.
   الصفحة شاشة تلفزيون: ما يُذاع يملؤها، وشريط التحكم وتبويباته تختفي وحدها. والمواقيت والمدينة والتاريخ والشاشة الخافتة من prayer/prayer.js نفسه. */
(async function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  const store = { get: k => { try { return localStorage.getItem('st:' + k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem('st:' + k, v); } catch (e) {} } };
  const app = $('#app'), root = document.documentElement, q = new URLSearchParams(location.search);
  /* تبويبًا داخل الموقع (المالك 2026-12-29): الثيم ثيم الموقع ويُغيَّر معه، والشاشة الخافتة شاشته، والرجوع يغلق ما فُتح فيها بـTrOver */
  let IN = null; try { if (parent !== window && parent.TrTheme) IN = parent; } catch (e) {}
  let D, L, LANGS;
  const getJ = u => fetch(u).then(r => { if (!r.ok) throw r.status; return r.json(); });
  const bad = () => { app.innerHTML = '<p lang="ar">تعذّر تحميل المحطات.</p><p lang="en" dir="ltr">Could not load the stations.</p><button class="c">إعادة المحاولة · Try again</button>'; $('button').onclick = () => location.reload(); };
  try { D = await getJ('data/stations.json?v=4'); } catch (e) { return bad(); }
  LANGS = D.langs.map(l => l[0]);
  const pick = l => l === 'fil' ? pick('tl') : l === 'iw' ? pick('he') : l === 'in' ? pick('id') : LANGS.includes(l) ? l : null;
  const BOT = /bot|crawl|spider|slurp|google|bing|yandex|baidu|lighthouse|preview/i.test(navigator.userAgent);   // الرابط الأصلي عربي عند محركات البحث، وصفحات اللغات /<لغة>/stations/ (2026-12-28)
  let lang = pick(q.get('lang')) || pick(store.get('lang')) || (BOT ? 'ar' : '') || (navigator.languages || []).map(l => pick(l.split('-')[0])).find(Boolean) || 'en';
  try { L = await getJ('i18n/' + lang + '.json?v=4'); } catch (e) { return bad(); }
  const T = (k, v) => v === undefined ? L.s[k] : L.s[k].replace(/\{\w\}/, () => v);

  /* ───── الأسماء ───── */
  let SM, SRE;
  function names() { if (L.n) { SM = new Map(D.sur.map((a, i) => [a, L.n[i]])); SRE = new RegExp('(^|[\\s،])(' + D.sur.slice().sort((a, b) => b.length - a.length).join('|') + ')(?=$|[\\s،])', 'g'); } }
  const surah = n => L.n ? L.n[n - 1] : D.sur[n - 1];
  const rec = r => L.rec && L.rec[r] || r;
  // عناوين المكتبة بلغة الواجهة، بقواعد ترجمتها في الموقع (trTitle)
  const title = t => { t = t.replace(/^سورة\s+/, ''); const x = L.x; if (!x) return t;
    return t.replace(/^من\s+(.+?)\s+إلى\s+/, '$1 – ').replace(SRE, (m, p, s) => (p === '،' ? x.comma : p) + SM.get(s)).replace(/،/g, x.comma).replace(/(\d+)هـ/g, x.ah).replace(/مختارات من (\d+) سورة - أولها/, x.sel); };
  const label = it => it.t ? title(it.t) : L.n ? (L.w.includes('{s}') ? L.w.replace('{s}', surah(it.n)) : L.w + ' ' + surah(it.n)) : 'سورة ' + surah(it.n);
  const short = it => it.t ? title(it.t) : surah(it.n);
  // أئمة التراويح لكل سورة (2026-12-31): ملف الموقع نفسه، يُحمَّل عند أول تراويح تُعرض
  let IMS = null, imsQ = false;
  const imams = it => { const y = it.s && it.s.y; if (!y || !it.n) return ''; if (!IMS) { if (!imsQ) { imsQ = true; getJ('../lists/tarawih-imams.json').then(j => { IMS = j; }).catch(() => {}); } return ''; }
    return [...((IMS.years[y] || [])[it.n - 1] || '')].map(k => rec(IMS.imams[k])).join(L.x ? L.x.comma + (/[、，]$/.test(L.x.comma) ? '' : ' ') : '، '); };
  const who = it => { const s = it.s; if (!s) return ''; return s.y ? T('year', s.y) : rec(s.r) + (s.t ? ' · ' + T('haramain') : ''); };

  /* ───── الجداول والروابط ───── */
  const ARCH = 'https://archive.org/download/', B = ['https://files.trtel.vip/a/', 'https://cdn.trtel.vip/a/', ARCH];
  const ID = 'trtel-alquran-', EP = Date.parse(D.epoch), pad = n => String(n).padStart(3, '0');
  const sch = new Map();
  let relay = false, relayAt = 0;
  // مفتاح ازدحام السيرفر: إن كان مفعّلًا تبدأ الملفات من R2. يُقرأ عند التشغيل فقط، مرة في الدقيقة على الأكثر
  function relayCheck() { if (Date.now() - relayAt < 6e4) return; relayAt = Date.now(); fetch('https://live.trtel.vip/relay.json', { cache: 'no-store' }).then(r => r.json()).then(j => { relay = !!(j && j.on); }).catch(() => {}); }
  const urls = it => { if (it.m) return D.maani.urls.map(u => u.replace('{slug}', it.m.slug).replace('{iso}', it.m.iso).replace('{n}', pad(it.n)));
    const p = it.u || ID + it.s.p + '/' + encodeURIComponent(it.f || pad(it.n) + ' ' + D.sur[it.n - 1] + '.mp3'), u = B.map(b => b + p);
    return relay ? [u[1], u[2], u[0]] : u; };
  let ml = store.get('ml') || (navigator.languages || []).map(l => l.slice(0, 2)).find(l => D.maani.tr.some(t => t.iso === l));
  if (!D.maani.tr.some(t => t.iso === ml)) ml = 'en';
  /* إذاعة ترتيل: جدول الصفحة الرئيسية نفسه (playlist.json)، يُجلب عند الحاجة إليها فقط */
  let radioing = false, radioAt = 0;
  function radio() {
    if (radioing || Date.now() < radioAt) return; radioing = true;
    getJ('/playlist.json').then(j => {
      sch.set('trtel', new Stations.Schedule(j.items.map(i => {
        const m = /^(.*) - تراويح المسجد النبوي (\d+)هـ$/.exec(i.t), t = m ? m[1] : i.t; let n = 1; try { n = parseInt(decodeURIComponent(i.u.split('/').pop()), 10) || 1; } catch (e) {}
        return { u: i.u.replace(ARCH, ''), n, d: i.d, t: t === 'سورة ' + D.sur[n - 1] ? 0 : t, s: { r: i.r, y: m && +m[2] } };
      }), Date.parse(j.epoch)));
      if (wait && cur === 'trtel') start(); paint(); cards();
    }).catch(() => { radioAt = Date.now() + 10000; if (wait) { wait = false; oops = true; paint(); } }).finally(() => { radioing = false; });
  }
  function schedule(id) {
    if (id === 'trtel') { if (!sch.has(id)) radio(); return sch.get(id); }
    const k = id === 'maani' ? id + ml : id;
    if (!sch.has(k)) {
      if (id === 'maani') { const m = D.maani.tr.find(t => t.iso === ml); sch.set(k, new Stations.Schedule(m.dur.map((d, i) => ({ n: i + 1, d, m, k: m.scale })), Date.parse(D.maani.epoch))); }
      else sch.set(k, new Stations.Schedule(D.st.find(s => s.id === id).items.map(i => ({ s: D.src[i[0]], n: i[1], d: i[2], f: i[3], t: i[4] })), EP));
    }
    return sch.get(k);
  }

  /* داخل تطبيق أندرويد: مشغّله هو الذي يشغّل، وتُعرض المحطات التي يعرفها وحدها (r = محطات القرّاء) */
  const NB = IN && IN.TrtelApp && IN.TrtelApp.station && window.TrtelNative && TrtelNative.stations ? TrtelNative : null, can = NB && String(NB.stations()).split(' ');
  const MAIN = [{ id: 'trtel' }, ...D.st.filter(s => !s.r), { id: 'maani' }].filter(s => !can || can.includes(s.id)), REC = can && !can.includes('r') ? [] : D.st.filter(s => s.r), ALL = [...MAIN, ...REC];
  const name = s => s.r ? rec(s.r) : T(s.id);
  const known = id => ALL.some(s => s.id === id) ? id : null;
  let cur = known(location.hash.slice(1)) || known(store.get('id')) || 'trtel', wait = false, oops = false;   // wait: طُلب التشغيل ولم يصل جدول الإذاعة بعد
  let ran;   // في التطبيق تصل الحالة كل ثانية: الشريط يظهر عند تغيّر التشغيل لا مع كل حالة
  const P = NB ? new Stations.AppPlayer({ urls, onState: () => { paint(); const k = P.want + '|' + P.lost; if (k !== ran) { ran = k; poke(); } }, send: id => IN.TrtelApp.station(id), pause: () => NB.pause(), key: IN.TrtelApp.keyOf,
    onStation: id => { if (!known(id)) return null; cur = id; store.set('id', id); url(); return schedule(id); } }) : new Stations.Player({ urls, onState: () => { paint(); poke(); } });

  /* ───── الواجهة ───── */
  const IC = {
    trtel: '<circle cx="12" cy="12" r="2"/><path d="M8.500 15.500a5 5 0 0 1 0-7M15.500 8.500a5 5 0 0 1 0 7M5.600 18.400a9 9 0 0 1 0-12.800M18.400 5.600a9 9 0 0 1 0 12.800"/>',
    nabawi: '<path d="M6 21V9.500M18 21V9.500M4 9.500h4M16 9.500h4M4.500 9.500L6 4l1.500 5.500M16.500 9.500L18 4l1.500 5.500M8 21v-5c0-3 2-4.300 4-5.500 2 1.200 4 2.500 4 5.500v5M3 21h18"/>',
    tarawih: '<path d="M4 21V11c0-4 4-5.500 8-8 4 2.500 8 4 8 8v10M2.500 21h19M9 21v-5a3 3 0 0 1 6 0v5"/>',
    mushaf: '<path d="M12 6.500C10 5 7 4.500 3.500 4.700v13.800c3.500-.2 6.500.3 8.500 1.800 2-1.500 5-2 8.500-1.800V4.700C17 4.500 14 5 12 6.500zM12 6.500v13.800"/>',
    juz: '<path d="M12 3.500l2.600 5.300 5.900.9-4.300 4.100 1 5.800-5.200-2.700-5.200 2.700 1-5.800L3.500 9.700l5.900-.9z"/>',
    ruqya: '<path d="M12 3l7.500 2.800v5.700c0 4.500-3 7.900-7.500 9.500-4.500-1.600-7.500-5-7.500-9.500V5.800zM9 12l2.200 2.200L15.200 10"/>',
    maani: '<circle cx="12" cy="12" r="8.700"/><path d="M3.300 12h17.400M12 3.300c2.600 2.400 3.800 5.400 3.800 8.700s-1.200 6.300-3.800 8.700c-2.600-2.400-3.800-5.400-3.800-8.700s1.200-6.300 3.800-8.700z"/>',
    st: '<path d="M4 8h16v11H4zM8.500 4L12 8l3.500-4"/>', ev: '<path d="M6 4h9l3 3v13H6zM9 11h6M9 15h6M14.500 4v3.500H18"/>', set: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.500"/><circle cx="8" cy="17" r="2.500"/>',
    dim: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z"/>', full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M18 6v12M15 12L6 6v12z"/>', fwd: '<path d="M6 6v12M9 12l9-6v12z"/>'
  };
  const PLAY = '<path d="M8 5.200v13.600L19 12z"/>', PAUSE = '<path d="M7 5h3.600v14H7zm6.400 0H17v14h-3.600z"/>', svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const SITE = ['paper', 'blue', 'dark', 'mono'], THEMES = IN ? SITE : ['light', 'navy', 'green', 'black'], toSite = t => t === 'mono' ? 'black' : t;
  const card = s => `<button class="c" data-id="${s.id}">${s.r ? '' : `<i class="ic">${svg(IC[s.id])}</i>`}<span><b>${esc(name(s))}</b>${s.r ? '' : `<small>${esc(T(s.id + 'D'))}</small>`}<small class="n"></small></span></button>`;
  const step = d => ALL[(ALL.findIndex(s => s.id === cur) + d + ALL.length) % ALL.length];
  function build() {
    names(); root.lang = lang; root.dir = L.dir || 'rtl'; if (!BOT) document.title = T('title');
    const tab = (k, t) => `<button data-t="${k}" aria-expanded="false">${svg(IC[k])}<span>${esc(t)}</span></button>`;
    app.innerHTML = `<div class="sc" id="sc"><i class="lg" aria-hidden="true"></i><i class="lg lw" aria-hidden="true"></i><header class="hd" id="hd" hidden><div class="ck"><b id="ck" class="fc"></b><span id="d1"></span><span id="d2"></span></div><div class="py" id="py" hidden><b id="pn"></b><span id="pl"></span><ul id="ps"></ul></div></header>
<main class="mid" id="hero"><p class="hr"><b id="sn"></b><span id="now" hidden></span><span class="live">${esc(T('live'))}</span></p><h2 id="big"></h2><p class="who" id="who"></p><div class="bar"><i id="pr"></i></div><div class="tm"><span id="t0"></span><span id="t1"></span></div><p class="nx" id="nx"></p><p class="msg" id="msg" role="status"></p></main></div>
<footer class="ft" id="ft"><h1>${esc(T('title'))}</h1><div class="tp"><button id="pv">${svg(IC.back)}</button><button class="big" id="pp"></button><button id="nt">${svg(IC.fwd)}</button></div>
<nav>${tab('st', T('st'))}${tab('ev', T('ruqH')).replace('>', ' hidden>')}${tab('set', T('set'))}<button id="dm" hidden>${svg(IC.dim)}<span></span></button><button id="fs"${NB || root.requestFullscreen ? '' : ' hidden'}>${svg(IC.full)}<span>${esc(T('full'))}</span></button></nav></footer>
<div class="sh" id="sh" hidden></div><section class="pn" id="pn0" role="dialog" aria-modal="true" hidden></section>`;
    $('#pp').onclick = toggle; $('#pv').onclick = () => choose(step(-1).id); $('#nt').onclick = () => choose(step(1).id);
    $('#dm').onclick = dim; $('#fs').onclick = () => { if (NB) return IN.trFull(!full()); if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen().catch(() => {}); };
    app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => open(b.dataset.t)); $('#sh').onclick = shut;
    $('#sc').onclick = () => { if (Date.now() - woke < 400) return; if (P.want) idle(true); };   // لمس الشاشة يُظهر الشريط، ولمسها ثانية يخفيه
    panel = null; fitK = ''; tint(); paint(); clock(); poke();
  }

  /* ───── التبويبات: تُفتح فوق الشاشة وتُغلق وحدها، وزر الرجوع يغلقها ───── */
  let panel = null, from = null, off = null;
  function open(k) {
    const pn = $('#pn0'), was = panel; panel = k; from = $(`[data-t=${k}]`);
    const h = { st: T('st'), ev: T('ruqH'), set: T('set') }[k]; pn.setAttribute('aria-label', h);
    pn.innerHTML = `<header><h2>${esc(h)}</h2><button id="cl" aria-label="${esc(T('close'))}">${svg(IC.x)}</button></header><div class="bd" id="bd"></div>`;
    ({ st: pStations, ev: pEvidence, set: pSettings })[k]($('#bd'));
    pn.hidden = $('#sh').hidden = false; from.setAttribute('aria-expanded', 'true'); $('#cl').onclick = shut;
    if (!was) { if (IN) off = IN.TrOver(hide); else history.pushState({ pn: 1 }, ''); }
    ($('.c[aria-pressed=true]', pn) || $('#cl')).focus({ preventScroll: k !== 'st' }); poke();
  }
  function hide() { if (!panel) return; panel = null; $('#pn0').hidden = $('#sh').hidden = true; $('#pn0').innerHTML = ''; app.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-expanded', 'false')); if (from && from.isConnected) from.focus({ preventScroll: true }); poke(); }
  function shut() { if (!panel) return; hide(); if (off) { off(); off = null; } if (history.state && history.state.pn) history.back(); }
  const url = () => history.replaceState(history.state, '', location.pathname + location.search + '#' + cur);
  addEventListener('popstate', () => { if (!(history.state && history.state.pn)) hide(); if (cur !== location.hash.slice(1) && location.hash) url(); });

  function pStations(b) {
    b.innerHTML = `<div class="st">${MAIN.map(card).join('')}</div><h3>${esc(T('rec'))}</h3><div class="rc">${REC.map(card).join('')}</div>`;
    b.onclick = e => { const c = e.target.closest('.c'); if (c) { choose(c.dataset.id); shut(); } };
    marks(); cards();
  }
  /* دليل سور الرقية من HadeethEnc.com كما هو، يُجلب عند فتحه فقط */
  async function pEvidence(b) {
    let H; try { H = await getJ('ruqya/' + lang + '.json'); } catch (e) { b.innerHTML = `<p>${esc(T('fail'))}</p>`; return; }
    if (b.isConnected) b.innerHTML = `<div class="rq"><h3>${esc(T('ruqya'))}</h3>` + H.map(h => `<div><b>${h.s.map(n => esc(surah(n))).join(' · ')}</b><p${h.l ? ` lang="${h.l}" dir="ltr"` : ''}>${esc(h.t)}</p><small><bdi>${esc(h.a)}</bdi> · <bdi>${esc(h.g)}</bdi></small></div>`).join('') + `<p>${esc(T('ruqN'))}</p><small><a href="https://hadeethenc.com/" dir="ltr">HadeethEnc.com</a></small></div>`;
  }
  const row = (t, x) => `<label class="w"><span>${esc(t)}</span>${x}</label>`, sel = (id, o, v) => `<span class="sl"><select id="${id}">${o.map(([k, t, l]) => `<option value="${k}"${l ? ` lang="${l}"` : ''}${String(k) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></span>`;
  function pSettings(b) {
    const X = window.TrtelFace && window.TrtelPrayer, t = X && X.t, on = prayOn();
    b.innerHTML = row(T('lang'), sel('lg', D.langs.map(l => [l[0], l[1], l[0]]), lang))
      + `<div class="w"><span>${esc(T('theme'))}</span><div class="sw" role="group" aria-label="${esc(T('theme'))}">${THEMES.map((k, i) => `<button data-th="${k}" aria-label="${i + 1}" aria-pressed="${root.dataset.theme === k}"></button>`).join('')}${X ? `<button class="dm" data-th="dim" aria-label="${esc(t('dim'))}">${svg(IC.dim)}</button>` : ''}</div></div>`
      + (X ? `<label class="w"><span>${esc(t('show'))}</span><input type="checkbox" class="tg" id="pt"${on ? ' checked' : ''}></label>`
        + (on ? `<div class="w"><span>${esc(t('city'))}</span><button class="bt" id="cy">${esc(X.cname())}</button></div>` : '')
        + row(T('ck'), sel('kf', TrtelFace.ALL.map(i => [i, T('ck' + i)]), ck)) + '<div class="cv"><b id="cv" class="fc"></b></div>'
        + row(t('fmtL'), sel('hf', [['auto', t('fmtAuto')], ['0', t('h12')], ['1', t('h24')]], X.h24())) : '')
      + (known('maani') ? row(T('mlang'), sel('ml', D.maani.tr.map(m => [m.iso, m.native, m.iso]), ml)) : '')
      + `<p class="fo">${esc(T('tag'))} ${esc(T('src'))} <a href="https://trtel.vip/" dir="ltr">trtel.vip</a></p>`;
    const on1 = (id, f) => { const e = $('#' + id); if (e) e.onchange = () => f(e); };
    on1('lg', async e => { const l = e.value; try { L = await getJ('i18n/' + l + '.json?v=4'); } catch (x) { e.value = lang; return; } lang = l; store.set('lang', l); hide(); if (off) { off(); off = null; } if (history.state && history.state.pn) history.back(); build(); prayer(); });
    on1('ml', e => { ml = e.value; store.set('ml', ml); if (cur === 'maani') { if (P.want) start(); else P.sch = null; } paint(); });
    on1('kf', e => { ck = +e.value; store.set('ck', ck); face(); }); face();
    on1('hf', e => X.h24(e.value));
    on1('pt', e => { store.set('pray', e.checked ? 1 : 0); clock(); pSettings(b); $('#pt').focus(); if (e.checked && X.city().guess) X.open(); });
    if ($('#cy')) $('#cy').onclick = () => X.open();
    b.querySelectorAll('[data-th]').forEach(x => x.onclick = () => {
      if (x.dataset.th === 'dim') { shut(); return dim(); }
      if (IN) IN.TrTheme(toSite(x.dataset.th)); else { root.dataset.theme = x.dataset.th; store.set('theme', x.dataset.th); tint(); } b.querySelectorAll('[data-th]').forEach(y => y.setAttribute('aria-pressed', y === x));
    });
  }
  window.StTh = t => { root.dataset.theme = t === 'black' ? 'mono' : t; tint(); app.querySelectorAll('[data-th]').forEach(y => y.setAttribute('aria-pressed', y.dataset.th === root.dataset.theme)); };
  const tint = () => { $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--bg').trim(); };

  /* ───── الوقت والمواقيت والشاشة الخافتة: كود الموقع نفسه (prayer/) وإعداداته نفسها، يُحمَّل بعد ظهور الصفحة ───── */
  const load = src => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = no; document.head.appendChild(e); });
  let core;
  async function prayer() {
    if (window.TrtelPrayer) TrtelPrayer.wake(false);
    const l = lang; window.TrLite = { save: () => { clock(); if (panel === 'set') { const f = document.activeElement && document.activeElement.id; pSettings($('#bd')); if (f && $('#' + f)) $('#' + f).focus(); } } };
    try {
      await (core = core || load('/prayer/core.js?v=1')); if (l !== 'ar') await load('/i18n/' + l + '.js?v=' + D.v[l]); if (l !== lang) return;
      if (l === 'ar') window.TRL = null;
      await load('/prayer/prayer.js?v=41'); if (!window.TrtelFace) await load('/prayer/face.js?v=1');
    } catch (e) { core = null; return; }
    if (l === lang) { const b = $('#dm'), t = TrtelPrayer.t('dim'); b.hidden = false; $('span', b).textContent = t; clock(); }
  }
  // تظهر المواقيت من تلقاء نفسها لمن اختار مدينته في موقع ترتيل، ولغيره خيار في الإعدادات
  const prayOn = () => { const v = store.get('pray'); if (v !== null) return v === '1'; try { const p = JSON.parse(localStorage.getItem('prayer')) || {}; return p.on !== false && !!p.city; } catch (e) { return false; } };
  const FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  let ct, ck = +store.get('ck'); if (!(ck >= 1 && ck <= 6)) ck = 1;
  // شكل الساعة من كود الموقع المشترك (prayer/face.js)، ومعاينته في الإعدادات
  function face() { const X = window.TrtelPrayer; if (!X || !window.TrtelFace) return; const n = Date.now(), s = X.fmt(n, true, X.tz()); [$('#ck'), $('#cv')].forEach(e => e && TrtelFace(e, ck, n, s, X.tz())); }
  function clock() {
    clearTimeout(ct); if (document.hidden) return;
    const X = window.TrtelPrayer, now = Date.now(); ct = setTimeout(clock, 60000 - now % 60000 + 200);
    /* حماية شاشات OLED في كل الثيمات: كل ما يظهر، ومنه شريط التحكم، ينتقل قليلًا كل دقيقة، فلا يبقى شيء مضاء في مكانه */
    const r = n => ((Math.random() * 2 - 1) * n).toFixed(2); root.style.setProperty('--sx', r(1.4) + 'vw'); root.style.setProperty('--sy', r(1.4) + 'vh');
    if (!X) return;
    const d = X.dates(now); $('#hd').hidden = false; root.classList.add('ck1');
face(); set($('#d1'), d[0]); set($('#d2'), d[1]);
    const on = prayOn(); $('#py').hidden = !on; root.classList.toggle('pr1', on);
    if (on) pray(true);
  }
  // الصلاة والمتبقي عليها بالثواني (المالك 2026-12-29)، والمواقيت مع كل دقيقة وعند دخول الوقت
  const hms = ms => { const n = Math.max(0, ms / 1000 | 0), x = v => String(v).padStart(2, '0'); return '\u2066' + (n / 3600 | 0) + ':' + x((n / 60 | 0) % 60) + ':' + x(n % 60) + '\u2069'; };
  let pk = '';
  function pray(all) {
    const X = window.TrtelPrayer; if (!X || $('#py').hidden) return;
    const p = X.phase(); set($('#pl'), X.t(p.ago ? 'ago' : 'left').replace('{t}', hms(p.ago ? p.ms : p.ms + 999)));
    if (!all && pk === p.k + p.ago) return; pk = p.k + p.ago; const T5 = X.day(); set($('#pn'), X.name(p.k));
    $('#ps').innerHTML = FIVE.map(k => `<li${k === p.k ? ' class="on"' : ''}><span>${esc(X.name(k))}</span><b dir="ltr">${esc(X.fmt(T5[k]))}</b></li>`).join('');
  }
  const DM = () => IN && IN.TrtelPrayer ? IN : window;   // داخل الموقع تغطي الشاشة الخافتة القائمة أيضًا
  function dim() { DM().TrtelPrayer.dim(); }
  const dimmed = () => DM().document.documentElement.classList.contains('dimmed');

  /* ───── ظهور شريط التحكم واختفاؤه ───── */
  let it0, woke = 0;
  const dlg = () => $('.prdlg:not([hidden])'), playing = () => P.want && !P.lost && !P.busy;
  function idle(v) { if (v === root.classList.contains('idle')) return; root.classList.toggle('idle', v); if (v && $('#ft').contains(document.activeElement)) document.activeElement.blur(); if (!v) woke = Date.now(); }
  /* يختفي الشريط بعد 5 ثوانٍ، والتبويب بعد نصف دقيقة بلا لمس (والدليل بعد 5 دقائق لأنه يُقرأ)، والتلاوة تعمل */
  function poke() { idle(false); clearTimeout(it0); it0 = setTimeout(rest, panel === 'ev' ? 300000 : panel ? 30000 : full() ? 3000 : 5000); }
  // في ملء الشاشة يختفي بعد 3 ثوانٍ ولو كانت التلاوة متوقفة، ويظهر عند التحريك (المالك 2026-12-29)
  const full = () => NB ? IN.document.documentElement.classList.contains('stnFs') : !!document.fullscreenElement || matchMedia('(display-mode: fullscreen)').matches;
  function rest() { if (!playing() && !full() || dlg() || dimmed()) { it0 = setTimeout(rest, 5000); return; } if (panel) return shut(); idle(true); }
  ['pointerdown', 'pointermove', 'wheel', 'touchmove'].forEach(e => addEventListener(e, x => { if (e === 'pointermove' && x.pointerType === 'mouse' && !x.movementX && !x.movementY) return; poke(); }, { passive: true, capture: true }));

  /* ───── لوحة المفاتيح وريموت التلفاز ───── */
  const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  function move(d) {
    const box = dlg() || (panel ? $('#pn0') : $('#ft')), el = [...box.querySelectorAll('button,select,input,a,[tabindex="0"]')].filter(e => e.offsetParent), a = document.activeElement;
    if (!box.contains(a)) { (box.id === 'ft' ? $('#pp') : el[0]).focus(); return; }
    const m = r => [(r.left + r.right) / 2, (r.top + r.bottom) / 2], A = a.getBoundingClientRect(), [x, y] = m(A); let best, bd = 1e9;
    for (const e of el) { if (e === a) continue; const R = e.getBoundingClientRect(), [u, v] = m(R);
      const f = d[0] ? (u - x) * d[0] : (v - y) * d[1]; if (d[0] ? f <= 2 : (d[1] > 0 ? R.top < A.bottom - 4 : R.bottom > A.top + 4)) continue;
      const side = d[0] ? Math.max(0, R.top - A.bottom, A.top - R.bottom) : Math.max(0, R.left - A.right, A.left - R.right), n = Math.max(0, f) + side * 4 + (d[0] ? Math.abs(v - y) : Math.abs(u - x)) * .3; if (n < bd) { bd = n; best = e; } }
    if (panel === 'ev' && !dlg() && d[1]) { const b = $('#bd'), y0 = b.scrollTop; b.scrollBy(0, d[1] * 140); if (b.scrollTop !== y0) return; }   // الدليل نص يُقرأ: السهم يمرّره
    if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest' }); } else if (panel && !dlg() && d[1]) $('#bd').scrollBy(0, d[1] * 120);
  }
  addEventListener('keydown', e => {
    const k = e.key, a = document.activeElement, d = DIR[k], ok = k === 'Enter' || k === ' ';
    if (e.ctrlKey || e.metaKey || e.altKey || /^(Audio|Shift$|Tab$)/.test(k)) { if (k === 'Tab') poke(); return; }
    if (dimmed()) { DM().TrtelPrayer.dimOff(); e.preventDefault(); return poke(); }
    if (k === 'MediaPlayPause') { e.preventDefault(); return toggle(); }
    if (dlg()) { poke(); if (d && !(a.tagName === 'INPUT' && d[0])) { e.preventDefault(); move(d); } return; }
    if (k === 'Escape' || k === 'GoBack' || k === 'BrowserBack') { if (panel) { e.preventDefault(); shut(); } return; }
    if (/^(ChannelUp|PageUp|ChannelDown|PageDown)$/.test(k) && !panel) { e.preventDefault(); return choose(step(/Up/.test(k) ? 1 : -1).id); }
    if (root.classList.contains('idle') && (d || ok)) { e.preventDefault(); poke(); return $('#pp').focus(); }
    if (d) { e.preventDefault(); poke(); return move(d); }
    if (ok) { poke(); if (a.tagName === 'SELECT' && a.showPicker) { e.preventDefault(); try { a.showPicker(); } catch (x) {} } else if (a === document.body) { e.preventDefault(); toggle(); } }
  });

  /* ───── التشغيل ───── */
  window.StTg = () => toggle();
  function toggle() { if (P.want || wait) { wait = false; P.stop(); } else start(); }
  function choose(id) { if (id === cur && P.want) return; cur = id; store.set('id', id); url(); start(); }
  /* العدّاد المجهول (المالك 2026-12-29): بعد دقيقة استماع يُرسل معرّف المحطة وحده، مرة في اليوم لكل محطة ما دامت الصفحة مفتوحة. لا في التطبيق ولا خارج trtel.vip */
  const sent = new Set(); let ctr;
  function count() {
    clearTimeout(ctr); if (NB || BOT || !/^(www\.)?trtel\.vip$/.test(location.hostname) || !navigator.sendBeacon) return;
    const id = cur; ctr = setTimeout(() => { const k = id + new Date().toDateString(); if (id !== cur || !P.want || P.lost || !P.a.currentTime || sent.has(k)) return; sent.add(k); navigator.sendBeacon('https://trtel-count.trtelalquran.workers.dev/', id); }, 60000);
  }
  function start() { count(); relayCheck(); oops = false; const S = schedule(cur); wait = !S; if (S) P.play(S, cur); else { if (P.want) P.stop(); paint(); } }
  const fmt = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? h + ':' + String(m).padStart(2, '0') + ':' + x : m + ':' + x; };
  const set = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  let shown = '', meta = '', fitK = '';
  // إن ضاق المكان عن العنوان الطويل يصغر
  function fit() { const h = $('#hero'), s = $('#sc'), k = [innerWidth, innerHeight, $('#hd').offsetHeight, $('#big').textContent, $('#who').textContent].join('|'); if (k === fitK) return;
    h.classList.remove('tight'); const c = getComputedStyle(s); if (h.offsetHeight > s.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom) - $('#hd').offsetHeight) h.classList.add('tight'); fitK = k; }
  /* ما يظهر: التلاوة التي تُسمع، وعند الإيقاف ما يُذاع الآن في المحطة المختارة */
  function now() { const S = schedule(cur); if (!S) return null; if (P.want && P.sch === S) return { S, i: P.i, ms: P.pos }; const p = S.at(); return { S, i: p.i, ms: p.ms }; }
  function paint() {
    const h = $('#hero'); if (!h) return;
    const st = ALL.find(s => s.id === cur), N = now(), want = P.want || wait;
    app.classList.toggle('on', P.want && !P.lost); app.classList.toggle('busy', wait || P.busy && !P.lost);
    // الدليل من السنة لمحطة سور الرقية وحدها (طلب المالك 2026-12-29)
    const ev = $('[data-t=ev]'); if (ev.hidden === (cur === 'ruqya')) { if (cur !== 'ruqya') { if (panel === 'ev') shut(); if (document.activeElement === ev) $('#pp').focus(); } ev.hidden = cur !== 'ruqya'; }
    set($('#sn'), name(st)); h.classList.toggle('no', !N);
    const k = want + lang + cur; if (shown !== k || !$('#pp').firstChild) { shown = k; $('#pp').innerHTML = svg(want ? PAUSE : PLAY); $('#pp').setAttribute('aria-label', T(want ? 'pause' : 'play')); $('#pv').setAttribute('aria-label', name(step(-1))); $('#nt').setAttribute('aria-label', name(step(1))); marks(); }
    set($('#msg'), oops || P.want && P.lost ? T(navigator.onLine === false ? 'off' : 'err') : '');
    if (!N) { ['#big', '#who', '#nx', '#t0', '#t1'].forEach(x => set($(x), '')); return; }
    const { S, i, ms } = N, it = S.items[i], nx = S.items[(i + 1) % S.items.length];
    const b = label(it); set($('#big'), b); $('#big').classList.toggle('long', b.length > 17);
    const w = it.m ? it.m.native : who(it); set($('#now'), b + ' · ' + (w || name(st))); set($('#who'), [w === name(st) ? '' : w, imams(it)].filter(Boolean).join(' · ')); set($('#nx'), T('next', short(nx) + (nx.s && who(nx) !== who(it) ? ' · ' + who(nx) : '')));
    $('#pr').style.transform = `scaleX(${Math.min(1, ms / 1000 / it.d)})`; set($('#t0'), fmt(Math.min(ms / 1000, it.d))); set($('#t1'), fmt(it.d)); fit();
    session(it, st);
  }
  const marks = () => app.querySelectorAll('.c').forEach(c => c.setAttribute('aria-pressed', c.dataset.id === cur));
  function session(it, st) {
    if (NB || !('mediaSession' in navigator) || !P.want) return;
    const m = label(it) + '|' + name(st) + '|' + who(it) + imams(it); if (m === meta) return; meta = m;
    navigator.mediaSession.metadata = new MediaMetadata({ title: label(it), artist: it.m ? it.m.native : imams(it) || who(it), album: name(st), artwork: [{ src: new URL('icons/512.png', location.href).href, sizes: '512x512', type: 'image/png' }] });
    navigator.mediaSession.setActionHandler('play', start); navigator.mediaSession.setActionHandler('pause', () => P.stop());
    navigator.mediaSession.setActionHandler('nexttrack', () => choose(step(1).id)); navigator.mediaSession.setActionHandler('previoustrack', () => choose(step(-1).id));   // ينقلان بين المحطات
  }
  function cards() { app.querySelectorAll('.c').forEach(c => { const S = schedule(c.dataset.id); if (!S) return; const it = S.items[S.at().i]; set($('.n', c), short(it) + (c.closest('.st') && it.s ? ' · ' + who(it) : '')); }); }
  // تبقى الشاشة مضاءة في ملء الشاشة فقط، فلا تُستنزف بطارية من يستمع والجوال في جيبه
  const awake = () => { if (NB) { if (NB.lit) NB.lit(full() && !document.hidden); return; } if (window.TrtelPrayer && !dimmed() && !document.hidden) TrtelPrayer.wake(full()); };

  // العرض يتحدث والصفحة ظاهرة فقط
  let t1, t2; const tick = () => { clearInterval(t1); clearInterval(t2); if (document.hidden) return; paint(); cards(); clock(); t1 = setInterval(() => { if (!dimmed() && innerWidth) { paint(); face(); pray(); } }, 1000); t2 = setInterval(() => { cards(); awake(); }, 15000); };
  document.addEventListener('visibilitychange', tick); document.addEventListener('fullscreenchange', () => { awake(); poke(); });
  addEventListener('hashchange', () => { const id = known(location.hash.slice(1)); if (id && id !== cur) { cur = id; store.set('id', id); if (P.want) start(); paint(); } });
  build(); tick(); prayer();
  if (NB) { window.StFs = () => { awake(); poke(); };
    const old = window.__trtelN, on = n => P.state(n); window.__trtelN = n => { if (old) old(n); on(n); };
    if (cur === 'trtel') radio(); on(IN.TrtelApp.native()); }
})();
