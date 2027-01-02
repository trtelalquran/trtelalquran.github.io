// يجهّز مجلد النشر لكل جزء قبل الرفع (2026-12-22). يعمل داخل بناء Cloudflare فقط، على نسخة البناء المؤقتة لا على المستودع.
//   node worker/split.mjs a      → يحذف مجلدات اللغات (تبقى العربية والمشترك)
//   node worker/split.mjs b|c    → يبقي مجلدات لغات الجزء و404.html وملفات الـWorker فقط
//   node worker/split.mjs pages  → مثل a، ويكتب _routes.json لتمرّ مسارات اللغات على functions/ (النسخة البديلة trtel.pages.dev)
import fs from 'node:fs';
import { PARTS } from './langs.mjs';

if (!process.env.CI && !process.env.WORKERS_CI && !process.env.CF_PAGES) { console.error('split.mjs: build environment only'); process.exit(1); }
const part = process.argv[2];
const all = [...PARTS.b, ...PARTS.c];
const rm = p => fs.rmSync(p, { recursive: true, force: true });
if (part === 'a' || part === 'pages') {
  all.forEach(rm);
  if (part === 'pages') {
    fs.writeFileSync('_routes.json', JSON.stringify({ version: 1, include: ['/status.json', '/quran-tr/*', ...all.flatMap(c => ['/' + c, '/' + c + '/*'])], exclude: [] }));
    // صفحات اللغات هنا تمر بالكود فتُحسب من حد Cloudflare اليومي، وأصلها في trtel.vip (canonical): لا حاجة لزواحف الذكاء الاصطناعي والتحليل (2027-01-02).
    // محركات البحث ترى canonical، ومعاينات الروابط تعمل.
    const ok = ['Googlebot', 'bingbot', 'Applebot', 'YandexBot', 'facebookexternalhit', 'Facebot', 'WhatsApp', 'Twitterbot', 'TelegramBot', 'LinkedInBot', 'Slackbot', 'Discordbot', 'Pinterestbot'];
    fs.writeFileSync('robots.txt', ok.map(b => 'User-agent: ' + b + '\n').join('') + 'Allow: /\n\nUser-agent: *\nDisallow: /\n');
  }
} else if (PARTS[part]) {
  const keep = new Set([...PARTS[part], '404.html', 'worker', '.assetsignore', '.git', 'node_modules', 'package.json', 'wrangler.' + part + '.jsonc']);
  for (const f of fs.readdirSync('.')) if (!keep.has(f)) rm(f);
} else { console.error('usage: split.mjs a|b|c|pages'); process.exit(1); }
let n = 0;
const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.name === '.git' || e.name === 'node_modules') continue; e.isDirectory() ? walk(d + '/' + e.name) : n++; } };
walk('.');
console.log('split', part, 'files:', n);
if (n > 20000) { console.error('too many files for one deployment'); process.exit(1); }
