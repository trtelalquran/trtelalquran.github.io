/* عدّاد محطات ترتيل المجهول (وافق عليه المالك 2026-12-29): الصفحة ترسل معرّف المحطة بعد دقيقة استماع، فيُحفظ المعرّف ووقته وحدهما.
   لا يُقرأ ولا يُحفظ شيء عن المستمع: لا عنوانه ولا جهازه ولا دولته. القراءة من Cloudflare فقط:
   SELECT toDate(timestamp) AS day, blob1 AS station, sum(_sample_interval) AS plays FROM trtel_stations GROUP BY day, station ORDER BY day, plays DESC */
export default {
  async fetch(request, env) {
    if (request.method !== 'POST') return new Response('trtel-count');
    if (!/^https:\/\/(www\.)?trtel\.vip$/.test(request.headers.get('origin') || '')) return new Response(null, { status: 403 });
    if (+(request.headers.get('content-length') || 99) > 40) return new Response(null, { status: 400 });
    const id = await request.text();
    if (!/^[a-z][a-z-]{2,39}$/.test(id)) return new Response(null, { status: 400 });
    env.PLAYS.writeDataPoint({ blobs: [id], indexes: [id] });
    return new Response(null, { status: 204 });
  },
};
