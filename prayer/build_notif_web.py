# -*- coding: utf-8 -*-
"""آيات إشعارات الموقع بالرسم الإملائي (2026-12-20): الإشعار خارج المصحف، فنصه من Tanzil «Simple Minimal» حرفيًا (mushaf/i).
المواضع نفسها التي في app/notif/index.json (آيات الجمعة qv، وآيات الأذكار adh، والأحزاب 56، والفجر 1-2)، بنفس الترتيب.
مقطع الآية (الأذكار) يُقص بعدد كلماته من موضعه في الآية العثمانية (mushaf/q)، ويُتحقق أن عدد الكلمات متطابق في الرسمين.
التشغيل بعد أي تغيير في build_app_notif.py: python prayer/build_notif_web.py"""
import json, os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
IDX = json.load(open(os.path.join(ROOT, 'app', 'notif', 'index.json'), encoding='utf-8'))
_c = {}


def sura(d, s):
    k = (d, s)
    if k not in _c:
        j = json.load(open(os.path.join(ROOT, 'mushaf', d, '%d.json' % s), encoding='utf-8'))
        _c[k] = j['v'] if isinstance(j, dict) else j
    return _c[k]


def imlaei(s, a1, a2, uth):
    """النص الإملائي للآيات a1..a2، أو للمقطع uth منها (من أي موضع في الآية)."""
    if a1 == a2:
        if sura('q', s)[a1 - 1] == uth:
            return sura('i', s)[a1 - 1]
        uv, iv = sura('q', s)[a1 - 1].split(), sura('i', s)[a1 - 1].split()
        assert len(uv) == len(iv), (s, a1, len(uv), len(iv))
        seg = uth.split()
        for j in range(len(uv) - len(seg) + 1):
            if uv[j:j + len(seg)] == seg:
                return ' '.join(iv[j:j + len(seg)])
        raise SystemExit('لم يوجد المقطع %d:%d' % (s, a1))
    whole = ' '.join(sura('q', s)[a - 1] for a in range(a1, a2 + 1))
    assert whole == uth, (s, a1, a2)
    return ' '.join(sura('i', s)[a - 1] for a in range(a1, a2 + 1))


out = {
    'c': json.load(open(os.path.join(ROOT, 'mushaf', 'i', '1.json'), encoding='utf-8'))['c'],
    'qv': [imlaei(e[0], e[1], e[2], e[3]) for e in IDX['qv']],
    'adh': [imlaei(e[0], e[1], e[2], e[3]) for e in IDX['adh']],
    'salah': imlaei(33, 56, 56, IDX['salah']),
    'fajr': imlaei(89, 1, 2, IDX['fajr']),
}
p = os.path.join(ROOT, 'prayer', 'notif_web.json')
open(p, 'w', encoding='utf-8').write(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
print(len(out['qv']), len(out['adh']), p)
