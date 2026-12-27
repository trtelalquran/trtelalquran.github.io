/* «حفظ ومراجعة» (2026-12-28): حساب المقاطع والمواعيد وخطوات التكرار، بلا صفحة ولا تخزين، ليُختبر وحده.
   الموضع g رقم الآية من 0 إلى 6235 في المصحف كله. والمقطع {g, e, lv, due}: من g إلى ما قبل e في سورة واحدة. */
(function (root) {
  'use strict';
  const GAPS = [1, 3, 7, 14, 30, 60], OLD = 4; // OLD: درجة ما حُفظ من قبل، أول «أتقنت» يؤجله 60 يومًا

  /** at[s] عدد الآيات قبل نهاية السورة s، وlen أطوال الآيات بالحروف لكل سورة */
  function make(at, len) {
    const flat = len.flat(), page = flat.reduce((a, b) => a + b, 0) / 604;
    const surah = g => { let s = 1; while (at[s] <= g) s++; return s; };
    const covered = (items, g) => items.some(x => x.g <= g && g < x.e);

    /* نهاية مقطع يبدأ من g ولا يتجاوز max. الذيل القصير يُضم إلى المقطع بدل أن يبقى وحده */
    function endOf(g, size, max) {
      const pages = { half: page / 2, page }[size];
      if (pages) {
        let e = g, sum = 0, rest = 0;
        while (e < max && (e === g || sum + flat[e] / 2 <= pages)) sum += flat[e++];
        for (let i = e; i < max; i++) rest += flat[i];
        return rest <= pages / 3 ? max : e;
      }
      const e = Math.min(max, g + size);
      return max - e <= Math.floor(size / 3) ? max : e;
    }
    /* أول ما لم يُحفظ بترتيب المستخدم: من سورة from باتجاه dir، ثم ما بقي من المصحف */
    function next(items, cfg) {
      for (let i = 0; i < 114; i++) {
        const s = ((cfg.from - 1 + cfg.dir * i) % 114 + 114) % 114 + 1;
        for (let g = at[s - 1]; g < at[s]; g++) {
          if (covered(items, g)) continue;
          let max = g; while (max < at[s] && !covered(items, max)) max++;
          return { g, e: endOf(g, cfg.size, max) };
        }
      }
      return null;
    }
    /* يخلي المدى من g إلى e من أي مقطع سابق، ويُبقي ما خرج عنه بموعده */
    function carve(items, g, e) {
      const out = [];
      for (const x of items) {
        if (x.e <= g || x.g >= e) { out.push(x); continue; }
        if (x.g < g) out.push({ ...x, e: g });
        if (x.e > e) out.push({ ...x, g: e });
      }
      return out;
    }
    const put = (items, x) => [...carve(items, x.g, x.e), x].sort((a, b) => a.g - b.g);

    /* ما حُفظ من قبل: يُقسم صفحات، وتتوزع مراجعته الأولى على الأيام بقدر perDay */
    function old(items, g, e, today, perDay) {
      const add = [];
      for (let p = g; p < e;) {
        if (covered(items, p)) { p++; continue; }
        let max = p; while (max < Math.min(e, at[surah(p)]) && !covered(items, max)) max++;
        const z = endOf(p, 'page', max); add.push({ g: p, e: z, lv: OLD, due: 0 }); p = z;
      }
      const load = {}; for (const x of items) load[x.due] = (load[x.due] || 0) + 1;
      let d = today;
      for (const x of add) { while ((load[d] || 0) >= perDay) d++; x.due = d; load[d] = (load[d] || 0) + 1; }
      return [...items, ...add].sort((a, b) => a.g - b.g);
    }

    /* خطوات السماع: كل آية each مرات، ثم وصلها بما قبلها، ثم المقطع كله whole مرات. b البسملة، وq صمت بطول الآية */
    function steps(g, e, o) {
      const out = [], one = e - g === 1, s = surah(g), bsm = g === at[s - 1] && s !== 1 && s !== 9;
      if (bsm) out.push({ k: 'b', g, i: 1, n: 1 });
      for (let x = g; x < e; x++) {
        for (let i = 1; i <= o.each; i++) { out.push({ k: 'a', g: x, i, n: o.each }); if (o.gap) out.push({ k: 'a', g: x, i, n: o.each, q: 1 }); }
        if (x > g && o.each > 1) out.push({ k: 'j', g: x - 1, to: x, i: 1, n: 1 }, { k: 'j', g: x, to: x, i: 1, n: 1 });
      }
      if (!one && o.each > 1) for (let i = 1; i <= o.whole; i++) for (let x = g; x < e; x++) out.push({ k: 'w', g: x, i, n: o.whole });
      return out;
    }
    return { surah, covered, endOf, next, carve, put, old, steps };
  }

  /* التقييم. «تعثرت»: غدًا ثم مدة أقصر بدرجة. «أعيد حفظه»: يعود إلى التكرار (re) ويبدأ من يوم واحد */
  function rate(x, how, today) {
    const y = { ...x }; delete y.re;
    if (how === 'good') { y.lv = Math.min(x.lv + 1, GAPS.length - 1); y.due = today + GAPS[y.lv]; }
    else if (how === 'slip') { y.lv = Math.max(x.lv - 2, -1); y.due = today + 1; }
    else { y.lv = 0; y.due = today; y.re = 1; }
    return y;
  }
  const fresh = (g, e, today) => ({ g, e, lv: 0, due: today + GAPS[0] });
  const due = (items, today) => items.filter(x => x.due <= today).sort((a, b) => a.due - b.due || a.g - b.g);

  /* يقبل ملف النسخة الاحتياطية أو يرده null: لا يدخل إلى التخزين إلا أرقام في حدودها */
  function clean(o) {
    if (!o || o.app !== 'trtel-hifz' || o.v !== 1 || !Array.isArray(o.items) || o.items.length > 6236) return null;
    const int = (n, a, b) => Number.isInteger(n) && n >= a && n <= b, items = [];
    for (const x of [...o.items].sort((a, b) => (a && a.g) - (b && b.g))) {
      const last = items[items.length - 1];
      if (!x || !int(x.g, 0, 6235) || !int(x.e, x.g + 1, 6236) || !int(x.lv, -1, GAPS.length - 1) || !int(x.due, 0, 99999) || (last && last.e > x.g)) return null;
      items.push({ g: x.g, e: x.e, lv: x.lv, due: x.due, ...(x.re ? { re: 1 } : {}) });
    }
    return { items, cfg: cfg(o.cfg) };
  }
  function cfg(c) {
    if (!c || !Number.isInteger(c.from) || c.from < 1 || c.from > 114 || ![1, -1].includes(c.dir) || ![3, 5, 10, 'half', 'page'].includes(c.size)) return null;
    return { from: c.from, dir: c.dir, size: c.size, cap: [5, 10, 20].includes(c.cap) ? c.cap : 10 };
  }
  const api = { GAPS, make, rate, fresh, due, clean, cfg };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.HifzCore = api;
})(typeof self === 'object' ? self : this);
