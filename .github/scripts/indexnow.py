# -*- coding: utf-8 -*-
"""يرسل روابط الموقع المتغيرة إلى IndexNow (Bing وYandex وNaver وSeznam وYep تتشاركه) لتُفهرس سريعًا خارج قوقل.

المصدر: sitemap-lastmod.json الذي يكتبه build_seo_pages.py ({المسار: [بصمة، تاريخ آخر تغيير حقيقي]}).
التشغيل: python .github/scripts/indexnow.py [عدد الأيام، الافتراضي 1؛ all = كل الروابط]
المفتاح: ملف <KEY>.txt في جذر الموقع (مطلوب أن يبقى منشورًا على trtel.vip). يشغّله .github/workflows/indexnow.yml.
"""
import datetime, glob, json, os, sys, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HOST, SITE = 'trtel.vip', 'https://trtel.vip/'
keys = [os.path.basename(f)[:-4] for f in glob.glob(os.path.join(ROOT, '*.txt'))
        if len(os.path.basename(f)) == 36 and open(f).read().strip() == os.path.basename(f)[:-4]]
assert len(keys) == 1, keys
KEY = keys[0]
LM = json.load(open(os.path.join(ROOT, 'sitemap-lastmod.json'), encoding='utf-8'))
arg = sys.argv[1] if len(sys.argv) > 1 else '1'
cut = '' if arg == 'all' else (datetime.date.today() - datetime.timedelta(days=int(arg))).isoformat()
urls = sorted(SITE + p for p, (h, d) in LM.items() if d >= cut and not p.endswith('.json'))
print(len(urls), 'urls since', cut or 'always')
for i in range(0, len(urls), 10000):   # حد IndexNow: 10,000 رابط في الطلب
    body = json.dumps({'host': HOST, 'key': KEY, 'keyLocation': f'{SITE}{KEY}.txt', 'urlList': urls[i:i + 10000]}).encode()
    req = urllib.request.Request('https://api.indexnow.org/indexnow', body, {'Content-Type': 'application/json; charset=utf-8'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r: print('batch', i // 10000 + 1, 'HTTP', r.status)
    except urllib.error.HTTPError as e:
        print('batch', i // 10000 + 1, 'HTTP', e.code, e.read()[:300]); sys.exit(1)
