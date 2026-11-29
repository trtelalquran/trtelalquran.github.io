/* أوقات الصلاة: حساب فلكي على الجهاز بلا إنترنت (معادلات «Astronomical Algorithms» لميوس، بنفس طريقة مكتبة Adhan المفتوحة MIT).
   النسخة نفسها في تطبيق أندرويد (PrayerCalc.java)، فالموقع والتطبيق يعطيان الوقت نفسه بالدقيقة.
   أم القرى: الفجر 18.5° والعشاء بعد المغرب بـ90 دقيقة (120 في رمضان)، والدقائق تُقرَّب للأعلى كتقويم أم القرى. */
(function (G) {
  'use strict';
  const R = Math.PI / 180, rad = d => d * R, deg = r => r / R;
  const norm = (n, m) => n - m * Math.floor(n / m), unwind = a => norm(a, 360);
  const qshift = a => (a >= -180 && a <= 180) ? a : a - 360 * Math.round(a / 360);
  function julianDay(y, m, d) {
    const Y = m > 2 ? y : y - 1, M = m > 2 ? m : m + 12, A = Math.trunc(Y / 100), B = Math.trunc(2 - A + Math.trunc(A / 4));
    return Math.trunc(365.25 * (Y + 4716)) + Math.trunc(30.6001 * (M + 1)) + d + B - 1524.5;
  }
  function solar(jd) {
    const T = (jd - 2451545) / 36525;
    const L0 = unwind(280.4664567 + 36000.76983 * T + 0.0003032 * T * T);
    const Lp = unwind(218.3165 + 481267.8813 * T);
    const Om = unwind(125.04452 - 1934.136261 * T + 0.0020708 * T * T + T * T * T / 450000);
    const M = unwind(357.52911 + 35999.05029 * T - 0.0001537 * T * T), Mr = rad(M);
    const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Mr) + (0.019993 - 0.000101 * T) * Math.sin(2 * Mr) + 0.000289 * Math.sin(3 * Mr);
    const O = 125.04 - 1934.136 * T;
    const lam = rad(unwind(L0 + C - 0.00569 - 0.00478 * Math.sin(rad(O))));
    const JD = T * 36525 + 2451545;
    const th0 = unwind(280.46061837 + 360.98564736629 * (JD - 2451545) + 0.000387933 * T * T - T * T * T / 38710000);
    const dPsi = -17.2 / 3600 * Math.sin(rad(Om)) - 1.32 / 3600 * Math.sin(2 * rad(L0)) - 0.23 / 3600 * Math.sin(2 * rad(Lp)) + 0.21 / 3600 * Math.sin(2 * rad(Om));
    const dEps = 9.2 / 3600 * Math.cos(rad(Om)) + 0.57 / 3600 * Math.cos(2 * rad(L0)) + 0.1 / 3600 * Math.cos(2 * rad(Lp)) - 0.09 / 3600 * Math.cos(2 * rad(Om));
    const eps0 = 23.439291 - 0.013004167 * T - 0.0000001639 * T * T + 0.0000005036 * T * T * T;
    const epsA = rad(eps0 + 0.00256 * Math.cos(rad(O)));
    return {
      dec: deg(Math.asin(Math.sin(epsA) * Math.sin(lam))),
      ra: unwind(deg(Math.atan2(Math.cos(epsA) * Math.sin(lam), Math.cos(lam)))),
      st: th0 + dPsi * 3600 * Math.cos(rad(eps0 + dEps)) / 3600
    };
  }
  const interp = (y2, y1, y3, n) => { const a = y2 - y1, b = y3 - y2; return y2 + n / 2 * (a + b + n * (b - a)); };
  const interpA = (y2, y1, y3, n) => { const a = unwind(y2 - y1), b = unwind(y3 - y2); return y2 + n / 2 * (a + b + n * (b - a)); };
  function SolarTime(y, m, d, lat, lng) {
    const jd = julianDay(y, m, d), s = solar(jd), p = solar(jd - 1), n = solar(jd + 1), Lw = -lng;
    const m0 = norm((s.ra + Lw - s.st) / 360, 1);
    const th = unwind(s.st + 360.985647 * m0), a = unwind(interpA(s.ra, p.ra, n.ra, m0));
    const transit = (m0 + qshift(th - Lw - a) / -360) * 24;
    function hourAngle(h0, after) {
      const H0 = deg(Math.acos((Math.sin(rad(h0)) - Math.sin(rad(lat)) * Math.sin(rad(s.dec))) / (Math.cos(rad(lat)) * Math.cos(rad(s.dec)))));
      const mm = after ? m0 + H0 / 360 : m0 - H0 / 360;
      const T = unwind(s.st + 360.985647 * mm), A = unwind(interpA(s.ra, p.ra, n.ra, mm)), dl = interp(s.dec, p.dec, n.dec, mm);
      const H = T - Lw - A;
      const h = deg(Math.asin(Math.sin(rad(lat)) * Math.sin(rad(dl)) + Math.cos(rad(lat)) * Math.cos(rad(dl)) * Math.cos(rad(H))));
      return (mm + (h - h0) / (360 * Math.cos(rad(dl)) * Math.cos(rad(lat)) * Math.sin(rad(H)))) * 24;
    }
    return {
      transit, hourAngle,
      sunrise: hourAngle(-50 / 60, false), sunset: hourAngle(-50 / 60, true),
      afternoon(shadow) { const ang = deg(Math.atan(1 / (shadow + Math.tan(rad(Math.abs(lat - s.dec)))))); return hourAngle(ang, true); }
    };
  }
  /* ساعات عشرية (UTC) ← لحظة بالملّي ثانية، بالثانية الصحيحة كما في Adhan */
  function utc(y, m, d, hrs) {
    if (!isFinite(hrs)) return NaN;
    const h = Math.floor(hrs), mi = Math.floor((hrs - h) * 60), se = Math.floor((hrs - (h + mi / 60)) * 3600);
    return Date.UTC(y, m - 1, d, h, mi, se);
  }
  const MIN = 60000;
  /* طرق الحساب: [الفجر°، العشاء° أو 0، فاصل العشاء بالدقائق، المغرب°، تعديلات الطريقة {fajr..isha}، التقريب للأعلى] */
  const METHODS = {
    umm: { f: 18.5, i: 0, iv: 90, up: true },
    mwl: { f: 18, i: 17, adj: { dhuhr: 1 } },
    egypt: { f: 19.5, i: 17.5, adj: { dhuhr: 1 } },
    karachi: { f: 18, i: 18, adj: { dhuhr: 1 } },
    dubai: { f: 18.2, i: 18.2, adj: { sunrise: -3, dhuhr: 3, asr: 3, maghrib: 3 } },
    kuwait: { f: 18, i: 17.5 },
    qatar: { f: 18, i: 0, iv: 90 },
    singapore: { f: 20, i: 18, adj: { dhuhr: 1 }, up: true },
    turkey: { f: 18, i: 17, adj: { sunrise: -7, dhuhr: 5, asr: 4, maghrib: 7 } },
    isna: { f: 15, i: 15, adj: { dhuhr: 1 } },
    tehran: { f: 17.7, i: 14, mg: 4.5 },
    algeria: { f: 18, i: 17, adj: { maghrib: 3 } },
    morocco: { f: 19, i: 17, adj: { maghrib: 3 } },
    tunisia: { f: 18, i: 18, adj: { maghrib: 3 } },
    jordan: { f: 18, i: 18, adj: { maghrib: 6 } },
    oman: { f: 17.7, i: 18, adj: { maghrib: 6 } },
    france: { f: 12, i: 12 }
  };
  const KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  /* p: {lat, lng, method, hanafi, ramadan, adj:{...}} ، والتاريخ y/m/d هو التاريخ في مدينة المستخدم */
  function times(p, y, m, d) {
    const M = METHODS[p.method] || METHODS.umm, lat = p.lat, lng = p.lng;
    const st = SolarTime(y, m, d, lat, lng);
    const t = new Date(Date.UTC(y, m - 1, d + 1)), ty = t.getUTCFullYear(), tm = t.getUTCMonth() + 1, td = t.getUTCDate();
    const st2 = SolarTime(ty, tm, td, lat, lng);
    const dhuhr = utc(y, m, d, st.transit), sunrise = utc(y, m, d, st.sunrise), sunset = utc(y, m, d, st.sunset);
    const asr = utc(y, m, d, st.afternoon(p.hanafi ? 2 : 1));
    const night = utc(ty, tm, td, st2.sunrise) - sunset;
    const rule = lat > 48 ? 1 / 7 : 1 / 2;
    let fajr = utc(y, m, d, st.hourAngle(-M.f, false));
    const safeF = sunrise - rule * night;
    if (isNaN(fajr) || safeF > fajr) fajr = Math.round(safeF / 1000) * 1000;
    let isha;
    const iv = M.iv ? M.iv + (p.ramadan && p.method === 'umm' ? 30 : 0) : 0;
    if (iv) isha = sunset + iv * MIN;
    else {
      isha = utc(y, m, d, st.hourAngle(-M.i, true));
      const safeI = sunset + rule * night;
      if (isNaN(isha) || safeI < isha) isha = Math.round(safeI / 1000) * 1000;
    }
    let maghrib = sunset;
    if (M.mg) { const a = utc(y, m, d, st.hourAngle(-M.mg, true)); if (sunset < a && isha > a) maghrib = a; }
    const raw = { fajr, sunrise, dhuhr, asr, maghrib, isha }, out = {};
    KEYS.forEach(k => {
      const v = raw[k] + (((M.adj || {})[k] || 0) + ((p.adj || {})[k] || 0)) * MIN;
      const s = Math.floor(v / 1000) % 60;
      out[k] = isNaN(v) ? NaN : v - s * 1000 + (M.up ? (s > 0 ? MIN : 0) : (s >= 30 ? MIN : 0));
    });
    return out;
  }
  /* الطريقة المعتمدة في كل بلد (تلقائيًا)، والمذهب الحنفي افتراضي حيث يغلب */
  const BY_CC = {
    SA: 'umm', YE: 'umm', EG: 'egypt', SD: 'egypt', LY: 'egypt', SY: 'egypt', LB: 'egypt', IQ: 'mwl', PS: 'egypt',
    AE: 'dubai', KW: 'kuwait', QA: 'qatar', BH: 'umm', OM: 'oman', JO: 'jordan', DZ: 'algeria', MA: 'morocco', TN: 'tunisia', FR: 'france',
    TR: 'turkey', IR: 'tehran', PK: 'karachi', IN: 'karachi', BD: 'karachi', AF: 'karachi',
    SG: 'singapore', MY: 'singapore', ID: 'singapore', BN: 'singapore', US: 'isna', CA: 'isna'
  };
  const HANAFI_CC = { PK: 1, IN: 1, BD: 1, AF: 1, TR: 1 };
  G.TrtelPrayerCore = { times, METHODS, KEYS, BY_CC, HANAFI_CC };
})(typeof window !== 'undefined' ? window : globalThis);
