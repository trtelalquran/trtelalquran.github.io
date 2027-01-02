# -*- coding: utf-8 -*-
"""يبني صفحات البحث (قوقل) بكل اللغات: صفحة لكل قارئ ومصحف وسنة تراويح، وصفحة لكل سورة، وفهرسين، ونسخة من الموقع والمصحف لكل لغة، ثم خرائط الموقع.

المصادر: lists.json و stations.json و lists/*.m3u و mushaf/meta.json (لا يُعدَّل أي منها)، ونصوص اللغات i18n/src/<code>.json.
التشغيل: python build_seo_pages.py   (أعِده بعد أي إضافة للمكتبة أو تعديل في lists.json أو index.html أو mushaf.html أو نصوص لغة)
الناتج (العربية في الجذر، وكل لغة في مجلدها /<code>/):
  reciters.html و surahs.html و reciter/*.html و surah/*.html، ومثلها في <code>/، و<code>/index.html و<code>/mushaf.html
  i18n/<code>.js (نصوص الواجهة)، وروابط hreflang وقائمة اللغات داخل index.html و mushaf.html
  sitemap.xml (فهرس) و sitemap-<code>.xml لكل لغة
إضافة لغة: ضع i18n/src/<code>.json (انسخ en.json وترجمه بالمعنى) ثم أعد التشغيل. لا يُترجم القرآن ولا التفسير هنا: ترجمات المعاني من QuranEnc في mushaf/tr/.
"""
import sys
import json, os, re, html, datetime, glob, hashlib
from urllib.parse import quote, unquote

ROOT = os.path.dirname(os.path.abspath(__file__))
SITE = 'https://trtel.vip/'
TODAY = datetime.date.today().isoformat()
J = lambda p: json.load(open(os.path.join(ROOT, p), encoding='utf-8'))
E = lambda s: html.escape(str(s), quote=True)

META = J('mushaf/meta.json')['surahs']          # [عربي، لاتيني، عدد الآيات، الصفحة]
SURAH_AR = [s[0] for s in META]
LISTS, STN = J('lists.json'), J('stations.json')
AR_DIG = str.maketrans('0123456789', '0123456789')


def fmt_d(sec):
    sec = int(sec or 0); h, m = divmod(sec // 60, 60)
    return f'{h}:{m:02d}:{sec % 60:02d}' if h else f'{m}:{sec % 60:02d}'


def surahs_in(title, url):
    """أرقام السور (1..114) في عنوان التلاوة، وإن لم تُعرف فمن رقم الملف."""
    t = re.sub(r'^سورة\s+', '', title.split(' - ')[0]); found = []
    for seg in re.split(r'[،,]\s*', t):
        seg = re.sub(r'^(سورة|سورتا|سور)\s+', '', seg.strip()); best = -1
        for i, n in enumerate(SURAH_AR):
            if seg.startswith(n) and (len(seg) == len(n) or seg[len(n)] in ' ('):
                if best < 0 or len(n) > len(SURAH_AR[best]): best = i
        if best >= 0 and best + 1 not in found: found.append(best + 1)
    if not found:
        m = re.match(r'(\d{3})', unquote(url.rsplit('/', 1)[-1]))
        if m and 1 <= int(m.group(1)) <= 114: found = [int(m.group(1))]
    return found


def read_m3u(path):
    items, d, t = [], 0, ''
    for line in open(path, encoding='utf-8'):
        line = line.strip()
        if line.startswith('#EXTINF:'):
            a, _, t = line[8:].partition(','); d = int(float(a or 0))
        elif line.startswith('http'):
            title, _, who = t.rpartition(' - ') if ' - ' in t else (t, '', '')
            items.append({'t': title or t, 'who': who, 'u': line, 'd': d})
    return items


# أئمة كل سورة في التراويح بترتيب القراءة، والخانة الفارغة لما لم يثبت اسمه (2026-12-31)
TARIM = J('lists/tarawih-imams.json')
def tar_imams(slug, n):
    y = TARIM['years'].get(slug.rsplit('-', 1)[-1])
    return '، '.join(TARIM['imams'][c] for c in y[n - 1]) if y else ''


def station_items(m, tar=False):
    sk, out, j = m.get('skip') or [], [], 0
    for n in range(1, 115):
        if n in sk: continue
        out.append({'t': 'سورة ' + SURAH_AR[n - 1], 'u': STN['base'] + m['id'] + '/' + f'{n:03d}%20' + quote(SURAH_AR[n - 1]) + '.mp3',
                    'd': m['d'][j] if j < len(m['d']) else 0, 'who': '', 'im': tar_imams(m['id'], n) if tar else ''}); j += 1
    return out


# ---------- جمع الصفحات ----------
pages = []   # {slug, name, kind, items, info}
stn_by_id = {m['id']: m for m in STN['mushaf']}
for x in LISTS['mushaf']:
    slug = x['m3u'].rsplit('/', 1)[-1][:-4]
    m = stn_by_id.get(slug)
    if not m: continue
    kind, who = x['name'].split(' - ', 1)
    pages.append({'slug': slug, 'name': x['name'], 'who': who, 'kind': 'mushaf', 'kindw': kind, 'items': station_items(m), 'x': x,
                  'tag': '' if kind == 'المصحف المرتل' else kind,
                  'desc': f'{kind} كاملًا بصوت {who} من المسجد النبوي، 114 سورة'})
for x in LISTS['partial']:
    slug = x['m3u'].rsplit('/', 1)[-1][:-4]
    who = x['name'].split(' - ', 1)[1]
    pages.append({'slug': slug, 'name': 'تسجيلات من مصحف ' + who, 'who': who, 'kind': 'partial', 'x': x,
                  'items': read_m3u(os.path.join(ROOT, 'lists', slug + '.m3u')), 'desc': f'تسجيلات من مصحف {who} في المسجد النبوي'})
for x in LISTS['reciters']:
    slug = x['m3u'].rsplit('/', 1)[-1][:-4]
    nm = x['name']
    pages.append({'slug': slug, 'name': ('تلاوات ' + nm) if nm != 'تلاوات متنوعة' else 'تلاوات متنوعة لقرّاء مختلفين', 'who': nm, 'kind': 'reciter', 'x': x,
                  'items': read_m3u(os.path.join(ROOT, 'lists', slug + '.m3u')), 'desc': f'تلاوات {nm} من صلوات الحرمين وغيرها'})
tar_by_id = {m['id']: m for m in STN['tarawih']}
for x in sorted(LISTS['tarawih'], key=lambda x: -x.get('sort', 0)):
    slug = x['m3u'].rsplit('/', 1)[-1][:-4]
    m = tar_by_id.get(slug)
    if not m: continue
    pages.append({'slug': slug, 'name': x['name'], 'who': '', 'kind': 'tarawih', 'x': x, 'items': station_items(m, True),
                  'desc': f'{x["name"]} كاملة مرتبة بالسور'})

# فهرس السور: كل تسجيل يُنسب إلى كل سورة في عنوانه
by_surah = {n: [] for n in range(1, 115)}
for p in pages:
    for it in p['items']:
        for n in surahs_in(it['t'], it['u']):
            by_surah[n].append((p, it))

# ربط صفحات الشخص الواحد (مصحفه وتلاواته)
norm = lambda s: re.sub(r'^(د\.|الشيخ)\s*', '', s or '').strip()
same = {}
for p in pages:
    if p['who']: same.setdefault(norm(p['who']), []).append(p)


# ---------- اللغات ----------
SRC = os.path.join(ROOT, 'i18n', 'src')
NAMES = J('i18n/src/_names.json')            # أسماء السور والقرّاء بالحروف اللاتينية (للغات التي لا اسم لها في QuranEnc)
# بيانات ترجمات المعاني من مستودع quran-tr: نسخة محلية بجانب هذا المستودع إن وُجدت، وإلا من الموقع المنشور
import qtr_fresh
qtr_fresh.check(next((d for d in (os.environ.get('QURAN_TR', ''), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'quran-tr')) if d and os.path.isdir(d)), ''))
def TRJ(name):
    for d in (os.environ.get('QURAN_TR', ''), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'quran-tr')):
        if d and os.path.exists(os.path.join(d, name)): return json.load(open(os.path.join(d, name), encoding='utf-8'))
    import urllib.request
    return json.load(urllib.request.urlopen('https://trtel.vip/quran-tr/' + name, timeout=60))
def TRF(key, n):
    """آيات سورة n من ترجمة key (نص، أو [نص، حواشٍ])."""
    return TRJ(f'{key}/{n}.json')
QTEXT = J('mushaf/search.json')['q']             # نص المصحف بالرسم العثماني (مجمع الملك فهد) لكل سورة
SOWAR = TRJ('sowar.json')       # أسماء السور الرسمية بكل لغة من QuranEnc
TRSEL = TRJ('select.json')      # ترجمة المعاني المعتمدة لكل لغة
TRIDX = TRJ('index.json')       # الترجمات المحفوظة
def TRM(key, s):
    """مترجم سورة s فعلًا: (المفتاح، بياناته). السور التي لم تكتمل في ترجمة اللغة مأخوذة من ترجمة أخرى (الحقل fill في quran-tr، 2027-01-01)."""
    m = TRIDX[key]; f = m.get('fill')
    if not f: return key, m
    return (f['from'], TRIDX[f['from']]) if s in f['surahs'] else (key, {**m, 'title': f['title'], 'title_ar': f['title_ar']})
def TRSRC(C, key, s):
    k, m = TRM(key, s)
    if m.get('src'): return f'{E(m["title"])} (<a href="{E(m["src"])}" rel="noopener">{E(m.get("src_name") or m["src"])}</a>)'      # ترجمة من غير QuranEnc: لا تُذكر QuranEnc
    return E(C.t('qSrc', t=m['title'], v=m['version'])) + f' (<a href="https://quranenc.com/{C.L["qe"]}/browse/{k}" rel="noopener">QuranEnc.com</a>)'

# نصوص العربية (الأصل): نفس مفاتيح قسم p في ملفات اللغات
AR = {
    'qTitle': '{s} مكتوبة كاملة بالرسم العثماني مع تفسيرها | ترتيل',
    'qDesc': 'اقرأ {s} مكتوبة كاملة ({ay} آية) بالرسم العثماني من مصحف المدينة، مع تفسيرها من المختصر في تفسير القرآن الكريم، واستمع إلى تلاواتها.',
    'qH1': '{s} مكتوبة مع تفسيرها', 'qLead': 'السورة رقم {no} في المصحف، وعدد آياتها {ay}، وتبدأ في الصفحة {pg}.',
    'qListen': 'استمع إلى تلاواتها', 'qText': 'نص السورة مع تفسيرها', 'qSrc': 'التفسير: المختصر في تفسير القرآن الكريم، مركز تفسير للدراسات القرآنية.', 'qNote': '',
    'brand': 'ترتيل', 'siteName': 'ترتيل — تلاوات من القرآن الكريم', 'live': 'الإذاعة المباشرة', 'crumbL': 'مسار الصفحة', 'logoAlt': 'شعار ترتيل',
    'navRec': 'القرّاء والمصاحف', 'navSur': 'السور', 'navMus': 'المصحف', 'play': 'تشغيل', 'dl': 'تحميل',
    'surahX': 'سورة {s}', 'zipAll': 'تحميل الكل ZIP ({mb} MB)', 'm3u': 'قائمة M3U للتطبيقات', 'arch': 'الصفحة في الأرشيف',
    'recs': 'التسجيلات ({n})', 'nRec': '{n} تسجيلًا', 'nTil': '{n} تلاوة',
    'recTitle': '{name} mp3 — استماع وتحميل | ترتيل',
    'recDesc': '{desc}: {n} تسجيلًا (نحو {h} ساعة) للاستماع المباشر والتحميل mp3 مجانًا، مع إذاعة ترتيل للقرآن الكريم على مدار الساعة.',
    'recLead': '{desc}. {n} تسجيلًا، نحو {h} ساعة. اضغط ▶ للاستماع هنا، أو حمّل الملف.',
    'tarIms': 'أئمة هذه السنة: {n}',
    'kMushaf': 'المصاحف المرتلة', 'kPartial': 'مصاحف غير مكتملة', 'kReciter': 'القرّاء', 'kTarawih': 'تراويح المسجد النبوي',
    'readMushaf': 'اقرأ السورة في المصحف مع التفسير',
    'surTitle': 'سورة {s} mp3 بصوت أئمة المسجد النبوي والحرمين | ترتيل',
    'surDesc': 'استمع وحمّل سورة {s} ({en}) mp3: {n} تلاوة من مصاحف أئمة المسجد النبوي وتراويحه وصلوات الحرمين، مثل الحذيفي والبدير والمعيقلي والثبيتي والقاسم. آياتها {ay}.',
    'surLead': 'سورة {s}، رقمها {no} في المصحف، وآياتها {ay}، وتبدأ في الصفحة {pg}. هنا {n} تلاوة لها: اضغط ▶ للاستماع أو حمّل الملف.',
    'recsTitle': 'القرّاء ومصاحف المسجد النبوي وتراويحه mp3 — ترتيل',
    'recsDesc': 'فهرس القرّاء: المصاحف المرتلة لأئمة المسجد النبوي (الحذيفي، البدير، المعيقلي، الثبيتي، القاسم، الجهني، محمد أيوب وغيرهم)، وتراويح المسجد النبوي من 1411 إلى 1447هـ، وتلاوات الحرمين، للاستماع والتحميل mp3.',
    'recsH1': 'القرّاء والمصاحف',
    'recsLead': 'كل مصحف وقارئ وسنة تراويح في صفحة مستقلة للاستماع والتحميل. والإذاعة المباشرة تجمعها كلها على مدار الساعة.',
    'sursTitle': 'سور القرآن الكريم mp3 بأصوات أئمة المسجد النبوي والحرمين — ترتيل',
    'sursDesc': 'فهرس سور القرآن الكريم الـ114: لكل سورة صفحة فيها كل تلاواتها من مصاحف أئمة المسجد النبوي وتراويحه وصلوات الحرمين، للاستماع والتحميل mp3 مجانًا.',
    'sursH1': 'سور القرآن الكريم',
    'sursLead': 'اختر السورة لتسمعها بأصوات أئمة المسجد النبوي والحرمين، أو تقرأها في المصحف مع التفسير المختصر.',
    # تعريف ترتيل في كتلة «عن ترتيل» المطوية (اعتمده المالك 2026-12-14)
    'ab1h': 'ترتيل: تلاوات من القرآن الكريم',
    'ab1': 'ترتيل موقع وقفي مجاني للاستماع إلى القرآن الكريم، يجمع تلاوات من القرآن الكريم لعدد من المشايخ، بالإضافة إلى تراويح المسجد النبوي وأصحاب الفضيلة أئمته، في مكان واحد بلا إعلانات ولا تسجيل.',
    'ab2h': 'إذاعة قرآن مباشرة على مدار الساعة',
    'ab2': 'تبث إذاعة ترتيل تلاوات متصلة ليلًا ونهارًا، تنتقل بين الختمات والسور دون توقف. يمكنك الاستماع إليها من الموقع، أو تشغيلها في أي مشغّل صوتي برابط البث المباشر أو قائمة M3U، أو متابعتها بودكاست، أو أن تطلبها من أليكسا بصوتك.',
    'ab3h': 'مصاحف أئمة المسجد النبوي وتراويحه',
    'ab3': 'في المكتبة مصاحف كاملة مرتبة بالسور، وصلوات التراويح في المسجد النبوي على مدى السنوات، وتلاوات مختارة لكل قارئ. لكل مصحف وقارئ وسنة تراويح صفحة مستقلة تستمع منها إلى أي سورة أو تحمّلها بصيغة mp3 لتسمعها دون إنترنت.',
    'ab4h': 'المصحف والتفسير وترجمة المعاني',
    'ab4': 'اقرأ القرآن الكريم في المصحف داخل الموقع مع التفسير المختصر، وترجمات معاني القرآن المعتمدة بعشرات اللغات. وفي الصفحة الرئيسية كل يوم آية وتفسيرها، وفوائد للتدبر، وحديث نبوي صحيح مع شرحه.',
    'ab5h': 'مواقيت الصلاة والأذكار',
    'ab5': 'مواقيت الصلاة لمدينتك مع العدّ التنازلي للصلاة القادمة والتنبيه بالأذان، وأذكار الصباح والمساء والأدعية في تبويب خاص.',
    'ab6h': 'بأكثر من 40 لغة',
    'ab6': 'واجهة ترتيل مترجمة إلى 44 لغة، ولكل لغة صفحاتها، ليصل القرآن الكريم إلى المسلمين في كل مكان.',
    'ab7h': 'تطبيق ترتيل',
    'ab7': 'قريبًا بإذن الله تطبيق ترتيل على Google Play وأندرويد أوتو ومتجر هواوي، بالإذاعة والمصاحف ومواقيت الصلاة.',
    'waqf': 'هذه الإذاعة وقف لله تعالى، ساهم في نشرها، فالدال على الخير كفاعله.', 'langs': 'اللغات',
}
ARABIC_SCRIPT = {'arabic'}   # لغات تُكتب بالحرف العربي: تبقى أسماء القرّاء كما هي


def load_langs():
    out = {}
    for f in sorted(glob.glob(os.path.join(SRC, '*.json'))):
        code = os.path.basename(f)[:-5]
        if code.startswith('_'): continue
        L = json.load(open(f, encoding='utf-8')); L['code'] = code
        en = out.get('en') or json.load(open(os.path.join(SRC, 'en.json'), encoding='utf-8'))
        for sec in ('t', 'm', 'x', 'p'):          # ما لم يُترجم بعد يظهر بالإنجليزية بدل مفتاح فارغ
            L[sec] = {**en[sec], **L.get(sec, {})}
        names = SOWAR.get(L.get('sowar', code)) if L.get('sowar', code) else None
        s = list(names) if names and len(names) == 114 and not L.get('latinSurahs') else list(NAMES['surahs_latin'])
        s = [re.sub(r'\s*-\s+', '-', re.sub(r'\s+', ' ', x)).strip() for x in s]     # تنظيف مسافات زائدة في بعض القوائم
        s = [x.title() if sum(c.isupper() for c in x) > sum(c.islower() for c in x) else x for x in s]   # أسماء مكتوبة بحروف كبيرة كلها (hr, mk, ro)
        s = [re.sub(r"^S[ûu]r[ae]tu(?:'[a-zş]-|\s+)", '', x) for x in s] if code == 'tr' else s       # «Sûretu'l-Haşr» → «Haşr» لأن كلمة «Sure» تُضاف قبله
        for k, v in (L.get('s_fix') or {}).items(): s[int(k) - 1] = v
        L['s'] = s
        L['t'].setdefault('fatiha', s[0]) if 'fatiha' in json.load(open(f, encoding='utf-8')).get('t', {}) else L['t'].update(fatiha=s[0], nas=s[113])
        kt, ht = J(f'khatma/i18n/{code}.json')['t'], J(f'hifz/i18n/{code}.json')['t']   # أزرار إشعار الورد: نصوص صفحتي الختمة والحفظ نفسها (2026-12-28)
        L['t'].update(wrFin=kt['finish'], wrRead=kt['read'], wrRev=ht['rev_go'])
        L.setdefault('qe', code if code in SOWAR else 'en')
        L['rec'] = {} if L.get('script') in ARABIC_SCRIPT else {**NAMES['reciters_latin'], **(L.get('rec') or {})}
        if L.get('script') in ARABIC_SCRIPT: L['rec'] = dict(L.get('rec') or {})
        sel = TRSEL.get(L.get('trLang', code), {})
        L['tr'] = sel.get('tr') if sel.get('tr') in TRIDX else None
        L['tf'] = sel.get('tf') if sel.get('tf') in TRIDX else None
        out[code] = L
    return {'en': out['en'], **{k: v for k, v in out.items() if k != 'en'}} if 'en' in out else out


LANGS = load_langs()
LANG_LIST = [[c, L['name'], L['dir']] for c, L in LANGS.items()]
# لغات بلا واجهة مترجمة: تفتح بواجهة لغة بلدها الرسمية (base) مع ترجمة معانيها، ولا صفحات مستقلة لها (حتى لا تتكرر الصفحات في البحث)
FALLBACK = {k: v for k, v in J('i18n/src/_fallback.json').items() if not k.startswith('_') and k not in LANGS and (v['base'] in LANGS or v['base'] == 'ar')}
for c, v in FALLBACK.items():
    sel = TRSEL.get(c, {})
    LANG_LIST.append([c, v['name'], v['dir'], v['base'], sel.get('tr') if sel.get('tr') in TRIDX else '', sel.get('tf') if sel.get('tf') in TRIDX else ''])
# ترتيب قائمة اللغات (2026-11-27): العربية ثم الإنجليزية، ثم لغات البلدان الأكثر مسلمين بحسب عددهم، ثم الباقي، والفارسية آخرًا
LORDER = 'en id ur bn hi tr ha ms uz ps sw so am az kk ku fr ru ff yo tg ky ug prs ta ml te zh sq bs tl th'.split()
LANG_LIST.sort(key=lambda x: (2, 0, '') if x[0] == 'fa' else (0, LORDER.index(x[0]), '') if x[0] in LORDER else (1, 0, x[0]))
ALL = ['ar'] + list(LANGS)
SRE = re.compile('(^|[\\s،(])(' + '|'.join(sorted(map(re.escape, SURAH_AR), key=len, reverse=True)) + ')(?=$|[\\s،)])')


class Ctx:
    """سياق لغة واحدة: النصوص ودوال ترجمة العناوين والأسماء (نفس منطق trTitle و trRec في index.html)."""
    def __init__(self, code):
        self.code, self.L = code, LANGS.get(code)
        self.ar = code == 'ar'
        self.P = AR if self.ar else {**self.L['p'], 'waqf': self.L['t']['waqf'], 'langs': self.L['t']['langs']}
        self.dir = 'rtl' if self.ar else self.L['dir']
        self.pre = '' if self.ar else code + '/'
        self.snames = SURAH_AR if self.ar else self.L['s']
        self.rec_keys = [] if self.ar else sorted(self.L['rec'], key=len, reverse=True)

    def t(self, k, **kw):
        s = self.P[k]
        for a, b in kw.items(): s = s.replace('{' + a + '}', str(b))
        return s

    def title(self, t):
        if self.ar: return t
        X = self.L['x']
        t = re.sub(r'^(?:سورة\s+)?من\s+(.+?)\s+إلى\s+', lambda m: m.group(1) + ' – ', t)      # «من كذا إلى كذا» ← «كذا – كذا»
        t = re.sub(r'^سورة\s+(?=مختارات من \d)', '', t)   # «سورة مختارات من 41 سورة»: كلمة «سورة» الأولى زائدة في الترجمة (2026-12-27)
        if '{s}' in X['surah']:   # لغات يأتي فيها اسم السورة قبل كلمة «سورة» (مثل «{s}章»)
            # الاسم يُترجم هنا لا في الخطوة التالية: اللاحقة الملتصقة به بلا مسافة («章») كانت تمنع استبداله فيبقى عربيًا (2026-12-27)
            t = re.sub(r'^سورة\s+(' + SRE.pattern.split(')(', 1)[1].split(')(?=', 1)[0] + r')(?=$|[\s،)])', lambda m: X['surah'].replace('{s}', self.snames[SURAH_AR.index(m.group(1))]), t)
        else:
            t = re.sub(r'^سورة\s+', lambda m: X['surah'], t)
        t = SRE.sub(lambda m: (X['comma'] if m.group(1) == '،' else m.group(1)) + self.snames[SURAH_AR.index(m.group(2))], t)
        t = t.replace('، ' if X['comma'] in '、，' else '،', X['comma'])   # الفاصلة الصينية واليابانية لا تتبعها مسافة
        t = re.sub(r'(\d+)هـ', lambda m: X['ah'].replace('$1', m.group(1)), t)
        t = re.sub(r'مختارات من (\d+) سورة - أولها', lambda m: X['sel'].replace('$1', m.group(1)), t)
        for a, b in (('تراويح المسجد النبوي', 'tarawih'), ('المصحف المرتل', 'recited'), ('مصحف الحرمين', 'haramain'), ('مصحف غير مكتمل', 'incomplete')):
            t = t.replace(a, X[b])
        for a in self.rec_keys: t = t.replace(a, self.L['rec'][a])
        return t

    def who(self, r):
        if self.ar or not r: return r
        if r == 'تلاوات متنوعة': return self.P['whoVarious']
        X, rec = self.L['x'], self.L['rec']
        out = (X['comma'] + ('' if X['comma'] in '、，' else ' ')).join(rec.get(n, n) for n in r.split('، '))
        return out if out != r else self.title(r)

    def surah(self, n): return self.t('surahX', s=self.snames[n - 1])

    def alt(self, p):
        """الاسم اللاتيني بين قوسين بعد اسم القارئ المكتوب بحروف اللغة (recAlt في ملف اللغة)، لمن يبحث به (2026-12-27)."""
        if self.ar or not self.L.get('recAlt') or p['kind'] == 'tarawih': return ''
        a, b = NAMES['reciters_latin'].get(p['who']), self.L['rec'].get(p['who'])
        return f' ({a})' if a and b and a != b and p['who'] != 'تلاوات متنوعة' else ''

    def kindw(self, k): return k if self.ar else self.L['x']['haramain' if k == 'مصحف الحرمين' else 'recited']

    def name(self, p):
        if self.ar: return p['name']
        k = p['kind']
        if k == 'mushaf': return self.kindw(p['kindw']) + ' - ' + self.who(p['who'])
        if k == 'partial': return self.t('namePartial', who=self.who(p['who']))
        if k == 'reciter': return self.P['nameVarious'] if p['who'] == 'تلاوات متنوعة' else self.t('nameReciter', who=self.who(p['who']))
        return self.title(p['name'])

    def desc(self, p):
        if self.ar: return p['desc']
        k = p['kind']
        if k == 'mushaf': return self.t('descMushaf', kind=self.kindw(p['kindw']), who=self.who(p['who']))
        if k == 'partial': return self.t('descPartial', who=self.who(p['who']))
        if k == 'reciter': return self.P['nameVarious'] if p['who'] == 'تلاوات متنوعة' else self.t('descReciter', who=self.who(p['who']))
        return self.t('descTarawih', name=self.title(p['name']))


