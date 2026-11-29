# -*- coding: utf-8 -*-
"""يجلب أحاديث فضائل القرآن وتدبره من HadeethEnc.com (موسوعة الأحاديث النبوية) كما هي حرفيًا، ويحفظ نسخة ثابتة في hadith/.

التشغيل من GitHub Actions (الموسوعة محجوبة عن بعض الشبكات):
  python hadith/fetch_hadeethenc.py

قرار أيوب 2026-11-29: مصادر أكيدة وصحيحة ومفتوحة فقط، وما نشك فيه لا يوضع. لذلك:
- لا يُحفظ إلا ما درجته في الموسوعة تبدأ بـ«صحيح» أو «حسن» ولا تذكر الضعف.
- لا يُحرَّر أي نص هنا يدويًا؛ كل الحقول منقولة من الواجهة كما هي.
شروط HadeethEnc: ذكر HadeethEnc.com مصدرًا بوضوح، وعدم تعديل النص، وبقاؤه مجانيًا.
"""
import json, os, re, sys, time, urllib.request, urllib.parse

API = 'https://hadeethenc.com/api/v1/'
HERE = os.path.dirname(os.path.abspath(__file__))
# التصنيفات المطلوبة: كل تصنيف عنوانه فيه «القرآن» (فضائل القرآن، آداب التلاوة، التدبر، ...)
KEY = re.compile(r'القرآن|التلاوة|تلاوة|التجويد')
LANGS = ['ar']


def get(path, **q):
    url = API + path + ('?' + urllib.parse.urlencode(q) if q else '')
    for i in range(5):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (static-site sync)', 'Accept': 'application/json'})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.loads(r.read().decode('utf-8'))
        except Exception as e:
            print('retry', url, e, file=sys.stderr)
            if i == 4: raise
            time.sleep(3 * (i + 1))


def dump(name, obj):
    with open(os.path.join(HERE, name), 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)


def ok_grade(g):
    g = (g or '').strip()
    return bool(re.match(r'^(صحيح|حسن)', g)) and 'ضعيف' not in g and 'موضوع' not in g


def main():
    cats = get('categories/list/', language='ar')
    dump('raw/categories.json', cats) if os.makedirs(os.path.join(HERE, 'raw'), exist_ok=True) is None else None
    chosen = [c for c in cats if KEY.search(c.get('title') or '')]
    print('categories:', [(c['id'], c['title'], c.get('hadeeths_count')) for c in chosen])
    ids, where = [], {}
    for c in chosen:
        page = 1
        while True:
            r = get('hadeeths/list/', language='ar', category_id=c['id'], page=page, per_page=100)
            for h in r.get('data', []):
                if h['id'] not in where:
                    ids.append(h['id']); where[h['id']] = []
                where[h['id']].append(c['id'])
            meta = r.get('meta', {})
            if int(meta.get('current_page', page)) >= int(meta.get('last_page', page)): break
            page += 1
    full, kept, dropped = [], [], []
    for hid in ids:
        h = get('hadeeths/one/', language='ar', id=hid)
        full.append(h)
        (kept if ok_grade(h.get('grade')) else dropped).append(h)
        time.sleep(0.3)
    dump('raw/all-ar.json', full)
    out = [{'id': h['id'], 'title': h.get('title'), 'hadeeth': h.get('hadeeth'), 'attribution': h.get('attribution'),
            'grade': h.get('grade'), 'explanation': h.get('explanation'), 'categories': where[h['id']]} for h in kept]
    dump('ar.json', {'source': 'HadeethEnc.com', 'source_url': 'https://hadeethenc.com/ar/home',
                     'fetched': time.strftime('%Y-%m-%d'), 'categories': [{'id': c['id'], 'title': c['title']} for c in chosen],
                     'hadeeths': out})
    print('kept', len(kept), 'dropped', len(dropped))
    for h in dropped: print('DROP', h['id'], h.get('grade'))


if __name__ == '__main__':
    main()
