# -*- coding: utf-8 -*-
"""يبني بيانات قسم «الأدعية والأذكار» (قرار أيوب 2026-12-07): حصن المسلم كاملًا + تصنيف «فقه الأدعية والأذكار» من موسوعة الأحاديث.

التشغيل من GitHub Actions (المصدران محجوبان عن بعض الشبكات):  python adhkar/fetch_adhkar.py

المصادر:
- hisnmuslim.com/api: نص «حصن المسلم» للشيخ سعيد بن علي بن وهف القحطاني بأبوابه وعدد التكرار، بالعربية والإنجليزية. يُنقل كما هو.
  وترجمات الكتاب ببقية لغاته (HISN_LANGS) من صفحات الموقع نفسه hisnmuslim.com/i/<lang>/<باب> كما هي.
- HadeethEnc.com: أحاديث التصنيف 268 وفروعه (الصحيح والحسن فقط) بنصها وتخريجها ودرجتها وشرحها وترجماتها، كما هي حرفيًا.
  شروطها: ذكرها مصدرًا بوضوح، وعدم تعديل النص، وبقاؤه مجانيًا.
- كل ذكر في الحصن يُطابَق آليًا مع حديثه في الموسوعة (تطابق ألفاظ صارم)؛ إن وُجد أخذ منها الدرجة والشرح والترجمات، وإلا بقي بنص الكتاب.
  المطابقات تُطبع في سجل التشغيل (MATCH) للمراجعة، وما يُرفض منها يوضع في NOMATCH.

الناتج:
  adhkar/ar.json    = {"src", "fetched", "ch": [[رقم الباب, عنوانه, [[id, النص, التكرار, رقم حديث الموسوعة أو 0, التخريج, الدرجة], ...]], ...]}
  adhkar/<lang>.json = {"ch": {رقم الباب: عنوانه}, "it": {id: [الترجمة, التخريج, الدرجة]}}
  adhkar/x-<lang>.json = {رقم حديث الموسوعة: الشرح}   (يُحمَّل عند طلب الشرح أو البحث بالمعنى فقط)
أبواب الحصن أرقامها كما في الكتاب، وأبواب الموسوعة «e<رقم التصنيف>» وعناصرها «e<رقم الحديث>».
عناوين أبواب الحصن بغير العربية والإنجليزية من adhkar/titles/<lang>.json إن وُجد (ترجمة بالمعنى مراجَعة)، وإلا تبقى بالإنجليزية.
"""
import json, os, re, sys, time, unicodedata, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor

API = 'https://hadeethenc.com/api/v1/'
HISN = 'http://www.hisnmuslim.com/api/'
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
ENC_ROOT = '268'            # فقه الأدعية والأذكار
# المطابقة الآلية: 80% فأكثر من ألفاظ الذكر (ثلاثيات) موجودة في حديث الموسوعة، والذكر 7 كلمات فأكثر. وما دون ذلك يُطبع NEAR للمراجعة.
NOMATCH = {'15'}            # (id الذكر في الحصن) مطابقات آلية رُفضت بعد المراجعة: 15 ذكر بعد الوضوء طابق لفظه حديث كفارة المجلس
# مطابقات صحيحة دون الحد الآلي، أُثبتت بعد مراجعة اللفظ (id الذكر في الحصن → رقم الحديث في الموسوعة)
FORCE = {'2': '65725', '10': '3150', '23': '6272', '25': '10635', '35': '6015', '36': '8280', '37': '8281', '43': '6015', '45': '8281', '48': '65104', '53': '5377', '55': '3103', '77': '3008', '85': '3006', '92': '5517', '94': '5508', '97': '66086', '105': '65913', '109': '3006', '111': '65911', '132': '3303', '144': '5493', '146': '66082', '147': '6009', '148': '6270', '152': '6273', '157': '5021', '158': '5022', '163': '65581', '170': '3174', '173': '65010', '179': '66011', '185': '58114', '189': '5337', '193': '3578', '200': '3028', '212': '3058', '214': '6206', '217': '6003', '252': '5382', '254': '5516', '256': '5507'}
DROP = {'145'}             # (أيوب 2026-12-07) تهنئة المولود: ليست حديثًا (من كلام الحسن البصري)، فتُحذف مع بابها
HISN_LANGS = ['bn', 'bs', 'es', 'fa', 'ha', 'hi', 'id', 'pt', 'so', 'sw', 'th', 'yo', 'zh']   # لغات الكتاب في صفحات الموقع غير العربية والإنجليزية
UA = {'User-Agent': 'Mozilla/5.0 (static-site sync)', 'Accept': 'application/json'}


