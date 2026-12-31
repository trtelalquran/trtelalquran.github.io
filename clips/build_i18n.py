#!/usr/bin/env python3
"""يبني clips/i18n/<لغة>.json (2026-12-31) من نصوص i18n/clips.json وأسماء السور المعتمدة في maani/i18n. التشغيل من جذر المستودع: python3 clips/build_i18n.py"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = lambda p: json.load(open(os.path.join(ROOT, p), encoding='utf-8'))
T, holes = J('i18n/clips.json'), lambda s: sorted(re.findall(r'\{\w\}', s))
os.makedirs(os.path.join(ROOT, 'clips/i18n'), exist_ok=True)
for l in ['ar'] + sorted(f[:-5] for f in os.listdir(os.path.join(ROOT, 'i18n', 'src')) if not f.startswith('_')):
    t = T[l] if l == 'ar' else {**T['en'], **T.get(l, {})}   # ما لم يُترجم بعد يظهر بالإنجليزية
    bad = [k for k in T['ar'] if holes(t[k]) != holes(T['ar'][k])]
    s = J(f'maani/i18n/{l}.json')['n']
    if bad or len(s) != 114: raise SystemExit(f'{l}: {bad}')
    json.dump({'l': l, 't': t, 's': s}, open(os.path.join(ROOT, f'clips/i18n/{l}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
