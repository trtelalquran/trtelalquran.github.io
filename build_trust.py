#!/usr/bin/env python3
"""نصوص صفحة الثقة trust.html والمشغّل المضمَّن embed/ (2026-12-20).
المصدر i18n/trust.json ({code: {key: text}}، تترجمه ai-translate ثم مراجع ثانٍ)، والناتج i18n/trust/<code>.json
لكل لغة من لغات الموقع (الناقص يؤخذ من الإنجليزية)، فتجلب الصفحة لغتها وحدها. العربية مكتوبة داخل الصفحات نفسها.
التشغيل: python build_trust.py"""
import glob, json, os
ROOT = os.path.dirname(os.path.abspath(__file__))
T = json.load(open(os.path.join(ROOT, 'i18n', 'trust.json'), encoding='utf-8'))
codes = sorted(os.path.basename(f)[:-5] for f in glob.glob(os.path.join(ROOT, 'i18n', 'src', '*.json'))
               if not os.path.basename(f).startswith('_'))
out = os.path.join(ROOT, 'i18n', 'trust')
os.makedirs(out, exist_ok=True)
en = T['en']
for c in codes + ['ar']:
    d = {k: T.get(c, {}).get(k) or v for k, v in (T['ar'] if c == 'ar' else en).items()}
    s = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    p = os.path.join(out, c + '.json')
    if not os.path.exists(p) or open(p, encoding='utf-8').read() != s:
        open(p, 'w', encoding='utf-8', newline='\n').write(s)
print('i18n/trust:', len(codes) + 1, 'لغة،', sum(1 for c in codes if c in T), 'مترجمة')
