/* صورة المشاركة للبطاقات اليومية: شعار ترتيل فوق، ثم النص كما هو من مصدره، ثم التخريج والدرجة، وتحتها سطر واحد صغير:
   ترتيل ووصفها وموقعها، والمصدر مع باركود صغير مفرّغ لرابط الشرح، كله بألوان الثيم المختار (طلب أيوب 2026-11-29).
   يُحمَّل عند أول ضغطة مشاركة فقط. يعتمد على hadith/qr.js (qrcode-generator، MIT).
   o: {title, text, att, grade, dir, lang, uiDir, logo, siteName, tagline, siteLabel, srcUrl, srcLine, more}
   واختياريًا o.ayah: نص آية بالرسم العثماني يُرسم فوق النص (بطاقة «آية وتفسير»). srcName/srcLabel بديلان قديمان عن srcLine/more. */
window.trShareCard = async function (o) {
  const cs = getComputedStyle(document.documentElement), v = k => cs.getPropertyValue(k).trim();
  const C = { bg: v('--bg'), bg2: v('--bg2'), ink: v('--ink'), mut: v('--mut'), gold: v('--gold'), rec: v('--rec'), panel: v('--panel'), line: v('--line') };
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
  const tFont = '400 ' + fs + 'px ' + TF, lines = wrap(o.text, tFont), qlines = o.ayah ? wrap(o.ayah, QF) : [], qH = qlines.length ? qlines.length * qlh + 34 : 0;
  const mFont = '700 28px ' + BODY, meta = wrap([o.att, o.grade].filter(Boolean).join('  ·  '), mFont);
  const LH = 132, QS = 104, FH = 112;
  const top = M + 44, yTitle = top + LH + 54, yQt = yTitle + 58, yText = yQt + qH, yMeta = yText + lines.length * lh + 22, yFoot = yMeta + meta.length * 44 + 30, H = yFoot + 34 + FH + 30 + M;
  cv.width = W; cv.height = H;
  const rr = (X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, C.bg2); g.addColorStop(1, C.bg); x.fillStyle = g; x.fillRect(0, 0, W, H);
  rr(M, M, W - 2 * M, H - 2 * M, 40); x.fillStyle = C.panel; x.fill(); x.lineWidth = 3; x.strokeStyle = C.gold; x.stroke();
  if (logo) { const w = LH * logo.width / logo.height; x.drawImage(logo, (W - w) / 2, top, w, LH); }
  x.textBaseline = 'alphabetic'; x.textAlign = 'center'; x.direction = rtl ? 'rtl' : 'ltr';
  x.fillStyle = acc; x.font = '700 34px ' + BODY; x.fillText(o.title, W / 2, yTitle);
  const hr = y => { x.strokeStyle = C.line; x.lineWidth = 2; x.beginPath(); x.moveTo(P, y); x.lineTo(W - P, y); x.stroke(); };
  hr(yTitle + 22);
  if (qlines.length) { x.direction = 'rtl'; x.fillStyle = C.ink; x.font = QF; qlines.forEach((l, i) => x.fillText(l, W / 2, yQt + (i + 1) * qlh - Math.round(qlh * .3))); hr(yText - 14); }
  x.direction = o.dir; x.fillStyle = C.ink; x.font = tFont;
  lines.forEach((l, i) => x.fillText(l, W / 2, yText + (i + 1) * lh - Math.round(lh * .3)));
  x.fillStyle = acc; x.font = mFont; meta.forEach((l, i) => x.fillText(l, W / 2, yMeta + (i + 1) * 44 - 10));
  hr(yFoot);
  /* التذييل: جهة البداية ترتيل، وجهة النهاية المصدر ثم باركود الشرح */
  const y0 = yFoot + 34, xs = rtl ? W - P : P, xe = rtl ? P : W - P, sg = rtl ? -1 : 1;
  x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = 'start';
  x.fillStyle = C.ink; x.font = '700 30px ' + BODY; x.fillText(o.siteName, xs, y0 + 34);
  const nw = x.measureText(o.siteName).width;
  x.fillStyle = C.mut; x.font = '500 23px ' + BODY; x.fillText(o.tagline || '', xs + sg * (nw + 14), y0 + 32);
  x.direction = 'ltr'; x.textAlign = rtl ? 'right' : 'left'; x.fillStyle = acc; x.font = '700 26px ' + BODY; x.fillText(o.siteLabel, xs, y0 + 80);
  /* باركود مفرّغ: مربعاته بلون النص فوق لون البطاقة، بلا خلفية بيضاء */
  const q = qrcode(0, 'M'); q.addData(o.srcUrl); q.make(); const c = q.getModuleCount(), s = QS / c, qx = rtl ? xe : xe - QS;
  x.fillStyle = C.ink; for (let r = 0; r < c; r++) for (let k = 0; k < c; k++) if (q.isDark(r, k)) x.fillRect(qx + k * s, y0 + 4 + r * s, s + .4, s + .4);
  const tx = rtl ? xe + QS + 18 : xe - QS - 18;
  x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = 'end';
  x.fillStyle = C.mut; x.font = '600 23px ' + BODY; x.fillText(o.srcLine || o.srcName || '', tx, y0 + 34);
  x.fillStyle = acc; x.font = '700 24px ' + BODY; x.fillText((o.more || o.srcLabel || '') + (o.more ? (rtl ? ' ←' : ' →') : ''), tx, y0 + 78);
  return new Promise(r => cv.toBlob(r, 'image/png'));
};
