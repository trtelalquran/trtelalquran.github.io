/* لغة صفحة شرح البوت (2026-12-29). العربية في الصفحة نفسها، وغيرها من bot/i18n. الترتيب: ?lang= ثم اختيار الزائر في الموقع ثم لغة جهازه */
(() => {
  const NAMES = {
    ar: 'العربية', en: 'English', am: 'አማርኛ', az: 'Azərbaycanca', bg: 'Български', bn: 'বাংলা', bs: 'Bosanski', de: 'Deutsch', el: 'Ελληνικά', es: 'Español', fa: 'فارسی', fr: 'Français',
    ha: 'Hausa', he: 'עברית', hi: 'हिन्दी', hr: 'Hrvatski', id: 'Bahasa Indonesia', it: 'Italiano', ja: '日本語', kk: 'Қазақша', ko: '한국어', mk: 'Македонски', ml: 'മലയാളം', ms: 'Bahasa Melayu',
    nl: 'Nederlands', ps: 'پښتو', pt: 'Português', ro: 'Română', ru: 'Русский', so: 'Soomaali', sq: 'Shqip', sr: 'Српски', sv: 'Svenska', sw: 'Kiswahili', ta: 'தமிழ்', te: 'తెలుగు', th: 'ไทย',
    tl: 'Filipino', tr: 'Türkçe', uk: 'Українська', ur: 'اردو', uz: 'Oʻzbekcha', vi: 'Tiếng Việt', zh: '中文' };
  const RTL = ['ar', 'fa', 'he', 'ps', 'ur'], root = document.documentElement, sel = document.getElementById('lang');
  const code = l => { l = String(l || '').toLowerCase().split('-')[0]; l = { in: 'id', iw: 'he', fil: 'tl' }[l] || l; return NAMES[l] ? l : ''; };
  const raw = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  function pick() {
    const q = new URLSearchParams(location.search).get('lang'); if (q) return code(q) || 'en';
    if (raw('lang')) return code(raw('lang')) || 'en';
    if (/bot|crawl|spider|slurp|google|bing|yandex|baidu|lighthouse|preview/i.test(navigator.userAgent)) return 'ar';
    return (navigator.languages || [navigator.language]).map(code).find(Boolean) || 'en';
  }
  let now = 'ar', want = 'ar';
  async function show(l) {
    want = l; if (l === now) return;
    let t; try { const r = await fetch('/bot/i18n/' + l + '.json?v=1'); if (!r.ok) throw 0; t = await r.json(); } catch (e) { sel.value = now; return; }
    if (want !== l) return;
    now = l; root.lang = l; root.dir = RTL.includes(l) ? 'rtl' : 'ltr'; document.title = t.title; sel.value = l;
    document.querySelectorAll('[data-k]').forEach(e => { e.textContent = t[e.dataset.k]; });
    const [a, b, c] = t.free.split(/<\/?a>/), f = document.getElementById('free'), link = f.querySelector('a');
    link.textContent = b; f.replaceChildren(a, link, c);
    document.getElementById('home').href = '/' + (l === 'ar' ? '' : l + '/');
  }
  for (const k in NAMES) sel.add(new Option(NAMES[k], k));
  sel.value = 'ar'; sel.hidden = false;
  sel.onchange = () => { const u = new URL(location.href); u.searchParams.set('lang', sel.value); history.replaceState(null, '', u); show(sel.value); };
  show(pick());
})();
