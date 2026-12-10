# -*- coding: utf-8 -*-
"""نصوص أذكار الصباح والمساء (أيوب 2026-12-10، ترجمة بالمعنى ثم مراجعة ثانية مستقلة): من adhkar/i18n_sm.json إلى قسم t
في i18n/src/<code>.json بعد مفتاح adMean، ثم يُشغَّل build_seo_pages.py. ntAdh وntAdhD تكتبهما prayer/i18n_prayer.py (pr_*).
التشغيل: python adhkar/i18n_sm.py"""
import json, os, re
H = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(H, '..', 'i18n', 'src')
T = json.load(open(os.path.join(H, 'i18n_sm.json'), encoding='utf-8'))
K = ['adMor', 'adEve', 'adNow', 'adOk', 'adSkip', 'adTapR', 'adFin', 'adAgain']
for code, row in T.items():
    p = os.path.join(D, code + '.json'); s = open(p, encoding='utf-8').read()
    s = re.sub(r',\s*"(?:' + '|'.join(K) + r')": "(?:[^"\\]|\\.)*"', '', s)   # إعادة التشغيل تستبدل ولا تكرر
    m = re.search(r'"adMean": "(?:[^"\\]|\\.)*"', s); assert m, code
    add = ''.join(', ' + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(row[k], ensure_ascii=False) for k in K)
    s = s[:m.end()] + add + s[m.end():]; json.loads(s)
    open(p, 'w', encoding='utf-8').write(s)
print(len(T), 'languages')
