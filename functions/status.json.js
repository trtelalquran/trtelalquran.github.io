// حالة الخدمات على النسخة البديلة trtel.pages.dev (2026-12-27)، بنفس كود الموقع: صفحة الثقة هناك تقرأ /status.json
import { status } from '../worker/status.mjs';

export async function onRequest({ request, waitUntil }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
  return status(request, { waitUntil });
}
