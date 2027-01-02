# -*- coding: utf-8 -*-
"""الترجمة التلقائية لنصوص ترتيل الجديدة (2026-12-11).

يبحث عن كل نص موجود في الأصل (العربية والإنجليزية) وناقص في لغة من اللغات، فيترجمه بالمعنى من العربية
(والإنجليزية مرجع)، ثم يراجعه مراجع ثانٍ مستقل، ثم يُفحص بقاء المتغيرات ووسوم HTML قبل الكتابة.
قبل أي طلب مدفوع يُؤخذ النص من ترجمة معتمدة لنفس النص (العربي والإنجليزي حرفيًا) في أي صفحة، أو من الذاكرة المشتركة
بين الفروع (ai_store.py)، فلا يُدفع ثمن النص نفسه مرتين. وما تركه المراجع لا يُعاد إلا بـ--retry-held.
لا يغيّر نصًا موجودًا، ولا يترجم آية أو حديثًا أو ذكرًا (يُترك ويُذكر في التقرير).

المصادر حسب المستودع (يكتشفها وحده):
  الموقع:  i18n/src/<code>.json (الأساس en.json والعربية _ar_reference.json)، وملفات الخرائط اللغوية في LANGMAPS.
  التطبيق: */src/main/res/values/strings.xml (الأساس) وvalues-ar والبقية values-<code>.

التشغيل:  python .github/ai/translate.py [--check | --fill] [--report report.md]
  --check  يعرض الناقص فقط بلا استدعاء نموذج (وهو الوضع التلقائي إن لم يوجد ANTHROPIC_API_KEY).
  --fill   يملأ ما يوجد في الذاكرة فقط، بلا مفتاح ولا صرف.
يخرج 0 دائمًا إلا إن بقي ناقص في وضع --strict.
"""
import argparse, collections, glob, html, json, os, re, sys, threading, time
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import trtel_ai as ai

ROOT = os.getcwd()

# خرائط لغوية في الموقع: {code: {key: text}}. أي ملف جديد من هذا النوع يُضاف هنا.
LANGMAPS = ['prayer/i18n_set.json', 'prayer/i18n_night.json', 'prayer/i18n_notif.json', 'prayer/i18n_rem.json',
            'prayer/i18n_dk.json', 'adhkar/i18n_sm.json',
            'prayer/i18n_ramadan.json',  # صفحة رمضان (2026-12-28)
            'i18n/clip_meta.json',  # قوالب أوصاف نشر المقاطع (clip_meta.py على جهاز النشر)
            'i18n/trust.json',  # صفحة الثقة والمشغّل المضمَّن (build_trust.py)
            'i18n/bot_page.json',  # صفحة شرح البوت (bot/build.py)، 2026-12-29
            'i18n/bot.json',  # نصوص بوت تليجرام (worker/bot)، 2026-12-28
            'i18n/hifz.json',  # حفظ ومراجعة (hifz/build.py، 2026-12-28)
            'stations/strings.json',  # محطات ترتيل (stations/build.py، 2026-12-28)
            'i18n/clips.json',  # مكتبة المقاطع (clips/build_i18n.py، 2026-12-31)
            'i18n/cards.json', 'i18n/tarawih.json', 'i18n/kalimat.json',  # المواقع الثلاثة (<الموقع>/build.py، 2027-01-02)
            'makan/strings.json',  # ترتيل لمكانك (makan/build.py، 2026-12-28)
            'i18n/sites.json',  # صفحة مواقع ترتيل (build_sites في build_seo_pages.py، 2026-12-30)
            'ayat/i18n.json']  # أسماء صفحات الآيات المشهورة ونصوصها (2026-12-20)
# مفاتيح موقع اختيارية لا تُعد ناقصة (مطابقة لـ i18n/check.py)
# اسم التطبيق ثابت بقرار (اسم التطبيق بكل اللغات 2026-12-07) فلا يُترجم آليًا
ANDROID_SKIP = {'app_name'}
SITE_OPT = {'alexaH', 'devIos', 'devAnd', 'loading', 'gb', 'mb', 'tfH', 'fatiha', 'nas'}

