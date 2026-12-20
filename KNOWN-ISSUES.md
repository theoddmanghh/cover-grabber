# Known issues

Read this before reporting a problem. Most of these are expected, and most have an easy fix.

**Consoles that don't fully work yet**
- **PS2 isn't included.** We couldn't find a free source with full covers for every PS2 game, so it's left out for now.
- **Some consoles only have front covers.** If The Cover Project has nothing for a console, the app shows front box art from libretro instead, and the console's banner says so. Fronts can still be printed at the case's front size.
- **LaunchBox full covers for older consoles** (PS1, N64, GameCube, Xbox, Dreamcast, Saturn, PSP, Vita, SNES, Genesis) are new and not fully tested; some games won't match.

**Homebrew**
- **Homebrew needs the internet.** The lists come straight from the Open Shop Channel, the Homebrew App Store and Universal-DB, and are kept for a day. If a store is down, the last list you saw is used.
- **PS Vita and PSP homebrew aren't included yet.** The Vita homebrew database wasn't answering when this was made.
- **Wii apps are ranked by how well-known they are**, because the Open Shop Channel doesn't share download counts. Wii U and Switch are ranked by downloads, 3DS and DS by GitHub stars.
- **Homebrew boxes are made ahead of time from each app's own logo and pictures**, not scanned from real boxes, because homebrew never came in a box. They were checked by eye in batches, not one by one, so a few may have a fuzzy logo (Wii logos are small to start with) or a screenshot in an odd spot.
- **Apps with no logo or pictures anywhere are hidden**, about 60 of them. Apps added to the stores after the boxes were made won't show until their box is made.
- **Screenshots on the back only appear when the app's pages have them.** Most Wii apps have none, so their back has no screenshots.
- **Boxes are made at 150 dpi**, so they print fine at normal size but aren't as sharp as the full-size official covers.
- **The box goes into the cover maker as one picture.** Add text, stickers or your own art on top, but the logo and back text themselves can't be edited one by one.
- **The barcode on the back is decoration** and doesn't mean anything.
- **Cover Grabber doesn't download or install homebrew.** "About it" just opens the app's page.

**Updating**
- **Update now** works in the Windows and Linux apps. If Cover Grabber is in a folder it isn't allowed to change (like Program Files), the update can't be saved there; use **Download** instead, or keep the app somewhere like your Desktop or Documents.
- **Android:** if Android says the app can't be installed over the old one, uninstall the old version first (your My games list can be backed up in Settings first).
- **Mac:** updates are still downloaded from the release page.

**Scanning**
- **Shelf scan reads text, not pictures.** It works best with a sharp, straight-on photo in good light with the titles readable. Titles written only as a stylised logo (e.g. Samba de Amigo) usually can't be read; add those with the **"Missed one?"** box after the scan. Everything it adds can be undone with **↶**. The first scan downloads the text reader (about 10 MB), so you need to be online.
- **Barcode lookups** use a free product database (UPCitemdb) that allows about 100 lookups a day per person and doesn't know every game. When a lookup fails, the app reads the text on the box instead, which works best on the front of the box.
- **Use camera** needs a camera and permission to use it. If you have more than one, pick which in the list above the picture. It works in the Windows and Android apps; on Mac and Linux the camera may not open, so choose a photo instead.
- **Photo scans aren't in the browser extension.** Use the Windows, Mac, Linux or Android app for those.

**My games**
- **Print missing** looks up each game's cover one at a time, so a big collection takes a little while; the button shows its progress. It isn't available in the offline copy.
- **Sort by recently added** only knows dates for games added in 1.8.6 or later; older ones go to the end.
- **Prices you paid are in £ only**, and are only what you type in. Cover Grabber doesn't look up what a game is worth (use the 💷 Value tab for that).
- **Lent out** is a reminder for you, not a loan system: nothing is sent to the person who has the game.

**Value**
- **The 💷 Value tab opens live prices on eBay UK, CeX and PriceCharting** in your browser. Cover Grabber doesn't show prices itself, because there's no free source it's allowed to read them from, and prices change daily. On PriceCharting, switch the currency to £ at the top of the site.

**Printing extras**
- **Disc labels are made from the front art.** They aren't real disc art, and the 117 mm / 41 mm size fits most CD/DVD sticker sheets; check yours.

**Installing**
- **Windows says "Windows protected your PC".** The app isn't code-signed (that costs money), so SmartScreen warns about it. Click **More info → Run anyway**.
- **Android blocks the APK or Play Protect warns.** Allow *Install unknown apps* for your browser/Files app, then tap **Install anyway**. Needs Android 10 or newer.
- **The browser extension shows a "developer mode" warning.** That's normal for extensions installed from a zip. Keep it on, or the extension turns off.

- **Mac says "Cover Grabber can't be opened because Apple cannot check it".** The app isn't notarised by Apple (that costs money). **Right-click** the app → **Open** → **Open**. Only needed the first time. Still blocked? Go to *System Settings → Privacy & Security* and click **Open Anyway**.
- **Linux app won't start ("libwebkit2gtk-4.1" missing).** Install WebKitGTK: `sudo apt install libwebkit2gtk-4.1-0` (Ubuntu/Debian), `sudo dnf install webkit2gtk4.1` (Fedora) or `sudo pacman -S webkit2gtk-4.1` (Arch).

