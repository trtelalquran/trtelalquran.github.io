/* «كلمات القرآن» (2027-01-02): خمس كلمات كل يوم في آياتها، ومراجعة متباعدة.
   بالعربية معنى الكلمة حرفيًا من «السراج في بيان غريب القرآن» عبر QuranEnc.com (quran-tr/arabic_seraj). وبغيرها لا مصدر معتمدًا لمعاني الكلمات،
   فتُميَّز الكلمة في آيتها ويُعرض معنى الآية كاملة حرفيًا من ترجمة اللغة المعتمدة (Kit.L.m)، ويُقال ذلك للقارئ. لا تُترجم معاني الكلمات آليًا.
   الآية بالرسم الإملائي من Tanzil (mushaf/i)، والتلاوة من app/audio-sources.json.
   كل شيء في المتصفح: words (المحفوظ: k مفتاح الكلمة س:آ:ترتيبها، lv الدرجة، due يوم المراجعة)، وpos موضع الكلمة الجديدة القادمة، وday ما أُنجز اليوم. */
(function () {
  'use strict';
  const { $, esc, json, icon, get, set, n, T } = Kit, AR = () => Kit.lang === 'ar', GAPS = [1, 3, 7, 14, 30, 60], NEW = 5, CAP = 20, app = $('#app');
  const AMMA = [1, ...Array.from({ length: 37 }, (_, i) => 114 - i), ...Array.from({ length: 76 }, (_, i) => i + 2)], MUSHAF = Array.from({ length: 114 }, (_, i) => i + 1);
  const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
  let M, srcs = null, Q = null, au = null; const memo = {};
  const grab = f => json('/quran-tr/' + f).catch(() => json('https://raw.githubusercontent.com/trtelalquran/quran-tr/main/' + f));
  /* كلمات سورة: [{k, s, a, w, m, v نص الآية}] */
  const words = s => memo[s] = memo[s] || Promise.all([grab(`arabic_seraj/${s}.json`), json(`/mushaf/i/${s}.json`)]).then(([x, v]) => x.flatMap((t, i) => String(Array.isArray(t) ? t[0] : t || '').split(/[\r\n]+/).map(l => l.trim()).filter(l => l.includes(':')).map((l, j) => { const p = l.indexOf(':'); return { k: `${s}:${i + 1}:${j}`, s, a: i + 1, w: l.slice(0, p).trim(), m: l.slice(p + 1).trim(), v: v.v[i] }; }))).catch(e => { delete memo[s]; throw e; });
  /* معنى آيات السورة بلغة الزائر، بلا أرقام الحواشي. عنصر الملف نص أو [نص، حواشٍ] */
  const mean = s => { const k = Kit.L.m.k, id = k + s; return memo[id] = memo[id] || grab(`${k}/${s}.json`).then(x => x.map((t, i) => { if (Number.isInteger(t)) t = x[t - 1]; if (Array.isArray(t)) t = t[0]; return String(t || '').replace(new RegExp('^\\s*' + (i + 1) + '(?!\\d)\\.?\\s*'), '').replace(/\s*(?:\[\d+\]|\(\d+\))|\*/g, '').trim(); })).catch(e => { delete memo[id]; throw e; }); };
  /* اسم الترجمة وإصدارها من فهرس المستودع، ومعها ما أكمل نقصها إن وُجد */
  const credit = async () => { const x = await (memo.idx = memo.idx || grab('index.json').catch(() => { delete memo.idx; return {}; })), m = x[Kit.L.m.k]; return m ? [m, m.fill && x[m.fill.from]].filter(Boolean).map(g => `${g.title} (${g.version})`).join(' · ') : Kit.L.m.n; };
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
  async function home() {
    const d = due(), g = day(), k = kept(), left = Math.max(0, NEW - g.n), strong = k.filter(x => x.lv >= 3).length, by = AR() ? '' : await credit();
    app.innerHTML = Kit.head(esc(T('app'))) + `<main class="one">${k.length ? '' : `<p class="lead">${esc(T('intro'))}</p>`}
      <section class="card hero"><h2>${esc(T(left ? 'today' : 'done'))}</h2><p class="mut">${[left ? T('left', { n: W(left) }) : '', d.length ? T('rev', { n: W(Math.min(CAP, d.length)) }) : ''].filter(Boolean).map(esc).join(' · ') || esc(T('tomorrow'))}</p>
      <button class="btn main" data-act="${left || d.length ? 'go' : 'more'}">${left || d.length ? esc(T('start')) : esc(T('more'))}</button></section>
      ${k.length ? `<section class="card st"><div><b>${n(k.length)}</b><small>${esc(T('learned'))}</small></div><div><b>${n(strong)}</b><small>${esc(T('firm'))}</small></div><div><b>${n(d.length)}</b><small>${esc(T('review'))}</small></div></section>` : ''}
      <section class="card"><h2>${esc(T('order'))}</h2><div class="chips">${[['amma', T('short')], ['mushaf', T('first')]].map(([v, t]) => `<button data-way="${v}" aria-pressed="${get('way', 'amma') === v}">${esc(t)}</button>`).join('')}</div></section>
      <h2>${esc(T('surah'))}</h2><input type="search" id="q" placeholder="${esc(T('find'))}" aria-label="${esc(T('find'))}" autocomplete="off"><div class="ss">${M.surahs.map((s, i) => `<a href="#s=${i + 1}" data-n="${esc(plain(s[0] + ' ' + sname(i + 1)))} ${i + 1}"><small>${n(i + 1)}</small><span>${esc(sname(i + 1))}</span></a>`).join('')}</div></main>`
      + Kit.foot(AR() ? '<p class="mut src">المعاني من كتاب «السراج في بيان غريب القرآن» عبر <a href="https://quranenc.com/ar/browse/arabic_seraj" target="_blank" rel="noopener">QuranEnc.com</a>، ونص الآيات من <a href="https://tanzil.net" target="_blank" rel="noopener">Tanzil.net</a>، والتلاوة للشيخ محمود خليل الحصري من EveryAyah.com.</p>'
      : `<p class="mut src">${esc(T('note'))}</p><p class="mut src"><bdi>${esc(by)}</bdi>, <a href="https://quranenc.com/en/browse/${Kit.L.m.k}" target="_blank" rel="noopener">QuranEnc.com</a> · <a href="https://tanzil.net" target="_blank" rel="noopener">Tanzil.net</a> · EveryAyah.com</p>`);
  }
  const plain = s => s.replace(/[\u064b-\u065f]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
  async function surahView(s) {
    const l = await words(s), tr = AR() ? null : await mean(s), have = new Set(kept().map(x => x.k)), left = l.filter(x => !have.has(x.k)).length;
    app.innerHTML = Kit.head(esc(title(s)), '#') + `<main class="one"><section class="card hero"><p class="mut">${AR() ? W(l.length) + (l.length - left ? '، تعلّمت منها ' + W(l.length - left) : '') : `${esc(T('learned'))}: ${n(l.length - left)} / ${n(l.length)}`}</p>${left ? `<button class="btn main" data-act="learn" data-s="${s}">${esc(T('learn5'))}</button>` : ''}<a class="btn" href="/mushaf.html#s=${s}" target="_blank" rel="noopener">${esc(T('mushaf'))}</a></section>
      ${tr ? `<p class="mut">${esc(T('note'))}</p>` : ''}<dl class="wl">${tr ? [...new Set(l.map(x => x.a))].map(a => `<div><dt lang="ar" dir="rtl">${l.filter(x => x.a === a).map(x => esc(x.w) + (have.has(x.k) ? icon('check') : '')).join(' · ')} <small>${n(a)}</small></dt><dd class="tr" ${MD()}>${esc(tr[a - 1])}</dd></div>`).join('')
        : l.map(x => `<div><dt>${esc(x.w)} <small>${n(x.a)}</small>${have.has(x.k) ? icon('check') : ''}</dt><dd>${esc(x.m)}</dd></div>`).join('')}</dl></main>` + Kit.foot();
  }

  // ───── الجلسة: المراجعة أولًا ثم الجديد، وما لم يعرفه يعود في آخرها ─────
  async function begin(list, rev) { Q = { l: [...rev.map(x => ({ ...x, rev: true })), ...list], i: 0, open: false, good: 0, all: 0 }; Q.all = Q.l.length; if (!Q.all) return render(); card(); }
  async function go(extra, s) {
    if (s) { const have = new Set(kept().map(x => x.k)); return begin((await words(s)).filter(x => !have.has(x.k)).slice(0, NEW), []); }
    const d = extra ? [] : due().slice(0, CAP), r = (await Promise.all(d.map(x => byKey(x.k)))).filter(Boolean); return begin(await fresh(extra ? NEW : Math.max(0, NEW - day().n)), r);
  }
  async function card() {
    hush(); const q = Q, x = Q.l[Q.i]; if (!x) return finish(); const tr = AR() || !Q.open ? null : (await mean(x.s))[x.a - 1]; if (Q !== q || q.l[q.i] !== x) return;
    app.innerHTML = Kit.head(esc(T(x.rev ? 'review' : 'word')), '#') + `<main class="one"><progress max="${Q.l.length}" value="${Q.i}"></progress>
      <section class="card fc"><p class="w" lang="ar" dir="rtl">${esc(x.w)}</p>${Q.open && !tr ? `<p class="m">${esc(x.m)}</p>` : ''}${Q.open ? '' : `<button class="btn" data-act="show">${esc(T('show'))}</button>`}<p class="v" lang="ar" dir="rtl">${ayah(x)}</p>${tr ? `<div class="tr"><small class="mut">${esc(T('mean'))}</small><p ${MD()}>${esc(tr)}</p></div>` : ''}<p class="c ref"><bdi>[${esc(title(x.s))}: ${n(x.a)}]</bdi></p>
      <div class="chips mid"><button data-act="hear">${icon('play')}${esc(T('hear'))}</button><a href="/mushaf.html#s=${x.s}&a=${x.a}" target="_blank" rel="noopener">${esc(T('tafsir'))}</a></div></section>
      ${Q.open ? `<div class="row2"><button class="btn" data-act="no">${esc(T('again'))}</button><button class="btn main" data-act="yes">${esc(T('knew'))}</button></div>` : ''}</main>`;
    scrollTo(0, 0);
  }
  function answer(ok) {
    const x = Q.l[Q.i], l = kept(), g = day(); let y = l.find(z => z.k === x.k);
    if (!y) { y = { k: x.k, lv: 0, due: today() + 1 }; l.push(y); g.n++; set('pos', x.s); }
    else if (x.rev && !x.again) { g.r++; y.lv = ok ? Math.min(y.lv + 1, GAPS.length - 1) : 0; y.due = today() + GAPS[y.lv]; }
    if (!ok) Q.l.push({ ...x, again: true }); else Q.good++;
    set('words', l); set('day', g); Q.i++; Q.open = false; card();
  }
  function finish() { Q = null; app.innerHTML = Kit.head(esc(T('app')), '#') + `<main class="one"><section class="card hero c"><h2>${esc(T('bravo'))}</h2><p>${esc(T('end'))}</p><a class="btn main" href="#">${esc(T('ok'))}</a><button class="btn" data-act="more">${esc(T('more'))}</button></section></main>`; }
  function hush() { if (au) { au.pause(); au.removeAttribute('src'); } }
  function hear() {
    const x = Q.l[Q.i], p = v => String(v).padStart(3, '0'), u = (srcs || ['https://everyayah.com/data/{folder}/{s}{a}.mp3', 'https://cdn.trtel.vip/everyayah/{folder}/{s}{a}.mp3']).map(z => z.replace('{folder}', 'Husary_128kbps').replace('{s}', p(x.s)).replace('{a}', p(x.a)));
    au = au || new Audio(); let i = 0; au.onerror = () => { if (au.getAttribute('src') && u[++i]) { au.src = u[i]; au.play().catch(() => {}); } }; au.src = u[0]; au.play().catch(() => {});
  }
  async function render() { hush(); Q = null; const m = /^#s=(\d+)$/.exec(location.hash); return m && +m[1] > 0 && +m[1] < 115 ? surahView(+m[1]) : home(); }
  const safe = f => Promise.resolve().then(f).catch(e => { console.error(e); app.innerHTML = Kit.head(esc(T('app')), '#') + `<main class="one"><section class="card c"><p>${esc(T('err'))}</p><button class="btn main" onclick="location.reload()">${esc(T('retry'))}</button></section></main>`; });
  document.addEventListener('click', e => {
    const b = e.target.closest('button,a[href="#"]'); if (!b) return; const a = b.dataset.act;
    if (b.tagName === 'A') { e.preventDefault(); history.replaceState(null, '', location.pathname); safe(render); scrollTo(0, 0); }
    else if (b.dataset.way) { set('way', b.dataset.way); try { localStorage.removeItem('kalimat.pos'); } catch (x) {} safe(home); }
    else if (a === 'go') safe(() => go()); else if (a === 'more') safe(() => go(true)); else if (a === 'learn') safe(() => go(false, +b.dataset.s));
    else if (a === 'show') { Q.open = true; safe(card); } else if (a === 'yes' || a === 'no') answer(a === 'yes'); else if (a === 'hear') hear();
  });
  document.addEventListener('input', e => { if (e.target.id === 'q') { const q = plain(e.target.value.trim()); Kit.$$('.ss a').forEach(a => { a.hidden = !a.dataset.n.includes(q); }); } });
  addEventListener('hashchange', () => { safe(render); scrollTo(0, 0); });
  Kit.start('kalimat', async () => {
    M = M || await json('/mushaf/meta.json'); json('/app/audio-sources.json').then(o => { const s = o.v === 1 && o.sets.everyayah; if (s && s.urls) srcs = s.urls; }).catch(() => {}); await render();
  });
})();