NAMES = {
    'en': 'English', 'am': 'Amharic', 'az': 'Azerbaijani', 'bg': 'Bulgarian', 'bn': 'Bengali', 'bs': 'Bosnian',
    'de': 'German', 'el': 'Greek', 'es': 'Spanish', 'fa': 'Persian (Farsi)', 'fr': 'French', 'ha': 'Hausa',
    'he': 'Hebrew', 'iw': 'Hebrew', 'hi': 'Hindi', 'hr': 'Croatian', 'id': 'Indonesian', 'in': 'Indonesian',
    'it': 'Italian', 'ja': 'Japanese', 'kk': 'Kazakh', 'ko': 'Korean', 'mk': 'Macedonian', 'ml': 'Malayalam',
    'ms': 'Malay', 'nl': 'Dutch', 'ps': 'Pashto', 'pt': 'Portuguese', 'ro': 'Romanian', 'ru': 'Russian',
    'so': 'Somali', 'sq': 'Albanian', 'sr': 'Serbian', 'sv': 'Swedish', 'sw': 'Swahili', 'ta': 'Tamil',
    'te': 'Telugu', 'th': 'Thai', 'tl': 'Filipino (Tagalog)', 'fil': 'Filipino (Tagalog)', 'tr': 'Turkish',
    'uk': 'Ukrainian', 'ur': 'Urdu', 'uz': 'Uzbek (Latin script)', 'vi': 'Vietnamese', 'zh': 'Chinese (Simplified)',
}

SIG_RE = re.compile(r'\{\w+\}|\$\d|%(?:\d+\$)?[sdf]|</?[a-zA-Z]+')


def sig(s):
    return sorted(SIG_RE.findall(s or ''))


# ---------------------------------------------------------------- مصادر الموقع
class SiteSrc:
    """i18n/src/<code>.json: الأقسام t m x p o، والتنسيق اليدوي يُحفظ بإدراج الأسطر الجديدة فقط."""
    SECS = 'tmxpo'

    def __init__(self):
        self.dir = os.path.join(ROOT, 'i18n', 'src')
        self.en_path = os.path.join(self.dir, 'en.json')
        self.ar = json.load(open(os.path.join(self.dir, '_ar_reference.json'), encoding='utf-8'))
        self.codes = sorted(os.path.basename(f)[:-5] for f in glob.glob(os.path.join(self.dir, '*.json'))
                            if not os.path.basename(f).startswith('_'))
        self.label = 'i18n/src'

    def load(self, code):
        return json.load(open(os.path.join(self.dir, code + '.json'), encoding='utf-8'))

    def missing(self, code):
        en = self.load('en'); L = self.load(code); out = []
        for sec in self.SECS:
            base = en.get(sec, {})
            if code == 'en':  # مفتاح أُضيف في العربية ولم يصل للإنجليزية
                base = {k: None for k in self.ar.get(sec, {}) if k not in en.get(sec, {})}
            for k in base:
                if k in L.get(sec, {}) or k in SITE_OPT:
                    continue
                ar = self.ar.get(sec, {}).get(k)
                if code != 'en' and not (en.get(sec, {}).get(k) or '').strip():
                    continue
                out.append({'id': f'{sec}.{k}', 'ar': ar, 'en': en.get(sec, {}).get(k)})
        return out

    def samples(self, code, n=25):
        L = self.load(code); t = L.get('t', {})
        keys = [k for k in ('brand', 'title', 'play', 'live', 'nvSet', 'back', 'shareTr', 'pr_h', 'adT', 'ayT') if k in t]
        keys += [k for k in list(t)[:n] if k not in keys]
        return {k: t[k] for k in keys[:n]}

    def write(self, code, items):
        path = os.path.join(self.dir, code + '.json')
        s = open(path, encoding='utf-8').read()
        before = json.loads(s)
        by_sec = {}
        for it in items:
            sec, k = it['id'].split('.', 1); by_sec.setdefault(sec, []).append((k, it['text']))
        for sec, kv in by_sec.items():
            s = self._insert(s, sec, kv)
        after = json.loads(s)  # يتأكد أن الملف ما زال JSON صحيحًا وأن الإضافة وحدها هي الفرق
        for sec, kv in by_sec.items():
            before.setdefault(sec, {}).update(dict(kv))
        assert after == before, f'{code}: الفرق غير متوقع'
        open(path, 'w', encoding='utf-8', newline='\n').write(s)

    @staticmethod
    def _insert(s, sec, kv):
        m = re.search(r'^(\s*)"%s": \{' % sec, s, re.M)
        if not m:
            raise RuntimeError('قسم غير موجود ' + sec)
        # القسم في سطر واحد مثل "x": {...}
        line_end = s.index('\n', m.end())
        line = s[m.start():line_end]
        if line.rstrip().rstrip(',').endswith('}'):
            body = json.loads(line.strip().rstrip(',')[len('"%s": ' % sec):])
            body.update(dict(kv))
            new = m.group(1) + '"%s": ' % sec + json.dumps(body, ensure_ascii=False) + (',' if line.rstrip().endswith(',') else '')
            return s[:m.start()] + new + s[line_end:]
        close = re.compile(r'^\s*\}', re.M).search(s, line_end)
        head = s[:close.start()].rstrip()
        if not head.endswith(',') and not head.endswith('{'):
            head += ','
        add = ',\n'.join('  %s: %s' % (json.dumps(k, ensure_ascii=False), json.dumps(v, ensure_ascii=False)) for k, v in kv)
        return head + '\n' + add + '\n' + s[close.start():]


