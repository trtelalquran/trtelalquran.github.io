#!/usr/bin/env python3
"""يكتب قسم partial في stations.json: المصاحف غير المكتملة (lists.json) بملفاتها ومددها من playlist.json (2026-12-13).

تدخل «إذاعة لكل الأئمة» مع المصاحف الكاملة بنفس الترتيب: الختمة k، السورة n يقرؤها المصدر (n+k) mod N،
وإن لم تكن عنده فأول مصدر بعده عنده السورة، وإن كانت مقسّمة على عدة ملفات تُذاع كلها بالترتيب.
نفس الخوارزمية في index.html (mkSrc) وbuild_stations_m3u.py وتطبيق أندرويد (Stations.kt).
يُعاد تشغيله بعد إضافة ملفات لمصحف غير مكتمل أو إضافة مصحف غير مكتمل جديد، ثم build_stations_m3u.py.
"""
import json, re, urllib.parse

S = json.load(open('stations.json', encoding='utf-8'))
L = json.load(open('lists.json', encoding='utf-8'))
P = json.load(open('playlist.json', encoding='utf-8'))
base = S['base']
out = []
for x in L.get('partial', []):
    col = x['page'].rstrip('/').split('/')[-1]
    if not col.startswith('trtel-alquran-'): continue
    pid = col[len('trtel-alquran-'):]
    seen, files, r = set(), [], ''
    for it in P['items']:
        u = it['u']
        if '/' + col + '/' not in u or u in seen: continue
        seen.add(u)
        f = urllib.parse.unquote(u.rsplit('/', 1)[1])
        m = re.match(r'(\d{3})', f)
        if not m or not it.get('d'): continue
        n = int(m.group(1))
        if not 1 <= n <= 114: continue
        a = re.search(r'(\d+)-\d+', it.get('t', ''))
        files.append((n, int(a.group(1)) if a else 0, f, int(it['d']), it.get('t', '')))
        r = r or it.get('r', '')
    files.sort(key=lambda z: (z[0], z[1], z[2]))
    if files: out.append({'id': pid, 'r': r, 'f': [[n, f, d, t] for n, _, f, d, t in files]})
S['partial'] = out
open('stations.json', 'w', encoding='utf-8', newline='\n').write(json.dumps(S, ensure_ascii=False, separators=(',', ':')))
print(len(out), 'partial mushafs,', sum(len(p['f']) for p in out), 'files')
