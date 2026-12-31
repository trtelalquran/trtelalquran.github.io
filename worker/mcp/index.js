/* موصل «بيانات ترتيل المفتوحة» (MCP، 2026-12-28): https://mcp.trtel.vip (والقديم trtel.vip/mcp يعمل أيضًا)
   - للقراءة فقط وبلا حساب، ومصدره ملفات data/v1 المنشورة (build_open_data.py)، فلا قاعدة بيانات ولا تحديث منفصل.
   - لا يُحفظ شيء من الأسئلة ولا من بيانات السائل.
   - لا نص قرآني فيه: روابط استماع وبيانات التلاوات فقط.
   - حد الطلبات قاعدة Rate limiting في Cloudflare قبل وصول الطلب إلى هنا. */
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

const MAX = 20;
const NOTE = 'Source: Trtel (trtel.vip), index licensed CC BY 4.0. Rights in the recordings remain with their owners; links are for listening.';
const READ = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const KINDS = ['mushaf', 'tarawih', 'recitation'];

class Hint extends Error {}

/* توحيد الأسماء للبحث: بلا تشكيل ولا فروق الهمزات والتاء المربوطة */
const norm = s => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const clock = s => [Math.floor(s / 3600), Math.floor(s / 60) % 60, Math.floor(s % 60)].map(n => String(n).padStart(2, '0')).join(':');

/* الملفات الصغيرة المشتركة تبقى مفكوكة في الذاكرة 10 دقائق: حد المعالجة في الخطة المجانية 10 مللي ثانية للطلب */
const KEEP = new Set(['reciters.json', 'collections.json', 'radio.json']);
const kept = new Map();
const reader = env => async file => {
  const old = kept.get(file);
  if (old && Date.now() - old.at < 600000) return old.data;
  const r = await env.SITE.fetch('https://trtel.vip/data/v1/' + file);
  if (r.status === 404) return null;
  if (!r.ok) throw new Hint('The Trtel index is temporarily unavailable. Try again in a minute.');
  const data = await r.json();
  if (KEEP.has(file)) kept.set(file, { data, at: Date.now() });
  return data;
};

function findReciters(list, query) {
  const words = norm(query).split(' ').filter(Boolean);
  const byId = list.find(r => r.id === query);
  if (byId) return [byId];
  if (!words.length) return [];
  return list.filter(r => { const hay = norm(`${r.name} ${r.name_en} ${r.id}`); return words.every(w => hay.includes(w)); });
}

const LINKS = 'Link people to page: it opens the recitation on trtel.vip with play and download buttons. The audio links are raw files that open as a black screen in a browser, so give them only when someone asks for the direct file.';
const UNSURE = 'Which of these imams recited this surah is not documented.';

/* رابط التلاوة في صفحتها بالموقع: الصفحة تبرزها وفيها التشغيل والتحميل (2026-12-31) */
const listen = (r, collections) => { const p = collections.get(r.collection)?.page; return p && r.n ? `${p}#n=${r.n}` : p; };

const show = (r, bases, reciters, collections) => ({
  title: r.title,
  title_en: r.title_en,
  kind: r.kind,
  reciters: r.reciters.map(id => reciters.get(id)).filter(Boolean).map(x => ({ id: x.id, name: x.name, name_en: x.name_en })),
  ...(r.year_imams ? { imams_of_that_year: r.year_imams, reciter_note: UNSURE } : {}),
  collection: { id: r.collection, title: collections.get(r.collection)?.title, title_en: collections.get(r.collection)?.title_en },
  year_h: r.year_h,
  ...(r.riwaya ? { riwaya: r.riwaya, riwaya_en: r.riwaya_en } : {}),
  segments: r.segments,
  segments_accuracy: r.match,
  duration: clock(r.duration),
  page: listen(r, collections),
  audio: bases.map(b => b + r.path),
});

const byKey = list => new Map(list.map(x => [x.id, x]));

