#!/usr/bin/env python3
"""يبني clips/data.json وصور clips/t (2026-12-28) من فهرس القناة ونص Tanzil.
التشغيل من جذر المستودع: python3 clips/build.py <مجلد الفهرس> <simple-min.txt>
لا يدخل إلا مقطع خلفيته سليمة في الفحصين (rights وrecheck) وغير مبعدة لاحقًا، ونصه مطابق للمصحف، وله صورة، وأقل من دقيقة، وغير مكرر."""
import json, os, shutil, sys
SRC, TANZIL = sys.argv[1:3]
OUT = os.path.dirname(os.path.abspath(__file__))
WEB_MAX = 15 * 1024 * 1024  # أكبر من هذا لا يعرضه تليجرام خارج تطبيقه (قيس على 2,794 منشورًا 2026-12-28)
Q = {}
for l in open(TANZIL, encoding='utf-8'):
    p = l.rstrip('\n').split('|')
    if len(p) == 3: Q[int(p[0]), int(p[1])] = p[2]
BASM = Q[1, 1] + ' '
for k in Q:  # البسملة في أول السورة ليست من آيتها الأولى
    if k[1] == 1 and k[0] != 1 and Q[k].startswith(BASM): Q[k] = Q[k][len(BASM):]
RE = json.load(open(os.path.join(SRC, 'recheck.json'), encoding='utf-8'))
rows = []
for x in json.load(open(os.path.join(SRC, 'index.json'), encoding='utf-8')):
    if not (x['rights'] == 'ok' and (RE.get(str(x['id'])) or {}).get('recheck') == 'ok' and 'أُبعدت' not in x['rights_reason'] + RE[str(x['id'])]['reason'] and x['text_check'] == 'match' and x['thumb'] and x['duration'] < 60 and not x['duplicate_of']): continue
    s, a, b = x['surah_no'], x['ayah_from'], x['ayah_to']
    r = {'i': x['id'], 's': s, 'a': a, 'b': b, 'd': round(x['duration']), 't': [Q[s, n] for n in range(a, b + 1)]}
    if x['size'] < WEB_MAX: r['w'] = 1
    if x['reciter']: r['r'] = x['reciter']
    rows.append(r)
    shutil.copyfile(os.path.join(SRC, x['thumb']), os.path.join(OUT, 't', f"{x['id']}.webp"))
keep = {f"{r['i']}.webp" for r in rows}
for f in os.listdir(os.path.join(OUT, 't')):
    if f not in keep: os.remove(os.path.join(OUT, 't', f))
rows.sort(key=lambda r: -r['i'])
json.dump(rows, open(os.path.join(OUT, 'data.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('clips:', len(rows), 'في الصفحة:', sum('w' in r for r in rows))
