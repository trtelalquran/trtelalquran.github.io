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

  const P = {
    // قيام: اليد اليمنى على اليسرى على الصدر
    qiyam: () => wrap(limb('M104 60 L104 118', 30) + limb('M104 118 L102 180', 18) + limb('M98 182 L84 182', 10) +
      limb('M104 66 L92 88 L80 84', 12) + head(102, 36)),
    // تكبير: اليدان حذو الأذنين
    takbir: () => wrap(limb('M104 60 L104 118', 30) + limb('M104 118 L102 180', 18) + limb('M98 182 L84 182', 10) +
      limb('M100 66 L84 66 L80 40', 12) + head(104, 36)),
    // اعتدال: اليدان مرسلتان
    itidal: () => wrap(limb('M104 60 L104 118', 30) + limb('M104 118 L102 180', 18) + limb('M98 182 L84 182', 10) +
      limb('M104 66 L100 114', 12) + head(102, 36)),
    // ركوع: الظهر مستوٍ واليدان على الركبتين
    ruku: () => wrap(limb('M130 108 L128 180', 18) + limb('M124 182 L110 182', 10) + limb('M132 104 L70 104', 30) +
      limb('M80 108 L120 142', 12) + head(52, 104)),
    // سجود: الجبهة والكفان والركبتان وأطراف القدمين على الأرض
    sujud: () => wrap(limb('M110 178 L146 178', 16) + limb('M146 176 L158 168', 10) + limb('M112 176 L130 140', 18) +
      limb('M132 136 L84 160', 28) + limb('M86 160 L68 178 L56 178', 12) + head(66, 168)),
    // جلوس بين السجدتين: افتراش، واليدان على الفخذين
    julus: () => wrap(limb('M80 178 L132 178', 16) + limb('M132 176 L146 176', 10) + limb('M128 160 L82 164', 18) +
      limb('M128 160 L124 100', 30) + limb('M120 108 L96 152 L82 156', 12) + head(122, 76)),
    // تشهد: كالجلوس مع الإشارة بالسبابة
    tashahhud: () => wrap(limb('M80 178 L132 178', 16) + limb('M132 176 L146 176', 10) + limb('M128 160 L82 164', 18) +
      limb('M128 160 L124 100', 30) + limb('M120 108 L96 152 L84 148', 12) + limb('M84 148 L76 140', 5) + head(122, 76)),
    // تسليم: الالتفات يمينًا ويسارًا
    taslim: () => wrap(limb('M80 178 L132 178', 16) + limb('M132 176 L146 176', 10) + limb('M128 160 L82 164', 18) +
      limb('M128 160 L124 100', 30) + limb('M120 108 L96 152 L82 156', 12) + head(122, 76),
      '<path class="accent" d="M92 60 Q122 38 152 60" fill="none" stroke-width="5" stroke-linecap="round"/><path class="accent" d="M146 50 L154 62 L140 64" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path class="accent" d="M100 50 L90 62 L104 64" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>')
  };

  // الوضوء: صورة أمامية، والعضو المغسول بلون مميز مع قطرات ماء
  const drop = (x, y) => `<path class="water" d="M${x} ${y} q-7 10 0 14 q7 -4 0 -14z"/>`;
  function front(hl, drops) {
    const c = (p) => (hl.indexOf(p) >= 0 ? 'hl' : 'body');
    const L = (p, d, w) => `<path class="${c(p)}" d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    return `<svg viewBox="0 0 200 200" role="img" aria-hidden="true">` +
      L('torso', 'M100 62 L100 118', 40) +
      L('legs', 'M90 120 L88 168', 16) + L('legs', 'M110 120 L112 168', 16) +
      L('feet', 'M88 172 L80 180', 14) + L('feet', 'M112 172 L120 180', 14) +
      L('upper', 'M82 66 L66 100', 13) + L('upper', 'M118 66 L134 100', 13) +
      // الذراع: التمييز من المرفق إلى اليد فقط، لا من الكتف (ملاحظة المالك 2026-12-25)
      L('arms', 'M73 85 L66 100', 13) + L('arms', 'M127 85 L134 100', 13) +
      L('hands', 'M66 104 L62 120', 13) + L('hands', 'M134 104 L138 120', 13) +
      `<circle class="${c('face')}" cx="100" cy="34" r="${KID ? 24 : 20}"/>` + (KID && hl.indexOf('top') < 0 ? cap(100, 30, 24) : '') + stars() +
      (hl.indexOf('top') >= 0 ? '<path class="hl" d="M80 30 A20 20 0 0 1 120 30 Z"/>' : '') +
      (hl.indexOf('ears') >= 0 ? '<circle class="hl" cx="79" cy="36" r="6"/><circle class="hl" cx="121" cy="36" r="6"/>' : '') +
      (hl.indexOf('mouth') >= 0 ? '<ellipse class="hl2" cx="100" cy="44" rx="8" ry="4"/><ellipse class="hl2" cx="100" cy="35" rx="4" ry="3"/>' : '') +
      (drops || []).map((p) => drop(p[0], p[1])).join('') + '</svg>';
  }
  const W = {
    'w-niyyah': () => `<svg viewBox="0 0 200 200" role="img" aria-hidden="true"><path class="water" d="M100 30 q-46 62 0 120 q46 -58 0 -120z"/><path class="shine" d="M84 110 q0 18 16 26" fill="none" stroke-width="6" stroke-linecap="round"/></svg>`,
    'w-hands': () => front(['hands'], [[52, 126], [148, 126], [60, 146]]),
    'w-mouth': () => front(['mouth'], [[82, 50], [118, 50]]),
    'w-face': () => front(['face'], [[70, 20], [130, 20], [100, 64]]),
    'w-arms': () => front(['arms', 'hands'], [[52, 86], [148, 86]]),
    'w-head': () => front(['top', 'ears'], [[100, 2]]),
    'w-feet': () => front(['feet'], [[70, 168], [130, 168]])
  };

  // الرسوم المتحركة (اعتمدها المالك 2026-12-25): الحالة بلا حركة هي الرسمة الثابتة نفسها، فمن أوقف الحركة في جهازه يراها كما كانت.
  // كل عنصر يأخذ تأخيره من ‎--d ومدته من ‎--t (style.css: ‎.mo-*).
  const st = (o) => ` style="${Object.keys(o).map((k) => `--${k}:${o[k]}`).join(';')}"`;
  const num = (n, d) => `<g class="mo-n"${st({ d: d + 's' })}><circle class="hl" cx="166" cy="34" r="15" stroke="none"/><text x="166" y="41" text-anchor="middle">${n}</text></g>`;
  const M = {
    // غسل اليدين إلى المرفقين: لقطة مقرّبة، اليمنى ثم اليسرى (حديث عثمان 3313)، واللون يمتد من الأصابع إلى المرفق ثلاثًا. الرسم مواجه للناظر فيمناه عن يسار الصورة.
    'w-arms': () => {
      const B = (d, w) => `<path class="body" d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
      const arm = (m, t0) => {
        const x = (v) => (m ? 200 - v : v);
        return `<g class="mo-lift"${st({ o: `${x(82)}px 66px`, r: (m ? -20 : 20) + 'deg', d: t0 + 's' })}>` +
          B(`M${x(82)} 66 L${x(66)} 100`, 13) + B(`M${x(66)} 104 L${x(62)} 120`, 13) +
          `<path class="hl mo-sweep" pathLength="1" d="M${x(62)} 120 L${x(66)} 102 L${x(73)} 85" fill="none" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"${st({ d: t0 + .3 + 's' })}/></g>` +
          [[46, 112, 0], [60, 98, .2]].map((q) => `<g class="mo-drop"${st({ d: t0 + .3 + q[2] + 's' })}>${drop(x(q[0]), q[1])}</g>`).join('') +
          [1, 2, 3].map((n, i) => num(n, t0 + .3 + i * .9)).join('');
      };
      const a = arm(false, .6), b = arm(true, 3.9), cut = (h) => { const i = h.indexOf('<g class="mo-drop"'), j = h.indexOf('<g class="mo-n"'); return [h.slice(0, i), h.slice(i, j), h.slice(j)]; };
      const A = cut(a), Bq = cut(b);
      return `<svg viewBox="0 0 200 200" role="img" aria-hidden="true" class="mo"><g class="mo-zoom"${st({ t: '7.8s' })}>` +
        B('M100 62 L100 118', 40) + B('M90 120 L88 168', 16) + B('M110 120 L112 168', 16) + B('M88 172 L80 180', 14) + B('M112 172 L120 180', 14) +
        A[0] + Bq[0] +
        `<circle class="body" cx="100" cy="34" r="${KID ? 24 : 20}"/>` + (KID ? cap(100, 30, 24) : '') + stars() +
        A[1] + Bq[1] + `<g class="mo-end"${st({ d: '7.3s' })}>${drop(52, 86)}${drop(148, 86)}</g></g>` + A[2] + Bq[2] + '</svg>';
    }
  };

  // kid: يفرض رسم الصغار أو الكبار (لشاشة الاختيار)، وبدونه يتبع القسم المختار
  window.Figures = { draw: (k, kid) => { KID = kid === undefined ? document.documentElement.classList.contains('kid') : !!kid; return (P[k] || W[k] || P.qiyam)(); } };
  // الرسمة المتحركة إن وُجدت للخطوة، وإلا فارغ فتُرسم الثابتة
  window.Figures.motion = (k) => { KID = document.documentElement.classList.contains('kid'); return M[k] ? M[k]() : ''; };
})();