# ---------- القالب ----------
ind = lambda n: ''.join('٠١٢٣٤٥٦٧٨٩'[int(d)] for d in str(n))   # أرقام الآيات: خط حفص يرسمها علامة آية
QCSS = ("@font-face{font-family:Hafs;src:url(FONT) format('truetype');font-display:swap}"
        ".ay{border-bottom:1px solid var(--line);padding:14px 0}.q{font:28px/2.1 Hafs,Amiri,serif;direction:rtl;text-align:right;margin:0 0 6px;color:var(--ink)}.q:empty{min-height:1em}"
        ".bsm{text-align:center;margin:14px 0}.tx{margin:0;line-height:1.75}.tx b{color:var(--gold)}.fn{font-size:13px;color:var(--mut);white-space:pre-line;margin:6px 0 0}"
        ".qw{font-weight:700;color:var(--gold)}.src{font-size:13px;color:var(--mut);margin:16px 0}@media(max-width:480px){.q{font-size:24px}}")
CSS = """:root{--bg:#f5efe2;--bg2:#fbf6ea;--ink:#22303f;--mut:#7d6f52;--gold:#a8873a;--line:#dccfae;--on:#22303f;--on-ink:#f5efe2;
--display:'Amiri','Traditional Arabic',serif;--body:'IBM Plex Sans Arabic','Segoe UI',Tahoma,sans-serif;color-scheme:light}
:root[data-theme="dark"]{--bg:#0f1a26;--bg2:#17283b;--ink:#e9e2d0;--mut:#8fa3b8;--gold:#c9a35a;--line:#23344a;--on:#c9a35a;--on-ink:#0f1a26;color-scheme:dark}
:root[data-skin="black"]{--bg:#000;--bg2:#0c0c0c;--ink:#e2e2e2;--mut:#8f8f8f;--gold:#cfcfcf;--line:#262626;--on:#e2e2e2;--on-ink:#000}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:400 16px/1.7 var(--body)}
a{color:inherit}.wrap{max-width:860px;margin:0 auto;padding:18px 16px 40px}
header.top{display:flex;align-items:center;gap:12px;justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:12px}
header.top .brand{display:flex;align-items:center;gap:10px;text-decoration:none;font:700 20px var(--display)}
header.top img{width:40px;height:40px;border-radius:10px}
.live{display:inline-flex;align-items:center;gap:6px;background:var(--on);color:var(--on-ink);text-decoration:none;border-radius:999px;padding:7px 14px;font:500 14px var(--body);white-space:nowrap}
.live:before{content:"";width:8px;height:8px;border-radius:50%;background:#d9534f}
nav.crumb{font-size:13px;color:var(--mut);margin:14px 0 4px}nav.crumb a{color:var(--mut)}
h1{font:700 30px/1.35 var(--display);margin:6px 0 6px}h2{font:700 21px var(--display);margin:26px 0 8px;color:var(--gold)}
p.lead{color:var(--mut);margin:0 0 14px}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.chips a{border:1px solid var(--line);background:var(--bg2);border-radius:999px;padding:4px 12px;text-decoration:none;font-size:14px}
ul.tr{list-style:none;padding:0;margin:0;border:1px solid var(--line);border-radius:14px;background:var(--bg2);overflow:hidden}
ul.tr li{display:flex;align-items:center;gap:10px;padding:9px 12px;border-top:1px solid var(--line)}ul.tr li:first-child{border-top:0}
ul.tr .pl{flex:none;width:34px;height:34px;border-radius:50%;border:0;background:var(--on);color:var(--on-ink);cursor:pointer;display:grid;place-items:center}
ul.tr .pl svg{width:15px;height:15px;fill:currentColor}ul.tr .pl:empty:before{content:"";width:15px;height:15px;background:currentColor;clip-path:polygon(33.3% 20.8%,33.3% 79.2%,79.2% 50%)}ul.tr li.on{--line:color-mix(in srgb,var(--gold) 45%,transparent);background:color-mix(in srgb,var(--gold) 20%,transparent);box-shadow:inset 0 0 0 2px var(--gold)}ul.tr li.on .t b{color:var(--gold);font-weight:700}ul.tr li.on .pl{background:var(--gold);color:var(--bg)}
ul.tr li.go .pl:empty:before{clip-path:polygon(16% 12%,42% 12%,42% 88%,58% 88%,58% 12%,84% 12%,84% 88%,16% 88%)}
ul.tr .t{flex:1;min-width:0}ul.tr .t b{font-weight:500}ul.tr .t small{display:block;color:var(--mut);font-size:13px}
ul.tr .t small a{color:var(--mut)}ul.tr li>small{color:var(--mut);font-size:13px}ul.tr .dl{flex:none;font-size:13px;color:var(--mut)}
.chips:empty{display:none}@media(min-width:720px){.rl{display:grid;grid-template-columns:auto 1fr;align-items:end;column-gap:16px}.rl .tr{grid-column:1/3}.rl .lk{grid-area:1/2;justify-content:end;margin:0 0 8px}}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.grid a{display:block;border:1px solid var(--line);background:var(--bg2);border-radius:12px;padding:8px 10px;text-decoration:none}
.grid a small{display:block;color:var(--mut);font-size:12.5px}
.cols{columns:2 260px;column-gap:16px}.cols a{display:block;break-inside:avoid;padding:6px 0;border-bottom:1px dashed var(--line);text-decoration:none}
.cols a small{color:var(--mut)}
#bar{position:sticky;bottom:0;margin-top:16px;background:var(--bg2);border:1px solid var(--line);border-radius:14px;padding:8px 12px;display:none}
#bar.on{display:block}#bar b{display:block;font-weight:500;font-size:14px}#bar audio{width:100%;height:36px}
footer{margin-top:34px;border-top:1px solid var(--line);padding-top:14px;color:var(--mut);font-size:14px;text-align:center}
footer a{color:var(--mut)}"""

CSS += """
.lg{margin:14px 0 0}.lg summary{cursor:pointer;display:inline-flex;align-items:center;gap:6px;list-style:none}.lg summary::-webkit-details-marker{display:none}
.lg summary svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.6}
.lg div{display:flex;flex-wrap:wrap;gap:6px 12px;justify-content:center;margin-top:10px}.lg a{text-decoration:none}.lg a[aria-current]{color:var(--ink);font-weight:600}
html:not([lang="ar"]) h1,html:not([lang="ar"]) h2,html:not([lang="ar"]) header.top .brand{font-family:var(--body),system-ui,sans-serif}
html:not([lang="ar"]) h1{font-size:26px}html:not([lang="ar"]) h2{font-size:19px}"""

HEAD_JS = "(function(){try{var t=localStorage.getItem('theme'),d=document.documentElement;if(!t&&!localStorage.getItem('prayer'))t='dark';if(t==='dark'||t==='gold'||t==='black')d.setAttribute('data-theme','dark');if(t==='black')d.setAttribute('data-skin','black');}catch(e){}})();"
PLAY_JS = """(function(){var A='https://archive.org/download/',S='https://files.trtel.vip/a/',B=window.TrtelNative?[S,A]:[S,'https://cdn.trtel.vip/a/',A],k=0,bar=document.getElementById('bar'),au=bar.querySelector('audio'),nm=bar.querySelector('b'),cur=null;
// رابط التلاوة مكتوب في السطر مرة واحدة (زر التحميل)، ومنه يُملأ data-u (2026-12-31؛ ومثله في offline.js)
// السطر المختصر (2027-01-01): الصفحة تكتب <li data-u="المسار بعد البادئة"><b>الاسم</b><small>التفاصيل</small></li>، وهنا يُبنى شكله الكامل.
// والمسار يبدأ بـ/ في صفحة القارئ (قبله data-i)، ويغيب في صفحة السورة إن كان «عنصر القارئ من رابطه في السطر/data-f»
// (زر التشغيل، والاسم والتفاصيل داخل .t، ورابط التحميل) قبل أي سكربت آخر، فيبقى ما بعده كما كان
[].forEach.call(document.querySelectorAll('ul.tr[data-p]'),function(ul){[].forEach.call(ul.children,function(l){if(l.querySelector('.pl'))return;
var u=l.getAttribute('data-u'),m,b=document.createElement('button'),t=document.createElement('span'),a=document.createElement('a');
if(u===null){m=l.querySelector('small a[href*="reciter/"]');m=m&&/reciter\\/([^\\/]+)\\.html$/.exec(m.getAttribute('href'));u=m?m[1]+'/'+ul.getAttribute('data-f'):'';}
else if(u.charAt(0)==='/')u=ul.getAttribute('data-i')+u;
b.className='pl';b.setAttribute('aria-label',ul.getAttribute('data-p'));t.className='t';while(l.firstChild)t.appendChild(l.firstChild);
a.className='dl';a.rel='nofollow';a.href=/^https?:/.test(u)?u:A+'trtel-alquran-'+u;a.textContent=ul.getAttribute('data-d');
l.appendChild(b);l.appendChild(t);l.appendChild(a);l.dataset.u=a.href;});});
[].forEach.call(document.querySelectorAll('ul.tr li:not([data-u])'),function(l){var a=l.querySelector('a.dl');if(a)l.dataset.u=a.href;});
function at(u){return u.indexOf(A)===0?B[k]+u.slice(A.length):u;}
// السطر الشغال: إطار ذهبي وزر إيقاف. وداخل الصفحة الرئيسية يشغّله مشغّلها نفسه (TrRow) ويخبرنا بالشغال (TrNow)، فلا مشغّلان (2027-01-01)
var mk=null;function mark(l,p){if(mk&&mk!==l)mk.querySelector('.pl').removeAttribute('aria-pressed');if(l||mk)[].forEach.call(document.querySelectorAll('ul.tr li.on'),function(x){if(x!==l)x.classList.remove('on','go');});
mk=l;if(l){l.classList.add('on');l.classList.toggle('go',!!p);l.querySelector('.pl').setAttribute('aria-pressed',!!p);}}
function key(u){u=String(u||'').replace(/^https:\\/\\/(archive\\.org\\/download|(files|cdn)\\.trtel\\.vip\\/a)\\//,'');try{return decodeURIComponent(u);}catch(e){return u;}}
window.TrNow=function(u,p){if(!u){if(mk&&au.paused)mark(null);return;}var f=null,q=key(u);[].some.call(document.querySelectorAll('ul.tr li[data-u]'),function(l){if(key(l.dataset.u)===q)f=l;return f;});if(f||mk)mark(f,p);};
window.TrNx=function(d){var n=cur&&(d<0?cur.previousElementSibling:cur.nextElementSibling);if(n)go(n);};
function shell(li){try{return parent!==window&&!li.dataset.b&&parent.TrRow&&parent.TrRow(li.dataset.u);}catch(e){return false;}}
au.addEventListener('play',function(){mark(cur,true);});au.addEventListener('pause',function(){if(mk===cur)mark(cur,false);});
function go(li){cur=li;mark(li,true);var u=li.dataset.u;nm.textContent=li.querySelector('.t b').textContent;bar.classList.add('on');
au.dataset.u=u;pos=0;au.src=at(u);au.play().catch(function(){});}
// تعثّر المصدر: نكمل من المصدر التالي ومن الثانية نفسها. والصوت العالق بلا خطأ 15ث يُعامل كتعثّر (2026-12-22؛ في التطبيق يتولاه مشغّله)
// بطء السيرفر: انتظار 8ث أو توقفان أثناء السماع خلال 3 دقائق ينقل إلى Cloudflare فقط، ولا انتقال بعدها بسبب البطء
var pos=0,pt=-1,pa=0,fr=true,st=[];
function sl(){return k===0&&B.length>2;}
au.addEventListener('loadstart',function(){fr=true;});au.addEventListener('playing',function(){fr=false;});
au.addEventListener('waiting',function(){if(fr||!sl()||au.paused||!navigator.onLine)return;var n=Date.now();st=st.filter(function(x){return n-x<180000;});st.push(n);if(st.length>=2){st=[];nx();}});
au.addEventListener('timeupdate',function(){if(au.currentTime>0)pos=au.currentTime;});
au.addEventListener('seeking',function(){fr=true;if(au.currentTime>0)pos=au.currentTime;});
function nx(){if(!au.dataset.u)return;if(k>=B.length-1){k=0;return;}k++;var t=pos;au.src=at(au.dataset.u);
if(t>1)au.addEventListener('loadedmetadata',function(){try{au.currentTime=t;}catch(e){}},{once:true});au.play().catch(function(){});}
au.addEventListener('error',nx);
setInterval(function(){if(window.TrtelNative||window.TrtelApp||!au.dataset.u||au.paused||au.ended||!navigator.onLine){pa=0;return;}
var t=au.currentTime,n=Date.now();if(t!==pt||!pa){pt=t;pa=n;return;}if(n-pa>(sl()?8000:15000)){pa=0;nx();}},2000);
au.addEventListener('ended',function(){var n=cur&&cur.nextElementSibling;if(n)go(n);});
document.addEventListener('click',function(e){var b=e.target.closest('.pl');if(!b)return;var li=b.closest('li');if((li!==cur||au.paused)&&shell(li))return;if(li===cur&&!au.paused){au.pause();return;}if(li===cur){au.play();return;}go(li);});})();"""
ARCH, SRV = re.search(r"A='([^']+)',S='([^']+)'", PLAY_JS).groups()   # بادئتا الأرشيف والسيرفر من المشغّل نفسه: المسار بعدهما واحد
ROWPRE = ARCH + 'trtel-alquran-'   # بادئة كل عناصر المكتبة في الأرشيف: تُحذف من السطر ويعيدها play.js
def UA(u):
    """الرابط بالحروف العربية بدل ترميز %D8 (نصف الحجم وأقل)، والمتصفح يرمّزه عند الطلب فيعود كما كان حرفيًا."""
    def dec(m):
        try: return re.sub('[^\u0621-\u064a]', lambda c: quote(c[0]), bytes.fromhex(m[0].replace('%', '')).decode('utf-8'))
        except UnicodeDecodeError: return m[0]
    # الحروف فقط: الفاصلة العربية وغيرها تبقى مرمّزة لأن كاشفات الروابط تقف عندها
    return re.sub(r'(?:%[89A-Fa-f][0-9A-Fa-f])+', dec, u)
GLOBE = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.4 3.9 5.4 3.9 9s-1.3 6.6-3.9 9c-2.6-2.4-3.9-5.4-3.9-9S9.4 5.4 12 3z"/></svg>'
OG_LOCALE = {'ar': 'ar_AR'}


def lang_redirect_js():
    """من اختار لغة تبقى له، وأول زيارة تتبع لغة الجهاز (نفس منطق index.html). يُضاف لصفحات العربية فقط."""
    s = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    i = s.index('(function(){try{if(window.TRL)return;'); j = s.index('}catch(e){}})();', i) + len('}catch(e){}})();')
    return 'window.TRLANGS=' + json.dumps(LANG_LIST, ensure_ascii=False, separators=(',', ':')) + ';' + s[i:j].replace('\n', '')


def alternates(path, langs=None):
    """روابط hreflang المتبادلة لصفحة مسارها بالعربية path (langs: اللغات التي لها الصفحة، والافتراضي كلها)."""
    out = [f'<link rel="alternate" hreflang="ar" href="{SITE}{path}">']
    out += [f'<link rel="alternate" hreflang="{c}" href="{SITE}{c}/{path}">' for c in LANGS if langs is None or c in langs]
    out.append(f'<link rel="alternate" hreflang="x-default" href="{SITE}{path}">')
    return ''.join(out)


def lang_links(C, path, up, langs=None):
    if not LANGS: return ''
    items = [['ar', 'العربية', 'rtl']] + LANG_LIST
    if langs is not None:   # صفحة ليست بكل اللغات: لا روابط إلى لغة بلا صفحة (ولا للغات الاحتياط التي تفتح بلغة غيرها)
        items = [x for x in items if (x[3] if len(x) > 3 else x[0]) in langs or x[0] == 'ar']
    full = [['ar', 'العربية', 'rtl']] + LANG_LIST
    items = [(full.index(x), x) for x in items]
    if '/' in path and not path.endswith('/'):   # الصفحات الداخلية (نحو 19 ألفًا): يبني lg.js القائمة عند فتحها بدل تكرارها في كل صفحة (2026-12-27)
        only = '' if len(items) == len(full) else f' data-l="{" ".join(str(i) for i, x in items)}"'
        return f'<details class="lg" data-u="{up}" data-p="{path}"{only}><summary>{GLOBE}{E(C.P["langs"])}</summary><div></div></details><script src="{up}lg.js?v={SHARED["lg.js"]}" defer></script>'
    a = ''.join(f'<a href="{up}{"" if (x[3] if len(x) > 3 else x[0]) == "ar" else (x[3] if len(x) > 3 else x[0]) + "/"}{path}" lang="{x[0]}"'
                f'{"" if len(x) > 3 else f" hreflang=\"{x[0]}\""} data-i="{i}"{" aria-current=\"true\"" if x[0] == C.code else ""}>{E(x[1])}</a>'
                for i, x in items)
    return f'<details class="lg"><summary>{GLOBE}{E(C.P["langs"])}</summary><div>{a}</div></details><script src="{up}lg.js?v={SHARED["lg.js"]}" defer></script>'


def shared_files():
    """ملفات مشتركة بين كل الصفحات (بدل تكرارها في آلاف الصفحات): seo.css وlg.js والمشغّل (play.js وplay-ay.js) ومشاركة صفحة الآية (ay-share.js)، وتُرجع بصمة كل منها للروابط."""
    items = [['ar', 'العربية', 'rtl']] + LANG_LIST
    files = {'seo.css': CSS + QCSS.replace('FONT', 'mushaf/uthmanic_hafs_v22.ttf'),
             'lg.js': "(function(){var A=" + json.dumps(items, ensure_ascii=False, separators=(',', ':')) + ",L=document.querySelector('.lg'),P=L.dataset.p;"
                      # القائمة الفارغة تُبنى عند أول فتح، بنفس روابط lang_links وخصائصها
                      "if(P)L.addEventListener('toggle',function(){var d=L.querySelector('div');if(d.firstChild)return;var K=L.dataset.l?L.dataset.l.split(' '):A.map(function(x,i){return i;});"
                      "K.forEach(function(i){var x=A[+i],c=x[3]||x[0],a=document.createElement('a');a.href=L.dataset.u+(c==='ar'?'':c+'/')+P;a.lang=x[0];if(!x[3])a.hreflang=x[0];a.dataset.i=i;"
                      "if(x[0]===document.documentElement.lang)a.setAttribute('aria-current','true');a.textContent=x[1];d.appendChild(a);});});"
                      "L.addEventListener('click',function(e){var a=e.target.closest('a');if(!a)return;"
                      "var x=A[+a.dataset.i],S=localStorage;try{S.setItem('lang',x[3]||x[0]);if(x[3]){S.setItem('lang2',x[0]);x[4]?S.setItem('mushaf:tr',x[4]):S.removeItem('mushaf:tr');x[5]?S.setItem('mushaf:tf',x[5]):S.removeItem('mushaf:tf');}"
                      "else{S.removeItem('lang2');S.removeItem('mushaf:tr');S.removeItem('mushaf:tf');}}catch(z){}});})();\n",
             'play.js': PLAY_JS + '\n', 'play-ay.js': AY_PLAY_JS + '\n', 'ay-share.js': AY_SHARE_JS + '\n'}
    out = {}
    for n, c in files.items():
        open(os.path.join(ROOT, n), 'w', encoding='utf-8').write(c)
        out[n] = hashlib.md5(c.encode()).hexdigest()[:8]
    return out


def page(C, path, title, desc, h1, crumbs, body, lead='', player=False, extra_ld=None, quran=False, langs=None, img=None, pre='', toplg=False, waqf=None):
    P = C.P
    depth = path.count('/'); up = '../' * depth          # إلى جذر اللغة
    rup = up + ('' if C.ar else '../')                    # إلى جذر الموقع (الملفات المشتركة)
    base = SITE + C.pre; url = base + (path[:-10] if path.endswith('/index.html') else path)   # فهرس مجلد: رابطه بلا index.html (2026-12-22)
    ld = [{'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': base + h}
                                                          for i, (n, h) in enumerate([(P['brand'], '')] + crumbs)]}]
    ld.append({'@type': 'CollectionPage', 'name': title, 'description': desc, 'url': url, 'inLanguage': C.code,
               'isPartOf': {'@type': 'WebSite', 'name': 'تلاوات من القرآن الكريم' if C.ar else P['siteName'], 'url': base}})
    if extra_ld: ld += extra_ld
    crumb = ' › '.join([f'<a href="{up or "./"}">{E(P["brand"])}</a>'] + [f'<a href="{up}{h}">{E(n)}</a>' for n, h in crumbs[:-1]] + [E(crumbs[-1][0])])
    out = f"""<!doctype html>
<html lang="{C.code}" dir="{C.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{url}">
{alternates(path[:-10] if path.endswith('/index.html') else path, langs)}
<meta property="og:type" content="website"><meta property="og:site_name" content="{E(P['siteName'])}">
<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{url}"><meta property="og:image" content="{SITE}{img or "logo1200.jpg?v=2"}"><meta property="og:locale" content="{'ar_AR' if C.ar else C.L['loc'].replace('-', '_')}">
<meta name="twitter:card" content="{"summary_large_image" if img else "summary"}">
<link rel="icon" href="{rup}logo512.jpg?v=2"><link rel="manifest" href="{rup}manifest.webmanifest">
<meta name="theme-color" content="#f5efe2">
<link href="/fonts/fonts.css?v=20261220" rel="stylesheet">
<script>{HEAD_JS}{pre}{('window.TRUP=' + str(depth) + ';' + REDIR) if C.ar and REDIR and (langs is None or all(c in langs for c in LANGS)) else ''}</script>
<script type="application/ld+json">{json.dumps({'@context': 'https://schema.org', '@graph': ld}, ensure_ascii=False)}</script>
<link rel="stylesheet" href="{rup}seo.css?v={SHARED['seo.css']}">
</head>
<body>
<div class="wrap">
<header class="top"><a class="brand" href="{up or './'}"><img src="{rup}logo512.jpg?v=2" alt="{E(P['logoAlt'])}" width="40" height="40">{E(P['brand'])}</a>{'<div class="hl">' + lang_links(C, path[:-10] if path.endswith('/index.html') else path, rup, langs) if toplg else ''}<a class="live" href="{up or './'}">{E(P['live'])}</a>{'</div>' if toplg else ''}</header>
<nav class="crumb" aria-label="{E(P['crumbL'])}">{crumb}</nav>
<h1>{E(h1)}</h1>
{f'<p class="lead">{lead}</p>' if lead else ''}
{body}
{'<div id="bar"><b></b><audio controls preload="none"></audio></div>' if player else ''}
<footer><p>{E(waqf or P['waqf'])}</p>
<p><a href="{up or './'}">{E(P['live'])}</a> · <a href="{up}reciters.html">{E(P['navRec'])}</a> · <a href="{up}surahs.html">{E(P['navSur'])}</a> · <a href="{up}mushaf.html">{E(P['navMus'])}</a>{ay_nav(C, up)}{ad_nav(C, up)} · <a href="mailto:info@trtel.vip">info@trtel.vip</a></p>
{'' if toplg else lang_links(C, path[:-10] if path.endswith('/index.html') else path, rup, langs)}</footer>
</div>
{f'<script src="{rup}{"play-ay.js" if player == "ay" else "play.js"}?v={SHARED["play-ay.js" if player == "ay" else "play.js"]}"></script>' if player else ''}
<script src="{rup}offline.js?v={OFFV}" defer></script>
</body>
</html>
"""
    full = os.path.join(ROOT, C.pre + path)
    os.makedirs(os.path.dirname(full) or ROOT, exist_ok=True)
    open(full, 'w', encoding='utf-8').write(out)
    return path[:-10] if path.endswith('/index.html') else path


