#!/usr/bin/env python3
"""يبني apps.html من i18n/apps.json (2026-12-24): تطبيقات ترتيل وروابطها، وتفتحها التطبيقات نفسها.
#<المعرّف> يبرز تطبيقًا، و?s=hw لنسخ هواوي: موقع التطبيق ومتجر هواوي فقط بلا روابط قوقل.
لا يظهر من التطبيقات إلا ما له رابط يعمل في الوضع نفسه. العربية مكتوبة في الصفحة، وبقية اللغات بالترتيب: ?l= من التطبيق، ثم اللغة المختارة في الموقع، ثم لغة الجهاز (2026-12-25)."""
import html, json, os
ROOT = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(ROOT, 'i18n', 'apps.json'), encoding='utf-8'))
e = html.escape
RTL = ['ar', 'fa', 'he', 'ps', 'ur']
def link(kind, url):
    text = {'site': url.replace('https://', '').rstrip('/') if url else '', 'play': 'Google Play', 'hw': 'AppGallery'}[kind]
    return f'<a class="{kind}" dir="ltr" href="{e(url)}">{e(text)}</a>' if url else ''
ar = D['t']['ar']
cards = ''.join(
    f'<li id="{a["id"]}"{"" if a["site"] or a["play"] or a["hw"] else " hidden"}><img src="app/logos/{a["id"]}.png" width="64" height="64" alt="">'
    f'<div><h2>{e(a["ar"])}</h2><p>{e(ar[a["id"]])}</p><div class="ln">{link("site", a["site"])}{link("play", a["play"])}{link("hw", a["hw"])}</div></div></li>\n'
    for a in D['apps'])
def desc(l):
    """وصف الصفحة: أسماء التطبيقات الظاهرة بلغة الصفحة."""
    return D['t'][l]['title'] + ': ' + (' · ' if l != 'ar' else '، ').join(a['ar' if l == 'ar' else 'en'] for a in D['apps'] if a['site'] or a['play'] or a['hw'])
ld = json.dumps({'@context': 'https://schema.org', '@type': 'ItemList', 'name': ar['title'], 'itemListElement': [
    {'@type': 'ListItem', 'position': i + 1, 'name': a['ar'], 'description': ar[a['id']], 'url': a['site'] or a['hw'] or a['play']}
    for i, a in enumerate(x for x in D['apps'] if x['site'] or x['play'] or x['hw'])]}, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
data = json.dumps({'n': {a['id']: a['en'] for a in D['apps']}, 't': {k: v for k, v in D['t'].items() if k != 'ar'}}, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
page = f'''<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(ar["title"])}</title><meta name="description" content="{e(desc("ar"))}"><link rel="canonical" href="https://trtel.vip/apps.html">
<meta property="og:type" content="website"><meta property="og:site_name" content="Trtel"><meta property="og:url" content="https://trtel.vip/apps.html">
<meta property="og:title" content="{e(ar["title"])}"><meta property="og:description" content="{e(desc("ar"))}"><meta property="og:image" content="https://trtel.vip/logo1200.jpg?v=2"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{ld}</script>
<script>(function(){{var d=document.documentElement,t;try{{t=localStorage.getItem('theme')||(localStorage.getItem('prayer')?'paper':matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');}}catch(e){{t='dark';}}
  d.dataset.theme=t==='dark'||t==='black'?'dark':'light';var q=/[?&]t=(light|navy|black|green|kids|dream|salah(?:-kid)?(?:-dark)?|basir-[012]|wamda-[1-6])(&|$)/.exec(location.search);
  if(q){{d.dataset.theme=/^(light|kids|salah|salah-kid|basir-2|wamda-[134])$/.test(q[1])?'light':'dark';d.dataset.app=q[1];}}else if(t==='blue'||t==='black')d.dataset.skin=t;
  if(/[?&]s=hw(&|$)/.test(location.search))d.classList.add('hw');}})();</script>
<link href="/fonts/fonts.css?v=20261220" rel="stylesheet"><link href="doc.css?v=2" rel="stylesheet">
<style>
.apps{{list-style:none;padding:0;margin:20px 0;display:grid;gap:14px}}
.apps li{{display:flex;gap:16px;align-items:flex-start;padding:16px;border:1px solid color-mix(in srgb,currentColor 18%,transparent);border-radius:16px}}
[data-app] .apps li{{background:var(--panel);border-color:var(--line)}}
.apps li[hidden],.hw .play{{display:none!important}}
.apps li.on{{outline:3px solid currentColor;outline-offset:2px}}
.apps img{{border-radius:14px;flex:none}}
.apps li>div{{min-width:0;flex:1}}
.apps h2{{margin:0 0 4px;font-size:1.15rem}}
.apps p{{margin:0 0 10px}}
.ln{{display:flex;flex-wrap:wrap;gap:8px}}
.ln a{{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border:1px solid currentColor;border-radius:999px;text-decoration:none}}
</style></head><body><main>
<h1 id="title">{e(ar["title"])}</h1>
<ul class="apps">
{cards}</ul>
</main>
<script>(function(){{
var D={data},R={json.dumps(RTL)},d=document,hw=d.documentElement.classList.contains('hw'),A={{iw:'he','in':'id',fil:'tl'}};
var q=/[?&]l=([a-z]+)/.exec(location.search),v='';try{{v=localStorage.getItem('lang')||'';}}catch(e){{}}
var L=[q?q[1]:'',v].concat(/bot|crawl|spider|slurp|google|bing|yandex|baidu|lighthouse|preview/i.test(navigator.userAgent)?['ar']:navigator.languages||[navigator.language||'ar']).filter(Boolean).map(function(x){{x=x.toLowerCase().split('-')[0];return A[x]||x;}});
var l='en',i;for(i=0;i<L.length;i++)if(L[i]==='ar'||D.t[L[i]]){{l=L[i];break;}}
if(l!=='ar'){{var T=D.t[l];d.documentElement.lang=l;d.documentElement.dir=R.indexOf(l)<0?'ltr':'rtl';d.title=d.getElementById('title').textContent=T.title;var m=d.querySelector('meta[name=description]');if(m)m.content=T.title+': '+Object.keys(D.n).filter(function(k){{var x=d.getElementById(k);return x&&x.querySelector('.ln a');}}).map(function(k){{return D.n[k];}}).join(' · ');}}
d.querySelectorAll('.apps li').forEach(function(x){{
  if(l!=='ar'){{var h=x.querySelector('h2');h.textContent=D.n[x.id];x.querySelector('p').textContent=T[x.id];}}
  x.hidden=!x.querySelector(hw?'.ln a:not(.play)':'.ln a');}});
function go(){{var x=d.getElementById(location.hash.slice(1)),o=d.querySelector('.apps .on');if(o)o.classList.remove('on');if(x&&!x.hidden&&x.tagName==='LI'){{x.classList.add('on');x.scrollIntoView({{block:'center'}});}}}}
addEventListener('hashchange',go);go();
}})();</script></body></html>
'''
open(os.path.join(ROOT, 'apps.html'), 'w', encoding='utf-8').write(page)
print('apps.html:', len(D['apps']), 'تطبيقات،', len(D['t']), 'لغة،', len(page.encode()), 'بايت')
