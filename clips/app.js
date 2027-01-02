/* «مكتبة المقاطع» (2026-12-28): المقاطع تبقى في قناة تليجرام. الصغير يعمل في الصفحة، والكبير يُفتح في القناة.
   لا يُحمَّل شيء من تليجرام قبل اختيار مقطع. */
(() => {
  const $ = s => document.querySelector(s), CH = 'https://t.me/trtelalquran/', PAGE = 24;
  let all = [], list = [], names = [], keys = [], shown = 0, cur = null, tx = null, picking = false, busy = false, ready = null, L = null, num = null, only = null;
  const NAMES = { ar: 'العربية', en: 'English', am: 'አማርኛ', az: 'Azərbaycanca', bg: 'Български', bn: 'বাংলা', bs: 'Bosanski', de: 'Deutsch', el: 'Ελληνικά', es: 'Español', fa: 'فارسی', fr: 'Français', ha: 'Hausa', he: 'עברית', hi: 'हिन्दी', hr: 'Hrvatski', id: 'Bahasa Indonesia', it: 'Italiano', ja: '日本語', kk: 'Қазақша', ko: '한국어', mk: 'Македонски', ml: 'മലയാളം', ms: 'Bahasa Melayu', nl: 'Nederlands', ps: 'پښتو', pt: 'Português', ro: 'Română', ru: 'Русский', so: 'Soomaali', sq: 'Shqip', sr: 'Српски', sv: 'Svenska', sw: 'Kiswahili', ta: 'தமிழ்', te: 'తెలుగు', th: 'ไทย', tl: 'Filipino', tr: 'Türkçe', uk: 'Українська', ur: 'اردو', uz: 'Oʻzbekcha', vi: 'Tiếng Việt', zh: '中文' };
  const RTL = ['ar', 'fa', 'he', 'ps', 'ur'], T = (k, o = {}) => L.t[k].replace(/\{(\w)\}/g, (m, x) => typeof o[x] === 'number' ? num.format(o[x]) : o[x] ?? m);
  const picked = new Set(), UA = navigator.userAgent;
  // داخل تطبيق ترتيل (وبعض التطبيقات) لا يحفظ العارض ملفًا، فيُفتح التنزيل في المتصفح
  const APP = /TrtelApp/.test(UA) || !!window.TrtelNative, INNER = !APP && /; wv\)|FBA[NV]|Instagram/.test(UA);
  const IOS = /iP(hone|ad|od)/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  // عدّاد مجهول (2026-12-31): الحدث ورقم المقطع فقط، مرة لكل مقطع ما دامت الصفحة مفتوحة. لا في التطبيق ولا خارج trtel.vip ونسخته على Netlify (worker/count)
  const sent = new Set(), COUNT = !APP && !navigator.webdriver && !/bot|crawl|spider|preview|headless/i.test(UA) && /^((www\.)?trtel\.vip|trtelalquran\.netlify\.app)$/.test(location.hostname) && !!navigator.sendBeacon;
  const hit = (e, i = 0) => { const k = `clips:${e}:${i}`; if (COUNT && !sent.has(k)) { sent.add(k); navigator.sendBeacon('https://trtel-count.trtelalquran.workers.dev/', k); } };
  // داخل تطبيق ترتيل صفحة من الموقع (2027-01-02): بلا ترويستها، وبلغته وثيمه، وتشغيل المقطع يوقف التلاوة
  let IN = null; try { if (parent !== window && parent.TrNav) IN = parent; } catch (e) { /* صفحة أجنبية */ }
  const outside = p => { (IN || window).location.href = `intent://www.trtel.vip${p}#Intent;scheme=https;action=android.intent.action.VIEW;end`; };
  const THEMES = { paper: '#f5efe2', blue: '#e4edf6', dark: '#0f1a26', black: '#000000' };
  let th; try { th = localStorage.getItem('theme'); } catch (e) { /* التخزين مغلق */ }
  th = th === 'gold' ? 'dark' : THEMES[th] ? th : 'paper';
  const paintTh = t => { document.documentElement.dataset.theme = t; $('meta[name=theme-color]').content = THEMES[t]; };
  paintTh(th); document.documentElement.classList.toggle('in', !!IN); window.ClTh = t => { if (THEMES[t]) paintTh(t); };

  const ref = x => `${L.s[x.s - 1]} ${num.format(x.a)}${x.b > x.a ? '-' + num.format(x.b) : ''}`;
  const time = d => `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`;
  // توحيد النص للبحث بكل اللغات: بلا تشكيل ولا علامات لاتينية، والأرقام المحلية أرقام عادية
  const digit = d => { let c = d.codePointAt(0), n = 0; while (n < 9 && /\p{Nd}/u.test(String.fromCodePoint(c - n - 1))) n++; return n; };
  const norm = t => t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u06d6-\u06ed\u0640'’ʻʼ]/g, '').replace(/ی/g, 'ي').replace(/ک/g, 'ك').replace(/\u0670/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/\p{Nd}/gu, digit).replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()
    .replace(/سموات/g, 'سماوات').replace(/صلوه/g, 'صلاه').replace(/زكوه/g, 'زكاه').replace(/(^| )ياي?(?=ايه|ايت)/g, '$1يا ').replace(/(^| )يايه/g, '$1يا ايه').replace(/(^| )يا(?=ادم|اهل|اولي|بني |قوم )/g, '$1يا ');   // ما يُكتب بالرسم العثماني أو موصولًا
  const say = (t, keep) => {
    const el = $('#say'), box = $('#p').open ? $('#p') : document.body;   // النافذة تعلو الصفحة، فتظهر الرسالة داخلها
    if (el.parentNode !== box) box.append(el);
    if (!el.firstChild) el.append(document.createElement('p'));
    el.firstChild.textContent = t; clearTimeout(say.t); if (!keep) say.t = setTimeout(() => el.textContent = '', 4000);
  };

  function filter(whole) {
    const q = norm($('#q').value), num = q.match(/\d+/g), word = (whole === true ? q.replace(/\d+/g, ' ') : q.replace(/\d+/g, ' ').replace(/(^| )(سوره|ايه|الايه|surah?|sure|sura|sourate|ayah?|verse)(?= |$)/g, ' ')).replace(/ +/g, ' ').trim();
    const s = +$('#s').value, [lo, hi] = ($('#d').value || '0-999').split('-').map(Number);
    // اسم سورة صحيح يحصر النتائج فيها، فلا تختلط «النساء» بكل آية فيها الكلمة
    const sura = word ? keys.findIndex(k => k.includes(word)) + 1 : 0;
    list = all.filter(x => (!only || only.includes(x.i)) && (q || !$('#q').value.trim()) && (!s || x.s === s) && x.d >= lo && x.d <= hi && (!num || num.some(n => +n >= x.a && +n <= x.b)) &&
      (!word || (sura && all.some(y => y.s === sura) ? x.s === sura : x.k.includes(word))));
    if (!list.length && whole !== true && word) return filter(true);   // «آية» و«سورة» قد تكونان من نص الآية نفسها
    if ($('#o').value) list.sort((x, y) => x.s - y.s || x.a - y.a || y.i - x.i);
    shown = 0; $('#g').textContent = ''; more();
    $('#n').textContent = list.length ? T('count', { n: list.length }) : T('none');
    $('#un').hidden = !only;
  }
  function more() {
    for (const x of list.slice(shown, shown + PAGE)) {
      const li = document.createElement('li');
      li.innerHTML = `<button><span class="th"><img loading="lazy" alt="" width="360" height="640" src="/clips/t/${x.i}.webp"><i>${time(x.d)}</i></span><b></b></button>`;
      li.querySelector('b').textContent = ref(x);
      li.firstChild.dataset.i = x.i; if (picking) li.firstChild.setAttribute('aria-pressed', picked.has(x.i));
      li.firstChild.onclick = () => { if (picking) return toggle(x.i); open(x); history.pushState({ c: 1 }, '', addr(x.i)); };
      $('#g').append(li);
    }
    shown = Math.min(shown + PAGE, list.length); $('#more').hidden = shown >= list.length;
    if (auto) { auto.unobserve($('#more')); auto.observe($('#more')); }   // يُعاد القياس، فقد يبقى آخر القائمة ظاهرًا
  }
  const auto = window.IntersectionObserver && new IntersectionObserver(e => { if (e.at(-1).isIntersecting) more(); }, { rootMargin: '800px' });

  // تحديد أكثر من مقطع
  function pick(on) {
    picking = on; if (!on) picked.clear(); ready = null;
    document.body.classList.toggle('sel', on); $('#sel').hidden = !on; $('#pick').setAttribute('aria-pressed', on); $('#pick').hidden = on;
    for (const b of document.querySelectorAll('#g button')) on ? b.setAttribute('aria-pressed', picked.has(+b.dataset.i)) : b.removeAttribute('aria-pressed');
    count();
  }
  function toggle(i) { picked.delete(i) || picked.add(i); ready = null; $(`#g [data-i="${i}"]`)?.setAttribute('aria-pressed', picked.has(i)); count(); }
  function count() { const n = picked.size; $('#sn').textContent = T('sel', { n }); $('#sd').textContent = T(ready ? 'save' : 'dl'); $('#sd').disabled = $('#ss').disabled = !n || busy; }
  // الضغطة المطولة باللمس تدخل وضع التحديد؛ والتمرير يلغيها، والضغطة العادية كما هي
  let hold = 0, held = false, at = [0, 0];
  const drop = () => { clearTimeout(hold); hold = 0; };
  $('#g').addEventListener('pointerdown', e => {
    drop(); held = false; const b = e.target.closest('[data-i]'); if (!b || e.pointerType === 'mouse' || !e.isPrimary || picking) return;
    at = [e.clientX, e.clientY]; hold = setTimeout(() => { hold = 0; held = true; pick(true); toggle(+b.dataset.i); navigator.vibrate?.(15); }, 500);
  });
  $('#g').addEventListener('pointermove', e => { if (hold && Math.hypot(e.clientX - at[0], e.clientY - at[1]) > 10) drop(); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, drop);
  addEventListener('scroll', drop, { passive: true });
  $('#g').addEventListener('contextmenu', e => { if (hold || held) e.preventDefault(); });
  $('#g').addEventListener('click', e => { if (held) { held = false; e.preventDefault(); e.stopPropagation(); } }, true);   // رفع الإصبع بعد المطولة ليس ضغطة
  const chosen = () => all.filter(x => picked.has(x.i));

  // التنزيل: يُجلب الملف مع نسبة ظاهرة ثم يُحفظ باسمه
  const direct = x => x.w;
  async function grab(x, step) {
    const r = await fetch(`/clips/v/${x.i}.mp4?dl=1`); if (!r.ok) throw 0;
    const size = +r.headers.get('content-length'), rd = r.body.getReader(), parts = []; let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; step(size ? Math.floor(n / size * 100) : 0); }
    if (!n || (size && n !== size)) throw 0;
    return new File(parts, `trtel-${x.s}-${x.a}${x.b > x.a ? '-' + x.b : ''}-${x.i}.mp4`, { type: 'video/mp4' });
  }
  function keep(f) { const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
  const send = files => navigator.share({ files }).then(() => { ready = null; say(T('done')); }, e => { if (e.name === 'NotAllowedError') { ready = files; say(T('tapsave', { s: T('save') })); } else ready = null; });
  // نسخ التطبيق التي تحفظ الفيديو بنفسها (TrtelApp.saveFile)، وما قبلها يفتح التنزيل في المتصفح
  const native = () => [window, IN].map(w => w?.TrtelApp).find(a => a?.saveFile);
  async function save(xs) {
    if (busy) return;
    const key = xs.map(x => x.i).join();
    if (ready?.key === key) { await send(ready); return label(); }
    const get = xs.filter(direct), left = xs.length - get.length;
    if (!get.length) return say(T('tg'));
    if (APP && !native()) { say(T('br')); return outside(get.length > 1 ? `/clips/?lang=${L.l}&get=` + get.map(x => x.i).join() : `/clips/v/${get[0].i}.mp4?dl=1`); }
    if (INNER) { if (get.length > 1) return say(T('br')); say(T('br')); hit('dl', get[0].i); location.href = `/clips/v/${get[0].i}.mp4?dl=1`; return; }
    busy = true; label(); const files = []; let bad = 0;
    for (const [k, x] of get.entries()) {
      const tell = p => say(T('prog', { k: k + 1, n: get.length, p }), true);
      tell(0);
      try { const f = await grab(x, tell); if (APP) await native().saveFile(f, { name: f.name, type: f.type }); else if (IOS && navigator.canShare?.({ files: [f] })) files.push(f); else keep(f); hit('dl', x.i); } catch (e) { bad++; }
    }
    busy = false;
    const note = [bad && T('fail'), left && `${T('tgd')}: ${num.format(left)}`].filter(Boolean).join(' · ');
    if (files.length) { files.key = key; await send(files); if (note) say(note); } else say(note || T('done'));
    label();
  }
  function label() { count(); if (cur && direct(cur)) { $('#dl').textContent = T(ready?.key === String(cur.i) ? 'save' : 'dl'); $('#dl').toggleAttribute('aria-disabled', busy); } }

  function inTelegram() { const v = $('#v'); v.removeAttribute('src'); v.controls = false; v.load(); $('#why').textContent = T('tg'); $('#tg a').href = CH + cur.i; $('#tg').hidden = false; link(false); }
  function link(ok) {
    const a = $('#dl'); a.textContent = T(ok ? 'dl' : 'tgd'); a.href = ok ? `/clips/v/${cur.i}.mp4?dl=1` : CH + cur.i;
    a.dataset.ok = ok ? 1 : ''; if (ok) a.removeAttribute('target'); else { a.target = '_blank'; a.rel = 'noopener'; }
  }
  function open(x) {
    cur = x; const v = $('#v');
    $('#pt').textContent = ref(x); $('#pr').textContent = [x.r, time(x.d)].filter(Boolean).join(' · ');
    verses();
    v.poster = `/clips/t/${x.i}.webp`; $('#tg').hidden = true;
    const i = list.indexOf(x); $('[data-a=prev]').disabled = i < 1; $('[data-a=next]').disabled = i < 0 || i >= list.length - 1;
    if (!$('#p').open) $('#p').showModal();
    $('.info').scrollTop = $('#p').scrollTop = 0;
    if (direct(x)) { link(true); v.controls = true; IN?.TrClip?.(); v.src = `/clips/v/${x.i}.mp4`; v.play().catch(() => { /* ينتظر ضغطة */ }); }
    else inTelegram();
  }
  function verses() {
    let s = ''; for (let n = cur.a; tx && n <= cur.b; n++) s += `${tx[cur.s + ':' + n]} (${num.format(n)}) `;
    $('#tx').textContent = s;
  }
  function stop() { cur = null; document.body.append($('#say')); const v = $('#v'); v.pause(); v.removeAttribute('src'); v.load(); if ($('#p').open) $('#p').close(); }
  function close() { if (history.state?.c) history.back(); else { history.replaceState(null, '', addr(only?.join('-') || '')); stop(); } }
  // العنوان نفسه رابط المشاركة، فتظهر صورة المقطع ولو نُسخ من شريط المتصفح. والروابط القديمة بـ# تبقى تعمل
  const addr = p => '/clips/' + p + (L.l === 'ar' ? '' : '?lang=' + L.l);
  function route() {
    const old = +location.hash.slice(1), x = all.find(y => y.i === (old || +(location.pathname.match(/^\/clips\/(\d+)\/?$/) || [])[1]));
    if (x && old) history.replaceState(history.state, '', addr(x.i));
    if (x) open(x); else stop();
  }
  function step(n) { const x = list[list.indexOf(cur) + n]; if (x) { open(x); history.replaceState(history.state, '', addr(x.i)); } }
  const url = xs => (/\.netlify\.app$/.test(location.hostname) ? location.origin : 'https://trtel.vip') + addr(xs.map(x => x.i).join('-'));   // رابط مستقل تظهر معه صورة المقطع في واتساب وغيره (worker/clips.mjs)
  async function share(xs) {
    hit('share', xs.length === 1 ? xs[0].i : 0);
    const one = xs.length === 1, title = one ? ref(xs[0]) : T('title'), link = url(xs);   // لأكثر من مقطع رابط واحد يفتحها وحدها، ومعاينته شعار ترتيل
    const text = one ? link : xs.map(ref).join('\n') + '\n\n' + link;
    const sh = navigator.share ? navigator : IN?.navigator.share && IN.navigator;   // أجهزة قديمة: جسر التطبيق في الصفحة الأم وحدها
    if (sh) return sh.share(one ? { title, url: link } : { title, text }).catch(() => { /* أُلغيت */ });
    try { await navigator.clipboard.writeText(text); say(T('copied')); } catch (e) { prompt(T('share'), text); }
  }

  $('#v').addEventListener('play', () => IN?.TrClip?.());
  $('#v').addEventListener('playing', () => { if (cur) hit('play', cur.i); });
  $('#tg a').addEventListener('click', () => { if (cur) hit('tg', cur.i); });
  $('#v').addEventListener('error', () => { if (cur && direct(cur) && $('#v').getAttribute('src')) inTelegram(); });
  $('#p').addEventListener('cancel', e => { e.preventDefault(); close(); });
  $('#p').addEventListener('click', e => {
    if (e.target === $('#p')) return close();
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a) ({ close, share: () => share([cur]), prev: () => step(-1), next: () => step(1) })[a]();
  });
  $('#dl').onclick = e => { if (e.currentTarget.dataset.ok) { e.preventDefault(); save([cur]); } else if (cur) hit('tg', cur.i); };
  $('#un').onclick = () => { only = null; history.replaceState(null, '', addr('')); filter(); };
  $('#pick').onclick = () => pick(true); $('#sc').onclick = () => { if (!busy) pick(false); }; $('#sd').onclick = () => save(chosen()); $('#ss').onclick = () => share(chosen());
  addEventListener('popstate', route);
  $('#more').onclick = more; $('#q').oninput = $('#s').onchange = $('#d').onchange = $('#o').onchange = filter;

  // نص الآيات يصل بعد ظهور المقاطع، ثم يشمله البحث
  function texts(t) {
    tx = t; const n = {}; for (const k in t) n[k] = norm(t[k]);
    for (const x of all) for (let a = x.a; a <= x.b; a++) x.k += ' ' + n[x.s + ':' + a];
    if ($('#q').value.trim()) filter(); if (cur) verses();
  }
  const get = u => fetch(u).then(r => { if (!r.ok) throw 0; return r.json(); });
  const query = new URLSearchParams(location.search), raw = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  function lang() {
    const code = l => { l = String(l || '').toLowerCase().split('-')[0]; return { in: 'id', iw: 'he', fil: 'tl' }[l] || l; }, own = query.get('lang') || raw('clips.lang') || raw('lang');
    if (own) return NAMES[code(own)] ? code(own) : 'en';
    if (/bot|crawl|spider|slurp|google|bing|yandex|baidu|lighthouse|preview/i.test(UA)) return 'ar';
    return (navigator.languages || [navigator.language]).map(code).find(x => NAMES[x]) || 'en';
  }
  function paint() {
    const h = document.documentElement; h.lang = L.l; h.dir = RTL.includes(L.l) ? 'rtl' : 'ltr';
    num = new Intl.NumberFormat([L.l === 'ar' ? 'ar-u-nu-latn' : L.l === 'tl' ? 'fil' : L.l, 'en'], { useGrouping: false });
    for (const e of document.querySelectorAll('[data-t]')) e.textContent = T(e.dataset.t);
    for (const e of document.querySelectorAll('[data-l]')) e.setAttribute('aria-label', T(e.dataset.l));
    $('#q').placeholder = T('ph'); if (L.l !== 'ar') { document.title = T('title') + ' · Trtel'; $('meta[name=description]').content = T('tag'); }   // العربية عنوانها ووصفها للبحث في الصفحة نفسها
    $('header a').href = L.l === 'ar' ? '/' : `/${L.l}/`;
    if (!$('#lg').length) for (const l in NAMES) { const o = new Option(NAMES[l], l); o.lang = l; $('#lg').add(o); }
    $('#lg').value = L.l;
  }
  $('#lg').onchange = e => { try { localStorage.setItem('clips.lang', e.target.value); } catch (x) { /* التخزين مغلق */ } query.set('lang', e.target.value); location.replace('/clips/?lang=' + e.target.value); };
  const LG = lang(), at0 = (location.pathname.match(/^\/clips\/(\d+(?:-\d+)*)\/?$/) || [])[1]?.split('-').map(Number);
  if (at0?.length > 1) only = at0;   // رابط مشاركة لأكثر من مقطع
  Promise.all([get('/clips/list.json'), get('/mushaf/meta.json'), get(`/clips/i18n/${LG}.json`)]).then(([d, m, l]) => {
    L = l; paint();
    names = m.surahs.map(s => s[0]); all = d;
    // أسماء السورة التي تكفي وحدها في البحث: العربي وبلغة الصفحة والإنجليزي، بأل التعريف وبدونها
    keys = m.surahs.map((s, i) => [s[0], s[1], L.s[i]].map(norm).flatMap(n => [n, n.replace(/^ال/, ''), n.replace(/^(al|an|ar|as|at|az|ash|ad|adh|el|en|er|es) /, '')]));
    for (const x of all) x.k = norm([names[x.s - 1], m.surahs[x.s - 1][1], L.s[x.s - 1], x.r || ''].join(' '));
    for (const n of [...new Set(all.map(x => x.s))].sort((a, b) => a - b)) $('#s').add(new Option(`${num.format(n)}. ${L.s[n - 1]}`, n));
    const want = query.get('get')?.split(',').map(Number);   // قادم من التطبيق لتنزيل ما حُدد فيه
    if (want) { history.replaceState(null, '', addr('')); for (const x of all) if (want.includes(x.i)) picked.add(x.i); }
    if (+query.get('s')) $('#s').value = query.get('s');
    filter(); if (picked.size) pick(true); route(); hit(at0 ? 'link' : 'open', at0?.length === 1 ? at0[0] : 0);
    get('/clips/verses.json').then(texts).catch(() => { /* البحث باسم السورة ورقم الآية يبقى يعمل */ });
  }).catch(() => { $('#n').textContent = L ? T('load') : LG === 'ar' ? 'تعذر التحميل، فأعد فتح الصفحة' : 'Could not load. Please reopen the page'; });
})();
