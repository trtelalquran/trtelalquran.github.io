"""دوال مشتركة لبناء ملفات اللغات للمواقع الجديدة (2027-01-02): cards وtarawih."""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QTR = os.environ.get('QURAN_TR') or os.path.join(os.path.dirname(ROOT), 'quran-tr')
_m = {}
def J(p, root=ROOT):
    k = os.path.join(root, p)
    if k not in _m: _m[k] = json.load(open(k, encoding='utf-8'))
    return _m[k]
LANGS = ['ar'] + sorted(f[:-5] for f in os.listdir(os.path.join(ROOT, 'i18n', 'src')) if not f.startswith('_'))
AR_REC = ['محمود خليل الحصري', 'الحصري (المصحف المعلّم)', 'محمد صديق المنشاوي', 'مشاري راشد العفاسي', 'عبدالرحمن السديس', 'سعود الشريم', 'محمد أيوب']
EN_REC = ['Mahmoud Khalil Al-Husary', 'Al-Husary (Teaching)', 'Muhammad Siddiq Al-Minshawi', 'Mishary Rashid Alafasy', 'Abdurrahman As-Sudais', 'Saud Ash-Shuraym', 'Muhammad Ayyoub']
holes = lambda s: sorted(re.findall(r'\{\w\}', s))
def surahs(l):
    n = J(f'maani/i18n/{l}.json')['n']; assert len(n) == 114, l
    return n
def dig(d, path):
    for k in path.split('.') if path not in d else [path]: d = d[k]
    return d
def texts(src, reuse, l):
    """نصوص الموقع نفسه، وما لم يُترجم منها يظهر بالإنجليزية، ثم المأخوذ من مواقع أخرى. reuse: {مفتاح: (ملف أو مجلد، المسار[، العربية])}"""
    S = J(src); t = dict(S['ar']) if l == 'ar' else {**S['en'], **S.get(l, {})}
    bad = [k for k in S['ar'] if k not in t or holes(t[k]) != holes(S['ar'][k])] + [k for k in t if k not in S['ar']]
    if bad: raise SystemExit(f'{src} {l}: {bad}')
    for k, (f, p, *ar) in reuse.items():
        v = ar[0] if ar and l == 'ar' else dig(J(f'{f}/{l}.json') if os.path.isdir(os.path.join(ROOT, f)) else J(f)[l], p)
        assert isinstance(v, str) and v, (l, k); t[k] = v
    return t
def mean(l):
    """الترجمة المعتمدة للغة: مفتاحها واسمها واتجاهها (الإصدار تقرؤه الصفحة من الفهرس)."""
    k = J('select.json', QTR)[l]['tr']; m = J('index.json', QTR)[k]
    return {'k': k, 'n': m['title'], 'd': m.get('direction') or 'ltr', 'l': m.get('language_iso_code') or l}
def save(p, o):
    p = os.path.join(ROOT, p); os.makedirs(os.path.dirname(p), exist_ok=True)
    s = json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    if not os.path.exists(p) or open(p, encoding='utf-8').read() != s: open(p, 'w', encoding='utf-8', newline='\n').write(s)