def fetch(url, soft=False):
    for i in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                raw = r.read().decode('utf-8-sig')
            break
        except Exception as e:
            print('retry', url, e, file=sys.stderr)
            if i == 5: raise
            time.sleep(3 * (i + 1))
    try: return json.loads(raw, strict=False)   # ملفات الحصن فيها أسطر داخل النصوص
    except ValueError as e:
        if not soft: raise
        print('BAD JSON (skipped)', url, e); return None


def get(path, **q):
    return fetch(API + path + ('?' + urllib.parse.urlencode(q) if q else ''))


def ok_grade(g):
    g = (g or '').strip()
    return bool(re.match(r'^(صحيح|حسن)', g)) and not re.search(r'ضعيف|موضوع|منكر|باطل', g)


def site_langs():
    s = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    return [x[0] for x in json.loads(re.search(r'/\*LANGS\*/(.*?)/\*/LANGS\*/', s, re.S).group(1))]


TASH = re.compile(r'[ؐ-ًؚ-ٰٟۖ-ۭـ]')


def words(s):
    s = TASH.sub('', s or '')
    s = re.sub('[إأآٱ]', 'ا', s).replace('ى', 'ي').replace('ة', 'ه').replace('ؤ', 'و').replace('ئ', 'ي')
    return re.sub(r'[^ء-ي ]', ' ', s).split()


PRES = re.compile('[\uFB50-\uFD3D\uFD50-\uFDF9\uFE70-\uFEFF]')   # أشكال العرض القديمة في ملفات المصدر تُردّ لحروفها (لا تغيير في اللفظ)
TFIX = {'أذكار الآذان': 'أذكار الأذان', 'مترلا': 'منزلا', 'دعاء ُلبْس': 'دعاء لُبْس', 'أو ُ غلب': 'أو غُلب'}   # أخطاء طباعة في عناوين الأبواب فقط


def clean(s):
    return re.sub(r'[ \t]+', ' ', PRES.sub(lambda m: unicodedata.normalize('NFKC', m.group()), s or '')).strip()


def title(s):
    s = clean(s)
    for a, b in TFIX.items(): s = s.replace(a, b)
    return s


def grams(w, n=3):
    return {' '.join(w[i:i + n]) for i in range(len(w) - n + 1)}


def hisn(lang):
    idx = list(fetch(f'{HISN}{lang}/husn_{lang}.json').values())[0]

    def one(c):
        j = fetch(f'{HISN}{lang}/{c["ID"]}.json', soft=lang != 'ar')   # ملف ترجمة تالف في المصدر: يبقى بابه بالعربية
        return c, list(j.values())[0] if j else []
    with ThreadPoolExecutor(4) as ex:
        return list(ex.map(one, idx))   # بترتيب المصدر: أذكار الصباح والمساء ثم النوم ثم بقية الأبواب


def strip_html(s):
    import html
    return clean(re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))))


def hisn_html(lang, pages):
    """ترجمة الكتاب من صفحات الموقع: {رقم ملف الصوت (= ترتيب الذكر في الكتاب): النص}."""
    def one(c):
        url = f'https://hisnmuslim.com/i/{lang}/{c}'
        for i in range(4):
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA['User-Agent']}), timeout=60) as r:
                    return r.read().decode('utf-8-sig', 'replace')
            except Exception as e:
                print('retry', url, e, file=sys.stderr); time.sleep(3 * (i + 1))
        print('FAIL page', url); return ''
    out = {}
    with ThreadPoolExecutor(4) as ex:
        for p in ex.map(one, pages):
            k = p.find('id="share"'); p = p[:k] if k >= 0 else p
            for b in p.split('<div class="thikr">')[1:]:
                m = re.search(r'/(\d+)\.mp3', b)
                if not m: continue
                k = b.find('<div class="meaning">')
                t = strip_html(b[:k] if k >= 0 else b) or (strip_html(b[k:]) if k >= 0 else '')
                if t: out[m.group(1)] = t
    return out


def ids_of(cat):
    out, page = [], 1
    while True:
        r = get('hadeeths/list/', language='ar', category_id=cat, page=page, per_page=100)
        out += [h['id'] for h in r.get('data', [])]
        m = r.get('meta', {})
        if int(m.get('current_page', page)) >= int(m.get('last_page', page)): break
        page += 1
    return out