**Using it**
- **"The Cover Project wants a quick human check".** The site has a security check. Complete it yourself and the app comes straight back. The app never solves it for you, and it never will. If the site stops using the check, the app simply skips this step.
- **No PS2.** PS2 is left out of this version because no source had full covers for every PS2 game.
- **Full covers for other older consoles come from the LaunchBox Games Database.** Not every game has a back and spine scanned there; the scans are often 800 px wide, so prints look a bit softer than The Cover Project's. If LaunchBox changes its website, the full covers may stop showing until Cover Grabber is updated, and the app falls back to front art.
- **Some games (like many PS2 ones) only have front art.** The Cover Project has no covers for them, so Cover Grabber uses front box art from the libretro thumbnails project and **builds the spine and back itself** when you print. The front is the real box art, but the spine and back are made by the app (not the real ones), and the art is lower resolution than The Cover Project's scans. Use **🎨 Edit full cover** to change them.
- **The first time you open a console it takes a while.** The whole game list is downloaded once and then saved, so it's fast after that.
- **A cover won't print, copy or open in the cover maker.** Some covers on the site are PDFs, not pictures. Download it and print the PDF at **Actual size / 100%**.
- **Cover previews take a moment the first time.** Each one is fetched from The Cover Project the first time you hover (or when a card comes into view, if card pictures are on), then remembered. Games with no picture show a 🎮. Hover previews need a mouse, so on phones turn on card pictures in 🎨 Style instead.
- **The first time you open "All" it takes longer.** It now loads every console's game list (once a day, then it's saved).
- **A console from the More menu has odd-shaped covers** (e.g. cartridge boxes or jewel cases). The print window picks the closest case size from the picture's shape. Change the **Case size** if needed.
- **The cover maker's console looks** (strips and logos) are only for the main consoles. You can still use covers from any console in it.
- **Offline copies look softer.** Offline copies are squeezed under 1 MB to save space. Go online for full quality.
- **Automatic logo cutting isn't perfect** on unusual covers. Use ✂ to cut it out yourself.
- **📋 Copy picture doesn't work** in some Android versions and browsers. Use Download instead.
- **The site changed and something broke.** Cover Grabber reads The Cover Project's pages, so a big site redesign can break it until it's updated.

**Printing**
- **Use the Exact-size PDF option (the default).** In your PDF app's print window, set **Scale** to **Actual size / 100%**, not "Fit" or "Shrink oversized pages". Otherwise the PDF app resizes it.
- **Still the wrong size or off-centre with the PDF?** Every printer is a bit different. In the print window, click 🎯 **Alignment test**, measure the 4 gaps from the paper edge to the lines, and click **Fix it**. Every PDF after that is made to come out right on your printer. Redo it if you change printer or paper.
- **Using the Cover Grabber print screen and it comes out too small, too big or off to one side?** Some printers (or their drivers) shrink and shift everything. Click 🎯 **Alignment test**, measure the 4 gaps from the paper edge to the lines, then click **Fix it**. It's saved per printer.
- **Only slightly off?** Print the 📏 **Size test** and measure the square. If it isn't 100 mm, set **Printer adjust** to 10000 ÷ what you measured (e.g. 103 mm → 97%). It's remembered.
- **PDF versions (Android, HTML, extension):** if the print screen has a *Scale* or *Fit to page* option, pick **Actual size / 100%**.
- **Your printer's own settings can still change it.** If the printer's *Preferences / Properties* has **Borderless**, **Fit to page**, **Zoom** or **Poster** turned on, turn them off. Those happen inside the printer after the app has sent the page.
- **DVD-size covers don't fit on US Letter paper.** A DVD wrap is 273 mm tall when turned, and Letter is only 279 mm, so the printer's margins cut it. Use **A4** (or bigger) paper, or **Front only**.
- **DS, 3DS and Switch case sizes are approximate.** Do a test print first. Covers bigger than the paper get their edges cut off. Use **Front only** or bigger paper.

**Game info (About tab)**
- **About, Screenshots or World record missing for a game?** These come from Wikipedia, the libretro thumbnails project and speedrun.com, which sometimes name games differently. If a game can't be matched exactly, that section simply hides. Xbox One, PS5 and Switch have no libretro screenshots.
- **Screenshots stop loading after a lot of browsing.** The screenshot lists come from GitHub, which allows about 60 lookups an hour without an account. Each console's list is saved for a week, so this rarely happens. Wait a bit and it comes back.
- **My games is saved on this device only.** Use *My games → ⋯ → Back up* to keep a copy or move it to another computer.

**Mac & Linux**
- Printing opens an exact-size PDF in Preview / your PDF viewer. Print it at **100% / Actual size** (in Preview: *Scale 100%*, not "Scale to fit"). The alignment test and printer shift are Windows-only for now.
- The Mac and Linux apps are newer and less tested than Windows. Please report anything odd.

**iPhone**
- There's no iPhone app. Use the **HTML version** (the cover maker) in **Safari**. Opening it from the Files app preview can stop it from working or saving.

**Other**
- Unofficial fan tool, not affiliated with The Cover Project. All artwork belongs to its owners.
