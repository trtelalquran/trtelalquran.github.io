/* صورة المشاركة لبطاقات «حديث اليوم» و«كنز اليوم»: شعار ترتيل وباركود الموقع، واسم المصدر وباركود الحديث فيه، بألوان الثيم المختار.
   النص يُرسم كما هو من HadeethEnc.com بلا تعديل. يُحمَّل عند أول ضغطة مشاركة فقط. يعتمد على hadith/qr.js (qrcode-generator، MIT). */
window.trShareCard = async function (o) {
  const cs = getComputedStyle(document.documentElement), v = k => cs.getPropertyValue(k).trim();
  const C = { bg: v('--bg'), bg2: v('--bg2'), ink: v('--ink'), mut: v('--mut'), gold: v('--gold'), rec: v('--rec'), panel: v('--panel'), line: v('--line') };
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  const DISP = "'Amiri','Traditional Arabic','Times New Roman',serif", BODY = "'IBM Plex Sans Arabic','Segoe UI',Tahoma,sans-serif";
  const ar = o.lang === 'ar', TF = ar ? DISP : BODY;
  const img = src => new Promise(r => { if (!src) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  const n = o.text.length, fs = ar ? (n < 260 ? 50 : n < 520 ? 42 : n < 900 ? 35 : 30) : (n < 260 ? 40 : n < 520 ? 34 : n < 900 ? 29 : 25), lh = Math.round(fs * (ar ? 1.85 : 1.6));
  const QF = "400 " + (o.ayah && o.ayah.length > 400 ? 40 : 50) + "px Hafs,'Amiri',serif", qlh = o.ayah && o.ayah.length > 400 ? 78 : 96;   // الآية بالرسم العثماني (بطاقة «آية وتفسيرها»)
  try { await Promise.all([o.ayah ? document.fonts.load(QF, o.ayah) : 0, document.fonts.load('400 ' + fs + 'px ' + TF, o.text), document.fonts.load('700 34px ' + BODY, o.title), document.fonts.load('600 26px ' + BODY, o.att || 'ا')]); } catch (e) {}
  const [logo, slogo] = await Promise.all([img(o.logo), img(o.srcLogo)]);
  const W = 1080, M = 36, P = 84, TW = W - 2 * P;
  const cv = document.createElement('canvas'), x = cv.getContext('2d');
  const wrap = (t, font) => { x.font = font; const out = [];
    t.split('\n').forEach(par => { let l = ''; par.split(/\s+/).filter(Boolean).forEach(w => { const z = l ? l + ' ' + w : w; if (l && x.measureText(z).width > TW) { out.push(l); l = w; } else l = z; }); out.push(l); });
    return out; };
  const tFont = '400 ' + fs + 'px ' + TF, lines = wrap(o.text, tFont), qlines = o.ayah ? wrap(o.ayah, QF) : [], qH = qlines.length ? qlines.length * qlh + 34 : 0;
  const mFont = '600 27px ' + BODY, meta = wrap([o.att, o.grade].filter(Boolean).join('  ·  '), mFont);
  const LH = 150, top = M + 46, yTitle = top + LH + 58, yQt = yTitle + 62, yText = yQt + qH, yMeta = yText + lines.length * lh + 26, yFoot = yMeta + meta.length * 42 + 34, QS = 210, H = yFoot + 44 + QS + 112 + M;
  cv.width = W; cv.height = H;
  const rr = (X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, C.bg2); g.addColorStop(1, C.bg); x.fillStyle = g; x.fillRect(0, 0, W, H);
  rr(M, M, W - 2 * M, H - 2 * M, 40); x.fillStyle = C.panel; x.fill(); x.lineWidth = 3; x.strokeStyle = C.gold; x.stroke();
  if (logo) { const w = LH * logo.width / logo.height; x.drawImage(logo, (W - w) / 2, top, w, LH); }
  x.textBaseline = 'alphabetic'; x.textAlign = 'center'; x.direction = o.uiDir || 'rtl';
  x.fillStyle = C.rec; x.font = '700 36px ' + BODY; x.fillText(o.title, W / 2, yTitle);
  const hr = y => { x.strokeStyle = C.line; x.lineWidth = 2; x.beginPath(); x.moveTo(P, y); x.lineTo(W - P, y); x.stroke(); };
  hr(yTitle + 24);
  x.direction = o.dir; x.textAlign = 'center'; x.fillStyle = C.ink; x.font = tFont;
  if (qlines.length) { x.direction = 'rtl'; x.fillStyle = C.ink; x.font = QF; qlines.forEach((l, i) => x.fillText(l, W / 2, yQt + (i + 1) * qlh - Math.round(qlh * .3))); hr(yText - 14); x.direction = o.dir; x.font = tFont; }
  lines.forEach((l, i) => x.fillText(l, W / 2, yText + (i + 1) * lh - Math.round(lh * .3)));
  x.fillStyle = C.mut; x.font = mFont; meta.forEach((l, i) => x.fillText(l, W / 2, yMeta + (i + 1) * 42 - 10));
  hr(yFoot);
  const qr = (url, cx, y) => { const q = qrcode(0, 'M'); q.addData(url); q.make(); const c = q.getModuleCount(), pad = 14, s = (QS - 2 * pad) / c, X = cx - QS / 2;
    rr(X, y, QS, QS, 18); x.fillStyle = '#fff'; x.fill(); x.fillStyle = dark ? '#0f1a26' : C.ink;
    for (let r = 0; r < c; r++) for (let k = 0; k < c; k++) if (q.isDark(r, k)) x.fillRect(X + pad + k * s, y + pad + r * s, s + .5, s + .5); };
  const cR = W - P - (TW / 4), cL = P + (TW / 4), yQ = yFoot + 44, rtl = (o.uiDir || 'rtl') === 'rtl', cSite = rtl ? cR : cL, cSrc = rtl ? cL : cR;
  qr(o.siteUrl, cSite, yQ); qr(o.srcUrl, cSrc, yQ);
  const cap = (cx, a, b, dirA) => { x.textAlign = 'center'; x.direction = dirA; x.fillStyle = C.ink; x.font = '700 28px ' + BODY; x.fillText(a, cx, yQ + QS + 48); x.direction = 'ltr'; x.fillStyle = C.mut; x.font = '600 25px ' + BODY; x.fillText(b, cx, yQ + QS + 86); };
  cap(cSite, o.siteName, o.siteLabel, 'rtl');
  if (slogo) { const h = 40, w = h * slogo.width / slogo.height; x.drawImage(slogo, cSrc - w / 2, yQ + QS + 16, w, h); x.textAlign = 'center'; x.direction = 'ltr'; x.fillStyle = C.mut; x.font = '600 25px ' + BODY; x.fillText(o.srcLabel, cSrc, yQ + QS + 86); }
  else cap(cSrc, o.srcName, o.srcLabel, o.uiDir || 'rtl');
  return new Promise(r => cv.toBlob(r, 'image/png'));
};
