#!/usr/bin/env python3
"""يجلب أحاديث محطة «سور الرقية» من HadeethEnc.com كما هي حرفيًا إلى ruqya/<لغة>.json (2026-12-28).
الشروط كما في hadith/fetch_hadeethenc.py: الصحيح والحسن فقط، ولا تعديل لأي نص، وذكر المصدر.
حديث الفاتحة غير مترجم في الموسوعة فيظهر بالعربية وحدها، واللغة التي لا ترجمة فيها لحديث يظهر لها بالإنجليزية.
الاستعمال من جذر الموقع: python3 stations/fetch_ruqya.py
"""
import glob, json, os, sys
from concurrent.futures import ThreadPoolExecutor
W = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.dirname(W)
sys.path.insert(0, os.path.join(SITE, 'hadith'))
from fetch_hadeethenc import get, ok_grade

IDS = [('66084', [1]), ('65060', [112, 113, 114]), ('6208', [2])]   # الحديث، والسور التي هو دليلها
codes = ['ar'] + sorted(os.path.basename(f)[:-5] for f in glob.glob(os.path.join(SITE, 'i18n/src/[a-z]*.json')))
have = {i: get('hadeeths/one/', language='ar', id=i) for i, _ in IDS}
for i, d in have.items(): assert ok_grade(d['grade']), i


def one(l):
    out = []
    for i, s in IDS:
        k = l if l in have[i]['translations'] else 'en' if 'en' in have[i]['translations'] else None
        if not k: continue
        d = have[i] if k == 'ar' else get('hadeeths/one/', language=k, id=i)
        out.append({'id': i, 's': s, 't': d['hadeeth'].strip(), 'a': d['attribution'].strip(), 'g': d['grade'].strip(), **({'l': k} if k != l else {})})
    return l, out


os.makedirs(os.path.join(W, 'ruqya'), exist_ok=True)
with ThreadPoolExecutor(6) as ex:
    for l, o in ex.map(one, codes):
        assert o and all(x['t'] and x['a'] for x in o), l
        json.dump(o, open(os.path.join(W, 'ruqya', l + '.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
        fb = [x['id'] for x in o if 'l' in x]
        if fb: print(l, 'بالإنجليزية:', fb)
print(len(codes), 'لغة')
