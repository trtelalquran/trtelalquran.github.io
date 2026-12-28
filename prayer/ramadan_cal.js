/* صفحة رمضان: صيغ الإمساكية للطباعة (شهرية، دفتر يومي، بطاقات صغيرة) وبطاقة المشاركة لكل يوم (2026-12-29).
   يُحمَّل عند أول ضغطة فقط. المواقيت من RAM.now() في ramadan.js، وآية أو حديث كل يوم من prayer/ram/<لغة>.json كما هي من مصدرها. */
(function () {
  'use strict';
  const R = window.RAM, T = R.t, AR = R.lang === 'ar', RTL = document.documentElement.dir === 'rtl';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const el = h => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; };
  const DISP = "Amiri,'Traditional Arabic',serif", BODY = "'IBM Plex Sans Arabic','Segoe UI',Tahoma,sans-serif", HEAD = AR || RTL ? DISP : BODY;
  let D = null;
  const data = () => D ? Promise.resolve(D) : fetch(R.up + 'prayer/ram/' + R.lang + '.json?v=' + R.dv).then(r => r.json()).then(d => (D = d.d));
  const fonts = () => Promise.all(['400 20px Amiri', '700 20px Amiri', '400 20px ' + BODY, '600 20px ' + BODY, '700 20px ' + BODY].map(f => document.fonts.load(f, 'رمضان Ramadan 123').catch(() => 0)));

  /* ---------- رسوم مشتركة: نجمة ثمانية وفانوس وهلال، خطوط فقط فتصلح للحبر القليل ---------- */
  const STAR = (() => { const p = []; for (let i = 0; i < 16; i++) { const r = i % 2 ? 38.3 : 50, a = Math.PI * i / 8; p.push((50 + r * Math.sin(a)).toFixed(1) + ',' + (50 - r * Math.cos(a)).toFixed(1)); } return p.join(' '); })();
  const star = c => '<svg class="' + c + '" viewBox="0 0 100 100" aria-hidden="true"><polygon points="' + STAR + '"/></svg>';
  const LAMP = 'M20 0v16M13 24q7-12 14 0M10 24h20l3 5H7zM8 29l-4 9 6 17h20l6-17-4-9M12 29l-2 9 5 17M28 29l2 9-5 17M20 29v26M10 55h20l2 5H8zM14 60l6 8 6-8M20 68v6';
  const lamp = c => '<svg class="' + c + '" viewBox="0 0 40 76" aria-hidden="true"><path d="' + LAMP + '"/></svg>';
  const MOON = 'M62 8a42 42 0 1 0 28 62A34 34 0 1 1 62 8z';
  const TILE = col => "url(\"data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" fill="none" stroke="' + col + '" stroke-width=".9"><path d="M30 8l6.4 6.6H45.4v9L52 30l-6.6 6.4v9h-9L30 52l-6.4-6.6h-9v-9L8 30l6.6-6.4v-9h9zM30 0v8M30 52v8M0 30h8M52 30h8M0 0l14.6 14.6M60 0L45.4 14.6M0 60l14.6-14.6M60 60L45.4 45.4"/></svg>') + "\")";

  const CSS = `.pv{position:fixed;inset:0;z-index:20;background:#101820;color:#eee;display:flex;flex-direction:column;font-family:${BODY}}
.pvb{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 12px;padding-top:max(10px,env(safe-area-inset-top));background:#0b1219;border-bottom:1px solid #ffffff22}
.pvb .sg{display:inline-flex;border:1px solid #ffffff33;border-radius:12px;overflow:hidden}.pvb button,.pvb select{min-height:44px;padding:0 14px;font:500 14.5px ${BODY};color:#eee;background:transparent;border:0;cursor:pointer}
.pvb select{border:1px solid #ffffff33;border-radius:12px;background:#0b1219}.pvb .sg button[aria-pressed=true]{background:#c9a35a;color:#0f1a26;font-weight:600}.pvb .go{background:#c9a35a;color:#0f1a26;border-radius:12px;font-weight:700;margin-inline-start:auto}.pvb .x{font-size:22px}
.pvs{flex:1;overflow:auto;padding:16px;display:flex;flex-direction:column;align-items:center;gap:16px}.shw{direction:ltr;flex:none;overflow:hidden;box-shadow:0 6px 30px #0008}
.sh{position:relative;background:#fff;transform-origin:0 0;overflow:hidden;-webkit-print-color-adjust:exact;print-color-adjust:exact;direction:ltr}.sh>div{position:absolute;overflow:hidden}
.pg{--n:#14283f;--g:#b08a3a;--gl:#f3ead4;--k:#1c2a3a;--m:#6d6450;--l:#dccfae;--w:#fff;--pb:#fffdf7;transform-origin:0 0;position:absolute;inset-inline-start:0;top:0;background:var(--pb);color:var(--k);font-family:${BODY};line-height:1.35;font-variant-numeric:tabular-nums;display:flex;flex-direction:column}
.pg *{box-sizing:border-box}.pg>*{flex:none}.pg svg{fill:none;stroke:var(--g);stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
.pg .hd{position:relative;background:var(--n);color:var(--w);text-align:center;overflow:hidden}.pg .hd:before{content:"";position:absolute;inset:0;background:var(--tile) center/15mm;opacity:.22}.pg .hd>*{position:relative}
.pg h3{margin:0;font-family:${HEAD};font-weight:700;color:inherit}
.pg.ink{--n:#fff;--w:#1c2a3a;--gl:#fff;--pb:#fff;--g:#555;--m:#444;--l:#999;--k:#000}.pg.ink .hd{border-bottom:.5mm solid #333}.pg.ink .hd:before{opacity:.12}
.mo{width:210mm;height:297mm;padding:0}.mo .hd{padding:9mm 12mm 13mm}.mo .hd h3{font-size:12.5mm;line-height:1.2;white-space:nowrap}.mo .hd p{margin:1mm 0 0;font-size:4.6mm}.mo .hd .ct{color:#e2c37c;font-weight:600;font-size:5.6mm}.ink .hd .ct{color:#000!important}
.mo .la{position:absolute!important;top:0;width:15mm;height:29mm}.mo .la.a{inset-inline-start:12mm}.mo .la.b{inset-inline-end:12mm}.mo .la.c{inset-inline-start:31mm;width:10mm;height:19mm}.mo .la.d{inset-inline-end:31mm;width:10mm;height:19mm}.pg .hd svg{stroke:#d9b86c}.pg.ink .hd svg{stroke:#555}
.arc{position:relative;height:6.3mm;margin-top:-6mm;background:radial-gradient(circle at 50% 100%,var(--pb) 0 5.6mm,transparent 5.7mm) center bottom/12mm 6mm repeat-x}
.mo table{width:190mm;margin:1.5mm auto 0;border-collapse:collapse;text-align:center}.mo th{font-weight:600;font-size:3.9mm;color:var(--g);padding:1.2mm 0;border-bottom:.5mm solid var(--g)}.mo td{height:6.25mm;padding:0;font-size:4.15mm;border-bottom:.2mm solid var(--l)}
.mo td:nth-child(1){width:13mm;font-weight:700}.mo td:nth-child(2){font-size:3.7mm;text-align:start;padding-inline-start:2mm}.mo td:nth-child(3){font-size:3.5mm;color:var(--m)}.mo td.k,.mo th.k{background:var(--gl);font-weight:700}.mo tr.fr td:nth-child(2){color:var(--g);font-weight:700}.mo tr.l td{border-top:.5mm solid var(--g)}
.pg.ink .k{background:none;box-shadow:inset .3mm 0 #777,inset -.3mm 0 #777}
.mo .ft{margin:auto 10mm 7mm;display:flex;align-items:center;gap:6mm;border:.3mm solid var(--g);border-radius:3mm;padding:2.5mm 5mm;font-size:3.1mm;color:var(--m)}.mo .ft span{flex:1}.mo .ft .v{flex:2.1;font-family:${DISP};font-size:4.9mm;line-height:1.75;color:var(--k);text-align:center}.mo .ft b{font-size:4mm;color:var(--k);direction:ltr}
.da{width:148mm;height:210mm}.da .hd{padding:6mm 9mm 10mm;display:flex;align-items:center;gap:6mm;text-align:start}.da .no{position:relative;flex:none;width:27mm;height:27mm;display:grid;place-items:center}.da .no svg{position:absolute;inset:0}.da .no b{position:relative;font-size:12mm;line-height:1;font-weight:700}
.da .hd h3{font-size:8.6mm;line-height:1.25}.da .hd p{margin:.5mm 0 0;font-size:3.7mm;opacity:.92}.da .hd .la{margin-inline-start:auto;width:12mm;height:23mm;flex:none;margin-top:-8mm}
.da .bd{flex:1 1 0;display:flex;flex-direction:column;gap:3.2mm;padding:1mm 9mm 0;min-height:0}
.da .tm{display:grid;grid-template-columns:repeat(4,1fr);gap:2mm}.da .tm div{border:.25mm solid var(--l);border-radius:2.5mm;text-align:center;padding:1.6mm 1mm;font-size:3.2mm;color:var(--m)}.da .tm b{display:block;font-size:5.2mm;color:var(--k);line-height:1.25}
.da .tm .k{grid-column:span 2;background:var(--gl);border-color:var(--g);font-size:3.5mm}.da .tm .k b{font-size:8.6mm}
.da .vs{position:relative;border:.3mm solid var(--g);border-radius:3mm;padding:4.5mm 5mm 3mm;text-align:center;margin-top:2mm;max-height:70mm;overflow:hidden;flex:none}.lbl{position:absolute;top:0;left:50%;transform:translate(-50%,-50%);background:var(--pb);padding:0 3mm;font-size:3.6mm;font-weight:700;color:var(--g);white-space:nowrap}.da .vs{overflow:visible}
.vs .q{margin:0;color:var(--k);text-align:center;font-family:${DISP};font-size:calc(5.6mm*var(--f,1));line-height:1.8}.vs .q.lt{font-family:${BODY};font-size:calc(4mm*var(--f,1));line-height:1.55}.vs .e{text-align:center;margin:1.5mm 0 0;font-size:calc(3.4mm*var(--f,1));line-height:1.6;color:var(--k);opacity:.88}.vs small{display:block;margin-top:1.5mm;font-size:2.8mm;color:var(--m)}
.da .td{display:grid;grid-template:repeat(4,auto)/1fr 1fr;grid-auto-flow:column;gap:1.9mm 6mm;font-size:3.7mm}.da .td span{display:flex;align-items:center;gap:2.5mm}.da .td i{flex:none;width:4.2mm;height:4.2mm;border:.35mm solid var(--g);border-radius:1mm}
.da h4{margin:0;font-size:3.7mm;color:var(--g);font-weight:700}.da .nt{flex:1;min-height:9mm;background:repeating-linear-gradient(transparent 0 6.7mm,var(--l) 6.7mm 7mm)}.da .ft{text-align:center;padding:2.5mm 9mm 4.5mm;font-size:2.8mm;color:var(--m);direction:ltr}
.co{width:148mm;height:210mm;background:var(--n)!important;color:var(--w);text-align:center;align-items:center;justify-content:center}.co:before{content:"";position:absolute;inset:0;background:var(--tile) center/18mm;opacity:.2}.co:after{content:"";position:absolute;inset:6mm;border:.4mm solid #d9b86c;border-radius:4mm}.co svg{stroke:#d9b86c}.co .mn{width:44mm;height:44mm;margin-bottom:6mm}.co .mn path{fill:#d9b86c;stroke:none}.co h3{font-size:19mm;line-height:1.3}.co p{margin:2mm 0 0;font-size:6mm}.co .ct{color:#e2c37c;font-weight:600}.co .la{position:absolute;top:0;width:15mm;height:29mm}.co .la.a{left:16mm}.co .la.b{right:16mm}.co img{height:24mm;margin-top:16mm}.co small{position:absolute;bottom:10mm;left:0;right:0;font-size:2.6mm;opacity:.7;direction:ltr}.pg.ink.co :is(.ct){color:#000}.pg.ink.co .mn path{fill:none;stroke:#333}
.po{width:105mm;height:148.5mm;padding:0}.po .hd{padding:3mm 4mm 5mm}.po .hd h3{font-size:6.4mm;line-height:1.25}.po .hd p{margin:0;font-size:2.9mm}.po .hd .ct{color:#e2c37c;font-weight:600}.po .arc{height:3.2mm;margin-top:-3mm;background-image:radial-gradient(circle at 50% 100%,var(--pb) 0 2.8mm,transparent 2.9mm);background-size:6mm 3mm}
.po .la{position:absolute!important;top:0;width:7mm;height:13mm}.po .la.a{inset-inline-start:5mm}.po .la.b{inset-inline-end:5mm}.po .la.c,.po .la.d{display:none}
.po table{width:97mm;margin:.5mm auto 0;border-collapse:collapse;text-align:center}.po th{font-size:2.35mm;font-weight:600;color:var(--g);padding:.4mm 0;border-bottom:.3mm solid var(--g)}.po td{height:3.58mm;padding:0;font-size:2.55mm;line-height:1;border-bottom:.12mm solid var(--l);white-space:nowrap}.po td:first-child{font-weight:700}.po td.k,.po th.k{background:var(--gl);font-weight:700}.po td:nth-child(2),.po td:nth-child(3){font-size:2.25mm}.po tr.l td{border-top:.3mm solid var(--g)}.po .ft{margin:auto 5mm 3mm;font-size:2.4mm;text-align:center;color:var(--m)}.po .ft .v{display:none}.po .ft b{color:var(--k)}
.cut{position:absolute;border:0 dashed #999;pointer-events:none}
.cd2{position:fixed;inset:0;z-index:20;background:#000a;display:grid;place-items:center;padding:12px;font-family:${BODY}}.cd2>div{width:min(430px,100%);max-height:96vh;display:flex;flex-direction:column;gap:10px;background:var(--bg2);color:var(--ink);border-radius:20px;padding:12px}.cd2 img,.cd2 .ph{align-self:center;height:min(64vh,680px);aspect-ratio:9/16;border-radius:14px;background:#14283f;max-width:100%;object-fit:contain}
.cd2 .r{display:flex;gap:8px;align-items:center;justify-content:space-between}.cd2 .r b{flex:1;text-align:center}.cd2 button{min-height:46px;min-width:46px;padding:0 14px;font:500 15px ${BODY};color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:12px;cursor:pointer}.cd2 .r .g{flex:1;background:var(--on);color:var(--on-ink);border-color:var(--on);font-weight:700}.cd2 button[aria-pressed=true]{border-color:var(--gold);box-shadow:inset 0 0 0 1px var(--gold)}
@media print{body.prn>*:not(.pv){display:none!important}body.prn{margin:0;background:#fff}.pv,.pvs{position:static!important;display:block!important;padding:0!important;overflow:visible!important;background:#fff!important}.pvb{display:none!important}.shw{box-shadow:none!important;width:auto!important;height:auto!important;break-after:page;overflow:visible!important}.shw:last-child{break-after:auto}.sh{transform:none!important}}`;
  document.head.appendChild(el('<style>' + CSS + '</style>'));

  /* ---------- الصفحات ---------- */
  const title = s => T.h1.replace('{y}', s.y), wrapDir = ' dir="' + (RTL ? 'rtl' : 'ltr') + '" lang="' + R.lang + '"';
  const head = (s, sub) => '<div class="hd">' + lamp('la a') + lamp('la c') + lamp('la d') + lamp('la b') + '<h3>' + esc(T.imH + ' ' + s.y) + '</h3><p class="ct">' + esc(s.city) + '</p><p>' + esc(sub) + '</p></div><div class="arc"></div>';
  const range = s => s.days[0].g + ' – ' + s.days[s.len - 1].g + ' ' + s.gy;
  const table = s => '<table><thead><tr><th>' + esc(T.day) + '</th><th colspan="2"></th>' + R.cols.map((c, i) => '<th' + (i === 0 || i === 4 ? ' class="k"' : '') + '>' + esc(c) + '</th>').join('') + '</tr></thead><tbody>' +
    s.days.map(d => '<tr class="' + (d.wi === 5 ? 'fr' : '') + (d.n === 21 ? ' l' : '') + '"><td>' + d.n + (d.n === 30 && s.len === 29 ? '*' : '') + '</td><td>' + esc(d.w) + '</td><td>' + esc(d.g) + '</td>' + d.t.map((x, i) => '<td' + (i === 0 || i === 4 ? ' class="k"' : '') + '>' + x + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
  const foot = s => '<div class="ft"><span>' + esc((s.len === 29 ? '* ' + T.im30 + '. ' : '') + T.vary) + '</span></div>';
  const month = (s, c) => '<div class="pg mo ' + c + '"' + wrapDir + '>' + head(s, range(s)) + table(s) + '<div class="ft"><span class="v" lang="ar" dir="rtl">﴿' + esc(R.v183) + '﴾</span><span>' + esc((s.len === 29 ? '* ' + T.im30 + '. ' : '') + T.vary) + '</span><b>trtel.vip</b></div></div>';
  const pocket = (s, c) => '<div class="pg po ' + c + '"' + wrapDir + '>' + head(s, range(s)) + table(s) + '<div class="ft">' + esc((s.len === 29 ? '* ' + T.im30 + ' · ' : '')) + '<b>trtel.vip</b></div></div>';
  const cover = (s, c) => '<div class="pg co ' + c + '"' + wrapDir + '>' + lamp('la a') + lamp('la b') + '<svg class="mn" viewBox="0 0 100 100"><path d="' + MOON + '"/></svg><h3>' + esc(title(s)) + '</h3><p>' + esc(T.fDay) + '</p><p class="ct">' + esc(s.city) + '</p><p>' + esc(range(s)) + '</p><img alt="" src="' + R.up + (c ? 'logo-light.png?v=2' : 'logo-gold-dark.png') + '"><small>' + esc([...new Set(D.flatMap(v => v.s.split(' · ')))].join(' · ')) + '</small></div>';
  const day = (s, d, v, c) => '<div class="pg da ' + c + '"' + wrapDir + '><div class="hd"><div class="no">' + star('') + '<b>' + d.n + '</b></div><div><h3>' + esc(d.w) + '</h3><p>' + esc(T.dayOf.replace('{n}', d.n).replace('{y}', s.y)) + '</p><p>' + esc(d.g + ' ' + d.y + ' · ' + s.city) + '</p></div>' + lamp('la') + '</div><div class="arc"></div><div class="bd">' +
    '<div class="tm"><div class="k">' + esc(R.cols[0] + ' · ' + T.sFast) + '<b>' + d.t[0] + '</b></div><div class="k">' + esc(R.cols[4] + ' · ' + T.sIft) + '<b>' + d.t[4] + '</b></div>' + [1, 2, 3, 5].map(i => '<div>' + esc(R.cols[i]) + '<b>' + d.t[i] + '</b></div>').join('') + '</div>' +
    '<div class="vs"><span class="lbl">' + esc(v.k === 'q' ? T.dV : T.dH) + '</span><p class="q' + (v.a ? '' : ' lt') + '"' + (v.a ? ' lang="ar" dir="rtl"' : ' style="direction:' + (RTL ? 'rtl' : 'ltr') + '"') + '>' + esc(v.a ? (v.k === 'q' ? '﴿' + v.a + '﴾' : v.a) : v.m) + '</p>' + (v.a && v.m ? '<p class="e">' + esc(v.m) + '</p>' : '') + '<small>' + esc(v.r) + '</small></div>' +
    '<h4>' + esc(T.todo) + '</h4><div class="td">' + T.td.map((x, i) => '<span><i></i>' + esc(i === 4 ? x + ' · ' + R.juz + ' ' + d.n : x) + '</span>').join('') + '</div><h4>' + esc(T.note) + '</h4><div class="nt"></div></div><div class="ft"><b>www.Trtel.Vip</b></div></div>';

  /* ---------- المعاينة والطباعة ---------- */
  const PAPER = { A4: [210, 297], Letter: [215.9, 279.4] };
  const st = { f: 'month', p: /^(US|CA|MX|PH)$/.test((navigator.language || '').split('-')[1] || '') ? 'Letter' : 'A4', n: 2, ink: false };
  let pv = null, pgCss = null, done = null;
  const seg = (k, o) => '<span class="sg" role="group">' + o.map(([v, t]) => '<button type="button" data-k="' + k + '" data-v="' + v + '" aria-pressed="' + (String(st[k]) === String(v)) + '">' + esc(t) + '</button>').join('') + '</span>';
  function open(f) {
    st.f = f || st.f;
    Promise.all([data(), fonts()]).then(() => { if (!pv) { pv = el('<div class="pv" role="dialog" aria-modal="true"><div class="pvb"></div><div class="pvs"></div></div>'); document.body.appendChild(pv); document.documentElement.style.overflow = 'hidden';
      done = R.over(shut); pv.addEventListener('click', act); pv.addEventListener('change', e => { if (e.target.dataset.k) { st[e.target.dataset.k] = e.target.value; paint(); } }); addEventListener('resize', fit); } paint(); });
  }
  function shut() { if (!pv) return; done(); pv.remove(); pv = null; removeEventListener('resize', fit); document.documentElement.style.overflow = ''; if (pgCss) { pgCss.remove(); pgCss = null; } document.body.classList.remove('prn'); }
  function act(e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k) { const v = b.dataset.v; st[b.dataset.k] = v === 'true' ? true : v === 'false' ? false : isNaN(v) ? v : +v; paint(); }
    else if (b.className === 'x') shut(); else if (b.className === 'go') print();
  }
  /* ورقة: صفحات بمقاسها الأصلي (مم) تُصغَّر أو تُكبَّر لتملأ خاناتها */
  function sheet(W, H, cols, rows, base, pages, cut) {
    const cw = W / cols, ch = H / rows, k = Math.min(cw / base[0], ch / base[1]), dx = (cw - base[0] * k) / 2, dy = (ch - base[1] * k) / 2;
    return '<div class="shw"><div class="sh" style="width:' + W + 'mm;height:' + (H - .3) + 'mm">' + pages.map((p, i) => { const c = RTL && cols > 1 ? cols - 1 - i % cols : i % cols, r = Math.floor(i / cols);
      return '<div style="left:' + (c * cw + dx) + 'mm;top:' + (r * ch + dy) + 'mm;width:' + base[0] * k + 'mm;height:' + base[1] * k + 'mm">' + p.replace('class="pg', 'style="left:0;transform:scale(' + k + ')" class="pg') + '</div>'; }).join('') +
      (cut ? (cols > 1 ? '<i class="cut" style="left:50%;top:0;bottom:0;border-left-width:.2mm"></i>' : '') + (rows > 1 ? '<i class="cut" style="top:50%;left:0;right:0;border-top-width:.2mm"></i>' : '') : '') + '</div></div>';
  }
  function paint() {
    const s = R.now(), c = st.ink ? 'ink' : '', P = PAPER[st.p]; let h = '', land = false;
    pv.querySelector('.pvb').innerHTML = '<button type="button" class="x" aria-label="' + esc(T.close) + '">✕</button>' + seg('f', [['month', T.fMonth], ['day', T.fDay], ['pocket', T.fPock]]) + (st.f === 'day' ? '<label>' + esc(T.per) + ' ' + seg('n', [[1, '1'], [2, '2'], [4, '4']]) + '</label>' : '') +
      seg('ink', [[false, T.color], [true, T.ink]]) + '<select data-k="p" aria-label="' + esc(T.paper) + '">' + Object.keys(PAPER).map(k => '<option' + (k === st.p ? ' selected' : '') + '>' + k + '</option>').join('') + '</select><button type="button" class="go">' + esc(T.doPrint) + '</button>';
    if (st.f === 'month') h = sheet(P[0], P[1], 1, 1, [210, 297], [month(s, c)]);
    else if (st.f === 'pocket') h = sheet(P[0], P[1], 2, 2, [105, 148.5], [1, 2, 3, 4].map(() => pocket(s, c)), true);
    else { const all = [cover(s, c)].concat(s.days.map((d, i) => day(s, d, D[i], c))), n = st.n; land = n === 2;
      for (let i = 0; i < all.length; i += n) { const x = all.slice(i, i + n); h += n === 1 ? sheet(P[0], P[1], 1, 1, [148, 210], x) : n === 2 ? sheet(P[1], P[0], 2, 1, [148, 210], x, true) : sheet(P[0], P[1], 2, 2, [148, 210], x, true); } }
    const box = pv.querySelector('.pvs'); box.innerHTML = h; box.scrollTop = 0;
    box.querySelectorAll('.pg').forEach(p => p.style.setProperty('--tile', TILE(st.ink ? '#777' : '#d9b86c')));
    /* عنوان طويل في بعض اللغات: يصغر ولا يمس الفوانيس */
    box.querySelectorAll('.mo,.po').forEach(p => { const h = p.querySelector('h3'), w = p.offsetWidth; h.style.display = 'inline-block'; h.style.whiteSpace = 'nowrap'; if (h.offsetWidth > w * .56) p.querySelectorAll('.la.c,.la.d').forEach(x => x.remove()); let f = parseFloat(getComputedStyle(h).fontSize); while (h.offsetWidth > w * .7 && f > 8) h.style.fontSize = (f -= 1) + 'px'; });
    /* نص طويل: يصغر حتى تتسع الصفحة لسطري خواطر على الأقل */
    box.querySelectorAll('.da').forEach(p => { const v = p.querySelector('.vs'), b = p.querySelector('.bd'); let f = 1; while (f > .62 && b.scrollHeight > b.clientHeight + 1) { f -= .04; v.style.setProperty('--f', f); } });
    if (pgCss) pgCss.remove(); pgCss = el('<style>@page{size:' + (st.p === 'A4' ? 'A4' : 'letter') + ' ' + (land ? 'landscape' : 'portrait') + ';margin:0}</style>'); document.head.appendChild(pgCss); document.body.classList.add('prn');
    fit();
  }
  function fit() { if (!pv) return; const box = pv.querySelector('.pvs'), w = box.clientWidth - 32; box.querySelectorAll('.shw').forEach(x => { const s = x.firstChild, k = Math.min(1, w / s.offsetWidth); s.style.transform = 'scale(' + k + ')'; x.style.width = s.offsetWidth * k + 'px'; x.style.height = s.offsetHeight * k + 'px'; }); }

  /* ---------- بطاقة المشاركة: 1080×1920 (مقاس الحالات والقصص) ---------- */
  const SK = { night: { a: '#0b1a2c', b: '#1b3a5c', ink: '#f6efdf', mut: '#b9c6d6', g: '#e0bd70', p: 'rgba(8,20,36,.55)', bx: 'rgba(224,189,112,.13)', logo: 'logo-gold-dark.png', gold: ['#fff0c4', '#e6c479', '#c6963f', '#f3dca0'], gl: 'rgba(224,189,112,.22)' },
    day: { a: '#fbf4e3', b: '#efe0bd', ink: '#22303f', mut: '#77694b', g: '#a07c2c', p: 'rgba(255,253,246,.82)', bx: 'rgba(160,124,44,.12)', logo: 'logo-gold-light.png', gold: ['#c69a45', '#95701f', '#7c5a14', '#b48a38'], gl: 'rgba(200,155,60,.2)' } };
  const img = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  /* مكتبة الباركود نفسها في مشاركة الأحاديث */
  let qrP = null;
  const qrLib = () => window.qrcode ? Promise.resolve() : qrP || (qrP = new Promise(ok => { const s = document.createElement('script'); s.src = R.up + 'hadith/qr.js'; s.onload = ok; s.onerror = () => { qrP = null; ok(); }; document.head.appendChild(s); }));
  async function card(s, d, v, sk) {
    const C = SK[sk], W = 1080, H = 1920, cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = W; cv.height = H;
    const [logo] = await Promise.all([img(R.up + C.logo), qrLib(), fonts()]), dir = RTL ? 'rtl' : 'ltr';
    const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, C.a); bg.addColorStop(1, C.b); x.fillStyle = bg; x.fillRect(0, 0, W, H);
    const tile = await img(TILE(C.g).slice(5, -2)); if (tile) { x.save(); x.globalAlpha = .13; const t = document.createElement('canvas'); t.width = t.height = 120; t.getContext('2d').drawImage(tile, 0, 0, 120, 120); x.fillStyle = x.createPattern(t, 'repeat'); x.fillRect(0, 0, W, H); x.restore(); }
    /* المحراب */
    const M = 56, top = 160, arch = (m, y0) => { x.beginPath(); x.moveTo(m, H - m); x.lineTo(m, y0 + 270); x.bezierCurveTo(m, y0 + 90, W / 2 - 190, y0 + 95, W / 2, y0 - 100 + (m - M)); x.bezierCurveTo(W / 2 + 190, y0 + 95, W - m, y0 + 90, W - m, y0 + 270); x.lineTo(W - m, H - m); x.closePath(); };
    arch(M, top); x.fillStyle = C.p; x.fill(); x.strokeStyle = C.g; x.lineWidth = 5; x.stroke(); arch(M + 18, top + 8); x.lineWidth = 1.5; x.stroke();
    /* شعار ترتيل من مادة التصميم نفسه: محفور في رأس المحراب بتدرج ذهب الإطار وضوئه، ونجوم الزخرفة في الركنين */
    const oct = (cx, cy, r, lw, al) => { x.save(); x.globalAlpha = al; x.strokeStyle = C.g; x.lineWidth = lw; x.beginPath(); for (let i = 0; i < 16; i++) { const q = i % 2 ? r * .766 : r, t = Math.PI * i / 8; x[i ? 'lineTo' : 'moveTo'](cx + q * Math.sin(t), cy - q * Math.cos(t)); } x.closePath(); x.stroke(); x.restore(); };
    [0, W].forEach(cx => [[70, 3, .9], [112, 1.6, .7], [168, 3, .5], [232, 1.4, .35]].forEach(p => oct(cx, 0, ...p)));
    if (logo) {
      const w = 330, h = w * logo.height / logo.width, X = (W - w) / 2, Y = 158, t = document.createElement('canvas'), q = t.getContext('2d'); t.width = w * 2; t.height = h * 2;
      const gl = x.createRadialGradient(W / 2, Y + h * .4, 10, W / 2, Y + h * .4, 300); gl.addColorStop(0, C.gl); gl.addColorStop(1, C.gl.replace(/[\d.]+\)$/, '0)')); x.save(); arch(M + 18, top + 8); x.clip(); x.fillStyle = gl; x.fillRect(0, 0, W, 760); x.restore();
      q.drawImage(logo, 0, 0, t.width, t.height); q.globalCompositeOperation = 'source-in'; const g = q.createLinearGradient(0, 0, t.width * .35, t.height); C.gold.forEach((c, i) => g.addColorStop(i / (C.gold.length - 1), c)); q.fillStyle = g; q.fillRect(0, 0, t.width, t.height);
      x.drawImage(t, X, Y, w, h);
    }
    const txt = (t, y, font, col, w, dr) => { x.font = font; x.fillStyle = col; x.textAlign = 'center'; x.direction = dr || dir; let f = font; while (w && x.measureText(t).width > w) { const n = parseFloat(f.match(/([\d.]+)px/)[1]); if (n < 16) break; f = f.replace(/[\d.]+px/, (n - 2) + 'px'); x.font = f; } x.fillText(t, W / 2, y); };
    /* رقم اليوم في النجمة */
    const cy = 512, rs = 92; x.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? rs * .766 : rs, a = Math.PI * i / 8; x[i ? 'lineTo' : 'moveTo'](W / 2 + r * Math.sin(a), cy - r * Math.cos(a)); } x.closePath(); x.fillStyle = C.bx; x.fill(); x.strokeStyle = C.g; x.lineWidth = 4; x.stroke();
    txt(String(d.n), cy + 30, '700 84px ' + BODY, C.ink);
    txt(T.dayOf.replace('{n}', d.n).replace('{y}', s.y), 652, '700 48px ' + HEAD, C.g, W - 260); txt(d.w + ' · ' + d.g + ' ' + d.y, 702, '500 32px ' + BODY, C.ink, W - 260); txt(s.city, 744, '600 32px ' + BODY, C.mut, W - 260);
    const rr = (X, Y, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(X, Y, w, h, r) : x.rect(X, Y, w, h); };
    /* المواقيت: الفجر والمغرب كبيران، والبقية صف */
    const L = 116, TW = W - 2 * L, bx = (i, X, Y, w, h, big) => { rr(X, Y, w, h, 24); x.fillStyle = big ? C.bx : 'transparent'; x.fill(); x.strokeStyle = C.g; x.globalAlpha = big ? 1 : .45; x.lineWidth = 2; x.stroke(); x.globalAlpha = 1; x.textAlign = 'center'; x.direction = dir;
      x.fillStyle = big ? C.g : C.mut; let f = big ? 32 : 26; const t = big ? R.cols[i] + ' · ' + (i ? T.sIft : T.sFast) : R.cols[i]; do { x.font = '600 ' + f + 'px ' + BODY; f -= 1; } while (x.measureText(t).width > w - 20 && f > 14); x.fillText(t, X + w / 2, Y + (big ? 50 : 40)); x.fillStyle = C.ink; x.direction = 'ltr'; x.font = '700 ' + (big ? 72 : 40) + 'px ' + BODY; x.fillText(d.t[i], X + w / 2, Y + (big ? 124 : 88)); };
    const place = (k, n, Y, h, gap, idx, big) => { const w = (TW - gap * (n - 1)) / n, c = RTL ? n - 1 - k : k; bx(idx, L + c * (w + gap), Y, w, h, big); };
    [0, 4].forEach((i, k) => place(k, 2, 778, 148, 22, i, true)); [1, 2, 3, 5].forEach((i, k) => place(k, 4, 944, 108, 16, i, false));
    /* الآية أو الحديث: أكبر خط يتسع له المكان */
    const y0 = 1096, y1 = H - 292, wrap = (t, font, w) => { x.font = font; const o = []; let l = ''; const cj = /[\u3040-\u30ff\u4e00-\u9fff\u0e00-\u0e7f]/.test(t) && !/ .* .* .* /.test(t) ; (cj ? [...t] : t.split(/\s+/)).forEach(q => { const z = l ? l + (cj ? '' : ' ') + q : q; if (l && x.measureText(z).width > w) { o.push(l); l = q; } else l = z; }); o.push(l); return o; };
    const a = v.a ? (v.k === 'q' ? '﴿' + v.a + '﴾' : v.a) : '', m = v.m || '', fit2 = k => { const fa = Math.round(56 * k), fm = Math.max(a ? 24 : 26, Math.round((a ? 32 : 44) * k)), A = a ? wrap(a, '700 ' + fa + 'px Amiri', TW) : [], B = m ? wrap(m, '400 ' + fm + 'px ' + BODY, TW) : [], la = fa * 1.72, lm = fm * 1.6; return { fa, fm, A, B, la, lm, h: A.length * la + (A.length && B.length ? 26 : 0) + B.length * lm + (v.k === 'q' ? 60 : 10) }; };
    let k = 1.1, z = fit2(k); while (z.h > y1 - y0 - 60 && k > .42) { k -= .03; z = fit2(k); }
    txt(v.k === 'q' ? T.dV : T.dH, y0 + 14, '700 34px ' + BODY, C.g); x.strokeStyle = C.g; x.lineWidth = 2; x.font = '700 34px ' + BODY; const lw = x.measureText(v.k === 'q' ? T.dV : T.dH).width / 2 + 26; [[L, W / 2 - lw], [W / 2 + lw, W - L]].forEach(p => { x.beginPath(); x.moveTo(p[0], y0 + 2); x.lineTo(p[1], y0 + 2); x.stroke(); });
    let y = y0 + 40 + Math.max(0, (y1 - y0 - 40 - z.h) / 2); x.textAlign = 'center';
    x.direction = 'rtl'; x.fillStyle = C.ink; x.font = '700 ' + z.fa + 'px Amiri'; z.A.forEach(l => { y += z.la; x.fillText(l, W / 2, y - z.la * .32); }); if (z.A.length && z.B.length) y += 26;
    x.direction = dir; x.fillStyle = a ? C.mut : C.ink; x.font = '400 ' + z.fm + 'px ' + BODY; z.B.forEach(l => { y += z.lm; x.fillText(l, W / 2, y - z.lm * .32); });
    if (v.k === 'q') txt(v.r, y + 48, '600 27px ' + BODY, C.g, TW);
    /* التذييل */
    if (window.qrcode) { const q = qrcode(0, 'M'); q.addData('https://trtel.vip'); q.make(); const c = q.getModuleCount(), p = 5, X = Math.round((W - c * p) / 2), Y = H - 138 - c * p; x.fillStyle = C.ink; for (let r = 0; r < c; r++) for (let k = 0; k < c; k++) if (q.isDark(r, k)) x.fillRect(X + k * p, Y + r * p, p, p); }
    txt('www.Trtel.Vip', H - 96, "600 30px 'Segoe UI',Arial,sans-serif", C.ink, 0, 'ltr');
    return new Promise(r => cv.toBlob(r, 'image/png'));
  }
  let cs = 'night';
  function share(n) {
    const o = el('<div class="cd2" role="dialog" aria-modal="true"><div><div class="r"><button type="button" class="p" aria-label="‹">' + (RTL ? '›' : '‹') + '</button><b></b><button type="button" class="nx" aria-label="›">' + (RTL ? '‹' : '›') + '</button><button type="button" class="x" aria-label="' + esc(T.close) + '">✕</button></div><img alt=""><div class="r"><button type="button" data-s="night">' + esc(T.sNight) + '</button><button type="button" data-s="day">' + esc(T.sDay) + '</button><button type="button" class="g">' + esc(T.share) + '</button></div></div></div>');
    document.body.appendChild(o); let blob = null, url = '', my = 0;
    const run = () => { const s = R.now(), d = s.days[n - 1], q = ++my; blob = null; o.querySelector('b').textContent = T.day + ' ' + n; o.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === cs));
      data().then(D => card(s, d, D[n - 1], cs)).then(b => { if (q !== my || !o.isConnected) return; blob = b; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b); const i = o.querySelector('img'); i.src = url; i.alt = d.w + ' ' + d.g; o.dataset.ok = n + cs; }); };
    const bye = () => { if (!o.isConnected) return; done(); my++; if (url) URL.revokeObjectURL(url); o.remove(); removeEventListener('keydown', key); }, key = e => { if (e.key === 'Escape') bye(); }; addEventListener('keydown', key);
    o.onclick = e => { const b = e.target.closest('button'); if (e.target === o || b && b.className === 'x') return bye(); if (!b) return;
      if (b.className === 'p' && n > 1) { n--; run(); } else if (b.className === 'nx' && n < 30) { n++; run(); } else if (b.dataset.s) { cs = b.dataset.s; run(); }
      else if (b.className === 'g' && blob) { const f = new File([blob], 'trtel-ramadan-' + n + '.png', { type: 'image/png' }), N = navigator;
        if (N.canShare && N.canShare({ files: [f] })) return N.share({ files: [f], title: T.dayOf.replace('{n}', n).replace('{y}', R.now().y), text: 'www.Trtel.Vip' }).catch(() => {});
        const l = document.createElement('a'); l.href = url; l.download = f.name; l.click(); } };
    const done = R.over(bye); run();
  }
  window.RamCal = { open, share, card, data };
})();
