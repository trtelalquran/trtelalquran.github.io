/* محطات ترتيل (2026-12-28). البيانات من build.py، والموضع من الساعة، والصوت من السيرفر ثم R2 ثم الأرشيف. */
(async function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  const store = { get: k => { try { return localStorage.getItem('st:' + k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem('st:' + k, v); } catch (e) {} } };
  const app = $('#app'), root = document.documentElement, q = new URLSearchParams(location.search);
  let D, L, LANGS;
  const getJ = u => fetch(u).then(r => { if (!r.ok) throw r.status; return r.json(); });
  const bad = () => { app.innerHTML = '<p lang="ar">تعذّر تحميل المحطات.</p><p lang="en" dir="ltr">Could not load the stations.</p><button class="c">إعادة المحاولة · Try again</button>'; $('button').onclick = () => location.reload(); };
  try { D = await getJ('data/stations.json?v=1'); } catch (e) { return bad(); }
  LANGS = D.langs.map(l => l[0]);
  const pick = l => l === 'fil' ? pick('tl') : l === 'iw' ? pick('he') : l === 'in' ? pick('id') : LANGS.includes(l) ? l : null;
  const BOT = /bot|crawl|spider|slurp|google|bing|yandex|baidu|lighthouse|preview/i.test(navigator.userAgent);   // الرابط الأصلي عربي عند محركات البحث، وصفحات اللغات /<لغة>/stations/ (2026-12-28)
  let lang = pick(q.get('lang')) || pick(store.get('lang')) || (BOT ? 'ar' : '') || (navigator.languages || []).map(l => pick(l.split('-')[0])).find(Boolean) || 'en';
  try { L = await getJ('i18n/' + lang + '.json'); } catch (e) { return bad(); }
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
  const who = it => { const s = it.s; if (!s) return ''; return s.y ? T('year', s.y) : rec(s.r) + (s.t ? ' · ' + T('haramain') : ''); };

  /* ───── الجداول والروابط ───── */
  const ARCH = 'https://archive.org/download/', B = ['https://files.trtel.vip/a/', 'https://cdn.trtel.vip/a/', ARCH];
  const ID = 'trtel-alquran-', EP = Date.parse(D.epoch), pad = n => String(n).padStart(3, '0');
  const sch = new Map();
  let relay = false, relayAt = 0;
  // مفتاح ازدحام السيرفر: إن كان مفعّلًا تبدأ الملفات من R2. يُقرأ عند التشغيل فقط، مرة في الدقيقة على الأكثر
  function relayCheck() { if (Date.now() - relayAt < 6e4) return; relayAt = Date.now(); fetch('https://live.trtel.vip/relay.json', { cache: 'no-store' }).then(r => r.json()).then(j => { relay = !!(j && j.on); }).catch(() => {}); }
  const urls = it => { if (it.m) return D.maani.urls.map(u => u.replace('{slug}', it.m.slug).replace('{iso}', it.m.iso).replace('{n}', pad(it.n)));
    const p = ID + it.s.p + '/' + encodeURIComponent(it.f || pad(it.n) + ' ' + D.sur[it.n - 1] + '.mp3'), u = B.map(b => b + p);
    return relay ? [u[1], u[2], u[0]] : u; };
  let ml = store.get('ml') || (navigator.languages || []).map(l => l.slice(0, 2)).find(l => D.maani.tr.some(t => t.iso === l));
  if (!D.maani.tr.some(t => t.iso === ml)) ml = 'en';
  function schedule(id) {
    const k = id === 'maani' ? id + ml : id;
    if (!sch.has(k)) {
      if (id === 'maani') { const m = D.maani.tr.find(t => t.iso === ml); sch.set(k, new Stations.Schedule(m.dur.map((d, i) => ({ n: i + 1, d, m, k: m.scale })), Date.parse(D.maani.epoch))); }
      else sch.set(k, new Stations.Schedule(D.st.find(s => s.id === id).items.map(i => ({ s: D.src[i[0]], n: i[1], d: i[2], f: i[3], t: i[4] })), EP));
    }
    return sch.get(k);
  }

  const MAIN = [...D.st.filter(s => !s.r), { id: 'maani' }], REC = D.st.filter(s => s.r), ALL = [...MAIN, ...REC];
  const name = s => s.r ? rec(s.r) : T(s.id);
  const known = id => ALL.some(s => s.id === id) ? id : null;
  let cur = known(location.hash.slice(1)) || known(store.get('id')) || 'tarawih';
  const P = new Stations.Player({ urls, onState: paint });

  /* ───── الواجهة ───── */
  const IC = {
    tarawih: '<path d="M4 21V11c0-4 4-5.500 8-8 4 2.500 8 4 8 8v10M2.500 21h19M9 21v-5a3 3 0 0 1 6 0v5"/>',
    mushaf: '<path d="M12 6.500C10 5 7 4.500 3.500 4.700v13.800c3.500-.2 6.500.3 8.500 1.800 2-1.500 5-2 8.500-1.800V4.700C17 4.500 14 5 12 6.500zM12 6.500v13.800"/>',
    juz: '<path d="M12 3.500l2.600 5.300 5.900.9-4.300 4.100 1 5.800-5.200-2.700-5.200 2.700 1-5.800L3.500 9.700l5.900-.9z"/>',
    ruqya: '<path d="M12 3l7.500 2.800v5.700c0 4.500-3 7.900-7.500 9.500-4.500-1.600-7.500-5-7.500-9.500V5.800zM9 12l2.200 2.200L15.200 10"/>',
    maani: '<circle cx="12" cy="12" r="8.700"/><path d="M3.300 12h17.400M12 3.300c2.600 2.400 3.800 5.400 3.800 8.700s-1.200 6.300-3.800 8.700c-2.600-2.400-3.800-5.400-3.800-8.700s1.200-6.300 3.800-8.700z"/>'
  };
  const PLAY = '<path d="M8 5.200v13.600L19 12z"/>', PAUSE = '<path d="M7 5h3.600v14H7zm6.400 0H17v14h-3.600z"/>', svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const THEMES = ['light', 'navy', 'black', 'green'];
  const card = s => `<button class="c" data-id="${s.id}">${s.r ? '' : `<i class="ic">${svg(IC[s.id])}</i>`}<span><b>${esc(name(s))}</b>${s.r ? '' : `<small>${esc(T(s.id + 'D'))}</small>`}<small class="n"></small></span></button>`;
  function build() {
    names(); root.lang = lang; root.dir = L.dir || 'rtl'; if (!BOT) document.title = T('title');
    app.innerHTML = `<header class="top"><h1>${esc(T('title'))}</h1><select id="lg" aria-label="${esc(T('lang'))}">${D.langs.map(l => `<option value="${l[0]}" lang="${l[0]}">${esc(l[1])}</option>`).join('')}</select><button id="th" aria-label="${esc(T('theme'))}">${svg('<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z"/>')}</button></header>
<main class="cols"><section class="hero" id="hero"><div class="hr"><b id="sn"></b><span class="live">${esc(T('live'))}</span></div><h2 id="big"></h2><p class="who" id="who"></p>
<div class="bar"><i id="pr"></i></div><div class="tm"><span id="t0"></span><span id="t1"></span></div><button class="big" id="pp"></button><p class="nx" id="nx"></p>
<label id="mb">${esc(T('mlang'))}<select id="ml">${D.maani.tr.map(t => `<option value="${t.iso}" lang="${t.iso}">${esc(t.native)}</option>`).join('')}</select></label><div id="rq" class="rq" hidden></div><p class="msg" id="msg" role="status"></p></section>
<div class="lists"><h3>${esc(T('st'))}</h3><div class="st">${MAIN.map(card).join('')}</div><h3>${esc(T('rec'))}</h3><div class="rc">${REC.map(card).join('')}</div><p class="ft">${esc(T('tag'))} ${esc(T('src'))} <a href="https://trtel.vip/" dir="ltr">trtel.vip</a></p></div></main>`;
    $('#ml').value = ml;
    $('#ml').onchange = e => { ml = e.target.value; store.set('ml', ml); if (P.want) start(); else P.sch = null; paint(); cards(); };
    $('#pp').onclick = () => { if (P.want) P.stop(); else start(); };
    $('#th').onclick = () => { const t = THEMES[(THEMES.indexOf(root.dataset.theme) + 1) % 4]; root.dataset.theme = t; store.set('theme', t); tint(); };
    $('#lg').value = lang;
    $('#lg').onchange = async e => { const l = e.target.value; try { L = await getJ('i18n/' + l + '.json'); } catch (x) { e.target.value = lang; return; } lang = l; store.set('lang', l); build(); };
    app.querySelectorAll('.c').forEach(b => b.onclick = () => choose(b.dataset.id));
    tint(); paint(); cards();
  }
  const tint = () => { $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--bg').trim(); };
  function choose(id) { if (id === cur && P.want) return; cur = id; store.set('id', id); history.replaceState(null, '', location.pathname + location.search + '#' + id); start(); cards(); if (innerWidth < 700) scrollTo({ top: 0, behavior: 'smooth' }); }
  function start() { relayCheck(); P.play(schedule(cur)); }
  const fmt = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? h + ':' + String(m).padStart(2, '0') + ':' + x : m + ':' + x; };
  const set = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  let shown = '', meta = '';
  /* ما يظهر: التلاوة التي تُسمع، وعند الإيقاف ما يُذاع الآن في المحطة المختارة */
  function now() { const S = schedule(cur); if (P.want && P.sch === S) return { S, i: P.i, ms: P.pos }; const p = S.at(); return { S, i: p.i, ms: p.ms }; }
  function paint() {
    if (!$('#hero')) return;
    const { S, i, ms } = now(), it = S.items[i], nx = S.items[(i + 1) % S.items.length], h = $('#hero'), st = ALL.find(s => s.id === cur);
    h.classList.toggle('on', P.want && !P.lost); h.classList.toggle('busy', P.busy && !P.lost);
    set($('#sn'), name(st)); const b = label(it); set($('#big'), b); $('#big').classList.toggle('long', b.length > 22);
    const w = it.m ? it.m.native : who(it); set($('#who'), w === name(st) ? '' : w); set($('#nx'), T('next', short(nx) + (nx.s && who(nx) !== who(it) ? ' · ' + who(nx) : '')));
    $('#pr').style.transform = `scaleX(${Math.min(1, ms / 1000 / it.d)})`; set($('#t0'), fmt(Math.min(ms / 1000, it.d))); set($('#t1'), fmt(it.d));
    const k = P.want + lang; if (shown !== k || !$('#pp').firstChild) { shown = k; $('#pp').innerHTML = svg(P.want ? PAUSE : PLAY); $('#pp').setAttribute('aria-label', T(P.want ? 'pause' : 'play')); }
    $('#mb').hidden = cur !== 'maani'; $('#rq').hidden = cur !== 'ruqya'; if (cur === 'ruqya') proof(); set($('#msg'), P.want && P.lost ? T(navigator.onLine === false ? 'off' : 'err') : '');
    app.querySelectorAll('.c').forEach(c => { const v = String(c.dataset.id === cur); if (c.getAttribute('aria-pressed') !== v) c.setAttribute('aria-pressed', v); });
    session(it, st);
  }
  /* دليل سور الرقية من HadeethEnc.com كما هو، يُجلب عند فتح المحطة فقط */
  let pfor = '';
  async function proof() {
    if (pfor === lang && $('#rq').firstChild) return; const l = pfor = lang;
    let H; try { H = await getJ('ruqya/' + l + '.json'); } catch (e) { pfor = ''; return; }
    if (l !== lang) return;
    $('#rq').innerHTML = `<h3>${esc(T('ruqH'))}</h3>` + H.map(h => `<div><b>${h.s.map(n => esc(surah(n))).join(' · ')}</b><p${h.l ? ` lang="${h.l}" dir="ltr"` : ''}>${esc(h.t)}</p><small><bdi>${esc(h.a)}</bdi> · <bdi>${esc(h.g)}</bdi></small></div>`).join('') + `<p>${esc(T('ruqN'))}</p><small><a href="https://hadeethenc.com/" dir="ltr">HadeethEnc.com</a></small>`;
  }
  function session(it, st) {
    if (!('mediaSession' in navigator) || !P.want) return;
    const m = label(it) + '|' + name(st) + '|' + who(it); if (m === meta) return; meta = m;
    navigator.mediaSession.metadata = new MediaMetadata({ title: label(it), artist: it.m ? it.m.native : who(it), album: name(st), artwork: [{ src: new URL('icons/512.png', location.href).href, sizes: '512x512', type: 'image/png' }] });
    navigator.mediaSession.setActionHandler('play', start); navigator.mediaSession.setActionHandler('pause', () => P.stop());
    const go = d => () => { const i = ALL.findIndex(s => s.id === cur); choose(ALL[(i + d + ALL.length) % ALL.length].id); };   // التالي والسابق ينقلان بين المحطات
    navigator.mediaSession.setActionHandler('nexttrack', go(1)); navigator.mediaSession.setActionHandler('previoustrack', go(-1));
  }
  function cards() { app.querySelectorAll('.c').forEach(c => { const S = schedule(c.dataset.id), it = S.items[S.at().i]; set($('.n', c), short(it) + (c.closest('.st') && it.s ? ' · ' + who(it) : '')); }); }

  // العرض يتحدث والصفحة ظاهرة فقط
  let t1, t2; const tick = () => { clearInterval(t1); clearInterval(t2); if (document.hidden) return; paint(); cards(); t1 = setInterval(paint, 1000); t2 = setInterval(cards, 15000); };
  document.addEventListener('visibilitychange', tick);
  addEventListener('hashchange', () => { const id = known(location.hash.slice(1)); if (id && id !== cur) { cur = id; store.set('id', id); if (P.want) start(); paint(); cards(); } });
  build(); tick();
})();
