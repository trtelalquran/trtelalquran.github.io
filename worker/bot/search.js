/* فهرس البوت والبحث فيه (2026-12-28): دوال بلا شبكة ولا تخزين، يستعملها index.js وtest.mjs. */
import D from './data.json' with { type: 'json' };

export const guide = l => D.guide[l] || D.guide.en;
export const T = D.texts, AYAT = D.ayat, GROUPS = D.groups;
const LG = D.langs;

export function fnv(s) {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(s)) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
}

export const ITEMS = D.items.map(([id, g, r, d, p, key, note, year, who, sel, perf]) => ({ id, g, r, d, p, key, note, year, who, sel, perf: D.perf[perf] }));
export const BY_ID = new Map(ITEMS.map(i => [i.id, i]));
export const G_ITEMS = GROUPS.map(() => []);
ITEMS.forEach(i => G_ITEMS[i.g].push(i));
export const G_IDX = new Map(GROUPS.map((g, i) => [g.id, i]));
export const YEARS = GROUPS.map((g, i) => [g.y, i]).filter(x => x[0]).sort((a, b) => b[0] - a[0]);
/* القارئ الواحد قد يكون له مصحف وتلاوات: القائمة بالمجموعات كما في الموقع */
export const RECITERS = GROUPS.map((g, i) => i).filter(i => !GROUPS[i].y);
export const FULL = GROUPS.map((g, i) => i).filter(i => GROUPS[i].full);

/* ---------- اللغة والأسماء ---------- */
export const LANGS = { ar: 'العربية', en: 'English', fr: 'Français', es: 'Español', pt: 'Português', it: 'Italiano', de: 'Deutsch', nl: 'Nederlands', sv: 'Svenska', tr: 'Türkçe', az: 'Azərbaycanca', kk: 'Қазақша', uz: 'Oʻzbekcha', ru: 'Русский', uk: 'Українська', bg: 'Български', mk: 'Македонски', sr: 'Српски', bs: 'Bosanski', hr: 'Hrvatski', sq: 'Shqip', el: 'Ελληνικά', ro: 'Română', ur: 'اردو', fa: 'فارسی', ps: 'پښتو', he: 'עברית', hi: 'हिन्दी', bn: 'বাংলা', ta: 'தமிழ்', te: 'తెలుగు', ml: 'മലയാളം', id: 'Bahasa Indonesia', ms: 'Bahasa Melayu', tl: 'Filipino', vi: 'Tiếng Việt', th: 'ไทย', zh: '中文', ja: '日本語', ko: '한국어', sw: 'Kiswahili', ha: 'Hausa', so: 'Soomaali', am: 'አማርኛ' };
const base = code => { const b = String(code || '').toLowerCase().split(/[-_]/)[0]; return { fil: 'tl', iw: 'he', in: 'id', prs: 'fa' }[b] || b; };
/* لغة المستخدم إن كانت عندنا، وإلا فارغ */
export const ours = code => (LANGS[base(code)] ? base(code) : '');
export const langOf = code => (code ? ours(code) || D.fallback[base(code)] || 'en' : 'ar');
/* الأقرب لبلد كل لغة ليست عندنا، بالترتيب */
const NEAR = Object.fromEntries(`ca eu gl oc an ast:es fr pt it|co sc fur mt lmo:it fr es|br lb rm wa:fr de nl|fy af li:nl de|da no nb nn fi is fo se:sv de nl|et lv lt:ru sv de uk|be:ru uk|pl cs sk:uk de ru|hu:ro de sr hr|sl:hr it de bs|cnr:sr bs hr sq|ga cy gd kw:fr es|ka hy ab os:ru tr az fa|ku ckb kmr lrc:tr fa az|tk:uz tr ru fa|ky:kk uz ru|tg:uz fa ru|tt ba cv kbd ce av:ru kk tr|crh gag:tr uk ru ro|ug bo:zh kk uz|mn:ru zh kk|pa ks sd bal:ur hi ps fa|gu mr bho mai sa:hi ur|ne doi:hi bn ur|as or mni syl:bn hi|kn:te ta ml hi|si dv:ta ml hi|my:bn th zh|km lo:th vi|jv su ace min ban mad:id ms|ceb ilo hil war bik pam mdh mrw tsg ilp:tl ms id|yue wuu nan hak:zh vi|yo ig dag tw ak ee gaa kr:ha fr|ff wo bm mos dyu nqo ln kg lua sg:fr ha|rw rn lg luy luo ki kam ny yao sn tum bem st tn ts zu xh ss nd nr ve:sw fr so|mg:fr sw|om ti aa sid:am so sw|ber kab tzm shi rif zgh:fr es|yi:he de|arc syr:tr fa`
  .split('|').flatMap(x => { const [a, b] = x.split(':'); return a.split(' ').map(c => [c, b.split(' ')]); }));