class LangMap:
    """ملف JSON بالشكل {code: {key: text}} والأساس فيه en (والعربية ar إن وُجدت)."""

    def __init__(self, rel, codes):
        self.rel = rel; self.path = os.path.join(ROOT, rel); self.label = rel
        self.d = json.load(open(self.path, encoding='utf-8'))
        self.codes = [c for c in codes if c != 'en']

    def missing(self, code):
        en = self.d.get('en', {}); ar = self.d.get('ar', {}); L = self.d.get(code, {})
        return [{'id': k, 'ar': ar.get(k), 'en': en[k]} for k in en if k not in L and (en[k] or '').strip()]

    def samples(self, code, n=15):
        have = dict(list(self.d.get(code, {}).items())[:n])
        if have: return have
        # ملف جديد بلا ترجمات بعد: المسرد من مصطلحات الموقع المعتمدة (2026-12-28)
        L = json.load(open(os.path.join(ROOT, 'i18n', 'src', code + '.json'), encoding='utf-8'))
        T = L.get('t', {})
        K = json.load(open(os.path.join(ROOT, 'i18n', 'khatma.json'), encoding='utf-8')).get(code, {})
        return {'brand': L.get('p', {}).get('brand'), **{k: K[k] for k in ('app', 'ayah', 'reciter', 'juz', 'wird_n', 'settings', 'theme', 'language', 'done_s', 'sources', 'home') if k in K}, **L.get('x', {}), **{k: T[k] for k in ('allTar', 'allTarSub', 'allImams', 'allImamsSub', 'surahW', 'tarY', 'play', 'pause') if k in T}}

    def write(self, code, items):
        self.d.setdefault(code, {}).update({it['id']: it['text'] for it in items})
        # نفس تنسيق الملفات الحالية: indent=1 بلا سطر أخير، والترتيب كما هو (اللغة الجديدة في الآخر)
        open(self.path, 'w', encoding='utf-8', newline='\n').write(json.dumps(self.d, ensure_ascii=False, indent=1))


# ---------------------------------------------------------------- مصادر التطبيق
STR_RE = re.compile(r'<string\s+name="([^"]+)"([^>]*)>(.*?)</string>', re.S)


def android_unescape(v):
    v = v.strip()
    if len(v) >= 2 and v[0] == '"' and v[-1] == '"':
        v = v[1:-1]
    return html.unescape(v.replace("\\'", "'").replace('\\"', '"').replace('\\n', '\n'))


