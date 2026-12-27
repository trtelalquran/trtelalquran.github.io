#!/usr/bin/env python3
"""يبني hifz/i18n/<لغة>.json (2026-12-28) من نصوص i18n/hifz.json، ومعها أسماء السور والقرّاء من ملفات الموقع المعتمدة كما هي.
التشغيل من جذر المستودع: python3 hifz/build.py"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = lambda p: json.load(open(os.path.join(ROOT, p), encoding='utf-8'))
T = J('i18n/hifz.json')
AR_REC = ['محمود خليل الحصري', 'الحصري (المصحف المعلّم)', 'محمد صديق المنشاوي', 'مشاري راشد العفاسي', 'عبدالرحمن السديس', 'سعود الشريم', 'محمد أيوب']
EN_REC = ['Mahmoud Khalil Al-Husary', 'Al-Husary (Teaching)', 'Muhammad Siddiq Al-Minshawi', 'Mishary Rashid Alafasy', 'Abdurrahman As-Sudais', 'Saud Ash-Shuraym', 'Muhammad Ayyoub']
holes = lambda s: sorted(re.findall(r'\{\w\}', s))
for l, t in T.items():
    bad = [k for k in T['ar'] if k not in t or holes(t[k]) != holes(T['ar'][k])] + [k for k in t if k not in T['ar']]
    if bad: raise SystemExit(f'{l}: {bad}')
    out = {'t': t, 's': J(f'maani/i18n/{l}.json')['n'], 'r': {'ar': AR_REC, 'en': EN_REC}.get(l) or J(f'basir/i18n/{l}.json')['r']}
    assert len(out['s']) == 114 and len(out['r']) == 7, l
    json.dump(out, open(os.path.join(ROOT, f'hifz/i18n/{l}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('hifz/i18n:', ' '.join(T))
