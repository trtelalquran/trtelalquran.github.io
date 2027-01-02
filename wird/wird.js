/* الختمة والحفظ معًا (2026-12-28): ما بقي على المستخدم اليوم من «ختمة ترتيل» و«حفظ ومراجعة»، والتذكير اليومي به.
   يقرؤه الموقع (بطاقتا القسم) والصفحتان وعامل الخدمة sw.js. الحساب كله في جهاز المستخدم، ولا يصل الخادم إلا وقت التذكير.
   اليوم = رقم اليوم المدني بساعة الجهاز (منذ 1970). */
(function (G) {
  'use strict';
  const DAY = 864e5, TOTAL = 6236;
  const J = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY; };

  /* لقطة من تخزين الصفحتين. kh: n عدد الأوراد، done المنجز، والورد i موعده اليوم d.
     hz: due [[اليوم، العدد]]، cap حد اليوم، rd/r يوم آخر مراجعة وما أُنجز فيه (بعد طرح الزيادة)، nd يوم آخر حفظ جديد، nw بقي ما يُحفظ، sk أجّل الجديد لكثرة المتأخر */
  function read() {
    const p = J('khatma.plan'), c = J('hifz.cfg'), l = J('hifz.log'), it = J('hifz.items') || [], m = {};
    let kh = null, hz = null;
    if (p && Array.isArray(p.cuts) && p.cuts.length > 1 && p.base) kh = { n: p.cuts.length - 1, done: p.done || 0, i: p.base.i, d: p.base.d };
    if (c && Array.isArray(it)) {
      it.forEach(x => { m[x.due] = (m[x.due] || 0) + 1; });
      hz = { due: Object.keys(m).map(d => [+d, m[d]]).sort((a, b) => a[0] - b[0]), cap: c.cap || 10, rd: l ? l.d : 0, r: l ? l.r - l.x : 0, nd: l && l.n ? l.d : 0, nw: it.reduce((n, x) => n + x.e - x.g, 0) < TOTAL ? 1 : 0, sk: J('hifz.any') ? 0 : 1 };
    }
    return { kh, hz };
  }
  /* ما على المستخدم في يوم: k رقم ورده، b عدد الأوراد، l المتأخر قبله، r المقاطع التي تُراجع، n حفظ جديد */
  function left(s, day) {
    const o = { k: 0, b: 0, l: 0, r: 0, n: 0 }, k = s.kh, h = s.hz;
    if (k && k.done < k.n) { const miss = Math.min(k.n, k.i + day - k.d) - k.done; o.b = k.n; if (miss >= 0) { o.k = k.done + 1; o.l = miss; } }
    if (h) {
      const all = h.due.reduce((n, x) => n + (x[0] <= day ? x[1] : 0), 0);
      o.r = Math.min(all, Math.max(0, h.cap - (h.rd === day ? h.r : 0)));
      o.n = h.nw && h.nd !== day && !(h.sk && all > h.cap * 2) ? 1 : 0;
    }
    return o;
  }
  /* حدّا ورد اليوم [من، إلى] بأرقام الآيات من 0، أو null إن لم تكن ختمة جارية */
  const wird = () => { const p = J('khatma.plan'); return p && Array.isArray(p.cuts) && p.done < p.cuts.length - 1 ? [p.cuts[p.done], p.cuts[p.done + 1]] : null; };
  /* «أتممت الورد» في الإشعار يُحفظ في مكان لا تراه الصفحة (عامل الخدمة أو التطبيق)، فتأخذه عند فتحها أو رجوعها.
     v: {to المنجز بعده، n وi وd من الختمة نفسها}، فلا يُطبَّق على ختمة بدأت بعدها */
  function apply(v) {
    const p = J('khatma.plan'); if (!v || !p || !p.base || !Array.isArray(p.cuts)) return;
    const n = p.cuts.length - 1; if (v.n !== n || v.i !== p.base.i || v.d !== p.base.d || !(v.to > p.done) || v.to > n) return;
    p.done = v.to; try { if (p.done >= n) { p.end = today(); localStorage.setItem('khatma.count', (J('khatma.count') || 0) + 1); } localStorage.setItem('khatma.plan', JSON.stringify(p)); } catch (e) { return; }
    dispatchEvent(new StorageEvent('storage', { key: 'khatma.plan' }));   // الصفحة نفسها تعيد رسم ما تعرضه، وغيرها يصله الحدث من المتصفح
  }
  const DONE = '/__wird_done.json';
  function pull() {
    const N = G.TrtelNative;
    if (N) { if (N.wirdState) try { apply(JSON.parse(N.wirdState()).done); } catch (e) {} return; }
    if (G.caches && J('trtel:wr')) caches.open('trtel-keep-v1').then(c => c.match(DONE).then(r => r && r.json().then(v => { apply(v); return c.delete(DONE); }))).catch(() => {});
  }
  /* «كلمات القرآن» (kalimat/app.js) في التطبيق (2027-01-02): ما بقي في يوم: r للمراجعة (حد الجلسة 20) وn الجديد من الخمس. null لمن لم يبدأ */
  function words(day, l = J('kalimat.words')) {
    const d = J('kalimat.day'); if (!Array.isArray(l) || !l.length) return null;
    return { r: Math.min(20, l.filter(x => x.due <= day).length), n: Math.max(0, 5 - (d && d.d === day ? d.n : 0)) };
  }
  const wordsT = (o, x) => [o.n && fill(x.n, { n: o.n }), o.r && fill(x.r, { n: o.r })].filter(Boolean).join(' · ');
  /* تذكيرها (trtel:kl) مستقل عن تذكير الورد بوقته، ولا يظهر في يوم أُنجز */
  let sentK = '';
  function saveWords() {
    const x = J('trtel:kl'), N = G.TrtelNative; if (!x || !N || !N.words) return;
    const day = today(), l = J('kalimat.words'), days = words(day, l) ? Array.from({ length: 60 }, (_, i) => wordsT(words(day + i, l), x)) : [''], s = JSON.stringify({ on: !!x.on, t: x.m, title: x.t, ch: x.t, url: x.u, from: day, days });
    if (s === sentK) return; try { if (N.words(s)) sentK = s; } catch (e) {}
  }
  const fill = (t, o) => t.replace(/\{(\w)\}/g, (m, x) => o[x] === undefined ? m : o[x]);
  /* أسطر التذكير بلغة المستخدم (x من نصوص الموقع). بلا أسطر = لا شيء عليه. w لوقت مضاف: 1 الختمة وحدها، 2 الحفظ وحده، 0 كلاهما */
  function lines(s, day, x, w) {
    const o = left({ kh: w === 2 ? null : s.kh, hz: w === 1 ? null : s.hz }, day);
    return [o.k && x.k + x.c + fill(x.kn, { a: o.k, b: o.b }), o.r && fill(x.r, { n: o.r }), o.n && x.n].filter(Boolean);
  }
  /* أزرار التذكير: لورد الختمة «أتممت الورد» و«اقرأ»، وللمراجعة وحدها «ابدأ المراجعة» */
  function acts(s, day, x, w) {
    const o = left({ kh: w === 2 ? null : s.kh, hz: w === 1 ? null : s.hz }, day); if (!x.f) return [];
    return o.k ? [{ action: 'done', title: x.f }, { action: 'read', title: x.rd }] : o.r ? [{ action: 'rev', title: x.rv }] : [];
  }
  /* تحفظ الصفحة ما يعرضه التذكير، عند تفعيله وعند كل خروج من الصفحة بعد تغيّر */
  let sent = '';
  function save() {
    saveWords();
    const x = J('trtel:wr'); if (!x) return;
    if (G.TrtelNative) pull();
    const s = read(), day = today(), N = G.TrtelNative, key = JSON.stringify([s, x, day]);
    if (key === sent) return; sent = key;
    if (N && N.wird) {   // التطبيق: نصوص الأيام جاهزة (الفارغ = لا تذكير في ذلك اليوم)، والأوقات المضافة xm كل منها [الدقيقة، w]
      const days = w => Array.from({ length: 60 }, (_, i) => lines(s, day + i, x, w).join('\n'));
      try { N.wird(JSON.stringify({ on: !!x.on, t: x.m, times: [{ t: x.m }, ...(x.xm || []).map(([t, w]) => ({ t, w, days: days(w) }))], title: x.t, ch: x.t, url: x.u, from: day, days: days(),
        kh: s.kh && x.f ? { ...s.kh, k: x.k + x.c + x.kn } : null, rest: days(2), revs: Array.from({ length: 60 }, (_, i) => left({ kh: null, hz: s.hz }, day + i).r ? 1 : 0), fin: x.f, read: x.rd, rev: x.rv })); } catch (e) {}
    } else if (!N && G.caches) caches.open('trtel-keep-v1').then(c => c.put('/__wird.json', new Response(JSON.stringify({ ...s, x }), { headers: { 'Content-Type': 'application/json' } }))).catch(() => {});
  }
  G.TrtelWird = { read, left, lines, acts, wird, words, wordsT, save, today, DONE };
  if (typeof document === 'undefined') return;
  document.addEventListener('visibilitychange', () => { document.hidden ? save() : pull(); });
  addEventListener('trtel:notify', pull);
  if (!G.TrtelNative && navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.k === 'wird') pull(); });
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', pull) : pull();
  addEventListener('pagehide', save);
  addEventListener('storage', e => { if (!e.key || /^(khatma\.plan|hifz\.|kalimat\.(words|day)$|trtel:(wr|kl)$)/.test(e.key)) { clearTimeout(save.t); save.t = setTimeout(save, 400); } });   // تغيّر في إطار الصفحة أو في تبويب آخر
})(typeof window === 'object' ? window : self);