def android_escape(v):
    v = v.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    v = v.replace('\\', '\\\\').replace("'", "\\'").replace('"', '\\"').replace('\n', '\\n')
    return v.replace('&lt;b&gt;', '<b>').replace('&lt;/b&gt;', '</b>').replace('&lt;i&gt;', '<i>').replace('&lt;/i&gt;', '</i>')


class AndroidStrings:
    ALIAS = {'in': 'id', 'iw': 'he'}  # مجلدات قديمة لنفس اللغة: تُنسخ من نظيرتها بلا ترجمة

    def __init__(self, res):
        self.res = res; self.label = os.path.relpath(res, ROOT)
        self.base = self._read(os.path.join(res, 'values', 'strings.xml'), base=True)
        self.ar = self._read(os.path.join(res, 'values-ar', 'strings.xml'))
        self.codes = sorted(os.path.basename(d)[7:] for d in glob.glob(os.path.join(res, 'values-*'))
                            if os.path.exists(os.path.join(d, 'strings.xml')) and os.path.basename(d)[7:] in NAMES)

    @staticmethod
    def _read(path, base=False):
        if not os.path.exists(path):
            return {}
        out = {}
        for name, attrs, val in STR_RE.findall(open(path, encoding='utf-8').read()):
            if base and 'translatable="false"' in attrs:
                continue
            out[name] = android_unescape(val)
        return out

    def path(self, code):
        return os.path.join(self.res, 'values-' + code, 'strings.xml')

    def missing(self, code):
        L = self._read(self.path(code))
        return [{'id': k, 'ar': self.ar.get(k), 'en': v} for k, v in self.base.items() if k not in L and k not in ANDROID_SKIP and v.strip()]

    def samples(self, code, n=20):
        return dict(list(self._read(self.path(code)).items())[:n])

    def write(self, code, items):
        p = self.path(code); s = open(p, encoding='utf-8').read()
        add = ''.join('    <string name="%s">%s</string>\n' % (it['id'], android_escape(it['text'])) for it in items)
        i = s.rindex('</resources>')
        s = s[:i] + add + s[i:]
        open(p, 'w', encoding='utf-8', newline='\n').write(s)


def sources():
    out = []
    if os.path.exists(os.path.join(ROOT, 'i18n', 'src', 'en.json')):
        site = SiteSrc(); out.append(site)
        for rel in LANGMAPS:
            if os.path.exists(os.path.join(ROOT, rel)):
                out.append(LangMap(rel, site.codes))
    for res in sorted(glob.glob(os.path.join(ROOT, '*', 'src', 'main', 'res'))):
        if os.path.exists(os.path.join(res, 'values', 'strings.xml')):
            out.append(AndroidStrings(res))
    return out


# ---------------------------------------------------------------- الذاكرة: ما تُرجم لا يُدفع ثمنه مرتين
def key_of(code, t):
    """النص نفسه: العربي والإنجليزي معًا حرفيًا (وللإنجليزية العربي وحده)."""
    return (code, t['ar'], None if code == 'en' else t['en'])


