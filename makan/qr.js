/* رمز QR على الجهاز بلا خدمة خارجية (2026-12-28): بايتات، تصحيح L، الإصدارات 2 إلى 5 (كتلة واحدة، حتى 106 بايت). يعيد مصفوفة صفوف من 0 و1. */
window.QR = function (text) {
  const d = new TextEncoder().encode(text), V = [[2, 34, 10], [3, 55, 15], [4, 80, 20], [5, 108, 26]].find(v => d.length <= v[1] - 2);
  if (!V) return null;
  const [ver, DC, EC] = V, n = 17 + 4 * ver;
  // البيانات: النوع 0100 ثم الطول ثم البايتات ثم الحشو
  const cw = []; let bits = '0100' + d.length.toString(2).padStart(8, '0'); d.forEach(b => bits += b.toString(2).padStart(8, '0')); bits += '0000';
  for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).padEnd(8, '0'), 2));
  for (let p = 0xEC; cw.length < DC; p ^= 0xFD) cw.push(p);
  // ريد سولومون على GF(256)
  const E = [], L = []; for (let i = 0, x = 1; i < 255; i++) { E[i] = x; L[x] = i; x <<= 1; if (x > 255) x ^= 0x11D; }
  const mul = (a, b) => a && b ? E[(L[a] + L[b]) % 255] : 0;
  let g = [1]; for (let i = 0; i < EC; i++) { const h = [...g, 0]; g.forEach((c, j) => h[j + 1] ^= mul(c, E[i])); g = h; }
  const r = [...cw, ...Array(EC).fill(0)]; for (let i = 0; i < DC; i++) { const f = r[i]; g.forEach((c, j) => r[i + j] ^= mul(c, f)); }
  const all = [...cw, ...r.slice(DC)].map(b => b.toString(2).padStart(8, '0')).join('') + '0000000';
  // الأنماط الثابتة
  const M = Array.from({ length: n }, () => Array(n).fill(null)), set = (y, x, v) => { if (y >= 0 && x >= 0 && y < n && x < n) M[y][x] = v; };
  [[0, 0], [0, n - 7], [n - 7, 0]].forEach(([Y, X]) => { for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) { const k = Math.max(Math.abs(y - 3), Math.abs(x - 3)); set(Y + y, X + x, k < 2 || k === 3 ? 1 : 0); } });
  for (let i = 8; i < n - 8; i++) M[6][i] = M[i][6] = 1 - i % 2;
  const a = n - 7; for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) M[a + y][a + x] = Math.max(Math.abs(y), Math.abs(x)) === 1 ? 0 : 1;
  // معلومات الصيغة (L) بكل قناع
  const fmt = m => { const v = 8 | m; let q = v << 10; for (let i = 14; i > 9; i--) if (q >> i & 1) q ^= 0x537 << (i - 10); return (v << 10 | q) ^ 0x5412; };
  const format = (T, m) => { const f = fmt(m), b = i => f >> i & 1;
    for (let i = 0; i < 15; i++) { T[i < 6 ? i : i < 8 ? i + 1 : n - 15 + i][8] = b(i); T[8][i < 8 ? n - 1 - i : i === 8 ? 7 : 14 - i] = b(i); } T[n - 8][8] = 1; };
  format(M, 0);   // حجز الأماكن
  const MASK = [(y, x) => (y + x) % 2, y => y % 2, (y, x) => x % 3, (y, x) => (y + x) % 3, (y, x) => ((y >> 1) + Math.floor(x / 3)) % 2, (y, x) => y * x % 2 + y * x % 3, (y, x) => (y * x % 2 + y * x % 3) % 2, (y, x) => ((y + x) % 2 + y * x % 3) % 2];
  let best, low = 1e9;
  MASK.forEach((mk, m) => {
    const T = M.map(q => q.slice()); let k = 0, up = true;
    for (let x = n - 1; x > 0; x -= 2) { if (x === 6) x--; for (let i = 0; i < n; i++) { const y = up ? n - 1 - i : i; for (const c of [x, x - 1]) if (M[y][c] === null) T[y][c] = +all[k++] ^ (mk(y, c) ? 0 : 1); } up = !up; }
    format(T, m);
    let s = 0; const lines = [...T, ...T.map((_, i) => T.map(q => q[i]))].map(q => q.join(''));
    lines.forEach(q => { (q.match(/0{5,}|1{5,}/g) || []).forEach(z => s += z.length - 2); s += 40 * (q.match(/(?=10111010000|00001011101)/g) || []).length; });
    for (let y = 1; y < n; y++) for (let x = 1; x < n; x++) if (T[y][x] === T[y - 1][x] && T[y][x] === T[y][x - 1] && T[y][x] === T[y - 1][x - 1]) s += 3;
    s += Math.floor(Math.abs(T.flat().filter(Boolean).length * 20 / n / n - 10)) * 10;
    if (s < low) { low = s; best = T; }
  });
  return best;
};