async function searchRecitations(read, { surah, ayah, reciter, kind, year_h, limit = 10, offset = 0 }) {
  if (!surah && !reciter) throw new Hint('Give a surah number (1-114), a reciter, or both.');
  if (ayah && !surah) throw new Hint('The ayah filter needs a surah number too.');
  const [{ reciters }, { collections }] = await Promise.all([read('reciters.json'), read('collections.json')]);
  let ids = null;
  if (reciter) {
    const found = findReciters(reciters, reciter);
    if (!found.length) throw new Hint(`No reciter matches "${reciter}". Call list_reciters to see the available names and ids.`);
    if (found.length > 5) throw new Hint(`"${reciter}" matches ${found.length} reciters. Use a fuller name or an id from list_reciters.`);
    ids = new Map(found.map(r => [r.id, r]));
  }
  const R = byKey(reciters), C = byKey(collections), end = offset + limit;
  const ok = r => (!ids || r.reciters.some(id => ids.has(id))) && (!kind || r.kind === kind) && (!year_h || r.year_h === year_h) &&
    (!ayah || r.segments.some(s => s.surah === surah && s.from <= ayah && ayah <= s.to));
  let page, total, bases, maybe = [];
  if (surah) {
    const part = await read(`surahs/${surah}.json`);
    if (!part) throw new Hint('The Trtel index is temporarily unavailable. Try again in a minute.');
    if (ayah && ayah > part.surah.ayahs) throw new Hint(`Surah ${surah} has ${part.surah.ayahs} ayahs.`);
    const hits = part.recitations.filter(ok);
    bases = part.audio_bases; total = hits.length; page = hits.slice(offset, end);
    /* سؤال عن إمام بعينه: سنواته التي لا يُعرف فيها إمام هذه السورة تُذكر على حدة ولا تُنسب إليه (2026-12-31) */
    if (ids && !offset) { const names = new Set([...ids.values()].map(r => r.name));
      maybe = part.recitations.filter(r => r.year_imams?.some(x => names.has(x.name)) && (!kind || r.kind === kind) && (!year_h || r.year_h === year_h) && (!ayah || r.segments.some(s => s.surah === surah && s.from <= ayah && ayah <= s.to))); }
  } else {
    /* قارئ بلا سورة: تلاواته في مجموعات كثيرة (سنوات التراويح)، فتُقرأ واحدة بعد أخرى حتى تكتمل الصفحة المطلوبة فقط */
    const one = ids.size === 1 ? [...ids.values()][0] : null;
    const files = [...new Set([...ids.values()].flatMap(r => r.collections))].filter(id => {
      const c = C.get(id);
      return c && (!kind || c.kind === kind) && (!year_h || c.kind !== 'tarawih' || c.year_h === year_h);
    });
    const count = id => one && !year_h ? one.counts[one.collections.indexOf(id)] : null;
    let seen = 0, i = 0;
    page = [];
    for (; i < files.length && seen < end + 1; i++) {
      const known = count(files[i]);
      if (known && seen + known <= offset) { seen += known; continue; }
      const part = await read(`collections/${files[i]}.json`);
      if (!part) throw new Hint('The Trtel index is temporarily unavailable. Try again in a minute.');
      bases = part.audio_bases;
      const hits = part.recitations.filter(ok);
      page.push(...hits.slice(Math.max(0, offset - seen), Math.max(0, end - seen)));
      seen += hits.length;
    }
    if (i === files.length) total = seen;
    else if (one && !year_h) total = files.reduce((n, id) => n + count(id), 0);
    else total = `more than ${seen - 1}`;
  }
  const more = typeof total === 'string' || end < total;
  return {
    total,
    offset,
    returned: page.length,
    ...(more ? { next_offset: end } : {}),
    links: LINKS,
    recitations: page.map(r => show(r, bases, R, C)),
    ...(maybe.length ? { possibly_by_this_reciter: { about: 'He was one of the Tarawih imams in these years, but who recited this surah is not documented. Mention them separately and do not attribute them to him.', recitations: maybe.map(r => ({ title: r.title, year_h: r.year_h, duration: clock(r.duration), imams_of_that_year: r.year_imams, page: listen(r, C) })) } } : {}),
    note: NOTE,
  };
}

async function listReciters(read, { query }) {
  const { reciters } = await read('reciters.json');
  const list = query ? findReciters(reciters, query) : reciters;
  return { total: list.length, reciters: list.map(({ duration, counts, ...r }) => ({ ...r, duration: clock(duration) })), note: NOTE };
}

async function getCollection(read, { id, limit = 10, offset = 0 }) {
  if (!id) {
    const { collections } = await read('collections.json');
    return { total: collections.length, collections: collections.map(c => ({ id: c.id, kind: c.kind, title: c.title, title_en: c.title_en, year_h: c.year_h, recitations: c.recitations })), note: NOTE };
  }
  const [part, { reciters }] = await Promise.all([read(`collections/${id}.json`), read('reciters.json')]);
  if (!part) throw new Hint(`No collection has the id "${id}". Call get_collection without an id to list them.`);
  const c = part.collection, page = part.recitations.slice(offset, offset + limit);
  const { file, duration, ...info } = c;
  return {
    collection: { ...info, duration: clock(duration) },
    offset,
    returned: page.length,
    ...(offset + page.length < part.recitations.length ? { next_offset: offset + page.length } : {}),
    links: LINKS,
    recitations: page.map(r => show(r, part.audio_bases, byKey(reciters), new Map([[c.id, c]]))),
    note: NOTE,
  };
}

