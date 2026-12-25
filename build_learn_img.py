"""رسوم درسي الوضوء والصلاة (img/learn/*.svg) من رسوم «أول خطوة» نفسها salah/figures.js، بألوان ثابتة تصلح للوضعين.
يُعاد بعد أي تغيير في figures.js أو أسماء الرسوم:  python3 build_learn_img.py   (يحتاج node)"""
import json, os, subprocess
ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'img', 'learn')
S = json.load(open(os.path.join(ROOT, 'salah/content/ar.json'), encoding='utf-8'))
KEYS = sorted({x['img'] for k in ('wudu', 'salah') for x in S[k] if x.get('img')})
CSS = ('<style>.body{stroke:#b3a583;fill:#b3a583}path.body{fill:none}circle.body{stroke:none}.head,.hl{fill:#2f8a73}.hl{stroke:#2f8a73}path.hl[fill=none]{fill:none}'
       '.hl2{fill:#b8862f}.water{fill:#5aa7d6}.shine{stroke:#fff;opacity:.7}.crease{stroke:#fff;opacity:.55}.mat{fill:#8fb5a6}.accent{stroke:#b8862f}</style>')
JS = ("global.window={};global.document={documentElement:{classList:{contains:()=>false}}};require(process.argv[1]);"
      "console.log(JSON.stringify(Object.fromEntries(JSON.parse(process.argv[2]).map(k=>[k,window.Figures.draw(k,false)]))))")
r = json.loads(subprocess.run(['node', '-e', JS, os.path.join(ROOT, 'salah/figures.js'), json.dumps(KEYS)], capture_output=True, text=True, check=True).stdout)
os.makedirs(OUT, exist_ok=True)
for k, svg in r.items():
    svg = svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ', 1).replace(' role="img" aria-hidden="true"', '')
    i = svg.index('>') + 1
    open(os.path.join(OUT, k + '.svg'), 'w', encoding='utf-8').write(svg[:i] + CSS + svg[i:])
print(len(r), 'svg')
