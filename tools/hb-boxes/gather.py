import json, os, re, sys, urllib.request, urllib.parse, concurrent.futures as cf
apps_f, outdir = sys.argv[1], sys.argv[2]
apps = json.load(open(apps_f, encoding='utf8'))
UA = {'User-Agent': 'cover-grabber-boxes'}
def get(url, limit=8_000_000):
    try:
        r = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20)
        b = r.read(limit + 1)
        return None if len(b) > limit else (b, r.headers.get('Content-Type', ''))
    except Exception:
        return None
BAD = re.compile(r'shields\.io|badge|travis|appveyor|discord|ko-fi|kofi|paypal|patreon|buymeacoffee|liberapay|codacy|circleci|github\.com/.+/workflows|actions/workflow|star-history|contrib\.rocks|opencollective|img\.youtube|youtu', re.I)
OK = re.compile(r'https://(raw\.githubusercontent\.com|github\.com|user-images\.githubusercontent\.com|private-user-images\.githubusercontent\.com|gitlab\.com|codeberg\.org)/', re.I)
def readme_imgs(repo):
    m = re.match(r'https://(github\.com|gitlab\.com|codeberg\.org)/([^/]+)/([^/#?]+)', repo or '')
    if not m: return []
    host, o, r = m.groups()
    for name in ('README.md', 'readme.md', 'Readme.md', 'README.MD', 'README'):
        base = ('https://raw.githubusercontent.com/%s/%s/HEAD/' % (o, r)) if host == 'github.com' else ('https://%s/%s/%s/-/raw/HEAD/' % (host, o, r) if host == 'gitlab.com' else 'https://codeberg.org/%s/%s/raw/branch/main/' % (o, r))
        got = get(base + name, 2_000_000)
        if not got: continue
        t = got[0].decode('utf8', 'replace')
        urls = re.findall(r'!\[[^\]]*\]\(\s*<?([^)\s>]+)', t) + re.findall(r'<img[^>]+src\s*=\s*["\']([^"\']+)', t, re.I)
        out = []
        for u in urls:
            if BAD.search(u): continue
            if u.startswith('//'): u = 'https:' + u
            if not re.match(r'https?://', u): u = urllib.parse.urljoin(base, u.lstrip('./') if not u.startswith('/') else u[1:])
            u = re.sub(r'https://github\.com/([^/]+)/([^/]+)/blob/', r'https://raw.githubusercontent.com/\1/\2/', u)
            if not OK.match(u): continue  # only the stores and GitHub/GitLab/Codeberg
            if u not in out: out.append(u)
        return out[:8]
    return []
def ext(ct, url):
    for k, e in (('png', '.png'), ('jpeg', '.jpg'), ('jpg', '.jpg'), ('gif', '.gif'), ('webp', '.webp'), ('svg', '.svg')):
        if k in ct.lower(): return e
    m = re.search(r'\.(png|jpe?g|gif|webp|svg)(\?|$)', url, re.I)
    return '.' + m.group(1).lower() if m else ''
def work(a):
    key = a['p'] + '__' + re.sub(r'[^\w.-]', '_', a['id'])
    fd = os.path.join(outdir, key); os.makedirs(fd, exist_ok=True)
    cand = [('icon', a['icon']), ('art', a['art'])] + [('shot%d' % i, u) for i, u in enumerate(a['shots'])] + [('readme%d' % i, u) for i, u in enumerate(readme_imgs(a['repo']))]
    files = []
    for name, u in cand:
        if not u: continue
        got = get(u)
        if not got: continue
        e = ext(got[1], u)
        if not e or 'html' in got[1]: continue
        fn = name + e
        open(os.path.join(fd, fn), 'wb').write(got[0]); files.append({'f': fn, 'url': u})
    a['key'] = key; a['files'] = files
    return a
with cf.ThreadPoolExecutor(24) as ex: res = list(ex.map(work, apps))
json.dump(res, open(os.path.join(outdir, 'manifest.json'), 'w', encoding='utf8'), indent=1)
print('apps', len(res), 'files', sum(len(a['files']) for a in res), 'with readme images', sum(1 for a in res if any(f['f'].startswith('readme') for f in a['files'])))
