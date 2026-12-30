// أول خطوة (2026-12-21): واجهة محلية بلا شبكة. التنقل بالـhash ليعمل زر الرجوع في أندرويد.
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const view = $('#view');
  const store = {
    get: (k, d) => { try { const v = localStorage.getItem('fs.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem('fs.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  const qs = new URLSearchParams(location.search);
  // نسخة الويب (trtel.vip/salah) تضيف web.js: المواقيت والمدينة والمشاركة التي تؤديها شاشات أندرويد في التطبيق؛ وفي التطبيق لا وجود لها
  const WEB = window.SalahWeb || null;
  let C = null, D = null, B = null, H = null, LANGS = [];
  const ui = (k) => (C.ui[k] || k);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  async function getJSON(p) { const r = await fetch(p); if (!r.ok) throw new Error(p); return r.json(); }

  function pickLang() {
    const saved = store.get('lang', null);
    if (saved && LANGS.includes(saved)) return saved;
    // نسخة الويب: محركات البحث ترى العربية على الرابط الأساسي، ولا تتبدل اللغة لها تلقائيًا (كموقع ترتيل)
    if (WEB && WEB.bot && !qs.get('lang')) return 'ar';
    const sys = (qs.get('lang') || navigator.language || 'ar').toLowerCase();
    // رموز النظام القديمة والبديلة
    const b0 = sys.split('-')[0], base = { iw: 'he', in: 'id', fil: 'tl' }[b0] || b0;
    return LANGS.includes(sys) ? sys : LANGS.includes(base) ? base : (LANGS.includes('en') ? 'en' : LANGS[0]);
  }

  function applyTheme() {
    const t = store.get('theme', 'auto');
    const dark = t === 'dark' || (t === 'auto' && (qs.get('sys') === 'dark' || matchMedia('(prefers-color-scheme: dark)').matches));
    document.documentElement.classList.toggle('dark', dark);
    try { window.SalahApp && SalahApp.theme(dark); } catch (e) {}
    // المظهر الظاهر فعلًا مع القسم: به تُفتح «تطبيقات ترتيل» و«سياسة الخصوصية» في الموقع بألوان التطبيق (طلب المالك 2026-12-25)
    try { window.SalahApp && SalahApp.look && SalahApp.look('salah' + (isKid() ? '-kid' : '') + (dark ? '-dark' : '')); } catch (e) {}
    document.documentElement.style.setProperty('--fs', store.get('fs', 1));
    document.documentElement.classList.toggle('kid', isKid());
    document.documentElement.classList.toggle('sysfont', store.get('font', 'app') === 'sys');
  }
  // القسم: كبار أو صغار (يختاره المستخدم أول مرة ويغيّره من الإعدادات). المحتوى واحد، والرسوم والألوان تختلف
  const isKid = () => store.get('aud', '') === 'kid';

  // ما لا يتوفر بلغة المستخدم (الكتاب والأحاديث والأحكام ومعاني الأذكار): سطر ينبّه، والنص الرسمي بالعربية
  // افتراضيًا وزر يحوّله إلى الإنجليزية، ويُحفظ الاختيار لبقية المواضع (طلب المالك 2026-12-27)
  // وزر ثالث بأقرب لغة أو لغة البلد، يظهر فقط حيث يوجد فيها الناقص نفسه (طلب المالك 2026-12-27)
  const NEAR = { hr: 'bs', sr: 'bs', mk: 'bs', kk: 'ru', uz: 'ru', bg: 'ru', az: 'tr', ms: 'id', pt: 'es', it: 'es', ps: 'fa', hi: 'ur', te: 'ur' };
  // لغة بلا أي ترجمة رسمية للأحاديث تبدأ بأقرب لغة لأهلها (طلب المالك 2026-12-24)
  const START = { hr: 'bs', kk: 'ru' };
  // X اللغة البديلة المختارة، وN أقرب لغة، وAR العربية لما ينقص المختارة نفسها
  let X = null, N = null, AR = null;
  async function pack(l) {
    try {
      const [c, b, h] = await Promise.all(['', 'book/', 'hadith/'].map((d) => getJSON('content/' + d + l + '.json').catch((e) => { if (d) return null; throw e; })));
      return { C: c, B: b, H: h || {} };
    } catch (e) { return null; }
  }
  async function loadAlt() {
    X = N = AR = null;
    if (C.lang === 'ar' || C.lang === 'en') return;
    const near = NEAR[C.lang], ok = ['ar', 'en', near];
    let l = store.get('alt', '');
    // اختيار محفوظ من لغة سابقة لا يُعرض لهذه اللغة
    if (!ok.includes(l) || l === C.lang) l = START[C.lang] || 'ar';
    [AR, N, X] = await Promise.all([pack('ar'), near ? pack(near) : null, l === 'en' ? pack('en') : null]);
    X = X || (l === near && N) || AR;
  }
  // المصدر البديل الذي فيه المطلوب: المختار أولًا ثم العربية
  const from = (has) => [X, AR].find((p) => p && has(p)) || null;
  const altBar = (on, has) => {
    if (!on) return '';
    const cur = from(has), l = cur && cur.C.lang, near = N && has(N) ? N.C.lang : '';
    return `<div class="alt"><span>${esc(ui('no_lang'))}</span><div class="seg">${[...new Set([near, 'ar', 'en'])].filter(Boolean).map((k) =>
      `<button data-alt="${k}" lang="${k}" class="${l === k ? 'on' : ''}" aria-pressed="${l === k}">${esc((window.__langNames || {})[k] || k)}</button>`).join('')}</div></div>`;
  };
  const at = (p) => (p ? ` lang="${p.C.lang}" dir="${p.C.dir}"` : '');
  const inAlt = (p, html) => (html ? `<div class="altx"${at(p)}>${html}</div>` : '');
  const xui = (p) => (k) => (p.C.ui[k] || k);
  const hasH = (id) => (p) => !!p.H[id], hasA = (p) => !!p.C.ahkam;
  // نص من لغة المستخدم، وإلا فمن اللغة البديلة (x)
  const hOf = (id) => { if (H && H[id]) return { h: H[id], u: ui }; const p = from(hasH(id)); return p && { h: p.H[id], u: xui(p), x: p }; };
  const ahk = () => { if (C.ahkam) return { A: C.ahkam, u: ui, dir: '' }; const p = from(hasA); return p && { A: p.C.ahkam, u: xui(p), x: p, dir: at(p) }; };
  // معنى الذكر ناقص بلغة المستخدم: يكفي الذكر العربي نفسه، أو معناه باللغة البديلة إن اختارها
  const noMean = (say) => (C.lang !== 'ar' && store.get('m', true) ? (say || []).filter((k) => { const t = (C.dhikr || {})[k] || {}; return !t.m && !t.ayat && k !== 'amin'; }) : []);
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-alt]'); if (!b) return;
    if (b.classList.contains('on')) return;
    store.set('alt', b.dataset.alt);
    await loadAlt(); const y = window.scrollY; render(); window.scrollTo(0, y);
  });

  async function loadLang(l) {
    C = await getJSON('content/' + l + '.json');
    // نص كتاب «كيفية صلاة النبي ﷺ» بالترجمة الرسمية، إن وُجد لهذه اللغة
    try { B = await getJSON('content/book/' + l + '.json'); } catch (e) { B = null; }
    // أحاديث الموسوعة بترجمتها الرسمية لهذه اللغة
    try { H = await getJSON('content/hadith/' + l + '.json'); } catch (e) { H = null; }
    await loadAlt();
    document.documentElement.lang = C.lang;
    if (window.SalahApp && SalahApp.lang) SalahApp.lang(C.lang);
    document.documentElement.dir = C.dir;
    document.title = ui('app');
    if (WEB) await WEB.lang(C.lang);
    store.set('last', C.lang);
  }

  // ---------- عرض ذكر: العربي ثم النطق ثم المعنى ----------
  function sayBlock(key) {
    const a = D[key]; if (!a) return '';
    const t = (C.dhikr || {})[key] || {};
    const showTr = store.get('tr', C.lang !== 'ar');
    const showM = store.get('m', C.lang !== 'ar');
    const trs = showTr && C.lang !== 'ar' ? t.tr : null;
    const am = !t.m && X && ((X.C.dhikr || {})[key] || {}).m;
    const m = showM && C.lang !== 'ar' && (t.m || am) ? `<div class="m"${am ? at(X) : ''}>${esc(t.m || am)}</div>` : '';
    const play = a.audio ? `<button class="play" data-audio="${esc(a.audio)}" aria-label="${esc(ui('play'))}">▶</button>` : '';
    if (Array.isArray(a.ar)) {
      // آيات: كل آية في سطر مع رقمها ونطقها، والبسملة منفصلة في غير الفاتحة
      const bas = a.basmala ? `<div class="ar bas" lang="ar">${esc(a.basmala)}</div>` : '';
      // المعنى من QuranEnc حرفيًا، ولا تُكتب الآيات بحروف غير عربية؛ النطق يُتعلَّم بسماع كل آية
      const mean = showM && C.lang !== 'ar' && t.ayat;
      const lines = a.ar.map((v, i) => '<div class="ln">' +
        (a.ayahAudio ? `<button class="play sm" data-audio="${esc(a.ayahAudio[i])}" aria-label="${esc(ui('play'))} ${i + 1}">▶</button>` : '') +
        `<div class="ar" lang="ar">${esc(v)} <span class="an">﴿${i + 1}﴾</span></div>` +
        (mean ? `<div class="m">${esc(t.ayat[i])}</div>` : '') + '</div>').join('');
      const notes = mean ? `${t.notes.length ? `<details class="ex"><summary>${esc(ui('tr_notes'))}</summary>${t.notes.map(([n, x]) => `<p><b class="pn">${n}</b> ${esc(x).replace(/\n+/g, '<br>')}</p>`).join('')}</details>` : ''}<div class="src">${esc(t.credit)}</div>` : '';
      return `<div class="say">${play}${bas}<div class="lines">${lines}</div>${notes}</div>`;
    }
    const tr = trs ? `<div class="tr">${esc(trs)}</div>` : '';
    const ar = esc(a.ar);
    const src = a.src ? `<div class="src">${a.src.map((x) => esc(ui('b_' + x[0]) + ' ' + x[1])).join(' · ')}</div>` : '';
    return `<div class="say">${play}<div class="ar" lang="ar">${ar}</div>${tr}${m}${src}</div>`;
  }

  // نص الكتاب حرفيًا تحت الخطوة (مطويّ)، مع اسم الكتاب ومصدر الترجمة
  function bookBlock(ref) {
    const p = B ? null : from((q) => !!q.B);
    if (!ref || !ref.length || !(B || p)) return '';
    const b = B || p.B, u = B ? ui : xui(p);
    const body = ref.map((n) => `<p><b class="pn">${n}</b> ${esc(b.points[n] || '')}</p>`).join('');
    const out = `<details class="book"><summary>${esc(u('from_book'))}: «${esc(b.title)}»</summary>${body}
      <div class="bsrc">${esc(u('book_by'))} · ${esc(u('book_src'))}</div></details>`;
    return B ? out : inAlt(p, out);
  }

  // فروض الوضوء من «الدروس المهمة» لابن باز حرفيًا
  function wuduBlock(on) {
    const p = C.wudu_lesson ? null : from((q) => !!q.C.wudu_lesson), w = on && (C.wudu_lesson || (p && p.C.wudu_lesson)); if (!w) return '';
    const u = p ? xui(p) : ui;
    const out = `<details class="book"><summary>${esc(u('from_book'))}: «${esc(w.title)}»</summary><p><b>${esc(w.head)}</b></p><p>${esc(w.text)}</p>
      <div class="bsrc">${esc(u('book_by'))}</div></details>`;
    return p ? inAlt(p, out) : out;
  }

  function hadithBlock(id) {
    const f = id && hOf(id); if (!f) return '';
    const { h, u } = f;
    const ex = h.e ? `<details class="ex"><summary>${esc(u('explain'))}</summary>${h.e.split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join('')}</details>` : '';
    const out = `<details class="book"><summary>${esc(u('from_hadith'))}</summary><p>${esc(h.t)}</p>
      <div class="bsrc">${esc(h.a)} · ${esc(h.g)}</div>${ex}<div class="bsrc">${esc(u('hadith_src'))}</div></details>`;
    return f.x ? inAlt(f.x, out) : out;
  }
  // سطر واحد لكل خطوة مهما تعدد الناقص فيها
  function stepAlt(s) {
    const need = noMean(s.say).map((k) => (p) => !!((p.C.dhikr || {})[k] || {}).m);
    if (s.ref && s.ref.length && !B) need.push((p) => !!p.B);
    if (s.hadith && !(H && H[s.hadith])) need.push(hasH(s.hadith));
    if (s.wl && !C.wudu_lesson) need.push((p) => !!p.C.wudu_lesson);
    // معنى الذكر بالعربية هو الذكر نفسه، فالعربية متاحة دائمًا
    return altBar(need.length, (p) => p === AR || need.some((f) => f(p)));
  }

  // ---------- الشاشات ----------
  // أول فتح: ترحيب واختيار القسم (2026-12-23)
  function who() {
    setBar('', false);
    document.body.classList.add('welcome');
    const opt = (aud, kid) => `<button class="pick${kid ? ' kidcard' : ''}" data-aud="${aud}">
        <div class="art">${Figures.draw('qiyam', kid)}</div>
        <div class="tx"><b>${esc(ui(kid ? 'kids' : 'adults'))}</b><span>${esc(ui(kid ? 'kids_sub' : 'adults_sub'))}</span></div>
        <svg class="chev" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
    view.innerHTML = `<section class="wel">
        <div class="wel-top"><div class="logo">${logo()}</div><small>${esc(ui('welcome'))}</small><h2>${esc(ui('app'))}</h2><p>${esc(ui('tagline'))}</p></div>
        <div class="wel-q"><i></i><b>${esc(ui('who'))}</b><i></i></div>
        <div class="picks">${opt('adult', false)}${opt('kid', true)}</div>
        <p class="wel-note">${esc(ui('who_note'))}</p></section>`;
    view.querySelector('.picks').onclick = (e) => { const b = e.target.closest('[data-aud]'); if (b) { store.set('aud', b.dataset.aud); applyTheme(); home(); } };
  }

  // ---------- الأحاديث والأحكام (2026-12-23): النص من مصدره حرفيًا، والتنسيق عرض فقط ----------
  const IC = {
    list: '<path d="M8 7h9M8 12h9M8 17h6"/><circle cx="4.5" cy="7" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="17" r="1"/>',
    pillars: '<path d="M4 20h16M5 8h14M12 3 4 8M12 3l8 5M7 8v12M12 8v12M17 8v12"/>',
    must: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6"/><circle cx="12" cy="16.5" r=".6"/>',
    star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9L3.5 9.7l5.9-.8z"/>',
    x: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
    drop: '<path d="M12 3.5c3.2 4 5.5 6.9 5.5 10a5.5 5.5 0 0 1-11 0c0-3.1 2.3-6 5.5-10z"/>',
    'drop-ok': '<path d="M12 3.5c3.2 4 5.5 6.9 5.5 10a5.5 5.5 0 0 1-11 0c0-3.1 2.3-6 5.5-10z"/><path d="M9.5 13.5l2 2 3.2-3.6"/>',
    'drop-x': '<path d="M12 3.5c3.2 4 5.5 6.9 5.5 10a5.5 5.5 0 0 1-11 0c0-3.1 2.3-6 5.5-10z"/><path d="M10 12l4 4M14 12l-4 4"/>',
    quote: '<path d="M10 7H6a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h2v1a2 2 0 0 1-2 2M20 7h-4a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h2v1a2 2 0 0 1-2 2"/>'
  };
  const icon = (k) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k] || IC.list}</svg>`;
  const fadlIds = () => (H ? C.fadl.filter((id) => H[id]) : []);
  // كلام النبي ﷺ بين «» يُبرز بلون، والنص كما هو
  const hq = (t) => esc(t).replace(/«([\s\S]+?)»/g, '<span class="pq">«$1»</span>');
  function hadithCard(id, full) {
    const { h, u, x } = hOf(id);
    const ex = full && h.e ? `<details class="ex"><summary>${esc(u('explain'))}</summary>${h.e.split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join('')}</details>` : '';
    const out = `<article class="hq">${icon('quote')}<p class="hq-t">${hq(h.t)}</p>
      <div class="chips"><span class="chip">${esc(h.a)}</span><span class="chip ok">${esc(h.g)}</span>${shareBtn(id === C.arkan ? 'p' : 'h', id)}</div>${ex}</article>`;
    return x ? inAlt(x, out) : out;
  }
  // ---------- المشاركة نصًا أو صورة (2026-12-23) ----------
  const shareBtn = (kind, id) => `<button class="share" data-share="${kind}:${id}">${icon('share')}<span>${esc(ui('share'))}</span></button>`;
  IC.share = '<circle cx="6" cy="12" r="2.4"/><circle cx="17.500" cy="6" r="2.4"/><circle cx="17.500" cy="18" r="2.4"/><path d="M8.100 10.900l7.300-3.800M8.100 13.100l7.300 3.800"/>';
  const RUKN = [1, 2, 3, 4, 5], IMAN = [1, 2, 3, 4, 5, 6];
  // ما يُشارك: عنوان اختياري، فقرات، بنود مرقمة، ثم سطور المصدر، كلها من النص المعروض كما هو
  function shareData(key) {
    const [kind, id] = key.split(':');
    // لغة النص المشارك كله واحدة: لغة المستخدم، أو البديلة إن كان النص منها
    if (kind === 'h') { const f = hOf(id); if (!f) return null; const { h, u } = f; return { u, dir: f.x ? f.x.C.dir : C.dir, title: u('fadl'), big: 1, paras: [h.t], items: [], after: [], src: [h.a + ' · ' + h.g, u('hadith_from')] }; }
    if (kind === 'p') { const f = hOf(C.arkan); if (!f) return null; const { h, u } = f; return { u, dir: f.x ? f.x.C.dir : C.dir, title: u('arkan'), paras: [h.t], items: [], after: [], src: [h.a + ' · ' + h.g, u('hadith_from')] }; }
    const f = ahk(), A = f && f.A, L = A && A.lessons[id], ui = f && f.u;
    return L && { u: ui, dir: f.x ? f.x.C.dir : C.dir, title: L.t, paras: [L.lead], items: L.items, after: L.more || [], src: [ui('from_book') + ': «' + A.title + '»', ui('book_by')] };
  }
  function shareAsText(d) {
    const out = [];
    if (d.title && !d.big) out.push(d.title);
    out.push(...d.paras);
    if (d.items.length) out.push(d.items.map((x, i) => (i + 1) + '. ' + x).join('\n'));
    out.push(...d.after);
    out.push(d.src.join(' · '));
    out.push(d.u('share_by') + '\nhttps://trtel.vip' + (APP_SITE ? '\n' + APP_SITE : ''));
    return out.join('\n\n');
  }
  function shareAsImage(d) {
    const css = getComputedStyle(document.documentElement), col = (n) => css.getPropertyValue(n).trim();
    const rtl = d.dir === 'rtl', W = 1080, M = 56, P = 64, X0 = M + P, X1 = W - M - P, TW = X1 - X0;
    const fam = getComputedStyle(document.body).fontFamily;
    const font = (px, b) => `${b ? '700 ' : ''}${px}px ${fam}`;
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    const wrap = (text, f, w) => { g.font = f; const lines = []; let cur = '';
      for (const word of String(text).split(/\s+/)) { const t = cur ? cur + ' ' + word : word; if (cur && g.measureText(t).width > w) { lines.push(cur); cur = word; } else cur = t; }
      if (cur) lines.push(cur); return lines; };
    // الخطة: قائمة عمليات رسم بارتفاعاتها، تُحسب أولًا لمعرفة طول الصورة ثم تُرسم
    const ops = []; let y = M + P;
    const block = (text, px, lh, color, bold, indent) => { const f = font(px, bold); for (const ln of wrap(text, f, TW - (indent || 0))) { ops.push({ t: ln, f, color, y: y + px, indent: indent || 0 }); y += Math.round(px * lh); } };
    const LH = rtl ? 1.95 : 1.55;
    y += 10;
    if (d.title) { const n0 = ops.length; block(d.title, 58, 1.5, col('--brand'), true); ops.slice(n0).forEach((o) => { o.center = 1; }); y += 4; ops.push({ bar: 1, y }); y += 44; }
    if (d.big) y += 10;
    d.paras.forEach((p) => { block(p, d.big ? 44 : 38, LH, d.big ? col('--ink') : col('--muted')); y += 14; });
    d.items.forEach((x, i) => { ops.push({ num: i + 1, y: y + 20 }); block(x, 40, LH, col('--ink'), false, 84); y += 14; });
    d.after.forEach((p) => { block(p, 36, LH, col('--ink')); y += 14; });
    y += 18; ops.push({ line: 1, y }); y += 40;
    // سطر واحد: التخريج أو اسم الكتاب ثم المصدر أو المؤلف بلونه الخفيف، ويصغر الخط حتى يتسع
    let sp = 32, w0 = 0, fit = false;
    for (; sp >= 22 && !fit; sp--) { g.font = font(sp, true); w0 = g.measureText(d.src[0] + ' · ').width; g.font = font(sp); fit = w0 + g.measureText(d.src[1]).width <= TW; if (fit) break; }
    if (fit) { ops.push({ t: d.src[0] + ' · ', f: font(sp, true), color: col('--brand'), y: y + 32, indent: 0 }, { t: d.src[1], f: font(sp), color: col('--muted'), y: y + 32, indent: w0 }); y += 51; }
    else { block(d.src[0], 26, 1.45, col('--brand'), true); block(d.src[1], 26, 1.45, col('--muted')); y += 10; }   // لغات سطرها أطول من عرض الصورة: سطران
    const cardEnd = y + P - 20; y = cardEnd + 44;
    ops.push({ t: d.u('app'), f: font(40, true), color: col('--brand'), y: y + 40, center: 1 }); y += 62;
    ops.push({ t: 'www.Trtel.Vip', f: font(30), color: col('--muted'), y: y + 30, center: 1, ltr: 1 }); y += 80;
    if (APP_SITE) { ops.push({ t: APP_SITE.replace(/^https?:\/\//, ''), f: font(28), color: col('--muted'), y: y - 6, center: 1, ltr: 1 }); y += 44; }
    // طولية كصور ترتيل: 1080×2340، والبطاقة من فوق بإزاحة ربع الفراغ وتحتها الخلفية للقص؛ الأطول من الشاشة كما هي
    const Hh = Math.max(y, 2340), dy = Math.round((Hh - y) / 4);
    cv.width = W; cv.height = Hh;
    g.fillStyle = col('--bg'); g.fillRect(0, 0, W, Hh);
    g.translate(0, dy);
    g.fillStyle = col('--card'); g.strokeStyle = col('--line'); g.lineWidth = 2;
    g.beginPath(); g.roundRect(M, M, W - 2 * M, cardEnd - M, 44); g.fill(); g.stroke();
    g.direction = rtl ? 'rtl' : 'ltr';
    for (const o of ops) {
      if (o.bar) { g.fillStyle = col('--gold'); g.beginPath(); g.roundRect(W / 2 - 48, o.y, 96, 10, 5); g.fill(); continue; }
      if (o.line) { g.fillStyle = col('--line'); g.fillRect(X0, o.y, TW, 2); continue; }
      if (o.num) { const cx = rtl ? X1 - 28 : X0 + 28; g.fillStyle = col('--brand'); g.beginPath(); g.arc(cx, o.y + 6, 28, 0, 7); g.fill();
        g.fillStyle = col('--card'); g.font = font(28, true); g.textAlign = 'center'; g.direction = 'ltr'; g.fillText(String(o.num), cx, o.y + 16); g.direction = rtl ? 'rtl' : 'ltr'; continue; }
      g.font = o.f; g.fillStyle = o.color;
      if (o.center) { g.textAlign = 'center'; if (o.ltr) g.direction = 'ltr'; g.fillText(o.t, W / 2, o.y); g.direction = rtl ? 'rtl' : 'ltr'; continue; }
      g.textAlign = rtl ? 'right' : 'left'; g.fillText(o.t, rtl ? X1 - o.indent : X0 + o.indent, o.y);
    }
    return cv.toDataURL('image/png').split(',')[1];
  }
  function shareSheet(key) {
    const d = shareData(key); if (!d) return;
    closeSheet();
    const el = document.createElement('div'); el.className = 'sheet'; el.id = 'sheet';
    el.innerHTML = `<div class="sheet-box"><b>${esc(ui('share'))}</b><div class="sheet-row">
      <button data-as="text">${icon('list')}<span>${esc(ui('share_text'))}</span></button>
      <button data-as="image">${icon('img')}<span>${esc(ui('share_image'))}</span></button></div>
      <button class="btn ghost" data-as="x">${esc(ui('cancel'))}</button></div>`;
    el.onclick = async (e) => {
      const b = e.target.closest('[data-as]'); if (!b && e.target !== el) return;
      const as = b && b.dataset.as; closeSheet();
      // خط التطبيق يُحمَّل قبل الرسم حتى لا تخرج الصورة بخط بديل
      if (as === 'image') { const all = shareAsText(d) + d.u('app') + 'www.Trtel.Vip'; try { await Promise.all([document.fonts.load('400 40px Plex', all), document.fonts.load('700 40px Plex', all)]); } catch (err) {} }
      try {
        if (as === 'text') { const t = shareAsText(d); if (window.SalahApp && SalahApp.shareText) SalahApp.shareText(t); else if (navigator.share) navigator.share({ text: t }); }
        if (as === 'image') { const b64 = shareAsImage(d); if (window.SalahApp && SalahApp.shareImage) SalahApp.shareImage(b64); }
      } catch (err) {}
    };
    document.body.appendChild(el);
  }
  function closeSheet() { const s = document.getElementById('sheet'); if (s) s.remove(); }
  IC.grid = '<rect x="4" y="4" width="6.500" height="6.500" rx="1.800"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.800"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.800"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.800"/>';
  IC.img = '<rect x="3.500" y="4.500" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.600"/><path d="M4 17l5-4.500 4 3.500 3-2.500 4 3.500"/>';
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-share]'); if (b) { e.stopImmediatePropagation(); shareSheet(b.dataset.share); } });

  const secHead = (t, go) => `<div class="sec"><h3>${esc(t)}</h3>${go ? `<button class="link" data-go="${go}">${esc(ui('see_all'))}</button>` : ''}</div>`;
  function homeExtra() {
    let out = secHead(ui('arkan'), '#/arkan') + `<div class="tiles">${[['islam', 'pillars', 5], ['iman', 'star', 6]].map(([k, ic, n]) => `<button class="tile" data-go="#/arkan/${k}"><span class="tic">${icon(ic)}</span><b>${esc(ui('arkan_' + k))}</b><em>${n}</em></button>`).join('')}</div>`;
    const ids = fadlIds();
    if (ids.length) {
      const id = ids[Math.floor(Date.now() / 864e5) % ids.length];
      out += secHead(ui('fadl'), '#/fadl') + `<div data-go="#/fadl" class="tap">${hadithCard(id, false)}</div>`;
    } else {
      const id = C.fadl[Math.floor(Date.now() / 864e5) % C.fadl.length];
      out += secHead(ui('fadl'), X ? '#/fadl' : '') + altBar(true, hasH(id)) + (X ? `<div data-go="#/fadl" class="tap">${hadithCard(id, false)}</div>` : '');
    }
    const f = ahk(), A = f && f.A;
    out += secHead(ui('ahkam'), A ? '#/ahkam' : '') + altBar(!C.ahkam, hasA);
    if (A) out += `<div class="tiles scroll"${f.dir}>${A.groups.flatMap((g) => g.ids).map((id) => tile(id)).join('')}</div>`;
    return out;
  }
  const tile = (id) => { const L = ahk().A.lessons[id]; return `<button class="tile" data-go="#/ahkam/${id}"><span class="tic">${icon(L.ic)}</span><b>${esc(L.t)}</b><em>${L.n}</em></button>`; };
  // أركان الإسلام وأركان الإيمان والإحسان من حديث جبريل عليه السلام وشرحه في HadeethEnc كما هو (طلب المالك 2026-12-24).
  // ترتيب الأركان وعبارة الحج على لفظ الحديث: الصوم قبل الحج، والحج لمن استطاع إليه سبيلًا. #/arkan/islam أو iman يفتح على قسمه
  function arkan(g) {
    setBar(ui('arkan'), true);
    const f = hOf(C.arkan), dir = f ? at(f.x) : '';
    const list = (k, ids, pre) => `<div id="g-${k}">${secHead(ui('arkan_' + k))}<ol class="rules arkan">${ids.map((i) => `<li><i>${i}</i><span><b>${esc(ui(pre + i))}</b></span></li>`).join('')}</ol></div>`;
    view.innerHTML = `${list('islam', RUKN, 'rukn')}${list('iman', IMAN, 'iman')}<div class="sec"></div>${altBar(!(H && H[C.arkan]), hasH(C.arkan))}${f ? hadithCard(C.arkan, false) : ''}
      ${f ? `${secHead(f.u('explain'))}<div${dir}>${f.h.e.split(/\n+/).filter((p) => p.trim()).map((p) => `<p class="rule-more">${esc(p.trim())}</p>`).join('')}</div>` : ''}
      <div class="srcnote">${esc(ui('hadith_src'))}</div>`;
    const el = g && document.getElementById('g-' + g);
    if (el) el.scrollIntoView({ block: 'start' });
  }
  function fadl() {
    setBar(ui('fadl'), true);
    const own = fadlIds(), rest = C.fadl.filter((id) => !own.includes(id));
    view.innerHTML = `<p class="lead">${esc(ui('fadl_sub'))}</p>${fadlIds().map((id) => hadithCard(id, true)).join('')}${altBar(rest.length, (p) => rest.some((id) => p.H[id]))}${X ? rest.map((id) => hadithCard(id, true)).join('') : ''}<div class="srcnote">${esc(ui('hadith_src'))}</div>`;
  }
  function ahkam(id) {
    const f = ahk(), A = f && f.A, bar = altBar(!C.ahkam, hasA);
    if (!A) { setBar(ui('ahkam'), true); view.innerHTML = `<p class="lead">${esc(ui('ahkam_sub'))}</p>${bar}`; return; }
    const u = f.u;
    const L = id && A.lessons[id];
    if (!L) {
      setBar(ui('ahkam'), true);
      view.innerHTML = `<p class="lead">${esc(ui('ahkam_sub'))}</p>${bar}${A.groups.map((g) => `${secHead(ui(g.k))}<div class="tiles"${f.dir}>${g.ids.map(tile).join('')}</div>`).join('')}
        <div class="srcnote"${f.dir}>${esc(u('from_book'))}: «${esc(A.title)}»<br>${esc(u('book_by'))}</div>`;
      return;
    }
    const all = A.groups.flatMap((g) => g.ids), k = all.indexOf(id);
    setBar(L.t, true);
    view.innerHTML = `${bar}<div${f.dir}><section class="rule-head"><span class="tic big">${icon(L.ic)}</span><div><small>${esc(L.head)}</small><h2>${esc(L.t)}</h2><p>${esc(L.lead)}</p>${shareBtn('a', id)}</div><em>${L.n}</em></section>
      <ol class="rules">${L.items.map((x, i) => `<li><i>${i + 1}</i><span>${esc(x)}</span></li>`).join('')}</ol>
      ${(L.more || []).map((p) => `<p class="rule-more">${esc(p)}</p>`).join('')}
      <div class="srcnote"${f.dir}>${esc(u('from_book'))}: «${esc(A.title)}»<br>${esc(u('book_by'))} · ${esc(u('ahkam_src'))}</div></div>
      <div class="nav">
        <button class="btn ghost" data-go="#/ahkam/${all[k - 1] || ''}" data-replace="1" ${k === 0 ? 'disabled' : ''}>${esc(ui('prev'))}</button>
        <button class="btn" data-go="${k === all.length - 1 ? '#/ahkam' : '#/ahkam/' + all[k + 1]}" data-replace="1">${esc(k === all.length - 1 ? ui('done') : ui('next'))}</button>
      </div>`;
  }

  function home() {
    if (!store.get('aud', '')) return who();
    document.body.classList.remove('welcome');
    setBar(ui('app'), false);
    view.innerHTML = `
      <section class="hero">
        <div class="logo">${logo()}</div>
        <h2>${esc(ui('app'))}</h2><p>${esc(ui(isKid() ? 'kid_tagline' : 'tagline'))}</p>
        <div class="clock"><div id="ck-time"></div><div id="ck-day"></div><div id="ck-date"></div></div>
      </section>
      <div class="cards">
        <button class="card" data-go="#/wudu/0"><div class="art">${Figures.draw('w-hands')}</div><b>${esc(ui('wudu'))}</b><span>${esc(ui('wudu_sub'))}</span></button>
        <button class="card" data-go="#/salah/0"><div class="art">${Figures.draw('ruku')}</div><b>${esc(ui('salah'))}</b><span>${esc(ui('salah_sub'))}</span></button>
        <button class="card wide" data-go="#/pray"><div class="art">${Figures.draw('sujud')}</div><div><b>${esc(ui('pray'))}</b><br><span>${esc(ui('pray_sub'))}</span></div></button>
        <button class="card wide" style="background:var(--card);color:var(--ink);border:1px solid var(--line)" data-go="#/rakat"><div class="art">${Figures.draw('tashahhud')}</div><div><b>${esc(ui('rakat'))}</b><br><span style="color:var(--muted)">${esc(ui('rakat_sub'))}</span></div></button>
        <button class="pt" id="pt" hidden></button>
      </div>${homeExtra()}`;
    drawPrayer();
    startClock();
  }

  // بطاقة المواقيت: تحسبها الشاشة الأصلية (على الجهاز، بلا إنترنت) وترسلها جاهزة بلغة الواجهة؛ الضغط يفتح المواقيت كاملة
  let PT = null;
  function drawPrayer() {
    const el = document.getElementById('pt');
    if (!el) return;
    PT = null;
    try { PT = JSON.parse(window.SalahApp && SalahApp.prayer ? SalahApp.prayer() : ''); } catch (e) { PT = null; }
    el.hidden = !PT;
    if (!PT) return;
    // شكل العرض باختيار المستخدم: مربعات (الأصل) أو خط زمني بنقاط كشكل «الخط» في موقع ترتيل (2026-12-24)
    const line = store.get('ptl', 'box') === 'line', onAt = PT.times.findIndex((t) => t.on);
    el.innerHTML = `<div class="pt-top"><div><b>${esc(PT.h)}</b><br><span>${esc(PT.city)}</span></div>
      <div class="pt-next">${PT.title ? `<span>${esc(PT.title)}</span><br><b id="pt-count" dir="ltr"></b>` : ''}</div></div>
      <div class="pt-row${line ? ' line' : ''}">${PT.times.map((t, i) => `<div class="${t.on ? 'on' : (onAt >= 0 && i < onAt ? 'past' : '')}"><span>${esc(t.n)}</span>${line ? '<i></i>' : ''}<b dir="ltr">${esc(t.t)}</b></div>`).join('')}</div>`;
    el.onclick = () => SalahApp.openPrayer();
    countPrayer();
  }
  function countPrayer() {
    const el = document.getElementById('pt-count');
    if (!el || !PT || !PT.at) return;
    const now = Date.now();
    if (now >= PT.change) return drawPrayer();
    const s = Math.max(0, Math.floor((PT.past ? now - PT.at : PT.at - now) / 1000)), p = (n) => String(n).padStart(2, '0');
    el.textContent = Math.floor(s / 3600) + ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60);
  }
  window.onAppResume = () => drawPrayer();

  // الساعة بالثواني واليوم والتاريخان (هجري بتقويم أم القرى)، بأرقام 0-9 دائمًا
  // موقع التطبيق (نسخة الويب): يظهر تحت رابط ترتيل في كل مشاركة نصًا وصورة
  const APP_SITE = 'https://trtel.vip/salah/';
  let clockTimer = 0;
  // 12 أو 24 ساعة حسب إعداد جوال المستخدم (قرار المالك 2026-12-24)، وبلا الجسر 12
  let H24 = false;
  try { H24 = !!(window.SalahApp && SalahApp.is24 && SalahApp.is24()); } catch (e) {}
  function tick() {
    const el = document.getElementById('ck-time');
    if (!el) { clearInterval(clockTimer); clockTimer = 0; return; }
    const now = new Date(), L = C.lang + '-u-nu-latn';
    countPrayer();
    el.textContent = new Intl.DateTimeFormat(L, { hour: 'numeric', minute: '2-digit', second: '2-digit', hourCycle: H24 ? 'h23' : 'h12' }).format(now);
    const hj = (PT && PT.hj) || 0, key = now.toDateString() + hj;
    if (el.dataset.d !== key) {
      el.dataset.d = key;
      document.getElementById('ck-day').textContent = new Intl.DateTimeFormat(L, { weekday: 'long' }).format(now);
      const h = new Intl.DateTimeFormat(C.lang + '-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', era: 'short' }).format(new Date(now.getTime() + hj * 864e5)).replace('যুগ', 'হিজরি');   // رمز العصر الهجري بالبنغالية خاطئ في ICU
      const g = new Intl.DateTimeFormat(C.lang + '-u-ca-gregory-nu-latn', C.lang === 'ar' ? { day: 'numeric', month: 'long', year: 'numeric', era: 'short' } : { day: 'numeric', month: 'long', year: 'numeric' }).format(now);
      document.getElementById('ck-date').textContent = h + ' · ' + g;
    }
  }
  function startClock() { clearInterval(clockTimer); tick(); clockTimer = setInterval(tick, 1000); }

  // علامة إعادة الحركة في زاوية الرسمة المتحركة؛ الضغط على الرسمة يعيدها من أولها
  const REPLAY = '<svg class="rp" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.2-5.100M5 4.500v4h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // سماع شرح الخطوة: تسجيل عربي داخل التطبيق لكل اللغات، وبلغة المستخدم بصوت جهازه إن كان مثبتًا فيه (2026-12-27).
  // الزران باسمي اللغتين حتى يختار من يفهم العربية ما يناسبه
  function voiceBar(kind, i, d) {
    const names = window.__langNames || {};
    const own = C.lang !== 'ar' && hasVoice(C.lang) ? `<button class="play v" data-say="${esc(d)}" aria-label="${esc(ui('play') + ' ' + (names[C.lang] || C.name))}"><i>▶</i> ${esc(names[C.lang] || C.name)}</button>` : '';
    return `<div class="voice">${own}<button class="play v" data-audio="audio/ar/${kind}-${i + 1}.mp3" aria-label="${esc(ui('play'))}${C.lang === 'ar' ? '' : ' العربية'}"><i>▶</i> ${C.lang === 'ar' ? esc(ui('play')) : '<span lang="ar">العربية</span>'}</button></div>`;
  }
  function hasVoice(l) { try { return !!(window.SalahApp && SalahApp.hasVoice && SalahApp.hasVoice(l)); } catch (e) { return false; } }
  // صوت الجهاز يجهز بعد فتح الدرس بلحظات، فيُضاف زره وحده بلا إعادة رسم الصفحة
  window.onVoiceReady = () => {
    const p = location.hash.replace(/^#\/?/, '').split('/'), bar = view.querySelector('.voice');
    if (!bar || bar.querySelector('[data-say]') || playBtn) return;
    const i = Math.max(0, Math.min(C[p[0]].length - 1, p[1] | 0));
    bar.outerHTML = voiceBar(p[0], i, C[p[0]][i].d);
  };

  function lesson(kind, i) {
    const steps = C[kind]; i = Math.max(0, Math.min(steps.length - 1, i | 0));
    const s = steps[i];
    setBar(ui(kind), true);
    // رسمة الخطوة متحركة: حركة الوضوء، أو انتقال المصلي من هيئة الخطوة السابقة إلى هيئة هذه
    const mo = s.img ? Figures.motion(s.img, { right: ui('right') }) || (i > 0 && steps[i - 1].img ? Figures.move(steps[i - 1].img, s.img) : '') : '';
    view.innerHTML = `<section class="lesson${s.img ? '' : ' nofig'}">
      <div class="progress">${steps.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="step-no">${esc(ui('step'))} ${i + 1} ${esc(ui('of'))} ${steps.length}</div>
      ${s.img ? `<div class="fig"${mo ? ' data-mo' : ''}>${mo ? mo + REPLAY : Figures.draw(s.img)}</div>` : ''}
      <h3>${esc(s.t)}</h3><p class="d">${esc(s.d)}</p>${voiceBar(kind, i, s.d)}
      ${(s.say || []).map(sayBlock).join('')}
      ${stepAlt(s)}
      ${hadithBlock(s.hadith)}
      ${wuduBlock(s.wl)}
      ${bookBlock(s.ref)}
      <div class="nav">
        <button class="btn ghost" data-go="#/${kind}/${i - 1}" ${i === 0 ? 'disabled' : ''}>${esc(ui('prev'))}</button>
        <button class="btn" data-go="${i === steps.length - 1 ? '#/' : `#/${kind}/${i + 1}`}" data-replace="1">${esc(i === steps.length - 1 ? (isKid() ? ui('well_done') + ' ⭐' : ui('done')) : ui('next'))}</button>
      </div></section>`;
    const f = view.querySelector('.fig[data-mo]');
    if (f) f.onclick = () => { f.innerHTML = mo + REPLAY; };
  }

  function rakat() {
    setBar(ui('rakat'), true);
    view.innerHTML = `<table class="rk">${C.rakat.map((r) => `<tr><td>${esc(ui(r.k))}<small>${esc(r.time)}</small></td><td>${r.n}</td></tr>`).join('')}</table>${altBar(!(H && H[10596]), hasH(10596))}${hadithBlock(10596)}`;
  }

  // ---------- صلِّ معي: تسلسل محسوب لعدد الركعات ----------
  function praySteps(n) {
    const out = [];
    const add = (img, k, say, r) => out.push({ img, k, say: say || [], r });
    for (let r = 1; r <= n; r++) {
      if (r === 1) { add('takbir', 'takbir_start', ['takbir'], r); add('qiyam', 'read1', ['istiftah', 'taawwudh', 'fatiha', 'amin'], r); }
      else add('qiyam', r <= 2 ? 'read1' : 'read_only_fatiha', ['fatiha', 'amin'], r);
      if (r <= 2) add('qiyam', 'read_more', [], r);
      add('ruku', 'ruku', ['ruku'], r);
      add('itidal', 'itidal', ['rafa', 'rafa2'], r);
      add('sujud', 'sujud1', ['sujud'], r);
      add('julus', 'julus', ['jalsa'], r);
      add('sujud', 'sujud2', ['sujud'], r);
      if (r === n) {
        add('tashahhud', 'tashahhud2', ['tashahhud', 'ibrahimiya'], r);
        add('taslim', 'taslim_r', ['taslim'], r);
        add('taslim', 'taslim_l', ['taslim'], r);
      } else if (r === 2) {
        add('tashahhud', 'tashahhud1', ['tashahhud'], r);
        add('itidal', 'stand', ['takbir'], r);
      } else add('itidal', 'stand', ['takbir'], r);
    }
    // الركعة الثانية تبدأ بالفاتحة دون استفتاح
    out.forEach((s) => { if (s.r === 2 && s.k === 'read1') s.k = 'read_only_fatiha'; });
    return out;
  }

  function prayPick() {
    setBar(ui('pray'), true);
    keepAwake(false);
    view.innerHTML = `<p>${esc(ui('choose_prayer'))}</p><div class="plist">${C.rakat.map((r) =>
      `<button data-go="#/pray/${r.k}/0"><b>${esc(ui(r.k))}</b><span>${r.n} ${esc(ui('rakat_n'))}</span></button>`).join('')}</div>`;
  }

  function pray(k, i) {
    const R = C.rakat.find((x) => x.k === k); if (!R) return prayPick();
    const steps = praySteps(R.n);
    i = i | 0;
    setBar(ui(k), true);
    if (i >= steps.length) {
      keepAwake(false);
      view.innerHTML = `<div class="done-view"><div class="fig" style="border:0;background:none">${Figures.draw('taslim')}</div><h2>${esc(ui('finished'))}</h2><p>${esc(ui('finished_sub'))}</p><div class="nav"><button class="btn" data-go="#/">${esc(ui('home'))}</button></div></div>`;
      return;
    }
    keepAwake(true);
    const s = steps[i], mo = Figures.move(i > 0 ? steps[i - 1].img : 'itidal', s.img);
    view.innerHTML = `<section class="lesson pray">
      <div class="progress">${steps.map((_, x) => `<i class="${x <= i ? 'on' : ''}"></i>`).join('')}</div>
      <div><span class="rk-pill">${esc(ui("rakah"))} ${s.r} ${esc(ui("of"))} ${R.n}</span></div>
      <div class="fig" style="margin-top:10px"${mo ? ' data-mo' : ''}>${mo ? mo + REPLAY : Figures.draw(s.img)}</div>
      <h3>${esc(C.pray[s.k])}</h3>
      ${s.say.map(sayBlock).join('')}
      ${stepAlt(s)}
      <div class="nav">
        <button class="btn ghost" data-go="#/pray/${k}/${i - 1}" ${i === 0 ? 'disabled' : ''}>${esc(ui('prev'))}</button>
        <button class="btn" data-go="#/pray/${k}/${i + 1}" data-replace="1">${esc(ui('next'))}</button>
      </div></section>`;
    const f = view.querySelector('.fig[data-mo]');
    if (f) f.onclick = () => { f.innerHTML = mo + REPLAY; };
  }

  function settings() {
    setBar(ui('settings'), true);
    const t = store.get('theme', 'auto');
    const fs = store.get('fs', 1);
    const names = window.__langNames || {};
    // إعدادات المواقيت (المدينة والتقويم وتعديل الهجري وشكل البطاقة) هنا لا في شاشة المواقيت (المالك 2026-12-24)
    let PS = null; try { PS = JSON.parse(SalahApp.prayerSettings()); } catch (e) { PS = null; }
    view.innerHTML = `
      <div class="set">
        <label>${esc(ui('language'))}<select id="s-lang">${LANGS.map((l) => `<option value="${l}" ${l === C.lang ? 'selected' : ''}>${esc(names[l] || l)}</option>`).join('')}</select></label>
        <div class="row">${esc(ui('section'))}<div class="seg" id="s-aud">${['adult', 'kid'].map((x) => `<button data-v="${x}" class="${(isKid() ? 'kid' : 'adult') === x ? 'on' : ''}">${esc(ui(x === 'kid' ? 'kids' : 'adults'))}</button>`).join('')}</div></div>
        <div class="row">${esc(ui('font'))}<div class="seg" id="s-font">${['app', 'sys'].map((x) => `<button data-v="${x}" class="${store.get('font', 'app') === x ? 'on' : ''}">${esc(ui(x === 'sys' ? 'font_device' : 'font_app'))}</button>`).join('')}</div></div>
        <div class="row">${esc(ui('theme'))}<div class="seg" id="s-theme">${['auto', 'light', 'dark'].map((x) => `<button data-v="${x}" class="${x === t ? 'on' : ''}">${esc(ui(x))}</button>`).join('')}</div></div>
        <div class="row">${esc(ui('textsize'))}<div class="seg" id="s-fs">${[0.9, 1, 1.15, 1.3].map((x) => `<button data-v="${x}" class="${x === fs ? 'on' : ''}" style="font-size:${x}em">A</button>`).join('')}</div></div>
        ${C.lang !== 'ar' && (C.dhikr.takbir || {}).tr ? `<label>${esc(ui('translit'))}<input type="checkbox" id="s-tr" ${store.get('tr', true) ? 'checked' : ''}></label>` : ''}${C.lang !== 'ar' ? `
        <label>${esc(ui('meaning'))}<input type="checkbox" id="s-m" ${store.get('m', true) ? 'checked' : ''}></label>` : ''}
      </div>
      ${PS ? `<div class="sec"><h3>${esc(PS.h)}</h3></div><div class="set">
        <div class="row">${esc(PS.cityL)}<button class="val" id="s-city">${esc(PS.city)}</button></div>
        <label>${esc(PS.methodL)}<select id="s-method">${PS.methods.map((m) => `<option value="${m.id}" ${m.id === PS.method ? 'selected' : ''}>${esc(m.n)}</option>`).join('')}</select></label>
        <div class="row">${esc(PS.hjL)}<div class="stepper" id="s-hj"><button data-d="-1" ${PS.hj <= -2 ? 'disabled' : ''}>−</button><b dir="ltr">${PS.hj > 0 ? '+' : ''}${PS.hj}</b><button data-d="1" ${PS.hj >= 2 ? 'disabled' : ''}>+</button></div></div>
        <div class="row"><span class="pv-label">${icon('grid')}</span><div class="seg" id="s-ptl">${['box', 'line'].map((x) => `<button data-v="${x}" class="pv ${store.get('ptl', 'box') === x ? 'on' : ''}"><span class="pv-${x}"><i></i><i class="on"></i><i></i></span></button>`).join('')}</div></div>
      </div>` : ''}
      <div class="apps"><b>${esc(ui('apps'))}</b>${(C.apps || []).map((a) => `<button data-app="${a.id}"><img src="img/apps/${a.id}.png" alt="" width="48" height="48"><div><b>${esc(a.name)}</b><span>${esc(a.sub)}</span></div></button>`).join('')}</div>${WEB ? WEB.install() : ''}
      <div class="about"><b>${esc(ui('about'))}</b><br>${esc(ui('about_text'))}<br><button class="plink" id="s-privacy">${esc(ui('privacy'))}</button><br><small>${esc(ui('audio_credit'))}<br><span dir="ltr">OpenDua dataset v0.0.5 (https://opendua.org), by Ihsan Labs at the Human Development Fund. Based on Hisn al-Muslim by Sa’id ibn Ali ibn Wahf al-Qahtani. OpenDua editorial text and dataset structure are licensed CC BY 4.0. OpenDua makes no ownership claim over the underlying religious texts. creativecommons.org/licenses/by/4.0<br>Al-Fatiha: Muhammad Ayyub (everyayah.com)<br>Dhikr meanings: published translations of Hisn al-Muslim and of Ibn Baz’s “How the Prophet ﷺ Prayed” (islamhouse.com), and HadeethEnc.com<br>Font: IBM Plex Sans &amp; IBM Plex Sans Arabic, © IBM Corp., SIL Open Font License 1.1</span></small></div>`;
    $('#s-lang').onchange = async (e) => {
      // لا تُحفظ اللغة إلا بعد تحميلها (في الويب بلا إنترنت قد لا تكون محفوظة)
      const l = e.target.value;
      try { await loadLang(l); store.set('lang', l); } catch (err) {}
      settings();
    };
    $('#s-aud').onclick = (e) => { const v = e.target.dataset.v; if (v) { store.set('aud', v); applyTheme(); settings(); } };
    $('#s-font').onclick = (e) => { const v = e.target.dataset.v; if (v) { store.set('font', v); applyTheme(); settings(); } };
    if (PS) {
      $('#s-ptl').onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) { store.set('ptl', b.dataset.v); settings(); } };
      $('#s-city').onclick = () => SalahApp.openCity();
      $('#s-method').onchange = (e) => { SalahApp.setMethod(e.target.value); settings(); };
      $('#s-hj').onclick = (e) => { const b = e.target.closest('[data-d]'); if (b && !b.disabled) { SalahApp.setHijri(PS.hj + (+b.dataset.d)); settings(); } };
    }
    $('#s-theme').onclick = (e) => { const v = e.target.dataset.v; if (v) { store.set('theme', v); applyTheme(); settings(); } };
    $('#s-fs').onclick = (e) => { const v = e.target.dataset.v; if (v) { store.set('fs', +v); applyTheme(); settings(); } };
    const tr = $('#s-tr'); if (tr) tr.onchange = (e) => store.set('tr', e.target.checked);
    const m = $('#s-m'); if (m) m.onchange = (e) => store.set('m', e.target.checked);
    // «تطبيقات ترتيل»: تُفتح صفحتها في متصفح الجوال (لا إنترنت داخل التطبيق)
    $('#s-privacy').onclick = () => { if (window.SalahApp && SalahApp.openPrivacy) SalahApp.openPrivacy(); };
    document.querySelector('.apps').onclick = (e) => { const b = e.target.closest('[data-app]'); if (b && window.SalahApp && SalahApp.openApp) SalahApp.openApp(b.dataset.app); };
  }

  // ---------- أدوات ----------
  function setBar(title, back) {
    $('#title').textContent = title;
    $('#back').hidden = !back;
  }
  // تشغيل الذكر: صوت واحد في كل مرة، ويتوقف عند الانتقال أو خروج التطبيق.
  // إذا انتهى الشرح أو الذكر بدأ الذكر الذي تحته حتى آخر الصفحة (المالك 2026-12-28)، أما الآية المفردة فتقف وحدها
  const player = new Audio();
  let playBtn = null, playLabel = '';
  const mark = (b, x) => { (b.querySelector('i') || b).textContent = x; };
  function stopAudio() {
    player.pause();
    if (playBtn && playBtn.dataset.say) try { SalahApp.hush(); } catch (e) {}
    if (playBtn) { mark(playBtn, '▶'); playBtn.classList.remove('on'); playBtn.setAttribute('aria-label', playLabel); playBtn = null; }
  }
  function nextPlay(b) {
    if (b.classList.contains('sm')) return null;
    return [...view.querySelectorAll('.say > .play')].find((x) => b.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING) || null;
  }
  function playEnded() {
    const n = playBtn && nextPlay(playBtn);
    stopAudio();
    if (!n) return;
    startPlay(n);
    n.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  window.onVoiceEnd = () => { if (playBtn && playBtn.dataset.say) playEnded(); };
  player.onended = playEnded;
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.play'); if (!b) return;
    if (playBtn === b) return stopAudio();
    stopAudio();
    startPlay(b);
  });
  function startPlay(b) {
    playBtn = b; playLabel = b.getAttribute('aria-label'); mark(b, '■'); b.classList.add('on');
    // رمز ﷺ لا تنطقه أصوات الأجهزة على وجهه، فيُحذف مما يُقرأ
    b.setAttribute('aria-label', ui('stop'));
    if (b.dataset.say) {
      // تجهيز الذكر التالي داخل اللمسة نفسها، فسفاري لا يشغّل صوتًا لم تسبقه لمسة
      const n = nextPlay(b); if (n) { player.src = n.dataset.audio; player.load(); }
      try { SalahApp.say(C.lang, b.dataset.say.replace(/\s*ﷺ/g, '')); } catch (e) { stopAudio(); }
    } else { player.src = b.dataset.audio; player.play().catch(() => { if (playBtn === b) stopAudio(); }); }
  }

  function keepAwake(on) { try { window.SalahApp && SalahApp.keepAwake(!!on); } catch (e) {} }
  window.onAppPause = () => stopAudio();
  function logo() {
    return `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="var(--brand)"/><path d="M50 18 q-20 27 0 52 q20 -25 0 -52z" fill="#fff" opacity=".95"/><path d="M26 80 h48" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/></svg>`;
  }

  function route() {
    render();
    view.classList.remove('slide-in-l', 'slide-in-r');
    if (slideIn) { void view.offsetWidth; view.classList.add('slide-in-' + slideIn); slideIn = ''; }
  }
  function render() {
    stopAudio();
    const p = location.hash.replace(/^#\/?/, '').split('/');
    // اسم الصفحة على الحاوية: تخطيط الشاشات العريضة في style.css يتبعه (2026-12-26)
    view.dataset.pg = p[0] || 'home';
    window.scrollTo(0, 0);
    closeSheet();
    document.body.classList.remove('welcome');
    // الشاشة تبقى مضيئة في «صلِّ معي» وحدها: أي صفحة أخرى تُفتح منها (كالإعدادات) تعيدها لإعداد الجوال
    if (p[0] !== 'pray') keepAwake(false);
    if (p[0] === 'wudu' || p[0] === 'salah') return lesson(p[0], +p[1] || 0);
    if (p[0] === 'rakat') return rakat();
    if (p[0] === 'pray') return p[1] ? pray(p[1], +p[2] || 0) : prayPick();
    if (WEB && WEB.page(p[0])) return;
    if (p[0] === 'settings') return settings();
    if (p[0] === 'arkan') return arkan(p[1]);
    if (p[0] === 'fadl') return fadl();
    if (p[0] === 'ahkam') return ahkam(p[1]);
    return home();
  }

  // الرجوع يعود دائمًا للصفحة التي فُتحت منها الصفحة الحالية، ولا يخرج من التطبيق إلا من الرئيسية (2026-12-24).
  // التالي/السابق بين خطوات القسم الواحد يستبدل الموضع فلا يملأ سجل الرجوع، وغيره يضيف موضعًا بعمقه وصفحته السابقة
  const here = () => location.hash || '#/';
  const isStep = (h) => /^#\/((wudu|salah|ahkam)\/.|pray\/[^/]+\/.)/.test(h);
  function go(to) {
    const st = history.state || {}, cur = here();
    if (to === cur) return;
    if (to === '#/' && st.d) return history.go(-st.d);
    if (to === st.from) return history.back();
    const same = cur.split('/')[1] === to.split('/')[1];
    if (to === '#/' || (same && isStep(cur))) { location.replace(to); history.replaceState(st, ''); } else { location.hash = to; history.replaceState({ d: (st.d || 0) + 1, from: cur }, ''); }
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]'); if (!b || b.disabled) return;
    go(b.dataset.go);
  });
  // السحب يمينًا أو يسارًا بين خطوات الدرس: الصفحة تتبع الإصبع بحركة هادئة ثم تدخل التالية من الجهة المقابلة (2026-12-24).
  // في العربية السحب لليمين للتالي (كتقليب الكتاب)، وفي اللغات اليسارية بالعكس. السحب الرأسي للتمرير لا يتأثر.
  let sw = null, slideIn = '';
  view.addEventListener('touchstart', (e) => {
    sw = null;
    if (e.touches.length !== 1 || !view.querySelector('.nav') || e.target.closest('.scroll, audio, input, select')) return;
    sw = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
  }, { passive: true });
  view.addEventListener('touchend', (e) => {
    if (!sw) return;
    const dx = e.changedTouches[0].clientX - sw.x, dy = e.changedTouches[0].clientY - sw.y; sw = null;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8) return;
    const rtl = document.documentElement.dir === 'rtl', next = (dx > 0) === rtl;
    const btns = view.querySelectorAll('.nav .btn'), b = next ? btns[btns.length - 1] : btns[0];
    if (!b || b.disabled || btns.length < 2) return;
    const dir = dx > 0 ? 'r' : 'l';
    view.classList.add('slide-out-' + dir);
    setTimeout(() => { view.classList.remove('slide-out-' + dir); slideIn = dir; b.click(); }, 240);
  }, { passive: true });
  $('#back').onclick = () => history.back();
  $('#settings-btn').onclick = () => { go('#/settings'); };
  window.addEventListener('hashchange', route);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && (location.hash.startsWith('#/settings') || location.hash.length <= 2) && !document.getElementById('sheet')) { const y = window.scrollY; render(); window.scrollTo(0, y); } });

  (async function init() {
    applyTheme();
    const idx = await getJSON('content/index.json');
    LANGS = idx.langs;
    window.__langNames = idx.names || {};
    D = await getJSON('content/dhikr.json');
    if (WEB) WEB.init({ view, setBar, go, ui });
    // بلا إنترنت في الويب قد لا تكون لغة الجهاز محفوظة، فآخر لغة فُتحت
    try { await loadLang(pickLang()); } catch (e) { await loadLang(store.get('last', 'ar')); }
    route();
  })();
})();
