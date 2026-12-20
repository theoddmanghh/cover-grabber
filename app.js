/* Cover Grabber — runs on top of thecoverproject.net inside the app window
   (online), or on a tiny local page (offline library).
   All covers come from The Cover Project (https://www.thecoverproject.net). */
(function () {
  if (window.top !== window) return;
  var LOCAL = window.__CG_LOCAL || '__LOCAL__';
  var onSite = /(^|\.)thecoverproject\.net$/i.test(location.hostname);
  var onLocal = location.href.indexOf(LOCAL) === 0 || (location.hostname === '127.0.0.1' && LOCAL.indexOf(location.host) >= 0);
  if (!onSite && !onLocal) return;
  if (window.__coverGrabber) return;
  window.__coverGrabber = true;

  var OFFLINE = onLocal;
  var rawView = /[?&]cgsite=1/.test(location.search);
  var SITE = 'https://www.thecoverproject.net';
  var SUPPORT = 'https://www.thecoverproject.net/';

  var PLATFORMS = [
    { key: 'wii',  label: 'Wii',      re: /\bwii\b(?!\s*-?\s*u\b)/i,           color: '#3fb6f0' },
    { key: 'x360', label: 'Xbox 360', re: /xbox\s*360/i,                       color: '#7bc043' },
    { key: 'xone', label: 'Xbox One', re: /xbox\s*one/i,                       color: '#2e9e3e' },
    { key: 'ps3',  label: 'PS3',      re: /(playstation|ps)\s*-?\s*3(?!\d)/i,  color: '#3d4bd6' },
    { key: 'ps4',  label: 'PS4',      re: /(playstation|ps)\s*-?\s*4(?!\d)/i,  color: '#2a6fdb' },
    { key: 'ps5',  label: 'PS5',      re: /(playstation|ps)\s*-?\s*5(?!\d)/i,  color: '#c9d3e6' },
    { key: '3ds',  label: '3DS',      re: /\b(new\s+)?(nintendo\s+)?3ds\b/i,  color: '#e4322b' },
    { key: 'ds',   label: 'DS',       re: /(^|\s)(nintendo\s+)?ds(\s|$)/i,     color: '#a7aab3' },
    { key: 'ps1',  label: 'PS1',      re: /^(sony\s*)?(playstation|psx|ps\s*one|psone|ps1)(\s*1)?$/i, color: '#8e9aaf', retro: true },
    { key: 'n64',  label: 'N64',      re: /nintendo\s*64|^n64$/i, color: '#2e8b57', retro: true }
  ];
  // Lots more consoles: shown only if The Cover Project has them (the site's own console list
  // decides). "not" keeps similar names apart (PlayStation vs PlayStation 2, Xbox vs Xbox 360...).
  var MORE = [
    { key: 'nes',   label: 'NES',            group: 'Nintendo',    re: /^(nintendo\s*)?(nes|nintendo entertainment system|famicom)$/i, color: '#c0392b' },
    { key: 'snes',  label: 'SNES',           group: 'Nintendo',    re: /super\s*(nintendo|nes|famicom)|^snes$/i, color: '#7d5ba6' },
    { key: 'gc',    label: 'GameCube',       group: 'Nintendo',    re: /game\s*cube/i, color: '#6a5acd' },
    { key: 'wiiu',  label: 'Wii U',          group: 'Nintendo',    re: /wii\s*-?\s*u\b/i, color: '#1fa3d6' },
    { key: 'sw',    label: 'Switch',         group: 'Nintendo',    re: /switch/i, not: /switch\s*2|lite/i, color: '#e60012' },
    { key: 'sw2',   label: 'Switch 2',       group: 'Nintendo',    re: /switch\s*2/i, color: '#ff3b47' },
    { key: 'gb',    label: 'Game Boy',       group: 'Nintendo',    re: /^(nintendo\s*)?game\s*boy$/i, color: '#8b956d' },
    { key: 'gbc',   label: 'Game Boy Color', group: 'Nintendo',    re: /game\s*boy\s*colou?r/i, color: '#e3a21a' },
    { key: 'gba',   label: 'Game Boy Advance', group: 'Nintendo',  re: /game\s*boy\s*advance|^gba$/i, color: '#5b4fbf' },
    { key: 'vb',    label: 'Virtual Boy',    group: 'Nintendo',    re: /virtual\s*boy/i, color: '#b3001b' },
    { key: 'psp',   label: 'PSP',            group: 'PlayStation', re: /playstation\s*portable|^psp$/i, color: '#4a4a55' },
    { key: 'vita',  label: 'PS Vita',        group: 'PlayStation', re: /vita/i, color: '#1f6fb2' },
    { key: 'xbox',  label: 'Xbox',           group: 'Xbox',        re: /^(microsoft\s*)?xbox(\s*\(?original\)?|\s*classic)?$/i, color: '#3c7a2a' },
    { key: 'xsx',   label: 'Xbox Series X|S', group: 'Xbox',       re: /xbox\s*series/i, color: '#107c10' },
    { key: 'sms',   label: 'Master System',  group: 'Sega',        re: /master\s*system/i, color: '#d0021b' },
    { key: 'gen',   label: 'Genesis / Mega Drive', group: 'Sega',  re: /genesis|mega\s*drive/i, color: '#1b1b1b' },
    { key: 'scd',   label: 'Sega CD',        group: 'Sega',        re: /(sega|mega)\s*-?\s*cd/i, color: '#4b4b8f' },
    { key: 's32x',  label: 'Sega 32X',       group: 'Sega',        re: /32\s*x/i, color: '#a32020' },
    { key: 'sat',   label: 'Saturn',         group: 'Sega',        re: /saturn/i, color: '#2d3e8c' },
    { key: 'dc',    label: 'Dreamcast',      group: 'Sega',        re: /dreamcast/i, color: '#f26b22' },
    { key: 'gg',    label: 'Game Gear',      group: 'Sega',        re: /game\s*gear/i, color: '#333a44' },
    { key: 'tg16',  label: 'TurboGrafx-16',  group: 'Other',       re: /turbo\s*-?\s*grafx|pc\s*-?\s*engine/i, color: '#e05a00' },
    { key: 'neo',   label: 'Neo Geo',        group: 'Other',       re: /neo\s*-?\s*geo/i, not: /pocket/i, color: '#c49a00' },
    { key: 'ngp',   label: 'Neo Geo Pocket', group: 'Other',       re: /neo\s*-?\s*geo\s*pocket/i, color: '#9c7a00' },
    { key: '3do',   label: '3DO',            group: 'Other',       re: /\b3do\b/i, color: '#b8860b' },
    { key: 'jag',   label: 'Atari Jaguar',   group: 'Atari',       re: /jaguar/i, color: '#8b0000' },
    { key: 'a2600', label: 'Atari 2600',     group: 'Atari',       re: /2600/, color: '#a0522d' },
    { key: 'a5200', label: 'Atari 5200',     group: 'Atari',       re: /5200/, color: '#8b5a2b' },
    { key: 'a7800', label: 'Atari 7800',     group: 'Atari',       re: /7800/, color: '#704214' },
    { key: 'lynx',  label: 'Atari Lynx',     group: 'Atari',       re: /lynx/i, color: '#5c4033' },
    { key: 'cv',    label: 'ColecoVision',   group: 'Other',       re: /coleco/i, color: '#2f4f4f' },
    { key: 'intv',  label: 'Intellivision',  group: 'Other',       re: /intellivision/i, color: '#7a6a3a' },
    { key: 'cdi',   label: 'CD-i',           group: 'Other',       re: /\bcd\s*-?\s*i\b/i, color: '#556b2f' },
    { key: 'pc',    label: 'PC',             group: 'Other',       re: /^(pc|windows|pc\s*games?|computer|ibm\s*pc|dos)$/i, color: '#607080' }
  ];
  var GROUPS = ['Nintendo', 'PlayStation', 'Xbox', 'Sega', 'Atari', 'Other'];
  function allPlats() { return PLATFORMS.concat(state.extra || []); }
  function platOf(k) { return allPlats().find(function (x) { return x.key === k; }); }
  function autoColor(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return 'hsl(' + h + ',55%,48%)'; }
  /* ---------- styles (themes) ---------- */
  var THEMES = {
    original: { name: 'Original',      scheme: 'dark',  bg: '#15131c', bg2: '#1a1722', bg3: '#0c0b10', s1: '#211e2b', s2: '#2a2636', bd: '#34303f', bd2: '#4a4360', tx: '#f2f0f7', tx2: '#ddd9e8', mut: '#9d97ad', mut2: '#6f6a7d', ac: '#ffd23f', ac2: '#ffe066', h1: '#ffcf1f', h2: '#ffb703', onac: '#1d1a24', inbg: '#fffbea' },
    midnight: { name: 'Midnight',     scheme: 'dark',  bg: '#0d1424', bg2: '#111a2e', bg3: '#070c17', s1: '#15203a', s2: '#1c2a4a', bd: '#26365c', bd2: '#34497a', tx: '#eaf1ff', tx2: '#c9d6f2', mut: '#8b9bc0', mut2: '#5f6f94', ac: '#5ab0ff', ac2: '#8fcaff', h1: '#2f6fe0', h2: '#5ab0ff', onac: '#06122a', inbg: '#eef5ff' },
    light:    { name: 'Light',        scheme: 'light', bg: '#f4f2f8', bg2: '#ebe8f2', bg3: '#ffffff', s1: '#ffffff', s2: '#f1eef7', bd: '#ddd8e8', bd2: '#c5bfd6', tx: '#1d1a24', tx2: '#3a3548', mut: '#6f6a7d', mut2: '#8e889e', ac: '#e0a800', ac2: '#f5c518', h1: '#ffcf1f', h2: '#ffb703', onac: '#1d1a24', inbg: '#ffffff' },
    wii:      { name: 'Wii',          scheme: 'light', bg: '#eef3f7', bg2: '#e2eaf1', bg3: '#ffffff', s1: '#ffffff', s2: '#f2f7fb', bd: '#cfdbe6', bd2: '#b4c6d6', tx: '#2b3440', tx2: '#46525f', mut: '#7a8896', mut2: '#9aa6b2', ac: '#34bfff', ac2: '#6fd2ff', h1: '#ffffff', h2: '#d9eefc', onac: '#0b2a3d', inbg: '#ffffff' },
    xbox:     { name: 'Xbox',         scheme: 'dark',  bg: '#0e0f0e', bg2: '#121412', bg3: '#070807', s1: '#181b18', s2: '#202520', bd: '#2b322b', bd2: '#3c463c', tx: '#eef5ee', tx2: '#cfdccf', mut: '#8fa08f', mut2: '#617061', ac: '#5dc21e', ac2: '#8ee05a', h1: '#107c10', h2: '#3fa52a', onac: '#06140a', inbg: '#f1fbec' },
    ps:       { name: 'PlayStation',  scheme: 'dark',  bg: '#00122e', bg2: '#001a40', bg3: '#000a1c', s1: '#05224f', s2: '#0a2c63', bd: '#123a7a', bd2: '#1d4f9e', tx: '#f0f5ff', tx2: '#cddcf7', mut: '#8ea6d1', mut2: '#5e78a8', ac: '#3d8bff', ac2: '#7ab0ff', h1: '#00439c', h2: '#0070d1', onac: '#ffffff', inbg: '#eef4ff' },
    neon:     { name: 'Neon',         scheme: 'dark',  bg: '#120a1f', bg2: '#170d28', bg3: '#0a0512', s1: '#1e1133', s2: '#271643', bd: '#3a2160', bd2: '#52308a', tx: '#fbefff', tx2: '#e3cff5', mut: '#a68cc4', mut2: '#735a94', ac: '#ff3cac', ac2: '#ff7cc8', h1: '#784ba0', h2: '#ff3cac', onac: '#ffffff', inbg: '#fff0fa' },
    gameboy:  { name: 'Game Boy',     scheme: 'dark',  bg: '#0f380f', bg2: '#123f12', bg3: '#0a2a0a', s1: '#1c4d1c', s2: '#255a25', bd: '#306230', bd2: '#4a7a2a', tx: '#e0f8cf', tx2: '#c4e8a8', mut: '#8bac0f', mut2: '#6b8c0c', ac: '#9bbc0f', ac2: '#b7d63a', h1: '#8bac0f', h2: '#9bbc0f', onac: '#0f380f', inbg: '#e8f8d8' },
    sunset:   { name: 'Sunset',       scheme: 'dark',  bg: '#1d0f14', bg2: '#24131a', bg3: '#12080c', s1: '#2c1720', s2: '#371d29', bd: '#4a2636', bd2: '#663349', tx: '#fff1ec', tx2: '#f3d6cd', mut: '#c49a8f', mut2: '#8f6b63', ac: '#ff8c42', ac2: '#ffb07a', h1: '#ff5f6d', h2: '#ffc371', onac: '#2a0d06', inbg: '#fff6f0' }
  };
  // Each Original (1.6.0) colour has its own slot, so Original stays exactly as it was.
  var ORIG_SLOTS = { ffd23f55: 'acA', '1d1a2422': 'onacA', ffd23f: 'ac', ffe066: 'ac2', ffcf1f: 'h1', ffb703: 'h2', '1d1a24': 'onac', fffbea: 'inbg',
    '15131c': 'bg', '1a1722': 'bg2', '14121b': 'bg2', '100e16': 'bg3', '0c0b10': 'bg3', '111': 'bg3',
    '221f2c': 's1', '211e2b': 's1', '1c1925': 's1', '241f2e': 's1', '2a2636': 's2', '2c2838': 's2', '282434': 's2', '2e2940': 's2',
    '34303f': 'bd', '2f2b3b': 'bd', '3a3548': 'bd', '4a4360': 'bd2', f2f0f7: 'tx', ddd9e8: 'tx2', b7b1c6: 'tx2', '9d97ad': 'mut', '8e889e': 'mut', '6f6a7d': 'mut2', '6f6980': 'mut2' };
  function applyTheme(k) {
    if (k === 'classic') k = 'original';
    var t = THEMES[k] || THEMES.original, css = '';
    if (t !== THEMES.original) { // Original = no overrides at all
      var v = {}; ['bg', 'bg2', 'bg3', 's1', 's2', 'bd', 'bd2', 'tx', 'tx2', 'mut', 'mut2', 'ac', 'ac2', 'h1', 'h2', 'onac', 'inbg'].forEach(function (n) { v[n] = t[n]; });
      v.acA = t.ac + '55'; v.onacA = t.onac + '22';
      css = ':root{--scheme:' + t.scheme;
      for (var n in v) css += ';--' + n + ':' + v[n];
      for (var o in ORIG_SLOTS) css += ';--o' + o + ':' + v[ORIG_SLOTS[o]];
      css += '}';
    }
    var st = document.getElementById('cg-theme');
    if (!st) { st = document.createElement('style'); st.id = 'cg-theme'; st.setAttribute('data-cg', '1'); (document.head || document.documentElement).appendChild(st); }
    st.textContent = css;
    state.theme = THEMES[k] ? k : 'original';
  }
  var CACHE_HOURS = 24;
  var OFFLINE_MAX_BYTES = 900 * 1024; // offline copies are squeezed under ~0.9 MB

  /* ---------- splash: covers the screen from the very first moment ---------- */
  var splashCss, splash;
  function addSplash() {
    if (rawView || splash) return;
    var root = document.documentElement;
    if (!root) return false;
    splashCss = document.createElement('style');
    splashCss.id = 'cg-splash-css';
    splashCss.textContent = 'html{background:#15131c!important}body{visibility:hidden!important}' +
      '#cg-splash{position:fixed;inset:0;z-index:2147483647;background:#15131c;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;font:600 15px "Segoe UI",system-ui,sans-serif;color:#cfc9dc;transition:opacity .25s;visibility:visible!important}' +
      '#cg-splash .cg-l{width:96px;height:96px;background:url(__ICON__) center/contain no-repeat;animation:cgb 1.2s ease-in-out infinite}' +
      '#cg-splash .cg-d{width:140px;height:4px;border-radius:4px;background:#2a2636;overflow:hidden}' +
      '#cg-splash .cg-d:after{content:"";display:block;width:40%;height:100%;background:#ffd23f;border-radius:4px;animation:cgs 1s ease-in-out infinite}' +
      '@keyframes cgb{50%{transform:translateY(-6px) rotate(-3deg)}}@keyframes cgs{0%{transform:translateX(-100%)}100%{transform:translateX(250%)}}';
    root.appendChild(splashCss);
    splash = document.createElement('div');
    splash.id = 'cg-splash';
    splash.innerHTML = '<div class="cg-l"></div><div>Cover Grabber</div><div class="cg-d"></div>';
    root.appendChild(splash);
    return true;
  }
  if (!addSplash() && !rawView) {
    var mo = new MutationObserver(function () { if (addSplash()) mo.disconnect(); });
    mo.observe(document, { childList: true, subtree: true });
  }
  function hideSplash() {
    if (!splash) return;
    var s1 = splash, s2 = splashCss; splash = null;
    if (s2) s2.textContent = s2.textContent.replace('body{visibility:hidden!important}', '');
    s1.style.opacity = '0';
    setTimeout(function () { s1.remove(); }, 300);
  }
  function keepOnTop() { // re-attach if the page rewrites <html>
    if (splash && !splash.isConnected && document.documentElement) {
      document.documentElement.appendChild(splashCss); document.documentElement.appendChild(splash);
    }
  }

  function isChallenge() {
    return /just a moment|attention required|security verification/i.test(document.title) ||
      !!document.querySelector('#challenge-form, #challenge-stage, .cf-turnstile, #cf-wrapper, [name="cf-turnstile-response"]') ||
      location.pathname.indexOf('/cdn-cgi/') === 0;
  }

  function start() {
    keepOnTop();
    if (rawView) return hideSplash();
    if (!OFFLINE && isChallenge()) {
      // Usually passes on its own in a second and reloads; only show it if it needs a click.
      setTimeout(function () { if (isChallenge()) hideSplash(); }, 4500);
      return;
    }
    takeOver(OFFLINE ? [] : collectCatLinks(document));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  /* ---------- helpers ---------- */
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'class') e.className = attrs[k];
      else if (k === 'text') e.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  window.__cgEl = el;
  // Own helpers: the site's old Prototype.js library breaks the browser's built-in find/filter on page lists.
  function findIn(list, fn) { for (var i = 0; i < list.length; i++) if (fn(list[i], i)) return list[i]; return undefined; }
  function filterIn(list, fn) { var out = []; for (var i = 0; i < list.length; i++) if (fn(list[i], i)) out.push(list[i]); return out; }
  function abs(href, base) { try { return new URL(href, base || location.href).href; } catch (e) { return null; } }
  function clean(s) { return (s || '').replace(/\s+/g, ' ').trim(); }
  var native = function (n) { return typeof window[n] === 'function'; };

  async function cacheGet(k) {
    try { if (native('cgCacheGet')) { var v = await window.cgCacheGet(k); if (v) return JSON.parse(v); } } catch (e) {}
    try { return JSON.parse(localStorage.getItem('cg_' + k)); } catch (e) { return null; }
  }
  async function cachePut(k, v) {
    var s = JSON.stringify(v);
    try { if (native('cgCachePut')) await window.cgCachePut(k, s); } catch (e) {}
    try { localStorage.setItem('cg_' + k, s); } catch (e) {}
  }

  var DIAG = window.__cgDiag = [];
  function dlog() { var m = Array.prototype.slice.call(arguments).map(function (x) { return typeof x === 'string' ? x : JSON.stringify(x); }).join(' '); DIAG.push(new Date().toISOString().slice(11, 19) + ' ' + m); if (DIAG.length > 400) DIAG.shift(); }
  function tfetch(url, ms, opts) {
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, ms || 30000);
    var same = true; try { same = new URL(url, location.href).host === location.host; } catch (e) {}
    return fetch(url, Object.assign({ credentials: same ? 'include' : 'omit', signal: ctl.signal }, opts || {}))
      .catch(function (e) { if (e.name === 'AbortError') throw new Error('timed out'); throw e; })
      .finally(function () { clearTimeout(t); });
  }
  async function getDoc(path) {
    var r = await tfetch(path, 30000);
    var txt = await r.text();
    var doc = new DOMParser().parseFromString(txt, 'text/html');
    dlog('PAGE', path, '->', r.status, r.url, 'title=' + (doc.title || '').slice(0, 60), 'len=' + txt.length,
      'game_id=' + doc.querySelectorAll('a[href*="game_id="]').length, 'cover_id=' + doc.querySelectorAll('a[href*="cover_id="]').length,
      'download=' + doc.querySelectorAll('a[href*="download"]').length);
    if (/just a moment|attention required/i.test(doc.title || '')) {
      var err = new Error('verify'); err.verify = true; throw err;
    }
    return { doc: doc, url: r.url || abs(path) };
  }

  function collectCatLinks(doc) {
    var out = [];
    doc.querySelectorAll('a[href*="cat_id="]').forEach(function (a) {
      var m = /cat_id=(\d+)/.exec(a.getAttribute('href'));
      var t = clean(a.textContent || a.getAttribute('title') || '');
      if (m && t) out.push({ id: m[1], text: t });
    });
    return out;
  }

  // Every console The Cover Project lists beyond the main 8: curated names first, then anything else as-is.
  function matchExtras(links) {
    var used = {}, out = [];
    PLATFORMS.forEach(function (p) { if (state.catIds[p.key]) used[state.catIds[p.key]] = 1; });
    MORE.forEach(function (p) {
      var hit = links.find(function (l) { return !used[l.id] && p.re.test(l.text) && !(p.not && p.not.test(l.text)); });
      if (hit) { used[hit.id] = 1; out.push({ key: p.key, label: p.label, color: p.color, group: p.group, id: hit.id }); }
    });
    var seen = {};
    links.forEach(function (l) {
      if (used[l.id] || seen[l.id]) return; seen[l.id] = 1;
      var t = clean(l.text);
      if (/(playstation|^ps)\s*-?\s*2(?!\d)/i.test(t)) return; // PS2 is left out: no reliable full covers
      if (t.length < 2 || t.length > 40 || /^\d+$/.test(t) || /^(all|more|recent|new|top|home|search|request|browse|view all)/i.test(t)) return;
      out.push({ key: 'c' + l.id, label: t, color: autoColor(t), group: 'Other', id: l.id });
    });
    return out;
  }
  function setExtras(list) {
    state.extra = (list || []).filter(function (p) { return p.key !== 'ps2' && !/(playstation|^ps)\s*-?\s*2(?!\d)/i.test(p.label || '') && !PLATFORMS.some(function (m) { return m.key === p.key; }); }).map(function (p) { state.catIds[p.key] = p.id; return { key: p.key, label: p.label, color: p.color, group: p.group || 'Other', id: p.id }; });
  }

  function matchPlatforms(links) {
    var map = {};
    PLATFORMS.forEach(function (p) {
      var hit = links.find(function (l) {
        if (!p.re.test(l.text)) return false;
        if (p.key === 'wii' && /\bu\b|wiiware|virtual/i.test(l.text)) return false;
        if (p.key === 'xone' && /series/i.test(l.text)) return false;
        if (p.key === 'ds' && /3ds|dsi\s*ware/i.test(l.text)) return false;
        return true;
      });
      if (hit) map[p.key] = hit.id;
    });
    return map;
  }

  /* ---------- UI ---------- */
  var state = { platform: 'wii', games: {}, query: '', shown: 240, catIds: {}, offlineIdx: {}, onlyOffline: OFFLINE, favs: {}, recent: [], extra: [], srcLr: {}, theme: 'original', pics: true, col: {}, colFilter: 'all', queue: [] };
  var APP_VERSION = '1.9.1';
  function isFav(g) { return !!state.favs[g.p + ':' + g.id]; }
  function toggleFav(g) {
    var k = g.p + ':' + g.id;
    if (state.favs[k]) delete state.favs[k]; else state.favs[k] = { id: g.id, t: g.t, p: g.p };
    cachePut('favs', state.favs);
    toast(state.favs[k] ? '⭐ Added to favourites' : 'Removed from favourites');
    return !!state.favs[k];
  }
  function addRecent(g) {
    state.recent = [{ id: g.id, t: g.t, p: g.p }].concat(state.recent.filter(function (x) { return !(x.id === g.id && x.p === g.p); })).slice(0, 12);
    cachePut('recent', state.recent);
  }
  // Loose matching: "spiderman" finds "Spider-Man", "&" = "and", accents and punctuation ignored.
  function norm(s) {
    return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  var ui = {};

  async function refreshOfflineIdx() {
    try { if (native('cgOfflineIndex')) state.offlineIdx = JSON.parse(await window.cgOfflineIndex()) || {}; } catch (e) {}
  }
  function offKey(g) { return label(g.p) + ':' + g.id; }
  function offlineGame(g) { return state.offlineIdx[offKey(g)]; }

  function cleanBuiltins() {
    try { delete Array.prototype.toJSON; delete String.prototype.toJSON; delete Object.prototype.toJSON; delete Hash; } catch (e) {}
  }
  function takeOver(initialLinks) {
    cleanBuiltins();
    if (!OFFLINE) { try { window.stop(); } catch (e) {} }
    document.title = 'Cover Grabber';
    document.querySelectorAll('link[rel="stylesheet"], style, script, iframe, object, embed').forEach(function (n) { if (n.id !== 'cg-splash-css') n.remove(); });
    document.documentElement.removeAttribute('style');
    document.body = document.createElement('body');
    Array.prototype.slice.call(document.documentElement.children).forEach(function (n) {
      if (n !== document.head && n !== document.body && n.id !== 'cg-splash' && n.id !== 'cg-splash-css') n.remove();
    });
    document.querySelectorAll('meta[name="viewport"]').forEach(function (m) { m.remove(); });
    document.head.appendChild(el('meta', { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' }));
    document.head.appendChild(el('style', { text: CSS }));
    // Anything the site's leftover code tries to add later (ads, popups) gets removed.
    new MutationObserver(function (muts) {
      muts.forEach(function (m) { m.addedNodes.forEach(function (n) {
        if (n.nodeType !== 1 || n.id === 'cg-splash' || n.id === 'cg-splash-css') return;
        if (n.hasAttribute('data-cg')) return;
        if (n.parentNode === document.body && !n.classList.contains('cg')) n.remove();
        else if (n.parentNode === document.documentElement && n !== document.head && n !== document.body) n.remove();
        else if (/^(IFRAME|SCRIPT|OBJECT|EMBED|INS)$/.test(n.tagName)) n.remove();
      }); });
    }).observe(document.documentElement, { childList: true, subtree: true });

    ui.root = el('div', { class: 'cg v2' });
    ui.chips = el('nav', { class: 'chips snav' });
    ui.viewTitle = el('h1', { class: 'vtitle' });
    ui.search = el('input', { class: 'search', type: 'search', placeholder: 'Search games…  (e.g. Halo, Mario, Gran Turismo)', autofocus: 'autofocus' });
    ui.status = el('div', { class: 'status' });
    ui.grid = el('div', { class: 'grid' });
    ui.more = el('button', { class: 'more', text: 'Show more', onclick: function () { state.shown += 240; render(); } });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
      if (es[0].isIntersecting && ui.more.style.display !== 'none') { state.shown += 240; render(); }
    }, { rootMargin: '800px' }).observe(ui.more);
    ui.toast = el('div', { class: 'toast' });
    ui.panel = el('div', { class: 'panel hidden' });
    ui.offToggle = el('label', { class: 'offtoggle' }, [
      el('input', { type: 'checkbox', onchange: function (e) { state.onlyOffline = e.target.checked; state.shown = 240; render(); } }),
      ' Only show games saved for offline'
    ]);
    if (state.onlyOffline) ui.offToggle.firstChild.checked = true;
    ui.bulk = el('button', { class: 'ghost sm2 hidden', onclick: bulkSave });
    ui.style = el('button', { class: 'ghost sm2', title: 'Change how the app looks', text: '🎨 Style', onclick: function (e) { e.stopPropagation(); openStyles(); } });
    ui.settings = el('button', { class: 'slink', title: 'All settings', text: '⚙ Settings', onclick: function (e) { e.stopPropagation(); openSettings(); } });
    ui.recent = el('div', { class: 'recent hidden' });
    ui.queue = el('button', { class: 'ghost sm2 hidden', title: 'Covers waiting to be printed together', onclick: function (e) { e.stopPropagation(); openQueue(); } });
    ui.colbar = el('div', { class: 'colbar hidden' });

    var modeBtn = OFFLINE
      ? el('button', { class: 'ghost', title: 'Reconnect to The Cover Project', onclick: function () { if (native('cgGo')) window.cgGo('online'); else location.href = SITE; } }, ['🌐', el('span', { class: 'lbl', text: ' Go online' })])
      : el('button', { class: 'ghost', title: 'Covers you saved for offline', onclick: function () { if (native('cgGo')) window.cgGo('offline'); } }, ['📦', el('span', { class: 'lbl', text: ' Offline library' })]);

    var brand = el('div', { class: 'brand' }, [
      el('div', { class: 'logo' }),
      el('div', {}, [el('div', { class: 'name' }, ['Cover Grabber', OFFLINE ? el('span', { class: 'badge', text: 'OFFLINE' }) : null]),
        el('div', { class: 'tag', text: 'Game covers from The Cover Project' })])
    ]);
    var header = el('div', { class: 'topbar' }, [
      el('label', { class: 'sbox' }, [el('span', { class: 'sicon', text: '⌕' }), ui.search, el('kbd', { text: '/' })]),
      el('button', { class: 'ghost', title: 'Make a cover', onclick: function () { if (window.__cgDesigner) window.__cgDesigner.open(); } }, ['🎨', el('span', { class: 'lbl', text: ' Make a cover' })]),
      modeBtn,
      el('button', { class: 'ghost', title: 'Open your Game Covers folder', onclick: function () {
        if (native('cgOpenFolder')) window.cgOpenFolder('').catch(function (e) { toast('Could not open folder: ' + e); });
        else toast('Covers go to Downloads\\Game Covers');
      } }, ['📁', el('span', { class: 'lbl', text: ' Open folder' })])
    ]);

    var footer = el('div', { class: 'sfoot' }, [
      el('span', { class: 'credit' }, ['All covers come from ',
        el('a', { href: '#', text: 'The Cover Project', onclick: function (e) { e.preventDefault(); openExternal(SITE + '/'); } }),
        '. Unofficial fan tool.'
      ]),
      el('span', { class: 'ver' }, ['v' + APP_VERSION + ' · Made in the UK 🇬🇧 · ',
        el('a', { href: '#', text: 'What\'s new', onclick: function (e) { e.preventDefault(); openExternal('https://github.com/theoddmanghh/cover-grabber/blob/main/CHANGELOG.md'); } }), ' · ',
        el('a', { href: '#', text: 'Known issues', onclick: function (e) { e.preventDefault(); openExternal('https://github.com/theoddmanghh/cover-grabber/blob/main/KNOWN-ISSUES.md'); } })]),
      el('div', { class: 'sfbtns' }, [
        el('button', { class: 'slink', text: '🩺 Test connection', onclick: function (e) { selfTest(e.currentTarget); } }),
        el('a', { href: '#', class: 'slink support', text: '❤ Support The Cover Project', onclick: function (e) { e.preventDefault(); openExternal(SUPPORT); } })])
    ]);
    ui.style.className = 'slink'; ui.queue.className = 'slink qbtn hidden';
    ui.hbTog = hbToggle();
    var side = el('aside', { class: 'side' }, [brand, ui.hbTog, ui.chips, el('div', { class: 'stools' }, [ui.queue, ui.style, ui.settings]), footer]);
    var main = el('main', { class: 'main' }, [header,
      (ui.hero = el('div', { class: 'vhead hero' }, [(ui.heroMark = el('div', { class: 'hmark' })), el('div', { class: 'htext' }, [(ui.heroKicker = el('div', { class: 'hkick' })), ui.viewTitle, ui.status]), el('div', { class: 'vtools' }, [ui.bulk, ui.offToggle, (ui.hbTools = el('div', { class: 'hbtools hidden' }))])])),
      ui.colbar, ui.recent, ui.grid, ui.more]);
    ui.root.append(side, main, ui.panel, ui.toast);
    document.body.appendChild(ui.root);

    ui.search.addEventListener('input', function () { state.query = ui.search.value; state.shown = 240; render(); });
    ui.search.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { var l = currentList(); if (l.length) { e.preventDefault(); openGame(l[0]); } }
    });
    document.addEventListener('keydown', function (e) {
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '') || (e.target && e.target.isContentEditable);
      var designerOpen = document.querySelector('.dz:not(.hidden)');
      if (e.key === 'Escape') { if (document.querySelector('.lightbox')) document.querySelector('.lightbox').remove(); else closePanel(); }
      if (!typing && !designerOpen && e.key === '/') { e.preventDefault(); ui.search.focus(); ui.search.select(); }
      if (!typing && !designerOpen && e.key === '?') { e.preventDefault(); showShortcuts(); }
      if (!typing && !designerOpen && !ui.panel.classList.contains('hidden') && !document.querySelector('.lightbox') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault(); stepGame(e.key === 'ArrowRight' ? 1 : -1);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f' && !document.querySelector('.dz:not(.hidden)')) { e.preventDefault(); ui.search.focus(); ui.search.select(); }
    });

    buildChips();
    if (!onLocal) setTimeout(checkUpdate, 4000);
    requestAnimationFrame(function () { requestAnimationFrame(hideSplash); });
    window.__cgToast = toast;
    window.__cgSaveBlob = saveBlobNative;

    try { var lt = localStorage.getItem('cg_theme'); if (lt) applyTheme(lt); state.pics = localStorage.getItem('cg_pics') !== '0'; state.shelfView = localStorage.getItem('cg_shelf') === '1'; state.colSort = localStorage.getItem('cg_colsort') || 'name'; } catch (e) { }
    cacheGet('theme').then(function (t) { if (t && THEMES[t] && t !== state.theme) applyTheme(t); }, function () { });
    cacheGet('pics').then(function (v) { if (v === 'off' && state.pics) { state.pics = false; render(); } }, function () { });
    var extrasReady = cacheGet('extraPlats').then(function (ce) { if (ce && ce.length && !(state.extra && state.extra.length)) setExtras(ce); }, function () { });
    Promise.all([cacheGet('favs'), cacheGet('recent'), extrasReady, cacheGet('collection')]).then(function (r) {
      if (r[0] && typeof r[0] === 'object') state.favs = r[0];
      if (Array.isArray(r[1])) state.recent = r[1];
      if (r[3] && typeof r[3] === 'object') state.col = r[3];
      buildChips(); render();
    });
    refreshOfflineIdx().then(function () { return extrasReady; }).then(function () {
      if (OFFLINE) return selectPlatform('all');
      resolvePlatforms(initialLinks).then(function () { return selectPlatform(state.platform); }).then(function () {
        PLATFORMS.forEach(function (p, i) {
          setTimeout(function () { if (!state.games[p.key]) loadGames(p.key).catch(function () {}); }, 1500 + i * 700);
        });
      });
    });
  }

  // Consoles grouped into families, each a compact row of buttons; a search box filters them.
  var FAMILIES = [
    { name: 'PlayStation', keys: ['ps1', 'ps3', 'ps4', 'ps5', 'psp', 'vita'] },
    { name: 'Xbox', keys: ['xbox', 'x360', 'xone', 'xsx'] },
    { name: 'Nintendo', keys: ['sw2', 'sw', 'wiiu', 'wii', 'gc', '3ds', 'ds'] },
    { name: 'Retro', keys: ['n64', 'snes', 'nes', 'gba', 'gbc', 'gb', 'vb'] },
    { name: 'Sega', keys: ['dc', 'sat', 'gen', 'scd', 's32x', 'sms', 'gg'] },
    { name: 'More retro', keys: ['a2600', 'a5200', 'a7800', 'jag', 'lynx', 'neo', 'ngp', 'tg16', '3do', 'cv', 'intv', 'cdi'] },
    { name: 'PC & other', keys: ['pc'] }
  ];
  var SHORT = { x360: '360', xone: 'One', xsx: 'Series', sw2: 'Switch 2', gc: 'GameCube', vb: 'Virtual Boy', gb: 'Game Boy', gbc: 'GBC', gba: 'GBA',
    gen: 'Genesis', sms: 'Master Sys', gg: 'Game Gear', scd: 'Sega CD', s32x: '32X', sat: 'Saturn', dc: 'Dreamcast', a2600: '2600', a5200: '5200', a7800: '7800',
    jag: 'Jaguar', lynx: 'Lynx', ngp: 'NG Pocket', tg16: 'TG-16', cv: 'Coleco', intv: 'Intellivision', vita: 'Vita' };
  var ALIASES = { ps1: 'playstation 1 psx psone', ps2: 'playstation 2', ps3: 'playstation 3', ps4: 'playstation 4', ps5: 'playstation 5', psp: 'playstation portable',
    vita: 'playstation vita', xbox: 'microsoft original', x360: 'xbox 360', xone: 'xbox one', xsx: 'xbox series x s', sw: 'nintendo switch', sw2: 'nintendo switch 2',
    wiiu: 'nintendo wii u', wii: 'nintendo', gc: 'gamecube ngc', '3ds': 'nintendo 3ds', ds: 'nintendo ds', n64: 'nintendo 64', snes: 'super nintendo',
    nes: 'nintendo entertainment system famicom', gb: 'gameboy', gbc: 'gameboy color colour', gba: 'gameboy advance', gen: 'mega drive megadrive sega genesis',
    sms: 'sega master system', gg: 'sega game gear', dc: 'sega dreamcast', sat: 'sega saturn', scd: 'sega cd mega cd', s32x: 'sega 32x', tg16: 'turbografx pc engine',
    neo: 'neo geo neogeo snk', ngp: 'neo geo pocket', a2600: 'atari 2600', a5200: 'atari 5200', a7800: 'atari 7800', jag: 'atari jaguar', lynx: 'atari lynx', pc: 'windows computer' };
  function buildChips() {
    if (state.hb) return hbChips();
    var keepScroll = ui.chips.scrollTop, hadFocus = document.activeElement && document.activeElement.classList.contains('csearch');
    ui.chips.innerHTML = '';
    var nf = Object.keys(state.favs).length, nc = Object.keys(state.col).length;
    function item(p, count) {
      return el('button', { class: 'chip lib' + (state.platform === p.key ? ' on' : ''), 'data-k': p.key, onclick: function () { selectPlatform(p.key); } },
        [el('span', { class: 'ni', text: p.icon }), el('span', { class: 'nl', text: p.label }), count ? el('span', { class: 'nc', text: count }) : null]);
    }
    ui.chips.append(el('div', { class: 'nh', text: 'Library' }),
      item({ key: 'all', label: 'All games', icon: '🎮' }), item({ key: 'fav', label: 'Favourites', icon: '⭐' }, nf || ''), item({ key: 'col', label: 'My games', icon: '📚' }, nc || ''));
    var cs = el('input', { class: 'csearch', type: 'search', placeholder: '🔍  Find a console…', value: state.cq || '' });
    ui.chips.appendChild(el('div', { class: 'nh nhc' }, ['Consoles', cs]));
    var avail = {};
    allPlats().forEach(function (p) { avail[p.key] = p; });
    var placed = {};
    var fams = FAMILIES.map(function (f) {
      var keys = f.keys.filter(function (k) { return avail[k]; });
      if (f.name === 'PC & other') (state.extra || []).forEach(function (p) { if (!FAMILIES.some(function (ff) { return ff.keys.indexOf(p.key) >= 0; })) keys.push(p.key); });
      return { name: f.name, keys: keys };
    }).filter(function (f) { return f.keys.length; });
    fams.forEach(function (f) {
      var row = el('div', { class: 'crow' });
      f.keys.forEach(function (k) {
        var p = avail[k]; placed[k] = 1;
        var n = state.games[k] ? state.games[k].length.toLocaleString() + ' games' : '';
        row.appendChild(el('button', { class: 'chip cc' + (state.platform === k ? ' on' : ''), 'data-k': k, 'data-s': norm(p.label + ' ' + (SHORT[k] || '') + ' ' + (ALIASES[k] || '') + ' ' + f.name),
          title: p.label + (n ? ' · ' + n : ''), style: '--pc:' + p.color, onclick: function () { selectPlatform(k); } }, [el('i'), SHORT[k] || p.label]));
      });
      ui.chips.appendChild(el('div', { class: 'fam' }, [el('div', { class: 'famh', text: f.name }), row]));
    });
    var none = el('div', { class: 'cnone hidden', text: 'No console matches that.' });
    ui.chips.appendChild(none);
    function filter() {
      var q = norm(cs.value); state.cq = cs.value; var any = false;
      ui.chips.querySelectorAll('.fam').forEach(function (fam) {
        var vis = 0;
        fam.querySelectorAll('.cc').forEach(function (b) { var m = !q || q.split(' ').every(function (w) { return b.getAttribute('data-s').indexOf(w) >= 0; }); b.classList.toggle('hidden', !m); if (m) vis++; });
        fam.classList.toggle('hidden', !vis); if (vis) any = true;
      });
      none.classList.toggle('hidden', any);
    }
    cs.addEventListener('input', filter);
    cs.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { var b = ui.chips.querySelector('.cc:not(.hidden)'); if (b) b.click(); }
      if (e.key === 'Escape') { cs.value = ''; filter(); }
    });
    filter();
    if (hadFocus) { cs.focus(); cs.setSelectionRange(cs.value.length, cs.value.length); }
    ui.chips.scrollTop = keepScroll;
    updateViewTitle();
  }
  function updateNavCounts() {
    if (!ui.chips) return;
    var set = function (k, v) { var c = ui.chips.querySelector('.chip.lib[data-k="' + k + '"]'); if (!c) return; var n = c.querySelector('.nc'); if (!n && v) { n = el('span', { class: 'nc' }); c.appendChild(n); } if (n) n.textContent = v || ''; };
    set('fav', Object.keys(state.favs).length || ''); set('col', Object.keys(state.col).length || '');
    ui.chips.querySelectorAll('.cc').forEach(function (b) { var k = b.getAttribute('data-k'), p = platOf(k); if (p && state.games[k]) b.title = p.label + ' · ' + state.games[k].length.toLocaleString() + ' games'; });
  }
  function updateViewTitle() {
    if (!ui.viewTitle) return;
    if (state.hb) return hbTitle();
    var k = state.platform, p = platOf(k);
    if (ui.hero) {
      var fam = FAMILIES.find(function (f) { return f.keys.indexOf(k) >= 0; });
      ui.hero.style.setProperty('--hc', p ? p.color : k === 'col' ? '#5ad17a' : 'var(--ac)');
      ui.heroKicker.textContent = state.query ? 'Search' : p ? (fam ? fam.name : 'Console') + (state.srcLr[k] ? (PDC[k] ? ' · full covers from PlayStation DataCenter' : ' · box art from libretro thumbnails') : '') : 'Library';
      ui.heroMark.textContent = state.query ? '⌕' : p ? (SHORT[k] || p.label) : k === 'fav' ? '★' : k === 'col' ? '📚' : '🎮';
    }
    ui.viewTitle.textContent = state.query ? 'Results for “' + state.query + '”' : k === 'all' ? 'All games' : k === 'fav' ? 'Favourites' : k === 'col' ? 'My games' : (p ? p.label : '');
  }

  async function resolvePlatforms(initialLinks) {
    var cached = await cacheGet('catIds');
    var map = matchPlatforms(initialLinks || []);
    var known = await lrKnown();
    var needed = PLATFORMS.filter(function (p) { return !(LR[p.key] && known[p.key]); }).length;
    if (Object.keys(map).filter(function (k) { return !known[k]; }).length < needed) {
      setStatus('Finding consoles on The Cover Project…');
      for (var path of ['/', '/view.php']) {
        try {
          var r = await getDoc(path);
          var links2 = collectCatLinks(r.doc); state._links = (state._links || []).concat(links2);
          var m2 = matchPlatforms(links2);
          for (var k in m2) if (!map[k]) map[k] = m2[k];
          if (Object.keys(map).filter(function (k) { return !known[k]; }).length >= needed) break;
        } catch (e) { if (e.verify) return needVerify(); }
      }
    }
    if (cached) for (var c in cached) if (!map[c] && PLATFORMS.some(function (p) { return p.key === c; })) map[c] = cached[c];
    for (var kc in PDC) delete map[kc]; // these consoles come from their own full library, never a guessed category
    state.catIds = map;
    cachePut('catIds', map);
    // more consoles from the same console list (no extra requests if the page already has it)
    var allLinks = (initialLinks || []).concat(state._links || []);
    if (allLinks.length < 20) { try { var r2 = await getDoc('/'); allLinks = allLinks.concat(collectCatLinks(r2.doc)); } catch (e) { } }
    var ex = matchExtras(allLinks);
    if (ex.length) { setExtras(ex); cachePut('extraPlats', ex); }
    else { var ce = await cacheGet('extraPlats'); if (ce && ce.length) setExtras(ce); }
    buildChips();
    var missing = PLATFORMS.filter(function (p) { return !map[p.key] && !LR[p.key]; }).map(function (p) { return p.label; });
    if (missing.length) toast('Could not find: ' + missing.join(', ') + ' on the site right now.');
  }

  function needVerify() {
    setStatus('');
    ui.grid.innerHTML = '';
    ui.grid.appendChild(el('div', { class: 'empty' }, [
      el('h3', { text: 'The Cover Project wants a quick human check' }),
      el('p', { text: 'Their site uses a security check. Click below, complete it, and Cover Grabber will come straight back.' }),
      el('button', { class: 'big', text: 'Do the check', onclick: function () { location.href = '/?cgverify=' + Date.now(); } })
    ]));
  }

  async function selectPlatform(key) {
    if (state.hb) { state.platform = key; return; } // the official list loads in the background; homebrew has its own picker
    state.platform = key; state.shown = 240;
    ui.chips.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-k') === key); });
    updateViewTitle();
    if (key === 'fav' || key === 'col') { render(); return; }
    var keys = key === 'all' ? allPlats().map(function (p) { return p.key; }) : [key];
    for (var k of keys) {
      if (!state.games[k]) {
        try { await loadGames(k); }
        catch (e) {
          if (e.verify) return needVerify();
          var c = await cacheGet('games_' + k);
          state.games[k] = c && c.list ? c.list : [];
          if (!state.games[k].length) toast('Could not load ' + label(k) + ': ' + e.message);
        }
      }
      if (state.platform !== key) return;
      render();
    }
    render();
  }

  function label(k) { var p = platOf(k); return p ? p.label : k; }

  var loadingP = {};
  function loadGames(k) {
    if (!loadingP[k]) loadingP[k] = loadGames2(k).finally(function () { delete loadingP[k]; });
    return loadingP[k];
  }
  async function loadGames2(k) {
    if (!OFFLINE && PDC[k]) { // PS2: the whole library with full cover scans, sorted by the site's own PS2 lists
      if (!(await useLr(k))) await loadGames3(k);
      return;
    }
    if (!OFFLINE && LR[k]) {
      var known = (await lrKnown())[k];
      if (known) { // The Cover Project had nothing for this console last time: go straight to libretro
        if (await useLr(k)) {
          if (Date.now() - known > 7 * 864e5) loadGames3(k).then(function () { // weekly quiet re-check
            if (state.games[k] && state.games[k].length && !state.games[k][0].lr) { delete state.srcLr[k]; lrForget(k); render(); }
            else if (!state.games[k] || !state.games[k].length) useLr(k);
          }, function () { });
          return;
        }
      }
    }
    await loadGames3(k);
    if (!OFFLINE && (!state.games[k] || !state.games[k].length) && LR[k]) { if (await useLr(k)) lrRemember(k); }
  }
  var lrKnownP = null;
  function lrKnown() {
    if (!lrKnownP) lrKnownP = cacheGet('srcLr').then(function (v) {
      v = v && typeof v === 'object' ? v : {};
      // older versions wrongly remembered PS2 as "not on The Cover Project": forget that once
      if (!v._ps2fix2) { delete v.ps2; v._ps2fix2 = 1; cachePut('srcLr', v); cachePut('games_ps2', {}); }
      return v;
    }, function () { return {}; });
    return lrKnownP;
  }
  function lrRemember(k) { lrKnown().then(function (m) { m[k] = Date.now(); cachePut('srcLr', m); }); }
  function lrForget(k) { lrKnown().then(function (m) { delete m[k]; cachePut('srcLr', m); }); }
  async function useLr(k) {
    var show = state.platform === k || state.platform === 'all';
    if (show) setStatus(PDC[k] ? 'Loading the full ' + label(k) + ' library…' : 'Loading the ' + label(k) + ' list from libretro thumbnails…');
    try {
      var lr = PDC[k] ? await pdcGames(k) : await lrGames(k);
      if (lr.length) { state.games[k] = lr; state.srcLr[k] = true; return true; }
    } catch (e) { if (show) toast('Could not load ' + label(k) + ' from libretro: ' + e.message); }
    return false;
  }
  async function loadGames3(k) {
    var cached = await cacheGet('games_' + k);
    if (OFFLINE) {
      var list = cached && cached.list ? cached.list.slice() : [];
      // make sure every offline-saved game shows even if the list was never cached
      var have = {}; list.forEach(function (g) { have[g.id] = 1; });
      Object.keys(state.offlineIdx).forEach(function (key) {
        var o = state.offlineIdx[key];
        if (o.p === label(k)) { var id = key.split(':')[1]; if (!have[id]) list.push({ id: id, t: o.t, p: k }); }
      });
      list.sort(function (a, b) { return a.t.localeCompare(b.t); });
      state.games[k] = list; return;
    }
    if (cached && cached.list && cached.list.length) {
      state.games[k] = cached.list;
      if (Date.now() - cached.t > CACHE_HOURS * 3600e3 && !refreshing[k]) {
        refreshing[k] = 1; // stale: show the saved list now, quietly refresh it
        fetchList(k).then(function (l) { if (l.length) { state.games[k] = l; render(); } }).catch(function () {});
      }
      return;
    }
    state.games[k] = await fetchList(k);
  }

  var refreshing = {};
  async function fetchList(k) {
    var cachedOld = await cacheGet('games_' + k);
    var id = state.catIds[k];
    if (!id) return cachedOld && cachedOld.list ? cachedOld.list : [];
    var showSt = function () { return !refreshing[k] && (state.platform === k || state.platform === 'all'); };
    if (showSt()) setStatus('Loading the ' + label(k) + ' list…');
    var seen = {}, out = [];
    var pages = ['/view.php?cat_id=' + id + '&view=&limit=9999'], done = {};
    while (pages.length && Object.keys(done).length < 80) {
      var p = pages.shift();
      if (done[p]) continue; done[p] = 1;
      var r = await getDoc(p);
      r.doc.querySelectorAll('a[href*="game_id="]').forEach(function (a) {
        var m = /game_id=(\d+)/.exec(a.getAttribute('href'));
        var t = clean(a.textContent);
        if (m && t && !seen[m[1]] && !/^(download|view|more|next|prev)/i.test(t)) { seen[m[1]] = 1; out.push({ id: m[1], t: t, p: k }); }
      });
      r.doc.querySelectorAll('a[href*="cat_id=' + id + '"]').forEach(function (a) {
        var h = a.getAttribute('href');
        if (/page=|start=|letter=/.test(h)) {
          var u = new URL(h, r.url); var rel = u.pathname + u.search;
          if (!done[rel]) pages.push(rel);
        }
      });
      if (showSt()) setStatus('Loading the ' + label(k) + ' list… ' + out.length + ' games');
    }
    out.sort(function (a, b) { return a.t.localeCompare(b.t); });
    if (out.length) cachePut('games_' + k, { t: Date.now(), list: out });
    return out;
  }

  function currentList() {
    if (state.hb) return hbList();
    var out = [];
    if (state.platform === 'fav') {
      for (var fk in state.favs) out.push(state.favs[fk]);
    } else if (state.platform === 'col') {
      for (var ck in state.col) if (colMatches(state.col[ck], state.colFilter)) out.push(state.col[ck]);
    } else {
      var keys = state.platform === 'all' ? allPlats().map(function (p) { return p.key; }) : [state.platform];
      keys.forEach(function (k) { (state.games[k] || []).forEach(function (g) { out.push(g); }); });
    }
    if (state.onlyOffline) out = out.filter(offlineGame);
    var q = norm(state.query);
    if (q) {
      var words = q.split(' '), qc = q.replace(/ /g, '');
      out = out.filter(function (g) {
        var t = g._n || (g._n = norm(g.t)), tc = g._c || (g._c = t.replace(/ /g, ''));
        return words.every(function (w) { return t.indexOf(w) >= 0; }) || tc.indexOf(qc) >= 0;
      });
      // best matches first: titles that start with the search
      out.sort(function (a, b) { var as = a._n.indexOf(q) === 0 ? 0 : 1, bs = b._n.indexOf(q) === 0 ? 0 : 1; return as - bs || a.t.localeCompare(b.t); });
    } else if (state.platform === 'col' && state.colSort && state.colSort !== 'name') {
      var by = {
        console: function (a, b) { return label(a.p).localeCompare(label(b.p)) || a.t.localeCompare(b.t); },
        added: function (a, b) { return (b.added || 0) - (a.added || 0) || a.t.localeCompare(b.t); },
        printed: function (a, b) { return (b.printed || 0) - (a.printed || 0) || a.t.localeCompare(b.t); }
      }[state.colSort];
      out.sort(by || function (a, b) { return a.t.localeCompare(b.t); });
    } else if (state.platform === 'all' || state.platform === 'fav' || state.platform === 'col') out.sort(function (a, b) { return a.t.localeCompare(b.t); });
    return out;
  }

  function render() {
    if (state.hb) return hbRender();
    ui.offToggle.style.display = ''; ui.hbTools.classList.add('hidden');
    var list = currentList();
    ui.grid.innerHTML = '';
    var needSave = OFFLINE ? [] : list.filter(function (g) { return !offlineGame(g); });
    if (!OFFLINE && state.query && needSave.length && needSave.length <= 40) {
      ui.bulk.textContent = '📦 Save these ' + needSave.length + ' for offline';
      ui.bulk.classList.remove('hidden');
    } else ui.bulk.classList.add('hidden');
    renderRecent(); renderColBar(); updateViewTitle();
    if (state.srcLr[state.platform] && ui.status && !PDC[state.platform]) ui.status.textContent += ' · The Cover Project has no covers for this console, so these are front box arts from the libretro thumbnails project';
    ui.grid.classList.toggle('pics', !!(state.pics && (state.platform === 'fav' || state.platform === 'col')));
    if (!list.length) {
      if (state.platform === 'col') {
        ui.grid.appendChild(el('div', { class: 'empty' }, [el('p', { text: state.query ? 'Nothing in My games matches that search.' : state.colFilter === 'all'
          ? 'My games is empty. Use 📷 Scan shelf, 🔎 Scan barcode or 📥 Import above, or open any game and tap "＋ I own this", "♡ Wishlist", set a play status or add notes. Everything stays on this device.'
          : 'No games here yet.' })]));
        ui.more.style.display = 'none'; setStatus('0 games'); return;
      }
      if (state.platform === 'fav') {
        ui.grid.appendChild(el('div', { class: 'empty' }, [el('p', { text: state.query ? 'No favourites match that search.' : 'No favourites yet. Open a game and tap ☆ to keep it here.' })]));
        ui.more.style.display = 'none'; setStatus('0 favourites'); return;
      }
      var loading = (state.platform === 'all' ? allPlats().some(function (p) { return !state.games[p.key]; }) : !state.games[state.platform]);
      var msg = loading ? 'Loading…' : (state.onlyOffline && !Object.keys(state.offlineIdx).length)
        ? 'Nothing saved for offline yet. When you\'re online, every cover you download is also kept here as a small copy (under 1 MB), or use "Save for offline".'
        : 'No games match that search.';
      ui.grid.appendChild(el('div', { class: 'empty' }, [el('p', { text: msg })]));
      ui.more.style.display = 'none';
      if (!loading) setStatus('0 games');
      return;
    }
    setStatus(list.length.toLocaleString() + ' game' + (list.length === 1 ? '' : 's') + (state.query ? ' found' : ''));
    if (state.platform === 'col' && state.shelfView) { renderShelf(list); return; }
    var frag = document.createDocumentFragment();
    list.slice(0, state.shown).forEach(function (g) {
      var p = platOf(g.p) || { color: '#888', label: g.p };
      var off = offlineGame(g);
      var pic = state.pics && (state.platform === 'fav' || state.platform === 'col') ? el('span', { class: 'pv' }) : null;
      var card = el('button', { class: 'card' + (pic ? ' haspic' : '') + (OFFLINE && !off ? ' dim' : ''), style: '--pc:' + p.color, onclick: function () { hoverHide(); openGame(g); },
        onmouseenter: function (e) { prefetchGame(g); if (!pic) hoverShow(e.currentTarget, g); }, onmouseleave: function () { hoverHide(); } }, [
        pic,
        el('span', { class: 'row' }, [el('span', { class: 'plat', style: 'background:' + p.color, text: p.label }),
          off ? el('span', { class: 'okoff', title: 'Saved for offline', text: '✓ offline' }) : null,
          isFav(g) ? el('span', { class: 'favmark', title: 'Favourite', text: '⭐' }) : null, colBadges(g)]),
        el('span', { class: 'title', text: g.t })
      ]);
      if (pic) watchPreview(card, pic, g);
      frag.appendChild(card);
    });
    ui.grid.appendChild(frag);
    ui.more.style.display = list.length > state.shown ? 'block' : 'none';
  }

  /* ---------- Homebrew ----------
     The Official / Homebrew switch at the top of the sidebar. Homebrew shows the apps people actually
     use on each console, straight from the community's own app stores (nothing is downloaded or
     installed: it's just names, icons and descriptions), and makes an official-style case for any of them. */
  var HB = {
    wii:   { label: 'Wii',    color: '#3fb6f0', src: 'osc',  fam: 'Nintendo' },
    wiiu:  { label: 'Wii U',  color: '#1aa3d9', src: 'wiiu', fam: 'Nintendo' },
    sw:    { label: 'Switch', color: '#e60012', src: 'sw',   fam: 'Nintendo' },
    '3ds': { label: '3DS',    color: '#e4322b', src: 'udb',  fam: 'Nintendo' },
    ds:    { label: 'DS',     color: '#a7aab3', src: 'udb',  fam: 'Nintendo' }
  };
  var HB_SRC = {
    osc:  { url: 'https://hbb1.oscwii.org/api/v3/contents', name: 'Open Shop Channel' },
    wiiu: { url: 'https://wiiu.cdn.fortheusers.org/repo.json', name: 'Homebrew App Store', cdn: 'https://wiiu.cdn.fortheusers.org' },
    sw:   { url: 'https://switch.cdn.fortheusers.org/repo.json', name: 'Homebrew App Store', cdn: 'https://switch.cdn.fortheusers.org' },
    udb:  { url: 'https://db.universal-team.net/data/full.json', name: 'Universal-DB' }
  };
  // The Open Shop Channel doesn't publish download counts, so the Wii's best-known apps go first.
  var HB_WII_TOP = ['USB Loader GX', 'WiiFlow WFL', 'Nintendont', 'Priiloader Installer', 'd2x cIOS installer', 'CleanRip', 'WiiXplorer', 'Snes9x GX', 'FCE Ultra GX',
    'Visual Boy Advance GX', 'Genesis Plus GX', 'WiiMC', 'Not64', 'WoxelCraft', 'Super Mario War Wii', 'Configurable USB Loader', 'WiiFlow Channel Installer', 'Wii64',
    'ScummVM', 'DOSBox Wii', 'Homebrew Browser', 'SaveGame Manager GX', 'MPlayer CE', 'Wii Mod Lite', 'YAWM ModMii Edition', 'WAD Manager', 'Mii Installer'];
  var HB_CATS = [['all', 'All kinds'], ['game', '🎮 Games'], ['emulator', '🕹 Emulators'], ['utility', '🛠 Tools & loaders'], ['media', '🎵 Media & themes'], ['other', '✨ Other']];
  var hbData = {}, hbLoading = {};
  state.hbPlat = 'wii'; state.hbSort = 'pop'; state.hbCat = 'all';
  try { state.hbPlat = localStorage.getItem('cg_hbplat') || 'wii'; if (!HB[state.hbPlat]) state.hbPlat = 'wii'; } catch (e) { }

  function hbCat(c) {
    c = String(c || '').toLowerCase();
    if (/game|demo|concept/.test(c)) return 'game';
    if (/emu/.test(c)) return 'emulator';
    if (/util|tool|advanced|loader|aio|app/.test(c)) return 'utility';
    if (/media|theme|music|video/.test(c)) return 'media';
    return 'other';
  }
  function hbDate(s) { // "dd/mm/yyyy", ISO text or seconds
    if (!s) return 0;
    if (typeof s === 'number') return s < 1e12 ? s * 1000 : s;
    var m = /^(\d\d)\/(\d\d)\/(\d{4})$/.exec(s);
    return m ? Date.UTC(+m[3], +m[2] - 1, +m[1]) : (Date.parse(s) || 0);
  }
  function hbClip(t, n) { t = String(t || '').replace(/\\n/g, '\n').replace(/\r/g, '').trim(); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t; }
  // Every source becomes the same small shape: { hb, id, p, t, a (author), d (short), ld (long), cat, icon, page, pop, date }
  function hbCtl(list) {
    var seen = {};
    return (list || []).filter(function (n) { if (!n || /sd/i.test(n) || seen[n]) return false; seen[n] = 1; return true; });
  }
  function hbShotList(base, n) {
    var out = [];
    for (var i = 1; i <= Math.min(3, n || 0); i++) out.push(base + 'screen' + i + '.png');
    return out.length ? out : [base + 'screen.png'];
  }
  function hbParse(src, raw) {
    var out = [], S = HB_SRC[src];
    if (src === 'osc') {
      var top = {}; HB_WII_TOP.forEach(function (n, i) { top[norm(n)] = HB_WII_TOP.length - i; });
      raw.forEach(function (x) {
        if (x.supported_platforms && x.supported_platforms.indexOf('wii') < 0 && x.supported_platforms.indexOf('vwii') < 0) return;
        out.push({ hb: 1, id: x.slug, p: 'wii', t: x.name, a: x.author || '', d: hbClip(x.description && x.description.short, 160), ld: hbClip(x.description && x.description.long, 700),
          cat: hbCat(x.category), icon: x.url && x.url.icon, page: 'https://oscwii.org/library/app/' + encodeURIComponent(x.slug), pop: top[norm(x.name)] || 0, ctl: hbCtl(x.peripherals), date: hbDate(x.release_date), v: x.version || '', src: S.name });
      });
    } else if (src === 'wiiu' || src === 'sw') {
      (raw.packages || []).forEach(function (x) {
        if (/theme/i.test(x.category) && src === 'sw') return; // hundreds of menu themes would drown the apps
        out.push({ hb: 1, id: x.name, p: src, t: x.title || x.name, a: x.author || '', d: hbClip(x.description, 160), ld: hbClip(x.details || x.description, 700),
          cat: hbCat(x.category), icon: S.cdn + '/packages/' + encodeURIComponent(x.name) + '/icon.png', shots: hbShotList(S.cdn + '/packages/' + encodeURIComponent(x.name) + '/', x.screens), page: x.url || '', pop: x.app_dls || 0, date: hbDate(x.appCreated || x.updated), v: x.version || '', src: S.name });
      });
    } else if (src === 'udb') {
      raw.forEach(function (x) {
        var sys = (x.systems || []).map(function (y) { return String(y).toLowerCase(); });
        ['3ds', 'ds'].forEach(function (k) {
          if (sys.indexOf(k) < 0) return;
          out.push({ hb: 1, id: x.slug, p: k, t: x.title, a: x.author || '', d: hbClip(x.description, 160), ld: hbClip(x.long_description || x.description, 700),
            cat: hbCat((x.categories || [])[0]), icon: x.icon || x.image, art: x.image && x.image !== x.icon ? x.image : '', shots: (x.screenshots || []).map(function (y) { return y && y.url; }).filter(Boolean).slice(0, 3), page: 'https://db.universal-team.net/' + k + '/' + encodeURIComponent(x.slug), pop: x.stars || 0,
            date: hbDate(x.created || x.updated), v: x.version || '', src: S.name });
        });
      });
    }
    return out.filter(function (g) { return g.t; });
  }
  async function hbJson(url) {
    try {
      var r = await fetch(url, { cache: 'no-cache' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } catch (e) {
      if (!native('cgHttpGet')) throw e;
      var x = await window.cgHttpGet(url), bin = atob(x.b64), u8 = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      return JSON.parse(new TextDecoder().decode(u8));
    }
  }
  // The finished homebrew boxes live on the repo's "boxes" branch; only apps that have one are listed.
  var HB_BOXES = 'https://raw.githubusercontent.com/theoddmanghh/cover-grabber/boxes/';
  function hbWithBoxes(list, idx) {
    return list.filter(function (g) { var f = idx[g.p] && idx[g.p][g.id]; if (f) g.box = HB_BOXES + g.p + '/' + f; return !!f; });
  }
  // Lists are kept for a day, and an older copy is used if the store can't be reached.
  function hbLoad(src) {
    if (hbData[src]) return Promise.resolve(hbData[src]);
    if (hbLoading[src]) return hbLoading[src];
    hbLoading[src] = (async function () {
      var c = null; try { c = await cacheGet('hb3_' + src); } catch (e) { }
      if (c && c.list && Date.now() - c.at < 864e5) return (hbData[src] = c.list);
      try {
        var got = await Promise.all([hbJson(HB_SRC[src].url), hbJson(HB_BOXES + 'index.json')]);
        var list = hbWithBoxes(hbParse(src, got[0]), got[1]);
        if (!list.length) throw new Error('the list came back empty');
        cachePut('hb3_' + src, { at: Date.now(), list: list });
        return (hbData[src] = list);
      } catch (e) {
        if (c && c.list) { toast('Showing the homebrew list from ' + new Date(c.at).toLocaleDateString() + ' (couldn\'t refresh it)'); return (hbData[src] = c.list); }
        throw e;
      }
    })().finally(function () { delete hbLoading[src]; });
    return hbLoading[src];
  }

  function hbToggle() {
    function seg(on, text, title) {
      return el('button', { class: 'hbseg' + ((!!state.hb) === on ? ' on' : ''), title: title, text: text, onclick: function () { setHbMode(on); } });
    }
    return el('div', { class: 'hbtog' }, [seg(false, 'Official', 'Real game covers from The Cover Project'), seg(true, 'Homebrew', 'Homebrew apps and games, made into official-style cases')]);
  }
  function setHbMode(on) {
    if (!!state.hb === on) return;
    closePanel();
    state.hb = on; state.query = ''; ui.search.value = ''; state.shown = 240;
    ui.hbTog.querySelectorAll('.hbseg').forEach(function (b, i) { b.classList.toggle('on', (i === 1) === on); });
    ui.root.classList.toggle('hbmode', on);
    ui.search.placeholder = on ? 'Search homebrew…  (e.g. USB Loader GX, WiiFlow, emulators)' : 'Search games…  (e.g. Halo, Mario, Gran Turismo)';
    if (on) { buildChips(); hbSelect(state.hbPlat); }
    else { ui.offToggle.style.display = ''; ui.hbTools.classList.add('hidden'); buildChips(); render(); selectPlatform(state.platform); }
  }
  function hbChips() {
    ui.chips.innerHTML = '';
    ui.chips.appendChild(el('div', { class: 'nh', text: 'Homebrew for' }));
    Object.keys(HB).forEach(function (k) {
      var h = HB[k], n = hbData[h.src] ? hbData[h.src].filter(function (g) { return g.p === k; }).length : 0;
      ui.chips.appendChild(el('button', { class: 'chip lib' + (state.hbPlat === k ? ' on' : ''), 'data-k': k, onclick: function () { hbSelect(k); } },
        [el('span', { class: 'ni hbdot', style: 'background:' + h.color }), el('span', { class: 'nl', text: h.label }), n ? el('span', { class: 'nc', text: n.toLocaleString() }) : null]));
    });
    ui.chips.appendChild(el('div', { class: 'hbnote', text: 'Apps come from the Open Shop Channel (Wii), the Homebrew App Store (Wii U, Switch) and Universal-DB (3DS, DS). Cover Grabber only shows them so you can make a case; it doesn\'t download or install anything.' }));
    hbTitle();
  }
  function hbTitle() {
    var h = HB[state.hbPlat];
    ui.hero.style.setProperty('--hc', h.color);
    ui.heroKicker.textContent = state.query ? 'Search · Homebrew' : 'Homebrew · from ' + HB_SRC[h.src].name;
    ui.heroMark.textContent = state.query ? '⌕' : h.label;
    ui.viewTitle.textContent = state.query ? 'Results for “' + state.query + '”' : h.label + ' homebrew';
  }
  async function hbSelect(k) {
    state.hbPlat = k; state.shown = 240;
    try { localStorage.setItem('cg_hbplat', k); } catch (e) { }
    ui.chips.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-k') === k); });
    hbRender();
    var src = HB[k].src;
    if (hbData[src]) return;
    try { await hbLoad(src); }
    catch (e) {
      if (state.hb && state.hbPlat === k) {
        ui.grid.innerHTML = '';
        ui.grid.appendChild(el('div', { class: 'empty' }, [el('p', { text: 'Couldn\'t load the ' + HB[k].label + ' homebrew list from ' + HB_SRC[src].name + ' (' + (e.message || e) + '). Check your internet connection and try again.' }),
          el('button', { class: 'big', text: 'Try again', onclick: function () { hbSelect(k); } })]));
        setStatus('');
      }
      return;
    }
    if (state.hb) { hbChips(); if (state.hbPlat === k) hbRender(); }
  }
  function hbList() {
    var all = (hbData[HB[state.hbPlat].src] || []).filter(function (g) { return g.p === state.hbPlat; });
    var out = state.hbCat === 'all' ? all.slice() : all.filter(function (g) { return g.cat === state.hbCat; });
    var q = norm(state.query);
    if (q) {
      var words = q.split(' ');
      out = out.filter(function (g) {
        var t = g._n || (g._n = norm(g.t + ' ' + g.a));
        return words.every(function (w) { return t.indexOf(w) >= 0; });
      });
    }
    var byName = function (a, b) { return a.t.localeCompare(b.t); };
    out.sort(state.hbSort === 'name' ? byName : state.hbSort === 'new' ? function (a, b) { return (b.date || 0) - (a.date || 0) || byName(a, b); }
      : function (a, b) { return (b.pop || 0) - (a.pop || 0) || byName(a, b); });
    return out;
  }
  function hbTools() {
    var box = ui.hbTools; box.innerHTML = '';
    var sort = el('select', { class: 'hbsel', title: 'Order', onchange: function (e) { state.hbSort = e.target.value; state.shown = 240; hbRender(); } },
      [['pop', 'Most popular'], ['name', 'A–Z'], ['new', 'Newest']].map(function (o) { return el('option', { value: o[0], text: o[1] }); }));
    sort.value = state.hbSort;
    var cat = el('select', { class: 'hbsel', title: 'Kind of app', onchange: function (e) { state.hbCat = e.target.value; state.shown = 240; hbRender(); } },
      HB_CATS.map(function (o) { return el('option', { value: o[0], text: o[1] }); }));
    cat.value = state.hbCat;
    box.append(cat, sort);
    box.classList.remove('hidden');
  }
  function hbRender() {
    ui.offToggle.style.display = 'none'; ui.bulk.classList.add('hidden'); ui.colbar.classList.add('hidden'); ui.recent.classList.add('hidden');
    ui.grid.classList.remove('pics');
    hbTools(); hbTitle();
    ui.grid.innerHTML = '';
    var h = HB[state.hbPlat];
    if (!hbData[h.src]) {
      ui.grid.appendChild(el('div', { class: 'empty' }, [el('p', { text: 'Loading ' + h.label + ' homebrew…' })]));
      ui.more.style.display = 'none'; setStatus(''); return;
    }
    var list = hbList();
    if (!list.length) {
      ui.grid.appendChild(el('div', { class: 'empty' }, [el('p', { text: state.query ? 'No ' + h.label + ' homebrew matches that search.' : 'Nothing of that kind for ' + h.label + '.' })]));
      ui.more.style.display = 'none'; setStatus('0 apps'); return;
    }
    setStatus(list.length.toLocaleString() + ' app' + (list.length === 1 ? '' : 's') + (state.query ? ' found' : ''));
    var frag = document.createDocumentFragment(), rankOn = state.hbSort === 'pop' && !state.query;
    list.slice(0, state.shown).forEach(function (g, i) {
      var im = g.icon ? el('img', { alt: '', loading: 'lazy', decoding: 'async', src: g.icon }) : null;
      if (im) {
        im.onload = function () { if (Math.max(im.naturalWidth, im.naturalHeight) < 96) im.classList.add('px'); };
        im.onerror = function () { im.replaceWith(el('span', { class: 'hbnoimg', text: '🧩' })); };
      }
      frag.appendChild(el('button', { class: 'card hbcard', style: '--pc:' + h.color, onclick: function () { hoverHide(); hbOpen(g); },
        onmouseenter: function (e) { hoverShow(e.currentTarget, g); }, onmouseleave: function () { hoverHide(); } }, [
        el('span', { class: 'hbi' }, [im || el('span', { class: 'hbnoimg', text: '🧩' })]),
        el('span', { class: 'title', text: g.t }),
        g.a ? el('span', { class: 'hba', text: 'by ' + g.a }) : null,
        el('span', { class: 'row' }, [el('span', { class: 'plat', style: 'background:' + h.color, text: h.label }),
          rankOn && g.pop ? el('span', { class: 'hbrank', text: '#' + (i + 1) }) : null])
      ]));
    });
    ui.grid.appendChild(frag);
    ui.more.style.display = list.length > state.shown ? 'block' : 'none';
  }
  // the finished box picture as a file (straight from GitHub, or through the app if the browser can't)
  async function hbFile(g) {
    try { var r = await fetch(g.box); if (!r.ok) throw new Error('HTTP ' + r.status); return { blob: await r.blob(), ext: 'jpg' }; }
    catch (e) { if (native('cgHttpGet')) return viaNative(g.box); throw new Error('couldn\'t get the box (no internet?)'); }
  }
  async function hbDownload(g) {
    var name = safeName(g.t) + ' (' + HB[g.p].label + ' homebrew box).jpg';
    try {
      if (!native('cgSave')) throw new Error('no native save');
      toast('Downloading ' + g.t + '…');
      var f = await hbFile(g), saved = await window.cgSave(HB[g.p].label, name, await blobToB64(f.blob));
      toast('Saved ✔  ' + saved, saved);
    } catch (err) {
      try {
        var f2 = await hbFile(g), a = document.createElement('a');
        a.href = URL.createObjectURL(f2.blob); a.download = name; a.setAttribute('data-cg', '1');
        document.body.appendChild(a); a.click(); a.remove();
        toast('Downloading with the browser (check your Downloads folder)');
      } catch (e2) { toast('Could not download: ' + e2.message); }
    }
  }
  function hbOpen(g) {
    curGame = g;
    var h = HB[g.p];
    ui.panel.classList.remove('hidden');
    ui.panel.innerHTML = '';
    var im = g.icon ? el('img', { alt: '', src: g.icon, onload: function (e) { if (Math.max(e.target.naturalWidth, e.target.naturalHeight) < 96) e.target.classList.add('px'); } }) : el('span', { class: 'hbnoimg', text: '🧩' });
    var kind = (HB_CATS.find(function (c) { return c[0] === g.cat; }) || ['', ''])[1].replace(/^\S+\s/, '');
    var cover = el('div', { class: 'hbwait', text: 'Loading the box…' });
    var bi = el('img', { class: 'hbbox', alt: 'Box for ' + g.t, title: 'Click to edit this box in the cover maker', onclick: function () { closePanel(); window.__cgDesigner.homebrew(g); } });
    bi.onload = function () { if (curGame === g) cover.replaceWith(bi); };
    bi.onerror = function () { cover.textContent = 'Couldn\'t load the box picture (no internet?).'; };
    bi.src = g.box;
    var box = el('div', { class: 'box' }, [
      el('div', { class: 'boxhead' }, [
        el('div', {}, [el('div', { class: 'gt', text: g.t }), el('div', { class: 'muted', text: 'Homebrew · ' + h.label + (g.a ? ' · by ' + g.a : '') })]),
        el('div', { class: 'hbtns' }, [
          el('button', { class: 'x nav', title: 'Previous (←)', text: '‹', onclick: function () { stepGame(-1); } }),
          el('button', { class: 'x nav', title: 'Next (→)', text: '›', onclick: function () { stepGame(1); } }),
          el('button', { class: 'x', title: 'Close (Esc)', text: '✕', onclick: closePanel })
        ])
      ]),
      el('div', { class: 'hbcover' }, [cover]),
      el('div', { class: 'hbinfo' }, [
        el('div', { class: 'hbbig' }, [im]),
        el('div', { class: 'hbtext' }, [
          el('div', { class: 'hbmeta' }, [kind ? el('span', { text: kind }) : null, g.v ? el('span', { text: 'Version ' + g.v }) : null,
            g.date ? el('span', { text: new Date(g.date).getFullYear() }) : null, el('span', { text: 'From ' + g.src })]),
          el('p', { class: 'hbdesc', text: g.ld || g.d || 'No description.' })
        ])
      ]),
      el('div', { class: 'boxfoot' }, [
        el('div', { class: 'cbtns' }, [
          el('button', { class: 'big', style: 'white-space:nowrap', text: '⬇ Download', onclick: function () { hbDownload(g); } }),
          el('button', { class: 'big alt', text: '🖨 Print', onclick: async function (e) {
            var b = e.currentTarget; b.disabled = true; b.textContent = 'Getting it…';
            try {
              if (!window.__cgPrint) throw new Error('printing is not available here');
              var f = await hbFile(g);
              window.__cgPrint.dialog(URL.createObjectURL(f.blob), { caseKey: window.__cgPrint.caseFor(g.p), title: g.t, onPrinted: function () { markPrinted(g); } });
            } catch (err) { toast('Could not print: ' + err.message); }
            b.disabled = false; b.textContent = '🖨 Print';
          } })
        ]),
        el('button', { class: 'ghost', text: '🎨 Edit this box in the cover maker', onclick: function () { closePanel(); window.__cgDesigner.homebrew(g); } }),
        g.page ? el('button', { class: 'ghost', text: 'About it on ' + g.src + ' ↗', onclick: function () { openExternal(g.page); } }) : null
      ])
    ]);
    ui.panel.appendChild(box);
    ui.panel.onclick = function (e) { if (e.target === ui.panel) closePanel(); };
  }

  function setStatus(s) { ui.status.textContent = s; clearTimeout(setStatus._t); setStatus._t = setTimeout(updateNavCounts, 300); }

  /* ---------- picture previews on the cards ----------
     Only for cards actually on screen, a few at a time, and remembered afterwards,
     so it stays fast and gentle on The Cover Project. */
  var pvMem = {}, pvQueue = [], pvBusy = 0, pvSaved = null, pvSaveT = null, pvObs = null;
  function pvKey(g) { return g.p + ':' + g.id; }
  function pvRemember(g, u) {
    pvMem[pvKey(g)] = u || '';
    if (!pvSaved) return;
    pvSaved[pvKey(g)] = u || '';
    clearTimeout(pvSaveT);
    pvSaveT = setTimeout(function () {
      var ks = Object.keys(pvSaved); if (ks.length > 4000) ks.slice(0, ks.length - 4000).forEach(function (k) { delete pvSaved[k]; });
      cachePut('previews', pvSaved);
    }, 1500);
  }
  cacheGet('previews').then(function (m) { pvSaved = (m && typeof m === 'object') ? m : {}; for (var k in pvSaved) if (!(k in pvMem)) pvMem[k] = pvSaved[k]; }, function () { pvSaved = {}; });
  function pvShow(holder, src) {
    if (!src) { holder.classList.add('none'); return; }
    var im = new Image(); im.alt = ''; im.decoding = 'async';
    im.onload = function () { holder.classList.add('ok'); };
    im.onerror = function () { holder.classList.add('none'); };
    holder.appendChild(im);
    if (/^(data:|blob:)/.test(src)) im.src = src;
    else thumbSrc(src).then(function (s) { if (s) im.src = s; else holder.classList.add('none'); }, function () { holder.classList.add('none'); });
  }
  async function pvFetch(g) {
    if (g.hb) return g.box;
    if (g.lr) return lrUrl(g.p, g.lr);
    if (g.pdc) return PDC_SITE + 'images2/covers/' + g.pdc[0].serial + '.jpg';
    var k = pvKey(g);
    if (k in pvMem && !OFFLINE) return pvMem[k];
    var off = offlineGame(g);
    if (off && off.covers && off.covers[0] && window.cgOfflineRead) {
      try { var b64 = await window.cgOfflineRead(off.covers[0].file); if (b64) return 'data:image/jpeg;base64,' + b64; } catch (e) { }
    }
    if (OFFLINE) return '';
    var m = await getMainCovers(g.id), c = (m.covers || []).find(function (x) { return x.img; });
    var u = c ? c.img : '';
    if (!u) { try { var lr = await lrFind(g); if (lr) u = lr.box; } catch (e) { } }
    pvRemember(g, u);
    return u;
  }
  function pvPump() {
    while (pvBusy < 3 && pvQueue.length) {
      var job = pvQueue.shift();
      if (!job.holder.isConnected || job.holder.dataset.done) continue;
      pvBusy++;
      job.holder.dataset.done = '1';
      pvFetch(job.g).then(function (u) { pvShow(this.holder, u); }.bind(job), function () { this.holder.classList.add('none'); }.bind(job))
        .then(function () { pvBusy--; setTimeout(pvPump, 120); });
    }
  }
  function watchPreview(card, holder, g) {
    var k = pvKey(g);
    if (k in pvMem && !OFFLINE) { holder.dataset.done = '1'; pvShow(holder, pvMem[k]); return; }
    if (!pvObs) pvObs = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        var h = en.target.querySelector('.pv');
        if (!h) return;
        if (en.isIntersecting) {
          h._t = setTimeout(function () { pvObs.unobserve(en.target); pvQueue.push({ holder: h, g: h._g }); pvPump(); }, 220);
        } else clearTimeout(h._t);
      });
    }, { rootMargin: '150px' });
    holder._g = g;
    pvObs.observe(card);
  }

  /* =====================================================================
     My games (collection), notes, game info from other community projects,
     and the print sheet (batch printing). Everything is saved on this device.
     ===================================================================== */
  var STATUSES = [['', 'No status'], ['playing', '▶ Playing'], ['beaten', '🏁 Beaten'], ['100', '💯 100%'], ['backlog', '🕒 Backlog']];
  var COL_FILTERS = [['all', 'All'], ['owned', '✔ Owned'], ['wish', '♡ Wishlist'], ['playing', '▶ Playing'], ['beaten', '🏁 Beaten'], ['100', '💯 100%'], ['backlog', '🕒 Backlog'], ['missing', '🖨 Missing covers'], ['lent', '🤝 Lent out'], ['notes', '📝 With notes']];
  function isLent(e) { return !!(e && e.lent && e.lent.to); }
  function money(n) { return '£' + (Math.round(n * 100) / 100).toFixed(2); }
  function gkey(g) { return g.p + ':' + g.id; }
  function colGet(g) { return state.col[gkey(g)] || null; }
  var colSaveT = null;
  function colSet(g, patch) {
    var k = gkey(g), e = Object.assign({ id: g.id, t: g.t, p: g.p }, state.col[k] || { added: Date.now() }, patch);
    var empty = !e.owned && !e.wish && !e.status && !(e.note && e.note.trim()) && !e.printed && !isLent(e) && !(e.paid > 0);
    if (empty) delete state.col[k]; else state.col[k] = e;
    clearTimeout(colSaveT); colSaveT = setTimeout(function () { cachePut('collection', state.col); }, 400);
    return state.col[k] || null;
  }
  function markPrinted(g) { colSet(g, { printed: Date.now() }); }
  function colMatches(e, f) {
    if (f === 'all') return true;
    if (f === 'owned') return !!e.owned;
    if (f === 'wish') return !!e.wish;
    if (f === 'missing') return !!e.owned && !e.printed;
    if (f === 'notes') return !!(e.note && e.note.trim());
    if (f === 'lent') return isLent(e);
    return e.status === f;
  }
  function colBadges(g) {
    var e = colGet(g); if (!e) return null;
    var s = (e.owned ? '✔' : '') + (e.wish ? '♡' : '') + ({ playing: '▶', beaten: '🏁', '100': '💯', backlog: '🕒' }[e.status] || '') + (isLent(e) ? '🤝' : '') + (e.note && e.note.trim() ? '📝' : '');
    return s ? el('span', { class: 'colmark', title: isLent(e) ? 'In My games · lent to ' + e.lent.to : 'In My games', text: s }) : null;
  }

  // ----- the My games bar (filters, stats, backup) -----
  function renderColBar() {
    ui.colbar.innerHTML = '';
    var on = state.platform === 'col';
    ui.colbar.classList.toggle('hidden', !on);
    if (!on) return;
    var all = Object.keys(state.col).map(function (k) { return state.col[k]; });
    var sel = el('select', { class: 'colsel', onchange: function () { state.colFilter = sel.value; state.shown = 240; render(); } });
    COL_FILTERS.forEach(function (x) {
      var n = all.filter(function (e) { return colMatches(e, x[0]); }).length;
      sel.appendChild(el('option', { value: x[0], text: x[1] + '  (' + n + ')' }));
    });
    sel.value = state.colFilter;
    var sortSel = el('select', { class: 'colsel', title: 'Sort My games', onchange: function () { state.colSort = sortSel.value; try { localStorage.setItem('cg_colsort', sortSel.value); } catch (e) { } render(); } });
    [['name', 'Sort: A–Z'], ['console', 'Sort: by console'], ['added', 'Sort: recently added'], ['printed', 'Sort: recently printed']].forEach(function (x) { sortSel.appendChild(el('option', { value: x[0], text: x[1] })); });
    sortSel.value = state.colSort || 'name';
    var owned = all.filter(function (e) { return e.owned; }), printed = owned.filter(function (e) { return e.printed; }).length;
    var per = {}; owned.forEach(function (e) { per[e.p] = (per[e.p] || 0) + 1; });
    var top = Object.keys(per).sort(function (a, b) { return per[b] - per[a]; }).slice(0, 4).map(function (k) { return label(k) + ' ' + per[k]; }).join(' · ');
    var more = el('button', { class: 'colmore', title: 'Back up or restore My games', text: '⋯', onclick: function (ev) {
      ev.stopPropagation();
      var old = ui.root.querySelector('.mgpop'); if (old) { old.remove(); return; }
      var pop = el('div', { class: 'mgpop menu', 'data-cg': '1' });
      function close() { pop.remove(); document.removeEventListener('click', close); }
      [el('button', { class: 'mi', text: '📄  Export to a spreadsheet (CSV)…', onclick: function () { close(); exportCsv(); } }),
        el('button', { class: 'mi', text: '⬇  Back up My games…', onclick: function () { close(); exportCol(); } }),
        el('button', { class: 'mi', text: '⬆  Restore from a backup…', onclick: function () { close(); importCol(); } })].forEach(function (b) { if (b) pop.appendChild(b); });
      ui.root.appendChild(pop);
      var r = more.getBoundingClientRect(); pop.style.top = (r.bottom + 6) + 'px'; pop.style.left = Math.max(10, r.right - 230) + 'px';
      setTimeout(function () { document.addEventListener('click', close); }, 0);
    } });
    // two rows: what's shown (filter, sort, totals) and what you can do
    ui.colbar.append(el('div', { class: 'colrow' }, [
      el('label', { class: 'colshow' }, ['Show', sel]),
      sortSel,
      el('span', { class: 'colstats', text: owned.length + ' owned · ' + printed + ' of ' + owned.length + ' covers printed' + (top ? ' · ' + top : '') }),
      el('button', { class: 'ghost colview' + (state.shelfView ? ' on' : ''), title: 'Show My games as spines on a shelf', text: state.shelfView ? '▦ Cards' : '📚 Shelf view', onclick: function () { state.shelfView = !state.shelfView; try { localStorage.setItem('cg_shelf', state.shelfView ? '1' : '0'); } catch (e) { } render(); } }),
      more]), el('div', { class: 'colrow colacts' }, [
      el('button', { class: 'ghost coladd', title: 'Charts of your collection', text: '📊 Stats', onclick: function () { openStats(); } }),
      OFFLINE ? null : el('button', { class: 'ghost coladd', title: 'Put every owned game whose cover isn\'t printed yet on the print sheet', text: '🖨 Print missing', onclick: function (e) { printMissing(e.currentTarget); } }),
      el('button', { class: 'ghost coladd', title: 'Pick something to play from your games', text: '🎲 What to play?', onclick: function () { pickToPlay(); } }),
      IS_EXT ? null : el('button', { class: 'ghost coladd', title: 'Take or choose a photo of your shelf and add the games on it', text: '📷 Scan shelf', onclick: function () { openAddTool('shelf'); } }),
      IS_EXT ? null : el('button', { class: 'ghost coladd', title: 'Scan the barcode on a game box', text: '🔎 Scan barcode', onclick: function () { openAddTool('barcode'); } }),
      el('button', { class: 'ghost coladd', title: 'Paste a list of games', text: '📥 Import', onclick: function () { openAddTool('list'); } })]));
  }
  // ----- adding games in bulk: a pasted list, a shelf photo (text recognition) or a barcode photo -----
  // the browser extension's code can't use the page's downloaded readers, so the photo scans are app-only
  var IS_EXT = (function () { try { return !!(window.chrome && chrome.runtime && chrome.runtime.id); } catch (e) { return false; } })();
  function loadScript(url, test) {
    if (test()) return Promise.resolve();
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = url; s.async = true; s.setAttribute('data-cg', '1');
      s.onload = function () { test() ? res() : rej(new Error('could not start ' + url)); };
      s.onerror = function () { rej(new Error('could not download the reader (are you online?)')); };
      (document.head || document.documentElement).appendChild(s);
    });
  }
  var PLAT_WORDS = /\b(nintendo|switch|wii ?u?|ds|3ds|gamecube|playstation ?\d?|ps ?\d|psp|vita|xbox( ?(360|one|series ?[xs]))?|sega|pc|dvd|blu-?ray|game|video ?game|edition|platinum|greatest hits|essentials|player'?s choice|nintendo selects)\b/gi;
  function hintPlatform(text) {
    var t = String(text || '').toLowerCase(), all = PLATFORMS.concat(state.extra || []);
    for (var i = 0; i < all.length; i++) if (all[i].re && all[i].re.test(t)) return all[i].key;
    return null;
  }
  // index every game of the chosen consoles by a tight name key
  async function gameIndex(keys, onStep) {
    var idx = {}, n = 0;
    for (var i = 0; i < keys.length; i++) {
      if (onStep) onStep('Loading ' + label(keys[i]) + ' games… (' + (i + 1) + '/' + keys.length + ')');
      try { if (!state.games[keys[i]] || !state.games[keys[i]].length) await loadGames(keys[i]); } catch (e) { }
      (state.games[keys[i]] || []).forEach(function (g) {
        var k = pdcKey(g.t); if (k.length < 3) return;
        (idx[k] = idx[k] || []).push(g); n++;
      });
    }
    var list = Object.keys(idx).sort(function (x, y) { return y.length - x.length; }); // longest names first
    return { idx: idx, keys: list, count: n };
  }
  // find the game a piece of text names: exact name, or a long game name found inside the text
  function matchText(text, I, platHint) {
    // try the text as written, then without console words ("Halo 3 Xbox 360" → "Halo 3"), since some game names contain them ("Mario Kart Wii")
    text = String(text || '').replace(/[\u2122\u00ae\u00a9]|\bTM\b/g, ' '); // ™ ® © marks on spines
    var ks = [pdcKey(text), pdcKey(text.replace(PLAT_WORDS, ' '))].filter(function (k, i, arr) { return k.length >= 4 && arr.indexOf(k) === i; });
    if (!ks.length) return null;
    function pick(arr) { if (!arr) return null; return (platHint && findIn(arr, function (g) { return g.p === platHint; })) || arr[0]; }
    for (var j = 0; j < ks.length; j++) if (I.idx[ks[j]]) return pick(I.idx[ks[j]]);
    // the whole title with a letter or two misread ("sig Brain Academy for Wii" → Big Brain Academy for Wii)
    for (var q = 0; q < ks.length; q++) {
      var kk = ks[q]; if (kk.length < 9) continue;
      var lim = kk.length >= 18 ? 2 : 1, bestK = null, bestD = lim + 1;
      for (var z = 0; z < I.keys.length; z++) {
        var c = I.keys[z]; if (Math.abs(c.length - kk.length) > lim) continue;
        var dd = editDist(c, kk, lim); if (dd < bestD) { bestD = dd; bestK = c; }
      }
      if (bestK) return pick(I.idx[bestK]);
    }
    for (var i = 0; i < I.keys.length; i++) {
      var gk = I.keys[i]; if (gk.length < 7) break;
      for (var m = 0; m < ks.length; m++) if (ks[m].indexOf(gk) >= 0 && gk.length >= ks[m].length * 0.6) return pick(I.idx[gk]);
    }
    return matchWords(text, I, platHint);
  }
  // Word matching for misread or partly read spines: "sig Brain Academy for Wii" → Big Brain Academy…,
  // "CITY FoLK" → Animal Crossing: City Folk. Only words that tell games apart count (not "wii", "the"…),
  // a misread letter is allowed in longer words, and the match has to be clearly the best one.
  var JOIN = ' \u2002 '; // marks two neighbouring lines read as one
  var STOP = { wii: 1, the: 1, for: 1, of: 1, and: 1, a: 1, an: 1, game: 1, games: 1, edition: 1, nintendo: 1, tm: 1, ds: 1, xbox: 1, playstation: 1, sony: 1, sega: 1, microsoft: 1, ps: 1, ps3: 1, ps4: 1, ps5: 1, one: 1, de: 1, la: 1, le: 1, to: 1, in: 1, on: 1, vs: 1, hd: 1, new: 1, super: 1, collection: 1, version: 1, special: 1, deluxe: 1 };
  function sigWords(s) {
    return String(s || '').toLowerCase().replace(/[\u2122\u00ae\u00a9]/g, ' ').replace(/\btm\b/g, ' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .split(/[^a-z0-9]+/).filter(function (w) { return w.length >= 3 && !STOP[w]; });
  }
  function editDist(a, b, max) { // Levenshtein distance, giving up early once it's over max
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i]; var rowMin = i;
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < rowMin) rowMin = cur[j];
      }
      if (rowMin > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  function near(a, b) { // same word, or one letter off in a word of 5+ letters
    if (a === b) return true;
    if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 5) return false;
    var i = 0, j = 0, e = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++e > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
    }
    return e + (a.length - i) + (b.length - j) <= 1;
  }
  function wordIndex(I) {
    if (I.words) return I.words;
    var W = {};
    Object.keys(I.idx).forEach(function (k) {
      I.idx[k].forEach(function (g) {
        var ws = sigWords(g.t); g._sw = ws;
        ws.forEach(function (w) { (W[w] = W[w] || []).push(g); });
      });
    });
    I.wordKeys = Object.keys(W);
    return (I.words = W);
  }
  function matchWords(text, I, platHint) {
    var lw = sigWords(text); if (!lw.length) return null;
    var W = wordIndex(I), score = new Map();
    lw.forEach(function (w) {
      var hits = W[w];
      if (!hits && w.length >= 5) { // allow one misread letter
        var near1 = I.wordKeys.filter(function (k) { return k[0] === w[0] || k[1] === w[1] ? near(k, w) : false; });
        if (near1.length && near1.length <= 3) hits = [].concat.apply([], near1.map(function (k) { return W[k]; }));
      }
      if (hits && hits.length <= 60) hits.forEach(function (g) { score.set(g, (score.get(g) || 0) + 1); });
    });
    var best = null, bestS = 0, second = 0;
    score.forEach(function (n, g) {
      var gw = g._sw.length || 1, cover = n / gw;
      if (cover < 0.5) return; // most of the game's own words have to be there
      // words the game has that the spine didn't show count against it, so "Sports" picks Wii Sports, not Wii Sports Resort
      var s = n + cover - 0.4 * (gw - n) + (platHint && g.p === platHint ? 0.1 : 0);
      if (s > bestS) { second = bestS; bestS = s; best = g; } else if (s > second) second = s;
    });
    if (!best) return null;
    var n = score.get(best), longest = Math.max.apply(null, best._sw.map(function (w) { return w.length; }));
    // one word is only enough when it's the game's only telling word and the text says nothing else ("Sports" → Wii Sports)
    if (n < 2 && !(n === 1 && best._sw.length === 1 && (longest >= 7 || (longest >= 6 && lw.length === 1)))) return null;
    // a game with extra words the spine didn't show is only taken when the spine clearly matched most of it
    if (best._sw.length - n >= 1 && n < 2) return null;
    if (bestS - second < 0.5) return null; // two games fit about as well: don't guess
    return best;
  }
  function addedRow(x) {
    var row = el('div', { class: 'qrow' }, [el('span', { text: x.g.t + '  ·  ' + label(x.g.p) }),
      el('button', { class: 'x', title: 'Undo', text: '↶', onclick: function () {
        if (x.was) { state.col[gkey(x.g)] = x.was; cachePut('collection', state.col); } else colSet(x.g, { owned: false });
        row.remove(); updateNavCounts(); if (state.platform === 'col') render();
      } })]);
    return row;
  }
  // after a scan: type the name of anything it didn't find (e.g. games with logo-only titles) and add it in one tap
  function missedBox(I, out, seen) {
    var box = el('div', { class: 'missed' });
    var res = el('div', { class: 'missres' });
    var inp = el('input', { type: 'search', class: 'missin', placeholder: 'Missed one? Type its name…' });
    var all = null;
    function games() {
      if (all) return all;
      all = []; Object.keys(I.idx).forEach(function (k) { I.idx[k].forEach(function (g) { all.push(g); }); });
      all.forEach(function (g) { g._lc = g._lc || String(g.t).toLowerCase(); });
      return all;
    }
    var t = null;
    inp.oninput = function () {
      clearTimeout(t); t = setTimeout(function () {
        res.innerHTML = '';
        var q = inp.value.toLowerCase().trim(); if (q.length < 2) return;
        var words = q.split(/\s+/), hits = [];
        var list = games();
        for (var i = 0; i < list.length && hits.length < 8; i++) {
          var g = list[i]; if (seen[gkey(g)]) continue;
          if (words.every(function (w) { return g._lc.indexOf(w) >= 0; })) hits.push(g);
        }
        hits.sort(function (x, y) { return (x._lc.indexOf(q) === 0 ? 0 : 1) - (y._lc.indexOf(q) === 0 ? 0 : 1) || x.t.length - y.t.length; });
        if (!hits.length) { res.appendChild(el('p', { class: 'muted', style: 'font-size:12px;margin:4px 2px', text: 'No game with that name on the chosen consoles.' })); return; }
        hits.forEach(function (g) {
          res.appendChild(el('button', { class: 'missit', text: '＋ ' + g.t + '  ·  ' + label(g.p), onclick: function () {
            seen[gkey(g)] = 1;
            var x = { g: g, was: colGet(g) }; colSet(g, { owned: true });
            out.insertBefore(addedRow(x), box);
            inp.value = ''; res.innerHTML = ''; inp.focus();
            updateNavCounts(); if (state.platform === 'col') render();
          } }));
        });
      }, 150);
    };
    box.append(inp, res);
    setTimeout(function () { try { inp.focus(); } catch (e) { } }, 50);
    return box;
  }
  function openAddTool(mode) {
    var old = ui.root.querySelector('.addtool'); if (old) old.remove();
    var box = el('div', { class: 'qpanel styles addtool', 'data-cg': '1', onclick: function (e) { e.stopPropagation(); } });
    var stream = null;
    function stopCam() { if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; } }
    function close() { stopCam(); box.remove(); }
    var titles = { list: '📥 Import a list of games', shelf: '📷 Scan your shelf', barcode: '🔎 Scan a barcode' };
    box.appendChild(el('div', { class: 'sth' }, [el('b', { text: titles[mode] }), el('button', { class: 'x', text: '✕', onclick: close })]));
    var help = {
      list: 'Paste one game per line (or a spreadsheet column / CSV). Matching games are added to My games as Owned.',
      shelf: 'Take a photo of your shelf (games standing up or stacked flat) with the titles readable, straight on and in good light. Cover Grabber reads the spines and adds the games it recognises as Owned. Anything it misses, add with the "Missed one?" box after the scan.',
      barcode: 'Take a photo of the barcode on the back of a game box. Cover Grabber reads it, looks the product up, and adds the game as Owned. If the barcode can\'t be looked up, it reads the text on the box instead.'
    };
    box.appendChild(el('p', { class: 'muted', style: 'font-size:12px;margin:4px 0 8px', text: help[mode] }));
    // which consoles to look in
    var avail = PLATFORMS.concat(state.extra || []).filter(function (p) { return !p.hidden; });
    var picked = {}; var guess = state.platform && platOf(state.platform) ? [state.platform] : PLATFORMS.map(function (p) { return p.key; });
    guess.forEach(function (k) { picked[k] = true; });
    var chipsRow = el('div', { class: 'addplats' });
    avail.forEach(function (p) {
      var b = el('button', { class: 'chip' + (picked[p.key] ? ' on' : ''), text: p.label, onclick: function () { picked[p.key] = !picked[p.key]; b.classList.toggle('on', !!picked[p.key]); } });
      chipsRow.appendChild(b);
    });
    box.appendChild(el('div', { class: 'muted', style: 'font-size:12px;margin-bottom:4px', text: 'Look for games on:' }));
    box.appendChild(chipsRow);
    var input, chosen = null;
    if (mode === 'list') { input = el('textarea', { class: 'addta', placeholder: 'Mario Kart Wii\nHalo 3\nThe Last of Us…' }); box.appendChild(input); }
    else {
      input = el('input', { type: 'file', accept: 'image/*' }); input.setAttribute('capture', 'environment'); input.style.display = 'none';
      var prev = el('img', { class: 'addprev hidden' });
      function useFile(f, name) { chosen = f; prev.src = URL.createObjectURL(f); prev.classList.remove('hidden'); pickB.textContent = '🖼 ' + (name || f.name || 'photo') + '  ·  choose another'; }
      var pickB = el('button', { class: 'ghost', text: '🖼 Choose a photo', onclick: function () { input.click(); } });
      input.onchange = function () { var f = input.files && input.files[0]; if (f) useFile(f); };
      // take the photo right here with the webcam / phone camera
      var cam = el('div', { class: 'addcam hidden' }), vid = el('video', { class: 'addvid' }); vid.setAttribute('playsinline', ''); vid.muted = true;
      var snap = el('button', { class: 'big', text: '📸 Take photo', onclick: function () {
        if (!vid.videoWidth) return;
        var c = document.createElement('canvas'); c.width = vid.videoWidth; c.height = vid.videoHeight; c.getContext('2d').drawImage(vid, 0, 0);
        c.toBlob(function (b) { useFile(new File([b], 'camera.jpg', { type: 'image/jpeg' }), 'camera photo'); stopCam(); cam.classList.add('hidden'); camB.classList.remove('hidden'); }, 'image/jpeg', 0.92);
      } });
      // which camera: picked from a list once the camera is allowed, and remembered for next time
      var camSel = el('select', { class: 'addcamsel hidden', title: 'Which camera to use' });
      function savedCam() { try { return localStorage.getItem('cg_cam') || ''; } catch (e) { return ''; } }
      async function openCam(id) {
        stopCam();
        var size = { width: { ideal: 1920 }, height: { ideal: 1080 } }, v = id ? Object.assign({ deviceId: { exact: id } }, size) : Object.assign({ facingMode: 'environment' }, size);
        try { stream = await navigator.mediaDevices.getUserMedia({ video: v, audio: false }); }
        catch (e) { if (!id) throw e; stream = await navigator.mediaDevices.getUserMedia({ video: Object.assign({ facingMode: 'environment' }, size), audio: false }); } // that camera's gone: use the default
        vid.srcObject = stream; await vid.play().catch(function () { });
        // list the cameras (their names only show once one is allowed)
        var cams = (await navigator.mediaDevices.enumerateDevices()).filter(function (d) { return d.kind === 'videoinput'; });
        var cur = (stream.getVideoTracks()[0] && stream.getVideoTracks()[0].getSettings().deviceId) || id || '';
        camSel.innerHTML = '';
        cams.forEach(function (d, i) { camSel.appendChild(el('option', { value: d.deviceId, text: '📷 ' + (d.label || 'Camera ' + (i + 1)) })); });
        camSel.value = cur;
        camSel.classList.toggle('hidden', cams.length < 2);
      }
      camSel.onchange = async function () {
        try { localStorage.setItem('cg_cam', camSel.value); } catch (e) { }
        try { await openCam(camSel.value); } catch (e) { status.textContent = '⚠ Couldn\'t switch to that camera (' + (e.message || e.name || e) + ').'; }
      };
      cam.append(camSel, vid, snap);
      var camB = el('button', { class: 'ghost', text: '📸 Use camera', onclick: async function () {
        try {
          if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('no camera support here');
          await openCam(savedCam());
          cam.classList.remove('hidden'); camB.classList.add('hidden'); prev.classList.add('hidden');
        } catch (e) { status.textContent = '⚠ Couldn\'t open the camera (' + (e.message || e.name || e) + '). Check a camera is connected and allowed, or choose a photo instead.'; }
      } });
      box.append(input, el('div', { class: 'addsrc' }, [camB, pickB]), cam, prev);
    }
    var status = el('p', { class: 'muted addstatus', style: 'font-size:12px' }), out = el('div', { class: 'qlist hidden' });
    var go = el('button', { class: 'big', text: mode === 'list' ? 'Add games' : 'Scan and add', onclick: async function () {
      var keys = Object.keys(picked).filter(function (k) { return picked[k]; });
      if (!keys.length) { status.textContent = 'Pick at least one console.'; return; }
      go.disabled = true; out.innerHTML = ''; out.classList.add('hidden');
      try {
        var texts = [], hint = null;
        if (mode === 'list') {
          texts = String(input.value || '').split(/\r?\n/).map(function (l) { return l.split(/[,;\t]/)[0].replace(/^["']|["']$/g, '').trim(); }).filter(Boolean);
          if (!texts.length) throw new Error('paste some game names first');
        } else {
          var file = chosen; if (!file) throw new Error('take or choose a photo first');
          var step = function (s) { status.textContent = s; };
          if (mode === 'shelf') texts = await readShelf(file, step);
          else {
            // barcode first; if it can't be read or looked up (or the daily lookups ran out), read the box's text instead
            var why = '';
            try { texts = await readBarcode(file, step); } catch (e) { why = e.message || String(e); texts = []; }
            if (texts.length) hint = hintPlatform(texts.join(' '));
            else { step((why ? why + '. ' : 'No barcode found. ') + 'Reading the text on the box instead…'); texts = await readShelf(file, step); }
          }
          if (!texts.length) throw new Error(mode === 'shelf' ? 'no readable text found. Try a closer, sharper photo with good light' : 'no barcode or readable text found. Try a sharper photo, straight on');
        }
        var I = await gameIndex(keys, function (s) { status.textContent = s; });
        status.textContent = 'Matching…';
        var added = [], seen = {}, hitLine = {};
        // single lines first; two lines joined only count when neither line found a game on its own
        texts.filter(function (t) { return t.indexOf(JOIN) < 0; }).concat(texts.filter(function (t) { return t.indexOf(JOIN) >= 0; })).forEach(function (t) {
          if (t.indexOf(JOIN) >= 0 && t.split(JOIN).some(function (p) { return hitLine[p]; })) return;
          var g = matchText(t.split(JOIN).join(' '), I, hint); if (!g) return;
          hitLine[t] = 1;
          if (seen[gkey(g)]) return; seen[gkey(g)] = 1;
          var was = colGet(g); colSet(g, { owned: true }); added.push({ g: g, was: was, from: t });
        });
        out.classList.remove('hidden');
        if (!added.length) out.appendChild(el('p', { class: 'muted', text: 'No games recognised.' + (mode === 'barcode' && texts.length ? ' The barcode said: ' + texts.join(' / ') : '') }));
        added.forEach(function (x) { out.appendChild(addedRow(x)); });
        if (mode !== 'list') { var mb = missedBox(I, out, seen); out.appendChild(mb); setTimeout(function () { try { mb.scrollIntoView({ block: 'nearest' }); } catch (e) { } }, 60); }
        status.textContent = 'Added ' + added.length + ' game' + (added.length === 1 ? '' : 's') + ' to My games as Owned' + (mode !== 'barcode' ? ' (from ' + texts.length + ' line' + (texts.length === 1 ? '' : 's') + ' read)' : '') + '. Tap ↶ to undo one.';
        updateNavCounts(); if (state.platform === 'col') render();
      } catch (e) { status.textContent = '⚠ ' + (e.message || e); }
      go.disabled = false;
    } });
    box.append(go, status, out);
    ui.root.appendChild(box);
    if (input && input.focus && mode === 'list') input.focus();
  }
  // Shelf photo → lines of text. Spines are sideways, so the photo is read turned both ways.
  async function readShelf(file, step) {
    step('Downloading the text reader (first time only, about 10 MB)…');
    await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js', function () { return !!window.Tesseract; });
    var img = await new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { rej(new Error('could not open that photo')); }; i.src = URL.createObjectURL(file); });
    var max = 2400, s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    var w = Math.round(img.naturalWidth * s), h = Math.round(img.naturalHeight * s);
    function turned(deg, scale, filt) {
      var sw = w * scale, sh = h * scale, c = document.createElement('canvas'), x = c.getContext('2d');
      if (deg % 180) { c.width = sh; c.height = sw; } else { c.width = sw; c.height = sh; }
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); // the reader needs a solid background
      x.translate(c.width / 2, c.height / 2); x.rotate(deg * Math.PI / 180); if (filt) x.filter = filt; x.drawImage(img, -sw / 2, -sh / 2, sw, sh);
      return c;
    }
    var worker = await Tesseract.createWorker('eng', 1);
    var lines = [], up = Math.min(2.2, 4200 / Math.max(w, h));
    // each spine direction is read three ways (as is, enlarged in grey, and as scattered text) because light and dark spines read differently
    var G = 'grayscale(1) contrast(1.3)';
    // games lying flat (a stack) read as they are; games standing up need the photo turned. Each is read three ways
    // (as is, enlarged in grey as columns of text, and as scattered text) because light and dark spines read differently.
    var passes = [[0, 1, '', '11'], [0, up, G, '11'], [0, up, G, '4'],
      [-90, 1, '', '4'], [-90, up, G, '4'], [-90, up, G, '11'],
      [90, 1, '', '4'], [90, up, G, '4'], [90, up, G, '11']];
    try {
      for (var pi = 0; pi < passes.length; pi++) {
        var P = passes[pi];
        step('Reading the spines… ' + Math.round(pi / passes.length * 100) + '%');
        await worker.setParameters({ tessedit_pageseg_mode: P[3] });
        var r = await worker.recognize(turned(P[0], P[1], P[2]));
        var ls = String(r.data.text || '').split(/\n+/).map(function (l) { return l.trim(); }).filter(function (l) { return l.replace(/[^a-z0-9]/gi, '').length >= 4; });
        ls.forEach(function (l) { lines.push(l); });
        for (var i = 0; i + 1 < ls.length; i++) lines.push(ls[i] + JOIN + ls[i + 1]); // a title split over two lines
      }
    } finally { await worker.terminate(); }
    return lines;
  }
  // Barcode photo → product name (UPC/EAN lookup)
  async function readBarcode(file, step) {
    step('Reading the barcode…');
    var code = null;
    var img = await new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { rej(new Error('could not open that photo')); }; i.src = URL.createObjectURL(file); });
    if ('BarcodeDetector' in window) {
      try { var bd = new BarcodeDetector({ formats: ['ean_13', 'upc_a', 'upc_e', 'ean_8'] }); var r = await bd.detect(img); if (r[0]) code = r[0].rawValue; } catch (e) { }
    }
    if (!code) {
      step('Downloading the barcode reader (first time only)…');
      await loadScript('https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js', function () { return !!window.ZXing; });
      var hints = new Map(); hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [ZXing.BarcodeFormat.EAN_13, ZXing.BarcodeFormat.UPC_A, ZXing.BarcodeFormat.EAN_8, ZXing.BarcodeFormat.UPC_E]);
      hints.set(ZXing.DecodeHintType.TRY_HARDER, true);
      var reader = new ZXing.BrowserMultiFormatReader(hints);
      for (var sc of [1, 0.6, 1.6]) {
        try {
          var c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * sc); c.height = Math.round(img.naturalHeight * sc);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          var res = await reader.decodeFromImageUrl(c.toDataURL('image/png')); if (res) { code = res.getText(); break; }
        } catch (e) { }
      }
    }
    if (!code) return [];
    step('Found barcode ' + code + '. Looking it up…');
    var j = await getJSON('https://api.upcitemdb.com/prod/trial/lookup?upc=' + encodeURIComponent(code), 15000).catch(function () { return null; });
    var items = (j && j.items) || [];
    if (!items.length) throw new Error('barcode ' + code + ' isn\'t in the lookup database');
    return items.map(function (it) { return [it.title, it.category, it.brand].filter(Boolean).join(' '); }).concat(items.map(function (it) { return it.title; }));
  }
  // My games as a shelf: each game is a spine, grouped by console like a real shelf
  function renderShelf(list) {
    var by = {}; list.forEach(function (g) { (by[g.p] = by[g.p] || []).push(g); });
    Object.keys(by).sort(function (x, y) { return label(x).localeCompare(label(y)); }).forEach(function (k) {
      var p = platOf(k) || { color: '#888', label: k };
      var row = el('div', { class: 'shelfrow' });
      by[k].sort(function (x, y) { return x.t.localeCompare(y.t); }).forEach(function (g) {
        var e = colGet(g) || {};
        row.appendChild(el('button', { class: 'spine' + (e.printed ? ' done' : ''), title: g.t + (e.printed ? ' · cover printed' : ''), style: '--sc:' + p.color, onclick: function () { openGame(g); } }, [
          el('span', { class: 'sptag', text: p.label }), el('span', { class: 'sptitle', text: g.t })]));
      });
      ui.grid.appendChild(el('div', { class: 'shelf' }, [el('div', { class: 'shelfhd', text: p.label + '  ·  ' + by[k].length }), row, el('div', { class: 'shelfboard' })]));
    });
    ui.more.style.display = 'none';
  }
  // ----- My games extras: stats, print everything missing, pick something to play, spreadsheet export -----
  function colEntries() { return Object.keys(state.col).map(function (k) { return state.col[k]; }); }
  function smallPanel(cls, title) {
    var old = ui.root.querySelector('.' + cls); if (old) old.remove();
    var box = el('div', { class: 'qpanel styles midpanel ' + cls, 'data-cg': '1', onclick: function (e) { e.stopPropagation(); } });
    function close() { box.remove(); document.removeEventListener('keydown', esc); }
    function esc(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', esc);
    box.appendChild(el('div', { class: 'sth' }, [el('b', { text: title }), el('button', { class: 'x', text: '✕', onclick: close })]));
    ui.root.appendChild(box);
    return { box: box, close: close };
  }
  function bar(name, n, max, extra) {
    return el('div', { class: 'stbar' }, [el('span', { class: 'stlab', text: name }),
      el('span', { class: 'sttrack' }, [el('span', { class: 'stfill', style: 'width:' + (max ? Math.max(2, Math.round(n / max * 100)) : 0) + '%' })]),
      el('span', { class: 'stnum', text: String(n) + (extra || '') })]);
  }
  function openStats() {
    var P = smallPanel('statspanel', '📊 My games stats'), all = colEntries(), owned = all.filter(function (e) { return e.owned; });
    var printed = owned.filter(function (e) { return e.printed; }).length, wish = all.filter(function (e) { return e.wish; }).length;
    var pct = owned.length ? Math.round(printed / owned.length * 100) : 0;
    P.box.appendChild(el('div', { class: 'sttiles' }, [
      el('div', { class: 'sttile' }, [el('b', { text: String(owned.length) }), el('span', { text: 'owned' })]),
      el('div', { class: 'sttile' }, [el('b', { text: pct + '%' }), el('span', { text: 'covers printed' })]),
      el('div', { class: 'sttile' }, [el('b', { text: String(wish) }), el('span', { text: 'on wishlist' })]),
      el('div', { class: 'sttile' }, [el('b', { text: String(Object.keys(owned.reduce(function (o, e) { o[e.p] = 1; return o; }, {})).length) }), el('span', { text: 'consoles' })])]));
    if (!owned.length) P.box.appendChild(el('p', { class: 'muted', text: 'Add some games to My games to see your stats.' }));
    else {
      var per = {}; owned.forEach(function (e) { var x = per[e.p] = per[e.p] || { n: 0, pr: 0 }; x.n++; if (e.printed) x.pr++; });
      var keys = Object.keys(per).sort(function (a, b) { return per[b].n - per[a].n; }), max = per[keys[0]].n;
      P.box.appendChild(el('div', { class: 'seth', text: 'Games per console (covers printed)' }));
      keys.forEach(function (k) { P.box.appendChild(bar(label(k), per[k].n, max, '  ·  ' + per[k].pr + ' printed')); });
      var st = {}; owned.forEach(function (e) { var s = e.status || ''; st[s] = (st[s] || 0) + 1; });
      var smax = Math.max.apply(null, Object.keys(st).map(function (k) { return st[k]; }));
      P.box.appendChild(el('div', { class: 'seth', text: 'Play status' }));
      STATUSES.forEach(function (s) { if (st[s[0]]) P.box.appendChild(bar(s[1], st[s[0]], smax)); });
    }
    spendStats(P.box, all);
    lentStats(P.box, all, P.close);
  }
  // 💷 what you've spent, from the "I paid" box on each game
  function spendStats(box, all) {
    var priced = all.filter(function (e) { return e.paid > 0; });
    box.appendChild(el('div', { class: 'seth', text: '💷 What you\'ve spent' }));
    if (!priced.length) { box.appendChild(el('p', { class: 'muted', style: 'font-size:12.5px', text: 'Open a game, tap ＋ My games and fill in "I paid (£)" to see your spending here.' })); return; }
    var total = priced.reduce(function (s, e) { return s + e.paid; }, 0);
    var top = priced.slice().sort(function (a, b) { return b.paid - a.paid; })[0];
    box.appendChild(el('div', { class: 'sttiles stspend' }, [
      el('div', { class: 'sttile' }, [el('b', { text: money(total) }), el('span', { text: 'spent in total' })]),
      el('div', { class: 'sttile' }, [el('b', { text: money(total / priced.length) }), el('span', { text: 'average per game' })]),
      el('div', { class: 'sttile' }, [el('b', { text: String(priced.length) }), el('span', { text: 'games with a price' })]),
      el('div', { class: 'sttile', title: top.t }, [el('b', { text: money(top.paid) }), el('span', { text: 'most paid: ' + top.t })])]));
    var per = {}; priced.forEach(function (e) { var x = per[e.p] = per[e.p] || { s: 0, n: 0 }; x.s += e.paid; x.n++; });
    var keys = Object.keys(per).sort(function (a, b) { return per[b].s - per[a].s; }), max = per[keys[0]].s;
    keys.forEach(function (k) {
      var b = bar(label(k), per[k].s, max);
      b.querySelector('.stnum').textContent = money(per[k].s) + '  ·  ' + per[k].n + ' game' + (per[k].n === 1 ? '' : 's');
      box.appendChild(b);
    });
  }
  // 🤝 games that are at a friend's
  function lentStats(box, all, close) {
    var out = all.filter(isLent).sort(function (a, b) { return a.lent.on - b.lent.on; });
    if (!out.length) return;
    box.appendChild(el('div', { class: 'seth', text: '🤝 Lent out (' + out.length + ')' }));
    out.forEach(function (e) {
      var days = Math.max(0, Math.floor((Date.now() - e.lent.on) / 864e5));
      box.appendChild(el('div', { class: 'lentrow', title: 'Open ' + e.t, onclick: function () { close(); openGame(e); } }, [
        el('b', { text: e.t }), el('span', { class: 'muted', text: label(e.p) }),
        el('span', { class: 'lentwho', text: e.lent.to + ' · ' + (days === 0 ? 'today' : days === 1 ? '1 day' : days + ' days') })]));
    });
  }
  async function coverFor(g) {
    if (g.lr) return lrCover(g);
    var m = await getMainCovers(g.id);
    return (m && m.covers && m.covers[0]) || null;
  }
  async function printMissing(btn) {
    var miss = colEntries().filter(function (e) { return e.owned && !e.printed; });
    if (!miss.length) { toast('Every owned game\'s cover is printed 🎉'); return; }
    var txt = btn.textContent, added = 0, none = [], already = 0;
    btn.disabled = true;
    for (var i = 0; i < miss.length; i++) {
      btn.textContent = '🖨 Finding covers ' + (i + 1) + '/' + miss.length + '…';
      try {
        var c = await coverFor(miss[i]);
        if (c && state.queue.some(function (q) { return q.g && gkey(q.g) === gkey(miss[i]); })) already++;
        else if (c) { state.queue.push({ g: miss[i], c: c, label: miss[i].t + (c.label ? ' (' + c.label + ')' : '') }); added++; }
        else none.push(miss[i].t);
      } catch (e) { none.push(miss[i].t); }
    }
    btn.disabled = false; btn.textContent = txt;
    updateQueueBtn();
    toast('Added ' + added + ' cover' + (added === 1 ? '' : 's') + ' to the print sheet' + (already ? ' · ' + already + ' already on it' : '') + (none.length ? ' · no cover found for ' + none.join(', ') : ''));
    if (added || already) openQueue();
  }
  function pickToPlay() {
    var pool = colEntries().filter(function (e) { return e.owned && e.status !== 'beaten' && e.status !== '100'; });
    if (!pool.length) { toast('Nothing left to play: add games you own to My games, or everything is beaten! 🏁'); return; }
    var P = smallPanel('pickpanel', '🎲 What to play?'), g = null;
    var name = el('div', { class: 'pickname' }), meta = el('div', { class: 'muted pickmeta' });
    function roll() {
      var prev = g; if (pool.length > 1) { do { g = pool[Math.floor(Math.random() * pool.length)]; } while (g === prev); } else g = pool[0];
      name.textContent = g.t; meta.textContent = label(g.p) + (g.status === 'backlog' ? '  ·  from your backlog' : g.status === 'playing' ? '  ·  you\'re playing this' : '');
    }
    roll();
    P.box.append(name, meta, el('div', { class: 'vbtns' }, [
      el('button', { class: 'big', text: 'Open it', onclick: function () { P.close(); openGame(g); } }),
      el('button', { class: 'ghost', text: '🎲 Pick again', onclick: roll })]),
      el('p', { class: 'muted', style: 'font-size:12px', text: 'Picks from games you own that aren\'t beaten or 100% yet (' + pool.length + ').' }));
  }
  function exportCsv() {
    var rows = [['Title', 'Console', 'Owned', 'Wishlist', 'Status', 'Cover printed', 'Added', 'Paid (£)', 'Lent to', 'Lent on', 'Notes']];
    var stName = {}; STATUSES.forEach(function (s) { stName[s[0]] = s[1].replace(/^[^A-Za-z0-9]+\s*/, ''); });
    function day(t) { return t ? new Date(t).toISOString().slice(0, 10) : ''; }
    colEntries().sort(function (a, b) { return label(a.p).localeCompare(label(b.p)) || a.t.localeCompare(b.t); }).forEach(function (e) {
      rows.push([e.t, label(e.p), e.owned ? 'Yes' : '', e.wish ? 'Yes' : '', e.status ? stName[e.status] || e.status : '', day(e.printed), day(e.added), e.paid > 0 ? (Math.round(e.paid * 100) / 100).toFixed(2) : '', isLent(e) ? e.lent.to : '', isLent(e) ? day(e.lent.on) : '', (e.note || '').replace(/\s+/g, ' ').trim()]);
    });
    var csv = '\ufeff' + rows.map(function (r) { return r.map(function (v) { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\r\n');
    var name = 'My games ' + new Date().toISOString().slice(0, 10) + '.csv';
    if (native('cgSaveText')) window.cgSaveText(name, csv).then(function (p) { toast('Saved ✔  ' + p, p); }, function (e) { toast('Could not save: ' + e); });
    else { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = name; a.setAttribute('data-cg', '1'); document.body.appendChild(a); a.click(); a.remove(); toast('Saved ✔'); }
  }
  function showShortcuts() {
    var P = smallPanel('keyspanel', '⌨ Keyboard shortcuts');
    [['/', 'Search games'], ['Ctrl + F', 'Search games'], ['Enter', 'Open the first search result'], ['← →', 'Previous / next game in the game window'], ['Esc', 'Close the window that\'s open'], ['?', 'Show these shortcuts']].forEach(function (k) {
      P.box.appendChild(el('div', { class: 'keyrow' }, [el('kbd', { text: k[0] }), el('span', { text: k[1] })]));
    });
  }
  function exportCol() {
    var data = JSON.stringify({ app: 'Cover Grabber', version: APP_VERSION, saved: new Date().toISOString(), games: state.col }, null, 1);
    var name = 'My games backup ' + new Date().toISOString().slice(0, 10) + '.json';
    if (native('cgSaveText')) window.cgSaveText(name, data).then(function (p) { toast('Backed up ✔  ' + p, p); }, function (e) { toast('Could not save: ' + e); });
    else {
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = name; a.setAttribute('data-cg', '1');
      document.body.appendChild(a); a.click(); a.remove(); toast('Backed up ✔');
    }
  }
  function importCol() {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      f.text().then(function (t) {
        var o = JSON.parse(t), g = o && (o.games || o), n = 0;
        if (!g || typeof g !== 'object') throw new Error('not a My games backup');
        for (var k in g) { var e = g[k]; if (e && e.id && e.p && e.t) { state.col[k] = Object.assign({}, state.col[k] || {}, e); n++; } }
        cachePut('collection', state.col); buildChips(); render(); toast('Restored ' + n + ' games ✔');
      }).catch(function (e) { toast('Could not restore: ' + (e.message || e)); });
    };
    inp.click();
  }

  // ----- in the game window: one "My games" pill (owned / wishlist / status) + a Notes tab -----
  function pillText(e) {
    if (!e || (!e.owned && !e.wish && !e.status && !isLent(e))) return '＋ My games';
    var st = STATUSES.find(function (s) { return s[0] === e.status; });
    return [e.owned ? '✔ Owned' : (e.wish ? '♥ Wishlist' : ''), st && st[0] ? st[1] : '', isLent(e) ? '🤝 Lent to ' + e.lent.to : ''].filter(Boolean).join(' · ');
  }
  function myGamesPill(g) {
    var btn = el('button', { class: 'mgpill', title: 'Add to My games' });
    function sync() { var e = colGet(g); btn.textContent = pillText(e); btn.classList.toggle('on', !!(e && (e.owned || e.wish || e.status || isLent(e)))); }
    sync();
    btn.onclick = function (ev) {
      ev.stopPropagation();
      var old = ui.root.querySelector('.mgpop'); if (old) { old.remove(); return; }
      var pop = el('div', { class: 'mgpop', 'data-cg': '1', onclick: function (x) { x.stopPropagation(); } });
      function close() { pop.remove(); document.removeEventListener('click', close); }
      function changed() { sync(); updateNavCounts(); render(); }
      function toggle(label, key) {
        var cb = el('input', { type: 'checkbox' }); cb.checked = !!(colGet(g) || {})[key];
        cb.onchange = function () { var p = {}; p[key] = cb.checked; colSet(g, p); changed(); };
        return el('label', { class: 'mgrow' }, [el('span', { text: label }), el('span', { class: 'sw2' }, [cb, el('i')])]);
      }
      pop.append(el('div', { class: 'mghead', text: 'My games' }), toggle('I own this', 'owned'), toggle('On my wishlist', 'wish'));
      var seg = el('div', { class: 'mgseg' });
      STATUSES.forEach(function (s) {
        seg.appendChild(el('button', { class: ((colGet(g) || {}).status || '') === s[0] ? 'on' : '', text: s[0] ? s[1] : 'None', onclick: function () {
          colSet(g, { status: s[0] }); seg.querySelectorAll('button').forEach(function (b) { b.classList.remove('on'); }); this.classList.add('on'); changed();
        } }));
      });
      pop.append(el('div', { class: 'mglabel', text: 'Play status' }), seg);
      // what you paid (£) and who you've lent it to
      var cur = colGet(g) || {};
      var paid = el('input', { class: 'mginp', type: 'number', min: '0', step: '0.01', inputmode: 'decimal', placeholder: '0.00', title: 'What you paid for this game, in £' });
      if (cur.paid > 0) paid.value = (Math.round(cur.paid * 100) / 100).toFixed(2);
      paid.onchange = function () {
        var v = parseFloat(String(paid.value).replace(',', '.'));
        v = isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : undefined;
        if (v) paid.value = v.toFixed(2); else paid.value = '';
        colSet(g, { paid: v }); changed();
      };
      var who = el('input', { class: 'mginp', type: 'text', maxlength: '40', placeholder: 'Nobody', title: 'Who has this game at the moment?' });
      var since = el('div', { class: 'mgnote mgsince' });
      var back = el('button', { class: 'mgback', text: '↩ Returned', title: 'They gave it back' });
      function lentSync() {
        var x = colGet(g) || {};
        who.value = isLent(x) ? x.lent.to : '';
        since.textContent = isLent(x) ? '🤝 Lent ' + new Date(x.lent.on).toLocaleDateString() : '';
        back.classList.toggle('hidden', !isLent(x));
      }
      who.onchange = function () {
        var name = who.value.replace(/\s+/g, ' ').trim(), x = colGet(g) || {};
        colSet(g, { lent: name ? { to: name, on: isLent(x) && x.lent.to === name ? x.lent.on : Date.now() } : undefined });
        lentSync(); changed();
      };
      who.onkeydown = function (k) { if (k.key === 'Enter') who.blur(); };
      paid.onkeydown = function (k) { if (k.key === 'Enter') paid.blur(); };
      back.onclick = function () { colSet(g, { lent: undefined }); lentSync(); changed(); toast('Marked as returned ✔'); };
      lentSync();
      pop.append(el('label', { class: 'mgfield' }, [el('span', { text: 'I paid (£)' }), paid]),
        el('label', { class: 'mgfield' }, [el('span', { text: 'Lent to' }), who]),
        el('div', { class: 'mglent' }, [since, back]));
      var e = colGet(g);
      if (e && e.printed) pop.appendChild(el('div', { class: 'mgnote', text: '🖨 Cover printed ' + new Date(e.printed).toLocaleDateString() }));
      ui.root.appendChild(pop);
      var r = btn.getBoundingClientRect(), w = 280;
      pop.style.top = (r.bottom + 8) + 'px'; pop.style.left = Math.max(10, Math.min(r.right - w, innerWidth - w - 10)) + 'px';
      setTimeout(function () { document.addEventListener('click', close); }, 0);
    };
    return btn;
  }
  // What a game is worth: real prices come from sold listings, so this opens the right searches in £
  function valueBox(g) {
    var q = new RegExp('\\b' + label(g.p).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(g.t) ? g.t : g.t + ' ' + label(g.p); // "Mario Kart Wii", not "Mario Kart Wii Wii"
    var ebay = 'https://www.ebay.co.uk/sch/i.html?_nkw=' + encodeURIComponent(q) + '&LH_Sold=1&LH_Complete=1&_sop=13';
    var pc = 'https://www.pricecharting.com/search-products?type=prices&q=' + encodeURIComponent(q);
    var cex = 'https://uk.webuy.com/search?stext=' + encodeURIComponent(g.t);
    return el('div', { class: 'gpane hidden valuebox' }, [
      el('h3', { text: '💷 What is ' + g.t + ' worth?' }),
      el('p', { class: 'muted', text: 'Prices change all the time, so Cover Grabber opens live prices for this game in £ instead of guessing.' }),
      el('div', { class: 'vbtns' }, [
        el('button', { class: 'big', text: 'eBay UK: recently sold', title: 'What people actually paid, newest first', onclick: function () { openExternal(ebay); } }),
        el('button', { class: 'ghost', text: 'CeX: buy / sell prices', title: 'What CeX sells it for and pays for it', onclick: function () { openExternal(cex); } }),
        el('button', { class: 'ghost', text: 'PriceCharting: price history', title: 'Loose, boxed and new prices over time (switch the site to £ at the top)', onclick: function () { openExternal(pc); } })
      ]),
      el('p', { class: 'muted', style: 'font-size:12px', text: 'Tip: on eBay, "sold" prices are what a game is really worth. A boxed copy with its manual usually sells for more than a disc on its own.' })
    ]);
  }
  function notesPane(g, tabBtn) {
    var e = colGet(g) || {};
    var ta = el('textarea', { class: 'gnote', placeholder: 'Where you\'re up to, codes, tips, what you\'ve unlocked… Only saved on this device.' });
    ta.value = e.note || '';
    var saved = el('div', { class: 'gsaved' }), nt = null;
    function save() { colSet(g, { note: ta.value }); tabBtn.classList.toggle('dot', !!ta.value.trim()); saved.textContent = 'Saved ✓'; setTimeout(function () { saved.textContent = ''; }, 1200); }
    ta.addEventListener('input', function () { clearTimeout(nt); nt = setTimeout(save, 500); });
    ta.addEventListener('blur', function () { save(); render(); });
    return el('div', { class: 'gpane hidden' }, [ta, saved]);
  }

  /* ----- getting data from other community projects ----- */
  async function getJSON(url, ms) {
    try {
      var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, ms || 12000);
      var r = await fetch(url, { credentials: 'omit', signal: ctl.signal });
      clearTimeout(t);
      if (r.ok) return await r.json();
      if (r.status === 404) return null;
    } catch (e) { }
    if (!native('cgHttpGet')) throw new Error('could not reach ' + new URL(url).host);
    var n = await viaNative(url);
    return JSON.parse(await n.blob.text());
  }
  async function cached(key, days, fn) {
    var c = await cacheGet(key);
    if (c && c.t && Date.now() - c.t < days * 864e5) return c.v;
    var v = await fn();
    cachePut(key, { t: Date.now(), v: v });
    return v;
  }
  // names compared loosely: "Legend of Zelda, The - Twilight Princess (USA)" = "The Legend of Zelda: Twilight Princess"
  function looseName(s) {
    return norm(String(s || '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/,\s*the\b/i, ' ').replace(/^the\s+/i, ''))
      .replace(/\bthe\b/g, ' ').replace(/\s+/g, ' ').trim();
  }

  // 1) libretro thumbnails (RetroArch community): box art, title screens, in-game shots
  var LR = { wii: 'Nintendo_-_Wii', x360: 'Microsoft_-_Xbox_360', ps3: 'Sony_-_PlayStation_3', ps4: 'Sony_-_PlayStation_4', ps2: 'Sony_-_PlayStation_2',
    '3ds': 'Nintendo_-_Nintendo_3DS', ds: 'Nintendo_-_Nintendo_DS', gc: 'Nintendo_-_GameCube', wiiu: 'Nintendo_-_Wii_U', ps1: 'Sony_-_PlayStation',
    psp: 'Sony_-_PlayStation_Portable', vita: 'Sony_-_PlayStation_Vita', xbox: 'Microsoft_-_Xbox', nes: 'Nintendo_-_Nintendo_Entertainment_System',
    snes: 'Nintendo_-_Super_Nintendo_Entertainment_System', n64: 'Nintendo_-_Nintendo_64', gb: 'Nintendo_-_Game_Boy', gbc: 'Nintendo_-_Game_Boy_Color',
    gba: 'Nintendo_-_Game_Boy_Advance', vb: 'Nintendo_-_Virtual_Boy', sms: 'Sega_-_Master_System_-_Mark_III', gen: 'Sega_-_Mega_Drive_-_Genesis',
    scd: 'Sega_-_Mega-CD_-_Sega_CD', s32x: 'Sega_-_32X', sat: 'Sega_-_Saturn', dc: 'Sega_-_Dreamcast', gg: 'Sega_-_Game_Gear',
    tg16: 'NEC_-_PC_Engine_-_TurboGrafx_16', neo: 'SNK_-_Neo_Geo', ngp: 'SNK_-_Neo_Geo_Pocket', '3do': 'The_3DO_Company_-_3DO', jag: 'Atari_-_Jaguar',
    a2600: 'Atari_-_2600', a5200: 'Atari_-_5200', a7800: 'Atari_-_7800', lynx: 'Atari_-_Lynx', cv: 'Coleco_-_ColecoVision', intv: 'Mattel_-_Intellivision', cdi: 'Philips_-_CD-i' };
  var lrMem = {};
  function lrNames(p) {
    var repo = LR[p]; if (!repo) return Promise.resolve(null);
    if (!lrMem[p]) lrMem[p] = cached('lr_' + p, 7, async function () {
      var top = await getJSON('https://api.github.com/repos/libretro-thumbnails/' + repo + '/git/trees/master');
      var dir = top && (top.tree || []).find(function (x) { return x.path === 'Named_Boxarts'; });
      if (!dir) return [];
      var t = await getJSON('https://api.github.com/repos/libretro-thumbnails/' + repo + '/git/trees/' + dir.sha, 30000);
      return (t && t.tree || []).map(function (x) { return x.path.replace(/\.png$/i, ''); });
    }).catch(function (e) { delete lrMem[p]; throw e; });
    return lrMem[p];
  }
  var REGION_PREF = [/\(USA/i, /\(Europe/i, /\(World/i, /\(UK/i, /\(Australia/i, /\(Japan/i];
  async function lrFind(g) {
    var names = await lrNames(g.p); if (!names || !names.length) return null;
    var want = looseName(g.t), hits = g.lr ? [g.lr] : names.filter(function (n) { return looseName(n) === want; });
    if (!hits.length && typeof pdcKey === 'function') { var wk = pdcKey(g.t); hits = names.filter(function (n) { return pdcKey(n) === wk; }); }
    if (!hits.length) return null;
    hits = hits.filter(function (n) { return !/\((Beta|Proto|Demo|Sample|Kiosk)/i.test(n); }).concat(hits);
    hits.sort(function (a, b) {
      var ra = REGION_PREF.findIndex(function (r) { return r.test(a); }), rb = REGION_PREF.findIndex(function (r) { return r.test(b); });
      return (ra < 0 ? 99 : ra) - (rb < 0 ? 99 : rb) || a.length - b.length;
    });
    var base = 'https://raw.githubusercontent.com/libretro-thumbnails/' + LR[g.p] + '/master/', f = encodeURIComponent(hits[0]).replace(/%2F/g, '/') + '.png';
    return { name: hits[0], box: base + 'Named_Boxarts/' + f, title: base + 'Named_Titles/' + f, snap: base + 'Named_Snaps/' + f, page: 'https://github.com/libretro-thumbnails/' + LR[g.p] };
  }

  // Game lists from libretro for consoles The Cover Project doesn't have (front box art only)
  function lrRank(n) { var r = REGION_PREF.findIndex(function (x) { return x.test(n); }); return r < 0 ? 99 : r; }
  function lrPretty(n) {
    var t = String(n).replace(/\s*\([^)]*\)|\s*\[[^\]]*\]/g, '').replace(/ _ /g, ' & ').trim();
    t = t.replace(/^(.*?), (The|A|An)( - |$)/, '$2 $1$3');
    return t.replace(/ - /g, ': ').replace(/\s+/g, ' ').trim();
  }
  function lrUrl(k, name, folder) {
    return 'https://raw.githubusercontent.com/libretro-thumbnails/' + LR[k] + '/master/' + (folder || 'Named_Boxarts') + '/' + encodeURIComponent(name).replace(/%2F/g, '/') + '.png';
  }
  async function lrGames(k) {
    var names = await lrNames(k); if (!names || !names.length) return [];
    var best = {}, all = {};
    names.forEach(function (n) {
      if (/\((Beta|Proto|Demo|Sample|Kiosk|Program|Pirate|Unl|Aftermarket)/i.test(n)) return;
      var key = looseName(n); if (!key) return;
      (all[key] = all[key] || []).push(n);
      var cur = best[key];
      if (!cur || lrRank(n) < lrRank(cur) || (lrRank(n) === lrRank(cur) && n.length < cur.length)) best[key] = n;
    });
    return Object.keys(best).map(function (key) {
      var vs = all[key].sort(function (a, b) { return lrRank(a) - lrRank(b) || a.length - b.length; });
      return { id: 'lr-' + key.replace(/ /g, '-'), t: lrPretty(best[key]), p: k, lr: best[key], lrAll: vs.length > 1 ? vs : undefined };
    })
      .sort(function (x, y) { return x.t.localeCompare(y.t); });
  }
  function lrCover(g, name) {
    name = name || g.lr; var u = lrUrl(g.p, name);
    var tags = (String(name).match(/\(([^)]*)\)/g) || []).map(function (s) { return s.slice(1, -1); }).join(' · ');
    return { img: u, direct: u, label: (tags ? tags + ' · ' : '') + 'Front art · full cover built on print', lr: true, hideIfMissing: true };
  }
  // 5) PlayStation DataCenter (psxdatacenter.com): the full PS2 library for USA, Europe and Japan, with
  //    300 dpi scans of the whole cover (back · spine · front, 3225 × 2155 px = a DVD wrap) for each version.
  var PDC_SITE = 'https://psxdatacenter.com/psx2/';
  var PDC = {}; // PS2 removed for now (no source with full covers for every game)
  function pdcPretty(t) {
    return String(t).toLowerCase().replace(/\s+/g, ' ').trim()
      .replace(/(^|[\s\-:(.\/&'"])([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); })
      .replace(/\b(Ii|Iii|Iv|Vi|Vii|Viii|Ix|Xi|Xii|Xiii|Xiv|Xv)\b/g, function (r) { return r.toUpperCase(); })
      .replace(/\b(Of|The|And|A|An|In|On|At|To|For|Vs)\b/g, function (w, x, i) { return i ? w.toLowerCase() : w; })
      .replace(/ - /g, ': ');
  }
  function pdcParse(html, region) {
    var doc = new DOMParser().parseFromString(html, 'text/html'), out = [];
    Array.prototype.forEach.call(doc.querySelectorAll('tr'), function (tr) {
      var serials = [];
      Array.prototype.forEach.call(tr.children, function (td) { (td.textContent || '').replace(/[A-Z]{4}-\d{5}/g, function (s) { serials.push(s); }); });
      if (!serials.length) serials = null;
      if (!serials) return;
      var title = '';
      Array.prototype.forEach.call(tr.children, function (td) {
        var s = (td.textContent || '').replace(/\s+/g, ' ').trim();
        if (!s || /^INFO$/i.test(s) || /\b[A-Z]{4}-\d{5}\b/.test(s) || /^[\[(]/.test(s)) return;
        if (s.length > title.length) title = s;
      });
      if (title) out.push({ serial: serials[0], title: title, region: region });
    });
    return out;
  }
  // A tight name key so the same game matches across sites: "Ratchet _ Clank (USA)" = "RATCHET & CLANK",
  // "Soulcalibur II" = "SOUL CALIBUR II", "Godfather, The - The Game" = "THE GODFATHER: THE GAME".
  function pdcKey(s) {
    s = String(s || '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').toLowerCase()
      .replace(/^(.*?), (the|a|an)\b/, '$2 $1').replace(/[&_+]/g, ' and ').replace(/\bthe\b|\ba\b|\ban\b/g, ' ')
      .replace(/\b(vol|volume)\.?\s*/g, 'vol').replace(/\bpart\b/g, '');
    return s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '') : s.replace(/[^a-z0-9]/g, '');
  }
  async function pdcGames(k) {
    var lists = await Promise.all(PDC[k].map(function (L) {
      return cached('pdc_' + k + '_' + L.region, 14, async function () { return pdcParse(await getHtml(PDC_SITE + L.list), L.region); })
        .catch(function (e) { dlog('PDC FAIL', L.list, String(e)); return []; });
    }));
    var lr = []; try { lr = await lrGames(k); } catch (e) { }
    var byKey = {}, order = [];
    lr.forEach(function (g) { var key = pdcKey(g.lr); if (byKey[key]) return; byKey[key] = g; order.push(key); });
    lists.forEach(function (rows) {
      rows.forEach(function (r) {
        var key = pdcKey(r.title); if (!key) return;
        var g = byKey[key];
        if (!g) { g = byKey[key] = { id: 'pdc-' + key, t: pdcPretty(r.title), p: k }; order.push(key); }
        (g.pdc = g.pdc || []).push({ serial: r.serial, region: r.region });
      });
    });
    var total = lists.reduce(function (n, l) { return n + l.length; }, 0);
    if (!total) return lr; // the library site is unreachable: just use libretro
    return order.map(function (key) { return byKey[key]; }).filter(function (g) { return g.pdc; }).sort(function (x, y) { return x.t.localeCompare(y.t); });
  }
  // Each version's own page lists its cover scans: images2/(hires|covers)/<serial>/<serial>-F-<lang>.html
  // (F-ALL = the main cover, F-F/F-G/F-I/F-S/F-P = French/German/Italian/Spanish/Portuguese covers).
  var PDC_LANG = { ALL: '', F: 'French', G: 'German', I: 'Italian', S: 'Spanish', P: 'Portuguese', D: 'Dutch', E: 'English' };
  function pdcScans(serial) {
    return cached('pdcs2_' + serial, 30, async function () {
      var html = await getHtml(PDC_SITE + 'games2/' + serial + '.html');
      var re = new RegExp('images2/(hires|covers)/' + serial + '/' + serial + '-F-([A-Z0-9]+)\\.html"[^>]*>\\s*<img[^>]*width="(\\d+)"[^>]*height="(\\d+)"', 'g'), m, out = [], seen = {};
      while ((m = re.exec(html))) if (!seen[m[2]] && +m[3] > +m[4]) { seen[m[2]] = 1; out.push({ folder: m[1], lang: m[2] }); } // wider than tall = the whole cover
      out.sort(function (a, b) { return (a.lang === 'ALL' ? 0 : 1) - (b.lang === 'ALL' ? 0 : 1); });
      return out;
    }).catch(function (e) { dlog('PDC page FAIL', serial, String(e)); return []; });
  }
  async function pdcCovers(g) {
    var lists = await Promise.all((g.pdc || []).map(function (v) { return pdcScans(v.serial); }));
    var out = [];
    (g.pdc || []).forEach(function (v, i) {
      lists[i].forEach(function (sc) {
        var s = v.serial, u = PDC_SITE + 'images2/' + sc.folder + '/' + s + '/' + s + '-F-' + sc.lang + '.jpg';
        out.push({ img: u, direct: u, url: u, pdc: true, hideIfMissing: true,
          label: v.region + (PDC_LANG[sc.lang] ? ' · ' + PDC_LANG[sc.lang] : sc.lang !== 'ALL' ? ' · ' + sc.lang : '') + ' · ' + s });
      });
    });
    return out;
  }

  // 4) LaunchBox Games Database: real scanned Box - Front / Back / Spine (and sometimes Box - Full) per country.
  //    Stitched together, they make a real full printable cover for consoles The Cover Project doesn't have.
  var LB_PLAT = { ps2: /Sony Play[Ss]tation 2/, ps1: /Sony Play[Ss]tation(?!\s*(2|3|4|5|Portable|Vita))/, n64: /Nintendo 64/, psp: /Play[Ss]tation Portable/,
    gc: /GameCube/, xbox: /Microsoft Xbox(?!\s*(360|One|Series))/, dc: /Sega Dreamcast/, sat: /Sega Saturn/, snes: /Super Nintendo/, gen: /Sega Genesis/, vita: /Play[Ss]tation Vita/ };
  var LB = 'https://gamesdb.launchbox-app.com';
  async function getHtml(url) {
    try {
      var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 15000);
      var r = await fetch(url, { credentials: 'omit', signal: ctl.signal }); clearTimeout(t);
      if (r.ok) return await r.text();
    } catch (e) { }
    if (!native('cgHttpGet')) throw new Error('could not reach ' + new URL(url).host);
    var r = await window.cgHttpGet(url + '#cgpage'); // native fetch, allowed to return a web page
    return await b64ToBlob(r.b64, r.type).text();
  }
  var LB_TYPES = /^(.*?) - (Box - Front|Box - Back|Box - Spine|Box - Full)( - Reconstructed)? \(([^)]*)\)/;
  function lbParse(html) {
    var doc = new DOMParser().parseFromString(html, 'text/html'), out = { title: '', plat: (doc.body && doc.body.textContent) || '', regions: {} };
    Array.prototype.forEach.call(doc.querySelectorAll('img[alt], a[title], a[data-title]'), function (n) {
      var alt = n.getAttribute('alt') || n.getAttribute('title') || n.getAttribute('data-title') || '';
      var m = LB_TYPES.exec(alt.trim()); if (!m) return;
      var a = n.closest('a'), src = (a && /launchbox-app\.com/.test(a.getAttribute('href') || '') && a.getAttribute('href')) || n.getAttribute('data-src') || n.getAttribute('src') || n.getAttribute('href') || '';
      if (!/^https?:|^\/\//.test(src)) return;
      if (src.indexOf('//') === 0) src = 'https:' + src;
      var type = m[2].replace('Box - ', '').toLowerCase(), reg = (m[4] && m[4] !== 'null') ? m[4] : 'Other region', R = out.regions[reg] = out.regions[reg] || {};
      if (!out.title) out.title = m[1];
      if (!R[type] || (m[3] && type === 'front')) R[type] = src; // a reconstructed front is the cleanest
    });
    return out;
  }
  function lbFind(g) {
    var plat = LB_PLAT[g.p]; if (!plat) return Promise.resolve(null);
    var want = pdcKey(g.t);
    return cached('lb2_' + g.p + '_' + want, 30, async function () {
      // search results name each game's platform, so only that console's matches are opened
      var doc = new DOMParser().parseFromString(await getHtml(LB + '/games/results/' + encodeURIComponent(g.t)), 'text/html');
      var cands = [], seen = {};
      Array.prototype.forEach.call(doc.querySelectorAll('a[href*="/games/details/"]'), function (a) {
        var m = /\/games\/details\/(\d+)/.exec(a.getAttribute('href')), txt = (a.textContent || '').replace(/\s+/g, ' ');
        if (!m || seen[m[1]] || !plat.test(txt)) return; seen[m[1]] = 1;
        cands.push({ id: m[1], exact: pdcKey(txt.split(plat)[0]) === want || pdcKey(txt).indexOf(want) === 0 });
      });
      cands.sort(function (x, y) { return (y.exact ? 1 : 0) - (x.exact ? 1 : 0); });
      for (var i = 0; i < Math.min(2, cands.length); i++) {
        var info = lbParse(await getHtml(LB + '/games/details/' + cands[i].id));
        if (!Object.keys(info.regions).length) continue;
        if (pdcKey(info.title) === want || cands[i].exact) return { id: cands[i].id, title: info.title, regions: info.regions };
      }
      return null;
    }).catch(function (e) { dlog('LB FAIL', g.t, String(e)); return null; });
  }
  // one real full cover per country that has a front and a back
  function lbCovers(hit) {
    if (!hit) return [];
    var anySpine = null;
    Object.keys(hit.regions).forEach(function (r) { if (!anySpine && hit.regions[r].spine) anySpine = hit.regions[r].spine; });
    return Object.keys(hit.regions).map(function (r) {
      var R = hit.regions[r];
      if (!R.full && !R.front) return null;
      if (!R.full && !R.back) return { img: R.front, direct: R.front, url: R.front, lr: true, label: r + ' · Front only (full cover built on print)' };
      var parts = R.full ? { full: R.full } : { front: R.front, back: R.back, spine: R.spine || anySpine };
      return { img: R.front || R.full, direct: R.front || R.full, lb: parts, label: r + ' · Full cover (real scans)' + (parts.full || R.spine ? '' : ' · spine made by app') };
    }).filter(Boolean);
  }
  // every country/version libretro has for this game, like The Cover Project's rows
  // What a built cover needs besides the front: real screenshots (libretro), the blurb and facts (Wikipedia), the region.
  async function blobUrl(u) {
    try { var r = await tfetch(u, 20000); if (r.ok) return URL.createObjectURL(await r.blob()); } catch (e) { }
    try { return URL.createObjectURL((await fetchCoverObj({ direct: u, url: u })).blob); } catch (e) { return null; }
  }
  async function wrapExtras(g, c) {
    var ex = { region: String(c && c.label || '').split(' · ')[0] };
    var tm = function (p) { return Promise.race([p, new Promise(function (r) { setTimeout(function () { r(null); }, 9000); })]); };
    var res = await Promise.all([tm(wikiFor(g).catch(function () { return null; })), tm(lrFind(g).catch(function () { return null; }))]);
    var w = res[0], m = res[1];
    if (w) {
      var t = String(w.text || ''); ex.desc = t.length > 420 ? t.slice(0, 420).replace(/\s+\S*$/, '') + '…' : t;
      ex.year = w.year; ex.dev = (w.dev || [])[0]; ex.pub = (w.pub || [])[0]; ex.genre = (w.genre || [])[0];
    }
    if (m) ex.shots = (await Promise.all([m.snap, m.title].filter(Boolean).map(blobUrl))).filter(Boolean);
    return ex;
  }
  async function builtWrap(c, g, blob) {
    return window.__cgPrint.wrap(URL.createObjectURL(blob), g.p, g.t, await wrapExtras(g, c));
  }
  async function lbWrap(c, g) {
    var urls = {};
    async function get(u) {
      try { var r = await tfetch(u, 25000); if (r.ok) return await r.blob(); } catch (e) { }
      return (await fetchCoverObj({ direct: u, url: u })).blob;
    }
    for (var k in c.lb) { if (c.lb[k]) urls[k] = URL.createObjectURL(await get(c.lb[k])); }
    if (urls.full) return urls.full;
    return window.__cgPrint.wrapParts(urls, g.p, g.t);
  }
  function lrCovers(g) { return (g.lrAll || [g.lr]).map(function (n) { return lrCover(g, n); }); }

  // 2) Wikipedia + Wikidata: description, year, developer, publisher, genre
  async function wikiFor(g) {
    return cached('wk_' + gkey(g), 30, async function () {
      var plat = label(g.p), want = looseName(g.t);
      var s = await getJSON('https://en.wikipedia.org/w/rest.php/v1/search/page?limit=6&q=' + encodeURIComponent(g.t + ' ' + plat + ' video game'));
      var pages = (s && s.pages) || [];
      var pick = pages.find(function (p) { return /game/i.test(p.description || '') && looseName(p.title.replace(/\s*\((?:\d{4} )?video game\)$/i, '')) === want; })
        || pages.find(function (p) { return /video game/i.test(p.description || '') && looseName(p.title).indexOf(want) === 0; });
      if (!pick) return null;
      var sum = await getJSON('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(pick.key));
      if (!sum || sum.type === 'disambiguation') return null;
      var out = { title: sum.title, text: sum.extract || '', url: sum.content_urls && sum.content_urls.desktop && sum.content_urls.desktop.page };
      if (sum.wikibase_item) {
        try {
          var wd = await getJSON('https://www.wikidata.org/w/api.php?action=wbgetentities&props=claims&format=json&origin=*&ids=' + sum.wikibase_item);
          var cl = wd.entities[sum.wikibase_item].claims || {}, ids = {}, want2 = { P178: 'dev', P123: 'pub', P136: 'genre' };
          var dates = (cl.P577 || []).map(function (c) { var v = c.mainsnak.datavalue; return v && v.value.time; }).filter(Boolean).sort();
          if (dates.length) out.year = dates[0].slice(1, 5);
          Object.keys(want2).forEach(function (p) { ids[want2[p]] = (cl[p] || []).map(function (c) { var v = c.mainsnak.datavalue; return v && v.value.id; }).filter(Boolean).slice(0, 3); });
          var allIds = [].concat(ids.dev, ids.pub, ids.genre);
          if (allIds.length) {
            var lb = await getJSON('https://www.wikidata.org/w/api.php?action=wbgetentities&props=labels&languages=en&format=json&origin=*&ids=' + allIds.join('|'));
            var name = function (q) { var e = lb.entities[q]; return e && e.labels && e.labels.en && e.labels.en.value; };
            out.dev = ids.dev.map(name).filter(Boolean); out.pub = ids.pub.map(name).filter(Boolean); out.genre = ids.genre.map(name).filter(Boolean);
          }
        } catch (e) { }
      }
      return out;
    });
  }

  // 3) speedrun.com: world record for the main category
  function fmtTime(t) {
    var h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60, ss = (s < 10 ? '0' : '') + (Math.round(s * 1000) / 1000);
    return (h ? h + ':' + (m < 10 ? '0' : '') + m : m) + ':' + ss;
  }
  async function srFor(g) {
    return cached('sr_' + gkey(g), 3, async function () {
      var want = looseName(g.t);
      var r = await getJSON('https://www.speedrun.com/api/v1/games?max=20&name=' + encodeURIComponent(g.t));
      var game = (r && r.data || []).find(function (x) { return looseName(x.names && x.names.international) === want; });
      if (!game) return null;
      var cats = await getJSON('https://www.speedrun.com/api/v1/games/' + game.id + '/categories');
      var cat = (cats && cats.data || []).find(function (c) { return c.type === 'per-game' && !c.miscellaneous; });
      if (!cat) return { game: game.names.international, url: game.weblink };
      var lb = await getJSON('https://www.speedrun.com/api/v1/leaderboards/' + game.id + '/category/' + cat.id + '?top=1&embed=players');
      var run = lb && lb.data && lb.data.runs && lb.data.runs[0] && lb.data.runs[0].run;
      var pl = lb && lb.data && lb.data.players && lb.data.players.data && lb.data.players.data[0];
      var who = pl ? (pl.names ? pl.names.international : pl.name) : '';
      return { game: game.names.international, url: game.weblink, cat: cat.name, time: run ? run.times.primary_t : null, who: who, runUrl: run && run.weblink };
    });
  }

  // ----- the info sections in the game window -----
  function infoSection(title, credit, creditUrl) {
    var body = el('div', { class: 'gibody' }, [el('div', { class: 'muted gild', text: 'Loading…' })]);
    var sec = el('section', { class: 'ginfo' }, [el('h4', { text: title }), body,
      el('div', { class: 'gicredit' }, ['From ', el('a', { href: '#', text: credit, onclick: function (e) { e.preventDefault(); openExternal(creditUrl); } })])]);
    return { sec: sec, body: body, hide: function () { sec.remove(); }, set: function (nodes) { body.innerHTML = ''; [].concat(nodes).forEach(function (n) { if (n) body.appendChild(n); }); } };
  }
  function gameInfo(g, force) {
    var wrap = el('div', { class: 'ginfos' });
    if (OFFLINE && !force) return wrap;
    var about = infoSection('📖 About this game', 'Wikipedia', 'https://en.wikipedia.org'), shots = infoSection('🖼 Screenshots', 'libretro thumbnails (RetroArch community)', 'https://github.com/libretro-thumbnails/libretro-thumbnails'), wr = infoSection('🏃 World record', 'speedrun.com', 'https://www.speedrun.com');
    wrap.append(about.sec, shots.sec, wr.sec);
    wikiFor(g).then(function (w) {
      if (!w || !w.text) return about.hide();
      var facts = [];
      if (w.year) facts.push(['Released', w.year]);
      if (w.dev && w.dev.length) facts.push(['Developer', w.dev.join(', ')]);
      if (w.pub && w.pub.length) facts.push(['Publisher', w.pub.join(', ')]);
      if (w.genre && w.genre.length) facts.push(['Genre', w.genre.join(', ')]);
      var txt = w.text.length > 600 ? w.text.slice(0, 600).replace(/\s+\S*$/, '') + '…' : w.text;
      about.set([
        facts.length ? el('div', { class: 'gfacts' }, facts.map(function (f) { return el('span', {}, [el('b', { text: f[0] + ' ' }), f[1]]); })) : null,
        el('p', { class: 'gtext', text: txt }),
        w.url ? el('a', { href: '#', class: 'gmore', text: 'Read more on Wikipedia →', onclick: function (e) { e.preventDefault(); openExternal(w.url); } }) : null]);
    }, function () { about.hide(); });
    lrFind(g).then(function (m) {
      if (!m) return shots.hide();
      var row = el('div', { class: 'gshots' }), left = 0;
      [['Box', m.box], ['Title screen', m.title], ['In game', m.snap]].forEach(function (s) {
        left++;
        var im = el('img', { alt: s[0], title: s[0] + ' (click to enlarge)', loading: 'lazy' });
        var fig = el('figure', {}, [im, el('figcaption', { text: s[0] })]);
        im.onerror = function () { fig.remove(); if (!row.children.length) shots.hide(); };
        im.onclick = function () { lightbox(im.src); };
        im.src = s[1]; row.appendChild(fig);
      });
      shots.set(row);
    }, function () { shots.hide(); });
    srFor(g).then(function (s) {
      if (!s) return wr.hide();
      var open = function (u) { return function (e) { e.preventDefault(); openExternal(u); }; };
      wr.set(s.time
        ? el('div', { class: 'gwr' }, [el('span', { class: 'gwrt', text: fmtTime(s.time) }), el('span', {}, [' ' + s.cat + (s.who ? ' · by ' + s.who : '') + ' ']),
            el('a', { href: '#', text: 'Watch / leaderboard →', onclick: open(s.runUrl || s.url) })])
        : el('a', { href: '#', text: 'See ' + s.game + ' on speedrun.com →', onclick: open(s.url) }));
    }, function () { wr.hide(); });
    return wrap;
  }

  /* ----- print sheet: collect covers, print them together on as few pages as possible ----- */
  function queueAdd(g, c, i) {
    if (state.queue.some(function (q) { return q.c === c; })) return toast('Already on the print sheet');
    state.queue.push({ g: g, c: c, label: g.t + (c.label ? ' (' + c.label + ')' : '') });
    updateQueueBtn(); toast('Added to the print sheet (' + state.queue.length + ')');
  }
  function updateQueueBtn() {
    ui.queue.classList.toggle('hidden', !state.queue.length);
    ui.queue.textContent = '🖨 Print sheet (' + state.queue.length + ')';
  }
  function openQueue() {
    var old = ui.root.querySelector('.qpanel'); if (old) { old.remove(); return; }
    var box = el('div', { class: 'qpanel styles', 'data-cg': '1', onclick: function (e) { e.stopPropagation(); } });
    function close() { box.remove(); document.removeEventListener('click', close); }
    setTimeout(function () { document.addEventListener('click', close); }, 0);
    function draw() {
      box.innerHTML = '';
      box.appendChild(el('div', { class: 'sth' }, [el('b', { text: '🖨 Print sheet' }), el('button', { class: 'x', text: '✕', onclick: close })]));
      if (!state.queue.length) { box.appendChild(el('p', { class: 'muted', text: 'Empty. Tap ＋ next to 🖨 Print on any cover to add it here.' })); return; }
      var list = el('div', { class: 'qlist' });
      state.queue.forEach(function (q, i) {
        list.appendChild(el('div', { class: 'qrow' }, [el('span', { text: q.label }), el('button', { class: 'x', title: 'Remove', text: '✕', onclick: function () { state.queue.splice(i, 1); updateQueueBtn(); draw(); } })]));
      });
      box.appendChild(list);
      var fo = el('input', { type: 'checkbox' }); fo.checked = !!state.queueFronts;
      fo.onchange = function () { state.queueFronts = fo.checked; };
      box.appendChild(el('label', { class: 'stck' }, [fo, ' Fronts only (2 fronts fit on a page)']));
      box.appendChild(el('p', { class: 'muted', style: 'font-size:12px', text: 'Each cover prints at its real case size, with a thin cut line. Covers that fit together (fronts, CD inserts) share a page to save paper. Makes one PDF to print at Actual size / 100%.' }));
      var go = el('button', { class: 'big', text: '🖨 Print all ' + state.queue.length, onclick: async function () {
        go.disabled = true;
        try {
          var items = [];
          for (var i = 0; i < state.queue.length; i++) {
            var q = state.queue[i]; go.textContent = 'Getting ' + (i + 1) + ' / ' + state.queue.length + '…';
            var f = await fetchCoverObj(q.c); if (f.ext === 'pdf') { toast(q.label + ' is a PDF cover, skipped'); continue; }
            items.push({ src: URL.createObjectURL(f.blob), consoleKey: q.g.p, title: q.label, isFront: !!q.c.lr });
          }
          go.textContent = 'Making the PDF…';
          var pages = await window.__cgPrint.sheet(items, { title: 'Print sheet ' + new Date().toISOString().slice(0, 10), frontsOnly: !!state.queueFronts });
          state.queue.forEach(function (q) { markPrinted(q.g); });
          toast('Print sheet ready ✔ ' + items.length + ' covers on ' + pages + ' page' + (pages === 1 ? '' : 's') + '. Print at Actual size / 100%');
          state.queue = []; updateQueueBtn(); close(); render();
        } catch (e) { toast('Could not make the print sheet: ' + (e && e.message || e)); go.disabled = false; go.textContent = '🖨 Print all'; }
      } });
      box.appendChild(el('div', { class: 'qbtns' }, [el('button', { class: 'ghost sm2', text: 'Clear', onclick: function () { state.queue = []; updateQueueBtn(); draw(); } }), go]));
    }
    draw();
    ui.root.appendChild(box);
    var r = ui.queue.getBoundingClientRect(), w = Math.min(420, innerWidth - 24);
    box.style.top = (r.bottom + 8) + 'px'; box.style.left = Math.max(12, Math.min(r.right - w, innerWidth - w - 12)) + 'px';
    box.style.setProperty('--arrow', Math.max(18, Math.min(w - 18, r.left + r.width / 2 - parseFloat(box.style.left))) + 'px');
  }

  // Hover preview: a floating picture next to the card, on top of everything, so nothing moves.
  var hov = null, hovT = null, hovFor = null;
  function hoverHide() { clearTimeout(hovT); hovFor = null; if (hov) hov.classList.remove('on'); }
  function hoverShow(card, g) {
    if (!window.matchMedia || !matchMedia('(hover: hover)').matches) return;
    clearTimeout(hovT); hovFor = card;
    hovT = setTimeout(function () {
      if (hovFor !== card || !card.isConnected) return;
      if (!hov) { hov = el('div', { class: 'hovpv', 'data-cg': '1' }); ui.root.appendChild(hov); }
      hov.innerHTML = ''; hov.classList.remove('ok', 'none');
      var holder = el('span', { class: 'pv' }); hov.appendChild(holder); hov.appendChild(el('div', { class: 'hvt', text: g.t }));
      var r = card.getBoundingClientRect(), W = 300, H = W / 1.5 + 30;
      var x = r.right + 10 + W > innerWidth ? r.left - W - 10 : r.right + 10, y = Math.min(Math.max(8, r.top + r.height / 2 - H / 2), innerHeight - H - 8);
      if (x < 8) { x = Math.min(Math.max(8, r.left), innerWidth - W - 8); y = r.bottom + 8 + H > innerHeight ? r.top - H - 8 : r.bottom + 8; }
      hov.style.left = x + 'px'; hov.style.top = y + 'px'; hov.classList.add('on');
      var k = pvKey(g);
      if (k in pvMem && !OFFLINE) pvShow(holder, pvMem[k]);
      else pvFetch(g).then(function (u) { if (hovFor === card) pvShow(holder, u); }, function () { holder.classList.add('none'); });
    }, 280);
  }

  function openStyles() {
    var old = ui.root.querySelector('.styles'); if (old) { old.remove(); return; }
    var box = el('div', { class: 'styles', 'data-cg': '1', onclick: function (e) { e.stopPropagation(); } });
    function place() {
      var r = ui.style.getBoundingClientRect(), w = Math.min(420, innerWidth - 24);
      box.style.top = (r.bottom + 8) + 'px';
      box.style.left = Math.max(12, Math.min(r.right - w, innerWidth - w - 12)) + 'px';
      var arrow = r.left + r.width / 2 - parseFloat(box.style.left);
      box.style.setProperty('--arrow', Math.max(18, Math.min(w - 18, arrow)) + 'px');
    }
    function closeIt() { box.remove(); document.removeEventListener('click', closeIt); removeEventListener('resize', place); document.removeEventListener('keydown', esc); }
    function esc(e) { if (e.key === 'Escape') closeIt(); }
    setTimeout(function () { document.addEventListener('click', closeIt); document.addEventListener('keydown', esc); }, 0);
    addEventListener('resize', place);
    box.appendChild(el('div', { class: 'sth' }, [el('b', { text: '🎨 Style' }), el('button', { class: 'x', text: '✕', onclick: closeIt })]));
    box.appendChild(themeGrid());
    var ck = el('input', { type: 'checkbox' }); ck.checked = state.pics;
    ck.onchange = function () { setPics(ck.checked); };
    box.appendChild(el('label', { class: 'stck' }, [ck, ' Show cover pictures in Favourites and My games']));
    box.appendChild(el('div', { class: 'stck', style: 'margin-top:4px;font-size:12px', text: 'Tip: hover over any game to preview its cover. More options in ⚙ Settings.' }));
    ui.root.appendChild(box);
    place();
  }
  function setPics(on) { state.pics = on; try { localStorage.setItem('cg_pics', on ? '1' : '0'); } catch (e) { } cachePut('pics', on ? 'on' : 'off'); render(); }
  function themeGrid() {
    var grid = el('div', { class: 'stg' });
    Object.keys(THEMES).forEach(function (k) {
      var t = THEMES[k];
      grid.appendChild(el('button', { class: 'sw' + (state.theme === k ? ' on' : ''), title: t.name, onclick: function () {
        applyTheme(k); try { localStorage.setItem('cg_theme', k); } catch (e) { } cachePut('theme', k);
        grid.querySelectorAll('.sw').forEach(function (b) { b.classList.remove('on'); }); this.classList.add('on');
      } }, [
        el('span', { class: 'swp', style: 'background:' + t.bg + ';border-color:' + t.bd }, [
          el('i', { style: 'background:linear-gradient(90deg,' + t.h1 + ',' + t.h2 + ')' }),
          el('em', { style: 'background:' + t.s1 + ';border-color:' + t.bd }), el('em', { style: 'background:' + t.s1 + ';border-color:' + t.bd }),
          el('u', { style: 'background:' + t.ac })]),
        el('span', { class: 'swn', text: t.name })]));
    });
    return grid;
  }
  // ⚙ Settings: everything you can change, in one place
  function openSettings() {
    var old = ui.root.querySelector('.settings'); if (old) { old.remove(); return; }
    var box = el('div', { class: 'qpanel styles settings', 'data-cg': '1', onclick: function (e) { e.stopPropagation(); } });
    function close() { box.remove(); document.removeEventListener('keydown', esc); }
    function esc(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', esc);
    function ls(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
    function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
    function check(text, on, fn) { var c = el('input', { type: 'checkbox' }); c.checked = on; c.onchange = function () { fn(c.checked); }; return el('label', { class: 'stck' }, [c, ' ' + text]); }
    function section(t, kids) { return el('div', { class: 'setsec' }, [el('div', { class: 'seth', text: t })].concat(kids)); }
    box.appendChild(el('div', { class: 'sth' }, [el('b', { text: '⚙ Settings' }), el('button', { class: 'x', text: '✕', onclick: close })]));
    // look
    box.appendChild(section('🎨 Style', [themeGrid(), check('Show cover pictures in Favourites and My games', state.pics, setPics)]));
    // printing defaults
    var paper = el('select', { class: 'setsel' });
    [['a4', 'A4'], ['letter', 'US Letter']].forEach(function (x) { paper.appendChild(el('option', { value: x[0], text: x[1] })); });
    paper.value = ls('cg_paper', /^en-(US|CA)/.test(navigator.language || '') ? 'letter' : 'a4');
    paper.onchange = function () { lsSet('cg_paper', paper.value); };
    box.appendChild(section('🖨 Printing', [
      el('label', { class: 'stck' }, ['Paper size ', paper]),
      check('Corner cut marks on PDFs', ls('cg_marks', '1') !== '0', function (v) { lsSet('cg_marks', v ? '1' : '0'); }),
      check('3 mm bleed on PDFs (extra picture past the cut marks)', ls('cg_bleed', 'false') === 'true', function (v) { lsSet('cg_bleed', v ? 'true' : 'false'); }),
      el('button', { class: 'ghost setbtn', text: 'Reset printer size corrections', title: 'Forget the size fixes saved from the alignment test', onclick: function () {
        try { Object.keys(localStorage).forEach(function (k) { if (/^cg_(pdfcal|cal|nudge)_/.test(k)) localStorage.removeItem(k); }); } catch (e) { }
        toast('Printer size corrections reset');
      } })
    ]));
    // updates
    var upd = el('span', { class: 'muted', style: 'font-size:12px' });
    box.appendChild(section('⬆ Updates', [
      check('Tell me when a new version is out', ls('cg_noupd', '0') !== '1', function (v) { lsSet('cg_noupd', v ? '0' : '1'); }),
      el('div', { class: 'setrow' }, [el('button', { class: 'ghost setbtn', text: 'Check now', onclick: function () { upd.textContent = 'Checking…'; checkUpdate(true).then(function (r) { upd.textContent = r; }); } }), upd])
    ]));
    // my games
    box.appendChild(section('📚 My games', [el('div', { class: 'setrow' }, [
      el('button', { class: 'ghost setbtn', text: '⬇ Back up', onclick: function () { exportCol(); } }),
      el('button', { class: 'ghost setbtn', text: '⬆ Restore', onclick: function () { importCol(); } })])]));
    // about
    box.appendChild(section('ℹ About', [
      el('p', { class: 'setabout', text: 'Cover Grabber v' + APP_VERSION + '  ·  Made in the UK 🇬🇧' }),
      el('p', { class: 'muted', style: 'font-size:12px;margin:0', text: 'An unofficial fan tool. All covers come from The Cover Project; please support them.' }),
      el('div', { class: 'setrow' }, [
        el('button', { class: 'ghost setbtn', text: '⌨ Shortcuts', onclick: function () { close(); showShortcuts(); } }),
        el('button', { class: 'ghost setbtn', text: 'What\'s new', onclick: function () { openExternal('https://github.com/theoddmanghh/cover-grabber/blob/main/CHANGELOG.md'); } }),
        el('button', { class: 'ghost setbtn', text: 'Known issues', onclick: function () { openExternal('https://github.com/theoddmanghh/cover-grabber/blob/main/KNOWN-ISSUES.md'); } }),
        el('button', { class: 'ghost setbtn', text: '❤ Support The Cover Project', onclick: function () { openExternal(SUPPORT); } })])
    ]));
    ui.root.appendChild(box);
  }
  function renderRecent() {
    ui.recent.innerHTML = '';
    var show = !state.query && state.recent.length && state.platform !== 'fav' && state.platform !== 'col' && (OFFLINE || !state.onlyOffline);
    ui.recent.classList.toggle('hidden', !show);
    if (!show) return;
    ui.recent.appendChild(el('span', { class: 'rl', text: '🕘 Recently viewed' }));
    state.recent.forEach(function (g) {
      var p = platOf(g.p) || { color: '#888', label: g.p };
      ui.recent.appendChild(el('button', { class: 'rc', title: g.t + ' (' + p.label + ')', onclick: function () { openGame(g); } },
        [el('i', { style: 'background:' + p.color }), g.t]));
    });
    ui.recent.appendChild(el('button', { class: 'rc clr', text: 'Clear', onclick: function () { state.recent = []; cachePut('recent', []); renderRecent(); } }));
  }
  // ← / → in a game's window jumps to the previous / next game in the list
  var curGame = null;
  function stepGame(d) {
    if (!curGame) return;
    var l = currentList(), i = l.findIndex(function (x) { return x.id === curGame.id && x.p === curGame.p; });
    if (i < 0 || !l.length) return;
    openGame(l[(i + d + l.length) % l.length]);
  }
  function lightbox(src, fullP) {
    var im = el('img', { src: src, alt: '' });
    var lb = el('div', { class: 'lightbox', 'data-cg': '1', title: 'Click to close', onclick: function () { lb.remove(); } }, [im, el('div', { class: 'lbhint', text: fullP ? 'Loading full size…' : '' })]);
    ui.root.appendChild(lb);
    if (fullP) fullP.then(function (u) { if (u) im.src = u; lb.querySelector('.lbhint').textContent = 'Full size · click or Esc to close'; },
      function () { lb.querySelector('.lbhint').textContent = 'Click or Esc to close'; });
  }
  async function copyImage(blob) {
    if (!navigator.clipboard || !window.ClipboardItem) throw new Error('copying pictures is not supported here');
    var bmp = await createImageBitmap(blob);
    var c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0);
    var png = await new Promise(function (r) { c.toBlob(r, 'image/png'); });
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
  }
  function offlineImg(file, alt) {
    var im = el('img', { alt: alt || '', class: 'loading' });
    if (native('cgOfflineRead')) window.cgOfflineRead(file).then(function (b64) { im.src = 'data:image/jpeg;base64,' + b64; im.classList.remove('loading'); }).catch(function () {});
    return im;
  }

  // Start loading a game's page + preview as soon as the mouse hovers it, so the click feels instant.
  var hoverTimer;
  function prefetchGame(g) {
    if (OFFLINE) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(function () {
      getMainCovers(g.id).then(function (m) { m.covers.slice(0, 2).forEach(function (c) { if (c.img) thumbSrc(c.img); }); }).catch(function () {});
    }, 120);
  }

  /* ---------- game panel ---------- */
  function closePanel() { ui.panel.classList.add('hidden'); ui.panel.innerHTML = ''; curGame = null; }

  async function openGame(g) {
    if (g.hb) return hbOpen(g);
    curGame = g; addRecent(g);
    ui.panel.classList.remove('hidden');
    ui.panel.innerHTML = '';
    var box = el('div', { class: 'box' });
    var body = el('div', { class: 'covers' }, [el('p', { class: 'muted', text: 'Loading covers…' })]);
    var foot = el('div', { class: 'boxfoot' });
    var tabs = el('div', { class: 'gtabs' }), aboutPane = el('div', { class: 'gpane hidden' }), aboutBuilt = false;
    var tCovers = el('button', { class: 'on', text: 'Covers' }), tAbout = el('button', { text: 'About' }), tNotes = el('button', { text: 'Notes' }), tValue = el('button', { text: '💷 Value' });
    var valuePane = valueBox(g);
    if ((colGet(g) || {}).note) tNotes.classList.add('dot');
    var notes = notesPane(g, tNotes);
    function showTab(b) {
      [tCovers, tAbout, tNotes, tValue].forEach(function (x) { x.classList.toggle('on', x === b); });
      body.classList.toggle('hidden', b !== tCovers); aboutPane.classList.toggle('hidden', b !== tAbout); notes.classList.toggle('hidden', b !== tNotes); valuePane.classList.toggle('hidden', b !== tValue);
      if (b === tAbout && !aboutBuilt) { aboutBuilt = true; aboutPane.appendChild(gameInfo(g)); }
      if (b === tNotes) notes.querySelector('textarea').focus();
    }
    [tCovers, tAbout, tNotes, tValue].forEach(function (b) { b.onclick = function () { showTab(b); }; });
    tabs.append(tCovers);
    if (!OFFLINE) tabs.append(tAbout);
    tabs.append(tNotes);
    if (!OFFLINE) tabs.append(tValue);
    box.append(
      el('div', { class: 'boxhead' }, [
        el('div', {}, [el('div', { class: 'gt', text: g.t }), el('div', { class: 'muted', text: label(g.p) + (OFFLINE ? ' · offline copy (compressed)' : '') })]),
        el('div', { class: 'hbtns' }, [
          el('button', { class: 'x nav', title: 'Previous game (←)', text: '‹', onclick: function () { stepGame(-1); } }),
          el('button', { class: 'x nav', title: 'Next game (→)', text: '›', onclick: function () { stepGame(1); } }),
          myGamesPill(g),
          el('button', { class: 'x star' + (isFav(g) ? ' on' : ''), title: 'Favourite', text: isFav(g) ? '⭐' : '☆', onclick: function (e) {
            var on = toggleFav(g), b = e.currentTarget; b.textContent = on ? '⭐' : '☆'; b.classList.toggle('on', on); updateNavCounts(); render();
          } }),
          el('button', { class: 'x', title: 'Close (Esc)', text: '✕', onclick: closePanel })
        ])
      ]), tabs, body, aboutPane, notes, valuePane, foot);
    ui.panel.appendChild(box);
    ui.panel.onclick = function (e) { if (e.target === ui.panel) closePanel(); };

    if (OFFLINE) {
      var off = offlineGame(g);
      body.innerHTML = '';
      if (!off || !off.covers.length) {
        body.appendChild(el('p', { class: 'muted', text: 'This one wasn\'t saved for offline. Go online to download it.' }));
        return;
      }
      var wrapO = el('div', { class: 'cwrap' });
      off.covers.forEach(function (c, i) {
        var isPdf = /\.pdf$/i.test(c.file);
        wrapO.appendChild(el('div', { class: 'cover' }, [
          isPdf ? el('div', { class: 'noimg', text: 'PDF cover' }) : offlineImg(c.file, g.t),
          el('div', { class: 'clabel', text: c.label || ('Cover ' + (i + 1)) }),
          isPdf ? null : el('button', { class: 'ghost', text: '✂ Cut logos / use in cover maker', onclick: async function () {
            try { var b64 = await window.cgOfflineRead(c.file); closePanel(); window.__cgDesigner.cutFrom('data:image/jpeg;base64,' + b64, g.t); }
            catch (e) { toast('Could not open: ' + e); }
          } }),
          isPdf ? null : el('button', { class: 'big alt', text: '🖨 Print', onclick: async function () {
            try { var b64 = await window.cgOfflineRead(c.file); window.__cgPrint.dialog('data:image/jpeg;base64,' + b64, { caseKey: window.__cgPrint.caseFor(g.p), title: g.t, onPrinted: function () { markPrinted(g); } }); }
            catch (e) { toast('Could not print: ' + e); }
          } }),
          el('button', { class: 'big', text: '⬇ Save to my PC', onclick: async function () {
            try {
              var p = await window.cgOfflineExport(c.file, label(g.p), safeName(g.t) + (off.covers.length > 1 ? ' (' + (i + 1) + ')' : ''));
              toast('Saved ✔  ' + p, p);
            } catch (e) { toast('Could not save: ' + e); }
          } })
        ]));
      });
      body.appendChild(wrapO);
      return;
    }

    foot.append(
      el('button', { class: 'big', text: '🎨 Use this game in the cover maker', onclick: function () { closePanel(); window.__cgDesigner.openWithGame(g); } }),
      g.pdc ? el('button', { class: 'ghost', text: 'Full covers from PlayStation DataCenter ↗', onclick: function () { openExternal(PDC_SITE + 'games2/' + g.pdc[0].serial + '.html'); } }) :
      g.lr ? el('button', { class: 'ghost', text: 'Box art from libretro thumbnails ↗', onclick: function () { openExternal('https://github.com/libretro-thumbnails/' + LR[g.p]); } })
        : el('button', { class: 'ghost', text: 'View on The Cover Project', onclick: function () { openExternal(SITE + '/view.php?game_id=' + g.id); } }));

    try {
      var pc = g.pdc ? await pdcCovers(g) : [];
      var main = (g.pdc || g.lr) ? { covers: g.pdc ? pc : lrCovers(g), alt: [] } : await getMainCovers(g.id);
      var covers = main.covers.slice();
      var useLb = !!LB_PLAT[g.p] && (g.pdc ? !pc.length : !!g.lr);
      body.innerHTML = '';
      if (!covers.length && !main.alt.length && !useLb) {
        body.appendChild(el('p', { class: 'muted', text: 'No downloadable cover found on this page. Try "View on The Cover Project".' }));
        return;
      }
      var actions = el('div', { class: 'actions' });
      var allBtn = el('button', { class: 'big', text: 'Download all', onclick: async function () {
        allBtn.disabled = true;
        for (var i = 0; i < covers.length; i++) { allBtn.textContent = 'Downloading ' + (i + 1) + ' / ' + covers.length + '…'; await download(covers[i], g, i, covers.length); }
        allBtn.disabled = false; allBtn.textContent = '✓ Downloaded all ' + covers.length;
      } });
      actions.appendChild(allBtn);
      var offBtn = el('button', { class: 'ghost', text: offlineGame(g) ? '✓ Saved for offline' : '📦 Save for offline', onclick: async function () {
        offBtn.disabled = true; offBtn.textContent = 'Saving…';
        var ok = 0;
        for (var i = 0; i < covers.length; i++) { if (await saveOffline(covers[i], g, i)) ok++; }
        offBtn.textContent = ok ? '✓ Saved for offline' : 'Could not save';
        offBtn.disabled = false; render();
      } });
      if (!g.lr && !g.pdc) actions.appendChild(offBtn);
      body.appendChild(actions);
      var wrap = el('div', { class: 'cwrap' });
      body.appendChild(wrap);
      function card(c, i) {
        wrap.appendChild(el('div', { class: 'cover' }, [
          c.img ? (function () {
            var im = thumbImg(c.img, g.t); im.classList.add('zoom'); im.title = 'Click to see it big';
            if (c.pdc) im.addEventListener('load', function () {
              var full = im.naturalWidth > im.naturalHeight * 1.2; // a whole wrap is wider than tall
              if (!full) { var ce = im.closest('.cover'); if (ce) ce.remove(); var i3 = covers.indexOf(c); if (i3 >= 0) covers.splice(i3, 1); allBtn.textContent = 'Download all ' + covers.length; return; }
              c.lr = !full; // front-only scans get the spine and back built when printing
              var lab = im.closest('.cover') && im.closest('.cover').querySelector('.clabel');
              if (lab) lab.textContent = c.label + (full ? ' · Full cover' : ' · Front only (full cover built on print)');
            });
            if (c.hideIfMissing) im.addEventListener('error', function () {
              var cardEl = im.closest('.cover'); if (cardEl) cardEl.remove();
              var i2 = covers.indexOf(c); if (i2 >= 0) covers.splice(i2, 1);
              allBtn.textContent = 'Download all ' + covers.length;
            });
            im.onclick = function () { lightbox(im.src, fetchCoverObj(c).then(function (f) { return f.ext === 'pdf' ? null : URL.createObjectURL(f.blob); })); };
            return im;
          })() : el('div', { class: 'noimg', text: 'Preview unavailable' }),
          el('div', { class: 'clabel', text: c.label || ('Cover ' + (i + 1)) }),
          el('button', { class: 'ghost', text: '📋 Copy picture', onclick: async function (e) {
            var b = e.currentTarget; b.textContent = 'Copying…';
            try { var f = await fetchCoverObj(c); if (f.ext === 'pdf') throw new Error('this cover is a PDF'); await copyImage(f.blob); toast('Copied ✔ paste it anywhere'); }
            catch (err) { toast('Could not copy: ' + err.message); }
            b.textContent = '📋 Copy picture';
          } }),
          (c.lr || c.lb) ? el('button', { class: 'ghost', text: '🎨 Edit full cover', onclick: async function (e) {
            var b = e.currentTarget; b.textContent = 'Building…';
            try {
              var w = c.lb ? await lbWrap(c, g) : await builtWrap(c, g, (await fetchCoverObj(c)).blob);
              closePanel(); window.__cgDesigner.openWrap(w, g.p, g.t);
            } catch (err) { b.textContent = '🎨 Edit full cover'; toast('Could not open: ' + err.message); }
          } }) : null,
          el('button', { class: 'ghost', text: '✂ Cut logos / use in cover maker', onclick: async function (e) {
            var b = e.currentTarget; b.textContent = 'Opening…';
            try {
              var f = await fetchCoverObj(c);
              if (f.ext === 'pdf') throw new Error('this cover is a PDF');
              closePanel(); window.__cgDesigner.cutFrom(URL.createObjectURL(f.blob), g.t);
            } catch (err) { b.textContent = '✂ Cut logos / use in cover maker'; toast('Could not open: ' + err.message); }
          } }),
          el('div', { class: 'cbtns' }, [
            el('button', { class: 'big', text: '⬇ Download', onclick: function () { download(c, g, i, covers.length); } }),
            el('button', { class: 'big alt', text: '🖨 Print', onclick: async function (e) {
              var b = e.currentTarget; b.disabled = true; b.textContent = 'Getting it…';
              try {
                if (!window.__cgPrint) throw new Error('printing is not available here');
                var f = c.lb ? { blob: null, ext: 'jpg' } : await fetchCoverObj(c);
                if (f.ext === 'pdf') throw new Error('this cover is a PDF - download it and print the PDF at 100%');
                var src = f.blob ? URL.createObjectURL(f.blob) : null;
                if (c.lb) { b.textContent = 'Building full cover…'; src = await lbWrap(c, g); }
                else if (c.lr) { b.textContent = 'Building full cover…'; src = await builtWrap(c, g, f.blob); }
                window.__cgPrint.dialog(src, { caseKey: window.__cgPrint.caseFor(g.p), title: g.t, onPrinted: function () { markPrinted(g); } });
              } catch (err) { toast('Could not print: ' + err.message); }
              b.disabled = false; b.textContent = '🖨 Print';
            } }),
            el('button', { class: 'big alt sq', title: 'Add to the print sheet (print several covers together)', text: '＋', onclick: function () { queueAdd(g, c, i); } })
          ])
        ]));
      }
      covers.forEach(card);
      allBtn.textContent = 'Download all ' + covers.length;
      if (useLb) {
        var lbMsg = el('p', { class: 'muted', text: 'Looking for full printable covers (LaunchBox Games Database)…' });
        body.insertBefore(lbMsg, wrap);
        lbFind(g).then(function (hit) {
          var full = lbCovers(hit);
          full = full.filter(function (c) { return !c.lr && !/made by app/.test(c.label); });
          if (!full.length) { lbMsg.textContent = covers.length ? 'No full scans found for this game, so Print builds the spine and back from the front art.' : 'No full cover found for this game.'; return; }
          lbMsg.remove();
          var first = wrap.firstChild;
          full.forEach(function (c) { covers.push(c); card(c, covers.length - 1); wrap.insertBefore(wrap.lastChild, first); });
          allBtn.textContent = 'Download all ' + covers.length;
        });
      }
      if (main.alt.length) {
        var more = el('p', { class: 'muted', text: 'Loading other covers…' });
        body.appendChild(more);
        getCovers(g.id).then(function (all) {
          more.remove();
          all.forEach(function (c) { if (!covers.some(function (x) { return x.url === c.url; })) { covers.push(c); card(c, covers.length - 1); } });
          allBtn.textContent = 'Download all ' + covers.length;
        }, function () { more.textContent = 'Could not load the other covers.'; });
      }
    } catch (e) {
      body.innerHTML = '';
      if (e.verify) { body.appendChild(el('button', { class: 'big', text: 'Do the site check', onclick: function () { location.href = '/?cgverify=' + Date.now(); } })); return; }
      body.appendChild(el('p', { class: 'muted', text: 'Could not load covers: ' + e.message }));
    }
  }

  // Pull "Format / Region / Case Type" out of The Cover Project's cover details text.
  function detailsLabel(text) {
    text = clean(text);
    var f = /Format:\s*([A-Z][A-Z\-]*)/.exec(text), r = /Region:\s*(.+?)(?=\s*(Case Type:|This cover|Download|$))/.exec(text),
        c = /Case Type:\s*(.+?)(?=\s*(This cover|Download|Recent|$))/.exec(text), d = /Description:\s*(.+?)(?=\s*Format:)/.exec(text);
    var parts = [];
    if (d && d[1].length < 40) parts.push(d[1]);
    if (f) parts.push(f[1]);
    if (r && r[1].length < 40) parts.push(r[1]);
    if (c && c[1].length < 40) parts.push(c[1]);
    return parts.join(' · ');
  }
  function fileFromHref(href) { var m = /[?&]file=([^&#]+)/.exec(href || ''); return m ? decodeURIComponent(m[1]) : null; }

  function parseCovers(doc, base) {
    var res = [];
    var pageLabel = detailsLabel(doc.body ? doc.body.textContent : '');
    var links = doc.querySelectorAll('a[href*="download_cover"]');
    links.forEach(function (a) {
      var href = a.getAttribute('href');
      var url = abs(href, base);
      if (!url || res.some(function (r) { return r.url === url; })) return;
      var img = null, labelText = '';
      var node = a;
      for (var i = 0; i < 6 && node && node.parentElement; i++) {
        node = node.parentElement;
        if (node.querySelectorAll('a[href*="download_cover"]').length > 1) break;
        if (!img) {
          var bestIm = null, bestScore = -1;
          node.querySelectorAll('img').forEach(function (im) {
            var s = im.getAttribute('src') || '';
            if (/logo|banner|flag|icon|spacer|avatar|rating/i.test(s)) return;
            var score = (/images\/covers\//i.test(s) ? 1e7 : 0) + (+im.getAttribute('width') || 100) * (+im.getAttribute('height') || 100);
            if (score > bestScore) { bestScore = score; bestIm = s; }
          });
          if (bestIm) img = abs(bestIm, base);
        }
        if (!labelText) labelText = detailsLabel(node.textContent || '');
      }
      var file = fileFromHref(href);
      if (!img && file) img = abs('/images/covers/' + file.replace(/\.[a-z0-9]+$/i, '') + '_thumb.jpg', base);
      // the full picture usually sits right next to its _thumb in the image folder (fast, cached)
      var direct = file ? abs('/images/covers/' + file, base) : (img && /_thumb\.(jpe?g|png)/i.test(img) ? img.replace(/_thumb(\.[a-z]+)/i, '$1') : null);
      res.push({ url: url, img: img, direct: direct, label: labelText || (links.length === 1 ? pageLabel : '') });
    });
    if (res.length === 1 && !res[0].img) {
      var big = findIn(doc.querySelectorAll('img'), function (im) {
        var s = im.getAttribute('src') || ''; return /images\/covers\/|cover|thumb/i.test(s) && !/logo|banner/i.test(s);
      });
      if (big) res[0].img = abs(big.getAttribute('src'), base);
    }
    return res;
  }

  var coversCache = {}, mainCache = {};
  async function getMainCovers(gameId) {
    if (mainCache[gameId]) return mainCache[gameId];
    var r = await getDoc('/view.php?game_id=' + gameId);
    var pc = parseCovers(r.doc, r.url);
    dlog('COVERS on game page', gameId, pc.map(function (c) { return { url: c.url, img: c.img, direct: c.direct, label: c.label }; }));
    var links = Array.prototype.slice.call(r.doc.querySelectorAll('a[href]')).map(function (x) { return x.getAttribute('href'); }).filter(function (h) { return /cover|download|\.jpe?g|\.png|\.pdf/i.test(h); }).slice(0, 40);
    var imgs = Array.prototype.slice.call(r.doc.querySelectorAll('img[src]')).map(function (x) { return x.getAttribute('src'); }).slice(0, 30);
    dlog('links:', links); dlog('imgs:', imgs);
    var dl = findIn(r.doc.querySelectorAll('div,td,table,section'), function (n) { return /Case Type/.test(n.textContent || '') && n.querySelectorAll('a').length < 15; });
    if (dl) dlog('DETAILS HTML:', dl.outerHTML.slice(0, 3000));
    var alt = {};
    r.doc.querySelectorAll('a[href*="cover_id="]').forEach(function (a) {
      var h = a.getAttribute('href');
      if (/download_cover/.test(h)) return;
      var u = abs(h, r.url); if (u) alt[u] = 1;
    });
    return (mainCache[gameId] = { covers: parseCovers(r.doc, r.url), alt: Object.keys(alt).slice(0, 12) });
  }
  async function getCovers(gameId) {
    if (coversCache[gameId]) return coversCache[gameId];
    var m = await getMainCovers(gameId);
    var covers = m.covers.slice();
    // fetch the other regions' pages all at once instead of one by one
    var more = await Promise.all(m.alt.map(function (u) {
      return getDoc(u).then(function (r2) { return parseCovers(r2.doc, r2.url); }, function (e) { if (e.verify) throw e; return []; });
    }));
    more.forEach(function (list) { list.forEach(function (c) { if (!covers.some(function (x) { return x.url === c.url; })) covers.push(c); }); });
    return (coversCache[gameId] = covers);
  }

  /* ---------- download + offline copies ---------- */
  function safeName(s) { return clean(s).replace(/[<>:"\/\\|?*\u0000-\u001f]/g, '').replace(/\.+$/, '').slice(0, 120) || 'cover'; }

  function blobToB64(blob) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(String(fr.result).split(',')[1]); };
      fr.onerror = rej; fr.readAsDataURL(blob);
    });
  }
  async function saveBlobNative(folder, name, blob) {
    if (!native('cgSave')) throw new Error('no native save');
    return window.cgSave(folder, name, await blobToB64(blob));
  }

  function extOf(ct, name) {
    var m = name && /\.(jpe?g|png|gif|webp|pdf)(\?|$)/i.exec(name);
    if (m) return m[1].toLowerCase().replace('jpeg', 'jpg');
    ct = (ct || '').toLowerCase();
    return /png/.test(ct) ? 'png' : /pdf/.test(ct) ? 'pdf' : /gif/.test(ct) ? 'gif' : /webp/.test(ct) ? 'webp' : 'jpg';
  }
  function b64ToBlob(b64, type) {
    var bin = atob(b64), n = bin.length, u = new Uint8Array(n);
    for (var i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type: type || 'application/octet-stream' });
  }
  function crossSite(u) {
    try {
      var h = new URL(u, location.href).host;
      if (h === location.host) return false;
      // hosts the platform already lets the page read directly (Android adds the permission itself)
      return !(window.__CG_DIRECT_HOSTS || []).some(function (d) { return h === d || h.slice(-d.length - 1) === '.' + d; });
    } catch (e) { return false; }
  }
  async function viaNative(url) {
    if (!native('cgHttpGet')) throw new Error('blocked');
    var r;
    try { r = await window.cgHttpGet(url); } catch (e) { dlog('NATIVE FAIL', url, String(e)); throw e; }
    dlog('NATIVE OK', url, r.type);
    return { blob: b64ToBlob(r.b64, r.type), ext: extOf(r.type, r.final) };
  }
  // Find the real file on an in-between "your download" page.
  function fileLinkIn(doc, base) {
    var meta = doc.querySelector('meta[http-equiv="refresh" i]');
    if (meta) { var m = /url=(.+)$/i.exec(meta.getAttribute('content') || ''); if (m) return abs(m[1].replace(/['"]/g, ''), base); }
    var a = findIn(doc.querySelectorAll('a[href]'), function (x) { return /\.(jpe?g|png|pdf|gif|webp)(\?|$)/i.test(x.getAttribute('href')); });
    if (a) return abs(a.getAttribute('href'), base);
    var imgs = filterIn(doc.querySelectorAll('img[src]'), function (x) { return !/logo|banner|icon|spacer|avatar/i.test(x.getAttribute('src')); });
    if (imgs.length) return abs(imgs[0].getAttribute('src'), base);
    return null;
  }
  async function fetchCoverObj(cover) {
    dlog('GET COVER', cover);
    if (cover.direct && crossSite(cover.direct)) { try { return await viaNative(cover.direct); } catch (e) {} }
    if (cover.direct && !crossSite(cover.direct)) {
      try {
        var r = await tfetch(cover.direct, 25000);
        var ct = (r.headers.get('content-type') || '').toLowerCase();
        if (r.ok && /image|pdf|octet/.test(ct)) return { blob: await r.blob(), ext: extOf(ct, cover.direct) };
      } catch (e) {}
    }
    return fetchCover(cover.url);
  }
  async function fetchCover(url, depth) {
    if (crossSite(url)) return viaNative(url);
    var r;
    try { r = await tfetch(url, 60000); }
    catch (e) { dlog('FETCH FAIL', url, String(e)); return viaNative(url); } // cross-site redirect blocked → download it natively
    dlog('FETCH', url, '->', r.status, r.url, r.headers.get('content-type'));
    if (!r.ok) { try { var bt = await r.clone().text(); dlog('BODY', bt.slice(0, 1500).replace(/\s+/g, ' ')); } catch (e) {} }
    if (!r.ok) { if (r.status === 403 || r.status === 404) return viaNative(url); throw new Error('HTTP ' + r.status); }
    var ct = (r.headers.get('content-type') || '').toLowerCase();
    if (ct.indexOf('text/html') >= 0) {
      var doc = new DOMParser().parseFromString(await r.text(), 'text/html');
      if (/just a moment|attention required/i.test(doc.title || '')) { var ve = new Error('verify'); ve.verify = true; throw ve; }
      var next = !depth && fileLinkIn(doc, r.url || url);
      if (next) return fetchCover(next, 1);
      throw new Error('the site sent a page instead of the cover');
    }
    var cd = r.headers.get('content-disposition') || '';
    var m = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd);
    return { blob: await r.blob(), ext: extOf(ct, m ? decodeURIComponent(m[1]) : r.url) };
  }

  // Squeeze an image under ~0.9 MB as a JPEG (keeps it printable-ish, saves tons of space)
  async function compress(blob) {
    if (blob.size <= OFFLINE_MAX_BYTES && /jpe?g/.test(blob.type)) return { blob: blob, ext: 'jpg' };
    var bmp = await createImageBitmap(blob);
    var scale = Math.min(1, 2400 / Math.max(bmp.width, bmp.height)), out = null, q = 0.82;
    for (var tries = 0; tries < 3; tries++) {
      var c = document.createElement('canvas');
      c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
      var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(bmp, 0, 0, c.width, c.height);
      out = await new Promise(function (res) { c.toBlob(res, 'image/jpeg', q); });
      if (out && out.size <= OFFLINE_MAX_BYTES) break;
      scale *= Math.sqrt(OFFLINE_MAX_BYTES / out.size) * 0.92; q = 0.78;
    }
    if (bmp.close) bmp.close();
    return { blob: out, ext: 'jpg' };
  }

  // Do heavy work only when the app is idle, one job at a time.
  var idleQueue = [], idleBusy = false;
  function whenIdle(job) {
    idleQueue.push(job);
    if (idleBusy) return;
    idleBusy = true;
    (function next() {
      var j = idleQueue.shift();
      if (!j) { idleBusy = false; return; }
      (window.requestIdleCallback || setTimeout)(function () { Promise.resolve().then(j).catch(function () {}).then(next); });
    })();
  }

  async function storeOffline(file, cover, g, i) {
    if (!native('cgOfflineStore')) return false;
    var small;
    if (file.ext === 'pdf') { if (file.blob.size > 1.5 * 1024 * 1024) return false; small = file; }
    else small = await compress(file.blob);
    await window.cgOfflineStore(label(g.p), g.id, g.t, cover.label || ('Cover ' + (i + 1)), String(i), small.ext, await blobToB64(small.blob));
    return true;
  }

  async function saveOffline(cover, g, i) {
    try { var f = await fetchCoverObj(cover); var ok = await storeOffline(f, cover, g, i); await refreshOfflineIdx(); return ok; }
    catch (e) { return false; }
  }

  async function download(cover, g, i, total) {
    var base = safeName(g.t) + (total > 1 ? ' (' + (i + 1) + ')' : '');
    try {
      if (!native('cgSave')) throw new Error('no native save');
      toast('Downloading ' + g.t + '…');
      var f = await fetchCoverObj(cover);
      var saved = await window.cgSave(label(g.p), base + '.' + f.ext, await blobToB64(f.blob));
      toast('Saved ✔  ' + saved, saved);
      whenIdle(function () { return storeOffline(f, cover, g, i).then(refreshOfflineIdx).then(render); });
    } catch (err) {
      var a = document.createElement('a');
      a.href = cover.url; a.download = base; a.rel = 'noopener'; a.setAttribute('data-cg', '1');
      document.body.appendChild(a); a.click(); a.remove();
      toast('Downloading with the browser (check your Downloads folder)');
    }
  }

  async function bulkSave() {
    var list = currentList().filter(function (g) { return !offlineGame(g); }).slice(0, 40);
    ui.bulk.disabled = true;
    var n = 0;
    for (var g of list) {
      ui.bulk.textContent = 'Saving ' + (++n) + ' / ' + list.length + '…';
      try {
        var covers = await getCovers(g.id);
        for (var i = 0; i < covers.length; i++) await saveOffline(covers[i], g, i);
      } catch (e) { if (e.verify) { needVerify(); break; } }
      await new Promise(function (r) { setTimeout(r, 1200); }); // go easy on their server
    }
    ui.bulk.disabled = false;
    await refreshOfflineIdx(); render();
    toast('Saved ' + n + ' games for offline');
  }

  // "New version available": compares this app's version with the newest GitHub release (checked at most once a day).
  function verParts(v) {
    var p = String(v || '').replace(/^v/i, '').split('.').map(function (n) { return parseInt(n, 10); });
    if (p.length < 2 || p.some(isNaN)) return null;
    if (p[0] === 8 && ((p[1] === 0 && p[2] === 1) || (p[1] === 1 && p[2] === 0))) p = [1, 8, 1]; // the 1.8.1 release was tagged 8.0.1 / 8.1.0 by mistake
    if (p[0] > 3) return null; // ignore odd tags
    while (p.length < 3) p.push(0);
    return p;
  }
  function verNewer(a, b) { // is a newer than b?
    var x = verParts(a), y = verParts(b); if (!x || !y) return false;
    for (var i = 0; i < 3; i++) { if (x[i] !== y[i]) return x[i] > y[i]; }
    return false;
  }
  // how this copy of the app updates: swap itself in place (Windows / Linux app), the new APK (Android), or the release page
  function updateHow(rel) {
    var A = rel.assets || {}, ua = navigator.userAgent || '';
    if (native('cgSelfUpdate') && /Windows/.test(ua) && A['Cover-Grabber.exe']) return { self: true, url: A['Cover-Grabber.exe'], label: 'Update now' };
    if (native('cgSelfUpdate') && /Linux/.test(ua) && !/Android/.test(ua) && A['Cover-Grabber-Linux.tar.gz']) return { self: true, url: A['Cover-Grabber-Linux.tar.gz'], label: 'Update now' };
    if (/Android/.test(ua) && A['Cover-Grabber.apk']) return { self: false, url: A['Cover-Grabber.apk'], label: 'Update', after: 'Downloading the update: open it when it finishes and tap Update.' };
    return { self: false, url: rel.url, label: 'Download' };
  }
  async function checkUpdate(manual) {
    try {
      if (!manual && localStorage.getItem('cg_noupd') === '1') return '';
      var last = manual ? 0 : +localStorage.getItem('cg_updchk') || 0, skip = manual ? '' : localStorage.getItem('cg_updskip') || '';
      var rel = null;
      if (Date.now() - last < 864e5) { try { rel = JSON.parse(localStorage.getItem('cg_updrel') || 'null'); } catch (e) { } }
      if (!rel) {
        var list = await getJSON('https://api.github.com/repos/theoddmanghh/cover-grabber/releases?per_page=10', 15000);
        list = (list || []).filter(function (r) { return !r.draft && !r.prerelease && verParts(r.tag_name); });
        list.sort(function (p, q) { return verNewer(p.tag_name, q.tag_name) ? -1 : verNewer(q.tag_name, p.tag_name) ? 1 : 0; });
        rel = list[0] ? { tag: list[0].tag_name, url: list[0].html_url, assets: (list[0].assets || []).reduce(function (o, x) { o[x.name] = x.browser_download_url; return o; }, {}) } : null;
        localStorage.setItem('cg_updchk', String(Date.now())); localStorage.setItem('cg_updrel', JSON.stringify(rel));
      }
      if (!rel || !verNewer(rel.tag, APP_VERSION)) return 'You have the newest version (' + APP_VERSION + ').';
      if (skip === rel.tag || document.querySelector('.upd')) return 'Version ' + rel.tag + ' is out.';
      var v = verParts(rel.tag).join('.');
      var how = updateHow(rel), msg = el('span', { text: '⬆ Cover Grabber ' + v + ' is out (you have ' + APP_VERSION + ').' });
      var bar = el('div', { class: 'upd', 'data-cg': '1' }, [
        msg,
        el('button', { class: 'big', text: how.label, onclick: async function (e) {
          if (!how.self) { openExternal(how.url); if (how.after) msg.textContent = how.after; return; }
          var b = e.currentTarget; Array.prototype.forEach.call(bar.querySelectorAll('button'), function (x) { x.disabled = true; });
          b.textContent = 'Downloading…'; msg.textContent = '⬇ Downloading Cover Grabber ' + v + '…';
          try { await window.cgSelfUpdate(how.url); msg.textContent = '✅ Updated. Restarting Cover Grabber…'; b.textContent = 'Restarting…'; }
          catch (err) {
            msg.textContent = '⚠ Couldn\'t update in the app (' + (err && err.message || err) + '). You can download it instead.';
            b.textContent = 'Download'; b.disabled = false; how = { url: rel.url, self: false, label: 'Download' };
            Array.prototype.forEach.call(bar.querySelectorAll('button'), function (x) { x.disabled = false; });
          }
        } }),
        el('button', { class: 'ghost', text: 'Later', onclick: function () { bar.remove(); } }),
        el('button', { class: 'ghost', text: 'Skip this version', onclick: function () { localStorage.setItem('cg_updskip', rel.tag); bar.remove(); } })
      ]);
      document.body.appendChild(bar);
      return 'Version ' + v + ' is out.';
    } catch (e) { dlog('update check', String(e)); return 'Couldn\'t check right now (are you online?).'; }
  }
  function openExternal(u) {
    if (native('cgOpenURL')) window.cgOpenURL(u); else window.open(u, '_blank');
  }

  var imgCache = {};
  // Cover previews: memory → saved on disk → network (then saved for next time).
  var thumbMem = {};
  function thumbKey(u) { var h = 0; for (var i = 0; i < u.length; i++) h = (h * 31 + u.charCodeAt(i)) | 0; return 'thumb_' + (h >>> 0).toString(36); }
  function thumbSrc(u) {
    if (!u) return Promise.resolve(null);
    if (thumbMem[u]) return thumbMem[u];
    return (thumbMem[u] = (async function () {
      if (native('cgCacheGet')) { try { var v = await window.cgCacheGet(thumbKey(u)); if (v) return JSON.parse(v); } catch (e) {} }
      var b;
      if (crossSite(u)) b = (await viaNative(u)).blob;
      else { var r = await tfetch(u, 20000); if (!r.ok) throw new Error('HTTP ' + r.status); b = await r.blob(); }
      var data = await new Promise(function (res) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.readAsDataURL(b); });
      if (native('cgCachePut') && data.length < 600000) window.cgCachePut(thumbKey(u), JSON.stringify(data)).catch(function () {});
      return data;
    })().catch(function () { delete thumbMem[u]; return u; }));
  }
  window.__cgThumb = thumbSrc;
  function thumbImg(u, alt) {
    var im = el('img', { alt: alt || '', class: 'loading' });
    thumbSrc(u).then(function (src) { if (src) { im.src = src; im.onload = function () { im.classList.remove('loading'); }; } });
    return im;
  }
  async function selfTest(btn) {
    DIAG.length = 0;
    if (btn) { btn.disabled = true; btn.textContent = 'Testing…'; }
    dlog('self test', navigator.userAgent, location.href, 'offline=' + OFFLINE, 'catIds=' + JSON.stringify(state.catIds));
    try {
      var k = state.catIds.wii ? 'wii' : Object.keys(state.catIds)[0];
      await loadGames(k);
      var list = state.games[k] || [];
      dlog('list', k, 'games=' + list.length, list.slice(0, 2));
      for (var i = 0; i < Math.min(2, list.length); i++) {
        var g = list[Math.floor(Math.random() * Math.min(list.length, 200))];
        dlog('--- game', g);
        delete mainCache[g.id]; delete coversCache[g.id];
        var m = await getMainCovers(g.id);
        var all = m.covers.length ? m.covers : await getCovers(g.id);
        if (!all.length) { dlog('no covers found'); continue; }
        try { var f = await fetchCoverObj(all[0]); dlog('COVER OK', f.ext, f.blob.size, f.blob.type); }
        catch (e) { dlog('COVER FAILED', String(e && e.message || e)); }
        if (all[0].img) { try { var t = await thumbSrc(all[0].img); dlog('THUMB', t ? String(t).slice(0, 30) : 'none'); } catch (e) { dlog('THUMB FAILED', String(e)); } }
      }
      // Logo check: 3 real covers per console → save cover + cut strip + cut logo so they can be inspected
      var T = window.__cgDesigner && window.__cgDesigner._t;
      if (T && native('cgSave')) {
        var looks = T.LOOKS.filter(function (L) { return L.lib && L.layout !== 'none'; });
        for (var li = 0; li < looks.length; li++) {
          var L = looks[li];
          if (btn) btn.textContent = 'Checking ' + L.name + '…';
          await loadGames(L.lib).catch(function () {});
          var gl = state.games[L.lib] || [];
          for (var n = 0; n < 3 && gl.length; n++) {
            var gg = gl[Math.floor(Math.random() * gl.length)];
            try {
              var mm = await getMainCovers(gg.id);
              if (!mm.covers.length) { dlog('CHECK', L.key, gg.t, 'no covers'); continue; }
              var ff = await fetchCoverObj(mm.covers[0]);
              if (ff.ext === 'pdf') { dlog('CHECK', L.key, gg.t, 'pdf'); continue; }
              var im = await new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = rej; i.src = URL.createObjectURL(ff.blob); });
              dlog('ORIGINAL SIZE', L.key, im.naturalWidth + 'x' + im.naturalHeight, Math.round(ff.blob.size / 1024) + 'KB', mm.covers[0].direct || mm.covers[0].url);
              await window.cgSave('_check', L.key + '_' + n + '_cover.jpg', await blobToB64(ff.blob));
              var st = T.cropBanner(im, L.layout, L.key);
              if (st) {
                await window.cgSave('_check', L.key + '_' + n + '_strip.png', st.toDataURL('image/png').split(',')[1]);
                var lg = T.consoleLogo(st, L);
                await window.cgSave('_check', L.key + '_' + n + '_logo.png', lg.toDataURL('image/png').split(',')[1]);
              }
              dlog('CHECK', L.key, gg.t, im.naturalWidth + 'x' + im.naturalHeight, st ? 'strip ' + st.width + 'x' + st.height : 'NO STRIP');
            } catch (e) { dlog('CHECK FAIL', L.key, gg.t, String(e && e.message || e)); }
          }
        }
      }
    } catch (e) { dlog('TEST ERROR', String(e && e.stack || e)); }
    var text = DIAG.join('\n');
    try { var p = await window.cgSaveText('cover-grabber-report.txt', text); toast('Report saved: ' + p, p); }
    catch (e) { try { await navigator.clipboard.writeText(text); toast('Report copied - paste it to Claude'); } catch (e2) { toast('Could not save the report: ' + e); } }
    if (btn) { btn.disabled = false; btn.textContent = '🩺 Test connection'; }
  }
  window.__cgSelfTest = selfTest;

  /* ---------- library API for the cover maker ---------- */
  window.__cgLib = {
    offline: OFFLINE,
    label: label,
    platforms: PLATFORMS.map(function (p) { return { key: p.key, label: p.label, color: p.color }; }),
    color: function (k) { var p = platOf(k); return p ? p.color : '#888'; },
    _t: { gameInfo: function (g) { return gameInfo(g, true); }, lrFind: lrFind, lrGames: lrGames, lrCover: lrCover, wikiFor: wikiFor, srFor: srFor, looseName: looseName, colGet: colGet, colSet: colSet, printMissing: printMissing, openGame: openGame, pdcGames: pdcGames, verNewer: verNewer, checkUpdate: checkUpdate, readShelf: readShelf, readBarcode: readBarcode, matchText: matchText, pdcKey: pdcKey },
    search: async function (q, progress, only) {
      var plats = only && only !== 'all' ? PLATFORMS.filter(function (p) { return p.key === only; }) : PLATFORMS;
      var need = plats.filter(function (p) { return !state.games[p.key]; });
      if (need.length && progress) progress('Loading ' + need.map(function (p) { return p.label; }).join(', ') + ' games…');
      await Promise.all(need.map(function (p) {
        return loadGames(p.key).catch(function (e) { if (e.verify) throw e; state.games[p.key] = state.games[p.key] || []; });
      }));
      var words = clean(q).toLowerCase().split(' ').filter(Boolean);
      var all = [];
      plats.forEach(function (p) { (state.games[p.key] || []).forEach(function (g) { all.push(g); }); });
      if (OFFLINE) all = all.filter(offlineGame);
      var res = all.filter(function (g) { var t = g.t.toLowerCase(); return words.every(function (w) { return t.indexOf(w) >= 0; }); });
      var ql = clean(q).toLowerCase();
      res.sort(function (a, b) {
        var as = a.t.toLowerCase().indexOf(ql) === 0 ? 0 : 1, bs = b.t.toLowerCase().indexOf(ql) === 0 ? 0 : 1;
        return as - bs || a.t.length - b.t.length || a.t.localeCompare(b.t);
      });
      res.slice(0, 3).forEach(function (g) { if (!OFFLINE) getMainCovers(g.id).catch(function () {}); });
      return res.slice(0, 40);
    },
    listFor: async function (k) {
      if (!state.games[k]) { try { await loadGames(k); } catch (e) { if (e.verify) throw e; } }
      var l = state.games[k] || [];
      return OFFLINE ? l.filter(offlineGame) : l;
    },
    covers: async function (g, fast) {
      if (OFFLINE) {
        var off = offlineGame(g);
        return off ? off.covers.filter(function (c) { return !/\.pdf$/i.test(c.file); }).map(function (c) { return { file: c.file, label: c.label }; }) : [];
      }
      if (fast) { var m = await getMainCovers(g.id); return m.covers.length ? m.covers : getCovers(g.id); }
      return getCovers(g.id);
    },
    prefetch: function (g) { if (!OFFLINE) getMainCovers(g.id).then(function (m) { var c = m.covers[0]; if (c && c.img) thumbSrc(c.img); }).catch(function () {}); },
    moreCount: function (g) { var m = mainCache[g.id]; return m ? m.alt.length : 0; },
    image: async function (cover, g, i) {
      if (cover.file) return 'data:image/jpeg;base64,' + await window.cgOfflineRead(cover.file);
      if (imgCache[cover.url]) return imgCache[cover.url];
      // already saved for offline? use the local copy - instant
      var off = OFFLINE ? offlineGame(g) : null; // online: always use the full-size original
      if (off && off.covers[i] && !/\.pdf$/i.test(off.covers[i].file) && native('cgOfflineRead')) {
        try { return (imgCache[cover.url] = 'data:image/jpeg;base64,' + await window.cgOfflineRead(off.covers[i].file)); } catch (e) {}
      }
      var f = await fetchCoverObj(cover);
      if (f.ext === 'pdf') throw new Error('that cover is a PDF');
      whenIdle(function () { return storeOffline(f, cover, g, i).then(refreshOfflineIdx); });
      return (imgCache[cover.url] = URL.createObjectURL(f.blob));
    }
  };

  var toastTimer;
  function toast(msg, path) {
    ui.toast.innerHTML = '';
    ui.toast.appendChild(el('span', { text: msg }));
    if (path && native('cgOpenFolder')) ui.toast.appendChild(el('button', { class: 'ghost sm', text: 'Show', onclick: function () { window.cgOpenFolder(path); } }));
    ui.toast.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { ui.toast.classList.remove('on'); }, 5000);
  }

  var CSS = [
    ':root{--bg:#15131c;--bg2:#1a1722;--bg3:#0c0b10;--s1:#211e2b;--s2:#2a2636;--bd:#34303f;--bd2:#4a4360;--tx:#f2f0f7;--tx2:#ddd9e8;--mut:#9d97ad;--mut2:#6f6a7d;--ac:#ffd23f;--ac2:#ffe066;--h1:#ffcf1f;--h2:#ffb703;--onac:#1d1a24;--inbg:#fffbea;--acA:#ffd23f55;--onacA:#1d1a2422}',
    ':root{color-scheme:dark}',
    '.upd{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9000;display:flex;gap:8px;align-items:center;flex-wrap:wrap;max-width:calc(100vw - 32px);background:var(--o211e2b,#211e2b);border:1px solid var(--offd23f,#ffd23f);border-radius:14px;padding:10px 12px 10px 16px;box-shadow:0 10px 40px #0009;color:var(--of2f0f7,#f2f0f7);font-weight:600}',
    '.upd .big{padding:8px 14px}.upd .ghost{padding:8px 12px}',
    '.shelf{grid-column:1/-1;margin:0 0 18px}.shelfhd{font-weight:700;color:var(--o9d97ad,#9d97ad);margin:0 0 6px 4px;font-size:12px;letter-spacing:.04em;text-transform:uppercase}',
    '.shelfrow{display:flex;flex-wrap:wrap;align-items:flex-end;gap:3px;padding:0 6px}',
    '.shelfboard{height:10px;border-radius:3px;background:linear-gradient(#5a4632,#3b2d20);box-shadow:0 4px 10px #0007;margin-top:-1px}',
    '.spine{all:unset;cursor:pointer;box-sizing:border-box;width:34px;height:190px;border-radius:3px 3px 0 0;background:#111;border-top:14px solid var(--sc);display:flex;flex-direction:column;align-items:center;overflow:hidden;box-shadow:inset -3px 0 0 #ffffff10,inset 3px 0 0 #00000040;transition:transform .12s}',
    '.spine:hover{transform:translateY(-6px)}.spine.done{background:#18171d}.spine:focus-visible{outline:2px solid var(--offd23f,#ffd23f)}',
    '.spine .sptag{font-size:8px;font-weight:800;color:#fff;margin-top:-12px;line-height:10px;white-space:nowrap;max-width:32px;overflow:hidden}',
    '.spine .sptitle{writing-mode:vertical-rl;font-size:11px;font-weight:700;color:#eee;padding:8px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-height:170px}',
    '.colview.on{outline:1px solid var(--offd23f,#ffd23f)}',
    '.addtool{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,calc(100vw - 32px));max-height:calc(100vh - 40px);overflow:auto;z-index:8000}',
    '.addtool .addplats{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}.addtool .addplats .chip{padding:5px 10px}',
    '.addtool .addta{width:100%;min-height:150px;resize:vertical;border-radius:10px;border:1px solid var(--o34303f,#34303f);background:var(--o0c0b10,#0c0b10);color:inherit;padding:10px;font:inherit;margin-bottom:10px}',
    '.addtool .addsrc{display:flex;gap:8px;margin-bottom:8px}.addtool .addsrc .ghost{flex:1;margin:0}',
    '.addtool .addcamsel{width:100%;margin-bottom:8px;padding:7px 10px;border-radius:10px;background:var(--o0c0b10,#0c0b10);color:inherit;border:1px solid var(--o34303f,#34303f)}',
    '.addtool .addcam{margin-bottom:8px}.addtool .addvid{display:block;width:100%;max-height:300px;border-radius:10px;background:#000;margin-bottom:8px;object-fit:contain}',
    '.coladd{padding:7px 11px;white-space:nowrap}.colacts{gap:8px;margin-top:8px}.colrow .colstats{flex:1;min-width:140px}',
    '.midpanel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,calc(100vw - 32px));max-height:calc(100vh - 40px);overflow:auto;z-index:8000}',
    '.sttiles{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:6px 0 14px}.sttile{background:var(--o2a2636,#2a2636);border-radius:10px;padding:10px;text-align:center}.sttile b{display:block;font-size:22px}.sttile span{font-size:11px;color:var(--o9d97ad,#9d97ad)}',
    '.statspanel .seth{font-weight:800;margin:10px 0 6px}.stbar{display:grid;grid-template-columns:110px 1fr auto;gap:8px;align-items:center;margin:4px 0;font-size:13px}',
    '.sttrack{height:10px;border-radius:5px;background:var(--o2a2636,#2a2636);overflow:hidden}.stfill{display:block;height:100%;border-radius:5px;background:var(--offd23f,#ffd23f)}.stnum{white-space:nowrap;color:var(--o9d97ad,#9d97ad)}',
    '.pickname{font-size:24px;font-weight:800;margin:12px 0 4px}.pickmeta{margin-bottom:6px}',
    '.keyrow{display:flex;gap:12px;align-items:center;margin:6px 0}.keyrow kbd{min-width:70px;text-align:center;padding:3px 8px;border-radius:6px;background:var(--o2a2636,#2a2636);border:1px solid var(--o34303f,#34303f);font:600 12px inherit}',
    '.settings{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,calc(100vw - 32px));max-height:calc(100vh - 40px);overflow:auto;z-index:8000}',
    '.settings .setsec{border-top:1px solid var(--o34303f,#34303f);padding:12px 0 6px}.settings .seth{font-weight:800;margin-bottom:8px}',
    '.settings .setrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:6px}.settings .setbtn{padding:7px 12px}',
    '.settings .setsel{margin-left:6px;padding:5px 8px;border-radius:8px;background:var(--o0c0b10,#0c0b10);color:inherit;border:1px solid var(--o34303f,#34303f)}',
    '.settings .setabout{font-weight:700;margin:0 0 4px}',
    '.valuebox{padding:6px 2px}.valuebox h3{margin:4px 0 6px}.valuebox .vbtns{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}',
    '.addtool .missed{margin-top:10px}.addtool .missin{width:100%;padding:9px 12px;border-radius:10px;border:1px solid var(--o34303f,#34303f);background:var(--o0c0b10,#0c0b10);color:inherit;font:inherit}',
    '.addtool .missres{display:flex;flex-direction:column;gap:4px;margin-top:6px}.addtool .missit{all:unset;cursor:pointer;padding:8px 10px;border-radius:8px;background:var(--o2a2636,#2a2636);font-size:13px}.addtool .missit:hover{background:var(--o34303f,#34303f)}',
    '.addtool .addprev{display:block;max-width:100%;max-height:140px;margin:8px 0;border-radius:8px}.addtool > .ghost{margin-bottom:10px;width:100%}.addtool .big{width:100%}',
    '*{box-sizing:border-box}',
    'html,body{margin:0;background:var(--o15131c,#15131c);color:var(--of2f0f7,#f2f0f7);font:14px/1.4 "Segoe UI",system-ui,sans-serif;height:100%}',
    '.hidden{display:none!important}',
    '*{scrollbar-width:thin;scrollbar-color:var(--offd23f,#ffd23f) var(--o1a1722,#1a1722)}',
    '::-webkit-scrollbar{width:10px;height:10px}',
    '::-webkit-scrollbar-track{background:var(--o15131c,#15131c)}',
    '::-webkit-scrollbar-thumb{background:linear-gradient(var(--offd23f,#ffd23f),var(--offb703,#ffb703));border-radius:10px;border:2px solid var(--o15131c,#15131c)}',
    '::-webkit-scrollbar-thumb:hover{background:var(--offe066,#ffe066)}',
    '::-webkit-scrollbar-corner{background:var(--o15131c,#15131c)}',
    '.cg{display:flex;flex-direction:column;min-height:100vh}',
    'header{display:flex;align-items:center;gap:12px;padding:14px 22px;background:linear-gradient(90deg,var(--offcf1f,#ffcf1f),var(--offb703,#ffb703));color:var(--o1d1a24,#1d1a24);position:sticky;top:0;z-index:5;box-shadow:0 4px 18px #0006}',
    '.brand{display:flex;align-items:center;gap:12px;min-width:240px}',
    '.logo{width:46px;height:46px;background:url(__ICON__) center/contain no-repeat}',
    '.name{font-weight:800;font-size:20px;letter-spacing:-.3px;display:flex;align-items:center;gap:8px}',
    '.badge{font-size:10px;background:var(--o1d1a24,#1d1a24);color:var(--offd23f,#ffd23f);padding:2px 7px;border-radius:6px;letter-spacing:.5px}',
    '.tag{font-size:12px;opacity:.75}',
    '.search{flex:1;min-width:120px;font:inherit;font-size:16px;padding:11px 16px;border-radius:12px;border:2px solid var(--o1d1a2422,#1d1a2422);background:var(--offfbea,#fffbea);color:var(--o1d1a24,#1d1a24);outline:none}',
    '.search:focus{border-color:var(--o1d1a24,#1d1a24)}',
    'button{font:inherit;cursor:pointer}',
    'button:disabled{opacity:.6;cursor:default}',
    '.ghost{background:var(--o1d1a24,#1d1a24);color:var(--offd23f,#ffd23f);border:0;border-radius:10px;padding:10px 14px;font-weight:600;white-space:nowrap}',
    '.ghost.sm{padding:4px 10px;margin-left:10px}',
    '.ghost.sm2{padding:6px 12px;font-size:13px;background:var(--o2a2636,#2a2636)}',
    '.chips{display:flex;gap:8px;padding:16px 22px 6px;flex-wrap:wrap}',
    '.chip{display:flex;align-items:center;gap:8px;background:var(--o221f2c,#221f2c);color:var(--oddd9e8,#ddd9e8);border:1px solid var(--o34303f,#34303f);border-radius:999px;padding:8px 16px;font-weight:600}',
    '.chip i{width:10px;height:10px;border-radius:50%}',
    '.chip.on{background:var(--offd23f,#ffd23f);color:var(--o1d1a24,#1d1a24);border-color:var(--offd23f,#ffd23f)}',
    'select.chip.more{appearance:none;-webkit-appearance:none;cursor:pointer;padding-right:30px;background-image:linear-gradient(45deg,transparent 50%,currentColor 50%),linear-gradient(135deg,currentColor 50%,transparent 50%);background-position:calc(100% - 16px) 52%,calc(100% - 11px) 52%;background-size:5px 5px;background-repeat:no-repeat;font:inherit;font-weight:600}',
    'select.chip.more option,select.chip.more optgroup{background:var(--o221f2c,#221f2c);color:#eee}',
    '.bar{display:flex;align-items:center;gap:14px;padding:4px 24px;min-height:38.19px}',
    '.status{color:var(--o9d97ad,#9d97ad);font-size:13px;flex:1}',
    '.offtoggle{color:var(--o9d97ad,#9d97ad);font-size:13px;display:flex;align-items:center;gap:6px;cursor:pointer}',
    '.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;padding:6px 22px 20px}',
    '.card{display:flex;flex-direction:column;align-items:flex-start;gap:8px;text-align:left;background:var(--o211e2b,#211e2b);border:1px solid var(--o2f2b3b,#2f2b3b);color:var(--of2f0f7,#f2f0f7);border-radius:12px;padding:12px 14px;min-height:78px;transition:.12s}',
    '.card:hover{border-color:var(--offd23f,#ffd23f);transform:translateY(-2px);background:var(--o282434,#282434)}',
    '.card.dim{opacity:.45}',
    '.card.haspic{padding:0 0 10px;overflow:hidden;gap:6px}.card.haspic .row,.card.haspic .title{padding:0 12px}',
    '.pv{display:block;width:100%;aspect-ratio:3/2;background:linear-gradient(110deg,var(--s1) 30%,var(--s2) 50%,var(--s1) 70%);background-size:300% 100%;animation:cgsh 1.4s linear infinite;position:relative;overflow:hidden;border-bottom:1px solid var(--bd)}',
    '.pv img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .35s, transform .35s}',
    '.pv.ok{animation:none;background:var(--bg3)}.pv.ok img{opacity:1}.card:hover .pv img{transform:scale(1.04)}',
    '.pv.none{animation:none;background:var(--s2)}.pv.none::after{content:"🎮";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:30px;opacity:.35}',
    '@keyframes cgsh{0%{background-position:100% 0}100%{background-position:-100% 0}}',
    '.colmark{font-size:11px;margin-left:auto;letter-spacing:1px;opacity:.85}.favmark+.colmark{margin-left:4px}',
    '.colbar{padding:0 24px 12px}.colbar.hidden{display:none}',
    '.colrow{display:flex;flex-wrap:wrap;align-items:center;gap:12px;background:var(--s1);border:1px solid var(--bd);border-radius:14px;padding:8px 8px 8px 14px}',
    '.colshow{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--mut);font-weight:600}',
    '.colsel{appearance:none;-webkit-appearance:none;background:var(--s2) linear-gradient(45deg,transparent 50%,var(--mut) 50%) no-repeat calc(100% - 15px) 52%/5px 5px;border:1px solid var(--bd);color:var(--tx);border-radius:10px;padding:7px 30px 7px 12px;font:inherit;font-size:13px;font-weight:600;cursor:pointer}',
    '.colstats{flex:1;font-size:12.5px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.colmore{background:none;border:0;color:var(--tx2);font-size:20px;line-height:1;width:36px;height:32px;border-radius:9px;cursor:pointer}.colmore:hover{background:var(--s2)}',
    '.mgpill{background:var(--s2);border:1px solid var(--bd);color:var(--tx2);border-radius:999px;padding:6px 13px;font-size:12.5px;font-weight:700;cursor:pointer;margin-right:6px;transition:background .15s,border-color .15s}.mgpill:hover{border-color:var(--bd2)}',
    '.mgpill.on{background:var(--acA);border-color:var(--ac);color:var(--tx)}',
    '.mgpop{position:fixed;z-index:70;width:280px;background:var(--s1);border:1px solid var(--bd);border-radius:16px;padding:12px;box-shadow:0 22px 60px #000a;animation:cgdrop .14s ease-out}',
    '.mgpop.menu{width:230px;padding:6px}.mi{display:block;width:100%;text-align:left;background:none;border:0;color:var(--tx);padding:10px 12px;border-radius:10px;font-size:13.5px;cursor:pointer}.mi:hover{background:var(--s2)}',
    '.mghead{font-weight:800;font-size:13px;color:var(--mut);text-transform:uppercase;letter-spacing:.06em;margin:2px 4px 8px}',
    '.mgrow{display:flex;justify-content:space-between;align-items:center;padding:9px 6px;border-radius:10px;font-size:14px;cursor:pointer}.mgrow:hover{background:var(--s2)}',
    '.sw2{position:relative;width:38px;height:22px;flex:none}.sw2 input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}.sw2 i{position:absolute;inset:0;background:var(--bd2);border-radius:999px;transition:background .15s}',
    '.sw2 i::after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .15s}.sw2 input:checked+i{background:var(--ac)}.sw2 input:checked+i::after{transform:translateX(16px)}',
    '.mglabel{font-size:12px;color:var(--mut);margin:10px 6px 6px}.mgseg{display:flex;flex-wrap:wrap;gap:5px;padding:0 4px}',
    '.mgseg button{background:var(--s2);border:1px solid var(--bd);color:var(--tx2);border-radius:999px;padding:5px 10px;font-size:12px;cursor:pointer}.mgseg button.on{background:var(--ac);border-color:var(--ac);color:var(--onac);font-weight:700}',
    '.mgnote{font-size:12px;color:var(--mut);margin:10px 6px 2px}',
    '.mgfield{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:6px 6px 0;font-size:14px}.mgfield span{flex:none}',
    '.mginp{width:130px;min-width:0;background:var(--s2);border:1px solid var(--bd);color:var(--tx);border-radius:9px;padding:6px 9px;font-size:13px;font-family:inherit}.mginp:focus{outline:none;border-color:var(--ac)}',
    '.mglent{display:flex;justify-content:space-between;align-items:center;min-height:6px}.mglent .mgsince{margin:6px 6px 0}.mgback{background:none;border:0;color:var(--ac);font-size:12px;font-weight:700;cursor:pointer;padding:6px}.mgback.hidden{display:none}',
    '.sttile{min-width:0}.sttile span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sttiles.stspend{grid-template-columns:repeat(2,1fr)}.stspend .sttile b{font-size:20px;white-space:nowrap}',
    '.lentrow{display:grid;grid-template-columns:1fr auto;gap:2px 10px;padding:8px 10px;border-radius:10px;cursor:pointer;font-size:13.5px}.lentrow:hover{background:var(--s2)}.lentrow b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lentrow .muted{font-size:12px;grid-row:2}.lentwho{grid-row:1/3;grid-column:2;align-self:center;font-size:12.5px;font-weight:700;color:var(--ac)}',
    '.gtabs{display:flex;gap:4px;padding:0 20px;border-bottom:1px solid var(--o2c2838,#2c2838)}',
    '.gtabs button{position:relative;background:none;border:0;color:var(--mut);font-weight:700;font-size:14px;padding:11px 12px;cursor:pointer;transition:color .15s}.gtabs button:hover{color:var(--tx)}',
    '.gtabs button.on{color:var(--tx)}.gtabs button.on::after{content:"";position:absolute;left:10px;right:10px;bottom:-1px;height:3px;border-radius:3px 3px 0 0;background:var(--ac)}',
    '.gtabs button.dot::before{content:"";position:absolute;top:10px;right:4px;width:6px;height:6px;border-radius:50%;background:var(--ac)}',
    '.gpane{padding:18px 20px;overflow:auto}.gpane.hidden,.covers.hidden{display:none}',
    '.gnote{width:100%;min-height:220px;box-sizing:border-box;background:var(--s1);border:1px solid var(--bd);border-radius:14px;color:var(--tx);padding:14px 16px;font:14px/1.6 inherit;resize:vertical;outline:none;transition:border-color .15s}.gnote:focus{border-color:var(--ac)}',
    '.gsaved{height:16px;font-size:12px;color:var(--mut);margin-top:6px}',
    '.ginfos{display:grid;gap:14px}.ginfo{background:var(--s1);border:1px solid var(--bd);border-radius:14px;padding:14px 16px}',
    '.ginfo h4{margin:0 0 10px;font-size:13px;color:var(--mut);text-transform:uppercase;letter-spacing:.06em}.gicredit{margin-top:10px;font-size:11px;color:var(--mut2)}.gicredit a,.gmore,.gwr a{color:var(--ac)}',
    '.gfacts{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-bottom:10px}.gfacts span{background:var(--s2);border-radius:10px;padding:8px 10px;font-size:12.5px;color:var(--tx)}.gfacts b{display:block;font-size:10.5px;color:var(--mut);text-transform:uppercase;letter-spacing:.05em;margin-bottom:2px}',
    '.gtext{margin:0 0 8px;font-size:13.5px;line-height:1.6;color:var(--tx2)}',
    '.gshots{display:flex;gap:12px;overflow-x:auto;padding-bottom:4px}.gshots figure{margin:0;flex:none}.gshots img{height:150px;border-radius:10px;background:var(--bg3);cursor:zoom-in;display:block;transition:transform .18s}.gshots img:hover{transform:scale(1.03)}.gshots figcaption{font-size:11px;color:var(--mut);margin-top:5px;text-align:center}',
    '.gwr{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;font-size:13px;color:var(--tx2)}.gwrt{font-size:26px;font-weight:800;color:var(--tx);font-variant-numeric:tabular-nums;letter-spacing:-.01em}',
    '.qlist{display:grid;gap:6px;max-height:260px;overflow:auto}.qrow{display:flex;justify-content:space-between;align-items:center;gap:8px;background:var(--s2);border-radius:9px;padding:6px 6px 6px 10px;font-size:13px}',
    '.qbtns{display:flex;justify-content:space-between;align-items:center;margin-top:10px}',
    '.chip,.card,.cover,.big,.ghost,.gbtn,.cf,.x{transition:background .16s,border-color .16s,box-shadow .18s,transform .16s,filter .16s}',
    '.chip:not(.on):hover{background:var(--o2a2636,#2a2636)}.card{border-radius:14px}.card:hover{box-shadow:0 12px 28px #0007}',
    '.big:hover{filter:brightness(1.07)}.big:active,.ghost:active,.chip:active{transform:scale(.97)}.x:hover{color:var(--tx)}',
    '.panel{backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);animation:cgfade .16s ease-out}.panel.panel{padding:3vh 3vw}.panel .box{border-radius:20px;animation:cgpop .2s cubic-bezier(.2,.9,.3,1.2);width:100%;max-width:1900px;height:100%;max-height:100%}',
    '.box>.covers,.box>.gpane{flex:1;min-height:0}.panel .cwrap{grid-template-columns:repeat(auto-fill,minmax(230px,1fr));align-items:start}.panel .cover{min-width:0;overflow:hidden}.panel .cover button{min-width:0;max-width:100%;white-space:normal}.panel .cover .cbtns{display:flex;flex-wrap:wrap;gap:6px}.panel .cover .cbtns .big{flex:1 1 0;padding-left:8px;padding-right:8px}.panel .cover img{width:100%;height:220px;max-height:none;object-fit:contain;background:var(--bg3)}',
    '.panel .cover:only-child>:first-child{grid-row:1/span 8}.panel .cover:only-child>img{max-height:calc(100vh - 290px);height:auto}.gnote{min-height:calc(100% - 30px)}.gpane:has(.gnote){display:flex;flex-direction:column}.gpane .gnote{flex:1}',
    '.cover{border-radius:14px}.cover:hover{border-color:var(--o3a3548,#3a3548);box-shadow:0 10px 24px #0005}.cover img{border-radius:8px}',
    '@keyframes cgfade{from{opacity:0}to{opacity:1}}@keyframes cgpop{from{opacity:0;transform:translateY(10px) scale(.985)}to{opacity:1;transform:none}}',
    '.hovpv{position:fixed;z-index:65;width:300px;background:var(--s1);border:1px solid var(--bd);border-radius:12px;overflow:hidden;box-shadow:0 18px 50px #000a;pointer-events:none;opacity:0;transform:scale(.97);transition:opacity .15s,transform .15s}',
    '.hovpv.on{opacity:1;transform:none}.hovpv .pv{border-bottom:1px solid var(--bd)}.hovpv .pv img{object-fit:contain}.hvt{padding:7px 10px;font-size:12.5px;font-weight:600;color:var(--tx);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.styles{position:fixed;z-index:60;width:min(420px,calc(100vw - 24px));background:var(--s1);border:1px solid var(--bd);border-radius:16px;padding:14px;box-shadow:0 20px 60px #0008;transform-origin:var(--arrow) 0;animation:cgdrop .14s ease-out}',
    '.styles::before{content:"";position:absolute;top:-7px;left:calc(var(--arrow) - 7px);width:12px;height:12px;background:var(--s1);border-left:1px solid var(--bd);border-top:1px solid var(--bd);transform:rotate(45deg)}',
    '@keyframes cgdrop{from{opacity:0;transform:translateY(-6px) scale(.98)}to{opacity:1;transform:none}}',
    '.sth{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:15px}',
    '.stg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}',
    '.sw{background:none;border:2px solid transparent;border-radius:12px;padding:4px;color:var(--tx);cursor:pointer}.sw.on{border-color:var(--ac)}.sw:hover{border-color:var(--bd2)}',
    '.swp{display:block;position:relative;height:62px;border-radius:8px;border:1px solid;overflow:hidden}',
    '.swp i{position:absolute;left:0;right:0;top:0;height:14px}.swp em{position:absolute;top:22px;width:38%;height:30px;border:1px solid;border-radius:5px}.swp em:nth-of-type(1){left:7%}.swp em:nth-of-type(2){right:7%}',
    '.swp u{position:absolute;right:8px;top:3px;width:18px;height:8px;border-radius:4px}',
    '.swn{display:block;font-size:12px;margin-top:4px;font-weight:600}',
    '.stck{display:flex;gap:8px;align-items:center;margin-top:12px;font-size:13px;color:var(--tx2)}',
    '.row{display:flex;gap:6px;align-items:center}',
    '.plat{font-size:11px;font-weight:700;color:var(--o111,#111);padding:2px 8px;border-radius:6px}',
    '.okoff{font-size:11px;font-weight:700;color:var(--offd23f,#ffd23f)}',
    '.title{font-weight:600}',
    '.more{margin:0 auto 20px;background:var(--o2a2636,#2a2636);color:var(--offd23f,#ffd23f);border:1px solid var(--o3a3548,#3a3548);border-radius:10px;padding:10px 26px}',
    '.empty{grid-column:1/-1;text-align:center;padding:60px 20px;color:var(--ob7b1c6,#b7b1c6);max-width:640px;margin:0 auto}',
    '.big{background:var(--offd23f,#ffd23f);color:var(--o1d1a24,#1d1a24);border:0;border-radius:10px;padding:10px 18px;font-weight:700}',
    '.recent{display:flex;gap:6px;align-items:center;padding:2px 24px 10px;overflow-x:auto;scrollbar-width:thin}.recent.hidden{display:none}',
    '.recent .rl{color:var(--o9d97ad,#9d97ad);font-size:12px;flex:none;margin-right:4px}',
    '.rc{flex:none;display:flex;align-items:center;gap:6px;max-width:220px;background:var(--o221f2c,#221f2c);border:1px solid var(--o34303f,#34303f);color:var(--oddd9e8,#ddd9e8);border-radius:999px;padding:5px 11px;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.rc i{width:8px;height:8px;border-radius:50%;flex:none}.rc:hover{border-color:var(--offd23f,#ffd23f)}.rc.clr{color:var(--o9d97ad,#9d97ad)}',
    '.favmark{font-size:12px;margin-left:auto}.hbtns{display:flex;gap:4px;align-items:center}.x.nav{font-size:26px;line-height:1;padding:0 8px}.x.star{font-size:20px}.x.star.on{color:var(--offd23f,#ffd23f)}',
    '.cover img.zoom{cursor:zoom-in}.ver{color:var(--o6f6980,#6f6980);font-size:12px}',
    '.lightbox{position:fixed;inset:0;z-index:70;background:#000d;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;cursor:zoom-out}',
    '.lightbox img{max-width:100%;max-height:calc(100% - 30px);object-fit:contain;box-shadow:0 10px 50px #000}.lbhint{color:#bbb;font-size:12px;margin-top:8px}',
    '.cbtns{display:flex;gap:8px}.cbtns .big{flex:1}.cbtns .big.sq{flex:0 0 44px;padding:0;font-size:20px}.big.alt{background:var(--o2e2940,#2e2940);color:#fff;border:1px solid var(--o4a4360,#4a4360)}',
    '.big:hover{background:var(--offe066,#ffe066)}',
    'footer{margin-top:auto;padding:14px 22px;background:var(--o100e16,#100e16);color:var(--o8e889e,#8e889e);font-size:12px;border-top:1px solid var(--o241f2e,#241f2e);display:flex;gap:16px;align-items:center;justify-content:space-between}',
    'footer a{color:var(--offd23f,#ffd23f)}',
    'footer .support{white-space:nowrap;font-weight:700;text-decoration:none;border:1px solid var(--offd23f55,#ffd23f55);padding:6px 10px;border-radius:8px}',
    '.panel{position:fixed;inset:0;background:#0009;display:flex;align-items:center;justify-content:center;z-index:20;padding:30px}',
    '.box{background:var(--o1c1925,#1c1925);border:1px solid var(--o34303f,#34303f);border-radius:16px;width:min(1000px,100%);max-height:100%;display:flex;flex-direction:column;box-shadow:0 20px 60px #000a}',
    '.boxhead,.boxfoot{display:flex;justify-content:space-between;align-items:center;padding:16px 20px;border-bottom:1px solid var(--o2c2838,#2c2838)}',
    '.boxfoot{border-bottom:0;border-top:1px solid var(--o2c2838,#2c2838)}',
    '.boxfoot:empty{display:none}',
    '.gt{font-size:20px;font-weight:800}',
    '.muted{color:var(--o9d97ad,#9d97ad)}',
    '.x{background:none;border:0;color:#ccc;font-size:20px}',
    '.covers{padding:18px 20px;overflow:auto}',
    '.actions{display:flex;gap:10px;margin-bottom:14px}',
    '.cwrap{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px}',
    '.cover{background:var(--o14121b,#14121b);border:1px solid var(--o2c2838,#2c2838);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:10px}',
    '.cover img{width:100%;max-height:300px;min-height:120px;object-fit:contain;border-radius:6px;background:var(--o0c0b10,#0c0b10)}',
    '.cover img.loading{background:linear-gradient(90deg,var(--o1a1722,#1a1722) 25%,var(--o2a2636,#2a2636) 50%,var(--o1a1722,#1a1722) 75%) 0 0/200% 100%;animation:cgsh 1s linear infinite}',
    '@keyframes cgsh{to{background-position:-200% 0}}',
    '.noimg{height:160px;display:flex;align-items:center;justify-content:center;color:var(--o6f6a7d,#6f6a7d);background:var(--o0c0b10,#0c0b10);border-radius:6px}',
    '.clabel{font-size:12px;color:var(--ob7b1c6,#b7b1c6)}',
    '.toast{position:fixed;left:50%;bottom:60px;transform:translate(-50%,30px);opacity:0;background:var(--offd23f,#ffd23f);color:var(--o1d1a24,#1d1a24);padding:10px 16px;border-radius:12px;font-weight:600;transition:.2s;z-index:60;max-width:80vw;display:flex;align-items:center;pointer-events:none}',
    '.toast.on{opacity:1;transform:translate(-50%,0);pointer-events:auto}',
    '@media (max-width:760px){' +
      'html,body{font-size:13px;-webkit-text-size-adjust:100%;text-size-adjust:100%}' +
      'header{display:grid;grid-template-columns:1fr auto auto auto;gap:6px;padding:8px 10px;padding-top:max(8px,env(safe-area-inset-top))}' +
      '.brand{min-width:0;gap:8px}.logo{width:30px;height:30px}.name{font-size:16px}.tag{display:none}' +
      'header .ghost{padding:7px 9px;font-size:15px;border-radius:9px}.lbl{display:none}' +
      '.search{grid-column:1/-1;order:9;font-size:15px;padding:9px 12px;border-radius:10px}' +
      '.chips{flex-wrap:nowrap;overflow-x:auto;padding:8px 10px 4px;gap:6px;scrollbar-width:none}.chips::-webkit-scrollbar{display:none}' +
      '.chip{padding:6px 11px;font-size:12px;flex:none}' +
      '.recent{padding:2px 10px 6px}.rc{max-width:160px;font-size:11px;padding:4px 9px}.bar{padding:2px 12px;min-height:34.19px;flex-wrap:wrap;gap:6px}.status,.offtoggle{font-size:11px}' +
      '.grid{grid-template-columns:1fr 1fr;gap:7px;padding:4px 10px 14px}' +
      '.panel .cover:only-child{display:flex}.panel .cover:only-child>img{max-height:50vh}.panel.panel{padding:0}.panel .box{border-radius:0;max-width:none}.gtabs{padding:0 8px}.gpane{padding:12px}.colbar{padding:0 10px 8px}.colstats{display:none}.mgpill{padding:5px 10px;font-size:11.5px}.box{animation:none}' +
      '.card.haspic{padding:0 0 8px}.card.haspic .row,.card.haspic .title{padding:0 8px}' +
      '.card{min-height:58px;padding:8px 10px;gap:5px;border-radius:10px}.card:hover{transform:none}.title{font-size:12.5px;line-height:1.25}.plat{font-size:10px;padding:1px 6px}' +
      '.more{padding:8px 20px;font-size:13px}' +
      '.panel{padding:0;align-items:stretch}.box{border-radius:0;width:100%;max-height:none;height:100%;border:0}' +
      '.boxhead,.boxfoot{padding:10px 12px}.boxfoot{flex-wrap:wrap;gap:8px}.gt{font-size:16px}' +
      '.covers{padding:10px 12px}.actions{flex-wrap:wrap;gap:8px}.cwrap{grid-template-columns:1fr;gap:10px}' +
      '.big{padding:9px 14px;font-size:13px}.ghost{font-size:13px}' +
      'footer{flex-direction:column;align-items:flex-start;gap:8px;padding:10px 12px;font-size:11px}' +
      '.toast{bottom:20px;max-width:92vw;font-size:12px}' +
    '}',

    /* ===== v2: modern layout (sidebar + box-art grid); colours still come from the style ===== */
    '.cg.v2{display:grid;grid-template-columns:262px minmax(0,1fr);min-height:100vh;background:var(--bg)}',
    '.v2 .side{position:sticky;top:0;height:100vh;display:flex;flex-direction:column;background:var(--bg2);border-right:1px solid var(--bd);overflow:hidden}',
    '.v2 .brand{display:flex;align-items:center;gap:11px;padding:18px 18px 14px}.v2 .brand .logo{width:38px;height:38px;flex:none;border-radius:10px}',
    '.v2 .brand .name{font-size:16px;font-weight:800;color:var(--tx);display:flex;align-items:center;gap:6px}.v2 .brand .tag{font-size:11px;color:var(--mut);margin-top:1px}',
    '.v2 .brand .badge{font-size:9px;padding:2px 5px;border-radius:5px;background:var(--ac);color:var(--onac)}',
    '.v2 .snav{flex:1;min-height:0;flex-wrap:nowrap;overflow-x:hidden;overflow-y:auto;padding:4px 10px 10px;display:flex;flex-direction:column;gap:1px;scrollbar-width:thin}',
    '.v2 .nh{font-size:10.5px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:var(--mut2);padding:14px 10px 6px}',
    '.v2 .snav .chip{display:flex;align-items:center;gap:10px;width:100%;background:none;border:0;border-radius:10px;padding:8px 10px;color:var(--tx2);font-size:13.5px;font-weight:600;text-align:left;cursor:pointer;transition:background .14s,color .14s}',
    '.v2 .snav .chip:hover{background:var(--s1);color:var(--tx)}',
    '.v2 .snav .chip.on,.v2 .snav .chip.on:hover{background:var(--acA);color:var(--tx);box-shadow:inset 3px 0 0 var(--ac)}',
    '.v2 .snav .chip i{width:9px;height:9px;border-radius:50%;flex:none;margin:0 3px}.v2 .ni{width:16px;text-align:center;flex:none;font-size:14px}',
    '.v2 .nl{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.v2 .nc{font-size:11px;color:var(--mut);font-weight:600;font-variant-numeric:tabular-nums}',
    '.v2 .ngrp summary{list-style:none;display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;color:var(--tx2);font-size:13.5px;font-weight:600;cursor:pointer}',
    '.v2 .ngrp summary::-webkit-details-marker{display:none}.v2 .ngrp summary::before{content:"›";width:16px;text-align:center;color:var(--mut);transition:transform .15s;font-size:16px}',
    '.v2 .ngrp[open] summary::before{transform:rotate(90deg)}.v2 .ngrp summary:hover{background:var(--s1)}.v2 .ngrp .chip{padding-left:36px}',
    '.v2 .snav>*{flex-shrink:0}',
    '.v2 .nhc{display:flex;flex-direction:column;gap:8px}.v2 .csearch{width:100%;box-sizing:border-box;background:var(--s1);border:1px solid var(--bd);border-radius:10px;color:var(--tx);padding:8px 10px;font:inherit;font-size:12.5px;font-weight:500;letter-spacing:0;text-transform:none;outline:none}.v2 .csearch:focus{border-color:var(--ac)}',
    '.v2 .fam{padding:6px 6px 4px}.v2 .fam.hidden,.v2 .cc.hidden,.v2 .cnone.hidden{display:none}.v2 .famh{font-size:11.5px;font-weight:700;color:var(--mut);margin:0 4px 6px}',
    '.v2 .crow{display:flex;flex-wrap:wrap;gap:4px}',
    '.v2 .snav .chip.cc{width:auto;flex:none;display:inline-flex;align-items:center;padding:5px 8px;border:1px solid var(--bd);border-bottom:2px solid var(--pc);border-radius:8px;background:var(--s1);color:var(--tx2);font-size:12px;font-weight:700}',
    '.v2 .snav .chip.cc i{display:none}.v2 .snav .chip.cc:hover{border-color:var(--pc);color:var(--tx)}',
    '.v2 .snav .chip.cc.on,.v2 .snav .chip.cc.on:hover{background:var(--pc);border-color:var(--pc);color:#fff;box-shadow:none;text-shadow:0 1px 2px #0007}.v2 .snav .chip.cc.on i{background:#fff}',
    '.v2 .cnone{font-size:12px;color:var(--mut);padding:8px 10px}',
    '.v2 .hero{position:relative;overflow:hidden;margin:20px 28px 16px;padding:26px 28px;border-radius:20px;align-items:flex-end;border:1px solid color-mix(in srgb,var(--hc) 35%,var(--bd));background:radial-gradient(120% 140% at 0% 0%,color-mix(in srgb,var(--hc) 38%,transparent),transparent 60%),linear-gradient(135deg,color-mix(in srgb,var(--hc) 18%,var(--s1)),var(--s1))}',
    '.v2 .hero .vtitle{font-size:34px;letter-spacing:-.03em}.v2 .hkick{font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:color-mix(in srgb,var(--hc) 70%,var(--tx))}',
    '.v2 .hmark{position:absolute;right:20px;top:50%;transform:translateY(-50%);font-size:110px;font-weight:900;letter-spacing:-.05em;line-height:1;color:var(--hc);opacity:.13;white-space:nowrap;pointer-events:none}',
    '.v2 .htext,.v2 .hero .vtools{position:relative}',
    '.v2 .stools{display:flex;flex-direction:column;gap:2px;padding:8px 10px;border-top:1px solid var(--bd)}',
    '.v2 .slink{display:flex;align-items:center;gap:8px;width:100%;background:none;border:0;border-radius:10px;padding:8px 10px;color:var(--tx2);font-size:13px;font-weight:600;text-align:left;cursor:pointer;text-decoration:none}.v2 .slink:hover{background:var(--s1);color:var(--tx)}',
    '.v2 .slink.hidden{display:none}.v2 .qbtn{color:var(--ac)}',
    '.v2 .sfoot{padding:8px 18px 14px;font-size:10.5px;line-height:1.5;color:var(--mut2);display:flex;flex-direction:column;gap:6px}.v2 .sfoot a{color:var(--mut)}',
    '.v2 .sfoot .ver{color:var(--mut)}.v2 .sfbtns{display:flex;flex-direction:column;margin:0 -10px}.v2 .sfbtns .slink{font-size:12px;padding:5px 10px}.v2 .support{color:var(--ac)!important}',
    '.v2 .sfoot{padding:4px 18px 12px;gap:4px}.v2 .stools{padding:6px 10px}.v2 .snav .chip{padding:7px 10px}.v2 .nh{padding:12px 10px 5px}',
    '.v2 .main{min-width:0;display:flex;flex-direction:column}',
    '.v2 .topbar{position:sticky;top:0;z-index:6;display:flex;align-items:center;gap:10px;padding:14px 28px;background:color-mix(in srgb,var(--bg) 82%,transparent);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid var(--bd)}',
    '.v2 .sbox{flex:1;display:flex;align-items:center;gap:10px;background:var(--s1);border:1px solid var(--bd);border-radius:14px;padding:0 12px;transition:border-color .15s,box-shadow .15s}',
    '.v2 .sbox:focus-within{border-color:var(--ac);box-shadow:0 0 0 3px var(--acA)}.v2 .sicon{font-size:19px;color:var(--mut)}',
    '.v2 .sbox .search{flex:1;background:none!important;border:0!important;box-shadow:none!important;outline:none;color:var(--tx)!important;font-size:15px;padding:12px 0!important;width:auto;min-width:0}',
    '.v2 .sbox kbd{font:600 11px inherit;color:var(--mut);border:1px solid var(--bd2);border-radius:6px;padding:2px 7px}',
    '.v2 .topbar .ghost{background:var(--s1);color:var(--tx);border:1px solid var(--bd);border-radius:12px;padding:11px 14px;font-weight:700}.v2 .topbar .ghost:hover{background:var(--s2);border-color:var(--bd2)}',
    '.v2 .vhead{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;padding:22px 28px 12px}',
    '.v2 .vtitle{margin:0;font-size:26px;font-weight:800;letter-spacing:-.02em;color:var(--tx)}.v2 .status{color:var(--mut);font-size:13px;margin-top:3px;padding:0}',
    '.v2 .vtools{display:flex;align-items:center;gap:12px}.v2 .offtoggle{color:var(--mut);font-size:13px}',
    '.v2 .colbar{padding:0 28px 14px}.v2 .recent{padding:0 28px 14px}',
    '.v2 .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:18px;padding:4px 28px 24px}',
    '.v2 .card{position:relative;border-radius:14px;padding:0 0 12px;gap:6px;overflow:hidden;background:var(--s1);border:1px solid var(--bd)}',
    '.v2 .card:hover{transform:translateY(-4px);border-color:var(--bd2);box-shadow:0 16px 34px #0008}',
    '.v2 .card .row,.v2 .card .title{padding:0 12px}.v2 .card .title{order:2;font-size:13.5px;font-weight:700;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:4px}',
    '.v2 .card .row{order:3;width:100%;box-sizing:border-box}.v2 .card .plat{font-size:10px}',
    '.v2 .grid:not(.pics){grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}',
    '.v2 .card:not(.haspic){padding:14px 0 13px;min-height:92px;justify-content:space-between;background:linear-gradient(135deg,color-mix(in srgb,var(--pc,#888) 15%,var(--s1)) 0%,var(--s1) 62%)}',
    '.v2 .card:not(.haspic)::before{content:"";position:absolute;left:0;top:12px;bottom:12px;width:3px;border-radius:0 3px 3px 0;background:var(--pc,#888)}',
    '.v2 .card:not(.haspic) .title{order:1;font-size:14.5px;-webkit-line-clamp:3;margin:0}.v2 .card:not(.haspic) .row{order:2}',
    '.v2 .card:not(.haspic):hover{transform:translateY(-3px)}',
    '.v2 .card.haspic .pv{aspect-ratio:3/4;border-bottom:0}.v2 .card.haspic .pv img{object-position:100% 50%}',
    '.v2 .card.haspic .pv::before{content:"";position:absolute;inset:auto 0 0 0;height:40%;background:linear-gradient(transparent,#0006);z-index:1;pointer-events:none}',
    '.hbtog{display:flex;gap:3px;margin:0 16px 6px;padding:3px;background:var(--s1);border:1px solid var(--bd);border-radius:11px}',
    '.hbseg{flex:1;border:0;background:none;color:var(--mut);font:inherit;font-size:12.5px;font-weight:700;padding:7px 0;border-radius:8px;cursor:pointer;transition:.14s}',
    '.hbseg:hover{color:var(--tx)}.hbseg.on{background:var(--ac);color:var(--onac)}',
    '.hbmode .hbseg.on{background:#7c5cff;color:#fff}',
    '.v2 .hbdot{width:10px;height:10px;border-radius:50%;margin:0 3px}',
    '.hbnote{font-size:11px;line-height:1.45;color:var(--mut2);padding:12px 10px}',
    '.hbtools{display:flex;gap:6px;flex-wrap:wrap}.hbtools.hidden{display:none}',
    '.hbsel{background:var(--s1);color:var(--tx);border:1px solid var(--bd);border-radius:9px;padding:6px 8px;font:inherit;font-size:12.5px}',
    '.hbcard{gap:6px}.hbi{display:flex;align-items:center;justify-content:center;align-self:stretch;height:96px;border-radius:9px;background:#0003;overflow:hidden}',
    '.hbi img{max-width:92%;max-height:86px;object-fit:contain}.hbi img.px,.hbbig img.px{image-rendering:pixelated;width:72px;height:72px;object-fit:contain}',
    '.hbnoimg{font-size:34px;opacity:.6}.hba{font-size:11.5px;color:var(--mut);margin-top:-4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}',
    '.hbrank{font-size:11px;font-weight:800;color:var(--mut)}',
    '.v2 .hbcard>*{order:0!important}.v2 .hbcard .hba{margin-top:-4px;padding:0 12px;box-sizing:border-box}.v2 .hbcard .row{margin-bottom:10px}',
    '.hbcover{padding:14px 20px 0;text-align:center}',
    '.hbbox{max-width:100%;max-height:56vh;border-radius:6px;box-shadow:0 10px 30px rgba(0,0,0,.45);cursor:pointer;display:block;margin:0 auto}',
    '.hbwait{padding:70px 10px;opacity:.7;border:1px dashed rgba(127,127,127,.4);border-radius:8px}',
    '.hbinfo{display:flex;gap:18px;padding:16px 20px;overflow:auto;flex:1;min-height:0}',
    '.hbbig{flex:none;width:180px;height:150px;display:flex;align-items:center;justify-content:center;background:#0003;border-radius:12px}.hbbig img{max-width:160px;max-height:130px}.hbbig img.px{width:128px;height:128px}',
    '.hbtext{flex:1;min-width:0}.hbmeta{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}.hbmeta span{font-size:11.5px;font-weight:700;background:var(--s2);color:var(--tx2);padding:3px 8px;border-radius:6px}',
    '.hbdesc{white-space:pre-line;font-size:13.5px;line-height:1.55;color:var(--tx2);margin:0}',
    '@media (max-width:760px){.hbtog{margin:0 10px 6px}.hbinfo{flex-direction:column;padding:12px}.hbbig{width:auto}.hbi{height:72px}.hbnote{display:none}}',
    '.v2 .more{margin:0 auto 30px}',
    '.v2 .empty{grid-column:1/-1}',
    '@media (max-width:760px){' +
      '.cg.v2{display:block}' +
      '.v2 .side{position:static;height:auto;border-right:0;border-bottom:1px solid var(--bd);overflow:visible}' +
      '.v2 .brand{padding:10px 12px 6px}.v2 .brand .tag{display:none}.v2 .brand .logo{width:30px;height:30px}' +
      '.v2 .snav{flex-direction:row;overflow-x:auto;overflow-y:hidden;padding:4px 10px 8px;gap:6px;scrollbar-width:none;flex:none}.v2 .snav::-webkit-scrollbar{display:none}' +
      '.v2 .nh,.v2 .famh,.v2 .stools,.v2 .sfoot{display:none}.v2 .fam,.v2 .crow{display:contents}' +
      '.v2 .hero{margin:10px 10px 8px;padding:16px}.v2 .hero .vtitle{font-size:22px}.v2 .hmark{font-size:60px}' +
      '.v2 .snav .chip{width:auto;flex:none;height:34px;box-sizing:border-box;padding:0 12px;border:1px solid var(--bd);border-radius:999px;font-size:12.5px;background:var(--s1)}.v2 .snav .chip .nl{flex:none}' +
      '.v2 .snav .chip.on{box-shadow:none;background:var(--ac);color:var(--onac);border-color:var(--ac)}.v2 .snav .chip .nc{display:none}' +
      '.v2 .snav select.more{display:block;flex:none}' +
      '.v2 .topbar{padding:8px 10px;gap:6px}.v2 .topbar .ghost{padding:9px 10px}.v2 .topbar .ghost .lbl{display:none}.v2 .sbox kbd{display:none}' +
      '.v2 .vhead{padding:12px 12px 8px}.v2 .vtitle{font-size:20px}.v2 .vtools .offtoggle{font-size:11px}' +
      '.v2 .grid{grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;padding:4px 10px 20px}.v2 .colbar,.v2 .recent{padding-left:10px;padding-right:10px}' +
    '}',
  ].join('\n');
})();
