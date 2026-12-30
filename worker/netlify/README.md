# نشر النسخة البديلة على Netlify

يدويًا وبطلب المالك فقط (كل نشر 15 رصيدًا من 300 شهريًا). من مجلد فيه `git archive` لـ`main`:

1. انسخ `worker/netlify/_redirects` إلى جذر المجلد (لا يوضع في جذر المستودع لأن Cloudflare يقرأ الملف نفسه).
2. `npx netlify-cli deploy --prod --no-build --dir . --functions worker/netlify/functions --site <رقم الموقع>`

الدالة تشغّل المقاطع وروابط مشاركتها و`/status.json` بلا اعتماد على trtel.vip، والترجمات تأتي من GitHub. تنزيل المقطع يمر بالدالة فيُحسب من الرصيد (20 رصيدًا لكل قيقا).
