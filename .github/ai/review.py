# -*- coding: utf-8 -*-
"""المراجعة الثانية الشهرية لترجمات الموقع بكل اللغات (اعتمدها 2026-12-11).

تُشغَّل يوم 21 من كل شهر (قبل تجدد رصيد API يوم 23) فتصرف ما تبقى من الرصيد على تحسين الترجمات القائمة:
  1) مراجع يقرأ كل نص مع أصله العربي ومرجعه الإنجليزي، ويقترح تصحيح الأخطاء الحقيقية فقط (معنى خطأ، نقص، نحو، مصطلح غير متسق، نص لم يُترجم).
  2) مدقق ثانٍ مستقل يقبل الاقتراح أو يرفضه.
  3) فحص بقاء المتغيرات والوسوم، ثم الكتابة في المكان نفسه دون تغيير تنسيق الملف.
لا يمس الآيات ولا الأحاديث ولا الأذكار ولا أسماء السور (s_fix)، ولا يعيد كتابة نص صحيح لأجل الأسلوب.

الحالة في .github/ai/review_state.json: لكل ملف ولغة آخر commit رُوجع، فلا يُراجع بعده إلا ما تغيّر.
والأقدم مراجعةً يُبدأ به، فإن نفد سقف الجولة أكمل الشهر القادم من حيث وقف.

التشغيل:  python .github/ai/review.py [--check] [--full] [--lang fr,de] [--report r.md]
"""
import argparse, hashlib, json, os, re, subprocess, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import trtel_ai as ai
import translate as tr

STATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'review_state.json')
CHUNK = 120
SKIP_KEYS = {'s_fix'} | tr.SITE_OPT


def git(*a):
    return subprocess.run(['git', *a], capture_output=True, text=True, cwd=tr.ROOT).stdout


def at(sha, rel):
    """محتوى ملف JSON عند commit سابق، أو None."""
    if not sha:
        return None
    out = subprocess.run(['git', 'show', f'{sha}:{rel}'], capture_output=True, text=True, cwd=tr.ROOT)
    return json.loads(out.stdout) if out.returncode == 0 else None


# ---------------------------------------------------------------- عناصر كل مصدر
def site_items(src, code, sha=None):
    """[(id, ar, en, current)] لنصوص لغة واحدة في i18n/src، وعند sha نفس الشيء من commit سابق."""
    rel = os.path.relpath(src.dir, tr.ROOT)
    if sha:
        L = at(sha, f'{rel}/{code}.json'); en = at(sha, f'{rel}/en.json'); ar = at(sha, f'{rel}/_ar_reference.json')
        if L is None or en is None or ar is None:
            return None
    else:
        L, en, ar = src.load(code), src.load('en'), src.ar
    out = {}
    for sec in src.SECS:
        for k, v in (L.get(sec) or {}).items():
            if k in SKIP_KEYS or not isinstance(v, str) or not v.strip():
                continue
            a = (ar.get(sec) or {}).get(k); e = (en.get(sec) or {}).get(k)
            if not isinstance(a, str) or not a.strip():
                continue  # بلا أصل عربي لا مرجع للمعنى
            out[f'{sec}.{k}'] = (a, e if isinstance(e, str) else None, v)
    return out


def map_items(src, code, sha=None):
    d = at(sha, src.rel) if sha else src.d
    if d is None:
        return None
    en, ar, L = d.get('en', {}), d.get('ar', {}), d.get(code, {})
    out = {}
    for k, v in L.items():
        if not isinstance(v, str) or not v.strip():
            continue
        a = ar.get(k)
        if code != 'en' and not (en.get(k) or '').strip():
            continue
        if code == 'en' and not a:
            continue
        out[k] = (a, en.get(k), v)
    return out


def items_of(src, code, sha=None):
    return site_items(src, code, sha) if isinstance(src, tr.SiteSrc) else map_items(src, code, sha)


# ---------------------------------------------------------------- الكتابة في المكان
def site_replace(src, code, changes):
    """يستبدل القيم نصًّا داخل قسمها فقط، ثم يتأكد أن الفرق هو التغييرات المقصودة وحدها."""
    path = os.path.join(src.dir, code + '.json')
    s = open(path, encoding='utf-8').read()
    want = json.loads(s)
    done = []
    for cid, old, new in changes:
        sec, k = cid.split('.', 1)
        m = re.search(r'^\s*"%s": \{' % sec, s, re.M)
        if not m:
            continue
        line_end = s.index('\n', m.end())
        if s[m.start():line_end].rstrip().rstrip(',').endswith('}'):
            end = line_end
        else:
            end = re.compile(r'^\s*\}', re.M).search(s, line_end).start()
        hit = None
        for sep in (': ', ':'):
            needle = json.dumps(k, ensure_ascii=False) + sep + json.dumps(old, ensure_ascii=False)
            i = s.find(needle, m.start(), end)
            if i >= 0:
                hit = (i, needle, json.dumps(k, ensure_ascii=False) + sep + json.dumps(new, ensure_ascii=False)); break
        if not hit:
            continue
        i, needle, rep = hit
        s = s[:i] + rep + s[i + len(needle):]
        end += len(rep) - len(needle)
        want[sec][k] = new
        done.append(cid)
    if json.loads(s) != want:
        raise RuntimeError(f'{code}: الفرق غير متوقع، لم يُكتب شيء')
    open(path, 'w', encoding='utf-8', newline='\n').write(s)
    return done


