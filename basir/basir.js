/* بصير (نسخة الويب): مصحف مسموع للمكفوفين وضعاف البصر، آية بآية بتلاوة مسجلة. (2026-12-24)
   بلا تتبع ولا تحليلات. الإعدادات وموضع التوقف في هذا المتصفح فقط (localStorage).
   النص والبيانات من ملفات الموقع نفسها (mushaf/meta.json و mushaf/i و mushaf/t و quran-tr) بلا نسخة ثانية،
   ومصادر الصوت وترتيبها من app/audio-sources.json. */
(function () {
  'use strict';

  // ---------- النصوص ----------
  var T = {
    ar: {
      title: 'بصير', doc: 'بصير: المصحف المسموع للمكفوفين',
      desc: 'بصير: مصحف مسموع للمكفوفين وضعاف البصر، آية بآية بتلاوة مسجلة، يعمل مع قارئ الشاشة. مجاني بلا إعلانات ولا حسابات.', skip: 'انتقل إلى المحتوى', back: 'رجوع', home: 'الرئيسية',
      start: 'ابدأ الاستماع من أول المصحف', resume: 'متابعة الاستماع: {0}، الآية {1}',
      surahs: 'السور', juzs: 'الأجزاء', goPage: 'الانتقال إلى صفحة', pageNum: 'رقم الصفحة، من 1 إلى {0}', go: 'انتقال',
      settings: 'الإعدادات', about: 'عن بصير وطريقة الاستعمال',
      juzRow: 'الجزء {0}، يبدأ من {1} الآية {2}', ayahsOf: 'آيات {0}', ayahRow: 'الآية {0}',
      listening: 'الاستماع', info: '{0}، الآية {1} من {2}. الجزء {3}، الصفحة {4}', basmala: '{0}، البسملة',
      now: '{0}، الآية {1}', nowB: '{0}، البسملة', miniOpen: 'التلاوة الحالية: {0}. فتح شاشة الاستماع',
      play: 'تشغيل', pause: 'إيقاف مؤقت', prevAyah: 'الآية السابقة', nextAyah: 'الآية التالية',
      prevSurah: 'السورة السابقة', nextSurah: 'السورة التالية', chooseAyah: 'اختيار آية من القائمة',
      goAyah: 'الانتقال إلى آية برقمها', ayahNum: 'رقم الآية، من 1 إلى {0}', range: 'اكتب رقمًا من {0} إلى {1}',
      tafsir: 'التفسير', translation: 'ترجمة المعاني', listenThis: 'استمع إلى هذه الآية',
      repeat: 'تكرار كل آية', forever: 'بلا حد', speed: 'السرعة', normal: 'عادية', slow: 'بطيئة', fast: 'سريعة {0}×',
      offline: 'أنت غير متصل بالإنترنت', playError: 'تعذّر تشغيل التلاوة. تأكد من الاتصال بالإنترنت ثم أعد المحاولة.', retry: 'إعادة المحاولة',
      blocked: 'اضغط زر التشغيل لبدء التلاوة.',
      loading: 'جارٍ التحميل…', none: 'غير متوفر لهذه الآية.', netError: 'تعذّر التحميل. تأكد من الاتصال بالإنترنت وأعد المحاولة.',
      mukhtasar: 'المختصر في تفسير القرآن الكريم، مركز تفسير للدراسات القرآنية', ayahsRange: '{0}، الآيات من {1} إلى {2}',
      srcV: 'المصدر: {0}، الإصدار {1}، موقع QuranEnc.com', src: 'المصدر: {0}', srcOpen: 'فتح المصدر',
      language: 'اللغة', reciter: 'القارئ', continuous: 'الانتقال إلى السورة التالية عند انتهاء السورة',
      reading: 'القراءة والعرض', reader: 'قراءة نص الآية بقارئ الشاشة (لشاشة برايل)',
      readerHint: 'مغلق افتراضيًا حتى لا يُقرأ القرآن بالصوت الآلي الذي قد يخطئ فيه. فعّله إن كنت تتابع النص على شاشة برايل.',
      theme: 'الألوان', th0: 'أبيض على أسود', th1: 'أصفر على أسود، تباين عالٍ', th2: 'أسود على أبيض',
      size: 'حجم خط الآية: {0}', smaller: 'تصغير الخط', bigger: 'تكبير الخط',
      aboutText: '«بصير» مصحف مسموع صُمّم من أوله للمكفوفين وضعاف البصر. يعمل مع قارئ الشاشة VoiceOver وTalkBack: تنتقل بين السور والآيات بالإيماءات، وتسمع كل آية بتلاوة مسجلة لا بصوت آلي. مجاني بلا إعلانات ولا حسابات ولا جمع بيانات. عمل خيري من ترتيل.',
      how: 'طريقة الاستعمال',
      howText: 'اختر سورة أو جزءًا فتبدأ التلاوة منه. في شاشة الاستماع: التشغيل أو الإيقاف، والآية السابقة، والآية التالية. وأزرار شاشة القفل والسماعة تنقلك آية آية أيضًا. تستطيع تكرار كل آية للحفظ، وإبطاء التلاوة، وقراءة تفسير أي آية أو ترجمتها. وتحفظ الصفحة موضع توقفك في هذا المتصفح.',
      sources: 'المصادر',
      sourcesText: 'التلاوات آية بآية: موقع EveryAyah.com.\nنص القرآن: Tanzil Quran Text (Simple Minimal)، مشروع تنزيل، رخصة CC BY 3.0، tanzil.net، منقول حرفيًا.\nالتفسير: المختصر في تفسير القرآن الكريم، مركز تفسير للدراسات القرآنية، رخصة CC BY 4.0، tafsir.net.\nترجمات المعاني: موقع QuranEnc.com، حرفيًا مع اسم كل ترجمة وإصدارها.',
      privacy: 'الخصوصية', privacyText: 'لا تجمع هذه الصفحة أي شيء. إعداداتك وموضع توقفك تبقى في متصفحك فقط.',
      privacyPage: 'سياسة الخصوصية', contact: 'تواصل معنا', apps: 'تطبيقات ترتيل', appsOpen: 'تطبيقات ترتيل ومواقعها وروابط متاجرها', trtel: 'ترتيل: إذاعة القرآن والمصحف والتلاوات'
    },
    en: {
      title: 'Basir', doc: 'Basir: an audio Quran for blind users',
      desc: 'Basir: an audio Quran for blind and visually impaired people, verse by verse in a recorded recitation, made for screen readers. Free, with no ads and no accounts.', skip: 'Skip to content', back: 'Back', home: 'Home',
      start: 'Start listening from the beginning', resume: 'Continue listening: {0}, verse {1}',
      surahs: 'Surahs', juzs: 'Juz (parts)', goPage: 'Go to page', pageNum: 'Page number, 1 to {0}', go: 'Go',
      settings: 'Settings', about: 'About Basir and how to use it',
      juzRow: 'Juz {0}, starts at {1}, verse {2}', ayahsOf: 'Verses of {0}', ayahRow: 'Verse {0}',
      listening: 'Listening', info: '{0}, verse {1} of {2}. Juz {3}, page {4}', basmala: '{0}, the Basmala',
      now: '{0}, verse {1}', nowB: '{0}, the Basmala', miniOpen: 'Now playing: {0}. Open the listening screen',
      play: 'Play', pause: 'Pause', prevAyah: 'Previous verse', nextAyah: 'Next verse',
      prevSurah: 'Previous surah', nextSurah: 'Next surah', chooseAyah: 'Choose a verse from the list',
      goAyah: 'Go to a verse by number', ayahNum: 'Verse number, 1 to {0}', range: 'Enter a number from {0} to {1}',
      tafsir: 'Tafsir (Arabic)', translation: 'Translation of the meanings', listenThis: 'Listen to this verse',
      repeat: 'Repeat each verse', forever: 'no limit', speed: 'Speed', normal: 'normal', slow: 'slow', fast: 'fast {0}×',
      offline: 'You are offline', playError: 'The recitation could not be played. Check your internet connection, then retry.', retry: 'Retry',
      blocked: 'Press Play to start the recitation.',
      loading: 'Loading…', none: 'Not available for this verse.', netError: 'Could not load. Check your internet connection and try again.',
      mukhtasar: 'Al-Mukhtasar fi Tafsir Al-Quran, Tafsir Center for Quranic Studies', ayahsRange: '{0}, verses {1} to {2}',
      srcV: 'Source: {0}, version {1}, QuranEnc.com', src: 'Source: {0}', srcOpen: 'Open the source',
      language: 'Language', reciter: 'Reciter', continuous: 'Continue to the next surah when the surah ends',
      reading: 'Reading and display', reader: 'Let the screen reader read the verse text (for braille displays)',
      readerHint: 'Off by default, so the Quran is not read aloud by a synthetic voice, which can mispronounce it. Turn it on if you follow the text on a braille display.',
      theme: 'Colours', th0: 'White on black', th1: 'Yellow on black, high contrast', th2: 'Black on white',
      size: 'Verse text size: {0}', smaller: 'Smaller text', bigger: 'Larger text',
      aboutText: 'Basir is an audio Quran designed from the start for blind and visually impaired people. It works with the VoiceOver and TalkBack screen readers: move between surahs and verses with gestures, and listen to each verse in a recorded recitation, never a synthetic voice. Free, with no ads, no accounts and no data collection. A charitable work from Trtel.',
      how: 'How to use it',
      howText: 'Choose a surah or juz, and the recitation starts from it. On the listening screen: play or pause, previous verse, and next verse. Lock-screen and headphone buttons also move one verse at a time. You can repeat each verse for memorization, slow the recitation down, and read the tafsir or translation of any verse. The page remembers where you stopped, in this browser.',
      sources: 'Sources',
      sourcesText: 'Verse-by-verse recitations: EveryAyah.com.\nQuran text: Tanzil Quran Text (Simple Minimal), Tanzil Project, CC BY 3.0, tanzil.net, copied verbatim.\nTafsir: Al-Mukhtasar fi Tafsir Al-Quran, Tafsir Center for Quranic Studies, CC BY 4.0, tafsir.net.\nTranslations of the meanings: QuranEnc.com, verbatim with the name and version of each translation.',
      privacy: 'Privacy', privacyText: 'This page collects nothing. Your settings and your place stay in your browser only.',
      privacyPage: 'Privacy policy', contact: 'Contact us', apps: 'Trtel apps', appsOpen: 'Trtel apps, their websites and store links', trtel: 'Trtel: Quran radio, mushaf and recitations'
    }
  };

  var RECITERS = [
    ['husary', 'محمود خليل الحصري (مرتل)', 'Mahmoud Khalil Al-Husary (Murattal)', 'Husary_128kbps'],
    ['husary_muallim', 'الحصري (المصحف المعلم)', 'Al-Husary (Teaching, with repetition gaps)', 'Husary_Muallim_128kbps'],
    ['minshawi', 'محمد صديق المنشاوي (مرتل)', 'Muhammad Siddiq Al-Minshawi (Murattal)', 'Minshawy_Murattal_128kbps'],
    ['alafasy', 'مشاري راشد العفاسي', 'Mishary Rashid Alafasy', 'Alafasy_128kbps'],
    ['sudais', 'عبدالرحمن السديس', 'Abdurrahman As-Sudais', 'Abdurrahmaan_As-Sudais_192kbps'],
    ['shuraym', 'سعود الشريم', 'Saud Ash-Shuraym', 'Saood_ash-Shuraym_128kbps'],
    ['ayyoub', 'محمد أيوب', 'Muhammad Ayyoub', 'Muhammad_Ayyoub_128kbps']
  ];
  var REPEATS = [1, 2, 3, 5, 10, 0];          // 0 = بلا حد
  var SPEEDS = [0.75, 1, 1.25, 1.5];
  var TR_EN = 'english_rwwad';                 // ترجمة المعاني للواجهة الإنجليزية (اختيار quran-tr/select.json)
  var TR_RAW = 'https://raw.githubusercontent.com/trtelalquran/quran-tr/main/';
  var FALLBACK = ['https://everyayah.com/data/{folder}/{s}{a}.mp3', 'https://cdn.trtel.vip/everyayah/{folder}/{s}{a}.mp3'];

  // ---------- الحفظ في المتصفح فقط ----------
  var P = { s: 1, a: 1, started: false, rec: 'husary', rep: 1, speed: 1, cont: true, txt: false, theme: 0, size: 34, lang: '' };
  try { var saved = JSON.parse(localStorage.getItem('basir') || '{}'); for (var k in P) if (typeof saved[k] === typeof P[k]) P[k] = saved[k]; } catch (e) {}
  function save() { try { localStorage.setItem('basir', JSON.stringify(P)); } catch (e) {} }

  // اللغة: ‎?lang=xx في الرابط أولًا، ثم اختيار المستخدم المحفوظ، ثم لغة المتصفح.
  // الزواحف تبقى على العربية (لغة الرابط الأساسي) فلا تُبدَّل لها اللغة تلقائيًا، كما في الصفحة الرئيسية.
  var BOT = /bot|crawl|spider|slurp|google|bing|yandex|baidu|lighthouse|preview/i.test(navigator.userAgent);
  // اللغات المتاحة بأسمائها: العربية والإنجليزية في هذا الملف، والبقية في i18n/<اللغة>.json (ترجمة ثم مراجع ثانٍ)
  var LANGS = {
    ar: 'العربية', en: 'English', am: 'አማርኛ', az: 'Azərbaycanca', bg: 'Български', bn: 'বাংলা',
    bs: 'Bosanski', de: 'Deutsch', el: 'Ελληνικά', es: 'Español', fa: 'فارسی', fr: 'Français',
    ha: 'Hausa', he: 'עברית', hi: 'हिन्दी', hr: 'Hrvatski', id: 'Bahasa Indonesia', it: 'Italiano',
    ja: '日本語', kk: 'Қазақша', ko: '한국어', mk: 'Македонски', ml: 'മലയാളം', ms: 'Bahasa Melayu',
    nl: 'Nederlands', ps: 'پښتو', pt: 'Português', ro: 'Română', ru: 'Русский', so: 'Soomaali',
    sq: 'Shqip', sr: 'Српски', sv: 'Svenska', sw: 'Kiswahili', ta: 'தமிழ்', te: 'తెలుగు',
    th: 'ไทย', tl: 'Filipino', tr: 'Türkçe', uk: 'Українська', ur: 'اردو', uz: 'Oʻzbekcha',
    vi: 'Tiếng Việt', zh: '简体中文'
  };
  var RTL = { ar: 1, fa: 1, ur: 1, ps: 1, he: 1 };
  function code(l) { l = String(l || '').toLowerCase().split('-')[0]; return { 'in': 'id', iw: 'he', fil: 'tl' }[l] || l; }
  var qLang = (/[?&]lang=([a-zA-Z-]+)/.exec(location.search) || [])[1];
  if (qLang) { qLang = code(qLang); if (!LANGS[qLang]) qLang = 'en'; }
  function browserLang() {
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'ar'];
    for (var i = 0; i < list.length; i++) if (LANGS[code(list[i])]) return code(list[i]);
    return 'en';
  }
  var lang = qLang || (LANGS[P.lang] ? P.lang : '') || (BOT ? 'ar' : browserLang());
  var L = null;                                  // نصوص اللغة المحمّلة من i18n (لغير العربية والإنجليزية)
  function loadLang() {
    if (T[lang]) { L = null; return Promise.resolve(); }
    var want = lang;
    return getJSON('i18n/' + want + '.json').then(function (d) { if (lang === want) L = d; })
      .catch(function () { if (lang === want) { lang = 'en'; L = null; } });   // تعذّر التحميل: الإنجليزية
  }
  // صيغ الجمع بحسب قواعد كل لغة (CLDR)
  var PL = {
    ar: {
      row: { zero: '{0}. سورة {1}، {2} آية', one: '{0}. سورة {1}، آية واحدة', two: '{0}. سورة {1}، آيتان', few: '{0}. سورة {1}، {2} آيات', many: '{0}. سورة {1}، {2} آية', other: '{0}. سورة {1}، {2} آية' },
      times: { zero: '{0} مرة', one: 'مرة واحدة', two: 'مرتان', few: '{0} مرات', many: '{0} مرة', other: '{0} مرة' }
    },
    en: { row: { one: '{0}. {1}, {2} verse', other: '{0}. {1}, {2} verses' }, times: { one: 'once', other: '{0} times' } }
  };
  function plural(name, n, args) {
    var forms = (L ? L.p : PL[lang])[name], cat = 'other';
    try { cat = new Intl.PluralRules(lang).select(n); } catch (e) {}
    return (forms[cat] || forms.other).replace(/\{(\d)\}/g, function (_, i) { return args[+i]; });
  }
  function setMeta(sel, v) { var e = document.querySelector(sel); if (e) e.setAttribute('content', v); }
  function t(key) {
    var s = (L ? L.t[key] : T[lang][key]) || T.en[key], a = arguments;
    return s.replace(/\{(\d)\}/g, function (_, i) { return a[+i + 1]; });
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function $(id) { return document.getElementById(id); }
  function pad(n) { return ('00' + n).slice(-3); }

  // ---------- بيانات المصحف ----------
  var M = null;                                  // mushaf/meta.json
  var textCache = {}, jsonCache = {};
  function getJSON(url) {
    if (jsonCache[url]) return jsonCache[url];
    var p = fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    jsonCache[url] = p;
    p.catch(function () { delete jsonCache[url]; });
    return p;
  }
  function surahName(s) { return lang === 'ar' ? 'سورة ' + M.surahs[s - 1][0] : (L && L.s[s - 1]) || M.surahs[s - 1][1]; }
  function recName(r) { return lang === 'ar' ? r[1] : (L && L.r[RECITERS.indexOf(r)]) || r[2]; }
  function count(s) { return M.surahs[s - 1][2]; }
  function hasBasmala(s) { return s !== 1 && s !== 9; }
  function posOf(list, s, a) {                   // آخر عنصر يبدأ عند (s,a) أو قبله
    var n = 1;
    for (var i = 0; i < list.length; i++) { var e = list[i]; if (e[0] < s || (e[0] === s && e[1] <= a)) n = i + 1; else break; }
    return n;
  }
  function ayahText(s, a) {
    return getJSON('../mushaf/i/' + s + '.json').then(function (d) { return d.v[a - 1] || ''; });
  }
  function timesWord(n) { return n === 0 ? t('forever') : plural('times', n, [n]); }
  function speedWord(v) { return v === 1 ? t('normal') : v === 0.75 ? t('slow') : t('fast', v); }
  function reciter() { for (var i = 0; i < RECITERS.length; i++) if (RECITERS[i][0] === P.rec) return RECITERS[i]; return RECITERS[0]; }

  // ---------- مصادر الصوت من ملف الموقع ----------
  var sources = null;                            // مجموعة everyayah إن صحّت
  function templates(folder) {
    try {
      var arr = (sources.only && sources.only[folder]) || sources.urls;
      if (arr && arr.length) return arr;
    } catch (e) {}
    return FALLBACK;
  }
  function validSet(o) {
    try {
      if (o.v !== 1) return null;
      var s = o.sets.everyayah, ok = function (u) { return typeof u === 'string' && /^https:\/\//.test(u) && u.indexOf('{s}') > 0 && u.indexOf('{a}') > 0; };
      if (!Array.isArray(s.urls) || !s.urls.length || !s.urls.every(ok)) return null;
      for (var f in (s.only || {})) if (!Array.isArray(s.only[f]) || !s.only[f].length || !s.only[f].every(ok)) return null;
      return s;
    } catch (e) { return null; }
  }
  function loadSources() {
    return fetch('../app/audio-sources.json', { cache: 'no-cache' }).then(function (r) { return r.json(); })
      .then(function (o) { var s = validSet(o); if (s) sources = s; }).catch(function () {});
  }

  // ---------- المشغل: آية بآية بعنصر صوت واحد ----------
  var au = $('au');
  var cur = { s: P.s, a: P.a };                  // a = 0 للبسملة قبل السورة
  var want = false, loaded = false, failed = false, userMoved = false;
  var repLeft = 1, level = 0, goodLevel = 0, goodUntil = 0, slowMoved = false;
  var slowTimer = 0, retryTimer = 0, tries = 0;

  function url() {
    var tp = templates(reciter()[3]);
    level = Math.min(level, tp.length - 1);
    var s = cur.a === 0 ? 1 : cur.s, a = cur.a === 0 ? 1 : cur.a;   // البسملة: 001001
    return tp[level].replace('{folder}', reciter()[3]).replace('{s}', pad(s)).replace('{a}', pad(a));
  }
  function setSrc() {
    clearTimeout(slowTimer);
    au.src = url();
    au.defaultPlaybackRate = P.speed; au.playbackRate = P.speed;
    loaded = true;
  }
  function load(s, a, play) {
    cur = { s: s, a: a };
    if (a > 0) { P.s = s; P.a = a; } else { P.s = s; P.a = 1; }
    if (play) P.started = true;
    save();
    repLeft = P.rep; slowMoved = false; failed = false; tries = 0; clearTimeout(retryTimer);
    level = Date.now() < goodUntil ? goodLevel : 0;
    setSrc(); meta();
    if (play) doPlay(); else want = false;
    sync(true);
  }
  /** يبدأ من آية؛ أول السورة تسبقه البسملة (عدا الفاتحة والتوبة). */
  function start(s, a, play) { load(s, a === 1 && hasBasmala(s) ? 0 : a, play); }
  function doPlay() {
    want = true;
    var p = au.play();
    if (p && p.catch) p.catch(function (e) {
      if (e && e.name === 'NotAllowedError') { want = false; say(t('blocked')); sync(false); }
    });
  }
  function toggle() {
    if (!loaded) { start(P.s, P.a, true); return; }
    if (failed) { retry(false); return; }
    if (want) { want = false; clearTimeout(slowTimer); au.pause(); }
    else if (au.ended) load(cur.s, cur.a, true);
    else doPlay();
    sync(false);
  }
  function step(d, user) {
    var s = cur.s, a = cur.a;
    if (user) userMoved = true;
    if (d > 0) {
      if (a < count(s)) load(s, a + 1, want);
      else if (s < 114) start(s + 1, 1, want);
    } else {
      if (a > 1) load(s, a - 1, want);
      else if (s > 1) load(s - 1, count(s - 1), want);
      else load(1, 1, want);
    }
  }
  au.addEventListener('ended', function () {
    if (cur.a > 0 && (P.rep === 0 || --repLeft > 0)) { au.currentTime = 0; doPlay(); return; }   // التكرار للحفظ (لا يكرر البسملة)
    var s = cur.s, a = cur.a;
    if (a < count(s)) load(s, a + 1, true);
    else if (P.cont && s < 114) start(s + 1, 1, true);
    else { want = false; sync(false); }
  });
  au.addEventListener('playing', function () {
    clearTimeout(slowTimer); failed = false; tries = 0;
    goodLevel = level; goodUntil = Date.now() + 10 * 60000;
    au.playbackRate = P.speed;
    sync(false);
  });
  au.addEventListener('pause', function () { clearTimeout(slowTimer); sync(false); });
  // بطء: 8 ثوانٍ انتظار بلا صوت = جرّب المصدر التالي مرة واحدة لكل آية
  au.addEventListener('waiting', function () {
    clearTimeout(slowTimer);
    if (!want || slowMoved) return;
    slowTimer = setTimeout(function () {
      if (level + 1 < templates(reciter()[3]).length) { slowMoved = true; level++; setSrc(); if (want) doPlay(); }
    }, 8000);
  });
  au.addEventListener('error', function () {
    clearTimeout(slowTimer);
    if (!loaded) return;
    if (level + 1 < templates(reciter()[3]).length) { level++; setSrc(); if (want) doPlay(); return; }
    // فشلت المصادر كلها: رسالة واحدة ثم محاولات تتباعد والصفحة أمام المستخدم فقط
    var first = !failed;
    failed = true; sync(false);
    if (first) say(t('offline') + '. ' + t('playError'));
    if (want) schedule();
  });
  function schedule() {
    clearTimeout(retryTimer);
    retryTimer = setTimeout(function () {
      if (document.visibilityState !== 'visible') return;
      retry(true);
    }, tries === 0 ? 3000 : tries === 1 ? 6000 : tries === 2 ? 12000 : 30000);
  }
  function retry(auto) {
    if (auto && !want) return;                   // لا يبدأ صوتًا لم يطلبه المستخدم
    tries++; level = 0; setSrc(); doPlay();
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && failed && want) schedule();
  });

  // أزرار شاشة القفل والسماعة: التالي والسابق آية كاملة
  function nowText() { return cur.a === 0 ? t('nowB', surahName(cur.s)) : t('now', surahName(cur.s), cur.a); }
  function meta() {
    if (!('mediaSession' in navigator) || !M) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: nowText(), artist: recName(reciter()), album: t('title') });
    } catch (e) {}
  }
  if ('mediaSession' in navigator) {
    var set = function (n, f) { try { navigator.mediaSession.setActionHandler(n, f); } catch (e) {} };
    set('play', function () { if (!loaded) start(P.s, P.a, true); else if (failed) retry(false); else doPlay(); });
    set('pause', function () { want = false; au.pause(); sync(false); });
    set('nexttrack', function () { step(1, false); });
    set('previoustrack', function () { step(-1, false); });
  }

  // ---------- الإعلان لقارئ الشاشة ----------
  var sayEl = $('say');
  function say(msg) { sayEl.textContent = ''; setTimeout(function () { sayEl.textContent = msg; }, 60); }

  // ---------- الواجهة ----------
  var view = $('v'), route = '';
  function playing() { return want && !failed; }
  function link(href, text, cls, attrs) { return '<a class="b ' + (cls || '') + '" href="' + href + '"' + (attrs || '') + '>' + esc(text) + '</a>'; }
  function playLink(s, a, text, cls) { return link('#play', text, cls, ' data-s="' + s + '" data-a="' + a + '"'); }
  function head(title, backHref) {
    return '<div class="top">' + (backHref != null ? link(backHref || '#', t('back'), 'small') : '') + '<h1 tabindex="-1" id="h">' + esc(title) + '</h1></div>';
  }

  function surahList() {
    var h = '<ul class="list">';
    for (var s = 1; s <= 114; s++) h += '<li>' + playLink(s, 1, plural('row', count(s), [s, lang === 'ar' ? M.surahs[s - 1][0] : surahName(s), count(s)])) + '</li>';
    return h + '</ul>';
  }

  // العرض (basir.css): الأقسام تتجاور في الشاشات العريضة وترتيبها في الصفحة، وهو ترتيب قارئ الشاشة، واحد في كل المقاسات (2026-12-26)
  function render() {
    route = location.hash.replace(/^#/, '');
    var r = route.split('/'), h = '', title = t('title');
    document.documentElement.lang = lang; document.documentElement.dir = RTL[lang] ? 'rtl' : 'ltr';
    document.documentElement.setAttribute('data-theme', P.theme);
    document.documentElement.style.setProperty('--fs', P.size + 'px');
    $('skip').textContent = t('skip');
    if (r[0] === 'surahs') {
      title = t('surahs'); h = head(title, '#') + surahList();
    } else if (r[0] === 'juz') {
      title = t('juzs'); h = head(title, '#') + '<ul class="list wideRows">';
      M.juz.forEach(function (j, i) { h += '<li>' + playLink(j[0], j[1], t('juzRow', i + 1, surahName(j[0]), j[1])) + '</li>'; });
      h += '</ul>';
    } else if (r[0] === 'ayahs' && +r[1] >= 1 && +r[1] <= 114) {
      var S = +r[1]; title = t('ayahsOf', surahName(S)); h = head(title, '#play') + '<ul class="list ayahRows">';
      for (var a = 1; a <= count(S); a++) h += '<li>' + playLink(S, a, t('ayahRow', a)) + '</li>';
      h += '</ul>';
    } else if (r[0] === 'play') {
      title = surahName(cur.s); h = playerView();
    } else if (r[0] === 'text' && (r[1] === 't' || r[1] === 'r') && +r[2] >= 1 && +r[2] <= 114 && +r[3] >= 1 && +r[3] <= count(+r[2])) {
      title = r[1] === 't' ? t('tafsir') : t('translation'); h = textView(r[1], +r[2], +r[3]);
    } else if (r[0] === 'settings') {
      title = t('settings'); h = settingsView();
    } else if (r[0] === 'about') {
      title = t('about'); h = aboutView();
    } else {
      route = '';
      // قائمة السور بجانب الأزرار في الشاشات العريضة فقط (مخفية تمامًا في غيرها)، ومعها يختفي زر السور
      h = '<h1 tabindex="-1" id="h">' + esc(t('title')) + '</h1><div class="homeGrid"><div class="menu">' +
        playLink(P.s, P.a, P.started ? t('resume', surahName(P.s), P.a) : t('start'), 'fill') +
        link('#surahs', t('surahs'), 'toSurahs') + link('#juz', t('juzs')) +
        '<form id="fPage"><label for="iPage">' + esc(t('goPage')) + '. ' + esc(t('pageNum', M.pages.length)) + '</label>' +
        '<div class="row"><input id="iPage" type="number" inputmode="numeric" min="1" max="' + M.pages.length + '" required>' +
        '<button type="submit">' + esc(t('go')) + '</button></div></form>' +
        link('#settings', t('settings')) + link('#about', t('about')) +
        '</div><div class="homeList"><h2>' + esc(t('surahs')) + '</h2>' + surahList() + '</div></div>';
    }
    document.title = title === t('title') ? t('doc') : title + ' · ' + t('title');
    setMeta('meta[name="description"]', t('desc')); setMeta('meta[property="og:description"]', t('desc'));
    setMeta('meta[property="og:title"]', t('doc')); setMeta('meta[property="og:locale"]', lang);
    view.innerHTML = h;
    wire();
    sync(true);
    window.scrollTo(0, 0);
    var hd = $('h'); if (hd && rendered) hd.focus();   // قارئ الشاشة يعلن عنوان الشاشة الجديدة
    rendered = true;
  }
  var rendered = false;

  function options(list, val, label) {
    return list.map(function (v) { return '<option value="' + v + '"' + (v === val ? ' selected' : '') + '>' + esc(label(v)) + '</option>'; }).join('');
  }
  function playerView() {
    var s = cur.s;
    return head(surahName(s), '#') + '<div class="playGrid"><div class="pA">' +
      '<p id="pInfo"></p>' +
      '<div id="pOff" hidden><p id="pOffMsg"></p><button type="button" id="pRetry">' + esc(t('retry')) + '</button></div>' +
      '<button type="button" id="pPlay" class="fill big"></button>' +
      '<div class="row"><button type="button" id="pPrev">' + esc(t('prevAyah')) + '</button><button type="button" id="pNext">' + esc(t('nextAyah')) + '</button></div>' +
      '</div><div class="pB"><p id="pText" class="ayah" lang="ar" dir="rtl"></p><div class="btns">' +
      '<a class="b" id="pTafsir" href="#">' + esc(t('tafsir')) + '</a>' +
      (lang === 'ar' ? '' : '<a class="b" id="pTr" href="#">' + esc(t('translation')) + '</a>') +
      '<a class="b" id="pChoose" href="#">' + esc(t('chooseAyah')) + '</a></div>' +
      '<form id="fAyah"><label for="iAyah" id="lAyah"></label><div class="row">' +
      '<input id="iAyah" type="number" inputmode="numeric" min="1" required><button type="submit">' + esc(t('go')) + '</button></div></form></div><div class="pC">' +
      '<label for="sRep">' + esc(t('repeat')) + '</label><select id="sRep">' + options(REPEATS, P.rep, timesWord) + '</select>' +
      '<label for="sSpeed">' + esc(t('speed')) + '</label><select id="sSpeed">' + options(SPEEDS, P.speed, speedWord) + '</select>' +
      '<div class="row"><button type="button" id="pPrevS">' + esc(t('prevSurah')) + '</button><button type="button" id="pNextS">' + esc(t('nextSurah')) + '</button></div></div></div>';
  }
  function settingsView() {
    return head(t('settings'), '#') + '<div class="cols"><section>' +
      '<h2>' + esc(t('listening')) + '</h2>' +
      '<label for="sRec">' + esc(t('reciter')) + '</label><select id="sRec">' +
      RECITERS.map(function (r) { return '<option value="' + r[0] + '"' + (r[0] === P.rec ? ' selected' : '') + '>' + esc(recName(r)) + '</option>'; }).join('') + '</select>' +
      '<label for="sRep">' + esc(t('repeat')) + '</label><select id="sRep">' + options(REPEATS, P.rep, timesWord) + '</select>' +
      '<label for="sSpeed">' + esc(t('speed')) + '</label><select id="sSpeed">' + options(SPEEDS, P.speed, speedWord) + '</select>' +
      '<label class="chk"><input type="checkbox" id="cCont"' + (P.cont ? ' checked' : '') + '><span>' + esc(t('continuous')) + '</span></label>' +
      '</section><section><h2>' + esc(t('reading')) + '</h2>' +
      '<label for="sLang">' + esc(t('language')) + '</label><select id="sLang">' +
      Object.keys(LANGS).map(function (k) { return '<option value="' + k + '"' + (k === lang ? ' selected' : '') + ' lang="' + k + '">' + esc(LANGS[k]) + '</option>'; }).join('') + '</select>' +
      '<label class="chk"><input type="checkbox" id="cTxt" aria-describedby="hTxt"' + (P.txt ? ' checked' : '') + '><span>' + esc(t('reader')) + '</span></label>' +
      '<p id="hTxt" class="small">' + esc(t('readerHint')) + '</p>' +
      '<label for="sTheme">' + esc(t('theme')) + '</label><select id="sTheme">' + options([0, 1, 2], P.theme, function (v) { return t('th' + v); }) + '</select>' +
      '<p id="pSize">' + esc(t('size', P.size)) + '</p>' +
      '<div class="row"><button type="button" id="bSmaller">' + esc(t('smaller')) + '</button><button type="button" id="bBigger">' + esc(t('bigger')) + '</button></div></section></div>';
  }
  function aboutView() {
    return head(t('about'), '#') + '<div class="cols"><section>' +
      '<h2>' + esc(t('title')) + '</h2><p>' + esc(t('aboutText')) + '</p>' +
      '<h2>' + esc(t('how')) + '</h2><p>' + esc(t('howText')) + '</p>' +
      '<h2>' + esc(t('sources')) + '</h2><p class="small pre">' + esc(t('sourcesText')) + '</p>' +
      '</section><section><h2>' + esc(t('privacy')) + '</h2><p>' + esc(t('privacyText')) + '</p>' +
      link('https://trtel.vip/privacy.html?t=basir-' + P.theme + '#basir' + (lang === 'ar' ? '' : '-' + lang), t('privacyPage')) +
      link('mailto:info@trtel.vip?subject=' + encodeURIComponent(t('title')), t('contact')) +
      '<h2>' + esc(t('apps')) + '</h2>' +
      link('https://trtel.vip/apps.html?t=basir-' + P.theme + '&l=' + lang, t('appsOpen')) +
      link('https://trtel.vip/', t('trtel')) + '</section></div>';
  }
  function textView(kind, s, a) {
    setTimeout(function () { loadText(kind, s, a); }, 0);
    return head(t('now', surahName(s), a), '#play') + '<div class="textGrid"><div>' +
      '<p id="tBody" aria-live="polite">' + esc(t('loading')) + '</p><p id="tNotes" class="small pre" hidden></p>' +
      '<p id="tSrc" class="small"></p></div><div><a class="b small" id="tLink" href="#" hidden rel="noopener">' + esc(t('srcOpen')) + '</a>' +
      playLink(s, a, t('listenThis')) + '</div></div>';
  }
  function loadText(kind, s, a) {
    var mine = route, body = $('tBody');
    var done = function (text, notes, src, dir, lng, href, range) {
      if (route !== mine || !$('tBody')) return;
      body.textContent = text || t('none'); body.lang = lng; body.dir = dir;
      var n = $('tNotes'); if (notes) { n.textContent = notes; n.lang = lng; n.dir = dir; n.hidden = false; }
      $('tSrc').textContent = src;
      var l = $('tLink'); l.href = href; l.hidden = false;
      if (range) $('h').textContent = t('ayahsRange', surahName(s), range[0], range[1]);
    };
    var fail = function () { if (route === mine && $('tBody')) body.textContent = t('netError'); };
    // ترجمة المعاني والمختصر المترجم المعتمدان للغة الواجهة (quran-tr/select.json): [المفتاح، الاسم، الإصدار، الاتجاه، اللغة]
    var pick = kind === 't' ? (L && L.tf) : (L && L.tr) || [TR_EN];
    if (kind === 't' && !pick) {
      // المختصر: نص، أو [من، إلى، نص] لمجموعة آيات. علامتا _ لتمييز الكلمات في صفحة المصحف تُحذفان هنا.
      getJSON('../mushaf/t/' + s + '.json').then(function (arr) {
        var v = arr[a - 1], range = null, text = '';
        if (Array.isArray(v)) { if (v.length >= 3) { range = [v[0], v[1]]; text = v[2]; } else text = v[0]; } else text = v || '';
        done(String(text).replace(/_/g, ''), '', t('src', t('mukhtasar')), 'rtl', 'ar', 'https://tafsir.net', range);
      }).catch(fail);
    } else {
      // من الموقع، وإن تعذّر فمن مستودع الترجمات نفسه
      var tr = function (f) { return getJSON('../quran-tr/' + f).catch(function () { return getJSON(TR_RAW + f); }); };
      var key = pick[0];
      Promise.all([tr(key + '/' + s + '.json'), tr('index.json').catch(function () { return {}; })]).then(function (res) {
        var v = res[0][a - 1], x = res[1] || {}, m = x[key] || {}, f = m.fill;
        // سورة لم تكتمل في ترجمة اللغة مأخوذة من ترجمة أخرى (fill): يُذكر مترجمها هي. والإصدار من الفهرس، والمحفوظ هنا عند تعذّره
        if (f && f.surahs.indexOf(+s) >= 0 && x[f.from]) { key = f.from; m = x[key]; } else if (f) m = { title: f.title, version: m.version, direction: m.direction, language_iso_code: m.language_iso_code };
        var text = Array.isArray(v) ? v[0] : (v || ''), notes = Array.isArray(v) ? (v[1] || '') : '';
        var name = m.title || pick[1] || key, ver = m.version || (m.title ? '' : pick[2]);
        done(text, notes, ver ? t('srcV', name, ver) : t('src', name), (pick[3] || m.direction) === 'rtl' ? 'rtl' : 'ltr',
          pick[4] || m.language_iso_code || 'en', 'https://quranenc.com/en/browse/' + key + '/' + s);
      }).catch(fail);
    }
  }

  // ربط الأحداث بعد كل رسم
  function on(id, ev, f) { var e = $(id); if (e) e.addEventListener(ev, f); }
  function wire() {
    on('pPlay', 'click', toggle);
    on('pRetry', 'click', function () { retry(false); });
    on('pPrev', 'click', function () { step(-1, true); });
    on('pNext', 'click', function () { step(1, true); });
    on('pPrevS', 'click', function () { if (cur.s > 1) { userMoved = true; start(cur.s - 1, 1, want); } });
    on('pNextS', 'click', function () { if (cur.s < 114) { userMoved = true; start(cur.s + 1, 1, want); } });
    on('fAyah', 'submit', function (e) {
      e.preventDefault();
      var n = parseInt($('iAyah').value, 10);
      if (n >= 1 && n <= count(cur.s)) { userMoved = true; $('iAyah').value = ''; start(cur.s, n, true); }
      else say(t('range', 1, count(cur.s)));
    });
    on('fPage', 'submit', function (e) {
      e.preventDefault();
      var n = parseInt($('iPage').value, 10);
      if (n >= 1 && n <= M.pages.length) { var p = M.pages[n - 1]; start(p[0], p[1], true); location.hash = 'play'; }
      else say(t('range', 1, M.pages.length));
    });
    on('sRep', 'change', function (e) { P.rep = +e.target.value; repLeft = P.rep; save(); });
    on('sSpeed', 'change', function (e) { P.speed = +e.target.value; au.defaultPlaybackRate = P.speed; au.playbackRate = P.speed; save(); });
    on('sRec', 'change', function (e) {
      P.rec = e.target.value; save();
      if (loaded) { var w = want; goodUntil = 0; load(cur.s, cur.a, w); }
    });
    on('cCont', 'change', function (e) { P.cont = e.target.checked; save(); });
    on('cTxt', 'change', function (e) { P.txt = e.target.checked; save(); });
    on('sTheme', 'change', function (e) { P.theme = +e.target.value; save(); document.documentElement.setAttribute('data-theme', P.theme); });
    on('sLang', 'change', function (e) { P.lang = lang = e.target.value; save(); loadLang().then(function () {
      // اختيار المستخدم يتقدم على ‎?lang= في الرابط: يُزال من العنوان حتى لا يعود عند إعادة التحميل
      if (qLang) { qLang = ''; try { history.replaceState(null, '', location.pathname + location.hash); } catch (err) {} }
      meta(); render(); var s = $('sLang'); if (s) s.focus(); }); });
    var size = function (d) {
      P.size = Math.max(22, Math.min(64, P.size + d)); save();
      document.documentElement.style.setProperty('--fs', P.size + 'px');
      $('pSize').textContent = t('size', P.size); say(t('size', P.size));
    };
    on('bSmaller', 'click', function () { size(-4); });
    on('bBigger', 'click', function () { size(4); });
  }

  // روابط التشغيل: يبدأ الصوت داخل حدث الضغط نفسه (شرط سفاري)، ثم تُفتح شاشة الاستماع
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-s]');
    if (!a) return;
    var s = +a.getAttribute('data-s'), n = +a.getAttribute('data-a');
    var same = loaded && cur.s === s && (cur.a === n || (cur.a === 0 && n === 1));
    if (!same || failed || au.ended) start(s, n, true); else if (!playing()) doPlay();
  });
  $('miniPlay').addEventListener('click', toggle);

  /** يحدّث ما يتغير مع التلاوة بلا نقل للتركيز، حتى لا يقاطع قارئ الشاشة التلاوة. */
  function sync(full) {
    if (!M) return;
    var pl = playing(), label = t(pl ? 'pause' : 'play');
    var mini = $('mini'), onPlay = route.split('/')[0] === 'play';
    mini.hidden = onPlay || !loaded || !(P.started);
    if (!mini.hidden) {
      $('miniInfo').textContent = nowText();
      $('miniInfo').setAttribute('aria-label', t('miniOpen', nowText()));
      $('miniPlay').textContent = label;
    }
    if (!onPlay || !$('pPlay')) return;
    $('pPlay').textContent = label;
    var off = $('pOff');
    if (failed && off.hidden) { $('pOffMsg').textContent = t('offline') + '. ' + t('playError'); off.hidden = false; }
    else if (!failed) off.hidden = true;
    if (!full && $('pInfo').getAttribute('data-k') === cur.s + ':' + cur.a) return;
    $('pInfo').setAttribute('data-k', cur.s + ':' + cur.a);
    var s = cur.s, a = Math.max(cur.a, 1);
    var info = cur.a === 0 ? t('basmala', surahName(s)) : t('info', surahName(s), a, count(s), posOf(M.juz, s, a), posOf(M.pages, s, a));
    $('pInfo').textContent = info;
    $('h').textContent = surahName(s);
    document.title = surahName(s) + ' · ' + t('title');
    $('pTafsir').href = '#text/t/' + s + '/' + a;
    if ($('pTr')) $('pTr').href = '#text/r/' + s + '/' + a;
    $('pChoose').href = '#ayahs/' + s;
    $('lAyah').textContent = t('goAyah') + '. ' + t('ayahNum', count(s));
    $('iAyah').max = count(s);
    var tx = $('pText'), key = cur.s + ':' + cur.a;
    // نص القرآن لا يقرؤه الصوت الآلي إلا إن اختار المستخدم ذلك (لشاشة برايل)
    if (P.txt) tx.removeAttribute('aria-hidden'); else tx.setAttribute('aria-hidden', 'true');
    (cur.a === 0 ? ayahText(1, 1) : ayahText(s, a)).then(function (text) {
      if (cur.s + ':' + cur.a === key && $('pText')) $('pText').textContent = text;
    }).catch(function () {});
    if (userMoved) { userMoved = false; say(info); }
  }

  window.addEventListener('hashchange', render);

  // ---------- البداية ----------
  // عامل الخدمة: ليفتح الموقع بلا إنترنت بعد زيارة واحدة (التلاوات تبقى من الإنترنت)
  // ما جُلب قبل أن يتسلّم العامل الصفحة (ملف اللغة وبيانات المصحف في الزيارة الأولى) لا يمر منه، فتُرسل له عناوينه ليحفظها
  function warm() {
    try {
      var sw = navigator.serviceWorker.controller, urls = Object.keys(jsonCache).map(function (u) { return new URL(u, location.href).href; });
      if (!sw) return;
      if (!T[lang]) urls.push(new URL('i18n/' + lang + '.json', location.href).href);
      sw.postMessage({ keep: urls });
    } catch (e) {}
  }
  if ('serviceWorker' in navigator) {
    try {
      navigator.serviceWorker.register('sw.js').catch(function () {});
      navigator.serviceWorker.ready.then(function (reg) {
        if (navigator.serviceWorker.controller) warm();
        else if (reg.active) { try { reg.active.postMessage({ keep: Object.keys(jsonCache).concat(T[lang] ? [] : ['i18n/' + lang + '.json']).map(function (u) { return new URL(u, location.href).href; }) }); } catch (e) {} }
      }).catch(function () {});
      navigator.serviceWorker.addEventListener('controllerchange', warm);
    } catch (e) {}
  }
  Promise.all([getJSON('../mushaf/meta.json'), loadSources(), loadLang()]).then(function (res) {
    M = res[0];
    if (!(P.s >= 1 && P.s <= 114 && P.a >= 1 && P.a <= count(P.s))) { P.s = 1; P.a = 1; }
    cur = { s: P.s, a: P.a };
    render();
  }).catch(function () {
    view.innerHTML = '<h1>' + esc(t('title')) + '</h1><p role="alert">' + esc(t('netError')) + '</p><a class="b" href="">' + esc(t('retry')) + '</a>';
  });
})();
