#!/usr/bin/env python3
"""بيانات ترتيل المفتوحة (2026-12-28): يبني data/v1/ من app/catalog.json، ويقرؤها المطورون (developers.html) والموصل (worker-mcp).

يستدعيه build_app_catalog.py بعد كل تحديث للفهرس. ووحده:  python3 build_open_data.py   (و--check يفحص المنشور بلا كتابة)
قواعد v1: لا يُحذف حقل ولا يتغيّر معناه، والمعرّفات ثابتة (معرّف التلاوة من مسار ملفها، ومعرّف القارئ يُحفظ من البناء السابق).
لا يُنشر هنا رابط cdn ولا EveryAyah ولا نص آية (قرار المالك). ترتيب المصادر في AUDIO_BASES وحده: لو ثقل الحمل على السيرفر يُقدَّم الأرشيف.
"""
import csv, glob, hashlib, io, json, os, re, subprocess, sys, unicodedata, urllib.parse

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'data', 'v1')
SITE = 'https://trtel.vip'
AUDIO_BASES = ['https://files.trtel.vip/a/', 'https://archive.org/download/']
RADIO = [('https://radio.trtel.vip/aac', 'aac'), ('https://radio.trtel.vip', 'mp3'),
         ('https://live.trtel.vip/live-aac', 'aac'), ('https://live.trtel.vip/live', 'mp3')]
VARIOUS = 'تلاوات متنوعة'          # تسجيلات لم يُعرف قارئها
KIND = {'mushaf': 'mushaf', 'tarawih': 'tarawih', 'reciters': 'recitation'}
STYLE = {'المصحف المرتل': 'Recited Mushaf', 'مصحف الحرمين': 'Haramain Mushaf', 'مصحف غير مكتمل': 'Incomplete Mushaf'}
RIWAYA = {'خلف عن حمزة': 'Khalaf from Hamzah', 'السوسي عن أبي عمرو': 'As-Susi from Abu Amr',
          'ابن وردان عن أبي جعفر': 'Ibn Wardan from Abu Jafar', 'الدوري عن الكسائي': 'Ad-Duri from Al-Kisai'}
FORBIDDEN = ('cdn.trtel.vip', 'everyayah')


def load(p):
    with open(os.path.join(ROOT, p), encoding='utf-8') as f:
        return json.load(f)


