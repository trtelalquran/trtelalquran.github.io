/* أساس مشترك للمواقع الجديدة (2027-01-02): اللغة والمظهر والترويسة والجلب. بلا مكتبات ولا تتبع.
   Kit.start(id, draw, opt) يجلب /<id>/i18n/<لغة>.json ثم ينادي draw، وينادِيه مرة أخرى عند تغيير اللغة. opt.ar: الموقع بالعربية وحدها. opt.at: مجلد الصفحة والشعار إن خالف مجلد الملفات (ليالي القيام: /qiyam/ وملفاته في /tarawih/). */
(function () {
  'use strict';
  const NAMES = {
    ar: 'العربية', en: 'English', am: 'አማርኛ', az: 'Azərbaycanca', bg: 'Български', bn: 'বাংলা', bs: 'Bosanski', de: 'Deutsch', el: 'Ελληνικά', es: 'Español', fa: 'فارسی', fr: 'Français',
    ha: 'Hausa', he: 'עברית', hi: 'हिन्दी', hr: 'Hrvatski', id: 'Bahasa Indonesia', it: 'Italiano', ja: '日本語', kk: 'Қазақша', ko: '한국어', mk: 'Македонски', ml: 'മലയാളം', ms: 'Bahasa Melayu',
    nl: 'Nederlands', ps: 'پښتو', pt: 'Português', ro: 'Română', ru: 'Русский', so: 'Soomaali', sq: 'Shqip', sr: 'Српски', sv: 'Svenska', sw: 'Kiswahili', ta: 'தமிழ்', te: 'తెలుగు', th: 'ไทย',
    tl: 'Filipino', tr: 'Türkçe', uk: 'Українська', ur: 'اردو', uz: 'Oʻzbekcha', vi: 'Tiếng Việt', zh: '中文' };
  const LANGS = Object.keys(NAMES), RTL = ['ar', 'fa', 'he', 'ps', 'ur'], THEMES = { paper: '#f5efe2', blue: '#e4edf6', dark: '#0f1a26', black: '#000000' };
  const IC = {
    back: 'M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z', play: 'M8 5v14l11-7z', pause: 'M6 19h4V5H6zm8-14v14h4V5z', prev: 'M6 6h2v12H6zm3.5 6 8.5 6V6z', next: 'M16 6h2v12h-2zM6 18l8.5-6L6 6z',
    x: 'M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z', down: 'M19 9h-4V3H9v6H5l7 7zM5 18v2h14v-2z', check: 'M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z',
    share: 'M18 16a3 3 0 0 0-2 .8l-7.100-4.100a3 3 0 0 0 0-1.400L15.900 7.200A3 3 0 1 0 15 5l.1.7L8 9.800a3 3 0 1 0 0 4.400l7.100 4.200-.1.600a3 3 0 1 0 3-3z', chev: 'M10 6 8.6 7.4 13.2 12l-4.6 4.600L10 18l6-6z',
    half: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18V4a8 8 0 0 1 0 16z', film: 'M17 10.500V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.500l4 4v-11z' };
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const json = u => fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const K = window.Kit = {
    LANGS, NAMES, $, $$, esc, json, L: null, lang: 'ar', num: null, q: new URLSearchParams(location.search),
    icon: (n, c = '') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`,
    get(k, d) { try { const v = localStorage.getItem(K.id + '.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(K.id + '.' + k, JSON.stringify(v)); } catch (e) {} },
    T: (k, o = {}) => K.L.t[k].replace(/\{(\w)\}/g, (m, x) => o[x] === undefined ? m : typeof o[x] === 'number' ? K.num.format(o[x]) : o[x]),
    n: v => K.num.format(v),
    head(title, back) {
      return `<header>${back ? `<a class="ib" href="${back}" aria-label="${esc(K.T('back'))}">${K.icon('back', 'flip')}</a>` : `<img src="/${K.opt.at || K.id}/icon-192.png" width="36" height="36" alt="">`}<h1>${title}</h1>`
        + (K.opt.ar ? '' : `<select id="k-lang" aria-label="${esc(K.T('lang'))}">${LANGS.map(l => `<option value="${l}"${l === K.lang ? ' selected' : ''}>${NAMES[l]}</option>`).join('')}</select>`)
        + `<button class="ib" id="k-theme" aria-label="${esc(K.T('theme'))}">${K.icon('half')}</button></header>`;
    },
    foot: (x = '') => `<footer>${x}<p><a href="/${K.lang === 'ar' ? '' : K.lang + '/'}">${esc(K.T('home'))}</a></p></footer>`,
    async start(id, draw, opt = {}) {
      K.id = id; K.opt = opt;
      const load = async l => { K.L = await json(`/${id}/i18n/${l}.json`); K.lang = l; K.num = new Intl.NumberFormat([l === 'ar' ? 'ar-u-nu-latn' : l === 'tl' ? 'fil' : l, 'en'], { useGrouping: false }); const h = document.documentElement; h.lang = l; h.dir = RTL.includes(l) ? 'rtl' : 'ltr'; if (!BOT) document.title = K.L.t.app; };
      document.addEventListener('change', async e => { if (e.target.id !== 'k-lang') return; const l = e.target.value; try { await load(l); } catch (x) { e.target.value = K.lang; return; } K.set('lang', l); if (K.q.has('lang')) { K.q.delete('lang'); history.replaceState(null, '', location.pathname + (K.q + '' ? '?' + K.q : '') + location.hash); } draw(true); });
      document.addEventListener('click', e => { if (!e.target.closest('#k-theme')) return; const t = Object.keys(THEMES), h = document.documentElement, n = t[(t.indexOf(h.dataset.theme) + 1) % 4]; h.dataset.theme = n; paint(); K.set('theme', n); });
      paint();
      try { await load(opt.ar ? 'ar' : pick()); await draw(); } catch (e) {
        console.error(e); const ar = pick() === 'ar';
        $('#app').innerHTML = `<main><section class="card c"><p>${ar ? 'تعذّر الاتصال. تحقق من الإنترنت ثم أعد المحاولة.' : 'Could not connect. Check your internet connection and try again.'}</p><button class="btn main" onclick="location.reload()">${ar ? 'إعادة المحاولة' : 'Try again'}</button></section></main>`;
      }
      if ('serviceWorker' in navigator && location.hostname !== 'localhost') navigator.serviceWorker.register(`/${opt.at || id}/sw.js`, { scope: `/${opt.at || id}/` }).catch(() => {});
    } };
  const BOT = /bot|crawl|spider|slurp|google|bing|yandex|baidu|lighthouse|preview/i.test(navigator.userAgent);
  /* عنصر جديد بدل تعديل القديم: لون شريط الجوال كان يتأخر ثواني عند تغيير المظهر في أندرويد (ملاحظة المالك 2027-01-02) */
  const paint = () => { const m = $('meta[name=theme-color]'), n = document.createElement('meta'); n.name = 'theme-color'; n.content = THEMES[document.documentElement.dataset.theme] || THEMES.paper; if (m) m.replaceWith(n); else document.head.append(n); };
  const code = l => { l = String(l || '').toLowerCase().split('-')[0]; return { iw: 'he', in: 'id', fil: 'tl' }[l] || l; };
  function pick() {   // الرابط، ثم اختيار الزائر، ثم لغة الموقع الرئيسي، ثم لغة المتصفح. ومحركات البحث ترى العربية، ولكل لغة صفحتها التعريفية
    let site; try { site = localStorage.getItem('lang'); } catch (e) {}
    const x = [K.q.get('lang'), K.get('lang', null)].map(code).find(l => LANGS.includes(l)); if (x) return x;
    if (BOT) return 'ar';
    return [site, ...(navigator.languages || [navigator.language])].map(code).find(l => LANGS.includes(l)) || 'en';
  }
})();
