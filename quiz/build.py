#!/usr/bin/env python3
"""يبني quiz/bank.json (2027-01-02): الآيات التي تصلح لكل نوع من أسئلة «مسابقة ترتيل»، من mushaf/i وحدها. لا نص فيه، بل أرقام الآيات.
c أكمل الآية: [الآية، عدد الكلمات المحذوفة]، ولا تدخل آية يتكرر أولها في موضع آخر. u من أي سورة: آية لا يتكرر نصها. o الترتيب: أول ثلاث آيات متتالية قصيرة لا تتكرر. r القارئ.
التشغيل من الجذر: python3 quiz/build.py"""
import json, os, re
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = [json.load(open(f'{R}/mushaf/i/{s}.json', encoding='utf-8'))['v'] for s in range(1, 115)]
def flat(t): return re.sub(r'\s+', ' ', re.sub(r'[أإآٱ]', 'ا', re.sub(r'[\u064b-\u065f\u0670\u0640\u06d6-\u06ed]', '', t)).replace('ى', 'ي')).strip()
F = [[flat(t) for t in s] for s in T]
ALL = ' | '.join(' ' + t + ' ' for s in F for t in s)
once = lambda x: ALL.count(' ' + x + ' ') == 1
B = {k: {} for k in 'cuor'}
for i, s in enumerate(F):
    c, u, o, r = [], [], [], []
    for a, t in enumerate(s, 1):
        w = t.split(); n = len(w)
        if len(T[i][a - 1].split()) != n: raise SystemExit((i + 1, a))
        if 6 <= n <= 32:
            k = 2 if n < 10 else 3
            if once(' '.join(w[:-k])): c.append([a, k])
        if 5 <= n <= 28 and once(t): u.append(a)
        if 6 <= n <= 20: r.append(a)
        if a + 2 <= len(s) and all(3 <= len(x.split()) <= 11 and once(x) for x in s[a - 1:a + 2]): o.append(a)
    for k, v in zip('cuor', (c, u, o, r)):
        if v: B[k][i + 1] = v
json.dump(B, open(f'{R}/quiz/bank.json', 'w', encoding='utf-8', newline='\n'), separators=(',', ':'))
print('quiz:', {k: sum(map(len, v.values())) for k, v in B.items()}, os.path.getsize(f'{R}/quiz/bank.json') // 1024, 'KB')
