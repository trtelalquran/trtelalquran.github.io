#!/usr/bin/env python3
"""يولّد بيانات «محطات ترتيل» من مستودع الموقع (2026-12-28)، ولا يُعدَّل الناتج يدويًا:
  data/stations.json  المحطات وجداولها: كل عنصر [رقم المصدر، السورة، المدة، الملف، العنوان]، والأخيران لغير السورة الكاملة
  i18n/<لغة>.json     نصوص strings.json مع أسماء السور والقرّاء من ترجمات الموقع المعتمدة
الاستعمال من جذر الموقع: python3 stations/build.py [ملف القوائم للمراجعة.md]، ويُعاد بعد أي إضافة للمكتبة
يوقف البناء إن خالف رابط أي ملف روابط المكتبة، فلا تدخل محطة تلاوةٌ غير منشورة.
"""
import json, os, re, sys, urllib.parse
from math import gcd

W = OUT = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.dirname(W)
load = lambda *p: json.load(open(os.path.join(*p), encoding='utf8'))
MIN_HOURS = 15                       # أقل ما يكفي لمحطة قارئ
RUQYA = [1, 2, 112, 113, 114]        # الفاتحة والبقرة والمعوذات
JOINT = 'mushaf-abdulaziz-bin-saleh-and-al-jabarti'   # مصحف بصوت قارئين: في محطة المصحف فقط

ST, PL, MA = load(SITE, 'stations.json'), load(SITE, 'playlist.json'), load(SITE, 'maani/data/app.json')
SUR = json.loads('[' + re.search(r"const SURAH_AR = \[(.*?)\]", open(os.path.join(SITE, 'index.html'), encoding='utf8').read(), re.S).group(1).replace("'", '"') + ']')
assert len(SUR) == 114
BASE = ST['base']; norm = lambda u: urllib.parse.unquote(u)
KNOWN = {norm(l.strip()) for l in open(os.path.join(SITE, 'all-urls.txt'), encoding='utf8') if l.strip()} | {norm(i['u']) for i in PL['items']}

src, srcIx = [], {}
def source(id, r, y=0, t=''):
    if id not in srcIx:
        srcIx[id] = len(src); src.append({'p': id, 'r': r, **({'y': y} if y else {}), **({'t': t} if t else {})})
    return srcIx[id]

fname = lambda n: '%03d %s.mp3' % (n, SUR[n - 1])
def whole(m, tar=False):
    """مصحف كامل أو سنة تراويح: رقم السورة ← عنصرها"""
    i = source(m['id'], 'تراويح المسجد النبوي' if tar else m['r'], m['y'] if tar else 0, 'مصحف الحرمين' if m.get('t') == 'مصحف الحرمين' else '')
    sk, o, j = m.get('skip', []), {}, 0
    for n in range(1, 115):
        if n in sk: continue
        o[n] = [i, n, m['d'][j]]; j += 1
    return o

mush = [whole(m) for m in ST['mushaf']]
solo = [w for m, w in zip(ST['mushaf'], mush) if m['id'] != JOINT]

