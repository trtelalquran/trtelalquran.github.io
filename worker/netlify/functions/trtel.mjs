/* النسخة البديلة على Netlify (2026-12-31): ما يخدمه Worker في trtel.vip ولا ملف له، فتعمل المقاطع وروابطها وحالة الخدمات هناك ولو تعطّل trtel.vip.
   الكود نفسه من worker/clips.mjs. والترجمات في worker/netlify/_redirects. طريقة النشر في worker/netlify/README.md */
import { clip, clipPage } from '../../clips.mjs';

const STATUS = 'https://github.com/trtelalquran/trtelalquran.github.io/releases/download/status/status.json';
// ملفات الموقع نفسه، تُقرأ مرة وتبقى في ذاكرة الدالة (كل نشر دالة جديدة)
const kept = new Map();
async function file(origin, path) {
  if (!kept.has(path)) {
    const r = await fetch(origin + path);
    if (!r.ok) return null;
    kept.set(path, await r.text());
  }
  return new Response(kept.get(path));
}

export default async (request, context) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
  const url = new URL(request.url), get = p => file(url.origin, p);
  if (url.pathname === '/status.json') {
    const r = await fetch(STATUS).catch(() => null), ok = r?.ok;
    return new Response(ok ? await r.text() : '{}', { status: ok ? 200 : 503, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': ok ? 'public, max-age=120' : 'no-store' } });
  }
  if (url.pathname.startsWith('/clips/v/')) return clip(request, url, async () => (await get('/clips/list.json'))?.json(), context);
  if (/^\/clips\/\d+(-\d+)*\/?$/.test(url.pathname)) {
    const r = await clipPage(url, get);
    // المعاينة من هذه النسخة نفسها
    if (r?.status === 200) return new Response((await r.text()).replaceAll('content="https://trtel.vip/', `content="${url.origin}/`), r);
    if (r) return r;
  }
  return new Response((await get('/404.html'))?.body ?? 'Not found', { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
};

export const config = { path: ['/clips/v/:file', '/clips/:id', '/status.json'], preferStatic: true };
