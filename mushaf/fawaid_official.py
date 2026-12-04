#!/usr/bin/env python3
"""يستخرج «من فوائد الآيات» في «المختصر في تفسير القرآن الكريم» من قاعدة مركز تفسير الرسمية
(quran.db من huggingface.co/datasets/tafsircenter/tafsir-mcp-data، رخصة CC BY 4.0، جدول mokhtasar_fawaed)
إلى mushaf/f/{صفحة}.json: قائمة نصوص فوائد الصفحة بترتيبها في القاعدة، كما هي (تُحذف علامة «• » في أولها فقط لأنها تنسيق).
usage: fawaid_official.py quran.db"""
import json, os, sqlite3, sys
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'f')
os.makedirs(out, exist_ok=True)
db = sqlite3.connect(sys.argv[1])
rows = db.execute('SELECT page, content FROM mokhtasar_fawaed ORDER BY rowid').fetchall()
by = {}
for p, t in rows:
    t = (t or '').strip()
    if t.startswith('•'): t = t[1:].strip()
    if t: by.setdefault(int(p), []).append(t)
assert set(by) <= set(range(1, 605)), sorted(set(by) - set(range(1, 605)))
for p, l in by.items():
    json.dump(l, open(f'{out}/{p}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('rows', len(rows), 'pages', len(by), 'missing', [p for p in range(1, 605) if p not in by])
