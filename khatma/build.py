#!/usr/bin/env python3
"""يبني khatma/i18n/<لغة>.json (2026-12-28) من نصوص i18n/khatma.json، ومعها أسماء السور والقرّاء والأشهر من ملفات الموقع المعتمدة كما هي.
التشغيل من جذر المستودع: python3 khatma/build.py"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = lambda p: json.load(open(os.path.join(ROOT, p), encoding='utf-8'))
T, D, META = J('i18n/khatma.json'), J('i18n/dates.json'), J('mushaf/meta.json')
D['ar'] = {'hm': 'محرم|صفر|ربيع الأول|ربيع الآخر|جمادى الأولى|جمادى الآخرة|رجب|شعبان|رمضان|شوال|ذو القعدة|ذو الحجة'.split('|'), 'h': '{d} {m} {y} هـ', 'gm': 'يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر'.split(), 'g': '{d} {m} {y} م'}
D['en'] = {**D['en'], 'gm': 'January February March April May June July August September October November December'.split(), 'g': '{d} {m} {y}'}
AR_REC = ['سعود الشريم', 'محمد أيوب', 'محمود خليل الحصري', 'محمد صديق المنشاوي', 'مشاري راشد العفاسي', 'عبدالرحمن السديس']   # ترتيب المالك (2026-12-28)
EN_REC = ['Saud Ash-Shuraym', 'Muhammad Ayyoub', 'Mahmoud Khalil Al-Husary', 'Muhammad Siddiq Al-Minshawi', 'Mishary Rashid Alafasy', 'Abdurrahman As-Sudais']
def recs(l):
    if l in ('ar', 'en'): return AR_REC if l == 'ar' else EN_REC
    r = J(f'basir/i18n/{l}.json')['r']                      # بلا المصحف المعلم (الثاني): فيه مهلة للترديد
    r = [re.sub(r'\s*[(（].*?[)）]\s*$', '', x) for i, x in enumerate(r) if i != 1]
    return r[4:] + r[:4]
def hij(t):                                                # قالب التاريخ الهجري بلا اسم اليوم، ومنه الشهر والسنة بلا رقم اليوم
    h = re.sub(r'\s*\(\{w\}\)|\{w\}(?:ที่)?[,،፣]?\s+(?=\S)|[,،፣]?\s*\{w\}$', '', t['h'])
    cut = lambda x: ' '.join(re.sub(r'\{d\}(?:\. | de | ב|-|, |日|,)?|(?<=\})[,،]? \{d\}', '', x.replace('{d}일', '')).split()).strip(' ,،')
    return {'hm': t['hm'], 'h': h, 'my': cut(h), 'gy': cut(t['g'])}
# اسم الشهر الميلادي وحده في عنوان التقويم (الصيغة المجردة) حيث يختلف عنه داخل التاريخ
GN = {'ru': 'январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь',
      'uk': 'січень лютий березень квітень травень червень липень серпень вересень жовтень листопад грудень',
      'el': 'Ιανουάριος Φεβρουάριος Μάρτιος Απρίλιος Μάιος Ιούνιος Ιούλιος Αύγουστος Σεπτέμβριος Οκτώβριος Νοέμβριος Δεκέμβριος',
      'hr': 'siječanj veljača ožujak travanj svibanj lipanj srpanj kolovoz rujan listopad studeni prosinac',
      'fa': ' '.join(D['fa']['gm']).replace('\u0654', '')}
# أول حرف من اسم اليوم (من الأحد) حيث لا يعرف المتصفح اختصاره فيعرضه بالإنجليزية
WD = 'az bs kk mk ps ur uz ha so sw'.split()
holes = lambda s: sorted(re.findall(r'\{\w\}', s))
for l, t in T.items():
    bad = [k for k in T['ar'] if k not in t or holes(t[k]) != holes(T['ar'][k])] + [k for k in t if k not in T['ar']]
    if bad: raise SystemExit(f'{l}: {bad}')
    s = J(f'maani/i18n/{l}.json')['n']
    out = {'t': t, 's': s, 'r': recs(l), 'd': {'gm': D[l]['gm'], 'g': D[l]['g'], **hij(D[l]), **({'gn': GN[l].split()} if l in GN else {}), **({'wd': [w[0].upper() for w in D[l]['w']]} if l in WD else {})}}
    assert len(s) == 114 and len(out['r']) == 6 and len(out['d']['gm']) == len(out['d']['hm']) == 12 and all('{w}' not in out['d'][k] for k in ('h', 'my')) and '{d}' not in out['d']['my'] + out['d']['gy'], l
    json.dump(out, open(os.path.join(ROOT, f'khatma/i18n/{l}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('khatma/i18n:', len(T), 'لغة')
