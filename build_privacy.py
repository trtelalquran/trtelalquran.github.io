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
# أقسام التطبيقات الأخرى (2026-12-24): #<المعرّف> للعربية و#<المعرّف>-<اللغة> لغيرها، من i18n/privacy_apps.json
A = json.load(open(os.path.join(ROOT, 'i18n', 'privacy_apps.json'), encoding='utf-8'))
# قسم الموصل (MCP): نصه هو نص صفحة المطورين نفسه (dMH وdM4 في i18n/trust.json)، فلا يُكتب مرتين
W = json.load(open(os.path.join(ROOT, 'i18n', 'trust.json'), encoding='utf-8'))
A['mcp'] = {c: {'t': W[c]['dMH'], 'p': [W[c]['dM4']]} for c in W if 'dM4' in W[c]}
A['_order'].append('mcp')
# حفظ ومراجعة: سطر الخصوصية هو سطر صفحته نفسه (i18n/hifz.json)
HZ = json.load(open(os.path.join(ROOT, 'i18n', 'hifz.json'), encoding='utf-8'))
A['hifz'] = {c: {'t': HZ[c]['app'], 'p': [HZ[c]['privacy']]} for c in HZ if 'app' in HZ[c] and 'privacy' in HZ[c]}
A['_order'].insert(A['_order'].index('khatma') + 1, 'hifz')
# مكتبة المقاطع: سطر صفحتها نفسه (i18n/clips.json)
CP = json.load(open(os.path.join(ROOT, 'i18n', 'clips.json'), encoding='utf-8'))
A['clips'] = {c: {'t': CP[c]['title'], 'p': [CP[c]['privacy']]} for c in CP}
A['_order'].insert(A['_order'].index('hifz') + 1, 'clips')
def abody(a, c):
    e = html.escape
    return f"<h3>{e(A[a][c]['t'])}</h3><ul>" + ''.join(f'<li>{e(x)}</li>' for x in A[a][c]['p']) + '</ul>'
# مخفية حتى تُنشر التطبيقات (طلب المالك 2026-12-24): لا يظهر إلا القسم المقصود في رابط التطبيق نفسه
SHOWN = {'kids', 'salah', 'basir', 'dream', 'maani', 'wamda', 'khatma', 'hifz', 'clips', 'mcp'}  # رُفعت إلى المتاجر (2026-12-25)
apps = ['<section id="apps"><h2>تطبيقات ترتيل الأخرى · Other Trtel apps</h2>']
for a in A['_order']:
    hid = '' if a in SHOWN else ' hidden'
    apps.append(f'<section id="{a}" lang="ar" dir="rtl"{hid}>{abody(a, "ar")}</section>')
    apps.append(f'<section id="{a}-en" lang="en" dir="ltr"{hid}>{abody(a, "en")}</section>')
    for c in sorted(k for k in A[a] if k not in ('ar', 'en')):
        name, d = meta(c)
        apps.append(f'<details id="{a}-{c}" lang="{c}" dir="{d}"{hid}><summary>{html.escape(A[a]["en"]["t"])} · {html.escape(name)}</summary>{abody(a, c)}</details>')
apps.append('</section>')
# يفتح القسم المطوي المقصود في الرابط (#maani-fr مثلًا) ويمرّر إليه
apps.append("<script>(function(){var box=document.getElementById('apps');function o(){var h=decodeURIComponent(location.hash.slice(1));if(!h)return;var el=document.getElementById(h);if(!el)return;if(box&&el.parentNode===box){for(var k=box.children,i=1;i<k.length;i++)if(k[i].tagName!=='SCRIPT')k[i].hidden=k[i]!==el;box.hidden=false;}if(el.tagName==='DETAILS')el.open=true;el.scrollIntoView();}addEventListener('hashchange',o);if(document.readyState==='loading')addEventListener('DOMContentLoaded',o);else o();})();</script>")
s, n = re.subn(r'<!--apps:start-->.*?<!--apps:end-->', lambda m: '<!--apps:start-->\n' + '\n'.join(apps) + '\n<!--apps:end-->', s, flags=re.S)
assert n == 1, 'apps markers not found'
open(p, 'w', encoding='utf-8').write(s)
print('privacy.html:', len(T) - 1, 'لغة،', len(A['_order']), 'تطبيقات أخرى')
