/* ترتيل لمكانك (2026-12-28): شاشة تُضبط مرة وتعمل ساعات بلا لمس.
   الصوت بمحرك المحطات (stations/player.js) وبياناتها، والمواقيت من prayer/core.js على الجهاز، والآيات والمعاني من build.py. */
(async function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  const app = $('#app'), root = document.documentElement, q = new URLSearchParams(location.search), MIN = 60000;
  const read = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
  const getJ = u => fetch(u).then(r => { if (!r.ok) throw r.status; return r.json(); });

  /* ───── الإعدادات: على الجهاز فقط، والرابط الجاهز يسبقها ───── */
  const S = Object.assign({ mode: 'audio', st: 'trtel', ml: 'en', city: null, ad: 'stop', am: 20, hrs: 0, h1: '08:00', h2: '23:00', theme: 'navy', font: 0, ps: 3, ck: 1, lang: '', run: 0 }, read('makan'));
  if ((S.v || 0) < 3) { if (!S.v && S.st === 'mushaf') S.st = 'trtel'; S.v = 3; S.ps = 3; }   // الافتراضي صار إذاعة ترتيل، وشاشة الصلاة مع الآية (2026-12-28)
  const save = () => { try { localStorage.setItem('makan', JSON.stringify(S)); } catch (e) {} };
  const HM = /^([01]\d|2[0-3]):[0-5]\d$/, THEMES = ['light', 'navy', 'green'], OLED = ['black', 'mono', 'emerald', 'blue', 'copper'], FONTS = [0, 1, 2, 3], PS = [1, 2, 3, 4], CK = [1, 2, 3, 4, 5, 6], MINS = [10, 15, 20, 30, 45];
  const site = read('prayer');   // من ضبط مواقيته في موقع ترتيل تُؤخذ مدينته وطريقته
  if (!S.city && site.city && isFinite(site.city.lat) && site.city.tz) S.city = site.city;
  let wantCity = null;
  if (q.has('m')) {
    S.run = 0; S.mode = q.get('m') === 'silent' ? 'silent' : 'audio'; S.st = q.get('st') || S.st; S.ml = q.get('ml') || S.ml; S.ad = q.get('ad') === 'low' ? 'low' : 'stop';
    if (MINS.includes(+q.get('am'))) S.am = +q.get('am'); if ([...THEMES, ...OLED].includes(q.get('th'))) S.theme = q.get('th');
    if (q.has('f') && FONTS.includes(+q.get('f'))) S.font = +q.get('f'); if (PS.includes(+q.get('ps'))) S.ps = +q.get('ps'); if (CK.includes(+q.get('k'))) S.ck = +q.get('k');
    const h = (q.get('h') || '').split('-'); S.hrs = h.length === 2 && h.every(x => HM.test(x)) ? 1 : 0; if (S.hrs) [S.h1, S.h2] = h;
    wantCity = q.get('c');
  }
  let LANGS = [], lang = '';
  const pick = l => l === 'fil' ? pick('tl') : l === 'iw' ? pick('he') : l === 'in' ? pick('id') : LANGS.includes(l) ? l : null, wantLang = q.get('lang');
  if (q.has('m')) history.replaceState(null, '', location.pathname);

  /* ───── البيانات ───── */
  let A, D, L, N, CITIES;
  const loadLang = async l => { [L, N] = await Promise.all([getJ('i18n/' + l + '.json?v=6'), getJ('/stations/i18n/' + l + '.json?v=3')]); lang = l; };
  for (;;) {
    try { [A, D] = await Promise.all([getJ('data/ayat.json?v=3'), getJ('/stations/data/stations.json?v=3')]); LANGS = A.langs.map(l => l[0]);
      await loadLang(lang || pick(wantLang) || pick(S.lang) || (navigator.languages || []).map(l => pick(l.split('-')[0])).find(Boolean) || 'en'); break; }
    catch (e) { app.innerHTML = '<p>' + (/^ar/.test(navigator.language) ? 'تعذّر التحميل. نعيد المحاولة.' : 'Could not load. Retrying.') + '</p>'; await new Promise(f => setTimeout(f, 8000)); }
  }
  const cities = async () => CITIES || (CITIES = await getJ('/prayer/cities.json')), toCity = c => ({ ar: c[0], en: c[1], cc: c[2], lat: c[3], lng: c[4], tz: CITIES.tz[c[5]] });
  if (wantCity) try { await cities(); const c = CITIES.c.find(c => c[2] + '.' + c[1] === wantCity); if (c) S.city = toCity(c); } catch (e) {}
  const T = (k, v) => v === undefined ? L.s[k] : L.s[k].replace(/\{\w\}/, () => v);
  const cname = c => (lang === 'ar' && c.ar) || c.en;

  /* ───── المحطات: الأسماء والروابط بقواعد stations/app.js نفسها ───── */
  const surah = n => N.n ? N.n[n - 1] : D.sur[n - 1], rec = r => N.rec && N.rec[r] || r;
  const title = t => { t = t.replace(/^سورة\s+/, ''); const x = N.x; if (!x) return t;
    const re = new RegExp('(^|[\\s،])(' + D.sur.slice().sort((a, b) => b.length - a.length).join('|') + ')(?=$|[\\s،])', 'g');
    return t.replace(/^من\s+(.+?)\s+إلى\s+/, '$1 – ').replace(re, (m, p, s) => (p === '،' ? x.comma : p) + surah(D.sur.indexOf(s) + 1)).replace(/،/g, x.comma).replace(/(\d+)هـ/g, x.ah).replace(/مختارات من (\d+) سورة - أولها/, x.sel); };
  const surahW = n => N.n ? (N.w.includes('{s}') ? N.w.replace('{s}', surah(n)) : N.w + ' ' + surah(n)) : 'سورة ' + surah(n);
  const label = it => it.t ? title(it.t) : surahW(it.n);
  const who = it => it.m ? it.m.native : it.s.y ? N.s.year.replace('{y}', it.s.y) : rec(it.s.r) + (it.s.t ? ' · ' + N.s.haramain : '');
  const MAIN = ['trtel', ...D.st.filter(s => !s.r).map(s => s.id), 'maani'], REC = D.st.filter(s => s.r);
  if (!MAIN.includes(S.st) && !REC.some(s => s.id === S.st)) S.st = 'trtel';
  if (!D.maani.tr.some(t => t.iso === S.ml)) S.ml = 'en';
  const B = ['https://files.trtel.vip/a/', 'https://cdn.trtel.vip/a/', 'https://archive.org/download/'], pad = n => String(n).padStart(3, '0');
  let relay = false, relayAt = 0;
  function relayCheck() { if (Date.now() - relayAt < MIN) return; relayAt = Date.now(); fetch('https://live.trtel.vip/relay.json', { cache: 'no-store' }).then(r => r.json()).then(j => { relay = !!(j && j.on); }).catch(() => {}); }
  const urls = it => { if (it.m) return D.maani.urls.map(u => u.replace('{slug}', it.m.slug).replace('{iso}', it.m.iso).replace('{n}', pad(it.n)));
    const p = it.u || 'trtel-alquran-' + it.s.p + '/' + encodeURIComponent(it.f || pad(it.n) + ' ' + D.sur[it.n - 1] + '.mp3'), u = B.map(b => b + p); return relay ? [u[1], u[2], u[0]] : u; };
  const sch = new Map();
  /* إذاعة ترتيل: جدول الموقع نفسه (playlist.json)، فالمسموع هنا هو المسموع في الصفحة الرئيسية. يُجلب مرة عند اختيارها */
  const ARC = B[2]; let radioing = false, radioAt = 0;
  function radio() {
    if (sch.has('trtel') || radioing || Date.now() < radioAt) return; radioing = true;
    getJ('/playlist.json').then(j => {
      sch.set('trtel', new Stations.Schedule(j.items.map(i => { const m = /^(.*) - تراويح المسجد النبوي (\d+)هـ$/.exec(i.t); let n = 1; try { n = parseInt(decodeURIComponent(i.u.split('/').pop()), 10) || 1; } catch (e) {}
        return { u: i.u.replace(ARC, ''), n, d: i.d, t: (t => t === 'سورة ' + D.sur[n - 1] ? 0 : t)(m ? m[1] : i.t), s: { r: i.r, y: m && +m[2] } }; }), Date.parse(j.epoch)));
      tick();
    }).catch(() => { radioAt = Date.now() + 15000; }).finally(() => { radioing = false; });
  }
  function schedule() {
    if (S.st === 'trtel') { radio(); return sch.get('trtel'); }
    const k = S.st === 'maani' ? 'maani' + S.ml : S.st;
    if (!sch.has(k)) {
      if (S.st === 'maani') { const m = D.maani.tr.find(t => t.iso === S.ml); sch.set(k, new Stations.Schedule(m.dur.map((d, i) => ({ n: i + 1, d, m, k: m.scale })), Date.parse(D.maani.epoch))); }
      else sch.set(k, new Stations.Schedule(D.st.find(s => s.id === S.st).items.map(i => ({ s: D.src[i[0]], n: i[1], d: i[2], f: i[3], t: i[4] })), Date.parse(D.epoch)));
    }
    return sch.get(k);
  }

  /* ───── الوقت والمواقيت بتوقيت المدينة ───── */
  const loc = lang => lang === 'ar' ? 'ar-SA' : lang === 'en' ? 'en-GB' : lang === 'tl' ? 'fil' : lang, tz = () => S.city ? S.city.tz : undefined;
  const F = {}, dtf = (l, o) => { const k = l + JSON.stringify(o) + tz(); return F[k] || (F[k] = new Intl.DateTimeFormat(l, { ...o, timeZone: tz() })); };
  const h12 = () => site.h24 == null || site.h24 === 'auto' ? undefined : !+site.h24;
  // «ص/م» لساعة الآن فقط، ولا تُكتب مع مواقيت الصلاة
  const clock = (t, plain) => { const p = dtf(loc(lang) + '-u-nu-latn', { hour: 'numeric', minute: '2-digit', hour12: h12() }).formatToParts(t); return p.filter(x => !(plain && x.type === 'dayPeriod')).map(x => x.value).join('').trim(); };
  const ymd = t => dtf('en-CA-u-ca-gregory-nu-latn', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(t).split('-').map(Number);
  const hj = () => Math.max(-2, Math.min(2, Math.round(+site.hijri || 0))) * 864e5;
  function dates(t) {
    if (L.d && !Intl.DateTimeFormat.supportedLocalesOf(loc(lang)).length) {   // لغة لا يعرفها المتصفح: الأسماء من i18n/dates.json
      const g = ymd(t), h = {}; dtf('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(t + hj()).forEach(p => { h[p.type] = parseInt(p.value, 10); });
      const f = (s, d, m, y) => s.replace('{w}', L.d.w[new Date(Date.UTC(g[0], g[1] - 1, g[2])).getUTCDay()]).replace('{d}', d).replace('{m}', m).replace('{y}', y);
      return [f(L.d.h, h.day, L.d.hm[h.month - 1], h.year), f(L.d.g, g[2], L.d.gm[g[1] - 1], g[0])];
    }
    const g = dtf(loc(lang) + '-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(t) + (lang === 'ar' ? ' م' : '');
    let h = ''; try { h = dtf(loc(lang) + '-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }).format(t + hj()); } catch (e) {}
    return [h, g];
  }
  const C = window.TrtelPrayerCore, PK = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  let evKey = '', EV = [];
  function events(now) {   // صلوات أمس واليوم وغدٍ مرتبة
    if (!S.city) return [];
    const y = ymd(now), k = y + S.city.lat + S.city.lng; if (k === evKey) return EV; evKey = k; EV = [];
    const c = S.city, method = site.method && site.method !== 'auto' && C.METHODS[site.method] ? site.method : C.BY_CC[c.cc] || 'mwl';
    const hanafi = site.asr === 'hanafi' || ((site.asr || 'auto') === 'auto' && !!C.HANAFI_CC[c.cc]);
    for (const o of [-1, 0, 1]) {
      const d = new Date(Date.UTC(y[0], y[1] - 1, y[2] + o, 12));
      const ramadan = +new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { month: 'numeric', timeZone: 'UTC' }).format(d.getTime() + hj()).replace(/\D/g, '') === 9;
      const x = C.times({ lat: c.lat, lng: c.lng, method, hanafi, ramadan }, d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
      PK.forEach(p => { if (isFinite(x[p])) EV.push({ p, t: x[p] }); });
    }
    return EV.sort((a, b) => a.t - b.t);
  }
  let demo = null;   // معاينة شاشة وقت الصلاة من الإعدادات
  const inWindow = now => demo || events(now).find(e => now >= e.t && now < e.t + S.am * MIN), nextEv = now => events(now).find(e => e.t > now);
  function working(now) {
    if (!S.hrs || S.h1 === S.h2) return true;
    const x = dtf('en-GB-u-nu-latn', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
    return S.h1 < S.h2 ? x >= S.h1 && x < S.h2 : x >= S.h1 || x < S.h2;   // وتصح لمن يعمل إلى ما بعد منتصف الليل
  }

  /* ───── الصوت: يُطابق كل ثانية بين ما يجب أن يكون وما هو كائن ───── */
  const P = new Stations.Player({ urls, onState: () => { if (exp && !P.want) { exp = false; blocked = true; } if (S.run) paint(); } });
  let exp = false, blocked = false, paused = false;
  P.a.volume = .5; const canVol = P.a.volume === .5; P.a.volume = 1;   // آيفون لا يسمح للصفحة بتغيير الصوت، فالخفض فيه إيقاف
  const quiet = now => { const w = inWindow(now); return w && (S.ad === 'stop' || !canVol) ? w : null; };
  function sync(now) {
    const on = !!S.run && S.mode === 'audio' && !demo && !paused && working(now) && !quiet(now);
    P.a.volume = on && canVol && inWindow(now) ? .15 : 1;
    if (!on) { exp = blocked = false; if (P.want) P.stop(); return; }
    const s = !P.want && !blocked && schedule(); if (s) { exp = true; relayCheck(); P.play(s); }
  }
  const resume = () => { blocked = paused = false; sync(Date.now()); paint(); };

  /* ───── صفحة الإعداد ───── */
  const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const IC = { play: '<path d="M8 5.200v13.600L19 12z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14"/>', set: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>' };
  const theme = () => { root.dataset.theme = S.theme; root.dataset.f = S.font; $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--bg').trim(); };
  const opt = (v, t, sel) => `<option value="${esc(v)}"${String(v) === String(sel) ? ' selected' : ''}>${esc(t)}</option>`;
  const head = () => { root.lang = lang; root.dir = N.dir || 'rtl'; document.title = T('title'); theme(); };
  function setup() {
    demo = null; S.run = 0; save(); sync(Date.now()); awake(); head(); root.classList.remove('scr', 'idle', 'off');
    const radio = (n, v, t, d) => `<label class="r"><input type="radio" name="${n}" value="${v}"${S[n] === v ? ' checked' : ''}><span><b>${esc(t)}</b>${d ? `<small>${esc(d)}</small>` : ''}</span></label>`;
    app.innerHTML = `<form class="set" id="f"><header><h1>${esc(T('title'))}</h1><select id="lg" aria-label="${esc(T('lang'))}">${A.langs.map(l => opt(l[0], l[1], lang)).join('')}</select></header><p class="tag">${esc(T('tag'))}</p>
<fieldset><legend>${esc(T('mode'))}</legend><div class="two">${radio('mode', 'audio', T('audio'), T('audioD'))}${radio('mode', 'silent', T('silent'), T('silentD'))}</div></fieldset>
<label class="w au">${esc(T('station'))}<select name="st">${MAIN.map(i => opt(i, i === 'trtel' ? T(i) : N.s[i], S.st)).join('')}<optgroup label="${esc(T('rec'))}">${REC.map(s => opt(s.id, rec(s.r), S.st)).join('')}</optgroup></select></label>
<label class="w au ml">${esc(T('mlang'))}<select name="ml">${D.maani.tr.map(t => opt(t.iso, t.native, S.ml)).join('')}</select></label>
<label class="w">${esc(T('city'))}<input id="ct" type="search" autocomplete="off" placeholder="${esc(T('search'))}" value="${S.city ? esc(cname(S.city)) : ''}"></label><div id="cl" class="cl" role="listbox"></div>
<fieldset class="au"><legend>${esc(T('adhan'))}</legend><div class="two">${radio('ad', 'stop', T('stop'))}${radio('ad', 'low', T('low'))}</div></fieldset>
<label class="w"><span class="au">${esc(T('back'))}</span><span class="so">${esc(T('pdur'))}</span><select name="am">${MINS.map(m => opt(m, T('min', m), S.am)).join('')}</select></label>
<label class="w">${esc(T('ps'))}<select name="ps">${PS.map(i => opt(i, T('ps' + i), S.ps)).join('')}</select></label><button class="ln" type="button" id="pv1">${esc(T('prev'))}</button>
<label class="r"><input type="checkbox" name="hrs"${S.hrs ? ' checked' : ''}><span><b>${esc(T('hours'))}</b><small>${esc(T('hoursD'))}</small></span></label>
<div class="two hr"><label class="w">${esc(T('from'))}<input type="time" name="h1" value="${S.h1}"></label><label class="w">${esc(T('to'))}<input type="time" name="h2" value="${S.h2}"></label></div>
<label class="w">${esc(T('theme'))}<select name="theme">${THEMES.map(t => opt(t, T(t), S.theme)).join('')}<optgroup label="${esc(T('oled'))}">${OLED.map(t => opt(t, T(t), S.theme)).join('')}</optgroup></select></label>
<label class="w">${esc(T('font'))}<select name="font">${FONTS.map(i => opt(i, T('f' + i), S.font)).join('')}</select><span class="fs ay" lang="ar" dir="rtl">﴿${esc(A.p)}﴾</span></label>
<label class="w">${esc(T('ck'))}<select name="ck">${CK.map(i => opt(i, T('ck' + i), S.ck)).join('')}</select><span class="cv ck"><b id="cv"></b></span></label>
<p class="msg" id="msg" role="status"></p><button class="go" type="submit">${esc(T('start'))}</button><button class="ln" type="button" id="cp">${esc(T('copy'))}</button><p class="tip au">${esc(T('tip'))}</p>
<p class="ft">${esc(N.s.src)} ${lang === 'ar' ? '' : esc(L.src) + '. '}<a href="https://tanzil.net/" dir="ltr">Tanzil.net</a> · <a href="https://trtel.vip/" dir="ltr">trtel.vip</a></p></form>`;
    const f = $('#f'), ct = $('#ct'), cl = $('#cl'), msg = $('#msg');
    const show = () => { f.classList.toggle('sil', S.mode === 'silent'); f.classList.toggle('nm', S.st !== 'maani'); f.classList.toggle('nh', !S.hrs); }; show();
    f.onchange = e => { const x = e.target; if (!x.name) return; if (x.type === 'time' && !HM.test(x.value)) { x.value = S[x.name]; return; } S[x.name] = x.type === 'checkbox' ? +x.checked : /^(am|font|ps|ck)$/.test(x.name) ? +x.value : x.value; save(); show(); theme(); face(Date.now(), $('#cv')); };
    $('#lg').onchange = async e => { try { await loadLang(e.target.value); } catch (x) { e.target.value = lang; return; } S.lang = lang; setup(); };
    face(Date.now(), $('#cv'));
    const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();
    ct.onfocus = () => { cities().catch(() => {}); ct.select(); };
    ct.oninput = async () => {
      const v = norm(ct.value); if (v.length < 2) { cl.innerHTML = ''; return; }
      try { await cities(); } catch (e) { msg.textContent = T('fail'); return; }
      if (norm(ct.value) !== v) return;
      const m = CITIES.c.map((c, i) => { const a = [norm(c[0] || ''), norm(c[1])]; return [a.some(x => x.startsWith(v)) ? 0 : a.some(x => x.includes(v)) ? 1 : 2, i]; }).filter(x => x[0] < 2).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 6);
      cl.innerHTML = m.length ? m.map(([, i]) => { const c = CITIES.c[i]; return `<button type="button" role="option" data-i="${i}">${esc(cname(toCity(c)))} <small>${esc(c[2])}</small></button>`; }).join('') : `<p>${esc(T('none'))}</p>`;
    };
    cl.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; S.city = toCity(CITIES.c[b.dataset.i]); save(); ct.value = cname(S.city); cl.innerHTML = msg.textContent = ''; };
    ct.onblur = () => setTimeout(() => { if (!cl.contains(document.activeElement)) { cl.innerHTML = ''; if (S.city) ct.value = cname(S.city); } }, 200);
    f.onsubmit = e => { e.preventDefault(); if (!S.city) { msg.textContent = T('needCity'); ct.focus(); return; } const fs = root.requestFullscreen; if (fs) fs.call(root).catch(() => {}); S.run = 1; save(); screen(); };
    $('#pv1').onclick = () => { const now = Date.now(); demo = { p: (nextEv(now) || { p: 'dhuhr' }).p, t: now, end: now + 15000 }; S.run = 1; screen(); };
    $('#cp').onclick = async () => {
      if (!S.city) { msg.textContent = T('needCity'); ct.focus(); return; }
      const u = new URLSearchParams({ m: S.mode, lang, c: S.city.cc + '.' + S.city.en, th: S.theme, f: S.font, ps: S.ps, k: S.ck, am: S.am }); if (S.mode === 'audio') { u.set('st', S.st); if (S.st === 'maani') u.set('ml', S.ml); u.set('ad', S.ad); } if (S.hrs) u.set('h', S.h1 + '-' + S.h2);
      const link = location.origin + location.pathname + '?' + u;
      try { await navigator.clipboard.writeText(link); msg.textContent = T('copied'); } catch (e) { msg.innerHTML = `<input readonly dir="ltr" value="${esc(link)}">`; $('input', msg).select(); }
    };
  }

  /* ───── الشاشة ───── */
  const set = (e, t) => { if (e && e.textContent !== t) e.textContent = t; };
  const SHOW = 2 * MIN, TURN = 2 * SHOW; let shown = '', qrFor = '', vi = 0, skip = new Set();
  function screen() {
    head(); root.classList.add('scr'); shown = qrFor = pwFor = ''; skip.clear(); paused = blocked = false;
    app.innerHTML = `<div class="sc" id="sc"><header><div class="ck"><b id="ck"></b><span id="d1"></span><span id="d2"></span></div><div class="pr"><b id="pn"></b><span id="pt"></span><span id="pl"></span></div></header>
<main id="v"><div id="vb"></div></main><section id="pw" hidden></section>
<footer><div class="np"><small id="n0"></small><b id="n1"></b><span id="n2"></span></div><div class="q"><span id="qt"></span><i id="qr"></i><b>www.Trtel.Vip</b></div></footer></div>
<button class="tap" id="tap" hidden>${svg(IC.play)}<span>${esc(T('tap'))}</span></button>
<div class="ctl" id="ctl">${S.mode === 'audio' ? '<button id="pp"></button>' : ''}<button id="fs" aria-label="${esc(T('full'))}">${svg(IC.full)}</button><button id="st" aria-label="${esc(T('settings'))}">${svg(IC.set)}</button></div>`;
    $('#tap').onclick = resume; $('#st').onclick = setup;
    $('#fs').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else if (root.requestFullscreen) root.requestFullscreen().catch(() => {}); };
    if (!root.requestFullscreen) $('#fs').hidden = true;
    if ($('#pp')) $('#pp').onclick = () => { if (paused || blocked) resume(); else { paused = true; sync(Date.now()); paint(); } };
    awake(); tick(); poke();
  }
  // الآية بالدور من الساعة، فتتبدل كل 4 دقائق بترتيب متباعد
  const order = now => Math.floor(now / TURN) * 23 % A.a.length;
  function verse(i) {
    const [, s, a, b, bs, t] = A.a[i], num = a === b ? a : a + '-' + b;
    $('#vb').innerHTML = `${bs ? `<p class="bs" lang="ar" dir="rtl">${esc(A.bsm)}</p>` : ''}<p class="ay" lang="ar" dir="rtl">${t.map((x, k) => `﴿${esc(x)}﴾${t.length > 1 ? ` <small>(${a + k})</small>` : ''}`).join(' ')}</p><p class="rf">${esc(surahW(s))} · <bdi>${num}</bdi></p><p class="mn" dir="${L.md || root.dir}">${esc(L.m[i])}</p><p class="sr">${esc(L.src)}</p>`;
  }
  /* أكبر خط تسعه الشاشة. وما لا تسعه بخط يُقرأ من بعيد يُترك لغيره ولا يُقتطع منه شيء */
  function fit() {
    const v = $('#v'), vb = $('#vb'), W = innerWidth, H = innerHeight, min = Math.max(14, Math.min(W, H) * .024), max = Math.max(Math.min(W / 15, H / 9), min * 2.6);
    for (let z = max; z * .5 >= min; z *= .94) { v.style.fontSize = z + 'px'; if (vb.offsetHeight <= v.clientHeight && vb.scrollWidth <= v.clientWidth) return true; }
    return false;
  }
  function turn(now) {
    const base = order(now), k = base + '|' + innerWidth + 'x' + innerHeight + '.' + $('#v').clientHeight; if (k === shown) return; shown = k;
    for (let j = 0; j < A.a.length; j++) { vi = (base + j) % A.a.length; if (skip.has(vi) || !L.m[vi]) continue; verse(vi); if (fit()) return; skip.add(vi); }
    skip.clear(); vi = A.a.findIndex(x => x[0] === 'fadhkuruni'); verse(vi); fit();
  }
  /* الحد عند الرمز نفسه: إطار بعرض نقطة واحدة، وبدونه لا يُقرأ الرمز على الخلفية الداكنة (فُحص 2026-12-28) */
  function qr(u) {
    if (u === qrFor) return; qrFor = u; const m = QR(u), n = m.length + 2;
    let p = ''; m.forEach((r, y) => r.forEach((c, x) => { if (c) p += `M${x + 1} ${y + 1}h1v1h-1z`; }));
    $('#qr').innerHTML = `<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="${esc(u)}"><path shape-rendering="crispEdges" d="${p}"/></svg>`;
  }
  /* أشكال الساعة: 1 أرقام بالثواني، 2 أرقام، 3 عقارب، 4 حلقة تمتلئ مع الثواني، 5 بطاقات، 6 بطاقات بالثواني. لا يُعاد كل ثانية إلا ما تغيّر */
  const HAND = (id, y, w) => `<line id="${id}" x1="50" y1="50" x2="50" y2="${y}" stroke-width="${w}"/>`;
  function face(now, ck = $('#ck')) {
    const t = clock(now), s = new Date(now).getSeconds(), k = [S.ck, t, lang].join('|');
    if (ck.dataset.k !== k) { ck.dataset.k = k; ck.className = 'k' + S.ck + (S.ck === 6 ? ' k5' : '');
      const [n] = t.match(/\d+\D\d+/) || [t], rest = t.replace(n, '').trim();
      if (S.ck === 3) {
        const [h, m] = dtf('en-GB-u-nu-latn', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now).split(':').map(Number);
        let p = ''; for (let i = 0; i < 12; i++) p += `<line class="${i % 3 ? 'm' : 'h'}" x1="50" y1="4" x2="50" y2="${i % 3 ? 9 : 13}" transform="rotate(${i * 30} 50 50)"/>`;
        ck.innerHTML = `<svg viewBox="0 0 100 100" role="img" aria-label="${esc(t)}">${p}<g transform="rotate(${h % 12 * 30 + m / 2} 50 50)">${HAND('ch', 25, 5)}</g><g transform="rotate(${m * 6} 50 50)">${HAND('cm', 12, 3.2)}</g>${HAND('sh', 9, 1.2)}<circle cx="50" cy="50" r="3"/></svg>`;
      } else if (S.ck === 4) ck.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="m" cx="50" cy="50" r="47"/><circle id="sr" cx="50" cy="50" r="47" transform="rotate(-90 50 50)"/></svg><span><bdi dir="ltr">${esc(n)}</bdi><small>${esc(rest)}</small></span>`;
      else if (S.ck > 4) ck.innerHTML = `<bdi dir="ltr">${n.split(/\D/).map(x => `<i>${x}</i>`).join('')}${S.ck === 6 ? '<i id="cs"></i>' : ''}</bdi><small>${esc(rest)}</small>`;
      else ck.innerHTML = esc(t).replace(/\d+\D\d+/, `<bdi dir="ltr">$&${S.ck === 1 ? '<i id="cs"></i>' : ''}</bdi>`);
    }
    if (S.ck === 1 || S.ck === 6) set($('#cs', ck), (S.ck === 1 ? ':' : '') + String(s).padStart(2, '0'));
    if (S.ck === 3) $('#sh', ck).setAttribute('transform', `rotate(${s * 6} 50 50)`);
    if (S.ck === 4) $('#sr', ck).style.strokeDasharray = RING * s / 60 + ' ' + RING;
  }
  /* شاشة وقت الصلاة: اسمها كبيرًا في الوسط وفوقه ما مضى على الأذان بالثواني، ووقتها الفعلي يبقى في الطرف */
  let pwFor = '';
  const RING = 2 * Math.PI * 47;
  function pray(w, now) {
    const s = Math.max(0, Math.floor((now - w.t) / 1000)), k = [w.p, w.t, S.ps, lang].join();
    if (k !== pwFor) { pwFor = k;
      const day = () => { const e = events(now), i = Math.max(0, e.findIndex(x => x.p === w.p && (demo || x.t === w.t))), f = i - PK.indexOf(w.p); return e.slice(Math.max(0, f), Math.max(0, f) + 5); };
      $('#pw').className = 'p' + S.ps;
      $('#pw').innerHTML = `${S.ps === 2 ? '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47"/><circle id="rg" cx="50" cy="50" r="47" transform="rotate(-90 50 50)"/></svg>' : ''}<div class="pc"><small>${esc(T('since'))}</small><i id="pe" dir="ltr"></i><b>${esc(T(w.p))}</b></div>`
        + (S.ps === 3 ? `<div class="pa"><p class="ay" lang="ar" dir="rtl">﴿${esc(A.p)}﴾</p><p class="rf">${esc(surahW(2))} · <bdi>238</bdi></p>${lang === 'ar' ? '' : `<p class="mn" dir="${L.md || root.dir}">${esc(L.pm)}</p>`}</div>` : '')
        + (S.ps === 4 ? `<ul>${day().map(e => `<li${e.p === w.p ? ' class="on"' : ''}><span>${esc(T(e.p))}</span><b>${clock(e.t, true)}</b></li>`).join('')}</ul>` : ''); }
    set($('#pe'), Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'));
    if ($('#rg')) $('#rg').style.strokeDasharray = RING * Math.min(1, s * 1000 / (demo ? demo.end - demo.t : S.am * MIN)) + ' ' + RING;
  }
  const left = ms => { const m = Math.ceil(ms / MIN); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
  function paint() {
    if (!S.run || !$('#sc')) return;
    const now = Date.now(); if (demo && now >= demo.end) { setup(); return; }
    const on = working(now) || !!demo, w = inWindow(now), stop = quiet(now), audio = S.mode === 'audio', nx = nextEv(now);
    root.classList.toggle('off', !on);
    face(now); const d = dates(now); set($('#d1'), d[0]); set($('#d2'), d[1]);
    if (w) { set($('#pn'), T(w.p)); set($('#pt'), clock(w.t, true)); set($('#pl'), audio && stop && on ? T('resume', clock(w.t + S.am * MIN, true)) : ''); }
    else if (nx) { set($('#pn'), T(nx.p)); set($('#pt'), clock(nx.t, true)); set($('#pl'), T('left', left(nx.t - now))); }
    $('#v').hidden = !!w; $('#pw').hidden = !w; if (w) { pray(w, now); shown = ''; } else turn(now);
    const pre = 'https://trtel.vip/' + (lang === 'ar' ? '' : lang + '/');
    const talk = audio && P.want && P.sch; const q = $('.q').classList; q.toggle('no', !!w && !talk); q.toggle('hid', now % TURN >= SHOW);   // الرمز دقيقتين، ثم الرابط مكانه دقيقتين
    if (talk) {
      const it = P.item; set($('#n0'), T('now')); set($('#n1'), label(it));
      set($('#n2'), P.lost ? N.s[navigator.onLine === false ? 'off' : 'err'] : who(it)); set($('#qt'), T('scanS')); qr(pre + 'surah/' + it.n + '.html');
    } else { set($('#n0'), ''); set($('#n1'), ''); set($('#n2'), ''); set($('#qt'), T('scanA')); qr(pre + 'ayat/' + A.a[vi][0] + '.html'); }
    const tap = $('#tap'), hide = !(audio && blocked && !paused); if (tap.hidden !== hide) { tap.hidden = hide; if (!hide) tap.focus(); }
    const pp = $('#pp'), x = paused || blocked ? 'play' : 'pause'; if (pp && pp.dataset.x !== x) { pp.dataset.x = x; pp.innerHTML = svg(IC[x]); pp.setAttribute('aria-label', T(x)); }
    // إزاحة خفيفة كل دقيقة حتى لا يبقى أثر ثابت على شاشات OLED
    const m = Math.floor(now / MIN); $('#sc').style.transform = `translate(calc(var(--u)*${[0, .3, .5, .3, 0, -.3, -.5, -.3][m % 8]}),calc(var(--u)*${[0, .25, .4, .25, 0, -.25, -.4, -.25][(m >> 3) % 8]}))`;
  }
  /* الأزرار تظهر عند اللمس أو تحريك المؤشر أو زر الريموت ثم تختفي */
  let idle; const poke = () => { if (!S.run) return; root.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => { root.classList.add('idle'); const a = document.activeElement; if (a && $('#ctl') && $('#ctl').contains(a)) a.blur(); }, 4000); };
  ['pointermove', 'pointerdown'].forEach(e => addEventListener(e, poke, { passive: true }));
  addEventListener('keydown', e => { if (!S.run) return; const was = root.classList.contains('idle'); poke(); if (!$('#tap').hidden) return;
    const b = [...document.querySelectorAll('#ctl button:not([hidden])')], i = b.indexOf(document.activeElement);
    if (was || i < 0) { if (/^(Arrow|Enter$| $)/.test(e.key)) { e.preventDefault(); b[0].focus(); } return; }
    if (/^Arrow/.test(e.key)) { e.preventDefault(); const f = e.key === 'ArrowDown' || e.key === (root.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'); b[(i + (f ? 1 : -1) + b.length) % b.length].focus(); } });

  /* الشاشة لا تنطفئ أثناء العمل */
  let lock = null, asking = false;
  async function awake() {
    const want = !!S.run && !document.hidden;
    if (!want && lock) { const l = lock; lock = null; l.release().catch(() => {}); }
    if (want && !lock && !asking && navigator.wakeLock) { asking = true; try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch (e) {} asking = false; }
  }
  /* شاشة مفتوحة أيامًا: يصلها التحديث بإعادة فتح يومية حين لا تقطع تلاوة */
  const born = Date.now();
  function fresh(now) {
    if (now - born < 864e5 || navigator.onLine === false || now % 36e5 > 2000) return;
    if (S.mode === 'silent' || (!working(now) && matchMedia('(display-mode:fullscreen),(display-mode:standalone)').matches)) fetch('/makan/', { cache: 'no-store' }).then(r => { if (r.ok) location.reload(); }).catch(() => {});
  }
  let last = 0;
  addEventListener('click', e => { if (demo && Date.now() - demo.t > 400) { e.preventDefault(); e.stopPropagation(); setup(); } }, true);
  function tick() { if (!S.run) return; const now = Date.now(); sync(now); if (!document.hidden) { paint(); if (now - last > 30000) { last = now; awake(); } } fresh(now); }
  // مع بداية كل ثانية، فلا تقفز الثواني
  const beat = () => { setTimeout(beat, 1005 - Date.now() % 1000); tick(); }; setTimeout(beat, 1000);
  document.addEventListener('visibilitychange', () => { awake(); if (!document.hidden && S.run) { if (blocked) blocked = false; tick(); } });
  addEventListener('resize', () => { if (S.run) { skip.clear(); shown = ''; paint(); } });
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { if (S.run) { skip.clear(); shown = ''; paint(); } });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (S.run && S.city) screen(); else setup();
})();
