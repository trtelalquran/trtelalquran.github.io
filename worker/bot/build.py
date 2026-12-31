# -*- coding: utf-8 -*-
"""يبني worker/bot/data.json لبوت تليجرام من app/catalog.json وplaylist.json وapp/i18n.json وi18n/bot.json (2026-12-28).
يُشغَّل قبل النشر (bot-worker.yml) فلا يُحفظ الناتج في المستودع. الاستعمال: python3 worker/bot/build.py"""
import json, os, re, urllib.parse
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
rd = lambda p: json.load(open(os.path.join(ROOT, p), encoding='utf-8'))


def fnv(s):
    """بصمة قصيرة ثابتة (FNV-1a 32 على UTF-8)، ونظيرتها في search.js."""
    h = 0x811c9dc5
    for b in s.encode('utf-8'):
        h = ((h ^ b) * 0x01000193) & 0xffffffff
    return '%08x' % h


cat, app, texts = rd('app/catalog.json'), rd('app/i18n.json'), rd('i18n/bot.json')
guide = {c: v['help'] for c, v in rd('i18n/bot_page.json').items()}  # اسم زر صفحة الشرح
playlist = {}
for i in rd('playlist.json')['items']:
    playlist.setdefault(urllib.parse.unquote(i['u'].split('/download/', 1)[1]), i)

mushaf = next(g for g in cat['sections'][0]['groups'] if len(g['items']) == 114)
AR = [i['t'].replace('سورة ', '', 1) for i in mushaf['items']]
NUM = {n: k + 1 for k, n in enumerate(AR)}
NAME = '|'.join(sorted(map(re.escape, AR), key=len, reverse=True))
AYAT = [int(x) for x in '7 286 200 176 120 165 206 75 129 109 123 111 43 52 99 128 111 110 98 135 112 78 118 64 77 227 93 88 69 60 34 30 73 54 45 83 182 88 75 85 54 53 89 59 37 35 38 29 18 45 60 49 62 55 78 96 29 22 24 13 14 11 11 18 12 12 30 52 52 44 28 28 20 56 40 31 50 40 46 42 29 19 36 25 22 17 19 26 30 20 15 21 11 8 8 19 5 8 8 11 11 8 3 9 5 4 7 3 6 3 5 4 5 6'.split()]
assert len(AYAT) == 114 and sum(AYAT) == 6236


def ranges(title):
    """مدى الآيات في العنوان: [[سورة، من، إلى]، …]."""
    m = re.search(r'من (%s) (\d+) إلى (%s) (\d+)' % (NAME, NAME), title)
    if m:
        a, b = NUM[m[1]], NUM[m[3]]
        return [[s, int(m[2]) if s == a else 1, int(m[4]) if s == b else AYAT[s - 1]] for s in range(a, b + 1)]
    out = []
    for m in re.finditer(r'(?:^|[،\s])(%s)(?: (\d+)(?:-(\d+))?)?(?=$|[،\s])' % NAME, title):
        s = NUM[m[1]]
        a = int(m[2]) if m[2] else 1
        b = int(m[3]) if m[3] else (a if m[2] else AYAT[s - 1])
        out.append([s, a, b])
    return out


# أسماء القرّاء في ملفات القناة قبل تصحيحها في الموقع (2026-12-31): بها وحدها تُطابَق الملفات المنشورة
CHANNEL = {'trtel-alquran-rayan-al-muhaisni': 'ريان المحيسني، محمد المحيسني', 'trtel-alquran-unknown-reciters': 'تلاوات متنوعة'}


def performer(p, r):
    return r if r == 'ياسر الدوسري' else CHANNEL.get(p.split('/')[0], r)


groups, items, ids, odd, perf = [], [], set(), [], {}
for sec in cat['sections']:
    for g in sec['groups']:
        gi = len(groups)
        year = re.search(r'(\d{4})', g['id']) if sec['id'] == 'tarawih' else None
        full = sec['id'] == 'mushaf' and len(g['items']) == 114
        groups.append({'id': g['id'], 'k': sec['id'][0], 't': g['t'], 's': g.get('s', ''), 'y': int(year[1]) if year else 0, 'full': full})
        for i in g['items']:
            base = i['t'].split(' - ')[0].replace('سورة ', '', 1)
            r = ranges(base)
            lead = int(re.search(r'/(\d{3})', i['p'])[1])
            sel = re.match(r'مختارات من (\d+) سورة', base)
            if sel:  # يُعرف منها أول موضع فقط
                a = int(re.search(r'/\d{3}-(\d{3})', i['p'])[1])
                r = [[lead, a, a]]
            elif not r or any(b > AYAT[s - 1] or a > b for s, a, b in r):
                odd.append((i['p'], r))
                r = r or [[lead, 1, AYAT[lead - 1]]]
            key = fnv(i['p'])
            assert key not in ids, 'بصمة مكررة ' + i['p']
            ids.add(key)
            p = playlist.get(i['p'])
            note = re.search(r'برواية [^/.]*?(?= - |\.mp3$)', i['p'])
            hij = re.search(r'\((\d{4})هـ\)', i['t'])
            who = i['t'].split(' - ', 1)[1] if ' - ' in i['t'] and g['id'] == 'reciter-misc' else ''
            items.append([key, gi, r, i['d'], i['p'], fnv(p['t'] + '|' + performer(i['p'], p['r'])) if p else '', note[0] if note else '', int(hij[1]) if hij else 0, who, int(sel[1]) if sel else 0, perf.setdefault(p['r'] if p else '', len(perf))])

langs = {}
for c, v in app.items():
    if c == '_fallback':
        continue
    langs[c] = {'s': v['s'], 'mushaf': v['ui']['mushaf'], 'rec': {k: n for k, n in v['rec'].items()}, 'x': {k: v['x'][k] for k in ('comma', 'ah', 'tarawih', 'haramain', 'incomplete', 'sel')}}
data = {'ar': AR, 'ayat': AYAT, 'groups': groups, 'items': items, 'perf': list(perf), 'langs': langs, 'fallback': app['_fallback'], 'texts': texts, 'guide': guide}
out = os.path.join(ROOT, 'worker', 'bot', 'data.json')
json.dump(data, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('groups', len(groups), 'items', len(items), 'in playlist', sum(1 for i in items if i[5]), 'KB', os.path.getsize(out) // 1024)
for o in odd:
    print('check title:', o)
