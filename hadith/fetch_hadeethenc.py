# -*- coding: utf-8 -*-
"""يجلب أحاديث فضائل القرآن وتدبره من HadeethEnc.com (موسوعة الأحاديث النبوية) كما هي حرفيًا، ويحفظ نسخة ثابتة في hadith/.

التشغيل من GitHub Actions (الموسوعة محجوبة عن بعض الشبكات):  python hadith/fetch_hadeethenc.py

قرار أيوب 2026-11-29: مصادر أكيدة وصحيحة ومفتوحة فقط، وما نشك فيه لا يوضع، والأساس فضائل القرآن وتدبره وفهمه. لذلك:
- التصنيفات: فضائل القرآن، وفضل العناية به، وآداب قراءته وتلاوته وحملته، ومعناه وأوصافه (CATS).
- لا يُحفظ إلا ما درجته في النسخة العربية من الموسوعة «صحيح» أو «حسن» (وما يبدأ بهما بلا ذكر ضعف).
- لا يُحرَّر أي نص هنا يدويًا؛ النص والتخريج والدرجة منقولة من الواجهة كما هي، بالعربية وبكل لغة يترجمها الموقع.
شروط HadeethEnc: ذكر HadeethEnc.com مصدرًا بوضوح، وعدم تعديل النص، وبقاؤه مجانيًا.

الناتج: hadith/<lang>.json = {"src", "fetched", "h": [[id, نص الحديث, التخريج, الدرجة], ...]} بنفس ترتيب ar.json.
"""
import json, os, re, sys, time, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor

API = 'https://hadeethenc.com/api/v1/'
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CATS = {'12': 'فضائل القرآن', '272': 'فضائل القرآن الكريم', '39': 'فضل العناية بالقرآن',
        '31': 'آداب قراءة القرآن وحملته', '285': 'آداب تلاوة القرآن الكريم', '13': 'معنى القرآن وأوصافه'}
# أحاديث صحيحة صنّفتها الموسوعة هنا لكن موضوعها ليس القرآن (اختيار للعرض فقط، لا تعديل لنص)
SKIP = {'65804', '66318'}


def get(path, **q):
    url = API + path + ('?' + urllib.parse.urlencode(q) if q else '')
    for i in range(6):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (static-site sync)', 'Accept': 'application/json'})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.loads(r.read().decode('utf-8'))
        except Exception as e:
            print('retry', url, e, file=sys.stderr)
            if i == 5: raise
            time.sleep(3 * (i + 1))


def ok_grade(g):
    g = (g or '').strip()
    return bool(re.match(r'^(صحيح|حسن)', g)) and not re.search(r'ضعيف|موضوع|منكر|باطل', g)


def site_langs():
    s = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    return [x[0] for x in json.loads(re.search(r'/\*LANGS\*/(.*?)/\*/LANGS\*/', s, re.S).group(1))]


def main():
    cats = get('categories/list/', language='ar')
    for c in cats: print('CAT', c['id'], c.get('parent_id'), c.get('hadeeths_count'), c['title'])
    titles = {c['id']: c['title'] for c in cats}
    for k, v in CATS.items():
        if titles.get(k) != v: sys.exit(f'category {k} changed: {titles.get(k)!r}')
    ids = []
    for cid in CATS:
        page = 1
        while True:
            r = get('hadeeths/list/', language='ar', category_id=cid, page=page, per_page=100)
            for h in r.get('data', []):
                if h['id'] not in ids and h['id'] not in SKIP: ids.append(h['id'])
            m = r.get('meta', {})
            if int(m.get('current_page', page)) >= int(m.get('last_page', page)): break
            page += 1
    ids.sort(key=int)
    with ThreadPoolExecutor(4) as ex:
        ar = list(ex.map(lambda i: get('hadeeths/one/', language='ar', id=i), ids))
    kept = [h for h in ar if ok_grade(h.get('grade'))]
    for h in ar:
        if h not in kept: print('DROP', h['id'], h.get('grade'), h.get('title'))
    print('kept', len(kept), 'of', len(ar))
    stamp = time.strftime('%Y-%m-%d')
    row = lambda h: [h['id'], h.get('hadeeth'), h.get('attribution'), h.get('grade')]

    def save(lang, rows):
        with open(os.path.join(HERE, lang + '.json'), 'w', encoding='utf-8') as f:
            json.dump({'src': 'HadeethEnc.com', 'fetched': stamp, 'h': rows}, f, ensure_ascii=False, separators=(',', ':'))

    save('ar', [row(h) for h in kept])
    want = [l for l in site_langs() if l != 'ar']
    jobs = [(l, h['id']) for h in kept for l in want if l in (h.get('translations') or [])]
    print('translation requests', len(jobs))

    def one(j):
        try:
            return j, get('hadeeths/one/', language=j[0], id=j[1])
        except Exception as e:
            print('FAIL', j, e); return j, None
    got = {}
    with ThreadPoolExecutor(6) as ex:
        for (l, i), h in ex.map(one, jobs):
            if h and h.get('hadeeth'): got.setdefault(l, {})[i] = h
    for l in want:
        if l in got:
            save(l, [row(got[l][h['id']]) for h in kept if h['id'] in got[l]])
            print(l, len(got[l]))
    # رابط الشرح في الموسوعة
    try:
        req = urllib.request.Request(f'https://hadeethenc.com/ar/browse/hadith/{kept[0]["id"]}', headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=60) as r: print('browse url', r.status, r.geturl())
    except Exception as e: print('browse url FAIL', e)


if __name__ == '__main__':
    main()