def save(name, data, count, floor=0.8):
    fn = os.path.join(HERE, name)
    try: old = json.load(open(fn, encoding='utf-8'))
    except Exception: old = None
    if old is not None:
        cmp = dict(old); cmp.pop('fetched', None); new = dict(data); new.pop('fetched', None)
        if cmp == new: return
        oc = old.get('n', 0) if isinstance(old, dict) else 0
        if oc and count < oc * floor: print('KEEP OLD', name, oc, '->', count); return
    with open(fn, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))


# ترتيب القسم (أيوب 2026-12-12): بلا تقسيم بين الحصن والموسوعة. ما في الموسوعة ويقابل بابًا في الحصن يوضع داخله تحت أذكاره،
# ولا يتكرر حديث طابق ذكرًا في الحصن. الأبواب تنازليًا بعدد الأذكار (المتساوية بترتيب الكتاب)، ثم أبواب الأحكام والآداب والفضائل،
# ثم «الأدعية المأثورة» آخر شيء.
INTO = {'e301': '27', 'e302': '130', 'e303': '10', 'e305': '6', 'e306': '13', 'e307': '35'}   # باب الموسوعة → باب الحصن
TAIL = ['e299', 'e300', 'e309', 'e310', 'e311', 'e312']     # أحكام الدعاء وآدابه وفضائل الذكر: آخر القائمة
LAST = 'e313'                                               # الأدعية المأثورة


def arrange(ch):
    hids = {str(r[3]) for c in ch if c[0][0] != 'e' for r in c[2] if r[3]}
    ch = [[c[0], c[1], [r for r in c[2] if c[0][0] != 'e' or str(r[3]) not in hids]] for c in ch]
    by = {c[0]: c for c in ch}
    for e, h in INTO.items():
        if e in by and h in by: by[h][2] += by.pop(e)[2]
    ch = [c for c in ch if c[0] in by and c[2]]
    pos = {c[0]: i for i, c in enumerate(ch)}
    key = lambda c: (-len(c[2]), pos[c[0]])
    main = sorted([c for c in ch if c[0] not in TAIL and c[0] != LAST], key=key)
    tail = sorted([c for c in ch if c[0] in TAIL], key=key)
    return main + tail + [c for c in ch if c[0] == LAST]


