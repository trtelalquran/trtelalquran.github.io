/* «ليالي القيام» trtel.vip/qiyam، وكان اسمه «تراويح الحرمين» (2027-01-02): السنوات والسور والأئمة، ومشغّل واحد. البيانات من tarawih/data.json (يبنيه build.py من data/v1).
   الصوت بالطلب من مصادر الملفات بالترتيب (b)، ولا يُحمَّل شيء قبل الضغط. */
(function () {
  'use strict';
  const { $, $$, esc, json, icon, T, n } = Kit, L = () => Kit.L;
  let D, tab = 'years', au, Q = null, dragging = false;
  const im = i => L().im ? L().im[i] : D.im[i], names = l => l.length ? l.map(im).join(Kit.lang === 'ar' || Kit.lang === 'fa' || Kit.lang === 'ur' || Kit.lang === 'ps' ? '، ' : ['zh', 'ja'].includes(Kit.lang) ? '、' : ', ') : T('unknown');
  const many = () => new Set(D.y.map(y => y.m)).size > 1, mosque = y => T(y.m);
  const yr = y => T('year').replace('$1', n(y.y)), yrT = y => T('yearT', { y: n(y.y) }) + (many() ? ' · ' + mosque(y) : '');
  const ayat = r => r[2] && !(r[1] === 1 && r[2] === FULL[r[0]]) ? ` <bdi>${n(r[1])}-${n(r[2])}</bdi>` : '';
  const time = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, p = v => String(v).padStart(2, '0'); return (h ? h + ':' + p(m) : m) + ':' + p(s % 60); };
  const FULL = {};
  const surah = s => L().s[s - 1];
  const key = (y, i) => y.i + '/' + i, row = (y, i, main, sub) => `<li><button data-p="${y.i}/${i}"${Q && Q.k === key(y, i) ? ' class="on"' : ''}><span class="pl">${icon(Q && Q.k === key(y, i) && Q.on ? 'pause' : 'play')}</span><span class="tx"><b>${main}</b><small>${esc(sub)}</small></span><small class="d">${time(y.t[i][3])}</small></button></li>`;

  // ───── الصفحات: #y=<مجموعة> و#s=<سورة> و#i=<إمام بالعربية> ─────
  const at = () => { const m = /^#([ysi])=(.+)$/.exec(decodeURIComponent(location.hash)); return m ? [m[1], m[2]] : [tab]; };
  const byImam = () => { const c = D.im.map((_, i) => ({ i, n: 0, y: new Set() })); D.y.forEach(y => { (y.n || []).forEach(i => c[i].y.add(y.y)); y.t.forEach(r => r[4].forEach(i => { c[i].n++; c[i].y.add(y.y); })); }); return c.filter(x => x.n).sort((a, b) => b.n - a.n); };
  const yimams = y => y.n || Object.entries(y.t.reduce((o, r) => { r[4].forEach(i => { o[i] = (o[i] || 0) + 1; }); return o; }, {})).sort((a, b) => b[1] - a[1]).map(x => +x[0]);
  const plain = s => s.normalize('NFKD').replace(/[\u064b-\u065f\u0300-\u036f]/g, '').replace(/[أإآ]/g, 'ا').toLowerCase();
  function view() {
    const [w, v] = at(); let h = '';
    if (w === 'y') {
      const y = D.y.find(o => o.i === v); if (!y) return go('');
      const l = yimams(y);
      h = Kit.head(esc(yrT(y)), '#') + `<main><section class="card hero"><p>${esc(mosque(y))}</p>${l.length ? `<p class="mut">${esc(T('ims', { n: names(l) }))}</p>` : ''}<button class="btn main" data-p="${y.i}/0">${icon('play')}${esc(T('playAll'))}</button></section>
        <ul class="ls">${y.t.map((r, i) => row(y, i, `${n(r[0])}. ${esc(surah(r[0]))}${ayat(r)}`, r[4].length ? names(r[4]) : T('unknown'))).join('')}</ul></main>`;
    } else if (w === 's') {
      const s = +v; if (!(s > 0 && s < 115)) return go('');
      h = Kit.head(esc(surah(s)), '#') + `<main><ul class="ls">${D.y.map(y => y.t.map((r, i) => r[0] === s ? row(y, i, esc(yr(y)) + ayat(r), names(r[4]) + (many() ? ' · ' + mosque(y) : '')) : '').join('')).join('')}</ul></main>`;
    } else if (w === 'i') {
      const i = D.im.indexOf(v); if (i < 0) return go('');
      h = Kit.head(esc(im(i)), '#') + `<main>${D.y.map(y => { const t = y.t.map((r, k) => r[4].includes(i) ? row(y, k, `${n(r[0])}. ${esc(surah(r[0]))}${ayat(r)}`, r[4].length > 1 ? names(r[4]) : mosque(y)) : '').join(''); return t ? `<h2 class="yh">${esc(yr(y))}</h2><ul class="ls">${t}</ul>` : ''; }).join('')}</main>`;
    } else {
      const tabs = `<div class="tabs" role="tablist">${['years', 'surahs', 'imams'].map(k => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${esc(T(k))}</button>`).join('')}</div>`;
      let b = '';
      if (tab === 'years') { const g = {}; D.y.forEach(y => (g[y.m] = g[y.m] || []).push(y)); b = Object.keys(g).map(m => `<h2 class="yh">${esc(T(m))}</h2><div class="ys">${g[m].map(y => { const l = yimams(y); return `<a href="#y=${y.i}"><b>${esc(yr(y))}</b><small>${l.length ? esc(names(l)) : ''}</small></a>`; }).join('')}</div>`).join(''); }
      else if (tab === 'surahs') b = `<p class="mut">${esc(T('pickSurah'))}</p><div class="ss">${L().s.map((s, i) => `<a href="#s=${i + 1}"><small>${n(i + 1)}</small><span>${esc(s)}</span></a>`).join('')}</div>`;
      else b = `<input type="search" id="q" placeholder="${esc(T('search'))}" aria-label="${esc(T('search'))}" autocomplete="off"><div class="is">${byImam().map(x => { const y = [...x.y].sort(); return `<a href="#i=${encodeURIComponent(D.im[x.i])}" data-n="${esc(plain(im(x.i) + ' ' + D.im[x.i]))}"><b>${esc(im(x.i))}</b><small><bdi>${n(y[0])}${y.length > 1 ? '-' + n(y[y.length - 1]) : ''}</bdi></small></a>`; }).join('')}</div><p class="mut">${esc(T('note'))}</p>`;
      h = Kit.head(esc(T('app'))) + `<main><p class="lead sub">${esc(T('sub'))}</p><p class="lead">${esc(T('intro'))}</p>${tabs}${b}</main>`;
    }
    $('#app').innerHTML = h + Kit.foot();
  }
  const go = h => { history.replaceState(null, '', location.pathname + location.search + (h ? '#' + h : '')); view(); };

  // ───── المشغّل: القائمة هي ما في الصفحة التي بدأ منها التشغيل ─────
  const find = k => { const p = k.lastIndexOf('/'), y = D.y.find(o => o.i === k.slice(0, p)); return y && { y, i: +k.slice(p + 1), r: y.t[+k.slice(p + 1)] }; };
  const src = (x, b) => D.b[b] + (x.r[6] || x.y.f) + '/' + encodeURIComponent(x.r[5]).replace(/%2F/g, '/');
  function play(k, list) {
    const x = find(k); if (!x) return; const l = list || (Q ? Q.l : [k]);
    Q = { k, x, l, b: 0, on: true, seek: 0 };
    // الاسم قبل بدء التشغيل: مشغّل التطبيق يقرؤه لحظة البدء
    if ('mediaSession' in navigator) try { navigator.mediaSession.metadata = new MediaMetadata({ title: surah(x.r[0]), artist: names(x.r[4]), album: yrT(x.y), artwork: [{ src: '/qiyam/icon-512.png', sizes: '512x512', type: 'image/png' }] }); } catch (e) {}
    bar(); load(); marks();
  }
  function load() { clearTimeout(load.t); au.src = src(Q.x, Q.b); if (Q.seek) au.currentTime = Q.seek; Q.on = true; const p = au.play(); if (p) p.catch(e => { if (e.name === 'NotAllowedError') { Q.on = false; paint(); } }); load.t = setTimeout(() => { if (Q && Q.on && au.readyState < 3) fail(); }, 12000); paint(); }
  function fail() { if (!Q) return; clearTimeout(load.t); Q.seek = au.currentTime || Q.seek; if (Q.b + 1 < D.b.length) { Q.b++; return load(); } Q.on = false; Q.bad = true; au.pause(); paint(); }
  const step = d => { const i = Q.l.indexOf(Q.k) + d; if (Q.l[i]) play(Q.l[i]); };
  function toggle() { if (!Q) return; if (Q.bad) { Q.bad = false; Q.b = 0; return load(); } if (au.paused) { Q.on = true; au.play().catch(() => {}); } else { Q.on = false; au.pause(); } paint(); }
  function close() { clearTimeout(load.t); Q = null; au.pause(); au.removeAttribute('src'); au.load(); $('#bar').innerHTML = ''; document.body.classList.remove('playing'); marks(); }
  function bar() {
    const x = Q.x, i = Q.l.indexOf(Q.k); document.body.classList.add('playing');
    $('#bar').innerHTML = `<div class="play" role="region"><input type="range" id="sk" min="0" max="${x.r[3]}" value="0" step="1" aria-label="${esc(surah(x.r[0]))}"><div class="nm"><b>${esc(surah(x.r[0]))}${ayat(x.r)}</b><small id="sb"></small></div>
      <div class="ct"><button class="ib" data-c="prev" aria-label="${esc(T('prev'))}"${i > 0 ? '' : ' disabled'}>${icon('prev', 'flip')}</button><button class="ib big" data-c="play"></button><button class="ib" data-c="next" aria-label="${esc(T('next'))}"${Q.l[i + 1] ? '' : ' disabled'}>${icon('next', 'flip')}</button><a class="ib" href="${esc(src(x, 0))}" download aria-label="${esc(T('dl'))}">${icon('down')}</a><button class="ib" data-c="x" aria-label="${esc(T('close'))}">${icon('x')}</button></div></div>`;
  }
  function paint() {
    const b = $('#bar [data-c=play]'); if (!b || !Q) return; const wait = Q.on && au.readyState < 3;
    b.innerHTML = icon(Q.on ? 'pause' : 'play'); b.setAttribute('aria-label', T(Q.on ? 'pause' : 'play')); b.classList.toggle('load', wait);
    $('#sb').textContent = Q.bad ? T('fail') : `${time(au.currentTime || 0)} / ${time(Q.x.r[3])} · ${yr(Q.x.y)} · ${names(Q.x.r[4])}`; if (!dragging) $('#sk').value = au.currentTime || 0; marks();
  }
  let mk = ''; function marks() { const s = Q ? Q.k + Q.on : ''; if (s === mk) return; mk = s; $$('.ls button').forEach(b => { const on = Q && b.dataset.p === Q.k; b.classList.toggle('on', !!on); $('.pl', b).innerHTML = icon(on && Q.on ? 'pause' : 'play'); }); }

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.tab) { tab = d.tab; Kit.set('tab', tab); view(); $(`[data-tab=${tab}]`).focus(); }
    else if (d.p) { if (Q && Q.k === d.p) return toggle(); mk = ''; play(d.p, $$('.ls button').map(x => x.dataset.p)); }
    else if (d.c === 'play') toggle(); else if (d.c === 'x') close(); else if (d.c) step(d.c === 'next' ? 1 : -1);
  });
  document.addEventListener('input', e => { if (e.target.id === 'q') { const q = plain(e.target.value.trim()); $$('.is a').forEach(a => { a.hidden = !a.dataset.n.includes(q); }); } if (e.target.id === 'sk') { dragging = true; } });
  document.addEventListener('change', e => { if (e.target.id === 'sk') { dragging = false; au.currentTime = +e.target.value; } });
  // داخل التطبيق: المشغّل انتقل وحده لتلاوة أخرى (من الإشعار أو السيارة أو في الخلفية)، فالشريط يتبعه بلا إعادة تشغيل
  addEventListener('trtel:native', e => {
    const n = e.detail && e.detail.k; if (!n || !D || (Q && (Q.x.r[6] || Q.x.y.f) + '/' + Q.x.r[5] === n)) return;
    for (const y of D.y) { const i = y.t.findIndex(r => (r[6] || y.f) + '/' + r[5] === n); if (i < 0) continue;
      const k = y.i + '/' + i; clearTimeout(load.t); Q = { k, x: find(k), l: Q && Q.l.includes(k) ? Q.l : y.t.map((_, j) => y.i + '/' + j), b: 0, on: !au.paused, seek: 0 }; bar(); paint(); return; }
  });
  addEventListener('hashchange', () => { mk = ''; view(); scrollTo(0, 0); });
  Kit.start('tarawih', async again => {
    if (!D) {
      const M = await json('/mushaf/meta.json'); D = await json('/tarawih/data.json'); M.surahs.forEach((s, i) => { FULL[i + 1] = s[2]; }); tab = Kit.get('tab', 'years'); if (!['years', 'surahs', 'imams'].includes(tab)) tab = 'years';
      au = document.createElement('audio'); au.preload = 'none'; document.body.append(au);
      for (const v of ['playing', 'waiting', 'timeupdate', 'pause']) au.addEventListener(v, () => { if (!Q) return; if (v === 'playing') { clearTimeout(load.t); Q.on = true; Q.bad = false; } if (v === 'pause' && Q.on && !au.ended && au.readyState > 2 && !au.seeking) Q.on = false; paint(); });
      au.addEventListener('ended', () => { if (Q && Q.l[Q.l.indexOf(Q.k) + 1]) step(1); else if (Q) { Q.on = false; paint(); } });
      au.addEventListener('error', () => { if (Q && au.getAttribute('src')) fail(); });
      if ('mediaSession' in navigator) try { const a = (k, f) => navigator.mediaSession.setActionHandler(k, f); a('play', toggle); a('pause', toggle); a('nexttrack', () => Q && step(1)); a('previoustrack', () => Q && step(-1)); a('seekto', x => { au.currentTime = x.seekTime; }); } catch (e) {}
    }
    view(); if (again && Q) { bar(); paint(); }
  }, { at: 'qiyam' });
})();
