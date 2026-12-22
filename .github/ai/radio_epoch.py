# -*- coding: utf-8 -*-
"""ضبط epoch في playlist.json بعد تغيير المدد أو القائمة (2026-12-22).

البث المباشر يكمل تلاواته بالترتيب ولا يقفز، أما الموقع والتطبيق فيحسبان «يُتلى الآن» من epoch ومجموع المدد.
فأي تعديل في المدد بلا ضبط epoch يزيح الجدول كله عن البث (حدث 2026-12-21: تأخر الاسم نحو 4 دقائق).

python .github/ai/radio_epoch.py --write            يضبط epoch ليبقى الموضع الجاري الآن كما هو في الفرع الأساسي
python .github/ai/radio_epoch.py --shift 234        يقدّم الجدول 234 ثانية (إن قيس فرق عن البث الفعلي)
وprepublish.py يستدعي check() مع كل طلب دمج.
"""
import argparse, datetime as dt, json, re, subprocess, time

FILE = 'playlist.json'
TOLERANCE = 5  # ثوانٍ


def epoch_s(p):
    return dt.datetime.fromisoformat(p['epoch'].replace('Z', '+00:00')).timestamp()


def live(p, now):
    pos = (now - epoch_s(p)) % sum(i['d'] for i in p['items'])
    for k, it in enumerate(p['items']):
        if pos < it['d']:
            return k, pos
        pos -= it['d']


def drift(old, new, now=None):
    """كم ثانية تقدّم (+) أو تأخر (-) الجدول الجديد عن القديم عند التلاوة الجارية الآن. None إن لم توجد في الجديد."""
    now = now or time.time()
    k, off = live(old, now)
    total = sum(i['d'] for i in new['items'])
    pos, start, best = (now - epoch_s(new)) % total, 0, None
    for it in new['items']:
        if it['u'] == old['items'][k]['u']:
            g = (pos - start - off + total / 2) % total - total / 2
            if best is None or abs(g) < abs(best):
                best = g
        start += it['d']
    return best


def base_playlist(base):
    r = subprocess.run(['git', 'show', f'{base}:{FILE}'], capture_output=True)
    return json.loads(r.stdout.decode('utf-8')) if r.returncode == 0 else None


def check(base):
    """نص المشكلة أو None. تغيير epoch وحده مقصود فلا يُفحص."""
    old = base_playlist(base)
    with open(FILE, encoding='utf-8') as f:
        new = json.load(f)
    key = lambda p: [(i['u'], i['d']) for i in p['items']]
    if not old or key(old) == key(new):
        return None
    g = drift(old, new)
    if g is not None and abs(g) <= TOLERANCE:
        return None
    how = 'التلاوة الجارية غير موجودة في القائمة الجديدة' if g is None else f'الجدول ينزاح {abs(round(g))} ثانية عن البث'
    return f'{FILE}: {how}. شغّل `python .github/ai/radio_epoch.py --write` ثم أعد الدفع'


def shift(seconds):
    with open(FILE, encoding='utf-8', newline='') as f:
        text = f.read()
    old = json.loads(text)['epoch']
    new = dt.datetime.fromtimestamp(round(epoch_s({'epoch': old}) - seconds), dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    with open(FILE, 'w', encoding='utf-8', newline='') as f:
        f.write(re.sub(r'("epoch":\s*")[^"]+', lambda m: m.group(1) + new, text, count=1))
    print(f'epoch: {old} -> {new}')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='origin/main')
    ap.add_argument('--write', action='store_true')
    ap.add_argument('--shift', type=float)
    a = ap.parse_args()
    if a.shift is not None:
        shift(a.shift)
    elif a.write:
        with open(FILE, encoding='utf-8') as f:
            g = drift(base_playlist(a.base), json.load(f))
        if g is None:
            raise SystemExit('التلاوة الجارية غير موجودة في القائمة الجديدة: أعد المحاولة بعد انتهائها، أو قِس الفرق واستعمل --shift')
        shift(-g)
    else:
        print(check(a.base) or 'الجدول متطابق مع البث')
