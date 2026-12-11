# -*- coding: utf-8 -*-
"""نص الآيات بالرسم الإملائي للنسخ والمشاركة في المصحف (أيوب 2026-12-11).

المصدر: Tanzil Quran Text v1.1 من tanzil.net/download (صيغة txt-2: سورة|آية|نص)، حرفيًا دون تغيير:
  simple-min.txt   → mushaf/i/<سورة>.json   (مشكول «Simple Minimal»، المعتمد للنسخ)
  simple-clean.txt → mushaf/ic/<سورة>.json  (بلا تشكيل «Simple Clean»)
الشيء الوحيد المفصول: البسملة التي يلحقها Tanzil بأول آية من كل سورة (عدا الفاتحة والتوبة)، فهي ليست من الآية.
كل ملف ناتج يحمل سطر الترخيص (شرط Tanzil)، ونص الترخيص كاملًا في LICENSE.txt بجانبه.
التشغيل: python mushaf/build_imlaei.py simple-min.txt simple-clean.txt
"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
META = json.load(open(os.path.join(HERE, 'meta.json'), encoding='utf-8'))['surahs']   # [عربي، لاتيني، عدد الآيات، الصفحة]


def build(src, out):
    lines = open(src, encoding='utf-8').read().splitlines()
    head = [l for l in lines if l.startswith('#')]
    title = next(l[1:].strip() for l in head if 'Tanzil Quran Text' in l)
    note = title + ' · Copyright (C) 2007-2026 Tanzil Project · CC BY 3.0 · https://tanzil.net · verbatim copy, changing it is not allowed'
    V = [[] for _ in META]
    for l in lines:
        if not l.strip() or l.startswith('#'): continue
        s, a, t = l.split('|', 2); s, a = int(s), int(a)
        assert a == len(V[s - 1]) + 1, (s, a)
        V[s - 1].append(t)
    bas = V[0][0] + ' '                       # بسملة الفاتحة بنفس رسم الملف
    for i, v in enumerate(V):
        assert len(v) == META[i][2], (i + 1, len(v), META[i][2])
        if i not in (0, 8):
            assert v[0].startswith(bas), (i + 1, v[0][:40])
            v[0] = v[0][len(bas):]
    assert sum(map(len, V)) == 6236
    os.makedirs(out, exist_ok=True)
    for i, v in enumerate(V):
        json.dump({'c': note, 'v': v}, open(os.path.join(out, '%d.json' % (i + 1)), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    open(os.path.join(out, 'LICENSE.txt'), 'w', encoding='utf-8').write('\n'.join(head) + '\n')
    print(out, sum(map(len, V)), 'آية')


if __name__ == '__main__':
    build(sys.argv[1], os.path.join(HERE, 'i'))
    build(sys.argv[2], os.path.join(HERE, 'ic'))