def main():
    stamp = time.strftime('%Y-%m-%d')
    # ---- الموسوعة: فروع التصنيف 268 بترتيبها ----
    cats = get('categories/list/', language='ar')
    subs = [c for c in cats if str(c.get('parent_id')) == ENC_ROOT]
    if not subs: sys.exit('no sub categories under ' + ENC_ROOT)
    cat_ids = {c['id']: ids_of(c['id']) for c in subs}
    seen, order = set(), []
    for c in subs:
        cat_ids[c['id']] = [i for i in cat_ids[c['id']] if not (i in seen or seen.add(i))]
        order += cat_ids[c['id']]
    # بقية الموسوعة كلها للمطابقة مع أذكار الحصن فقط (لا تُعرض)
    more = [i for r in get('categories/roots/', language='ar') for i in ids_of(r['id']) if i not in seen and not seen.add(i)]

    def one_ar(i):
        try: return get('hadeeths/one/', language='ar', id=i)
        except Exception as e: print('FAIL ar', i, e); return None
    with ThreadPoolExecutor(6) as ex:
        ar = {h['id']: h for h in ex.map(one_ar, order + more) if h and ok_grade(h.get('grade'))}
    print('enc kept', len(ar), 'of', len(order) + len(more))

    # ---- حصن المسلم ----
    har, hen = hisn('ar'), hisn('en')
    en_t = {str(c['ID']): clean(c['TITLE']) for c, _ in hen}
    en_x = {str(x['ID']): clean(x.get('TRANSLATED_TEXT')) for _, its in hen for x in its if str(x['ID']) not in DROP}
    eg = [(i, grams(words(h.get('hadeeth')))) for i, h in ar.items()]
    ch, match, aud = [], {}, {}
    for c, its in har:
        rows = []
        for x in its:
            iid, txt = str(x['ID']), clean(x.get('ARABIC_TEXT'))
            if iid in DROP: continue
            m = re.search(r'/(\d+)\.mp3', x.get('AUDIO') or '')
            if m: aud[m.group(1)] = iid
            g = grams(words(txt)); best = None
            if len(g) >= 2 and iid not in NOMATCH and '﴿' not in txt:
                for i, tg in eg:
                    k = len(g & tg)
                    if k and (best is None or k > best[1]): best = (i, k)
                if best and (best[1] / len(g) < 0.8 or len(g) < 5):
                    if best[1] / len(g) >= 0.6: print('NEAR', iid, '->', best[0], f'{best[1]}/{len(g)}', '|', txt[:60], '||', (ar[best[0]].get('title') or '')[:70])
                    best = None
            if FORCE.get(iid) in ar: best = (FORCE[iid], 0)
            hid = best[0] if best else 0
            if hid:
                match[iid] = hid
                print('MATCH', iid, '->', hid, f'{best[1]}/{len(g)}', '|', txt[:60], '||', (ar[hid].get('title') or '')[:70])
            en = 1 if en_x.get(iid) or (hid and 'en' in (ar[hid].get('translations') or [])) else 0
            rows.append([iid, txt, int(x.get('REPEAT') or 1), hid, ar[hid].get('attribution') if hid else '', ar[hid].get('grade') if hid else '', en])
        if rows: ch.append([str(c['ID']), title(c['TITLE']), rows])
    n_h = sum(len(c[2]) for c in ch)
    print('hisn items', n_h, 'chapters', len(ch), 'matched', len(match))
    if n_h < 200: sys.exit('hisn looks incomplete')
    for c in subs:
        rows = [['e' + i, ar[i].get('hadeeth'), 1, i, ar[i].get('attribution'), ar[i].get('grade'), 1 if 'en' in (ar[i].get('translations') or []) else 0] for i in cat_ids[c['id']] if i in ar]
        if rows: ch.append(['e' + c['id'], c['title'], rows])
    ch = arrange(ch)
    total = sum(len(c[2]) for c in ch)
    save('ar.json', {'src': ['حصن المسلم', 'HadeethEnc.com'], 'fetched': stamp, 'n': total, 'ch': ch}, total)
    used = [i for i in ar if i in order or i in match.values()]
    save('x-ar.json', {'n': len(used), 'x': {i: ar[i].get('explanation') or '' for i in used}}, len(used))

    # ---- الترجمات ----
    want = [l for l in site_langs() if l != 'ar']
    jobs = [(l, i) for i in used for l in want if l in (ar[i].get('translations') or [])]
    print('translation requests', len(jobs))

    def one(j):
        try: return j, get('hadeeths/one/', language=j[0], id=j[1])
        except Exception as e: print('FAIL', j, e); return j, None
    got = {}
    with ThreadPoolExecutor(6) as ex:
        for (l, i), h in ex.map(one, jobs):
            if h and h.get('hadeeth'): got.setdefault(l, {})[i] = h
    back = {}
    for iid, hid in match.items(): back.setdefault(hid, []).append(iid)
    for l in want:
        ct = {c['id']: c['title'] for c in (fetch(API + 'categories/list/?language=' + l, soft=True) or [])}
        titles = {'e' + c['id']: ct[c['id']] for c in subs if ct.get(c['id'])}
        try: titles.update(json.load(open(os.path.join(HERE, 'titles', l + '.json'), encoding='utf-8')))
        except Exception: pass
        if l == 'en': titles.update(en_t)
        it = {}
        for i, h in got.get(l, {}).items():
            row = [h.get('hadeeth'), h.get('attribution'), h.get('grade')]
            if i in order: it['e' + i] = row
            for iid in back.get(i, []): it[iid] = row
        hx = en_x if l == 'en' else {}
        if l in HISN_LANGS:
            raw = hisn_html(l, range(0, len(har) + 2))
            hx = {aud[a]: t for a, t in raw.items() if a in aud}
            print('hisn html', l, len(raw), '->', len(hx))
        if hx:
            for iid, t in hx.items():
                if t: it[iid] = [t, (it.get(iid) or ['', '', ''])[1], (it.get(iid) or ['', '', ''])[2]]
        if not it and not titles: continue
        save(l + '.json', {'fetched': stamp, 'n': len(it), 'ch': titles, 'it': it}, len(it))
        xs = {i: h.get('explanation') or '' for i, h in got.get(l, {}).items() if h.get('explanation')}
        if xs: save('x-' + l + '.json', {'n': len(xs), 'x': xs}, len(xs))
        print(l, len(it), len(xs))


if __name__ == '__main__':
    main()