class Memory:
    def __init__(self, srcs, retry_held=False):
        self.site = collections.defaultdict(collections.Counter)
        self.retry_held = retry_held
        self.shared, self.held = ai.store().memory()
        for s in srcs:
            if isinstance(s, SiteSrc):
                en = s.load('en')
                for code in s.codes:
                    L = s.load(code)
                    for sec in s.SECS:
                        for k, v in (L.get(sec) or {}).items():
                            self._learn(code, (s.ar.get(sec) or {}).get(k), (en.get(sec) or {}).get(k), v)
        maps = [s.rel for s in srcs if isinstance(s, LangMap)]
        # كل ملف في i18n بنفس الشكل {لغة: {مفتاح: نص}}، ولو لم يكن في LANGMAPS (مثل khatma.json)
        maps += [r for r in sorted(os.path.relpath(f, ROOT).replace(os.sep, '/') for f in glob.glob(os.path.join(ROOT, 'i18n', '*.json'))) if r not in maps]
        for rel in maps:
            d = json.load(open(os.path.join(ROOT, rel), encoding='utf-8'))
            if not (isinstance(d, dict) and isinstance(d.get('ar'), dict) and isinstance(d.get('en'), dict)):
                continue
            for code, L in d.items():
                if code in NAMES and isinstance(L, dict):
                    for k, v in L.items():
                        self._learn(code, d['ar'].get(k), d['en'].get(k), v)

    def _learn(self, code, ar, en, text):
        if all(isinstance(x, str) and x.strip() for x in (ar, en, text)):
            self.site[(code, ar, None if code == 'en' else en)][text] += 1

    def get(self, code, t):
        k = key_of(code, t)
        c = self.site.get(k)
        if c:
            text, n = c.most_common(1)[0]
            # الإنجليزية من العربي وحده قد تختلف بالسياق فلا تُؤخذ إلا إن اتفقت كل المواضع، وغيرها بالأغلبية
            if n == sum(c.values()) or (code != 'en' and n * 2 > sum(c.values())):
                return text
        return self.shared.get(k)

    def why_held(self, code, t):
        return None if self.retry_held else self.held.get(key_of(code, t))


def fill(src, code, todo, mem, report):
    """يكتب ما في الذاكرة ويعيد ما يحتاج ترجمة مدفوعة."""
    found, rest = [], []
    for t in todo:
        text = mem.get(code, t)
        if text and (code == 'en' or sig(t['en']) == sig(text)):
            found.append({'id': t['id'], 'text': text}); continue
        why = mem.why_held(code, t)
        if why:
            report['held'].append(f'{src.label} {code} {t["id"]}: من جولة سابقة، {why[0]}' + (f' (المقترح: {why[1]})' if why[1] else '')); continue
        rest.append(t)
    if found:
        with LOCK:
            src.write(code, found)
            report['reused'] += len(found)
    return rest, len(found)


# ---------------------------------------------------------------- الترجمة والمراجعة
SYSTEM_T = """You translate the user-interface text of "Trtel" (ترتيل, trtel.vip), a free, ad-free Quran recitation website,
Android app and 24-hour Quran radio, run as a charitable endowment (waqf).

Rules:
- Translate the MEANING of the Arabic original. The English text is a reference made from the Arabic; when they differ, follow the Arabic.
- Write natural, short UI text a native speaker would expect in a modern app, in the target language's usual script.
- Keep every placeholder and tag exactly: {x}, $1, %d, %s, %1$s, <b>, </b>, <small>, <span ...>, <q>, etc. Never translate inside {}.
- Match the terminology and brand spelling of the existing translations given as a glossary (e.g. the app's name).
- The brand ترتيل is written "Trtel" in Latin letters, unless the glossary spells it otherwise.
- Islamic terms: use the established term in that language (e.g. Tarawih, Mushaf, Surah, Adhan), as the glossary does.
- Do NOT translate or paraphrase any Quranic verse, hadith, or dhikr/supplication wording. If an item's text is or quotes
  such content, put its id in "religious" and leave it out of "items".
- If the source meaning is unclear, put the id in "unsure" with a short reason instead of guessing.

Placeholders in the clip-publishing templates (cm*): {s} = surah name, {v} = one verse number or a range such as 1-7,
{r} = the reciter's name, always a male reciter, inserted as-is (nominative). Word the sentence so it stays correct with these.
Famous-verses pages (ayat/i18n.json): "n.*" items are descriptive page titles for a verse or passage (e.g. "The verse of light"),
not Quranic wording, so translate them; use the established name in that language where one exists (Ayat al-Kursi...).
There {n} = that title, {ref} = a reference such as "Surah Al-Baqarah, verse 255", {s} = the surah name already including the
word for "Surah", {v} = a verse number or range.
Ramadan page (prayer/i18n_ramadan.json): {y} = Hijri year, {g} = Gregorian year, {a} and {b} = first and last Hijri year, {n} = a number.
Word those sentences so they are correct for any number.
"""

