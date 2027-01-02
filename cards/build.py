#!/usr/bin/env python3
"""يبني cards/i18n/<لغة>.json (2027-01-02) من i18n/cards.json وما سبقت ترجمته ومراجعته في مواقع ترتيل الأخرى.
ومعها أسماء السور والقرّاء والترجمة المعتمدة لكل لغة، وأسماء الآيات المشهورة من ayat/. التشغيل من الجذر: python3 cards/build.py"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'kit'))
from build_kit import J, LANGS, texts, save, mean, surahs, AR_REC, EN_REC
HZ = 'i18n/hifz.json'
REUSE = {'pick': ('i18n/src', 't.ayat', 'الآيات'), 'famous': ('ayat/i18n.json', 'nav'), 'surah': (HZ, 'surah'), 'from': (HZ, 'from_a'), 'to': (HZ, 'to_a'), 'reciter': (HZ, 'reciter'),
         'image': ('salah/content', 'ui.share_image'), 'share': ('i18n/clips.json', 'share'), 'save': (HZ, 'save'), 'cancel': (HZ, 'cancel'), 'close': (HZ, 'close'), 'err': (HZ, 'net'), 'retry': (HZ, 'retry'),
         'all': ('salah/content', 'ui.see_all'), 'home': (HZ, 'home'), 'lang': (HZ, 'language'), 'theme': (HZ, 'theme'), 'back': (HZ, 'back')}
A, N, D = J('ayat/list.json')['items'], J('ayat/i18n.json'), J('i18n/dates.json')
R = {i['slug']: i['r'][0] for i in A if len(i['r']) == 1}
LONG = {'al-mulk', 'as-sajdah', 'ayat-al-dayn', 'ayatay-al-mawarith', 'khawatim-al-imran'}   # أطول من بطاقة واحدة
SETS = [(lambda l: D[l]['hm'][8], ['ayat-al-siyam', 'qurb-allah', 'al-qadr']), (lambda l: D[l]['w'][5], ['awail-al-kahf', 'al-salah-ala-al-nabi'])]
AR_D = {'w': 'الجمعة', 'hm': 'رمضان'}
for l in LANGS:
    g = [[('رمضان', 'الجمعة')[i] if l == 'ar' else f(l), s] for i, (f, s) in enumerate(SETS)]
    g += [[N[l]['c.' + c], [i['slug'] for i in A if i['cat'] == c and i['slug'] in R and i['slug'] not in LONG]] for c in ('mashhura', 'dua', 'akhlaq', 'fadl', 'quran', 'haram')]
    o = {'t': texts('i18n/cards.json', REUSE, l), 's': surahs(l), 'r': {'ar': AR_REC, 'en': EN_REC}.get(l) or J(f'basir/i18n/{l}.json')['r'],
         'f': [[t, [[N[l]['n.' + s], *R[s]] for s in x]] for t, x in g]}
    if l != 'ar': o['m'] = mean(l)
    save(f'cards/i18n/{l}.json', o)
print('cards/i18n:', len(LANGS))