def build_pages(C):
    P, T = C.P, C.title
    def li(it, sub, t=None, base=None, fname=None):
        # السطر المختصر (2027-01-01): المسار بعد بادئة الأرشيف في data-u، وزر التشغيل ورابط التحميل يبنيهما play.js عند الفتح.
        # كان السطر يكرر الزر والرابط الكامل في أكثر من مليون سطر، وهو أكبر ما في حجم الموقع.
        # وما يُعرف من الصفحة لا يُكتب: في صفحة القارئ يبدأ المسار بـ/ بعد اسم العنصر (data-i في القائمة)،
        # وفي صفحة السورة يُحذف كله إن كان «عنصر القارئ/ملف السورة» (العنصر من رابط القارئ في السطر، والملف data-f في القائمة).
        u = UA(it['u'])
        u = u[len(ROWPRE):] if u.startswith(ROWPRE) else u
        if fname and u == f'{base}/{fname}': at = ''
        elif base and not fname and u.startswith(base + '/'): at = f' data-u="{E(u[len(base):])}"'
        else: at = f' data-u="{E(u)}"'
        return f'<li{at}><b>{E(t if t is not None else T(it["t"]))}</b><small>{sub}</small></li>'
    tr = lambda k='', v='': f'<ul class="tr" data-p="{E(P["play"])}" data-d="{E(P["dl"])}"' + (f' data-{k}="{E(v)}"' if k else '') + '>'
    surah_link = lambda n, up: f'<a href="{up}surah/{n}.html">{E(C.surah(n))}</a>'
    KIND = {'mushaf': P['kMushaf'], 'partial': P['kPartial'], 'reciter': P['kReciter'], 'tarawih': P['kTarawih']}
    written = []
    # ---------- صفحات القرّاء ----------
    for p in pages:
        x, items = p['x'], p['items']
        hrs = x.get('hours') or round(sum(i['d'] for i in items) / 3600, 1)
        name, desc0 = C.name(p), C.desc(p)
        rows = []
        for it in items:
            sub = [fmt_d(it['d'])]
            if it['who'] and it['who'] != p['who']: sub.append(E(C.who(it['who'])))
            ss = surahs_in(it['t'], it['u'])
            if it.get('im'): sub.append(f'<span>{E(C.who(it["im"]))}</span>')     # داخل span: اسم الملف النازل في offline.js يأخذ النص المباشر فقط
            if ss: sub.append(' · '.join(surah_link(n, '../') for n in ss[:3]))
            rows.append(li(it, ' · '.join(sub), base=p['slug']))
        rel = [q for q in same.get(norm(p['who']), []) if q is not p]
        chips = ''.join(f'<a href="{q["slug"]}.html">{E(C.name(q))}</a>' for q in rel)
        links = [f'<a href="{E(x["zip"])}" rel="nofollow">{E(C.t("zipAll", mb=x.get("mb", "")))}</a>' if x.get('zip') else '',
                 f'<a href="{E(x["m3u"])}" rel="nofollow">{E(P["m3u"])}</a>' if x.get('m3u') else '',
                 f'<a href="{E(x["page"])}" rel="nofollow">{E(P["arch"])}</a>' if x.get('page') else '']
        if not C.ar and C.L.get('noArchive'):
            # لغة بلد يُحجب فيه الأرشيف (noArchive في ملف اللغة، 2026-12-27): قائمة M3U بجانب الصفحة بروابط السيرفر، وبلا رابطي ZIP وصفحة الأرشيف
            m3 = ['#EXTM3U', '#PLAYLIST:' + name]
            for it in items:
                m3 += [f'#EXTINF:{int(it["d"])},{T(it["t"])} - {C.who(it["who"]) or name}',
                       SRV + it['u'][len(ARCH):] if it['u'].startswith(ARCH) else it['u']]
            os.makedirs(os.path.join(ROOT, C.pre + 'reciter'), exist_ok=True)
            open(os.path.join(ROOT, C.pre + 'reciter', p['slug'] + '.m3u'), 'w', encoding='utf-8', newline='\n').write('\n'.join(m3) + '\n')
            # القائمة ملف ثابت لا يتحول وحده، فيبقى بجانبها رابط قائمة الأرشيف: تعمل بعد توقف السيرفر بلا تدخل (2026-12-27)
            links = [f'<a href="{p["slug"]}.m3u" rel="nofollow">{E(P["m3u"])}</a>',
                     f'<a href="{E(x["m3u"])}" rel="nofollow">{E(P["m3u"])} (archive.org)</a>' if x.get('m3u') else '']
        # التحميل وM3U والأرشيف (المالك 2027-01-01): تحت آخر تلاوة في الجوال، وبجانب عنوان القائمة في الشاشات العريضة (seo.css)
        links = "".join(l for l in links if l)
        body = (f'<div class="chips">{chips}</div>'
                f'<div class="rl"><h2>{E(C.t("recs", n=len(items)))}</h2>{tr("i", p["slug"])}{"".join(rows)}</ul>'
                + (f'<div class="chips lk">{links}</div>' if links else '') + '</div>')
        # سنوات لا يُعرف فيها إمام كل سورة: أئمة السنة فقط بلا ربط بالسور (2026-12-31)
        ims = TARIM['seasons'].get(p['slug'].rsplit('-', 1)[-1]) if p['kind'] == 'tarawih' else ''
        if ims: body = f'<p>{E(C.t("tarIms", n=C.who("، ".join(TARIM["imams"][c] for c in ims))))}</p>' + body
        title = C.t('recTitle', name=name + C.alt(p))
        desc = C.t('recDesc', desc=desc0, n=len(items), h=hrs)
        lead = E(C.t('recLead', desc=desc0, n=len(items), h=hrs))
        ld = [{'@type': 'Person', 'name': C.who(p['who'])}] if p['kind'] != 'tarawih' and p['who'] != 'تلاوات متنوعة' else None
        if ld and C.alt(p): ld[0]['alternateName'] = C.alt(p)[2:-1]
        written.append(page(C, f'reciter/{p["slug"]}.html', title, desc, name + C.alt(p), [(P['navRec'], 'reciters.html'), (name, f'reciter/{p["slug"]}.html')],
                            body, lead, player=True, extra_ld=ld))
    # ---------- صفحات السور ----------
    ORDER = {'mushaf': 0, 'tarawih': 1, 'partial': 2, 'reciter': 3}
    for n in range(1, 115):
        ar, en, ay, pg = META[n - 1]
        sn = C.snames[n - 1]
        FN = UA(f'{n:03d}%20' + quote(SURAH_AR[n - 1]) + '.mp3')   # ملف السورة في عناصر المصاحف والتراويح
        lst = sorted(by_surah[n], key=lambda pi: ORDER[pi[0]['kind']])
        groups = {}
        for p, it in lst: groups.setdefault(p['kind'], []).append((p, it))
        body = [f'<div class="chips"><a href="../quran/{n}.html">{E(P["qText"])}</a><a href="../mushaf.html#s={n}&amp;a=1">{E(P["readMushaf"])}</a>'
                + (f'<a href="{n - 1}.html">‹ {E(C.surah(n - 1))}</a>' if n > 1 else '')
                + (f'<a href="{n + 1}.html">{E(C.surah(n + 1))} ›</a>' if n < 114 else '') + '</div>' + ay_surah_chips(C, n) + surah_clips(C, n)]
        for k in ['mushaf', 'tarawih', 'partial', 'reciter']:
            g = groups.get(k)
            if not g: continue
            rows = []
            for p, it in g:
                who = C.name(p) if k == 'tarawih' else C.who(it['who'] if it['who'] and k == 'reciter' and p['who'] == 'تلاوات متنوعة' else p['who'])
                extra = f'{E(T(it["t"]))} · ' if k in ('partial', 'reciter') else ''
                if p.get('tag'): who += f' ({C.kindw(p["tag"])})'
                im = f'<span>{E(C.who(it["im"]))}</span> · ' if it.get('im') else ''
                rows.append(li(it, f'{extra}{fmt_d(it["d"])} · {im}<a href="../reciter/{p["slug"]}.html">{E(C.name(p))}</a>', t=who, base=p['slug'], fname=FN))
            body.append(f'<h2>{E(KIND[k])} ({len(g)})</h2>{tr("f", FN)}{"".join(rows)}</ul>')
        cnt = len(lst)
        title = C.t('surTitle', s=sn)
        desc = C.t('surDesc', s=sn, en=en, n=cnt, ay=ay)
        lead = E(C.t('surLead', s=sn, no=n, ay=ay, pg=pg, n=cnt))
        written.append(page(C, f'surah/{n}.html', title, desc, C.surah(n), [(P['navSur'], 'surahs.html'), (C.surah(n), f'surah/{n}.html')],
                            ''.join(body), lead, player=True))
    # ---------- نص كل سورة مع ترجمة معانيها (أو تفسيرها المختصر في العربية) ----------
    key = None if C.ar else C.L['tr']
    if C.ar or key:
        meta = {} if C.ar else TRIDX[key]
        tdir, tlang = ('rtl', 'ar') if C.ar else (meta.get('direction', C.dir), meta.get('language_iso_code', C.code))
        for n in range(1, 115):
            src = (E(P['qSrc']) + ' (<a href="https://tafsir.net" rel="noopener">tafsir.net</a>)') if C.ar else TRSRC(C, key, n)
            ar, en, ay, pg = META[n - 1]
            q = QTEXT[n - 1]
            tr = J(f'mushaf/t/{n}.json') if C.ar else TRF(key, n)
            # سورة لم تُترجم بعد في المصدر (مثل الكورية 14 إلى 35، 2027-01-01): الآيات وحدها وعبارة واضحة أعلاها بدل أرقام بلا نص
            has = C.ar or any((x[0] if isinstance(x, list) else x).strip() for x in tr)
            assert len(q) == ay and len(tr) == ay, (C.code, n)
            rows = []
            for k, (qa, t) in enumerate(zip(q, tr), 1):
                if C.ar:
                    # المختصر: تفسير مجموعة آيات [من، إلى، النص] يُكتب مرة بعد آخرها، والكلمات المشروحة بين _ _ تُبرز كما في المصحف
                    a0, a1, t = (t[0], t[1], t[2]) if isinstance(t, list) else (k, k, t)
                    tx = '' if k != a1 else (f'<p class="tx"><b>{ind(a0) if a0 == a1 else ind(a0) + "–" + ind(a1)}.</b> '
                                             + re.sub(r'_([^_\n]+)_', r'<span class="qw">\1</span>', E(t)).replace('_', '') + '</p>')
                    rows.append(f'<div class="ay" id="a{k}"><p class="q">{E(qa)} {ind(k)}</p>{tx}</div>')
                    continue
                t, fn = (t[0], t[1]) if isinstance(t, list) else (t, '')
                # باقي اللغات: نص الآية يُملأ من mushaf/q/N.json (ملف واحد مشترك) حتى لا يتكرر في 43 نسخة
                if not t.strip():
                    rows.append(f'<div class="ay" id="a{k}"><p class="q"></p></div>')
                    continue
                rows.append(f'<div class="ay" id="a{k}"><p class="q"></p>'
                            f'<p class="tx">{"" if re.match(r"^\W{0,2}" + str(k) + r"\b", t) else f"<b>{k}.</b> "}{E(t)}</p>' + (f'<p class="fn">{E(fn)}</p>' if fn else '') + '</div>')
            bsm = f'<p class="q bsm">{E(QTEXT[0][0])}</p>' if n not in (1, 9) else ''
            fill = '' if C.ar else (f'<script>fetch("{"../" * 2}mushaf/q/{n}.json").then(function(r){{return r.json()}}).then(function(a){{var d="٠١٢٣٤٥٦٧٨٩";'
                                    'document.querySelectorAll(".ay .q").forEach(function(p,i){p.textContent=a[i]+" "+String(i+1).replace(/\\d/g,function(x){return d[x]})})}).catch(function(){})</script>')
            nav = (f'<div class="chips"><a href="../surah/{n}.html">{E(P["qListen"])}</a><a href="../mushaf.html#s={n}&amp;a=1">{E(P["readMushaf"])}</a>'
                   + (f'<a href="{n - 1}.html">‹ {E(C.surah(n - 1))}</a>' if n > 1 else '')
                   + (f'<a href="{n + 1}.html">{E(C.surah(n + 1))} ›</a>' if n < 114 else '') + '</div>')
            note = f'<p class="src">{E(P["qNote"])}</p>' if P.get('qNote') else ''
            no = '' if has else f'<p class="src">{E(C.L["m"]["trNone"])} · {src}</p>'
            body = nav + no + f'<div class="qs" lang="{tlang}" dir="{tdir}">' + bsm + ''.join(rows) + '</div>' + (f'<p class="src">{src}</p>' + note if has else '') + nav + fill
            sn = C.surah(n)
            written.append(page(C, f'quran/{n}.html', C.t('qTitle', s=sn), C.t('qDesc', s=sn, ay=ay), C.t('qH1', s=sn),
                                [(P['navSur'], 'surahs.html'), (sn, f'surah/{n}.html'), (P['qText'], f'quran/{n}.html')], body,
                                E(C.t('qLead', no=n, ay=ay, pg=pg)), quran=True))
    # ---------- الفهرسان ----------
    secs = []
    for k in ['mushaf', 'partial', 'reciter', 'tarawih']:
        ps = [p for p in pages if p['kind'] == k]
        a = ''.join(f'<a href="reciter/{p["slug"]}.html">{E(C.who(p["who"]) if p["who"] else (p["name"].replace("تراويح المسجد النبوي ", "") if C.ar else C.title(p["name"].replace("تراويح المسجد النبوي ", ""))))}'
                    f'<small>{E(C.t("nRec", n=len(p["items"])))}{(" · " + E(C.kindw(p["tag"]))) if p.get("tag") else ""}</small></a>' for p in ps)
        q3 = f'<div class="chips"><a href="{"" if C.ar else "../"}qiyam/?lang={C.code}">{E(app_names(C)["qiyam"] if not C.ar else NEW3["qiyam"]["ar"]["app"])}</a></div>' if k == 'tarawih' else ''   # بالسنة والسورة والإمام (2027-01-02)
        secs.append(f'<h2>{E(KIND[k])} ({len(ps)})</h2>{q3}<div class="grid">{a}</div>')
    written.append(page(C, 'reciters.html', P['recsTitle'], P['recsDesc'], P['recsH1'], [(P['navRec'], 'reciters.html')], ''.join(secs), E(P['recsLead'])))
    cols = ''.join(f'<a href="surah/{n}.html">{n}. {E(C.surah(n))} <small>· {E(C.t("nTil", n=len(by_surah[n])))}</small></a>' for n in range(1, 115))
    written.append(page(C, 'surahs.html', P['sursTitle'], P['sursDesc'], P['sursH1'], [(P['navSur'], 'surahs.html')], f'<div class="cols">{cols}</div>', E(P['sursLead'])))
    written += build_ayat(C)
    written += build_adhkar(C)
    written += build_prayer(C)
    written += build_ramadan(C)
    written += build_app_sites(C)
    written += build_learn(C)
    written += build_sites(C)
    return written


# ---------- صفحات الآيات المشهورة (2026-12-20) ----------
# صفحة لكل آية أو مقطع مشهور (ayat/list.json) ونصوصها وأسماؤها في ayat/i18n.json بكل لغة مترجمة.
# المصادر حرفيًا: نص الآيات بالرسم الإملائي من Tanzil (mushaf/i)، والتفسير المختصر بالعربية (mushaf/t) وترجمة المعاني المعتمدة
# لكل لغة من QuranEnc (quran-tr)، والفضل من أحاديث الموسوعة المحفوظة في hadith/ (صحيح أو حسن فقط) بلفظها وتخريجها ودرجتها،
# والتلاوة من المصاحف المرتلة لأئمة المسجد النبوي في المكتبة. الصفحة تُبنى للغة فقط إذا ترجمت كل نصوصها.
AYAT = J('ayat/list.json')['items']
AYI = J('ayat/i18n.json')
AY_KEYS = list(AYI['ar'])
AYLANGS = {'ar'} | {c for c in LANGS if all((AYI.get(c) or {}).get(k, '').strip() for k in AY_KEYS)}
AY_CATS = ['fadl', 'dua', 'akhlaq', 'mashhura', 'quran', 'haram']
IMLAEI = {}
def imlaei(n):
    if n not in IMLAEI: IMLAEI[n] = J(f'mushaf/i/{n}.json')['v']
    return IMLAEI[n]
HAD = {}
def hadith_rows(code):
    """أحاديث الموسوعة المحفوظة بلغة code: {رقم: [رقم، النص، التخريج، الدرجة]}."""
    if code not in HAD:
        d = {}
        for f in (f'hadith/{code}.json', f'hadith/kanz/{code}.json', f'hadith/notif/{code}.json'):
            if os.path.exists(os.path.join(ROOT, f)):
                for r in J(f)['h']: d.setdefault(r[0], r)
        HAD[code] = d
    return HAD[code]
# التلاوة: المصاحف المرتلة لأئمة المسجد النبوي، وتوقيت الآيات داخل ملف السورة إن وُجد (ayat/times.json: {مصحف: {"سورة:من-إلى": [بداية، نهاية]}})
AY_MUSHAF = [p for p in pages if p['kind'] == 'mushaf']   # المصاحف المرتلة ومصحف الحرمين (2026-12-20)
try: AY_TIMES = J('ayat/times.json')
except Exception: AY_TIMES = {}
AY_PLAY_JS = PLAY_JS.replace("au.play().catch(function(){});}\n", "var a=+li.dataset.a||0;if(a)au.currentTime=a;au.play().catch(function(){});}\n", 1).replace(
    "au.addEventListener('ended'", "au.addEventListener('loadedmetadata',function(){var a=cur&&+cur.dataset.a;if(a&&au.currentTime<a)au.currentTime=a;});"
    "au.addEventListener('timeupdate',function(){var b=cur&&+cur.dataset.b;if(b&&au.currentTime>=b){au.pause();au.currentTime=+cur.dataset.a||0;}});\nau.addEventListener('ended'", 1)
assert AY_PLAY_JS.count('dataset.a') >= 3
# مشاركة صفحة الآية صورة بثيم المستخدم: الآيات بالعثماني ثم التفسير ثم ما صح في الفضل (hadith/share.js، 2026-12-21)
SHAREV = hashlib.md5(open(os.path.join(ROOT, 'hadith/share.js'), 'rb').read()).hexdigest()[:8]
AY_SHARE_JS = ("(function(){var b=document.getElementById('ayShr'),D=JSON.parse(document.getElementById('ayD').textContent);if(!b)return;"
  "function js(u){return new Promise(function(r,j){var s=document.createElement('script');s.src=u;s.onload=r;s.onerror=j;document.head.appendChild(s);});}"
  "function tx(q){return [].map.call(document.querySelectorAll(q),function(e){return e.textContent.trim();}).filter(Boolean);}"
  "var d=document.documentElement,st=d.style,V,menu=null;"
  "function theme(){var blue=false;try{blue=localStorage.getItem('theme')==='blue';}catch(e){}"
  "V={'--panel':'#fbf6ea','--rec':'#2f5f8f'};if(d.getAttribute('data-theme')==='dark')V={'--panel':'#0c1520','--rec':'#c9a35a'};"
  "if(blue)V={'--bg':'#e4edf6','--bg2':'#fbfdff','--ink':'#13243a','--mut':'#56677c','--gold':'#2f5f8f','--line':'#c5d6e8','--rec':'#2f5f8f','--panel':'#f4f8fc'};"
  "Object.keys(V).forEach(function(k){st.setProperty(k,V[k]);});}"
  "function done(){Object.keys(V||{}).forEach(function(k){st.removeProperty(k);});b.disabled=false;}"
  "function secs(){var M=document.querySelector('.qs'),S=[{h:D.hm,t:tx('.qs .tx').join('\\n'),dir:M?M.dir:D.dir}];"
  "[].forEach.call(document.querySelectorAll('.hd'),function(h,i){var p=h.querySelector('p'),m=h.querySelector('small');"
  "S.push({h:i?'':D.hf,t:p?p.textContent.trim():'',m:m?m.textContent.replace(/\\s*·\\s*HadeethEnc\\.com\\s*$/,'').trim():'',dir:h.dir});});return S;}"
  # kind: 0 الكل، 1 الآيات فقط، 2 التفسير والفضل تحت اسم السورة
  "function mk(kind){var dk=d.getAttribute('data-theme')==='dark',S=kind===1?[]:secs(),q=kind===2?'':'\\ufd3f'+D.q+'\\ufd3e';"
  "var L=kind===1?'':D.s;return window.trShareCard({title:D.t,ayah:q,text:'',att:kind===2?'':D.r,grade:'',secs:S,dir:D.dir,lang:D.l,uiDir:d.dir||'rtl',"
  "logo:'/'+(dk?'logo-dark.png?v=2':'logo-light.png?v=2'),siteName:D.l==='ar'?'ترتيل':'Trtel',siteLabel:'www.Trtel.Vip',srcUrl:D.u,srcLine:L});}"
  "function send(blob,n){done();if(!blob)return;var f=new File([blob],'trtel-'+D.k+(n||'')+'.png',{type:'image/png'});"
  "if(navigator.canShare&&navigator.canShare({files:[f]}))return navigator.share({files:[f],title:D.t,text:D.u}).catch(function(){});"
  "var l=document.createElement('a');l.href=URL.createObjectURL(blob);l.download=f.name;document.body.appendChild(l);l.click();l.remove();setTimeout(function(){URL.revokeObjectURL(l.href);},4e3);}"
  "function pick(){menu=document.createElement('div');menu.className='shm';menu.setAttribute('role','menu');"
  "[[1,D.ht,''],[2,D.hm,document.querySelector('.hd')?D.hf:'']].forEach(function(o){var x=document.createElement('button');x.type='button';x.setAttribute('role','menuitem');"
  "x.textContent=o[1];if(o[2]){var sm=document.createElement('small');sm.textContent=o[2];x.appendChild(sm);}"
  "x.onclick=function(){menu.remove();menu=null;b.disabled=true;theme();mk(o[0]).then(function(bl){send(bl,o[0]===2?'-tafsir':'');}).catch(done);};menu.appendChild(x);});"
  "b.insertAdjacentElement('afterend',menu);}"
  "b.onclick=function(){if(b.disabled)return;if(menu){menu.remove();menu=null;return;}b.disabled=true;theme();"
  "Promise.all([js('/hadith/qr.js'),js('/hadith/share.js?v='+D.v)]).then(function(){return mk(0);}).then(function(bl){"
  "if(!bl||!window.createImageBitmap)return send(bl);return createImageBitmap(bl).then(function(im){if(im.height<=4680)return send(bl);done();pick();});}).catch(done);};})();")