async function getRadio(read) {
  const { radio, maani } = await read('radio.json');
  return { radio, maani, note: NOTE };
}

const range = {
  limit: z.number().int().min(1).max(MAX).optional().describe(`Results per page, up to ${MAX}. Default 10.`),
  offset: z.number().int().min(0).optional().describe('Results to skip. Use next_offset from the previous answer.'),
};

/* المخططات تُبنى مرة واحدة عند بدء العامل لا مع كل طلب */
const TOOLS = [
  ['search_recitations', 'Search recitations',
    'Finds Quran recitations (audio) in the Trtel library by surah, ayah, reciter, kind or Hijri year. Needs a surah or a reciter. Returns the title, reciters, ayah range, duration, page and audio. Give people the page link first: it opens the recitation on trtel.vip with play and download buttons. The audio links are the raw mp3 files (the second is a backup of the first). In Tarawih, reciters lists every imam who recited part of the surah, in order; an empty list means the names are not documented, so do not guess them. Contains no Quran text.', {
      surah: z.number().int().min(1).max(114).optional().describe('Surah number, 1 to 114.'),
      ayah: z.number().int().min(1).max(286).optional().describe('Only recitations that include this ayah of the surah.'),
      reciter: z.string().trim().min(2).max(80).optional().describe('Reciter name in Arabic or English, in full or in part, or an id from list_reciters.'),
      kind: z.enum(KINDS).optional().describe('mushaf: complete recited mushaf. tarawih: Ramadan night prayers. recitation: other recitations.'),
      year_h: z.number().int().min(1300).max(1500).optional().describe('Hijri year of the recording, such as 1445. Many recordings have no year.'),
      ...range,
    }, searchRecitations],
  ['list_reciters', 'List reciters',
    'Lists the reciters in the Trtel library with their ids, Arabic and English names, number of recitations and collections.', {
      query: z.string().trim().min(2).max(80).optional().describe('Part of a name in Arabic or English. Leave out for all reciters.'),
    }, listReciters],
  ['get_collection', 'Get a collection',
    'Returns one collection (a complete mushaf, a Tarawih season or the recitations of one reciter) with its recitations in order. Give people the page link of each recitation first; it has play and download buttons. Without an id, lists all collections.', {
      id: z.string().regex(/^[a-z0-9-]{1,100}$/).optional().describe('Collection id, such as mushaf-ibrahim-al-akhdar.'),
      ...range,
    }, getCollection],
  ['get_radio', 'Get radio streams',
    'Returns the live stream links of Trtel Radio (24-hour Quran recitation) and the audio of the Quran meanings by language from QuranEnc.', {}, getRadio],
].map(([name, title, description, shape, run]) => ({ name, run, config: { title, description, inputSchema: z.object(shape), annotations: { title, ...READ } } }));

function server(env) {
  const read = reader(env);
  const s = new McpServer({ name: 'trtel', title: 'Trtel Quran Recitations', version: '1.0.0', websiteUrl: 'https://trtel.vip/developers.html' });
  for (const { name, config, run } of TOOLS) {
    s.registerTool(name, config, async args => {
      try {
        return { content: [{ type: 'text', text: JSON.stringify(await run(read, args)) }] };
      } catch (e) {
        return { isError: true, content: [{ type: 'text', text: e instanceof Hint ? e.message : 'The Trtel index could not be read. Try again in a minute.' }] };
      }
    });
  }
  return s;
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type, accept, authorization, mcp-protocol-version, mcp-session-id, mcp-method, mcp-name, last-event-id',
  'access-control-max-age': '86400',
};

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    // من فتح الرابط في المتصفح يصل إلى صفحة الشرح
    if (request.method === 'GET' && (request.headers.get('accept') || '').includes('text/html')) return Response.redirect('https://trtel.vip/developers.html', 302);
    const handler = createMcpHandler(() => server(env), { responseMode: 'json', maxSubscriptions: 0 });
    const r = await handler.fetch(request);
    const out = new Response(r.body, r);
    for (const [k, v] of Object.entries(CORS)) out.headers.set(k, v);
    out.headers.set('cache-control', 'no-store');
    return out;
  },
};
