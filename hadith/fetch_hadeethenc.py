# -*- coding: utf-8 -*-
"""يجلب أحاديث فضائل القرآن وتدبره من HadeethEnc.com (موسوعة الأحاديث النبوية) كما هي حرفيًا، ويحفظ نسخة ثابتة في hadith/.

التشغيل من GitHub Actions (الموسوعة محجوبة عن بعض الشبكات):  python hadith/fetch_hadeethenc.py

قرار 2026-11-29: مصادر أكيدة وصحيحة ومفتوحة فقط، وما نشك فيه لا يوضع، والأساس فضائل القرآن وتدبره وفهمه. لذلك:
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
# أحاديث عن القرآن وقراءته وتعلمه من تصنيفات أخرى في الموسوعة (القراءات والتجويد، نزول القرآن، أحكام المصاحف...)، اختيرت
# بعد مراجعة كل صحيح/حسن تحت «القرآن الكريم وعلومه» (2026-11-30: أي حديث عن القرآن وفضله وتعلمه). الدرجة تُفحص كغيرها.
# وما وُجد في الموسوعة من نصوص كتاب ابن الضريس «فضائل القرآن» المعتمدة (2026-11-30): 3727 65256 65260، والباقي موجود أصلًا.
EXTRA = '10847 10854 65233 65237 65245 65267 65244 65247 8401 10836 65232 10840 10838 65250 65986 3727 65256 65260'.split()
# أحاديث صحيحة صنّفتها الموسوعة هنا لكن موضوعها ليس القرآن (اختيار للعرض فقط، لا تعديل لنص)
SKIP = {'65804', '66318'}
# «كنز اليوم»: السنن والأذكار وفضائلها (طلب 2026-11-29) → hadith/kanz/<lang>.json بالشروط نفسها
KANZ = {'278': 'فضائل الذكر', '300': 'فوائد ذكر الله عز وجل', '301': 'أذكار الصباح والمساء', '302': 'الأذكار المطلقة',
        '303': 'أذكار الدخول والخروج من المنزل', '305': 'أذكار الدخول والخروج من الخلاء', '306': 'أذكار الدخول والخروج من المسجد',
        '308': 'الأذكار للأمور العارضة', '290': 'آداب الأكل والشرب', '293': 'آداب النوم والاستيقاظ', '296': 'آداب العطاس والتثاؤب',
        '441': 'فضل الوضوء', '483': 'السنن الرواتب', '489': 'صلاة الضحى'}
# من هذه التصنيفات لكن ليس سنّة أو ذكرًا يُعمل به يوميًا (أحكام، قصص طويلة، مكرر بلفظ آخر): اختيار للعرض فقط، لا تعديل لنص
KANZ_SKIP = set('''2952 2954 3021 3079 3102 3440 4219 4294 4298 4927 4948 5349 5450 5451 5452 5453 5454 5651 5846 6218 8305
11281 11282 58112 58113 58261 65013 65354 65373 65402 65414 65540 65719 65952 65998 66000 66006 66029 66030 66031 66101 66234
66349 66350 66526 66541 66116 5337 58122 3007 8272'''.split())


# أحاديث إشعارات التطبيق المعتمدة (2026-11-30) → hadith/notif/<lang>.json بالشروط نفسها (صحيح/حسن، بلا تعديل):
# 65492 «صوموا لرؤيته» (العربية) و4549 حديث ابن عمر (بقية اللغات) لإشعار إكمال شعبان، 4944 العشر الأواخر، 8288 فضل يوم عرفة.
NOTIF = '65492 4549 4944 8288'.split()


# صفحة رمضان (2026-12-29) → hadith/ram/<lang>.json بالشروط نفسها، ومعها شرح الموسوعة وفوائدها كما هما: [..., الشرح, [الفوائد]].
# الترتيب والتقسيم في build_seo_pages.py (RAM_HAD)، و5799 لبطاقات الأيام وحدها.
RAMADAN = ('10107 4196 3546 3738 6179 3591 2753 4498 4457 4438 6185 6271 4525 66270 4520 '
           '65512 11259 10412 3236 5520 4541 4944 3755 4540 4202 4495 5799').split()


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


def deck(CATS, OUT, titles, skip=(), extra=(), full=False, langs=None):
    os.makedirs(OUT, exist_ok=True)
    for k, v in CATS.items():
        if titles.get(k) != v: sys.exit(f'category {k} changed: {titles.get(k)!r}')
    ids = []
    for cid in CATS:
        page = 1
        while True:
            r = get('hadeeths/list/', language='ar', category_id=cid, page=page, per_page=100)
            for h in r.get('data', []):
                if h['id'] not in ids and h['id'] not in SKIP and h['id'] not in skip: ids.append(h['id'])
            m = r.get('meta', {})
            if int(m.get('current_page', page)) >= int(m.get('last_page', page)): break
            page += 1
    ids += [i for i in extra if i not in ids and i not in SKIP and i not in skip]
    ids.sort(key=int)
    with ThreadPoolExecutor(4) as ex:
        ar = list(ex.map(lambda i: get('hadeeths/one/', language='ar', id=i), ids))
    kept = [h for h in ar if ok_grade(h.get('grade'))]
    for h in ar:
        if h not in kept: print('DROP', h['id'], h.get('grade'), h.get('title'))
    print(OUT, 'kept', len(kept), 'of', len(ar))
    for h in kept: print('KEEP', h['id'], h.get('grade'), '|', (h.get('title') or '')[:90])
    stamp = time.strftime('%Y-%m-%d')
    clean = lambda t: (t or '').replace('\r', '').strip()
    row = lambda h: [h['id'], h.get('hadeeth'), h.get('attribution'), h.get('grade')] + ([clean(h.get('explanation')), [clean(x) for x in h.get('hints') or [] if clean(x)]] if full else [])

    def save(lang, rows):
        fn = os.path.join(OUT, lang + '.json')
        try: old = json.load(open(fn, encoding='utf-8')).get('h', [])
        except Exception: old = []
        if rows == old: return                     # لا تغيير: لا نعيد الكتابة (التحديث الشهري لا يصنع commit فارغًا)
        if len(rows) < len(old) * 0.8:             # نقص كبير غالبًا عطل مؤقت في الموسوعة: نبقي الملف القديم
            print('KEEP OLD', fn, len(old), '->', len(rows)); return
        with open(fn, 'w', encoding='utf-8') as f:
            json.dump({'src': 'HadeethEnc.com', 'fetched': stamp, 'h': rows}, f, ensure_ascii=False, separators=(',', ':'))

    save('ar', [row(h) for h in kept])
    want = [l for l in (langs or site_langs()) if l != 'ar']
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
    return kept


def discover(known):
    """استكشاف (عند الدفع على فرع عمل فقط): يطبع كل صحيح/حسن في الموسوعة يذكر القرآن وليس في القوائم، ليُراجع يدويًا قبل إضافته."""
    cats = get('categories/list/', language='ar')
    ids, where = [], {}
    for c in cats:
        page = 1
        while True:
            try: r = get('hadeeths/list/', language='ar', category_id=c['id'], page=page, per_page=100)
            except Exception as e: print('DISC FAIL cat', c['id'], e); break
            for h in r.get('data', []):
                where.setdefault(h['id'], []).append(c['id'] + ':' + c['title'])
                if h['id'] not in ids: ids.append(h['id'])
            m = r.get('meta', {})
            if int(m.get('current_page', page)) >= int(m.get('last_page', page)): break
            page += 1
    print('DISC total hadiths', len(ids), 'categories', len(cats))
    def one(i):
        try: return get('hadeeths/one/', language='ar', id=i)
        except Exception as e: print('DISC FAIL', i, e); return None
    with ThreadPoolExecutor(6) as ex: allh = [h for h in ex.map(one, ids) if h]
    # شجرة تصنيفات القرآن (الجذر 1) بعدد أحاديثها، ثم كل صحيح/حسن فيها خارج أسباب النزول والتفسير والنسخ
    par = {c['id']: str(c.get('parent_id') or '') for c in cats}
    def under1(cid):
        seen = 0
        while cid and seen < 9:
            if cid == '1': return True
            cid = par.get(cid, ''); seen += 1
        return False
    cnt = {}
    for i, w in where.items():
        for x in w: cnt[x.split(':')[0]] = cnt.get(x.split(':')[0], 0) + 1
    for c in cats:
        if under1(c['id']): print('DCAT', c['id'], '<', par.get(c['id']), '|', c['title'], '|', cnt.get(c['id'], 0))
    strip = lambda t: re.sub(r'[\u064b-\u0652\u0670\u0640]', '', t or '')
    n = 0
    for h in sorted(allh, key=lambda h: int(h['id'])):
        if h['id'] in known or not ok_grade(h.get('grade')): continue
        cs = [x.split(':')[0] for x in where.get(h['id'], [])]
        if not any(under1(c) for c in cs) or any(c in ('14', '16', '738', '10') for c in cs): continue
        t = strip(h.get('hadeeth'))
        n += 1
        print('DISC', h['id'], '|', h.get('grade'), '|', ','.join(c for c in cs if under1(c) and c != '1'), '|', len(t), '|', t[:170].replace('\n', ' '))
    print('DISC matched', n)


def main():
    titles = {c['id']: c['title'] for c in get('categories/list/', language='ar')}
    kept = deck(CATS, HERE, titles, extra=EXTRA)
    kz = deck(KANZ, os.path.join(HERE, 'kanz'), titles, skip={h['id'] for h in kept} | KANZ_SKIP)
    deck({}, os.path.join(HERE, 'notif'), titles, extra=NOTIF)
    deck({}, os.path.join(HERE, 'ram'), titles, extra=RAMADAN, full=True, langs=list(json.load(open(os.path.join(ROOT, 'prayer', 'i18n_ramadan.json'), encoding='utf-8'))))
    if os.environ.get('DISCOVER'): discover({h['id'] for h in kept})
    # رابط الشرح في الموسوعة
    try:
        req = urllib.request.Request(f'https://hadeethenc.com/ar/browse/hadith/{kept[0]["id"]}', headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=60) as r: print('browse url', r.status, r.geturl())
    except Exception as e: print('browse url FAIL', e)


if __name__ == '__main__':
    main()