def map_replace(src, code, changes):
    for cid, old, new in changes:
        src.d[code][cid] = new
    open(src.path, 'w', encoding='utf-8', newline='\n').write(json.dumps(src.d, ensure_ascii=False, indent=1))
    return [c[0] for c in changes]


# ---------------------------------------------------------------- المراجعة
SYSTEM_A = """You are a senior native-speaker reviewer of the user-interface translations of "Trtel" (ترتيل, trtel.vip),
a free, ad-free Quran recitation website, Android app and 24-hour Quran radio, run as a charitable endowment (waqf).

For each item you get the Arabic original ("ar", the authority), the English reference ("en", made from the Arabic) and the
current translation ("cur") in the target language. Report ONLY real defects, and give the corrected text:
- meaning that differs from the Arabic, or words/ideas missing or added;
- grammar, spelling, agreement or wrong-script errors;
- text left in English/Arabic that should be translated, or mixed languages;
- Islamic or app terminology that is wrong or inconsistent with the other items of this same language;
- wording so awkward a native speaker would not understand it or would find it embarrassing in an app;
- a broken placeholder or tag ({x}, $1, %d, %1$s, <b>, <small>, <span ...>, <q>...).
Do NOT report or rewrite text that is correct but could be phrased differently: stability matters more than style.
Keep every placeholder and tag exactly as in "cur". Keep brand, reciter and surah names as the existing items spell them.
Never translate, paraphrase or "correct" Quranic verses, hadith or dhikr/supplication wording: leave such items untouched.
Placeholders in the clip-publishing templates (cm*): {s} = surah name, {v} = a verse number or range, {r} = a male reciter's name.
Return an empty "fixes" list when everything is fine. Write "issue" in English, one short sentence."""

SYSTEM_B = """You are the independent second checker for proposed fixes to the UI translations of "Trtel" (ترتيل), a Quran
recitation website. For each item you get the Arabic original (the authority), the English reference, the current text,
a proposed replacement and the reviewer's reason. Accept the proposal only if the current text really has the stated defect
and the proposal fixes it without introducing a new problem; you may give an improved final text. Reject when the current
text is acceptable, when the change is only stylistic, when it touches Quranic verse, hadith or dhikr wording, or when you
are not sure. Placeholders and tags must be kept exactly."""

SCHEMA_A = {
    'type': 'object',
    'properties': {'fixes': {'type': 'array', 'items': {'type': 'object', 'properties': {
        'id': {'type': 'string'}, 'text': {'type': 'string'}, 'issue': {'type': 'string'}},
        'required': ['id', 'text', 'issue'], 'additionalProperties': False}}},
    'required': ['fixes'], 'additionalProperties': False,
}
SCHEMA_B = {
    'type': 'object',
    'properties': {'decisions': {'type': 'array', 'items': {'type': 'object', 'properties': {
        'id': {'type': 'string'}, 'accept': {'type': 'boolean'}, 'text': {'type': 'string'}},
        'required': ['id', 'accept', 'text'], 'additionalProperties': False}}},
    'required': ['decisions'], 'additionalProperties': False,
}


