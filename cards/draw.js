/* رسم بطاقات ترتيل (2027-01-02): 12 خلفية مرسومة بالكود، و10 صور طبيعة من مواد المونتاج المعتمدة في img/ (تُحمَّل الصورة عند اختيارها فقط). العرض 1080 دائمًا.
   الآية بالرسم العثماني وخط مجمع الملك فهد كما في المصحف، ومعناها حرفيًا من مصدره. */
(function () {
  'use strict';
  const W = 1080, BODY = '"IBM Plex Sans Arabic",system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif', TAU = Math.PI * 2;
  const rnd = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const fill = (x, H, c) => { const g = x.createLinearGradient(0, 0, 0, H); c.forEach((k, i) => g.addColorStop(i / (c.length - 1), k)); x.fillStyle = g; x.fillRect(0, 0, W, H); };
  const glow = (x, X, Y, r, c) => { const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, c); g.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); x.fillStyle = g; x.fillRect(X - r, Y - r, 2 * r, 2 * r); };
  /* تلة: منحنى ناعم من مجموع موجتين */
  const hill = (x, H, y, a, p, c, c2) => { x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= W; i += 12) x.lineTo(i, y + Math.sin(i / W * 5 + p) * a + Math.sin(i / W * 11 + p * 2) * a * .25); x.lineTo(W, H); x.closePath(); const g = x.createLinearGradient(0, y - a, 0, H); g.addColorStop(0, c); g.addColorStop(1, c2 || c); x.fillStyle = g; x.fill(); };
  const stars = (x, h, n, s, c = '255,255,255') => { const r = rnd(s); for (let i = 0; i < n; i++) { const d = r(); x.fillStyle = `rgba(${c},${.25 + r() * .7})`; x.beginPath(); x.arc(r() * W, Math.pow(r(), 1.3) * h, d < .93 ? .8 + d * 1.5 : 3, 0, TAU); x.fill(); } };
  /* زخرفة هندسية: نجمة ثمانية وحولها خطوط متصلة، تتكرر على الشبكة */
  const girih = (x, H, s, c, lw = 2) => { x.strokeStyle = c; x.lineWidth = lw; const R = s / 2, oy = (H % s) / 2 - s / 2; for (let cy = oy; cy < H + s; cy += s) for (let cx = (W % s) / 2; cx < W + s; cx += s) { for (const t of [0, Math.PI / 4]) { x.beginPath(); for (let i = 0; i < 4; i++) { const a = t + i * Math.PI / 2; x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * R * .72, cy + Math.sin(a) * R * .72); } x.closePath(); x.stroke(); } x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; x.moveTo(cx + Math.cos(a) * R * .72, cy + Math.sin(a) * R * .72); x.lineTo(cx + Math.cos(a) * R * (i % 2 ? 1.414 : 1), cy + Math.sin(a) * R * (i % 2 ? 1.414 : 1)); } x.stroke(); x.beginPath(); x.arc(cx, cy, R * .3, 0, TAU); x.stroke(); } };
  const shade = (x, H, a) => { const g = x.createRadialGradient(W / 2, H / 2, W * .25, W / 2, H / 2, H * .72); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); };
  const rr = (x, X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
  const frame = (x, H, m, c, lw, r) => { rr(x, m, m, W - 2 * m, H - 2 * m, r); x.strokeStyle = c; x.lineWidth = lw; x.stroke(); };
  const LIGHT = { ink: '#fff', acc: '#f0d9a0', mut: 'rgba(255,255,255,.86)' };
  const LOOKS = [
    { id: 'fajr', ...LIGHT, acc: '#ffe3b0', bg(x, H) { fill(x, H, ['#0d1b3a', '#24386a', '#6d5b8c', '#d98f7c', '#f5c98b']); stars(x, H * .4, 130, 7); glow(x, W * .5, H * .86, W * .8, 'rgba(255,214,150,.55)'); hill(x, H, H * .84, 34, 1.2, '#6b5178', '#4b3a63'); hill(x, H, H * .9, 28, 3.4, '#3d3157', '#1d1a36'); shade(x, H, .34); } },
    { id: 'night', ...LIGHT, bg(x, H) { fill(x, H, ['#050b1c', '#0c1b3a', '#1b3157']); glow(x, W * .3, H * .3, W * .8, 'rgba(96,120,190,.28)'); glow(x, W * .75, H * .5, W * .7, 'rgba(120,90,170,.18)'); stars(x, H * .9, 380, 21); hill(x, H, H * .9, 40, 2.2, '#0e1a33', '#070d1d'); hill(x, H, H * .95, 24, .4, '#080f20', '#04070f'); } },
    { id: 'dunes', ...LIGHT, acc: '#fff0c4', bg(x, H) { fill(x, H, ['#3b2a4a', '#8d4f55', '#d98a55', '#f0b873']); glow(x, W * .72, H * .6, W * .5, 'rgba(255,226,170,.6)'); hill(x, H, H * .68, 60, .3, '#c9824f', '#9c5a3b'); hill(x, H, H * .78, 70, 2.6, '#a8633f', '#6f3c2f'); hill(x, H, H * .89, 50, 4.4, '#6b3a2f', '#38201f'); shade(x, H, .42); } },
    { id: 'sea', ...LIGHT, acc: '#d6f0ea', bg(x, H) { fill(x, H, ['#0b2b3f', '#14506a', '#2b7f8f', '#0f4a5c', '#06222e']); glow(x, W / 2, H * .5, W * .7, 'rgba(190,240,230,.22)'); const r = rnd(5); for (let i = 0; i < 46; i++) { const y = H * .56 + Math.pow(i / 46, 1.25) * H * .46, a = 3 + i * .5, p = r() * 9; x.beginPath(); for (let k = 0; k <= W; k += 14) x[k ? 'lineTo' : 'moveTo'](k, y + Math.sin(k / (70 + i * 5) + p) * a); x.strokeStyle = `rgba(210,245,240,${.05 + r() * .13})`; x.lineWidth = 1.5 + i * .06; x.stroke(); } shade(x, H, .3); } },
    { id: 'emerald', ...LIGHT, bg(x, H) { fill(x, H, ['#0c4a3c', '#07342b', '#04211c']); girih(x, H, 180, 'rgba(226,200,140,.13)'); shade(x, H, .5); frame(x, H, 34, 'rgba(226,200,140,.75)', 3, 34); frame(x, H, 46, 'rgba(226,200,140,.35)', 1.5, 26); } },
    { id: 'navy', ...LIGHT, acc: '#e0bd72', bg(x, H) { fill(x, H, ['#16294a', '#0d1a31', '#080f1e']); girih(x, H, 270, 'rgba(201,163,90,.15)', 2.5); shade(x, H, .5); frame(x, H, 34, '#c9a35a', 3, 34); } },
    { id: 'wine', ...LIGHT, acc: '#f0cf95', bg(x, H) { fill(x, H, ['#5a1f2e', '#3d1220', '#220912']); girih(x, H, 216, 'rgba(240,207,149,.11)'); shade(x, H, .4); } },
    { id: 'mushaf', ink: '#22303f', acc: '#8a6a1f', mut: '#56616d', bg(x, H) { fill(x, H, ['#fbf5e6', '#f5ead0']); const g = x.createLinearGradient(0, 0, W, H); ['#b08d3c', '#e3cc8c', '#9a7628', '#dcc07a'].forEach((c, i) => g.addColorStop(i / 3, c)); x.save(); rr(x, 28, 28, W - 56, H - 56, 30); rr2(x, 84, H); x.clip('evenodd'); x.fillStyle = '#1f5a50'; x.fillRect(0, 0, W, H); girih(x, H, 56, 'rgba(239,217,160,.75)', 2); x.restore(); frame(x, H, 28, g, 6, 30); frame(x, H, 84, g, 5, 16); } },
    { id: 'sand', ink: '#3a2c1c', acc: '#9a6a24', mut: '#6a5a45', bg(x, H) { fill(x, H, ['#f8efdf', '#efdcbc', '#e2c597']); hill(x, H, H * .84, 42, 1, '#e3c698', '#d3ad74'); hill(x, H, H * .92, 30, 3, '#cfa76c', '#b98c4f'); } },
    { id: 'dew', ink: '#173a34', acc: '#2c7a62', mut: '#4b6a63', bg(x, H) { fill(x, H, ['#f3faf5', '#dcefe4', '#c2e0d2']); girih(x, H, 216, 'rgba(44,122,98,.12)'); glow(x, W / 2, H / 2, W * .8, 'rgba(255,255,255,.75)'); } },
    { id: 'white', ink: '#15202b', acc: '#8a6a1f', mut: '#5b6672', bg(x, H) { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); frame(x, H, 40, 'rgba(138,106,31,.45)', 2, 0); } },
    { id: 'black', ...LIGHT, acc: '#d8d8d8', bg(x, H) { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); } },
  ];
  /* الصور: {الاسم: موضع القص الرأسي في المقاس المربع}. فوقها تعتيم يكفي لقراءة النص الأبيض */
  const PICS = { hilal: .5, minaret: .35, ghurub: .5, suhub: .5, jabal: .75, wadi: .5, shallal: .3, dabab: .7, ghaba: .5, mawj: .4 }, pic = {}, FIRST = LOOKS.length;
  Object.entries(PICS).forEach(([id, f]) => LOOKS.push({ id, ...LIGHT, pic: 1, mut: 'rgba(255,255,255,.92)', bg(x, H) { x.drawImage(pic[id], 0, -(1920 - H) * f); x.fillStyle = 'rgba(8,14,24,.4)'; x.fillRect(0, 0, W, H); shade(x, H, .34); } }));
  const load = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `/cards/img/${n}.webp?v=1`; });
  const ready = async n => { const k = LOOKS[n]; if (k.pic && !pic[k.id]) pic[k.id] = await load(k.id); };
  /* مصغرات الأشكال: المرسومة تُرسم، والصور من ملف واحد صغير */
  function thumbs(list) { list.slice(0, FIRST).forEach((c, i) => { const x = c.getContext('2d'); x.scale(c.width / W, c.width / W); LOOKS[i].bg(x, 1440); }); load('thumbs').then(t => list.slice(FIRST).forEach((c, i) => c.getContext('2d').drawImage(t, i * 108, 0, 108, 144, 0, 0, c.width, c.height))).catch(() => {}); }
  function rr2(x, m, H) { const r = 16, w = W - 2 * m, h = H - 2 * m; x.moveTo(m + r, m); x.arcTo(m + w, m, m + w, m + h, r); x.arcTo(m + w, m + h, m, m + h, r); x.arcTo(m, m + h, m, m, r); x.arcTo(m, m, m + w, m, r); x.closePath(); }

  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const cut = window.Intl && Intl.Segmenter ? (t, l) => [...new Intl.Segmenter(l, { granularity: 'word' }).segment(t)].map(s => s.segment) : t => Array.from(t);
  function wrap(x, text, max, lang) {
    const out = []; let l = '';
    const put = (z, sep) => { const n = l ? l + sep + z : z; if (l && x.measureText(n).width > max) { out.push(l); l = z.trimStart(); } else l = n; };
    text.split(/[ \n\r\t]+/).filter(Boolean).forEach(z => { if (x.measureText(z).width <= max && !/[\u3040-\u30ff\u4e00-\u9fff\u0e00-\u0e7f]/.test(z)) return put(z, ' '); cut(z, lang).forEach((p, i) => put(p, i ? '' : ' ')); });
    if (l) out.push(l);
    return out;
  }
  /* أسطر متقاربة الطول بلا كلمة وحيدة في آخرها */
  function even(x, text, max, lang) { const l = wrap(x, text, max, lang); if (l.length < 2) return l; let lo = max / 2, hi = max; while (hi - lo > 12) { const m = (lo + hi) / 2, k = wrap(x, text, m, lang); k.length > l.length || k.some(z => x.measureText(z).width > m) ? lo = m : hi = m; } return wrap(x, text, hi, lang); }
  const amiri = s => `700 ${s}px Amiri,serif`, hafs = s => `400 ${s}px Hafs,"Amiri",serif`, body = (s, w = 400) => `${w} ${s}px ${BODY}`;

  /* word وwm: كلمة ومعناها فوق الآية (كلمات القرآن)، وبلا text تُرسم الكلمة ومعناها ومرجعها وحدها.
     o: {look, H, word, wm, bsm, text, ref, mean, meanDir, meanLang, src, bare}. bare: بلا خلفية (طبقة الفيديو).
     يعيد {c, ok, size}: ok=false إن لم يتسع النص بأصغر مقاس مقروء */
  function card(o) {
    const K = LOOKS[o.look] || LOOKS[0], H = o.H, tall = H > 1300, c = o.into || canvas(W, H), x = c.getContext('2d');
    const side = K.id === 'mushaf' ? 140 : 92, TW = W - 2 * side, top = tall ? 190 : K.id === 'mushaf' ? 120 : 84, foot = tall ? 250 : 168, room = H - top - foot;
    let S, qs, ms, ws, q, m, h, sl = [], w = [], e = [];
    for (qs = o.size || (tall ? 108 : 88); ; qs -= 2) {
      ms = Math.max(tall ? 30 : 27, Math.min(40, Math.round(qs * .5)));
      ws = o.text ? Math.min(tall ? 96 : 80, Math.round(qs * 1.35)) : tall ? 120 : 104;
      if (o.word) { x.font = amiri(ws); w = wrap(x, o.word, TW, 'ar'); } if (o.wm) { x.font = body(ms + 6, 600); e = wrap(x, o.wm, TW, 'ar'); }
      x.font = hafs(qs); q = wrap(x, o.text, TW, 'ar');
      x.font = body(ms); m = o.mean ? wrap(x, o.mean, TW, o.meanLang) : [];
      x.font = body(22); sl = (o.mean || o.wm) && o.src ? wrap(x, o.src, TW, 'en') : [];
      S = { w: Math.round(ws * 1.5), e: Math.round((ms + 6) * 1.6), l: w.length && q.length ? 50 : 0, q: Math.round(qs * 1.9), m: Math.round(ms * 1.62), b: o.bsm ? 92 : 0, r: 76, g: m.length ? 56 : 0, s: sl.length * 32 + (sl.length ? 16 : 0) };
      h = w.length * S.w + e.length * S.e + S.l + S.b + q.length * S.q + S.r + S.g + m.length * S.m + S.s;
      if (h <= room || qs <= (tall ? 44 : 40)) break;
    }
    const ok = h <= room; x.font = hafs(qs); q = even(x, o.text, TW, 'ar'); if (m.length) { x.font = body(ms); m = even(x, o.mean, TW, o.meanLang); }
    if (!o.bare) K.bg(x, H);
    let y = top + Math.max(0, (room - h) / 2);
    x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    const dark = K.ink === '#fff'; if (dark) { x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 14; x.shadowOffsetY = 2; }
    x.direction = 'rtl';
    if (w.length) {
      x.fillStyle = K.acc; x.font = amiri(ws); w.forEach(l => { x.fillText(l, W / 2, y + S.w * .68); y += S.w; });
      x.fillStyle = K.ink; x.font = body(ms + 6, 600); e.forEach(l => { x.fillText(l, W / 2, y + S.e * .68); y += S.e; });
      if (S.l) { x.fillStyle = K.acc; x.globalAlpha = .6; x.fillRect(W / 2 - 60, y + 22, 120, 2); x.globalAlpha = 1; y += S.l; }
    }
    if (o.bsm) { x.font = hafs(46); x.fillStyle = K.acc; x.fillText(o.bsm, W / 2, y + 52); y += S.b; }
    x.fillStyle = K.ink; x.font = hafs(qs); q.forEach(l => { x.fillText(l, W / 2, y + S.q * .68); y += S.q; });
    x.font = body(32, 600); x.fillStyle = K.acc; x.direction = o.uiDir || 'rtl'; x.fillText(o.ref, W / 2, y + 44); y += S.r;
    if (m.length) {
      x.shadowBlur = 0; x.fillStyle = K.acc; x.globalAlpha = .6; x.fillRect(W / 2 - 60, y + 14, 120, 2); x.globalAlpha = 1; if (dark) x.shadowBlur = 14;
      y += S.g; x.fillStyle = K.mut; x.font = body(ms); x.direction = o.meanDir || 'rtl'; m.forEach(l => { x.fillText(l, W / 2, y + S.m * .68); y += S.m; });
    }
    if (sl.length) { y += 16; x.fillStyle = K.mut; x.font = body(22); x.globalAlpha = .8; x.direction = o.srcDir || 'ltr'; sl.forEach(l => { x.fillText(l, W / 2, y + 22); y += 32; }); x.globalAlpha = 1; }
    if (!o.bare) footer(x, o, K, H);
    x.shadowColor = 'transparent';
    return { c, ok, size: qs };
  }
  /* التذييل: رمز QR صغير بلون النص بلا خلفية، وبجانبه الموقع */
  function footer(x, o, K, H) {
    const q = o.url && window.QR ? window.QR(o.url) : null, s = 3, sz = q ? q.length * s : 0, tall = H > 1300, cy = H - (tall ? 150 : K.id === 'mushaf' ? 128 : 92);
    x.save(); x.shadowColor = 'transparent'; x.direction = 'ltr'; x.font = '600 28px "Segoe UI","Helvetica Neue",Arial,sans-serif';
    const t = 'www.trtel.vip', w = x.measureText(t).width, g = q ? 20 : 0; let X = (W - w - g - sz) / 2;
    x.globalAlpha = .85; x.fillStyle = K.ink; if (q) { for (let r = 0; r < q.length; r++) for (let k = 0; k < q.length; k++) if (q[r][k]) x.fillRect(X + k * s, cy - sz / 2 + r * s, s, s); X += sz + g; }
    x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(t, X, cy); x.restore();
  }
  async function fonts(text, mean, word) { await Promise.all([document.fonts.load(hafs(60), text || 'بسم'), ...(word ? [document.fonts.load(amiri(80), word)] : []), document.fonts.load(body(32), mean || 'معنى'), document.fonts.load(body(32, 600), 'سورة')]).catch(() => {}); }
  window.Cards = { W, LOOKS, card, footer, fonts, canvas, ready, thumbs };
})();
