/* «مسابقة ترتيل» (2027-01-02): أسئلة من نص المصحف نفسه (mushaf/i، Tanzil) ومن تلاوات app/audio-sources.json، بلا أسئلة معلومات. عربية فقط.
   بنك الآيات الصالحة في bank.json (quiz/build.py). الخيارات الخاطئة آيات أو أسماء سور صحيحة من مواضع أخرى، وبعد كل جواب تظهر الآية كاملة بسورتها.
   لا مؤثرات صوتية ولا جوائز ولا ترتيب عام، ولا يُحفظ إلا اختيارات اللاعب في جهازه. */
(function () {
  'use strict';
  const { $, $$, esc, json, icon, get, set, n } = Kit, app = $('#app'), R = x => Math.floor(Math.random() * x), pick = a => a[R(a.length)];
  const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = R(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const KINDS = { c: 'أكمل الآية', u: 'من أي سورة؟', o: 'رتّب الآيات', r: 'من القارئ؟' }, SPAN = { 30: ['جزء عمّ', 78], 5: ['آخر خمسة أجزاء', 58], 1: ['القرآن كله', 1] };
  const RECS = [['Husary_128kbps', 'محمود خليل الحصري'], ['Minshawy_Murattal_128kbps', 'محمد صديق المنشاوي'], ['Alafasy_128kbps', 'مشاري راشد العفاسي'], ['Abdurrahmaan_As-Sudais_192kbps', 'عبدالرحمن السديس'], ['Saood_ash-Shuraym_128kbps', 'سعود الشريم'], ['Muhammad_Ayyoub_128kbps', 'محمد أيوب']];
  let M, B, srcs, G = null, au = null, clock = 0; const memo = {};
  const text = s => memo[s] = memo[s] || json(`/mushaf/i/${s}.json`).then(x => x.v).catch(e => { delete memo[s]; throw e; });
  const name = s => M.surahs[s - 1][0], flat = t => t.replace(/[\u064b-\u065f\u0670\u0640\u06d6-\u06ed]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي');
  const O = () => ({ mode: 'one', kinds: ['c', 'u', 'o', 'r'], span: 30, num: 10, sec: 0, a: 'الفريق الأول', b: 'الفريق الثاني', ...get('opt', {}) });
  const chips = (k, list, cur) => `<div class="chips">${list.map(([v, t]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${Array.isArray(cur) ? cur.includes(v) : String(cur) === String(v)}">${esc(t)}</button>`).join('')}</div>`;

  function home() {
    stop(); G = null; const o = O();
    app.innerHTML = Kit.head('مسابقة ترتيل') + `<main class="one"><p class="lead">مسابقة من القرآن للعائلة والحلقة والمسجد: كل سؤال من نص المصحف أو من تلاوات القرّاء.</p>
      <section class="card"><h2>اللاعبون</h2>${chips('mode', [['one', 'شخص واحد'], ['two', 'فريقان']], o.mode)}${o.mode === 'two' ? `<div class="two"><input data-n="a" maxlength="24" value="${esc(o.a)}" aria-label="اسم الفريق الأول"><input data-n="b" maxlength="24" value="${esc(o.b)}" aria-label="اسم الفريق الثاني"></div>` : ''}</section>
      <section class="card"><h2>من أين الأسئلة؟</h2>${chips('span', [30, 5, 1].map(k => [k, SPAN[k][0]]), o.span)}</section>
      <section class="card"><h2>نوع الأسئلة</h2>${chips('kinds', Object.entries(KINDS), o.kinds)}</section>
      <section class="card two"><div class="card" style="border:0;padding:0"><h2>عدد الأسئلة</h2>${chips('num', [[10, '10'], [20, '20'], [30, '30']], o.num)}</div><div class="card" style="border:0;padding:0"><h2>وقت السؤال</h2>${chips('sec', [[0, 'مفتوح'], [30, '30 ثانية'], [60, 'دقيقة']], o.sec)}</div></section>
      <button class="btn main" data-act="start">ابدأ المسابقة</button></main>` + Kit.foot('<p class="mut">نص الآيات من <a href="https://tanzil.net" target="_blank" rel="noopener">Tanzil.net</a>، والتلاوات من EveryAyah.com.</p>');
  }

  // ───── إعداد الأسئلة ─────
  const pool = (k, from) => Object.entries(B[k]).filter(([s]) => +s >= from).flatMap(([s, l]) => l.map(x => [+s, x]));
  async function others(s, ok, get3) { const out = []; for (let t = 0; t < 300 && out.length < 3; t++) { const x = await get3(); if (x && !ok(x) && !out.some(y => flat(y) === flat(x))) out.push(x); } return out; }
  async function make(k, x, from) {
    const s = x[0];
    if (k === 'c') {
      const [a, c] = x[1], v = (await text(s))[a - 1], w = v.split(' '), end = w.slice(-c).join(' '), all = pool('c', from), near = all.filter(y => y[0] === s && y[1][1] === c && y[1][0] !== a), far = all.filter(y => y[1][1] === c && Math.abs(y[0] - s) < 8);
      let i = 0; const bad = await others(s, y => flat(y) === flat(end), async () => { const y = pick(i++ < 20 && near.length > 3 ? near : far.length > 3 ? far : all.filter(z => z[1][1] === c)); return (await text(y[0]))[y[1][0] - 1].split(' ').slice(-c).join(' '); });
      return { k, s, a, v, cut: w.slice(0, -c).join(' '), end, right: end, op: mix([end, ...bad]), ay: true };
    }
    if (k === 'u') {
      const a = x[1], v = (await text(s))[a - 1], lo = from === 1 ? 1 : from, set_ = new Set([s]); for (let t = 0; set_.size < 4 && t < 400; t++) { const y = t < 200 ? s + R(17) - 8 : lo + R(115 - lo); if (y >= lo && y <= 114) set_.add(y); }
      return { k, s, a, v, right: name(s), op: mix([...set_].map(name)) };
    }
    if (k === 'o') { const a = x[1], v = (await text(s)).slice(a - 1, a + 2); let m = mix([0, 1, 2]); if (m.join() === '0,1,2') m = [1, 2, 0]; return { k, s, a, b: a + 2, list: v, sh: m, got: [] }; }
    const a = x[1], r = pick(RECS); return { k, s, a, v: (await text(s))[a - 1], f: r[0], right: r[1], op: mix([r[1], ...mix(RECS.filter(y => y !== r)).slice(0, 3).map(y => y[1])]) };
  }
  async function start() {
    const o = O(), from = SPAN[o.span][1], used = new Set(), q = []; app.innerHTML = Kit.head('مسابقة ترتيل', '#') + '<div class="wait"></div>';
    const P = Object.fromEntries(o.kinds.map(k => [k, pool(k, from)]));
    for (let i = 0; i < o.num; i++) { const k = o.kinds[i % o.kinds.length]; let x; for (let t = 0; t < 60; t++) { x = pick(P[k]); const id = x[0] + ':' + (Array.isArray(x[1]) ? x[1][0] : x[1]); if (!used.has(id)) { used.add(id); break; } } q.push([k, x]); }
    // في وضع الفريقين يأخذ كل فريق النوع نفسه تباعًا، فتتساوى الفرص
    const order = o.mode === 'two' ? pairs(q) : mix(q);
    G = { o, from, q: order, i: 0, sc: [0, 0], cur: null, done: false, right: 0 }; await next();
  }
  function pairs(q) { const by = {}; q.forEach(x => (by[x[0]] = by[x[0]] || []).push(x)); const p = [], rest = []; for (const l of Object.values(by)) { while (l.length > 1) p.push([l.pop(), l.pop()]); rest.push(...l); } return [...mix(p).flat(), ...rest]; }
  async function next() { stop(); if (G.i >= G.q.length) return finish(); const g = G, [k, x] = G.q[G.i], c = await make(k, x, G.from); if (G !== g) return; G.cur = c; G.busy = G.done = false; G.t = G.o.sec; draw(); if (c.k === 'r') hear(); tick(); }
  const team = () => G.i % 2;

  // ───── العرض ─────
  function draw() {
    const c = G.cur, two = G.o.mode === 'two', d = G.done, ref = `[سورة ${esc(name(c.s))}: ${n(c.a)}${c.b ? '-' + n(c.b) : ''}]`;
    let body = '';
    if (c.k === 'c') body = `<p class="v">${esc(c.cut)} ${d ? `<mark>${esc(c.end)}</mark>` : '<u>……</u>'}</p>`;
    else if (c.k === 'u') body = `<p class="v">${esc(c.v)}</p>`;
    else if (c.k === 'r') body = `<button class="hear" data-act="hear" aria-label="استمع إلى التلاوة">${icon('play')}</button>${d ? `<p class="v">${esc(c.v)}</p>` : '<p class="c mut">استمع ثم اختر اسم القارئ</p>'}`;
    else body = d ? `<p class="v">${c.list.map(esc).join(' ۝ ')}</p>` : '<p class="c mut">اضغط الآيات بترتيبها في المصحف</p>';
    const ops = c.k === 'o' ? (d ? '' : `<div class="op w">${c.sh.map(i => { const p = c.got.indexOf(i); return `<button class="ay" data-o="${i}"${p < 0 ? '' : ' disabled'}>${p < 0 ? '' : `<i>${n(p + 1)}</i>`}<span>${esc(c.list[i])}</span></button>`; }).join('')}</div>${c.got.length ? '<button class="btn" data-act="undo">أعد الترتيب من البداية</button>' : ''}`)
      : `<div class="op${c.ay ? '' : ' s'}">${c.op.map((t, i) => `<button data-i="${i}"${d ? ' disabled' : ''} class="${c.ay ? 'ay' : ''}${d && t === c.right ? ' ok' : d && i === c.ch ? ' no' : ''}">${esc(t)}</button>`).join('')}</div>`;
    app.innerHTML = Kit.head(`السؤال ${n(G.i + 1)} من ${n(G.q.length)}`, '#') + `<main class="one">${two ? `<div class="sc">${['a', 'b'].map((k, i) => `<div class="${team() === i ? 'on' : ''}"><span>${esc(G.o[k])}</span><b>${n(G.sc[i])}</b></div>`).join('')}</div>` : `<progress max="${G.q.length}" value="${G.i}"></progress>`}
      ${G.o.sec && !d ? `<progress id="tm" max="${G.o.sec}" value="${G.t}" aria-label="الوقت الباقي"></progress>` : ''}
      <section class="card q"><h2>${KINDS[c.k]}</h2>${body}${d ? `<p class="ref">${ref}</p>` : ''}</section>${ops}
      ${d ? `<p class="res ${c.win ? 'good' : 'bad'}" role="status">${c.win ? 'إجابة صحيحة، أحسنت' : c.late ? 'انتهى الوقت، والصواب أعلاه' : 'ليست الصحيحة، والصواب أعلاه'}</p><button class="btn main" data-act="next">${G.i + 1 < G.q.length ? (two ? 'السؤال التالي: ' + esc(G.o[team() ? 'a' : 'b']) : 'السؤال التالي') : 'النتيجة'}</button>` : ''}</main>`;
  }
  function settle(win, late) { const c = G.cur; if (G.done) return; G.done = true; c.win = win; c.late = late; clearInterval(clock); if (win) { G.sc[team()]++; G.right++; } draw(); const b = $('[data-act=next]'); b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); }
  function tick() { clearInterval(clock); if (!G.o.sec) return; clock = setInterval(() => { G.t--; const p = $('#tm'); if (p) p.value = G.t; if (G.t <= 0) settle(false, true); }, 1000); }
  function finish() {
    const o = G.o, two = o.mode === 'two', [a, b] = G.sc, N = G.q.length, r = G.right; set('best', Math.max(get('best', 0), two ? 0 : Math.round(r / N * 100)));
    app.innerHTML = Kit.head('النتيجة', '#') + `<main class="one"><section class="card q">${two ? `<h2>${a === b ? 'تعادل الفريقان' : 'المتقدم: ' + esc(a > b ? o.a : o.b)}</h2><div class="sc"><div class="${a >= b ? 'on' : ''}"><span>${esc(o.a)}</span><b>${n(a)}</b></div><div class="${b >= a ? 'on' : ''}"><span>${esc(o.b)}</span><b>${n(b)}</b></div></div>` : `<h2>إجاباتك الصحيحة</h2><p class="big">${n(r)} من ${n(N)}</p>`}<p class="c">بارك الله فيكم، ونفعنا وإياكم بالقرآن.</p></section>
      <button class="btn main" data-act="start">مسابقة جديدة</button><a class="btn" href="#">غيّر الإعدادات</a></main>`; G = null;
  }
  function stop() { clearInterval(clock); if (au) { au.onerror = null; au.pause(); au.removeAttribute('src'); } }
  function hear() {
    const c = G.cur, p = v => String(v).padStart(3, '0'), u = (srcs || ['https://everyayah.com/data/{folder}/{s}{a}.mp3', 'https://cdn.trtel.vip/everyayah/{folder}/{s}{a}.mp3']).map(z => z.replace('{folder}', c.f).replace('{s}', p(c.s)).replace('{a}', p(c.a)));
    au = au || new Audio(); let i = 0; au.onerror = () => { if (u[++i]) { au.src = u[i]; au.play().catch(() => {}); } }; au.src = u[0]; au.play().catch(() => {});
  }
  const safe = f => Promise.resolve().then(f).catch(e => { console.error(e); app.innerHTML = Kit.head('مسابقة ترتيل', '#') + '<main class="one"><section class="card c"><p>تعذّر الاتصال. تحقق من الإنترنت ثم أعد المحاولة.</p><button class="btn main" onclick="location.reload()">إعادة المحاولة</button></section></main>'; });
  document.addEventListener('click', e => {
    const b = e.target.closest('button,a[href="#"]'); if (!b) return; const d = b.dataset;
    if (b.tagName === 'A') { e.preventDefault(); home(); scrollTo(0, 0); }
    else if (d.k) { const o = O(); if (d.k === 'kinds') { const l = o.kinds.includes(d.v) ? o.kinds.filter(x => x !== d.v) : [...o.kinds, d.v]; if (l.length) o.kinds = l; } else o[d.k] = d.k === 'mode' ? d.v : +d.v; set('opt', o); const y = scrollY; home(); scrollTo(0, y); }
    else if (d.act === 'start') { scrollTo(0, 0); safe(start); } else if (d.act === 'next') { if (G.busy) return; G.busy = true; G.i++; scrollTo(0, 0); safe(next); } else if (d.act === 'hear') hear(); else if (d.act === 'undo') { G.cur.got = []; draw(); }
    else if (d.i !== undefined && !G.done) { G.cur.ch = +d.i; settle(G.cur.op[+d.i] === G.cur.right); }
    else if (d.o !== undefined && !G.done) { const c = G.cur; c.got.push(+d.o); if (c.got.length === 3) settle(c.got.join() === '0,1,2'); else draw(); }
  });
  document.addEventListener('input', e => { const k = e.target.dataset.n; if (k) { const o = O(); o[k] = e.target.value.trim() || (k === 'a' ? 'الفريق الأول' : 'الفريق الثاني'); set('opt', o); } });
  Kit.start('quiz', async () => { [M, B] = await Promise.all([json('/mushaf/meta.json'), json('/quiz/bank.json')]); json('/app/audio-sources.json').then(o => { const s = o.v === 1 && o.sets.everyayah; if (s && s.urls) srcs = s.urls; }).catch(() => {}); home(); }, { ar: true });
})();
