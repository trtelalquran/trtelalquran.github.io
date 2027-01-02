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
# نصوص ودجتي أوقات الصلاة وآية اليوم (embed/prayer.html وembed/ayah.html، 2027-01-02) مأخوذة مما سبقت ترجمته في الموقع
AR = {'pT': 'أوقات الصلاة', 'wCity': 'المدينة', 'wSearch': 'ابحث عن مدينتك', 'wLeft': 'بقي {t}', 'w_fajr': 'الفجر', 'w_dhuhr': 'الظهر', 'w_asr': 'العصر', 'w_maghrib': 'المغرب', 'w_isha': 'العشاء'}
PR = {'pT': 'pr_h', 'wCity': 'pr_city', 'wSearch': 'pr_search', 'wLeft': 'pr_left', 'w_fajr': 'pr_fajr', 'w_dhuhr': 'pr_dhuhr', 'w_asr': 'pr_asrN', 'w_maghrib': 'pr_maghrib', 'w_isha': 'pr_isha'}
RAM = json.load(open(os.path.join(ROOT, 'prayer', 'i18n_ramadan.json'), encoding='utf-8'))
def widgets(c):
    if c == 'ar': return {**AR, 'yT': RAM['ar']['dV']}
    t = json.load(open(os.path.join(ROOT, 'i18n', 'src', c + '.json'), encoding='utf-8'))['t']
    return {**{k: t[v] for k, v in PR.items()}, 'yT': RAM.get(c, RAM['en'])['dV']}
for c in codes + ['ar']:
    d = {k: T.get(c, {}).get(k) or v for k, v in (T['ar'] if c == 'ar' else en).items()}
    d.update(widgets(c))
    s = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    p = os.path.join(out, c + '.json')
    if not os.path.exists(p) or open(p, encoding='utf-8').read() != s:
        open(p, 'w', encoding='utf-8', newline='\n').write(s)
print('i18n/trust:', len(codes) + 1, 'لغة،', sum(1 for c in codes if c in T), 'مترجمة')
