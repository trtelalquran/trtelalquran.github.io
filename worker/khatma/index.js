/* خادم «الختمة الجماعية» أُلغي بطلب المالك (2026-12-28): الختمة صارت شخصية في المتصفح فقط.
   حُذفت بياناته كلها بترحيل v2 في wrangler.toml، وبقي هذا الرد لمن فتح رابطًا قديمًا. */
export default {
  fetch: () => new Response('{"error":"none"}', { status: 404, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' } }),
};
