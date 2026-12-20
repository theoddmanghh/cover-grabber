# Homebrew box maker

Makes the finished homebrew boxes (back | spine | front) that Cover Grabber shows for homebrew apps.
Every box is built from the app's **own** pictures: its logo (Homebrew Channel banner on Wii, store icon tile on
Wii U/Switch, title banner on 3DS/DS, or a see-through logo from its project page), its key art and its screenshots.
The finished pictures live on the repo's `boxes` branch, with `index.json` listing them by console and app id.

1. Download the store lists into a folder (`osc3.json`, `wiiu.json`, `swi.json`, `udb.json`).
2. `python pick.py <lists folder> apps.json` picks up to 500 apps per console.
3. `python gather.py apps.json <work>/all` downloads each app's pictures (stores, GitHub, GitLab and Codeberg only) and writes `manifest.json`.
4. Serve this folder with the work folder's `all/` inside it: `go run serve.go <folder> <out folder>` (port 8765).
5. Open `compose.html?dir=all&p=wii` to look at boxes, or add `&save=1&dpi=150&nopreview=1` to save them to the out folder
   (`&from=`/`&to=` split a console across tabs). `gallery.html` shows saved boxes from `out/`.
6. `python pack.py <work>/all/manifest.json <out folder> <boxes branch checkout>` copies them in and writes `index.json`.

Fixes for single apps go in `picks.json` next to `compose.html`: `{ "sw__Goldleaf": { "logo": "readme0", "art": "shot1", "shots": ["shot2"], "cut": false, "skip": true } }`.
