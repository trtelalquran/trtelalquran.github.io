#!/usr/bin/env python3
"""يبني قسم «تطبيق ترتيل» في privacy.html (العربي تحت سياسة الموقع العربية، والباقي بعد الإنجليزية) من i18n/privacy_app.json (العربية والإنجليزية ظاهرتان، وبقية لغات الموقع قابلة للفتح)."""
import json, os, re, html
ROOT = os.path.dirname(os.path.abspath(__file__))
T = json.load(open(os.path.join(ROOT, 'i18n', 'privacy_app.json'), encoding='utf-8'))
SRC = os.path.join(ROOT, 'i18n', 'src')
def meta(c):
    d = json.load(open(os.path.join(SRC, c + '.json'), encoding='utf-8'))
    return d['name'], d['dir']
def body(c):
    e = html.escape
    return f"<h2>{e(T[c]['t'])}</h2><ul>" + ''.join(f'<li>{e(p)}</li>' for p in T[c]['p']) + '</ul>'
# العربية تحت سياسة الموقع العربية مباشرة (2026-12-21)، ثم الإنجليزية وبقية اللغات بعد سياسة الموقع الإنجليزية
ar_out = f'<section id="app">{body("ar")}</section>'
out = [f'<section id="app-en" dir="ltr" lang="en">{body("en")}</section>',
       '<section id="app-langs"><h2>اللغات الأخرى · Other languages</h2>']
for c in sorted(k for k in T if not k.startswith('_') and k not in ('ar', 'en')):
    name, d = meta(c)
    out.append(f'<details id="app-{c}" lang="{c}" dir="{d}"><summary>{html.escape(name)}</summary>{body(c)}</details>')
out.append('</section>')
p = os.path.join(ROOT, 'privacy.html')
s = open(p, encoding='utf-8').read()
s, n = re.subn(r'<!--app:start-->.*?<!--app:end-->', lambda m: '<!--app:start-->\n' + '\n'.join(out) + '\n<!--app:end-->', s, flags=re.S)
assert n == 1, 'markers not found'
s, n = re.subn(r'<!--appar:start-->.*?<!--appar:end-->', lambda m: '<!--appar:start-->\n' + ar_out + '\n<!--appar:end-->', s, flags=re.S)
assert n == 1, 'appar markers not found'
open(p, 'w', encoding='utf-8').write(s)
print('privacy.html:', len(T) - 1, 'لغة')
