from pathlib import Path
from base64 import b64encode
import re
base=Path(__file__).resolve().parent
client=base/'preview/dist/client'
code=next(client.glob('assets/index-*.js')).read_text()
css=next(client.glob('assets/index-*.css')).read_text()
licenses=[]
for f in sorted(client.rglob('*')):
    if not f.is_file():
        continue
    key='/'+f.relative_to(client).as_posix()
    if f.name.startswith('LICENSE'):
        licenses.append(f.read_text())
    if f.suffix not in {'.png','.svg','.woff2','.woff'}:
        continue
    mime={'.png':'image/png','.svg':'image/svg+xml','.woff':'font/woff','.woff2':'font/woff2'}[f.suffix]
    encoded='data:'+mime+';base64,'+b64encode(f.read_bytes()).decode()
    if key in code:
        code=code.replace(key,encoded)
    if key in css:
        css=css.replace(key,encoded)
for package in ['react','react-dom','canvas-confetti','@fontsource/roboto','@radix-ui/react-icons','@radix-ui/react-dialog','@radix-ui/react-dropdown-menu','@use-gesture/react','motion','framer-motion']:
    folder=base/'preview/node_modules'/package
    candidates=[f for f in folder.glob('LICENSE*') if f.is_file()]
    if candidates:
        licenses.append(package+'\n'+candidates[0].read_text())
html=(client/'index.html').read_text()
html=re.sub(r'<script type="module"[^>]*></script>', '',html)
html=re.sub(r'<link rel="stylesheet"[^>]*>',lambda m:'<style>'+css+'</style>',html)
html=html.replace('</body>','<script type="module">'+code+'</script></body>')
html+='\n<!--\n'+'\n'.join(licenses).replace('--','- -')+'\n-->\n'
assert 'src="/assets/' not in html
target=base/'PRL-Noche-en-el-puerto.html'
target.write_text(html)
print(target.name,len(html))
