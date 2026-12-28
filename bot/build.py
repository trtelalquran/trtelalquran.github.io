#!/usr/bin/env python3
"""يبني bot/i18n/<لغة>.json لصفحة شرح البوت (2026-12-29) من i18n/bot_page.json، وأسماء الأزرار من i18n/bot.json، والسور والقرّاء من app/i18n.json.
التشغيل من جذر المستودع: python3 bot/build.py"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = lambda p: json.load(open(os.path.join(ROOT, p), encoding='utf-8'))
T, B, A = J('i18n/bot_page.json'), J('i18n/bot.json'), J('app/i18n.json')
AR = {2: 'البقرة', 18: 'الكهف', 36: 'يس', 44: 'الدخان', 67: 'الملك'}
MQ, HD = 'د. ماهر بن حمد المعيقلي', 'د. علي بن عبدالرحمن الحذيفي'
sig = lambda s: sorted(re.findall(r'\{\w+\}|</?\w+>', s))
os.makedirs(os.path.join(ROOT, 'bot', 'i18n'), exist_ok=True)
for l, t in T.items():
    bad = [k for k in T['ar'] if sig(t.get(k, '')) != sig(T['ar'][k]) or not t.get(k)] + [k for k in t if k not in T['ar']]
    if bad: raise SystemExit(f'{l}: {bad}')
    b, v = B[l], A.get(l)
    s = lambda n: v['s'][n - 1] if v else AR[n]
    r = lambda n: v['rec'].get(n, n) if v else n
    name = lambda n: s(n) if v else 'سورة ' + s(n)
    out = {k: re.sub(r'\{(\w+)\}', lambda m: b[{'stop': 'w_stop', 'done': 'w_done'}.get(m[1], m[1])], x) for k, x in t.items()}
    last = lambda n: r(n).split(' ')[-1]
    out.update(privacy=b['privacy'] + ('' if l in ('zh', 'ja') else ' ') + b['ch_priv'] + ('' if l in ('zh', 'ja') else ' ') + b['lang_priv'], cbtn=b['ch_btn'], site=b['site'], wird=b['wird'], done=b['w_done'], share=b['share'], who=b['who'].replace('{s}', s(18)),
               mq=r(MQ), hd=r(HD), n18=name(18), n36=name(36), n67=name(67), x18=s(18), xs=f'{s(18)} {last(MQ)}', x1=s(36), x2=last(HD), x3=f'{s(2)} 255', x4=f'{s(44)} 1444',
               start=re.search(r'[«“„”"‘「](?:\s|\u00a0|\u202f)?(.+?)(?:\s|\u00a0|\u202f)?[»”“"’」]', t['s1p'])[1])
    json.dump(out, open(os.path.join(ROOT, 'bot', 'i18n', l + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('bot/i18n:', len(T), 'لغة')