def slugify(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower().replace('dr. ', '').replace('prof. ', '').replace('&', 'and')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


META = load('mushaf/meta.json')['surahs']
EN = load('app/i18n.json')['en']
NUM = {m[0]: i + 1 for i, m in enumerate(META)}
NAMES = '|'.join(sorted(map(re.escape, NUM), key=len, reverse=True))


def parse(title, path):
    """عنوان الفهرس ← أجزاء محددة، أو بداية ونهاية فقط. لا يُخمَّن ما ليس في العنوان."""
    r = {'segments': [], 'start': None, 'end': None, 'partial': '(جزء)' in path, 'year_h': None}
    y = re.search(r'\((\d{4})هـ\)', title)
    if y:
        r['year_h'] = int(y.group(1))
    t = re.sub(r'\s*\(\d{4}هـ\)', '', title).strip()
    pt = lambda s, a: {'surah': NUM[s], 'ayah': int(a)}
    m = re.match(rf'من ({NAMES}) (\d+) إلى ({NAMES}) (\d+)', t)
    if m:
        r['start'], r['end'] = pt(m[1], m[2]), pt(m[3], m[4])
        return r, 'range'
    m = re.match(rf'مختارات من (\d+) سورة - أولها ({NAMES}) (\d+)', t)
    if m:
        r['start'] = pt(m[2], m[3])
        return r, 'selection:' + m[1]
    t = re.sub(r'^سورة ', '', t).split(' - ')[0]
    for part in t.split('، '):
        m = re.fullmatch(rf'({NAMES})(?: (\d+)(?:-(\d+))?)?', part)
        if not m:
            raise SystemExit(f'عنوان غير مفهوم: {title} | {path}')
        n = NUM[m[1]]
        a, b = (int(m[2]), int(m[3] or m[2])) if m[2] else (1, META[n - 1][2])
        if not 1 <= a <= b <= META[n - 1][2]:
            raise SystemExit(f'آيات خارج السورة: {title} | {path}')
        # ملف «(جزء)» لا يُعرف مداه: السورة فقط بلا أرقام آيات
        r['segments'].append({'surah': n, 'from': None if r['partial'] else a, 'to': None if r['partial'] else b})
    r['start'] = {'surah': r['segments'][0]['surah'], 'ayah': r['segments'][0]['from']}
    r['end'] = {'surah': r['segments'][-1]['surah'], 'ayah': r['segments'][-1]['to']}
    return r, 'exact'


def titles(r, how):
    ar, en = lambda n: META[n - 1][0], lambda n: EN['s'][n - 1]
    s, e = r['start'], r['end']
    if how == 'range':
        A, B = f"من {ar(s['surah'])} {s['ayah']} إلى {ar(e['surah'])} {e['ayah']}", f"{en(s['surah'])} {s['ayah']} to {en(e['surah'])} {e['ayah']}"
    elif how.startswith('selection'):
        n = how.split(':')[1]
        A, B = f"مختارات من {n} سورة، أولها {ar(s['surah'])} {s['ayah']}", f"Selections from {n} surahs, starting with {en(s['surah'])} {s['ayah']}"
    else:
        def one(g, name, part):
            if r['partial']:
                return f"{name(g['surah'])} ({part})"
            full = g['from'] == 1 and g['to'] == META[g['surah'] - 1][2]
            rng = f" {g['from']}" + (f"-{g['to']}" if g['to'] != g['from'] else '')
            return name(g['surah']) + ('' if full else rng)
        A = 'سورة ' + '، '.join(one(g, ar, 'جزء') for g in r['segments'])
        B = 'Surah ' + ', '.join(one(g, en, 'part') for g in r['segments'])
    return A, B


def build():
    cat = load('app/catalog.json')
    who = {urllib.parse.unquote(i['u'].split('/download/', 1)[1]): i['r'] for i in load('playlist.json')['items'] if '/download/' in i['u']}
    old = {}
    if os.path.exists(os.path.join(OUT, 'reciters.json')):
        old = {r['name']: r['id'] for r in load('data/v1/reciters.json')['reciters']}
    tar = load('lists/tarawih-imams.json')     # أئمة كل سورة في التراويح بترتيب القراءة
    reciters, cols, recs = {}, [], []

    def reciter(name):
        if name not in reciters:
            en = EN['rec'].get(name)
            if not en:
                raise SystemExit(f'اسم القارئ بلا مقابل إنجليزي في app/i18n.json: {name}')
            reciters[name] = {'id': old.get(name) or slugify(en), 'name': name, 'name_en': en, 'recitations': 0, 'duration': 0, 'collections': [], 'counts': []}
        return reciters[name]

    for sec in cat['sections']:
        for g in sec['groups']:
            kind, items = KIND[sec['id']], []
            year = int(g['id'].rsplit('-', 1)[1]) if kind == 'tarawih' else None
            for i in g['items']:
                r, how = parse(i['t'], i['p'])
                names = [tar['imams'][c] for c in tar['years'].get(str(year), {}) and tar['years'][str(year)][r['start']['surah'] - 1]] if kind == 'tarawih' else [n for n in who.get(i['p'], g['t']).split('، ') if n != VARIOUS]
                a, b = titles(r, how)
                # رواية غير حفص مذكورة في اسم الملف: تظهر في العنوان حتى لا تُظن حفصًا
                m = re.search(r' - برواية ([^\d(]+?)(?: - \d{4}هـ)?(?: \(\d+\))?\.mp3$', i['p'])
                riw = m[1] if m else None
                if ('برواية' in i['p']) != bool(riw) or (riw and riw not in RIWAYA):
                    raise SystemExit(f"رواية بلا مقابل في RIWAYA: {i['p']}")
                if riw:
                    a, b = f'{a} - برواية {riw}', f'{b} - Riwayah of {RIWAYA[riw]}'
                items.append({'id': hashlib.sha1(i['p'].encode()).hexdigest()[:12], 'title': a, 'title_en': b, 'kind': kind,
                              'collection': g['id'], 'n': len(items) + 1, 'reciters': [reciter(n)['id'] for n in names], 'year_h': r['year_h'] or year,
                              'riwaya': riw, 'riwaya_en': RIWAYA[riw] if riw else None,
                              'match': how.split(':')[0], 'segments': r['segments'], 'start': r['start'], 'end': r['end'],
                              # تراويح لا يُعرف إمام سورتها: أئمة تلك السنة فقط، بلا نسبة السورة لأحد (2026-12-31)
                              **({'year_imams': [{'name': tar['imams'][c], 'name_en': EN['rec'][tar['imams'][c]]} for c in tar['seasons'][str(year)]]} if year and not names and str(year) in tar['seasons'] else {}),
                              'partial': r['partial'], 'duration': i['d'], 'path': urllib.parse.quote(i['p'], safe='/')})
                for n in names:
                    x = reciters[n]
                    x['recitations'] += 1
                    x['duration'] += i['d']
                    if g['id'] not in x['collections']:
                        x['collections'].append(g['id'])
                        x['counts'].append(0)
                    x['counts'][x['collections'].index(g['id'])] += 1
            if kind == 'tarawih':
                a, b = f'تراويح المسجد النبوي {year}هـ', f"Tarawih of the Prophet's Mosque, {year} AH"
            elif g['id'] == 'reciter-misc':
                a, b = VARIOUS, 'Various recitations'
            elif kind == 'mushaf':
                a, b = f"{g['s']} - {g['t']}", f"{STYLE[g['s']]} - {EN['rec'][g['t']]}"
            else:
                a, b = g['t'], EN['rec'][g['t']]
            page = f"reciter/{g['id']}.html"
            assert os.path.exists(os.path.join(ROOT, page)), page
            cols.append({'id': g['id'], 'kind': kind, 'title': a, 'title_en': b, 'year_h': year,
                         'complete': None if kind == 'recitation' else g['s'] != 'مصحف غير مكتمل' and len({s['surah'] for x in items for s in x['segments']}) == 114,
                         'recitations': len(items), 'duration': sum(x['duration'] for x in items),
                         'page': f'{SITE}/{page}', 'page_en': f'{SITE}/en/{page}' if os.path.exists(os.path.join(ROOT, 'en', page)) else None,
                         'file': f"collections/{g['id']}.json"})
            recs += items

    rl = sorted(reciters.values(), key=lambda x: -x['recitations'])
    ids, rids = [r['id'] for r in recs], [r['id'] for r in rl]
    assert len(set(ids)) == len(ids) and len(set(rids)) == len(rids), 'معرّف مكرر'
    maani = load('maani/data/app.json')
    head = {'v': 1, 'updated': cat['updated'], 'license': 'CC-BY-4.0'}
    F = {}
    F['index.json'] = {**head, 'name': 'بيانات ترتيل المفتوحة', 'name_en': 'Trtel Open Data', 'attribution': 'Trtel (trtel.vip)',
        'license_url': 'https://creativecommons.org/licenses/by/4.0/', 'docs': f'{SITE}/developers.html',
        'rights': 'الرخصة للفهرس وحده. التسجيلات الصوتية حقوقها لأصحابها، وروابطها للاستماع.',
        'rights_en': 'The license covers this index only. Rights in the audio recordings remain with their owners; links are provided for listening.',
        'contact': 'info@trtel.vip', 'audio_bases': AUDIO_BASES,
        'counts': {'recitations': len(recs), 'collections': len(cols), 'reciters': len(rl), 'hours': round(sum(r['duration'] for r in recs) / 3600)},
        'files': {'reciters': 'reciters.json', 'collections': 'collections.json', 'collection': 'collections/{id}.json', 'surah': 'surahs/{1-114}.json',
                  'recitations': 'recitations.json', 'recitations_csv': 'recitations.csv', 'radio': 'radio.json'}}
    F['reciters.json'] = {**head, 'reciters': rl}
    F['collections.json'] = {**head, 'collections': cols}
    F['recitations.json'] = {**head, 'audio_bases': AUDIO_BASES, 'recitations': recs}
    for c in cols:
        F[c['file']] = {**head, 'audio_bases': AUDIO_BASES, 'collection': c, 'recitations': [r for r in recs if r['collection'] == c['id']]}
    for n in range(1, 115):
        F[f'surahs/{n}.json'] = {**head, 'audio_bases': AUDIO_BASES,
            'surah': {'number': n, 'name': META[n - 1][0], 'name_en': EN['s'][n - 1], 'ayahs': META[n - 1][2], 'page': f'{SITE}/surah/{n}.html'},
            'recitations': [r for r in recs if any(s['surah'] == n for s in r['segments'])]}
    F['radio.json'] = {**head,
        'radio': {'name': 'إذاعة ترتيل', 'name_en': 'Trtel Radio', 'page': f'{SITE}/', 'streams': [{'url': u, 'format': f} for u, f in RADIO]},
        'maani': {'name': 'إذاعة معاني القرآن', 'name_en': 'Quran Meanings Radio', 'page': f'{SITE}/maani/', 'source': 'QuranEnc.com',
                  'terms': 'https://quranenc.com/en/home/api', 'url_template': maani['url'].replace('{n}', '{surah:03d}'),
                  'languages': [{'iso': t['iso'], 'native': t['native'], 'slug': t['slug'], 'title': t['title_ar'], 'title_en': t['title'],
                                 'example': maani['url'].format(slug=t['slug'], iso=t['iso'], n='001')} for t in maani['translations']]}}
    out = {k: json.dumps(v, ensure_ascii=False, separators=(',', ':')) + '\n' for k, v in F.items()}
    s = io.StringIO()
    w = csv.writer(s, lineterminator='\n')
    w.writerow(['id', 'title', 'title_en', 'kind', 'collection', 'reciters', 'year_h', 'start_surah', 'start_ayah', 'end_surah', 'end_ayah', 'partial', 'duration', 'url'])
    for r in recs:
        a, b = r['start'] or {}, r['end'] or {}
        w.writerow([r['id'], r['title'], r['title_en'], r['kind'], r['collection'], ' '.join(r['reciters']), r['year_h'] or '', a.get('surah', ''), a.get('ayah') or '',
                    b.get('surah', ''), b.get('ayah') or '', int(r['partial']), r['duration'], AUDIO_BASES[0] + r['path']])
    out['recitations.csv'] = '\ufeff' + s.getvalue()     # BOM ليفتح إكسل العربية صحيحة
    n = sum(len(g['items']) for x in cat['sections'] for g in x['groups'])
    assert len(recs) == n, (len(recs), n)
    for k, v in out.items():
        for bad in FORBIDDEN:
            assert bad not in v.lower(), f'{k}: {bad}'
    return out


def check():
    """المنشور يطابق الفهرس الحالي؟ يرجع قائمة المشكلات (يستدعيه prepublish.py)."""
    try:
        out = build()
    except (SystemExit, AssertionError) as e:
        return [f'البيانات المفتوحة: {e}']
    bad = []
    for k, v in out.items():
        p = os.path.join(OUT, k)
        if not os.path.exists(p) or open(p, encoding='utf-8', newline='').read() != v:
            bad.append(k)
    return [f'data/v1 لا يطابق app/catalog.json ({len(bad)} ملفًا، أولها {bad[0]}): شغّل python3 build_open_data.py'] if bad else []


def main():
    out = build()
    for k, v in out.items():
        p = os.path.join(OUT, k)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        open(p, 'w', encoding='utf-8', newline='').write(v)
    extra = [f for f in glob.glob(os.path.join(OUT, '**', '*.*'), recursive=True) if os.path.relpath(f, OUT).replace(os.sep, '/') not in out]
    print(f'data/v1: {len(out)} ملفًا، {sum(len(v.encode()) for v in out.values()) // 1024} KB' + (f'، زائد لم يعد يُبنى: {extra}' if extra else ''))
    subprocess.run([sys.executable, os.path.join(ROOT, 'tarawih', 'build.py')], check=True)   # موقع «تراويح الحرمين» يُبنى من هذا الفهرس (2027-01-02)


if __name__ == '__main__':
    if '--check' in sys.argv:
        p = check()
        print('\n'.join(p) or 'data/v1 مطابق')
        sys.exit(1 if p else 0)
    main()
