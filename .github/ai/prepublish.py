# -*- coding: utf-8 -*-
"""فحص ترتيل قبل النشر (2026-12-11). فحص برمجي بلا تكلفة:

1. الآيات: كل نص بين ﴿ ﴾ في الملفات المنشورة يُطابَق مع نص المصحف (mushaf/q) بعد توحيد الرسم
   (حذف التشكيل وحروف المد وتوحيد الألف والتاء المربوطة)، فيكشف الكلمة الناقصة أو الزائدة أو المحرّفة.
2. الروابط: كل رابط أُضيف في هذا التغيير يُطلب فعليًا ويجب أن يرد.
3. الترجمات الناقصة: عبر translate.py --check.
4. جدول الإذاعة: تغيير المدد في playlist.json لا يزيح «يُتلى الآن» عن البث (radio_epoch.py، 2026-12-22).
5. مصادر الصوت للتطبيقات: صيغة app/audio-sources.json وملف فعلي من كل مصدر (audio_sources.py، 2026-12-22).
6. البيانات المفتوحة: data/v1 يطابق app/catalog.json (build_open_data.py، 2026-12-28).

التشغيل: python .github/ai/prepublish.py [--quran mushaf/q] [--base origin/main] [--all] [--report r.md]
  --base  يفحص ما تغيّر عن هذا الفرع فقط (الافتراضي)، و--all يفحص كل الملفات.
يخرج 1 إن وُجدت مشكلة.
"""
import argparse, glob, json, os, re, subprocess, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
EXT = ('.json', '.js', '.html', '.xml', '.kt', '.md', '.txt')
SKIP_DIRS = ('mushaf/', 'quran/', '.github/', 'node_modules/', 'build/')  # نص المصحف نفسه وما يُولَّد منه
SKIP_RE = re.compile(r'(^|/)quran/')  # صفحات السور المولّدة لكل لغة
# حروف ليست من العربية (أردو، كردي، فارسي) أو لاتينية/سيريلية: النص ترجمة معنى لا آية، فلا يُطابَق
FOREIGN = re.compile('[\u0679\u0688\u0691\u06ba\u06be\u06c1\u06d2\u06cc\u06a9\u06af\u067e\u0686\u0698\u06b5\u06ce\u06c6\u06d5\u0695A-Za-z\u0400-\u04ff<>]')

MARKS = re.compile('[ؐ-ًؚ-ٰٟۖ-ۭـ‌‍‏‎]')
NOT_AR = re.compile('[^ء-ي]')


