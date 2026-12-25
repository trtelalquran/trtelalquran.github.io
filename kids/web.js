// نسخة الويب من «جزء عمّ للأطفال» (2026-12-24): بديل جسر أندرويد حتى يبقى app.js واحدًا للتطبيق والموقع.
// الحفظ في تخزين المتصفح على الجهاز فقط (Cache Storage)، بلا حساب ولا إرسال لأي خادم. وعامل الخدمة sw.js يشغّل المحفوظ بلا إنترنت.
(() => {
'use strict';

// الرجوع بالسحب أو بزر المتصفح (2026-12-25): السورة والإعدادات وبوابة الوالدين خطوة في سجل التصفح، فالرجوع منها يعيد إلى السور
// ولا يخرج من الموقع. app.js لا يعرف السجل (في أندرويد يناديه زر الرجوع عبر ammaBack)، فنتابع من هنا ما يظهر ويختفي.
{
  const home = document.getElementById('home'), gate = document.getElementById('gate');
  const inside = () => !home.classList.contains('on') || !gate.hidden;
  let pushed = false;
  if (history.state && history.state.amma) history.back();                 // أُعيد التحميل من شاشة داخلية: الصفحة تبدأ من السور
  const sync = () => {
    if (inside() === pushed) return;
    pushed = !pushed;
    if (pushed) history.pushState({amma: 1}, ''); else history.back();      // رجع بزر الصفحة: تُزال الخطوة
  };
  const mo = new MutationObserver(sync);
  mo.observe(home, {attributes: true, attributeFilter: ['class']});
  mo.observe(gate, {attributes: true, attributeFilter: ['hidden']});
  addEventListener('popstate', e => {
    const deep = !!(e.state && e.state.amma);
    if (deep) { if (!pushed) history.back(); return; }                     // «التالي» في المتصفح: لا شاشة محفوظة تُفتح
    if (!pushed) return;
    pushed = false;
    if (inside() && window.ammaBack) window.ammaBack();
  });
}

// الشاشة تبقى مضيئة أثناء التلاوة (2026-12-25) إن دعم المتصفح ذلك. القفل يسقط حين تُخفى الصفحة، فيُعاد طلبه عند الرجوع والتلاوة جارية.
{
  let want = false, lock = null;
  const ask = async () => {
    if (!want || lock || !('wakeLock' in navigator) || document.hidden) return;
    try {
      const l = await navigator.wakeLock.request('screen');
      if (!want) { l.release().catch(() => {}); return; }
      lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; });
    } catch (e) {}
  };
  window.ammaAwake = on => {
    want = !!on;
    if (want) ask(); else if (lock) { const l = lock; lock = null; l.release().catch(() => {}); }
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ask(); });
}

if (!('serviceWorker' in navigator) || !('caches' in window)) return;     // بلا حفظ: يبقى الاستماع من الإنترنت

const AUDIO = 'amma-audio-v1', KEY = 'amma.saved', MAX_AYAH_BYTES = 20 * 1024 * 1024;
const BASE = new URL('./', location.href).href, LOCAL = BASE + 'saved/';
const pad = n => String(n).padStart(3, '0');
const name = (rid, s, a) => `${LOCAL}${rid}/${pad(s)}${pad(a)}.mp3`;
let idx = {};                              // {القارئ: {السورة: [عدد الآيات، الحجم]}}
try { idx = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(idx)); } catch (e) {} };

window.AMMA_LOCAL = LOCAL;
window.Amma = {
  // المحفوظ يُشغَّل عبر عامل الخدمة، فلا يُعدّ محفوظًا قبل أن يتولى الصفحة
  has: (rid, s) => !!(navigator.serviceWorker.controller && idx[rid] && idx[rid][s]),
  download(rid, s, urlsJson) {
    save(rid, s, JSON.parse(urlsJson)).then(ok => window.ammaDl && window.ammaDl(s, ok));
  },
  deleteAll() { idx = {}; keep(); caches.delete(AUDIO); },
  size() {
    let b = 0;
    for (const r in idx) for (const s in idx[r]) b += idx[r][s][1] || 0;
    return (b / 1048576).toFixed(1) + ' MB';
  },
  openUrl(u) { if (u.startsWith('mailto:')) location.href = u; else window.open(u, '_blank', 'noopener'); },
  store: () => 'web'
};

// لكل آية قائمة روابط بديلة بالترتيب. السورة تُحفظ كاملة أو لا تُحفظ.
async function save(rid, s, ayahs) {
  const c = await caches.open(AUDIO);
  let bytes = 0, a = 0;
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    for (a = 1; a <= ayahs.length; a++) {
      let blob = null;
      for (const u of ayahs[a - 1]) {
        try {
          const r = await fetch(u, {mode: 'cors', credentials: 'omit'});
          if (!r.ok) continue;
          const b = await r.blob();
          if (b.size && b.size <= MAX_AYAH_BYTES) { blob = b; break; }
        } catch (e) {}
      }
      if (!blob) throw new Error('ayah');
      await c.put(name(rid, s, a), new Response(blob, {headers: {'content-type': 'audio/mpeg', 'content-length': String(blob.size)}}));
      bytes += blob.size;
    }
    (idx[rid] = idx[rid] || {})[s] = [ayahs.length, bytes]; keep();
    return true;
  } catch (e) {
    for (let i = 1; i <= a; i++) c.delete(name(rid, s, i)).catch(() => {});
    return false;
  }
}

// المتصفح قد يمسح التخزين وحده (خصوصًا إن لم تُضف الصفحة للشاشة الرئيسية): ما اختفى يُشطب من القائمة فيُسمع من الإنترنت
(async () => {
  try {
    const c = await caches.open(AUDIO);
    let changed = false;
    for (const r in idx) for (const s in idx[r]) {
      const n = idx[r][s][0];
      if (!(await c.match(name(r, s, 1))) || !(await c.match(name(r, s, n)))) { delete idx[r][s]; changed = true; }
    }
    if (changed) keep();
  } catch (e) {}
})();

// ما حُمّل قبل أن يتولى عامل الخدمة الصفحة (أول زيارة) يُطلب مرة ثانية ليدخل المحفوظ، فتفتح الصفحة بلا إنترنت بلغة الطفل
navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => {
  const warm = () => performance.getEntriesByType('resource').map(e => e.name)
    .filter(u => u.startsWith(BASE) && !u.startsWith(LOCAL)).forEach(u => fetch(u).catch(() => {}));
  if (navigator.serviceWorker.controller) return;
  navigator.serviceWorker.addEventListener('controllerchange', warm, {once: true});
}).catch(() => {});
})();
