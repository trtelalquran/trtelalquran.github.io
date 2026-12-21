/* صورة المشاركة للبطاقات اليومية: شعار ترتيل فوق، ثم النص كما هو من مصدره، ثم التخريج والدرجة، وتحتها سطر واحد صغير:
   ترتيل ووصفها وموقعها، والمصدر مع باركود صغير مفرّغ لرابط الشرح، كله بألوان الثيم المختار (طلب 2026-11-29).
   يُحمَّل عند أول ضغطة مشاركة فقط. يعتمد على hadith/qr.js (qrcode-generator، MIT).
   o: {title, text, att, grade, dir, lang, uiDir, logo, siteName, tagline, siteLabel, srcUrl, srcLine, more}
   واختياريًا o.ayah: نص آية بالرسم العثماني يُرسم فوق النص (بطاقة «آية وتفسير»). srcName/srcLabel بديلان قديمان عن srcLine/more. */
/* صورة طولية بمقاس شاشة الجوال (9:19.5) بنفس عرض البطاقة (طلب المالك 2026-12-21): البطاقة تبدأ من فوق بمسافة نصف ما كان فوقها
   لو توسطت، وما تحتها خلفية بلون طرفها ليقصه المستخدم إن أراد. يمتد السطر الأول للأعلى والأخير للأسفل فلا يظهر فاصل.
   البطاقة الأطول من الشاشة تبقى كما هي. يستعملها المصحف أيضًا بنسخة داخلية مطابقة. */
