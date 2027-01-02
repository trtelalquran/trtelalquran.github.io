#!/usr/bin/env python3
"""يولّد بيانات «ترتيل لمكانك» (2026-12-28)، ولا يُعدَّل الناتج يدويًا:
  data/ayat.json    اللغات langs، وآيات الشاشة: [اسم الصفحة، السورة، من، إلى، البسملة قبلها، [نص كل آية]]، وp آية شاشة وقت الصلاة
  i18n/<لغة>.json   نصوص strings.json، ومعنى كل آية بالترتيب نفسه، وpm معنى آية الصلاة، واسم المصدر
الآيات من صفحات «الآيات المشهورة» المعتمدة (ayat/list.json) مما تسعه شاشة واحدة، ونصها من Tanzil حرفيًا (mushaf/i)،
والمعنى حرفيًا: المختصر في التفسير للعربية (mushaf/t)، والترجمة المعتمدة لكل لغة من QuranEnc (مستودع quran-tr).
الاستعمال من جذر الموقع: python3 makan/build.py ، ومستودع quran-tr بجانب هذا المستودع أو في QURAN_TR.
"""
import json, os, re

W = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.dirname(W)
QTR = os.environ.get('QURAN_TR') or os.path.join(SITE, '..', 'quran-tr')
import sys; sys.path.insert(0, SITE)
import qtr_fresh; qtr_fresh.check(QTR)
load = lambda *p: json.load(open(os.path.join(*p), encoding='utf8'))
MAX = 300      # أطول نص يُقرأ من بعيد على شاشة واحدة

def save(p, o):
    p = os.path.join(W, p); os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf8') as f: json.dump(o, f, ensure_ascii=False, separators=(',', ':'))

A = []
for it in load(SITE, 'ayat/list.json')['items']:
    if len(it['r']) > 1: continue
    s, a, b = it['r'][0]; v = load(SITE, 'mushaf/i/%d.json' % s)['v'][a - 1:b]
    assert len(v) == b - a + 1
    if sum(map(len, v)) <= MAX: A.append([it['slug'], s, a, b, int(a == 1 and s not in (1, 9)), v])
UI = load(W, 'strings.json'); NEED = set(UI['ar'])
LG = [l for l in UI if set(UI[l]) >= NEED]                        # اللغة الناقصة لا تُبنى ولا تظهر
native = lambda l: 'العربية' if l == 'ar' else load(SITE, 'i18n/src/%s.json' % l)['name']
PR = [2, 238, 238]      # آية شاشة وقت الصلاة: حافظوا على الصلوات
save('data/ayat.json', {'langs': [[l, native(l)] for l in LG], 'bsm': load(SITE, 'mushaf/i/1.json')['v'][0], 'a': A, 'p': load(SITE, 'mushaf/i/2.json')['v'][237]})

def mean_ar(s, a, b):
    t, out = load(SITE, 'mushaf/t/%d.json' % s), []
    for k in range(a, b + 1):
        x = t[k - 1]; x = x[2] if isinstance(x, list) else x      # تفسير يجمع آيات متتالية يُكتب مرة
        if x not in out: out.append(x)
    return ' '.join(out).replace('_', '')

def mean_tr(key, s, a, b):
    t, out = load(QTR, key, '%d.json' % s), []
    for k in range(a, b + 1):
        x = t[k - 1]
        if isinstance(x, int): x = t[x - 1]                       # «نفس تفسير الآية رقم كذا»
        x = x[0] if isinstance(x, list) else x
        if not (x or '').strip(): return ''                       # آية لم تُترجم بعد في هذه اللغة: تتجاوزها الشاشة
        # علامات الحواشي ([1] و(1) و*) ورقم الآية في أول نصها تُحذف، والحواشي في صفحة الآية (رمز QR)
        x = re.sub(r'\s*(?:\[\d+\]|\(\d+\))|\*', '', re.sub(r'^\s*%d(?!\d)\.?\s*' % k, '', x)).strip()
        if x not in out: out.append(x)
    return ' '.join(out)

DT = load(SITE, 'i18n/dates.json')      # أسماء الأيام والأشهر، للغة لا يعرفها المتصفح
SEL, IDX = load(QTR, 'select.json'), load(QTR, 'index.json'); n = 0
for l in LG:
    s = UI[l]
    if l == 'ar': o = {'s': s, 'src': 'المختصر في التفسير', 'm': [mean_ar(*x[1:4]) for x in A], 'pm': mean_ar(*PR)}
    else:
        c = SEL.get(load(SITE, 'i18n/src/%s.json' % l).get('trLang', l), {}); key = next((c[k] for k in ('tr', 'tf') if c.get(k) in IDX), None)
        assert key, l + ': بلا ترجمة معتمدة'
        o = {'s': s, 'src': IDX[key]['title'], 'm': [mean_tr(key, *x[1:4]) for x in A], 'pm': mean_tr(key, *PR)}
        if IDX[key].get('direction'): o['md'] = IDX[key]['direction']
    if l in DT: o['d'] = {k: DT[l][k] for k in ('w', 'hm', 'gm', 'h', 'g')}
    miss = [x[0] for x, m in zip(A, o['m']) if not m]
    assert o['pm'] and len(miss) < len(A) / 2 and 'fadhkuruni' not in miss, (l, miss)
    if miss: print(l, 'بلا ترجمة:', *miss)
    save('i18n/%s.json' % l, o); n += 1
print(len(A), 'آية ومقطع،', n, 'لغة')
