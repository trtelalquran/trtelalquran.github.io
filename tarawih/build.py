#!/usr/bin/env python3
"""يبني «ليالي القيام» trtel.vip/qiyam (2027-01-02، وكان اسمه «تراويح الحرمين») من الفهرس المفتوح data/v1 كما هو، فيدخل كل جديد في المكتبة وحده:
  tarawih/data.json         im أسماء الأئمة بالعربية، وy سنوات [{i المجموعة، m المسجد، y السنة، f مجلد الملفات، n أئمة السنة إن لم تُعرف سورهم، t تلاوات}]
                            والتلاوة [السورة، من، إلى، الثواني، [أرقام الأئمة]، اسم الملف]
  tarawih/i18n/<لغة>.json   نصوص i18n/tarawih.json وما سبقت ترجمته، وأسماء السور، وأسماء الأئمة من app/i18n.json
يستدعيه build_open_data.py بعد كل تحديث للمكتبة. التشغيل وحده من الجذر: python3 tarawih/build.py"""
import glob, os, sys
from urllib.parse import quote, unquote
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'kit'))
from build_kit import J, LANGS, ROOT, save, surahs, texts

def mosque(c):
    """المسجد من مكان واحد: حقل mosque إن وُجد في data/v1، وإلا فمن المعرّف (الحرام tarawih-makkah-<سنة>)."""
    return c.get('mosque') or ('makkah' if 'makkah' in c['id'] else 'nabawi')

def data():
    cols = [c for c in J('data/v1/collections.json')['collections'] if c['kind'] == 'tarawih']
    who = {r['id']: r['name'] for r in J('data/v1/reciters.json')['reciters']}; T = J('lists/tarawih-imams.json'); im, out = [], []
    def num(name):
        if name not in im: im.append(name)
        return im.index(name)
    for c in sorted(cols, key=lambda c: (-c['year_h'], mosque(c))):
        rec = J('data/v1/' + c['file'])['recitations']; folder = rec[0]['path'].split('/')[0]; t = []
        for r in rec:
            d, f = r['path'].split('/', 1); f = unquote(f)
            assert quote(f, safe="!'()*") == r['path'].split('/', 1)[1] or quote(f) == r['path'].split('/', 1)[1], r['path']
            a, z = r['segments'][0], r['segments'][-1]; im_ = [num(who[x]) for x in r['reciters']]
            row = [a['surah'], a['from'], z['to'] if z['surah'] == a['surah'] else 0, r['duration'], im_, f]
            t.append(row + [d] if d != folder else row)
        o = {'i': c['id'], 'm': mosque(c), 'y': c['year_h'], 'f': folder, 't': t}
        if o['m'] == 'nabawi' and str(c['year_h']) in T['seasons']: o['n'] = [num(T['imams'][x]) for x in T['seasons'][str(c['year_h'])]]
        out.append(o)
    save('tarawih/data.json', {'b': J('data/v1/' + cols[0]['file'])['audio_bases'], 'im': im, 'y': out})
    return im, len(out), sum(len(o['t']) for o in out)

HZ, SRC = 'i18n/hifz.json', 'i18n/src'
REUSE = {'surahs': (SRC, 'p.navSur', 'السور'), 'year': (SRC, 'x.ah', '$1هـ'), 'yearT': (SRC, 't.tarY', 'تراويح {y}هـ'), 'ims': (SRC, 't.tarIms', 'أئمة تلك السنة: {n}'), 'dl': (SRC, 'p.dl', 'تحميل'),
         'play': ('i18n/trust.json', 'ePlay'), 'pause': ('i18n/trust.json', 'ePause'), 'next': (HZ, 'nxt'), 'prev': (HZ, 'prev'), 'close': (HZ, 'close'), 'back': (HZ, 'back'),
         'home': (HZ, 'home'), 'lang': (HZ, 'language'), 'theme': (HZ, 'theme')}
def main():
    im, years, n = data()
    for l in LANGS:
        rec = J('app/i18n.json')[l].get('rec') if l != 'ar' else None      # الفارسية والأردية والبشتو تكتب الاسم العربي كما هو، كما في صفحات القرّاء
        miss = [x for x in im if rec and x not in rec]
        if miss: raise SystemExit(f'tarawih {l}: أسماء بلا ترجمة في app/i18n.json: {miss}')
        save(f'tarawih/i18n/{l}.json', {'t': texts('i18n/tarawih.json', REUSE, l), 's': surahs(l), **({'im': [rec[x] for x in im]} if rec else {})})
    print('tarawih:', years, 'سنة،', n, 'تلاوة،', len(im), 'إمامًا،', len(LANGS), 'لغة')
if __name__ == '__main__': main()
