"""Prepare the browser extension, the HTML cover maker and the Android assets from app.js / designer.js.
Run from the repo root:  python3 tools/build-web.py"""
import base64, os, shutil
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
icon = 'data:image/png;base64,' + base64.b64encode(open(os.path.join(root, 'logo96.png'), 'rb').read()).decode()
def src(name): return open(os.path.join(root, name), encoding='utf-8').read().replace('__ICON__', icon)
app, designer = src('app.js'), src('designer.js')

# browser extension
for name, text in (('app.js', app), ('designer.js', designer)):
    open(os.path.join(root, 'extension', name), 'w', encoding='utf-8').write(text)

# Android assets
assets = os.path.join(root, 'android', 'app', 'src', 'main', 'assets')
os.makedirs(assets, exist_ok=True)
for name, text in (('app.js', app), ('designer.js', designer)):
    open(os.path.join(assets, name), 'w', encoding='utf-8').write(text)
shutil.copy(os.path.join(root, 'android', 'bridge.js'), os.path.join(assets, 'bridge.js'))

# single-file HTML cover maker
shell = open(os.path.join(root, 'web', 'shell.html'), encoding='utf-8').read()
html = shell.replace('/*DESIGNER*/', designer).replace('__ICON__', icon)
os.makedirs(os.path.join(root, 'site'), exist_ok=True)
open(os.path.join(root, 'site', 'index.html'), 'w', encoding='utf-8').write(html)
open(os.path.join(root, 'Cover-Maker.html'), 'w', encoding='utf-8').write(html)
print('ok')