SYSTEM_R = """You are the second, independent reviewer of user-interface translations for "Trtel" (ترتيل), a Quran recitation
website and Android app. For each item you get the Arabic original, the English reference and a candidate translation.
Check meaning against the Arabic, naturalness, length suitable for UI, terminology consistency with the glossary, and that
every placeholder/tag ({x}, $1, %d, %1$s, <b>...) is kept exactly. Check every item, but return in "items" ONLY the ones you
corrected, with their final text: an item you leave out is approved as it stands. Put in "checked" how many items you checked. Put in "religious" any id whose text is or quotes a Quranic verse,
hadith or dhikr wording, and in "unsure" any id you cannot confirm (with a reason). Those two lists are not published.
A wording choice you have already resolved yourself goes in "items", not in "unsure".

Placeholders in the clip-publishing templates (cm*): {s} = surah name, {v} = one verse number or a range such as 1-7,
{r} = the reciter's name, always a male reciter, inserted as-is (nominative). Word the sentence so it stays correct with these.
Famous-verses pages (ayat/i18n.json): "n.*" items are descriptive page titles for a verse or passage (e.g. "The verse of light"),
not Quranic wording, so translate them; use the established name in that language where one exists (Ayat al-Kursi...).
There {n} = that title, {ref} = a reference such as "Surah Al-Baqarah, verse 255", {s} = the surah name already including the
word for "Surah", {v} = a verse number or range.
Ramadan page (prayer/i18n_ramadan.json): {y} = Hijri year, {g} = Gregorian year, {a} and {b} = first and last Hijri year, {n} = a number.
Word those sentences so they are correct for any number.
"""

SCHEMA = {
    'type': 'object',
    'properties': {
        'items': {'type': 'array', 'items': {'type': 'object', 'properties': {
            'id': {'type': 'string'}, 'text': {'type': 'string'}}, 'required': ['id', 'text'], 'additionalProperties': False}},
        'religious': {'type': 'array', 'items': {'type': 'string'}},
        'unsure': {'type': 'array', 'items': {'type': 'object', 'properties': {
            'id': {'type': 'string'}, 'reason': {'type': 'string'}}, 'required': ['id', 'reason'], 'additionalProperties': False}},
    },
    'required': ['items', 'religious', 'unsure'], 'additionalProperties': False,
}


# المراجع يعيد ما صححه فقط (2026-12-28): إعادة النصوص السليمة كانت نصف التكلفة. وchecked تؤكد أنه مر عليها كلها
SCHEMA_R = {**SCHEMA, 'properties': {**SCHEMA['properties'], 'checked': {'type': 'integer'}}, 'required': SCHEMA['required'] + ['checked']}