export const langOrder = code => [...new Set(['ar', 'en', ...(NEAR[base(code)] || [D.fallback[base(code)]].filter(x => LANGS[x])), ...Object.keys(LANGS)])];
export function t(l, k, v = {}) {
  const s = (T[l] && T[l][k]) || (l === 'ar' ? T.ar[k] : T.en[k]) || k;
  return s.replace(/\{(\w+)\}/g, (m, n) => (n in v ? v[n] : m));
}
export const surah = (l, n) => (LG[l] ? LG[l].s : D.ar)[n - 1];
const recName = (l, n) => (LG[l] && LG[l].rec[n]) || n;
const hijri = (l, y) => (LG[l] ? LG[l].x.ah.replace('$1', y) : y + 'هـ');
export const reciter = (l, gi) => recName(l, GROUPS[gi].t);
export const comma = l => { const c = LG[l] ? LG[l].x.comma : '،'; return c + (/[、，]$/.test(c) || / $/.test(c) ? '' : ' '); };
export function groupName(l, gi) {
  const g = GROUPS[gi], x = LG[l] && LG[l].x;
  if (g.y) return (x ? x.tarawih : 'تراويح المسجد النبوي') + ' ' + hijri(l, g.y);
  if (g.id === 'mushaf-salah-al-budair-haramain') return recName(l, g.t) + ' - ' + (x ? x.haramain : g.s);
  // للقارئ مصحف وتلاوات متفرقة: يُميَّز المصحف
  const twin = GROUPS.some((o, i) => i !== gi && o.t === g.t && o.k !== g.k);
  return recName(l, g.t) + (twin && g.k === 'm' ? ' - ' + (LG[l] ? LG[l].mushaf : 'المصحف') : '');
}
function rangeName(l, [s, a, b]) {
  return surah(l, s) + (a === 1 && b === AYAT[s - 1] ? '' : a === b ? ' ' + a : ` ${a}-${b}`);
}
export function itemName(l, i) {
  const x = LG[l] && LG[l].x, r = i.r, sep = x ? x.comma : '،';
  let n;
  if (i.sel) n = (x ? x.sel.replace('$1', i.sel) : `مختارات من ${i.sel} سورة أولها`) + ' ' + rangeName(l, r[0]);
  else if (r.length > 3) n = rangeName(l, r[0]) + ' … ' + rangeName(l, r[r.length - 1]);
  else n = r.map(q => rangeName(l, q)).join(sep + (/[،,]$/.test(sep) ? ' ' : ''));
  /* الرواية تُذكر دائمًا إن لم تكن المشهورة، واسمها يبقى بالعربية */
  return n + (i.year ? ' (' + hijri(l, i.year) + ')' : '') + (i.note ? ' - ' + i.note : '');
}
export const whoName = (l, i) => (i.who ? i.who.split('، ').map(n => recName(l, n)).join(' - ') : groupName(l, i.g));

