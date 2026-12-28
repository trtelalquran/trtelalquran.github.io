/* أوقات الصلاة في الموقع والتطبيق (2026-11-29): شريط تحت التاريخ، وقسم في الإعدادات (إظهار/إخفاء، المدينة، العصر، طريقة الحساب).
   الحساب في prayer/core.js على الجهاز بلا إنترنت. الإعدادات في localStorage.prayer.
   داخل تطبيق أندرويد تُرسل الإعدادات لـTrtelNative.prayer ليحسب الأوقات نفسها للإشعار والويدجت، وتظهر خيارات الإشعار، ومعها تنبيه إشعارات فضائل القرآن والمناسبات (nsound). */
(function () {
  'use strict';
  const C = window.TrtelPrayerCore; if (!C) return;
  /* LITE (محطات ترتيل، 2026-12-28): صفحة مستقلة تأخذ من هنا المواقيت واختيار المدينة والشاشة الخافتة بالإعدادات نفسها، بلا شريط ولا إشعارات.
     window.TrLite = { save() } يُستدعى بعد حفظ أي إعداد */
  const LITE = window.TrLite || null, TRL = window.TRL || null, AR = !TRL, B = TRL || LITE ? '../' : '';
  const S_AR = {
    h: 'أوقات الصلاة', hIn: 'مواقيت الصلاة في {c}', show: 'إظهار مواقيت الصلوات', city: 'المدينة', change: 'تغيير', here: 'موقعي الحالي', search: 'ابحث عن مدينتك', none: 'لا نتائج',
    asr: 'وقت العصر', asrStd: 'الجمهور (شافعي، مالكي، حنبلي)', asrHan: 'الحنفي', method: 'طريقة الحساب', auto: 'تلقائي حسب البلد',
    fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asrN: 'العصر', maghrib: 'المغرب', isha: 'العشاء', left: 'بقي {t}', ago: 'مضى {t}', hjNote: 'اليوم {d} بتقويم أم القرى، وتعديلك للتاريخ الهجري {n}', hjKeep: 'إبقاء', hjReset: 'إعادة إلى الصفر', fmtL: 'صيغة الوقت', hjL: 'تعديل التاريخ الهجري (بالأيام)', fmtAuto: 'تلقائي حسب الجهاز', h12: '12 ساعة (ص/م)', h24: '24 ساعة', locFail: 'تعذّر تحديد الموقع',
    dk: 'ومضة ذكر', dkD: 'أذكار قصيرة تظهر خلال اليوم وتختفي من تلقاء نفسها', dkRate: 'عدد المرات في اليوم', dkTr: 'نص الذكر', dkTrAr: 'عربي فقط', dkTrBoth: 'عربي مع المعنى',
    dkF: 'الخط', dkBg: 'خلفية الذكر', dkClr: 'شفاف', dkMo: 'حركة الظهور', dkMoE: 'من الطرف', dkMoM: 'من الوسط', dkMoP: 'عادية', dkMk: 'لون التمييز', dkInk: 'لون النص', dkInkA: 'تلقائي', dkInkD: 'غامق', dkInkL: 'فاتح',
    kh: 'تذكير الختمة', khD: 'مرة في الأسبوع (الاثنين 8 مساءً): أين وصلت في مصحف بدأت الاستماع إليه ولم تكمله.', khT: 'أكمل ختمتك', khL: 'وصلت إلى سورة {s}',
    wpA: 'تصلك هذه الإشعارات ولو أغلقت الموقع والمتصفح. يُحفظ عنوان إشعارات متصفحك ومدينتك في خادم ترتيل لإرسالها، ويُحذف عند إيقافها.',
    ntDuck: "خفض صوت التلاوة عند الإشعارات", ntDuckD: "عند وصول إشعار ينخفض صوت التلاوة لحظات ثم يعود. وبدونه يبقى الصوت كما هو.", sndTone: "نغمة بلا اهتزاز", ncat: "نوع الإشعارات", ncatD: "التذكيرات تظهر حتى في وضع «عدم الإزعاج» إذا كان الجهاز يسمح بالتذكيرات، والإشعارات العادية لا تظهر فيه.", ncatR: "تذكيرات", ncatN: "إشعارات عادية",
    rm1: 'التذكير الأول قبل الصلاة', rm2: 'التذكير الثاني قبل الصلاة', rmD: 'استعد للصلاة، قبل الأذان بالوقت الذي تختاره', rmB: 'قبل الأذان بـ', rmP: 'الصلوات', rmT: 'استعد لصلاة {p}', rmL: 'بقي على {p} {t}',
    ntf: 'تنبيه وقت الصلاة', ntfOn: 'إشعار عند الأذان', nt: 'الإشعارات', ntPr: 'مواقيت الصلوات', nowT: 'حان وقت صلاة {p}', ntWeb: 'إشعار عند الأذان ما دام الموقع مفتوحًا', wp: 'حتى لو كان الموقع مغلقًا', wpD: 'يصلك إشعار الأذان ولو أغلقت الموقع والمتصفح. يُحفظ عنوان إشعارات متصفحك ومدينتك في خادم ترتيل لإرسال الإشعار، ويُحذف عند الإيقاف.', wpIos: 'في الآيفون تحتاج أولًا تثبيت ترتيل على شاشتك:\n1. اضغط زر المشاركة ⬆️ أسفل سفاري\n2. اختر «إضافة إلى الشاشة الرئيسية»\n3. افتح ترتيل من أيقونته الجديدة وفعّل الإشعار', wpFail: 'تعذّر التفعيل، حاول مرة أخرى.', ntBlk: 'الإشعارات محظورة لهذا الموقع، ويمكن السماح بها من إعدادات المتصفح.', ntLive: 'الإشعار الحي قبل الصلاة', preW: 'يبدأ قبل الأذان بـ', ntEv: 'المناسبات', ntEvD: 'تذكير بدخول رمضان، والعشر الأواخر منه، وعيد الفطر، وعشر ذي الحجة، ويوم عرفة، وعيد الأضحى، حسب رؤية الهلال أو تقويم أم القرى، مع تعديل التاريخ الهجري في إعداداتك.', ntGen: 'الإشعارات العامة', ntGenD: 'آية من فضائل القرآن كل جمعة قبل الصلاة بساعة، وليلة الجمعة بعد العشاء تذكير بالصلاة على النبي ﷺ.', ntOnN: '{n} من 5 مفعّلة', adMor: 'أذكار الصباح', adEve: 'أذكار المساء', ntAdh: 'أذكار الصباح والمساء', ntAdhD: 'تذكير قبل الشروق وقبل المغرب بنصف ساعة، ويختفي بعد ساعة ونصف.', prs: 'إعداد مواقيت الصلوات', snd: 'التنبيه', sndSound: 'نغمة واهتزاز', sndVib: 'اهتزاز فقط', sndSil: 'صامت', nh: 'إشعارات فضائل القرآن ورمضان والعيدين',
    pre: 'إشعار حيّ قبل الصلاة', off: 'بدون', min: '{n} دقيقة', dis: 'يختفي الإشعار بعد', note: 'الحساب فلكي على جهازك، وقد يختلف دقيقة أو دقيقتين عن تقويم مسجدك.',
    m_umm: 'أم القرى (السعودية)', m_mwl: 'رابطة العالم الإسلامي', m_egypt: 'الهيئة المصرية للمساحة', m_karachi: 'جامعة العلوم الإسلامية بكراتشي', m_dubai: 'دبي',
    m_kuwait: 'الكويت', m_qatar: 'قطر', m_singapore: 'سنغافورة وماليزيا وإندونيسيا', m_turkey: 'رئاسة الشؤون الدينية التركية', m_isna: 'أمريكا الشمالية',
    m_algeria: 'الجزائر', m_morocco: 'المغرب', m_tunisia: 'تونس', m_jordan: 'الأردن', m_france: 'فرنسا', dim: 'شاشة خافتة', midN: 'نصف الليل', lastT: 'الثلث الأخير'
  };
  const S_EN = {
    h: 'Prayer times', hIn: 'Prayer times in {c}', show: 'Show prayer times', city: 'City', change: 'Change', here: 'My current location', search: 'Search for your city', none: 'No results',
    asr: 'Asr time', asrStd: 'Standard (Shafi, Maliki, Hanbali)', asrHan: 'Hanafi', method: 'Calculation method', auto: 'Automatic by country',
    fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asrN: 'Asr', maghrib: 'Maghrib', isha: 'Isha', left: '{t} left', ago: '{t} ago', hjNote: 'Today is {d} by Umm al-Qura, and your Hijri adjustment is {n}.', hjKeep: 'Keep', hjReset: 'Reset to 0', fmtL: 'Time format', hjL: 'Hijri date adjustment (days)', fmtAuto: 'Automatic (device)', h12: '12-hour (AM/PM)', h24: '24-hour', locFail: 'Could not get your location',
    kh: 'Khatmah reminder', khD: 'Once a week (Monday, 8 PM): where you stopped in a full recitation you started listening to and have not finished.', khT: 'Continue your khatmah', khL: 'You reached Surah {s}',
    wpA: 'These notifications reach you even after closing the site and the browser. Your browser’s notification address and your city are kept on the Trtel server to send them, and deleted when you turn them off.',
    dk: 'A Moment of Dhikr', dkD: 'Short dhikr that appears during the day and disappears by itself', dkRate: 'Times per day', dkTr: 'Dhikr text', dkTrAr: 'Arabic only', dkTrBoth: 'Arabic with meaning',
    dkF: 'Font', dkBg: 'Dhikr background', dkClr: 'Transparent', dkMo: 'Opening motion', dkMoE: 'From the edge', dkMoM: 'From the middle', dkMoP: 'Simple', dkMk: 'Highlight color', dkInk: 'Text color', dkInkA: 'Auto', dkInkD: 'Dark', dkInkL: 'Light',
    ntf: 'Prayer time alert', ntfOn: 'Notify at prayer time', nt: 'Notifications', ntPr: 'Prayer times', nowT: 'Time for {p} prayer', ntWeb: 'Notify at the adhan while the site is open', wp: 'Even when the site is closed', wpD: 'Get the adhan notification even after closing the site and the browser. Your browser’s notification address and your city are kept on the Trtel server to send it, and deleted when you turn this off.', wpIos: 'On iPhone, first add Trtel to your Home Screen:\n1. Tap the Share button ⬆️ at the bottom of Safari\n2. Choose “Add to Home Screen”\n3. Open Trtel from its new icon and turn on the notification', wpFail: 'Could not turn it on. Please try again.', ntBlk: 'Notifications are blocked for this site. You can allow them in your browser settings.', ntLive: 'Live notification before prayer', preW: 'Starts before the adhan by', ntEv: 'Occasions', ntEvD: 'Reminders for the start of Ramadan and its last ten nights, Eid al-Fitr, the first ten days of Dhul Hijjah, the Day of Arafah and Eid al-Adha, by moon sighting or the Umm al-Qura calendar, with the Hijri date adjustment in your settings.', ntGen: 'General notifications', ntGenD: 'A verse on the virtues of the Quran every Friday, an hour before the prayer, and on Thursday night after Isha a reminder to send blessings upon the Prophet ﷺ.', ntOnN: '{n} of 5 on', adMor: 'Morning adhkar', adEve: 'Evening adhkar', ntAdh: 'Morning and evening adhkar', ntAdhD: 'A reminder half an hour before sunrise and before Maghrib, removed after an hour and a half.', prs: 'Prayer time settings', snd: 'Alert', sndSound: 'Sound and vibration', sndVib: 'Vibration only', sndSil: 'Silent', nh: 'Virtues of the Quran, Ramadan and Eid notifications', ntDuck: "Lower recitation volume for notifications", ntDuckD: "When a notification arrives, the recitation gets quieter for a moment, then returns. When off, the volume stays as it is.", sndTone: "Sound without vibration", ncat: "Notification type", ncatD: "Reminders show even in Do Not Disturb if your device allows reminders; regular notifications don’t.", ncatR: "Reminders", ncatN: "Regular notifications", rm1: 'First prayer reminder', rm2: 'Second prayer reminder', rmD: 'Get ready for prayer, before the adhan by the time you choose', rmB: 'Before the adhan by', rmP: 'Prayers', rmT: 'Get ready for {p} prayer', rmL: '{t} left until {p}',
    pre: 'Live notification before prayer', off: 'Off', min: '{n} min', dis: 'Notification disappears after', note: 'Times are calculated on your device and may differ by a minute or two from your mosque timetable.',
    m_umm: 'Umm al-Qura (Saudi Arabia)', m_mwl: 'Muslim World League', m_egypt: 'Egyptian General Authority', m_karachi: 'University of Islamic Sciences, Karachi', m_dubai: 'Dubai',
    m_kuwait: 'Kuwait', m_qatar: 'Qatar', m_singapore: 'Singapore, Malaysia and Indonesia', m_turkey: 'Diyanet (Türkiye)', m_isna: 'North America (ISNA)',
    m_algeria: 'Algeria', m_morocco: 'Morocco', m_tunisia: 'Tunisia', m_jordan: 'Jordan', m_france: 'France', dim: 'Dim screen', midN: 'Midnight', lastT: 'Last third of the night'
  };
  /* النصوص: العربية في الصفحة العربية، وفي صفحات اللغات من نصوص اللغة (مفاتيح pr_*) إن وُجدت وإلا الإنجليزية */
  const t = k => AR ? S_AR[k] : ((TRL.t && TRL.t['pr_' + k]) || (TRL.t && TRL.t[k]) || S_EN[k]);
  const NAMES = { fajr: 'fajr', sunrise: 'sunrise', dhuhr: 'dhuhr', asr: 'asrN', maghrib: 'maghrib', isha: 'isha' };
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const NATIVE = window.TrtelNative && typeof window.TrtelNative.prayer === 'function' ? window.TrtelNative : null;

  /* ---------- الإعدادات ---------- */
  const DEF = { on: true, city: null, method: 'auto', asr: 'auto', notify: false, sound: 'sound', nsound: 'sound', gen: true, ev: true, pre: 15, dismiss: 30, h24: 'auto', hijri: 0, r1: false, r1m: 15, r1s: 'sound', r1d: 5, r2: false, r2m: 5, r2s: 'sound', r2d: 5 };
  /* تذكيرا ما قبل الصلاة (2026-12-10): مقفلان افتراضيًا، ولكل منهما وقته وصلواته وتنبيهه ومدة اختفائه، ولا يمسّان الإشعار الحي */
  const PK = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const rp = i => { const v = P['r' + i + 'p']; return Array.isArray(v) ? v.filter(k => PK.includes(k)) : PK.slice(); };
  const rem = i => ({ on: !!P['r' + i], m: +P['r' + i + 'm'] || (i === 1 ? 15 : 5), p: rp(i), s: P['r' + i + 's'] || 'sound', d: +P['r' + i + 'd'] || 5 });
  let P = Object.assign({}, DEF);
  try { Object.assign(P, JSON.parse(localStorage.getItem('prayer') || '{}')); } catch (e) {}
  /* الإشعار الحي صار بندًا مستقلًا عن تنبيه الأذان (2026-12-03): من لم يفعّل التنبيه لا يبدأ عنده الإشعار الحي فجأة */
  if (!P.nv) { if (!P.notify) P.pre = 0; P.nv = 1; try { localStorage.setItem('prayer', JSON.stringify(P)); } catch (e) {} }
  /* تعديل التاريخ الهجري −2…+2 يوم: يطبَّق على التاريخ المعروض في أعلى الصفحة (يقرؤه index.html من window.TrHijri) ويُرسل للتطبيق */
  const hj = () => Math.max(-2, Math.min(2, Math.round(+P.hijri || 0)));
  window.TrHijri = hj();
  const devTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } };
  /* قبل اختيار المدينة: مدينة مبدئية من توقيت الجهاز (مكة المكرمة لتوقيت الرياض) تظهر باسمها ليغيّرها المستخدم */
  const TZ0 = {
    'Asia/Riyadh': ['مكة المكرمة', 'Makkah', 'SA', 21.4225, 39.8262], 'Asia/Dubai': ['دبي', 'Dubai', 'AE', 25.0772, 55.3093], 'Asia/Kuwait': ['الكويت', 'Kuwait City', 'KW', 29.3697, 47.9783],
    'Asia/Qatar': ['الدوحة', 'Doha', 'QA', 25.2854, 51.531], 'Asia/Bahrain': ['المنامة', 'Manama', 'BH', 26.2279, 50.5857], 'Asia/Muscat': ['مسقط', 'Muscat', 'OM', 23.5841, 58.4078],
    'Africa/Cairo': ['القاهرة', 'Cairo', 'EG', 30.0626, 31.2497], 'Asia/Amman': ['عمّان', 'Amman', 'JO', 31.9552, 35.945], 'Asia/Baghdad': ['بغداد', 'Baghdad', 'IQ', 33.3406, 44.4009],
    'Europe/Istanbul': ['إسطنبول', 'Istanbul', 'TR', 41.0138, 28.9497], 'Asia/Karachi': ['كراتشي', 'Karachi', 'PK', 24.8608, 67.0104], 'Asia/Jakarta': ['جاكرتا', 'Jakarta', 'ID', -6.2146, 106.8451],
    'Europe/London': ['لندن', 'London', 'GB', 51.5085, -0.1257], 'Africa/Casablanca': ['الدار البيضاء', 'Casablanca', 'MA', 33.5883, -7.6114], 'Africa/Algiers': ['الجزائر', 'Algiers', 'DZ', 36.7323, 3.0875]
  };
  function city() {
    if (P.city && isFinite(P.city.lat)) return P.city;
    const z = devTz(), c = TZ0[z] || TZ0['Asia/Riyadh'];
    return { ar: c[0], en: c[1], cc: c[2], lat: c[3], lng: c[4], tz: TZ0[z] ? z : 'Asia/Riyadh', guess: true };
  }
  const cname = c => (AR && c.ar) || c.en || c.ar || '';
  const method = c => P.method !== 'auto' && C.METHODS[P.method] ? P.method : (C.BY_CC[c.cc] || 'mwl');
  const hanafi = c => P.asr === 'hanafi' || (P.asr === 'auto' && !!C.HANAFI_CC[c.cc]);
  function save() {
    try { localStorage.setItem('prayer', JSON.stringify(P)); } catch (e) {}
    window.TrHijri = hj(); if (LITE) return LITE.save && LITE.save(); push(); if (window.TrCmp) TrCmp(); draw(true); drawCard(true); drawTab(true); drawSet(); hjNote(); webNotify(); wpSync(); webAdh(); webDhikr();
  }
  /* للتطبيق: كل ما يلزمه ليحسب بنفسه (المدينة والطريقة والعصر) مع خيارات الإشعار وأسماء الصلوات بلغة الواجهة */
  function push() {
    if (!NATIVE) return;
    const c = city();
    try {
      NATIVE.prayer(JSON.stringify({
        on: !!P.on, lat: c.lat, lng: c.lng, tz: c.tz, city: cname(c), method: method(c), hanafi: hanafi(c),
        notify: !!P.notify, sound: P.sound, nsound: P.nsound || 'sound', esound: P.esound || P.nsound || 'sound', gen: P.gen !== false, ev: P.ev !== false, pre: +P.pre || 0, dismiss: +P.dismiss || 30, hijri: hj(), adh: !!P.adh, asound: P.asound || P.nsound || 'sound', rem: [rem(1), rem(2)], ncat: P.ncat === 'rem' ? 'rem' : 'norm',
        /* مدينة مبدئية لم يخترها المستخدم: التطبيق يقدّر إشعاري الجمعة بساعة الجوال إن كانت منطقته غير منطقة المدينة */ guess: !!c.guess
      }));
    } catch (e) {}
  }

  /* ---------- الحساب ---------- */
  function ymd(ms, tz) {
    try {
      const p = new Intl.DateTimeFormat('en-US-u-ca-gregory-nu-latn', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date(ms));
      const g = k => +p.find(x => x.type === k).value; return [g('year'), g('month'), g('day')];
    } catch (e) { const d = new Date(ms); return [d.getFullYear(), d.getMonth() + 1, d.getDate()]; }
  }
  function ramadan(ms, tz) {
    try { return new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura-nu-latn', { timeZone: tz, month: 'numeric' }).format(new Date(ms)) === '9'; } catch (e) { return false; }
  }
  function day(ms) {
    const c = city(), d = ymd(ms, c.tz);
    return C.times({ lat: c.lat, lng: c.lng, method: method(c), hanafi: hanafi(c), ramadan: ramadan(ms, c.tz) }, d[0], d[1], d[2]);
  }
  /* الصلاة القادمة (بلا الشروق) ووقتها؛ بعد العشاء فجر الغد */
  function next(now, seq) {
    const T = day(now); let prev = NaN;
    for (const k of seq || FIVE) { if (T[k] > now) return { k, at: T[k], T, prev: isNaN(prev) ? day(now - 86400000).isha : prev }; if (!isNaN(T[k])) prev = T[k]; }
    const T2 = day(now + 86400000); return { k: 'fajr', at: T2.fajr, T, tomorrow: true, prev };
  }
  const FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  /* وقت الصلاة: 24 ساعة أو 12 حسب الإعداد؛ ap=true يُبقي ص/م (في البطاقة)، وبدونه تُحذف (الشريط الضيق) */
  /* تلقائي: داخل التطبيق من إعداد ساعة الجهاز، وفي المتصفح مما يعطيه المتصفح (لغة النظام أو المتصفح) */
  function is24() {
    if (P.h24 !== 'auto' && P.h24 != null) return !!+P.h24;
    try { if (window.TrtelNative && TrtelNative.is24h) return !!TrtelNative.is24h(); } catch (e) {}
    try { return /^h2/.test(new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hourCycle || ''); } catch (e) { return false; }
  }
  function fmt(ms, ap, tz) {
    const c = tz ? { tz } : city(), loc = AR ? 'ar-u-nu-latn' : TRL.loc + '-u-nu-latn', H = is24();
    try {
      const p = new Intl.DateTimeFormat(loc, { timeZone: c.tz, hour: H ? '2-digit' : 'numeric', minute: '2-digit', hour12: !H }).formatToParts(new Date(ms));
      return (ap ? p : p.filter(x => x.type !== 'dayPeriod')).map(x => x.value).join('').trim();
    } catch (e) { return new Date(ms).toLocaleTimeString(); }
  }
  /* الباقي بالثواني للبطاقة */
  function leftS(ms) {
    const x = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(x / 3600), p = n => String(n).padStart(2, '0');
    return h + ':' + p(Math.floor(x / 60) % 60) + ':' + p(x % 60);
  }
  function left(ms) { return t('left').replace('{t}', leftS(ms)); }
  /* بعد الأذان «مضى» محسوبًا من الأذان بالثواني، مدة «يختفي الإشعار بعد» (30 افتراضيًا) في الموقع والتطبيق كالإشعار والويدجت والساعة (2026-12-04؛ كانت الإقامة + 30) */
  const agoMin = () => +P.dismiss || 30;
  function phase(now) {
    const n = next(now), pk = FIVE[(FIVE.indexOf(n.k) + 4) % 5];
    if (!isNaN(n.prev) && now >= n.prev && now - n.prev < agoMin() * 60000) return { ago: true, k: pk, ms: now - n.prev, n };
    return { ago: false, k: n.k, ms: n.at - now, n };
  }
  const since = ms => t('ago').replace('{t}', leftS(ms));
  /* عدّاد تبويب الصلاة (2026-12-06): الشروق داخل العدّاد («متبقي على الشروق» ثم «مضى على الشروق» بنفس مدة «مضى») ولا إشعار له */
  const CNT = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  function phase6(now) {
    const n = next(now, CNT), pk = CNT[(CNT.indexOf(n.k) + 5) % 6];
    if (!isNaN(n.prev) && now >= n.prev && now - n.prev < agoMin() * 60000) return { ago: true, k: pk, ms: now - n.prev, n };
    return { ago: false, k: n.k, ms: n.at - now, n };
  }
  /* أذكار الصباح والمساء (2026-12-10): زر كل منهما يظهر ساعة ونصفًا تبدأ قبل الشروق/المغرب بنصف ساعة (وقت إشعارها في التطبيق).
     يرجع الظاهر الآن (m أو e أو '') ووقت التغيّر التالي، فلا حساب كل ثانية */
  function adhWin(now) {
    const T = day(now), W = [['m', T.sunrise], ['e', T.maghrib], ['m', day(now + 86400000).sunrise]]; let nx = Infinity;
    for (const [k, at] of W) { if (isNaN(at)) continue; const a = at - 1800000, b = at + 3600000;
      if (now >= a && now < b) return { k, nx: b }; if (a > now) nx = Math.min(nx, a); }
    return { k: '', nx: isFinite(nx) ? nx : now + 3600000 };
  }
  /* الليل من المغرب إلى الفجر: نصفه وثلثه الأخير، لليلة الجارية (قبل الفجر) أو القادمة */
  function night(now) {
    const T = day(now), y = now < T.fajr, m = y ? day(now - 86400000).maghrib : T.maghrib, f = y ? T.fajr : day(now + 86400000).fajr;
    if (isNaN(m) || isNaN(f) || f <= m) return null;
    return { midN: m + (f - m) / 2, lastT: m + (f - m) * 2 / 3 };
  }
  /* لمس أي وقت في التبويب: «باقي …» أو «مضى …» من الآن بدل الوقت، يرجع بعد دقيقة أو بلمسة ثانية */
  const TAP = {};
  const hmT = ms => { const m = Math.max(0, Math.ceil(ms / 60000)); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
  const rel = (at, now) => t(at > now ? 'left' : 'ago').replace('{t}', leftS(Math.abs(at - now)));

  /* ---------- الشريط تحت التاريخ ---------- */
  const css = document.createElement('style');
  css.textContent = `
.prs{display:flex;align-items:stretch;justify-content:center;gap:4px;margin:6px auto 2px;max-width:560px;padding:6px 6px;border:1px solid var(--line);border-radius:16px;background:var(--panel,transparent)}
:root[data-skin="blue"] .prs{background:var(--tone,rgba(255,255,255,.12));border-color:transparent}
.prs[hidden]{display:none}
.hjn{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px 10px;margin:6px auto 2px;max-width:560px;padding:7px 12px;border:1px dashed var(--line);border-radius:14px;font-size:12.5px;color:var(--mut);text-align:center}
.hjn[hidden]{display:none}.hjn span{flex:1 1 100%}
.hjn button{all:unset;cursor:pointer;padding:3px 12px;border-radius:999px;border:1px solid var(--line);color:var(--ink);font-size:12.5px}
.hjn button.r{background:var(--on);color:var(--on-ink);border-color:var(--on)}
html.cmp .hjn,html.embed .hjn,html.mread .hjn{display:none!important}
.prs button{all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0;padding:2px 6px;border-inline-end:1px solid var(--line);font-size:11px;color:var(--mut);line-height:1.35;white-space:nowrap}
.prs button b{font-size:12.5px;color:var(--ink);max-width:92px;overflow:hidden;text-overflow:ellipsis}
/* الباقي فوق وواضح، واسم المدينة صغير تحته (2026-12-08) */
.prs button .lf{order:-1;font-variant-numeric:tabular-nums;font-size:13.5px;font-weight:600;color:var(--ink)}
.prs button b{font-size:11px!important;font-weight:400;color:var(--mut)!important}
.prs div{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;font-size:11.5px;color:var(--mut);line-height:1.4;border-radius:10px;padding:2px 0}
.prs div b{font-size:13.5px;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums}
.prs div.nx{background:var(--rec);color:#fff}.prs div.nx b{color:#fff}
:root[data-theme="dark"] .prs div.nx{background:var(--gold);color:var(--on-ink)}:root[data-theme="dark"] .prs div.nx b{color:var(--on-ink)}
.prs div.ps{opacity:.55}
@media (max-width:380px){.prs button b{max-width:60px}.prs div{font-size:10.5px}.prs div b{font-size:12px}}
html.cmp .prs,html.cmp .prl{display:none!important}
/* المصحف بجانب المشغّل العائم: البطاقة لا تظهر فوق لوحة التفسير */
html[data-v="mushaf"] .prl,html.mread .prl,html.embed .prl{display:none!important}
/* العرض الأفقي الواسع: قائمة فوق «قوائم التشغيل» بدل الشريط، والعدّاد شريط يشبه مؤشّر كل ثيم */
.prl{display:none}
@media (min-width:920px) and (orientation:landscape) and (min-height:431px){
  .prs{display:none!important}
  .prl{display:block}.prl[hidden]{display:none}
  .prcol{min-width:0;padding-block:20px 0;padding-inline-start:40px;border-inline-start:1px solid var(--gold);min-height:420px}
  :root[data-theme="dark"] .prcol{border-inline-start-color:var(--line)}
  .prcol>.lists{padding:0!important;border:0!important;min-height:0!important;margin-top:0}
  .prcol>.prl{padding-bottom:22px;margin-bottom:20px;border-bottom:1px solid var(--line)}
  :root[data-skin="blue"] .prcol{border:0;padding:0;min-height:0}
  :root[data-skin="blue"] .prcol>.prl{background:var(--card);border:0;border-radius:28px;padding:20px 24px;margin:14px 0 0}
  :root[data-skin="blue"] .prcol>.lists{padding:20px 24px!important;margin-top:14px}
}
.prl .ph{font:700 24px/1.4 var(--display,var(--body));color:var(--ink);text-align:center;margin:0 0 12px;text-wrap:balance}
.prl .ph button{all:unset;cursor:pointer;border-bottom:1px dashed var(--mut)}
.prl .bg{display:flex;align-items:center;justify-content:space-between;gap:12px;background:var(--rec);color:#fff;border-radius:16px;padding:12px 16px}
.prl .bg>b{font:700 40px/1.2 var(--display,var(--body));min-width:0}
.prl .bg>span{display:flex;flex-direction:column;align-items:flex-end;flex:none}
.prl .bg .lf{font-size:13px;display:flex;align-items:baseline;gap:6px}
.prl .bg em{font-style:normal;font-size:30px;font-weight:700;line-height:1.15;font-variant-numeric:tabular-nums;direction:ltr}
.prl .bg small{font-size:15px;opacity:.9;font-variant-numeric:tabular-nums}
:root[data-theme="dark"] .prl .bg{background:var(--gold);color:var(--on-ink)}
.prl .pb{position:relative;height:4px;border-radius:2px;background:var(--line);margin:10px 0 8px;overflow:hidden}
.prl .pb i{position:absolute;inset-block:0;inset-inline-start:0;background:var(--gold);border-radius:2px}
:root[data-skin="blue"] .prl .pb i{background:var(--rec)}
.prl ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.prl li{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 2px;border:1px solid var(--line);border-radius:12px;font-size:13px;color:var(--mut);min-width:0}
.prl li b{font-size:14.5px;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}
.prset{margin:0 0 26px}.prset .row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 4px;border-bottom:1px solid var(--line);font-size:15px}
.prset .row>span{flex:1;min-width:0}.prset .row small{display:block;color:var(--mut);font-size:12.5px;margin-top:2px}
.prset select,.prset .cbtn{font:inherit;font-size:14px;color:var(--ink);background:var(--panel,transparent);border:1px solid var(--line);border-radius:12px;padding:8px 10px;max-width:58%}
.prset .cbtn{cursor:pointer}
.prset .tg{appearance:none;-webkit-appearance:none;flex:none;width:46px;height:26px;border-radius:13px;background:var(--line);position:relative;cursor:pointer;margin:0;transition:background .15s}
.prset .tg::after{content:"";position:absolute;top:3px;inset-inline-start:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:inset-inline-start .15s}
.prset .tg:checked{background:var(--rec)}.prset .tg:checked::after{inset-inline-start:23px}
:root[data-theme="dark"] .prset .tg:checked{background:var(--gold)}
.prset .nt{color:var(--mut);font-size:12.5px;padding:10px 4px 0;line-height:1.7}
.prset h3{font:700 14px var(--body);color:var(--mut);margin:18px 4px 2px}
.prset .mlist{margin-top:2px}.prset .mlist small{color:var(--mut);font-size:12.5px;font-weight:400}.prset.gen{margin-bottom:18px}
.ntp .row.it{font-weight:600}.ntp .row.it small{font-weight:400;line-height:1.6}
.ntp .row.sub{padding-inline-start:18px;font-size:14px}
.ntp .rpk{display:flex;flex-wrap:wrap;gap:6px;padding:0 18px 12px 4px;padding-inline-start:18px;border-bottom:1px solid var(--line)}
.ntp .rpk label{cursor:pointer;position:relative;display:inline-block}.ntp .rpk input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;pointer-events:none}
.ntp .rpk span{display:inline-block;padding:6px 12px;border:1px solid var(--line);border-radius:999px;font-size:13.5px;color:var(--mut)}
.ntp .rpk input:checked+span{background:var(--rec);border-color:var(--rec);color:#fff}
:root[data-theme="dark"] .ntp .rpk input:checked+span{background:var(--gold);border-color:var(--gold);color:#000}
.ntp .rpk input:focus-visible+span{outline:2px solid var(--rec)}
.ntp .rpk .dot{width:32px;height:32px;padding:0;border-radius:50%;vertical-align:middle}
.ntp .rpk input:checked+.dot{background:var(--c);border-color:var(--c);box-shadow:0 0 0 2px var(--bg),0 0 0 4px var(--rec)}:root[data-theme="dark"] .ntp .rpk input:checked+.dot{background:var(--c);border-color:var(--c);box-shadow:0 0 0 2px var(--bg),0 0 0 4px var(--gold)}
.ntp .rpk .dot{background:var(--c)}.ntp .rpk.fn{display:grid;grid-template-columns:repeat(3,1fr)}.ntp .rpk.fn label{display:block}.ntp .rpk.fn span{display:flex;align-items:center;justify-content:center;height:44px;box-sizing:border-box;padding:0 6px;line-height:1;border-radius:12px;white-space:nowrap;overflow:hidden}
.ntp .row.sub:has(+.rpk){border-bottom:0;padding-bottom:6px}
.prdlg{position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}
.prdlg[hidden]{display:none}
.prdlg .bx{width:min(520px,100%);max-height:86vh;display:flex;flex-direction:column;background:var(--bg);color:var(--ink);border-radius:22px 22px 0 0;padding:14px 14px max(14px,env(safe-area-inset-bottom,0px))}
@media (min-width:700px){.prdlg{align-items:center}.prdlg .bx{border-radius:22px}}
.prdlg input{font:inherit;font-size:16px;color:var(--ink);background:var(--bg2,transparent);border:1px solid var(--line);border-radius:14px;padding:11px 14px;width:100%;box-sizing:border-box}
.prdlg .here{all:unset;cursor:pointer;display:flex;align-items:center;gap:8px;padding:12px 6px;font-weight:600;color:var(--rec);font-size:15px}
:root[data-theme="dark"] .prdlg .here{color:var(--gold)}
.prdlg .here svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8}
.prdlg ul{list-style:none;margin:0;padding:0;overflow:auto;flex:1;min-height:120px}
.prdlg li{padding:11px 6px;border-top:1px solid var(--line);cursor:pointer;display:flex;justify-content:space-between;gap:10px;font-size:15px}
.prdlg li small{color:var(--mut);font-size:12.5px}
/* ---------- تبويب أوقات الصلاة (2026-12-01): يملأ الشاشة ويكبر ويصغر بحجمها ---------- */
html[data-v="prayer"] .prs,html[data-v="prayer"] .hjn{display:none!important}
html[data-v="prayer"] .top{grid-template-columns:minmax(0,1fr) auto}
html[data-v="prayer"] .top .clk{grid-column:1/-1;grid-row:2;font-size:clamp(30px,10vmin,64px);font-weight:700;line-height:1.15}
html[data-v="prayer"] .dline{font-size:clamp(12px,3.8vw,19px)}
html[data-v="prayer"] .views{padding-bottom:8px;overflow:hidden}
.views>.prv{max-width:none;width:100%;height:100%;margin:0;container-type:size}
.prv .in{height:100%;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1.25fr) minmax(0,1fr);gap:1.6vmin;gap:2cqmin;max-width:1500px;margin:0 auto;text-align:center}
.prv .cy{all:unset;cursor:pointer;justify-self:center;color:var(--mut);font-size:clamp(13px,3.6vmin,22px);font-size:clamp(13px,3.6cqmin,24px);border-bottom:1px dashed var(--mut);line-height:1.5;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.prv .pvc{min-height:0;display:flex;flex-direction:column;justify-content:center;min-width:0}
/* زرّا أذكار الصباح (يمين) والمساء (يسار) بجانب اسم الصلاة القادمة، ساعة ونصفًا فقط (2026-12-10) */
.prv .nmr{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;column-gap:2.4cqmin}.prv .nmr .nm{grid-column:2}
.prv .adb{all:unset;cursor:pointer;grid-row:1;display:inline-flex;align-items:center;gap:.35em;padding:.28em .8em;border:1px solid var(--gold);border-radius:999px;color:var(--rec);background:var(--soft,transparent);font:600 clamp(11px,2.8cqmin,17px)/1.3 var(--body);white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;-webkit-tap-highlight-color:transparent}
.prv .adb.m{grid-column:1;justify-self:end}.prv .adb.e{grid-column:3;justify-self:start}
.prv .adb svg{width:1.15em;height:1.15em;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
:root[data-theme="dark"] .prv .adb{color:var(--gold)}
.prv .nm{font:700 clamp(22px,8vmin,64px)/1.25 var(--display,var(--body));font-size:clamp(22px,8cqmin,84px);color:var(--ink)}
.prv .lf{color:var(--mut);font-size:clamp(13px,3.8vmin,24px);font-size:clamp(13px,3.8cqmin,30px);line-height:1.4}
.prv .lf em{display:block;font-style:normal;font-weight:700;color:var(--rec);font-size:clamp(46px,19vmin,150px);font-size:clamp(46px,min(21cqw,30cqh),260px);line-height:1.08;font-variant-numeric:tabular-nums;direction:ltr;letter-spacing:.01em}
:root[data-theme="dark"] .prv .lf em{color:var(--gold)}:root[data-skin="blue"] .prv .lf em{color:var(--ink)}
.prv .pb{position:relative;height:clamp(5px,1.1vmin,10px);border-radius:99px;background:var(--line);margin:1.2vmin 2% .6vmin;overflow:hidden}
.prv .pb i{position:absolute;inset-block:0;inset-inline-start:0;background:var(--gold);border-radius:99px;transition:width 1s linear}
:root[data-skin="blue"] .prv .pb i{background:var(--rec)}
.prv .pve{display:flex;justify-content:space-between;gap:10px;margin:0 2%;color:var(--mut);font-size:clamp(12px,3.4vmin,20px);font-size:clamp(12px,3.4cqmin,24px);font-variant-numeric:tabular-nums}
.prv .pve b{color:var(--ink);font-weight:600}
.prv ul{list-style:none;margin:0;padding:0;min-height:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:1.4vmin;gap:1.6cqmin}
.prv li{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.3em;min-width:0;min-height:0;border:1px solid var(--line);border-radius:clamp(12px,3vmin,24px);color:var(--mut);font-size:clamp(13px,3.9vmin,24px);font-size:clamp(13px,min(4.4cqw,5.2cqh),34px);line-height:1.25;background:var(--panel,transparent)}
:root[data-skin="blue"] .prv li:not(.nx){background:var(--card);border-color:transparent}
.prv li b{font-size:1.3em;font-weight:700;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}
.prv li.nx{background:var(--rec);border-color:var(--rec);color:#fff}.prv li.nx b{color:#fff}
:root[data-theme="dark"] .prv li.nx{background:var(--gold);border-color:var(--gold);color:var(--on-ink)}:root[data-theme="dark"] .prv li.nx b{color:var(--on-ink)}
.prv li.ps{opacity:.55}
/* نصف الليل والثلث الأخير سطر صغير تحت الأوقات، ولمس أي وقت يعرض الباقي أو المضى (2026-12-06) */
.prv [data-at]{cursor:pointer;-webkit-tap-highlight-color:transparent}.prv .tp b{color:var(--rec)!important}:root[data-theme="dark"] .prv .tp b{color:var(--gold)!important}
.prv li.nx.tp b{color:inherit!important;text-decoration:underline dotted}
.prv li.ng,:root[data-skin="blue"] .prv li.ng{grid-column:1/-1;flex-direction:row;justify-content:center;gap:4%;border:0;background:none;min-height:0;padding:.3em 0;font-size:.82em;opacity:1}
.prv li.ng button{all:unset;cursor:pointer;display:inline-flex;gap:.4em;align-items:baseline;white-space:nowrap}.prv li.ng b{font-size:1.1em}
.prv li.ng i{width:1px;align-self:stretch;background:var(--line)}.prv li.ng{flex-wrap:wrap;row-gap:.2em}.prv li.ng b.fl{display:none}.prv li.ng b.sh{display:inline}/* وقتا الليل بلا ص/م حتى يتسع السطر في الأعمدة الضيقة (2026-12-08) */
.prv:not([data-s="b"]):not([data-s="c"]) ul{grid-template-rows:repeat(2,minmax(0,1fr)) auto}

/* الشاشة العريضة (السيارة، التابلت الأفقي، الكمبيوتر): العدّاد جهة والأوقات عمودان بجانبه */
@container (min-aspect-ratio:13/10){
  .prv .in{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);column-gap:4cqw}
  .prv ul{grid-template-columns:repeat(2,minmax(0,1fr))}
  .prv:not([data-s="b"]):not([data-s="c"]) ul{grid-template-rows:repeat(3,minmax(0,1fr)) auto}
  .prv .lf em{font-size:clamp(46px,min(12.5cqw,34cqh),260px)}
  .prv .nm{font-size:clamp(22px,min(5cqw,11cqh),84px)}
  .prv li{font-size:clamp(13px,min(2.3cqw,5.4cqh),34px)}
}
/* شاشة عريضة قصيرة جدًا: الأوقات صف واحد */
@container (min-aspect-ratio:3/1){.prv ul{grid-template-columns:repeat(3,minmax(0,1fr))}.prv:not([data-s="b"]):not([data-s="c"]) ul{grid-template-rows:repeat(2,minmax(0,1fr)) auto}}
/* المشغّل المصغّر في تبويب الصلاة أوضح قليلًا: اسم السورة والقارئ وزر التشغيل */
html[data-v="prayer"] .mini .mx b{font-size:15.5px}html[data-v="prayer"] .mini .mx small{font-size:13px}
.prv li b.sh{display:none}
.prv .pb{flex:none}
.prv .pvh{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:8px}
.prv .pvh .cy{grid-column:2}
@container (max-width:480px){.prv .pvh{display:flex;justify-content:space-between}.prv .pvh .cy{min-width:0;flex:0 1 auto}.prv .pvs{flex:none}}
/* شكل عرض الأوقات باختيار المستخدم (2026-12-01): b قائمة سطور (الافتراضي)، g مربعات، c خط زمني. أزرار بأيقونات بلا نص */
.prv .pvs{grid-column:3;justify-self:end;display:flex;gap:2px;padding:2px;border:1px solid var(--line);border-radius:999px}
.prv .pvs button{all:unset;cursor:pointer;width:30px;height:26px;border-radius:999px;display:grid;place-items:center;color:var(--mut)}
.prv .pvs button[aria-pressed="true"]{background:var(--soft,var(--line));color:var(--ink)}
.prv .pvs svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
/* ب: قائمة سطور. الفراغات بين الأقسام تتوزع بالتساوي فتتسع في الشاشة الطويلة وتضيق في القصيرة */
.prv[data-s="b"] .in{grid-template-rows:auto auto auto;align-content:space-evenly}
.prv[data-s="b"] .lf em{font-size:clamp(44px,min(21cqw,15cqh),240px)}
.prv[data-s="b"] .nm{font-size:clamp(20px,min(8cqw,5.6cqh),84px)}
.prv[data-s="b"] ul{grid-template-columns:minmax(0,1fr);grid-auto-rows:auto;gap:0}
.prv[data-s="b"] li{flex-direction:row;justify-content:space-between;border:0;border-bottom:1px solid var(--line);border-radius:0;background:none;padding:0 4%;min-height:clamp(28px,7.6cqh,84px);font-size:clamp(14px,min(4.6cqw,3.2cqh),34px)}
:root[data-skin="blue"] .prv[data-s="b"] li:not(.nx){background:none;border-color:var(--line)}
.prv[data-s="b"] li.ng{font-size:.7em;border:0;min-height:0;padding:.5em 4% 0}   /* سطر الليل أصغر من سطور الصلوات حتى لا يلتف (2026-12-08) */
.prv[data-s="b"] li:last-child{border-bottom:0}
.prv[data-s="b"] li.nx{background:var(--rec);border-radius:clamp(10px,2.4vmin,18px);border-bottom-color:transparent}
:root[data-theme="dark"] .prv[data-s="b"] li.nx{background:var(--gold)}
/* ج: خط زمني بنقاط في صف واحد، والعدّاد يأخذ بقية الشاشة */
.prv[data-s="c"] .in{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto}
.prv[data-s="c"] .lf em{font-size:clamp(44px,min(21cqw,26cqh),280px)}
.prv[data-s="c"] .nm{font-size:clamp(20px,min(8cqw,9cqh),90px)}
.prv[data-s="c"] ul{grid-template-columns:repeat(6,minmax(0,1fr));gap:0;padding:1.5cqmin 0;position:relative}
.prv[data-s="c"] ul{grid-auto-rows:auto;align-content:center;row-gap:1.2em}/* خط الزمن يُرسم من كل صلاة لا من القائمة، حتى يبقى على النقاط مع سطر الليل تحتها (2026-12-08) */.prv[data-s="c"] li:not(.ng)::after{content:"";position:absolute;top:50%;inset-inline:0;height:2px;margin-top:-1px;background:var(--line);z-index:0}.prv[data-s="c"] li:first-child::after{inset-inline-start:50%}.prv[data-s="c"] li:nth-child(6)::after{inset-inline-end:50%}.prv[data-s="c"] li.ng{font-size:clamp(12px,min(3.2cqw,4.2cqh),26px);padding:0}.prv[data-s="c"] li.ng::before{display:none}
.prv[data-s="c"] li,:root[data-skin="blue"] .prv[data-s="c"] li{border:0;background:none;border-radius:0;gap:1.5em;position:relative;padding:.2em 0;font-size:clamp(12px,min(3.4cqw,4.6cqh),30px)}
.prv[data-s="c"] li b.fl{display:none}.prv[data-s="c"] li b.sh{display:block}
.prv[data-s="c"] li.tp b{position:relative;text-align:center}.prv[data-s="c"] li.tp b small{position:absolute;top:100%;inset-inline:-50%;font-size:.62em;font-weight:400;opacity:.85;line-height:1.2}
.prv[data-s="c"] li::before{content:"";position:absolute;top:50%;left:50%;width:.7em;height:.7em;margin:-.35em 0 0 -.35em;border-radius:50%;background:var(--bg,#fff);border:2px solid var(--mut);box-sizing:border-box;z-index:1}
.prv[data-s="c"] li.ps::before{background:var(--mut)}
.prv[data-s="c"] li.nx,.prv[data-s="c"] li.nx b{background:none;color:var(--rec)}
.prv[data-s="c"] li.nx::before{width:1.1em;height:1.1em;margin:-.55em 0 0 -.55em;background:var(--rec);border-color:var(--rec)}
:root[data-theme="dark"] .prv[data-s="c"] li.nx,:root[data-theme="dark"] .prv[data-s="c"] li.nx b{background:none;color:var(--gold)}
:root[data-theme="dark"] .prv[data-s="c"] li.nx::before{background:var(--gold);border-color:var(--gold)}
@container (min-aspect-ratio:13/10){
  .prv[data-s="b"] .in{grid-template-rows:auto minmax(0,1fr);align-content:stretch}
  .prv[data-s="b"] ul{grid-template-columns:minmax(0,1fr);grid-auto-rows:minmax(0,1fr);align-self:center;height:min(100%,560px)}
  .prv[data-s="b"] li{min-height:0;font-size:clamp(14px,min(2.6cqw,4.6cqh),34px)}
  .prv[data-s="b"] .lf em{font-size:clamp(46px,min(12.5cqw,34cqh),260px)}
  .prv[data-s="b"] .nm{font-size:clamp(22px,min(5cqw,11cqh),84px)}
  .prv[data-s="c"] .in{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto}
  .prv[data-s="c"] ul{grid-template-columns:repeat(6,minmax(0,1fr))}
  .prv[data-s="c"] .lf em{font-size:clamp(44px,min(21cqw,30cqh),280px)}
  .prv[data-s="c"] .nm{font-size:clamp(20px,min(8cqw,9cqh),90px)}
  .prv[data-s="c"] li{font-size:clamp(12px,min(2.4cqw,5cqh),30px)}
  .prv .pvh{grid-column:1/-1}
}
/* الخط الزمني في شاشة قصيرة (سيارة، جوال بالعرض): يُضغط حتى لا تتراكب الأوقات على العدّاد (2026-12-08) */
@container (max-height:300px){.prv[data-s="c"] .in{gap:1cqmin}.prv[data-s="c"] .pve{display:none}.prv[data-s="c"] ul{padding:0;row-gap:.3em}.prv[data-s="c"] li{gap:.75em;padding:0}.prv[data-s="c"] .lf em{font-size:clamp(28px,min(21cqw,20cqh),280px)}.prv[data-s="c"] .nm{font-size:clamp(16px,min(8cqw,10cqh),90px);line-height:1.1}.prv[data-s="c"] .lf{line-height:1.2}}
/* العمودي: الساعة تنزل قليلًا في الشاشة الطويلة، وتعود للأعلى في القصيرة */
@media (orientation:portrait){
  html[data-v="prayer"] .hd{padding-top:max(10px,calc((100vh - 680px)*.1))}
  html[data-v="prayer"] .top .clk{margin-top:max(0px,calc((100vh - 680px)*.14))}
}
html[data-v="prayer"] .views{overflow-y:auto}
.prs div{cursor:pointer}
/* الجوال بالعرض (html.cpr من index.html، 2026-12-02): مربعان فقط، الباقي على الصلاة والإذاعة، بلا قائمة الأوقات ولا أزرار الشكل */
html.cmp.cpr .views{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 14px;align-items:stretch;padding:12px max(14px,env(safe-area-inset-right,0px)) 12px max(14px,env(safe-area-inset-left,0px))!important}
html.cmp.cpr .views>[data-view="prayer"]{display:block!important;height:100%;min-height:0;order:0;position:relative;border-radius:28px;background:var(--card,var(--panel,transparent));border:1px solid var(--line)}
html.cpr .player{background:var(--card,var(--panel,transparent))!important;border:1px solid var(--line)!important;box-shadow:none!important}
html.cpr[data-skin="blue"] .prv,html.cpr[data-skin="blue"] .player{border-color:transparent!important}
html.cmp.cpr .views>.grid{order:1;display:flex!important;min-width:0;min-height:0}
html.cpr .grid>.pcol{flex:1;min-width:0;display:flex;flex-direction:column}html.cpr .grid>.prcol{display:none}
html.cpr .player{flex:1;grid-template-columns:minmax(0,1fr);grid-template-areas:"tabs" "ttl" "rc" "ctl";align-content:center;padding:12px 14px!important;border-radius:28px}
html.cpr .big,html.cpr .rc{text-align:center}
html.cpr .ctl{justify-content:center;margin-top:12px}
html.cpr .prv .pvh,html.cpr .prv ul{display:none}
html.cpr .prv .in{display:flex!important;flex-direction:column;justify-content:center;padding:0 6%}
html.cpr .prv .nm{font-size:clamp(20px,min(9cqw,14cqh),60px)!important}
html.cpr .prv .lf{font-size:clamp(12px,min(4.4cqw,6cqh),22px)!important}
html.cpr .prv .lf em{font-size:clamp(40px,min(19cqw,30cqh),150px)!important}
html.cpr .prv .pve{font-size:clamp(11px,min(3.8cqw,5.4cqh),18px)!important}
/* زر الشاشة الخافتة في زاوية مربع الصلاة بالعرض فقط (وفي غيره من نافذة المظهر) */
.prv .dmx{display:none}
html.cpr .prv .dmx{all:unset;cursor:pointer;position:absolute;top:10px;inset-inline-end:10px;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;color:var(--mut);border:1px solid var(--line)}
html.cpr .prv .dmx svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round}
/* خيار «شاشة خافتة» مع الثيمات في نافذة المظهر والإعدادات */
.sws.lg .sw.dm::before{background:#000 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M17 14.2A6 6 0 0 1 9.8 7a6 6 0 1 0 7.2 7.2z' fill='%23999'/%3E%3C/svg%3E") center/70% no-repeat;border-color:#777}
/* الشاشة الخافتة (مثل AOD): أسود حقيقي ونص رمادي خافت يتحرك كل دقيقة لحماية الشاشة، وتتحدّث مرة في الدقيقة فقط */
.prdim{position:fixed;inset:0;z-index:9999;background:#000;color:#7d7d7d;display:grid;place-items:center;cursor:pointer;-webkit-user-select:none;user-select:none;touch-action:manipulation}
.prdim .dc{display:flex;flex-direction:column;align-items:center;gap:.5em;text-align:center;transition:transform 1.2s ease;font-variant-numeric:tabular-nums}
.prdim .ck{font:300 clamp(56px,min(22vw,34vh),190px)/1 var(--body);color:#8c8c8c;direction:ltr;letter-spacing:.02em}
.prdim .dt{font-size:clamp(13px,min(3.6vw,4.6vh),22px);color:#5e5e5e}
.prdim .np{font-size:clamp(15px,min(4.4vw,5.6vh),28px);color:#767676}
.prdim .np b{font-weight:600;color:#8c8c8c}
html.dimmed body>*:not(.prdim){visibility:hidden}`;
  document.head.appendChild(css);

  let strip, lastKey = '';
  function ensure() {
    if (strip) return strip;
    const d = $('date'); if (!d) return null;
    strip = document.createElement('div'); strip.className = 'prs'; strip.id = 'prs'; strip.setAttribute('role', 'group'); strip.setAttribute('aria-label', t('h'));
    d.insertAdjacentElement('afterend', strip);
    strip.onclick = e => { if (e.target.closest('button')) openCity(); else if (window.TrNav) TrNav('prayer'); };
    return strip;
  }
  function draw(force) {
    const el = ensure(); if (!el) return;
    el.hidden = !P.on; if (!P.on) return;
    const now = Date.now(), n = next(now), c = city();
    const key = [n.k, n.at, phase(now).ago, cname(c)].join('|');
    if (!force && key === lastKey) return; lastKey = key;
    const ph = phase(now); cardAt = n.at; cardAgo = ph.ago;
    /* بعد العشاء أوقات الغد كالبطاقة وتبويب الصلاة (كانت أوقات اليوم فيظهر فرق دقيقة عن سطح المكتب)، إلا العشاء أثناء «مضى» فهي عشاء الليلة */
    const T0 = n.T, T1 = n.tomorrow ? day(now + 86400000) : T0, T = {};
    FIVE.forEach(k => { T[k] = n.tomorrow && !(ph.ago && k === ph.k) ? T1[k] : T0[k]; });
    el.innerHTML = '<button type="button" aria-label="' + esc(t('city') + ': ' + cname(c)) + '"><b>' + esc(cname(c)) + '</b><span class="lf" dir="auto">' + esc(ph.ago ? since(ph.ms) : left(ph.ms)) + '</span></button>' +
      FIVE.map(k => '<div class="' + (ph.ago ? (k === ph.k ? 'nx' : '') : (k === n.k && !n.tomorrow ? 'nx' : T[k] <= now && !n.tomorrow ? 'ps' : '') + (n.tomorrow && k === 'fajr' ? ' nx' : '')) + '">' + esc(t(NAMES[k])) + '<b>' + esc(fmt(T[k])) + '</b></div>').join('');
    el.querySelectorAll('.nx.ps').forEach(x => x.classList.remove('ps'));
  }
  /* القائمة فوق «قوائم التشغيل» في العرض الأفقي الواسع */
  let card, lastCard = '';
  function drawCard(force) {
    const sec = $('lists'); if (!sec) return;
    if (!card) {
      card = document.createElement('div'); card.className = 'prl';
      /* عمود يضم البطاقة ثم قوائم التشغيل، لتكون كلٌّ منهما منفصلة عن الأخرى */
      const col = document.createElement('div'); col.className = 'prcol'; sec.parentNode.insertBefore(col, sec); col.appendChild(card); col.appendChild(sec);
      card.onclick = e => { if (e.target.closest('button')) openCity(); };
    }
    card.hidden = !P.on; if (!P.on) return;
    const now = Date.now(), n = next(now), c = city(), T = n.T;
    const pct = isNaN(n.prev) || n.at <= n.prev ? 0 : Math.min(100, Math.max(0, (now - n.prev) / (n.at - n.prev) * 100));
    const ph = phase(now), key = [n.k, n.at, ph.ago, cname(c)].join('|');
    if (!force && key === lastCard) return; lastCard = key;
    /* القادمة في بطاقة: الباقي بالثواني كبير ووقتها تحته، ثم البقية صفًّا بترتيب قدومها (الفجر آخرها بعد دخول الظهر) */
    /* في «مضى» البطاقة للصلاة التي مضت، والبقية بعدها (القادمة أولها) */
    const T2 = day(now + 86400000), i0 = FIVE.indexOf(ph.k), yIsha = ph.ago && n.k === 'fajr' && !n.tomorrow;
    const rest = [1, 2, 3, 4].map(j => { const k = FIVE[(i0 + j) % 5], wrap = !yIsha && (n.tomorrow || i0 + j >= 5); return [k, wrap ? T2[k] : T[k]]; });
    cardAt = n.at; cardAgo = ph.ago;
    card.innerHTML = '<h2 class="ph">' + esc(t('hIn')).replace('{c}', '<button type="button" aria-label="' + esc(t('city') + ': ' + cname(c)) + '">' + esc(cname(c)) + '</button>') + '</h2>' +
      '<div class="bg"><b>' + esc(t(NAMES[ph.k])) + '</b><span><span class="lf">' + esc(t(ph.ago ? 'ago' : 'left')).replace('{t}', '<em>' + leftS(ph.ms) + '</em>') + '</span><small>' + esc(fmt(ph.ago ? n.prev : n.at, true)) + '</small></span></div>' +
      '<div class="pb" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(pct) + '"><i style="width:' + pct.toFixed(1) + '%"></i></div>' +
      '<ul>' + rest.map(r => '<li><span>' + esc(t(NAMES[r[0]])) + '</span><b>' + esc(fmt(r[1], true)) + '</b></li>').join('') + '</ul>';
  }

  /* ---------- تبويب أوقات الصلاة: الصلاة القادمة والباقي بعدّاد كبير، والشريط بين الصلاتين، والأوقات الستة ---------- */
  let tabEl, lastTab = '';
  const TV = ['b', 'g', 'c'], TVI = { b: 'M4 6h16M4 12h16M4 18h16', g: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', c: 'M3 12h18M6 10v4M12 10v4M18 10v4' };
  const SIX = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const pctOf = (n, now) => isNaN(n.prev) || n.at <= n.prev ? 0 : Math.min(100, Math.max(0, (now - n.prev) / (n.at - n.prev) * 100));
  function drawTab(force) {
    const nb = $('nbPr'); if (nb) nb.hidden = !P.on;
    tabEl = tabEl || $('prv'); if (!tabEl) return;
    if (!P.on) { if (document.documentElement.dataset.v === 'prayer' && window.TrNav) TrNav('listen'); return; }
    if (!tabEl.offsetParent && !force) return;
    const now = Date.now(), ph = phase6(now), n = ph.n, c = city(), T = n.T, AW = adhWin(now), key = [n.k, n.at, ph.ago, cname(c), is24(), AW.k].join('|'); adhAt = AW.nx;
    if (!force && key === lastTab) return; lastTab = key; tabAt = n.at; tabAgo = ph.ago;
    if (!tabEl.firstChild) tabEl.onclick = e => { if (e.target.closest('[data-dim]')) return dimOn(); const ab = e.target.closest('[data-adh]'); if (ab) { if (window.TrAdh) TrAdh(ab.dataset.adh); return; }
      const tp = e.target.closest('[data-at]'); if (tp) { const k = tp.dataset.k; if (TAP[k]) delete TAP[k]; else TAP[k] = Date.now() + 60000; tapPaint(); return; } const b = e.target.closest('[data-tv]'); if (b) { P.tv = b.dataset.tv; try { localStorage.setItem('prayer', JSON.stringify(P)); } catch (x) {} drawTab(true); } else if (e.target.closest('.cy')) openCity(); };
    const pk = CNT[(CNT.indexOf(n.k) + 5) % 6], NG = night(now);
    /* بعد العشاء تُعرض أوقات الغد (الفجر القادم أولها)؛ والقادمة ملوّنة، وما مضى من اليوم باهت */
    const TT = n.tomorrow ? day(now + 86400000) : T;
    const tv = TV.includes(P.tv) ? P.tv : 'b'; tabEl.dataset.s = tv;
    tabEl.innerHTML = '<div class="in"><div class="pvh"><button class="cy" type="button" aria-label="' + esc(t('city') + ': ' + cname(c)) + '">' + esc(t('hIn').replace('{c}', cname(c))) + '</button>' +
      '<span class="pvs" role="group">' + TV.map(k => '<button type="button" data-tv="' + k + '" aria-pressed="' + (k === tv) + '" aria-label="' + (TV.indexOf(k) + 1) + '"><svg viewBox="0 0 24 24"><path d="' + TVI[k] + '"/></svg></button>').join('')  + '</span></div>' +
      '<button type="button" class="dmx" data-dim="1" aria-label="' + esc(t('dim')) + '" title="' + esc(t('dim')) + '"><svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg></button>' +
      '<div class="pvc"><div class="nmr">' + (AW.k ? adhBtn(AW.k) : '') + '<div class="nm">' + esc(t(NAMES[ph.k])) + '</div></div>' +
      '<div class="lf">' + esc(t(ph.ago ? 'ago' : 'left')).replace('{t}', '<em>' + leftS(ph.ms) + '</em>') + '</div>' +
      '<div class="pb" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i style="width:' + pctOf(n, now).toFixed(2) + '%"></i></div>' +
      '<div class="pve"><span>' + esc(t(NAMES[pk])) + ' <b>' + esc(isNaN(n.prev) ? '' : fmt(n.prev)) + '</b></span><span>' + esc(t(NAMES[n.k])) + ' <b>' + esc(fmt(n.at)) + '</b></span></div></div>' +
      '<ul>' + SIX.map(k => '<li class="' + (ph.ago ? (k === ph.k ? 'nx' : '') : k === n.k ? 'nx' : '') + (!n.tomorrow && TT[k] <= now && !(ph.ago && k === ph.k) ? ' ps' : '') + '"' + (isNaN(TT[k]) ? '' : ' data-k="' + k + '" data-at="' + TT[k] + '" role="button" tabindex="0"') + '><span>' + esc(t(NAMES[k])) + '</span><b class="fl">' + esc(isNaN(TT[k]) ? '--' : fmt(TT[k], true)) + '</b><b class="sh">' + esc(isNaN(TT[k]) ? '--' : fmt(TT[k])) + '</b></li>').join('') +
      (NG ? '<li class="ng">' + ['midN', 'lastT'].map(k => '<button type="button" data-k="' + k + '" data-at="' + Math.round(NG[k]) + '"><span>' + esc(t(k)) + '</span> <b class="fl">' + esc(fmt(NG[k], true)) + '</b><b class="sh">' + esc(fmt(NG[k])) + '</b></button>').join('<i></i>') + '</li>' : '') + '</ul></div>';
    tapPaint();

  }
  let cardAt = 0, cardAgo = false, tabAt = 0, tabAgo = false, adhAt = Infinity;
  const ADI = { m: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>', e: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>' };
  const adhBtn = k => '<button type="button" class="adb ' + k + '" data-adh="' + k + '"><svg viewBox="0 0 24 24">' + ADI[k] + '</svg>' + esc(t(k === 'm' ? 'adMor' : 'adEve')) + '</button>';
  /* الأوقات الملموسة: النص النسبي يتحدّث كل ثانية مع العدّاد، ويرجع الوقت بعد دقيقة */
  function tapPaint() {
    if (!tabEl) return; const now = Date.now(), tl = tabEl.dataset.s === 'c';
    tabEl.querySelectorAll('[data-at]').forEach(el => { const k = el.dataset.k, on = TAP[k] && TAP[k] > now; if (!on) delete TAP[k];
      el.classList.toggle('tp', !!on);
      el.querySelectorAll('b').forEach(b => { if (!b.dataset.v) b.dataset.v = b.textContent;
        if (!on) { b.textContent = b.dataset.v; return; }
        /* الخط الزمني ضيق: الكلمة سطر صغير والوقت بالساعات والدقائق تحتها حتى لا تتداخل الأعمدة (2026-12-08) */
        if (tl && !el.closest('.ng')) { const at = +el.dataset.at, w = t(at > now ? 'left' : 'ago').replace('{t}', '').trim(); b.innerHTML = '<small>' + esc(w) + '</small>' + esc(hmT(Math.abs(at - now))); }
        else b.textContent = rel(+el.dataset.at, now); }); });
  }
  /* كل ثانية: رقم الباقي (أو المضى) فقط في الشريط والبطاقة، وعند دخول الوقت أو انتهاء «مضى» يُعاد الرسم */
  function tickCard() {
    if (!P.on) return;
    const now = Date.now(), ph = phase(now);
    if (now >= cardAt || ph.ago !== cardAgo) { draw(true); drawCard(true); drawTab(true); return; }
    if (tabEl && tabEl.offsetParent) { const p6 = phase6(now); if (now >= tabAt || now >= adhAt || p6.ago !== tabAgo) drawTab(true); else { const e2 = tabEl.querySelector('.lf em'), b2 = tabEl.querySelector('.pb i'); if (e2) e2.textContent = leftS(p6.ms); if (b2) b2.style.width = pctOf(p6.n, now).toFixed(2) + '%'; }
      if (Object.keys(TAP).length) tapPaint(); }
    const sp = strip && strip.querySelector('button .lf'); if (sp && strip.offsetParent) sp.textContent = ph.ago ? since(ph.ms) : left(ph.ms);
    const em = card && card.offsetParent && card.querySelector('.bg em'); if (em) em.textContent = leftS(ph.ms);
  }

  /* ---------- الشاشة الخافتة (2026-12-02): للنوم أو لإبقائها شغالة دون ضرر ----------
     أسود حقيقي (شاشات OLED لا تضيء الأسود)، ونص رمادي خافت، والكتلة تنتقل قليلًا كل دقيقة فلا يثبت شيء في مكانه (حماية من الاحتراق).
     تتحدّث مرة في الدقيقة فقط وتتوقف والصفحة مخفية. داخل التطبيق: TrtelNative.dim يبقي الشاشة مضاءة ويخفض سطوع التطبيق وحده ويخفي الأشرطة،
     ويترك الشاشة تنطفئ كالعادة إن نزلت البطارية عن 15% وهو غير موصول بالشاحن. في المتصفح: Wake Lock إن توفر. اللمس في أي مكان يخرج. */
  let dimEl = null, dimT = 0, wl = null;
  const hm = ms => { const m = Math.max(0, Math.ceil(ms / 60000)); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
  function wake(on) {
    try { if (window.TrtelNative && TrtelNative.dim) { TrtelNative.dim(!!on); return; } } catch (e) {}
    try { if (on && navigator.wakeLock && !wl) navigator.wakeLock.request('screen').then(x => { wl = x; x.addEventListener('release', () => { wl = null; }); }).catch(() => {});
      else if (!on && wl) { wl.release(); wl = null; } } catch (e) {}
  }
  /* التاريخان لصفحة بلا سطر تاريخ (LITE)، بصيغة سطر الصفحة الرئيسية نفسها (tick في index.html) */
  function dates(ms) {
    const d = new Date(ms), one = (k, adj) => { const D = TRL.dt, p = {};
      new Intl.DateTimeFormat('en-US-u-ca-' + (k === 'g' ? 'gregory' : 'islamic-umalqura') + '-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date(ms + adj * 864e5)).forEach(x => { p[x.type] = x.value; });
      return D[k].replace('{w}', D.w[d.getDay()]).replace('{d}', p.day).replace('{m}', (k === 'g' ? D.gm : D.hm)[p.month - 1]).replace('{y}', p.year); };
    try {
      if (!AR) return [one('h', hj()), TRL.t.corr.replace('{d}', one('g', 0))];
      const f = (ca, x, o) => new Intl.DateTimeFormat('ar-SA-u-ca-' + ca + '-nu-latn', o).format(x), o = { day: 'numeric', month: 'long', year: 'numeric' };
      return [f('gregory', d, { weekday: 'long' }) + ' ' + f('islamic-umalqura', new Date(ms + hj() * 864e5), o).replace(/\s*هـ/, '') + 'هـ', 'الموافق ' + f('gregory', d, o).replace(/\s*م$/, '') + 'م'];
    } catch (e) { return [d.toDateString(), '']; }
  }
  function dimDraw() {
    clearTimeout(dimT); if (!dimEl || document.hidden) return;
    const now = Date.now(), ph = phase6(now), d = $('date'), dt = d ? d.textContent.trim() : LITE ? dates(now).join(AR ? ' ' : ', ') : '';
    dimEl.innerHTML = '<div class="dc"><b class="ck">' + esc(fmt(now, false, devTz())) + '</b>' + (dt ? '<span class="dt">' + esc(dt) + '</span>' : '') +
      (P.on ? '<span class="np"><b>' + esc(t(NAMES[ph.k])) + '</b> · ' + esc(t(ph.ago ? 'ago' : 'left').replace('{t}', ph.ago ? hm(ph.ms - 59999) : hm(ph.ms))) + '</span>' : '') + '</div>';
    const r = () => (Math.random() * 2 - 1).toFixed(2);
    dimEl.firstChild.style.transform = 'translate(' + r() * 7 + 'vw,' + r() * 9 + 'vh)';
    dimT = setTimeout(dimDraw, 60000 - now % 60000 + 200);
  }
  function dimOn() {
    if (dimEl) return;
    dimEl = document.createElement('div'); dimEl.className = 'prdim'; dimEl.setAttribute('role', 'button'); dimEl.setAttribute('aria-label', t('dim'));
    dimEl.onclick = dimOff; document.body.appendChild(dimEl); document.documentElement.classList.add('dimmed');
    wake(true); dimDraw();
  }
  function dimOff() {
    if (!dimEl) return; clearTimeout(dimT); wake(false);
    dimEl.remove(); dimEl = null; document.documentElement.classList.remove('dimmed');
  }
  document.addEventListener('visibilitychange', () => { if (!dimEl) return; if (document.hidden) clearTimeout(dimT); else { if (!window.TrtelNative) wake(true); dimDraw(); } });
  addEventListener('keydown', e => { if (e.key === 'Escape') dimOff(); });

  /* ---------- قسم الإعدادات ---------- */
  let setBox, ntBox, genBox, prsBox;
  const opt = (v, label, sel) => '<option value="' + esc(v) + '"' + (String(sel) === String(v) ? ' selected' : '') + '>' + esc(label) + '</option>';
  /* صف «ومضة ذكر» في إشعارات الموقع وخياراته: المعدل، ولغير العربية عربي فقط أو مع المعنى */
  function webDk() {
    let g = '<label class="row it"><span>' + esc(t('dk')) + '<small>' + esc(t('dkD')) + '</small></span><input class="tg" type="checkbox" data-k="dk"' + (P.dk ? ' checked' : '') + '></label>';
    if (!P.dk) return g;
    g += '<label class="row sub"><span>' + esc(t('dkRate')) + '</span><select data-k="dkRate">' + DK_O.map(i => opt(i, i === 4 ? '48' : '\u200E' + DK_R[i].join('–'), dkR())).join('') + '</select></label>';
    if (!AR) g += '<label class="row sub"><span>' + esc(t('dkTr')) + '</span><select data-k="dkTr">' + opt(1, t('dkTrBoth'), P.dkTr === 0 || P.dkTr === false ? 0 : 1) + opt(0, t('dkTrAr'), P.dkTr === 0 || P.dkTr === false ? 0 : 1) + '</select></label>';
    /* شكل الذكر كما في «ومضة ذكر» (المالك 2026-12-27)؛ أي تغيير يعرض معاينة */
    dkCss();
    const pick = (k, list, sel, cls) => '<div class="rpk' + (cls || '') + '" role="radiogroup" aria-label="' + esc(t(k)) + '">' + list.map(([v, s]) => '<label><input type="radio" name="' + k + '" data-k="' + k + '" value="' + v + '"' + (v === sel ? ' checked' : '') + (s[0] === '#' ? ' aria-label="' + (v + 1) + '"><span class="dot" style="--c:' + s + '">' : '><span' + (k === 'dkF' ? ' lang="ar" style="font-family:' + DK_F[v][0] + ';font-weight:' + DK_F[v][1] + ';font-size:' + 18 * DK_F[v][2] + 'px"' : '') + '>' + esc(s)) + '</span></label>').join('') + '</div>';
    const head = k => '<div class="row sub"><span>' + esc(t(k)) + '</span></div>', L = dkLook();
    g += head('dkF') + pick('dkF', DK_F.map((f, i) => [i, 'سبحان الله']), dkN('dkF', 9, 0), ' fn');
    g += head('dkBg') + pick('dkBg', [[6, t('dkInkA')], [7, t('dkClr')]].concat([0, 1, 2, 3, 4, 5, 8].map(i => [i, DK_B[i]])), L.i);
    if (L.i === 7) g += head('dkInk') + pick('dkInk', [[0, t('dkInkA')], [1, t('dkInkD')], [2, t('dkInkL')]], dkN('dkInk', 3, 0));
    g += head('dkMk') + pick('dkMk', DK_M[L.dark ? 1 : 0].map((c, i) => [i, c]), dkN('dkMk', 4, 0));
    g += head('dkMo') + pick('dkMo', [[0, t('dkMoE')], [1, t('dkMoM')], [2, t('dkMoP')]], dkN('dkMo', 3, 0));
    return g;
  }
  /* بندا التذكير قبل الصلاة: في التطبيق بخيار التنبيه، وفي المتصفح بلا خيار (والموقع مفتوح) */
  function remRows(native, mins, snd, item) {
    let g = '';
    [1, 2].forEach(i => {
      const r = rem(i);
      g += item('r' + i, r.on, t('rm' + i), i === 1 ? t('rmD') : '');
      if (!r.on) return;
      g += '<label class="row sub"><span>' + esc(t('rmB')) + '</span><select data-k="r' + i + 'm">' + mins([5, 10, 15, 20, 25, 30, 45, 60], r.m, '') + '</select></label>';
      g += '<div class="row sub"><span>' + esc(t('rmP')) + '</span></div><div class="rpk">' + PK.map(k => '<label><input type="checkbox" data-k="r' + i + 'p" value="' + k + '"' + (r.p.includes(k) ? ' checked' : '') + '><span>' + esc(t(NAMES[k])) + '</span></label>').join('') + '</div>';
      g += (native ? snd('r' + i + 's', r.s) : '') + '<label class="row sub"><span>' + esc(t('dis')) + '</span><select data-k="r' + i + 'd">' + mins([1, 2, 3, 5, 10, 15], r.d, '') + '</select></label>';
    });
    return g;
  }
  function drawSet() {
    const pg = document.querySelector('[data-view="set"]'); if (!pg) return;
    if (!setBox) {
      /* ترتيب الإعدادات (2026-12-11): «الوقت والتاريخ» صفحة فرعية فيها صيغة الوقت وتعديل التاريخ، و«مواقيت الصلوات» صفحة فرعية فيها الإظهار وإعداد المواقيت */
      setBox = document.getElementById('pmBox'); genBox = document.getElementById('dtBox');
      if (!setBox || !genBox) {   // صفحة قديمة محفوظة بلا الصفحتين الفرعيتين: الترتيب السابق
        const h = document.createElement('h2'); h.className = 'sec'; h.textContent = t('h');
        setBox = document.createElement('div'); setBox.className = 'prset';
        const first = pg.querySelector('.sgo') || pg.querySelector('h2.sec:nth-of-type(2)') || null;
        pg.insertBefore(setBox, first); pg.insertBefore(h, setBox);
        genBox = document.createElement('div'); genBox.className = 'prset gen'; pg.insertBefore(genBox, h);
      }
      ntBox = document.getElementById('ntBox');   // صفحة «الإشعارات» (تبويب فرعي في الإعدادات بزر رجوع)
      prsBox = document.getElementById('prsBox');   // صفحة «إعداد مواقيت الصلوات»: المدينة ووقت العصر وطريقة الحساب
      const onChg = e => {
        const k = e.target.dataset.k; if (!k) return;
        if (k === 'duck') { try { NATIVE.duck(!!e.target.checked); } catch (x) {} return; }   // إعداد المشغّل في التطبيق لا في إعدادات الصلاة (2026-12-20)
        if (/^r[12]p$/.test(k)) { const on = new Set(rp(+k[1])); e.target.checked ? on.add(e.target.value) : on.delete(e.target.value); P[k] = PK.filter(x => on.has(x)); return save(); }
        P[k] = e.target.type === 'checkbox' ? e.target.checked : (/^\d+$/.test(e.target.value) ? +e.target.value : e.target.value);
        if (k === 'live') { P.pre = e.target.checked ? (+P.preLast || 15) : 0; delete P.live; }
        if (k === 'pre' && P.pre) P.preLast = P.pre;
        if (k === 'hijri') P.hijri = Math.max(-2, Math.min(2, Math.round(+e.target.value || 0)));
        if (['notify', 'live', 'ev', 'gen', 'adh', 'r1', 'r2'].includes(k) && e.target.checked && NATIVE && NATIVE.prayerAsk) { try { NATIVE.prayerAsk(); } catch (x) {} }
        if (k === 'notify' && e.target.checked && WN && Notification.permission !== 'granted') { save(); return webAsk(); }
        if (['adh', 'we', 'wg', 'wk'].includes(k) && e.target.checked && !NATIVE && WN && Notification.permission !== 'granted') { save(); return webAsk(k); }
        if ((k === 'dk' ? e.target.checked : /^dk(F|Bg|Ink|Mk|Mo|Tr)$/.test(k)) && !NATIVE) { clearTimeout(dkPv); dkPv = setTimeout(() => dkShow(true), 400); }   // معاينة فورية عند التفعيل وعند تغيير الشكل
        if (['wp', 'we', 'wg', 'wk'].includes(k)) delete P.wpErr;
        if (k === 'wp') { save(); return wpSync(); }
        save();
      };
      [setBox, genBox, ntBox, prsBox, document.getElementById('nqBox'), document.getElementById('ngBox')].forEach(b => b && b.addEventListener('change', onChg));
      if (prsBox) prsBox.addEventListener('click', e => { if (e.target.closest('.cbtn')) openCity(); });
      if (ntBox) ntBox.addEventListener('click', e => { if (!e.target.closest('#wpTest')) return; const b = e.target.closest('#wpTest'); b.disabled = true;
        navigator.serviceWorker.ready.then(reg => reg.pushManager.getSubscription()).then(sub => sub ? post('/test', { endpoint: sub.endpoint, delay: 60, ...wpPlace() }).then(() => 'تم الطلب، أغلق المتصفح الآن') : 'لا يوجد اشتراك في هذا المتصفح').catch(() => 'فشل الطلب').then(m => { b.textContent = m; }); });
      setBox.addEventListener('click', e => { if (e.target.closest('.cbtn')) openCity(); if (e.target.closest('.gop') && window.TrNav) TrNav('prs'); });
    }
    const c = city(), m = method(c);
    let h = '<label class="row"><span>' + esc(t('show')) + '</span><input class="tg" type="checkbox" data-k="on"' + (P.on ? ' checked' : '') + '></label>';
    if (prsBox) h += '<div class="mlist"><button type="button" class="gop"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span>' + esc(t('prs')) + '</span><small>' + esc(cname(c)) + '</small></button></div>';
    let q = '<div class="row"><span>' + esc(t('city')) + '</span><button type="button" class="cbtn">' + esc(cname(c)) + '</button></div>';
    q += '<label class="row"><span>' + esc(t('asr')) + '</span><select data-k="asr">' + opt('std', t('asrStd'), hanafi(c) ? 'hanafi' : 'std') + opt('hanafi', t('asrHan'), hanafi(c) ? 'hanafi' : 'std') + '</select></label>';
    q += '<label class="row"><span>' + esc(t('method')) + (P.method === 'auto' ? '<small>' + esc(t('m_' + m)) + '</small>' : '') + '</span><select data-k="method">' + opt('auto', t('auto'), P.method) +
      Object.keys(C.METHODS).map(k => opt(k, t('m_' + k), P.method)).join('') + '</select></label>';
    const HV = P.h24 === 'auto' || P.h24 == null ? 'auto' : (+P.h24 ? '1' : '0');
    let gn = '<label class="row"><span>' + esc(t('fmtL')) + '</span><select data-k="h24">' + opt('auto', t('fmtAuto'), HV) + opt('0', t('h12'), HV) + opt('1', t('h24'), HV) + '</select></label>';
    gn += '<label class="row"><span>' + esc(t('hjL')) + '</span><select data-k="hijri">' + [-2, -1, 0, 1, 2].map(n => opt(n, n ? (n > 0 ? '+' : '−') + Math.abs(n) : '0', hj())).join('') + '</select></label>';
    if (NATIVE) {
      /* الإشعارات الأربعة في صفحة «الإشعارات» الفرعية (2026-12-03): لكل بند تشغيل وإيقاف، وخياراته تظهر إذا كان مفعّلًا */
      const mins = (list, sel, zero) => list.map(n => opt(n, n ? t('min').replace('{n}', n) : zero, sel)).join('');
      /* «نغمة بلا اهتزاز» (2026-12-20) للنسخة التي تعرفها فقط (TrtelNative.notifCat) */
      const snd = (k, v) => '<label class="row sub"><span>' + esc(t('snd')) + '</span><select data-k="' + k + '">' + opt('sound', t('sndSound'), v) + (typeof NATIVE.notifCat === 'function' ? opt('tone', t('sndTone'), v) : '') + opt('vibrate', t('sndVib'), v) + opt('silent', t('sndSil'), v) + '</select></label>';
      const item = (k, on, name, desc) => '<label class="row it"><span>' + esc(name) + (desc ? '<small>' + esc(desc) + '</small>' : '') + '</span><input class="tg" type="checkbox" data-k="' + k + '"' + (on ? ' checked' : '') + '></label>';
      const live = +P.pre > 0, gen = P.gen !== false, ev = P.ev !== false, NS = P.nsound || 'sound', ES = P.esound || NS;
      const ADHN = typeof NATIVE.adhkar === 'function', RMC = typeof NATIVE.reminders === 'function';
      let DKON = false; try { DKON = typeof NATIVE.dhikr === 'function' && !!JSON.parse(NATIVE.dhikrInfo()).on; } catch (e) {}
      const n = [P.notify, live, ev, gen, ADHN && P.adh, RMC && P.r1, RMC && P.r2, DKON].filter(Boolean).length;
      let g = '';
      /* إشعارات الصلاة (2026-12-11): الأذان والإشعار الحي والتذكيران في صفحة فرعية «مواقيت الصلوات» (ntq) بسطر واحد في الإشعارات */
      const nqBox = document.getElementById('nqBox');
      let q2 = '';
      q2 += item('notify', P.notify, t('ntfOn'), '');   // داخل الصفحة الفرعية: «إشعار عند الأذان» عنوانًا بلا تكرار «مواقيت الصلوات»
      /* «يختفي الإشعار بعد» من لحظة الأذان، ويحكم «مضى» في الإشعار الحي أيضًا (2026-12-04)؛ يظهر تحت أول بند مفعّل */
      const dis = '<label class="row sub"><span>' + esc(t('dis')) + '</span><select data-k="dismiss">' + mins([5, 10, 15, 20, 30, 45, 60], P.dismiss, '') + '</select></label>';
      if (P.notify) q2 += snd('sound', P.sound) + dis;
      q2 += item('live', live, t('ntLive'), '');
      if (live) q2 += '<label class="row sub"><span>' + esc(t('preW')) + '</span><select data-k="pre">' + mins([5, 10, 15, 20, 30], P.pre, '') + '</select></label>' + (P.notify ? '' : dis);
      /* التذكيران: يظهران في نسخة التطبيق التي تعرفهما فقط (TrtelNative.reminders) */
      if (typeof NATIVE.reminders === 'function') q2 += remRows(true, mins, snd, item);
      /* نوع إشعارات الصلاة (2026-12-20): «عادية» (الافتراضي) لا تظهر في «عدم الإزعاج»، و«تذكيرات» تظهر فيه إن سمح الجوال بالتذكيرات؛ للنسخة التي تعرفه فقط (TrtelNative.notifCat) */
      if (typeof NATIVE.notifCat === 'function') { const NC = P.ncat === 'rem' ? 'rem' : 'norm'; q2 += '<label class="row it"><span>' + esc(t('ncat')) + '<small>' + esc(t('ncatD')) + '</small></span><select data-k="ncat">' + opt('norm', t('ncatN'), NC) + opt('rem', t('ncatR'), NC) + '</select></label>'; }
      const pn = [P.notify, live, RMC && P.r1, RMC && P.r2].filter(Boolean).length, pt = RMC ? 4 : 2;
      if (nqBox) {
        nqBox.innerHTML = q2;
        g += '<div class="row it" id="goNtq" role="button" tabindex="0" style="cursor:pointer"><span>' + esc(t('ntPr')) + '<small>' + esc(t('ntOnN').replace(/[5৫٥۵]/, d => d.replace(/./, c => String.fromCharCode(c.charCodeAt(0) - 5 + pt))).replace('{n}', pn)) + '</small></span><span aria-hidden="true" style="flex:none;color:var(--mut)">›</span></div>';
      } else g += q2;
      /* أذكار الصباح والمساء: تظهر الخانة في نسخة التطبيق التي تعرف الإشعار فقط (TrtelNative.adhkar)، حتى لا تُفعَّل في نسخة قديمة بلا أثر */
      if (ADHN) { g += item('adh', P.adh, t('ntAdh'), t('ntAdhD')); if (P.adh) g += snd('asound', P.asound || NS); }   // تنبيه خاص بالأذكار (2026-12-10)، افتراضيًا تنبيه العامة
      /* ومضة ذكر (2026-12-10)، فوق المناسبات: صفحة إعداداته أصلية في التطبيق (DhikrActivity)؛ السطر يظهر للنسخة التي تعرفها فقط، واسمه ووصفه منها بلغة التطبيق */
      if (typeof NATIVE.dhikr === 'function') {
        let di = null;
        try { di = JSON.parse(NATIVE.dhikrInfo()); } catch (e) {}
        if (di) g += '<div class="row it" id="goDhk" role="button" tabindex="0" style="cursor:pointer"><span>' + esc(di.t) + '<small>' + esc(di.d) + '</small></span><span aria-hidden="true" style="flex:none;color:var(--mut)">›</span></div>';
      }
      /* «الإشعارات العامة» (2026-12-11): المناسبات أولًا ثم العامة في صفحة فرعية (ntg) بسطر واحد */
      const ngBox = document.getElementById('ngBox');
      let q3 = '';
      q3 += item('ev', ev, t('ntEv'), t('ntEvD'));
      if (ev) q3 += snd('esound', ES);
      q3 += item('gen', gen, t('ntGen'), t('ntGenD'));
      if (gen) q3 += snd('nsound', NS);
      if (ngBox) { ngBox.innerHTML = q3; g += '<div class="row it" id="goNtg" role="button" tabindex="0" style="cursor:pointer"><span>' + esc(t('ntGen')) + '<small>' + esc(t('ntOnN').replace(/[5৫٥۵]/, d => String.fromCharCode(d.charCodeAt(0) - 3)).replace('{n}', [ev, gen].filter(Boolean).length)) + '</small></span><span aria-hidden="true" style="flex:none;color:var(--mut)">›</span></div>'; }
      else g += q3;
      /* «خفض صوت التلاوة عند الإشعارات» (2026-12-20): مطفأ افتراضيًا، للنسخة التي تعرفه فقط (TrtelNative.duck) */
      if (typeof NATIVE.duck === 'function') { let DK = false; try { DK = !!NATIVE.duckOn(); } catch (e) {} g += item('duck', DK, t('ntDuck'), t('ntDuckD')); }
      if (ntBox) ntBox.innerHTML = g;
      const nq = document.getElementById('goNtq');
      if (nq) { nq.onclick = () => window.TrNav && TrNav('ntq'); nq.onkeydown = e => { if (e.key === 'Enter') nq.click(); }; }
      const ng = document.getElementById('goNtg');
      if (ng) { ng.onclick = () => window.TrNav && TrNav('ntg'); ng.onkeydown = e => { if (e.key === 'Enter') ng.click(); }; }
      const dk = document.getElementById('goDhk');
      if (dk) dk.onclick = () => { try { NATIVE.dhikr(); } catch (e) {} };
      const go = document.getElementById('goNtf'), cnt = document.getElementById('ntCnt');
      if (go) go.hidden = false;
      if (cnt) cnt.textContent = t('ntOnN').replace(/[5৫٥۵]/, d => RMC ? { '5': '8', '৫': '৮', '٥': '٨', '۵': '۸' }[d] : ADHN ? d : { '5': '4', '৫': '৪', '٥': '٤', '۵': '۴' }[d]).replace('{n}', n);   // نسخة التطبيق القديمة: أربعة، والتي تعرف التذكيرين: سبعة
    } else if (!WN && IOS_TAB) {
      /* سفاري الآيفون لا يتيح الإشعارات إلا بعد إضافة الموقع للشاشة الرئيسية */
      if (ntBox) ntBox.innerHTML = '<div class="row it"><span>' + esc(t('ntPr')) + '<small>' + esc(t('wpIos')).replace(/\n/g, '<br>') + '</small></span></div>' + webDk();
      const go = document.getElementById('goNtf'), cnt = document.getElementById('ntCnt');
      if (go) go.hidden = false;
      if (cnt) cnt.textContent = '';
    } else if (WN) {
      /* في المتصفح: إشعار الأذان فقط، والموقع مفتوح */
      const on = !!P.notify && Notification.permission === 'granted', blk = Notification.permission === 'denied' || (P.wnBlk && Notification.permission !== 'granted');
      let g = '<label class="row it"><span>' + esc(t('ntPr')) + '<small>' + esc(t('ntWeb')) + '</small></span><input class="tg" type="checkbox" data-k="notify"' + (on ? ' checked' : '') + '></label>';
      if (on) g += '<label class="row sub"><span>' + esc(t('dis')) + '</span><select data-k="dismiss">' + [5, 10, 15, 20, 30, 45, 60].map(n => opt(n, t('min').replace('{n}', n), +P.dismiss || 30)).join('') + '</select></label>';
      const item = (k, v, name, desc) => '<label class="row it"><span>' + esc(name) + (desc ? '<small>' + esc(desc) + '</small>' : '') + '</span><input class="tg" type="checkbox" data-k="' + k + '"' + (v ? ' checked' : '') + '></label>';
      const gr = Notification.permission === 'granted', adh = !!P.adh && gr;
      if (on) g += remRows(false, (list, sel) => list.map(n => opt(n, t('min').replace('{n}', n), sel)).join(''), null, item);
      /* أذكار الصباح والمساء (2026-12-11)، وتحتها «حتى لو كان الموقع مغلقًا» للأذان والأذكار */
      g += item('adh', adh, t('ntAdh'), t('ntAdhD'));
      /* «حتى لو كان الموقع مغلقًا» (2026-12-04، ومعه الأذكار 2026-12-20): إشعار من خادم ترتيل؛ في الآيفون بعد إضافة الموقع للشاشة الرئيسية فقط */
      if ((on || adh) && WP) g += IOS_TAB ? '<div class="row it"><span>' + esc(t('wp')) + '<small>' + esc(t('wpIos')).replace(/\n/g, '<br>') + '</small></span></div>'
        : '<label class="row it"><span>' + esc(t('wp')) + '<small>' + esc(t('wpA')) + (P.wpErr ? ' ' + esc(t('wpFail')) : '') + '</small></span><input class="tg" type="checkbox" data-k="wp"' + (P.wp ? ' checked' : '') + '></label>';
      /* تشخيص مؤقت (?pushtest): يرسل إشعارًا من الخادم بعد 60 ثانية ليغلق المستخدم المتصفح قبله */
      if (WP && P.wpAt && /[?&]pushtest/.test(location.search)) g += '<div class="row sub"><button type="button" class="cbtn" id="wpTest">إرسال تجربة بعد دقيقة</button></div>';
      /* ومضة ذكر: والموقع مفتوح فقط، مغلقة افتراضيًا (2026-12-11) */
      g += webDk();
      /* أنواع التطبيق نفسها (2026-12-20): المناسبات وفضائل القرآن، وتذكير الختمة؛ من خادم ترتيل فتصل والموقع مغلق، ومغلقة افتراضيًا.
         مفاتيحها we وwg وwk غير ev وgen في التطبيق (هناك مفعّلة افتراضيًا) */
      if (WP && !IOS_TAB) {
        const wv = k => !!P[k] && gr;
        g += item('we', wv('we'), t('ntEv'), t('ntEvD')) + item('wg', wv('wg'), t('ntGen'), t('ntGenD')) + item('wk', wv('wk'), t('kh'), t('khD'));
        if (wv('we') || wv('wg') || wv('wk')) g += '<p class="nt">' + esc(t('wpA')) + (P.wpErr ? ' ' + esc(t('wpFail')) : '') + '</p>';
      }
      if (blk && !on) g += '<p class="nt">' + esc(t('ntBlk')) + '</p>';
      if (ntBox) ntBox.innerHTML = g;
      const go = document.getElementById('goNtf'), cnt = document.getElementById('ntCnt');
      if (go) go.hidden = false;
      if (cnt) cnt.textContent = '';
    }
    q += '<p class="nt">' + esc(t('note')) + '</p>';
    if (prsBox) prsBox.innerHTML = q; else h += q;
    genBox.innerHTML = gn;
    const pc = document.getElementById('prmCity'); if (pc) pc.textContent = cname(c);
    setBox.innerHTML = h;
  }

  /* ---------- اختيار المدينة ---------- */
  let dlg, DATA = null;
  const fold = s => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ًͯ-ْـ'`’‘-]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
  function load() {
    if (DATA) return Promise.resolve(DATA);
    return fetch(B + 'prayer/cities.json').then(r => r.json()).then(d => { DATA = d; d.c.forEach(c => { c[6] = fold(c[0] + ' ' + c[1]); }); return d; });
  }
  let CN = null; const country = cc => { try { CN = CN || new Intl.DisplayNames([AR ? 'ar' : TRL.loc], { type: 'region' }); return CN.of(cc) || cc; } catch (e) { return cc; } };
  let ovOff = null;
  function openCity() {
    if (!dlg) {
      dlg = document.createElement('div'); dlg.className = 'prdlg'; dlg.hidden = true;
      dlg.innerHTML = '<div class="bx" role="dialog" aria-label="' + esc(t('city')) + '"><input type="search" autocomplete="off" placeholder="' + esc(t('search')) + '">' +
        '<button type="button" class="here"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg><span>' + esc(t('here')) + '</span></button><ul></ul></div>';
      document.body.appendChild(dlg);
      dlg.onclick = e => { if (e.target === dlg) dlg.hidden = true; };
      dlg.querySelector('input').oninput = list;
      dlg.querySelector('.here').onclick = locate;
      dlg.querySelector('ul').onclick = e => {
        const li = e.target.closest('li[data-i]'); if (!li) return;
        const c = DATA.c[+li.dataset.i];
        P.city = { ar: c[0], en: c[1], cc: c[2], lat: c[3], lng: c[4], tz: DATA.tz[c[5]] }; dlg.hidden = true; save();
      };
      dlg.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.i) { e.preventDefault(); e.target.click(); } });   // لوحة المفاتيح والريموت
      addEventListener('keydown', e => { if (e.key === 'Escape' && dlg && !dlg.hidden) dlg.hidden = true; });
      new MutationObserver(() => { if (dlg.hidden && ovOff) { ovOff(); ovOff = null; } }).observe(dlg, { attributes: true, attributeFilter: ['hidden'] });
    }
    if (dlg.hidden && window.TrOver) ovOff = TrOver(() => { ovOff = null; dlg.hidden = true; });   // الرجوع يغلقها
    dlg.hidden = false; const i = dlg.querySelector('input'); i.value = ''; load().then(list).catch(() => {});
  }
  function list() {
    if (!DATA) return;
    const q = fold(dlg.querySelector('input').value), ul = dlg.querySelector('ul'), out = [];
    for (let i = 0; i < DATA.c.length && out.length < 60; i++) { const c = DATA.c[i]; if (!q || c[6].includes(q)) out.push(i); }
    if (q) out.sort((a, b) => (DATA.c[b][6].split(' ').some(w => w.startsWith(q)) ? 1 : 0) - (DATA.c[a][6].split(' ').some(w => w.startsWith(q)) ? 1 : 0));
    ul.innerHTML = out.length ? out.map(i => { const c = DATA.c[i]; return '<li data-i="' + i + '" tabindex="0"><span>' + esc((AR && c[0]) || c[1] || c[0]) + '</span><small>' + esc(country(c[2])) + '</small></li>'; }).join('') : '<li><small>' + esc(t('none')) + '</small></li>';
  }
  /* «موقعي الحالي»: الإحداثيات من الجهاز، والاسم والبلد من أقرب مدينة في القائمة، والتوقيت توقيت الجهاز */
  function locate(silent) {
    silent = silent === true;
    const fail = () => { if (silent) return; const s = dlg.querySelector('.here span'); s.textContent = t('locFail'); setTimeout(() => s.textContent = t('here'), 2500); };
    if (!navigator.geolocation) return fail();
    navigator.geolocation.getCurrentPosition(pos => {
      const la = pos.coords.latitude, lo = pos.coords.longitude;
      // التحديث التلقائي عند الفتح: لا يغيّر شيئًا ما لم يبتعد المستخدم نحو 20 كم
      if (silent && P.city && Math.hypot(P.city.lat - la, (P.city.lng - lo) * Math.cos(la * Math.PI / 180)) * 111 < 20) return;
      load().then(d => {
        let best = null, bd = 1e9;
        d.c.forEach(c => { const x = (c[4] - lo) * Math.cos(la * Math.PI / 180), y = c[3] - la, q = x * x + y * y; if (q < bd) { bd = q; best = c; } });
        const near = best && Math.sqrt(bd) * 111 < 150;
        P.city = { ar: near ? best[0] : '', en: near ? best[1] : la.toFixed(2) + ', ' + lo.toFixed(2), cc: best ? best[2] : '', lat: +la.toFixed(4), lng: +lo.toFixed(4), tz: devTz(), gps: true };
        if (dlg) dlg.hidden = true; save();
      });
    }, fail, { maximumAge: 600000, timeout: 15000 });
  }

  /* من اختار «موقعي الحالي»: يتحدّث موقعه عند فتح الموقع أو التطبيق فقط (لا شيء في الخلفية)، وإن كان الإذن ممنوحًا مسبقًا */
  function relocate() {
    if (!P.on || !P.city || !P.city.gps || !navigator.geolocation) return;
    if (NATIVE) return locate(true);
    try { navigator.permissions.query({ name: 'geolocation' }).then(r => { if (r.state === 'granted') locate(true); }).catch(() => {}); } catch (e) {}
  }
  /* بداية الشهر الهجري (2026-11-30): التعديل يبقى حتى يغيّره المستخدم، لكن في أول يومين من شهر أم القرى
     يظهر سطر صغير تحت التاريخ إن كان التعديل غير الصفر: «إبقاء» أو «إعادة إلى الصفر»، ولا يظهر ثانية في الشهر نفسه */
  let hjBox;
  function hjNote() {
    const n = hj(), d0 = $('date'); if (!d0) return;
    let day = 0, mk = '', dt = '';
    try { const c = city(), p = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura-nu-latn', { timeZone: c.tz, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date());
      const g = k => (p.find(x => x.type === k) || {}).value; day = +g('day'); mk = g('year') + '-' + g('month');
      dt = AR ? new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { timeZone: c.tz, day: 'numeric', month: 'long' }).format(new Date()) : TrDate(new Date(), 's', 0, c.tz); } catch (e) { return; }
    const show = n !== 0 && day >= 1 && day <= 2 && P.hjSeen !== mk;
    if (!show) { if (hjBox) hjBox.hidden = true; return; }
    if (!hjBox) { hjBox = document.createElement('div'); hjBox.className = 'hjn'; hjBox.setAttribute('role', 'status');
      (strip || d0).insertAdjacentElement('afterend', hjBox);
      hjBox.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('r')) P.hijri = 0; P.hjSeen = hjBox.dataset.mk; hjBox.hidden = true; save(); }; }
    hjBox.dataset.mk = mk;
    hjBox.innerHTML = '<span>' + esc(t('hjNote').replace('{d}', dt)).replace('{n}', '<bdi dir="ltr">' + (n > 0 ? '+' : '−') + Math.abs(n) + '</bdi>') + '</span><button type="button">' + esc(t('hjKeep')) + '</button><button type="button" class="r">' + esc(t('hjReset')) + '</button>';
    hjBox.hidden = false;
  }
  function dimSw() {
    document.querySelectorAll('#thMenu .sws, [data-view="set"] .sws').forEach(g => { if (g.querySelector('.dm')) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sw dm'; b.setAttribute('aria-label', t('dim')); b.title = t('dim');
      b.onclick = () => { const m = $('thMenu'); if (m) m.hidden = true; dimOn(); }; g.appendChild(b); });
  }
  /* إشعار الأذان في المتصفح والموقع مفتوح (2026-12-04): مغلق افتراضيًا، والإذن لا يُطلب إلا عند تفعيله من «الإشعارات».
     مؤقت واحد لأقرب أذان فقط (لا تحديث كل ثانية)، بلا سيرفر ولا بيانات، ويختفي بعد «يختفي الإشعار بعد». */
  const WN = !NATIVE && 'Notification' in window;
  let wnT = 0;
  /* التذكيران في المتصفح والموقع مفتوح: مؤقت واحد لأقرب تذكير */
  let wrT = 0;
  function webRemind() {
    clearTimeout(wrT); wrT = 0;
    if (!WN || !P.on || Notification.permission !== 'granted') return;
    const now = Date.now(); let b = null;
    [1, 2].forEach(i => { const r = rem(i); if (!r.on) return;
      [0, 1].forEach(d => { const T = day(now + d * 86400000); r.p.forEach(k => { const at = T[k]; if (isNaN(at)) return; const f = at - r.m * 60000; if (f > now && (!b || f < b.f)) b = { i, f, at, k, r }; }); }); });
    if (!b) return;
    wrT = setTimeout(() => { remFire(b); wrT = setTimeout(webRemind, 2000); }, Math.min(2147000000, b.f - now));
  }
  function remFire(b) {
    const now = Date.now();
    if (now - b.f > b.r.d * 60000 || now >= b.at || Notification.permission !== 'granted') return;
    const p = t(NAMES[b.k]), title = t('rmT').replace('{p}', p);
    const opt = { body: t('rmL').replace('{p}', p).replace('{t}', t('min').replace('{n}', Math.max(1, Math.ceil((b.at - now) / 60000)))), tag: 'trtel-rem' + b.i, icon: B + 'icon-192.png', badge: B + 'icon-192.png', lang: AR ? 'ar' : TRL.loc, dir: AR ? 'rtl' : 'auto' };
    const left = Math.max(30000, Math.min(b.f + b.r.d * 60000, b.at) - now);
    const sw = navigator.serviceWorker && navigator.serviceWorker.controller ? navigator.serviceWorker.ready : Promise.reject();
    sw.then(reg => reg.showNotification(title, opt).then(() => setTimeout(() => reg.getNotifications({ tag: opt.tag }).then(l => l.forEach(x => x.close())).catch(() => {}), left)))
      .catch(() => { try { const x = new Notification(title, opt); x.onclick = () => { window.focus(); x.close(); }; setTimeout(() => x.close(), left); } catch (e) {} });
  }
  function webNotify() {
    clearTimeout(wnT); wnT = 0;
    webRemind();
    wpCfg();
    if (!WN || !P.on || !P.notify || Notification.permission !== 'granted' || (P.wpAt && (P.wpK || 'p').includes('p'))) return;   // مع إشعار الخادم لا مؤقت في الصفحة
    const n = next(Date.now());
    if (!n || isNaN(n.at)) return;
    wnT = setTimeout(() => { webFire(n.k, n.at); wnT = setTimeout(webNotify, 2000); }, Math.min(2147000000, Math.max(0, n.at - Date.now())));
  }
  function webFire(k, at) {
    const ms = (+P.dismiss || 30) * 60000;
    if (Date.now() - at > ms || Notification.permission !== 'granted') return;   // الجهاز كان نائمًا وفاتت المدة
    const title = t('nowT').replace('{p}', t(NAMES[k])), opt = { body: [fmt(at, true), cname(city())].filter(Boolean).join(' · '), tag: 'trtel-prayer', icon: B + 'icon-192.png', badge: B + 'icon-192.png', lang: AR ? 'ar' : TRL.loc, dir: AR ? 'rtl' : 'auto' };
    const left = Math.max(60000, at + ms - Date.now());
    const sw = navigator.serviceWorker && navigator.serviceWorker.controller ? navigator.serviceWorker.ready : Promise.reject();
    sw.then(reg => reg.showNotification(title, opt).then(() => setTimeout(() => reg.getNotifications({ tag: opt.tag }).then(l => l.forEach(x => x.close())).catch(() => {}), left)))
      .catch(() => { try { const x = new Notification(title, opt); x.onclick = () => { window.focus(); x.close(); }; setTimeout(() => x.close(), left); } catch (e) {} });
  }
  /* ---------- إشعار الخادم والموقع مغلق ---------- */
  const PUSH = 'https://trtel-push.trtelalquran.workers.dev';   // خادم push/worker.js على Cloudflare
  const WP = WN && !!PUSH && 'serviceWorker' in navigator && 'PushManager' in window && location.protocol === 'https:';
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const IOS_TAB = IOS && !(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches));
  const wpPlace = () => { const c = city(); return { lat: c.lat, lng: c.lng, tz: c.tz, method: method(c), hanafi: hanafi(c) }; };
  /* لمن فعّل التذكير اليومي وحده: لا تُرسل مدينته، بل واحد من 40 مكانًا ثابتًا بالقرعة (التذكير بمنطقة جهازه)، فلا تجتمع رسائل الجميع
     في تشغيل واحد للخادم (الخطة المجانية 50 طلبًا لكل تشغيل) */
  const wpAt = k => k === 'd' ? { lat: 21 + (P.wrS = P.wrS >= 0 ? P.wrS : Math.floor(Math.random() * 40)) / 100, lng: 39.83, tz: 'Asia/Riyadh', method: 'umm', hanafi: false } : wpPlace();
  const wrM = () => { const m = Math.round(+P.wrM / 15) * 15; return m >= 0 && m < 1440 && P.wrM != null ? m : 1200; };
  const wrX = () => [...new Set((Array.isArray(P.wrX) ? P.wrX : []).map(t => Math.round(+t / 15) * 15).filter(t => t >= 0 && t < 1440 && t !== wrM()))].slice(0, 9).sort((a, b) => a - b);   // الأوقات المضافة
  const wrKey = k => k.includes('d') ? [wrM(), ...wrX()].join() + '|' + devTz() : '';
  const wpKey = pl => [(+pl.lat).toFixed(2), (+pl.lng).toFixed(2), pl.method, pl.hanafi ? 1 : 0, pl.tz].join('|');
  const post = (path, body) => fetch(PUSH + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => { if (!r.ok) throw 0; });
  const b64 = s => { const b = atob((s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
  /* الختمة الجارية من المشغّل (index.html): {s: اسم السورة بلغة الواجهة، r: القارئ} أو null */
  const khNow = () => { try { return window.TrtelKh ? TrtelKh() : null; } catch (e) { return null; } };
  /* أنواع إشعار الخادم المفعّلة (2026-12-20): p الأذان وa الأذكار (مع «حتى لو كان الموقع مغلقًا»)، وe المناسبات وg فضائل القرآن وk الختمة (من الخادم دائمًا) */
  const wpKinds = () => (P.on && P.notify && P.wp ? 'p' : '') + (P.adh && P.wp ? 'a' : '') + (P.we ? 'e' : '') + (P.wg ? 'g' : '') + (P.wk && khNow() ? 'k' : '') + (P.wr ? 'd' : '');
  /* ما يحتاجه عامل الخدمة ليعرض الإشعار بلغة المستخدم (يُحفظ في التخزين المؤقت لا في الخادم) */
  function wpCfg() {
    if (!WP || !window.caches) return;
    // لغة الإشعار لغة المستخدم المختارة: زيارة صفحة بلغة أخرى (رابط بحث أو تجربة) لا تغيّرها (2026-12-12)
    let pref = null; try { pref = localStorage.getItem('lang'); } catch (e) {}
    if (pref && pref !== (AR ? 'ar' : TRL.code)) return;
    const c = city(), n = {}; FIVE.forEach(k => { n[k] = t(NAMES[k]); });
    const cfg = { on: !!(P.on && P.notify && P.wp), ...wpPlace(), city: cname(c), title: t('nowT'), names: n, loc: AR ? 'ar-u-nu-latn' : TRL.loc + '-u-nu-latn', h24: is24(), lang: AR ? 'ar' : TRL.loc, dir: AR ? 'rtl' : 'auto',
      k: wpKinds(), hj: hj(), code: AR ? 'ar' : TRL.code, brand: AR ? 'ترتيل' : (TRL.brand || 'Trtel'), sn: AR ? null : TRL.s, home: new URL('./', location.href).href,
      kh: khNow(), khT: t('khT'), khL: t('khL'), dt: wrM(), dx: wrX(), dz: devTz() };
    caches.open('trtel-keep-v1').then(k => k.put('/__prayer_push.json', new Response(JSON.stringify(cfg), { headers: { 'Content-Type': 'application/json' } }))).catch(() => {});
  }
  /* يطابق الاشتراك في الخادم مع الإعداد: اشتراك، أو نقل لمدينة أخرى، أو إلغاء */
  let wpBusy = false, wpHold = false;   // wpHold: الحفظ بعد المحاولة لا يعيد المحاولة نفسها (لا دوران عند فشل متكرر)
  function wpSync() {
    if (!WP || wpBusy || wpHold) return;
    const kinds = wpKinds(), hjv = kinds.includes('e') ? hj() : 0;
    const want = !!kinds && Notification.permission === 'granted', pl = wpAt(kinds), key = wpKey(pl), wd = wrKey(kinds);
    if (want === !!P.wpAt && (!want || (P.wpPlace === key && (P.wpK || 'p') === kinds && (+P.wpHj || 0) === hjv && (P.wpD || '') === wd))) return;
    wpBusy = true;
    navigator.serviceWorker.ready.then(async reg => {
      let sub = await reg.pushManager.getSubscription();
      if (P.wpAt && P.wpPlace && sub) { const old = P.wpPlace.split('|'); await post('/unsub', { endpoint: sub.endpoint, lat: +old[0], lng: +old[1], method: old[2], hanafi: old[3] === '1', tz: old[4] }).catch(() => {}); }
      delete P.wpAt; delete P.wpPlace; delete P.wpK; delete P.wpHj; delete P.wpD;
      if (want) {
        if (!sub) { const k = await (await fetch(PUSH + '/key')).json(); sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(k.key) }); }
        await post('/sub', { sub: { endpoint: sub.endpoint }, ...pl, k: kinds, hj: hjv, ...(wd ? { dt: [wrM(), ...wrX()], dz: devTz() } : {}) });
        P.wpAt = Date.now(); P.wpPlace = key; P.wpK = kinds; P.wpHj = hjv; if (wd) P.wpD = wd;
      } else if (sub) await sub.unsubscribe().catch(() => {});
    }).catch(() => { if (!P.wpAt) { if (P.wp) P.wp = false; if (P.wr) P.wr = false; P.wpErr = 1; } }).finally(() => { wpBusy = false; wpHold = true; save(); wpHold = false; wrTell(); });
  }
  const wrTell = () => { try { window.dispatchEvent(new Event('trtel:notify')); } catch (e) {} };   // قسم الختمة والحفظ يعيد رسم خياره
  function webAsk(k) {
    Notification.requestPermission().then(p => { if (p !== 'granted') { P[k || 'notify'] = false; P.wnBlk = 1; } else delete P.wnBlk; save(); wrTell(); }).catch(() => {});
  }
  /* أذكار الصباح والمساء وومضة ذكر في الموقع (2026-12-11، «كلها والموقع مفتوح»): مغلقتان افتراضيًا، بلا خادم ولا بيانات.
     لكلٍّ مؤقت واحد للموعد القادم فقط. إشعار الأذكار عند بداية نافذتها (قبل الشروق/المغرب بنصف ساعة) ويُغلق بنهايتها. */
  let waT = 0;
  function webAdh() {
    clearTimeout(waT); waT = 0;
    if (NATIVE || !WN || !P.adh || Notification.permission !== 'granted' || (P.wpAt && (P.wpK || '').includes('a'))) return;   // الخادم يرسله (2026-12-20)
    const now = Date.now(), w = adhWin(now);
    if (w.k) {
      const id = w.k + Math.round(w.nx / 60000); let seen = '';
      try { seen = localStorage.getItem('trtel:adhN') || ''; } catch (e) {}
      if (seen !== id) {
        try { localStorage.setItem('trtel:adhN', id); } catch (e) {}
        const title = t(w.k === 'm' ? 'adMor' : 'adEve'), left = Math.max(60000, w.nx - now), k = w.k;
        const opt = { body: AR ? 'ترتيل' : (TRL.brand || ''), tag: 'trtel-adh', icon: B + 'icon-192.png', badge: B + 'icon-192.png', lang: AR ? 'ar' : TRL.loc, dir: AR ? 'rtl' : 'auto' };
        try { const x = new Notification(title, opt); x.onclick = () => { window.focus(); x.close(); if (window.TrAdh) TrAdh(k); }; setTimeout(() => x.close(), left); }
        catch (e) { if (navigator.serviceWorker) navigator.serviceWorker.ready.then(reg => reg.showNotification(title, opt).then(() => setTimeout(() => reg.getNotifications({ tag: opt.tag }).then(l => l.forEach(x => x.close())).catch(() => {}), left))).catch(() => {}); }
      }
    }
    waT = setTimeout(webAdh, Math.min(2147000000, Math.max(2000, w.nx - Date.now() + 500)));
  }
  /* ومضة ذكر: سطر الذكر على خلفيته أعلى الصفحة يختفي بعد 15 ثانية، ولون التمييز يتحرك على الكتابة، ولغير العربية المعنى تحته.
     إن كانت الصفحة في الخلفية والإشعارات مسموحة يظهر إشعارًا صامتًا. بلا ساعات هدوء (2026-12-11). النصوص تُجلب عند أول ظهور فقط.
     الصلاة على النبي ﷺ خارج العشوائي (2026-12-22): مرة كل يوم، وليلة الجمعة مرتين (من مغرب الخميس)، ونهارها مرتين، وتُضرب في 2 عند 11–17 وفي 3 عند 22–30 وفي 4 عند 48. لا تأتي مرتين متتاليتين، وبينهما ساعة ونصف (ساعة عند 48، و3 ساعات في غير الجمعة) على الأقل. */
  const DK_R = [[22, 30], [11, 17], [5, 8], , [48, 48]], DK_X = [3, 2, 1, , 4], DK_MS = 15000;
  /* P.dkRate رقم الخيار لا ترتيبه: 4 = كل نصف ساعة (2026-12-22)، و3 كان 2–3 وأُلغي فصار 5–8 */
  const DK_O = [4, 0, 1, 2], dkR = () => { const r = P.dkRate == null ? 1 : +P.dkRate; return r === 3 ? 2 : DK_O.includes(r) ? r : 1; };
  let dkT = 0, dkD = null, dkEl = null, dkLast = -1, dkPv = 0;
  /* الشكل من تطبيق «ومضة ذكر» (Dhikr.kt) بأرقامه: الخطوط [الاسم، الوزن، نسبة الحجم]، والخلفيات (6 تلقائي مع ثيم الموقع، 7 شفاف)، وألوان التمييز للفاتح والداكن */
  const DK_F = [['Amiri', 700, 1], ["'El Messiri'", 700, 1], ['DkRuqaa', 700, 1], ['DkSchehera', 700, 1.05], ['DkLateef', 700, 1.35], ['DkNaskh', 700, 1], ['DkMarkazi', 700, 1.16], ['DkMarhey', 700, 0.9], ['DkRakkas', 400, 1.1]];
  const DK_U = { DkRuqaa: 'aref-ruqaa-700', DkSchehera: 'scheherazade-new-700', DkLateef: 'lateef-700', DkNaskh: 'noto-naskh-arabic-700', DkMarkazi: 'markazi-text-700', DkMarhey: 'marhey-700', DkRakkas: 'rakkas-400' };
  const DK_B = ['#ffffff', '#fff6e0', '#e4effc', '#e3f4ec', '#efe8fa', '#fce8ee', '', '', '#1d2624'];
  const DK_M = [['#d81414', '#0b7a5b', '#1c5fcb', '#9a5b00'], ['#ff7b7b', '#5fe0b4', '#8cbbff', '#ffd978']];
  const dkN = (k, n, d) => { const v = P[k] == null ? d : +P[k]; return v >= 0 && v < n ? v : d; };
  function dkLook() {
    const i = dkN('dkBg', 9, 6), site = document.documentElement.dataset.theme === 'dark', k = dkN('dkInk', 3, 0);
    const dark = i === 8 || (i === 6 && site) || (i === 7 && (k ? k === 2 : site));
    return { i, dark, bg: i === 6 ? 'var(--bg2,var(--bg,#fff))' : DK_B[i] || 'transparent', ink: i === 6 ? 'var(--ink,#333)' : i === 7 ? (dark ? '#fff' : '#1e1e1e') : dark ? '#f3f6f5' : '#2b2b2b', mark: DK_M[dark ? 1 : 0][dkN('dkMk', 4, 0)] };
  }
  /* الشفاف بلا لون، وما تحته يُموَّه قليلًا ليُقرأ الذكر فوق كتابة الصفحة.
     الخطوط الستة والرقعة لا تُنزَّل إلا عند استعمالها أو فتح خياراتها */
  function dkCss() {
    if (document.getElementById('dkCss')) return;
    const st = document.createElement('style'); st.id = 'dkCss'; st.textContent =
      Object.keys(DK_U).map(k => '@font-face{font-family:' + k + ';font-weight:' + DK_U[k].slice(-3) + ';font-display:swap;src:url(' + B + 'fonts/' + DK_U[k] + ".woff2) format('woff2')}").join('') +
      '.dkp{position:fixed;z-index:2147483000;top:calc(10px + env(safe-area-inset-top,0px));inset-inline-start:12px;max-width:calc(100vw - 24px);box-sizing:border-box;padding:9px 16px;border-radius:12px;background:var(--dkb);box-shadow:0 3px 12px rgba(0,0,0,.22);cursor:pointer;text-align:center;overflow:hidden}' +
      '.dkp.mid{inset-inline-start:0;inset-inline-end:0;margin-inline:auto;width:max-content}.dkp.clr{box-shadow:none;border-radius:0;-webkit-backdrop-filter:blur(7px);backdrop-filter:blur(7px);-webkit-mask-image:linear-gradient(to right,transparent,#000 16px,#000 calc(100% - 16px),transparent);mask-image:linear-gradient(to right,transparent,#000 16px,#000 calc(100% - 16px),transparent)}' +
      '.dkp b{display:block;direction:rtl;white-space:nowrap;width:max-content;min-width:100%}.dkp b i{font-style:normal;background:linear-gradient(to left,var(--dkm) 50%,var(--dki) 50%) 0 0/200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent}' +
      '.dkp.clr b,.dkp.clr small{filter:drop-shadow(0 0 1px var(--dkh)) drop-shadow(0 0 3px var(--dkh))}' +
      '.dkp small{display:block;font-size:12.5px;line-height:1.5;color:var(--dki);opacity:.75;max-width:min(560px,calc(100vw - 56px));margin:5px auto 0}.dkp.clr small{opacity:1}';
    document.head.appendChild(st);
  }
  /* الذكر في منتصف خلفيته بحدود حروفه وتشكيله الفعلية لا بمقاييس الخط */
  function dkFit(b, text, font) {
    try {
      const x = document.createElement('canvas').getContext('2d'); x.font = font; x.direction = 'rtl';
      const m = x.measureText(text), a = m.fontBoundingBoxAscent, d = m.fontBoundingBoxDescent; if (!(a > 0)) return;
      b.style.lineHeight = a + d + 'px'; b.style.marginTop = m.actualBoundingBoxAscent - a + 'px'; b.style.marginBottom = m.actualBoundingBoxDescent - d + 'px';
    } catch (e) {}
  }
  function webDhikr() {
    clearTimeout(dkT); dkT = 0;
    if (NATIVE || !P.dk) return;
    const r = DK_R[dkR()], per = r[0] + Math.floor(Math.random() * (r[1] - r[0] + 1));
    const half = 1800000 - Date.now() % 1800000;   // على رأس الساعة ونصفها
    dkT = setTimeout(() => { dkShow(); webDhikr(); }, per === 48 ? (half < 60000 ? half + 1800000 : half) : 18 * 3600000 / per * (0.7 + Math.random() * 0.6));
  }
  /* فترة الآن ونصيبها من الصلاة على النبي ﷺ. اليوم من الفجر إلى الفجر */
  function dkTurn(now) {
    const T = day(now), d = ymd(now, city().tz), early = now < T.fajr, w = (new Date(Date.UTC(d[0], d[1] - 1, d[2])).getUTCDay() + (early ? 6 : 0)) % 7, eve = early || now >= T.maghrib;
    const id = Date.UTC(d[0], d[1] - 1, d[2]) / 86400000 - (early ? 1 : 0);
    return w === 4 && eve ? [id + 'n', 2] : w === 5 ? [id + 'd', eve ? 0 : 2] : [id + 'd', 1];
  }
  function dkSalat(now) {
    const [k, q] = dkTurn(now), x = DK_X[dkR()]; let s = {}; try { s = JSON.parse(localStorage.getItem('trtel:dkS')) || {}; } catch (e) {}
    const n = s.k === k ? s.n : 0, yes = !s.l && n < q * x && now - (s.at || 0) >= (q < 2 ? 10800000 : x > 3 ? 3300000 : 5400000);   // s.l: الومضة السابقة كانت صلاة على النبي ﷺ
    try { localStorage.setItem('trtel:dkS', JSON.stringify(yes ? { k, n: n + 1, at: now, l: 1 } : { ...s, l: 0 })); } catch (e) { return false; }
    return yes;
  }
  function dkLoad() {
    if (dkD) return Promise.resolve(dkD);
    const j = u => fetch(B + u).then(r => { if (!r.ok) throw 0; return r.json(); });
    return Promise.all([j('adhkar/wamda.json'), AR ? null : j('adhkar/wamda/' + TRL.code + '.json').catch(() => null)])
      .then(([a, m]) => { dkD = { t: a.d.concat(a.q), nd: a.d.length, s: a.d.findIndex(x => x.startsWith('اللَّهُمَّ صَلِّ')), m: m ? m.d.concat(m.q) : [] }; return dkD; });
  }
  function dkShow(sample) {   // sample: معاينة من الإعدادات، بذكر غير قرآني ليظهر أثر الخط، ولا تُحسب من نصيب الصلاة على النبي ﷺ
    if (NATIVE || !P.dk) return;
    dkLoad().then(D => {
      if (document.hidden && (!WN || Notification.permission !== 'granted')) return;
      let i; if (sample) i = 2; else if (D.s >= 0 && dkSalat(Date.now())) i = D.s; else do { i = Math.floor(Math.random() * D.t.length); } while (i === dkLast || i === D.s); dkLast = i;
      const text = D.t[i], mean = !AR && P.dkTr !== 0 && P.dkTr !== false ? (D.m[i] || '') : '';
      if (document.hidden) {
        try { const x = new Notification(text, { body: mean, tag: 'trtel-dhikr', silent: true, icon: B + 'icon-192.png', lang: 'ar', dir: 'rtl' }); x.onclick = () => { window.focus(); x.close(); }; setTimeout(() => x.close(), DK_MS); } catch (e) {}
        return;
      }
      dkCss();
      const L = dkLook(), q = i >= D.nd, F = q ? ['Hafs', 400, 1] : DK_F[dkN('dkF', 9, 0)], font = F[1] + ' ' + (q ? 22 : 19 * F[2]) + 'px ' + F[0] + ',Amiri,serif';
      let ready = null; try { ready = document.fonts.load(font, text); } catch (e) {}
      return Promise.race([ready, new Promise(r => setTimeout(r, 3000))]).catch(() => {}).then(() => {
        if (document.hidden) return;
        if (dkEl) dkEl.remove();
        const el = dkEl = document.createElement('div'), mo = dkN('dkMo', 3, 0), rtl = getComputedStyle(document.documentElement).direction === 'rtl';
        el.className = 'dkp' + (mo === 1 ? ' mid' : '') + (L.i === 7 ? ' clr' : ''); el.setAttribute('role', 'status');
        [['b', L.bg], ['i', L.ink], ['m', L.mark], ['h', L.dark ? 'rgba(0,0,0,.8)' : '#fff']].forEach(v => el.style.setProperty('--dk' + v[0], v[1]));
        el.innerHTML = '<b lang="ar"><i>' + esc(text) + '</i></b>' + (mean ? '<small dir="auto">' + esc(mean) + '</small>' : '');
        const b = el.firstChild, ink = b.firstChild; b.style.font = font; dkFit(b, text, font);
        document.body.appendChild(el);
        /* الظهور: ينفتح من طرف الصفحة (الأصل) أو من وسطه، أو يظهر بلا انفتاح؛ وينطوي كما انفتح. ومن طلب تقليل الحركة يظهر له عاديًا */
        const plain = mo === 2 || matchMedia('(prefers-reduced-motion:reduce)').matches, S = '-16px';
        const shut = plain ? { opacity: 0 } : { clipPath: mo === 1 ? 'inset(' + S + ' 50% round 12px)' : 'inset(' + S + (rtl ? ' ' + S + ' ' + S + ' 100%' : ' 100% ' + S + ' ' + S) + ' round 12px)' }, open = plain ? { opacity: 1 } : { clipPath: 'inset(' + S + ' ' + S + ' round 12px)' };
        let gone = false;
        const drop = () => { if (dkEl === el) dkEl = null; el.remove(); };
        const off = () => { if (gone) return; gone = true; try { el.animate([open, shut], { duration: plain ? 200 : 450, easing: 'ease-in', fill: 'forwards' }).onfinish = drop; } catch (e) {} setTimeout(drop, 600); };
        el.onclick = off; setTimeout(off, DK_MS - 450);
        const over = b.scrollWidth - el.clientWidth + 32, tm = { duration: DK_MS * 0.8, delay: plain ? 400 : 900, fill: 'forwards', easing: 'linear' };
        try { el.animate([shut, open], { duration: plain ? 350 : 800, easing: 'cubic-bezier(.2,.7,.3,1)' });
          ink.animate([{ backgroundPositionX: '0%' }, { backgroundPositionX: '100%' }], tm);   // لون التمييز من يمين السطر إلى يساره
          if (over > 0) b.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(0)', offset: 0.25 }, { transform: 'translateX(' + over + 'px)' }], tm); } catch (e) {}
      });
    }).catch(() => {});
  }
  function start() { if (LITE) return; dimSw(); if (window.TrCmp) TrCmp(); draw(true); hjNote(); setInterval(hjNote, 600000); drawCard(true); drawTab(true); drawSet(); push(); webNotify(); webAdh(); webDhikr(); setInterval(() => { if (!document.hidden) { draw(false); drawCard(false); drawTab(false); } }, 5000); setInterval(() => { if (!document.hidden) tickCard(); }, 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { draw(false); drawCard(false); drawTab(false); tickCard(); } }); relocate();
    /* من أغلق التطبيق أو الموقع وهو على تبويب الصلاة يفتح عليه (2026-12-01)، إلا إن فُتح برابط لشيء بعينه */
    try { if (P.on && localStorage.getItem('trtel:tab') === 'prayer' && window.TrNav && !location.hash && !/[?&](s|l|r|q)=/.test(location.search) && document.documentElement.dataset.v === 'listen' && !document.documentElement.classList.contains('cmp')) TrNav('prayer'); } catch (e) {}
    /* رابط صفحة «أوقات الصلاة» التعريفية (?pt=1، 2026-12-22): يفتح التبويب إن كانت المدينة محددة، وإلا اختيار المدينة */
    try { if (/[?&]pt=1\b/.test(location.search)) { if (P.on && window.TrNav) TrNav('prayer'); else openCity(); } } catch (e) {} }
  /* التذكير اليومي بالختمة والحفظ (2026-12-28)، خياره في قسمهما (index.html): st حالته، وset يفعّله أو يغيّر وقته */
  const wr = { st: () => ({ can: WP && !IOS_TAB, on: !!P.wr && WP && Notification.permission === 'granted', m: wrM(), xm: wrX(), note: IOS_TAB ? t('wpIos') : !WP ? '' : Notification.permission === 'denied' ? t('ntBlk') : P.wpErr ? t('wpFail') : '' }),
    set: (on, m, xm) => { P.wr = !!on; if (m != null) P.wrM = m; if (xm) P.wrX = xm; delete P.wpErr; const ask = on && WP && Notification.permission !== 'granted'; save(); wpCfg(); if (ask) webAsk('wr'); } };
  window.TrtelPrayer = { wr, next: () => next(Date.now()), adh: () => adhWin(Date.now()).k, city, open: openCity, tab: () => drawTab(true), on: () => !!P.on, dim: dimOn, dimOff, wake, dates, fmt, hm, t, phase: () => phase(Date.now()), day: () => { const n = next(Date.now()); return n.tomorrow ? day(Date.now() + 864e5) : n.T; },
    name: k => t(NAMES[k]), cname: () => cname(city()), h24: v => { if (v === undefined) return P.h24; P.h24 = v; save(); }, tz: devTz,
    kh: () => { if (!WP || !P.wk) return; wpCfg(); if (!!khNow() !== (P.wpK || '').includes('k')) wpSync(); } };   // يستدعيه المشغّل عند تغيّر السورة: يحدّث نص التذكير، ويشترك أو يلغي إن بدأت الختمة أو انتهت
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start); else start();
})();