def review_lang(src, code, ids, items, report):
    lang = tr.NAMES.get(code, code)
    fixes = {}
    for i in range(0, len(ids), CHUNK):
        part = [{'id': x, 'ar': items[x][0], 'en': items[x][1], 'cur': items[x][2]} for x in ids[i:i + CHUNK]]
        if code == 'en':
            for p in part:
                p.pop('en')
        u = f'Target language: {lang} ({code}).\n\nItems:\n' + json.dumps(part, ensure_ascii=False, indent=0)
        r = ai.ask_json(SYSTEM_A, u, SCHEMA_A, effort='high', max_tokens=32000)
        if r is None:
            report['refused'].append(f'{src.label} {code}: رفض المراجع جزءًا'); continue
        for f in r['fixes']:
            if f['id'] in items and f['text'].strip() and f['text'].strip() != items[f['id']][2]:
                fixes[f['id']] = f
    if not fixes:
        return []
    chk = [{'id': x, 'ar': items[x][0], 'en': items[x][1], 'current': items[x][2], 'proposed': f['text'], 'reason': f['issue']}
           for x, f in fixes.items()]
    u = f'Target language: {lang} ({code}).\n\nProposed fixes:\n' + json.dumps(chk, ensure_ascii=False, indent=0)
    r = ai.ask_json(SYSTEM_B, u, SCHEMA_B, effort='high', max_tokens=32000, closing=True)
    if r is None:
        report['refused'].append(f'{src.label} {code}: رفض المدقق'); return []
    out = []
    for d in r['decisions']:
        x = d['id']
        if x not in fixes:
            continue
        if not d['accept']:
            report['rejected'] += 1; continue
        new = (d['text'] or fixes[x]['text']).strip(); cur = items[x][2]
        if tr.sig(new) != tr.sig(cur):
            report['held'].append(f'{src.label} {code} {x}: تغيّرت المتغيرات أو الوسوم، لم يُكتب'); continue
        if new != cur:
            out.append((x, cur, new, fixes[x]['issue']))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true', help='يعرض ما سيُراجع بلا استدعاء نموذج')
    ap.add_argument('--full', action='store_true', help='يراجع كل النصوص متجاهلًا الحالة')
    ap.add_argument('--lang', help='لغات محددة مفصولة بفواصل')
    ap.add_argument('--report', help='تقرير Markdown')
    a = ap.parse_args()
    check_only = a.check or not ai.available()
    state = json.load(open(STATE, encoding='utf-8')) if os.path.exists(STATE) else {}
    head = git('rev-parse', 'HEAD').strip()
    only = set(a.lang.split(',')) if a.lang else None
    jobs = []
    for src in tr.sources():
        if isinstance(src, tr.AndroidStrings):
            continue  # التطبيق يُراجع مع دفعته
        codes = ['en'] + [c for c in src.codes if c != 'en'] if isinstance(src, tr.SiteSrc) else src.codes
        for code in codes:
            if (only and code not in only) or code == 'ar':
                continue
            key = f'{src.label}|{code}'
            last = None if a.full else state.get(key, {}).get('sha')
            cur = items_of(src, code)
            old = items_of(src, code, last) if last else None
            ids = [x for x in cur if old is None or old.get(x) != cur[x]]
            jobs.append((state.get(key, {}).get('at', ''), src, code, key, ids, cur))
    # الإنجليزية أولًا (أساس بقية اللغات)، ثم الأقدم مراجعةً
    jobs.sort(key=lambda j: (j[2] != 'en', j[0]))
    report = {'done': [], 'changes': [], 'held': [], 'refused': [], 'rejected': 0, 'pending': []}
    total = sum(len(j[4]) for j in jobs)
    written = 0
    stopped = False
    for _, src, code, key, ids, cur in jobs:
        if check_only or stopped:
            if ids:
                report['pending'].append(f'{src.label} {code}: {len(ids)}')
            continue
        if ids:
            try:
                fixes = review_lang(src, code, ids, cur, report)
            except ai.BudgetExceeded as e:
                report['refused'].append(str(e)); stopped = True
                report['pending'].append(f'{src.label} {code}: {len(ids)}'); continue
            if fixes:
                rep = site_replace if isinstance(src, tr.SiteSrc) else map_replace
                ok = set(rep(src, code, [(x, o, n) for x, o, n, _ in fixes]))
                for x, o, n, why in fixes:
                    if x in ok:
                        report['changes'].append((src.label, code, x, o, n, why))
                written += len(ok)
            report['done'].append(f'{src.label} {code}: {len(ids)} نص، {len(fixes)} تصحيح')
        state[key] = {'sha': head, 'at': time.strftime('%Y-%m-%d')}
    if not check_only:
        open(STATE, 'w', encoding='utf-8', newline='\n').write(json.dumps(state, ensure_ascii=False, indent=1, sort_keys=True) + '\n')

    L = []
    if check_only:
        L.append(f'## مراجعة الترجمات: {total} نص للمراجعة' + (' (بلا مفتاح API: فحص فقط)' if not ai.available() else ''))
        L += ['- ' + x for x in report['pending']] or ['- لا جديد منذ آخر مراجعة ✓']
    else:
        L.append(f'## المراجعة الثانية للترجمات ({time.strftime("%Y-%m")})')
        L.append(f'{written} تصحيحًا كُتب، و{report["rejected"]} اقتراحًا رفضه المدقق الثاني.')
        L.append(f'التكلفة: {ai.summary()}. النموذج {ai.MODEL}: مراجع ثم مدقق مستقل.')
        if report['changes']:
            L += ['', '### التصحيحات', '| الملف | اللغة | المفتاح | كان | صار | السبب |', '|---|---|---|---|---|---|']
            esc = lambda t: (t or '').replace('|', '\\|').replace('\n', ' ')[:160]
            L += [f'| {f} | {c} | {x} | {esc(o)} | {esc(n)} | {esc(w)} |' for f, c, x, o, n, w in report['changes']]
        if report['held']:
            L += ['', '### لم يُكتب'] + ['- ' + x for x in report['held']]
        if report['refused']:
            L += ['', '### توقف'] + ['- ' + x for x in report['refused']]
        if report['pending']:
            L += ['', '### يُكمل الشهر القادم'] + ['- ' + x for x in report['pending']]
        L += ['', '### اللغات'] + ['- ' + x for x in report['done']]
    text = '\n'.join(L) + '\n'
    print(text)
    if a.report:
        open(a.report, 'w', encoding='utf-8').write(text)
    if os.environ.get('GITHUB_OUTPUT'):
        open(os.environ['GITHUB_OUTPUT'], 'a').write(f'written={written}\n')
    ai.finish()


if __name__ == '__main__':
    main()
