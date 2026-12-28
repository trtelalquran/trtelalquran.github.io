/* مواعيد إشعارات الموقع من خادم ترتيل (2026-12-20): نفس أنواع التطبيق ومواعيده (Notif.kt)، ملف واحد يقرؤه
   الخادم (push/worker.js) ليعرف متى يرسل، وعامل الخدمة (sw.js) ليعرف ماذا يعرض. يحتاج prayer/core.js قبله.
   الأنواع: p الأذان، a أذكار الصباح والمساء، g فضائل القرآن (آية الجمعة وليلة الجمعة)، e المناسبات، k تذكير الختمة، d التذكير اليومي بالختمة والحفظ (2026-12-28).
   الأوقات بالمنطقة الزمنية لمدينة المستخدم، والأشهر الهجرية من تقويم أم القرى أو من app/moon.json (الرؤية في المملكة). */
(function (G) {
  'use strict';
  const MIN = 60000, HOUR = 3600000, DAY = 86400000, RIYADH = 'Asia/Riyadh';
  const RAMADAN = 9, SHAWWAL = 10, HIJJA = 12;   // أشهر Intl تبدأ من 1
  const FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const fmts = {};
  const fmt = (tz, cal) => fmts[tz + cal] || (fmts[tz + cal] = new Intl.DateTimeFormat('en-US-u-ca-' + cal + '-nu-latn', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' }));
  function parts(ms, tz, cal) {
    const o = {}; fmt(tz, cal || 'gregory').formatToParts(new Date(ms)).forEach(p => { if (p.type !== 'literal') o[p.type] = parseInt(p.value, 10); });
    return o;
  }
  const epochDay = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / DAY);
  /* رقم اليوم المدني في تلك المنطقة */
  function civil(ms, tz) { const p = parts(ms, tz); return epochDay(p.year, p.month, p.day); }
  const offset = (ms, tz) => { const p = parts(ms, tz); return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - Math.floor(ms / 1000) * 1000; };
  /* لحظة الساعة h:m من ذلك اليوم في تلك المنطقة */
  function localAt(day, h, m, tz) {
    const g = day * DAY + h * HOUR + (m || 0) * MIN;
    let ms = g - offset(g, tz); ms = g - offset(ms, tz);
    return ms;
  }
  /* [السنة، الشهر، اليوم] الهجري لليوم في تقويم أم القرى (ظهر الرياض، كما في التطبيق) */
  function hijriOf(day) { const p = parts(day * DAY + 9 * HOUR, RIYADH, 'islamic-umalqura'); return [p.year, p.month, p.day]; }
  const H0 = epochDay(622, 7, 16);   // 1 محرم 1هـ تقريبًا
  /* أول الشهر الهجري في أم القرى (رقم اليوم الميلادي) */
  const uqc = {};
  function uqStart(hy, hm) {
    const k = hy + '-' + hm; if (uqc[k] != null) return uqc[k];
    let d = H0 + Math.round((hy - 1) * 354.36708 + (hm - 1) * 29.530588);
    for (let i = 0; i < 40; i++) { const h = hijriOf(d); const diff = (hy - h[0]) * 12 + (hm - h[1]); if (!diff) { d -= h[2] - 1; break; } d += diff * 29; }
    return (uqc[k] = d);
  }
  /* إعلان الرؤية لذلك الشهر إن وُجد وكان في حدود يومين من أم القرى */
  function moonOf(moon, hy, hm) {
    const o = moon && moon[hy + '-' + String(hm).padStart(2, '0')];
    if (!o || !o.start) return null;
    const s = String(o.start).split('-').map(Number), start = epochDay(s[0], s[1], s[2]);
    return Math.abs(start - uqStart(hy, hm)) <= 2 ? { start, seen: o.seen !== false } : null;
  }
  /* أوقات الصلاة ليوم مدني في مدينة المستخدم (ms) */
  function dayTimes(pl, day) {
    const u = new Date(day * DAY), ram = hijriOf(day)[1] === RAMADAN;
    return G.TrtelPrayerCore.times({ lat: pl.lat, lng: pl.lng, method: pl.method, hanafi: pl.hanafi, ramadan: ram }, u.getUTCFullYear(), u.getUTCMonth() + 1, u.getUTCDate());
  }
  const ok = v => typeof v === 'number' && isFinite(v);

  /* o: {place:{lat,lng,tz,method,hanafi}, now, kinds:'pagekd', ds: [[دقيقة اليوم، منطقة الجهاز]] للنوع d، hj: تعديل التاريخ الهجري −2…+2، moon: قسم m من moon.json}
     يُرجع المواعيد من الأمس إلى ثمانية أيام قادمة، والمناسبات لهذه السنة الهجرية والتي بعدها:
     {id, k, at, until, ...} و x يحدد ما يُعرض (للمناسبات: نوع الإعلان ويومه). */
  function list(o) {
    const pl = o.place, tz = pl.tz, now = o.now, kinds = o.kinds || '', out = [];
    const today = civil(now, tz), T = {};
    const tt = d => T[d] || (T[d] = dayTimes(pl, d));
    const has = k => kinds.indexOf(k) >= 0;
    for (let d = today - 1; d <= today + 8; d++) {
      const t = tt(d), wd = ((d + 4) % 7 + 7) % 7;   // 0 الأحد … 5 الجمعة
      if (has('p')) FIVE.forEach(k => { if (ok(t[k])) out.push({ id: 'p-' + k + '-' + d, k: 'p', at: t[k], until: t[k] + 15 * MIN, p: k }); });
      // أذكار الصباح والمساء: قبل الشروق وقبل المغرب بنصف ساعة، ويختفي بعد ساعة ونصف
      if (has('a')) [['m', t.sunrise], ['e', t.maghrib]].forEach(([w, x]) => { if (ok(x)) out.push({ id: 'a' + w + '-' + d, k: 'a', at: x - 30 * MIN, until: x + 60 * MIN, w, d }); });
      if (has('g')) {
        // آية الجمعة قبل صلاة الجمعة بساعة، وليلة الجمعة بعد العشاء بنصف ساعة
        if (wd === 5) out.push({ id: 'w-' + d, k: 'g', at: ok(t.dhuhr) ? t.dhuhr - HOUR : localAt(d, 11, 0, tz), until: localAt(d + 1, 0, 0, tz), w: 'fri', d });
        if (wd === 4) out.push({ id: 'salah-' + d, k: 'g', at: ok(t.isha) ? t.isha + 30 * MIN : localAt(d, 21, 0, tz), until: localAt(d + 1, 9, 0, tz), w: 'salah', d });
      }
      // تذكير الختمة: الاثنين 8 مساءً، مرة في الأسبوع (خارج 10 مساءً - 7 صباحًا)
      if (has('k') && wd === 1) out.push({ id: 'kh-' + d, k: 'k', at: localAt(d, 20, 0, tz), until: localAt(d, 22, 0, tz), d });
    }
    // التذكير اليومي: بمنطقة جهاز المستخدم لا بمنطقة مدينة الصلاة
    if (has('d')) (o.ds || []).forEach(([dt, dz]) => { const t0 = civil(now, dz); for (let d = t0 - 1; d <= t0 + 2; d++) { const at = localAt(d, 0, dt, dz); out.push({ id: 'd-' + dt + '-' + dz + '-' + d, k: 'd', at, until: at + 3 * HOUR, dt, dz }); } });
    if (has('e')) {
      const adj = Math.max(-2, Math.min(2, Math.round(+o.hj || 0))), moon = o.moon || {}, hy0 = hijriOf(civil(now, RIYADH))[0];
      const ev = (id, day, h, x) => out.push({ id: id, k: 'e', at: localAt(day, h, 0, tz), until: localAt(day + 1, 0, 0, tz), x, hj: adj });
      for (let hy = hy0; hy <= hy0 + 1; hy++) {
        // رمضان: إعلان الرؤية مساء ليلة الترائي، وإلا صباح أول يوم حسب أم القرى
        let m = moonOf(moon, hy, RAMADAN), s = (m ? m.start : uqStart(hy, RAMADAN)) - adj;
        if (m) ev('ram-' + hy, s - (m.seen ? 1 : 2), 15, { w: m.seen ? 'ramSeen' : 'shaban', start: s, hy });
        else ev('ram-' + hy, s, 8, { w: 'ramUQ', hy });
        ev('ashr-' + hy, s + 19, 21, { w: 'ashr' });
        // عيد الفطر
        m = moonOf(moon, hy, SHAWWAL); s = (m ? m.start : uqStart(hy, SHAWWAL)) - adj;
        if (m && m.seen) ev('fitr-' + hy, s - 1, 15, { w: 'fitrSeen', start: s, hy });
        else if (m) { ev('fitrno-' + hy, s - 2, 15, { w: 'fitrNot', start: s, hy }); ev('fitr-' + hy, s, 8, { w: 'eid' }); }
        else ev('fitr-' + hy, s, 8, { w: 'fitrUQ' });
        // ذو الحجة: إعلان الرؤية، ثم صباح عرفة، ثم صباح الأضحى
        m = moonOf(moon, hy, HIJJA); s = (m ? m.start : uqStart(hy, HIJJA)) - adj;
        if (m && m.seen) ev('hijja-' + hy, s - 1, 15, { w: 'hijja', start: s });
        ev('arafah-' + hy, s + 8, 8, { w: 'arafah' });
        ev('adha-' + hy, s + 9, 8, { w: m ? 'eid' : 'adhaUQ' });
      }
    }
    return out;
  }
  G.TrtelEvents = { list, civil, hijriOf, uqStart, localAt, DAY };
})(typeof window !== 'undefined' ? window : globalThis);
