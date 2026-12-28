// تنبيه المالك حين يتوقف الصرف: بلغ حد الدورة (month) أو نفد الرصيد (credit). بلاغ واحد لكل حد في كل دورة.
module.exports = async ({ github, context, stopped, limit, spent, cycle, kind }) => {
  if (!stopped) return;
  const name = kind === 'review' ? 'المراجعة الشهرية' : 'ترجمة الموقع';
  const title = stopped === 'month'
    ? `ترتيل: توقف صرف ${name} عند حد ${limit}$ (دورة ${cycle})`
    : `ترتيل: نفد رصيد Claude (دورة ${cycle})`;
  const repo = context.repo, label = 'ai-budget';
  const seen = await github.paginate(github.rest.issues.listForRepo, { ...repo, state: 'all', labels: label, per_page: 100 });
  if (seen.some(i => i.title === title)) return;
  try { await github.rest.issues.getLabel({ ...repo, name: label }); }
  catch (e) { await github.rest.issues.createLabel({ ...repo, name: label, color: 'd93f0b' }); }
  const run = `${context.serverUrl}/${repo.owner}/${repo.repo}/actions/runs/${context.runId}`;
  const body = (stopped === 'month'
    ? `صُرف ${spent}$ من ${limit}$ منذ ${cycle}، فتوقف الصرف وحده. ما تُرجم محفوظ ولا يُعاد دفع ثمنه.\n\nلرفع الحد اكتب لـClaude في المشروع: «ارفع حد ${name} إلى …». وبدون رفع يبقى متوقفًا حتى يوم 23.`
    : `رفض Anthropic الطلب لنفاد الرصيد (صُرف هنا ${spent}$ من حد ${limit}$ منذ ${cycle}). ما تُرجم محفوظ، ويُستأنف بعد تجدد الرصيد أو شحنه.`)
    + `\n\n[سجل التشغيل](${run})`;
  await github.rest.issues.create({ ...repo, title, body, labels: [label], assignees: ['ama470'] });
};
