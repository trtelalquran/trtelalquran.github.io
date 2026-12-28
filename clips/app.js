/* «مكتبة المقاطع» (2026-12-28): المقاطع تبقى في قناة تليجرام. الصغير يعمل في الصفحة، والكبير يُفتح في القناة.
   لا يُحمَّل شيء من تليجرام قبل اختيار مقطع. */
(() => {
  const $ = s => document.querySelector(s), CH = 'https://t.me/trtelalquran/', PAGE = 24;
  let all = [], list = [], names = [], shown = 0, cur = null;
  const THEMES = { paper: '#f5efe2', blue: '#e4edf6', dark: '#0f1a26', black: '#000000' };
  let th; try { th = localStorage.getItem('theme'); } catch (e) { /* التخزين مغلق */ }
  th = th === 'gold' ? 'dark' : THEMES[th] ? th : 'paper';
  document.documentElement.dataset.theme = th; $('meta[name=theme-color]').content = THEMES[th];

  const ref = x => `${names[x.s - 1]} ${x.a}${x.b > x.a ? '-' + x.b : ''}`;
  const time = d => `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`;
  const norm = t => t.replace(/[\u0610-\u061a\u064b-\u065f\u06d6-\u06ed\u0640]/g, '').replace(/\u0670/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[^ء-ي0-9]+/g, ' ').trim();
  const say = t => { $('#say').innerHTML = '<p></p>'; $('#say p').textContent = t; clearTimeout(say.t); say.t = setTimeout(() => $('#say').textContent = '', 2500); };

  function filter() {
    const q = norm($('#q').value), num = q.match(/\d+/g), word = q.replace(/\d+/g, ' ').replace(/(^| )(سوره|ايه|الايه)(?= |$)/g, ' ').replace(/ +/g, ' ').trim();
    const s = +$('#s').value, [lo, hi] = ($('#d').value || '0-999').split('-').map(Number);
    // اسم سورة صحيح يحصر النتائج فيها، فلا تختلط «النساء» بكل آية فيها الكلمة
    const sura = names.findIndex(n => norm(n) === word || norm(n) === 'ال' + word) + 1;
    list = all.filter(x => (q || !$('#q').value.trim()) && (!s || x.s === s) && x.d >= lo && x.d <= hi && (!num || num.some(n => +n >= x.a && +n <= x.b)) &&
      (!word || (sura && all.some(y => y.s === sura) ? x.s === sura : x.k.includes(word))));
    shown = 0; $('#g').textContent = ''; more();
    $('#n').textContent = list.length ? `عدد المقاطع: ${list.length}` : 'لا توجد مقاطع بهذا البحث';
  }
  function more() {
    for (const x of list.slice(shown, shown + PAGE)) {
      const li = document.createElement('li');
      li.innerHTML = `<button><span class="th"><img loading="lazy" alt="" width="360" height="640" src="/clips/t/${x.i}.webp"><i>${time(x.d)}</i></span><b></b></button>`;
      li.querySelector('b').textContent = ref(x);
      li.firstChild.onclick = () => { open(x); history.pushState({ c: 1 }, '', '#' + x.i); };
      $('#g').append(li);
    }
    shown = Math.min(shown + PAGE, list.length); $('#more').hidden = shown >= list.length;
  }

  function inTelegram(why) { const v = $('#v'); v.removeAttribute('src'); v.controls = false; v.load(); $('#why').textContent = why; $('#tg a').href = CH + cur.i; $('#tg').hidden = false; link(false); }
  function link(direct) {
    const a = $('#dl'); a.textContent = direct ? 'تنزيل' : 'التنزيل من تليجرام'; a.href = direct ? `/clips/v/${cur.i}.mp4?dl=1` : CH + cur.i;
    a.toggleAttribute('download', direct); if (direct) a.removeAttribute('target'); else { a.target = '_blank'; a.rel = 'noopener'; }
  }
  function open(x) {
    cur = x; const v = $('#v');
    $('#pt').textContent = ref(x); $('#pr').textContent = [x.r, time(x.d)].filter(Boolean).join(' · ');
    $('#tx').textContent = x.t.map((t, i) => `${t} (${x.a + i})`).join(' ');
    v.poster = `/clips/t/${x.i}.webp`; $('#tg').hidden = true;
    const i = list.indexOf(x); $('[data-a=prev]').disabled = i < 1; $('[data-a=next]').disabled = i < 0 || i >= list.length - 1;
    if (!$('#p').open) $('#p').showModal();
    $('.info').scrollTop = $('#p').scrollTop = 0;
    if (x.w) { link(true); v.controls = true; v.src = `/clips/v/${x.i}.mp4`; v.play().catch(() => { /* ينتظر ضغطة */ }); }
    else inTelegram('حجم هذا المقطع كبير، فيُفتح في تليجرام');
  }
  function stop() { cur = null; const v = $('#v'); v.pause(); v.removeAttribute('src'); v.load(); if ($('#p').open) $('#p').close(); }
  function close() { if (history.state?.c) history.back(); else { history.replaceState(null, '', location.pathname); stop(); } }
  function route() { const x = all.find(y => y.i === +location.hash.slice(1)); if (x) open(x); else stop(); }
  function step(n) { const x = list[list.indexOf(cur) + n]; if (x) { open(x); history.replaceState(history.state, '', '#' + x.i); } }
  async function share() {
    const url = `https://trtel.vip/clips/#${cur.i}`, title = ref(cur);
    if (navigator.share) return navigator.share({ title, url }).catch(() => { /* أُلغيت */ });
    try { await navigator.clipboard.writeText(url); say('نُسخ الرابط'); } catch (e) { prompt('الرابط', url); }
  }

  $('#v').addEventListener('error', () => { if (cur?.w && $('#v').getAttribute('src')) inTelegram('تعذر تشغيله هنا، فافتحه في تليجرام'); });
  $('#p').addEventListener('cancel', e => { e.preventDefault(); close(); });
  $('#p').addEventListener('click', e => {
    if (e.target === $('#p')) return close();
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a) ({ close, share, prev: () => step(-1), next: () => step(1) })[a]();
  });
  addEventListener('popstate', route);
  $('#more').onclick = more; $('#q').oninput = $('#s').onchange = $('#d').onchange = filter;

  const get = u => fetch(u).then(r => { if (!r.ok) throw 0; return r.json(); });
  Promise.all([get('/clips/data.json'), get('/mushaf/meta.json')]).then(([d, m]) => {
    names = m.surahs.map(s => s[0]); all = d;
    for (const x of all) x.k = norm(names[x.s - 1] + ' ' + x.t.join(' ') + ' ' + (x.r || ''));
    for (const n of [...new Set(all.map(x => x.s))].sort((a, b) => a - b)) $('#s').add(new Option(names[n - 1], n));
    filter(); route();
  }).catch(() => { $('#n').textContent = 'تعذر التحميل، فأعد فتح الصفحة'; });
})();
