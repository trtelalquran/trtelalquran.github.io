/* صفحة رمضان (ramadan.html بكل لغة، تُبنى من build_seo_pages.py): الإمساكية من حاسبة الصلاة نفسها (core.js) على الجهاز،
   وأول الشهر من أم القرى أو من app/moon.json (الرؤية في المملكة)، ويغيّره الزائر حسب بلده. النصوص والأسماء من window.RAM. */
(function () {
  'use strict';
  const R = window.RAM, C = window.TrtelPrayerCore, V = window.TrtelEvents, DAY = V.DAY, $ = id => document.getElementById(id);
  const AR = R.lang === 'ar', KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const read = k => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const devTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } };

  /* إعدادات أوقات الصلاة نفسها إن كان الزائر ضبطها. ومن لم يضبطها تُحفظ مدينته في مفتاح الصفحة وحده:
     وجود المفتاح prayer يغيّر الثيم الافتراضي وتبويب الصلاة في الموقع */
  let own = read('trtel:ram') || {}, P = read('prayer');
  const TZ0 = {
    'Asia/Riyadh': ['مكة المكرمة', 'Makkah', 'SA', 21.4225, 39.8262], 'Asia/Dubai': ['دبي', 'Dubai', 'AE', 25.0772, 55.3093], 'Asia/Kuwait': ['الكويت', 'Kuwait City', 'KW', 29.3697, 47.9783],
    'Asia/Qatar': ['الدوحة', 'Doha', 'QA', 25.2854, 51.531], 'Asia/Bahrain': ['المنامة', 'Manama', 'BH', 26.2279, 50.5857], 'Asia/Muscat': ['مسقط', 'Muscat', 'OM', 23.5841, 58.4078],
    'Africa/Cairo': ['القاهرة', 'Cairo', 'EG', 30.0626, 31.2497], 'Asia/Amman': ['عمّان', 'Amman', 'JO', 31.9552, 35.945], 'Asia/Baghdad': ['بغداد', 'Baghdad', 'IQ', 33.3406, 44.4009],
    'Europe/Istanbul': ['إسطنبول', 'Istanbul', 'TR', 41.0138, 28.9497], 'Asia/Karachi': ['كراتشي', 'Karachi', 'PK', 24.8608, 67.0104], 'Asia/Jakarta': ['جاكرتا', 'Jakarta', 'ID', -6.2146, 106.8451],
    'Europe/London': ['لندن', 'London', 'GB', 51.5085, -0.1257], 'Africa/Casablanca': ['الدار البيضاء', 'Casablanca', 'MA', 33.5883, -7.6114], 'Africa/Algiers': ['الجزائر', 'Algiers', 'DZ', 36.7323, 3.0875]
  };
  function city() {
    const c = (P && P.city) || own.city;
    if (c && isFinite(c.lat)) return c;
    const z = devTz(), x = TZ0[z] || TZ0['Asia/Riyadh'];
    return { ar: x[0], en: x[1], cc: x[2], lat: x[3], lng: x[4], tz: TZ0[z] ? z : 'Asia/Riyadh' };
  }
  const cname = c => (AR && c.ar) || c.en || c.ar || '';
  function setCity(c) {
    P = read('prayer');
    if (P) { P.city = c; write('prayer', P); } else { own.city = c; write('trtel:ram', own); }
    draw();
  }
  function is24() {
    const h = P && P.h24;
    if (h != null && h !== 'auto') return !!+h;
    try { if (window.TrtelNative && TrtelNative.is24h) return !!TrtelNative.is24h(); } catch (e) {}
    try { return /^h2/.test(new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hourCycle || ''); } catch (e) { return false; }
  }

  /* ---------- السنة وأول الشهر ---------- */
  let moon = {}, hy = R.y, off = 0;
  const uq = y => V.uqStart(y, 9), len = y => V.uqStart(y, 10) - V.uqStart(y, 9);
  const today = () => V.civil(Date.now(), city().tz);
  function seen(y) {
    const o = moon[y + '-09'], s = o && o.start ? String(o.start).split('-').map(Number) : null;
    if (!s) return null;
    const d = Math.floor(Date.UTC(s[0], s[1] - 1, s[2]) / DAY); return Math.abs(d - uq(y)) <= 2 ? d : null;
  }
  function start() {   // اختيار الزائر، ثم إعلان الرؤية أو أم القرى مع تعديل التاريخ الهجري في إعداداته
    if (own.s && own.s[hy]) return own.s[hy];
    const s = seen(hy); return (s == null ? uq(hy) : s) - Math.max(-2, Math.min(2, Math.round(+(P && P.hijri) || 0)));
  }
  function pickYear() {
    const t = today(); hy = V.hijriOf(t)[0];
    if (t - start() >= 30) hy++;
  }

  /* ---------- التواريخ بأسماء الموقع (i18n/dates.json) لا من المتصفح ---------- */
  const dm = d => { const u = new Date(d * DAY); return R.g.replace('{d}', u.getUTCDate()).replace('{m}', R.gm[u.getUTCMonth()]); };
  const wd = d => R.w[new Date(d * DAY).getUTCDay()];
  const iso = d => new Date(d * DAY).toISOString().slice(0, 10);

  /* أيام الشهر بمواقيتها: للجدول وصيغ الطباعة وبطاقة المشاركة (ramadan_cal.js) */
  function now() {
    const c = city(), s = start(), H = is24();
    const pl = { lat: c.lat, lng: c.lng, ramadan: true, method: P && P.method && C.METHODS[P.method] ? P.method : (C.BY_CC[c.cc] || 'mwl'),
      hanafi: P && P.asr === 'hanafi' || (!P || !P.asr || P.asr === 'auto') && !!C.HANAFI_CC[c.cc] };
    let f; try { f = new Intl.DateTimeFormat((AR ? 'ar' : R.loc) + '-u-nu-latn', { timeZone: c.tz, hour: H ? '2-digit' : 'numeric', minute: '2-digit', hourCycle: H ? 'h23' : 'h12' }); } catch (e) { f = null; }
    const tm = ms => isNaN(ms) ? '–' : !f ? '' : f.formatToParts(new Date(ms)).filter(x => x.type !== 'dayPeriod').map(x => x.value).join('').replace(/[^\d:.٫h]/g, '').trim();
    const days = [];
    for (let i = 0; i < 30; i++) {
      const d = s + i, u = new Date(d * DAY), T = C.times(pl, u.getUTCFullYear(), u.getUTCMonth() + 1, u.getUTCDate());
      days.push({ n: i + 1, d, w: wd(d), wi: u.getUTCDay(), g: dm(d), y: u.getUTCFullYear(), t: KEYS.map(k => tm(T[k])) });
    }
    return { y: hy, len: len(hy), start: s, city: cname(c), gy: days[29].y, days };
  }

  function draw() {
    const c = city(), t = today(), M = now(), s = M.start, L = M.len;
    $('imB').innerHTML = M.days.map((x, i) => '<tr' + (x.d === t ? ' class="on" aria-current="date"' : '') + '><th scope="row"><button type="button" class="shd" value="' + x.n + '" aria-label="' + esc(R.t.share + ' ' + R.t.day + ' ' + x.n) + '"><svg viewBox="0 0 24 24"><circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/></svg></button><b>' + x.n + '</b><small>' + esc(x.w) + ' <br>' + esc(x.g) + (i === 29 && L === 29 ? ' <br><i>' + esc(R.t.im30) + '</i>' : '') + '</small></th>' +
      x.t.map((v, k) => '<td' + (k === 0 || k === 4 ? ' class="k"' : '') + '>' + v + '</td>').join('') + '</tr>').join('');
    $('imC').textContent = cname(c); $('imP').textContent = cname(c) + ' · trtel.vip';
    if (hy !== R.y) document.querySelector('h1').textContent = R.t.h1.replace('{y}', hy);
    const b = uq(hy); $('imS').innerHTML = [-2, -1, 0, 1, 2].map(x => '<option value="' + (b + x) + '"' + (b + x === s ? ' selected' : '') + '>' + esc(wd(b + x) + ' ' + dm(b + x)) + '</option>').join('');
    khatma(s, t); tick();
  }

  /* ---------- الباقي: أيام قبل رمضان، وعدّاد الإفطار والفجر فيه ---------- */
  let T0 = null;
  function tick() {
    const c = city(), s = start(), now = Date.now(), t = V.civil(now, c.tz), n = t - s + 1, box = $('ramN');
    if (n < 1) { const x = R.t.before.replace('{n}', s - t); if (box.textContent !== x) box.textContent = x; box.hidden = false; return; }
    if (n > len(hy)) { box.hidden = true; return; }
    if (!T0 || T0.t !== t || T0.c !== c.lat + ',' + c.lng) {
      const g = d => { const u = new Date(d * DAY); return C.times({ lat: c.lat, lng: c.lng, ramadan: true, method: P && P.method && C.METHODS[P.method] ? P.method : (C.BY_CC[c.cc] || 'mwl') }, u.getUTCFullYear(), u.getUTCMonth() + 1, u.getUTCDate()); };
      T0 = { t, c: c.lat + ',' + c.lng, a: g(t), b: g(t + 1) };
      box.innerHTML = '<b></b><span></span> <span class="cd" dir="ltr"></span>';
    }
    const k = now < T0.a.fajr ? ['toFajr', T0.a.fajr] : now < T0.a.maghrib ? ['toIftar', T0.a.maghrib] : ['toFajr', T0.b.fajr];
    const x = Math.max(0, Math.ceil((k[1] - now) / 1000)), p = v => String(v).padStart(2, '0'), q = box.children;
    q[0].textContent = R.t.today.replace('{n}', n);
    q[1].textContent = isNaN(x) ? '' : R.t[k[0]]; q[2].textContent = isNaN(x) ? '' : Math.floor(x / 3600) + ':' + p(Math.floor(x / 60) % 60) + ':' + p(x % 60);
    box.hidden = false;
  }

  /* ---------- جدول الختمة: أجزاء كاملة، n ختمات = n أجزاء كل يوم ---------- */
  let kn = 1;
  function khatma(s, t) {
    let h = '';
    for (let d = 1; d <= 30; d++) {
      const a = ((d - 1) * kn) % 30, j = R.j[a];
      h += '<a href="mushaf.html#s=' + j[0] + '&amp;a=' + j[1] + '"' + (s + d - 1 === t ? ' class="on"' : '') + '><b>' + esc(R.t.day) + ' ' + d + '</b><span>' + esc(R.juz) + ' ' + (kn > 1 ? '<bdi dir="ltr">' + (a + 1) + '-' + (a + kn) + '</bdi>' : a + 1) +
        '</span><small>' + esc(R.t.khPg) + ' ' + j[2] + '</small></a>';
    }
    $('khB').innerHTML = h;
    document.querySelectorAll('#khN button').forEach(b => b.setAttribute('aria-pressed', +b.value === kn));
    const go = $('khGo'); if (go) go.href = go.dataset.h + '?d=30&n=' + kn + '&s=' + iso(s) + '&lang=' + R.lang;
  }
  $('khN').onclick = e => { const b = e.target.closest('button'); if (!b) return; kn = +b.value; khatma(start(), today()); };

  /* ---------- اختيار المدينة ---------- */
  const dlg = $('cty'), inp = dlg.querySelector('input'), ul = dlg.querySelector('ul'), here = dlg.querySelector('.here');
  const fold = s => String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u0652\u0640'`’‘-]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
  let D = null, CN = null;
  const load = () => D ? Promise.resolve(D) : fetch(R.up + 'prayer/cities.json').then(r => r.json()).then(d => { d.c.forEach(c => { c[6] = fold(c[0] + ' ' + c[1]); }); return (D = d); });
  const country = cc => { try { CN = CN || new Intl.DisplayNames([AR ? 'ar' : R.loc], { type: 'region' }); return CN.of(cc) || cc; } catch (e) { return cc; } };
  function list() {
    if (!D) return;
    const q = fold(inp.value), o = [], w = i => D.c[i][6].split(' ').some(x => x.startsWith(q)) ? 1 : 0;
    for (let i = 0; i < D.c.length && o.length < 60; i++) if (!q || D.c[i][6].includes(q)) o.push(i);
    if (q) o.sort((a, b) => w(b) - w(a));
    ul.innerHTML = o.length ? o.map(i => '<li><button type="button" value="' + i + '"><span>' + esc((AR && D.c[i][0]) || D.c[i][1] || D.c[i][0]) + '</span><small>' + esc(country(D.c[i][2])) + '</small></button></li>').join('') : '<li><small>' + esc(R.t.none) + '</small></li>';
  }
  let ctyDone = null;
  const shut = () => { if (dlg.hidden) return; dlg.hidden = true; ctyDone(); $('imCb').focus(); };
  $('imCb').onclick = () => { dlg.hidden = false; ctyDone = R.over(shut); inp.value = ''; inp.focus(); load().then(list).catch(() => {}); };
  inp.oninput = list;
  dlg.onclick = e => {
    if (e.target === dlg) return shut();
    const b = e.target.closest('li button'); if (!b) return;
    const c = D.c[+b.value]; setCity({ ar: c[0], en: c[1], cc: c[2], lat: c[3], lng: c[4], tz: D.tz[c[5]] }); shut();
  };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !dlg.hidden) shut(); });
  here.onclick = () => {
    const s = here.querySelector('span'), fail = () => { s.textContent = R.t.locFail; setTimeout(() => { s.textContent = R.t.here; }, 2500); };
    if (!navigator.geolocation) return fail();
    navigator.geolocation.getCurrentPosition(p => {
      const la = p.coords.latitude, lo = p.coords.longitude;
      load().then(d => {
        let best = null, bd = 1e9;
        d.c.forEach(c => { const x = (c[4] - lo) * Math.cos(la * Math.PI / 180), y = c[3] - la, q = x * x + y * y; if (q < bd) { bd = q; best = c; } });
        const near = best && Math.sqrt(bd) * 111 < 150;
        setCity({ ar: near ? best[0] : '', en: near ? best[1] : la.toFixed(2) + ', ' + lo.toFixed(2), cc: best ? best[2] : '', lat: +la.toFixed(4), lng: +lo.toFixed(4), tz: devTz(), gps: true }); shut();
      }).catch(fail);
    }, fail, { maximumAge: 600000, timeout: 15000 });
  };

  $('imS').onchange = e => {
    const v = +e.target.value; own.s = {};
    const s = seen(hy); if (v !== (s == null ? uq(hy) : s) || (P && +P.hijri)) own.s[hy] = v;
    write('trtel:ram', own); draw();
  };
  /* الأقسام مطوية: الصفحة بطاقات، وكل قسم يُفتح وحده برابطه (#im) فيكون الرجوع بالزر أو بالسحب أو بزر المتصفح واحدًا (2026-12-29).
     والنافذة المفتوحة (بطاقة المشاركة، معاينة الطباعة، المدينة) خطوة بعلامة ~ فيغلقها الرجوع وتبقى في قسمها */
  const root = document.documentElement, sec = [...document.querySelectorAll('.rs')], bar = $('rvB');
  let ov = null, homeY = 0, dep = 0, cur = '';
  const frag = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return ''; } };
  R.over = shut => { ov = shut; location.hash = frag() + '~'; return () => { if (ov === shut) { ov = null; history.back(); } }; };
  function route() {
    let h = frag();
    if (h.endsWith('~')) { if (ov) return; h = h.slice(0, -1); history.replaceState({ r: dep }, '', '#' + h); }
    if (ov) { const f = ov; ov = null; f(); }
    const x = h && $(h), s = x && x.closest('.rs'), id = s ? s.id : '';
    if (id === cur && root.dataset.r != null) return;
    if (!cur) homeY = scrollY;
    cur = id; root.dataset.r = id; sec.forEach(e => e.classList.toggle('on', e === s));
    if (s) bar.querySelector('b').textContent = s.querySelector('h2,h3').textContent;
    scrollTo(0, id ? 0 : homeY); if (x && x !== s) x.scrollIntoView();
  }
  try { history.scrollRestoration = 'manual'; } catch (e) {}
  const mark = n => { const s = history.state; if (s && s.r != null) dep = s.r; else history.replaceState({ r: dep = n }, ''); };   // عمق الخطوة داخل الصفحة
  mark(0);
  bar.querySelector('button').onclick = () => { if (dep > 0) return history.back(); history.replaceState({ r: 0 }, '', '#' + ($(cur) && $(cur).dataset.up || '')); route(); };
  addEventListener('hashchange', () => { mark(dep + 1); route(); });

  /* صيغ الطباعة وبطاقات المشاركة في ملف يُحمَّل عند أول ضغطة. الطباعة لا تعمل داخل التطبيق فتُخفى صيغها فيه */
  R.now = now;
  let cal = null;
  const need = () => cal || (cal = new Promise((ok, no) => { const x = document.createElement('script'); x.src = R.up + 'prayer/ramadan_cal.js?v=' + R.cv; x.onload = () => ok(window.RamCal); x.onerror = () => { cal = null; no(); }; document.head.appendChild(x); }));
  if (window.TrtelNative) document.querySelectorAll('#pr,.mn a[href="#pr"]').forEach(e => e.remove()); else $('imF').onclick = e => { const b = e.target.closest('button'); if (b) need().then(x => x.open(b.value)).catch(() => {}); };
  $('imB').onclick = e => { const h = e.target.closest('th'), b = h && h.querySelector('.shd'); if (b) need().then(x => x.share(+b.value)).catch(() => {}); };
  $('imSh').onclick = () => { const n = today() - start() + 1; need().then(x => x.share(n >= 1 && n <= 30 ? n : 1)).catch(() => {}); };

  /* زر مشاركة لكل آية وحديث وذكر: النص ومعناه وتخريجه من البطاقة نفسها كما هي */
  const tx = (e, q) => { const x = e.querySelector(q); return x ? x.textContent.replace(/\s+/g, ' ').trim() : ''; };
  const item = e => {
    const m = e.querySelector('.m'), x = e.querySelector('details div'), sm = e.querySelector('small').cloneNode(true), vr = !!sm.querySelector('a[href^="mushaf"]');
    sm.querySelectorAll('.n,a[rel]').forEach(y => y.remove());
    const rf = sm.textContent.replace(/[\s·]+$/, '').trim();
    return { k: vr ? 'q' : 'h', a: tx(e, '.a'), m: m ? tx(e, '.m') : x ? [...x.children].filter(y => y.tagName === 'P').map(y => y.textContent.trim()).join(' ') : '', md: m && m.getAttribute('dir') || '', r: vr ? '[' + rf + ']' : rf };
  };
  document.querySelectorAll('.rs .dk').forEach(e => { const b = document.createElement('button'); b.type = 'button'; b.className = 'shx'; b.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/></svg>' + esc(R.t.share);
    b.onclick = () => { const s = e.closest('.rs'), l = [...s.querySelectorAll('.dk')]; need().then(x => x.shareText(l.map(item), l.indexOf(e), s.querySelector('h2,h3').textContent)).catch(() => {}); }; e.appendChild(b); });

  function init() { pickYear(); draw(); }
  init(); route();
  fetch(R.up + 'app/moon.json').then(r => r.json()).then(d => { if (d && d.m && Object.keys(d.m).length) { moon = d.m; init(); } }).catch(() => {});
  /* العدّاد كل ثانية في رمضان فقط والصفحة ظاهرة؛ وعند العودة إليها يُعاد الرسم إن تغيّر اليوم أو المدينة */
  let last = '';
  const sig = () => { P = read('prayer'); own = read('trtel:ram') || {}; return today() + JSON.stringify([city(), P && [P.method, P.asr, P.h24, P.hijri], own.s]); };
  last = sig();
  setInterval(() => { if (!document.hidden && $('ramN').children.length) { if (today() !== parseInt(last, 10)) { last = sig(); init(); } else tick(); } }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; const x = sig(); if (x !== last) { last = x; init(); } else tick(); });
})();
