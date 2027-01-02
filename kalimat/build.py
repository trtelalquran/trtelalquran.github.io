#!/usr/bin/env python3
"""يبني kalimat/i18n/<لغة>.json (2027-01-02) من i18n/kalimat.json وما سبقت ترجمته ومراجعته في مواقع ترتيل الأخرى.
ومعها أسماء السور والترجمة المعتمدة لكل لغة غير العربية (لا مصدر معتمدًا لمعاني الكلمات بغير العربية، فيُعرض معنى الآية). التشغيل من الجذر: python3 kalimat/build.py"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'kit'))
from build_kit import LANGS, texts, save, mean, surahs
HZ, CD, TW = 'i18n/hifz.json', 'i18n/cards.json', 'i18n/tarawih.json'
REUSE = {'start': (HZ, 'start'), 'review': (HZ, 'rev'), 'surah': (HZ, 'surah'), 'find': (HZ, 'surah'), 'hear': (HZ, 'hear'), 'mushaf': (HZ, 'mushaf'), 'tafsir': (HZ, 'meaning'), 'mean': (CD, 'mean'),
         'err': (HZ, 'net'), 'retry': (HZ, 'retry'), 'home': (HZ, 'home'), 'lang': (HZ, 'language'), 'theme': (HZ, 'theme'), 'back': (HZ, 'back'), 'ok': (HZ, 'back')}
for l in LANGS:
    o = {'t': texts('i18n/kalimat.json', REUSE, l)}
    if l != 'ar': o.update(s=surahs(l), m=mean(l))
    save(f'kalimat/i18n/{l}.json', o)
print('kalimat/i18n:', len(LANGS))