def translate_lang(src, code, todo, report):
    lang = NAMES.get(code, code)
    gloss = json.dumps(src.samples(code), ensure_ascii=False, indent=0)
    payload = json.dumps([{'id': t['id'], 'ar': t['ar'], 'en': t['en']} for t in todo], ensure_ascii=False, indent=0)
    u = f'Target language: {lang} ({code}).\n\nGlossary (existing approved translations in this language):\n{gloss}\n\nItems to translate:\n{payload}'
    first = ai.ask_json(SYSTEM_T, u, SCHEMA, effort='medium')
    if first is None:
        report['refused'].append(f'{src.label} {code}: رفض النموذج الترجمة'); return []
    cand = {i['id']: i['text'] for i in first['items']}
    rev_in = [{'id': t['id'], 'ar': t['ar'], 'en': t['en'], 'candidate': cand[t['id']]} for t in todo if t['id'] in cand]
    hold = {x: 'نص شرعي' for x in first['religious']}
    hold.update({x['id']: x['reason'] for x in first['unsure']})
    final = {}
    if rev_in:
        u2 = f'Target language: {lang} ({code}).\n\nGlossary:\n{gloss}\n\nItems to review:\n{json.dumps(rev_in, ensure_ascii=False, indent=0)}'
        second = ai.ask_json(SYSTEM_R, u2, SCHEMA_R, effort='high', closing=True)
        if second is not None and second['checked'] < len(rev_in):  # تُعاد المراجعة وحدها بدل رمي الترجمة معها
            second = ai.ask_json(SYSTEM_R, u2, SCHEMA_R, effort='high', closing=True)
        if second is None:
            report['refused'].append(f'{src.label} {code}: رفض المراجع'); return []
        if second['checked'] < len(rev_in):
            report['refused'].append(f'{src.label} {code}: راجع {second["checked"]} من {len(rev_in)} فقط'); return []
        final = {t['id']: cand[t['id']].strip() for t in rev_in}
        final.update({i['id']: i['text'].strip() for i in second['items'] if i['id'] in final})
        hold.update({x: 'نص شرعي' for x in second['religious']})
        hold.update({x['id']: 'المراجع: ' + x['reason'] for x in second['unsure']})
    out, kept = [], []
    for t in todo:
        tid = t['id']
        if tid in hold:
            kept.append([*key_of(code, t), hold[tid], final.get(tid, '')])
            report['held'].append(f'{src.label} {code} {tid}: {hold[tid]}'); continue
        txt = final.get(tid)
        if not txt:
            report['held'].append(f'{src.label} {code} {tid}: لم يُرجعه المراجع'); continue
        ref = t['en'] if code != 'en' else t['ar']
        if code != 'en' and sig(ref) != sig(txt):
            report['held'].append(f'{src.label} {code} {tid}: المتغيرات أو الوسوم لا تطابق {sig(ref)}'); continue
        out.append({'id': tid, 'text': txt})
    by = {t['id']: t for t in todo}
    ai.store().add([[*key_of(code, by[o['id']]), o['text']] for o in out], kept)
    return out


# الدفعات الكبيرة (2026-12-28): تُقسم النصوص، وتُترجم ست لغات معًا، وما أُنجز يُكتب أولًا بأول.
# بعد DEADLINE يتوقف البدء بجديد ليُحفظ ما أُنجز قبل مهلة المهمة (30 دقيقة)، والباقي في التشغيل التالي.
CHUNK, WORKERS, DEADLINE = 70, 6, time.time() + 20 * 60
LOCK = threading.Lock()


