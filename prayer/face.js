/* أشكال ساعة ترتيل الستة (2026-12-29)، كود واحد لكل صفحات الموقع، وتنسيقها face.css:
   1 أرقام مع الثواني، 2 أرقام، 3 عقارب، 4 حلقة تمتلئ مع الثواني، 5 بطاقات، 6 بطاقات مع الثواني.
   TrtelFace(العنصر، الشكل، الوقت، نص الوقت كما يُعرض، المنطقة الزمنية): تُستدعى كل ثانية، ولا يُرسم من جديد إلا ما تغيّر. */
window.TrtelFace = (() => {
  'use strict';
  const RING = 2 * Math.PI * 47, esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  const hand = (c, y, w) => `<line class="${c}" x1="50" y1="50" x2="50" y2="${y}" stroke-width="${w}"/>`;
  const F = (el, k, now, text, tz) => {
    const s = new Date(now).getSeconds(), key = k + '|' + text;
    if (el.dataset.k !== key) {
      el.dataset.k = key; el.className = 'fc fc' + k;
      const n = (text.match(/\d+\D\d+/) || [text])[0], rest = text.replace(n, '').trim(), sec = '<i class="fs"></i>';
      if (k === 3) {
        const [h, m] = new Intl.DateTimeFormat('en-GB-u-nu-latn', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: tz || undefined }).format(now).split(':').map(Number);
        let p = ''; for (let i = 0; i < 12; i++) p += `<line class="${i % 3 ? 'm' : 'h'}" x1="50" y1="4" x2="50" y2="${i % 3 ? 9 : 13}" transform="rotate(${i * 30} 50 50)"/>`;
        el.innerHTML = `<svg viewBox="0 0 100 100" role="img" aria-label="${esc(text)}">${p}<g transform="rotate(${h % 12 * 30 + m / 2} 50 50)">${hand('hh', 25, 5)}</g><g transform="rotate(${m * 6} 50 50)">${hand('mh', 12, 3.2)}</g>${hand('sh', 9, 1.2)}<circle cx="50" cy="50" r="3"/></svg>`;
      } else if (k === 4) el.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47"/><circle class="sr" cx="50" cy="50" r="47" transform="rotate(-90 50 50)"/></svg><span><bdi dir="ltr">${esc(n)}</bdi><small>${esc(rest)}</small></span>`;
      else if (k > 4) el.innerHTML = `<bdi dir="ltr">${n.split(/\D/).map(x => `<i>${x}</i>`).join('')}${k === 6 ? sec : ''}</bdi><small>${esc(rest)}</small>`;
      else el.innerHTML = esc(text).replace(/\d+\D\d+/, `<bdi dir="ltr">$&${k === 1 ? sec : ''}</bdi>`);
    }
    const q = c => el.querySelector(c);
    if (k === 1 || k === 6) q('.fs').textContent = (k === 1 ? ':' : '') + String(s).padStart(2, '0');
    else if (k === 3) q('.sh').setAttribute('transform', `rotate(${s * 6} 50 50)`);
    else if (k === 4) q('.sr').style.strokeDasharray = RING * s / 60 + ' ' + RING;
  };
  F.ALL = [1, 2, 3, 4, 5, 6];
  return F;
})();
