#!/usr/bin/env python3
"""يولّد ملفات بيانات موقع «إذاعة معاني القرآن» من مستودع التطبيق (2026-12-24)، فالمصدر واحد ولا يُعدَّل الناتج يدويًا:
  data/app.json        فهرس اللغات ومدد السور وصفحات المصحف وطرق الحساب وآيات شاشة الانقطاع
  data/t/<slug>.json   توقيت الآيات كما هو في التطبيق
  i18n/<لغة>.json      نصوص الواجهة وأسماء السور، و<لغة>.webmanifest اسم الموقع على الشاشة الرئيسية
  f/*.woff2            خطوط IBM Plex لغير العربية واللاتينية (هاتان من /fonts)
نص المصحف (/mushaf) والمعاني (/quran-tr) والمدن (/prayer) ومصادر الصوت (/app/audio-sources.json) تُقرأ من مواضعها ولا تُنسخ.
الاستعمال من جذر الموقع: python3 maani/build.py <مستودع التطبيق> [الأيقونة 512]
"""
import gzip, json, os, re, shutil, sys

W = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.dirname(W)
APP = sys.argv[1]; A = os.path.join(APP, 'app/src/main/assets')
load = lambda *p: json.load(open(os.path.join(*p), encoding='utf8'))


def save(name, o):
    p = os.path.join(W, name); os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf8') as f:
        json.dump(o, f, ensure_ascii=False, separators=(',', ':'))


cat, pages = load(A, 'catalog.json'), load(A, 'pages.json')
gz = sum(len(gzip.compress(open(os.path.join(SITE, 'mushaf/q/%d.json' % n), 'rb').read())) for n in range(1, 115))
save('data/app.json', {**cat, 'tafsir': load(A, 'tafsir.json'), 'methods': load(A, 'methods.json'), 'fadail': load(A, 'fadail.json'),
                       'pages': pages['pages'], 'juz': pages['juz'], 'bsm': pages['bsm'], 'kb': pages['kb'], 'qkb': round(gz / 1000)})
os.makedirs(os.path.join(W, 'data/t'), exist_ok=True)
for t in cat['translations']:
    shutil.copyfile(os.path.join(A, 'timing', t['slug'] + '.json'), os.path.join(W, 'data/t', t['slug'] + '.json'))

S = load(APP, 'tools/i18n/strings.json'); keys = S.pop('_keys'); names = load(A, 'surahs.json')
# خطوات الإضافة إلى الشاشة الرئيسية: نصوص الموقع المعتمدة نفسها، والآسامية والسنهالية ليستا فيه
INST = ['instIos1', 'instIos2', 'instIos3', 'instIosA', 'instAdd']
EXTRA = {
    'as': ['ব্ৰাউজাৰৰ বাৰত থকা শ্বেয়াৰ বুটাম {share} টিপক', '{add} বাছনি কৰক', 'স্ক্ৰীনৰ ওপৰৰ ফালে থকা {ok} টিপক', 'হোম স্ক্ৰীনত যোগ কৰক (Add to Home Screen)', 'যোগ কৰক'],
    'si': ['බ්‍රවුසර තීරුවේ ඇති බෙදාගැනීමේ බොත්තම {share} ඔබන්න', '{add} තෝරන්න', 'තිරයේ ඉහළ ඇති {ok} ඔබන්න', 'මුල් තිරයට එක් කරන්න (Add to Home Screen)', 'එක් කරන්න'],
}
home = open(os.path.join(SITE, 'index.html'), encoding='utf8').read()


def install(l):
    if l in EXTRA: return dict(zip(INST, EXTRA[l]))
    if l == 'ar': return {**{k: re.search(r"\b%s: '([^']*)'" % k, home).group(1) for k in INST[:4]}, 'instAdd': 'إضافة'}  # زر آيفون «إضافة»
    t = json.loads(re.search(r'window\.TRL=(\{.*\})', open(os.path.join(SITE, 'i18n/%s.js' % l), encoding='utf8').read(), re.S).group(1))['t']
    return {k: t[k] for k in INST}


apps = load(A, 'apps.json')['title']
RTL = ('ar', 'fa', 'he', 'ps', 'ur')
for l, v in S.items():
    assert len(v) == len(keys) and len(names[l]) == 114, l
    s = dict(zip(keys, v)); s.update(install(l)); s['apps'] = apps.get(l, apps['en'])  # عنوان «تطبيقات ترتيل» كما في التطبيق
    save('i18n/%s.json' % l, {'s': s, 'n': names[l]})
    save('i18n/%s.webmanifest' % l, {
        'id': '/maani/', 'name': s['app_name'], 'short_name': s['app_name'], 'description': s['tagline'], 'lang': l, 'dir': 'rtl' if l in RTL else 'ltr',
        'start_url': '/maani/', 'scope': '/maani/', 'display': 'standalone', 'background_color': '#F6F1E6', 'theme_color': '#F6F1E6',
        'icons': [{'src': '/maani/icons/%s.png' % n, 'sizes': z, 'type': 'image/png', 'purpose': p} for n, z, p in
                  (('192', '192x192', 'any'), ('512', '512x512', 'any'), ('512', '512x512', 'maskable'))]})

from fontTools.ttLib import TTFont
os.makedirs(os.path.join(W, 'f'), exist_ok=True)
for n in ('sans', 'hebrew', 'devanagari', 'thai', 'jp', 'kr', 'sc'):
    for w in ('regular', 'semibold'):
        f = TTFont(os.path.join(A, 'fonts/ui_%s_%s.ttf' % (n, w)), recalcTimestamp=False); f.flavor = 'woff2'
        f.save(os.path.join(W, 'f', '%s-%s.woff2' % (n, w)))
if len(sys.argv) > 2:
    from PIL import Image
    im = Image.open(sys.argv[2]).convert('RGB')
    os.makedirs(os.path.join(W, 'icons'), exist_ok=True)
    for z in (180, 192, 512): im.resize((z, z), Image.LANCZOS).save(os.path.join(W, 'icons/%d.png' % z))
fs = [os.path.join(d, x) for d, _, y in os.walk(W) for x in y]
print(len(S), 'لغة،', len(fs), 'ملفًا،', round(sum(map(os.path.getsize, fs)) / 1e6, 2), 'ميجا')
