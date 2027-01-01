# -*- coding: utf-8 -*-
"""الفحص الشهري لموقع ترتيل (2026-12-11). بلا تكلفة إلا سطر ملخص اختياري بالنموذج.

1. الآيات والترجمات الناقصة: prepublish.py --all --no-links.
2. الروابط الداخلية: كل href/src نسبي أو على trtel.vip يجب أن يقابله ملف في المستودع.
3. الروابط الخارجية: كل رابط خارجي فريد في الملفات المنشورة يُطلب فعليًا (مرة لكل رابط).
4. السيو لكل صفحة: <title> وmeta description وcanonical موجودة، وhreflang في الصفحات المترجمة،
   والعنوان والوصف غير مكررين داخل اللغة نفسها.
التشغيل: python .github/ai/site_audit.py [--report r.md] [--no-external]
يخرج 1 إن وُجدت مشكلة.
"""
import argparse, collections, datetime, html, os, re, subprocess, sys
from urllib.parse import urlparse
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from prepublish import check_url, found, own_page  # noqa: E402

SITE = 'https://trtel.vip/'
MAX_EXT = 1500
SKIP_SEO = re.compile(r'(^|/)(404|offline|google[0-9a-f]+)\.html$')
HREF = re.compile(r'''(?:href|src)=["']([^"'#]+)''')
TITLE = re.compile(r'<title>([^<]*)</title>', re.I)
DESC = re.compile(r'<meta\s+name=["\']description["\']\s+content=["\']([^"\']*)', re.I)


def git_files():
    return subprocess.run(['git', '-c', 'core.quotePath=false', 'ls-files'], capture_output=True, text=True,
                          encoding='utf-8').stdout.splitlines()


def lang_of(f):
    p = f.split('/')
    return p[0] if len(p) > 1 and os.path.isfile(f'i18n/{p[0]}.js') else 'ar'   # «bot» مجلد لا لغة (2027-01-01)


