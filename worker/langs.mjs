// تقسيم الموقع على ثلاثة Workers (2026-12-22): خطة Cloudflare المجانية تقف عند 20,000 ملف لكل Worker.
// trtel-site: العربية والملفات المشتركة. trtel-site-b وtrtel-site-c: مجلدات اللغات أدناه (مسارات trtel.vip/<لغة>/*).
// الروابط لا تتغير. لغة جديدة تُضاف هنا ثم يُضاف مسارها في Cloudflare. GitHub Pages يبقى بالمستودع كاملًا.
export const PARTS = {
  b: ['am', 'az', 'bg', 'bn', 'bs', 'de', 'el', 'en', 'es', 'fa', 'fr', 'ha', 'he', 'hi', 'hr', 'id', 'it', 'ja', 'kk', 'ko', 'mk', 'ml'],
  c: ['ms', 'nl', 'ps', 'pt', 'ro', 'ru', 'so', 'sq', 'sr', 'sv', 'sw', 'ta', 'te', 'th', 'tl', 'tr', 'uk', 'ur', 'uz', 'vi', 'zh'],
};
export const HOSTS = { b: 'trtel-site-b.trtelalquran.workers.dev', c: 'trtel-site-c.trtelalquran.workers.dev' };
export const partOf = code => Object.keys(PARTS).find(k => PARTS[k].includes(code)) || null;