AY_CSS = ('<style>@font-face{font-family:Hafs;src:url(/mushaf/uthmanic_hafs_v22.ttf) format("truetype");font-display:swap}'
          '.chips .shb{border:1px solid var(--gold);background:var(--bg2);color:var(--ink);border-radius:999px;padding:4px 12px;font:inherit;font-size:14px;cursor:pointer}'
          '.chips .shb svg{width:15px;height:15px;vertical-align:-2px;margin-inline-end:5px;fill:none;stroke:currentColor;stroke-width:2}.chips .shb:disabled{opacity:.6}'
          '.shm{display:flex;flex-direction:column;gap:6px;flex-basis:100%;margin:4px 0}.shm button{border:1px solid var(--line);background:var(--bg2);color:var(--ink);border-radius:12px;padding:8px 12px;font:inherit;font-weight:700;text-align:start;cursor:pointer}.shm small{display:block;font-weight:400;color:var(--mut);font-size:13px}'
          '.qi{font:26px/2.05 Amiri,"Traditional Arabic",serif;direction:rtl;text-align:right;margin:0 0 4px}.qi .vn{font-size:.7em;color:var(--gold)}'
          '.hd{border:1px solid var(--line);background:var(--bg2);border-radius:14px;padding:12px 14px;margin:10px 0}.hd p{margin:0 0 6px}.hd small{color:var(--mut)}'
          '@media(max-width:480px){.qi{font-size:22px}}</style>')


def ay_t(C, k, **kw):
    s = AYI['ar' if C.ar else C.code][k]
    for a, b in kw.items(): s = s.replace('{' + a + '}', str(b))
    return s


def ay_nav(C, up):
    return f' · <a href="{up}ayat.html">{E(ay_t(C, "nav"))}</a>' if C.code in AYLANGS else ''


def ay_ref(C, r):
    out = []
    for s, a, b in r:
        v = str(a) if a == b else f'{a}-{b}'
        if C.ar: v = v.translate(AR_DIG)
        out.append(ay_t(C, 'ref1' if a == b else 'refN', s=C.surah(s), v=v))
    return ' · '.join(out)


def AY_TAG(C, p): return f' ({C.kindw(p["tag"])})' if p.get('tag') else ''


def ay_whole(s, a, b): return a == 1 and b == META[s - 1][2]


def clips_of(n, most=10):
    """أحدث مقاطع السورة بلا تكرار للآيات، وما يعمل داخل الصفحة أولًا، ثم بترتيب المصحف (2026-12-31)."""
    out = []
    for x in sorted((x for x in CLIPS if x['s'] == n), key=lambda x: (not x.get('w'), -x['i'])):
        if len(out) < most and all(x['b'] < y['a'] or x['a'] > y['b'] for y in out): out.append(x)
    return sorted(out, key=lambda x: x['a'])


def surah_clips(C, n):
    """صف مقاطع السورة من مكتبة المقاطع في صفحة السورة، ولا يظهر لسورة بلا مقاطع."""
    its, T = clips_of(n), CLIPS_S[C.code]
    if not its: return ''
    ref = lambda x: f'{x["a"]}-{x["b"]}' if x['b'] > x['a'] else str(x['a'])
    return (f'<link rel="stylesheet" href="/clips/row.css?v=1"><h2>{E(T["h"])}</h2><div class="cr">'
            + ''.join(f'<a href="{SITE}clips/{x["i"]}?lang={C.code}"><img loading="lazy" width="360" height="640" src="/clips/t/{x["i"]}.webp" alt=""><b>{E(C.snames[n - 1])} <bdi>{ref(x)}</bdi></b></a>' for x in its)
            + f'</div><div class="chips"><a href="{SITE}clips/?lang={C.code}&amp;s={n}">{E(T["all"])}</a></div>')


def ay_surah_chips(C, n):
    """روابط الآيات المشهورة من السورة n في صفحة السورة."""
    if C.code not in AYLANGS: return ''
    its = sorted((it for it in AYAT if any(r[0] == n for r in it['r'])), key=lambda it: next(r[1] for r in it['r'] if r[0] == n))
    if not its: return ''
    return f'<h2>{E(ay_t(C, "inSurah"))}</h2><div class="chips">' + ''.join(f'<a href="../ayat/{it["slug"]}.html">{E(ay_t(C, "n." + it["slug"]))}</a>' for it in its) + '</div>'


def build_ayat(C):
    if C.code not in AYLANGS: return []
    P, written = C.P, []
    key = None if C.ar else (C.L['tr'] or C.L['tf'])
    meta = {} if C.ar or not key else TRIDX[key]
    tdir, tlang = ('rtl', 'ar') if C.ar else (meta.get('direction', C.dir), meta.get('language_iso_code', C.code))
    if C.ar: msrc = E(P['qSrc']) + ' (<a href="https://tafsir.net" rel="noopener">tafsir.net</a>)'
    chain = [c for c in dict.fromkeys([C.code, 'en', 'ar'])]
    crumbs0 = [(ay_t(C, 'nav'), 'ayat.html')]
    for it in AYAT:
        slug, name = it['slug'], ay_t(C, 'n.' + it['slug'])
        ref = ay_ref(C, it['r'])
        if key: msrc = '<br>'.join(dict.fromkeys(TRSRC(C, key, r[0]) for r in it['r']))
        body = [AY_CSS]
        # نص الآيات بالرسم الإملائي (Tanzil حرفيًا) ثم التفسير أو ترجمة المعاني
        txt, mean = [], []
        for s, a, b in it['r']:
            v = imlaei(s)
            if len(it['r']) > 1:
                txt.append(f'<h3>{E(C.surah(s))}</h3>'); mean.append(f'<h3>{E(C.surah(s))}</h3>')
            if a == 1 and s not in (1, 9): txt.append(f'<p class="qi bsm">{E(imlaei(1)[0])}</p>')
            txt.append('<p class="qi">' + ' '.join(f'﴿{E(v[k - 1])}﴾ <span class="vn">({ind(k)})</span>' for k in range(a, b + 1)) + '</p>')
            if C.ar:
                t, seen = J(f'mushaf/t/{s}.json'), set()
                for k in range(a, b + 1):
                    x = t[k - 1]
                    a0, a1, x = (x[0], x[1], x[2]) if isinstance(x, list) else (k, k, x)
                    if (a0, a1) in seen: continue
                    seen.add((a0, a1))
                    mean.append(f'<p class="tx"><b>{ind(a0) if a0 == a1 else ind(a0) + "–" + ind(a1)}.</b> '
                                + re.sub(r'_([^_\n]+)_', r'<span class="qw">\1</span>', E(x)).replace('_', '') + '</p>')
            elif key:
                tr = TRF(key, s)
                for k in range(a, b + 1):
                    x = tr[k - 1]
                    if isinstance(x, int): x = tr[x - 1]          # «نفس تفسير الآية رقم كذا»
                    x, fn = (x[0], x[1]) if isinstance(x, list) else (x, '')
                    if not x.strip(): continue                    # لم تُترجم بعد في المصدر
                    mean.append(f'<p class="tx">{"" if re.match(r"^\W{0,2}" + str(k) + r"\b", x) else f"<b>{k}.</b> "}{E(x)}</p>' + (f'<p class="fn">{E(fn)}</p>' if fn else ''))
        s0, a0 = it['r'][0][0], it['r'][0][1]
        # بيانات صورة المشاركة: الآيات بالعثماني (رقم الآية يرسمه خط حفص علامةً) ومرجعها [السورة: الآيات]
        uq = ' '.join(' '.join(J(f'mushaf/q/{s}.json')[k - 1] + ' ' + ind(k) for k in range(a, b + 1)) for s, a, b in it['r'])
        att = ' · '.join((C.snames[s - 1] + ': ' if C.ar else C.surah(s) + ' ') + (str(a) if a == b else f'{a}-{b}') for s, a, b in it['r'])
        srcs = ['tafsir.net' if C.ar else 'QuranEnc.com'] + (['HadeethEnc.com'] if it['h'] else [])
        AYD = {'t': name, 'q': uq, 'r': att, 'u': SITE + C.pre + f'ayat/{slug}.html', 'ht': ay_t(C, 'hText'), 'hm': ay_t(C, 'hMean'), 'hf': ay_t(C, 'hFadl'),
               'dir': tdir, 'l': tlang if not C.ar else 'ar', 's': ' · '.join(srcs), 'k': slug, 'v': SHAREV}
        shl = 'شارك الآية' if C.ar else C.L['t']['ayShL']
        body.append('<script type="application/json" id="ayD">' + json.dumps(AYD, ensure_ascii=False).replace('</', '<\\/') + '</script>')
        body.append(f'<div class="chips"><button class="shb" type="button" id="ayShr"><svg viewBox="0 0 24 24"><circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/></svg>{E(shl)}</button>'
                    + f'<a href="../mushaf.html#s={s0}&amp;a={a0}">{E(P["readMushaf"])}</a>'
                    + ''.join(f'<a href="../quran/{s}.html">{E(C.surah(s) if len(it["r"]) > 1 else P["qText"])}</a>' for s in dict.fromkeys(r[0] for r in it['r'])) + '</div>')
        body.append(f'<h2>{E(ay_t(C, "hText"))}</h2><div lang="ar" dir="rtl">' + ''.join(txt) + f'</div><p class="src">{E(ay_t(C, "textSrc"))}</p>')
        if key and not any('class="tx"' in x for x in mean):
            body.append(f'<h2>{E(ay_t(C, "hMean"))}</h2><p class="src">{E(C.L["m"]["trNone"])} · {msrc}</p>')
        elif mean:
            body.append(f'<h2>{E(ay_t(C, "hMean"))}</h2><div class="qs" lang="{tlang}" dir="{tdir}">' + ''.join(mean) + f'</div><p class="src">{msrc}</p>')
        # الفضل: أحاديث الموسوعة بلغة الصفحة، وإن لم تُترجم فبالإنجليزية ثم بالعربية، بلا أي تعديل
        hs = []
        for hid in it['h']:
            for hl in chain:
                r = hadith_rows(hl).get(hid)
                if r:
                    hd = 'rtl' if hl in ('ar', 'fa', 'ur', 'ps', 'he', 'ug', 'ku', 'prs') else 'ltr'
                    hs.append(f'<div class="hd" lang="{hl}" dir="{hd}"><p>{E(r[1])}</p><small>{E(" · ".join(x for x in (r[2], r[3]) if x))} · '
                              f'<a href="https://hadeethenc.com/{hl}/browse/hadith/{hid}" rel="noopener">HadeethEnc.com</a></small></div>')
                    break
        if hs:
            body.append(f'<h2>{E(ay_t(C, "hFadl"))}</h2>' + ''.join(hs) + f'<p class="src">{E(ay_t(C, "fadlSrc"))}</p>')
        # التلاوة
        rows = []
        for p in AY_MUSHAF:          # القارئ ثم سوره بالترتيب، فتتوالى سور المقطع الواحد بصوته
            for s, a, b in it['r']:
                tm = (AY_TIMES.get(p['slug']) or {}).get(f'{s}:{a}-{b}')
                u = next((x['u'] for x in p['items'] if x['t'] == 'سورة ' + SURAH_AR[s - 1]), None)
                if not u or (not ay_whole(s, a, b) and not tm): continue
                at = f' data-a="{tm[0]}" data-b="{tm[1]}"' if tm and not ay_whole(s, a, b) else ''
                rows.append(f'<li data-u="{E(u)}"{at}><button class="pl" aria-label="{E(P["play"])}"></button>'
                            f'<span class="t"><b>{E(C.who(p["who"]) + AY_TAG(C, p))}</b><small>{E(C.surah(s))}{"" if ay_whole(s, a, b) else " · " + E(ay_ref(C, [[s, a, b]]))}</small></span></li>')
        body.append(f'<h2>{E(ay_t(C, "hListen"))}</h2>')
        if rows: body.append(f'<ul class="tr">{"".join(rows)}</ul>')
        body.append('<div class="chips">' + ''.join(f'<a href="../surah/{s}.html">{E(ay_t(C, "listenSurah", s=C.surah(s)))}</a>' for s in dict.fromkeys(r[0] for r in it['r'])) + '</div>')
        same = [x for x in AYAT if x['cat'] == it['cat'] and x is not it][:10]
        body.append(f'<h2>{E(ay_t(C, "more"))}</h2><div class="chips">' + ''.join(f'<a href="{x["slug"]}.html">{E(ay_t(C, "n." + x["slug"]))}</a>' for x in same)
                    + f'<a href="../ayat.html">{E(ay_t(C, "idxH1"))}</a></div>')
        body.append(f'<script src="{"../" if C.ar else "../../"}ay-share.js?v={SHARED["ay-share.js"]}"></script>')
        path = f'ayat/{slug}.html'
        whole = all(ay_whole(*r) for r in it['r'])
        written.append(page(C, path, ay_t(C, 'titleS', n=name) if whole else ay_t(C, 'title', n=name, ref=ref), ay_t(C, 'descF' if hs else 'desc', n=name, ref=ref), name,
                            crumbs0 + [(name, path)], ''.join(body), E(ref), player='ay' if rows else False, langs=AYLANGS))
    # الفهرس
    secs = []
    for c in AY_CATS:
        its = [x for x in AYAT if x['cat'] == c]
        if not its: continue
        a = ''.join(f'<a href="ayat/{x["slug"]}.html">{E(ay_t(C, "n." + x["slug"]))}<small>{E(ay_ref(C, x["r"]))}</small></a>' for x in its)
        secs.append(f'<h2>{E(ay_t(C, "c." + c))} ({len(its)})</h2><div class="grid">{a}</div>')
    written.append(page(C, 'ayat.html', ay_t(C, 'idxTitle'), ay_t(C, 'idxDesc', n=len(AYAT)), ay_t(C, 'idxH1'), crumbs0, ''.join(secs),
                        E(ay_t(C, 'idxLead')), langs=AYLANGS))
    return written


# ---------- الأدعية والأذكار ومواقيت الصلاة: صفحات ثابتة للبحث (2026-12-22) ----------
# النص من adhkar/ar.json كما في مصدره (حصن المسلم وموسوعة الأحاديث النبوية) بلا تعديل، والترجمة من adhkar/<لغة>.json إن وُجدت وإلا فالإنجليزية.
# الآيات داخل الأذكار تُكتب بالرسم الإملائي من Tanzil حرفيًا. نصوص العناوين والأوصاف في adhkar/i18n_seo.json، وتُبنى اللغة إذا اكتملت مفاتيحها.
ADH = J('adhkar/ar.json')
ADI = J('adhkar/i18n_seo.json')
AD_KEYS = list(ADI['ar'])
ADLANGS = {'ar'} | {c for c in LANGS if all((ADI.get(c) or {}).get(k, '').strip() for k in AD_KEYS) and os.path.exists(os.path.join(ROOT, f'adhkar/{c}.json'))}
AD_SLUG = J('adhkar/slugs.json')
# صفحات الأبواب (2026-12-22): للعربية ولكل لغة تُرجم فيها 70% فأكثر من الأذكار في adhkar/<لغة>.json (فتدخل اللغة تلقائيًا حين تكتمل ترجمتها).
# اللغات الأقل تُحال إلى adhkar.html?l=<لغة> حتى لا تُنشر صفحات أغلبها بالإنجليزية. صفحة أوقات الصلاة لكل اللغات.
def _ad_cov(c):
    try: it = J(f'adhkar/{c}.json').get('it') or {}
    except OSError: return 0
    ids = [x[0] for ch in ADH['ch'] for x in ch[2]]
    return sum(1 for x in ids if (it.get(x) or [''])[0]) / max(1, len(ids))
AD_FULL = {'ar'} | {c for c in ADLANGS if c != 'ar' and _ad_cov(c) >= 0.7}
PR_LANGS = set(ADLANGS)
AD_T = {}
def ad_data(code):
    if code not in AD_T:
        try: AD_T[code] = J(f'adhkar/{code}.json')
        except OSError: AD_T[code] = {'ch': {}, 'it': {}}
    return AD_T[code]
_m = re.search(r"let GRP = \[(.*?)\]\.map", open(os.path.join(ROOT, 'adhkar.html'), encoding='utf-8').read())
AD_GRP = [g.split(' ') for g in re.findall(r"'([^']*)'", _m.group(1))]      # التصنيفات العشرة كما في adhkar.html
AD_GOF = {i: j for j, g in enumerate(AD_GRP) for i in g}
AD_CH = [c for c in ADH['ch'] if c[0] in AD_SLUG and c[2]]
def ad_langs(c):
    """اللغات التي لها صفحة هذا الباب: ما لعنوانه ترجمة فيها."""
    return {'ar'} | {l for l in ADLANGS & AD_FULL if l != 'ar' and (ad_data(l).get('ch') or {}).get(c[0])}
def ad_home(C, up, rup=None):
    """رابط قسم الأذكار: الفهرس الثابت إن كان للغة صفحات، وإلا صفحة القسم نفسها بلغة الزائر."""
    return f'{up}adhkar/' if C.code in AD_FULL else f'{up if rup is None else rup}adhkar.html?l={C.code}'
def ad_t(C, k, **kw):
    s = ADI['ar' if C.ar else C.code][k]
    for a, b in kw.items(): s = s.replace('{' + a + '}', str(b))
    return s
AD_GAR = dict(re.findall(r"(adG\d+): '([^']*)'", open(os.path.join(ROOT, 'adhkar.html'), encoding='utf-8').read()))   # أسماء التصنيفات بالعربية من adhkar.html
def ad_ui(C, k, ar): return (ar or AD_GAR.get(k, '')) if C.ar else C.L['t'][k]
def ad_nav(C, up):
    if C.code not in ADLANGS: return ''
    return (f' · <a href="{ad_home(C, up, up + ("" if C.ar else "../"))}">{E(ad_ui(C, "adT", "الأدعية والأذكار"))}</a>'
            + (f' · <a href="{up}prayer-times.html">{E(ad_ui(C, "pr_h", "أوقات الصلاة"))}</a>' if C.code in PR_LANGS else ''))

