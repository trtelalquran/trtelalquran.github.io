/* «بطاقات ترتيل» (2027-01-02): يختار الزائر آيات ومعناها وشكلًا، فتُرسم صورة أو فيديو بالتلاوة في جهازه.
   النص من مصحف الموقع (mushaf/q)، والمعنى حرفيًا من المختصر (mushaf/t) أو QuranEnc (quran-tr)، والتلاوة من app/audio-sources.json. */
(function () {
  'use strict';
  const { $, $$, esc, json, icon, T } = Kit, C = window.Cards, MAX = 180;
  const ORDER = [5, 6, 4, 0, 1, 2, 3];   // ترتيب العرض: الشريم ثم محمد أيوب ثم السديس ثم البقية (المالك 2027-01-02)
  const RECS = ['Husary_128kbps', 'Husary_Muallim_128kbps', 'Minshawy_Murattal_128kbps', 'Alafasy_128kbps', 'Abdurrahmaan_As-Sudais_192kbps', 'Saood_ash-Shuraym_128kbps', 'Muhammad_Ayyoub_128kbps'];
  const ind = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]), p3 = n => String(n).padStart(3, '0');
  const memo = new Map(), once = u => { if (!memo.has(u)) memo.set(u, json(u).catch(e => { memo.delete(u); throw e; })); return memo.get(u); };
  const tr = f => once('/quran-tr/' + f).catch(() => once('https://raw.githubusercontent.com/trtelalquran/quran-tr/main/' + f));
  let S, META, IDX = null, turn = 0, job = null, srcs = null, made = null, full = false;

  const len = s => META.surahs[s - 1][2], dflt = () => { if (Kit.lang === 'ar') return ''; let k; try { k = localStorage.getItem('mushaf:tr'); } catch (e) {} return k && /^[a-z]+_/.test(k) && (!IDX || IDX[k]) ? k : Kit.L.m.k; };
  function fix() {
    const q = S; q.s = Math.min(114, Math.max(1, +q.s || 1)); q.a = Math.min(len(q.s), Math.max(1, +q.a || 1)); q.b = Math.min(len(q.s), Math.max(q.a, +q.b || q.a));
    q.look = C.LOOKS[q.look] ? q.look : 0; q.H = q.H === 1080 ? 1080 : 1920; q.rd = RECS.includes(q.rd) ? q.rd : RECS[ORDER[0]];
  }
  const ref = (a, b) => { const r = `${S.s}:${a}${b > a ? '-' + b : ''}`; return Kit.lang === 'ar' ? `[سورة ${Kit.L.s[S.s - 1]}: ${a}${b > a ? '-' + b : ''}]` : `[${Kit.L.s[S.s - 1]} \u2066${r}\u2069]`; };
  const url = () => `https://trtel.vip/${Kit.lang === 'ar' ? '' : Kit.lang + '/'}mushaf.html#s=${S.s}&a=${S.a}`;

  /* معنى كل آية: {t: [نص لكل آية], src, dir, lang} */
  async function meaning() {
    const k = S.mean; if (!k) return null;
    const out = { t: [], dir: 'rtl', lang: 'ar' };
    if (k === 'ar') {
      const t = await once(`/mushaf/t/${S.s}.json`);
      for (let a = S.a; a <= S.b; a++) { const v = t[a - 1]; out.t.push((Array.isArray(v) ? v[2] : v || '').replace(/_/g, '')); }
      out.src = 'المختصر في تفسير القرآن الكريم، مركز تفسير'; out.srcDir = 'rtl'; return out;
    }
    IDX = IDX || await tr('index.json'); const m = IDX[k]; if (!m) { S.mean = dflt(); return meaning(); }
    const t = await tr(`${k}/${S.s}.json`), g = m.fill && m.fill.surahs.includes(S.s) && IDX[m.fill.from] || m;
    for (let a = S.a; a <= S.b; a++) {
      let v = t[a - 1]; if (Number.isInteger(v)) v = t[v - 1]; if (Array.isArray(v)) v = v[0];
      out.t.push(String(v || '').replace(new RegExp('^\\s*' + a + '(?!\\d)\\.?\\s*'), '').replace(/\s*(?:\[\d+\]|\(\d+\))|\*/g, '').trim());   // علامات الحواشي ورقم الآية، كما في «ترتيل لمكانك»
    }
    const ar = Kit.lang === 'ar'; out.dir = m.direction || 'ltr'; out.lang = m.language_iso_code || 'en'; out.srcDir = ar ? 'rtl' : 'ltr'; out.src = `${ar && g.title_ar || g.title} (${g.version}), QuranEnc.com`;
    return out;
  }
  const uniq = l => l.filter((v, i) => v && l.indexOf(v) === i).join(' ');
  async function parts() {
    const [q, m] = await Promise.all([once(`/mushaf/q/${S.s}.json`), meaning()]), A = [];
    for (let a = S.a; a <= S.b; a++) A.push({ a, q: q[a - 1] + '\u00a0' + ind(a), m: m ? m.t[a - S.a] : '' });
    const bsm = S.a === 1 && S.s !== 1 && S.s !== 9 ? META.bsm : '';
    const base = { look: S.look, H: S.H, uiDir: document.documentElement.dir, url: url(), meanDir: m && m.dir, meanLang: m && m.lang, src: m && m.src, srcDir: m && m.srcDir };
    await Promise.all([C.fonts(A[0].q, m && m.t[0]), C.ready(S.look)]);
    return { A, bsm, base };
  }
  async function draw() {
    const me = ++turn; note('');
    try {
      const p = await parts(); if (me !== turn) return;
      const r = C.card({ ...p.base, into: size(), bsm: p.bsm, text: p.A.map(v => v.q).join(' '), ref: ref(S.a, S.b), mean: uniq(p.A.map(v => v.m)) });
      if (!r.ok) note(T('long')); $('#img').disabled = !r.ok; $('#cv').hidden = false;
    } catch (e) { console.error(e); if (me === turn) { note(T('err')); $('#img').disabled = true; } }
  }
  const size = () => { const c = $('#cv'); c.width = 1080; c.height = S.H; return c; };
  const note = t => { const n = $('#note'); n.textContent = t; n.hidden = !t; };

  // ───── الصفحة ─────
  const opt = (v, t, on) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${esc(t)}</option>`;
  const nums = (from, to, on) => { let h = ''; for (let i = from; i <= to; i++) h += opt(i, Kit.n(i), i === on); return h; };
  const fam = () => `<option value="">${esc(T('famous'))}</option>` + Kit.L.f.map(([g, l]) => `<optgroup label="${esc(g)}">${l.map(([n, s, a, b]) => opt(`${s}:${a}:${b}`, n, s === S.s && a === S.a && b === S.b)).join('')}</optgroup>`).join('');
  /* الظاهر أولًا: لغة الموقع ولغات جهاز الزائر ثم العربية، والبقية بزر «عرض الكل» (المالك 2027-01-02) */
  const mine = () => [Kit.lang === 'ar' ? 'ar' : Kit.L.m.l, ...(navigator.languages || []).map(l => l.split('-')[0]).map(l => ({ fil: 'tl', iw: 'he', in: 'id' })[l] || l)];
  function means() {
    const own = Kit.lang === 'ar' ? 'ar' : Kit.L.m.k, name = Kit.lang === 'ar' ? 'المختصر في التفسير' : Kit.L.m.n;
    let h = opt('', T('none'), !S.mean) + opt(own, name, S.mean === own);
    if (IDX) {
      let D = null; try { D = new Intl.DisplayNames([Kit.lang === 'tl' ? 'fil' : Kit.lang, 'en'], { type: 'language' }); } catch (e) {}
      const by = {}, my = mine(), iso = {}, nm = c => { try { return D ? D.of(c) : c; } catch (e) { return c; } }; Object.entries(IDX).forEach(([k, m]) => { if (k === own || k === 'arabic_seraj' || !m.title) return; const c = m.language_iso_code || '', n = nm(c); iso[n] = c; (by[n] = by[n] || []).push([k, Kit.lang === 'ar' && m.title_ar || m.title]); });
      const A = nm('ar'), rank = n => n === A ? 99 : my.indexOf(iso[n]) < 0 ? 100 : my.indexOf(iso[n]); iso[A] = 'ar'; if (own !== 'ar') (by[A] = by[A] || []).unshift(['ar', 'المختصر في التفسير']);
      h += Object.keys(by).filter(n => full || rank(n) < 100 || by[n].some(([k]) => k === S.mean)).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, Kit.lang)).map(n => `<optgroup label="${esc(n)}">${by[n].map(([k, t]) => opt(k, t, k === S.mean)).join('')}</optgroup>`).join('');
    } else if (S.mean && S.mean !== own) h += opt(S.mean, S.mean, true);
    return h;
  }
  const field = (id, label, body) => `<label class="f"><span class="lb">${esc(label)}</span><select id="${id}">${body}</select></label>`;
  function view(again) {
    if (again && !S.own) S.mean = dflt();
    $('#app').innerHTML = Kit.head(esc(T('app'))) + `<main class="two"><section class="pv"><canvas id="cv" width="1080" height="1920" role="img" aria-label="${esc(T('app'))}" hidden></canvas><p id="note" role="status" hidden></p></section>
      <section class="ct"><p class="mut intro">${esc(T('intro'))}</p>
      <div class="card"><h2>${esc(T('pick'))}</h2><select id="fam" aria-label="${esc(T('famous'))}">${fam()}</select>
        ${field('s', T('surah'), Kit.L.s.map((n, i) => opt(i + 1, `${Kit.n(i + 1)}. ${n}`, i + 1 === S.s)).join(''))}
        <div class="row">${field('a', T('from'), nums(1, len(S.s), S.a))}${field('b', T('to'), nums(S.a, len(S.s), S.b))}</div>
        ${field('mean', T('mean'), means())}${full ? '' : `<button class="btn" id="all">${esc(T('all'))}</button>`}</div>
      <div class="card"><h2>${esc(T('look'))}</h2><div class="looks" role="group" aria-label="${esc(T('look'))}">${C.LOOKS.map((l, i) => `<button data-look="${i}" aria-pressed="${i === S.look}" aria-label="${esc(T('look') + ' ' + Kit.n(i + 1))}"><canvas width="81" height="108"></canvas></button>`).join('')}</div>
        <div class="chips" role="group" aria-label="${esc(T('size'))}">${[[1920, 'tall'], [1080, 'square']].map(([h, k]) => `<button data-h="${h}" aria-pressed="${h === S.H}"><i class="${k}"></i>${esc(T(k))}</button>`).join('')}</div></div>
      ${CardVideo.can() ? `<div class="card">${field('rec', T('reciter'), ORDER.map(i => opt(RECS[i], Kit.L.r[i], RECS[i] === S.rd)).join(''))}</div>` : ''}
      <p class="mut c">${esc(T('privacy'))}</p></section></main>
      <div class="act"><button class="btn${CardVideo.can() ? '' : ' main'}" id="img">${icon('share')}${esc(T('image'))}</button>${CardVideo.can() ? `<button class="btn main" id="vid">${icon('film')}${esc(T('video'))}</button>` : ''}</div>` + Kit.foot();
    C.thumbs($$('.looks canvas'));
    draw();
    if (!IDX) tr('index.json').then(i => { IDX = i; const m = $('#mean'); if (m) m.innerHTML = means(); }).catch(() => {});
  }
  function pickd(moved) { fix(); const { mean, own, ...r } = S; Kit.set('st', own ? { ...r, mean, own } : r); if (moved) { $('#s').value = S.s; $('#a').innerHTML = nums(1, len(S.s), S.a); $('#b').innerHTML = nums(S.a, len(S.s), S.b); } draw(); }

  // ───── الصورة والفيديو ─────
  const dlg = $('#dlg'), name = () => `trtel-${S.s}-${S.a}${S.b > S.a ? '-' + S.b : ''}`;
  const sheet = (title, h) => { dlg.innerHTML = `<div class="sh"><div class="sht"><h2>${esc(title)}</h2><button class="ib" data-x aria-label="${esc(T('close'))}">${icon('x')}</button></div>${h}</div>`; if (!dlg.open) dlg.showModal(); };
  function done(blob, ext, video) {
    if (made) URL.revokeObjectURL(made.u); const file = new File([blob], `${name()}.${ext}`, { type: blob.type }); made = { file, u: URL.createObjectURL(blob) };
    const can = navigator.canShare && navigator.canShare({ files: [file] });
    sheet(T(video ? 'video' : 'image'), `${video ? `<video src="${made.u}" controls playsinline></video>` : `<img class="out" src="${made.u}" alt="${esc(ref(S.a, S.b))}">`}<div class="row">${can ? `<button class="btn main" data-share>${icon('share')}${esc(T('share'))}</button>` : ''}<a class="btn${can ? '' : ' main'}" href="${made.u}" download="${file.name}">${icon('down')}${esc(T('save'))}</a></div>`);
  }
  const image = () => $('#cv').toBlob(b => b && done(b, 'jpg'), 'image/jpeg', .95);
  const audio = a => (srcs || ['https://everyayah.com/data/{folder}/{s}{a}.mp3', 'https://cdn.trtel.vip/everyayah/{folder}/{s}{a}.mp3']).map(u => u.replace('{folder}', S.rd).replace('{s}', p3(a[0])).replace('{a}', p3(a[1])));
  async function video() {
    let X = null; try { X = new (window.AudioContext || window.webkitAudioContext)(); X.resume(); } catch (e) {}   // يُفتح مع اللمسة، ويلزم للطريق الثاني فقط
    const sig = job = { stop: false }; let lock = null; try { lock = await navigator.wakeLock.request('screen'); } catch (e) {}
    sheet(T('making'), `<progress max="1" value="0"></progress><p class="mut">${esc(T('stay'))}</p><button class="btn" data-x>${esc(T('cancel'))}</button>`);
    try {
      if (!window.Mp4Muxer) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/cards/mp4-muxer.js?v=1'; s.onload = ok; s.onerror = () => no(new Error('audio')); document.head.append(s); });
      const p = await parts().catch(() => { throw new Error('audio'); }), list = p.A.map(v => ({ text: v.q, mean: v.m, ref: ref(v.a, v.a), f: [S.s, v.a] }));
      if (list.length > 40) throw new Error('long');
      if (p.bsm) list.unshift({ text: p.bsm, mean: '', ref: '', f: [1, 1] });
      const test = list.map(l => C.card({ ...p.base, ...l, bare: true })), fit = Math.min(...test.map(r => r.size)); if (test.some(r => !r.ok)) throw new Error('tall');
      const layers = list.map((l, i) => test[i].size <= fit + 14 ? test[i].c : C.card({ ...p.base, ...l, bare: true, size: fit + 14 }).c), look = C.LOOKS[S.look];   // أحجام الآيات متقاربة بين المقاطع
      const r = await CardVideo.make({ H: S.H, look: S.look, layers, files: list.map(l => audio(l.f)), footer: x => C.footer(x, p.base, look, S.H), max: MAX, ctx: X, signal: sig, step: v => { const b = $('progress', dlg); if (b && job === sig) b.value = v; } });
      if (job === sig) { job = null; done(r.blob, r.ext, true); }
    } catch (e) {
      if (job !== sig) return; job = null; const k = { audio: 'errAudio', long: 'longV', tall: 'long', support: 'noVideo' }[e.message]; if (!k) console.error(e);
      sheet(T('video'), `<p>${esc(T(k || 'failV', { n: MAX / 60 }))}</p>${k === 'longV' || k === 'long' || k === 'noVideo' ? '' : `<button class="btn main" data-again>${esc(T('retry'))}</button>`}`);
    } finally { if (lock) lock.release().catch(() => {}); if (X) X.close().catch(() => {}); }
  }
  const stop = () => { if (job) { job.stop = true; job = null; } };
  dlg.addEventListener('close', () => { stop(); dlg.innerHTML = ''; });
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) { if (e.target === dlg && !job) dlg.close(); return; } const d = b.dataset;
    if (d.look) { S.look = +d.look; $$('[data-look]').forEach(x => x.setAttribute('aria-pressed', x === b)); pickd(); }
    else if (d.h) { S.H = +d.h; $$('[data-h]').forEach(x => x.setAttribute('aria-pressed', x === b)); pickd(); }
    else if (b.id === 'all') { full = true; b.hidden = true; const m = $('#mean'); m.innerHTML = means(); m.focus(); try { m.showPicker(); } catch (e) {} }
    else if (b.id === 'img') image(); else if (b.id === 'vid' || 'again' in d) video();
    else if ('x' in d) dlg.close(); else if ('share' in d) navigator.share({ files: [made.file] }).catch(() => {});
  });
  document.addEventListener('change', e => {
    const i = e.target.id, v = e.target.value; if (!S || !['fam', 's', 'a', 'b', 'mean', 'rec'].includes(i)) return;
    if (i === 'fam') { if (!v) return; [S.s, S.a, S.b] = v.split(':').map(Number); return pickd(true); }
    $('#fam').value = ''; if (i === 's') Object.assign(S, { s: +v, a: 1, b: 1 }); else if (i === 'a') Object.assign(S, { a: +v, b: +v + S.b - S.a }); else if (i === 'b') S.b = +v;
    else if (i === 'mean') { S.mean = v; S.own = true; } else S.rd = v;
    pickd(i === 's' || i === 'a');
  });
  Kit.start('cards', async again => {
    if (!META) {
      META = await json('/mushaf/meta.json'); const q = Kit.q, l = Kit.get('st', {});
      S = { s: 94, a: 5, b: 6, look: 0, H: 1920, mean: dflt(), ...l }; if (q.has('s')) { const a = +q.get('a') || 1; Object.assign(S, { s: +q.get('s'), a, b: +q.get('b') || a }); } fix();
      json('/app/audio-sources.json').then(o => { const s = o.v === 1 && o.sets.everyayah; if (s && s.urls && s.urls.length) srcs = s.urls; }).catch(() => {});
    }
    view(again);
  });
})();
