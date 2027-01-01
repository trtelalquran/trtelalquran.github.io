# -*- coding: utf-8 -*-
"""يبني بيانات إشعارات تطبيق ترتيل في app/notif/ من مصادرها المعتمدة، بلا أي نص يُكتب هنا.

التشغيل:  python build_app_notif.py [مسار مستودع quran-tr]   (الافتراضي ../quran-tr)

المصادر (اعتماد 2026-11-30):
- آيات الجمعة: القائمة QV في index.html (قائمة «فضائل القرآن» الموحدة)، ونصها من mushaf/q (مجمع الملك فهد).
- ترجمة معاني الآيات: مستودع quran-tr (QuranEnc.com) بالترجمة المعتمدة لكل لغة في i18n/<lang>.js (tr)، بنصها مع حذف أرقام الحواشي [n] فقط.
- الأحاديث: hadith/notif/<lang>.json (HadeethEnc.com، يجلبها hadith/fetch_hadeethenc.py)، كما هي.
- نصوص الإعلان والدعاء والتهنئة والأزرار: i18n/notif.json (النص المعتمد بالعربية، وترجمته لـ43 لغة بمراجعة ثانية مستقلة).

الناتج:
- app/notif/index.json = {"v", "qv": [[سورة, من, إلى, نص الآيات]...], "fajr": نص الفجر 1-2, "salah": الأحزاب 56 (إشعار ليلة الجمعة بعد العشاء)}
- app/notif/<lang>.json = {"dir", "t": {النصوص}, "h": {"shaban"|"fitr"|"ashr"|"arafah": [النص, التخريج] أو [النص, التخريج, اللغة, الاتجاه] إن عُرض بأقرب لغة أو بالعربية}, "q": [ترجمة كل موضع], "qsrc", "fajr", "salah"}
التطبيق يضمّنها في assets/notif/، وويدجت «فضائل القرآن» يقرأ القائمة نفسها.
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
QTR = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(ROOT), 'quran-tr')
import qtr_fresh; qtr_fresh.check(QTR)
OUT = os.path.join(ROOT, 'app', 'notif')
J = lambda *p: json.load(open(os.path.join(*p), encoding='utf-8'))
# أرقام الأحاديث في الموسوعة: إكمال شعبان (العربية بلفظ أبي هريرة، وغيرها حديث ابن عمر المترجم)، العشر الأواخر، يوم عرفة
H = {'shaban': {'ar': '65492', '*': '4549'}, 'fitr': {'*': '4549'}, 'ashr': {'*': '4944'}, 'arafah': {'*': '8288'}}
# لغة ليس فيها ترجمة للحديث في الموسوعة: يُعرض بأقرب لغة لها إن وُجدت فيها، وإلا بالعربية (قرار 2026-12-01)
NEAR = {'az': ['tr'], 'kk': ['ru'], 'uz': ['ru', 'tr'], 'uk': ['ru'], 'bg': ['bs', 'ru'], 'mk': ['bs'], 'hr': ['bs'], 'sr': ['bs'],
        'ms': ['id'], 'ps': ['fa'], 'de': ['en'], 'nl': ['en'], 'sv': ['en'], 'fr': ['en'], 'it': ['es', 'en'], 'ro': ['es', 'en'], 'el': ['en']}
RTL = {'ar', 'fa', 'ur', 'ps', 'he'}
# آيات إشعار أذكار الصباح والمساء (اعتماد 2026-12-10): آية تتغير كل مرة. [سورة، من، إلى، (أول كلمة، آخر كلمة) للمقطع أو 0 للآية كاملة]
# المقاطع (للآيات الطويلة) تبدأ بعد علامة وقف أو بأول الذكر وتنتهي بنهاية الآية أو بعلامة وقف، فلا ينقص منها معنى؛ وتُعرض بالعربية فقط (لا ترجمة لجزء آية)
ADH = [[40, 55, 55, 0], [13, 28, 28, 0], [2, 152, 152, 0], [50, 39, 39, 0], [7, 205, 205, 0], [33, 41, 42, 0], [30, 17, 17, 0], [76, 25, 25, 0], [3, 191, 191, 0],
       [33, 35, 35, (20, None)],   # وَٱلذَّٰكِرِينَ ٱللَّهَ كَثِيرٗا … إلى آخر الآية
       [29, 45, 45, (14, 17)],     # وَلَذِكۡرُ ٱللَّهِ أَكۡبَرُۗ (بين علامتي وقف)
       [3, 41, 41, (14, None)],    # وَٱذۡكُر رَّبَّكَ كَثِيرٗا وَسَبِّحۡ بِٱلۡعَشِيِّ وَٱلۡإِبۡكَٰرِ (بعد علامة الوقف)
       [62, 10, 10, (10, None)]]   # وَٱذۡكُرُواْ ٱللَّهَ كَثِيرٗا لَّعَلَّكُمۡ تُفۡلِحُونَ
ADH_AR = ['أذكار الصباح', 'أذكار المساء']


def dump(name, obj):
    with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))


def pick(d, i):
    """آية من ملف ترجمة: العنصر الرقمي يحيل إلى آية أخرى (ترجمة مشتركة)، والقائمة [النص، الحاشية]."""
    x = d[i - 1]
    if isinstance(x, int): x = d[x - 1]
    return re.sub(r'\s*\[\d+\]', '', (x[0] if isinstance(x, list) else x) or '').strip()


def main():
    os.makedirs(OUT, exist_ok=True)
    html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    qv = json.loads(re.search(r'const QV = (\[\[.*?\]\]);', html).group(1))
    mus = {}
    q = lambda s: mus.setdefault(s, J(ROOT, 'mushaf', 'q', f'{s}.json'))
    ar_text = lambda s, a, b: ' '.join(q(s)[i - 1] for i in range(a, b + 1))
    def adh_text(s, a, b, w):
        t = ar_text(s, a, b)
        return ' '.join(t.split(' ')[w[0]:w[1]]) if w else t
    dump('index.json', {'v': 1, 'qv': [[s, a, b, ar_text(s, a, b)] for s, a, b in qv], 'fajr': ar_text(89, 1, 2), 'salah': ar_text(33, 56, 56),
                        'adh': [[s, a, b, adh_text(s, a, b, w), 1 if w else 0] for s, a, b, w in ADH]})
    sm = J(ROOT, 'adhkar', 'i18n_sm.json')

    texts = J(ROOT, 'i18n', 'notif.json')
    keys = list(texts['ar'])
    idx = J(QTR, 'index.json')
    hcache = {}
    def hrows(l):
        if l not in hcache:
            try: hcache[l] = {r[0]: r for r in J(ROOT, 'hadith', 'notif', f'{l}.json')['h']}
            except Exception: hcache[l] = {}
        return hcache[l]
    for lang in sorted(texts):
        t = texts[lang]
        assert list(t) == keys, lang
        h = {}
        for k, ids in H.items():
            for src in [lang] + NEAR.get(lang, []) + ['ar']:
                r = hrows(src).get(ids.get(src, ids['*']))
                if r and r[1]:
                    # [النص، التخريج] بلغة الواجهة، أو [النص، التخريج، اللغة، الاتجاه] إن عُرض بلغة أخرى
                    h[k] = [r[1], r[2] or ''] + ([src, 'rtl' if src in RTL else 'ltr'] if src != lang else [])
                    break
        o = {'dir': 'rtl', 't': t, 'h': h, 'adh': ADH_AR if lang == 'ar' else [sm[lang]['adMor'], sm[lang]['adEve']]}
        if lang != 'ar':
            trl = json.loads(re.search(r'window\.TRL=(\{.*\});?\s*$', open(os.path.join(ROOT, 'i18n', f'{lang}.js'), encoding='utf-8').read(), re.S).group(1))
            o['dir'] = trl.get('dir') or 'ltr'
            key = trl.get('tr')
            if key and os.path.isdir(os.path.join(QTR, key)):
                tr = {}
                tq = lambda s: tr.setdefault(s, J(QTR, key, f'{s}.json'))
                join = lambda s, a, b: ' '.join(x for x in dict.fromkeys(pick(tq(s), i) for i in range(a, b + 1)) if x)
                o['q'] = [join(s, a, b) for s, a, b in qv]
                o['fajr'] = join(89, 1, 2)
                o['salah'] = join(33, 56, 56)
                o['adhq'] = ['' if w else join(s, a, b) for s, a, b, w in ADH]
                m = idx.get(key) or {}
                o['qsrc'] = (m.get('title') or key) + ' · QuranEnc.com'
                o['qdir'] = m.get('direction') or o['dir']
        dump(f'{lang}.json', o)
        print(lang, 'hadith', {k: (v[2] if len(v) > 2 else lang) for k, v in h.items()}, 'verses', len(o.get('q', [])) or ('ar' if lang == 'ar' else 0))


if __name__ == '__main__':
    main()
