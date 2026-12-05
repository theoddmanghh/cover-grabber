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
downloads = "- `Cover-Grabber.exe`: Windows app (Windows 10/11)." if ver == '1.0.0' else """- `Cover-Grabber.exe`: Windows app (Windows 10/11).
- `Cover-Grabber.apk`: Android app (Android 10+).
- `Cover-Grabber-Extension.zip`: Chrome / Edge / Opera GX extension. Unzip it, open `chrome://extensions`, turn on Developer mode, click *Load unpacked* and pick the folder.
- `Cover-Maker.html`: the cover maker as one web page (use this on iPhone, in Safari)."""
print(f"""## What's new in {ver}
{body}

## Downloads
{downloads}

<details><summary><b>⚠ Known issues (read before reporting a problem)</b></summary>

{issues}
</details>

Full update log: [CHANGELOG.md](../../blob/main/CHANGELOG.md)

All cover art comes from [The Cover Project](https://www.thecoverproject.net) community. Unofficial fan tool, not affiliated with The Cover Project. Game artwork and logos belong to their owners.""")