def sitemap_hreflang():
    """صفحات أُعلنت لغاتها في خريطة الموقع بدل الصفحة نفسها، وهي طريقة تقبلها قوقل (2027-01-01)."""
    try:
        s = open('sitemap-ar.xml', encoding='utf-8').read()
    except OSError:
        return set()
    return {m[1] for m in re.finditer(r'<url><loc>([^<]+)</loc>(.*?)</url>', s, re.S) if 'hreflang="en"' in m[2]}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--report'); ap.add_argument('--no-external', action='store_true')
    a = ap.parse_args()
    files = git_files(); have = set(files)
    pages = [f for f in files if f.endswith('.html') and not f.startswith(('.github/', 'node_modules/'))]
    sec = collections.OrderedDict((k, []) for k in ('الآيات والترجمات', 'روابط داخلية مكسورة', 'روابط خارجية لا تعمل', 'السيو'))
    notes = []

    # 1) الآيات والترجمات
    env = {k: v for k, v in os.environ.items() if k != 'ANTHROPIC_API_KEY'}; env['PYTHONUTF8'] = '1'
    r = subprocess.run([sys.executable, os.path.join(HERE, 'prepublish.py'), '--all', '--no-links'],
                       capture_output=True, text=True, encoding='utf-8', env=env)
    if r.returncode:
        sec['الآيات والترجمات'] += [l[2:] for l in r.stdout.splitlines() if l.startswith('- ')]

    # 2) و3) الروابط، و4) السيو
    broken = collections.defaultdict(set); ext = collections.defaultdict(set)
    titles = collections.defaultdict(list); descs = collections.defaultdict(list); seo = []
    mapped = sitemap_hreflang()
    for f in pages:
        try:
            s = open(f, encoding='utf-8').read()
        except (UnicodeDecodeError, OSError):
            continue
        base = os.path.dirname(f)
        for u in HREF.findall(s):
            u = html.unescape(u).split('?')[0]
            if u.startswith(SITE):
                u = '/' + u[len(SITE):]
            elif re.match(r'^[a-z]+:|^//', u, re.I):
                continue
            if not u or u.startswith(('data:', 'javascript:')) or '{' in u or '$' in u:
                continue
            p = u.lstrip('/') if u.startswith('/') else os.path.normpath(os.path.join(base, u)).replace('\\', '/')
            if p in ('.', '') or p.endswith('/'):
                p = (p.rstrip('./') + '/index.html').lstrip('/')
            if p not in have and p + '.html' not in have and p + '/index.html' not in have:
                broken[p].add(f)
        for u in (x for line in s.splitlines() for x in found(line)):   # found يرمّز الحروف العربية في الرابط، وإلا فشل طلبه
            u = html.unescape(u).rstrip('.,;:')
            if 'trtel.vip' not in urlparse(u).netloc:
                ext[u].add(f)
        if SKIP_SEO.search(f) or re.search(r'<meta\s+name=["\']robots["\']\s+content=["\'][^"\']*noindex', s, re.I):
            continue  # صفحات غير مفهرسة عمدًا
        t = TITLE.search(s); d = DESC.search(s); lg = lang_of(f)
        miss = [n for n, ok in (('title', t and t.group(1).strip()), ('description', d and d.group(1).strip()),
                                ('canonical', 'rel="canonical"' in s)) if not ok]
        if lg != 'ar' or os.path.exists(os.path.join('en', f)):
            if 'hreflang' not in s and SITE + re.sub(r'(^|/)index\.html$', r'\1', f) not in mapped:
                miss.append('hreflang')
        if miss:
            seo.append((f, miss))
        if t: titles[(lg, html.unescape(t.group(1).strip()))].append(f)
        if d: descs[(lg, html.unescape(d.group(1).strip()))].append(f)

    for p in [p for p in broken if own_page(SITE + p)]:   # روابط المقاطع يخدمها Worker بلا ملف: يكفي وجودها في القائمة
        del broken[p]
    for p, src in sorted(broken.items())[:80]:
        sec['روابط داخلية مكسورة'].append(f'`{p}` (في {len(src)} صفحة، منها `{sorted(src)[0]}`)')
    if len(broken) > 80:
        sec['روابط داخلية مكسورة'].append(f'و{len(broken) - 80} غيرها')

    if not a.no_external:
        # الروابط الخارجية كثيرة (آلاف روابط الأرشيف): كل شهر شريحة منها بالتناوب، فتُغطّى كلها خلال أشهر
        allu = sorted(ext); k = max(1, -(-len(allu) // MAX_EXT)); m = datetime.date.today().month % k
        part = allu[m::k]
        notes.append(f'فُحص {len(part)} من {len(allu)} رابطًا خارجيًا (شريحة {m + 1} من {k})')
        with ThreadPoolExecutor(12) as ex:
            for u, err in ex.map(check_url, part):
                if err:
                    sec['روابط خارجية لا تعمل'].append(f'{u} ({err}) في {len(ext[u])} صفحة، منها `{sorted(ext[u])[0]}`')
    notes.insert(0, f'{len(pages)} صفحة')

    by_miss = collections.defaultdict(list)
    for f, m in seo:
        by_miss[', '.join(m)].append(f)
    for m, fs in sorted(by_miss.items(), key=lambda x: -len(x[1])):
        sec['السيو'].append(f'ينقصها {m}: {len(fs)} صفحة، مثل `{fs[0]}`')
    for name, dic in (('عنوان', titles), ('وصف', descs)):
        dup = [(k, v) for k, v in dic.items() if len(v) > 1]
        dup.sort(key=lambda x: -len(x[1]))
        for (lg, txt), fs in dup[:10]:
            sec['السيو'].append(f'{name} مكرر في {len(fs)} صفحات ({lg}): «{txt[:60]}» مثل `{fs[0]}` و`{fs[1]}`')
        if len(dup) > 10:
            sec['السيو'].append(f'و{len(dup) - 10} {name} مكرر غيرها')

    n = sum(len(v) for v in sec.values())
    out = ['## الفحص الشهري لموقع ترتيل', '', '✅ لا مشكلات' if not n else f'❌ {n} ملاحظة', '']
    for k, v in sec.items():
        if v:
            out += [f'### {k} ({len(v)})'] + ['- ' + x for x in v] + ['']
    out += ['<sub>' + ' · '.join(notes) + '</sub>']
    text = '\n'.join(out) + '\n'
    print(text)
    if a.report:
        open(a.report, 'w', encoding='utf-8').write(text)
    sys.exit(1 if n else 0)


if __name__ == '__main__':
    main()
