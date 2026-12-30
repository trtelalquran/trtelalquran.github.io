#!/usr/bin/env python3
"""يبني clips/list.json وverses.json (نص الآيات مرة واحدة) وصور clips/t (2026-12-28) من فهرس القناة ونص Tanzil.
(data.json بصيغته القديمة باقٍ لنسخ الصفحة المحفوظة عند الزوار، ولا يُحدَّث)
التشغيل من جذر المستودع: python3 clips/build.py <مجلد الفهرس> <simple-min.txt>
لا يدخل إلا مقطع خلفيته سليمة في الفحصين (rights وrecheck)، أو سليم في فحص الأقدم (older.json)، أو من نقل الصلاة (قرار المالك 2026-12-31).
ما عليه حقوق أو منع أو استُبعد بالفرز لا يدخل. ونصه مطابق للمصحف، وله صورة، وأقل من دقيقة، وغير مكرر."""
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
OLD = json.load(open(os.path.join(SRC, 'older.json'), encoding='utf-8'))
def allowed(x):
    o, r = OLD.get(str(x['id'])), RE.get(str(x['id'])) or {}
    if r.get('excluded_reason') == 'screened': return False
    if o: return o['status'] == 'ok' or o['status'] == 'unknown' and o['kind'] in ('prayer', 'imam')
    return x['rights'] == 'ok' and r.get('recheck') == 'ok'
rows, verses, missing = [], {}, 0
for x in json.load(open(os.path.join(SRC, 'index.json'), encoding='utf-8')):
    if not (allowed(x) and x['text_check'] == 'match' and x['duration'] < 60 and not x['duplicate_of']): continue
    img = os.path.join(SRC, 'thumbs', f"{x['id']}.webp")
    if not os.path.exists(img): missing += 1; continue
    s, a, b = x['surah_no'], x['ayah_from'], x['ayah_to']
    r = {'i': x['id'], 's': s, 'a': a, 'b': b, 'd': round(x['duration'])}
    for n in range(a, b + 1): verses[f'{s}:{n}'] = Q[s, n]
    if x['size'] < WEB_MAX: r['w'] = 1
    if x['reciter']: r['r'] = x['reciter']
    rows.append(r)
    shutil.copyfile(img, os.path.join(OUT, 't', f"{x['id']}.webp"))
keep = {f"{r['i']}.webp" for r in rows}
for f in os.listdir(os.path.join(OUT, 't')):
    if f not in keep: os.remove(os.path.join(OUT, 't', f))
from PIL import Image, ImageDraw
W, H = 400, 711
mark = Image.new('RGBA', (W * 2, H * 2))   # علامة التشغيل، بضعف المقاس لتنعم الحواف
d = ImageDraw.Draw(mark)
d.ellipse((W - 120, H - 120, W + 120, H + 120), fill=(0, 0, 0, 170))
d.polygon([(W - 38, H - 62), (W - 38, H + 62), (W + 68, H)], fill=(255, 255, 255, 255))
mark = mark.resize((W, H), Image.LANCZOS)
def share_image(p):
    im = Image.open(p).convert('RGBA').resize((W, H), Image.LANCZOS)
    return Image.alpha_composite(im, mark).convert('RGB')
os.makedirs(os.path.join(OUT, 'j'), exist_ok=True)   # صور معاينة روابط المشاركة: JPEG لأن بعض التطبيقات لا تعرض WebP
for r in rows:
    j = os.path.join(OUT, 'j', f"{r['i']}.jpg")
    if not os.path.exists(j): share_image(os.path.join(OUT, 't', f"{r['i']}.webp")).save(j, quality=38, optimize=True, progressive=True)
for f in os.listdir(os.path.join(OUT, 'j')):
    if f[:-4] + '.webp' not in keep: os.remove(os.path.join(OUT, 'j', f))
rows.sort(key=lambda r: -r['i'])
json.dump(rows, open(os.path.join(OUT, 'list.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump(verses, open(os.path.join(OUT, 'verses.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('بلا صورة:', missing, 'clips:', len(rows), 'في الصفحة:', sum('w' in r for r in rows))
