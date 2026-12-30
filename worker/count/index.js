/* عدّاد محطات ترتيل المجهول (وافق عليه المالك 2026-12-29): الصفحة ترسل معرّف المحطة بعد دقيقة استماع، فيُحفظ المعرّف ووقته وحدهما.
   لا يُقرأ ولا يُحفظ شيء عن المستمع: لا عنوانه ولا جهازه ولا دولته. القراءة من Cloudflare فقط:
   SELECT toDate(timestamp) AS day, blob1 AS station, sum(_sample_interval) AS plays FROM trtel_stations GROUP BY day, station ORDER BY day, plays DESC
   ومكتبة المقاطع (2026-12-31): «clips:<حدث>:<رقم المقطع>»، فيُحفظ الحدث ورقم المقطع ووقته وحدها. الأحداث: open فتح المكتبة، link فتح رابط مشاركة، play تشغيل، dl تنزيل، share مشاركة، tg فتح المقطع في تليجرام:
   SELECT toDate(timestamp) AS day, blob1 AS event, sum(_sample_interval) AS n FROM trtel_clips GROUP BY day, event ORDER BY day, event */
export default {
  async fetch(request, env) {
    if (request.method !== 'POST') return new Response('trtel-count');
    if (!/^https:\/\/((www\.)?trtel\.vip|trtelalquran\.netlify\.app)$/.test(request.headers.get('origin') || '')) return new Response(null, { status: 403 });
    if (+(request.headers.get('content-length') || 99) > 40) return new Response(null, { status: 400 });
    const id = await request.text();
    const clip = id.match(/^clips:(open|link|play|dl|share|tg):(\d{1,6})$/);
    if (clip) { env.CLIPS.writeDataPoint({ blobs: [clip[1], clip[2]], indexes: [clip[1]] }); return new Response(null, { status: 204 }); }
    if (!/^[a-z][a-z-]{2,39}$/.test(id)) return new Response(null, { status: 400 });
    env.PLAYS.writeDataPoint({ blobs: [id], indexes: [id] });
    return new Response(null, { status: 204 });
  },
};