def run_code(src, code, todo, mem, report):
    """يترجم ناقص لغة واحدة ويكتبه. يعيد عدد ما بقي."""
    left = len(todo); n = 0
    todo, got = fill(src, code, todo, mem, report)
    left -= got
    same = collections.defaultdict(list)   # النص المكرر بمفتاحين يُترجم مرة
    for t in todo: same[key_of(code, t)].append(t)
    todo = [v[0] for v in same.values()]
    for i in range(0, len(todo), CHUNK):
        if time.time() > DEADLINE:
            report['refused'].append(f'{src.label} {code}: انتهى وقت الجولة، والباقي في التشغيل التالي'); break
        part = todo[i:i + CHUNK]
        try:
            done = translate_lang(src, code, part, report)
        except ai.BudgetExceeded as e:
            if str(e) not in report['refused']: report['refused'].append(str(e))
            break
        except Exception as e:   # خطأ في دفعة لا يضيّع ما قبلها
            report['refused'].append(f'{src.label} {code}: {type(e).__name__} {str(e)[:120]}'); continue
        if done:
            by = {t['id']: t for t in part}
            with LOCK:
                for d in done: mem.shared[key_of(code, by[d['id']])] = d['text']
                done = [{'id': t['id'], 'text': d['text']} for d in done for t in same[key_of(code, by[d['id']])]]
                src.write(code, done)
            n += len(done); left -= len(done)
        ai.log(src.label, code, f'{n}/{left + n}', ai.summary())
    if n: report['done'].append(f'{src.label} {code}: {n}')
    return left


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true', help='يعرض الناقص فقط بلا ترجمة')
    ap.add_argument('--fill', action='store_true', help='يملأ من الذاكرة فقط بلا صرف')
    ap.add_argument('--retry-held', action='store_true', help='يعيد ترجمة ما تركه المراجع في جولة سابقة')
    ap.add_argument('--strict', action='store_true', help='يخرج 1 إن بقي ناقص')
    ap.add_argument('--report', help='يكتب تقريرًا بصيغة Markdown')
    a = ap.parse_args()
    check_only = a.check or not (a.fill or ai.available())
    report = {'reused': 0, 'done': [], 'held': [], 'refused': [], 'missing': []}
    remaining = 0
    srcs = sources()
    mem = None   # لا يُفتح الدفتر إلا إن وُجد ناقص
    for src in srcs:
        codes = src.codes
        if isinstance(src, SiteSrc):  # الإنجليزية أولًا لأنها أساس بقية اللغات
            codes = ['en'] + [c for c in codes if c != 'en']
        jobs = []
        for code in codes:
            todo = src.missing(code)
            if not todo:
                continue
            if isinstance(src, AndroidStrings) and code in src.ALIAS:
                continue  # in/iw تُنسخ من id/he بعد ترجمتهما
            if check_only:
                report['missing'].append(f'{src.label} {code}: {len(todo)} ناقص ({", ".join(t["id"] for t in todo[:6])}{"…" if len(todo) > 6 else ""})')
                remaining += len(todo); continue
            mem = mem or Memory(srcs, a.retry_held)
            if a.fill:
                remaining += len(todo) - fill(src, code, todo, mem, report)[1]; continue
            if code == 'en': remaining += run_code(src, code, todo, mem, report)   # أساس بقية اللغات: قبلها
            else: jobs.append(code)
        with ThreadPoolExecutor(WORKERS) as ex:
            remaining += sum(ex.map(lambda c: run_code(src, c, src.missing(c), mem, report), jobs))
        if isinstance(src, AndroidStrings) and not check_only:
            for old, new in src.ALIAS.items():
                if os.path.exists(src.path(old)) and os.path.exists(src.path(new)):
                    have = src._read(src.path(old)); full = src._read(src.path(new))
                    add = [{'id': k, 'text': full[k]} for k in src.base if k not in have and k in full]
                    if add:
                        src.write(old, add); report['done'].append(f'{src.label} {old}: {len(add)} (نسخ من {new})')
    lines = []
    if check_only:
        lines.append('## الترجمات الناقصة' + (' (بلا مفتاح API: فحص فقط)' if not ai.available() else ''))
        lines += ['- ' + x for x in report['missing']] or ['- لا شيء ناقص ✓']
    else:
        lines.append('## الترجمة التلقائية')
        if report['reused']: lines.append(f'- من الذاكرة بلا صرف: {report["reused"]}')
        lines += ['- ' + x for x in report['done']]
        if len(lines) == 1: lines.append('- لا شيء ناقص ✓' if mem is None else '- لم يُضف شيء')
        if report['held']:
            lines += ['', '### تُركت للمراجعة (لم تُكتب)'] + ['- ' + x for x in report['held']]
        if report['refused']:
            lines += ['', '### توقف'] + ['- ' + x for x in report['refused']]
        lines += ['', f'التكلفة: {ai.summary()}. النموذج {ai.MODEL}، ترجمة ثم مراجعة ثانية مستقلة.']
        if mem:
            st = ai.store(); lines.append(f'صرف الدورة منذ {st.cycle}: {st.spent():.2f}$ من {st.limit:g}$.')
    text = '\n'.join(lines) + '\n'
    print(text)
    if a.report:
        open(a.report, 'w', encoding='utf-8').write(text)
    if os.environ.get('GITHUB_OUTPUT'):
        open(os.environ['GITHUB_OUTPUT'], 'a').write(f'remaining={remaining}\nwritten={len(report["done"]) + report["reused"]}\n')
    ai.finish()
    sys.exit(1 if (a.strict and remaining) else 0)


if __name__ == '__main__':
    main()
