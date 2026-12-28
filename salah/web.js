/* نسخة الويب من «أول خطوة» (2026-12-24): تؤدي في المتصفح ما تؤديه شاشات أندرويد في التطبيق (MainActivity وPrayer وPrayerActivity وCityActivity).
   الحساب بملف core.js نفسه في موقع ترتيل، وكل الحفظ على الجهاز (localStorage)، بلا أي طلب خارج مجلد التطبيق. */
(() => {
  'use strict';
  const store = {
    get: (k, d) => { try { const v = localStorage.getItem('fs.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem('fs.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const DAY = 864e5, SINCE = 30 * 6e4, KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const SITE = 'https://trtel.vip/';
  let LOOK = 'salah';   // مظهر التطبيق الظاهر، يرسله app.js
  // تقاويم ترتيل المعتمدة بترتيبها (كما في Prayer.kt)؛ غير العربية تعرض الإنجليزي
  const METHODS = [['umm', 'أم القرى (السعودية)', 'Umm al-Qura (Saudi Arabia)'], ['mwl', 'رابطة العالم الإسلامي', 'Muslim World League'], ['egypt', 'الهيئة المصرية للمساحة', 'Egyptian General Authority'],
    ['karachi', 'جامعة العلوم الإسلامية بكراتشي', 'University of Islamic Sciences, Karachi'], ['dubai', 'دبي', 'Dubai'], ['kuwait', 'الكويت', 'Kuwait'], ['qatar', 'قطر', 'Qatar'],
    ['singapore', 'سنغافورة وماليزيا وإندونيسيا', 'Singapore, Malaysia and Indonesia'], ['turkey', 'رئاسة الشؤون الدينية التركية', 'Diyanet (Türkiye)'], ['isna', 'أمريكا الشمالية', 'North America (ISNA)'],
    ['algeria', 'الجزائر', 'Algeria'], ['morocco', 'المغرب', 'Morocco'], ['tunisia', 'تونس', 'Tunisia'], ['jordan', 'الأردن', 'Jordan'], ['france', 'فرنسا', 'France']];

  let A = null, STR = null, S = {}, L = 'ar', CITIES = null, deferred = null;
  const t = (k, x) => (S[k] || k).replace('%s', x || '');

  // ---------- المدينة والحساب ----------
  const cname = (c) => (L === 'ar' && c.ar ? c.ar : c.en || c.ar);
  let guess = null;
  function city() {
    const c = store.get('city', null);
    if (c && c.tz) return c;
    if (guess) return guess;
    // أول مدينة في منطقة الجهاز الزمنية، ومكة المكرمة للسعودية وعند التعذّر
    let z = ''; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
    const makkah = CITIES.find((x) => x.en === 'Makkah');
    return (guess = z === makkah.tz ? makkah : CITIES.find((x) => x.tz === z) || makkah);
  }
  const fcache = {};
  function fmt(loc, tz, o) { const k = loc + tz + JSON.stringify(o); return (fcache[k] = fcache[k] || new Intl.DateTimeFormat(loc, Object.assign({ timeZone: tz }, o))); }
  function nums(cal, tz, ms) { const r = {}; for (const p of fmt('en-u-nu-latn-ca-' + cal, tz, { year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(ms)) if (/^(year|month|day)$/.test(p.type)) r[p.type] = parseInt(p.value, 10); return r; }
  const G = 'gregory', H = 'islamic-umalqura';
  const method = () => store.get('method', 'auto');
  const hj = () => Math.max(-2, Math.min(2, store.get('hj', 0) | 0));
  function day(c, ms) {
    const P = window.TrtelPrayerCore, g = nums(G, c.tz, ms), m = method();
    const o = P.times({ lat: c.lat, lng: c.lng, method: P.METHODS[m] ? m : P.BY_CC[c.cc] || 'mwl', hanafi: !!P.HANAFI_CC[c.cc], ramadan: nums(H, c.tz, ms).month === 9 }, g.year, g.month, g.day);
    return KEYS.map((k) => o[k]);
  }
  // العدّاد: القادم، أو «مضى» نصف ساعة بعد دخول الوقت (كما في Prayer.count)
  function count(c, now) {
    let past = null;
    for (let d = -1; d <= 2; d++) {
      const a = day(c, now + d * DAY);
      for (let i = 0; i < 6; i++) {
        if (isNaN(a[i])) continue;
        if (a[i] <= now && now < a[i] + SINCE) past = { i, at: a[i], past: true, change: a[i] + SINCE };
        else if (a[i] > now) return past ? Object.assign(past, { change: Math.min(past.change, a[i]) }) : { i, at: a[i], past: false, change: a[i] };
      }
    }
    return past;
  }
  function shown(c, now) { const a = day(c, now); return !isNaN(a[5]) && now >= a[5] + SINCE ? day(c, now + DAY) : a; }

  // ---------- العرض ----------
  // الأرقام: العربية 0-9 دائمًا، وبقية اللغات بأرقامها المعتادة
  const loc = () => (L === 'ar' ? 'ar-u-nu-latn' : L);
  let digits = null;
  const num = (s) => { if (!digits) { const f = new Intl.NumberFormat(loc(), { useGrouping: false }); digits = [...'0123456789'].map((d) => f.format(+d)); } return String(s).replace(/\d/g, (d) => digits[d]); };
  const p2 = (n) => String(n).padStart(2, '0');
  // 12 أو 24 ساعة حسب إعداد جهاز المستخدم
  let H24 = false; try { H24 = /^h2/.test(new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hourCycle || ''); } catch (e) {}
  function clock(c, ms) {
    if (isNaN(ms)) return '–';
    const r = {}; for (const p of fmt('en-u-nu-latn', c.tz, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(ms)) r[p.type] = +p.value;
    return num(H24 ? p2(r.hour) + ':' + p2(r.minute) : (r.hour % 12 || 12) + ':' + p2(r.minute));
  }
  const hms = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return num(Math.floor(s / 3600) + ':' + p2(Math.floor(s / 60) % 60) + ':' + p2(s % 60)); };
  // رمز العصر: للهجري بكل لغة (والبنغالي في ICU خاطئ)، وللميلادي بالعربية فقط
  const cal = (x) => loc() + (L === 'ar' ? '-ca-' : '-u-ca-') + x;
  const hijri = (tz, o, ms) => fmt(cal(H), tz, o).format(ms).replace('যুগ', 'হিজরি');
  const greg = (tz, o, ms) => fmt(cal(G), tz, L === 'ar' && o.year ? Object.assign({ era: 'short' }, o) : o).format(ms);
  const title = (i, past) => t(!past ? (i === 1 ? 'pr_until_sun' : 'pr_until') : i === 1 ? 'pr_since_sun' : 'pr_since', t('pr_' + KEYS[i]));
  const PREV = '<svg viewBox="0 0 24 24"><path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const NEXT = '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const step = (d, attr) => `<button class="icon-btn flip" ${attr}="${d}" aria-label="${esc(t(d < 0 ? 'prev' : 'next'))}">${d < 0 ? PREV : NEXT}</button>`;

  let off = 0, month = false, mon = 0, tap = -1, tapEnd = 0, timer = 0;
  function prayer() {
    clearInterval(timer);
    A.setBar(t('pr_h'), true);
    const c = city(), now = Date.now(), at = now + off * DAY, a = day(c, at), n = count(c, now);
    const own = tap >= 0 && !isNaN(a[tap]), i = own ? tap : n && n.i, target = own ? a[tap] : n && n.at, past = own ? target <= now : n && n.past;
    const Y = { day: 'numeric', month: 'long', year: 'numeric' };
    A.view.innerHTML = `<p class="pw-city">${esc(cname(c))}</p>
      <div class="pw">${n ? `<div class="pw-t">${esc(title(i, past))}</div><div class="pw-c" id="pw-c" dir="ltr"></div>` : ''}
        <div class="pw-d">${step(-1, 'data-day')}<button class="pw-n" data-day="0"><b>${esc(greg(c.tz, { weekday: 'long' }, at))}</b><span>${esc(hijri(c.tz, Object.assign({ era: 'short' }, Y), at + hj() * DAY))}</span><span>${esc(greg(c.tz, Y, at))}</span></button>${step(1, 'data-day')}</div>
        ${a.map((ms, k) => `<button class="pw-r${n && ms === n.at ? ' on' : ''}${k === 1 ? ' sun' : ''}${own && tap === k ? ' tap' : ''}" data-t="${k}"><span>${esc(t('pr_' + KEYS[k]))}</span><b>${clock(c, ms)}</b></button>`).join('')}</div>
      <p class="pw-note">${esc(t('pr_note'))}</p>
      <button class="btn ghost pw-m" data-month="1" aria-expanded="${month}">${esc(t('pr_month'))}</button>${month ? table(c, now) : ''}`;
    const el = document.getElementById('pw-c');
    const tick = () => {
      if (!document.body.contains(el)) return clearInterval(timer);
      const x = Date.now(), d = target - x;
      if (own ? x > tapEnd || (d < 0) !== past : x >= n.change) { if (own && x > tapEnd) tap = -1; return prayer(); }
      el.textContent = hms(Math.abs(d));
    };
    if (el) { tick(); timer = setInterval(tick, 1000); }
  }
  // جدول الشهر: الهجري (أم القرى) هو الأصل والميلادي لمن يختاره
  function table(c, now) {
    const hij = store.get('mcal', 0) === 0, adj = hj() * DAY, sh = hij ? adj : 0, K = hij ? H : G;
    const MY = { month: 'long', year: 'numeric' }, hh = (ms) => hijri(c.tz, Object.assign({ era: 'short' }, MY), ms), gh = (ms) => greg(c.tz, MY, ms);
    // ظهر اليوم الحقيقي في المدينة تقريبًا، فلا يقفز يوم عند تغيّر التوقيت
    const g = nums(G, c.tz, now); let ms = Date.UTC(g.year, g.month - 1, g.day, 12) - Math.round(c.lng / 15) * 36e5;
    const D = (x) => nums(K, c.tz, x + sh).day, today = ms;
    ms -= (D(ms) - 1) * DAY;
    for (let k = 0; k < Math.abs(mon); k++) { if (mon > 0) { ms += 27 * DAY; while (D(ms) !== 1) ms += DAY; } else { ms -= DAY; ms -= (D(ms) - 1) * DAY; } }
    let rows = '';
    for (let x = ms, k = 0; k < 31 && (k === 0 || D(x) !== 1); k++, x += DAY) {
      const a = day(c, x);
      rows += `<tr class="${x === today ? 'on' : ''}"><th>${esc(greg(c.tz, { weekday: 'short' }, x))} ${num(D(x))}</th>${a.map((v) => `<td>${clock(c, v)}</td>`).join('')}</tr>`;
    }
    return `<div class="seg pw-k"><button data-cal="0" class="${hij ? 'on' : ''}">${esc(hh(now + adj))}</button><button data-cal="1" class="${hij ? '' : 'on'}">${esc(gh(now))}</button></div>
      <div class="pw pw-tb"><div class="pw-d">${step(-1, 'data-mon')}<button class="pw-n" data-mon="0"><b>${esc((hij ? hh : gh)(ms + sh))}</b></button>${step(1, 'data-mon')}</div>
      <table><tr><th></th>${KEYS.map((k) => `<th>${esc(t('pr_' + k))}</th>`).join('')}</tr>${rows}</table></div>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-day],[data-t],[data-month],[data-cal],[data-mon],[data-city]'); if (!b) return;
    const v = b.dataset, y = window.scrollY;
    if (v.day) { off = +v.day ? off + +v.day : 0; tap = -1; }
    else if (v.t) { tap = tap === +v.t ? -1 : +v.t; tapEnd = Date.now() + 6e4; }
    else if (v.month) { month = !month; mon = 0; }
    else if (v.cal) { store.set('mcal', +v.cal); mon = 0; }
    else if (v.mon) mon = +v.mon ? mon + +v.mon : 0;
    else if (v.city) { store.set('city', CITIES[+v.city]); return history.back(); }
    prayer(); window.scrollTo(0, y);
  });

  // ---------- اختيار المدينة ----------
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  function pickCity() {
    A.setBar(t('pr_city'), true);
    A.view.innerHTML = `<input id="pw-q" class="pw-q" type="search" autocomplete="off" placeholder="${esc(t('pr_search'))}" aria-label="${esc(t('pr_search'))}"><div id="pw-l" class="pw-l"></div>`;
    const q = document.getElementById('pw-q'), out = document.getElementById('pw-l');
    const keys = CITIES.map((c) => norm(c.ar) + ' ' + norm(c.en));
    q.oninput = () => {
      const s = norm(q.value.trim());
      const hit = s.length < 2 ? [] : keys.map((k, i) => [k.startsWith(s) || k.includes(' ' + s) ? 0 : 1, i, k]).filter((x) => x[2].includes(s)).sort((x, y) => x[0] - y[0] || x[1] - y[1]).slice(0, 50);
      out.innerHTML = hit.map((x) => `<button data-city="${x[1]}">${esc(cname(CITIES[x[1]]))}  ·  ${esc(CITIES[x[1]].cc)}</button>`).join('') || (s.length < 2 ? '' : `<p>${esc(t('pr_none'))}</p>`);
    };
    q.focus();
  }

  // ---------- التثبيت على الشاشة الرئيسية (نصوصه المعتمدة من موقع ترتيل) ----------
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; });
  const alone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function install() {
    if (alone() || !(ios || deferred || /Android/.test(navigator.userAgent))) return '';
    if (deferred) return `<button class="btn ghost pw-m" id="pw-inst">${esc(t('instH'))}</button>`;
    const K = (h) => `<b class="key">${h}</b>`, f = (k, o) => esc(t(k)).replace(/\{(\w+)\}/g, (m, x) => K(o[x]));
    const share = '<svg viewBox="0 0 24 24"><path d="M12 15V3.500M8 7l4-4 4 4M7 11H5.500v9.500h13V11H17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const steps = ios ? [f('instIos1', { share }), f('instIos2', { add: esc(t('instIosA')) }), f('instIos3', { ok: esc(t('instAdd')) })]
      : [f('instAnd1', { dots: '⋮' }), f('instAnd2', { add: esc(t('instAndA')) }), f('instAnd3', { ok: esc(t('instAdd')) })];
    return `<details class="book inst"><summary>${esc(t('instH'))}</summary><ol>${steps.map((x) => `<li>${x}</li>`).join('')}</ol></details>`;
  }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('#pw-inst'); if (!b || !deferred) return;
    deferred.prompt(); try { await deferred.userChoice; } catch (x) {}
    deferred = null; b.remove();
  });

  // ---------- المشاركة ----------
  function done() { const el = document.createElement('div'); el.className = 'pw-ok'; el.setAttribute('role', 'status'); el.textContent = '✓'; document.body.appendChild(el); setTimeout(() => el.remove(), 1400); }
  const quiet = (p) => p && p.catch(() => {});   // إلغاء المستخدم للمشاركة ليس خطأ
  function save(blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'trtel-salah.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }

  // إبقاء الشاشة مضاءة في «صلِّ معي»
  let wake = null, want = false;
  async function lock() { try { if (want && !wake && navigator.wakeLock) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); if (!want) wake.release(); } } catch (e) {} }

  // الجسر نفسه الذي يقدّمه غلاف أندرويد
  let saying = null;
  const SYN = window.speechSynthesis, VL = { tl: ['fil', 'tl'], he: ['he', 'iw'], id: ['id', 'in'], zh: ['zh', 'cmn'] };
  const voiceFor = (l) => (SYN && window.SpeechSynthesisUtterance ? SYN.getVoices().find((v) => v.localService && (VL[l] || [l]).includes(v.lang.toLowerCase().split(/[-_]/)[0])) : null);
  if (SYN && SYN.addEventListener) SYN.addEventListener('voiceschanged', () => window.onVoiceReady && window.onVoiceReady());
  window.SalahApp = {
    theme() { requestAnimationFrame(() => { const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(); }); },
    is24: () => H24,
    // قراءة الشرح بصوت مثبت على جهاز المستخدم فقط: أصوات المتصفح التي ترسل النص إلى خادم لا تُستعمل
    hasVoice: (l) => !!voiceFor(l),
    say(l, x) {
      const u = new SpeechSynthesisUtterance(x), v = voiceFor(l), end = () => { if (saying === u) { saying = null; window.onVoiceEnd && window.onVoiceEnd(); } };
      if (!v) { setTimeout(() => window.onVoiceEnd && window.onVoiceEnd()); return; }
      u.voice = v; u.lang = v.lang; u.rate = 0.9; u.onend = u.onerror = end; saying = u;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    },
    hush() { saying = null; speechSynthesis.cancel(); },
    keepAwake(on) { want = on; if (on) lock(); else if (wake) wake.release(); },
    prayer() {
      const c = city(), now = Date.now(), n = count(c, now);
      const o = { hj: hj(), h: t('pr_h'), city: cname(c), times: shown(c, now).map((ms, i) => ({ n: t('pr_' + KEYS[i]), t: clock(c, ms), on: !!n && ms === n.at })) };
      if (n) Object.assign(o, { title: t(n.past ? 'pr_ago' : 'pr_left'), at: n.at, past: n.past, change: n.change });
      return JSON.stringify(o);
    },
    prayerSettings: () => JSON.stringify({ h: t('pr_h'), cityL: t('pr_city'), city: cname(city()), methodL: t('pr_method'), method: method(), hjL: t('pr_hjL'), hj: hj(),
      methods: [{ id: 'auto', n: t('pr_auto') }].concat(METHODS.map((m) => ({ id: m[0], n: m[L === 'ar' ? 1 : 2] }))) }),
    openPrayer() { off = 0; month = false; mon = 0; tap = -1; A.go('#/prayer'); if (!store.get('city', null)) A.go('#/city'); },   // أول مرة: اختيار المدينة
    openCity: () => A.go('#/city'),
    setMethod: (id) => store.set('method', id),
    setHijri: (n) => store.set('hj', n),
    look: (t) => { LOOK = t; },
    openApp: (id) => window.open(SITE + 'apps.html?t=' + LOOK + '&l=' + L + '#' + encodeURIComponent(id), '_blank', 'noopener'),
    openPrivacy: () => window.open(SITE + 'privacy.html?t=' + LOOK + '#salah' + (L === 'ar' ? '' : '-' + L), '_blank', 'noopener'),
    shareText(x) { if (navigator.share) quiet(navigator.share({ text: x })); else if (navigator.clipboard) navigator.clipboard.writeText(x).then(done, () => {}); },
    shareImage(b64) {
      const blob = new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'image/png' }), files = [new File([blob], 'trtel-salah.png', { type: 'image/png' })];
      if (navigator.canShare && navigator.canShare({ files })) navigator.share({ files }).catch((e) => { if (e.name !== 'AbortError') save(blob); }); else save(blob);
    }
  };

  // النص العربي الثابت في الصفحة (يكتبه build_web.py في index.html)، يُقرأ منها حتى لا يتكرر
  const TITLE_AR = document.title, DESC_AR = (document.querySelector('meta[name=description]') || {}).content || '';
  window.SalahWeb = {
    bot: /bot|crawl|spider|slurp|google|bing|yandex|baidu|lighthouse|preview/i.test(navigator.userAgent),
    // محركات البحث لا تضغط زر «كبار» في أول فتح، فتُعرض لها الرئيسية بدروسها (2026-12-28)
    init(api) { A = api; if (this.bot && !store.get('aud', '')) store.set('aud', 'adult'); },
    async lang(l) {
      if (!STR) {
        const [s, c] = await Promise.all(['web-i18n.json', 'cities.json'].map(async (f) => { const r = await fetch(f); if (!r.ok) throw new Error(f); return r.json(); }));
        CITIES = c.c.map((x) => ({ ar: x[0], en: x[1], cc: x[2], lat: x[3], lng: x[4], tz: c.tz[x[5]] })); STR = s;
      }
      L = l; S = STR[l] || STR.en; digits = null;
      const link = document.querySelector('link[rel=manifest]'); if (link) link.href = l === 'ar' ? 'manifest.webmanifest' : 'manifest.en.webmanifest';
      const m = document.querySelector('meta[name=apple-mobile-web-app-title]'); if (m) m.content = document.title;
      // العنوان والوصف بلغة الواجهة، من نصوصها نفسها (2026-12-24)
      const u = A.ui, set = (q, v) => { const e = document.querySelector(q); if (e) e.content = v; };
      const title = l === 'ar' ? TITLE_AR : u('app') + ': ' + u('tagline');
      const desc = l === 'ar' ? DESC_AR : [u('tagline'), u('wudu_sub'), u('salah_sub'), u('rakat_sub')].join(' · ');
      document.title = title;
      set('meta[name=description]', desc); set('meta[property="og:title"]', title); set('meta[property="og:description"]', desc);
      set('meta[name="twitter:title"]', title); set('meta[name="twitter:description"]', desc);
      keep(l);
    },
    page(p) { if (p === 'prayer') { prayer(); return true; } clearInterval(timer); if (p === 'city') { pickCity(); return true; } return false; },
    install
  };

  // ---------- العمل بلا إنترنت: الأساس والصوت عند أول فتح، ثم ملفات اللغة المستخدمة فقط ----------
  const sw = 'serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost' ? navigator.serviceWorker : null;
  if (sw) sw.register('sw.js').catch(() => {});
  function keep(l) { if (sw) sw.ready.then((r) => r.active && r.active.postMessage({ lang: l })).catch(() => {}); }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (window.onAppPause) window.onAppPause(); return; }
    lock(); if (window.onAppResume) window.onAppResume();
    if (location.hash === '#/prayer') prayer();
  });
})();