window.trTall = function (cv) {
  const w = cv.width, h = cv.height, H = Math.round(w * 19.5 / 9);
  if (h >= H) return cv;
  const t = Math.round((H - h) / 4), o = document.createElement('canvas'), x = o.getContext('2d');
  o.width = w; o.height = H;
  x.drawImage(cv, 0, 0, w, 1, 0, 0, w, t + 1); x.drawImage(cv, 0, h - 1, w, 1, 0, t + h - 1, w, H - t - h + 1); x.drawImage(cv, 0, t);
  return o;
};
window.trShareCard = async function (o) {
  const cs = getComputedStyle(document.documentElement), v = k => cs.getPropertyValue(k).trim();
  /* البطاقة بألوان الثيم المختار، والأسود والأبيض يأخذ ألوان الداكن (2026-12-04) */
  const C = document.documentElement.getAttribute('data-skin') === 'black'
    ? { bg: '#0f1a26', bg2: '#17283b', ink: '#e9e2d0', mut: '#8fa3b8', gold: '#c9a35a', rec: '#c9a35a', panel: '#0c1520', line: '#23344a' }
    : { bg: v('--bg'), bg2: v('--bg2'), ink: v('--ink'), mut: v('--mut'), gold: v('--gold'), rec: v('--rec'), panel: v('--panel'), line: v('--line') };
  const dark = document.documentElement.getAttribute('data-theme') === 'dark', acc = dark ? C.gold : C.rec;
  const DISP = "'Amiri','Traditional Arabic','Times New Roman',serif", BODY = "'IBM Plex Sans Arabic','Segoe UI',Tahoma,sans-serif";
  const ar = o.lang === 'ar', TF = ar ? DISP : BODY, rtl = (o.uiDir || 'rtl') === 'rtl';
  const img = src => new Promise(r => { if (!src) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  const n = o.text.length, fs = ar ? (n < 260 ? 52 : n < 520 ? 44 : n < 900 ? 36 : 31) : (n < 260 ? 42 : n < 520 ? 35 : n < 900 ? 30 : 26), lh = Math.round(fs * (ar ? 1.85 : 1.6));
  const QF = "400 " + (o.ayah && o.ayah.length > 400 ? 40 : 50) + "px Hafs,'Amiri',serif", qlh = o.ayah && o.ayah.length > 400 ? 78 : 96;
  try { await Promise.all([o.ayah ? document.fonts.load(QF, o.ayah) : 0, document.fonts.load('400 ' + fs + 'px ' + TF, o.text), document.fonts.load('700 34px ' + BODY, o.title), document.fonts.load('600 26px ' + BODY, o.att || 'ا')]); } catch (e) {}
  const logo = await img(o.logo);
  const W = 1080, M = 36, P = 84, TW = W - 2 * P;
  const cv = document.createElement('canvas'), x = cv.getContext('2d');
  const wrap = (t, font, w) => { x.font = font; const out = [];
    t.split('\n').forEach(par => { let l = ''; par.split(/\s+/).filter(Boolean).forEach(z0 => { const z = l ? l + ' ' + z0 : z0; if (l && x.measureText(z).width > (w || TW)) { out.push(l); l = z0; } else l = z; }); out.push(l); });
    return out; };
  const tFont = '400 ' + fs + 'px ' + TF, lines = o.text ? wrap(o.text, tFont) : [], qlines = o.ayah ? wrap(o.ayah, QF) : [], qH = qlines.length ? qlines.length * qlh + 34 : 0;
  const mFont = '700 28px ' + BODY, meta = wrap([o.ayah || o.attTop ? '' : o.att, o.grade].filter(Boolean).join('  ·  '), mFont).filter(Boolean);
  /* مرجع الآية بعد نهايتها [سورة …: أرقام] مثل بطاقة نهاية المقطع، وإن ضاق السطر نزل تحته */
  const rFont = '700 30px ' + BODY, ref = o.ayah && o.att ? '[' + o.att + ']' : '';
  let refOwn = false; if (ref && qlines.length) { x.font = QF; const w1 = x.measureText(qlines[qlines.length - 1]).width; x.font = rFont; refOwn = w1 + 18 + x.measureText(ref).width > TW; }
  const qH2 = qH + (refOwn ? 52 : 0);
  const sl = String(o.srcLine || o.srcName || ''), sm = sl.match(/^([^:：፦]{1,24})\s*[:：፦]\s*(.+)$/), l1 = sm ? sm[1].trim() : '', l2 = sm ? sm[2] : sl, SRH = l2 ? 40 : 0;
  /* o.noQr: تذييل بلا باركود، الموقع وحده بالوسط (بطاقات أذكار الصباح والمساء، 2026-12-10) */
  const LH = 132, QS = 112, FH = o.noQr ? 96 : 168;
  /* o.secs: أقسام إضافية تحت النص [{h: عنوان, t: نص, m: سطر صغير}] (صفحات الآيات المشهورة: التفسير ثم ما صح في الفضل، 2026-12-21) */
  const secs = (o.secs || []).filter(z => z && z.t).map(z => { const f2 = z.ar === false ? 30 : (o.lang === 'ar' || z.ar ? 36 : 30), F = '400 ' + f2 + 'px ' + (z.ar || o.lang === 'ar' ? DISP : BODY), l2 = Math.round(f2 * (z.ar || o.lang === 'ar' ? 1.8 : 1.6));
    return { h: z.h || '', F, l2, dir: z.dir || o.dir, L: wrap(z.t, F), M: z.m ? wrap(z.m, '600 24px ' + BODY) : [] }; });
  const secH = secs.reduce((a, z) => a + 36 + (z.h ? 58 : 0) + z.L.length * z.l2 + (z.M.length ? z.M.length * 36 + 8 : 0), 0);
  const SA = o.siteAt || '', ST = 0, top = M + 44, yTitle = top + LH + 54 + ST, AT = (o.attTop && o.att) || o.pre ? 56 : 0, yQt = yTitle + 58 + AT, yText = yQt + qH2, yMeta = yText + lines.length * lh + secH + 22, ySrc = meta.length ? yMeta + meta.length * 44 : yText + lines.length * lh + secH - Math.round(lh * .3) + 26, yFoot = ySrc + SRH + 30, H = SA ? yFoot + M + 10 : yFoot + 34 + FH + 30 + M;
  cv.width = W; cv.height = H;
  const rr = (X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, C.bg2); g.addColorStop(1, C.bg); x.fillStyle = g; x.fillRect(0, 0, W, H);
  rr(M, M, W - 2 * M, H - 2 * M, 40); x.fillStyle = C.panel; x.fill(); x.lineWidth = 3; x.strokeStyle = C.gold; x.stroke();
  if (logo) { const w = LH * logo.width / logo.height; x.drawImage(logo, (W - w) / 2, top, w, LH); }
  x.textBaseline = 'alphabetic'; x.textAlign = 'center'; x.direction = rtl ? 'rtl' : 'ltr';
  /* o.siteAt: الموقع في زاوية بلا تذييل؛ 'tl' أعلى اليسار، 'br' أسفل في الجهة المقابلة للمصدر (تجربة، 2026-12-10) */
  const SF = "600 26px 'Segoe UI','Helvetica Neue',Arial,sans-serif";
  if (SA === 'tl') { x.direction = 'ltr'; x.textAlign = 'left'; x.fillStyle = C.mut; x.font = SF; x.fillText(o.siteLabel, P - 10, top + 22); x.textAlign = 'center'; x.direction = rtl ? 'rtl' : 'ltr'; }
  x.fillStyle = acc; x.font = '700 34px ' + BODY; x.fillText(o.title, W / 2, yTitle);
  const hr = y => { x.strokeStyle = C.line; x.lineWidth = 2; x.beginPath(); x.moveTo(P, y); x.lineTo(W - P, y); x.stroke(); };
  hr(yTitle + 22);
  /* «تدبر»: اسم السورة والآيات فوق تحت العنوان (2026-12-04) */
  if (AT) { x.direction = rtl ? 'rtl' : 'ltr'; x.fillStyle = o.pre ? C.mut : acc; x.font = o.pre ? '400 34px ' + DISP : mFont; x.fillText(o.pre || o.att, W / 2, yTitle + 76); }
  if (qlines.length) { x.direction = 'rtl'; x.fillStyle = C.ink; const n1 = qlines.length - 1, yl = i => yQt + (i + 1) * qlh - Math.round(qlh * .3);
    qlines.forEach((l, i) => { x.font = QF; if (i < n1 || !ref || refOwn) return x.fillText(l, W / 2, yl(i));
      const w1 = x.measureText(l).width; x.font = rFont; const w2 = x.measureText(ref).width, L = (W - w1 - 18 - w2) / 2;
      x.textAlign = 'left'; x.font = QF; x.fillText(l, L + w2 + 18, yl(i)); x.font = rFont; x.fillStyle = acc; x.direction = rtl ? 'rtl' : 'ltr'; x.fillText(ref, L, yl(i) - 4); x.direction = 'rtl'; x.fillStyle = C.ink; x.textAlign = 'center'; });
    if (refOwn) { x.direction = rtl ? 'rtl' : 'ltr'; x.font = rFont; x.fillStyle = acc; x.fillText(ref, W / 2, yl(n1) + 50); }
    hr(yText - 14); }
  x.direction = o.dir; x.fillStyle = C.ink; x.font = tFont;
  lines.forEach((l, i) => x.fillText(l, W / 2, yText + (i + 1) * lh - Math.round(lh * .3)));
  { let y = yText + lines.length * lh; secs.forEach((z, i) => { y += 10; if (i || lines.length) hr(y); y += 26;
      if (z.h) { x.direction = rtl ? 'rtl' : 'ltr'; x.fillStyle = acc; x.font = '700 32px ' + BODY; x.fillText(z.h, W / 2, y + 30); y += 58; }
      x.direction = z.dir; x.fillStyle = C.ink; x.font = z.F; z.L.forEach(l => { x.fillText(l, W / 2, y + z.l2 - Math.round(z.l2 * .3)); y += z.l2; });
      if (z.M.length) { y += 8; x.fillStyle = C.mut; x.font = '600 24px ' + BODY; x.direction = rtl ? 'rtl' : 'ltr'; z.M.forEach(l => { x.fillText(l, W / 2, y + 28); y += 36; }); } });
    x.direction = o.dir; }
  x.fillStyle = acc; x.font = mFont; meta.forEach((l, i) => x.fillText(l, W / 2, yMeta + (i + 1) * 44 - 10));
  /* المصدر بخط صغير في نهاية النص على الطرف المقابل لبداية السطر (2026-12-04) */
  if (l2) { const yS = ySrc + 30, lab = l1 ? l1 + ':' : ''; x.direction = rtl ? 'rtl' : 'ltr';
    let fz = 22; x.font = '600 ' + fz + 'px ' + BODY; while (fz > 15 && x.measureText(lab + ' ' + l2).width > TW * .7) { fz--; x.font = '600 ' + fz + 'px ' + BODY; }
    const w2 = x.measureText(l2).width; x.textAlign = rtl ? 'left' : 'right';
    x.fillStyle = C.ink; x.fillText(l2, rtl ? P : W - P, yS);
    if (lab) { x.fillStyle = C.mut; x.font = '500 ' + fz + 'px ' + BODY; x.fillText(lab, rtl ? P + w2 + 8 : W - P - w2 - 8, yS); }
    x.textAlign = 'center'; }
  if (SA === 'br') { x.direction = 'ltr'; x.textAlign = rtl ? 'right' : 'left'; x.fillStyle = C.ink; x.font = SF; x.fillText(o.siteLabel, rtl ? W - P : P, ySrc + 30); x.textAlign = 'center'; }
  if (SA) return new Promise(r => trTall(cv).toBlob(r, 'image/png'));
  hr(yFoot);
  /* التذييل (اعتمده 2026-12-04، مستوحى من شريط الإذاعة في المونتاج الزجاجي): باركود الموقع على مربع بلوري بالوسط،
     «إذاعة مباشرة 24/7» في جهة البداية والرابط في الجهة الأخرى، كلها في شريط زجاجي واحد */
  const y0 = yFoot + 30, url = o.siteUrl || 'https://trtel.vip', GAP = 64;
  const qr = (X, Y, sz) => { const q = qrcode(0, 'M'); q.addData(url); q.make(); const c = q.getModuleCount(), pd = 12, s = (sz - 2 * pd) / c;
    rr(X, Y, sz, sz, 18); const gg = x.createLinearGradient(X, Y, X + sz, Y + sz); gg.addColorStop(0, dark ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.85)'); gg.addColorStop(1, dark ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.35)');
    x.fillStyle = gg; x.fill(); x.lineWidth = 2; x.strokeStyle = dark ? 'rgba(255,255,255,.22)' : 'rgba(20,40,70,.16)'; x.stroke();
    x.fillStyle = C.ink; for (let r = 0; r < c; r++) for (let k = 0; k < c; k++) if (q.isDark(r, k)) x.fillRect(X + pd + k * s, Y + pd + r * s, s + .4, s + .4); };
  if (o.noQr) { const cy = y0 + FH / 2; x.direction = 'ltr'; x.font = "700 34px 'Segoe UI','Helvetica Neue',Arial,sans-serif"; const w = x.measureText(o.siteLabel).width + 120, bx = (W - w) / 2;
    rr(bx, y0, w, FH, 30); x.fillStyle = dark ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.45)'; x.fill(); x.lineWidth = 2; x.strokeStyle = dark ? 'rgba(255,255,255,.14)' : 'rgba(20,40,70,.12)'; x.stroke();
    x.textAlign = 'center'; x.fillStyle = C.ink; x.fillText(o.siteLabel, W / 2, cy + 12); return new Promise(r => trTall(cv).toBlob(r, 'image/png')); }
  const RF = '700 26px ' + BODY, UF = "700 30px 'Segoe UI','Helvetica Neue',Arial,sans-serif", radio = '● ' + (o.radio || (ar ? 'إذاعة مباشرة' : 'Live radio'));
  x.direction = rtl ? 'rtl' : 'ltr'; x.font = RF; const wR = Math.max(x.measureText(radio).width, 80); x.direction = 'ltr'; x.font = UF; const wU = x.measureText(o.siteLabel).width;
  const side = Math.max(wR, wU), bw = Math.min(W - 2 * P + 40, QS + 2 * (GAP + side) + 80), bx = (W - bw) / 2, cx = W / 2, cy = y0 + FH / 2;
  rr(bx, y0, bw, FH, 30); x.fillStyle = dark ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.45)'; x.fill(); x.lineWidth = 2; x.strokeStyle = dark ? 'rgba(255,255,255,.14)' : 'rgba(20,40,70,.12)'; x.stroke();
  qr(cx - QS / 2, cy - QS / 2, QS);
  const cS = rtl ? cx + QS / 2 + GAP + side / 2 : cx - QS / 2 - GAP - side / 2, cE = rtl ? cx - QS / 2 - GAP - side / 2 : cx + QS / 2 + GAP + side / 2;
  x.textAlign = 'center'; x.direction = rtl ? 'rtl' : 'ltr'; x.fillStyle = acc; x.font = RF; x.fillText(radio, cS, cy - 4);
  x.direction = 'ltr'; x.fillStyle = C.mut; x.font = '600 22px ' + BODY; x.fillText('24/7', cS, cy + 32);
  x.fillStyle = C.ink; x.font = UF; x.fillText(o.siteLabel, cE, cy + 10);
  return new Promise(r => trTall(cv).toBlob(r, 'image/png'));
};
