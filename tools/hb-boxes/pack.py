# pack.py manifest.json outdir packdir : copies finished boxes into <p>/<file>.jpg and writes index.json
import json, sys, os, re, shutil
mf, out, pack = sys.argv[1:4]
m = json.load(open(mf, encoding='utf8'))
idx = {}; n = 0; missing = []
for a in m:
    src = os.path.join(out, a['key'] + '.jpg')
    if not os.path.exists(src) or os.path.getsize(src) < 5000: missing.append(a['key']); continue
    f = re.sub(r'[^A-Za-z0-9._-]', '_', a['id']) + '.jpg'
    os.makedirs(os.path.join(pack, a['p']), exist_ok=True)
    shutil.copyfile(src, os.path.join(pack, a['p'], f))
    idx.setdefault(a['p'], {})[a['id']] = f; n += 1
json.dump(idx, open(os.path.join(pack, 'index.json'), 'w', encoding='utf8'), separators=(',', ':'))
open(os.path.join(pack, 'README.md'), 'w', encoding='utf8').write('# Homebrew boxes\n\nFinished homebrew boxes (back, spine and front) used by Cover Grabber. Made with tools/hb-boxes on the main branch from each app\'s own logo, store banner and screenshots.\n\n`index.json` lists them by console and app id.\n')
print(n, 'packed; missing', len(missing), missing[:10])