/* ---------- البحث ---------- */
export const norm = s => String(s || '').normalize('NFKC').toLowerCase()
  .replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, c => c.charCodeAt(0) - 0x6f0)
  .normalize('NFD').replace(/[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '')
  .replace(/['’‘`ʿʾ]/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
const bare = w => w.replace(/^ال(?=..)/, '');
/* «آل عمران» و«Al-Kahf»: أداة التعريف لا تفرّق */
const words = s => {
  const all = norm(s).split(' ').filter(Boolean);
  const main = all.filter(w => !/^(سوره|surah|sura|surat|sure|сура|al|an|as|ash|at|az|ar|ad|adh|аль|ан|ас|аш|ат|аз|ар|ад)$/.test(w));
  return (main.length ? main : all).map(bare); // «Şûrâ» بالتركية تشبه كلمة سورة
};

const EXTRA = { 9: ['براءة'], 17: ['بني إسرائيل'], 32: ['الم السجدة'], 40: ['المؤمن'], 41: ['حم السجدة'], 47: ['القتال'], 65: ['النساء الصغرى'], 67: ['تبارك'], 76: ['الدهر', 'هل أتى'], 78: ['عم'], 94: ['الانشراح', 'ألم نشرح'], 98: ['لم يكن'], 99: ['إذا زلزلت'], 111: ['تبت', 'اللهب'], 112: ['قل هو الله أحد', 'الصمد'] };
const nameCache = {};
function surahNames(l) {
  if (nameCache[l]) return nameCache[l];
  const m = new Map();
  const add = (s, n) => { const k = words(s).join(' '); if (k && !m.has(k)) m.set(k, n); };
  for (const src of [D.ar, LG[l] && LG[l].s, LG.en.s]) if (src) src.forEach((s, i) => add(s, i + 1));
  for (const n in EXTRA) EXTRA[n].forEach(s => add(s, +n));
  return (nameCache[l] = m);
}
const near = (a, b) => { // خطأ حرف واحد في كلمة من 5 أحرف فأكثر
  if (a === b) return true;
  if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1);
};
const recWords = {};
function reciterWords(l) {
  return recWords[l] || (recWords[l] = RECITERS.map(g => new Set([...words(GROUPS[g].t), ...words(recName(l, GROUPS[g].t)), ...words(recName('en', GROUPS[g].t))])));
}
export function findReciters(l, ws) {
  if (!ws.length) return [];
  const all = reciterWords(l);
  const hit = f => RECITERS.filter((g, i) => ws.every(w => [...all[i]].some(x => f(x, w))));
  const exact = hit((x, w) => x === w);
  if (exact.length) return exact;
  return hit((x, w) => (w.length >= 3 && x.startsWith(w)) || near(x, w));
}
function findSurah(l, ws) { // أطول اسم سورة في أول الكلام أو آخره، والباقي للقارئ
  const m = surahNames(l), n = ws.length;
  for (const fuzzy of [false, true]) for (let k = n; k > 0; k--) for (const at of k === n ? [0] : [0, n - k]) {
    const s = ws.slice(at, at + k).join(' '), rest = [...ws.slice(0, at), ...ws.slice(at + k)];
    if (!fuzzy) { if (m.has(s)) return { surah: m.get(s), rest }; continue; }
    for (const [name, num] of m) if (near(name, s)) return { surah: num, rest };
  }
  return null;
}

/* النتيجة: {surah, ayah, groups} ما وُجد منها، أو null. groups = null يعني كل القرّاء */
export function parse(l, text) {
  let s = norm(String(text || '').slice(0, 120));
  if (!s) return null;
  if (/^(ايه )?الكرسي$|ayat(ul| al)? ?kursi/.test(s)) return { surah: 2, ayah: 255, groups: null };
  let year = 0, ayah = 0;
  s = s.replace(/\b14\d\d\b/, y => { year = +y; return ' '; }).replace(/هـ|(^| )ه(?= |$)/g, ' ');
  const nums = (s.match(/\d+/g) || []).map(Number);
  s = s.replace(/\d+/g, ' ').replace(/(^| )(ايه|الايه|ayah|verse|تراويح|التراويح|tarawih)(?= |$)/g, ' ');
  const ws = words(s);
  let r = null;
  if (ws.length) {
    const f = findSurah(l, ws), rec = findReciters(l, ws);
    const both = f && f.rest.length ? findReciters(l, f.rest) : null;
    // «محمد أيوب» قارئ لا سورة، و«محمد» وحدها سورة
    if (f && !f.rest.length) r = { surah: f.surah, groups: null, also: rec };
    else if (rec.length) r = { groups: rec };
    else if (both && both.length) r = { surah: f.surah, groups: both };
    else return null;
    if (r.surah && nums.length) ayah = nums[0];
  } else if (nums.length) {
    const num = nums[0]; ayah = nums[1] || 0;
    if (num < 1 || num > 114) return null;
    r = { surah: num, groups: null };
  } else if (year) r = { groups: null };
  else return null;
  if (year) {
    const y = YEARS.find(x => x[0] === year);
    if (!r.groups) { if (!y && !r.surah) return null; r.groups = y ? [y[1]] : []; r.year = year; }
    else r.year = year;
  }
  if (ayah && r.surah) { if (ayah > AYAT[r.surah - 1]) return null; r.ayah = ayah; }
  return r;
}

const RANGE = new Map(), rangeKey = i => JSON.stringify([i.r, i.year || GROUPS[i.g].y, i.sel]);
ITEMS.forEach(i => { const k = rangeKey(i); RANGE.set(k, [...(RANGE.get(k) || []), i]); });
const alone = i => RANGE.get(rangeKey(i)).every(o => o === i || Math.abs(o.d - i.d) > 5);

/* مطابقة ملف في القناة اختلف عنوانه أو اسم قارئه عن playlist.json (والمدة يفحصها index.js). كلها لازمة:
   السورة الأولى والأخيرة، وأرقام الآيات إن ذُكرت، والسنة، والقارئ. ملفات التراويح في القناة باسم إمامها، فسنتها في العنوان هي الفارق. */
export function sameFile(i, title, performer, diff = 0) {
  const head = ` ${norm(title)} `, all = ` ${norm(`${title} ${performer}`)} `, has = (s, w) => w && s.includes(` ${w} `);
  const first = i.r[0], last = i.sel ? first : i.r[i.r.length - 1], g = GROUPS[i.g];
  if (![first, last].every(q => has(head, norm(D.ar[q[0] - 1])))) return false;
  const nums = (head.match(/\d+/g) || []).map(Number), year = nums.find(n => n > 1300) || 0, ayat = nums.filter(n => n < 1300);
  if (year !== (g.y || i.year)) return false;
  if (has(all, 'مصحف الحرمين') !== (g.id === 'mushaf-salah-al-budair-haramain')) return false;
  if (!!i.sel !== has(head, 'مختارات')) return false;
  if (i.sel) { if (ayat.length !== 2 || ayat[0] !== i.sel || ayat[1] !== first[1]) return false; } // «مختارات من 8 سورة - أولها هود 42»
  else {
    const ends = new Set(i.r.flatMap(q => [q[1], q[2]]));
    const whole = i.r.every(q => q[1] === 1 && q[2] === AYAT[q[0] - 1]);
    // من له مصحف وتلاوات: سورة مصحفه الكاملة بلا أرقام آيات، بخلاف تلاواته
    if (g.k === 'm' && whole && ayat.length && GROUPS.some(o => o.t === g.t && o.k === 'r')) return false;
    if (ayat.length ? !ayat.every(n => ends.has(n)) || !ayat.includes(first[1]) || !ayat.includes(last[2]) : !whole) return false;
  }
  if (g.y) return has(all, 'تراويح');
  if (has(all, 'تراويح')) return false;
  // ملفات بلا اسم قارئها في القناة: أكثرها للجليل، والبقية تُعرف إن لم يكن في الفهرس كله غيرها بالآيات والسنة ومدة قريبة (2026-12-29)
  if (norm(performer) === 'تلاوات متنوعه') return ayat.length > 0 && ((g.id === 'reciter-khalid-al-jaleel' && diff <= 1) || (diff <= 2 && alone(i)));
  // «سعود الشريم» هو «د. سعود بن إبراهيم الشريم»: اسم العائلة، ولا كلمة ليست في الاسم الكامل
  const who = norm(performer).replace('مصحف الحرمين', '').split(' ').filter(Boolean), full = norm(i.perf).split(' ');
  return who.length > 0 && who.every(w => full.includes(w)) && i.perf.split('، ').every(p => who.includes(norm(p).split(' ').pop()));
}
const KEYS = new Map();
ITEMS.forEach(i => KEYS.set(i.key, [...(KEYS.get(i.key) || []), i.d]));
/* هل للملف تلاوة تطابقه بالعنوان نفسه؟ */
export const claimed = (k, d) => (KEYS.get(k) || []).some(x => Math.abs(x - d) <= 3);

export const covers = (i, s, a) => i.r.some(q => q[0] === s && (!a || (a >= q[1] && a <= q[2])));
const size = i => i.r.reduce((n, q) => n + q[2] - q[1] + 1, 0);
/* الترتيب: السورة وحدها قبل ما ضمّ غيرها، والمصاحف ثم القرّاء ثم التراويح من الأحدث */
export function forSurah(s, a = 0, groups = null, year = 0) {
  const kind = { m: 0, r: 1, t: 2 };
  return ITEMS.filter(i => (!groups || groups.includes(i.g) || (year && i.year === year)) && (!year || GROUPS[i.g].y === year || i.year === year) && covers(i, s, a))
    .map((i, n) => [i.sel ? 1 : 0, kind[GROUPS[i.g].k], -GROUPS[i.g].y, i.r.length > 1 ? 1 : 0, a ? 0 : -size(i), n, i])
    .sort((x, y) => { for (let k = 0; k < 6; k++) if (x[k] !== y[k]) return x[k] - y[k]; return 0; }).map(x => x[6]);
}
export function nextItem(i) { const g = G_ITEMS[i.g]; return g[(g.indexOf(i) + 1) % g.length]; }

/* أمثلة الترحيب بأسماء لغة المستخدم نفسها، فكل مثال يعرفه البحث */
export function examples(l) {
  const r = recName(l, 'د. ماهر بن حمد المعيقلي').split(' ').pop();
  return [surah(l, 18), r, `${surah(l, 18)} ${r}`, `${surah(l, 2)} 255`].join('\n');
}
