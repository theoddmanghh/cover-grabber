import json, re, sys
src, out = sys.argv[1], sys.argv[2]
L = lambda f: json.load(open(src + '/' + f, encoding='utf8'))
def norm(s): return re.sub(r'[^a-z0-9]', '', s.lower())
TOP = ['USB Loader GX','WiiFlow WFL','Nintendont','Priiloader Installer','d2x cIOS installer','CleanRip','WiiXplorer','Snes9x GX','FCE Ultra GX','Visual Boy Advance GX','Genesis Plus GX','WiiMC','Not64','WoxelCraft','Super Mario War Wii','Configurable USB Loader','WiiFlow Channel Installer','Wii64','ScummVM','DOSBox Wii','Homebrew Browser','SaveGame Manager GX','MPlayer CE','Wii Mod Lite','YAWM ModMii Edition','WAD Manager','Mii Installer','DOSBox for Wii','Cave Story','mGBA']
apps = []
def gh(text):
    m = re.findall(r'https?://(?:www\.)?(github\.com|gitlab\.com|codeberg\.org)/([\w.-]+)/([\w.-]+)', text or '')
    for host, a, b in m:
        if a.lower() not in ('sponsors', 'orgs', 'features'): return 'https://%s/%s/%s' % (host, a, re.sub(r'\.git$', '', b))
    return ''
osc = L('osc3.json'); byn = {norm(x['name']): x for x in osc if not x.get('supported_platforms') or 'wii' in x['supported_platforms'] or 'vwii' in x['supported_platforms']}
names = [n for n in TOP if norm(n) in byn] + [x['name'] for x in sorted(byn.values(), key=lambda x: -(x.get('release_date') or 0)) if x['name'] not in TOP]
seen = set()
for n in names:
    x = byn.get(norm(n))
    if not x or x['slug'] in seen: continue
    seen.add(x['slug'])
    apps.append(dict(p='wii', id=x['slug'], t=x['name'], a=x.get('author',''), d=(x.get('description') or {}).get('short',''), ld=(x.get('description') or {}).get('long',''), icon=x['url']['icon'], art='', shots=[], repo=gh((x.get('description') or {}).get('long','')), ctl=x.get('peripherals',[]), v=x.get('version','')))
for key, f, cdn in (('wiiu', 'wiiu.json', 'https://wiiu.cdn.fortheusers.org'), ('sw', 'swi.json', 'https://switch.cdn.fortheusers.org')):
    pk = [p for p in L(f)['packages'] if not (key == 'sw' and re.search('theme', p.get('category',''), re.I))]
    pk.sort(key=lambda p: -(p.get('app_dls') or 0))
    for p in pk[:500]:
        b = cdn + '/packages/' + p['name'] + '/'
        n = p.get('screens') or 0
        apps.append(dict(p=key, id=p['name'], t=p.get('title') or p['name'], a=p.get('author',''), d=p.get('description',''), ld=p.get('details',''), icon=b+'icon.png', art=b+'screen.png', shots=[b+'screen%d.png' % i for i in range(1, min(n,4)+1)], repo=gh((p.get('url') or '') + ' ' + (p.get('details') or '')), v=p.get('version',''), pop=p.get('app_dls',0)))
udb = L('udb.json')
for key in ('3ds', 'ds'):
    xs = [x for x in udb if key in [s.lower() for s in x.get('systems', [])]]
    xs.sort(key=lambda x: -(x.get('stars') or 0))
    for x in xs[:500]:
        apps.append(dict(p=key, id=x['slug'], t=x['title'], a=x.get('author',''), d=x.get('description',''), ld=x.get('long_description',''), icon=x.get('icon',''), art=x.get('image','') if x.get('image') != x.get('icon') else '', shots=[s['url'] for s in (x.get('screenshots') or [])][:4], repo=x.get('source') or ('https://github.com/' + x['github'] if x.get('github') else ''), v=x.get('version',''), pop=x.get('stars',0)))
json.dump(apps, open(out, 'w', encoding='utf8'), indent=1)
from collections import Counter
print(Counter(a['p'] for a in apps), 'with repo:', sum(1 for a in apps if a['repo']))
