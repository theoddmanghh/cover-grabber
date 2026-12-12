<p align="center"><img src="icon.png" width="128" alt="Cover Grabber icon"></p>

# Cover Grabber

A small app for Windows, Mac, Linux and Android for finding, downloading, remixing and printing game covers from
**[The Cover Project](https://www.thecoverproject.net)**, all in one window, with no Google searching.
Made in the UK 🇬🇧 · Made with **[Claude](https://claude.ai)**.

> All cover art comes from The Cover Project, made and shared for free by its community.
> Cover Grabber is an unofficial fan tool and is not affiliated with The Cover Project.
> Game artwork, logos and trademarks belong to their respective owners.
> Please [support The Cover Project](https://www.thecoverproject.net).
>
> Game info also comes from these free community projects: descriptions from **[Wikipedia](https://www.wikipedia.org)** (CC BY-SA) and **[Wikidata](https://www.wikidata.org)** (CC0), screenshots and box art from the **[libretro thumbnails](https://github.com/libretro-thumbnails/libretro-thumbnails)** project (RetroArch community), which is also where the game lists and front covers come from for consoles The Cover Project doesn't have. As a backup for **PS2**, the whole library and full 300 dpi cover scans come from **[PlayStation DataCenter](https://psxdatacenter.com)**. For other older consoles, real scanned fronts, backs and spines from the **[LaunchBox Games Database](https://gamesdb.launchbox-app.com)** are stitched into a full printable cover, and if a game has no scans the app builds the spine and back itself, and world records from **[speedrun.com](https://www.speedrun.com)**. Thanks to all of them.

## Download

Get everything from the [Releases](../../releases) page:

| File | For | How to use |
|---|---|---|
| `Cover-Grabber.exe` | Windows 10/11 | Run it. It's unsigned, so if Windows warns you choose **More info → Run anyway**. Needs the Edge WebView2 runtime (built into Windows 11). |
| `Cover-Grabber.apk` | Android 10+ | Open it on your phone and allow "install unknown apps" when asked. Covers save to **Downloads/Game Covers**. |
| `Cover-Grabber-Extension.zip` | Chrome / Edge | Unzip, open `chrome://extensions` (or `edge://extensions`), turn on **Developer mode**, click **Load unpacked** and pick the folder. Then click the extension's icon. |
| `Cover-Maker.html` | Any browser | Just the cover maker as one web page (no cover downloading). |
| `Cover-Grabber-macOS.zip` | macOS 11+ (Apple Silicon & Intel) | Unzip and drag **Cover Grabber** to Applications. The first time, **right-click → Open** (it isn't notarised by Apple). |
| `Cover-Grabber-Linux.tar.gz` | Linux with WebKitGTK 4.1 | Extract, then run `./install.sh` to add it to your app menu, or run `./cover-grabber` directly. |

> 📋 **[Update log](CHANGELOG.md)** · ⚠ **[Known issues](KNOWN-ISSUES.md)**: please read before reporting a problem.

## Features

**Cover browser**
- Wii, Xbox 360, Xbox One, PS3, PS4, PS5, 3DS and DS, plus **35+ more consoles** (NES to Switch 2, PS1/PSP/Vita, original Xbox, Series X|S, Sega, Atari, Neo Geo…) in a **More consoles** menu, all from The Cover Project, with an "All" view and instant search
- Previews, region / format / case-type labels, one-click **Download** or **Download all**
- Saves to `Downloads\Game Covers\<Console>\Game Name.jpg`
- Ads and trackers blocked; game lists and previews cached for speed
- **Print at real size**: the Windows app prints through the normal Windows print window, drawing the cover at its exact size (phones and browsers get an exact-size PDF). Prints covers exactly the size of the case (picks the right case automatically), with front-only printing, a printer adjust setting and a 10 cm size test page
- **Cover preview on hover** (optional pictures on every card), and **9 styles**: Original (default), Midnight, Light, Wii, Xbox, PlayStation, Neon, Game Boy, Sunset
- **📚 My games**: owned / wishlist / play status, private notes, *missing covers*, stats, backup and restore
- **📷 Shelf scan** (from a photo or your camera), **🔎 barcode scan**, **📥 import a list** and **📚 shelf view** for My games
- **💷 Value**: one tap to live prices in £ (eBay UK sold, CeX, PriceCharting)
- **⚙ Settings** for style, printing defaults, updates and backups
- **📊 Stats**, **🖨 Print missing**, **🎲 What to play?**, sorting and **📄 CSV export** for My games
- **⬆ Update in the app** (Windows and Linux)
- **Print just the spine or a round disc label**, add **3 mm bleed**, and get a warning before printing a low-resolution cover
- **Update message** when a new version is out
- **About · Screenshots · World record** for each game, from Wikipedia/Wikidata, the libretro thumbnails project and speedrun.com
- **🖨 Print sheet**: print several covers at real size in one PDF, with fronts sharing pages
- **Favourites** ⭐, **recently viewed**, ← / → to flip between games
- Smarter search ("spiderman" finds *Spider-Man*, `&` = "and"), press Enter to open the top result, `/` to jump to search
- Click a cover to see it full size, or **copy the picture** to paste anywhere
- **Offline library**: every cover you download is also kept as a small (<1 MB) copy, so it works without internet

**Cover maker**
- Pick the real **case** you own (DVD, Blu-ray, 3DS, DS, Switch, 4K UHD, slim/thick DVD, jewel case, disc label…), with real print sizes at 300 dpi and a full wrap (back + spine + front)
- Pick a **console look**; its genuine strip and logo are copied from real covers on The Cover Project and placed exactly where that console puts them
- Search any game and drop in its **logo**, **front**, **back**, **spine**, **console logo** or **real banner** in one click, or cut out any part yourself
- Text, stickers, pictures (paste with Ctrl+V or drag and drop), barcode, undo/redo, snapping, autosave
- **Print** straight from the cover maker, or export **PNG** or a print-ready **PDF** at exact case size

![Cover maker](docs/cover-maker.png)

## How it works

The app is a tiny Go program that opens The Cover Project inside a Microsoft Edge WebView2 window and replaces
the page with its own interface (`app.js` and `designer.js`). It reads the site's normal pages the same way a
browser does, so you can pass the site's own security check if it appears. Native helpers in `main.go` save
files, block ads, keep the offline library and download images from the site's image server.

`docs/logo-check.png` shows the automatic console strip and logo extraction tested against real covers.

## Build it yourself

You need [Go](https://go.dev) 1.21+ (any OS, it cross-compiles):

```sh
# 1. icon + version info
cd tools/mkres && go mod tidy && go run . ../../icon.png ../../rsrc_windows_amd64.syso && cd ../..
# 2. the exe
go mod tidy
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-s -w -H windowsgui" -o Cover-Grabber.exe .
```

**Mac / Linux** (needs a C compiler; on Linux also `libgtk-3-dev libwebkit2gtk-4.1-dev`):

```sh
go mod tidy
CGO_ENABLED=1 go build -trimpath -ldflags "-s -w" -o cover-grabber .
```

The webview library asks pkg-config for `webkit2gtk-4.0`. On newer Linux, add a one-line alias `.pc` file for
`webkit2gtk-4.1`, as the workflow does.

GitHub Actions (`.github/workflows/build.yml`) builds the Windows exe, the Mac app, the Linux app, the Android APK,
the browser extension and the HTML cover maker. To publish a release, open **Actions → Build → Run workflow**,
type a version such as `1.5.0` and press **Run workflow**. Its description (update log + known issues) is written
from `CHANGELOG.md` and `KNOWN-ISSUES.md`. **Actions → Update release descriptions** refreshes every old release.

## Project layout

| File | What it is |
|---|---|
| `main.go` | Windows app: window, ad blocking, file saving, offline library, local offline page |
| `app.js` | Cover browser UI that runs on top of The Cover Project |
| `designer.js` | The cover maker |
| `third_party/go-webview2` | Patched copy of [jchv/go-webview2](https://github.com/jchv/go-webview2) (MIT) |
| `tools/mkres` | Embeds the icon and version info into the exe |
| `android/` | Android app (WebView wrapper with the same helpers as the Windows app) |
| `extension/` | Chrome / Edge extension (`shim.js` gives the app its helpers through extension APIs) |
| `web/shell.html` | The single-page cover maker |
| `tools/build-web.py` | Prepares the extension, the Android assets and the HTML cover maker |
| `icon.png`, `make_icon.py` | The app icon (original artwork) and the script that drew it |
