// النسخة البديلة trtel.pages.dev (2026-12-22): مجلدات اللغات ليست ضمن ملفات هذا المشروع (حد 20,000 ملف)،
// فتُجلب من جزأي اللغات trtel-site-b وtrtel-site-c (worker/langs.mjs). _routes.json (يكتبه worker/split.mjs pages) يحصر التشغيل في مسارات اللغات.
import { HOSTS, partOf } from '../worker/langs.mjs';

export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  const part = partOf(url.pathname.split('/')[1] || '');
  if (!part) return next();
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
  if (url.pathname.split('/').length === 2) { url.pathname += '/'; return Response.redirect(url.toString(), 301); }
  try {
    const r = await fetch('https://' + HOSTS[part] + url.pathname + url.search, { method: request.method, redirect: 'manual', headers: { accept: request.headers.get('accept') || '*/*' } });
    if (r.status === 200) return new Response(r.body, { status: 200, headers: r.headers });
  } catch (e) { /* ملفات المشروع نفسه */ }
  return next();   // تعذّر الجزء أو لا ملف فيه: ما في هذا المشروع إن وُجد، وإلا 404
}
