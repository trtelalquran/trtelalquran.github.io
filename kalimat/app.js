/* «كلمات القرآن» (2027-01-02): خمس كلمات كل يوم في آياتها، ومراجعة متباعدة.
   الجلسة: قراءة والمعنى ظاهر، ثم اختبار والمعنى مخفي حتى يقول «عرفتها» (المالك 2027-01-02).
   بالعربية معنى الكلمة حرفيًا من «السراج في بيان غريب القرآن» عبر QuranEnc.com (quran-tr/arabic_seraj). وبغيرها لا مصدر معتمدًا لمعاني الكلمات،
   فتُميَّز الكلمة في آيتها ويُعرض معنى الآية كاملة حرفيًا من ترجمة اللغة المعتمدة (Kit.L.m)، ويُقال ذلك للقارئ. لا تُترجم معاني الكلمات آليًا.
   الآية بالرسم الإملائي من Tanzil (mushaf/i)، والتلاوة من app/audio-sources.json.
   كل شيء في المتصفح: words (المحفوظ: k مفتاح الكلمة س:آ:ترتيبها، lv الدرجة، due يوم المراجعة)، وpos موضع الكلمة الجديدة القادمة، وday ما أُنجز اليوم. */
(function () {
  'use strict';
  const { $, esc, json, icon, get, set, n, T } = Kit, AR = () => Kit.lang === 'ar', GAPS = [1, 3, 7, 14, 30, 60], NEW = 5, CAP = 20, app = $('#app');
  const AMMA = [1, ...Array.from({ length: 37 }, (_, i) => 114 - i), ...Array.from({ length: 76 }, (_, i) => i + 2)], MUSHAF = Array.from({ length: 114 }, (_, i) => i + 1);
  // ترتيب القرّاء كما في «بطاقات ترتيل»: [المجلد، رقمه في Kit.L.r] (المالك 2027-01-02)
  const RECS = [['Saood_ash-Shuraym_128kbps', 5], ['Muhammad_Ayyoub_128kbps', 6], ['Abdurrahmaan_As-Sudais_192kbps', 4], ['Husary_128kbps', 0], ['Husary_Muallim_128kbps', 1], ['Minshawy_Murattal_128kbps', 2], ['Alafasy_128kbps', 3]];
  const rec = () => { const r = get('rec', ''); return RECS.some(x => x[0] === r) ? r : RECS[0][0]; };
  const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
  let M, srcs = null, Q = null, au = null, cur = null, tf = false; const memo = {};
  const grab = f => json('/quran-tr/' + f).catch(() => json('https://raw.githubusercontent.com/trtelalquran/quran-tr/main/' + f));
  /* كلمات سورة: [{k, s, a, w, m, v نص الآية}] */
  const words = s => memo[s] = memo[s] || Promise.all([grab(`arabic_seraj/${s}.json`), json(`/mushaf/i/${s}.json`)]).then(([x, v]) => x.flatMap((t, i) => String(Array.isArray(t) ? t[0] : t || '').split(/[\r\n]+/).map(l => l.trim()).filter(l => l.includes(':')).map((l, j) => { const p = l.indexOf(':'); return { k: `${s}:${i + 1}:${j}`, s, a: i + 1, w: l.slice(0, p).trim(), m: l.slice(p + 1).trim(), v: v.v[i] }; }))).catch(e => { delete memo[s]; throw e; });
  /* معنى آيات السورة بلغة الزائر، بلا أرقام الحواشي. عنصر الملف نص أو [نص، حواشٍ] */
  const mean = s => { const k = Kit.L.m.k, id = k + s; return memo[id] = memo[id] || grab(`${k}/${s}.json`).then(x => x.map((t, i) => { if (Number.isInteger(t)) t = x[t - 1]; if (Array.isArray(t)) t = t[0]; return String(t || '').replace(new RegExp('^\\s*' + (i + 1) + '(?!\\d)\\.?\\s*'), '').replace(/\s*(?:\[\d+\]|\(\d+\))|\*/g, '').trim(); })).catch(e => { delete memo[id]; throw e; }); };
  /* اسم الترجمة وإصدارها من فهرس المستودع، ومعها ما أكمل نقصها إن وُجد */
  const credit = async () => { const x = await index().catch(() => ({})), m = x[Kit.L.m.k]; return m ? [m, m.fill && x[m.fill.from]].filter(Boolean).map(g => `${g.title} (${g.version})`).join(' · ') : Kit.L.m.n; };
  const MD = () => `dir="${Kit.L.m.d}" lang="${Kit.L.m.l}"`;
  const byKey = async k => (await words(+k.split(':')[0])).find(x => x.k === k);
  const sname = s => AR() ? M.surahs[s - 1][0] : Kit.L.s[s - 1], title = s => AR() ? 'سورة ' + sname(s) : sname(s);
  // تمييز الكلمة في آيتها: مطابقة بلا تشكيل ولا اختلاف رسم الهمزة، وما لم يُطابق يُعرض بلا تمييز
  const MARK = /[\u064b-\u065f\u0670\u0640\u06d6-\u06ed]/, flat = c => MARK.test(c) ? '' : ({ 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ئ': '', 'ؤ': '', 'ء': '' }[c] ?? c);
  function ayah(x) {
    let f = '', at = []; [...x.v].forEach((c, i) => { const z = flat(c); if (z) { f += z; at.push(i); } }); const q = [...x.w].map(flat).join('').trim(), i = q ? f.indexOf(q) : -1; if (i < 0) return esc(x.v);
    const c = [...x.v], a = at[i], b = i + q.length < at.length ? at[i + q.length] : c.length; return esc(c.slice(0, a).join('')) + `<mark>${esc(c.slice(a, b).join('').trimEnd())}</mark>` + (/\s$/.test(c.slice(a, b).join('')) ? ' ' : '') + esc(c.slice(b).join(''));
  }
  const kept = () => get('words', []), due = () => kept().filter(x => x.due <= today()).sort((a, b) => a.due - b.due), day = () => { const d = get('day', null); return d && d.d === today() ? d : { d: today(), n: 0, r: 0 }; };
  const count = (x, one, two, few, many) => x === 1 ? one : x === 2 ? two : x % 100 >= 3 && x % 100 <= 10 ? `${n(x)} ${few}` : `${n(x)} ${many}`, W = x => AR() ? count(x, 'كلمة واحدة', 'كلمتان', 'كلمات', 'كلمة') : n(x);

  /* الكلمات الجديدة القادمة من موضع السير، مع تجاوز المحفوظ */
  async function fresh(c) {
    const o = get('way', 'amma') === 'amma' ? AMMA : MUSHAF, have = new Set(kept().map(x => x.k)), out = []; let p = get('pos', o[0]), i = Math.max(0, o.indexOf(p));
    for (let t = 0; t < o.length && out.length < c; t++, i = (i + 1) % o.length) for (const w of await words(o[i])) if (!have.has(w.k) && out.push(w) === c) break;
    return out;
  }
  const recSel = () => `<label class="f"><span class="lb">${esc(T('reciter'))}</span><select id="rec">${RECS.map(([f, i]) => `<option value="${f}"${f === rec() ? ' selected' : ''}>${esc(Kit.L.r[i])}</option>`).join('')}</select></label>`;
  /* قائمة كلمات بمعانيها، وكل سطر يفتح بطاقته. بغير العربية سطر لكل آية بمعناها */
  async function rows(l, have, ref) {
    if (AR()) return l.map(x => `<a href="#w=${x.k}"><b lang="ar">${esc(x.w)}${have.has(x.k) ? icon('check') : ''}<small>${ref ? esc(sname(x.s)) + ' ' : ''}${n(x.a)}</small></b><span>${esc(x.m)}</span></a>`).join('');
    const g = []; l.forEach(x => { const y = g[g.length - 1]; if (y && y[0].s === x.s && y[0].a === x.a) y.push(x); else g.push([x]); });
    return (await Promise.all(g.map(async y => `<a href="#w=${y[0].k}"><b lang="ar" dir="rtl">${y.map(x => esc(x.w) + (have.has(x.k) ? icon('check') : '')).join(' · ')}</b><span class="tr" ${MD()}>${esc((await mean(y[0].s))[y[0].a - 1])}</span><small>${esc(sname(y[0].s))} <bdi>${n(y[0].s)}:${n(y[0].a)}</bdi></small></a>`))).join('');
  }
  async function home() {
    const d = due(), g = day(), k = kept(), left = Math.max(0, NEW - g.n), strong = k.filter(x => x.lv >= 3).length, by = AR() ? '' : await credit();
    const l = left ? await fresh(left) : [], list = l.length ? await rows(l, new Set(), true) : '';
    app.innerHTML = Kit.head(esc(T('app'))) + `<main class="one"><ol class="how">${['s1', 's2', 's3'].map((x, i) => `<li><b>${n(i + 1)}</b><span>${esc(T(x))}</span></li>`).join('')}</ol>
      <section class="card hero"><h2>${esc(T(left ? 'today' : 'done'))}</h2>${d.length ? `<p class="mut">${esc(T('rev', { n: W(Math.min(CAP, d.length)) }))}</p>` : left ? '' : `<p class="mut">${esc(T('tomorrow'))}</p>`}
      ${list ? `<div class="wl">${list}</div>` : ''}<button class="btn main" data-act="${left || d.length ? 'go' : 'more'}">${esc(T(left || d.length ? 'start' : 'more'))}</button></section>
      ${k.length ? `<section class="card st"><div><b>${n(k.length)}</b><small>${esc(T('learned'))}</small></div><div><b>${n(strong)}</b><small>${esc(T('firm'))}</small></div><div><b>${n(d.length)}</b><small>${esc(T('review'))}</small></div></section>` : ''}
      <section class="card">${recSel()}<span class="lb">${esc(T('order'))}</span><div class="chips">${[['amma', T('short')], ['mushaf', T('first')]].map(([v, t]) => `<button data-way="${v}" aria-pressed="${get('way', 'amma') === v}">${esc(t)}</button>`).join('')}</div></section>
      <h2>${esc(T('surah'))}</h2><input type="search" id="q" placeholder="${esc(T('find'))}" aria-label="${esc(T('find'))}" autocomplete="off"><div class="ss">${M.surahs.map((s, i) => `<a href="#s=${i + 1}" data-n="${esc(plain(s[0] + ' ' + sname(i + 1)))} ${i + 1}"><small>${n(i + 1)}</small><span>${esc(sname(i + 1))}</span></a>`).join('')}</div></main>`
      + Kit.foot(AR() ? '<p class="mut src">المعاني من كتاب «السراج في بيان غريب القرآن» عبر <a href="https://quranenc.com/ar/browse/arabic_seraj" target="_blank" rel="noopener">QuranEnc.com</a>، ونص الآيات من <a href="https://tanzil.net" target="_blank" rel="noopener">Tanzil.net</a>، والتفسير من «المختصر في تفسير القرآن الكريم» لمركز تفسير، والتلاوة من EveryAyah.com.</p>'
      : `<p class="mut src">${esc(T('note'))}</p><p class="mut src"><bdi>${esc(by)}</bdi>, <a href="https://quranenc.com/en/browse/${Kit.L.m.k}" target="_blank" rel="noopener">QuranEnc.com</a> · <a href="https://tanzil.net" target="_blank" rel="noopener">Tanzil.net</a> · EveryAyah.com</p>`);
  }
  const plain = s => s.replace(/[\u064b-\u065f]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
  async function surahView(s) {
    const l = await words(s), have = new Set(kept().map(x => x.k)), left = l.filter(x => !have.has(x.k)).length, list = await rows(l, have);
    app.innerHTML = Kit.head(esc(title(s)), '#') + `<main class="one"><section class="card hero"><p class="mut">${AR() ? W(l.length) + (l.length - left ? '، تعلّمت منها ' + W(l.length - left) : '') : `${esc(T('learned'))}: ${n(l.length - left)} / ${n(l.length)}`}</p>${left ? `<button class="btn main" data-act="learn" data-s="${s}">${esc(T(left < NEW ? 'start' : 'learn5'))}</button>` : ''}</section>
      ${AR() ? '' : `<p class="mut">${esc(T('note'))}</p>`}<div class="wl">${list}</div></main>` + Kit.foot();
  }

  // ───── الجلسة: الجديد والمعنى ظاهر، ثم اختبار المراجعة والجديد والمعنى مخفي، وما لم يعرفه يعود في آخرها ─────
  async function begin(list, rev) { rev = rev.map(x => ({ ...x, rev: true })); if (!list.length && !rev.length) return render(); Q = list.length ? { mode: 'learn', l: list, i: 0, rev } : { mode: 'test', l: rev, i: 0, open: false }; return card(); }
  const test = () => { Q = { mode: 'test', l: [...Q.rev, ...Q.l], i: 0, open: false }; return card(); };
  function gate() { hush(); cur = null; app.innerHTML = Kit.head(esc(T('test')), '#') + `<main class="one"><section class="card hero c"><h2>${esc(T('test'))}</h2><p>${esc(T('s2'))}</p><button class="btn main" data-act="test">${esc(T('start'))}</button><button class="btn" data-act="prev">${esc(T('prev'))}</button></section></main>`; scrollTo(0, 0); }
  async function one(k) { const l = await words(+k.split(':')[0]), i = l.findIndex(x => x.k === k); if (i < 0) return home(); Q = { mode: 'view', l, i }; return card(); }
  async function go(extra, s) {
    if (s) { const have = new Set(kept().map(x => x.k)); return begin((await words(s)).filter(x => !have.has(x.k)).slice(0, NEW), []); }
    const d = extra ? [] : due().slice(0, CAP), r = (await Promise.all(d.map(x => byKey(x.k)))).filter(Boolean); return begin(await fresh(extra ? NEW : Math.max(0, NEW - day().n)), r);
  }
  async function card() {
    const q = Q, x = Q.l[Q.i], m = Q.mode; if (!x) return m === 'learn' ? gate() : finish(); hush(); tf = false;
    const open = m !== 'test' || Q.open, tr = AR() || !open ? null : (await mean(x.s))[x.a - 1]; if (Q !== q || q.l[q.i] !== x) return; cur = x;
    const nav = (a, t, off, main) => `<button class="btn${main ? ' main' : ''}" data-act="${a}"${off ? ' disabled' : ''}>${esc(t)}</button>`, last = Q.i === Q.l.length - 1;
    app.innerHTML = Kit.head(esc(m === 'view' ? title(x.s) : T(m === 'learn' ? 'word' : x.rev ? 'review' : 'test')), m === 'view' ? '#s=' + x.s : '#') + `<main class="one"><div class="pg"><progress max="${Q.l.length}" value="${Q.i + (m === 'test' ? 0 : 1)}"></progress><small><bdi>${n(Q.i + 1)} / ${n(Q.l.length)}</bdi></small></div>
      <section class="card fc"><p class="w" lang="ar" dir="rtl">${esc(x.w)}</p>${open && !tr ? `<p class="m">${esc(x.m)}</p>` : ''}${open ? '' : `<button class="btn main" data-act="show">${esc(T('show'))}</button>`}<p class="v" lang="ar" dir="rtl">${ayah(x)}</p>${tr ? `<div class="tr"><small class="mut">${esc(T('mean'))}</small><p ${MD()}>${esc(tr)}</p></div>` : ''}<p class="c ref"><bdi>[${esc(title(x.s))}: ${n(x.a)}]</bdi></p>
      <div class="chips mid"><button data-act="hear">${icon('play')}${esc(T('hear'))}</button>${open ? `<button data-act="tafsir" aria-expanded="false" hidden>${esc(T('tafsir'))}</button><button data-act="share">${icon('share')}${esc(T('share'))}</button>` : ''}</div><div id="tf" hidden></div>${recSel()}</section>
      ${m === 'test' ? Q.open ? `<div class="row2">${nav('no', T('again'))}${nav('yes', T('knew'), false, true)}</div>` : '' : `<div class="row2">${nav('prev', T('prev'), !Q.i)}${nav('next', m === 'learn' && last ? T('test') : T('next'), m === 'view' && last, true)}</div>`}</main>`;
    scrollTo(0, 0); const t = $('[data-act=tafsir]'); if (t) t.hidden = !await tafKey().catch(() => '');
  }
  const move = d => { Q.i = Math.max(0, Math.min(Q.l.length, Q.i + d)); if (Q.mode === 'view') history.replaceState(null, '', '#w=' + Q.l[Q.i].k); return card(); };
  /* التفسير في مكانه: المختصر بالعربية، وترجمته المعتمدة في اللغات التي لها. وما لا مختصر بلغته فمعنى الآية ظاهر أصلًا */
  const index = () => memo.ix = memo.ix || grab('index.json').catch(e => { delete memo.ix; throw e; });
  async function tafKey() { if (AR()) return 'ar'; const x = await index(); return Object.keys(x).find(k => /_mokhtasar$/.test(k) && x[k].language_iso_code === Kit.L.m.l && k !== Kit.L.m.k) || ''; }
  async function tafsir() {
    const b = $('#tf'), x = cur; tf = !tf; $('[data-act=tafsir]').setAttribute('aria-expanded', tf); b.hidden = !tf; if (!tf || b.dataset.k === x.k) return;
    b.innerHTML = '<div class="wait"></div>'; const k = await tafKey();
    try {
      let t = (k === 'ar' ? await json(`/mushaf/t/${x.s}.json`) : await grab(`${k}/${x.s}.json`)), v = t[x.a - 1], src = 'المختصر في تفسير القرآن الكريم، مركز تفسير', at = 'dir="rtl" lang="ar"';
      if (k === 'ar') v = (Array.isArray(v) ? v[2] : v || '').replace(/_/g, '');
      else { const m = (await index())[k]; if (Number.isInteger(v)) v = t[v - 1]; v = String(Array.isArray(v) ? v[0] : v || '').trim(); src = `${m.title} (${m.version}), QuranEnc.com`; at = `dir="${m.direction || 'ltr'}" lang="${m.language_iso_code}"`; }
      if (cur !== x) return; b.dataset.k = x.k; b.innerHTML = `<h3>${esc(T('tafsir'))}</h3><p ${at}>${esc(v)}</p><p class="mut"><bdi>${esc(src)}</bdi> · <a href="/mushaf.html#s=${x.s}&a=${x.a}" target="_blank" rel="noopener">${esc(T('mushaf'))}</a></p>`;
    } catch (e) { if (cur === x) b.innerHTML = `<p>${esc(T('err'))}</p>`; }
  }

  // ───── المشاركة: نص، أو صورة ببطاقات ترتيل نفسها (cards/draw.js يُحمَّل عندها) ─────
  const dlg = $('#dlg'), link = x => `https://trtel.vip/kalimat/${AR() ? '' : '?lang=' + Kit.lang}#w=${x.k}`, ind = v => String(v).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const js = u => memo[u] = memo[u] || new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { delete memo[u]; no(new Error(u)); }; document.head.append(s); });
  const refOf = x => AR() ? `[سورة ${sname(x.s)}: ${x.a}]` : `[${sname(x.s)} \u2066${x.s}:${x.a}\u2069]`;
  let st = null, turn = 0;
  async function share() {
    const x = cur, tr = AR() ? '' : (await mean(x.s))[x.a - 1], src = AR() ? 'السراج في بيان غريب القرآن، QuranEnc.com' : (await credit()) + ', QuranEnc.com';
    st = { x, tr, src, look: get('look', 0), H: get('H', 1080) };
    dlg.innerHTML = `<div class="sh"><div class="sht"><h2>${esc(T('share'))}</h2><button class="ib" data-act="x" aria-label="${esc(T('close'))}">${icon('x')}</button></div><canvas id="cv" width="1080" height="${st.H}" role="img" aria-label="${esc(x.w)}"></canvas>
      <div class="looks" role="group" aria-label="${esc(T('look'))}"></div><div class="chips mid" role="group" aria-label="${esc(T('size'))}">${[[1080, 'square'], [1920, 'tall']].map(([h, k]) => `<button data-h="${h}" aria-pressed="${h === st.H}">${esc(T(k))}</button>`).join('')}</div>
      <div class="row2"><button class="btn" data-act="text">${esc(T('text'))}</button><button class="btn main" data-act="image" disabled>${icon('share')}${esc(T('image'))}</button></div><p id="sn" class="c" role="status"></p></div>`;
    if (!dlg.open) dlg.showModal();
    try {
      await Promise.all([js('/cards/draw.js?v=3'), js('/makan/qr.js')]); if (!dlg.open) return; if (!Cards.LOOKS[st.look]) st.look = 0;
      $('.looks', dlg).innerHTML = Cards.LOOKS.map((l, i) => `<button data-look="${i}" aria-pressed="${i === st.look}" aria-label="${esc(T('look') + ' ' + n(i + 1))}"><canvas width="54" height="72"></canvas></button>`).join(''); Cards.thumbs(Kit.$$('.looks canvas', dlg)); await paint();
    } catch (e) { console.error(e); if ($('#sn')) $('#sn').textContent = T('err'); }
  }
  async function paint() {
    const me = ++turn, { x, tr, src, look, H } = st, q = await json(`/mushaf/q/${x.s}.json`), v = q[x.a - 1] + '\u00a0' + ind(x.a); await Promise.all([Cards.fonts(v, tr || x.m, x.w), Cards.ready(look)]);
    const c = $('#cv'); if (me !== turn || !c) return; c.width = 1080; c.height = H;
    const o = { look, H, into: c, word: x.w, wm: tr ? '' : x.m, ref: refOf(x), mean: tr, meanDir: Kit.L.m ? Kit.L.m.d : 'rtl', meanLang: Kit.L.m ? Kit.L.m.l : 'ar', src, srcDir: AR() ? 'rtl' : 'ltr', uiDir: document.documentElement.dir, url: link(x) };
    let ok = Cards.card({ ...o, text: v }).ok; if (!ok) { c.width = 1080; ok = Cards.card({ ...o, text: '' }).ok; }   // آية أطول من البطاقة: الكلمة ومعناها ومرجعها
    $('[data-act=image]', dlg).disabled = !ok;
  }
  function image() {
    $('#cv').toBlob(b => { if (!b) return; const f = new File([b], `trtel-${st.x.k.replace(/:/g, '-')}.jpg`, { type: 'image/jpeg' }); if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f] }).catch(() => {}); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4e3); }, 'image/jpeg', .95);
  }
  async function text() {
    const { x, tr, src } = st, t = [tr ? x.w : `${x.w}: ${x.m}`, `﴿${x.v}﴾ ${refOf(x)}`, tr, src, link(x)].filter(Boolean).join('\n\n');
    if (navigator.share) return navigator.share({ text: t }).catch(() => {}); try { await navigator.clipboard.writeText(t); $('#sn').textContent = T('copied'); } catch (e) { $('#sn').textContent = t; }
  }
  function answer(ok) {
    const x = Q.l[Q.i], l = kept(), g = day(); let y = l.find(z => z.k === x.k);
    if (!y) { y = { k: x.k, lv: 0, due: today() + 1 }; l.push(y); g.n++; set('pos', x.s); }
    else if (x.rev && !x.again) { g.r++; y.lv = ok ? Math.min(y.lv + 1, GAPS.length - 1) : 0; y.due = today() + GAPS[y.lv]; }
    if (!ok) Q.l.push({ ...x, again: true });
    set('words', l); set('day', g); Q.i++; Q.open = false; card();
  }
  function finish() { hush(); Q = cur = null; app.innerHTML = Kit.head(esc(T('app')), '#') + `<main class="one"><section class="card hero c"><h2>${esc(T('bravo'))}</h2><p>${esc(T('end'))}</p><a class="btn main" href="#">${esc(T('ok'))}</a><button class="btn" data-act="more">${esc(T('more'))}</button></section></main>`; }
  function hush() { if (au) { au.onerror = null; au.pause(); au.removeAttribute('src'); } }
  function hear() {
    const x = cur, p = v => String(v).padStart(3, '0'), u = (srcs || ['https://everyayah.com/data/{folder}/{s}{a}.mp3', 'https://cdn.trtel.vip/everyayah/{folder}/{s}{a}.mp3']).map(z => z.replace('{folder}', rec()).replace('{s}', p(x.s)).replace('{a}', p(x.a)));
    au = au || new Audio(); let i = 0; au.onerror = () => { if (au.getAttribute('src') && u[++i]) { au.src = u[i]; au.play().catch(() => {}); } }; au.src = u[0]; au.play().catch(() => {});
  }
  async function render() { hush(); Q = cur = null; if (dlg.open) dlg.close(); const w = /^#w=(\d+:\d+:\d+)$/.exec(location.hash), m = /^#s=(\d+)$/.exec(location.hash); if (w && +w[1].split(':')[0] > 0 && +w[1].split(':')[0] < 115) return one(w[1]); return m && +m[1] > 0 && +m[1] < 115 ? surahView(+m[1]) : home(); }
  const safe = f => Promise.resolve().then(f).catch(e => { console.error(e); app.innerHTML = Kit.head(esc(T('app')), '#') + `<main class="one"><section class="card c"><p>${esc(T('err'))}</p><button class="btn main" onclick="location.reload()">${esc(T('retry'))}</button></section></main>`; });
  document.addEventListener('click', e => {
    const b = e.target.closest('button,a[href="#"]'); if (!b) return; const a = b.dataset.act;
    if (b.tagName === 'A') { e.preventDefault(); history.replaceState(null, '', location.pathname); safe(render); scrollTo(0, 0); }
    else if (b.dataset.way) { set('way', b.dataset.way); try { localStorage.removeItem('kalimat.pos'); } catch (x) {} safe(home); }
    else if (a === 'go') safe(() => go()); else if (a === 'more') safe(() => go(true)); else if (a === 'learn') safe(() => go(false, +b.dataset.s));
    else if (a === 'test') safe(test); else if (a === 'next') safe(() => move(1)); else if (a === 'prev') safe(() => { if (!cur) Q.i = Q.l.length; return move(-1); });
    else if (a === 'tafsir') tafsir(); else if (a === 'share') share().catch(x => console.error(x)); else if (a === 'x') dlg.close(); else if (a === 'image') image(); else if (a === 'text') text();
    else if (b.dataset.look || b.dataset.h) { const k = b.dataset.look ? 'look' : 'H'; st[k] = +(b.dataset.look || b.dataset.h); set(k, st[k]); Kit.$$(k === 'H' ? '[data-h]' : '[data-look]', dlg).forEach(z => z.setAttribute('aria-pressed', z === b)); paint().catch(() => { $('#sn').textContent = T('err'); }); }
    else if (a === 'show') { Q.open = true; safe(card); } else if (a === 'yes' || a === 'no') answer(a === 'yes'); else if (a === 'hear') hear();
  });
  document.addEventListener('input', e => { if (e.target.id === 'q') { const q = plain(e.target.value.trim()); Kit.$$('.ss a').forEach(a => { a.hidden = !a.dataset.n.includes(q); }); } });
  document.addEventListener('change', e => { if (e.target.id === 'rec') { set('rec', e.target.value); if (cur) hear(); } });
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  addEventListener('hashchange', () => { safe(render); scrollTo(0, 0); });
  Kit.start('kalimat', async () => {
    M = M || await json('/mushaf/meta.json'); json('/app/audio-sources.json').then(o => { const s = o.v === 1 && o.sets.everyayah; if (s && s.urls) srcs = s.urls; }).catch(() => {}); await render();
  });
})();
