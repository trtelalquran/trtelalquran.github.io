/* «مكتبة المقاطع» (2026-12-28): المقاطع تبقى في قناة تليجرام. الصغير يعمل في الصفحة، والكبير يُفتح في القناة.
   لا يُحمَّل شيء من تليجرام قبل اختيار مقطع. */
(() => {
  const $ = s => document.querySelector(s), CH = 'https://t.me/trtelalquran/', PAGE = 24;
  let all = [], list = [], names = [], shown = 0, cur = null, tx = null, picking = false, busy = false, ready = null;
  const picked = new Set(), UA = navigator.userAgent;
  // داخل تطبيق ترتيل (وبعض التطبيقات) لا يحفظ العارض ملفًا، فيُفتح التنزيل في المتصفح
  const APP = /TrtelApp/.test(UA) || !!window.TrtelNative, INNER = !APP && /; wv\)|FBA[NV]|Instagram/.test(UA);
  const IOS = /iP(hone|ad|od)/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  const outside = p => { location.href = `intent://www.trtel.vip${p}#Intent;scheme=https;action=android.intent.action.VIEW;end`; };
  const THEMES = { paper: '#f5efe2', blue: '#e4edf6', dark: '#0f1a26', black: '#000000' };
  let th; try { th = localStorage.getItem('theme'); } catch (e) { /* التخزين مغلق */ }
  th = th === 'gold' ? 'dark' : THEMES[th] ? th : 'paper';
  document.documentElement.dataset.theme = th; $('meta[name=theme-color]').content = THEMES[th];

  const ref = x => `${names[x.s - 1]} ${x.a}${x.b > x.a ? '-' + x.b : ''}`;
  const time = d => `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`;
  const norm = t => t.replace(/[\u0610-\u061a\u064b-\u065f\u06d6-\u06ed\u0640]/g, '').replace(/\u0670/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[^ء-ي0-9]+/g, ' ').trim();
  const say = (t, keep) => {
    const el = $('#say'), box = $('#p').open ? $('#p') : document.body;   // النافذة تعلو الصفحة، فتظهر الرسالة داخلها
    if (el.parentNode !== box) box.append(el);
    if (!el.firstChild) el.append(document.createElement('p'));
    el.firstChild.textContent = t; clearTimeout(say.t); if (!keep) say.t = setTimeout(() => el.textContent = '', 4000);
  };

  function filter() {
    const q = norm($('#q').value), num = q.match(/\d+/g), word = q.replace(/\d+/g, ' ').replace(/(^| )(سوره|ايه|الايه)(?= |$)/g, ' ').replace(/ +/g, ' ').trim();
    const s = +$('#s').value, [lo, hi] = ($('#d').value || '0-999').split('-').map(Number);
    // اسم سورة صحيح يحصر النتائج فيها، فلا تختلط «النساء» بكل آية فيها الكلمة
    const sura = names.findIndex(n => norm(n) === word || norm(n) === 'ال' + word) + 1;
    list = all.filter(x => (q || !$('#q').value.trim()) && (!s || x.s === s) && x.d >= lo && x.d <= hi && (!num || num.some(n => +n >= x.a && +n <= x.b)) &&
      (!word || (sura && all.some(y => y.s === sura) ? x.s === sura : x.k.includes(word))));
    if ($('#o').value) list.sort((x, y) => x.s - y.s || x.a - y.a || y.i - x.i);
    shown = 0; $('#g').textContent = ''; more();
    $('#n').textContent = list.length ? `عدد المقاطع: ${list.length}` : 'لا توجد مقاطع بهذا البحث';
  }
  function more() {
    for (const x of list.slice(shown, shown + PAGE)) {
      const li = document.createElement('li');
      li.innerHTML = `<button><span class="th"><img loading="lazy" alt="" width="360" height="640" src="/clips/t/${x.i}.webp"><i>${time(x.d)}</i></span><b></b></button>`;
      li.querySelector('b').textContent = ref(x);
      li.firstChild.dataset.i = x.i; if (picking) li.firstChild.setAttribute('aria-pressed', picked.has(x.i));
      li.firstChild.onclick = () => { if (picking) return toggle(x.i); open(x); history.pushState({ c: 1 }, '', '#' + x.i); };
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
  function count() { const n = picked.size; $('#sn').textContent = n ? `المحدد: ${n}` : 'اختر المقاطع'; $('#sd').textContent = ready ? 'حفظ' : 'تنزيل'; $('#sd').disabled = $('#ss').disabled = !n || busy; }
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
  const send = files => navigator.share({ files }).then(() => { ready = null; say('تم'); }, e => { if (e.name === 'NotAllowedError') { ready = files; say('اكتمل التنزيل، فاضغط «حفظ»'); } else ready = null; });
  async function save(xs) {
    if (busy) return;
    const key = xs.map(x => x.i).join();
    if (ready?.key === key) { await send(ready); return label(); }
    const get = xs.filter(direct), left = xs.length - get.length;
    if (!get.length) return say('هذه المقاطع تُنزَّل من تليجرام');
    if (APP) { say('يُفتح التنزيل في المتصفح'); return outside(get.length > 1 ? '/clips/?get=' + get.map(x => x.i).join() : `/clips/v/${get[0].i}.mp4?dl=1`); }
    if (INNER) { if (get.length > 1) return say('افتح الصفحة في المتصفح لتنزيل أكثر من مقطع'); say('إن لم يبدأ التنزيل فافتح الصفحة في المتصفح'); location.href = `/clips/v/${get[0].i}.mp4?dl=1`; return; }
    busy = true; label(); const files = []; let bad = 0;
    for (const [k, x] of get.entries()) {
      const head = get.length > 1 ? `تنزيل ${k + 1} من ${get.length}: ` : 'جارٍ التنزيل: ';
      say(head + '0%', true);
      try { const f = await grab(x, p => say(`${head}${p}%`, true)); if (IOS && navigator.canShare?.({ files: [f] })) files.push(f); else keep(f); } catch (e) { bad++; }
    }
    busy = false;
    const note = [bad && `تعذر تنزيل ${bad}، فأعد المحاولة`, left && `يُنزَّل من تليجرام: ${left}`].filter(Boolean).join(' · ');
    if (files.length) { files.key = key; await send(files); if (note) say(note); } else say(note || (get.length > 1 ? 'اكتمل تنزيل المقاطع' : 'اكتمل التنزيل'));
    label();
  }
  function label() { count(); if (cur && direct(cur)) { $('#dl').textContent = ready?.key === String(cur.i) ? 'حفظ' : 'تنزيل'; $('#dl').toggleAttribute('aria-disabled', busy); } }

  function inTelegram(why) { const v = $('#v'); v.removeAttribute('src'); v.controls = false; v.load(); $('#why').textContent = why; $('#tg a').href = CH + cur.i; $('#tg').hidden = false; link(false); }
  function link(ok) {
    const a = $('#dl'); a.textContent = ok ? 'تنزيل' : 'التنزيل من تليجرام'; a.href = ok ? `/clips/v/${cur.i}.mp4?dl=1` : CH + cur.i;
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
    if (direct(x)) { link(true); v.controls = true; v.src = `/clips/v/${x.i}.mp4`; v.play().catch(() => { /* ينتظر ضغطة */ }); }
    else inTelegram('حجم هذا المقطع كبير، فيُفتح في تليجرام');
  }
  function verses() {
    let s = ''; for (let n = cur.a; tx && n <= cur.b; n++) s += `${tx[cur.s + ':' + n]} (${n}) `;
    $('#tx').textContent = s;
  }
  function stop() { cur = null; document.body.append($('#say')); const v = $('#v'); v.pause(); v.removeAttribute('src'); v.load(); if ($('#p').open) $('#p').close(); }
  function close() { if (history.state?.c) history.back(); else { history.replaceState(null, '', location.pathname); stop(); } }
  function route() { const x = all.find(y => y.i === +location.hash.slice(1)); if (x) open(x); else stop(); }
  function step(n) { const x = list[list.indexOf(cur) + n]; if (x) { open(x); history.replaceState(history.state, '', '#' + x.i); } }
  const url = x => `https://trtel.vip/clips/#${x.i}`;
  async function share(xs) {
    const one = xs.length === 1, title = one ? ref(xs[0]) : 'مقاطع من ترتيل', text = xs.map(x => (one ? '' : ref(x) + '\n') + url(x)).join('\n\n');
    if (navigator.share) return navigator.share(one ? { title, url: text } : { title, text }).catch(() => { /* أُلغيت */ });
    try { await navigator.clipboard.writeText(text); say(one ? 'نُسخ الرابط' : 'نُسخت الروابط'); } catch (e) { prompt('الرابط', text); }
  }

  $('#v').addEventListener('error', () => { if (cur && direct(cur) && $('#v').getAttribute('src')) inTelegram('تعذر تشغيله هنا، فافتحه في تليجرام'); });
  $('#p').addEventListener('cancel', e => { e.preventDefault(); close(); });
  $('#p').addEventListener('click', e => {
    if (e.target === $('#p')) return close();
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a) ({ close, share: () => share([cur]), prev: () => step(-1), next: () => step(1) })[a]();
  });
  $('#dl').onclick = e => { if (e.currentTarget.dataset.ok) { e.preventDefault(); save([cur]); } };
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
  Promise.all([get('/clips/list.json'), get('/mushaf/meta.json')]).then(([d, m]) => {
    names = m.surahs.map(s => s[0]); all = d;
    for (const x of all) x.k = norm(names[x.s - 1] + ' ' + (x.r || ''));
    for (const n of [...new Set(all.map(x => x.s))].sort((a, b) => a - b)) $('#s').add(new Option(names[n - 1], n));
    const want = new URLSearchParams(location.search).get('get')?.split(',').map(Number);   // قادم من التطبيق لتنزيل ما حُدد فيه
    if (want) { history.replaceState(null, '', location.pathname); for (const x of all) if (want.includes(x.i)) picked.add(x.i); }
    filter(); if (picked.size) pick(true); route();
    get('/clips/verses.json').then(texts).catch(() => { /* البحث باسم السورة ورقم الآية يبقى يعمل */ });
  }).catch(() => { $('#n').textContent = 'تعذر التحميل، فأعد فتح الصفحة'; });
})();