def tarawih():
    """ترتيب «إذاعة التراويح» في الموقع نفسه (mkSrc في index.html) وبالبداية نفسها، فيُسمع الشيء ذاته في الموقع وهنا"""
    ys = sorted(ST['tarawih'], key=lambda y: y['y']); h = -(-len(ys) // 2); o, w = ys[:h], ys[h:]
    def mix(L, m):
        while gcd(m, len(L)) > 1: m += 1
        return [L[i * m % len(L)] for i in range(len(L))]
    O, N2, A = mix(o, 7), mix(w, 5), []
    for i in range(h):
        A.append(O[i])
        if i < len(N2): A.append(N2[i])
    al = [whole(y, True) for y in A]; N = len(A); stp = 12
    while gcd(stp, N) > 1: stp += 1
    out = []
    for k in range(N):
        for n in range(1, 115):
            j = (n - 1 + stp * k) % N; it = al[j].get(n) or al[(j + 17) % N].get(n)
            if it: out.append(it)
    return out

def nabawi():
    """«تلاوات المسجد النبوي» كما في الموقع (mkSrc في index.html، «إذاعة لكل الأئمة») وبالبداية نفسها:
    الختمة k، السورة n من المصدر (n+k) mod N، وإن لم تكن عنده فأول مصدر بعده، والسورة المقسّمة تُذاع كلها"""
    al = [{n: [i] for n, i in m.items()} for m in mush]
    for p in ST.get('partial', []):
        i, by = source(p['id'], p['r']), {}
        for n, f, d, t in p['f']: by.setdefault(n, []).append([i, n, d] + ([] if f == fname(n) else [f, t]))
        al.append(by)
    N = len(al)
    return [it for k in range(N) for n in range(1, 115) for it in next((al[(n - 1 + k + q) % N][n] for q in range(N) if n in al[(n - 1 + k + q) % N]), [])]

def order(t, f):
    """موضع التلاوة في المصحف من عنوانها، وإلا فمن اسم الملف"""
    x = re.sub(r'^سورة\s+', '', t)
    for n in sorted(range(1, 115), key=lambda n: -len(SUR[n - 1])):
        s = SUR[n - 1]
        if x == s or x.startswith(s + ' '):
            m = re.match(r' (\d+)', x[len(s):]); return n, int(m.group(1)) if m else 1
    m = re.match(r'(\d{3})(?:-(\d{3}))?', f); return max(1, min(114, int(m.group(1)))), int(m.group(2) or 1)

def end(t, n, a):
    """آخر موضع تبلغه التلاوة، من آخر سورة في عنوانها"""
    x = re.sub(r'\s*\(.*?\)$', '', t).split('، ')[-1]; m = re.search(r'(\d+)-(\d+)$', x)
    k = order(x, '%03d' % n)[0]
    return max((k, int(m.group(2)) if m else 999), (n, a))

def rounds(rest):
    """ترتيب المصحف في جولات: ما يعيد موضعًا سُمع في الجولة ينتقل لجولة بعدها، فلا تتكرر السورة مرتين متتاليتين"""
    left, out = sorted(rest, key=lambda z: z[0]), []
    while left:
        at, later = (0, 0), []
        for z in left:
            if z[0][:2] > at: out.append(z[1]); at = z[2]
            else: later.append(z)
        left = later
    return out

def reciters():
    by = {}
    for i in PL['items']:
        if i['r'] != 'تراويح المسجد النبوي' and '، ' not in i['r']: by.setdefault(i['r'], {})[i['u']] = i
    out = []
    for r, x in by.items():
        full = [m for m in ST['mushaf'] if m['r'] == r]
        if any(m['id'] == JOINT for m in full) or sum(i['d'] for i in x.values()) < MIN_HOURS * 3600 or r == 'تلاوات متنوعة': continue
        items = []
        for m in full: items += whole(m).values()          # الختمة كاملة أولًا ثم بقية تلاواته بترتيب المصحف
        rest = []
        for u, i in x.items():
            id, f = norm(u)[len(BASE):].split('/', 1)
            if any(id == m['id'] for m in full): continue
            n, a = order(i['t'], f); rest.append(((n, a, f), [source(id, r), n, i['d']] + ([] if f == fname(n) else [f, i['t']]), end(i['t'], n, a)))
        out.append((r, len(full), items + rounds(rest)))
    return sorted(out, key=lambda z: -sum(i[2] for i in z[2]))

L = [{'id': 'nabawi', 'items': nabawi()},
     {'id': 'tarawih', 'items': tarawih()},
     {'id': 'mushaf', 'items': [i for m in mush for i in m.values()]},
     {'id': 'juz', 'items': [m[n] for m in solo for n in range(78, 115)]},
     {'id': 'ruqya', 'items': [m[n] for m in solo for n in RUQYA]}]
R = reciters()
for r, k, items in R: L.append({'id': next(src[i[0]]['p'].replace('mushaf-', '') for i in items), 'r': r, 'items': items})
assert len({s['id'] for s in L}) == len(L)

bad = 0
for s in L:
    for i in s['items']:
        u = BASE + src[i[0]]['p'] + '/' + (i[3] if len(i) > 3 else fname(i[1]))
        if u not in KNOWN or not i[2] > 0: bad += 1; print('ليس في المكتبة:', u, i[2])
if bad: sys.exit(1)

def m3u(p):
    """قائمة الموقع نفسها (build_stations_m3u.py): تطابقها يعني أن المسموع هنا هو المسموع في الصفحة الرئيسية"""
    return [norm(l.strip()) for l in open(os.path.join(SITE, 'lists', p), encoding='utf8') if l.startswith('http')]
for s, p in ((L[0], 'radio-mushaf.m3u'), (L[1], 'radio-tarawih.m3u')):
    if [BASE + src[i[0]]['p'] + '/' + (i[3] if len(i) > 3 else fname(i[1])) for i in s['items']] != m3u(p): sys.exit(s['id'] + ' لا تطابق ' + p + ': شغّل build_stations_m3u.py أولًا')

# نصوص من الموقع نفسه بكل لغاته، فلا تُترجم مرتين: المفتاح هنا ← مفتاحه في i18n/<لغة>.js، والعربي كما في index.html
SHARED = {'trtel': ('stTrt', 'إذاعة ترتيل'), 'trtelD': ('plRadio', 'الإذاعة: قرّاء متنوعون'), 'nabawi': ('stNab', 'تلاوات المسجد النبوي'), 'nabawiD': ('allImamsSub', 'كل سورة بقراءة إمام مختلف'),
          'tarawih': ('stTar', 'تراويح المسجد النبوي'), 'set': ('nvSet', 'الإعدادات'), 'full': ('fullScr', 'ملء الشاشة'), 'close': ('close', 'إغلاق')}

def save(p, o):
    os.makedirs(os.path.dirname(os.path.join(OUT, p)), exist_ok=True)
    with open(os.path.join(OUT, p), 'w', encoding='utf8') as f: json.dump(o, f, ensure_ascii=False, separators=(',', ':'))
tr = [{'slug': t['slug'], 'iso': t['iso'], 'native': t['native'], 'dur': t['dur'], **({'scale': t['scale']} if t.get('scale') else {})} for t in MA['translations']]
UI = load(W, 'strings.json')
NEED = set(UI['en']); LG = [l for l in UI if set(UI[l]) >= NEED]   # اللغة الناقصة لا تظهر في القائمة
native = lambda l: 'العربية' if l == 'ar' else load(SITE, 'i18n/src/%s.json' % l)['name']
VER = {l: re.search(r'i18n/%s\.js\?v=(\w+)' % l, open(os.path.join(SITE, l, 'index.html'), encoding='utf8').read()).group(1) for l in LG if l != 'ar'}   # نسخة نصوص الموقع كما في صفحاته، فتُؤخذ من ذاكرة المتصفح نفسها
save('data/stations.json', {'v': VER, 'langs': [[l, native(l)] for l in LG], 'epoch': ST['epoch'], 'sur': SUR, 'src': src, 'st': L, 'maani': {'epoch': MA['epoch'], 'urls': [MA['url']] + MA['mirrors'], 'tr': tr}})

for l in LG:
    s = dict(UI[l]); o = {'s': s}
    if l == 'ar': s.update({k: v[1] for k, v in SHARED.items()})
    if l != 'ar':
        j = open(os.path.join(SITE, 'i18n/%s.js' % l), encoding='utf8').read(); t = json.loads(j[j.index('window.TRL=') + 11:].strip().rstrip(';'))
        s.update({k: t['t'][v[0]] for k, v in SHARED.items()})
        o.update({'dir': t['dir'], 'n': t['s'], 'rec': t['rec'], 'x': t['x'], 'w': t['t']['surahW']})
    save('i18n/%s.json' % l, o)

h = lambda a: '%.1f' % (sum(i[2] for i in a) / 3600)
md = ['# قوائم محطات ترتيل للاعتماد', '', '| المحطة | المقاطع | الدورة بالساعات | المحتوى |', '|---|---|---|---|']
D = {**UI['ar'], **{k: v[1] for k, v in SHARED.items()}}
for s in L[:5]: md.append('| %s | %d | %s | %s |' % (D[s['id']], len(s['items']), h(s['items']), D[s['id'] + 'D']))
md += ['| %s | 13 لغة × 114 | %d إلى %d لكل لغة | %s |' % (D['maani'], min(sum(t['dur']) for t in tr) // 3600, max(sum(t['dur']) for t in tr) // 3600, D['maaniD']),
       '', '## محطات القرّاء (%d ساعة فأكثر)' % MIN_HOURS, '', '| القارئ | المقاطع | الساعات | الترتيب |', '|---|---|---|---|']
for r, k, a in R: md.append('| %s | %d | %s | %s |' % (r, len(a), h(a), ('ختمة كاملة' if k == 1 else 'ختمتان' if k == 2 else '%d ختمات' % k) + (' ثم بقية تلاواته' if len(a) > 114 * k else '') if k else 'تلاواته بترتيب المصحف'))
md += ['', '## القرّاء في محطة المصحف وجزء عمّ وسور الرقية بالترتيب', ''] + ['%d. %s%s' % (n + 1, m['r'], ' (مصحف الحرمين)' if m['t'] == 'مصحف الحرمين' else ' (في محطة المصحف فقط)' if m['id'] == JOINT else '') for n, m in enumerate(ST['mushaf'])]
if len(sys.argv) > 1: open(sys.argv[1], 'w', encoding='utf8').write('\n'.join(md) + '\n')
print(len(L) + 1, 'محطة،', os.path.getsize(os.path.join(OUT, 'data/stations.json')) // 1000, 'ك.ب')