def skel(s):
    """هيكل الرسم بلا تشكيل ولا ألف ولا همزات، فيتطابق الرسم العثماني والإملائي:
    «ٱلصَّلَوٰة»=«الصلاة»، «ٱلَّيۡل»=«الليل»، «إِبۡرَٰهِـۧم»=«إبراهيم»، ويبقى «أحد» غير «واحد»."""
    s = re.sub('و(?=\u0670)', 'ا', s)            # واو الصلوة والزكوة والحيوة تُقرأ ألفًا
    s = re.sub('ى\u0670(?=[\u0621-\u064a])', 'ا', s)  # «تقوىٰها» = «تقواها» (أما «على» آخر الكلمة فتبقى)
    s = s.replace('\u06e7', 'ي')                  # الياء الصغيرة في «إبرهـۧم» و«النبيـۧن» حرف مكتوب إملائيًا
    s = s.replace('\u06e5', '').replace('\u06e6', '')  # واو الصلة وياؤها («لَهُۥ»، «بِهِۦ») لا تُكتب إملائيًا
    s = re.sub('ي(?=[\u064b-\u0652]*\u0655)', '', s)  # ياء تحتها همزة كرسيٌّ للهمزة: «وَإِيتَآيِٕ» = «وَإيتاءِ» (2026-12-20)
    s = re.sub('ى(?=[\u064b-\u065f\u0670\u06d6-\u06ed]*(\\s|$))', '', s)  # الألف المقصورة آخر الكلمة تُكتب ألفًا في العثماني أحيانًا: «ٱلۡأَقۡصَا» = «الأَقصَى»
    s = MARKS.sub('', s)
    s = s.translate(str.maketrans({'ٱ': 'ا', 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ى': 'ي', 'ة': 'ه', 'ؤ': '', 'ئ': ''}))
    s = NOT_AR.sub('', s)
    s = re.sub('[اء]', '', s)  # والهمزة بكل كراسيها («مسئول» = «مسـٔول»)
    return re.sub(r'(.)\1+', r'\1', s)  # «الليل» إملائيًا بلامين و«ٱلَّيۡل» عثمانيًا بلام واحدة


def load_quran(qdir):
    sur = {}
    for f in glob.glob(os.path.join(qdir, '*.json')):
        n = int(os.path.basename(f)[:-5]); sur[n] = json.load(open(f, encoding='utf-8'))
    if len(sur) != 114:
        sys.exit(f'نص المصحف غير مكتمل في {qdir} ({len(sur)} سورة)')
    # هيكل كل سورة متصلًا مع موضع بداية كل آية، فتُطابَق المقاطع الممتدة عبر أكثر من آية
    idx = {}
    for n, verses in sur.items():
        parts = [skel(v) for v in verses]
        idx[n] = (re.sub(r'(.)\1+', r'\1', ''.join(parts)), parts)
    return sur, idx


def find_quote(q, idx):
    k = skel(q)
    if len(k) < 2:
        return 'ok', None
    hits = [n for n, (full, _) in idx.items() if k in full]
    if hits:
        return 'ok', hits
    # أقرب آية بعدد الكلمات المشتركة، للتقرير فقط
    words = set(skel(w) for w in re.split(r'\s+', MARKS.sub('', q)) if len(skel(w)) > 1)
    best = (0, None)
    for n, (_, parts) in idx.items():
        for i, p in enumerate(parts):
            c = sum(1 for w in words if w in p)
            if c > best[0]:
                best = (c, f'{n}:{i + 1}')
    return 'bad', best[1]


def changed_files(base):
    try:
        out = subprocess.run(['git', 'diff', '--name-only', '--diff-filter=AM', base + '...HEAD'], capture_output=True, text=True, check=True).stdout
    except subprocess.CalledProcessError:
        out = subprocess.run(['git', 'diff', '--name-only', '--diff-filter=AM', base], capture_output=True, text=True).stdout
    return [f for f in out.split() if f]


def diff_lines(base, sign):
    out = subprocess.run(['git', 'diff', '-U0', base + '...HEAD'], capture_output=True, text=True).stdout or \
        subprocess.run(['git', 'diff', '-U0', base], capture_output=True, text=True).stdout
    return [l[1:] for l in out.splitlines() if l.startswith(sign) and not l.startswith(sign * 3)]


def added_lines(base):
    return diff_lines(base, '+')


URL_RE = re.compile(r'https?://[^\s"\'<>()\\\]{}|^`،؛]+')
UA = 'Mozilla/5.0 TrtelPrepublish/1.0'


def found(line):
    """روابط السطر، عدا ما يليه «{» (قالب يُكمَّل في الكود: …/{s}{a}.mp3)، وعدا بادئة تنتهي بـ«/» ويليها «+» (2026-12-24)."""
    # الرابط بحروف عربية هو نفسه المرمّز بـ%D8: يُوحَّد فلا يُعد القديم جديدًا، ويُطلب بلا خطأ ترميز (2026-12-31)
    return [re.sub(r'[^\x00-\x7f]+', lambda c: urllib.parse.quote(c[0]), m.group()) for m in URL_RE.finditer(line)
            if line[m.end():m.end() + 1] != '{' and not (m.group().endswith('/') and PREFIX_RE.match(line[m.end():]))]


PREFIX_RE = re.compile(r"""['"`]\s*\+""")


def own_page(u):
    """صفحة من الموقع نفسه أُضيفت في هذا الطلب ولم تُنشر بعد: يكفي وجود ملفها في المستودع (2026-12-24)."""
    if not u.startswith('https://trtel.vip/'):
        return False
    p = re.split('[?#]', u[len('https://trtel.vip/'):])[0]
    if '..' in p or '%' in p:
        return False
    m = re.fullmatch(r'clips/(\d+(?:-\d+)*)', p)   # رابط مقطع يخدمه Worker: يكفي وجوده في القائمة، فلا تُرسل آلاف الطلبات للموقع (2026-12-31)
    if m:
        with open('clips/list.json', encoding='utf-8') as f:
            return set(map(int, m[1].split('-'))) <= {x['i'] for x in json.load(f)}
    return os.path.isfile(p + 'index.html' if p == '' or p.endswith('/') else p)


# بادئة مسار الملفات ليست صفحة (المخزن يرد 404 على المجلد): يُفحص بدلها أول ملف في playlist.json
FILE_BASES = ('https://cdn.trtel.vip/a/', 'https://cdn.trtel.vip/qtr/', 'https://files.trtel.vip/a/', 'https://trtel.vip/data/v1/')


def file_sample(base):
    if base.endswith('/qtr/'):   # نسخة ترجمات المعاني (worker/qtr.mjs)
        return base + 'sowar.json'
    if base.endswith('/data/v1/'):   # البيانات المفتوحة (build_open_data.py)
        return base + 'index.json'
    with open('playlist.json', encoding='utf-8') as f:
        return base + json.load(f)['items'][0]['u'].split('/download/', 1)[1]


def check_url(u):
    if u in FILE_BASES:
        return u, check_url(file_sample(u))[1]
    u = u.rstrip('.,;:')
    if re.search(r'\{|\$|:splat$|localhost|example\.(com|org)|127\.0\.0\.1|schemas\.android\.com|appassets\.androidplatform\.net|www\.w3\.org|schemas\.xmlsoap', u):  # مساحات أسماء XML ليست روابط
        return u, None
    if u.endswith('-') or (u.startswith('https://raw.githubusercontent.com/') and u.endswith('/')):  # بادئة روابط تُكمَّل في الكود (مثل base في stations.json)، لا رابط كامل (2026-12-13)؛ ومثلها مجلد في raw.githubusercontent
        return u, None
    if own_page(u):
        return u, None
    if u in ('https://mcp.trtel.vip', 'https://trtel.vip/mcp'):   # الموصل يقبل POST فقط: يكفي وجود كوده، وتجربته الحقيقية في mcp-worker.yml (2026-12-28)
        return u, None if os.path.isfile('worker/mcp/index.js') else 'HTTP 404'
    if u == 'https://api.cloudflare.com/client/v4/graphql':   # يقبل POST فقط، ويجرّبه uptime.yml كل 15 دقيقة (2026-12-31)
        return u, None
    if u.startswith('https://api.github.com/') and u.endswith('/dispatches'):   # يقبل POST فقط: يُفحص ملف التشغيل نفسه (2026-12-27)
        return u, check_url(u[:-len('/dispatches')])[1]
    for method in ('HEAD', 'GET'):
        try:
            r = urllib.request.Request(u, method=method, headers={'User-Agent': UA, 'Range': 'bytes=0-1023'})
            with urllib.request.urlopen(r, timeout=25) as f:
                return u, None if f.status < 400 else f'HTTP {f.status}'
        except urllib.error.HTTPError as e:
            err = f'HTTP {e.code}'
            if e.code in (400, 403, 405, 429) and method == 'HEAD':  # 400: خادم البث لا يقبل HEAD
                continue
            return u, None if e.code in (401, 403, 429) else err  # محمي أو محدود المعدّل: موجود
        except Exception as e:
            err = type(e).__name__
    return u, err


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--quran', default='mushaf/q')
    ap.add_argument('--base', default='origin/main')
    ap.add_argument('--all', action='store_true')
    ap.add_argument('--no-links', action='store_true')
    ap.add_argument('--report')
    a = ap.parse_args()
    probs, notes = [], []

    # 1) الآيات
    _, idx = load_quran(a.quran)
    if a.all:
        files = subprocess.run(['git', '-c', 'core.quotePath=false', 'ls-files'], capture_output=True, text=True, encoding='utf-8').stdout.splitlines()
    else:
        files = changed_files(a.base)
    files = [f for f in files if f.endswith(EXT) and not f.startswith(SKIP_DIRS) and not SKIP_RE.search(f) and os.path.exists(f)]
    nq = 0
    for f in files:
        try:
            s = open(f, encoding='utf-8').read()
        except UnicodeDecodeError:
            continue
        for q in re.findall('﴿([^﴾]{1,4000})﴾', s):
            if FOREIGN.search(q) or not re.search('[\u0621-\u064a]', q):
                continue
            nq += 1
            st, where = find_quote(q, idx)
            if st == 'bad':
                short = q if len(q) < 90 else q[:90] + '…'
                probs.append(f'آية لا تطابق المصحف في `{f}`: ﴿{short}﴾' + (f' (أقرب آية {where})' if where else ''))
    notes.append(f'الآيات: {nq} نصًا في {len(files)} ملفًا')

    # 2) الروابط المضافة
    if not a.no_links:
        lines = [] if a.all else added_lines(a.base)
        urls = set(u.rstrip('.,;:') for l in lines if '{folder}' not in l and '{slug}' not in l for u in found(l))  # قوالب audio-sources.json تُفحص في 5
        if not a.all:  # ملف من سطر واحد (مثل app/catalog.json) يظهر كله مضافًا: ما كان في السطر المحذوف ليس جديدًا (2026-12-15)
            urls -= set(u.rstrip('.,;:') for l in diff_lines(a.base, '-') for u in found(l))
        urls = sorted(urls)
        with ThreadPoolExecutor(8) as ex:
            for u, err in ex.map(check_url, urls):
                if err:
                    probs.append(f'رابط لا يعمل: {u} ({err})')
        notes.append(f'الروابط: {len(urls)} رابطًا جديدًا')

    # 3) الترجمات الناقصة
    env = {k: v for k, v in os.environ.items() if k != 'ANTHROPIC_API_KEY'}
    env['PYTHONUTF8'] = '1'  # ويندوز: الإخراج العربي بلا cp1256
    r = subprocess.run([sys.executable, os.path.join(HERE, 'translate.py'), '--check', '--strict'], capture_output=True, text=True,
                       encoding='utf-8', env=env)
    if r.returncode:
        probs.append('ترجمات ناقصة:\n' + '\n'.join('  ' + l for l in r.stdout.splitlines() if l.startswith('- ')))
    notes.append('الترجمات: ' + ('ناقصة' if r.returncode else 'مكتملة'))
    if os.path.exists('i18n/check.py'):
        c = subprocess.run([sys.executable, 'i18n/check.py'], capture_output=True, text=True, encoding='utf-8', env=env)
        if c.returncode:
            probs.append('i18n/check.py:\n' + '\n'.join('  ' + l for l in c.stdout.splitlines()[-15:]))

    # 4) جدول الإذاعة
    if not a.all and 'playlist.json' in changed_files(a.base):
        import radio_epoch
        p = radio_epoch.check(a.base)
        if p:
            probs.append(p)
        notes.append('جدول الإذاعة: ' + ('منزاح' if p else 'متطابق'))

    # 5) مصادر الصوت للتطبيقات المستقلة
    if a.all or 'app/audio-sources.json' in changed_files(a.base):
        import audio_sources
        p = audio_sources.check(links=not a.no_links)
        probs += p
        notes.append('مصادر الصوت: ' + ('فيها خلل' if p else 'سليمة'))

    # 6) البيانات المفتوحة تطابق فهرس المكتبة
    if a.all or any(f.startswith('data/v1/') or f in ('app/catalog.json', 'app/i18n.json', 'build_open_data.py') for f in changed_files(a.base)):
        sys.path.insert(0, os.getcwd())
        import build_open_data
        p = build_open_data.check()
        probs += p
        notes.append('البيانات المفتوحة: ' + ('فيها خلل' if p else 'مطابقة للفهرس'))

    lines = ['## فحص قبل النشر', '', ('✅ لا مشكلات' if not probs else f'❌ {len(probs)} مشكلة'), '']
    lines += ['- ' + p for p in probs]
    lines += ['', '<sub>' + ' · '.join(notes) + '</sub>']
    text = '\n'.join(lines) + '\n'
    print(text)
    if a.report:
        open(a.report, 'w', encoding='utf-8').write(text)
    sys.exit(1 if probs else 0)


if __name__ == '__main__':
    main()
