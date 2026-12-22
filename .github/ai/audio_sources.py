# -*- coding: utf-8 -*-
"""فحص app/audio-sources.json (2026-12-22): مصادر الصوت التي تقرؤها التطبيقات المستقلة عند التشغيل.
خطأ فيه يصل كل التطبيقات، فتُفحص الصيغة، ثم يُطلب ملف فعلي من كل مصدر (إلا مع links=False).
التشغيل: python .github/ai/audio_sources.py [--no-links]"""
import json, re, sys, urllib.request

FILE = 'app/audio-sources.json'
NEED = {'everyayah': {'folder', 's', 'a'}, 'maani': {'slug', 'iso', 's'}}  # المتغيرات التي لا يكون الرابط فريدًا بدونها


def shape(d):
    """مشكلات الصيغة، وقائمة (الاسم، الرابط، قيم المثال) للفحص الفعلي."""
    bad, urls = [], []
    if d.get('v') != 1:
        bad.append('v يجب أن يكون 1 (غيره تتجاهله التطبيقات المثبتة)')
    for name, need in NEED.items():
        s = (d.get('sets') or {}).get(name)
        if not s:
            bad.append(f'المجموعة {name} ناقصة')
            continue
        key = 'folder' if 'folder' in need else 'slug'
        lists = [(name, s.get('urls'), s['sample'])] + [(f'{name}/{k}', v, {**s['sample'], key: k}) for k, v in (s.get('only') or {}).items()]
        for where, lst, sample in lists:
            if not isinstance(lst, list) or not lst or not all(isinstance(u, str) for u in lst):
                bad.append(f'{where}: لا روابط')
                continue
            for u in lst:
                have = {'slug' if name == 'maani' and v == 'slugdash' else v for v in re.findall(r'\{(\w+)\}', u)}  # slugdash: slug بشرطات (أسماء عناصر الأرشيف)
                if not u.startswith('https://'):
                    bad.append(f'{where}: ليس https: {u}')
                if have - need or (need - have - ({key} if '/' in where else set())):
                    bad.append(f'{where}: متغيرات الرابط يجب أن تكون {sorted(need)}: {u}')
                    continue
                urls.append((where, u, sample))
    return bad, urls


def check(links=True):
    try:
        with open(FILE, encoding='utf-8') as f:
            bad, urls = shape(json.load(f))
    except (ValueError, KeyError, AttributeError, TypeError) as e:
        return [f'{FILE}: صيغة غير صالحة ({type(e).__name__}: {e})']
    for where, u, sample in urls if links else []:
        u = re.sub(r'\{(\w+)\}', lambda m: sample['slug'].replace('_', '-') if m[1] == 'slugdash' else sample[m[1]], u)
        try:
            r = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 TrtelPrepublish/1.0', 'Range': 'bytes=0-1023'})
            with urllib.request.urlopen(r, timeout=25) as f:
                if not f.headers.get('Content-Type', '').startswith('audio/'):
                    bad.append(f'{where}: ليس ملف صوت: {u}')
        except Exception as e:
            bad.append(f'{where}: لا يعمل: {u} ({e})')
    return [f'{FILE}: {b}' for b in bad]


if __name__ == '__main__':
    p = check('--no-links' not in sys.argv)
    print('\n'.join(p) or 'سليم')
    sys.exit(1 if p else 0)
