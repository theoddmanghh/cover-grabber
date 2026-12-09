"""Build a GitHub release description: that version's update log + known issues + downloads.
Usage: python3 tools/release-notes.py <tag>"""
import os, re, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tag = sys.argv[1] if len(sys.argv) > 1 else ''
ver = tag.lstrip('vV')
log = open(os.path.join(root, 'CHANGELOG.md'), encoding='utf-8').read()
sections = re.split(r'^## ', log, flags=re.M)[1:]
notes = {s.split('\n', 1)[0].strip(): s.split('\n', 1)[1].strip() for s in sections}
body = notes.get(ver) or (sections and sections[0].split('\n', 1)[1].strip()) or ''
issues = open(os.path.join(root, 'KNOWN-ISSUES.md'), encoding='utf-8').read().split('\n', 1)[1].strip()
issues = issues.split('\n', 1)[1].strip() if issues.startswith('Read this') else issues
def vt(x):
    try: return tuple(int(n) for n in x.split('.'))
    except ValueError: return (99,)
downloads = "- `Cover-Grabber.exe`: Windows app (Windows 10/11)." if ver == '1.0.0' else """- `Cover-Grabber.exe`: Windows app (Windows 10/11).
- `Cover-Grabber.apk`: Android app (Android 10+).
- `Cover-Grabber-Extension.zip`: Chrome / Edge / Opera GX extension. Unzip it, open `chrome://extensions`, turn on Developer mode, click *Load unpacked* and pick the folder.
- `Cover-Maker.html`: the cover maker as one web page (use this on iPhone, in Safari)."""
if vt(ver) >= (1, 5, 0):
    downloads += """
- `Cover-Grabber-macOS.zip`: Mac app (macOS 11+, Apple Silicon and Intel). Unzip it and drag **Cover Grabber** to Applications. The first time, right-click it and choose **Open**.
- `Cover-Grabber-Linux.tar.gz`: Linux app (needs WebKitGTK 4.1, which most modern distros have). Extract it and run `./install.sh` to add it to your app menu, or just run `./cover-grabber`."""
print(f"""## What's new in {ver}
{body}

## Downloads
{downloads}

**Updating from an older version:** from 1.8.4 on, the Windows and Linux apps update themselves: when the "new version" message appears, click **Update now**. On older versions (or on Mac, Android and the extension), download the file above and replace your old copy. Your favourites, My games and saved covers are kept.

<details><summary><b>⚠ Known issues (read before reporting a problem)</b></summary>

{issues}
</details>

Full update log: [CHANGELOG.md](../../blob/main/CHANGELOG.md)

All cover art comes from [The Cover Project](https://www.thecoverproject.net) community. Unofficial fan tool, not affiliated with The Cover Project. Game artwork and logos belong to their owners.""")