_sq = lambda x: re.sub(r'(.)\1+', r'\1', x)
def _skel(x):
    x = re.sub('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]', '', x)
    x = x.translate(str.maketrans({'ٱ': 'ا', 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ى': 'ي', 'ة': 'ه', 'ؤ': '', 'ئ': ''}))
    return _sq(re.sub('[اء]', '', re.sub('[^ء-ي]', '', x)))
_TZ = None
def tanzil_quote(seg):
    """نص الآيات المقتبسة داخل الذكر بالرسم الإملائي من Tanzil حرفيًا، أو None إن لم يطابق موضعًا واحدًا كلمةً كلمة."""
    global _TZ
    if _TZ is None:
        _TZ = []
        for n in range(1, 115):
            v = imlaei(n); _TZ.append([(k, w, _skel(w)) for k, a in enumerate(v) for w in a.split()])
    k = _skel(seg)
    if len(k) < 2: return None
    for W in _TZ:
        full = ''.join(x[2] for x in W)
        if k not in _sq(full): continue
        for a in range(len(W)):
            acc = ''
            for b in range(a, len(W)):
                acc = _sq(acc + W[b][2])
                if acc == k:
                    out, last = [], W[a][0]
                    for vi, w, _ in W[a:b + 1]:
                        if vi != last: out.append('*'); last = vi
                        out.append(w)
                    return ' '.join(out)
                if not k.startswith(acc): break
    return None
def ad_text(t):
    return re.sub('﴿([^﴾]*)﴾', lambda m: '﴿' + (tanzil_quote(m.group(1)) or m.group(1).strip()) + '﴾', t)

AD_CSS = ('<style>.dk{border:1px solid var(--line);background:var(--bg2);border-radius:14px;padding:14px 16px;margin:12px 0}'
          '.dk .a{font:22px/2 Amiri,"Traditional Arabic",serif;margin:0 0 6px;text-align:right}.dk .m{margin:6px 0;line-height:1.8}'
          '.dk small{color:var(--mut);display:block;margin-top:6px}.dk .n{display:inline-block;border:1px solid var(--line);border-radius:999px;padding:0 9px;font-weight:700;color:var(--gold);margin-inline-end:6px}'
          '@media(max-width:480px){.dk .a{font-size:20px}}</style>')
RTL_L = ('ar', 'fa', 'ur', 'ps', 'he', 'ug', 'ku', 'prs')

def ad_card(C, U, EN, it, hisn):
    """بطاقة ذكر واحد: نصه كما في مصدره، وترجمته المعتمدة (أو الإنجليزية)، وتخريجه ودرجته."""
    iid, ar, n, h, att, gr = it[0], it[1], it[2] or 1, it[3] or 0, it[4] or '', it[5] or ''
    tr, tl = None, None
    if not C.ar:
        for l, D in ((C.code, U), ('en', EN)):
            r = (D.get('it') or {}).get(iid)
            if r and r[0]: tr, tl = r, l; break
    rows = [f'<p class="a" lang="ar" dir="rtl">{E(ad_text(ar))}</p>']
    if tr: rows.append(f'<p class="m" lang="{tl}" dir="{"rtl" if tl in RTL_L else "ltr"}">{E(tr[0])}</p>')
    if h:
        a2, g2, ml = (tr[1], tr[2], tl) if tr and (tr[1] or tr[2]) else (att, gr, 'ar')
        meta = ' · '.join(x for x in (a2, g2) if x)
        rows.append(f'<small lang="{ml}" dir="{"rtl" if ml in RTL_L else "ltr"}">{f"<span class=\"n\">×{n}</span>" if n > 1 else ""}{E(meta)}{" · " if meta else ""}'
                    f'<a href="https://hadeethenc.com/{ml if ml != "prs" else "fa"}/browse/hadith/{h}" rel="noopener">HadeethEnc.com</a></small>')
    else:
        rows.append(f'<small>{f"<span class=\"n\">×{n}</span>" if n > 1 else ""}{E(hisn)}</small>')
    return f'<article class="dk" id="d{E(iid)}">{"".join(rows)}</article>'


def build_adhkar(C):
    if C.code not in ADLANGS & AD_FULL: return []
    U = {} if C.ar else ad_data(C.code)
    EN = ad_data('en')
    name_of = lambda c: c[1] if C.ar else (U.get('ch') or {}).get(c[0])
    chs = [c for c in AD_CH if name_of(c)]
    hT = ad_ui(C, 'adT', 'الأدعية والأذكار')
    src = ad_ui(C, 'adSrc', 'المصادر: «حصن المسلم» للشيخ سعيد بن علي بن وهف القحطاني، وموسوعة الأحاديث النبوية')
    hisn = ad_ui(C, 'adHisn', 'المصدر: حصن المسلم')
    crumbs0 = [(hT, 'adhkar/')]
    written = []
    for c in chs:
        cid, name, slug = c[0], name_of(c), AD_SLUG[c[0]]
        body = [AD_CSS]
        body += [ad_card(C, U, EN, it, hisn) for it in c[2]]
        body.append(f'<p class="src">{E(src)}</p>')
        body.append(f'<div class="chips"><a href="{"" if C.ar else "../"}../adhkar.html?l={C.code}#c{cid}">{E(hT)}</a><a href="../prayer-times.html">{E(ad_ui(C, "pr_h", "أوقات الصلاة"))}</a></div>')
        g = AD_GOF.get(cid, 8)
        same = [x for x in chs if AD_GOF.get(x[0], 8) == g and x is not c][:12]
        if same:
            body.append(f'<h2>{E(ad_ui(C, "adG" + str(g + 1), ""))}</h2><div class="chips">' + ''.join(f'<a href="{AD_SLUG[x[0]]}.html">{E(name_of(x))}</a>' for x in same) + '</div>')
        path = f'adhkar/{slug}.html'
        lg = ad_langs(c)
        ld = [{'@type': 'Article', 'headline': name, 'inLanguage': C.code, 'url': SITE + C.pre + path,
               'isBasedOn': ['حصن المسلم', 'https://hadeethenc.com'], 'publisher': {'@type': 'Organization', 'name': C.P['brand'], 'url': SITE}}]
        written.append(page(C, path, f'{name} | {hT} | {C.P["brand"]}', ad_t(C, 'desc', n=name), name, crumbs0 + [(name, path)], ''.join(body), langs=lg, extra_ld=ld))
    # الفهرس: التصنيفات العشرة بترتيب القسم
    secs = []
    for j in range(len(AD_GRP)):
        its = [x for x in chs if AD_GOF.get(x[0], 8) == j]
        its.sort(key=lambda x: AD_GRP[j].index(x[0]) if x[0] in AD_GRP[j] else 999)
        if not its: continue
        a = ''.join(f'<a href="{AD_SLUG[x[0]]}.html">{E(name_of(x))}</a>' for x in its)
        secs.append(f'<h2>{E(ad_ui(C, "adG" + str(j + 1), ""))} ({len(its)})</h2><div class="grid">{a}</div>')
    secs.append(f'<div class="chips"><a href="{"" if C.ar else "../"}../adhkar.html?l={C.code}">{E(hT)}</a><a href="../prayer-times.html">{E(ad_ui(C, "pr_h", "أوقات الصلاة"))}</a></div>')
    written.append(page(C, 'adhkar/index.html', f'{ad_t(C, "idxTitle")} | {C.P["brand"]}', ad_t(C, 'idxDesc', n=len(chs)), hT, crumbs0, ''.join(secs), E(src), langs=ADLANGS & AD_FULL))
    return written


def build_prayer(C):
    """صفحة تعريفية واحدة لمواقيت الصلاة بكل لغة؛ كل نصوصها من مفاتيح الواجهة القائمة عدا العنوان والوصف."""
    if C.code not in ADLANGS & PR_LANGS: return []
    AR_T = {'pr_h': 'أوقات الصلاة', 'pr_show': 'عرض أوقات الصلاة', 'pr_fajr': 'الفجر', 'pr_sunrise': 'الشروق', 'pr_dhuhr': 'الظهر', 'pr_asrN': 'العصر', 'pr_maghrib': 'المغرب', 'pr_isha': 'العشاء',
            'pr_here': 'موقعي الحالي', 'pr_search': 'ابحث عن مدينتك', 'pr_method': 'طريقة الحساب', 'pr_asr': 'وقت العصر', 'pr_hjL': 'تعديل التاريخ الهجري (أيام)', 'pr_ntf': 'تنبيه وقت الصلاة',
            'pr_pre': 'إشعار حي قبل الصلاة', 'pr_note': 'تُحسب الأوقات على جهازك، وقد تختلف دقيقة أو دقيقتين عن تقويم مسجدك.', 'adMor': 'أذكار الصباح', 'adEve': 'أذكار المساء'}
    T = (lambda k: AR_T[k]) if C.ar else (lambda k: C.L['t'].get(k) or '')
    h1 = T('pr_h')
    lead = C.P.get('ab5') or ''
    times = ' · '.join(E(T(k)) for k in ('pr_fajr', 'pr_sunrise', 'pr_dhuhr', 'pr_asrN', 'pr_maghrib', 'pr_isha') if T(k))
    feats = ''.join(f'<li>{E(T(k))}</li>' for k in ('pr_here', 'pr_search', 'pr_method', 'pr_asr', 'pr_hjL', 'pr_ntf', 'pr_pre') if T(k))
    body = (f'<div class="chips"><a href="./?pt=1">{E(T("pr_show"))}</a>' + (f'<a href="ramadan.html" data-ram hidden>{E(ad_ui(C, "nvRam", "رمضان"))}</a>{RAM_SHOW}' if C.code in RAM_LANGS else '') + '</div>'
            f'<p>{times}</p>'
            f'<ul>{feats}</ul><p class="src">{E(T("pr_note"))}</p>'
            f'<h2>{E(ad_ui(C, "adT", "الأدعية والأذكار"))}</h2><div class="chips">'
            + (f'<a href="adhkar/{AD_SLUG["27"]}.html">{E(T("adMor"))} · {E(T("adEve"))}</a>' if C.code in AD_FULL else '')
            + f'<a href="{ad_home(C, "", "" if C.ar else "../")}">{E(ad_ui(C, "adT", "الأدعية والأذكار"))}</a></div>')
    ld = [{'@type': 'WebApplication', 'name': ad_t(C, 'prTitle'), 'url': SITE + C.pre + 'prayer-times.html', 'applicationCategory': 'LifestyleApplication', 'operatingSystem': 'Any',
           'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'USD'}, 'inLanguage': C.code}]
    return [page(C, 'prayer-times.html', f'{ad_t(C, "prTitle")} | {C.P["brand"]}', ad_t(C, 'prDesc'), h1, [(h1, 'prayer-times.html')], body, E(lead), langs=ADLANGS & PR_LANGS, extra_ld=ld)]


# ---------- صفحة رمضان (2026-12-28) ----------
# الإمساكية تُحسب على جهاز الزائر (prayer/ramadan.js) والصف هنا بالتاريخ وحده ليُقرأ بلا تشغيل. نصوصها في prayer/i18n_ramadan.json، وتُبنى اللغة إذا اكتملت مفاتيحها.
# أول رمضان وعدد أيامه في تقويم أم القرى (من prayer/events.js: uqStart)؛ تُبنى الصفحة لأول رمضان لم ينته، ويزاد الجدول قبل نهايته.
RAM_UQ = {1448: ('2027-02-08', 29), 1449: ('2028-01-28', 29), 1450: ('2029-01-16', 29), 1451: ('2030-01-05', 30), 1452: ('2030-12-26', 29), 1453: ('2031-12-16', 29)}
RAM_I = J('prayer/i18n_ramadan.json')
RAM_LANGS = {'ar'} | {c for c in ADLANGS & PR_LANGS if all((RAM_I.get(c) or {}).get(k, '').strip() for k in RAM_I['ar'])}
RAM_DUA = ['176', '186', '184', '185', '116', '117']      # من حصن المسلم، ما ثبت منها (روجعت أحكامها في الدرر السنية 2026-12-27)
# رابط الصفحة في المواقيت مخفي إلا من 10 شعبان إلى آخر رمضان (مثل index.html، 2026-12-29)
RAM_SHOW = ("<script>try{let p=new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura-nu-latn',{month:'numeric',day:'numeric'}).formatToParts(new Date()),g=k=>+p.find(x=>x.type===k).value,m=g('month');"
            "if(m===9||m===8&&g('day')>=10)document.querySelector('[data-ram]').hidden=false}catch(e){}</script>")
# أحاديث الصفحة بأقسامها (hadith/ram، من HadeethEnc بشرحها) وآيات كل قسم [السورة، من، إلى] (2026-12-29)
RAM_SEC = [('sF', [[2, 183, 183], [2, 184, 184], [2, 185, 185]], '10107 4196 3546 3738 6179 3591 2753'), ('sS', [[2, 186, 186], [2, 187, 187]], '4498 4457 4438 6185 6271 4525 66270 4520'),
           ('sQ', [[17, 79, 79], [25, 64, 64], [32, 16, 17], [51, 17, 18], [73, 1, 6]], '65512 11259 10412 3236 5520 4541'), ('sT', [[97, 1, 5], [44, 3, 4]], '4944 3755 4540 4202 4495')]
# بطاقة كل يوم: حديث إن كان له ترجمة معتمدة باللغة، وإلا فالآية المذكورة معه؛ والآيات كاملة دائمًا
RAM_DAYS = [('10107', '2:184'), '2:183', ('4196', '3:133'), '2:185', ('4498', '16:114'), '51:17-18', ('4438', '2:172'), '2:186', ('3738', '52:17'), '39:10',
            ('4525', '64:16'), '17:9', ('6179', '2:261'), '2:274', ('3591', '11:114'), '40:60', ('10412', '73:6'), '32:16-17', ('5799', '7:199'), ('4944', '25:64'),
            ('4540', '76:26'), '17:79', ('3755', '39:9'), '44:3', ('3236', '50:40'), '39:53', ('4202', '17:78'), ('4520', '2:43'), '97:1-5', '87:14-15']
RAM_CAL = {'w': ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
           'gm': ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], 'g': '{d} {m}'}
RAM_CSS = ('<style>.rn{border:1px solid var(--line);background:var(--bg2);border-radius:14px;padding:12px 16px;text-align:center;margin:12px 0}.rn b{display:block}.rn .cd{font-variant-numeric:tabular-nums;font-weight:700;color:var(--gold)}'
           '.rt{display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin:10px 0}.rt label{font-size:13px;color:var(--mut)}.rt select{display:block;margin-top:2px}'
           '.rt button,.rt select{min-height:44px;font:500 15px var(--body);color:var(--ink);background:var(--bg2);border:1px solid var(--line);border-radius:12px;padding:0 14px;max-width:100%}.rt button{cursor:pointer}'
           '.rt button[aria-pressed="true"]{background:var(--on);color:var(--on-ink);border-color:var(--on)}.rt .go{display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border-radius:12px;background:var(--on);color:var(--on-ink);text-decoration:none;font-weight:600}'
           '.im{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;text-align:center;table-layout:fixed}.im caption{display:none}.im th,.im td{padding:7px 2px;border-bottom:1px solid var(--line)}.im thead th{font-size:13px;font-weight:600;color:var(--gold);overflow-wrap:anywhere;line-height:1.4}'
           '.im th:first-child{width:25%;text-align:start}.im tbody th{font-weight:400}.im tbody b{font-size:16px;float:inline-start;min-width:26px}.im small{display:block;font-size:12px;line-height:1.5;color:var(--mut);overflow:hidden}.im i{font-style:normal;color:var(--gold)}'
           '.rt .pri{background:var(--on);color:var(--on-ink);border-color:var(--on);font-weight:600}.fm{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:0 0 14px}.fm button{display:flex;flex-direction:column;align-items:center;gap:4px;padding:14px 8px;font:400 13px/1.5 var(--body);color:var(--mut);background:var(--bg2);border:1px solid var(--line);border-radius:16px;cursor:pointer;text-align:center}.fm button:hover{border-color:var(--gold)}.fm svg{width:52px;height:52px;fill:none;stroke:var(--gold);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}.fm b{font-size:15.5px;color:var(--ink)}'
           '.im tbody th{cursor:pointer}.shd{float:inline-end;width:26px;height:40px;padding:4px;margin:0;background:none;border:0;cursor:pointer}.shd svg{width:18px;height:18px;fill:none;stroke:var(--gold);stroke-width:1.8}.dk details{margin:6px 0}.dk summary{cursor:pointer;color:var(--gold);font-weight:600;min-height:32px}.dk details p,.dk details li{font-size:15px;line-height:1.8}'
           '.mn{display:none;gap:10px;margin:16px 0;grid-template-columns:repeat(var(--n),1fr)}.mn a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:124px;padding:14px 10px;border:1px solid var(--line);background:var(--bg2);border-radius:18px;text-decoration:none;text-align:center;font:600 15.5px/1.5 var(--body)}.mn a:hover,.mn a:focus-visible{border-color:var(--gold)}.mn svg{width:46px;height:46px;fill:none;stroke:var(--gold);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}'
           '#rvB{display:none;align-items:center;gap:12px;margin:14px 0 6px}#rvB button{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 16px 0 12px;font:500 15px var(--body);color:var(--ink);background:var(--bg2);border:1px solid var(--line);border-radius:12px;cursor:pointer;flex:none}[dir=rtl] #rvB button{padding:0 12px 0 16px}#rvB svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}[dir=ltr] #rvB svg{transform:scaleX(-1)}#rvB b{font:700 21px/1.4 var(--display);color:var(--gold)}'
           '.rj .rs{display:none}.rj .rs.on{display:block}.rj .rs.on>h2:first-child,.rj .rs.on>h3:first-child{display:none}.rj .mn{display:grid}.rj[data-r=""] #rvB{display:none}.rj[data-r]:not([data-r=""]) #rvB{display:flex}.rj[data-r]:not([data-r=""]) :is(h1,.lead,.rn,.mn.h,nav.crumb){display:none}.rj[data-r]:not([data-r=""],[data-r=im],[data-r=pr]) .rt.t{display:none}'
           '@media(max-width:640px){.mn{grid-template-columns:1fr 1fr}.mn.h a:first-child{grid-column:1/-1}}'
           '.shx{display:inline-flex;align-items:center;gap:7px;min-height:42px;margin-top:10px;padding:0 14px;font:500 14px var(--body);color:var(--ink);background:none;border:1px solid var(--line);border-radius:12px;cursor:pointer}.shx:hover{border-color:var(--gold)}.shx svg{width:17px;height:17px;fill:none;stroke:var(--gold);stroke-width:1.8}'
           # الشاشات العريضة: وحدة واحدة --u تكبر مع عرض الشاشة وارتفاعها، والبطاقات تملأ ما بقي من الصفحة (2026-12-29)
           '@media(min-width:641px){.rj{--u:clamp(16px,calc(1vw + .7vh),24px)}.rj .wrap{max-width:min(1360px,95vw);min-height:100vh;display:flex;flex-direction:column;font-size:var(--u);padding-bottom:20px}.rj .top .brand{font-size:1.45em}.rj .top img{width:2.6em;height:2.6em}.rj .live{font-size:.95em;padding:.5em 1.1em}.rj nav.crumb,.rj footer p,.rj footer summary{font-size:.85em}'
           '.rj h1{font-size:2.7em}.rj .lead{font-size:1.15em}.rj .rn{font-size:1.45em;padding:.8em 1em}.rj .rt.t{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:4px 0 6px}.rj .rt button,.rj .rt select,.rj .rt .go{font-size:1.05em;min-height:3.1em}.rj .rt.t select{width:100%}.rj .rt label{font-size:.85em}.rj .rt label select{font-size:1.23em}'
           '.rj .mn{gap:16px}.rj .mn a{font-size:clamp(1.25em,calc(.85em + 1vh),1.8em);gap:.7em;border-radius:22px}.rj .mn svg{width:clamp(2.6em,9vh,4.6em);height:clamp(2.6em,9vh,4.6em)}.rj .mn.h{flex:1 1 auto;grid-template-columns:repeat(6,1fr);grid-auto-rows:minmax(7.6em,1fr);max-height:66em}.rj .mn.h a{grid-column:span 2}.rj .mn.h a:nth-child(-n+2){grid-column:span 3}.rj .mn.h a:only-of-type{grid-column:1/-1}'
           '.rj .mn:not(.h){grid-template-columns:1fr 1fr;grid-auto-rows:minmax(10em,26vh)}.rj #rvB button{font-size:1em;min-height:2.9em}.rj #rvB b{font-size:1.7em}.rj .rs p{font-size:1.05em}.rj .im{font-size:1.1em}.rj .im thead th{font-size:.9em}.rj .im tbody b{font-size:1.15em;min-width:2em}.rj .im small{font-size:.78em}.rj .im th,.rj .im td{padding-block:.6em}.rj .shd{width:2.4em;height:2.6em}.rj .shd svg{width:1.3em;height:1.3em}'
           '.rj .fm{gap:16px}.rj .fm button{font-size:.95em;padding:1.8em 1em;gap:.6em}.rj .fm svg{width:6em;height:6em}.rj .fm b{font-size:1.25em}.rj .kh{grid-template-columns:repeat(auto-fill,minmax(9.5em,1fr));gap:12px}.rj .kh a{padding:.7em .9em}.rj .kh b,.rj .kh small{font-size:.85em}.rj .dk{padding:1.1em 1.3em;border-radius:18px}.rj .dk .a{font-size:1.55em}.rj .dk small{font-size:.82em}.rj .dk details p,.rj .dk details li{font-size:1em}.rj .shx{font-size:.9em}.rj footer{margin-top:auto}}'
           '@media(min-width:1000px) and (max-height:1100px){.rj .mn.h{grid-template-columns:repeat(auto-fit,minmax(9em,1fr));grid-auto-rows:minmax(8em,1fr);max-height:22em}.rj .mn.h a,.rj .mn.h a:nth-child(-n+2){grid-column:auto;font-size:1.2em}}'
           '@media(min-width:1100px){.rj .mn:not(.h){grid-template-columns:repeat(4,1fr)}.rj #sF.on,.rj #sS.on,.rj #sQ.on,.rj #sT.on,.rj #dh.on{columns:2;column-gap:16px}.rj .dk{break-inside:avoid;margin:0 0 16px}}'
           '.im .k{font-weight:700}.im .on{background:color-mix(in srgb,var(--gold) 16%,transparent)}'
           '.kh{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}.kh a{display:block;border:1px solid var(--line);background:var(--bg2);border-radius:12px;padding:8px 10px;text-decoration:none}.kh b{display:block;font-size:13px;color:var(--gold)}.kh small{display:block;color:var(--mut);font-size:12.5px}.kh .on{border-color:var(--gold);box-shadow:inset 0 0 0 1px var(--gold)}'
           '.cty{position:fixed;inset:0;z-index:9;background:#0007;display:grid;place-items:center;padding:16px}.cty[hidden],.rt [hidden]{display:none!important}.cty>div{width:min(420px,100%);max-height:80vh;display:flex;flex-direction:column;gap:10px;background:var(--bg2);border-radius:18px;padding:14px}'
           '.cty input,.cty .here{min-height:46px;font:400 16px var(--body);color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:0 12px;width:100%}.cty ul{list-style:none;margin:0;padding:0;overflow:auto}'
           '.cty li button{display:flex;justify-content:space-between;gap:10px;width:100%;min-height:44px;align-items:center;font:400 15px var(--body);color:var(--ink);background:none;border:0;border-bottom:1px solid var(--line);text-align:start;cursor:pointer}.cty small{color:var(--mut)}'
           '@media(max-width:480px){.im td{font-size:14px}.im thead th{font-size:10.5px;padding-inline:0}.im th:first-child{width:33%}.im tbody b{min-width:18px;font-size:15px}.im small{font-size:11px;overflow-wrap:anywhere;hyphens:auto}.im td{padding-inline:0}}'
           '</style>')


def ram_had(code):
    p = os.path.join(ROOT, f'hadith/ram/{code}.json')
    return {h[0]: h for h in json.load(open(p, encoding='utf-8'))['h']} if os.path.exists(p) else {}


def ram_mean(C, s, a, b, tf=False):
    """معنى الآيات: المختصر في التفسير بالعربية، وترجمة المعاني المعتمدة بغيرها (أو المختصر المترجم إن طُلب tf)."""
    out, seen = [], set()
    if C.ar:
        t = J(f'mushaf/t/{s}.json')
        for k in range(a, b + 1):
            x = t[k - 1]
            a0, a1, x = x if isinstance(x, list) else (k, k, x)
            if (a0, a1) not in seen: seen.add((a0, a1)); out.append(x.replace('_', ''))
        return out
    key = C.L['tf'] if tf else (C.L['tr'] or C.L['tf'])
    if not key: return []
    t = TRF(key, s)
    for k in range(a, b + 1):
        x = t[k - 1]
        if isinstance(x, int): x = t[x - 1]
        x = re.sub(r'\[\d+\]', '', x[0] if isinstance(x, list) else x)      # أرقام الحواشي بلا حواشيها
        if x not in out: out.append(x)
    return out


def ram_ref(C, s, a, b):
    return (C.snames[s - 1] + ': ' if C.ar else C.surah(s) + ' ') + (str(a) if a == b else f'{a}-{b}')


def ram_days(C):
    H, out = ram_had(C.code), []
    for x in RAM_DAYS:
        hid, q = x if isinstance(x, tuple) else (None, x)
        if hid in H:
            h = H[hid]; t = h[1].replace('\r', '').strip(); g = f'{h[2]} · {h[3]}'
            out.append({'k': 'h', 'a': t, 'm': re.sub(r'\s*\n\s*', ' ', h[4]), 'r': g, 's': 'HadeethEnc.com'} if C.ar else {'k': 'h', 'a': '', 'm': t, 'r': g, 's': 'HadeethEnc.com'})
            continue
        s, v = q.split(':'); s = int(s); a, b = (int(z) for z in (v.split('-') * 2)[:2])
        out.append({'k': 'q', 'a': ' '.join(imlaei(s)[a - 1:b]), 'm': ' '.join(ram_mean(C, s, a, b)), 'r': f'[{ram_ref(C, s, a, b)}]', 's': 'Tanzil.net · ' + ('tafsir.net' if C.ar else 'QuranEnc.com')})
    return out


def ram_sections(C, T):
    """آيات وأحاديث كل قسم مع معانيها وشرحها، كلها منقولة من مصادرها. ما لا ترجمة له يظهر بالعربية والإنجليزية."""
    H, AR_, EN_, out = ram_had(C.code), ram_had('ar'), ram_had('en'), ''
    tdir = 'rtl' if C.ar else TRIDX.get(C.L['tr'] or C.L['tf'] or '', {}).get('direction', C.dir)
    for k, vs, hs in RAM_SEC:
        out += f'<section class="rs" id="{k}" data-up="vh"><h3>{E(T(k))}</h3>'
        for s, a, b in vs:
            ex = [] if C.ar or not C.L['tr'] else ram_mean(C, s, a, b, True)
            out += (f'<article class="dk"><p class="a" lang="ar" dir="rtl">' + ' '.join(f'﴿{E(imlaei(s)[n - 1])}﴾' for n in range(a, b + 1)) + f'</p><p class="m" dir="{tdir}">{E(" ".join(ram_mean(C, s, a, b)))}</p>'
                    + (f'<details><summary>{E(T("expl"))}</summary><p dir="{tdir}">{E(" ".join(ex))}</p></details>' if ex else '') + f'<small><a href="mushaf.html#s={s}&amp;a={a}">{E(ram_ref(C, s, a, b))}</a></small></article>')
        for i in hs.split():
            h, l = (H[i], C.code) if i in H else (EN_[i], 'en') if i in EN_ else (AR_[i], 'ar')
            dr = f' lang="{l}" dir="{"rtl" if l in RTL_L else "ltr"}"'
            out += (f'<article class="dk">' + (f'<p class="a" lang="ar" dir="rtl">{E(AR_[i][1])}</p>') + ('' if l == 'ar' else f'<p class="m"{dr}>{E(h[1])}</p>')
                    + f'<details><summary>{E(T("expl"))}</summary><div{dr}>' + ''.join(f'<p>{E(p)}</p>' for p in h[4].split('\n') if p.strip()) + (f'<b>{E(T("ben"))}</b><ul>' + ''.join(f'<li>{E(x)}</li>' for x in h[5]) + '</ul>' if h[5] else '') + '</div></details>'
                    + f'<small{dr}>{E(h[2])} · {E(h[3])} · <a href="https://hadeethenc.com/{l}/browse/hadith/{i}" rel="noopener">HadeethEnc.com</a></small>' + (f'<small>{E(T("enFb"))}</small>' if l == 'en' and C.code != 'en' else '') + '</article>')
        out += '</section>'
    return out


def build_ramadan(C):
    if C.code not in RAM_LANGS: return []
    I = RAM_I[C.code]
    def T(k, **kw):
        s = I[k]
        for a, b in kw.items(): s = s.replace('{' + a + '}', str(b))
        return s
    y, (s0, ln) = next((k, v) for k, v in RAM_UQ.items() if (datetime.date.fromisoformat(v[0]) + datetime.timedelta(v[1])).isoformat() > TODAY)
    d0 = datetime.date.fromisoformat(s0)
    pr = lambda k, ar: ar if C.ar else C.L['t'][k]
    cal = RAM_CAL if C.ar else DATES[C.code]
    g = re.sub(r'^\{y\}[^{]*|[,،]?\s*(?:de )?\{y\}.*$', '', cal['g'])
    juz, js = 'الجزء' if C.ar else C.L['m']['juz'], J('mushaf/meta.json')['juz']
    cols = [pr('pr_fajr', 'الفجر'), pr('pr_sunrise', 'الشروق'), pr('pr_dhuhr', 'الظهر'), pr('pr_asrN', 'العصر'), pr('pr_maghrib', 'المغرب'), pr('pr_isha', 'العشاء')]
    rows = ''
    for i in range(30):
        d = d0 + datetime.timedelta(i)
        rows += (f'<tr><th scope="row"><b>{i + 1}</b><small>{E(cal["w"][(d.weekday() + 1) % 7])} <br>{E(g.replace("{d}", str(d.day)).replace("{m}", cal["gm"][d.month - 1]))}'
                 + (f' <br><i>{E(T("im30"))}</i>' if i == 29 and ln == 29 else '') + '</small></th>' + '<td>·</td>' * 6 + '</tr>')
    kh = ''.join(f'<a href="mushaf.html#s={a}&amp;a={b}"><b>{E(T("day"))} {i}</b><span>{E(juz)} {i}</span><small>{E(T("khPg"))} {p}</small></a>' for i, (a, b, p) in enumerate(js, 1))
    go = f'<a class="go" id="khGo" target="_blank" rel="noopener" data-h="{SITE}khatma/" href="{SITE}khatma/?d=30&amp;n=1&amp;lang={C.code}">{E(T("khGo"))}</a>' if os.path.exists(os.path.join(ROOT, 'khatma', 'index.html')) else ''
    os.makedirs(os.path.join(ROOT, 'prayer/ram'), exist_ok=True)
    dj = json.dumps({'d': ram_days(C)}, ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(ROOT, f'prayer/ram/{C.code}.json'), 'w', encoding='utf-8') as f: f.write(dj)
    fmts = ''.join(f'<button type="button" value="{v}"><svg viewBox="0 0 60 60"><path d="{p}"/></svg><b>{E(T(k))}</b><small>{E(T(k + "D"))}</small></button>' for v, k, p in (
        ('month', 'fMonth', 'M12 4h36v52H12zM12 16h36M18 23h24M18 29h24M18 35h24M18 41h24M18 47h24M28 10h4'), ('day', 'fDay', 'M30 12c-6-5-16-5-24-3v40c8-2 18-2 24 3 6-5 16-5 24-3V9c-8-2-18-2-24 3zv40M12 20h11M12 27h11M37 20h11M37 27h11M37 34h7'),
        ('pocket', 'fPock', 'M8 6h20v22H8zM32 6h20v22H32zM8 32h20v22H8zM32 32h20v22H32zM12 14h12M36 14h12M12 40h12M36 40h12M12 20h12M36 20h12M12 46h12M36 46h12')))
    # الأقسام المطوية: بطاقة لكل قسم تفتحه وحده (2026-12-29)
    ic = {'im': 'M10 14h40v36H10zM10 24h40M20 8v10M40 8v10M20 32h4M30 32h4M40 32h2M20 41h4M30 41h4', 'pr': 'M18 22V8h24v14M18 42H9V22h42v20h-9M18 35h24v17H18zM24 42h12', 'kh': 'M30 16c-6-5-14-5-22-3v34c8-2 16-2 22 3 6-5 14-5 22-3V13c-8-2-16-2-22 3zv34',
          'vh': 'M12 8h30l6 6v38H12zM20 20h20M20 28h20M20 36h20M20 44h12', 'dh': 'M10 12h40v28H31l-11 10V40H10zM20 22h20M20 30h12', 'sF': 'M38 10a21 21 0 1 0 12 31A17 17 0 1 1 38 10z', 'sS': 'M10 30h40a20 20 0 0 1-40 0zM22 52h16M24 22c-3-4 3-6 0-11M35 22c-3-4 3-6 0-11',
          'sQ': 'M12 52V30c0-10 10-12 18-22 8 10 18 12 18 22v22zM24 52V40a6 6 0 0 1 12 0v12', 'sT': 'M30 6l7 7h10v10l7 7-7 7v10H37l-7 7-7-7H13V37l-7-7 7-7V13h10z'}
    menu = lambda c, *it: f'<nav class="mn {c}" style="--n:{len(it)}">' + ''.join(f'<a href="#{i}"><svg viewBox="0 0 60 60" aria-hidden="true"><path d="{ic[i]}"/></svg>{E(T(k))}</a>' for i, k in it) + '</nav>'
    back = 'رجوع' if C.ar else J(f'i18n/src/{C.code}.json')['t']['back']
    U, EN = ({} if C.ar else ad_data(C.code)), ad_data('en')
    by = {it[0]: it for c in AD_CH for it in c[2]}
    nf = lambda c: J(f'app/notif/{c}.json')['t']['nAfw']
    dua = ''.join(ad_card(C, U, EN, by[i], ad_ui(C, 'adHisn', 'المصدر: حصن المسلم')) for i in RAM_DUA)
    dua += (f'<h3>{E(T("afwH"))}</h3><article class="dk" id="afw"><p class="a" lang="ar" dir="rtl">{E(nf("ar"))}</p>' + ('' if C.ar else f'<p class="m">{E(nf(C.code))}</p>')
            + '<small lang="ar" dir="rtl">رواه الترمذي وابن ماجه · صحيح</small></article>')
    cfg = {'lang': C.code, 'loc': 'ar' if C.ar else C.L['loc'], 'up': '' if C.ar else '../', 'y': y, 'w': cal['w'], 'gm': cal['gm'], 'g': g, 'juz': juz, 'j': js, 'cols': cols, 'v183': imlaei(2)[182],
           'dv': hashlib.md5(dj.encode()).hexdigest()[:8], 'cv': hashlib.md5(open(os.path.join(ROOT, 'prayer/ramadan_cal.js'), 'rb').read()).hexdigest()[:8],
           't': {**{k: I[k] for k in ('h1', 'day', 'im30', 'before', 'today', 'toIftar', 'toFajr', 'khPg', 'imH', 'fMonth', 'fDay', 'fPock', 'per', 'color', 'ink', 'paper', 'doPrint', 'close', 'share', 'sNight', 'sDay', 'dayOf', 'dV', 'dH', 'sFast', 'sIft', 'todo', 'note', 'vary')}, 'td': [I[f'td{i}'] for i in (8, 4, 3, 6, 2, 7, 5)], 'here': pr('pr_here', 'موقعي الحالي'), 'none': pr('pr_none', 'لا نتائج'), 'locFail': pr('pr_locFail', 'تعذّر تحديد موقعك')}}
    up, v = cfg['up'], lambda f: hashlib.md5(open(os.path.join(ROOT, f), 'rb').read()).hexdigest()[:8]
    body = (RAM_CSS + '<p class="rn" id="ramN" hidden></p>'
            '<script>document.documentElement.classList.add("rj")</script>'
            f'<div id="rvB"><button type="button"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>{E(back)}</button><b></b></div>'
            f'<div class="rt t"><button type="button" id="imCb" aria-haspopup="dialog">{E(pr("pr_city", "المدينة"))}: <b id="imC"></b></button><label>{E(T("start"))}<select id="imS"></select></label><button type="button" class="pri" id="imSh">{E(T("shareDay"))}</button></div>'
            f'{menu("h", ("im", "imH"), ("pr", "fmtH"), ("kh", "khH"), ("vh", "vhH"), ("dh", "dhH"))}'
            f'<section class="rs imw" id="im"><h2>{E(T("imH"))}</h2><p>{E(T("imNote"))}</p>'
            f'<table class="im"><caption id="imP"></caption><thead><tr><th scope="col">{E(T("day"))}</th>' + ''.join(f'<th scope="col">{E(x)}</th>' for x in cols) + f'</tr></thead><tbody id="imB">{rows}</tbody></table>'
            f'<p class="src">{E(T("calNote"))} {E(pr("pr_note", "تُحسب الأوقات على جهازك، وقد تختلف دقيقة أو دقيقتين عن تقويم مسجدك."))}</p></section>'
            f'<section class="rs" id="pr"><h2>{E(T("fmtH"))}</h2><p>{E(T("fmtLead"))}</p><div class="fm" id="imF">{fmts}</div></section>'
            f'<section class="rs" id="kh"><h2>{E(T("khH"))}</h2><p>{E(T("khLead"))}</p><div class="rt" id="khN" role="group" aria-label="{E(T("khN"))}"><span>{E(T("khN"))}:</span>'
            + ''.join(f'<button type="button" value="{i}" aria-pressed="{"true" if i == 1 else "false"}">{i}</button>' for i in (1, 2, 3)) + f'{go}</div><div class="kh" id="khB">{kh}</div><p class="src">{E(T("kh29"))}</p></section>'
            f'{AD_CSS}<section class="rs" id="vh"><h2>{E(T("vhH"))}</h2><p>{E(T("vhLead"))}</p>{menu("", *((k, k) for k, _, _ in RAM_SEC))}</section>{ram_sections(C, T)}'
            f'<section class="rs" id="dh"><h2>{E(T("dhH"))}</h2>{dua}<div class="chips"><a href="{ad_home(C, "", up)}">{E(ad_ui(C, "adT", "الأدعية والأذكار"))}</a><a href="prayer-times.html">{E(pr("pr_h", "أوقات الصلاة"))}</a></div></section>'
            f'<div class="cty" id="cty" hidden><div role="dialog" aria-modal="true" aria-label="{E(pr("pr_city", "المدينة"))}"><input type="search" autocomplete="off" placeholder="{E(pr("pr_search", "ابحث عن مدينتك"))}" aria-label="{E(pr("pr_search", "ابحث عن مدينتك"))}">'
            f'<button type="button" class="here"><span>{E(cfg["t"]["here"])}</span></button><ul></ul></div></div>'
            f'<script>window.RAM={json.dumps(cfg, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")}</script>'
            + ''.join(f'<script src="{up}prayer/{f}?v={v("prayer/" + f)}"></script>' for f in ('core.js', 'events.js', 'ramadan.js')))
    h1 = T('h1', y=y)
    return [page(C, 'ramadan.html', f'{T("title", y=y, g=d0.year)} | {C.P["brand"]}', T('desc', y=y), h1, [(h1, 'ramadan.html')], body, E(T('lead')), langs=RAM_LANGS)]


# ---------- صفحات تعريفية لمواقع التطبيقات ودروس الوضوء والصلاة (2026-12-24) ----------
# كل النصوص من ملفات التطبيقات المعتمدة نفسها (kids/i18n وsalah/content وmaani/i18n وi18n/apps.json)، وما زاد عليها في i18n/apps_pages.json.
APPS_J = J('i18n/apps.json')
APP_TX = J('i18n/apps_pages.json')
APP_SITES = ('kids', 'maani', 'salah', 'basir', 'stations', 'makan', 'khatma', 'hifz', 'clips', 'cards', 'qiyam', 'kalimat')
APP_IMG = {'kids': 'kids/og.png', 'maani': 'maani/icons/share.jpg', 'salah': 'salah/og.png', 'basir': 'basir/og.png', 'stations': 'stations/icons/share.jpg', 'makan': 'makan/og.png', 'khatma': 'khatma/og.png', 'hifz': 'hifz/og.png', 'clips': 'clips/og.png', 'cards': 'cards/og.png', 'qiyam': 'qiyam/og.png', 'kalimat': 'kalimat/og.png'}
SALAH_DH = J('salah/content/dhikr.json')
LEARN = {'wudu': 'learn-wudu.html', 'salah': 'learn-salah.html'}
APP_CSS = ('<style>.ap{display:flex;gap:14px;align-items:center;margin:14px 0}.ap img{border-radius:16px;flex:none}'
           '.ap a{display:inline-flex;align-items:center;min-height:48px;padding:0 26px;border-radius:999px;background:var(--gold);color:#fff;font-weight:600;text-decoration:none}'
           '.st{list-style:none;padding:0;margin:0}.st li{display:flex;gap:14px;align-items:flex-start;border:1px solid var(--line);background:var(--bg2);border-radius:14px;padding:14px;margin:12px 0}'
           '.st img{flex:none;width:92px;height:92px}.st li>div{min-width:0;flex:1}.st h2{margin:0 0 4px;font-size:1.05rem}.st p{margin:4px 0}'
           '.st .z{font-size:1.25rem;line-height:2;margin:8px 0}.st .t{font-style:italic}.st small{color:var(--mut)}@media(max-width:480px){.st img{width:64px;height:64px}}</style>')
def salah_c(C): return J(f'salah/content/{C.code}.json')


def learn_links(C, up=''):
    U = salah_c(C)['ui']
    return ''.join(f'<a href="{up}{LEARN[k]}">{E(U[k + "_sub"])}</a>' for k in ('wudu', 'salah'))


def build_app_sites(C):
    """صفحة تعريفية ثابتة لكل موقع بكل لغة (/en/kids/)، ومقابلها العربي هو الموقع نفسه (/kids/)."""
    if C.ar: return []
    A, X, out = APPS_J['t'][C.code], APP_TX[C.code], []
    K, S, M = J(f'kids/i18n/{C.code}.json'), salah_c(C), J(f'maani/i18n/{C.code}.json')['s']
    U = S['ui']
    ul = lambda xs: '<ul>' + ''.join(f'<li>{E(x)}</li>' for x in xs if x) + '</ul>'
    basir = next(a['en'] for a in APPS_J['apps'] if a['id'] == 'basir')
    sur = ''.join(f'<a href="../surah/{n}.html">{E(C.surah(n))}</a>' for n in [1] + list(range(78, 115)))
    Z, SD = J(f'stations/i18n/{C.code if C.code in STN_T else "en"}.json')['s'], J('stations/data/stations.json')['st']   # محطات ترتيل (2026-12-28)
    sl = lambda i: f'{SITE}stations/?lang={C.code}#{i}'
    Q = J(f'khatma/i18n/{C.code}.json'); W, qc = Q['t'], C.L['x']['comma'] + ('' if C.L['x']['comma'] in '、，' else ' ')   # ختمة ترتيل (2026-12-28)
    HZ = J(f'hifz/i18n/{C.code}.json'); H = HZ['t']   # حفظ ومراجعة (2026-12-28)
    CL = CLIPS_T[C.code]   # مكتبة المقاطع (2026-12-31)
    MK = MAKAN_T[C.code]   # ترتيل لمكانك (2026-12-29)
    KT = J(f'cards/i18n/{C.code}.json'); TW = J(f'tarawih/i18n/{C.code}.json'); KL = J(f'kalimat/i18n/{C.code}.json')['t']; KC, TT = KT['t'], TW['t']   # المواقع الثلاثة (2027-01-02)
    langs = ' · '.join(E(t['native']) for t in J('maani/data/app.json')['translations'])
    D = {
        'kids': (K['app'], K['app'], A['kids'], K['about_text'],
                 ul([K['listen'], K['repeat'], K['recite'], K['show_meaning'], K['download']]) + f'<h2>{E(K["back_home"])}</h2><div class="chips">{sur}</div><p class="src">{E(K["src_text"])}</p>'),
        'salah': (U['app'], f'{U["app"]}: {U["tagline"]}', A['salah'], U['about_text'],
                  f'<h2>{E(U["wudu_sub"])}</h2><ol>' + ''.join(f'<li>{E(x["t"])}</li>' for x in S['wudu']) + '</ol>'
                  f'<h2>{E(U["salah_sub"])}</h2><ol>' + ''.join(f'<li>{E(x["t"])}</li>' for x in S['salah']) + '</ol>'
                  f'<div class="chips">{learn_links(C, "../")}</div>' + ul([f'{U["pray"]}: {U["pray_sub"]}', f'{U["rakat"]}: {U["rakat_sub"]}', U['fadl'], U['ahkam']])),
        'maani': (M['app_name'], M['app_name'], A['maani'], M['tagline'],
                  f'<h2>{E(M["listen_lang"])}</h2><p>{langs}</p>' + ul([M['radio_live'], M['tab_read'], M['tafsir'], M['save_offline'], M['prayer_strip']])
                  + ''.join(f'<p>{E(x)}</p>' for x in M['about_body'].split('\n\n')[:3])),
        'basir': (basir, f'{basir}: {A["basir"]}', A['basir'], X['b1'],
                  f'<p>{E(X["b2"])}</p>' + f'<p>{E(X["free"])}</p>'),
        'stations': (Z['title'], f'{Z["title"]}: ' + (C.L['x']['comma'] + ('' if C.L['x']['comma'] in '、，' else ' ')).join(Z[k] for k in ('trtel', 'nabawi', 'tarawih', 'juz')), Z['tag'], Z['src'],
                     f'<h2>{E(Z["st"])}</h2><ul>' + ''.join(f'<li><a href="{sl(k)}">{E(Z[k])}</a><br>{E(Z[k + "D"])}</li>' for k in ('trtel', 'nabawi', 'tarawih', 'mushaf', 'juz', 'ruqya', 'maani')) + '</ul>'
                     f'<h2>{E(Z["rec"])}</h2><div class="chips">' + ''.join(f'<a href="{sl(s["id"])}">{E(C.who(s["r"]))}</a>' for s in SD if s.get('r')) + '</div>'),
        'makan': (MK['title'], MK['title'], MK['tag'], MK['audioD'],
                  f'<h2>{E(MK["mode"])}</h2><ul>' + ''.join(f'<li><b>{E(MK[k])}</b><br>{E(MK[k + "D"])}</li>' for k in ('audio', 'silent', 'hours')) + '</ul>'
                  f'<h2>{E(MK["ck"])}</h2>' + ul([MK[f'ck{i}'] for i in range(1, 7)]) + f'<h2>{E(MK["ps"])}</h2>' + ul([MK[f'ps{i}'] for i in range(1, 5)])
                  + f'<h2>{E(MK["theme"])}</h2>' + ul([MK[k] for k in ('light', 'navy', 'green', 'black', 'mono', 'emerald', 'blue', 'copper')])),
        'khatma': (W['app'], W['app'], W['tagline'], W['privacy'],
                   ul([W['days'], W['today'] + ': ' + W['read'] + qc + W['listen'], W['spread'], W['cal'] + ': ' + W['cal_h'] + qc + W['cal_g']]) + f'<h2>{E(W["reciter"])}</h2>' + ul(Q['r'])),
        'hifz': (H['app'], H['app'], H['tagline'], H['intro'],
                 ul([H['rep'], H['lv'], H['rev'], H['keep'], H['move'], H['privacy']]) + f'<h2>{E(H["reciter"])}</h2>' + ul(HZ['r'])),
        'clips': (CL['title'], CL['title'], CL['tag'], CL['about'],
                  '<div class="chips">' + ''.join(f'<a href="{SITE}clips/?lang={C.code}&amp;s={n}">{E(C.surah(n))}</a>' for n in CLIP_SURAHS) + f'</div><p class="src">{E(CL["privacy"])}</p>'),
        'cards': (KC['app'], KC['app'], KC['tag'], KC['intro'],
                  ''.join(f'<h2>{E(t)}</h2><div class="chips">' + ''.join(f'<a href="{SITE}cards/?lang={C.code}&amp;s={v[1]}&amp;a={v[2]}&amp;b={v[3]}">{E(v[0])}</a>' for v in vs) + '</div>' for t, vs in KT['f'])
                  + f'<h2>{E(KC["reciter"])}</h2>' + ul(KT['r']) + f'<p class="src">{E(KC["privacy"])}</p>'),
        'qiyam': (TT['app'], f"{TT['app']}: {TT['seo']}", TT['tag'], TT['sub'] + ('' if C.code in ('zh', 'ja') else ' · ') + TT['intro'],
                    f'<h2>{E(TT["nabawi"])}: {E(TT["years"])}</h2><div class="chips">' + ''.join(f'<a href="{SITE}qiyam/?lang={C.code}#y={y}">{y}</a>' for y in TARAWIH_Y) + f'</div><p class="src">{E(TT["note"])}</p>'),
        'kalimat': (KL['app'], KL['app'], KL['tag'], KL['intro'],
                    '<div class="chips">' + ''.join(f'<a href="{SITE}kalimat/?lang={C.code}#s={n}">{E(C.surah(n))}</a>' for n in [1] + list(range(78, 115))) + f'</div><p class="src">{E(KL["note"])}</p>'),
    }
    for k in APP_SITES:
        name, title, lead, about, body = D[k]
        url = f'{SITE}{k}/?lang={C.code}'
        ld = [{'@type': 'WebApplication', 'name': name, 'url': f'{SITE}{C.pre}{k}/', 'description': lead, 'applicationCategory': 'EducationalApplication', 'operatingSystem': 'Any',
               'isAccessibleForFree': True, 'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'USD'}, 'inLanguage': C.code}]
        html_ = (APP_CSS + f'<div class="ap"><img src="/app/logos/{k}.png" width="80" height="80" alt=""><a href="{E(url)}">{E(X["open"])}</a></div><p>{E(about)}</p>{body}'
                 f'<h2>{E(A["title"])}</h2><div class="chips">' + ''.join(f'<a href="../{o}/">{E(D[o][0])}</a>' for o in APP_SITES if o != k) + '</div>')
        img = APP_IMG.get(k) if os.path.exists(os.path.join(ROOT, APP_IMG.get(k, '-'))) else None
        out.append(page(C, f'{k}/index.html', f'{title} | {C.P["brand"]}', f'{lead}. {about}' if lead[-1] not in '.。।۔።' else f'{lead} {about}', name, [(name, f'{k}/')], html_, E(lead), extra_ld=ld, img=img))
    # الرابط القديم /<لغة>/tarawih/ نُشر يوم 2027-01-02 ثم صار /qiyam/، فيبقى محوّلًا
    old = os.path.join(ROOT, C.pre, 'tarawih/index.html')
    if not C.ar and os.path.exists(old):
        open(old, 'w', encoding='utf-8').write(f'<!doctype html>\n<html lang="{C.code}" dir="{C.dir}"><head><meta charset="utf-8"><title>{E(D["qiyam"][0])}</title><link rel="canonical" href="{SITE}{C.pre}qiyam/"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=/{C.pre}qiyam/"></head><body><a href="/{C.pre}qiyam/">{E(D["qiyam"][0])}</a></body></html>\n')
    return out


# ---------- «مواقع ترتيل» /sites/ (2026-12-30): صفحة تجمع كل المواقع بوصف مختصر لكل موقع ----------
# الأسماء والأوصاف من نصوص المواقع نفسها، وعنوان الصفحة وجملتها في i18n/sites.json. موقع جديد: سطر في links.json (sites) ووصفه في D ولونه في SITES_C.
SITES_T = J('i18n/sites.json')
# الترتيب هنا ترتيب البطاقات في الجوال (المالك 2026-12-30)؛ وفي الشاشات العريضة ترتيل والبوت متجاوران في أعلاها
SITES_C = {'kids': '#8a63ea', 'bot': '#2f9fd8', 'salah': '#2c9a7f', 'khatma': '#5a87bd', 'hifz': '#c9a35a', 'stations': '#2b97a8', 'maani': '#c9a35a', 'basir': '#c0714a', 'makan': '#c9a35a', 'clips': '#b5566b', 'cards': '#c9a35a', 'qiyam': '#2c9a7f', 'kalimat': '#5a87bd'}
SITES_CSS = """<style>
.wrap{max-width:1840px;padding-inline:clamp(16px,2.6vw,48px)}nav.crumb{display:none}h1{overflow-wrap:anywhere}
header.top{flex-wrap:wrap}.hl{display:flex;align-items:center;gap:10px;margin-inline-start:auto}
h1,html:not([lang="ar"]) h1{text-align:center;font-size:clamp(32px,3.2vw,46px);line-height:1.45;margin:6px 0 0}
p.lead{text-align:center;font-size:17px;max-width:680px;margin:0 auto 16px;text-wrap:balance}
.lg{position:relative;margin:0;font-size:15px}.lg summary{min-height:44px;gap:8px;padding:0 16px;border:1px solid var(--line);border-radius:999px;background:var(--bg2);font-weight:500}
.lg summary:after{content:"";width:7px;height:7px;border:solid currentColor;border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg)}.lg[open] summary:after{transform:translateY(2px) rotate(225deg)}
.lg div{position:absolute;z-index:9;top:calc(100% + 8px);inset-inline-end:0;margin:0;display:block;width:240px;max-width:calc(100vw - 32px);max-height:min(60vh,460px);overflow:auto;overscroll-behavior:contain;padding:6px;border:1px solid var(--line);border-radius:16px;background:var(--bg2);box-shadow:0 16px 40px #0006}
.lg div a{display:flex;align-items:center;min-height:44px;padding:0 14px;border-radius:10px;color:var(--ink)}.lg div a:hover,.lg div a:focus-visible{background:color-mix(in srgb,var(--gold) 16%,transparent)}.lg div a[aria-current]{color:var(--gold)}
.lg summary:focus-visible,.sg a:focus-visible{outline:3px solid var(--gold);outline-offset:3px}
.sg{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.sg li{display:flex;order:3}
.sg a{flex:1;min-width:0;display:flex;flex-direction:column;padding:18px 20px;border-radius:20px;text-decoration:none;border:1px solid var(--line);background:linear-gradient(160deg,color-mix(in srgb,var(--c) 13%,var(--bg2)),var(--bg2) 58%);transition:transform .18s,border-color .18s,box-shadow .18s}
.sg img,.sg svg.i{width:58px;height:58px;border-radius:15px;margin-bottom:10px;flex:none}
.sg h2{color:var(--ink);font-size:20px;line-height:1.4;margin:0 0 2px}.sg p{margin:0 0 10px;color:var(--mut);font-size:15px;line-height:1.6}
.u{display:flex;align-items:center;gap:8px;justify-content:space-between;margin-top:auto;font-size:14px;font-weight:500;color:var(--ink)}
.u svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}[dir=ltr] .u svg{transform:scaleX(-1)}
.sg .m a{color:#f3ecdc;background:linear-gradient(135deg,#17304b,#0d1a2a);border-color:#c9a35a66}.sg .m h2,.sg .m .u{color:#e3bf78}.sg .m p{color:#f3ecdc}.sg .m img{border:1px solid #c9a35a55}
.sg a:hover{transform:translateY(-3px);border-color:var(--c);box-shadow:0 10px 26px #0000002e}
.sx{margin:16px 0 0;text-align:center}.sx h2{font-size:18px;margin-top:0}.sx .chips{justify-content:center}.sx .chips a{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;font-size:15px}
footer{margin-top:28px}
.jn{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:0 0 18px}.jn a,.ch a{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 18px;border:1px solid var(--line);border-radius:999px;background:var(--bg2);color:var(--ink);text-decoration:none;font-size:15px}.jn a:hover,.ch a:hover{border-color:var(--gold)}
.gs{margin-top:36px;scroll-margin-top:12px}.gs>h2,html:not([lang="ar"]) .gs>h2{text-align:center;font-size:clamp(23px,2.2vw,30px);line-height:1.5;margin:0 0 14px;color:var(--ink)}.gs h3{font-size:18px;line-height:1.5;margin:0 0 8px;color:var(--ink)}
.ag{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(4,1fr);gap:16px}.ag li{min-width:0;display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:14px;align-content:start;padding:18px;border:1px solid var(--line);border-radius:20px;background:var(--bg2)}
.ag li:first-child{grid-column:span 2;border-color:#c9a35a88}.ag img{width:60px;height:60px;border-radius:15px;grid-row:1/4}.ag h3{margin:0}.ag h3,.ag p{overflow-wrap:break-word}.ag p{margin:0 0 10px;color:var(--mut);font-size:15px;line-height:1.6}
.st_{display:flex;flex-wrap:wrap;gap:8px}.bt{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:4px 20px;border:0;border-radius:999px;background:#e3bf78;color:#14273f;font:inherit;font-size:15px;font-weight:600;text-decoration:none;cursor:pointer}.bt:hover{filter:brightness(1.06)}
.sn{display:inline-flex;align-items:center;min-height:32px;padding:0 14px;border-radius:999px;border:1px dashed var(--line);color:var(--mut);font-size:14px}
.pn{min-width:0;padding:20px;border:1px solid var(--line);border-radius:20px;background:var(--bg2)}.pn p{margin:0 0 10px;font-size:16px;line-height:1.7}.g3{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.one{max-width:900px;margin-inline:auto;text-align:center;padding:24px 20px}.one p{text-wrap:balance}.one q{quotes:none;font-weight:600}.one .say{font-size:19px}.one p:last-child{margin:0;color:var(--mut)}
.fd>summary{display:flex;align-items:center;justify-content:center;gap:14px;min-height:64px;padding:8px 20px;cursor:pointer;list-style:none;border:1px solid var(--line);border-radius:20px;background:var(--bg2)}.fd>summary::-webkit-details-marker{display:none}.fd>summary:hover{border-color:var(--gold)}
.fd>summary h2,html:not([lang="ar"]) .fd>summary h2{margin:0;font-size:clamp(21px,2vw,27px);line-height:1.5;color:var(--ink);min-width:0}.fd>summary:after{content:"";flex:none;width:9px;height:9px;border:solid currentColor;border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg)}.fd[open]>summary:after{transform:translateY(2px) rotate(225deg)}.fd[open]>summary{margin-bottom:16px}.fd+.fd{margin-top:14px}
.ur{margin-top:12px}.ur small{display:block;color:var(--mut);font-size:14px;line-height:1.6;margin-bottom:4px}.ur div{display:flex;align-items:center;gap:8px;padding-inline-start:14px;border:1px solid var(--line);border-radius:14px}.ur a{flex:1;min-width:0;display:block;line-height:44px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink);font-size:14px;text-decoration:none}.ur .bt{flex:none;border-radius:12px;padding:4px 14px}
.dv{margin-bottom:16px}.dv details{padding:0 20px}.dv summary{min-height:52px;display:flex;align-items:center;justify-content:space-between;cursor:pointer;font-weight:600;list-style:none}.dv summary::-webkit-details-marker{display:none}.dv summary:after{content:"";width:8px;height:8px;border:solid currentColor;border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg)}.dv [open] summary:after{transform:translateY(2px) rotate(225deg)}.dv p{font-size:15px;overflow-wrap:anywhere}.dv{align-items:start}
.cg{display:grid;grid-template-columns:1fr 1fr;gap:16px}.ch{display:flex;flex-wrap:wrap;gap:8px}.ch a{background:none;padding:0 14px}.ch svg{width:20px;height:20px;flex:none}
.jn a:focus-visible,.gs a:focus-visible,.gs button:focus-visible,.gs summary:focus-visible{outline:3px solid var(--gold);outline-offset:3px}
@media(max-width:1280px){.ag{grid-template-columns:1fr 1fr}}
@media(max-width:1080px){.g3,.cg{grid-template-columns:1fr}}
@media(max-width:620px){.ag{grid-template-columns:1fr;gap:12px}.ag li:first-child{grid-column:auto}.ag li,.pn{padding:16px}.dv details{padding:0 16px}.g3,.cg{gap:12px}.jn a{padding:0 14px}}
@media(min-width:621px){.sg .m,.sg .b{grid-column:span 2}.sg .m{order:1}.sg .b{order:2}
.sg .m a,.sg .b a{display:grid;grid-template-columns:auto 1fr;grid-template-rows:1fr auto auto 1fr;column-gap:20px;padding:20px 24px}.sg .m img,.sg .b svg.i{grid-row:1/5;align-self:center;width:104px;height:104px;border-radius:24px;margin:0}
.sg .m h2,.sg .b h2{grid-row:2;font-size:25px}.sg .m p,.sg .b p{grid-row:3;font-size:16px;margin:0}.sg .m .u,.sg .b .u{grid-row:4;align-self:end;margin-top:8px}}
@media(max-width:1080px){.sg{grid-template-columns:repeat(2,1fr)}}
@media(min-width:621px) and (max-width:1080px){.sg .m a,.sg .b a{padding:18px 20px}}
@media(max-width:620px){.sg{grid-template-columns:1fr;gap:12px}.sg a{display:grid;grid-template-columns:auto 1fr;column-gap:14px;padding:16px;align-content:start}.sg li{order:0}.sg img,.sg svg.i{width:56px;height:56px;margin:2px 0 0;grid-row:1/4}.sg p{margin-bottom:8px}.lg summary{padding:0 12px}header.top{position:relative}.hl{flex-wrap:wrap;justify-content:flex-end}.lg{position:static}.lg div{inset-inline:0;width:auto;max-width:none}}
@media(prefers-reduced-motion:reduce){.sg a{transition:none}.sg a:hover{transform:none}}
</style>"""
SITES_GO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>'
BOT_I = '<svg class="i" viewBox="0 0 64 64" aria-hidden="true"><path fill="#14273f" d="M0 0h64v64H0z"/><path fill="#fff" d="M50.500 15.500 11.800 30.400c-1.600.6-1.600 2.900.1 3.400l9.700 3 3.800 11.700c.5 1.500 2.300 1.900 3.400.8l5.500-5.200 9.800 7.200c1.200.9 2.900.2 3.200-1.200l6.400-32c.3-1.700-1.500-3.200-3.200-2.600z"/><path fill="#e6bf74" d="m21.600 36.800 23.900-15.300c.6-.4 1.200.4.7.9L27.300 40.100l-1.900 8.400z"/></svg>'


CHAN = {'BR': None}
def site_t(C, k):
    """نص معتمد من الموقع نفسه (i18n/src)، وما لم يُترجم عمدًا يؤخذ من الإنجليزية."""
    return {'chApps': 'التطبيقات', **J('i18n/src/_ar_reference.json')['t']}[k] if C.ar else C.L['t'].get(k) or LANGS['en']['t'][k]


def guide(C, T, A):
    """أقسام الدليل تحت المواقع (المالك 2026-12-30): التطبيقات، أليكسا، طرق الاستماع، القنوات. النصوص من الموقع نفسه، والروابط من i18n/apps.json وlinks.json، فما ينزل من التطبيقات يظهر زره بعد البناء."""
    t = lambda k: site_t(C, k)
    head = lambda k: re.sub(r'^\W*\w{1,2}[.．、]\s*', '', re.sub(r'<i\b.*?</i>|</?span>', '', t(k))).strip(' ،,、，፣')   # عنوان الطريقة بلا رقمها
    if CHAN['BR'] is None: CHAN['BR'] = json.loads(re.search(r'const BR = (\{.*?\});\n', open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read(), re.S)[1])
    N = {} if C.ar else app_names(C)
    X = ' target="_blank" rel="noopener"'
    def app(a):
        b = ''.join(f'<a class="bt {k}" href="{E(a[k])}"{X}>{n}</a>' for k, n in (('play', 'Google Play'), ('hw', 'Huawei AppGallery')) if a[k])
        nm = a['ar'] if C.ar else C.P['brand'] if a['id'] == 'trtel' else N.get(a['id']) or a['en']
        return f'<li><img src="/app/logos/{a["id"]}.png" width="60" height="60" loading="lazy" alt=""><h3>{E(nm)}</h3><p>{E(A[a["id"]])}</p><div class="st_">{b or "<span class=sn>" + E(T["soon"]) + "</span>"}</div></li>'
    url = lambda u, note='': f'<div class="ur">{"<small>" + E(note) + "</small>" if note else ""}<div><a dir="ltr" href="{E(u)}"{X}>{E(u.replace("https://", ""))}</a><button class="bt" type="button" data-c="{E(u)}">{E(t("copy"))}</button></div></div>'
    F = 'https://archive.org/download/trtel-alquran-feed/'
    ways = (f'<li class="pn"><h3>{E(head("liveH"))}</h3>{url("https://radio.trtel.vip/aac")}{url("https://radio.trtel.vip", t("altLiveH") + ": " + t("altLiveD"))}</li>'
            f'<li class="pn"><h3>{E(head("m3uH"))}</h3>{url(F + "radio.m3u", t("fAll"))}</li>'
            f'<li class="pn"><h3>{E(head("rssH"))}</h3>' + ''.join(url(F + u, t(k)) for k, u in (('fMus', 'podcast-mushaf.xml'), ('fTar', 'podcast-tarawih.xml'), ('fAll', 'podcast.xml'))) + '</li>')
    dev = ''.join(f'<details class="pn"><summary>{E(t(d))}</summary>' + ''.join(f'<p>{t(k)}</p>' for k in ks) + '</details>'
                  for d, ks in (('devPc', ('vlcPc', 'rssPc', 'rssMac')), ('devIos', ('vlcIos', 'rssAp', 'rssOv')), ('devAnd', ('vlcAnd', 'rssAnd', 'rssPcA'))))
    def ch(v):
        o = ''
        for x in J('links.json')['links']:
            if not x['url'] or bool(x.get('v')) != v or x['icon'] == 'alexa': continue
            d, c = CHAN['BR'][x['icon']]
            o += f'<a href="{E(x["url"])}"{X}><svg viewBox="0 0 24 24" aria-hidden="true" fill="{c or "currentColor"}"><path d="{d}"/></svg>{E(x["name"] if C.ar else x["en"])}</a>'
        return o
    ax = 'أليكسا' if C.ar else 'Alexa'
    nav = ''.join(f'<a href="#{i}">{E(n)}</a>' for i, n in (('websites', t('chSites')), ('apps', t('chApps')), ('alexa', ax), ('embed', head('embH')), ('listen', t('nvWays')), ('channels', t('linksH'))))
    return f'<nav class="jn">{nav}</nav>', (
        f'<section class="gs" id="apps"><h2>{E(A["title"])}</h2><ul class="ag">{"".join(app(a) for a in APPS_J["apps"])}</ul></section>'
        # أليكسا تفعّل المهارة وحدها عند أول «افتح…»، فلا خطوة تفعيل (المالك 2026-12-30)
        f'<section class="gs" id="alexa"><h2>{ax}</h2><div class="pn one"><p class="say">{t("alexaSay")}</p><p>{E(t("alexaMore"))}</p></div></section>'
        f'<section class="gs" id="embed"><h2>{E(head("embH"))}</h2><div class="pn one"><p>{E(t("embD"))}</p><a class="bt" href="/embed.html?lang={C.code}">{E(t("embB"))}</a></div></section>'
        f'<details class="gs fd" id="listen"><summary><h2>{E(t("nvWays"))}</h2></summary><div class="g3 dv">{dev}</div><ul class="g3">{ways}</ul></details>'
        f'<details class="gs fd" id="channels"><summary><h2>{E(t("linksH"))}</h2></summary><div class="cg"><div class="pn"><h3>{E(t("chAud"))}</h3><div class="ch">{ch(False)}</div></div><div class="pn"><h3>{E(t("chVid"))}</h3><div class="ch">{ch(True)}</div></div></div></details>'
        # نسخ الروابط، وإخفاء متجر هواوي داخل تطبيق أندرويد (قوقل تمنع روابط المتاجر الأخرى)
        '<script>(function(){function op(h){var d=h&&document.getElementById(h.slice(1));if(d&&d.tagName==="DETAILS")d.open=true}op(location.hash);document.querySelectorAll(".jn a").forEach(function(a){a.addEventListener("click",function(){op(a.hash)})});if(window.TrtelApp||window.TrtelNative)document.querySelectorAll(".hw").forEach(function(a){a.hidden=true;a.style.display="none"});'
        'document.querySelectorAll("[data-c]").forEach(function(b){var o=b.textContent,w;b.onclick=function(){var u=b.dataset.c,ok=function(){b.textContent="✓";b.setAttribute("aria-label",' + json.dumps(t('copied'), ensure_ascii=False) + ');clearTimeout(w);w=setTimeout(function(){b.textContent=o;b.removeAttribute("aria-label")},1800)},'
        'old=function(){var i=document.createElement("textarea");i.value=u;document.body.appendChild(i);i.select();try{if(document.execCommand("copy"))ok()}catch(e){}i.remove()};'
        'navigator.clipboard?navigator.clipboard.writeText(u).then(ok,old):old()}})})()</script>')


def build_sites(C):
    T, A = SITES_T[C.code], APPS_J['t'][C.code]
    jl = lambda k: J(f'{k}/i18n/{C.code}.json')['t']['tagline']
    B_ = J('i18n/bot_page.json')[C.code]
    D = {**{k: A[k] for k in ('kids', 'maani', 'salah', 'basir')}, 'stations': STN_T[C.code]['tag'], 'makan': MAKAN_T[C.code]['tag'], 'khatma': jl('khatma'), 'hifz': jl('hifz'), 'clips': CLIPS_T[C.code]['tag'], **{k: NEW3[k][C.code]['tag'] for k in NEW3}, 'bot': B_['lead']}
    S_ = J('links.json')['sites']
    N = {**({x['id']: x['name'] for x in S_} if C.ar else app_names(C)), 'bot': B_['title']}
    ids = sorted([x['id'] for x in S_] + ['bot'], key=list(SITES_C).index)
    dot = lambda s: s if s[-1] in '.。।۔።' or C.code == 'th' else s + ('。' if C.code in ('zh', 'ja') else '।' if C.code == 'hi' or C.code == 'bn' else '۔' if C.code == 'ur' else '።' if C.code == 'am' else '.')
    addr = lambda p: f'<span class="u"><bdi dir="ltr">trtel.vip{p}</bdi>{SITES_GO}</span>'
    main = (f'<li class="m"><a style="--c:#c9a35a" href="../"><img src="/app/logos/trtel.png" width="104" height="104" alt=""><h2>{E(C.P["brand"])}</h2><p>{E(dot(A["trtel"]))}</p>{addr("")}</a></li>')
    cards = ''.join(f'<li{" class=b" if k == "bot" else ""}><a style="--c:{SITES_C[k]}" href="/{k}/?lang={C.code}">' + (BOT_I if k == 'bot' else f'<img src="/app/logos/{k}.png" width="62" height="62" alt="">')
                    + f'<h2>{E(N[k])}</h2><p>{E(dot(D[k]))}</p>{addr("/" + k)}</a></li>' for k in ids)
    chips = [('mushaf.html', C.P['navMus']), ('reciters.html', C.P['navRec']), ('surahs.html', C.P['navSur'])]
    if C.code in PR_LANGS: chips.append(('prayer-times.html', ad_ui(C, 'pr_h', 'أوقات الصلاة')))
    chips.append((ad_home(C, '../', '../' if C.ar else '../../')[3:], ad_ui(C, 'adT', 'الأدعية والأذكار')))
    if C.code in AYLANGS: chips.append(('ayat.html', ay_t(C, 'nav')))
    more = ''.join(f'<a href="../{h}">{E(t)}</a>' for h, t in chips) + learn_links(C, '../')
    ld = [{'@type': 'ItemList', 'name': T['title'], 'itemListElement': [{'@type': 'ListItem', 'position': i, 'name': n, 'url': u} for i, (n, u) in enumerate(
        [(C.P['brand'], SITE + C.pre)] + [(N[k], f'{SITE}{"" if C.ar or k == "bot" else C.pre}{k}/') for k in ids], 1)]}]
    # ?lang= من مجلد «المواقع»: يفتح لغة الموقع الذي جاء منه الزائر، ولو كانت عربية
    pre = ("(function(){var l=(/[?&]lang=([a-z]+)/.exec(location.search)||[])[1];if(l==='ar')window.TRL=1;else if(l&&" + json.dumps(list(LANGS), separators=(',', ':')) + ".indexOf(l)>=0){window.TRL=1;location.replace('../'+l+'/sites/');}})();") if C.ar else ''
    jn, more_ = guide(C, T, A)
    return [page(C, 'sites/index.html', f'{T["title"]} | {C.P["brand"]}' if C.P['brand'] not in T['title'] else T['title'], T['lead'] + ('' if C.code in ('zh', 'ja') else ' ') + ' · '.join(N[k] for k in ids),
                 T['title'], [(T['title'], 'sites/')], SITES_CSS + f'{jn}<ul class="sg" id="websites">{main}{cards}</ul>{more_}<section class="gs sx"><h2>{E(T["more"])}</h2><div class="chips">{more}</div></section><script>(function(){{var L=document.querySelector(".lg");addEventListener("click",function(e){{if(!L.contains(e.target))L.open=false}});addEventListener("keydown",function(e){{if(e.key==="Escape"&&L.open){{L.open=false;L.querySelector("summary").focus()}}}})}})()</script>', E(T['lead']), extra_ld=ld, img='img/sites-og.png', pre=pre, toplg=True, waqf=T['waqf'])]


def build_learn(C):
    """درسا الوضوء والصلاة صفحتين ثابتتين بكل لغة: نص «أول خطوة» كما هو. معاني الأذكار لا تُعرض إلا حيث لها نص معتمد في التطبيق."""
    S, out = salah_c(C), []
    U = S['ui']
    hp = os.path.join(ROOT, f'salah/content/hadith/{C.code}.json'); H = json.load(open(hp, encoding='utf-8')) if os.path.exists(hp) else {}
    bp = os.path.join(ROOT, f'salah/content/book/{C.code}.json'); B = json.load(open(bp if os.path.exists(bp) else os.path.join(ROOT, 'salah/content/book/ar.json'), encoding='utf-8'))
    def say(k):
        a, t = SALAH_DH[k], S['dhikr'].get(k) or {}
        if a.get('quran'):      # آيات: النص وحده مع رابط السورة ومعناها في صفحتها
            n = int(a['quran'].split(':')[0])
            txt = ' '.join(([a['basmala']] if a.get('basmala') else []) + [f'{v} ({i})' for i, v in enumerate(a['ar'], 1)])
            return f'<p class="z" lang="ar" dir="rtl">{E(txt)}</p><p><a href="surah/{n}.html">{E(C.surah(n))}</a></p>'
        src = ' · '.join(f'{U["b_" + x[0]]} {x[1]}' for x in a.get('src', []))
        return (f'<p class="z" lang="ar" dir="rtl">{E(a["ar"])}</p>' + (f'<p class="t" lang="ar-Latn" dir="ltr">{E(t["tr"])}</p>' if t.get('tr') and not C.ar else '')
                + (f'<p>{E(t["m"])}</p>' if t.get('m') and not C.ar else '') + (f'<small>{E(src)}</small>' if src else ''))
    book = E(B['title']) if C.ar or os.path.exists(bp) else f'<bdi lang="ar">{E(B["title"])}</bdi>'
    for k, path in LEARN.items():
        o = 'salah' if k == 'wudu' else 'wudu'
        steps = ''.join(f'<li>' + (f'<img src="/img/learn/{x["img"]}.svg" width="92" height="92" loading="lazy" alt="{E(x["t"])}">' if x.get('img') else '') + f'<div><h2>{i}. {E(x["t"])}</h2><p>{E(x["d"])}</p>'
                        + ''.join(say(d) for d in x.get('say', [])) + '</div></li>' for i, x in enumerate(S[k], 1))
        body = APP_CSS + f'<ol class="st">{steps}</ol>'
        h = H.get('3313') if k == 'wudu' else None
        if h: body += f'<h2>{E(U["from_hadith"])}</h2><p>{E(h["t"])}</p><p class="src">{E(h["a"])} · {E(h["g"])} · {E(U["hadith_src"])}</p>'
        if k == 'salah':
            body += f'<h2>{E(U["rakat"])}</h2><ul>' + ''.join(f'<li>{E(U[r["k"]])}: {r["n"]}<br><small>{E(r["time"])}</small></li>' for r in S['rakat']) + '</ul>'
        body += (f'<p class="src">{E(U["from_book"])}: «{book}» · {E(U["book_by"])}</p>'
                 f'<div class="ap"><img src="/app/logos/salah.png" width="64" height="64" alt=""><a href="{SITE}salah/{"" if C.ar else "?lang=" + C.code}">{E(U["app"])}</a></div>'
                 f'<div class="chips"><a href="{LEARN[o]}">{E(U[o + "_sub"])}</a><a href="prayer-times.html">{E(ad_ui(C, "pr_h", "أوقات الصلاة"))}</a></div>')
        desc = f'{U[k + "_sub"]}: ' + ('، ' if C.dir == 'rtl' and C.code != 'he' else ', ').join(x['t'] for x in S[k])
        out.append(page(C, path, f'{U[k]}: {U[k + "_sub"]} | {C.P["brand"]}', desc[:300], U[k + '_sub'], [(U[k], path)], body, E(U['tagline'])))
    return out


# ---------- نسخة الموقع والمصحف لكل لغة (من index.html و mushaf.html في الجذر) ----------
LOCAL_PAGES = {'mushaf.html', 'surahs.html', 'reciters.html', 'ramadan.html', 'index.html', './', 'sites/'}


def set_block(s, name, content, anchor):
    """يكتب محتوى بين <!--name--> و<!--/name--> (ويضيفهما بعد anchor أول مرة)."""
    a, b = f'<!--{name}-->', f'<!--/{name}-->'
    if a in s: return s[:s.index(a) + len(a)] + content + s[s.index(b):]
    i = s.index(anchor) + len(anchor)
    return s[:i] + '\n' + a + content + b + s[i:]


# ---------- كتلة نصية وروابط ثابتة في أسفل الصفحة الرئيسية (2026-12-10) ----------
# الصفحة الرئيسية تُبنى بالجافاسكربت، فمن يقرؤها بلا تشغيل (Bing وغيره) يجد 138 كلمة و4 روابط داخلية فقط.
# هنا وصف قصير بنصوص اللغة المعتمدة، وروابط لأشهر السور، وروابط كل اللغات (بروابط كاملة لتصلح من أي مجلد لغة).
TOP_SURAHS = [18, 36, 67, 55, 56, 2, 1, 112, 19, 12, 32, 76]
SEO_CSS = ('<style>.seol{max-width:760px;margin:14px auto 0;font-size:13px;line-height:1.9;color:var(--mut)}.seol p{margin:6px 0}.seol h3{font-size:14px;margin:12px 0 2px;color:var(--ink)}'
           '.seol a{color:inherit}.seol .k{font-weight:600}'
           '.seol>summary{cursor:pointer;text-align:center;list-style:none;opacity:.85}.seol>summary::-webkit-details-marker{display:none}'
           '.seol>summary:after{content:" ▾"}.seol[open]>summary:after{content:" ▴"}</style>')


def seo_block(C, home_desc):
    P = C.P
    pre = SITE + C.pre
    intro = ' '.join(x for x in (home_desc, P['sursLead'], P['recsLead']) if x)
    sur = ' · '.join(f'<a href="{pre}surah/{n}.html">{E(C.surah(n))}</a>' for n in TOP_SURAHS)
    langs = [['ar', 'العربية']] + [[x[0], x[1]] for x in LANG_LIST if len(x) <= 3]
    lg = ' · '.join(f'<a href="{SITE}{"" if c == "ar" else c + "/"}" hreflang="{c}" lang="{c}">{E(n)}</a>' for c, n in langs)
    about = ''.join(f'<h3>{E(P[f"ab{i}h"])}</h3><p>{E(P[f"ab{i}"])}</p>' for i in range(1, 8) if P.get(f'ab{i}'))   # 2026-12-14
    if about: about += f'<p>{E(P["waqf"])}</p>'
    more = ''
    if C.code in ADLANGS:   # 2026-12-22: روابط الأذكار والمواقيت والآيات المشهورة
        more = f'<p><a href="{ad_home(C, pre, SITE)}">{E(ad_ui(C, "adT", "الأدعية والأذكار"))}</a>'
        if C.code in PR_LANGS: more += f' · <a href="{pre}prayer-times.html">{E(ad_ui(C, "pr_h", "أوقات الصلاة"))}</a>'
        if C.code in RAM_LANGS: more += f'<span data-ram hidden> · <a href="{pre}ramadan.html">{E(ad_ui(C, "nvRam", "رمضان"))}</a></span>'   # يظهر في موسمه (index.html)
        if C.code in AYLANGS: more += f' · <a href="{pre}ayat.html">{E(ay_t(C, "nav"))}</a>'
        more += '</p>'
    # تطبيقات ترتيل ومواقعها (2026-12-24): من i18n/apps.json، الاسم العربي للعربية والإنجليزي لغيرها
    AP = json.load(open(os.path.join(ROOT, 'i18n', 'apps.json'), encoding='utf-8'))
    more += (f'<p><span class="k"><a href="{SITE}apps.html">{E(AP["t"].get(C.code, AP["t"]["en"])["title"])}</a>:</span> '
             + ' · '.join(f'<a href="{E(a["site"] if C.ar else pre + a["id"] + "/")}">{E(a["ar" if C.ar else "en"])}</a>' for a in AP['apps'] if a['site'] and a['id'] != 'trtel')
             + f' · <a href="{pre}sites/">{E(SITES_T[C.code]["title"])}</a> · <a href="{SITE if C.ar else pre}stations/">{E((STN_T.get(C.code) or STN_T["en"])["title"])}</a> · <a href="{SITE if C.ar else pre}makan/">{E(MAKAN_T[C.code]["title"])}</a> · <a href="{SITE if C.ar else pre}khatma/">{E(J(f"khatma/i18n/{C.code}.json")["t"]["app"])}</a> · <a href="{SITE if C.ar else pre}hifz/">{E(J(f"hifz/i18n/{C.code}.json")["t"]["app"])}</a> · <a href="{SITE if C.ar else pre}clips/">{E(CLIPS_T[C.code]["title"])}</a>' + ''.join(f' · <a href="{SITE if C.ar else pre}{k}/">{E(v[C.code]["app"])}</a>' for k, v in NEW3.items()) + '</p><p>' + learn_links(C, pre).replace('</a><a', '</a> · <a') + '</p>')
    # مطوية بالضغط (2026-12-12): الروابط تبقى داخل الصفحة نفسها فيقرؤها قوقل كاملة
    return (SEO_CSS + f'<details class="seol"><summary>{E(P["navSur"])} · {E(P["langs"])}</summary><p>{E(intro)}</p>{about}{more}<p><span class="k">{E(P["navSur"])}:</span> {sur} · <a href="{pre}surahs.html">{E(P["sursH1"])}</a></p>'
            f'<p><span class="k">{E(P["langs"])}:</span> {lg}</p></details>')


def update_root(fname, path, anchor):
    """يحدّث قائمة اللغات وروابط hreflang في صفحة الجذر العربية."""
    p = os.path.join(ROOT, fname); s = open(p, encoding='utf-8').read()
    s = re.sub(r'/\*LANGS\*/.*?/\*/LANGS\*/', lambda m: '/*LANGS*/' + json.dumps(LANG_LIST, ensure_ascii=False, separators=(',', ':')) + '/*/LANGS*/', s, count=1, flags=re.S)
    s = set_block(s, 'HREFLANG', alternates(path), anchor)
    s = re.sub(r'offline\.js\?v=\w+', 'offline.js?v=' + OFFV, s)
    open(p, 'w', encoding='utf-8').write(s)
    return s


def bake(s, D):
    """يضع النص المترجم داخل العناصر الثابتة (ليقرأه قوقل دون تشغيل الجافاسكربت)."""
    def txt(m):
        k = m.group(2)
        return m.group(1) + E(D[k]) + m.group(4) if k in D and '<' not in D[k] else m.group(0)
    s = re.sub(r'(<[a-z0-9]+\b[^>]*\bdata-i18n="([\w]+)"[^>]*>)([^<]*)(<)', txt, s)
    s = re.sub(r'(<[a-z0-9]+\b[^>]*\bdata-i="([\w]+)"[^>]*>)([^<]*)(<)', txt, s)
    def aria(m):
        k = re.search(r'data-i(?:18n)?-aria="(\w+)"', m.group(0)).group(1)
        return re.sub(r'\b(aria-label|title)="[^"]*"', lambda x: f'{x.group(1)}="{E(D[k])}"', m.group(0)) if k in D else m.group(0)
    s = re.sub(r'<[a-z0-9]+\b[^>]*\bdata-i(?:18n)?-aria="\w+"[^>]*>', aria, s)
    # ما كان يبقى عربيًا حتى يعمل الجافاسكربت (2026-12-27): العناصر ذات الوسوم الداخلية (data-i18n-html)، ونصوص شاشة الترحيب (data-x)، وتسميات أزرارها
    def inner(m):
        k = m.group(3)
        return m.group(1) + D[k] + m.group(5) if k in D else m.group(0)
    s = re.sub(r'(<([a-z0-9]+)\b[^>]*\bdata-i18n-html="(\w+)"[^>]*>)(.*?)(</\2>)', inner, s, flags=re.S)
    def xa(m):
        k = re.search(r'data-x(?:-aria)?="(\w+)"', m.group(0)).group(1)
        if k not in D: return m.group(0)
        t = m.group(0)
        if 'aria-label="' in t: return re.sub(r'aria-label="[^"]*"', lambda _: f'aria-label="{E(D[k])}"', t)
        return t[:-1] + f' aria-label="{E(D[k])}">' if 'data-x-aria=' in t else t
    s = re.sub(r'<[a-z0-9]+\b[^>]*\bdata-x(?:-aria)?="\w+"[^>]*>', xa, s)
    s = re.sub(r'(<[a-z0-9]+\b(?![^>]*\baria-label=)[^>]*\bdata-x="([\w]+)"[^>]*>)([^<]*)(<)', txt, s)
    return s


def localize(s, C, fname, title, desc, og_title=None, og_desc=None, keywords=None):
    L, code = C.L, C.code
    path = '' if fname == 'index.html' else fname
    url = SITE + code + '/' + path
    ver = hashlib.md5(open(os.path.join(ROOT, 'i18n', code + '.js'), 'rb').read()).hexdigest()[:8]
    s = re.sub(r'<html lang="ar" dir="rtl"', f'<html lang="{code}" dir="{L["dir"]}"', s, count=1)
    s = re.sub(r'<title>.*?</title>', lambda m: f'<title>{E(title)}</title>', s, count=1, flags=re.S)
    s = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m.group(1) + E(desc), s, count=1)
    s = re.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m.group(1) + E(og_title or title), s, count=1)
    s = re.sub(r'(<meta property="og:description" content=")[^"]*', lambda m: m.group(1) + E(og_desc or desc), s, count=1)
    s = re.sub(r'(<meta property="og:url" content=")[^"]*', lambda m: m.group(1) + url, s, count=1)
    s = re.sub(r'(<link rel="canonical" href=")[^"]*', lambda m: m.group(1) + url, s, count=1)
    s = re.sub(r'(<meta property="og:locale" content=")[^"]*', lambda m: m.group(1) + L['loc'].replace('-', '_'), s, count=1)
    s = re.sub(r'(<meta name="apple-mobile-web-app-title" content=")[^"]*', lambda m: m.group(1) + E(L['p']['brand']), s, count=1)
    s = re.sub(r'(<meta property="og:site_name" content=")[^"]*', lambda m: m.group(1) + E(L['p']['brand']), s, count=1)
    if keywords: s = re.sub(r'(<meta name="keywords" content=")[^"]*', lambda m: m.group(1) + E(keywords), s, count=1)
    s = re.sub(r'<meta name="google-site-verification"[^>]*>\n?', '', s)
    # الملفات المشتركة من الجذر، وصفحات اللغة تبقى داخل مجلدها
    def fix(m):
        v = m.group(2)
        if re.match(r'(?:[a-z]+:|//|/|#|\.\./|\{|\$)', v) or v.split('?')[0].split('#')[0] in LOCAL_PAGES: return m.group(0)
        return f'{m.group(1)}="../{v}"'
    s = re.sub(r'\b(href|src)="([^"]+)"', fix, s)
    s = s.replace('url(mushaf/', 'url(../mushaf/')
    # نصوص اللغة قبل أي سكربت
    s = s.replace('<script>', f'<script src="../i18n/{code}.js?v={ver}"></script>\n<script>', 1)
    s = bake(s, L['t'] if fname == 'index.html' else L['m'])
    s = s.replace(' alt="ترتيل"', f' alt="{E(L["p"]["brand"])}"')
    s = s.replace('<span>مواقع ترتيل</span>', f'<span>{E(SITES_T[code]["title"])}</span>')   # 2026-12-30
    if fname == 'mushaf.html': s = re.sub(r'(<h1 id="seoH"[^>]*>)[^<]*', lambda m: m.group(1) + E(title.split(' | ')[0]), s, count=1)   # 2026-12-28
    if fname == 'index.html':                    # JSON-LD مترجم
        P = L['p']
        def ld(m):
            g = json.loads(m.group(1))
            for o in g['@graph']:
                if o['@type'] == 'WebSite': o.update({'name': P['siteName'], 'url': url, 'inLanguage': code}); o['alternateName'] = ['Trtel', 'Tartil', 'Tilawat min al-Quran al-Karim', 'ترتيل', 'تلاوات من القرآن الكريم']
                if o['@type'] == 'RadioStation': o.update({'name': title, 'url': url, 'description': desc, 'inLanguage': code})
            return '<script type="application/ld+json">\n' + json.dumps(g, ensure_ascii=False) + '\n</script>'
        s = re.sub(r'<script type="application/ld\+json">\s*(.*?)\s*</script>', ld, s, count=1, flags=re.S)
    return s


def app_names(C):
    """أسماء المواقع بلغة الصفحة من نصوصها نفسها (مجلد «المواقع» في القنوات)."""
    return {'kids': J(f'kids/i18n/{C.code}.json')['app'], 'maani': J(f'maani/i18n/{C.code}.json')['s']['app_name'], 'salah': salah_c(C)['ui']['app'],
            'basir': next(a['en'] for a in APPS_J['apps'] if a['id'] == 'basir'), 'stations': (STN_T.get(C.code) or STN_T['en']).get('title', STN_T['en']['title']), 'makan': MAKAN_T[C.code]['title'], 'khatma': J(f'khatma/i18n/{C.code}.json')['t']['app'], 'hifz': J(f'hifz/i18n/{C.code}.json')['t']['app'], 'clips': CLIPS_T[C.code]['title'], **{k: v[C.code]['app'] for k, v in NEW3.items()}, 'sites': SITES_T[C.code]['title']}
STN_T = J('stations/strings.json')
MAKAN_T = J('makan/strings.json')
CLIPS_T = J('i18n/clips.json')
NEW3 = {k: J(f'i18n/{f}.json') for k, f in (('cards', 'cards'), ('qiyam', 'tarawih'), ('kalimat', 'kalimat'))}   # بطاقات ترتيل وليالي القيام (نصوصها وملفاتها في tarawih) وكلمات القرآن (2027-01-02)
TARAWIH_Y = [x['y'] for x in J('tarawih/data.json')['y'] if x['m'] == 'nabawi']
CLIPS = J('clips/list.json')
CLIP_SURAHS = sorted({x['s'] for x in CLIPS})
CLIPS_S = J('i18n/surah_clips.json')
DATES = J('i18n/dates.json')   # أسماء الأيام والأشهر وقوالب التاريخين (لا تُؤخذ من المتصفح)
def write_lang_js(C):
    L = C.L
    obj = {'code': C.code, 'dir': L['dir'], 'loc': L['loc'], 'name': L['name'], 'brand': L['p']['brand'], 'qe': L.get('qe', 'en'), 'tr': L.get('tr'), 'tf': L.get('tf'),
           't': L['t'], 'm': L['m'], 'x': L['x'], 's': L['s'], 'rec': L['rec'], 'o': L.get('o', {}), 'dt': DATES[C.code], 'apps': app_names(C), 'kl': [NEW3['kalimat'][C.code][k] for k in ('left', 'rev', 'tag')]}
    os.makedirs(os.path.join(ROOT, 'i18n'), exist_ok=True)
    open(os.path.join(ROOT, 'i18n', C.code + '.js'), 'w', encoding='utf-8').write(
        '/* يولّده build_seo_pages.py من i18n/src/' + C.code + '.json — لا تعدّله يدويًا */\nwindow.TRL=' + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + ';\n')
    # نصوص «بدون إنترنت» وحدها لصفحات القرّاء والسور و«تحميلاتي» (offline.js)
    os.makedirs(os.path.join(ROOT, 'i18n', 'o'), exist_ok=True)
    open(os.path.join(ROOT, 'i18n', 'o', C.code + '.js'), 'w', encoding='utf-8').write(
        '/* يولّده build_seo_pages.py من i18n/src/' + C.code + '.json → o */\nwindow.TRO=' + json.dumps(L.get('o', {}), ensure_ascii=False, separators=(',', ':')) + ';\n')


# ---------- التنفيذ ----------
os.makedirs(os.path.join(ROOT, 'mushaf', 'q'), exist_ok=True)
for _n, _q in enumerate(QTEXT, 1):
    json.dump(_q, open(os.path.join(ROOT, 'mushaf', 'q', f'{_n}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
SHARED = shared_files()
OFFV = hashlib.md5(open(os.path.join(ROOT, 'offline.js'), 'rb').read()).hexdigest()[:8]   # بصمة offline.js في روابطه
ROOT_INDEX = update_root('index.html', '', '<link rel="canonical" href="https://trtel.vip/">')
_ar = Ctx('ar'); _d = re.search(r'<meta name="description" content="([^"]*)"', ROOT_INDEX).group(1)
ROOT_INDEX = set_block(ROOT_INDEX, 'SEOLINKS', seo_block(_ar, html.unescape(_d)), '<p class="idx">')
open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8').write(ROOT_INDEX)
ROOT_MUSHAF = update_root('mushaf.html', 'mushaf.html', '<link rel="canonical" href="https://trtel.vip/mushaf.html">')
REDIR = lang_redirect_js() if LANGS else ''
FIXED = [('', '1.0', 'weekly'), ('mushaf.html', '0.8', 'monthly'), ('reciters.html', '0.9', 'weekly'), ('surahs.html', '0.9', 'weekly')]
# lastmod الحقيقي: لا يتغير تاريخ الصفحة في خريطة الموقع إلا إذا تغيّر محتواها فعلًا
# (قوقل يتجاهل lastmod إذا كان يتغير كل بناء بلا تغيير حقيقي)
LM_FILE = os.path.join(ROOT, 'sitemap-lastmod.json')
try: LASTMOD = json.load(open(LM_FILE, encoding='utf-8'))
except Exception: LASTMOD = {}
LM_NEW = {}
def lastmod(path):
    fp = os.path.join(ROOT, path or 'index.html')
    try: h = hashlib.md5(open(fp, 'rb').read()).hexdigest()[:12]
    except OSError: h = ''
    old = LASTMOD.get(path)
    # KEEP_LASTMOD=1: عند تغيير الهيكل وحده بلا تغيير في المحتوى تبقى التواريخ، فلا يُبلَّغ IndexNow بآلاف الصفحات
    d = old[1] if old and (old[0] == h or os.environ.get('KEEP_LASTMOD')) else TODAY
    LM_NEW[path] = [h, d]
    return d
maps, total = [], 0
for code in ALL:
    C = Ctx(code)
    written = build_pages(C)
    fixed = list(FIXED)
    if C.ar: fixed += [('privacy.html', '0.2', 'yearly'), ('terms.html', '0.2', 'yearly'), ('trust.html', '0.3', 'monthly'), ('embed.html', '0.5', 'monthly'), ('developers.html', '0.5', 'monthly')]
    # مواقع التطبيقات وصفحتها (2026-12-24): صفحة واحدة لكل اللغات، فتُذكر في خريطة العربية وحدها
    if C.ar: fixed += [('apps.html', '0.6', 'monthly')] + [(a + '/', '0.7', 'monthly') for a in APP_SITES]
    else:
        write_lang_js(C); P = dict(C.L['p'])
        if code in ADLANGS: P['homeDesc'] = P['homeDesc'].rstrip() + ' ' + ADI[code]['homeX']   # 2026-12-22
        for fname, src, a in (('index.html', ROOT_INDEX, (P['homeTitle'], P['homeDesc'], P['homeOgTitle'], P['homeOgDesc'], P['homeKeywords'])),
                              ('mushaf.html', ROOT_MUSHAF, (P['musTitle'], P['musDesc']))):
            out = localize(src, C, fname, *a)
            if fname == 'index.html':
                out = set_block(out, 'SEOLINKS', seo_block(C, P['homeDesc']), '<p class="idx">')
                out = out.replace('<h2 class="big" id="big">تلاوات من القرآن الكريم</h2>', f'<h2 class="big" id="big">{E(P["siteName"])}</h2>', 1)   # يطابق كلمات عنوان الصفحة
                out = out.replace('<h1 id="vt">ترتيل</h1>', f'<h1 id="vt">{E(P["brand"])}</h1>', 1)   # 2026-12-14: العنوان الرئيسي الثابت باسم ترتيل بلغة الصفحة
            open(os.path.join(ROOT, code, fname), 'w', encoding='utf-8').write(out)
    urls = fixed + [(w, '0.7', 'monthly') for w in written if w not in ('reciters.html', 'surahs.html')]
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"' + (' xmlns:xhtml="http://www.w3.org/1999/xhtml">' if C.ar else '>')]
    lms = []
    for u, pr, cf in urls:
        lm = lastmod(C.pre + u); lms.append(lm)
        app = u.split('/')[0] if u.split('/')[0] in APP_SITES and '/' in u else ''
        # المقابل العربي للصفحات التعريفية هو الموقع نفسه، فروابط لغاته تُعلن هنا بدل تعديل ملفات التطبيق
        alt = ''.join(f'<xhtml:link rel="alternate" hreflang="{h}" href="{SITE}{p}{app}/"/>' for h, p in [('ar', ''), ('x-default', '')] + [(l, l + '/') for l in LANGS]) if app and C.ar else ''
        if app: u = app + '/'
        sm.append(f'  <url><loc>{SITE}{C.pre}{u}</loc>{alt}<lastmod>{lm}</lastmod><changefreq>{cf}</changefreq><priority>{pr}</priority></url>')
    sm.append('</urlset>')
    name = f'sitemap-{code}.xml'
    open(os.path.join(ROOT, name), 'w', encoding='utf-8').write('\n'.join(sm) + '\n')
    maps.append((name, max(lms))); total += len(urls)
idx = ['<?xml version="1.0" encoding="UTF-8"?>', '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
idx += [f'  <sitemap><loc>{SITE}{m}</loc><lastmod>{d}</lastmod></sitemap>' for m, d in maps]
idx.append('</sitemapindex>')
open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8').write('\n'.join(idx) + '\n')
json.dump(LM_NEW, open(LM_FILE, 'w', encoding='utf-8'), separators=(',', ':'), sort_keys=True)
# حد Cloudflare المجاني 20,000 ملف لكل جزء (2026-12-22): الموقع مقسوم على ثلاثة Workers (worker/langs.mjs):
# العربية والمشترك (وهو أيضًا نسخة Pages البديلة)، وجزءا اللغات b وc. نتوقف قبل تجاوز أي جزء حده حتى لا يفشل النشر.
_parts = {k: re.findall(r"'([a-z]+)'", v) for k, v in re.findall(r"^\s*([bc]): \[(.*?)\]", open(os.path.join(ROOT, 'worker', 'langs.mjs'), encoding='utf-8').read(), re.M)}
_miss = [c for c in LANGS if not any(c in v for v in _parts.values())]
if _miss: sys.exit('ERROR: languages missing from worker/langs.mjs: ' + ' '.join(_miss))
_cnt = {'a': 0, 'b': 0, 'c': 0}; _size = 0
for _d, _ds, _fs in os.walk(ROOT):
    _ds[:] = [x for x in _ds if x not in ('.git', '__pycache__', 'node_modules', '.wrangler')]
    _top = os.path.relpath(_d, ROOT).split(os.sep)[0]
    _cnt[next((k for k, v in _parts.items() if _top in v), 'a')] += len(_fs)
    _size += sum(os.path.getsize(os.path.join(_d, f)) for f in _fs)
# حد GitHub Pages (النسخة الاحتياطية) 1 جيجا للموقع المنشور: نتوقف عند 950 ميجا ليُختصر المكرر (قائمة اللغات في كل صفحة) قبل بلوغه
print('site size: %d MB (GitHub Pages limit 1024)' % (_size >> 20))
if _size > 950 << 20: sys.exit('ERROR: site size is near the 1 GB GitHub Pages limit; trim repeated markup before merging')
print('site files per part:', _cnt, '(limit 20000 each)')
if max(_cnt.values()) > 19900: sys.exit('ERROR: a site part is at the 20,000-file Cloudflare limit; move languages to a new part in worker/langs.mjs before merging')
print(len(ALL), 'languages;', total, 'urls in', len(maps), 'sitemaps;', sum(len(v) for v in by_surah.values()), 'surah entries')
