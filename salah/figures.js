// رسوم توضيحية بسيطة بلا وجوه (2026-12-21). كل رسم SVG داخل مربع 200×200، والمصلي متجه لليسار.
(function () {
  const S = 'class="body"';
  const limb = (d, w) => `<path ${S} d="${d}" fill="none" stroke-width="${w || 16}" stroke-linecap="round" stroke-linejoin="round"/>`;
  // قسم الصغار (2026-12-23): الهيئات نفسها بلا وجوه، برأس أكبر وطاقية وألوان مبهجة ونجوم حولها
  let KID = false;
  const cap = (x, y, r) => `<path class="cap" d="M${x - r} ${y - 3} A${r} ${r} 0 0 1 ${x + r} ${y - 3} Z"/>`;
  const star = (x, y, s) => `<path class="star" transform="translate(${x} ${y}) scale(${s})" d="M0 -10 L2.9 -3.1 L10 -3.1 L4.3 1.6 L6.2 9 L0 4.6 L-6.2 9 L-4.3 1.6 L-10 -3.1 L-2.9 -3.1 Z"/>`;
  const stars = () => (KID ? star(26, 30, 1.1) + star(174, 44, .8) + star(164, 18, .5) : '');
  const head = (x, y) => (KID ? `<circle class="head" cx="${x}" cy="${y}" r="19"/>` + cap(x, y, 19) : `<circle class="head" cx="${x}" cy="${y}" r="15"/>`);
  const ground = '<line class="ground" x1="18" y1="186" x2="182" y2="186" stroke-width="3" stroke-linecap="round"/>';
  const mat = '<rect class="mat" x="22" y="183" width="156" height="7" rx="3"/>';
  const wrap = (inner, extra) => `<svg viewBox="0 0 200 200" role="img" aria-hidden="true">${stars()}${mat}${inner}${extra || ''}</svg>`;

  // هيئات الصلاة على هيكل واحد (2026-12-26) حتى تنتقل الرسمة من هيئة إلى التي بعدها: كل هيئة نقاط للجذع والفخذ والساق والقدم والذراع والرأس.
  // t الجذع [أعلاه، الورك]، th الفخذ [الورك، الركبة]، sh الساق [الركبة، الكاحل]، f القدم، a الذراع [الكتف، المرفق، اليد]، h الرأس، fg السبابة.
  const stand = { tw: 30, th: [104, 118, 103, 149], sh: [103, 149, 102, 180], sw: 18, f: [98, 182, 84, 182] };
  // في الجلوس أصابع القدم على الأرض والعقب مرفوع (ملاحظة المالك 2026-12-26)
  const sit = { t: [124, 100, 128, 160], tw: 30, th: [128, 160, 82, 164], sh: [80, 178, 140, 174], sw: 16, f: [146, 166, 146, 180], h: [122, 76] };
  const K = {
    // قيام: اليد اليمنى على اليسرى على الصدر
    qiyam: Object.assign({}, stand, { t: [104, 60, 104, 118], a: [104, 66, 92, 88, 80, 84], h: [102, 36] }),
    // تكبير: اليدان حذو الأذنين، والذراع الأخرى ظاهرة أمامها ليتبين أن اليدين ترتفعان معًا (ملاحظة المالك 2026-12-26)
    takbir: Object.assign({}, stand, { t: [104, 60, 104, 118], a: [100, 66, 87, 68, 82, 42], b: [100, 66, 72, 65, 63, 40], h: [104, 36] }),
    // اعتدال: اليدان مرسلتان
    itidal: Object.assign({}, stand, { t: [104, 60, 104, 118], a: [104, 66, 102, 90, 100, 114], h: [102, 36] }),
    // ركوع: الظهر مستوٍ واليدان على الركبتين
    ruku: { t: [70, 104, 132, 104], tw: 30, th: [130, 108, 129, 144], sh: [129, 144, 128, 180], sw: 18, f: [124, 182, 110, 182], a: [80, 108, 100, 125, 120, 142], h: [52, 104] },
    // سجود: الجبهة والكفان والركبتان وأطراف القدمين على الأرض. أصابع القدمين على الأرض والعقبان مرفوعان، والكفان وحدهما على الأرض والذراعان مرفوعتان عنها (ملاحظة المالك 2026-12-26)
    sujud: { t: [88, 151, 132, 136], tw: 28, th: [130, 140, 119, 176], sh: [117, 178, 148, 172], sw: 16, f: [152, 164, 152, 180], a: [90, 154, 102, 161, 90, 177, 80, 180], h: [66, 168] },
    // جلوس بين السجدتين: افتراش، واليدان على الفخذين
    julus: Object.assign({}, sit, { a: [120, 108, 96, 152, 82, 156] }),
    // تشهد: كالجلوس مع الإشارة بالسبابة
    tashahhud: Object.assign({}, sit, { a: [120, 108, 96, 152, 84, 148], fg: [84, 148, 76, 140] }),
    // تسليم: الالتفات يمينًا ويسارًا
    taslim: Object.assign({}, sit, { a: [120, 108, 96, 152, 82, 156], x: true })
  };
  const arrows = '<path class="accent" d="M92 60 Q122 38 152 60" fill="none" stroke-width="5" stroke-linecap="round"/><path class="accent" d="M146 50 L154 62 L140 64" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path class="accent" d="M100 50 L90 62 L104 64" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>';
  const pts = (q) => 'M' + q[0] + ' ' + q[1] + q.slice(2).reduce((o, v, i) => o + (i % 2 ? ' ' + v : ' L' + v), '');
  // قطع الهيئة بترتيب واحد: الذراع أربع نقاط (الكتف، المرفق، الرسغ، أطراف الأصابع) تُكمَّل بتكرار الأخيرة، والذراع الثانية b خلف الأولى إن لم تُذكر
  const parts = (q) => { const a4 = (a) => a.concat(a.slice(-2), a.slice(-2)).slice(0, 8), hd = q.a.slice(-2); return [[q.sh, q.sw], [q.f, 10], [q.th, 18], [q.t, q.tw], [a4(q.b || q.a), 12], [a4(q.a), 12], [q.fg || hd.concat(hd), 5]]; };
  const pose = (k) => { const q = K[k]; return wrap(parts(q).slice(0, q.fg ? 7 : 6).map((x) => limb(pts(x[0]), x[1])).join('') + head(q.h[0], q.h[1]), q.x ? arrows : ''); };
  const P = {}; Object.keys(K).forEach((k) => { P[k] = () => pose(k); });
  // الانتقال من هيئة إلى التي بعدها: كل قطعة تنتقل من موضعها في الأولى إلى موضعها في الثانية، والرسمة بلا حركة هي الهيئة الثانية نفسها.
  // هيئة عابرة بين القيام والأرض (جاثيًا على الركبتين) حتى لا يبدو المصلي طائرًا في الانتقال؛ لا تُعرض وحدها.
  const KNEEL = { t: [118, 88, 122, 146], tw: 30, th: [122, 146, 119, 176], sh: [117, 178, 148, 172], sw: 16, f: [152, 164, 152, 180], a: [118, 94, 110, 116, 104, 138], h: [116, 64] };
  const up = (q) => q.sw === 18;
  const move = (from, to) => {
    const A = K[from], Z = K[to]; if (!A || !Z || from === to || (A.t === Z.t && A.a.join() === Z.a.join() && !A.b === !Z.b && !A.fg === !Z.fg && !Z.x)) return '';
    const via = up(A) !== up(Z), seq = via ? [A, KNEEL, Z] : [A, Z], T = via ? 2.6 : 1.9;
    const tm = via ? 'keyTimes="0;.15;.58;1" keySplines="0 0 1 1;.42 0 .58 1;.42 0 .58 1"' : 'keyTimes="0;.21;1" keySplines="0 0 1 1;.42 0 .58 1"';
    const an = (tag, attr, v) => (v.every((x) => String(x) === String(v[0])) ? '' : `<${tag} attributeName="${attr}" dur="${T}s" fill="freeze" calcMode="spline" ${tm} values="${[v[0]].concat(v).join(';')}"/>`);
    const ps = seq.map(parts);
    const body = ps[ps.length - 1].map((x, i) => `<path ${S} d="${pts(x[0])}" fill="none" stroke-width="${x[1]}" stroke-linecap="round" stroke-linejoin="round">${an('animate', 'd', ps.map((q) => pts(q[i][0])))}${an('animate', 'stroke-width', ps.map((q) => q[i][1]))}</path>`).join('');
    const hd = `<g>${an('animateTransform', 'transform" type="translate', seq.map((q) => `${q.h[0] - Z.h[0]} ${q.h[1] - Z.h[1]}`))}${head(Z.h[0], Z.h[1])}</g>`;
    const ar = Z.x ? `<g>${A.x ? '' : '<animate attributeName="opacity" dur="2.500s" fill="freeze" keyTimes="0;.76;1" values="0;0;1"/>'}${arrows}</g>` : '';
    return `<svg viewBox="0 0 200 200" role="img" aria-hidden="true" class="mo">${stars()}${mat}${body}${hd}${ar}</svg>`;
  };

  // الوضوء: صورة أمامية، والعضو المغسول بلون مميز مع قطرات ماء
  const drop = (x, y) => `<path class="water" d="M${x} ${y} q-7 10 0 14 q7 -4 0 -14z"/>`;
  // المسح يُميَّز بخطوط مائلة لا بلون كامل، ليتبين أنه مسح لا غسل (ملاحظة المالك 2026-12-26)
  const HATCH = '<defs><pattern id="wipe" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path class="hl" fill="none" stroke-width="2.4" d="M2.5 0 L2.5 5"/></pattern></defs>';
  const wiped = (d) => `<path style="fill:var(--body,#b3a583)" d="${d}"/><path fill="url(#wipe)" d="${d}"/><path class="hl" fill="none" stroke-width="1.6" stroke-linejoin="round" d="${d}"/>`;
  const wipeTop = () => HATCH + wiped('M80 30 A20 20 0 0 1 120 30 Z');
  // الأذن نصف دائرة مخططة كلها، ليتبين مسح داخلها وخلفها (ملاحظة المالك 2026-12-26)
  const wipeEars = () => wiped('M82.500 31.500 A10 7.500 0 0 0 82.500 46.500 Z') + wiped('M117.500 31.500 A10 7.500 0 0 1 117.500 46.500 Z');
  function front(hl, drops) {
    const c = (p) => (hl.indexOf(p) >= 0 ? 'hl' : 'body');
    const L = (p, d, w) => `<path class="${c(p)}" d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    return `<svg viewBox="0 0 200 200" role="img" aria-hidden="true">` +
      L('torso', 'M100 62 L100 118', 40) +
      L('legs', 'M90 120 L88 168', 16) + L('legs', 'M110 120 L112 168', 16) +
      L('feet', 'M88 172 L80 180', 14) + L('feet', 'M112 172 L120 180', 14) +
      L('upper', 'M82 66 L66 100', 13) + L('upper', 'M118 66 L134 100', 13) +
      // الذراع: التمييز من المرفق إلى أطراف الأصابع، والملوّن أطول قليلًا من الباقي إلى الكتف؛ والكف هو طرف اليد فقط (ملاحظات المالك 2026-12-26)
      L('arms', 'M71 90 L66 100 L66 104 L62 120', 13) + L('arms', 'M129 90 L134 100 L134 104 L138 120', 13) +
      L('hands', 'M63.200 115 L62 120', 13) + L('hands', 'M136.800 115 L138 120', 13) +
      `<circle class="${c('face')}" cx="100" cy="34" r="${KID ? 24 : 20}"/>` + (KID && hl.indexOf('top') < 0 ? cap(100, 30, 24) : '') + stars() +
      (hl.indexOf('top') >= 0 ? wipeTop() : '') +
      (hl.indexOf('ears') >= 0 ? wipeEars() : '') +
      (hl.indexOf('mouth') >= 0 ? '<ellipse class="hl2" cx="100" cy="44" rx="8" ry="4"/><ellipse class="hl2" cx="100" cy="35" rx="4" ry="3"/>' : '') +
      (drops || []).map((p) => drop(p[0], p[1])).join('') + '</svg>';
  }
  const W = {
    'w-niyyah': () => `<svg viewBox="0 0 200 200" role="img" aria-hidden="true"><path class="water" d="M100 30 q-46 62 0 120 q46 -58 0 -120z"/><path class="shine" d="M84 110 q0 18 16 26" fill="none" stroke-width="6" stroke-linecap="round"/></svg>`,
    'w-hands': () => front(['hands'], [[52, 126], [148, 126], [60, 146]]),
    'w-mouth': () => front(['mouth'], [[82, 50], [118, 50]]),
    'w-face': () => front(['face'], [[70, 20], [130, 20], [100, 64]]),
    'w-arms': () => front(['arms'], [[52, 86], [148, 86]]),
    'w-head': () => front(['top', 'ears'], [[100, 2]]),
    'w-feet': () => front(['feet'], [[70, 168], [130, 168]])
  };

  // الرسوم المتحركة (اعتمدها المالك 2026-12-25): الحالة بلا حركة هي الرسمة الثابتة نفسها، فمن أوقف الحركة في جهازه يراها كما كانت.
  // كل عنصر يأخذ تأخيره من ‎--d ومدته من ‎--t (style.css: ‎.mo-*).
  const st = (o) => ` style="${Object.keys(o).map((k) => `--${k}:${o[k]}`).join(';')}"`;
  const num = (n, d) => `<g class="mo-n"${st({ d: d + 's' })}><circle class="hl" cx="166" cy="34" r="15" stroke="none"/><text x="166" y="41" text-anchor="middle">${n}</text></g>`;
  const M = {
    // غسل اليدين إلى المرفقين: لقطة مقرّبة، اليمنى ثم اليسرى (حديث عثمان 3313)، واللون يمتد من الأصابع إلى المرفق ثلاثًا. الرسم مواجه للناظر فيمناه عن يسار الصورة.
    'w-arms': (t) => {
      const B = (d, w) => `<path class="body" d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
      const arm = (m, t0) => {
        const x = (v) => (m ? 200 - v : v);
        return `<g class="mo-lift"${st({ o: `${x(82)}px 66px`, r: (m ? -20 : 20) + 'deg', d: t0 + 's' })}>` +
          B(`M${x(82)} 66 L${x(66)} 100`, 13) + B(`M${x(66)} 104 L${x(62)} 120`, 13) +
          `<path class="hl mo-sweep" pathLength="1" d="M${x(62)} 120 L${x(66)} 104 L${x(66)} 100 L${x(71)} 90" fill="none" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"${st({ d: t0 + .3 + 's' })}/></g>` +
          [[46, 112, 0], [60, 98, .2]].map((q) => `<g class="mo-drop"${st({ d: t0 + .3 + q[2] + 's' })}>${drop(x(q[0]), q[1])}</g>`).join('') +
          [1, 2, 3].map((n, i) => num(n, t0 + .3 + i * .9)).join('');
      };
      const a = arm(false, .6), b = arm(true, 3.9), cut = (h) => { const i = h.indexOf('<g class="mo-drop"'), j = h.indexOf('<g class="mo-n"'); return [h.slice(0, i), h.slice(i, j), h.slice(j)]; };
      const A = cut(a), Bq = cut(b);
      return `<svg viewBox="0 0 200 200" role="img" aria-hidden="true" class="mo"><g class="mo-zoom"${st({ t: '7.8s' })}>` +
        B('M100 62 L100 118', 40) + B('M90 120 L88 168', 16) + B('M110 120 L112 168', 16) + B('M88 172 L80 180', 14) + B('M112 172 L120 180', 14) +
        A[0] + Bq[0] +
        `<circle class="body" cx="100" cy="34" r="${KID ? 24 : 20}"/>` + (KID ? cap(100, 30, 24) : '') + stars() +
        A[1] + Bq[1] +
        // الماء يبقى على اليمنى حين تبدأ اليسرى ليتضح أنها بعدها (ملاحظة المالك 2026-12-26)
        `<g class="mo-end"${st({ d: '3.6s' })}>${drop(52, 86)}</g><g class="mo-end"${st({ d: '7.3s' })}>${drop(148, 86)}</g></g>` +
        // كلمة «اليمين» صغيرة بجانب اليد الأولى ما دامت تُغسل
        (t && t.right ? `<text class="mo-lab" x="33" y="60" text-anchor="middle"${st({ d: '.6s' })}>${String(t.right).replace(/[<&]/g, '')}</text>` : '') +
        A[2] + Bq[2] + '</svg>';
    }
  };

  // بقية خطوات الوضوء على نمط العينة المعتمدة (المالك 2026-12-26). لكل رسمة خطها الزمني: tl يولّد ‎@keyframes خاصة بها داخل الرسمة نفسها.
  let KF = '', kn = 0, key = '';
  const tl = (T, stops) => { const n = `mk-${key}-${++kn}`; KF += `@keyframes ${n}{${stops.map((q) => `${+(q[0] / T * 100).toFixed(2)}%{${q[1]}}`).join('')}}`; return `animation:${n} ${T}s backwards`; };
  const B = (d, w, c) => `<path class="${c || 'body'}" d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const X = (m, v) => (m ? 200 - v : v);
  const deg = (v) => Math.atan2(v[1], v[0]) * 180 / Math.PI;
  // تحويل يأخذ القطعة من (a → b) إلى (c → d): إزاحة ثم دوران ثم تمدد على محورها. الأصل transform-origin عند a.
  const seg = (a, b, c, d) => {
    const v0 = [b[0] - a[0], b[1] - a[1]], v1 = [d[0] - c[0], d[1] - c[1]], f = deg(v0) - 90;
    let r = deg(v1) - deg(v0); if (r > 180) r -= 360; if (r < -180) r += 360;
    return `transform:translate(${(c[0] - a[0]).toFixed(1)}px,${(c[1] - a[1]).toFixed(1)}px) rotate(${r.toFixed(1)}deg) rotate(${f.toFixed(1)}deg) scaleY(${(Math.hypot(v1[0], v1[1]) / Math.hypot(v0[0], v0[1])).toFixed(3)}) rotate(${(-f).toFixed(1)}deg)`;
  };
  // ذراع متحركة من قطعتين (عضد وساعد): stops = [[الثانية، [[مرفق], [يد]] أو null للوضع المرسل]] بإحداثيات الذراع التي عن يسار الصورة.
  // inner يُرسم فوق الساعد ويتحرك معه. حدّ بلون الخلفية يفصل الذراع عن الجسم ما دامت مرفوعة، ويختفي في الوضع المرسل فتبقى الرسمة الثابتة كما هي.
  const arm = (m, T, stops, inner, vis) => {
    const P = (q) => [X(m, q[0]), q[1]], S = P([82, 66]), E = P([66, 100]), E2 = P([66, 102]), H = P([62, 120]);
    const up = `M${S[0]} 66 L${E[0]} 100`, fo = `M${E[0]} 104 L${H[0]} 120`;
    const halo = tl(T, stops.map((q) => [q[0], `opacity:${q[1] ? 1 : 0}`]));
    const out = `<g style="transform-origin:${S[0]}px 66px;${tl(T, stops.map((q) => [q[0], seg(S, E, S, q[1] ? P(q[1][0]) : E)]))}"><g class="mo-halo" style="${halo}">${B(up, 17, 'gap')}</g>${B(up, 13)}</g>` +
      `<g style="transform-origin:${E2[0]}px 102px;${tl(T, stops.map((q) => [q[0], seg(E2, H, q[1] ? P(q[1][0]) : E2, q[1] ? P(q[1][1]) : H)]))}"><g class="mo-halo" style="${halo}">${B(fo, 17, 'gap')}</g>${B(fo, 13)}${inner || ''}</g>`;
    // vis = [[الثانية، 0 أو 1]]: ظهور الذراع، ولنسخة خلف الرأس base = مخفية
    return vis ? `<g${vis.off ? ' class="mo-halo"' : ''} style="${tl(T, vis.map((q) => [q[0], `opacity:${q[1]}`]))}">${out}</g>` : out;
  };
  const still = (m) => B(`M${X(m, 82)} 66 L${X(m, 66)} 100`, 13) + B(`M${X(m, 66)} 104 L${X(m, 62)} 120`, 13);
  const lower = () => B('M100 62 L100 118', 40) + B('M90 120 L88 168', 16) + B('M110 120 L112 168', 16);
  const feet = () => B('M88 172 L80 180', 14) + B('M112 172 L120 180', 14);
  const zoom = (T, ox, oy, k, inner) => `<g style="transform-origin:${ox}px ${oy}px;${tl(T, [[0, 'transform:scale(1)'], [.6, `transform:scale(${k})`], [T - .6, `transform:scale(${k})`], [T, 'transform:scale(1)']])}">${inner}</g>`;
  const fall = (x, y, T, times) => `<g class="mo-drop" style="${tl(T, [].concat.apply([[0, 'opacity:0;transform:translateY(-6px)']], times.map((s) => [[s, 'opacity:0;transform:translateY(-6px)'], [s + .18, 'opacity:.9;transform:translateY(-1px)'], [s + .8, 'opacity:0;transform:translateY(18px)']])).concat([[T, 'opacity:0;transform:translateY(18px)']]))}">${drop(x, y)}</g>`;
  const end = (d, pts) => `<g class="mo-end"${st({ d: d + 's' })}>${pts.map((q) => drop(q[0], q[1])).join('')}</g>`;
  const svg = (inner) => `<svg viewBox="0 0 200 200" role="img" aria-hidden="true" class="mo"><style>${KF}</style>${inner}</svg>`;
  const lab = (t, x, y, d) => (t && t.right ? `<text class="mo-lab" x="${x}" y="${y}" text-anchor="middle"${st({ d: d + 's' })}>${String(t.right).replace(/[<&]/g, '')}</text>` : '');
  const face = (c) => `<circle class="${c || 'body'}" cx="100" cy="34" r="${KID ? 24 : 20}"/>`;

  // النية والتسمية: بلا شخص، القطرة تظهر بهدوء
  M['w-niyyah'] = () => svg(
    `<path class="water" style="transform-origin:100px 100px;${tl(1.8, [[0, 'opacity:0;transform:scale(.5)'], [1, 'opacity:.9;transform:scale(1.05)'], [1.4, 'opacity:.9;transform:scale(1)']])}" d="M100 30 q-46 62 0 120 q46 -58 0 -120z"/>` +
    `<path class="shine" style="${tl(1.8, [[0, 'opacity:0'], [1.2, 'opacity:0'], [1.8, 'opacity:.7']])}" d="M84 110 q0 18 16 26" fill="none" stroke-width="6" stroke-linecap="round"/>`);

  // غسل الكفين: لقطة مقرّبة، الكفان يجتمعان والماء ينزل عليهما ثلاثًا
  M['w-hands'] = () => {
    const T = 4.7, a = (m) => arm(m, T, [[0, null], [.6, null], [1, [[70, 100], [96, 114]]], [3.7, [[70, 100], [96, 114]]], [4.1, null]],
      `<path class="hl mo-sweep" pathLength="1" d="M${X(m, 62)} 120 L${X(m, 63.2)} 115" fill="none" stroke-width="13" stroke-linecap="round"${st({ d: '1s' })}/>`);
    return svg(zoom(T, 100, 112, 1.7, lower() + feet() + face() + (KID ? cap(100, 30, 24) : '') + stars() + a(false) + a(true) +
      fall(93, 92, T, [1, 1.9, 2.8]) + fall(107, 96, T, [1.2, 2.1, 3]) + end(4.1, [[52, 126], [148, 126], [60, 146]])) +
      [1, 2, 3].map((n, i) => num(n, 1 + i * .9)).join(''));
  };

  // المضمضة والاستنشاق: اليمنى ترفع الماء إلى الفم ثم إلى الأنف ثلاثًا (اليمنى عن يسار الصورة)
  M['w-mouth'] = () => {
    const T = 6.2, low = [[68, 96], [86, 92]], S = [.9, 2.4, 3.9];
    const stops = [[0, null], [.5, null], [.9, low]];
    S.forEach((s) => stops.push([s + .35, [[70, 80], [95, 53]]], [s + .75, [[70, 80], [95, 53]]], [s + .95, [[70, 76], [96, 45]]], [s + 1.3, [[70, 76], [96, 45]]], [s + 1.5, low]));
    stops.push([5.9, null]);
    return svg(zoom(T, 100, 46, 2, lower() + feet() + still(true) + face() + (KID ? cap(100, 30, 24) : '') + stars() +
      '<ellipse class="hl2" cx="100" cy="44" rx="8" ry="4"/><ellipse class="hl2" cx="100" cy="35" rx="4" ry="3"/>' +
      arm(false, T, stops) + fall(104, 50, T, S.map((s) => s + .75)) + end(5.5, [[82, 50], [118, 50]])) +
      S.map((s, i) => num(i + 1, s + .3)).join(''));
  };

  // غسل الوجه: الكفان يرفعان الماء إلى الوجه فيتلوّن كله ثلاثًا
  M['w-face'] = () => {
    const T = 4.8, S = [1, 1.9, 2.8];
    const a = (m) => { const lo = [[72, 84], [90, 54]], q = [[0, null], [.5, null], [1, lo]]; S.forEach((s) => q.push([s + .45, [[70, 78], [88, 40]]], [s + .9, lo])); q.push([4.2, null]); return arm(m, T, q); };
    const wash = [[0, 'opacity:0'], [1, 'opacity:0']]; S.forEach((s) => wash.push([s + .1, 'opacity:.15'], [s + .5, 'opacity:1'], [s + .9, 'opacity:1']));
    return svg(zoom(T, 100, 40, 1.9, lower() + feet() + face() + `<g style="${tl(T, wash)}">${face('hl')}</g>` + (KID ? cap(100, 30, 24) : '') + stars() +
      a(false) + a(true) + fall(74, 36, T, S) + fall(126, 40, T, S.map((s) => s + .2)) + end(4.2, [[70, 20], [130, 20], [100, 64]])) +
      S.map((s, i) => num(i + 1, s)).join(''));
  };

  // مسح الرأس والأذنين: اليدان تمران على الرأس كله ثم الأذنين، مرة واحدة
  M['w-head'] = () => {
    // اليدان من مقدَّم الرأس إلى مؤخره ثم تعودان (ملاحظة المالك 2026-12-26): نسخة أمام الرأس وأخرى خلفه تتبادلان عند أعلاه
    const T = 5.9, mid = [[70, 90], [90, 70]], fr = [[62, 54], [91, 24]], top = [[60, 46], [94, 14]], nape = [[55, 38], [95, 48]], ear = [[64, 62], [80, 38]];
    const cut = (on, off) => { const v = [[0, on], [1.69, on], [1.7, off], [3.1, off], [3.11, on], [T, on]]; v.off = !on; return v; };
    const a = (m) => arm(m, T, [[0, null], [.5, null], [.8, mid], [1.2, fr], [1.7, top], [3.1, top], [3.6, fr], [4.1, ear], [4.7, ear], [5.2, null]], '', cut(1, 0));
    const b = (m) => arm(m, T, [[0, top], [1.7, top], [2.4, nape], [3.1, top], [T, top]], '', cut(0, 1));
    return svg(zoom(T, 100, 34, 1.9, b(false) + b(true) + lower() + feet() + face() + stars() +
      `<g style="${tl(T, [[0, 'opacity:0'], [1.2, 'opacity:0'], [3.1, 'opacity:1']])}">${wipeTop()}</g>` +
      `<g style="${tl(T, [[0, 'opacity:0'], [4, 'opacity:0'], [4.5, 'opacity:1']])}">${wipeEars()}</g>` +
      a(false) + a(true) + end(5.3, [[100, 2]])));
  };

  // غسل الرجلين إلى الكعبين: اليمنى ثم اليسرى، ثلاثًا لكل رجل، والماء يبقى على اليمنى حين تبدأ اليسرى
  M['w-feet'] = (t) => {
    const T = 7.8, foot = (m, t0) => B(`M${X(m, 88)} 172 L${X(m, 80)} 180`, 14) +
      `<path class="hl mo-sweep" pathLength="1" d="M${X(m, 80)} 180 L${X(m, 88)} 172" fill="none" stroke-width="14" stroke-linecap="round"${st({ d: t0 + .3 + 's' })}/>` +
      fall(X(m, 72), 156, T, [0, .9, 1.8].map((v) => t0 + .3 + v)) + fall(X(m, 86), 150, T, [0, .9, 1.8].map((v) => t0 + .5 + v));
    return svg(zoom(T, 100, 170, 1.9, lower() + still(false) + still(true) + face() + (KID ? cap(100, 30, 24) : '') + stars() +
      foot(false, .6) + foot(true, 3.9) + end(3.6, [[70, 168]]) + end(7.3, [[130, 168]])) +
      lab(t, 34, 142, .6) + [.6, 3.9].map((t0) => [1, 2, 3].map((n, i) => num(n, t0 + .3 + i * .9)).join('')).join(''));
  };

  // kid: يفرض رسم الصغار أو الكبار (لشاشة الاختيار)، وبدونه يتبع القسم المختار
  window.Figures = { draw: (k, kid) => { KID = kid === undefined ? document.documentElement.classList.contains('kid') : !!kid; return (P[k] || W[k] || P.qiyam)(); } };
  // الرسمة المتحركة إن وُجدت للخطوة، وإلا فارغ فتُرسم الثابتة
  // الانتقال بين هيئتين من هيئات الصلاة، وفارغ إن لم يكن بينهما انتقال أو أوقف المستخدم الحركة في جهازه
  window.Figures.move = (a, b) => { KID = document.documentElement.classList.contains('kid'); return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? '' : move(a, b); };
  window.Figures.motion = (k, t) => { KID = document.documentElement.classList.contains('kid'); KF = ''; kn = 0; key = k; return M[k] ? M[k](t) : ''; };
})();
