#!/usr/bin/env python3
"""يبني hifz/i18n/<لغة>.json (2026-12-28) من نصوص i18n/hifz.json، ومعها أسماء السور والقرّاء من ملفات الموقع المعتمدة كما هي.
التشغيل من جذر المستودع: python3 hifz/build.py"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = lambda p: json.load(open(os.path.join(ROOT, p), encoding='utf-8'))
T = J('i18n/hifz.json')
# معاني الآيات لغير العربية: ترجمة اللغة المعتمدة في quran-tr/select.json واسمها من فهرسه (والإصدار تقرؤه الصفحة وقت العرض)
Q = os.path.join(os.path.dirname(ROOT), 'quran-tr')
import sys; sys.path.insert(0, ROOT)
import qtr_fresh; qtr_fresh.check(Q)
SEL, IDX = (json.load(open(os.path.join(Q, f), encoding='utf-8')) for f in ('select.json', 'index.json'))
def mean(l):
    k = SEL[l]['tr']; m = IDX[k]
    return {'k': k, 'n': m['title'], 'd': m.get('direction') or 'ltr', 'l': m.get('language_iso_code') or l}
AR_REC = ['محمود خليل الحصري', 'الحصري (المصحف المعلّم)', 'محمد صديق المنشاوي', 'مشاري راشد العفاسي', 'عبدالرحمن السديس', 'سعود الشريم', 'محمد أيوب']
EN_REC = ['Mahmoud Khalil Al-Husary', 'Al-Husary (Teaching)', 'Muhammad Siddiq Al-Minshawi', 'Mishary Rashid Alafasy', 'Abdurrahman As-Sudais', 'Saud Ash-Shuraym', 'Muhammad Ayyoub']
holes = lambda s: sorted(re.findall(r'\{\w\}', s))
LANGS = ['ar'] + sorted(f[:-5] for f in os.listdir(os.path.join(ROOT, 'i18n', 'src')) if not f.startswith('_'))
for l in LANGS:
    t = T[l] if l == 'ar' else {**T['en'], **T.get(l, {})}   # ما لم يُترجم بعد يظهر بالإنجليزية
    bad = [k for k in T['ar'] if k not in t or holes(t[k]) != holes(T['ar'][k])] + [k for k in t if k not in T['ar']]
    if bad: raise SystemExit(f'{l}: {bad}')
    if l == 'ar': t = {**t, 'sources': t['sources'].replace('معاني الآيات: QuranEnc.com', 'التفسير: المختصر، مركز تفسير، CC BY 4.0')}
    out = {'t': t, 's': J(f'maani/i18n/{l}.json')['n'], 'r': {'ar': AR_REC, 'en': EN_REC}.get(l) or J(f'basir/i18n/{l}.json')['r']}
    if l != 'ar': out['m'] = mean(l)
    assert len(out['s']) == 114 and len(out['r']) == 7, l
    json.dump(out, open(os.path.join(ROOT, f'hifz/i18n/{l}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('hifz/i18n:', len(LANGS), 'لغة، وينقصها', sum(len(T['en']) - len(T.get(l, {})) for l in LANGS), 'نصًا')
