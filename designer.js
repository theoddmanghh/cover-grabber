/* Cover Grabber — "Make a cover": build hybrid / meme covers.
   - Pick the physical CASE you own (DVD, Blu-ray, DS, 3DS, Switch…) separately from
     the console LOOK, so a Wii-style cover can go in a PS3 Blu-ray case.
   - Cut logos off real covers (✂) and reuse them from "My logos".
   Console looks are drawn from scratch; no official logos are bundled. */
(function () {
  if ((window.top !== window && !window.__CG_STANDALONE) || window.__cgDesigner) return;

  var DPI = 300, MM = DPI / 25.4;
  // Full-wrap insert sizes (width x height incl. spine), in mm. "approx" = check with a test print.
  var CASES = [
    { key: 'dvd',     name: 'DVD case',              hint: 'Wii, Xbox 360, GameCube, original Xbox', w: 273, h: 183, spine: 14, top: true },
    { key: 'bluray',  name: 'Blu-ray case',          hint: 'PS3, PS4, PS5, Xbox One, Series X',  w: 269, h: 148, spine: 12, top: true },
    { key: '3ds',     name: '3DS case',              hint: 'Nintendo 3DS (approx.)',               w: 259, h: 125, spine: 11, top: true },
    { key: 'ds',      name: 'DS case',               hint: 'Nintendo DS / DS Lite (approx.)',      w: 259, h: 125, spine: 13, top: true },
    { key: 'switch',  name: 'Switch case',           hint: 'Nintendo Switch (approx.)',            w: 215, h: 166, spine: 11, top: true },
    { key: 'wiiu',    name: 'Wii U case',            hint: 'Nintendo Wii U (approx.)',             w: 272, h: 170, spine: 14, top: true },
    { key: 'uhd',     name: '4K UHD case',           hint: 'Black 4K Blu-ray case',                w: 270, h: 148, spine: 13, top: true },
    { key: 'dvdslim', name: 'Slim DVD case (7 mm)',  hint: 'Thin DVD case',                        w: 266, h: 183, spine: 7 },
    { key: 'dvdthick',name: 'Thick DVD case (22 mm)',hint: 'Multi-disc DVD case',                  w: 281, h: 183, spine: 22 },
    { key: 'brslim',  name: 'Slim Blu-ray (8 mm)',   hint: 'Thin Blu-ray case',                    w: 262, h: 148, spine: 8 },
    { key: 'br15',    name: 'Blu-ray 15 mm case',    hint: '2-disc Blu-ray',                       w: 271, h: 148, spine: 15 },
    { key: 'jewel',   name: 'CD jewel case (front)', hint: 'PS1, Dreamcast, Saturn, PC CD',        w: 120, h: 120, spine: 0, frontOnly: true },
    { key: 'jewelb',  name: 'CD jewel case (back tray)', hint: 'Back insert with spines',          w: 151, h: 118, spine: 0, frontOnly: true },
    { key: 'a4',      name: 'A4 poster',             hint: 'Print as a poster',                    w: 210, h: 297, spine: 0, frontOnly: true },
    { key: 'disc',    name: 'Disc label (CD/DVD/Blu-ray)', hint: '120 mm round label for the disc itself', w: 120, h: 120, spine: 0, frontOnly: true, disc: true, top: true },
    { key: 'square',  name: 'Square (social post)',  hint: 'For sharing online',                   w: 120, h: 120, spine: 0, frontOnly: true }
  ];
  /* ---------- printing at real size ----------
     The cover is laid out in millimetres on a print-only page (A4/Letter, landscape for wide covers),
     so with Scale = 100% / Actual size it comes out exactly the size of the case insert. */
  var CONSOLE_CASE = { wii: 'dvd', x360: 'dvd', gc: 'dvd', ps2: 'dvd', xbox: 'dvd', wiiu: 'wiiu', xone: 'bluray', xsx: 'bluray', ps3: 'bluray', ps4: 'bluray', ps5: 'bluray',
    '3ds': '3ds', ds: 'ds', sw: 'switch', sw2: 'switch', ps1: 'jewel', sat: 'jewel', dc: 'jewel', scd: 'jewel', '3do': 'jewel', cdi: 'jewel', pc: 'dvd' };
  var PRINT_CASES = CASES.filter(function (c) { return c.key !== 'square'; });
  // Which consoles use each case, built from the same table printing uses, so the two never disagree.
  var CONSOLE_NAMES = { wii: 'Wii', x360: 'Xbox 360', gc: 'GameCube', ps2: 'PS2', xbox: 'Xbox', pc: 'PC', wiiu: 'Wii U', xone: 'Xbox One', xsx: 'Series X|S',
    ps3: 'PS3', ps4: 'PS4', ps5: 'PS5', '3ds': '3DS', ds: 'DS', sw: 'Switch', sw2: 'Switch 2', ps1: 'PS1', sat: 'Saturn', dc: 'Dreamcast', scd: 'Sega CD', '3do': '3DO', cdi: 'CD-i' };
  function consolesFor(caseKey) {
    var out = [];
    for (var k in CONSOLE_CASE) if (CONSOLE_CASE[k] === caseKey && CONSOLE_NAMES[k]) out.push({ key: k, name: CONSOLE_NAMES[k] });
    return out;
  }
  function consoleColor(k) { try { return window.__cgLib ? window.__cgLib.color(k) : '#555'; } catch (e) { return '#555'; } }
  function usesText(c) { var u = consolesFor(c.key); return u.length ? u.map(function (x) { return x.name; }).join(', ') : ''; }
  // Pick the case whose shape is closest to the picture (stops wide covers printing on the wrong size).
  function caseForImage(ratio, preferKey) {
    var pref = CASES.find(function (c) { return c.key === preferKey; });
    if (pref && Math.abs(pref.w / pref.h - ratio) / ratio < 0.07) return pref.key;
    var best = null, bd = 1e9;
    PRINT_CASES.forEach(function (c) { if (c.disc) return; var d = Math.abs(c.w / c.h - ratio); if (d < bd) { bd = d; best = c; } });
    return best ? best.key : (preferKey || 'dvd');
  }
  // A round disc sticker (117 mm, 41 mm centre hole) from the cover's front art, with thin cut circles.
  function discLabel(src, s) {
    return loadImg(src).then(function (im) {
      var D = 1382, c = document.createElement('canvas'); c.width = c.height = D; // 300 dpi
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, D, D);
      var sx = im.naturalWidth * s.x0, sw = im.naturalWidth * (s.x1 - s.x0), sh = im.naturalHeight;
      var k = Math.max(D / sw, D / sh), dw = sw * k, dh = sh * k;
      x.save(); x.beginPath(); x.arc(D / 2, D / 2, D / 2 - 2, 0, Math.PI * 2); x.clip();
      x.drawImage(im, sx, 0, sw, sh, (D - dw) / 2, (D - dh) / 2, dw, dh); x.restore();
      var hole = D * 41 / 117 / 2;
      x.fillStyle = '#fff'; x.beginPath(); x.arc(D / 2, D / 2, hole, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#999'; x.lineWidth = 2;
      x.beginPath(); x.arc(D / 2, D / 2, D / 2 - 2, 0, Math.PI * 2); x.stroke();
      x.beginPath(); x.arc(D / 2, D / 2, hole, 0, Math.PI * 2); x.stroke();
      return new Promise(function (r) { c.toBlob(function (b) { r(URL.createObjectURL(b)); }, 'image/jpeg', 0.95); });
    });
  }
  function printDialog(src, opts) {
    opts = opts || {};
    var css = document.getElementById('cg-pd-css');
    if (!css) {
      css = document.createElement('style'); css.id = 'cg-pd-css'; css.setAttribute('data-cg', '1');
      css.textContent = '.cg-pd{position:fixed;inset:0;z-index:2147483600;background:rgba(8,6,14,.72);display:flex;align-items:center;justify-content:center;padding:14px;font:14px/1.45 "Segoe UI",system-ui,sans-serif}' +
        '.cg-pd-box{background:#1b1824;color:#f2f0f7;border:1px solid #3a3450;border-radius:14px;max-width:440px;width:100%;padding:18px;box-shadow:0 20px 60px #0008}' +
        '.cg-pd h3{margin:0 0 10px;font-size:18px}.cg-pd img.pv{display:block;width:auto!important;height:auto!important;max-width:100%;max-height:160px;object-fit:contain;margin:0 auto 12px;border-radius:6px;background:#fff}' +
        '.cg-pd select{width:100%;padding:9px;border-radius:9px;border:1px solid #4a4360;background:#262236;color:#fff;font-size:14px}' +
        '.cg-pd .sz{margin:8px 0;color:#ffd23f;font-weight:600}.cg-pd label.ck{display:flex;gap:8px;align-items:center;margin:8px 0}' +
        '.cg-pd .tip{background:#262236;border-radius:9px;padding:10px;font-size:12.5px;color:#cfc9e0;margin:10px 0}' +
        '.cg-pd .row{display:flex;gap:10px;justify-content:flex-end;margin-top:12px}' +
        '.cg-pd button{border:0;border-radius:10px;padding:10px 16px;font-weight:700;font-size:14px;cursor:pointer}' +
        '.cg-pd .go{background:linear-gradient(90deg,#ffcf1f,#ffb703);color:#1d1a24}.cg-pd .no{background:#2e2940;color:#eee}' +
        '.cg-pd-box{max-height:calc(100vh - 28px);overflow:auto}.cg-pd canvas.pg{display:block;margin:0 auto 10px;border-radius:4px;max-width:100%}' +
        '.cg-pd .own label.ck{flex-wrap:wrap;gap:6px}.cg-pd .warn{color:#ff9db0;font-size:12.5px;margin:4px 0}.cg-pd .meas{background:#262236;border-radius:9px;padding:9px;font-size:12.5px;margin:6px 0}.cg-pd .calinfo{color:#7fe0a8;font-size:12.5px;margin:2px 0}';
      (document.head || document.documentElement).appendChild(css);
    }
    var wrap = document.createElement('div'); wrap.className = 'cg-pd'; wrap.setAttribute('data-cg', '1');
    var box = document.createElement('div'); box.className = 'cg-pd-box'; wrap.appendChild(box);
    box.innerHTML = '<h3>🖨 Print at real size</h3>';
    var pv = new Image(); pv.className = 'pv'; pv.src = src; box.appendChild(pv);
    var sel = null, sz = document.createElement('div'); sz.className = 'sz';
    var cur = { w: opts.wmm, h: opts.hmm, key: opts.caseKey };
    var adj = 100; try { adj = parseFloat(localStorage.getItem('cg_print_scale')) || 100; } catch (e) { }
    var frontOnly = !!opts.srcIsFront;
    function spineOf() { var c = CASES.find(function (x) { return x.key === cur.key; }); return c && !c.frontOnly ? c.spine : 0; }
    var part = 'whole'; // whole · front · spine · disc
    function outSize() {
      var w = cur.w, h = cur.h, sp = spineOf();
      if (part === 'disc') { w = 117; h = 117; }
      else if (part === 'spine' && sp) w = sp;
      else if (frontOnly && sp) w = Math.round((w - sp) / 2 * 10) / 10;
      return { w: Math.round(w * adj / 100 * 10) / 10, h: Math.round(h * adj / 100 * 10) / 10 };
    }
    // the slice of the picture that gets printed, as fractions of its width
    function slice() {
      var sp = spineOf(), back = sp ? (cur.w - sp) / 2 / cur.w : 0;
      if (opts.srcIsFront || !sp) return { x0: 0, x1: 1 };
      if (part === 'spine') return { x0: back, x1: back + sp / cur.w };
      if (part === 'disc' || frontOnly) return { x0: back + sp / cur.w, x1: 1 };
      return { x0: 0, x1: 1 };
    }
    var qWarn = document.createElement('div'); qWarn.className = 'warn';
    var origW = 0; // the full picture's width (the preview can change to show just the spine or the disc)
    // show what will actually print: the whole cover, just the spine strip, or the round disc label
    var pvToken = 0;
    function updatePreview() {
      var t = ++pvToken;
      if (part === 'disc') discLabel(src, slice()).then(function (u) { if (t === pvToken) pv.src = u; });
      else if (part === 'spine') loadImg(src).then(function (im) {
        var s = slice(), c = document.createElement('canvas'), sw = Math.max(1, Math.round(im.naturalWidth * (s.x1 - s.x0)));
        c.width = sw; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, Math.round(im.naturalWidth * s.x0), 0, sw, im.naturalHeight, 0, 0, sw, im.naturalHeight);
        if (t === pvToken) pv.src = c.toDataURL('image/jpeg', 0.9);
      });
      else if (pv.src !== src) pv.src = src;
    }
    function show() {
      var o = outSize();
      sz.textContent = 'Prints at ' + o.w + ' × ' + o.h + ' mm (' + Math.round(o.w) / 10 + ' × ' + Math.round(o.h) / 10 + ' cm)' + (adj !== 100 ? ' · adjusted ' + adj + '%' : '');
      if (foRow) foRow.style.display = spineOf() && part !== 'spine' && part !== 'disc' ? '' : 'none';
      // quality check: how many pixels per inch the picture has at this size
      if (origW) {
        var s = slice(), px = origW * (s.x1 - s.x0), dpi = Math.round(px / (o.w / 25.4));
        qWarn.textContent = dpi < 120 ? '⚠ This picture is low resolution for this size (about ' + dpi + ' dpi), so it will print noticeably blurry.'
          : dpi < 200 ? 'ℹ This picture is about ' + dpi + ' dpi at this size: fine for most people, slightly soft up close.' : '';
        qWarn.style.color = dpi < 120 ? '#ff9db0' : '#cfc9e0';
      }
    }
    pv.addEventListener('load', function () { if (!origW) { origW = pv.naturalWidth; show(); } });
    var foRow = null;
    if (!opts.fixed) {
      var lab = document.createElement('div'); lab.textContent = 'Case size'; lab.style.margin = '0 0 4px'; box.appendChild(lab);
      sel = document.createElement('select');
      PRINT_CASES.forEach(function (c) { var o = document.createElement('option'); o.value = c.key; o.textContent = c.name + (usesText(c) ? ' (' + usesText(c) + ')' : '') + ' — ' + c.w + '×' + c.h + ' mm'; sel.appendChild(o); });
      box.appendChild(sel);
      var pick = function (k) { var c = CASES.find(function (x) { return x.key === k; }) || CASES[0]; sel.value = c.key; cur = { w: c.w, h: c.h, key: c.key }; show(); };
      pick(opts.caseKey || 'dvd');
      sel.onchange = function () { pick(sel.value); };
      var autoPicked = false;
      pv.onload = function () { if (pv.naturalWidth && !opts.srcIsFront && !autoPicked) { autoPicked = true; pick(caseForImage(pv.naturalWidth / pv.naturalHeight, opts.caseKey)); } };
    } else show();
    box.appendChild(sz);
    foRow = document.createElement('label'); foRow.className = 'ck';
    var fo = document.createElement('input'); fo.type = 'checkbox'; foRow.appendChild(fo); foRow.appendChild(document.createTextNode('Front only (no spine or back)'));
    fo.onchange = function () { frontOnly = fo.checked; show(); };
    if (opts.srcIsFront) { fo.checked = true; foRow.style.display = 'none'; }
    box.appendChild(foRow);
    // what to print: the whole cover, or just one part of it
    var partRow = document.createElement('div'); partRow.style.margin = '6px 0';
    var partSel = document.createElement('select');
    [['whole', 'Whole cover'], ['spine', 'Spine only (a strip for the shelf)'], ['disc', 'Disc label (round sticker, 117 mm)']].forEach(function (x) { var o = document.createElement('option'); o.value = x[0]; o.textContent = x[1]; partSel.appendChild(o); });
    partSel.onchange = function () { part = partSel.value; show(); updatePreview(); };
    var plab = document.createElement('div'); plab.textContent = 'Print'; plab.style.margin = '0 0 4px';
    partRow.appendChild(plab); partRow.appendChild(partSel); box.appendChild(partRow);
    if (opts.srcIsFront) partSel.removeChild(partSel.options[1]); // no spine in a front-only picture
    box.appendChild(qWarn);
    var winPrint = typeof window.cgPrintImage === 'function';
    var ownPrint = typeof window.cgPrintPlaced === 'function' && typeof window.cgPrinters === 'function';
    var hasPdf = typeof window.cgOpenPdf === 'function';
    var mode = ownPrint ? lsGet('cg_print_mode2', hasPdf ? 'pdf' : 'own') : 'pdf';
    var useOwn = ownPrint && mode === 'own';
    var paper = 'a4'; try { paper = localStorage.getItem('cg_paper') || (/^en-(US|CA)/.test(navigator.language || '') ? 'letter' : 'a4'); } catch (e) { }
    var prow = null;
    {
      prow = document.createElement('label'); prow.className = 'ck'; prow.appendChild(document.createTextNode('Paper'));
      var ps = document.createElement('select'); ps.style.cssText = 'width:auto;padding:6px';
      [['a4', 'A4'], ['letter', 'Letter (US)']].forEach(function (p) { var op = document.createElement('option'); op.value = p[0]; op.textContent = p[1]; ps.appendChild(op); });
      ps.value = paper; ps.onchange = function () { paper = ps.value; try { localStorage.setItem('cg_paper', paper); } catch (e) { } };
      prow.appendChild(ps); box.appendChild(prow);
    }
    var arow = document.createElement('label'); arow.className = 'ck';
    arow.appendChild(document.createTextNode('Printer adjust'));
    var ai = document.createElement('input'); ai.type = 'number'; ai.min = '80'; ai.max = '120'; ai.step = '0.5'; ai.value = adj;
    ai.style.cssText = 'width:76px;padding:6px;border-radius:8px;border:1px solid #4a4360;background:#262236;color:#fff';
    ai.oninput = function () { var v = parseFloat(ai.value); if (v >= 80 && v <= 120) { adj = v; try { localStorage.setItem('cg_print_scale', String(v)); } catch (e) { } show(); } };
    arow.appendChild(ai); arow.appendChild(document.createTextNode('%'));
    var test = document.createElement('button'); test.className = 'no tst'; test.textContent = '📏 Size test'; test.style.cssText = 'margin-left:auto;padding:7px 11px;font-size:12.5px';
    test.title = 'Prints a 10 cm square so you can check your printer';
    test.onclick = function () { if (useOwn && own) { own.sizeTest(); return; } var v = Math.round(100 * adj) / 100; printExact(testSquare(), v, v, { title: 'Size test', paper: paper, mode: mode }).catch(function (e) { toast('Could not print: ' + e.message); }); };
    arow.appendChild(test);
    box.appendChild(arow);
    // 🎯 Alignment test for the PDF method (works with any printer / PDF app)
    var pal = document.createElement('div'); pal.className = 'pal';
    var pat = document.createElement('button'); pat.className = 'no tst'; pat.textContent = '🎯 Alignment test'; pat.style.cssText = 'padding:7px 11px;font-size:12.5px';
    var pinfo = document.createElement('span'); pinfo.style.cssText = 'font-size:12px;color:#cfc9e0;margin-left:8px';
    var pmeas = document.createElement('div'); pmeas.className = 'meas'; pmeas.style.display = 'none';
    pmeas.innerHTML = '<div style="margin-bottom:6px">On the test sheet, measure from the <b>edge of the paper</b> to each line, in <b>mm</b>:</div>';
    var pin = ['Left', 'Right', 'Top', 'Bottom'].map(function (n) { var i = document.createElement('input'); i.type = 'number'; i.step = '0.5'; i.style.cssText = 'width:56px;padding:5px;border-radius:7px;border:1px solid #4a4360;background:#262236;color:#fff'; return [n, i]; });
    var prr = document.createElement('div'); prr.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;align-items:center';
    pin.forEach(function (p) { prr.appendChild(document.createTextNode(p[0])); prr.appendChild(p[1]); });
    var pfix = document.createElement('button'); pfix.className = 'go'; pfix.textContent = 'Fix it'; pfix.style.cssText = 'padding:6px 12px;font-size:13px'; prr.appendChild(pfix);
    pmeas.appendChild(prr);
    var preset = document.createElement('a'); preset.href = '#'; preset.textContent = 'Reset'; preset.style.cssText = 'color:#ffd23f;margin-left:6px;font-size:12px';
    function testPaper() { var P = PAPERS[paper] || PAPERS.a4; return { paperW: P[1] / 72 * 25.4, paperH: P[0] / 72 * 25.4 }; } // landscape, like most covers
    function pdfCalInfo() {
      var c = lsGet(pdfCalKey(paper), null);
      pinfo.textContent = c ? '✔ Corrected for this printer (' + Math.round(c.sx * 1000) / 10 + '%, shift ' + Math.round(c.ox * 10) / 10 + ' / ' + Math.round(c.oy * 10) / 10 + ' mm)' : 'Only needed if the print comes out the wrong size or off-centre';
      if (c) pinfo.appendChild(preset);
    }
    preset.onclick = function (e) { e.preventDefault(); try { localStorage.removeItem(pdfCalKey(paper)); } catch (x) { } pdfCalInfo(); toast('Correction reset'); };
    pat.onclick = function () {
      var T = testPaper();
      printExact(alignmentPage(T), T.paperW, T.paperH, { title: 'Alignment test', paper: paper, mode: 'pdf', raw: true })
        .then(function () { pmeas.style.display = ''; }, function (e) { toast('Could not print: ' + (e && e.message || e)); });
    };
    pfix.onclick = function () {
      var v = pin.map(function (p) { return parseFloat(p[1].value); }), L = v[0], R = v[1], Tt = v[2], B = v[3], T = testPaper();
      var c = lsGet(pdfCalKey(paper), null) || { sx: 1, ox: 0, sy: 1, oy: 0 }, hx = L >= 0 && R >= 0, hy = Tt >= 0 && B >= 0;
      if (!hx && !hy) return toast('Type in at least Left + Right (or Top + Bottom)');
      if (hx) { var sx = (T.paperW - R - L) / (T.paperW - 40); if (!(sx > 0.5 && sx < 1.5)) return toast('Those numbers don\'t look right (mm from the paper edge, e.g. 20)'); c.sx = sx; c.ox = L - 20 * sx; }
      if (hy) { var sy = (T.paperH - B - Tt) / (T.paperH - 40); if (!(sy > 0.5 && sy < 1.5)) return toast('Those numbers don\'t look right (mm from the paper edge, e.g. 20)'); c.sy = sy; c.oy = Tt - 20 * sy; }
      if (hx && !hy) { c.sy = c.sx; c.oy = 0; }
      lsSet(pdfCalKey(paper), c); pdfCalInfo(); pmeas.style.display = 'none';
      toast('Fixed ✔ Every PDF from now on is made to come out the right size on this printer');
    };
    pal.appendChild(pat); pal.appendChild(pinfo); pal.appendChild(pmeas);
    pal.style.margin = '6px 0';
    box.appendChild(pal);
    pdfCalInfo();
    if (prow) prow.querySelector('select').addEventListener('change', pdfCalInfo);
    show();
    var ck = document.createElement('label'); ck.className = 'ck';
    var cb = document.createElement('input'); cb.type = 'checkbox';
    try { cb.checked = localStorage.getItem('cg_marks') !== '0'; } catch (e) { cb.checked = true; }
    cb.onchange = function () { try { localStorage.setItem('cg_marks', cb.checked ? '1' : '0'); } catch (e) { } }; ck.appendChild(cb); ck.appendChild(document.createTextNode('Corner cut marks (PDF)'));
    box.appendChild(ck);
    var bk = document.createElement('label'); bk.className = 'ck';
    var bcb = document.createElement('input'); bcb.type = 'checkbox'; bcb.checked = lsGet('cg_bleed', false);
    bcb.onchange = function () { lsSet('cg_bleed', bcb.checked); };
    bk.appendChild(bcb); bk.appendChild(document.createTextNode('3 mm bleed: extra picture past the cut marks, so a slightly crooked cut leaves no white edge (PDF)'));
    box.appendChild(bk);
    var tip = document.createElement('div'); tip.className = 'tip';
    tip.innerHTML = (winPrint
      ? 'Opens the normal Windows print window. The cover is drawn onto the paper at exactly this size, so nothing can stretch it. '
      : 'Makes an exact-size PDF. If your print screen has a <b>Scale</b> option, pick <b>Actual size</b> / <b>100%</b>. ') +
      'Still a bit off? Print the <b>Size test</b>. If the square isn\'t 100 mm, set Printer adjust to <b>10000 ÷ what you measured</b> (e.g. 103 mm → 97%).';
    box.appendChild(tip);
    var own = null;
    if (ownPrint) own = buildOwnPrint();
    var row = document.createElement('div'); row.className = 'row';
    var no = document.createElement('button'); no.className = 'no'; no.textContent = 'Cancel';
    var go = document.createElement('button'); go.className = 'go'; go.textContent = '🖨 Print';
    row.appendChild(no); row.appendChild(go); box.appendChild(row);
    function close() { wrap.remove(); }
    no.onclick = close; wrap.onclick = function (e) { if (e.target === wrap) close(); };
    go.onclick = async function () {
      var o = outSize();
      if (part === 'disc') {
        close();
        try { await printExact(await discLabel(src, slice()), 117, 117, { title: (opts.title || 'Game') + ' disc label', paper: paper, marks: false, mode: 'pdf' }); }
        catch (e) { toast('Could not print: ' + (e && e.message || e)); }
        return;
      }
      if (useOwn && own && part === 'whole') { own.print(); return; }
      close();
      var s = slice(), whole = s.x0 === 0 && s.x1 === 1;
      printExact(src, o.w, o.h, { frac: whole ? 1 : s, title: opts.title + (part === 'spine' ? ' spine' : ''), paper: paper, marks: cb.checked, bleed: bcb.checked, mode: part === 'spine' ? 'pdf' : mode })
        .then(function () { if (opts.onPrinted) opts.onPrinted(); })
        .catch(function (e) { toast('Could not print: ' + (e && e.message || e)); });
    };
    function buildOwnPrint() {
      var sec = document.createElement('div'); sec.className = 'own';
      box.insertBefore(sec, tip);
      var cv = document.createElement('canvas'); cv.className = 'pg';
      var pr = document.createElement('select');
      var st = { page: null, name: '', centre: lsGet('cg_print_centre', 'paper'), keepInside: lsGet('cg_print_keep', true), turn: 'auto', dx: 0, dy: 0, copies: 1 };
      var warn = document.createElement('div'); warn.className = 'warn';
      function nudgeKey() { return 'cg_nudge_' + st.name; }
      function calKey() { return 'cg_cal_' + st.name; }
      // Printer correction from the alignment test: what lands on paper = o + s × what we send (mm).
      st.cal = { sx: 1, ox: 0, sy: 1, oy: 0 };
      function fix(x, y, w, h) { var c = st.cal; return { x: (x - c.ox) / c.sx, y: (y - c.oy) / c.sy, w: w / c.sx, h: h / c.sy }; }
      function row(label, els) { var r = document.createElement('label'); r.className = 'ck'; if (label) r.appendChild(document.createTextNode(label)); els.forEach(function (e) { r.appendChild(e); }); sec.appendChild(r); return r; }
      function num(v, step, w) { var i = document.createElement('input'); i.type = 'number'; i.step = step; i.value = v; i.style.cssText = 'width:' + (w || 62) + 'px;padding:5px;border-radius:7px;border:1px solid #4a4360;background:#262236;color:#fff'; return i; }
      function pick(opts, v) { var s2 = document.createElement('select'); s2.style.cssText = 'width:auto;padding:5px'; opts.forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; s2.appendChild(op); }); s2.value = v; return s2; }
      sec.appendChild(cv);
      row('Printer', [pr]); pr.style.cssText = 'flex:1;min-width:0;width:auto;padding:6px';
      var cs = pick([['paper', 'Centre on the paper'], ['area', 'Centre in the printable area']], st.centre);
      row('Position', [cs]);
      var ki = document.createElement('input'); ki.type = 'checkbox'; ki.checked = st.keepInside;
      row('', [ki, document.createTextNode('Never go off the edge (shrinks slightly only if it can\'t fit)')]);
      var tu = pick([['auto', 'Turn automatically'], ['no', 'Don\'t turn'], ['yes', 'Turn 90°']], 'auto');
      var cp = num(1, 1, 52); cp.min = 1; cp.max = 50;
      row('', [tu, document.createTextNode('Copies'), cp]);
      var dxI = num(0, 0.5), dyI = num(0, 0.5);
      row('Shift', [document.createTextNode('→'), dxI, document.createTextNode('mm   ↓'), dyI, document.createTextNode('mm')]);
      var at = document.createElement('button'); at.className = 'no tst'; at.textContent = '🎯 Alignment test'; at.style.cssText = 'padding:7px 11px;font-size:12.5px';
      var hint = document.createElement('span'); hint.style.cssText = 'font-size:12px;color:#cfc9e0'; hint.textContent = 'Fixes a printer that prints too small, too big or off to one side';
      row('', [at, hint]);
      var calInfo = document.createElement('div'); calInfo.className = 'calinfo'; sec.appendChild(calInfo);
      var calReset = document.createElement('a'); calReset.href = '#'; calReset.textContent = 'Reset'; calReset.style.cssText = 'color:#ffd23f;margin-left:6px';
      var meas = document.createElement('div'); meas.className = 'meas'; meas.style.display = 'none';
      meas.innerHTML = '<div style="margin-bottom:6px">On the test sheet, measure from the <b>edge of the paper</b> to each line, in <b>mm</b>:</div>';
      var mL = num('', 0.5, 56), mR = num('', 0.5, 56), mT = num('', 0.5, 56), mB = num('', 0.5, 56);
      var mrow = document.createElement('div'); mrow.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;align-items:center';
      [['Left', mL], ['Right', mR], ['Top', mT], ['Bottom', mB]].forEach(function (p) { mrow.appendChild(document.createTextNode(p[0])); mrow.appendChild(p[1]); });
      var ap = document.createElement('button'); ap.className = 'go'; ap.textContent = 'Fix it'; ap.style.cssText = 'padding:6px 12px;font-size:13px';
      mrow.appendChild(ap); meas.appendChild(mrow); sec.appendChild(meas);
      sec.appendChild(warn);
      var swap = document.createElement('label'); swap.className = 'ck swap';
      var ms = pick((hasPdf ? [['pdf', 'Exact-size PDF (recommended)']] : []).concat([['own', 'Cover Grabber print screen'], ['win', 'Windows print window']]), mode);
      swap.appendChild(document.createTextNode('How to print')); swap.appendChild(ms);
      sec.insertBefore(swap, sec.firstChild);
      tip.dataset.win = tip.innerHTML;
      function modeUI() {
        Array.prototype.forEach.call(sec.children, function (e) { if (e !== swap) e.style.display = useOwn ? '' : 'none'; });
        if (useOwn) meas.style.display = meas.dataset.on ? '' : 'none';
        pv.style.display = useOwn ? 'none' : '';
        if (prow) prow.style.display = mode === 'pdf' ? '' : 'none';
        pal.style.display = mode === 'pdf' ? '' : 'none';
        tip.innerHTML = mode === 'own' ? 'Cover Grabber prints this itself: the preview shows where it lands on the paper (dashed line = what your printer can reach). If it comes out the wrong size or off to one side, do the 🎯 Alignment test once.'
          : mode === 'pdf' ? 'Makes an <b>exact-size PDF</b> and opens it in your PDF app. Print it from there with <b>Scale: Actual size / 100%</b> (not "Fit"). The PDF is also kept in <b>Downloads\\Game Covers\\Print</b>.'
          : 'Opens the normal Windows print window and draws the cover at exactly this size.';
        draw2();
      }
      ms.onchange = function () { mode = ms.value; useOwn = mode === 'own'; lsSet('cg_print_mode2', mode); modeUI(); if (!useOwn) show(); };
      function size() { var o = outSize(); return { w: o.w, h: o.h }; }
      function place() { var z = size(); return st.page ? placeOn(st.page, z.w, z.h, st) : null; }
      function draw2() {
        if (!useOwn) return;
        var p = st.page, W = 380;
        if (!p) { cv.width = W; cv.height = 120; var c0 = cv.getContext('2d'); c0.fillStyle = '#262236'; c0.fillRect(0, 0, W, 120); c0.fillStyle = '#cfc9e0'; c0.font = '13px Segoe UI, Arial'; c0.fillText(st.err || 'Reading the printer…', 12, 62); return; }
        var k = Math.min(W / p.paperW, 280 / p.paperH), cw = Math.round(p.paperW * k), ch = Math.round(p.paperH * k);
        cv.width = cw + 2; cv.height = ch + 2;
        var c = cv.getContext('2d');
        c.fillStyle = '#fff'; c.fillRect(1, 1, cw, ch);
        c.setLineDash([4, 3]); c.strokeStyle = '#9a9aa6'; c.lineWidth = 1; c.strokeRect(1 + p.areaX * k, 1 + p.areaY * k, p.areaW * k, p.areaH * k); c.setLineDash([]);
        var q = place();
        c.save(); c.translate(1 + (q.x + q.w / 2) * k, 1 + (q.y + q.h / 2) * k); if (q.rot) c.rotate(Math.PI / 2);
        var dw = (q.rot ? q.h : q.w) * k, dh = (q.rot ? q.w : q.h) * k;
        if (pv.naturalWidth) {
          var fr = (frontOnly && spineOf() && !opts.srcIsFront) ? (cur.w - spineOf()) / 2 / cur.w : 1, sw = pv.naturalWidth * fr;
          c.drawImage(pv, pv.naturalWidth - sw, 0, sw, pv.naturalHeight, -dw / 2, -dh / 2, dw, dh);
        } else { c.fillStyle = '#ffd23f'; c.fillRect(-dw / 2, -dh / 2, dw, dh); }
        c.restore();
        c.strokeStyle = q.clipped ? '#ff4d6d' : '#2fbf71'; c.lineWidth = 2; c.strokeRect(1 + q.x * k, 1 + q.y * k, q.w * k, q.h * k);
        c.strokeStyle = '#bbb'; c.lineWidth = 1; c.strokeRect(0.5, 0.5, cw + 1, ch + 1);
        var msgs = [];
        if (q.clipped) msgs.push('⚠ Part of it is outside what your printer can reach (red box). Tick "Never go off the edge" or use Front only.');
        if (q.scale < 0.999) msgs.push('Shrunk to ' + Math.round(q.scale * 1000) / 10 + '% so nothing goes off the edge.');
        warn.textContent = msgs.join(' ');
        sz.textContent = 'Prints at ' + Math.round(q.w * 10) / 10 + ' × ' + Math.round(q.h * 10) / 10 + ' mm' + (q.rot ? ' (turned)' : '') + ' on ' + Math.round(p.paperW) + ' × ' + Math.round(p.paperH) + ' mm paper' + (adj !== 100 ? ' · adjusted ' + adj + '%' : '');
      }
      function showCal() {
        var c = st.cal, on = Math.abs(c.sx - 1) > 0.002 || Math.abs(c.sy - 1) > 0.002 || Math.abs(c.ox) > 0.2 || Math.abs(c.oy) > 0.2;
        calInfo.textContent = on ? '✔ Printer corrected: it prints at ' + Math.round(c.sx * 1000) / 10 + '% and shifts ' + Math.round(c.ox * 10) / 10 + ' / ' + Math.round(c.oy * 10) / 10 + ' mm, so Cover Grabber makes up for it.' : '';
        if (on) calInfo.appendChild(calReset);
      }
      calReset.onclick = function (e) { e.preventDefault(); st.cal = { sx: 1, ox: 0, sy: 1, oy: 0 }; lsSet(calKey(), st.cal); showCal(); toast('Printer correction reset'); };
      function loadPage() {
        st.page = null; st.err = ''; draw2();
        st.cal = lsGet(calKey(), { sx: 1, ox: 0, sy: 1, oy: 0 }); showCal();
        var n = lsGet(nudgeKey(), { dx: 0, dy: 0 }); st.dx = n.dx || 0; st.dy = n.dy || 0; dxI.value = st.dx; dyI.value = st.dy;
        window.cgPrinterPage(st.name).then(function (p) { st.page = p; draw2(); }, function (e) { st.err = 'Could not read this printer: ' + (e && e.message || e); draw2(); });
      }
      window.cgPrinters().then(function (list) {
        if (!list || !list.length) { st.err = 'No printers found. Add one in Windows Settings → Printers.'; draw2(); return; }
        var last = lsGet('cg_print_printer', ''), p0 = list.find(function (p) { return p.name === last; }) || list.find(function (p) { return p.default; }) || list[0];
        list.forEach(function (p) { var o = document.createElement('option'); o.value = p.name; o.textContent = p.name + (p.default ? ' (default)' : ''); pr.appendChild(o); });
        pr.value = p0.name; st.name = p0.name; loadPage();
      }, function (e) { st.err = 'Could not list printers: ' + (e && e.message || e); draw2(); });
      pr.onchange = function () { st.name = pr.value; lsSet('cg_print_printer', st.name); loadPage(); };
      cs.onchange = function () { st.centre = cs.value; lsSet('cg_print_centre', st.centre); draw2(); };
      ki.onchange = function () { st.keepInside = ki.checked; lsSet('cg_print_keep', st.keepInside); draw2(); };
      tu.onchange = function () { st.turn = tu.value; draw2(); };
      cp.oninput = function () { st.copies = Math.max(1, Math.min(50, parseInt(cp.value, 10) || 1)); };
      function saveNudge() { lsSet(nudgeKey(), { dx: st.dx, dy: st.dy }); draw2(); }
      dxI.oninput = function () { st.dx = parseFloat(dxI.value) || 0; saveNudge(); };
      dyI.oninput = function () { st.dy = parseFloat(dyI.value) || 0; saveNudge(); };
      ai.addEventListener('input', draw2); fo.addEventListener('change', draw2); if (sel) sel.addEventListener('change', draw2);
      pv.addEventListener('load', function () { setTimeout(draw2, 0); });
      async function send(src2, xmm, ymm, wmm, hmm, rot, copies, title, frac, raw) {
        var j = await toJpeg(src2, frac), f = raw ? { x: xmm, y: ymm, w: wmm, h: hmm } : fix(xmm, ymm, wmm, hmm);
        return window.cgPrintPlaced(await b64Of(j.blob), st.name, title, f.x, f.y, f.w, f.h, !!rot, copies || 1);
      }
      at.onclick = async function () {
        if (!st.page) return toast('Pick a printer first');
        try {
          toast('Printing the alignment test…');
          await send(alignmentPage(st.page), 0, 0, st.page.paperW, st.page.paperH, false, 1, 'Alignment test', 1, true); // raw: measures the printer itself
          meas.dataset.on = '1'; meas.style.display = ''; toast('Printed ✔ Measure the 4 gaps and type them in');
        } catch (e) { toast('Could not print: ' + (e && e.message || e)); }
      };
      ap.onclick = function () {
        var L = parseFloat(mL.value), R = parseFloat(mR.value), T = parseFloat(mT.value), B = parseFloat(mB.value);
        var hx = L >= 0 && R >= 0, hy = T >= 0 && B >= 0;
        if (!hx && !hy) return toast('Type in at least Left + Right (or Top + Bottom)');
        // Lines were sent 20 mm in from each edge; two lines per direction give the printer's scale and shift.
        var P = st.page, c = { sx: st.cal.sx, ox: st.cal.ox, sy: st.cal.sy, oy: st.cal.oy }, bad = false;
        if (hx) { var sx = (P.paperW - R - L) / (P.paperW - 40); if (sx > 0.5 && sx < 1.5) { c.sx = sx; c.ox = L - 20 * sx; } else bad = true; }
        if (hy) { var sy = (P.paperH - B - T) / (P.paperH - 40); if (sy > 0.5 && sy < 1.5) { c.sy = sy; c.oy = T - 20 * sy; } else bad = true; }
        if (bad) return toast('Those numbers don\'t look right. Measure from the paper edge to each line in mm (e.g. 20).');
        if (hx && !hy) { c.sy = c.sx; c.oy = 0; }
        st.cal = c; lsSet(calKey(), c);
        st.dx = 0; st.dy = 0; dxI.value = 0; dyI.value = 0; saveNudge(); showCal();
        toast('Fixed ✔ Your printer prints at ' + Math.round(c.sx * 1000) / 10 + '%. Cover Grabber will make up for it.');
      };
      modeUI();
      return {
        print: async function () {
          if (!st.page) return toast(st.err || 'Still reading the printer…');
          var q = place(), sp = spineOf(), fr = (frontOnly && sp && !opts.srcIsFront) ? (cur.w - sp) / 2 / cur.w : 1;
          lsSet('cg_print_printer', st.name);
          close();
          try {
            toast('Sending to ' + st.name + '…');
            await send(src, q.x, q.y, q.w, q.h, q.rot, st.copies, opts.title || 'Game cover', fr);
            if (opts.onPrinted) opts.onPrinted();
            toast('Sent to the printer ✔ ' + Math.round(q.w * 10) / 10 + ' × ' + Math.round(q.h * 10) / 10 + ' mm' + (q.scale < 0.999 ? ' (shrunk to fit)' : ''));
          } catch (e) { toast('Could not print: ' + (e && e.message || e)); }
        },
        sizeTest: async function () {
          if (!st.page) return toast(st.err || 'Still reading the printer…');
          var v = adj, q = placeOn(st.page, v, v, { centre: st.centre, keepInside: false, turn: 'no', dx: st.dx, dy: st.dy });
          try { toast('Printing the size test…'); await send(testSquare(), q.x, q.y, v, v, false, 1, 'Size test', 1); toast('Printed ✔ The square should be exactly 10 cm'); }
          catch (e) { toast('Could not print: ' + (e && e.message || e)); }
        }
      };
    }
    document.body.appendChild(wrap);
  }
  // Picture -> JPEG bytes (optionally only the right-hand "front" part of a wrap).
  // frac: a number = keep the right-hand part (the front); or { x0, x1 } = keep that slice (e.g. the spine).
  // bleed: { mm, wmm } = add that much extra picture around the edges (edge pixels stretched outward).
  function toJpeg(src, frac, bleed) {
    return new Promise(function (res, rej) {
      var im = new Image();
      im.onload = function () {
        var W = im.naturalWidth, H = im.naturalHeight, sx, sw;
        if (frac && typeof frac === 'object') { sx = Math.round(W * frac.x0); sw = Math.max(1, Math.round(W * (frac.x1 - frac.x0))); }
        else { sw = Math.round(W * (frac || 1)); sx = W - sw; }
        var k = Math.min(1, 5000 / Math.max(sw, H)), cw = Math.round(sw * k), ch = Math.round(H * k);
        var bp = bleed && bleed.mm ? Math.max(1, Math.round(bleed.mm * cw / bleed.wmm)) : 0;
        var c = document.createElement('canvas');
        c.width = cw + 2 * bp; c.height = ch + 2 * bp;
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        x.drawImage(im, sx, 0, sw, H, bp, bp, cw, ch);
        if (bp) { // stretch the outermost pixels out into the bleed so a slightly-off cut shows picture, not white
          x.drawImage(c, bp, bp, cw, 1, bp, 0, cw, bp); x.drawImage(c, bp, bp + ch - 1, cw, 1, bp, bp + ch, cw, bp);
          x.drawImage(c, bp, 0, 1, c.height, 0, 0, bp, c.height); x.drawImage(c, bp + cw - 1, 0, 1, c.height, bp + cw, 0, bp, c.height);
        }
        c.toBlob(function (b) { b ? res({ blob: b, w: c.width, h: c.height }) : rej(new Error('could not prepare the picture')); }, 'image/jpeg', 0.95);
      };
      im.onerror = function () { rej(new Error('the image would not load')); };
      im.src = src;
    });
  }
  var PAPERS = { a4: [595.28, 841.89], letter: [612, 792] };
  // One-page PDF: the picture at exactly wmm x hmm, centred on A4/Letter, with corner crop marks.
  async function makePdf(jpg, pxW, pxH, wmm, hmm, paper, marks, cal, bleedMm) {
    var bytes = new Uint8Array(await jpg.arrayBuffer());
    var pw = wmm / 25.4 * 72, ph = hmm / 25.4 * 72, P = PAPERS[paper] || PAPERS.a4;
    var page = pw >= ph ? [P[1], P[0]] : [P[0], P[1]];
    if (pw > page[0] || ph > page[1]) page = [pw + 36, ph + 36];
    var ox = (page[0] - pw) / 2, oy = (page[1] - ph) / 2;
    if (cal && (cal.sx !== 1 || cal.sy !== 1 || cal.ox || cal.oy)) {
      // what comes out = o + s × what's in the PDF (mm, from the top-left), so build it pre-corrected
      var k = 72 / 25.4, topMM = (page[1] - oy - ph) / k, leftMM = ox / k;
      var nl = (leftMM - cal.ox) / cal.sx, nt = (topMM - cal.oy) / cal.sy;
      pw = pw / cal.sx; ph = ph / cal.sy; ox = nl * k; oy = page[1] - nt * k - ph;
    }
    var content = 'q ' + pw.toFixed(3) + ' 0 0 ' + ph.toFixed(3) + ' ' + ox.toFixed(3) + ' ' + oy.toFixed(3) + ' cm /Im0 Do Q\n';
    if (marks) {
      var bx = (bleedMm || 0) / 25.4 * 72 * (pw / (wmm / 25.4 * 72) || 1), by = (bleedMm || 0) / 25.4 * 72 * (ph / (hmm / 25.4 * 72) || 1);
      var tx0 = ox + bx, ty0 = oy + by, tx1 = ox + pw - bx, ty1 = oy + ph - by, gap = 3 + Math.max(bx, by); // marks sit at the cut, outside the picture
      content += '0.4 w 0.55 G ' + [[tx0, ty0], [tx1, ty0], [tx0, ty1], [tx1, ty1]].map(function (p) {
        var sx = p[0] === tx0 ? -1 : 1, sy = p[1] === ty0 ? -1 : 1;
        return (p[0] + sx * gap) + ' ' + p[1] + ' m ' + (p[0] + sx * (gap + 11)) + ' ' + p[1] + ' l S ' + p[0] + ' ' + (p[1] + sy * gap) + ' m ' + p[0] + ' ' + (p[1] + sy * (gap + 11)) + ' l S';
      }).join(' ') + '\n';
    }
    var enc = new TextEncoder(), parts = [], offs = [], len = 0;
    function push(x) { var b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; }
    function obj(n, body) { offs[n] = len; push(n + ' 0 obj\n'); body(); push('\nendobj\n'); }
    push('%PDF-1.4\n');
    obj(1, function () { push('<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>'); });
    obj(2, function () { push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'); });
    obj(3, function () { push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + page[0].toFixed(2) + ' ' + page[1].toFixed(2) + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>'); });
    obj(4, function () { push('<< /Type /XObject /Subtype /Image /Width ' + pxW + ' /Height ' + pxH + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + bytes.length + ' >>\nstream\n'); push(bytes); push('\nendstream'); });
    obj(5, function () { push('<< /Length ' + enc.encode(content).length + ' >>\nstream\n' + content + 'endstream'); });
    var xref = len;
    push('xref\n0 6\n0000000000 65535 f \n' + [1, 2, 3, 4, 5].map(function (n) { return String(offs[n]).padStart(10, '0') + ' 00000 n \n'; }).join(''));
    push('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF');
    return new Blob(parts, { type: 'application/pdf' });
  }
  function b64Of(blob) {
    return new Promise(function (r, j) { var f = new FileReader(); f.onload = function () { r(String(f.result).split(',')[1]); }; f.onerror = j; f.readAsDataURL(blob); });
  }
  function pdfCalKey(paper) { return 'cg_pdfcal_' + (paper || 'a4'); }
  // Send to the printer with nothing allowed to resize it.
  async function printExact(src, wmm, hmm, o) {
    o = o || {};
    var bl = o.bleed && o.mode !== 'win' ? 3 : 0;
    var j = await toJpeg(src, o.frac, bl ? { mm: bl, wmm: wmm } : null);
    if (bl) { wmm += 2 * bl; hmm += 2 * bl; }
    var title = (o.title || 'Game cover').replace(/[<>:"\/\\|?*]/g, '').slice(0, 60);
    if (o.mode === 'win' && typeof window.cgPrintImage === 'function') { // Windows print window, drawn at exact size
      toast('Opening the print window…');
      var r = String(await window.cgPrintImage(await b64Of(j.blob), wmm, hmm, title)), info = r.split('|')[1] || '';
      if (r.indexOf('clipped') === 0) toast('Printed, but it is bigger than the printable area of the paper (' + info + '), so the edges were cut. Try Front only or bigger paper.');
      else if (r.indexOf('printed') === 0) toast('Sent to the printer ✔  ' + wmm + ' × ' + hmm + ' mm, centred (' + info + ')');
      return;
    }
    var pdf = await makePdf(j.blob, j.w, j.h, wmm, hmm, o.paper, o.marks, o.raw ? null : lsGet(pdfCalKey(o.paper), null), bl);
    if (typeof window.cgPrintPdf === 'function') { await window.cgPrintPdf(title, await b64Of(pdf), wmm >= hmm); return; } // Android
    if (typeof window.cgOpenPdf === 'function') { // desktop apps: saved and opened in the normal PDF app
      await window.cgOpenPdf(title + ' (print)', await b64Of(pdf));
      toast('Opened the exact-size PDF ✔ Print it from there with Scale = Actual size / 100%'); return;
    }
    var url = URL.createObjectURL(pdf), win = null;
    try { win = window.open(url, '_blank'); } catch (e) { }
    if (!win) {
      var a = document.createElement('a'); a.setAttribute('data-cg', '1'); a.href = url; a.download = title + ' (print).pdf';
      document.body.appendChild(a); a.click(); a.remove();
      toast('Saved the PDF. Open it and print at Actual size / 100%');
    } else toast('PDF opened: print it at Actual size / 100%');
  }
  /* ---------- Cover Grabber's own print screen (Windows app) ---------- */
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  // Where the picture goes on the sheet, in mm from the paper's top-left corner.
  function placeOn(page, w, h, o) {
    var aw = page.areaW, ah = page.areaH;
    var overBy = function (a, b) { return Math.max(0, a - aw) + Math.max(0, b - ah); };
    var rot = o.turn === 'yes' ? true : o.turn === 'no' ? false : overBy(h, w) < overBy(w, h) || (overBy(h, w) === overBy(w, h) && (w > h) !== (page.paperW > page.paperH));
    var pw = rot ? h : w, ph = rot ? w : h, scale = 1;
    if (o.keepInside && (pw > aw - 1 || ph > ah - 1)) { scale = Math.min((aw - 1) / pw, (ah - 1) / ph); pw *= scale; ph *= scale; }
    var x, y;
    if (o.centre === 'area') { x = page.areaX + (aw - pw) / 2; y = page.areaY + (ah - ph) / 2; }
    else { x = (page.paperW - pw) / 2; y = (page.paperH - ph) / 2; }
    x += o.dx || 0; y += o.dy || 0;
    if (o.keepInside) { // never let it run off the printable edge
      x = Math.min(Math.max(x, page.areaX), page.areaX + aw - pw);
      y = Math.min(Math.max(y, page.areaY), page.areaY + ah - ph);
    }
    var clipped = x < page.areaX - 0.3 || y < page.areaY - 0.3 || x + pw > page.areaX + aw + 0.3 || y + ph > page.areaY + ah + 0.3;
    return { x: x, y: y, w: pw, h: ph, rot: rot, scale: scale, clipped: clipped };
  }
  // A full-page test sheet: lines exactly 20 mm in from every edge and a cross in the middle.
  function alignmentPage(page) {
    var k = 6, W = Math.round(page.paperW * k), H = Math.round(page.paperH * k), c = document.createElement('canvas');
    c.width = W; c.height = H;
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.strokeStyle = '#000'; x.fillStyle = '#000'; x.lineWidth = 0.35 * k;
    var L = function (a, b, c2, d) { x.beginPath(); x.moveTo(a, b); x.lineTo(c2, d); x.stroke(); };
    var g = 20 * k;
    L(g, H * 0.3, g, H * 0.7); L(W - g, H * 0.3, W - g, H * 0.7); L(W * 0.3, g, W * 0.7, g); L(W * 0.3, H - g, W * 0.7, H - g);
    L(W / 2 - 15 * k, H / 2, W / 2 + 15 * k, H / 2); L(W / 2, H / 2 - 15 * k, W / 2, H / 2 + 15 * k);
    x.textAlign = 'center'; x.font = 'bold ' + 6 * k + 'px Arial'; x.fillText('Cover Grabber alignment test', W / 2, H / 2 - 30 * k);
    x.font = 3.6 * k + 'px Arial';
    ['Each line should be exactly 20 mm from the edge of the paper.', 'Measure the gap from the paper edge to each line', 'and type the 4 numbers into Cover Grabber.'].forEach(function (t, i) { x.fillText(t, W / 2, H / 2 + (25 + i * 6) * k); });
    x.save(); x.translate(g + 5 * k, H / 2); x.rotate(-Math.PI / 2); x.fillText('LEFT', 0, 0); x.restore();
    x.save(); x.translate(W - g - 3 * k, H / 2); x.rotate(-Math.PI / 2); x.fillText('RIGHT', 0, 0); x.restore();
    x.fillText('TOP', W / 2, g + 6 * k); x.fillText('BOTTOM', W / 2, H - g - 3 * k);
    return c.toDataURL('image/png');
  }
  /* ---------- print sheet: several covers, real sizes, packed onto as few pages as possible ---------- */
  function natSize(src) { return new Promise(function (r, j) { var i = new Image(); i.onload = function () { r({ w: i.naturalWidth, h: i.naturalHeight }); }; i.onerror = function () { j(new Error('a picture would not load')); }; i.src = src; }); }
  // shelf packing; covers may be turned 90° to fit. Sizes in mm.
  function packPages(items, pw, ph, gap) {
    var pages = [];
    function tryPlace(pg, it) {
      var opts = [[it.w, it.h, false], [it.h, it.w, true]];
      for (var o = 0; o < 2; o++) {
        var w = opts[o][0], h = opts[o][1];
        for (var s = 0; s < pg.shelves.length; s++) {
          var sh = pg.shelves[s];
          if (h <= sh.h + 0.01 && sh.x + w <= pw + 0.01) { pg.items.push({ it: it, x: sh.x, y: sh.y, w: w, h: h, rot: opts[o][2] }); sh.x += w + gap; return true; }
        }
        if (pg.y + h <= ph + 0.01 && w <= pw + 0.01) { pg.shelves.push({ y: pg.y, h: h, x: w + gap }); pg.items.push({ it: it, x: 0, y: pg.y, w: w, h: h, rot: opts[o][2] }); pg.y += h + gap; return true; }
      }
      return false;
    }
    items.slice().sort(function (a, b) { return Math.max(b.w, b.h) - Math.max(a.w, a.h); }).forEach(function (it) {
      for (var p = 0; p < pages.length; p++) if (tryPlace(pages[p], it)) return;
      var np = { shelves: [], items: [], y: 0 }; if (!tryPlace(np, it)) { np.items.push({ it: it, x: 0, y: 0, w: it.w, h: it.h, rot: false, big: true }); np.y = it.h; } pages.push(np);
    });
    return pages;
  }
  // multi-page PDF writer: each page holds images at exact mm positions (top-left origin)
  async function pdfPages(pages, P) {
    var enc = new TextEncoder(), parts = [], offs = [], len = 0, n = 0, k = 72 / 25.4;
    function push(x) { var b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; }
    function obj(id, body) { offs[id] = len; push(id + ' 0 obj\n'); body(); push('\nendobj\n'); }
    var ids = { cat: 1, pages: 2 }, next = 3, pageIds = [];
    var plan = pages.map(function (pg) {
      var pid = next++, cid = next++, imgs = pg.map(function (x) { return Object.assign({ oid: next++ }, x); });
      pageIds.push(pid); return { pid: pid, cid: cid, imgs: imgs, W: pg.W, H: pg.H };
    });
    push('%PDF-1.4\n');
    obj(ids.cat, function () { push('<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>'); });
    obj(ids.pages, function () { push('<< /Type /Pages /Kids [' + pageIds.map(function (i) { return i + ' 0 R'; }).join(' ') + '] /Count ' + pageIds.length + ' >>'); });
    for (var p = 0; p < plan.length; p++) {
      var pl = plan[p], Wp = pl.W * k, Hp = pl.H * k, content = '';
      pl.imgs.forEach(function (im, i) {
        var x = im.x * k, w = im.w * k, h = im.h * k, y = Hp - im.y * k - h;
        content += im.rot ? 'q 0 ' + (-h).toFixed(3) + ' ' + w.toFixed(3) + ' 0 ' + x.toFixed(3) + ' ' + (y + h).toFixed(3) + ' cm /I' + i + ' Do Q\n'
                          : 'q ' + w.toFixed(3) + ' 0 0 ' + h.toFixed(3) + ' ' + x.toFixed(3) + ' ' + y.toFixed(3) + ' cm /I' + i + ' Do Q\n';
        content += '0.3 w 0.7 G ' + x.toFixed(2) + ' ' + y.toFixed(2) + ' ' + w.toFixed(2) + ' ' + h.toFixed(2) + ' re S\n';
      });
      obj(pl.pid, function () { push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + Wp.toFixed(2) + ' ' + Hp.toFixed(2) + '] /Resources << /XObject << ' + pl.imgs.map(function (im, i) { return '/I' + i + ' ' + im.oid + ' 0 R'; }).join(' ') + ' >> >> /Contents ' + pl.cid + ' 0 R >>'); });
      obj(pl.cid, function () { push('<< /Length ' + enc.encode(content).length + ' >>\nstream\n' + content + 'endstream'); });
      for (var j = 0; j < pl.imgs.length; j++) {
        var im = pl.imgs[j], bytes = new Uint8Array(await im.jpg.blob.arrayBuffer());
        obj(im.oid, function () { push('<< /Type /XObject /Subtype /Image /Width ' + im.jpg.w + ' /Height ' + im.jpg.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + bytes.length + ' >>\nstream\n'); push(bytes); push('\nendstream'); });
      }
    }
    var xref = len, count = next;
    var x = 'xref\n0 ' + count + '\n0000000000 65535 f \n';
    for (var i2 = 1; i2 < count; i2++) x += String(offs[i2] || 0).padStart(10, '0') + ' 00000 n \n';
    push(x); push('trailer\n<< /Size ' + count + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF');
    return new Blob(parts, { type: 'application/pdf' });
  }
  async function deliverPdf(pdf, title, land) {
    if (typeof window.cgPrintPdf === 'function') return window.cgPrintPdf(title, await b64Of(pdf), land);
    if (typeof window.cgOpenPdf === 'function') return window.cgOpenPdf(title, await b64Of(pdf));
    var url = URL.createObjectURL(pdf), win = null;
    try { win = window.open(url, '_blank'); } catch (e) { }
    if (!win) { var a = document.createElement('a'); a.setAttribute('data-cg', '1'); a.href = url; a.download = title + '.pdf'; document.body.appendChild(a); a.click(); a.remove(); }
  }
  // items: [{src, consoleKey, title}]; o: {frontsOnly, paper, title}. Returns the number of pages.
  async function printSheet(items, o) {
    o = o || {};
    var paper = o.paper || lsGet('cg_paper', '') || (/^en-(US|CA)/.test(navigator.language || '') ? 'letter' : 'a4');
    try { paper = localStorage.getItem('cg_paper') || paper; } catch (e) { }
    var P = PAPERS[paper] || PAPERS.a4, margin = 6, gap = 4, adj = 100;
    try { adj = parseFloat(localStorage.getItem('cg_print_scale')) || 100; } catch (e) { }
    var prepared = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i], ns = await natSize(it.src);
      var key = it.isFront ? (CONSOLE_CASE[it.consoleKey] || 'dvd') : caseForImage(ns.w / ns.h, CONSOLE_CASE[it.consoleKey] || 'dvd'), c = CASES.find(function (x) { return x.key === key; }) || CASES[0];
      var frac = 1, w = c.w, h = c.h;
      if (it.isFront && c.spine && !c.frontOnly) w = Math.round((c.w - c.spine) / 2 * 10) / 10;
      else if (o.frontsOnly && c.spine && !c.frontOnly) { frac = (c.w - c.spine) / 2 / c.w; w = Math.round((c.w - c.spine) / 2 * 10) / 10; }
      prepared.push({ src: it.src, frac: frac, w: w * adj / 100, h: h * adj / 100, title: it.title });
    }
    // try both page orientations and keep whichever needs fewer pages
    var pwL = P[1] / 72 * 25.4, phL = P[0] / 72 * 25.4;
    var land = packPages(prepared, pwL - 2 * margin, phL - 2 * margin, gap), port = packPages(prepared, phL - 2 * margin, pwL - 2 * margin, gap);
    var useLand = land.length <= port.length, packs = useLand ? land : port, PW = useLand ? pwL : phL, PH = useLand ? phL : pwL;
    var cal = lsGet(pdfCalKey(paper), null), pages = [];
    for (var p = 0; p < packs.length; p++) {
      var pk = packs[p], bw = 0, bh = 0;
      pk.items.forEach(function (x) { bw = Math.max(bw, x.x + x.w); bh = Math.max(bh, x.y + x.h); });
      var ox = Math.max(margin, (PW - bw) / 2), oy = Math.max(margin, (PH - bh) / 2), W = Math.max(PW, bw + 2 * margin), H = Math.max(PH, bh + 2 * margin), list = [];
      for (var q = 0; q < pk.items.length; q++) {
        var x = pk.items[q], jpg = await toJpeg(x.it.src, x.it.frac), px = ox + x.x, py = oy + x.y, w2 = x.w, h2 = x.h;
        if (cal) { px = (px - cal.ox) / cal.sx; py = (py - cal.oy) / cal.sy; w2 /= cal.sx; h2 /= cal.sy; }
        list.push({ jpg: jpg, x: px, y: py, w: w2, h: h2, rot: x.rot });
      }
      list.W = W; list.H = H; pages.push(list);
    }
    var pdf = await pdfPages(pages, P);
    await deliverPdf(pdf, (o.title || 'Print sheet').replace(/[<>:"\/\\|?*]/g, ''), useLand);
    return pages.length;
  }
  function cropFront(src, frac) {
    return new Promise(function (res, rej) {
      var im = new Image();
      im.onload = function () {
        var sw = Math.round(im.naturalWidth * frac), c = document.createElement('canvas');
        c.width = sw; c.height = im.naturalHeight;
        c.getContext('2d').drawImage(im, im.naturalWidth - sw, 0, sw, im.naturalHeight, 0, 0, sw, im.naturalHeight);
        c.toBlob(function (b) { b ? res(URL.createObjectURL(b)) : rej(new Error('could not cut the front')); }, 'image/jpeg', 0.95);
      };
      im.onerror = function () { rej(new Error('the image would not load')); };
      im.src = src;
    });
  }
  function testSquare() {
    var t = '';
    for (var i = 0; i <= 100; i += 1) { var L = i % 10 === 0 ? 8 : i % 5 === 0 ? 5 : 3; t += '<line x1="' + i + '" y1="0" x2="' + i + '" y2="' + L + '"/><line x1="0" y1="' + i + '" x2="' + L + '" y2="' + i + '"/>'; }
    for (var j = 10; j < 100; j += 10) t += '<text x="' + j + '" y="12" font-size="3.2" text-anchor="middle">' + j / 10 + '</text>';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1181" height="1181" viewBox="0 0 100 100"><rect x="0.15" y="0.15" width="99.7" height="99.7" fill="#fff" stroke="#000" stroke-width="0.3"/>' +
      '<g stroke="#000" stroke-width="0.2">' + t + '</g><g font-family="Arial" fill="#000">' +
      '<text x="50" y="44" font-size="6" text-anchor="middle" font-weight="bold">10 cm × 10 cm</text>' +
      '<text x="50" y="54" font-size="3.6" text-anchor="middle">Measure this square with a ruler.</text>' +
      '<text x="50" y="60" font-size="3.6" text-anchor="middle">Exactly 100 mm? Your printer is spot on.</text>' +
      '<text x="50" y="66" font-size="3.6" text-anchor="middle">If not: Printer adjust = 10000 ÷ your mm (%)</text>' +
      '<text x="50" y="90" font-size="3" text-anchor="middle" fill="#666">Cover Grabber size test</text></g></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  window.__cgPrint = { dialog: printDialog, caseFor: function (consoleKey) { return CONSOLE_CASE[consoleKey] || 'dvd'; }, exact: printExact, pdf: makePdf, place: placeOn, sheet: printSheet, _pack: packPages, wrap: function (s, k, t, ex) { return makeFullWrap(s, k, t, ex); }, wrapParts: function (p, k, t) { return makeWrapFromParts(p, k, t); } };

  // layout: where the console strip sits on real covers of that console.
  //   right = vertical strip down the right edge of the front (Wii, 3DS, DS)
  //   top   = band across the top of the front (Xbox, PlayStation)
  var LOOKS = [
    { key: 'wii',  name: 'Wii',      lib: 'wii',  layout: 'wii',   banner: 'Wii',             bg: '#ffffff', strip: '#ffffff', text: '#9aa0a8', font: '"Segoe UI Semibold","Segoe UI",Arial', weight: '600' },
    { key: 'x360', name: 'Xbox 360', lib: 'x360', layout: 'top',   banner: 'XBOX 360',        bg: '#f4f6f2', strip: '#f5f5f5', strip2: '#dcdcdc', text: '#555555', dot: '#62b22f', font: '"Segoe UI",Arial', weight: '600' },
    { key: 'xone', name: 'Xbox One', lib: 'xone', layout: 'spine', spinePart: 'top', banner: 'XBOX ONE', bg: '#ffffff', strip: '#000000', text: '#ffffff', font: '"Segoe UI",Arial', weight: '700' },
    { key: 'ps3',  name: 'PS3',      lib: 'ps3',  layout: 'top',   banner: 'PS3',             bg: '#0d0d0f', strip: '#1a1a1a', strip2: '#000000', text: '#ffffff', font: '"Segoe UI",Arial', weight: 'italic 700', spineText: 'PLAYSTATION 3', right2: 'PlayStation Network' },
    { key: 'ps3e', name: 'PS3 (early)', lib: 'ps3', layout: 'left', banner: 'PLAYSTATION 3', bg: '#0d0d0f', strip: '#000000', text: '#ffffff', font: '"Segoe UI",Arial', weight: 'italic 700' },
    { key: 'ps4',  name: 'PS4',      lib: 'ps4',  layout: 'top',   banner: 'PS4',             bg: '#ffffff', strip: '#0a5bd3', strip2: '#0640a0', text: '#ffffff', font: '"Segoe UI",Arial', weight: '700' },
    { key: 'ps5',  name: 'PS5',      lib: 'ps5',  layout: 'top',   banner: 'PS5',             bg: '#ffffff', strip: '#ffffff', text: '#111111', edge: '#e5e5e5', font: '"Segoe UI",Arial', weight: '700' },
    { key: '3ds',  name: '3DS',      lib: '3ds',  layout: 'right', banner: 'NINTENDO 3DS',    bg: '#ffffff', strip: '#ffffff', text: '#d7141a', edge: '#e2e2e2', font: '"Segoe UI Black","Arial Black",Arial' },
    { key: 'ds',   name: 'DS',       lib: 'ds',   layout: 'left',  banner: 'NINTENDO DS',     bg: '#ffffff', strip: '#ffffff', text: '#5d6168', edge: '#d0d2d6', font: '"Segoe UI Black","Arial Black",Arial' },
    { key: 'wiiu', name: 'Wii U',                 layout: 'top',   banner: 'Wii U',           bg: '#ffffff', strip: '#009ac7', text: '#ffffff', font: '"Segoe UI Black","Arial Black",Arial' },
    { key: 'sw',   name: 'Switch',                layout: 'top',   banner: 'NINTENDO SWITCH', bg: '#ffffff', strip: '#e60012', text: '#ffffff', font: '"Segoe UI Black","Arial Black",Arial' },
    { key: 'gc',   name: 'GameCube',              layout: 'top',   banner: 'NINTENDO GAMECUBE', bg: '#ffffff', strip: '#2b2b2b', text: '#ffffff', edge: '#6a5acd', font: '"Segoe UI Black","Arial Black",Arial' },
    { key: 'none', name: 'No banner',             layout: 'none',  banner: '',                bg: '#ffd23f' }
  ];
  var FONTS = ['Arial Black', 'Impact', 'Segoe UI Black', 'Segoe UI', 'Comic Sans MS', 'Georgia', 'Trebuchet MS', 'Verdana', 'Courier New', 'Bahnschrift', 'Segoe UI Emoji'];
  var STICKERS = ['😂', '🔥', '💀', '😎', '👑', '⭐', '🎮', '🏆', '💯', '🐸', '🦆', '🍕', '🚀', '👀', '❤️', '🤡', '🌈', '⚡', '🎉', '🐱'];

  var D = null;
  var el = function () { return window.__cgEl.apply(null, arguments); };
  var native = function (n) { return typeof window[n] === 'function'; };
  var toast = function (m, p) { if (window.__cgToast) window.__cgToast(m, p); };

  // the real case each console's games come in
  var CASE_FOR = { wiiu: 'wiiu', wii: 'dvd', x360: 'dvd', gc: 'dvd', xone: 'bluray', ps3: 'bluray', ps3e: 'bluray', ps4: 'bluray', ps5: 'bluray', '3ds': '3ds', ds: 'ds', sw: 'switch' };
  function caseOf(k) { return CASES.find(function (c) { return c.key === k; }) || CASES[0]; }

  function open() {
    if (D) { D.root.classList.remove('hidden'); fitCanvas(); return; }
    D = { caseKey: 'dvd', frontOnly: false, look: LOOKS[0], banner: LOOKS[0].banner, bg: LOOKS[0].bg, bg2: '#ffd23f', grad: false,
      bgImg: null, layers: [], sel: null, drag: null, spineText: '' };
    D.undo = null; D.redo = [];
    build();
    D.ready = loadAutosave().then(function (ok) {
      if (!ok) { addText(null, { y: 0.5, size: 0.075 }); D.undo = [snapshot()]; draw(); }
      else toast('Restored your last design');
      if (D.look.lib && !D.realBanner) autoRealBanner(D.look);
    });
  }

  /* ---------- sizes ---------- */
  function dims() {
    var c = caseOf(D.caseKey);
    var front = c.frontOnly || D.frontOnly;
    var fw = c.frontOnly ? c.w : (c.w - c.spine) / 2;
    var W = Math.round((front ? fw : c.w) * MM), H = Math.round(c.h * MM);
    var spine = front ? 0 : Math.round(c.spine * MM);
    var panel = front ? W : (W - spine) / 2;
    return { W: W, H: H, spine: spine, panel: panel, front: front };
  }
  function frontRect() { var d = dims(); return d.front ? { x: 0, y: 0, w: d.W, h: d.H } : { x: d.panel + d.spine, y: 0, w: d.panel, h: d.H }; }
  function backRect() { var d = dims(); return d.front ? null : { x: 0, y: 0, w: d.panel, h: d.H }; }
  function spineRect() { var d = dims(); return d.front ? null : { x: d.panel, y: 0, w: d.spine, h: d.H }; }
  // Pieces added as a whole cover / front / back / spine remember their area and always fill it,
  // re-stretching when the case or "front only" changes. Move or resize one by hand and it stays put.
  function areaRect(fit) {
    var d = dims();
    if (fit === 'whole') return { x: 0, y: 0, w: d.W, h: d.H };
    if (fit === 'front') return frontRect();
    if (fit === 'back') return backRect();
    if (fit === 'spine') return spineRect();
    return null;
  }
  function applyFit(L) {
    if (!L.fit) return;
    var r = areaRect(L.fit), c = caseOf(D.caseKey), d = dims();
    if (!r) { L.hidden = true; return; }
    L.hidden = false;
    // a whole wrap on a front-only cover or a disc shows just its front
    var useFront = L.fit === 'whole' && (d.front || c.disc) && L.frontImg;
    L.img = useFront ? L.frontImg : (L.wholeImg || L.img);
    var iw = L.img.naturalWidth || L.img.width, ih = L.img.naturalHeight || L.img.height;
    if (c.disc) { var s = Math.max(r.w / iw, r.h / ih); L.w = iw * s; L.h = ih * s; } // fill the round label
    else { L.w = r.w; L.h = r.h; } // stretch to fit the case exactly
    L.fixedH = true; L.rot = 0;
    L.x = r.x + r.w / 2; L.y = r.y + r.h / 2;
  }
  // Using a game's cover art sets that console's real case, once per console. Change it yourself
  // afterwards (e.g. a Wii cover in a Blu-ray case) and it's left alone until you use another console's cover.
  function autoCaseFor(consoleKey) {
    var ck = CONSOLE_CASE[consoleKey];
    if (!ck || D.autoConsole === consoleKey) return;
    D.autoConsole = consoleKey;
    if (ck === D.caseKey || caseOf(D.caseKey).disc) return; // already right, or you're making a disc label
    var before = D.caseKey;
    D.caseKey = ck; renderCases(); resizeCanvas(); draw();
    toast('Case set to ' + caseOf(ck).name + ' for ' + (CONSOLE_NAMES[consoleKey] || 'this console') + '. Change it any time in "Case you own".');
    D.undoCase = before;
    showCaseUndo(before);
  }
  function showCaseUndo(before) {
    if (!D.caseUndo) return;
    D.caseUndo.innerHTML = '';
    D.caseUndo.appendChild(el('span', { text: 'Changed automatically for the console. ' }));
    D.caseUndo.appendChild(el('a', { href: '#', text: '↩ Use ' + caseOf(before).name + ' instead', onclick: function (e) {
      e.preventDefault(); D.caseKey = before; renderCases(); resizeCanvas(); draw(); D.caseUndo.innerHTML = '';
    } }));
  }
  function addFitted(img, fit, extra) {
    var L = Object.assign({ type: 'img', img: img, x: 0, y: 0, w: 10, h: 10, fixedH: true, rot: 0, opacity: 1, fit: fit }, extra || {});
    if (fit === 'whole') L.wholeImg = img;
    applyFit(L);
    if (L.hidden) { toast('Turn off "Front cover only" to use the ' + fit); return null; }
    D.layers.unshift(L); D.sel = L; draw(); showProps();
    return L;
  }

  /* ---------- UI ---------- */
  function build() {
    document.head.appendChild(el('style', { text: CSS, 'data-cg': '1' }));
    D.canvas = el('canvas', { class: 'dz-canvas' });
    D.ctx = D.canvas.getContext('2d');
    D.props = el('div', { class: 'dz-props' });

    // case picker: top choices + search
    D.caseLabel = el('div', { class: 'dz-current' });
    D.caseUndo = el('div', { class: 'dz-hint dz-caseundo' });
    D.caseList = el('div', { class: 'dz-list' });
    D.caseSearch = el('input', { type: 'search', placeholder: 'Search cases or consoles… (blu-ray, PS2, 3DS…)', oninput: renderCases });
    D.frontChk = el('input', { type: 'checkbox', onchange: function (e) { D.frontOnly = e.target.checked; resizeCanvas(); draw(); } });

    D.looks = el('div', { class: 'dz-looks' });
    LOOKS.forEach(function (L) {
      D.looks.appendChild(el('button', { class: 'dz-look', 'data-k': L.key, onclick: function () {
        setLook(L);
        // picking a console sets its real case size once; changing the size yourself afterwards is left alone
        var ck = CASE_FOR[L.key];
        if (ck && ck !== D.caseKey) { D.caseKey = ck; renderCases(); resizeCanvas(); draw(); toast('Case set to ' + caseOf(ck).name + ' (you can change it)'); }
      } }, [
        el('i', { style: 'background:' + (L.strip || L.bg) + ';border-color:' + (L.text || '#999') }), L.name]));
    });

    D.realStatus = el('div', { class: 'dz-hint' });
    D.realBtn = el('button', { class: 'dz-btn wide', text: '🏷 Use the real banner (from a real cover)', onclick: function () { getRealBanner(); } });
    D.realLogoBtn = el('button', { class: 'dz-btn wide', text: '⭐ Add the real console logo', onclick: function () { addRealLogo(); } });
    D.bannerCache = {};
    D.bannerIn = el('input', { type: 'text', value: D.banner, oninput: function (e) { D.banner = e.target.value; draw(); } });
    D.spineIn = el('input', { type: 'text', placeholder: 'Title on the spine', oninput: function (e) { D.spineText = e.target.value; draw(); } });
    D.bgIn = el('input', { type: 'color', value: D.bg, oninput: function (e) { D.bg = e.target.value; draw(); } });
    var bg2In = el('input', { type: 'color', value: D.bg2, oninput: function (e) { D.bg2 = e.target.value; draw(); } });
    var gradIn = el('input', { type: 'checkbox', onchange: function (e) { D.grad = e.target.checked; draw(); } });

    D.logoGrid = el('div', { class: 'dz-logos' });
    D.libStatus = el('div', { class: 'dz-hint' });
    D.libFilter = 'all';
    D.libFilters = el('div', { class: 'dz-filters' });
    var plats = window.__cgLib ? [{ key: 'all', label: 'All', color: '#ffd23f' }].concat(window.__cgLib.platforms) : [];
    plats.forEach(function (p) {
      D.libFilters.appendChild(el('button', { class: 'dz-filter' + (p.key === 'all' ? ' on' : ''), 'data-k': p.key, onclick: function () {
        D.libFilter = p.key;
        D.libFilters.querySelectorAll('.dz-filter').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-k') === p.key); });
        libSearch();
      } }, [el('i', { style: 'background:' + p.color }), p.label]));
    });
    D.libResults = el('div', { class: 'dz-results' });
    D.pieces = el('div', { class: 'dz-pieces' });
    var libTimer;
    D.libSearch = el('input', { type: 'search', placeholder: 'Search any game… (Wii Sports, Big Brain…)', oninput: function () {
      clearTimeout(libTimer); libTimer = setTimeout(libSearch, 250);
    } });
    var stickers = el('div', { class: 'dz-stickers' });
    STICKERS.forEach(function (s) { stickers.appendChild(el('button', { text: s, onclick: function () { addText(s, { size: 0.12, font: 'Segoe UI Emoji', stroke: 0 }); } })); });

    function grp(tab, kids) { return el('div', { class: 'dz-grp', 'data-tab': tab }, kids); }
    var left = el('div', { class: 'dz-side' }, [grp('case', [
      el('h4', { text: '1 · Case you own' }),
      D.caseLabel, D.caseUndo, D.caseSearch, D.caseList,
      el('label', { class: 'dz-chk' }, [D.frontChk, ' Front cover only'])]), grp('look', [
      el('h4', { text: '2 · Console look' }),
      D.looks,
      el('div', { class: 'dz-row' }, [D.realBtn, D.realLogoBtn]), D.realStatus,
      el('label', { class: 'dz-chk' }, [(D.drawnChk = el('input', { type: 'checkbox', onchange: function (e) { D.allowDrawn = e.target.checked; draw(); } })), ' Show a drawn stand-in while there\'s no real one']),
      field('Banner text', D.bannerIn),
      field('Spine title', D.spineIn)]), grp('logos', [
      el('h4', { text: '3 · Logos & fronts from any game' }),
      D.libFilters, D.libSearch, D.libStatus, D.libResults, D.pieces,
      el('h4', { text: 'My logos' }),
      D.logoGrid,
      el('div', { class: 'dz-row' }, [fileBtn('✂ Copy a bit from a picture on my PC…', function (url, name) { cutFrom(url, name); })])]), grp('extras', [
      el('h4', { text: '4 · Extras' }),
      el('div', { class: 'dz-row' }, [
        el('button', { class: 'dz-btn', text: '🔤 Text', onclick: function () { addText(null); focusWords(); } }),
        el('button', { class: 'dz-btn', text: '▮▯ Barcode', title: 'Add a barcode to the back', onclick: addBarcode }),
        fileBtn('🖼 Picture', function (url) { loadImg(url).then(addImage); })
      ]),
      el('div', { class: 'dz-row' }, [D.bgIn, el('label', { class: 'dz-chk' }, [gradIn, ' fade to']), bg2In]),
      el('div', { class: 'dz-row' }, [
        fileBtn('🌄 Background picture', function (url) { loadImg(url).then(function (i) { D.bgImg = i; draw(); }); }),
        el('button', { class: 'dz-btn sm', text: '✕', title: 'Remove background picture', onclick: function () { D.bgImg = null; draw(); } })
      ]),
      stickers])
    ]);

    var top = el('div', { class: 'dz-top' }, [
      el('button', { class: 'dz-btn dz-back', text: '‹', title: 'Back', onclick: function () { D.root.classList.add('hidden'); } }),
      el('div', { class: 'dz-title', text: '🎨 Make a cover' }),
      el('div', { class: 'dz-hint', text: 'Drag to move · scroll to resize · Ctrl+V pastes a picture · Ctrl+Z undo · Alt = no snapping' }),
      el('div', { style: 'flex:1' }),
      el('button', { class: 'dz-btn', title: 'Clear', onclick: function () { if (!D.layers.length || confirm('Remove everything you added?')) { D.layers = []; D.sel = null; draw(); showProps(); } } }, ['🗑', el('span', { class: 'lbl', text: ' Clear' })]),
      el('button', { class: 'dz-btn', text: '↶', title: 'Undo (Ctrl+Z)', onclick: function () { undo(); } }),
      el('button', { class: 'dz-btn', text: '↷', title: 'Redo (Ctrl+Y)', onclick: function () { redo(); } }),
      el('button', { class: 'dz-btn', title: 'Print at the exact case size', onclick: printDesign }, ['🖨', el('span', { class: 'lbl', text: ' Print' })]),
      el('button', { class: 'dz-btn', title: 'PDF at the exact case size - print at 100% / Actual size', onclick: exportPdf }, ['📄', el('span', { class: 'lbl', text: ' PDF' })]),
      el('button', { class: 'dz-btn gold', title: 'Save PNG', onclick: exportPng }, ['💾', el('span', { class: 'lbl', text: ' Save PNG' })]),
      el('button', { class: 'dz-btn dz-close', text: '✕ Close', onclick: function () { D.root.classList.add('hidden'); } })
    ]);

    D.sizeNote = el('div', { class: 'dz-size' });
    D.stage = el('div', { class: 'dz-stage' }, [D.canvas, D.sizeNote]);
    D.tabs = el('div', { class: 'dz-tabs' });
    [['case', '📦', 'Case'], ['look', '🎮', 'Look'], ['logos', '⭐', 'Logos'], ['extras', '✨', 'Extras'], ['edit', '✏️', 'Edit']].forEach(function (t) {
      D.tabs.appendChild(el('button', { class: 'dz-tab', 'data-t': t[0], onclick: function () { setTab(t[0]); } }, [el('b', { text: t[1] }), el('span', { text: t[2] })]));
    });
    D.root = el('div', { class: 'dz', 'data-cg': '1', 'data-tab': 'look' }, [top, el('div', { class: 'dz-main' }, [D.stage, D.tabs, left, D.props])]);
    setTab('look');
    document.body.appendChild(D.root);

    D.canvas.addEventListener('pointerdown', onDown);
    D.canvas.addEventListener('dblclick', function () { if (D.sel && D.sel.type === 'text') focusWords(); });
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', function () { if (D && D.drag) { D.drag = null; D.guides = []; draw(); } });
    D.canvas.addEventListener('wheel', onWheel, { passive: false });
    document.addEventListener('keydown', function (e) {
      if (!D || D.root.classList.contains('hidden') || D.cutter) return;
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && D.sel) { e.preventDefault(); var c = Object.assign({}, D.sel); c.x += 40; c.y += 40; D.layers.push(c); D.sel = c; draw(); showProps(); return; }
      var nud = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (nud && D.sel) { e.preventDefault(); var st = e.shiftKey ? 40 : 6; D.sel.x += nud[0] * st; D.sel.y += nud[1] * st; draw(); return; }
      if ((e.key === 'Delete' || e.key === 'Backspace') && D.sel) { removeSel(); e.preventDefault(); }
    });
    window.addEventListener('resize', fitCanvas);
    // Ctrl+V a picture from anywhere (screenshot, copied image) / drag image files onto the cover
    document.addEventListener('paste', function (e) {
      if (!D || D.root.classList.contains('hidden') || D.cutter) return;
      var items = (e.clipboardData && e.clipboardData.items) || [];
      for (var i = 0; i < items.length; i++) if (items[i].type.indexOf('image') === 0) {
        e.preventDefault();
        var f = items[i].getAsFile();
        loadImg(URL.createObjectURL(f)).then(function (im) { if (e.shiftKey) showCutter(im, 'pasted'); else addImage(im); toast('Pasted — tip: use ✂ to cut out just a bit'); });
        return;
      }
    });
    D.stage.addEventListener('dragover', function (e) { e.preventDefault(); D.stage.classList.add('drop'); });
    D.stage.addEventListener('dragleave', function () { D.stage.classList.remove('drop'); });
    D.stage.addEventListener('drop', function (e) {
      e.preventDefault(); D.stage.classList.remove('drop');
      Array.prototype.forEach.call(e.dataTransfer.files || [], function (f) {
        if (f.type.indexOf('image') === 0) loadImg(URL.createObjectURL(f)).then(addImage);
      });
    });
    renderCases(); markLook(); updateRealBtn(); resizeCanvas(); showProps(); refreshLogos();

  }

  function renderCases() {
    var q = (D.caseSearch.value || '').toLowerCase().trim();
    var list = q ? CASES.filter(function (c) { return (c.name + ' ' + c.hint + ' ' + usesText(c)).toLowerCase().indexOf(q) >= 0; }) : CASES.filter(function (c) { return c.top; });
    D.caseList.innerHTML = '';
    list.slice(0, 8).forEach(function (c) {
      D.caseList.appendChild(el('button', { class: 'dz-case' + (c.key === D.caseKey ? ' on' : ''), onclick: function () {
        D.caseKey = c.key; D.caseSearch.value = ''; if (D.caseUndo) D.caseUndo.innerHTML = ''; renderCases(); resizeCanvas(); draw();
      } }, [el('b', { text: c.name }), consolesFor(c.key).length
        ? el('span', { class: 'dz-uses' }, consolesFor(c.key).map(function (u) { return el('i', { style: '--cc:' + consoleColor(u.key), text: u.name }); }))
        : el('span', { text: c.hint })]));
    });
    if (!list.length) D.caseList.appendChild(el('div', { class: 'dz-hint', text: 'No case matches that.' }));
    if (!q) D.caseList.appendChild(el('div', { class: 'dz-hint', text: '+ ' + (CASES.length - list.length) + ' more — search to find them' }));
    var c = caseOf(D.caseKey);
    D.caseLabel.textContent = 'Selected: ' + c.name + (usesText(c) ? ' (' + usesText(c) + ')' : '');
    D.frontChk.disabled = !!c.frontOnly;
  }

  function field(label, input) { return el('label', { class: 'dz-field' }, [el('span', { text: label }), input]); }

  function fileBtn(text, cb) {
    var inp = el('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: function (e) {
      var f = e.target.files[0]; if (!f) return;
      cb(URL.createObjectURL(f), f.name.replace(/\.[^.]+$/, ''));
      e.target.value = '';
    } });
    return el('span', {}, [inp, el('button', { class: 'dz-btn', text: text, onclick: function () { inp.click(); } })]);
  }
  function loadImg(url) {
    return new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = rej; i.src = url; });
  }

  function setLook(L) {
    var was = isLight(D.bg), now = isLight(L.bg);
    if (was !== now) D.layers.forEach(function (t) { // keep default-coloured text readable on the new background
      if (t.type !== 'text') return;
      if (t.color === '#1d1a24' || t.color === '#ffffff') {
        t.color = now ? '#1d1a24' : '#ffffff'; t.strokeColor = now ? '#ffffff' : '#1d1a24';
        if (!now && t.stroke === 0 && t.font !== 'Segoe UI Emoji') t.stroke = frontRect().h * 0.006;
      }
    });
    D.look = L;
    if (D.realBanner && D.realBanner.look !== L.key) D.realBanner = null;
    updateRealBtn();
    if (L.lib && D.autoReal !== false) autoRealBanner(L); D.banner = L.banner; D.bg = L.bg; D.bannerIn.value = L.banner; D.bgIn.value = L.bg; markLook(); draw(); }
  function updateRealBtn() {
    if (!D.realBtn) return;
    var L = D.look, on = D.realBanner && D.realBanner.look === L.key;
    D.realBtn.disabled = !L.lib || !window.__cgLib;
    D.realLogoBtn.disabled = !L.lib || !window.__cgLib;
    D.realLogoBtn.textContent = '⭐ Copy the real ' + L.name + ' logo';
    D.realBtn.textContent = on ? '✕ Remove the real ' + L.name + ' strip' : '🏷 Copy the real ' + L.name + ' strip from a real cover';
    D.realStatus.textContent = !L.lib ? 'The Cover Project section for this console isn\'t in the app, so it uses the drawn banner.' : (on ? 'Banner taken from: ' + D.realBanner.from : '');
  }

  // Grab the actual console banner strip off a real cover of that console.
  async function getRealBanner() {
    var L = D.look;
    if (D.realBanner && D.realBanner.look === L.key) { D.realBanner = null; D.autoReal = false; updateRealBtn(); draw(); return; }
    D.autoReal = true;
    if (!L.lib || !window.__cgLib) return;
    D.realBtn.disabled = true;
    try {
      var got = await fetchBanner(L);
      var im = await canvasToImg(got.canvas);
      D.realBanner = { look: L.key, img: im, layout: L.layout, from: got.from };
      draw();
    } catch (e) { D.realStatus.textContent = e.verify ? 'The site wants its human check first.' : 'Could not get a real banner: ' + (e.message || e); D.realBtn.disabled = false; return; }
    D.realBtn.disabled = false; updateRealBtn();
  }

  // Official look by default: quietly fetch (or reuse) the real banner for the chosen console.
  async function autoRealBanner(L) {
    if (!window.__cgLib || (D.realBanner && D.realBanner.look === L.key)) return;
    var token = D.autoToken = {};
    try {
      var got = await savedBanner(L);
      if (!got) { D.realStatus.textContent = 'Getting the real ' + L.name + ' banner…'; got = await fetchBanner(L); }
      if (token !== D.autoToken || D.look.key !== L.key) return;
      var im = await canvasToImg(got.canvas);
      D.realBanner = { look: L.key, img: im, layout: L.layout, from: got.from };
      updateRealBtn(); draw();
    } catch (e) { if (token === D.autoToken) D.realStatus.textContent = 'Couldn\'t copy the real ' + L.name + ' strip yet (' + (e.message || e) + '). Press the button to try again, or search a game below and click "Real banner".'; }
  }

  async function addRealLogo() {
    var L = D.look; if (!L.lib) return;
    D.realLogoBtn.disabled = true;
    try {
      var got = await fetchBanner(L);
      var logo = consoleLogo(got.canvas, L);
      addImage(await canvasToImg(logo));
      D.realStatus.textContent = 'Logo taken from: ' + got.from + ' (drag it anywhere)';
      saveLogoCanvas(logo, L.name + ' logo', true);
    } catch (e) { D.realStatus.textContent = e.verify ? 'The site wants its human check first.' : 'Could not get the logo: ' + (e.message || e); }
    D.realLogoBtn.disabled = false;
  }

  // Pull the console logo out of a real strip.
  //  1. turn vertical strips flat, 2. find the strip's own background colour,
  //  3. build a soft see-through matte (no jagged holes), 4. keep only the logo
  //  (the first / biggest cluster of marks), dropping things like "XBOX LIVE".
  function consoleLogo(strip, look) {
    var L = typeof look === 'string' ? LOOKS.find(function (x) { return x.key === look; }) : look;
    var W = strip.width, H = strip.height, c = document.createElement('canvas'), x;
    if (L && L.layout === 'wii') { c.width = W; c.height = H; x = c.getContext('2d'); x.drawImage(strip, 0, 0); }
    else if (L && ((L.layout === 'left' && L.down) || L.layout === 'spine')) {
      c.width = H; c.height = W; x = c.getContext('2d'); x.translate(0, W); x.rotate(-Math.PI / 2); x.drawImage(strip, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0);
    } else if (L && (L.layout === 'right' || L.layout === 'left')) {
      var top0 = (L.key === 'ds' || L.key === '3ds') ? Math.round(H * 0.22) : 0, hh2 = H - top0;
      c.width = hh2; c.height = W; x = c.getContext('2d'); x.translate(hh2, 0); x.rotate(Math.PI / 2); x.drawImage(strip, 0, top0, W, hh2, 0, 0, W, hh2); x.setTransform(1, 0, 0, 1, 0, 0);
    } else { c.width = W; c.height = H; x = c.getContext('2d'); x.drawImage(strip, 0, 0); }
    return matteLogo(c, L ? (L.layout === 'top' ? 'first' : L.layout === 'wii' ? 'all' : 'longest') : 'all', !(L && (L.layout === 'top' || L.layout === 'wii')));
  }

  function matteLogo(c, pick, useCols) {
    var w = c.width, h = c.height, x = c.getContext('2d', { willReadFrequently: true });
    var id = x.getImageData(0, 0, w, h), d = id.data, i, k;
    // background = the most common colour of each row and of each column (handles gradients and
    // slivers of artwork at the edges); a pixel is background if it matches either.
    function modeOf(get, n) {
      var hist = new Map(), best = -1, bestKey = 0;
      for (var t = 0; t < n; t++) { var q = get(t); var key = ((q[0] >> 4) << 8) | ((q[1] >> 4) << 4) | (q[2] >> 4); var e = hist.get(key); if (!e) { e = [0, 0, 0, 0]; hist.set(key, e); } e[0]++; e[1] += q[0]; e[2] += q[1]; e[3] += q[2]; if (e[0] > best) { best = e[0]; bestKey = key; } }
      var m = hist.get(bestKey); return [m[1] / m[0], m[2] / m[0], m[3] / m[0], m[0] / n];
    }
    function pix(px, py) { var j = (py * w + px) * 4; return [d[j], d[j + 1], d[j + 2]]; }
    var px, py;
    var gbg = modeOf(function (t) { return pix(t % w, Math.floor(t / w)); }, w * h);
    var br = gbg[0], bg = gbg[1], bb = gbg[2];
    // local background per row / column: median of the pixels that are shades of the strip colour
    // (so the logo itself never counts as background), which follows gradients smoothly
    function localBg(get, n) {
      var R = [], G = [], B = [];
      for (var t = 0; t < n; t++) { var q = get(t); if (Math.abs(q[0] - br) + Math.abs(q[1] - bg) + Math.abs(q[2] - bb) < 170) { R.push(q[0]); G.push(q[1]); B.push(q[2]); } }
      if (R.length < n * 0.2) return [br, bg, bb, 0, false];
      function md(v) { v.sort(function (x1, x2) { return x1 - x2; }); return v[v.length >> 1]; }
      return [md(R), md(G), md(B), R.length / n, true];
    }
    var rowBg = [], colBg = [];
    for (py = 0; py < h; py++) rowBg.push(localBg(function (t) { return pix(t, py); }, w));
    for (px = 0; px < w; px++) colBg.push(localBg(function (t) { return pix(px, t); }, h));
    function dist(j, c) { return Math.abs(d[j] - c[0]) + Math.abs(d[j + 1] - c[1]) + Math.abs(d[j + 2] - c[2]); }
    var alpha = new Float32Array(w * h), lo = 40, hi = 110;
    var bgAt = new Float32Array(w * h * 3);
    for (py = 0; py < h; py++) for (px = 0; px < w; px++) {
      i = (py * w + px) * 4;
      var rb = rowBg[py], cb = colBg[px];
      // only trust a row/column background if it really dominates that line
      var dr = rb[4] ? dist(i, rb) : 999, dc = cb[4] ? dist(i, cb) : 999, dg = dist(i, gbg);
      var dd = Math.min(dr, dc, dg), ref = dd === dr ? rb : dd === dc ? cb : gbg;
      var p3 = (py * w + px) * 3; bgAt[p3] = ref[0]; bgAt[p3 + 1] = ref[1]; bgAt[p3 + 2] = ref[2];
      alpha[py * w + px] = Math.max(0, Math.min(1, (dd - lo) / (hi - lo)));
    }
    var col = new Float32Array(w), thr = h * 0.03;
    for (px = 0; px < w; px++) { var sum = 0; for (py = 0; py < h; py++) sum += alpha[py * w + px]; col[px] = sum; }
    var runs = [], start = -1, gap = 0, maxGap = Math.max(4, h * 0.55);
    for (px = 0; px < w; px++) {
      if (col[px] > thr) { if (start < 0) start = px; gap = 0; }
      else if (start >= 0) { gap++; if (gap > maxGap) { runs.push([start, px - gap]); start = -1; gap = 0; } }
    }
    if (start >= 0) runs.push([start, w - 1 - gap]);
    runs = runs.filter(function (r) { return r[1] - r[0] > h * 0.25; });
    var x0 = 0, x1 = w - 1;
    if (runs.length && pick === 'first') { x0 = runs[0][0]; x1 = runs[0][1]; }
    else if (runs.length && pick === 'longest') { var best = runs.reduce(function (a, b) { return (b[1] - b[0]) > (a[1] - a[0]) ? b : a; }); x0 = best[0]; x1 = best[1]; }
    else if (runs.length) { x0 = runs[0][0]; x1 = runs[runs.length - 1][1]; }
    var y0 = h, y1 = -1;
    for (py = 0; py < h; py++) { var rsum = 0; for (px = x0; px <= x1; px++) rsum += alpha[py * w + px]; if (rsum > (x1 - x0 + 1) * 0.01) { if (py < y0) y0 = py; y1 = py; } }
    if (y1 < 0) { y0 = 0; y1 = h - 1; }
    var pad = Math.round(h * 0.03);
    x0 = Math.max(0, x0 - pad); x1 = Math.min(w - 1, x1 + pad); y0 = Math.max(0, y0 - pad); y1 = Math.min(h - 1, y1 + pad);
    var ow = x1 - x0 + 1, oh = y1 - y0 + 1, out = document.createElement('canvas'); out.width = ow; out.height = oh;
    var ox = out.getContext('2d'), od = ox.createImageData(ow, oh), o = od.data;
    for (py = 0; py < oh; py++) for (px = 0; px < ow; px++) {
      var si = (py + y0) * w + (px + x0), a = alpha[si], s4 = si * 4, o4 = (py * ow + px) * 4;
      if (a <= 0) { o[o4 + 3] = 0; continue; }
      var inv = 1 / Math.max(a, 0.15);
      var b3 = si * 3;
      o[o4] = Math.max(0, Math.min(255, (d[s4] - (1 - a) * bgAt[b3]) * inv));
      o[o4 + 1] = Math.max(0, Math.min(255, (d[s4 + 1] - (1 - a) * bgAt[b3 + 1]) * inv));
      o[o4 + 2] = Math.max(0, Math.min(255, (d[s4 + 2] - (1 - a) * bgAt[b3 + 2]) * inv));
      o[o4 + 3] = Math.round(a * 255);
    }
    ox.putImageData(od, 0, 0);
    return out;
  }

  async function savedBanner(L) {
    if (D.bannerCache[L.key]) return D.bannerCache[L.key];
    if (!native('cgCacheGet')) return null;
    try {
      var v = await window.cgCacheGet('banner6_' + L.key);
      if (!v) return null;
      var o = JSON.parse(v), im = await loadImg(o.png);
      var c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0);
      return (D.bannerCache[L.key] = { canvas: c, from: o.from });
    } catch (e) { return null; }
  }
  async function fetchBanner(L) {
    var saved = await savedBanner(L);
    if (saved) return saved;
    D.realStatus.textContent = 'Finding a ' + L.name + ' cover…';
    {
      var games = (await window.__cgLib.listFor(L.lib)) || [];
      if (!games.length) throw new Error(window.__cgLib.offline ? 'no ' + L.name + ' covers saved for offline yet' : 'no games found');
      var tries = 0, got = null, lastErr = null, bestCand = null, goodCount = 0;
      for (var i = 0; i < games.length && tries < 14 && !got; i++) {
        var g = games[Math.floor(Math.random() * games.length)];
        tries++;
        try {
          var covers = await window.__cgLib.covers(g);
          if (!covers.length) continue;
          var img = await loadImg(await window.__cgLib.image(covers[0], g, 0));
          var b = cropBanner(img, L.layout, L.key);
          if (b && stripLooksRight(b, L)) {
            var cand = { canvas: b, from: g.t, size: b.width * b.height };
            if (!bestCand || cand.size > bestCand.size) bestCand = cand;
            if (++goodCount >= 3) got = bestCand; // keep the sharpest of 3 good ones
          }
        } catch (e) { if (e.verify) throw e; lastErr = e; }
      }
      if (!got && bestCand) got = bestCand;
      if (!got) throw new Error('could not find a usable cover' + (lastErr ? ' (' + (lastErr.message || lastErr) + ')' : ''));
      D.bannerCache[L.key] = got;
      if (native('cgCachePut')) { try { window.cgCachePut('banner6_' + L.key, JSON.stringify({ png: got.canvas.toDataURL('image/png'), from: got.from })); } catch (e) {} }
      return got;
    }
  }

  // Standard strip sizes on real covers (fraction of the front's width for right strips,
  // of the height for top bands), measured from real Wii/360/One/PS3/PS4/PS5/3DS/DS covers.
  var STRIP = { wii: 0.13, '3ds': 0.10, ds: 0.12, x360: 0.12, xone: 0.075, ps3: 0.085, ps3e: 0.085, ps4: 0.08, ps5: 0.10 };
  function frontOf(img) { var W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, fx = W / H > 1.15 ? Math.round(W * 0.525) : 0; return { fx: fx, fw: W - fx, H: H }; }
  // Cut the console strip off a real cover: start from the standard size, then snap to the
  // strongest colour edge nearby so it lines up exactly with that cover.
  function cropBanner(img, layout, key) {
    var L = key ? LOOKS.find(function (x) { return x.key === key; }) : LOOKS.find(function (x) { return x.layout === layout; });
    if (!L || L.layout === 'none') return null;
    var F = frontOf(img), fx = F.fx, fw = F.fw, H = F.H, exp = STRIP[L.key] || 0.09;
    var s = Math.min(1, 500 / fw), w = Math.max(10, Math.round(fw * s)), h = Math.max(10, Math.round(H * s));
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, fx, 0, fw, H, 0, 0, w, h);
    var d = x.getImageData(0, 0, w, h).data;
    function lum(px, py) { var i = (py * w + px) * 4; return [d[i], d[i + 1], d[i + 2]]; }
    var best = -1, at = 0, k, a, b, diff, lo, hi;
    if (L.layout === 'spine') { // Xbox One / early PS3: the console marking runs down the spine
      var W0 = img.naturalWidth || img.width;
      if (W0 / H < 1.15) return null;
      var sx0 = Math.round(W0 * 0.476), sw0 = Math.round(W0 * 0.048);
      var sh0 = L.spinePart === 'top' ? Math.round(H * 0.3) : H;
      return scaled(img, sx0, 0, sw0, sh0, 3000);
    }
    if (L.layout === 'wii') { // the white tab with the Wii logo, top-right of the front
      return scaled(img, fx + Math.round(fw * 0.72), 0, Math.round(fw * 0.28), Math.round(H * exp), 3000);
    }
    if (L.layout === 'left') {
      lo = Math.round(w * exp * 0.6); hi = Math.round(w * exp * 1.5);
      for (var lx = Math.max(1, lo); lx < Math.min(w - 1, hi); lx++) {
        diff = 0; for (k = 0; k < h; k += 2) { a = lum(lx - 1, k); b = lum(lx + 1, k); diff += Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]); }
        diff /= h / 2; diff *= 1 - Math.abs(lx / w - exp) / exp * 0.5;
        if (diff > best) { best = diff; at = lx; }
      }
      if (best < 12) at = Math.round(w * exp);
      return scaled(img, fx, 0, Math.round(at / s), H, 3000);
    }
    if (L.layout === 'right') {
      lo = Math.round(w * (1 - exp * 1.5)); hi = Math.round(w * (1 - exp * 0.6));
      for (var cx = Math.max(1, lo); cx < Math.min(w - 1, hi); cx++) {
        diff = 0; for (k = 0; k < h; k += 2) { a = lum(cx - 1, k); b = lum(cx + 1, k); diff += Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]); }
        diff /= h / 2; diff *= 1 - Math.abs((w - cx) / w - exp) / exp * 0.5; // prefer close to the standard size
        if (diff > best) { best = diff; at = cx; }
      }
      if (best < 12) at = Math.round(w * (1 - exp));
      var sx = Math.round(at / s);
      return scaled(img, fx + sx, 0, fw - sx, H, 3000);
    }
    lo = Math.round(h * exp * 0.6); hi = Math.round(h * exp * 1.5);
    for (var cy = Math.max(1, lo); cy < Math.min(h - 1, hi); cy++) {
      diff = 0; for (k = 0; k < w; k += 2) { a = lum(k, cy - 1); b = lum(k, cy + 1); diff += Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]); }
      diff /= w / 2; diff *= 1 - Math.abs(cy / h - exp) / exp * 0.5;
      if (diff > best) { best = diff; at = cy; }
    }
    if (best < 12) at = Math.round(h * exp);
    // trim to the rows that still match the band's own colour (no game art underneath)
    var refs = []; for (k = 0; k < w; k += 3) refs.push(lum(k, Math.max(1, Math.round(at * 0.15))));
    var rc = [0, 1, 2].map(function (q) { var v = refs.map(function (p) { return p[q]; }).sort(function (m, n) { return m - n; }); return v[v.length >> 1]; });
    var last = 0, miss2 = 0;
    for (var ry = 0; ry < Math.min(h, at * 1.3); ry++) {
      var nn = 0, tot = 0;
      for (k = 0; k < w; k += 3) { var pp = lum(k, ry); tot++; if (Math.abs(pp[0] - rc[0]) + Math.abs(pp[1] - rc[1]) + Math.abs(pp[2] - rc[2]) < 90) nn++; }
      if (nn / tot >= 0.45) { last = ry; miss2 = 0; } else if (++miss2 > 2) break;
    }
    if (last > at * 0.5 && last < at) at = last + 1;
    return scaled(img, fx, 0, fw, Math.round(at / s), 3000);
  }


  // Does a cut strip look like that console's real strip? (used to skip unusual covers)
  function stripLooksRight(c, L) {
    var w = Math.min(200, c.width), h = Math.min(200, c.height), t = document.createElement('canvas'); t.width = w; t.height = h;
    var x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, w, h);
    var d = x.getImageData(0, 0, w, h).data, n = w * h, white = 0, dark = 0, blue = 0, lum = 0;
    for (var i = 0; i < n; i++) {
      var r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], l = r * 0.3 + g * 0.59 + b * 0.11; lum += l;
      if (l > 200) white++; if (l < 70) dark++; if (b > r + 40 && b > g + 20) blue++;
    }
    white /= n; dark /= n; blue /= n; lum /= n;
    switch (L.key) {
      case 'wii': case '3ds': case 'ds': case 'ps5': return white > 0.55;
      case 'x360': return white > 0.45;
      case 'ps4': return blue > 0.5;
      case 'ps3': return dark > 0.38;
      case 'xone': case 'ps3e': return dark > 0.45;
    }
    return true;
  }

  function markLook() { D.looks.querySelectorAll('.dz-look').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-k') === D.look.key); }); }

  function resizeCanvas() {
    var d = dims();
    var oldF = D.lastFront;
    D.canvas.width = d.W; D.canvas.height = d.H;
    var nf = frontRect();
    if (oldF) D.layers.forEach(function (L) {
      if (L.fit) { applyFit(L); return; } // whole cover / front / back / spine: stretch to the new case
      var s = nf.h / oldF.h; // logos and text: same spot on the front, same shape
      L.x = nf.x + (L.x - oldF.x) * s; L.y = nf.y + (L.y - oldF.y) * s;
      if (L.type === 'text') L.size *= s; else { L.w *= s; if (L.fixedH) L.h *= s; }
    });
    else D.layers.forEach(applyFit);
    D.lastFront = nf;
    D.canvas.style.background = caseOf(D.caseKey).disc ? 'transparent' : '#fff';
    D.canvas.style.borderRadius = caseOf(D.caseKey).disc ? '50%' : '3px';
    var c = caseOf(D.caseKey);
    D.sizeNote.textContent = (d.front ? 'Front only' : 'Full wrap') + ' · ' + Math.round(d.W / MM) + ' × ' + c.h + ' mm' + (d.spine ? ' · spine ' + c.spine + ' mm' : '') + ' · ' + d.W + '×' + d.H + ' px @300dpi';
    fitCanvas();
  }
  function fitCanvas() {
    if (!D || !D.stage) return;
    var r = D.stage.getBoundingClientRect();
    var s = Math.min((r.width - 40) / D.canvas.width, (r.height - 70) / D.canvas.height);
    D.canvas.style.width = Math.max(100, D.canvas.width * s) + 'px';
    D.canvas.style.height = Math.max(100, D.canvas.height * s) + 'px';
  }

  /* ---------- layers ---------- */
  function isLight(hex) { var n = parseInt(String(hex).slice(1), 16); return ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) > 150; }
  function addText(text, o) {
    o = o || {};
    var f = frontRect(), light = isLight(D.bg);
    var ph = text == null;
    var L = { type: 'text', text: ph ? 'Text' : text, placeholder: ph, x: f.x + f.w / 2, y: f.y + f.h * (o.y || 0.5), size: f.h * (o.size || 0.06), font: o.font || 'Arial Black',
      color: light ? '#1d1a24' : '#ffffff', stroke: o.stroke === undefined ? (light ? 0 : f.h * 0.006) : o.stroke, strokeColor: light ? '#ffffff' : '#1d1a24', rot: 0 };
    D.layers.push(L); D.sel = L; draw(); showProps();
  }
  function addImage(img) {
    var f = frontRect();
    var w = Math.min(f.w * 0.7, img.naturalWidth * 3);
    var L = { type: 'img', img: img, x: f.x + f.w / 2, y: f.y + f.h * 0.4, w: w, rot: 0, opacity: 1 };
    D.layers.push(L); D.sel = L; draw(); showProps();
  }
  function removeSel() { D.layers = D.layers.filter(function (l) { return l !== D.sel; }); D.sel = null; draw(); showProps(); }

  function textMetrics(L, ctx) {
    ctx.font = L.size + 'px "' + L.font + '"';
    var lines = String(L.text).split('\n');
    var w = 0; lines.forEach(function (ln) { w = Math.max(w, ctx.measureText(ln).width); });
    var lh = L.size * 1.08;
    return { lines: lines, w: w + L.stroke, h: lh * lines.length, lh: lh };
  }
  function bounds(L) {
    if (L.type === 'text') { var m = textMetrics(L, D.ctx); return { w: m.w, h: m.h }; }
    return { w: L.w, h: L.fixedH ? L.h : L.w * L.img.naturalHeight / L.img.naturalWidth };
  }

  /* ---------- drawing ---------- */
  /* ---------- history (Ctrl+Z / Ctrl+Y) and autosave ---------- */
  function snapshot() {
    return { caseKey: D.caseKey, frontOnly: D.frontOnly, look: D.look.key, banner: D.banner, spineText: D.spineText, bg: D.bg, bg2: D.bg2, grad: D.grad,
      bgImg: D.bgImg, realBanner: D.realBanner, layers: D.layers.map(function (l) { return Object.assign({}, l); }) };
  }
  function restore(sn) {
    D.restoring = true; try { restore2(sn); } finally { D.restoring = false; }
  }
  function restore2(sn) {
    D.caseKey = sn.caseKey; D.frontOnly = sn.frontOnly; D.look = LOOKS.find(function (l) { return l.key === sn.look; }) || LOOKS[0];
    D.banner = sn.banner; D.spineText = sn.spineText; D.bg = sn.bg; D.bg2 = sn.bg2; D.grad = sn.grad; D.bgImg = sn.bgImg; D.realBanner = sn.realBanner;
    D.layers = sn.layers.map(function (l) { return Object.assign({}, l); }); D.sel = null;
    D.bannerIn.value = D.banner; D.spineIn.value = D.spineText || ''; D.bgIn.value = D.bg; D.frontChk.checked = D.frontOnly;
    renderCases(); markLook(); updateRealBtn(); D.lastFront = null; resizeCanvas(); draw(); showProps();
  }
  var histTimer;
  function remember() { // called after every change; groups quick edits together
    clearTimeout(histTimer);
    histTimer = setTimeout(function () {
      D.undo.push(snapshot()); if (D.undo.length > 60) D.undo.shift(); D.redo = [];
      autosave();
    }, 350);
  }
  function undo() { if (D.undo.length < 2) return; D.redo.push(D.undo.pop()); restore(D.undo[D.undo.length - 1]); toast('Undo'); }
  function redo() { var sn = D.redo.pop(); if (!sn) return; D.undo.push(sn); restore(sn); toast('Redo'); }

  var saveTimer;
  function autosave() {
    if (!native('cgCachePut')) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try {
        var sn = snapshot(), imgs = [];
        function ref(im) { if (!im) return null; var i = imgs.indexOf(im); if (i < 0) { imgs.push(im); i = imgs.length - 1; } return i; }
        var out = { v: 1, caseKey: sn.caseKey, frontOnly: sn.frontOnly, look: sn.look, banner: sn.banner, spineText: sn.spineText, bg: sn.bg, bg2: sn.bg2, grad: sn.grad,
          bgImg: ref(sn.bgImg), realBanner: sn.realBanner ? { look: sn.realBanner.look, layout: sn.realBanner.layout, from: sn.realBanner.from, img: ref(sn.realBanner.img) } : null,
          layers: sn.layers.map(function (l) { var c = Object.assign({}, l); if (l.img) c.img = ref(l.img); if (l.wholeImg) c.wholeImg = ref(l.wholeImg); if (l.frontImg) c.frontImg = ref(l.frontImg); return c; }) };
        out.images = imgs.map(function (im) {
          var c = document.createElement('canvas'), k = Math.min(1, 3600 / Math.max(im.naturalWidth, im.naturalHeight));
          c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/png');
        });
        window.cgCachePut('design_autosave', JSON.stringify(out));
      } catch (e) {}
    }, 1500);
  }
  async function loadAutosave() {
    if (!native('cgCacheGet')) return false;
    try {
      var v = await window.cgCacheGet('design_autosave'); if (!v) return false;
      var o = JSON.parse(v); if (!o.v) return false;
      var imgs = await Promise.all((o.images || []).map(loadImg));
      var sn = { caseKey: o.caseKey, frontOnly: o.frontOnly, look: o.look, banner: o.banner, spineText: o.spineText, bg: o.bg, bg2: o.bg2, grad: o.grad,
        bgImg: o.bgImg == null ? null : imgs[o.bgImg],
        realBanner: o.realBanner ? { look: o.realBanner.look, layout: o.realBanner.layout, from: o.realBanner.from, img: imgs[o.realBanner.img] } : null,
        layers: o.layers.map(function (l) {
          var c = Object.assign({}, l);
          if (l.type === 'img') { c.img = imgs[l.img]; c.wholeImg = typeof l.wholeImg === 'number' ? imgs[l.wholeImg] : null; c.frontImg = typeof l.frontImg === 'number' ? imgs[l.frontImg] : null; }
          return c;
        }).filter(function (l) { return l.type !== 'img' || l.img; }) };
      restore(sn); D.undo = [snapshot()];
      return true;
    } catch (e) { return false; }
  }

  function draw(forExport) {
    if (!forExport && D.undo && !D.restoring) remember();
    var ctx = D.ctx, d = dims(), st = D.look, f = frontRect(), sp = spineRect(), bk = backRect();
    ctx.save();
    ctx.clearRect(0, 0, d.W, d.H);
    if (D.grad) { var g = ctx.createLinearGradient(0, 0, 0, d.H); g.addColorStop(0, D.bg); g.addColorStop(1, D.bg2); ctx.fillStyle = g; }
    else ctx.fillStyle = D.bg;
    ctx.fillRect(0, 0, d.W, d.H);
    if (D.bgImg) {
      var im = D.bgImg, s = Math.max(f.w / im.naturalWidth, f.h / im.naturalHeight), iw = im.naturalWidth * s, ih = im.naturalHeight * s;
      ctx.save(); ctx.beginPath(); ctx.rect(f.x, f.y, f.w, f.h); ctx.clip();
      ctx.drawImage(im, f.x + (f.w - iw) / 2, f.y + (f.h - ih) / 2, iw, ih); ctx.restore();
    }
    var bh = Math.round(f.h * 0.085);
    if (sp) { // spine
      ctx.fillStyle = st.layout === 'none' ? D.bg : (st.layout === 'top' && st.strip !== '#ffffff' ? (st.strip2 || st.strip) : st.strip);
      ctx.fillRect(sp.x, sp.y, sp.w, sp.h);
      var col = st.layout !== 'none' ? st.text : (isLight(D.bg) ? '#1d1a24' : '#ffffff');
      ctx.save(); ctx.translate(sp.x + sp.w / 2, sp.y); ctx.rotate(Math.PI / 2);
      ctx.fillStyle = col; ctx.textBaseline = 'middle';
      ctx.font = 'bold ' + Math.round(sp.w * 0.42) + 'px "Segoe UI", Arial, sans-serif';
      var spineLabel = st.spineText && D.banner === st.banner ? st.spineText : D.banner;
      if (st.spineOnly) spineLabel = D.banner;
      if (spineLabel && D.allowDrawn && !(D.realBanner && D.realBanner.look === st.key)) { ctx.textAlign = 'left'; ctx.fillText(spineLabel, sp.w * 0.5, 0); }
      if (D.spineText) { ctx.font = 'bold ' + Math.round(sp.w * 0.5) + 'px "Arial Black", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(D.spineText, sp.h * 0.55, 0); }
      ctx.restore();
    }
    D.layers.forEach(function (L) {
      if (L.placeholder && forExport) return; // untouched "Text" never ends up in the saved cover
      if (L.hidden) return; // its back/spine area isn't on this cover
      ctx.save(); ctx.translate(L.x, L.y); ctx.rotate(L.rot * Math.PI / 180);
      if (L.placeholder) ctx.globalAlpha = 0.4;
      if (L.type === 'text') {
        var m = textMetrics(L, ctx);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        m.lines.forEach(function (ln, i) {
          var y = -m.h / 2 + m.lh * (i + 0.5);
          if (L.stroke > 0) { ctx.strokeStyle = L.strokeColor; ctx.lineWidth = L.stroke; ctx.strokeText(ln, 0, y); }
          ctx.fillStyle = L.color; ctx.fillText(ln, 0, y);
        });
      } else { var b = bounds(L); ctx.globalAlpha = L.opacity; ctx.drawImage(L.img, -b.w / 2, -b.h / 2, b.w, b.h); }
      ctx.restore();
    });
    // console strip goes on top, like on real covers
    drawConsoleStrip(ctx, st, f, bk, sp);
    if (!forExport) {
      if (sp) {
        ctx.setLineDash([18, 14]); ctx.strokeStyle = 'rgba(255,0,120,.65)'; ctx.lineWidth = Math.max(3, d.W / 800);
        [sp.x, sp.x + sp.w].forEach(function (x) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, d.H); ctx.stroke(); });
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255,0,120,.65)'; ctx.font = 'bold ' + Math.round(d.H * 0.02) + 'px Segoe UI'; ctx.textAlign = 'center';
        ctx.fillText('BACK', bk.x + bk.w / 2, d.H - d.H * 0.02); ctx.fillText('FRONT', f.x + f.w / 2, d.H - d.H * 0.02);
      }
      (D.guides || []).forEach(function (gd) {
        ctx.save(); ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = Math.max(3, d.W / 900); ctx.beginPath();
        if (gd.x != null) { ctx.moveTo(gd.x, 0); ctx.lineTo(gd.x, d.H); } else { ctx.moveTo(f.x, gd.y); ctx.lineTo(f.x + f.w, gd.y); }
        ctx.stroke(); ctx.restore();
      });
      if (D.sel) {
        var bb = bounds(D.sel);
        ctx.save(); ctx.translate(D.sel.x, D.sel.y); ctx.rotate(D.sel.rot * Math.PI / 180);
        ctx.setLineDash([16, 10]); ctx.strokeStyle = '#ffb703'; ctx.lineWidth = Math.max(4, d.W / 600);
        ctx.strokeRect(-bb.w / 2 - 10, -bb.h / 2 - 10, bb.w + 20, bb.h + 20); ctx.restore();
      }
    }
    ctx.restore();
    if (caseOf(D.caseKey).disc) discMask(ctx, d, forExport);
  }
  function discMask(ctx, d, forExport) {
    var cx = d.W / 2, cy = d.H / 2, R = d.W / 2, hole = d.W * (15 / 120) / 2 * 2.2; // ~33 mm clear hub area
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.arc(cx, cy, d.W * (7.5 / 120), 0, Math.PI * 2, true); ctx.fill('evenodd');
    ctx.restore();
    if (!forExport) {
      ctx.save(); ctx.setLineDash([12, 10]); ctx.strokeStyle = 'rgba(255,0,120,.6)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, hole, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }
  function stripSize(st, f) { return st.layout === 'right' ? Math.round(f.w * 0.085) : Math.round(f.h * 0.085); }
  function drawConsoleStrip(ctx, st, f, bk, sp) {
    if (st.layout === 'none') return;
    var RB = D.realBanner && D.realBanner.look === st.key ? D.realBanner : null;
    var sz = stripSize(st, f);
    if (RB && RB.layout === 'spine') {
      if (!sp) return;
      var hh = RB.img.naturalHeight * sp.w / RB.img.naturalWidth;
      ctx.drawImage(RB.img, sp.x, sp.y, sp.w, Math.min(sp.h, hh));
      return;
    }
    if (!RB && !D.allowDrawn) return; // never show a remake unless asked
    if (st.layout === 'spine') return; // nothing on the front for these
    if (RB) { // the genuine strip, cut from a real cover
      if (RB.layout === 'right') { var w = Math.min(f.w * 0.2, f.h * RB.img.naturalWidth / RB.img.naturalHeight); ctx.drawImage(RB.img, f.x + f.w - w, f.y, w, f.h); }
      else if (RB.layout === 'left') { var wl = Math.min(f.w * 0.2, f.h * RB.img.naturalWidth / RB.img.naturalHeight); ctx.drawImage(RB.img, f.x, f.y, wl, f.h); }
      else if (RB.layout === 'wii') {
        var tw = f.w * 0.28, th = tw * RB.img.naturalHeight / RB.img.naturalWidth;
        ctx.fillStyle = '#ffffff'; ctx.fillRect(f.x, f.y, f.w, f.h * 0.022);
        ctx.drawImage(RB.img, f.x + f.w - tw, f.y, tw, th);
      }
      else { var h = Math.min(f.h * 0.25, f.w * RB.img.naturalHeight / RB.img.naturalWidth); ctx.drawImage(RB.img, f.x, f.y, f.w, h); }
      return;
    }
    ctx.save();
    if (st.layout === 'wii') { // thin white band + rounded white tab top-right with the Wii wordmark
      ctx.fillStyle = '#ffffff'; ctx.fillRect(f.x, f.y, f.w, f.h * 0.022);
      var tw2 = f.w * 0.26, th2 = f.h * 0.105, tx2 = f.x + f.w - tw2;
      ctx.beginPath(); ctx.moveTo(tx2 - th2 * 0.6, f.y); ctx.quadraticCurveTo(tx2, f.y, tx2, f.y + th2 * 0.5);
      ctx.quadraticCurveTo(tx2, f.y + th2, tx2 + th2 * 0.5, f.y + th2); ctx.lineTo(f.x + f.w, f.y + th2); ctx.lineTo(f.x + f.w, f.y); ctx.closePath(); ctx.fill();
      if (D.banner) { ctx.fillStyle = st.text; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
        ctx.font = st.weight + ' ' + Math.round(th2 * 0.62) + 'px ' + st.font; ctx.fillText(D.banner, tx2 + tw2 * 0.55, f.y + th2 * 0.52); }
      ctx.restore(); return;
    }
    if (st.layout === 'left') {
      var sl = Math.round(f.w * (STRIP[st.key] || 0.09));
      ctx.fillStyle = st.strip; ctx.fillRect(f.x, f.y, sl, f.h);
      if (st.edge) { ctx.fillStyle = st.edge; ctx.fillRect(f.x + sl - Math.max(2, sl * 0.03), f.y, Math.max(2, sl * 0.03), f.h); }
      if (D.banner) {
        ctx.fillStyle = st.text; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
        ctx.font = (st.weight || '900') + ' ' + Math.round(sl * 0.45) + 'px ' + st.font;
        if (st.down) { ctx.translate(f.x + sl / 2, f.y + f.h * 0.04); ctx.rotate(Math.PI / 2); if (st.dot) { ctx.beginPath(); ctx.arc(sl * 0.25, 0, sl * 0.25, 0, Math.PI * 2); ctx.fill(); } ctx.fillText(D.banner, st.dot ? sl * 0.65 : 0, 0); }
        else { ctx.translate(f.x + sl / 2, f.y + f.h * 0.96); ctx.rotate(-Math.PI / 2); ctx.fillText(D.banner, 0, 0); }
      }
      ctx.restore(); return;
    }
    if (st.layout === 'right') {
      var x0 = f.x + f.w - sz;
      ctx.fillStyle = st.strip; ctx.fillRect(x0, f.y, sz, f.h);
      if (st.edge) { ctx.fillStyle = st.edge; ctx.fillRect(x0, f.y, Math.max(2, sz * 0.03), f.h); }
      if (D.banner) {
        ctx.fillStyle = st.text; ctx.textBaseline = 'middle';
        if (st.layout === 'right') { // reads bottom-to-top like real 3DS inserts
          ctx.translate(x0 + sz / 2, f.y + f.h * 0.5); ctx.rotate(-Math.PI / 2);
          ctx.font = (st.weight || '900') + ' ' + Math.round(sz * 0.5) + 'px ' + st.font; ctx.textAlign = 'center';
          ctx.fillText(D.banner, f.h * 0.28, 0);
        } else { // Wii: logo sits flat at the top of the strip
          ctx.font = (st.weight || '700') + ' ' + Math.round(sz * 0.48) + 'px ' + st.font; ctx.textAlign = 'center';
          ctx.fillText(D.banner, x0 + sz / 2, f.y + sz * 0.62);
        }
      }
    } else {
      if (st.strip2) { var g = ctx.createLinearGradient(0, f.y, 0, f.y + sz); g.addColorStop(0, st.strip); g.addColorStop(1, st.strip2); ctx.fillStyle = g; } else ctx.fillStyle = st.strip;
      ctx.fillRect(f.x, f.y, f.w, sz);
      if (st.edge) { ctx.fillStyle = st.edge; ctx.fillRect(f.x, f.y + sz - sz * 0.04, f.w, sz * 0.04); }
      if (D.banner) {
        var tx = f.x + f.w * 0.045;
        if (st.dot) { ctx.fillStyle = st.dot; ctx.beginPath(); ctx.arc(tx + sz * 0.25, f.y + sz / 2, sz * 0.25, 0, Math.PI * 2); ctx.fill(); tx += sz * 0.65; }
        ctx.fillStyle = st.text; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
        ctx.font = (st.weight || '900') + ' ' + Math.round(sz * 0.5) + 'px ' + st.font;
        ctx.fillText(D.banner, tx, f.y + sz * 0.52);
        if (st.right2) { ctx.textAlign = 'right'; ctx.font = '600 ' + Math.round(sz * 0.26) + 'px "Segoe UI",Arial'; ctx.fillText(st.right2, f.x + f.w * 0.96, f.y + sz * 0.52); }
      }
    }
    ctx.restore();
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  /* ---------- mouse ---------- */
  function toCanvas(e, cv) {
    cv = cv || D.canvas; var r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height };
  }
  function hit(p) {
    for (var i = D.layers.length - 1; i >= 0; i--) {
      var L = D.layers[i], b = bounds(L), a = -L.rot * Math.PI / 180, dx = p.x - L.x, dy = p.y - L.y;
      var rx = dx * Math.cos(a) - dy * Math.sin(a), ry = dx * Math.sin(a) + dy * Math.cos(a);
      if (Math.abs(rx) <= b.w / 2 + 10 && Math.abs(ry) <= b.h / 2 + 10) return L;
    }
    return null;
  }
  function onDown(e) { var p = toCanvas(e), L = hit(p); D.sel = L; if (L) D.drag = { dx: p.x - L.x, dy: p.y - L.y }; draw(); showProps(); if (L && isPhone()) setTab('edit'); }
  function focusWords() { setTimeout(function () { var t = D.props.querySelector('.dz-words'); if (t) t.focus(); }, 0); }
  function onMove(e) {
    if (!D || !D.drag || !D.sel) return;
    var p = toCanvas(e), x = p.x - D.drag.dx, y = p.y - D.drag.dy, f = frontRect(), tol = f.w * 0.015;
    D.guides = [];
    if (!e.altKey) { // hold Alt to move freely
      var cx = f.x + f.w / 2, cy = f.y + f.h / 2;
      if (Math.abs(x - cx) < tol) { x = cx; D.guides.push({ x: cx }); }
      if (Math.abs(y - cy) < tol) { y = cy; D.guides.push({ y: cy }); }
    }
    if (D.sel.fit && (Math.abs(D.sel.x - x) > 1 || Math.abs(D.sel.y - y) > 1)) D.sel.fit = null; // moved by hand: keep it where you put it
    D.sel.x = x; D.sel.y = y; draw();
  }
  function onWheel(e) {
    if (!D.sel) return; e.preventDefault();
    var k = e.deltaY < 0 ? 1.06 : 1 / 1.06;
    if (D.sel.type === 'text') D.sel.size = Math.max(10, Math.min(3000, D.sel.size * k)); else { D.sel.fit = null; D.sel.w = Math.max(20, Math.min(9000, D.sel.w * k)); if (D.sel.fixedH) D.sel.h *= k; }
    draw(); showProps();
  }

  /* ---------- properties ---------- */
  function setTab(t) {
    D.root.setAttribute('data-tab', t);
    D.tabs.querySelectorAll('.dz-tab').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-t') === t); });
  }
  function isPhone() { return window.matchMedia && window.matchMedia('(max-width:760px)').matches; }

  function showProps() {
    var P = D.props; P.innerHTML = '';
    var L = D.sel;
    if (!L) { P.appendChild(el('div', { class: 'dz-hint', text: 'Select something on the cover to edit it.' })); return; }
    P.appendChild(el('h4', { text: L.type === 'text' ? 'Text' : 'Logo / picture' }));
    var r = function () { draw(); };
    var fh = frontRect().h;
    if (L.type === 'text') {
      var ta = el('textarea', { rows: '3', class: 'dz-words', placeholder: 'Text', oninput: function (e) {
        if (e.target.value) { L.text = e.target.value; L.placeholder = false; } else { L.text = 'Text'; L.placeholder = true; }
        r();
      } }, [L.placeholder ? '' : L.text]);
      P.appendChild(field('Words', ta));
      var fs = el('select', { onchange: function (e) { L.font = e.target.value; r(); } });
      FONTS.forEach(function (f) { var o = el('option', { value: f, text: f }); if (f === L.font) o.selected = true; fs.appendChild(o); });
      P.appendChild(field('Font', fs));
      P.appendChild(field('Size', slider(10, Math.round(fh * 0.4), L.size, function (v) { L.size = v; r(); })));
      P.appendChild(el('div', { class: 'dz-row' }, [
        field('Colour', el('input', { type: 'color', value: L.color, oninput: function (e) { L.color = e.target.value; r(); } })),
        field('Outline', el('input', { type: 'color', value: L.strokeColor, oninput: function (e) { L.strokeColor = e.target.value; r(); } }))]));
      P.appendChild(field('Outline thickness', slider(0, Math.round(fh * 0.03), L.stroke, function (v) { L.stroke = v; r(); })));
    } else {
      P.appendChild(field('Size', slider(20, Math.round(dims().W), L.w, function (v) { L.fit = null; if (L.fixedH) L.h *= v / L.w; L.w = v; r(); })));
      if (L.type === 'img') P.appendChild(el('div', { class: 'dz-row' }, ['whole', 'front', 'back', 'spine'].filter(function (f) { return areaRect(f); }).map(function (f) {
        return el('button', { class: 'dz-btn sm' + (L.fit === f ? ' on' : ''), title: 'Stretch it to fill the ' + f, text: '⤢ Fill ' + f, onclick: function () {
          if (f === 'whole' && !L.wholeImg) L.wholeImg = L.img;
          if (f !== 'whole') { L.img = L.wholeImg && L.fit === 'whole' && L.frontImg && f === 'front' ? L.frontImg : L.img; }
          L.fit = f; applyFit(L); draw(); showProps();
        } });
      })));
      P.appendChild(field('See-through', slider(10, 100, L.opacity * 100, function (v) { L.opacity = v / 100; r(); })));
    }
    P.appendChild(field('Rotate', slider(-180, 180, L.rot, function (v) { L.rot = v; r(); })));
    P.appendChild(el('div', { class: 'dz-row wrap' }, [
      el('button', { class: 'dz-btn sm', text: '⬆ Front', onclick: function () { move(1); } }),
      el('button', { class: 'dz-btn sm', text: '⬇ Back', onclick: function () { move(-1); } }),
      el('button', { class: 'dz-btn sm', text: '⧉ Copy', onclick: function () { var c = Object.assign({}, L); c.x += 40; c.y += 40; D.layers.push(c); D.sel = c; draw(); showProps(); } }),
      el('button', { class: 'dz-btn sm', text: '↔ Centre', onclick: function () { var f = frontRect(); L.x = f.x + f.w / 2; draw(); } }),
      el('button', { class: 'dz-btn sm red', text: '🗑 Delete', onclick: removeSel })]));
  }
  function move(dir) { var i = D.layers.indexOf(D.sel), j = i + dir; if (j < 0 || j >= D.layers.length) return; D.layers.splice(i, 1); D.layers.splice(j, 0, D.sel); draw(); }
  function slider(min, max, val, cb) {
    var out = el('span', { class: 'dz-val', text: String(Math.round(val)) });
    var s = el('input', { type: 'range', min: String(min), max: String(Math.max(max, Math.round(val))), value: String(Math.round(val)), oninput: function (e) { out.textContent = e.target.value; cb(+e.target.value); } });
    return el('span', { class: 'dz-slider' }, [s, out]);
  }


  /* ---------- game library: fronts + automatic logos ---------- */
  async function libSearch() {
    var q = D.libSearch.value.trim();
    D.libResults.innerHTML = '';
    if (!q) { D.libStatus.textContent = ''; return; }
    if (!window.__cgLib) { D.libStatus.textContent = 'Game library is not available here.'; return; }
    D.libStatus.textContent = 'Searching…';
    try {
      var res = await window.__cgLib.search(q, function (m) { D.libStatus.textContent = m; }, D.libFilter);
      if (D.libSearch.value.trim() !== q) return;
      D.libStatus.textContent = res.length ? (window.__cgLib.offline ? 'Offline: only games you saved for offline' : res.length + (res.length === 40 ? '+' : '') + ' games') : 'No games found' + (window.__cgLib.offline ? ' in your offline library' : '');
      res.slice(0, 12).forEach(function (g) {
        D.libResults.appendChild(el('button', { class: 'dz-res', onclick: function () { openGamePieces(g); }, onmouseenter: function () { window.__cgLib.prefetch(g); } }, [
          el('span', { class: 'dz-plat', style: 'background:' + window.__cgLib.color(g.p), text: window.__cgLib.label(g.p) }), g.t]));
      });
    } catch (e) { D.libStatus.textContent = e.verify ? 'The Cover Project wants its human check. Close the cover maker and press "Do the check".' : 'Could not search: ' + e.message; }
  }

  async function openGamePieces(g) {
    var P = D.pieces; P.innerHTML = '';
    P.appendChild(el('div', { class: 'dz-ptitle', text: g.t + ' · ' + window.__cgLib.label(g.p) }));
    var status = el('div', { class: 'dz-hint', text: 'Getting the cover…' }); P.appendChild(status);
    try {
      var token = D.piecesToken = {};
      var covers = await window.__cgLib.covers(g, true);
      if (token !== D.piecesToken) return;
      if (!covers.length) { status.textContent = 'No cover image for this one.'; return; }
      status.remove();
      await addCoverPieces(g, covers[0], 0, 1);
      var extra = covers.length - 1 + window.__cgLib.moreCount(g);
      if (extra > 0 && token === D.piecesToken) {
        var moreBtn = el('button', { class: 'dz-btn sm wide', text: '+ Other covers / regions', onclick: async function () {
          moreBtn.textContent = 'Loading…'; moreBtn.disabled = true;
          var all = await window.__cgLib.covers(g);
          moreBtn.remove();
          for (var i = 1; i < Math.min(all.length, 6); i++) await addCoverPieces(g, all[i], i, all.length);
        } });
        P.appendChild(moreBtn);
      }
    } catch (e) { status.textContent = 'Could not get the cover: ' + (e.message || e); }
  }

  async function addCoverPieces(g, cover, i, total) {
    var P = D.pieces;
    var previewUses = [];
    var row = el('div', { class: 'dz-prow' });
    var note = el('div', { class: 'dz-hint dz-note', text: 'Getting the cover…' });
    var body = el('div');
    row.append(note, body);
    P.appendChild(row);
    var t0 = Date.now(), done = false;
    var tick = setInterval(function () {
      if (done) return;
      var sec = Math.round((Date.now() - t0) / 1000);
      note.textContent = (body.childNodes.length ? 'Preview ready — full quality downloading… ' : 'Downloading the cover… ') + sec + 's' + (sec > 8 ? ' (print-size covers are big, hang on)' : '');
    }, 500);

    // 1) instant: build pieces from the small preview picture the site already shows
    if (cover.img && !cover.file && window.__cgThumb) {
      window.__cgThumb(cover.img).then(function (src) { return src ? loadImg(src) : null; })
        .then(function (thumb) { if (thumb && !done) renderPieces(thumb, true); })
        .catch(function () {});
    }
    // 2) full quality
    try {
      var url = await window.__cgLib.image(cover, g, i);
      var img = await loadImg(url);
      done = true; clearInterval(tick);
      renderPieces(img, false);
      note.textContent = total > 1 ? (cover.label || 'Cover ' + (i + 1)) : '';
      if (!note.textContent) note.remove();
    } catch (e) {
      done = true; clearInterval(tick);
      note.textContent = body.childNodes.length ? 'Full size failed (' + (e.message || e) + ') — the preview pieces still work.' : 'Could not get this cover: ' + (e.message || e);
    }

    function renderPieces(img, preview) {
      var pc, lk = LOOKS.find(function (x) { return x.lib === g.p; });
      try { pc = autoPieces(img, lk); } catch (e) { return; }
      body.innerHTML = '';
      var grid = el('div', { class: 'dz-pgrid' });
      function tile(title, canvas, onUse) {
        var src; try { src = canvas.toDataURL('image/png'); } catch (e) { return; }
        grid.appendChild(el('button', { class: 'dz-piece' + (preview ? ' prev' : ''), title: preview ? 'Preview quality - full quality is on its way' : 'Add to my cover', onclick: onUse },
          [el('img', { src: src }), el('span', { text: title })]));
      }
      if (!preview && previewUses.length) { // swap preview-quality layers for the full-quality pieces
        previewUses.forEach(function (u) {
          var src = u.role === 'clogo' ? clogoFull() : pc[u.role];
          if (src && D.layers.indexOf(u.L) >= 0) canvasToImg(src).then(function (im) {
            if (u.role === 'whole') { u.L.wholeImg = im; if (pc.front) canvasToImg(pc.front).then(function (fi) { u.L.frontImg = fi; applyFit(u.L); draw(); }); }
            u.L.img = im; if (u.L.fit) applyFit(u.L); draw();
          });
        });
        previewUses = [];
        toast('Upgraded to full quality');
      }
      function track(role) { if (preview && D.sel) previewUses.push({ L: D.sel, role: role }); }
      function clogoFull() { var b2 = lk ? cropBanner(img, lk.layout, lk.key) : null; return b2 ? consoleLogo(b2, lk) : null; }
      tile('Logo', pc.logo, function () { canvasToImg(pc.logo).then(function (im) { addImage(im); track('logo'); }); });
      var ban = lk ? cropBanner(img, lk.layout, lk.key) : null;
      if (ban && lk) { var clogo = consoleLogo(ban, lk); tile(lk.name + ' logo', clogo, function () { canvasToImg(clogo).then(function (im) { addImage(im); track('clogo'); }); }); }
      var gp = g && g.p;
      tile('Front', pc.front, function () { autoCaseFor(gp); canvasToImg(pc.front).then(function (im) { if (addFitted(im, 'front')) track('front'); }); });
      tile('Whole cover', pc.whole, function () {
        autoCaseFor(gp);
        Promise.all([canvasToImg(pc.whole), canvasToImg(pc.front)]).then(function (ims) { if (addFitted(ims[0], 'whole', { frontImg: ims[1] })) track('whole'); });
      });
      if (pc.back) tile('Back', pc.back, function () { autoCaseFor(gp); canvasToImg(pc.back).then(function (im) { if (addFitted(im, 'back')) track('back'); }); });
      if (pc.spine) tile('Spine', pc.spine, function () { autoCaseFor(gp); canvasToImg(pc.spine).then(function (im) { if (addFitted(im, 'spine')) track('spine'); }); });
      if (ban && lk) tile('Real banner', ban, function () {
        canvasToImg(ban).then(function (im) { setLook(lk); D.realBanner = { look: lk.key, img: im, layout: lk.layout, from: g.t }; updateRealBtn(); draw(); });
      });
      body.appendChild(grid);
      body.appendChild(el('div', { class: 'dz-row' }, [
        el('button', { class: 'dz-btn sm', text: '✂ Copy a different bit', onclick: function () { showCutter(img, g.t, pc.logoBox); } }),
        el('button', { class: 'dz-btn sm', text: '💾 Save logo', onclick: function () { saveLogoCanvas(pc.logo, g.t); } }),
        el('button', { class: 'dz-btn sm', text: '🌄 As background', onclick: function () { canvasToImg(pc.front).then(function (im) { D.bgImg = im; draw(); }); } })
      ]));
    }
  }

  // Fill the back or spine area of the design with a piece (stretched to fit exactly).
  function placeInto(canvas, rect, what) {
    if (!rect) { toast('Turn off "Front cover only" to use the ' + what); return; }
    canvasToImg(canvas).then(function (im) {
      var L = { type: 'img', img: im, x: rect.x + rect.w / 2, y: rect.y + rect.h / 2, w: rect.w, h: rect.h, fixedH: true, rot: 0, opacity: 1 };
      D.layers.unshift(L); D.sel = L; draw(); showProps();
    });
  }

  // EAN-13 barcode drawn from scratch (random valid number).
  function barcode() {
    var digits = '50', i;
    for (i = 0; i < 10; i++) digits += Math.floor(Math.random() * 10);
    var sum = 0; for (i = 0; i < 12; i++) sum += (+digits[i]) * (i % 2 ? 3 : 1);
    digits += (10 - sum % 10) % 10;
    var L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
    var G = ['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111'];
    var R = ['1110010','1100110','1101100','1000010','1011100','1001110','1010000','1000100','1001000','1110100'];
    var P = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
    var bits = '101', par = P[+digits[0]];
    for (i = 1; i <= 6; i++) bits += (par[i - 1] === 'L' ? L : G)[+digits[i]];
    bits += '01010';
    for (i = 7; i <= 12; i++) bits += R[+digits[i]];
    bits += '101';
    var m = 6, qz = 11 * m, h = 70 * m, c = document.createElement('canvas');
    c.width = bits.length * m + qz * 2; c.height = h + 14 * m;
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000';
    for (i = 0; i < bits.length; i++) if (bits[i] === '1') {
      var guard = i < 3 || (i >= 45 && i < 50) || i >= 92;
      x.fillRect(qz + i * m, 4 * m, m, guard ? h + m : h - 4 * m);
    }
    x.font = (9 * m) + 'px Consolas, "Courier New", monospace'; x.textBaseline = 'top'; x.textAlign = 'center';
    x.fillText(digits[0], qz / 2, h + m);
    x.fillText(digits.slice(1, 7), qz + 24 * m, h + m);
    x.fillText(digits.slice(7), qz + 70 * m, h + m);
    return c;
  }
  function addBarcode() {
    var c = barcode(), b = backRect() || frontRect();
    canvasToImg(c).then(function (im) {
      var L = { type: 'img', img: im, x: b.x + b.w * 0.8, y: b.y + b.h * 0.9, w: b.w * 0.26, rot: 0, opacity: 1 };
      D.layers.push(L); D.sel = L; draw(); showProps();
    });
  }

  function canvasToImg(c) { return new Promise(function (res) { c.toBlob(function (b) { loadImg(URL.createObjectURL(b)).then(res); }, 'image/png'); }); }
  function saveLogoCanvas(c, name, quiet) {
    if (!native('cgLogoSave')) return toast('Saving logos needs the desktop app');
    var b64 = c.toDataURL('image/png').split(',')[1];
    window.cgLogoSave(name, b64).then(function () { refreshLogos(); if (!quiet) toast('Logo saved to My logos'); }, function (e) { toast('Could not save: ' + e); });
  }

  // Find the front panel of a full-wrap cover, then guess where the title logo is
  // by looking for the band with the most sharp edges (logos are high-contrast).
  function autoPieces(img, lk) {
    var W = img.naturalWidth, H = img.naturalHeight;
    var fx = 0, fw = W;
    if (W / H > 1.15) { fx = Math.round(W * 0.525); fw = W - fx; } // back | spine | front
    var whole = scaled(img, 0, 0, W, H, 6000);
    var back = W / H > 1.15 ? scaled(img, 0, 0, Math.round(W * 0.475), H, 6000) : null;
    var spine = W / H > 1.15 ? scaled(img, Math.round(W * 0.475), 0, Math.round(W * 0.05), H, 6000) : null;
    var front = scaled(img, fx, 0, fw, H, 6000);
    // analyse a small copy
    var s = Math.min(1, 320 / fw), w = Math.max(8, Math.round(fw * s)), h = Math.max(8, Math.round(H * s));
    var a = document.createElement('canvas'); a.width = w; a.height = h;
    var ax = a.getContext('2d'); ax.drawImage(img, fx, 0, fw, H, 0, 0, w, h);
    var d = ax.getImageData(0, 0, w, h).data, gray = new Float32Array(w * h);
    for (var p = 0; p < w * h; p++) gray[p] = d[p * 4] * 0.3 + d[p * 4 + 1] * 0.59 + d[p * 4 + 2] * 0.11;
    var edge = new Uint8Array(w * h);
    for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) {
      var i = y * w + x, gx = Math.abs(gray[i + 1] - gray[i - 1]), gy = Math.abs(gray[i + w] - gray[i - w]);
      if (gx + gy > 60) edge[i] = 1;
    }
    var exp = lk ? (STRIP[lk.key] || 0.09) : 0.09;
    var r0 = Math.round(h * (lk && (lk.layout === 'top' || lk.layout === 'wii') ? (lk.layout === 'wii' ? 0.04 : exp * 1.25) : 0.04)), r1 = Math.round(h * 0.7), wh = Math.max(4, Math.round(h * 0.2));
    var cEnd = lk && lk.layout === 'right' ? Math.round(w * (1 - exp * 1.2)) : Math.round(w * 0.96);
    var cStart = lk && lk.layout === 'left' ? Math.round(w * exp * 1.2) : Math.round(w * 0.04);
    var rowE = new Float32Array(h);
    for (y = r0; y < r1; y++) { var c = 0; for (x = cStart; x < cEnd; x++) c += edge[y * w + x]; rowE[y] = c / w; }
    var best = r0, bestSum = -1;
    for (y = r0; y + wh < r1; y++) {
      var sum = 0; for (var k = 0; k < wh; k++) sum += rowE[y + k];
      sum *= 1 + 0.35 * (1 - (y - r0) / (r1 - r0)); // titles tend to sit near the top
      if (sum > bestSum) { bestSum = sum; best = y; }
    }
    var maxR = 0; for (y = best; y < best + wh; y++) maxR = Math.max(maxR, rowE[y]);
    var y0 = best, y1 = best + wh;
    while (y0 > r0 && rowE[y0 - 1] > maxR * 0.2) y0--;
    while (y1 < r1 && rowE[y1] > maxR * 0.2) y1++;
    var colE = new Float32Array(w), maxC = 0;
    for (x = 0; x < cEnd; x++) { c = 0; for (y = y0; y < y1; y++) c += edge[y * w + x]; colE[x] = c; maxC = Math.max(maxC, c); }
    var x0 = cStart, x1 = cEnd - 1;
    while (x0 < w - 1 && colE[x0] < maxC * 0.12) x0++;
    while (x1 > x0 && colE[x1] < maxC * 0.12) x1--;
    var pad = Math.round(h * 0.015);
    x0 = Math.max(0, x0 - pad); x1 = Math.min(w - 1, x1 + pad); y0 = Math.max(0, y0 - pad); y1 = Math.min(h - 1, y1 + pad);
    if (x1 - x0 < w * 0.2) { x0 = Math.round(w * 0.05); x1 = Math.round(w * 0.95); }
    var box = { x: fx + x0 / s, y: y0 / s, w: (x1 - x0) / s, h: (y1 - y0) / s };
    var k2 = Math.min(1, 3000 / Math.max(box.w, box.h));
    var logo = document.createElement('canvas'); logo.width = Math.round(box.w * k2); logo.height = Math.round(box.h * k2);
    var lx = logo.getContext('2d'); lx.drawImage(img, box.x, box.y, box.w, box.h, 0, 0, logo.width, logo.height);
    removeBackground(lx, logo.width, logo.height, 45);
    return { whole: whole, front: front, back: back, spine: spine, logo: trim(logo), logoBox: box };
  }
  function scaled(img, sx, sy, sw, sh, max) {
    var k = Math.min(1, max / Math.max(sw, sh)), c = document.createElement('canvas');
    c.width = Math.round(sw * k); c.height = Math.round(sh * k);
    c.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
    return c;
  }

  /* ---------- My logos ---------- */
  async function refreshLogos() {
    var G = D.logoGrid; G.innerHTML = '';
    if (!native('cgLogoList')) { G.appendChild(el('div', { class: 'dz-hint', text: '(saved logos need the desktop app)' })); return; }
    var names = await window.cgLogoList();
    if (!names.length) { G.appendChild(el('div', { class: 'dz-empty', text: 'No logos yet — cut some out!' })); return; }
    for (var n of names.slice(0, 120)) {
      (function (name) {
        var tile = el('div', { class: 'dz-logo', title: name.replace(/^\d+_|\.png$/g, '') });
        var img = el('img', {});
        tile.append(img,
          el('button', { class: 'dz-del', text: '✕', title: 'Delete', onclick: async function (e) {
            e.stopPropagation(); if (!confirm('Delete this logo?')) return; await window.cgLogoDelete(name); refreshLogos(); } }));
        tile.addEventListener('click', function () { loadImg(img.src).then(addImage); });
        G.appendChild(tile);
        window.cgLogoRead(name).then(function (b64) { img.src = 'data:image/png;base64,' + b64; });
      })(n);
    }
  }

  /* ---------- logo cutter ---------- */
  // Build a full printable wrap (back · spine · front) at the console's real case size from front-only art.
  function makeFullWrap(src, consoleKey, title, extra) {
    extra = extra || {};
    function load(u) { return u ? loadImg(u).catch(function () { return null; }) : Promise.resolve(null); }
    return Promise.all([loadImg(src)].concat((extra.shots || []).slice(0, 3).map(load))).then(function (all) {
      var img = all[0], shots = all.slice(1).filter(Boolean);
      var c = caseOf(CONSOLE_CASE[consoleKey] || 'dvd'), k = 11.8; // ~300 dpi
      var W = Math.round(c.w * k), H = Math.round(c.h * k), sp = Math.round((c.spine || 14) * k), pw = Math.round((W - sp) / 2);
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      var x = cv.getContext('2d'), F = '"Segoe UI","Helvetica Neue",Arial,sans-serif';
      function cover(im, dx, dy, dw, dh) { var s = Math.max(dw / im.naturalWidth, dh / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; x.drawImage(im, dx + (dw - w) / 2, dy + (dh - h) / 2, w, h); }
      function wrapText(t, maxW, maxLines) {
        var words = String(t || '').split(/\s+/), lines = [], line = '';
        words.forEach(function (w) { var tt = line ? line + ' ' + w : w; if (x.measureText(tt).width > maxW && line) { lines.push(line); line = w; } else line = tt; });
        if (line) lines.push(line);
        if (lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, '') + '…'; }
        return lines;
      }
      // the art's main colour, used as the accent like real covers do
      var t1 = document.createElement('canvas'); t1.width = t1.height = 1; var tx = t1.getContext('2d'); tx.drawImage(img, 0, 0, 1, 1);
      var px = tx.getImageData(0, 0, 1, 1).data, mx = Math.max(px[0], px[1], px[2]) || 1, boost = Math.min(2.2, 200 / mx);
      var acc = 'rgb(' + [px[0], px[1], px[2]].map(function (v) { return Math.min(255, Math.round(v * boost)); }).join(',') + ')';
      var region = extra.region || '', code = /japan|korea|asia/i.test(region) ? 'NTSC-J' : /usa|north america|canada/i.test(region) ? 'NTSC U/C' : region ? 'PAL' : '';

      // ---- background: black case insert
      x.fillStyle = '#060607'; x.fillRect(0, 0, W, H);

      // ---- BACK
      var m = Math.round(pw * 0.06), topBar = Math.round(H * 0.07);
      // header strip
      x.fillStyle = '#000'; x.fillRect(0, 0, pw, topBar);
      x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'left';
      x.font = '300 ' + Math.round(topBar * 0.42) + 'px ' + F; x.fillText('PlayStation 2', m, topBar / 2);
      if (code) { x.textAlign = 'right'; x.font = '700 ' + Math.round(topBar * 0.28) + 'px ' + F; x.fillText(code, pw - m, topBar / 2); }
      x.fillStyle = acc; x.fillRect(0, topBar, pw, Math.max(4, Math.round(H * 0.004)));
      // hero picture: first screenshot, or the cover art blurred
      var heroY = topBar + Math.round(H * 0.006), heroH = Math.round(H * 0.30);
      x.save(); x.beginPath(); x.rect(0, heroY, pw, heroH); x.clip();
      if (shots[0]) cover(shots[0], 0, heroY, pw, heroH);
      else { try { x.filter = 'blur(' + Math.round(W / 120) + 'px) brightness(.75)'; } catch (e) { } cover(img, -pw * 0.05, heroY - heroH * 0.1, pw * 1.1, heroH * 1.2); x.filter = 'none'; }
      var gr = x.createLinearGradient(0, heroY + heroH * 0.55, 0, heroY + heroH); gr.addColorStop(0, 'rgba(6,6,7,0)'); gr.addColorStop(1, 'rgba(6,6,7,1)');
      x.fillStyle = gr; x.fillRect(0, heroY, pw, heroH); x.restore();
      // title
      var y = heroY + heroH + Math.round(H * 0.01);
      x.textAlign = 'left'; x.textBaseline = 'top'; x.fillStyle = '#fff';
      var ts = Math.round(pw * 0.065); x.font = '800 ' + ts + 'px ' + F;
      wrapText(String(title || '').toUpperCase(), pw - 2 * m, 2).forEach(function (l) { x.fillText(l, m, y); y += ts * 1.12; });
      x.fillStyle = acc; x.fillRect(m, y + ts * 0.15, pw * 0.18, Math.max(4, Math.round(H * 0.004))); y += ts * 0.6;
      // blurb from Wikipedia
      if (extra.desc) {
        var fs = Math.round(pw * 0.03); x.font = '400 ' + fs + 'px ' + F; x.fillStyle = '#e6e6e6';
        wrapText(extra.desc, pw - 2 * m, 7).forEach(function (l) { x.fillText(l, m, y); y += fs * 1.4; });
        y += fs * 0.6;
      }
      // screenshot strip
      var strip = shots.slice(shots.length > 1 ? 1 : 0, 3);
      if (strip.length) {
        var bottomBar = Math.round(H * 0.13), gap = Math.round(pw * 0.025), avail = H - bottomBar - y - m * 0.6;
        var sw = (pw - 2 * m - gap * (strip.length - 1)) / strip.length, sh = Math.min(avail, sw * 0.75);
        if (sh > H * 0.08) strip.forEach(function (im, i) {
          var sx = m + i * (sw + gap); x.fillStyle = '#fff'; x.fillRect(sx - 3, y - 3, sw + 6, sh + 6);
          x.save(); x.beginPath(); x.rect(sx, y, sw, sh); x.clip(); cover(im, sx, y, sw, sh); x.restore();
        });
      }
      // bottom info band
      var bb = Math.round(H * 0.11), by = H - bb;
      x.fillStyle = '#141416'; x.fillRect(0, by, pw, bb);
      x.fillStyle = acc; x.fillRect(0, by, pw, Math.max(3, Math.round(H * 0.003)));
      var facts = [extra.dev, extra.pub && extra.pub !== extra.dev ? extra.pub : '', extra.year, extra.genre].filter(Boolean).join('  ·  ');
      x.fillStyle = '#cfcfcf'; x.textBaseline = 'middle'; x.textAlign = 'left';
      x.font = '600 ' + Math.round(bb * 0.16) + 'px ' + F; x.fillText(facts || String(title || ''), m, by + bb * 0.35, pw * 0.62);
      x.font = '400 ' + Math.round(bb * 0.13) + 'px ' + F; x.fillStyle = '#9a9a9a';
      x.fillText('DVD-ROM' + (code ? '  ·  ' + code : ''), m, by + bb * 0.68, pw * 0.62);
      // white panel where the barcode sits on real boxes
      x.fillStyle = '#fff'; var bw = pw * 0.22, bh = bb * 0.62; x.fillRect(pw - m - bw, by + (bb - bh) / 2, bw, bh);

      // ---- SPINE (black, like PS2 cases)
      x.fillStyle = '#000'; x.fillRect(pw, 0, sp, H);
      x.save(); x.translate(pw + sp / 2, H * 0.015); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'top';
      x.font = '800 ' + Math.round(sp * 0.42) + 'px ' + F; x.fillText('PS2', 0, 0); x.restore();
      x.fillStyle = acc; x.fillRect(pw + sp * 0.18, H * 0.07, sp * 0.64, Math.max(3, Math.round(H * 0.003)));
      x.save(); x.translate(pw + sp / 2, H * 0.09); x.rotate(Math.PI / 2); x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'middle';
      var ss = Math.round(sp * 0.46); x.font = '800 ' + ss + 'px ' + F;
      var st = String(title || '').toUpperCase(); while (x.measureText(st).width > H * 0.72 && st.length > 4) st = st.slice(0, -2);
      if (st !== String(title || '').toUpperCase()) st = st.replace(/\s*\S?$/, '') + '…';
      x.fillText(st, 0, 0); x.restore();
      // a small piece of the cover art at the bottom of the spine
      var tb = sp * 0.8; x.save(); x.beginPath(); x.rect(pw + (sp - tb) / 2, H - tb - H * 0.025, tb, tb); x.clip();
      cover(img, pw + (sp - tb) / 2, H - tb - H * 0.025, tb, tb); x.restore();

      // ---- FRONT: the real box art
      x.save(); x.beginPath(); x.rect(pw + sp, 0, W - pw - sp, H); x.clip(); cover(img, pw + sp, 0, W - pw - sp, H); x.restore();
      return new Promise(function (r) { cv.toBlob(function (b) { r(URL.createObjectURL(b)); }, 'image/jpeg', 0.93); });
    });
  }
  // Stitch real scans (back · spine · front) into one full cover at the console's real case size.
  function makeWrapFromParts(p, consoleKey, title) {
    function load(u) { return u ? loadImg(u).catch(function () { return null; }) : Promise.resolve(null); }
    return Promise.all([load(p.back), load(p.spine), load(p.front)]).then(function (im) {
      var back = im[0], spine = im[1], front = im[2];
      if (!front) throw new Error('could not load the front');
      var c = caseOf(CONSOLE_CASE[consoleKey] || 'dvd'), k = 11.8;
      var W = Math.round(c.w * k), H = Math.round(c.h * k), sp = Math.round((c.spine || 14) * k), pw = Math.round((W - sp) / 2);
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      var x = cv.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, W, H);
      function fill(img, dx, dw) { x.drawImage(img, dx, 0, dw, H); } // scans are already the panel's shape: stretch to fit exactly
      if (back) fill(back, 0, pw);
      if (spine) {
        if (spine.naturalWidth > spine.naturalHeight) { // a sideways spine scan: turn it upright
          x.save(); x.translate(pw + sp, 0); x.rotate(Math.PI / 2); x.drawImage(spine, 0, 0, H, sp); x.restore();
        } else fill(spine, pw, sp);
      }
      fill(front, pw + sp, W - pw - sp);
      return new Promise(function (r) { cv.toBlob(function (b) { r(URL.createObjectURL(b)); }, 'image/jpeg', 0.93); }).then(function (u) {
        if (spine && back) return u;
        // missing spine or back: fill the gaps the same way as front-only covers
        return makeFullWrap(p.front, consoleKey, title).then(function (gen) {
          return loadImg(gen).then(function (gi) {
            var cv2 = document.createElement('canvas'); cv2.width = W; cv2.height = H; var y = cv2.getContext('2d');
            y.drawImage(gi, 0, 0, W, H);
            if (back) y.drawImage(back, 0, 0, pw, H);
            if (spine) y.drawImage(cv, pw, 0, sp, H, pw, 0, sp, H);
            return new Promise(function (r) { cv2.toBlob(function (b) { r(URL.createObjectURL(b)); }, 'image/jpeg', 0.93); });
          });
        });
      });
    });
  }
  // open a full cover in the cover maker as a "whole cover" on that console's case, ready to tweak
  function openWrap(src, consoleKey, title) {
    open(); D.root.classList.remove('hidden');
    var ck = CONSOLE_CASE[consoleKey] || 'dvd';
    if (D.caseKey !== ck) { D.caseKey = ck; renderCases(); resizeCanvas(); }
    D.autoConsole = consoleKey;
    loadImg(src).then(function (img) { addFitted(img, 'whole'); toast('Full cover added. Tweak the spine and back, then print or save.'); })
      .catch(function () { toast('Could not open that picture'); });
  }
  function cutFrom(url, name) {
    open();
    D.root.classList.remove('hidden');
    loadImg(url).then(function (img) { showCutter(img, name || 'logo'); }).catch(function () { toast('Could not open that picture'); });
  }

  function showCutter(img, name, startBox) {
    var C = D.cutter = { img: img, sel: null, drag: null, tol: 40, remove: true };
    var maxSide = 1600, s = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    if (startBox) C.sel = { x: startBox.x * s, y: startBox.y * s, w: startBox.w * s, h: startBox.h * s };
    var cv = el('canvas', { class: 'cz-canvas' });
    cv.width = Math.round(img.naturalWidth * s); cv.height = Math.round(img.naturalHeight * s);
    C.scale = s; C.cv = cv; C.ctx = cv.getContext('2d');
    var prev = el('canvas', { class: 'cz-prev' });
    C.prev = prev;
    var tolOut = el('span', { class: 'dz-val', text: '40' });
    var removeChk = el('input', { type: 'checkbox', checked: 'checked', onchange: function (e) { C.remove = e.target.checked; preview(); } });
    var tolIn = el('input', { type: 'range', min: '0', max: '120', value: '40', oninput: function (e) { C.tol = +e.target.value; tolOut.textContent = e.target.value; preview(); } });
    var nameIn = el('input', { type: 'text', value: name.slice(0, 40) });

    var wrap = el('div', { class: 'cz', 'data-cg': '1' }, [
      el('div', { class: 'cz-box' }, [
        el('div', { class: 'dz-top' }, [
          el('div', { class: 'dz-title', text: '✂ Copy a bit' }),
          el('div', { class: 'dz-hint', text: 'Drag a box around any part: a logo, a character, the console banner…' }),
          el('div', { style: 'flex:1' }),
          el('button', { class: 'dz-btn', text: '🌄 Use whole cover as background', onclick: function () { D.bgImg = img; close(); draw(); } }),
          el('button', { class: 'dz-btn', text: '✕ Cancel', onclick: close })
        ]),
        el('div', { class: 'cz-main' }, [
          el('div', { class: 'cz-stage' }, [cv]),
          el('div', { class: 'cz-side' }, [
            el('h4', { text: 'Preview' }), prev,
            el('label', { class: 'dz-chk' }, [removeChk, ' Remove the background around it']),
            el('label', { class: 'dz-field' }, [el('span', { text: 'How much background to remove' }), el('span', { class: 'dz-slider' }, [tolIn, tolOut])]),
            el('div', { class: 'dz-hint', text: 'Tip: if bits of the logo vanish, lower it. If the background is still there, raise it.' }),
            field('Name', nameIn),
            el('button', { class: 'dz-btn gold wide', text: '➕ Put on my cover + save to My logos', onclick: function () { finish(true); } }),
            el('button', { class: 'dz-btn wide', text: 'Put on my cover only', onclick: function () { finish(false); } })
          ])
        ])
      ])
    ]);
    document.body.appendChild(wrap);
    C.wrap = wrap;
    paint(); preview();

    cv.addEventListener('pointerdown', function (e) { var p = toCanvas(e, cv); C.drag = p; C.sel = { x: p.x, y: p.y, w: 0, h: 0 }; paint(); });
    C.mm = function (e) {
      if (!C.drag) return; var p = toCanvas(e, cv);
      C.sel = { x: Math.max(0, Math.min(C.drag.x, p.x)), y: Math.max(0, Math.min(C.drag.y, p.y)), w: Math.abs(p.x - C.drag.x), h: Math.abs(p.y - C.drag.y) };
      C.sel.w = Math.min(C.sel.w, cv.width - C.sel.x); C.sel.h = Math.min(C.sel.h, cv.height - C.sel.y);
      paint();
    };
    C.mu = function () { if (C.drag) { C.drag = null; preview(); } };
    window.addEventListener('pointermove', C.mm); window.addEventListener('pointerup', C.mu);

    function close() {
      window.removeEventListener('mousemove', C.mm); window.removeEventListener('mouseup', C.mu);
      wrap.remove(); D.cutter = null;
    }
    function paint() {
      var x = C.ctx; x.drawImage(img, 0, 0, cv.width, cv.height);
      if (C.sel && C.sel.w > 2) {
        x.save(); x.fillStyle = 'rgba(0,0,0,.55)';
        x.beginPath(); x.rect(0, 0, cv.width, cv.height); x.rect(C.sel.x, C.sel.y, C.sel.w, C.sel.h); x.fill('evenodd');
        x.setLineDash([10, 6]); x.strokeStyle = '#ffd23f'; x.lineWidth = 3; x.strokeRect(C.sel.x, C.sel.y, C.sel.w, C.sel.h); x.restore();
      }
    }
    function cutCanvas() {
      if (!C.sel || C.sel.w < 6 || C.sel.h < 6) return null;
      var sx = C.sel.x / C.scale, sy = C.sel.y / C.scale, sw = C.sel.w / C.scale, sh = C.sel.h / C.scale;
      var k = Math.min(1, 1400 / Math.max(sw, sh));
      var out = document.createElement('canvas');
      out.width = Math.max(1, Math.round(sw * k)); out.height = Math.max(1, Math.round(sh * k));
      var o = out.getContext('2d'); o.drawImage(img, sx, sy, sw, sh, 0, 0, out.width, out.height);
      if (C.remove) removeBackground(o, out.width, out.height, C.tol);
      return out;
    }
    function preview() {
      var out = cutCanvas(), p = C.prev, pc = p.getContext('2d');
      p.width = 260; p.height = 180; pc.clearRect(0, 0, 260, 180);
      if (!out) { pc.fillStyle = '#6f6a7d'; pc.font = '13px Segoe UI'; pc.textAlign = 'center'; pc.fillText('Drag a box on the cover', 130, 92); return; }
      var s2 = Math.min(250 / out.width, 170 / out.height);
      pc.drawImage(out, (260 - out.width * s2) / 2, (180 - out.height * s2) / 2, out.width * s2, out.height * s2);
    }
    function finish(save) {
      var out = cutCanvas();
      if (!out) { toast('Drag a box around the logo first'); return; }
      var trimmed = trim(out);
      trimmed.toBlob(async function (blob) {
        var url = URL.createObjectURL(blob);
        var im = await loadImg(url);
        close(); addImage(im);
        if (save && native('cgLogoSave')) {
          var b64 = await new Promise(function (res) { var fr = new FileReader(); fr.onload = function () { res(String(fr.result).split(',')[1]); }; fr.readAsDataURL(blob); });
          try { await window.cgLogoSave(nameIn.value || 'logo', b64); refreshLogos(); toast('Logo saved to My logos'); } catch (e) { toast('Could not save logo: ' + e); }
        }
      }, 'image/png');
    }
  }

  // Flood-fill from the edges, clearing pixels close to the edge colour(s).
  function removeBackground(ctx, w, h, tol) {
    var id = ctx.getImageData(0, 0, w, h), d = id.data, seen = new Uint8Array(w * h), stack = [];
    var t2 = tol * tol * 3;
    function close(i, r, g, b) { var dr = d[i] - r, dg = d[i + 1] - g, db = d[i + 2] - b; return dr * dr + dg * dg + db * db <= t2; }
    function seed(x, y) {
      var p = y * w + x; if (seen[p]) return;
      var i = p * 4, r = d[i], g = d[i + 1], b = d[i + 2];
      stack.push(p); seen[p] = 1;
      while (stack.length) {
        var q = stack.pop(), qi = q * 4;
        d[qi + 3] = 0;
        var qx = q % w, qy = (q / w) | 0;
        [[qx + 1, qy], [qx - 1, qy], [qx, qy + 1], [qx, qy - 1]].forEach(function (n) {
          if (n[0] < 0 || n[1] < 0 || n[0] >= w || n[1] >= h) return;
          var np = n[1] * w + n[0]; if (seen[np]) return;
          if (close(np * 4, r, g, b)) { seen[np] = 1; stack.push(np); }
        });
      }
    }
    var step = Math.max(1, Math.round(Math.min(w, h) / 40));
    for (var x = 0; x < w; x += step) { seed(x, 0); seed(x, h - 1); }
    for (var y = 0; y < h; y += step) { seed(0, y); seed(w - 1, y); }
    // soften the edge a little
    for (var p = 0; p < w * h; p++) {
      if (d[p * 4 + 3] === 0) continue;
      var px = p % w, py = (p / w) | 0, n = 0;
      if (px > 0 && d[(p - 1) * 4 + 3] === 0) n++;
      if (px < w - 1 && d[(p + 1) * 4 + 3] === 0) n++;
      if (py > 0 && d[(p - w) * 4 + 3] === 0) n++;
      if (py < h - 1 && d[(p + w) * 4 + 3] === 0) n++;
      if (n >= 2) d[p * 4 + 3] = 140;
    }
    ctx.putImageData(id, 0, 0);
  }
  function trim(cv) {
    var c = cv.getContext('2d'), d = c.getImageData(0, 0, cv.width, cv.height).data;
    var x0 = cv.width, y0 = cv.height, x1 = -1, y1 = -1;
    for (var y = 0; y < cv.height; y++) for (var x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 20) {
      if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y;
    }
    if (x1 < 0) return cv;
    var out = document.createElement('canvas'); out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
    out.getContext('2d').drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    return out;
  }

  /* ---------- export ---------- */
  function exportPng() {
    draw(true);
    D.canvas.toBlob(async function (blob) {
      draw();
      var first = D.layers.find(function (l) { return l.type === 'text' && !l.placeholder && /[a-z0-9]/i.test(l.text); });
      var name = ((first && first.text) || 'My cover').replace(/\s+/g, ' ').replace(/[<>:"\/\\|?*]/g, '').trim().slice(0, 50) || 'My cover';
      name += ' (' + caseOf(D.caseKey).name.replace(/[()]/g, '') + ')';
      try { var p = await window.__cgSaveBlob('My Designs', name + '.png', blob); toast('Saved ✔  ' + p, p); }
      catch (e) {
        var a = document.createElement('a'); a.setAttribute('data-cg', '1'); a.href = URL.createObjectURL(blob); a.download = name + '.png';
        document.body.appendChild(a); a.click(); a.remove(); toast('Saved to your Downloads folder');
      }
    }, 'image/png');
  }

  function printDesign() {
    draw(true);
    var c = caseOf(D.caseKey), d = dims();
    var tmp = document.createElement('canvas'); tmp.width = d.W; tmp.height = d.H;
    var tx = tmp.getContext('2d'); tx.fillStyle = '#fff'; tx.fillRect(0, 0, d.W, d.H); tx.drawImage(D.canvas, 0, 0);
    draw();
    tmp.toBlob(function (blob) {
      var first = D.layers.find(function (l) { return l.type === 'text' && !l.placeholder && /[a-z0-9]/i.test(l.text); });
      printDialog(URL.createObjectURL(blob), { fixed: true, wmm: Math.round(d.W / MM * 10) / 10, hmm: Math.round(d.H / MM * 10) / 10, caseKey: c.key, title: (first && first.text) || 'My cover' });
    }, 'image/jpeg', 0.95);
  }

  // Minimal one-page PDF with the cover as a JPEG, page = exact case size (prints at real size).
  function exportPdf() {
    draw(true);
    var c = caseOf(D.caseKey), d = dims();
    var wmm = d.W / MM, hmm = d.H / MM, pw = wmm / 25.4 * 72, ph = hmm / 25.4 * 72;
    // fit on A4/Letter landscape page with the cover centred
    var A4 = [842, 595], page = pw > A4[0] || ph > A4[1] ? [pw + 36, ph + 36] : (pw > ph ? A4 : [595, 842]);
    var tmp = document.createElement('canvas'); tmp.width = d.W; tmp.height = d.H;
    var tx = tmp.getContext('2d'); tx.fillStyle = '#fff'; tx.fillRect(0, 0, d.W, d.H); tx.drawImage(D.canvas, 0, 0);
    draw();
    tmp.toBlob(async function (jpg) {
      var bytes = new Uint8Array(await jpg.arrayBuffer());
      var ox = (page[0] - pw) / 2, oy = (page[1] - ph) / 2;
      var content = 'q ' + pw.toFixed(2) + ' 0 0 ' + ph.toFixed(2) + ' ' + ox.toFixed(2) + ' ' + oy.toFixed(2) + ' cm /Im0 Do Q\n' +
        // light crop marks at the corners
        '0.5 w 0.6 G ' + [[ox, oy], [ox + pw, oy], [ox, oy + ph], [ox + pw, oy + ph]].map(function (p) {
          return (p[0] - 12) + ' ' + p[1] + ' m ' + (p[0] - 3) + ' ' + p[1] + ' l S ' + (p[0] + 3) + ' ' + p[1] + ' m ' + (p[0] + 12) + ' ' + p[1] + ' l S ' +
            p[0] + ' ' + (p[1] - 12) + ' m ' + p[0] + ' ' + (p[1] - 3) + ' l S ' + p[0] + ' ' + (p[1] + 3) + ' m ' + p[0] + ' ' + (p[1] + 12) + ' l S';
        }).join(' ') + '\n';
      var enc = new TextEncoder(), parts = [], offs = [], len = 0;
      function push(x) { var b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; }
      push('%PDF-1.4\n');
      function obj(n, body) { offs[n] = len; push(n + ' 0 obj\n'); body(); push('\nendobj\n'); }
      obj(1, function () { push('<< /Type /Catalog /Pages 2 0 R >>'); });
      obj(2, function () { push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'); });
      obj(3, function () { push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + page[0].toFixed(2) + ' ' + page[1].toFixed(2) + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>'); });
      obj(4, function () { push('<< /Type /XObject /Subtype /Image /Width ' + d.W + ' /Height ' + d.H + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + bytes.length + ' >>\nstream\n'); push(bytes); push('\nendstream'); });
      obj(5, function () { push('<< /Length ' + enc.encode(content).length + ' >>\nstream\n' + content + 'endstream'); });
      var xref = len;
      push('xref\n0 6\n0000000000 65535 f \n' + [1, 2, 3, 4, 5].map(function (n) { return String(offs[n]).padStart(10, '0') + ' 00000 n \n'; }).join(''));
      push('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF');
      var blob = new Blob(parts, { type: 'application/pdf' });
      var first = D.layers.find(function (l) { return l.type === 'text' && !l.placeholder && /[a-z0-9]/i.test(l.text); });
      var name = ((first && first.text) || 'My cover').replace(/\s+/g, ' ').replace(/[<>:"\/\\|?*]/g, '').trim().slice(0, 50) + ' (' + c.name.replace(/[()]/g, '') + ' print)';
      try { var p = await window.__cgSaveBlob('My Designs', name + '.pdf', blob); toast('Saved ✔  ' + p + ' — print at 100% / Actual size', p); }
      catch (e) { var a = document.createElement('a'); a.setAttribute('data-cg', '1'); a.href = URL.createObjectURL(blob); a.download = name + '.pdf'; document.body.appendChild(a); a.click(); a.remove(); }
    }, 'image/jpeg', 0.93);
  }

  var CSS = [
    '.dz{position:fixed;inset:0;z-index:40;background:#121018;display:flex;flex-direction:column;color:#f2f0f7}',
    '.dz.hidden{display:none}',
    '.dz-top{display:flex;align-items:center;gap:12px;padding:12px 18px;background:linear-gradient(90deg,#ffcf1f,#ffb703);color:#1d1a24}',
    '.dz-top .dz-hint{color:#1d1a24aa}',
    '.dz-title{font-weight:800;font-size:18px}',
    '.dz-main{flex:1;display:flex;min-height:0}',
    '.dz-side,.dz-props{width:290px;padding:14px 16px;overflow:auto;background:#1a1722;border-right:1px solid #2c2838}',
    '.dz-props{width:260px;border-right:0;border-left:1px solid #2c2838}',
    '.dz h4,.cz h4{margin:16px 0 8px;font-size:12px;letter-spacing:.8px;text-transform:uppercase;color:#ffd23f}',
    '.dz h4:first-child,.cz h4:first-child{margin-top:0}',
    '.dz-stage{flex:1;display:flex;flex-direction:column;gap:10px;align-items:center;justify-content:center;background:repeating-conic-gradient(#1b1924 0 25%,#16141e 0 50%) 0 0/24px 24px;min-width:0}',
    '.dz-stage.drop{outline:3px dashed #ffd23f;outline-offset:-12px}',
    '.dz-canvas{touch-action:none;box-shadow:0 10px 40px #000c;border-radius:3px;cursor:move;background:#fff}',
    '.dz-size{font-size:12px;color:#9d97ad;background:#0009;padding:4px 10px;border-radius:8px}',
    '.dz-field{display:flex;flex-direction:column;gap:4px;margin-bottom:10px;font-size:12px;color:#b7b1c6}',
    '.dz input[type=text],.dz input[type=search],.dz select,.dz textarea,.cz input[type=text]{font:inherit;font-size:14px;background:#24202f;color:#f2f0f7;border:1px solid #3a3548;border-radius:8px;padding:7px 9px;width:100%}',
    '.dz textarea{resize:vertical}',
    '.dz input[type=color]{width:46px;height:34px;border:0;background:none;padding:0;cursor:pointer}',
    '.dz-row{display:flex;gap:8px;align-items:center;margin-bottom:10px;flex-wrap:wrap}',
    '.dz-chk{font-size:12px;color:#b7b1c6;display:flex;align-items:center;gap:5px;margin:8px 0}',
    '.dz-current{font-size:13px;font-weight:700;margin-bottom:6px}',
    '.dz-list{display:flex;flex-direction:column;gap:5px;margin-top:8px}',
    '.dz-case{display:flex;flex-direction:column;align-items:flex-start;text-align:left;background:#24202f;border:1px solid #34303f;border-radius:9px;padding:7px 10px;color:#f2f0f7;cursor:pointer}',
    '.dz-case span{font-size:11px;color:#9d97ad}',
    '.dz-caseundo:empty{display:none}.dz-caseundo{margin:2px 0 6px}.dz-caseundo a{color:#ffd23f}',
    '.dz-uses{display:flex;flex-wrap:wrap;gap:3px;margin-top:3px}.dz-uses i{font-style:normal;font-size:10px;font-weight:700;padding:1px 6px;border-radius:5px;color:#fff;background:var(--cc,#555);text-shadow:0 1px 1px #0006}',
    '.dz-case.on{border-color:#ffd23f;background:#2f2a1a}',
    '.dz-looks{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-bottom:10px}',
    '.dz-look{display:flex;align-items:center;gap:6px;background:#24202f;border:1px solid #34303f;border-radius:8px;padding:6px 8px;color:#f2f0f7;cursor:pointer;font-size:12px;font-weight:600}',
    '.dz-look i{width:14px;height:14px;border-radius:4px;border:2px solid}',
    '.dz-look.on{border-color:#ffd23f;background:#2f2a1a}',
    '.dz-btn{background:#2a2636;color:#f2f0f7;border:1px solid #3a3548;border-radius:9px;padding:8px 12px;cursor:pointer;font:inherit;font-weight:600}',
    '.dz-btn:hover{border-color:#ffd23f}',
    '.dz-btn.wide{width:100%;margin-top:8px}',
    '.dz-top .dz-btn{background:#1d1a24;color:#ffd23f;border:0}',
    '.dz-btn.gold{background:#ffd23f;color:#1d1a24;border:0}',
    '.dz-top .dz-btn.gold{background:#1d1a24;color:#fff;box-shadow:inset 0 0 0 2px #fff}',
    '.dz-btn.sm{padding:5px 9px;font-size:12px}',
    '.dz-btn.red{color:#ff8a8a}',
    '.dz-logos{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}',
    '.dz-logo{position:relative;height:64px;border-radius:8px;cursor:pointer;border:1px solid #34303f;background:repeating-conic-gradient(#2a2636 0 25%,#221f2c 0 50%) 0 0/12px 12px;display:flex;align-items:center;justify-content:center;padding:4px}',
    '.dz-logo:hover{border-color:#ffd23f}',
    '.dz-logo img{max-width:100%;max-height:100%}',
    '.dz-del{position:absolute;top:2px;right:2px;background:#000a;color:#fff;border:0;border-radius:6px;font-size:10px;padding:1px 5px;cursor:pointer;display:none}',
    '.dz-logo:hover .dz-del{display:block}',
    '.dz-empty{grid-column:1/-1;font-size:12px;color:#6f6a7d;padding:10px;text-align:center;border:1px dashed #34303f;border-radius:8px}',
    '.dz-filters{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px}',
    '.dz-filter{display:flex;align-items:center;gap:4px;background:#24202f;border:1px solid #34303f;border-radius:999px;padding:3px 9px;color:#ddd;cursor:pointer;font:inherit;font-size:11px;font-weight:600}',
    '.dz-filter i{width:7px;height:7px;border-radius:50%}',
    '.dz-filter.on{background:#ffd23f;color:#1d1a24;border-color:#ffd23f}',
    '.dz-results{display:flex;flex-direction:column;gap:4px;margin:6px 0;max-height:230px;overflow:auto}',
    '.dz-res{display:flex;align-items:center;gap:7px;text-align:left;background:#24202f;border:1px solid #34303f;border-radius:8px;padding:6px 8px;color:#f2f0f7;cursor:pointer;font:inherit;font-size:13px}',
    '.dz-res:hover{border-color:#ffd23f}',
    '.dz-plat{font-size:10px;font-weight:700;color:#111;padding:1px 6px;border-radius:5px;flex:none}',
    '.dz-pieces{margin:6px 0}',
    '.dz-ptitle{font-weight:700;font-size:13px;margin:8px 0 4px}',
    '.dz-prow{margin-bottom:8px}',
    '.dz-pgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:6px 0}',
    '.dz-piece{display:flex;flex-direction:column;align-items:center;gap:4px;background:repeating-conic-gradient(#2a2636 0 25%,#221f2c 0 50%) 0 0/12px 12px;border:1px solid #34303f;border-radius:8px;padding:5px;cursor:pointer;color:#ddd;font:inherit;font-size:11px}',
    '.dz-piece:hover{border-color:#ffd23f}',
    '.dz-piece.prev img{filter:blur(.4px);opacity:.85}',
    '.dz-note{margin:4px 0}',
    '.dz-piece img{width:100%;height:62px;object-fit:contain}',
    '.dz-stickers{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}',
    '.dz-stickers button{font-size:22px;background:#24202f;border:1px solid #34303f;border-radius:8px;padding:3px;cursor:pointer}',
    '.dz-hint{font-size:12px;color:#8e889e}',
    '.dz-slider{display:flex;align-items:center;gap:8px}',
    '.dz-slider input{flex:1;accent-color:#ffd23f}',
    '.dz-val{width:44px;text-align:right;font-size:12px;color:#ddd}',
    '.cz{position:fixed;inset:0;z-index:50;background:#000b;display:flex;align-items:center;justify-content:center;padding:24px;color:#f2f0f7}',
    '.cz-box{background:#1a1722;border-radius:14px;overflow:hidden;width:100%;height:100%;display:flex;flex-direction:column;border:1px solid #34303f}',
    '.cz-main{flex:1;display:flex;min-height:0}',
    '.cz-stage{flex:1;display:flex;align-items:center;justify-content:center;padding:16px;min-width:0;background:#100e16}',
    '.cz-canvas{touch-action:none;max-width:100%;max-height:100%;cursor:crosshair;box-shadow:0 6px 30px #000}',
    '.cz-side{width:300px;padding:16px;border-left:1px solid #2c2838;overflow:auto}',
    '.dz-tabs,.dz-back{display:none}',
    '@media (max-width:760px){' +
      '.dz{font-size:13px}' +
      '.dz-top{gap:5px;padding:6px 8px;padding-top:max(6px,env(safe-area-inset-top));flex-wrap:nowrap}' +
      '.dz-top .dz-hint,.dz-top .lbl,.dz-close,.dz-title{display:none}' +
      '.dz-back{display:block;font-size:22px;line-height:1;padding:4px 12px}' +
      '.dz-top .dz-btn{padding:7px 10px;font-size:15px}' +
      '.dz-main{flex-direction:column;overflow:hidden}' +
      '.dz-stage{flex:none;height:38vh;min-height:220px;gap:4px}.dz-size{font-size:10px;padding:2px 8px}' +
      '.dz-tabs{display:flex;background:#1a1722;border-top:1px solid #2c2838;border-bottom:1px solid #2c2838}' +
      '.dz-tab{flex:1;display:flex;flex-direction:column;align-items:center;gap:1px;background:none;border:0;color:#9d97ad;padding:6px 0 5px;font:inherit;font-size:11px;font-weight:600;cursor:pointer;border-bottom:2px solid transparent}' +
      '.dz-tab b{font-size:16px;font-weight:400}.dz-tab.on{color:#ffd23f;border-bottom-color:#ffd23f}' +
      '.dz-side,.dz-props{flex:1;width:auto;overflow:auto;border:0;padding:10px 12px 24px;-webkit-overflow-scrolling:touch}' +
      '.dz[data-tab=edit] .dz-side{display:none}.dz:not([data-tab=edit]) .dz-props{display:none}' +
      '.dz .dz-grp{display:none}' +
      '.dz[data-tab=case] .dz-grp[data-tab=case],.dz[data-tab=look] .dz-grp[data-tab=look],.dz[data-tab=logos] .dz-grp[data-tab=logos],.dz[data-tab=extras] .dz-grp[data-tab=extras]{display:block}' +
      '.dz-grp h4:first-child{margin-top:2px}' +
      '.dz-looks{grid-template-columns:1fr 1fr 1fr}.dz-look{padding:7px 6px;font-size:11.5px}' +
      '.dz-list{flex-direction:row;flex-wrap:wrap}.dz-case{flex:1 1 45%;padding:6px 8px}.dz-case span:not(.dz-uses){display:none}' +
      '.dz-row .dz-btn.wide{width:100%}.dz-btn{padding:8px 10px;font-size:12.5px}' +
      '.dz-pgrid{grid-template-columns:repeat(3,1fr)}.dz-piece img{height:54px}' +
      '.dz-logos{grid-template-columns:repeat(4,1fr)}.dz-logo{height:54px}' +
      '.dz-stickers{grid-template-columns:repeat(6,1fr)}.dz-stickers button{font-size:20px}' +
      '.dz input[type=text],.dz input[type=search],.dz select,.dz textarea{font-size:16px}' +
      '.cz{padding:0}.cz-box{border-radius:0}.cz-main{flex-direction:column}.cz-stage{flex:none;height:45vh;padding:8px}.cz-side{width:auto;flex:1;overflow:auto;border:0;padding:10px 12px}.cz .dz-top .dz-btn{font-size:12px}.cz-prev{width:100%;height:120px}' +
    '}',
    '.cz-prev{width:260px;height:180px;border-radius:8px;background:repeating-conic-gradient(#2a2636 0 25%,#221f2c 0 50%) 0 0/14px 14px;margin-bottom:6px}'
  ].join('\n');

  function openWithGame(g) {
    open(); D.root.classList.remove('hidden');
    setTimeout(function () { D.libSearch.value = g.t; libSearch(); openGamePieces(g); D.pieces.scrollIntoView({ block: 'nearest' }); }, 50);
  }
  /* ---------- homebrew covers ----------
     A homebrew app gets a cover in the style of its console's real games: the real case size, the
     console strip (copied from a real cover where we can), full-bleed art built from the app's own
     icon, the title, and a back with the app's description. Everything stays editable afterwards. */
  function loadCorsImg(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); })
      .then(function (b) { return loadImg(URL.createObjectURL(b)); })
      .catch(function (e) {
        if (!native('cgHttpGet')) throw e;
        return window.cgHttpGet(url).then(function (x) { return loadImg('data:' + (x.type || 'image/png') + ';base64,' + x.b64); });
      });
  }
  // the colour the icon is mostly made of (ignoring see-through, near-white and near-black pixels)
  function mainColour(img) {
    var c = document.createElement('canvas'); c.width = c.height = 24;
    var x = c.getContext('2d'); x.drawImage(img, 0, 0, 24, 24);
    var px = x.getImageData(0, 0, 24, 24).data, r = 0, g = 0, b = 0, n = 0;
    for (var i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 128) continue;
      var mx = Math.max(px[i], px[i + 1], px[i + 2]), mn = Math.min(px[i], px[i + 1], px[i + 2]);
      if (mx < 30 || mn > 230) continue;
      var w = 1 + (mx - mn) / 40; r += px[i] * w; g += px[i + 1] * w; b += px[i + 2] * w; n += w;
    }
    if (!n) return [40, 44, 60];
    return [r / n, g / n, b / n];
  }
  function shade(c, k) { return 'rgb(' + c.map(function (v) { return Math.max(0, Math.min(255, Math.round(v * k))); }).join(',') + ')'; }
  /* ---------- homebrew boxes ----------
     A whole box (back | spine | front) for a homebrew app, laid out like a real game box:
     the console's strip, a title logo made from the app's name and colours, key art from its
     screenshots, and a back with a tagline, screenshots, a blurb, a feature list and the small print.
     Everything is drawn here, so nothing is copied from real boxes. */
  var HB_CASE = { wii: 'dvd', wiiu: 'wiiu', sw: 'switch', '3ds': '3ds', ds: 'ds' };
  var HB_SYS = { wii: 'Wii', wiiu: 'Wii U', sw: 'Nintendo Switch', '3ds': 'Nintendo 3DS', ds: 'Nintendo DS' };
  var HB_KIND = { game: 'Game', emulator: 'Emulator', utility: 'Tool', media: 'Media app', other: 'App' };
  var HB_BAND = {
    wii: { bg: '#ffffff', fg: '#8f959d', t: 'Wii' },
    wiiu: { bg: '#009ac7', fg: '#ffffff', t: 'Wii U' },
    sw: { bg: '#e60012', fg: '#ffffff', t: 'NINTENDO SWITCH' },
    '3ds': { bg: '#ffffff', fg: '#d7141a', t: 'NINTENDO 3DS' },
    ds: { bg: '#ffffff', fg: '#5d6168', t: 'NINTENDO DS' }
  };
  var HB_SPINE = { wii: 'Wii', wiiu: 'Wii U', sw: 'SWITCH', '3ds': '3DS', ds: 'DS' };
  var HB_HEAVY = '"Segoe UI Black","Arial Black",Arial,sans-serif', HB_UI = '"Segoe UI",Arial,sans-serif',
    HB_ROUND = '"Arial Rounded MT Bold","Segoe UI Semibold","Segoe UI",Arial,sans-serif';
  var hbImgs = {};
  function hbImg(url) {
    if (!url) return Promise.resolve(null);
    if (!hbImgs[url]) hbImgs[url] = Promise.race([loadCorsImg(url), new Promise(function (r, j) { setTimeout(function () { j(new Error('slow')); }, 9000); })])
      .then(function (im) { return im && im.naturalWidth > 8 ? im : null; }, function () { delete hbImgs[url]; return null; });
    return hbImgs[url];
  }
  function hbHash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function hbRand(seed) { return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function toHsl(c) {
    var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0;
    if (mx !== mn) { var d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
    return [h, s, l];
  }
  function hc(h, s, l, a) { return 'hsla(' + Math.round(h) + ',' + Math.round(s * 100) + '%,' + Math.round(l * 100) + '%,' + (a == null ? 1 : a) + ')'; }
  function hbPalette(imgs, seed) {
    var pick = imgs.shot || imgs.icon, hsl = pick ? toHsl(mainColour(pick)) : [0, 0, 0];
    var h = hsl[1] < 0.2 ? (seed % 360) : hsl[0];
    return { h: h, vivid: hc(h, 0.85, 0.5), base: hc(h, 0.75, 0.38), light: hc(h, 1, 0.82), dark: hc(h, 0.6, 0.2), deep: hc(h, 0.6, 0.08), glow: hc(h, 1, 0.62, 0.9) };
  }
  function hbRR(x, X, Y, W, H, R) { R = Math.min(R, W / 2, H / 2); x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
  function hbCoverImg(x, im, r, zoom, fy) {
    var s = Math.max(r.w / im.naturalWidth, r.h / im.naturalHeight) * (zoom || 1), w = im.naturalWidth * s, h = im.naturalHeight * s;
    x.drawImage(im, r.x + (r.w - w) / 2, r.y + (r.h - h) * (fy == null ? 0.5 : fy), w, h);
  }
  function hbClean(t) {
    return String(t || '').replace(/\\[nrt]/g, '\n').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, '').replace(/\b(home|support|source|website|github|discord|download)\s*:\s*(?=\n|$)/gim, '')
      .replace(/[#*_`>|~]+/g, '').replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ').replace(/\s+([.,!?])/g, '$1').trim();
  }
  function hbLines(x, text, maxW, max) {
    var out = [], words = String(text || '').split(' '), line = '';
    for (var i = 0; i < words.length; i++) {
      var t = line ? line + ' ' + words[i] : words[i];
      if (x.measureText(t).width > maxW && line) { out.push(line); line = words[i]; if (out.length >= max) { line = ''; out[max - 1] = out[max - 1].replace(/[\s,.;:]*\S*$/, '') + '…'; break; } }
      else line = t;
    }
    if (line && out.length < max) out.push(line);
    return out;
  }
  function hbFeatures(g) {
    var f = [(HB_KIND[g.cat] || 'App') + ' for ' + HB_SYS[g.p]];
    if (g.ctl && g.ctl.length) f.push('Works with ' + g.ctl.join(', '));
    if ((g.p === 'sw' || g.p === 'wiiu') && g.pop > 0) f.push(g.pop.toLocaleString() + ' downloads');
    if ((g.p === '3ds' || g.p === 'ds') && g.pop > 0) f.push(g.pop.toLocaleString() + ' star' + (g.pop === 1 ? '' : 's') + ' from fans');
    if (g.v) f.push('Version ' + String(g.v).replace(/^v(?=\d)/i, ''));
    if (g.a) f.push('Made by ' + g.a);
    return f.slice(0, 5);
  }

  /* the title logo: big, outlined, shaded letters in the app's colours */
  var LOGO = {
    chunky: { f: '"Arial Black","Segoe UI Black",Arial,sans-serif', w: '900', outer: function () { return '#ffffff'; }, outerW: 0.24, inner: function (P) { return P.deep; }, innerW: 0.13,
      fill: function (P) { return [[0, P.light], [0.5, P.vivid], [1, P.base]]; }, tilt: -0.045, shine: true },
    retro: { f: 'Impact,"Arial Black",sans-serif', w: '400', upper: true, extrude: 0.09, outer: function (P) { return P.deep; }, outerW: 0.18,
      fill: function () { return [[0, '#fffbd6'], [0.45, '#ffd23f'], [1, '#ff7a00']]; }, tilt: -0.035, shine: true },
    sleek: { f: HB_HEAVY, w: '900', italic: true, upper: true, outer: function (P) { return P.vivid; }, outerW: 0.2, inner: function (P) { return P.deep; }, innerW: 0.1,
      fill: function () { return [[0, '#ffffff'], [0.48, '#e3e8f0'], [0.52, '#98a2b4'], [1, '#f5f7fb']]; } },
    tech: { f: HB_HEAVY, w: '900', upper: true, track: 0.04, glow: true, outer: function (P) { return P.deep; }, outerW: 0.2, inner: function () { return '#ffffff'; }, innerW: 0.05,
      fill: function (P) { return [[0, '#ffffff'], [0.55, P.light], [1, P.vivid]]; }, bar: true }
  };
  function hbStyle(g, seed) {
    if (g.cat === 'utility') return seed % 3 ? 'tech' : 'sleek';
    if (g.cat === 'emulator') return seed % 2 ? 'retro' : 'sleek';
    if (g.cat === 'media') return 'sleek';
    if (g.cat === 'game') return seed % 2 ? 'chunky' : 'retro';
    return ['chunky', 'sleek', 'tech'][seed % 3];
  }
  function hbSplit(t) {
    t = String(t || '').replace(/\s+/g, ' ').trim();
    var m = t.match(/^(.{3,}?)\s*(?::\s|\s[-–—]\s)(.+)$/);
    return m ? { main: m[1].trim(), sub: m[2].trim() } : { main: t, sub: '' };
  }
  function hbFont(st, px) { return (st.italic ? 'italic ' : '') + st.w + ' ' + px + 'px ' + st.f; }
  function hbSpacing(x, v) { if ('letterSpacing' in x) x.letterSpacing = v; }
  function hbLogoText(x, t, cx, cy, px, st, P) {
    x.font = hbFont(st, px); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.miterLimit = 2;
    hbSpacing(x, st.track ? Math.round(px * st.track) + 'px' : '0px');
    x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = px * 0.22; x.shadowOffsetY = px * 0.08;
    x.strokeStyle = st.outer(P); x.lineWidth = px * st.outerW; x.strokeText(t, cx, cy); x.restore();
    if (st.extrude) { x.fillStyle = P.deep; for (var k = px * st.extrude; k > 0; k -= Math.max(0.5, px * 0.01)) x.fillText(t, cx + k * 0.45, cy + k); }
    if (st.inner) { x.strokeStyle = st.inner(P); x.lineWidth = px * st.innerW; x.strokeText(t, cx, cy); }
    var gr = x.createLinearGradient(0, cy - px * 0.42, 0, cy + px * 0.42);
    st.fill(P).forEach(function (s) { gr.addColorStop(s[0], s[1]); });
    x.fillStyle = gr;
    if (st.glow) { x.save(); x.shadowColor = P.glow; x.shadowBlur = px * 0.4; x.fillText(t, cx, cy); x.restore(); }
    x.fillText(t, cx, cy);
    if (st.shine) { // a gloss line across the top of the letters
      x.save(); x.beginPath(); x.rect(cx - 1e5, cy - px, 2e5, px * 0.62); x.clip();
      x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,255,255,0.28)'; x.fillText(t, cx, cy); x.restore();
    }
    var w = x.measureText(t).width;
    hbSpacing(x, '0px');
    return w;
  }
  function hbLogo(x, title, box, P, key) {
    var st = LOGO[key] || LOGO.chunky, T = hbSplit(title), main = st.upper ? T.main.toUpperCase() : T.main, sub = T.sub;
    var opts = [[main]], words = main.split(' ');
    x.font = hbFont(st, 100); hbSpacing(x, st.track ? (st.track * 100) + 'px' : '0px');
    if (words.length > 1) {
      var best = null;
      for (var i = 1; i < words.length; i++) {
        var a = words.slice(0, i).join(' '), b = words.slice(i).join(' '), d = Math.abs(x.measureText(a).width - x.measureText(b).width);
        if (!best || d < best[0]) best = [d, a, b];
      }
      opts.push([best[1], best[2]]);
    }
    var subK = sub ? 0.46 : 0, pick = null;
    opts.forEach(function (ls) {
      var wid = Math.max.apply(null, ls.map(function (l) { return x.measureText(l).width; }));
      var px = Math.min(100 * box.w / (wid * (1 + st.outerW * 0.6)), box.h / (ls.length * 1.02 + subK), box.h * 0.62);
      if (!pick || px > pick.px * 1.2) pick = { ls: ls, px: px };
    });
    hbSpacing(x, '0px');
    var px = pick.px, n = pick.ls.length, total = n * px * 1.02 + (sub ? px * subK : 0), y = box.y + (box.h - total) / 2, cx = box.x + box.w / 2;
    x.save(); x.translate(cx, box.y + box.h / 2); x.rotate(st.tilt || 0); x.translate(-cx, -(box.y + box.h / 2));
    var lastW = 0;
    pick.ls.forEach(function (l) { lastW = hbLogoText(x, l, cx, y + px * 0.51, px, st, P); y += px * 1.02; });
    if (st.bar) { x.fillStyle = P.vivid; x.fillRect(cx - lastW / 2, y - px * 0.02, lastW, Math.max(1, px * 0.07)); y += px * 0.08; }
    if (sub) { // the subtitle on a ribbon under the name
      var spx = px * 0.3; x.font = '800 ' + spx + 'px ' + HB_UI;
      var sw = Math.min(box.w * 0.95, x.measureText(sub.toUpperCase()).width + spx * 1.6), sh = spx * 1.45, sy = y + px * 0.04;
      x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = spx * 0.4; x.fillStyle = '#ffffff'; hbRR(x, cx - sw / 2, sy, sw, sh, sh * 0.25); x.fill(); x.restore();
      x.fillStyle = P.deep; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(sub.toUpperCase(), cx, sy + sh / 2, sw - spx);
    }
    x.restore();
  }

  /* key art: the app's screenshot, coloured to match, or bursts of light in its colours */
  function hbArt(x, r, shot, P, R, centreY) {
    x.save(); x.beginPath(); x.rect(r.x, r.y, r.w, r.h); x.clip();
    var cx = r.x + r.w / 2, cy = r.y + r.h * centreY, big = Math.max(r.w, r.h);
    var g = x.createRadialGradient(cx, cy, 0, cx, cy, big * 0.8);
    g.addColorStop(0, P.light); g.addColorStop(0.3, P.vivid); g.addColorStop(1, P.deep);
    x.fillStyle = g; x.fillRect(r.x, r.y, r.w, r.h);
    if (shot) { // the screenshot only as soft colour and texture: real box fronts don't show menus
      x.save(); x.globalAlpha = 0.4; x.filter = 'blur(' + Math.max(2, Math.round(r.w * 0.03)) + 'px)'; hbCoverImg(x, shot, r, 1.25, 0.3); x.restore();
      x.globalCompositeOperation = 'soft-light'; x.globalAlpha = 0.7; x.fillStyle = P.vivid; x.fillRect(r.x, r.y, r.w, r.h);
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    }
    {
      var n = 20, L = big * 1.3, a0 = R() * 6;
      x.fillStyle = 'rgba(255,255,255,0.08)';
      for (var i = 0; i < n; i += 1) {
        var a = a0 + i * Math.PI * 2 / n;
        x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L); x.lineTo(cx + Math.cos(a + Math.PI / n) * L, cy + Math.sin(a + Math.PI / n) * L); x.closePath(); x.fill();
      }
      // a sweep of light across the box
      x.save(); x.translate(cx, cy); x.rotate(-0.5); var sg = x.createLinearGradient(0, -big * 0.12, 0, big * 0.12);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.18)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = sg; x.fillRect(-big, -big * 0.12, big * 2, big * 0.24); x.restore();
      for (var k = 0; k < 34; k++) {
        var rad = r.w * (0.004 + R() * R() * 0.05);
        x.fillStyle = 'rgba(255,255,255,' + (0.06 + R() * 0.2).toFixed(2) + ')';
        x.beginPath(); x.arc(r.x + R() * r.w, r.y + R() * r.h, rad, 0, Math.PI * 2); x.fill();
      }
      // a soft floor so it doesn't look flat
      var fl = x.createLinearGradient(0, r.y + r.h * 0.7, 0, r.y + r.h); fl.addColorStop(0, 'rgba(0,0,0,0)'); fl.addColorStop(1, P.deep);
      x.fillStyle = fl; x.fillRect(r.x, r.y + r.h * 0.7, r.w, r.h * 0.3);
    }
    var t = x.createLinearGradient(0, r.y, 0, r.y + r.h);
    t.addColorStop(0, 'rgba(0,0,0,0.42)'); t.addColorStop(0.3, 'rgba(0,0,0,0)'); t.addColorStop(0.7, 'rgba(0,0,0,0)'); t.addColorStop(1, 'rgba(0,0,0,0.55)');
    x.fillStyle = t; x.fillRect(r.x, r.y, r.w, r.h);
    x.restore();
  }
  // only proper square app icons go on the front; tiny pixel icons and Wii's little banners stay on the back
  function hbIconOk(im) { return im && im.naturalWidth >= 96 && im.naturalWidth / im.naturalHeight > 0.8 && im.naturalWidth / im.naturalHeight < 1.25; }
  function hbIcon(x, im, cx, cy, size, P) {
    var iw = im.naturalWidth, ih = im.naturalHeight, s = Math.min(size / iw, size / ih), w = iw * s, h = ih * s, X = cx - w / 2, Y = cy - h / 2;
    var square = iw / ih > 0.8 && iw / ih < 1.25;
    x.save(); x.imageSmoothingEnabled = Math.max(iw, ih) >= 96;
    if (square) {
      var R = w * 0.18, bw = Math.max(1.5, w * 0.04);
      x.save(); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = w * 0.12; x.shadowOffsetY = w * 0.04; x.fillStyle = '#ffffff'; hbRR(x, X - bw, Y - bw, w + bw * 2, h + bw * 2, R + bw); x.fill(); x.restore();
      hbRR(x, X, Y, w, h, R); x.clip(); x.fillStyle = P.dark; x.fillRect(X, Y, w, h); x.drawImage(im, X, Y, w, h);
    } else { x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = h * 0.1; x.drawImage(im, X, Y, w, h); }
    x.restore();
  }
  // a box like a rating box, but saying what it is: homebrew
  function hbBadge(x, X, Y, w) {
    var h = w * 1.22, R = w * 0.08;
    x.save(); x.fillStyle = '#ffffff'; x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = w * 0.1; hbRR(x, X, Y, w, h, R); x.fill(); x.shadowColor = 'transparent';
    x.strokeStyle = '#111'; x.lineWidth = Math.max(1, w * 0.025); hbRR(x, X, Y, w, h, R); x.stroke();
    x.fillStyle = '#111'; hbRR(x, X + w * 0.08, Y + w * 0.08, w * 0.84, h * 0.64, R * 0.6); x.fill();
    x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '900 ' + (w * 0.44) + 'px ' + HB_HEAVY; x.fillText('HB', X + w / 2, Y + w * 0.08 + h * 0.32);
    x.fillStyle = '#111'; x.font = '800 ' + (w * 0.15) + 'px ' + HB_UI; x.fillText('HOMEBREW', X + w / 2, Y + h * 0.86, w * 0.88);
    x.restore(); return h;
  }
  // the Wii wordmark: rounded grey letters, drawn (not copied)
  function hbWiiMark(x, cx, cy, px, col) {
    x.save(); x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '700 ' + px + 'px ' + HB_ROUND; hbSpacing(x, Math.round(px * 0.02) + 'px'); x.fillText('Wii', cx, cy); hbSpacing(x, '0px'); x.restore();
  }

  /* the console's strip on the front, spine and back */
  function hbArtRect(p, f) {
    if (p === 'wiiu' || p === 'sw') { var h = Math.round(f.h * (p === 'sw' ? 0.085 : 0.075)); return { x: f.x, y: f.y + h, w: f.w, h: f.h - h, band: h, top: 0 }; }
    if (p === '3ds') { var w = Math.round(f.w * 0.1); return { x: f.x, y: f.y, w: f.w - w, h: f.h, band: w, top: 0 }; }
    if (p === 'ds') { var w2 = Math.round(f.w * 0.12); return { x: f.x + w2, y: f.y, w: f.w - w2, h: f.h, band: w2, top: 0 }; }
    return { x: f.x, y: f.y, w: f.w, h: f.h, band: 0, top: f.h * 0.105 }; // Wii: the tab sits over the art
  }
  function hbFrontStrip(x, p, f, a) {
    var B = HB_BAND[p]; x.save(); x.textBaseline = 'middle';
    if (p === 'wii') {
      x.fillStyle = '#ffffff'; x.fillRect(f.x, f.y, f.w, f.h * 0.022);
      var tw = f.w * 0.27, th = f.h * 0.1, tx = f.x + f.w - tw, R = th * 0.55;
      x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowBlur = th * 0.15;
      hbRR(x, tx, f.y - R, tw + R, th + R, R); x.fill(); x.shadowColor = 'transparent';
      hbWiiMark(x, tx + tw * 0.52, f.y + th * 0.52, th * 0.62, B.fg);
    } else if (p === 'wiiu' || p === 'sw') {
      x.fillStyle = B.bg; x.fillRect(f.x, f.y, f.w, a.band);
      x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(f.x, f.y + a.band - Math.max(1, a.band * 0.05), f.w, Math.max(1, a.band * 0.05));
      x.fillStyle = B.fg; x.textAlign = 'left';
      if (p === 'sw') {
        // a little two-tone console mark, then the name
        var u = a.band * 0.5, mx = f.x + f.w * 0.045, my = f.y + (a.band - u) / 2;
        x.strokeStyle = B.fg; x.lineWidth = Math.max(1, u * 0.12); hbRR(x, mx, my, u * 0.47, u, u * 0.22); x.fill(); hbRR(x, mx + u * 0.53, my, u * 0.47, u, u * 0.22); x.stroke();
        x.fillStyle = B.bg; x.beginPath(); x.arc(mx + u * 0.24, my + u * 0.3, u * 0.1, 0, 7); x.fill();
        x.fillStyle = B.fg; x.beginPath(); x.arc(mx + u * 0.77, my + u * 0.66, u * 0.1, 0, 7); x.fill();
        x.font = '900 ' + Math.round(a.band * 0.38) + 'px ' + HB_HEAVY; x.fillText(B.t, mx + u * 1.35, f.y + a.band * 0.53);
      } else { x.font = '600 ' + Math.round(a.band * 0.6) + 'px ' + HB_ROUND; x.fillText(B.t, f.x + f.w * 0.045, f.y + a.band * 0.53); }
    } else if (p === '3ds') {
      var x0 = f.x + f.w - a.band; x.fillStyle = B.bg; x.fillRect(x0, f.y, a.band, f.h);
      x.fillStyle = '#e2e2e2'; x.fillRect(x0, f.y, Math.max(1, a.band * 0.04), f.h);
      x.fillStyle = B.fg; x.translate(x0 + a.band / 2, f.y + f.h / 2); x.rotate(-Math.PI / 2); x.textAlign = 'center';
      x.font = '900 ' + Math.round(a.band * 0.5) + 'px ' + HB_HEAVY; x.fillText(B.t, f.h * 0.27, 0);
    } else if (p === 'ds') {
      x.fillStyle = B.bg; x.fillRect(f.x, f.y, a.band, f.h);
      x.fillStyle = '#d0d2d6'; x.fillRect(f.x + a.band - Math.max(1, a.band * 0.04), f.y, Math.max(1, a.band * 0.04), f.h);
      x.fillStyle = B.fg; x.translate(f.x + a.band / 2, f.y + f.h * 0.04); x.rotate(Math.PI / 2); x.textAlign = 'left';
      x.font = '900 ' + Math.round(a.band * 0.45) + 'px ' + HB_HEAVY; x.fillText(B.t, 0, 0);
    }
    x.restore();
  }
  function hbBackBand(x, p, b) {
    var B = HB_BAND[p]; x.save(); x.textBaseline = 'middle';
    if (p === 'wii') {
      x.fillStyle = '#ffffff'; x.fillRect(b.x, b.y, b.w, b.h * 0.022);
      var tw = b.w * 0.22, th = b.h * 0.08, R = th * 0.55;
      hbRR(x, b.x - R, b.y - R, tw + R, th + R, R); x.fill();
      hbWiiMark(x, b.x + tw * 0.48, b.y + th * 0.52, th * 0.62, B.fg);
      x.restore(); return b.y + th;
    }
    var h = Math.round(b.h * 0.055);
    x.fillStyle = B.bg; x.fillRect(b.x, b.y, b.w, h);
    x.fillStyle = B.fg; x.textAlign = 'left';
    x.font = (p === 'wiiu' ? '600 ' + Math.round(h * 0.6) + 'px ' + HB_ROUND : '900 ' + Math.round(h * 0.42) + 'px ' + HB_HEAVY);
    x.fillText(B.t, b.x + b.w * 0.05, b.y + h * 0.53);
    if (B.bg === '#ffffff') { x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(b.x, b.y + h - 1, b.w, 1); }
    x.restore(); return b.y + h;
  }

  function hbFrontSide(x, f, g, P, imgs, R) {
    var a = hbArtRect(g.p, f), icon = hbIconOk(imgs.icon) ? imgs.icon : null, shot = imgs.shot;
    hbArt(x, a, shot, P, R, icon ? 0.62 : 0.5);
    var top = a.y + a.top + a.h * 0.04;
    if (icon) {
      // logo at the top, the app's icon as the hero below it
      hbLogo(x, g.t, { x: a.x + a.w * 0.06, y: top, w: a.w * 0.88, h: a.h * 0.27 }, P, hbStyle(g, imgs.seed));
      hbIcon(x, icon, a.x + a.w / 2, a.y + a.h * 0.6, Math.min(a.w * 0.5, a.h * 0.34), P);
    } else {
      // no proper icon: the logo is the centrepiece, like a logo-only cover
      hbLogo(x, g.t, { x: a.x + a.w * 0.06, y: a.y + a.h * 0.28, w: a.w * 0.88, h: a.h * 0.36 }, P, hbStyle(g, imgs.seed));
    }
    var bw = a.w * 0.12, bh = bw * 1.22, by = a.y + a.h - bh - a.w * 0.045;
    hbBadge(x, a.x + a.w * 0.045, by, bw);
    if (g.a) {
      x.save(); x.fillStyle = '#ffffff'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = a.w * 0.012;
      x.font = '900 ' + (a.w * 0.034) + 'px ' + HB_HEAVY; x.fillText(String(g.a).toUpperCase(), a.x + a.w * 0.955, by + bh * 0.62, a.w * 0.55);
      x.font = '600 ' + (a.w * 0.022) + 'px ' + HB_UI; x.globalAlpha = 0.85; x.fillText('PRESENTS', a.x + a.w * 0.955, by + bh * 0.62 - a.w * 0.035);
      x.restore();
    }
    hbFrontStrip(x, g.p, f, a);
  }
  function hbSpineSide(x, s, g, P, imgs) {
    if (s.w < 2) return;
    var gr = x.createLinearGradient(s.x, 0, s.x + s.w, 0); gr.addColorStop(0, P.deep); gr.addColorStop(0.5, P.dark); gr.addColorStop(1, P.deep);
    x.fillStyle = gr; x.fillRect(s.x, s.y, s.w, s.h);
    var B = HB_BAND[g.p], lab = HB_SPINE[g.p], bh = s.w * (lab.length > 3 ? 3.4 : 2.4);
    x.fillStyle = B.bg; x.fillRect(s.x, s.y, s.w, bh);
    x.save(); x.fillStyle = B.fg; x.translate(s.x + s.w / 2, s.y + bh / 2); x.rotate(Math.PI / 2); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = (g.p === 'wii' || g.p === 'wiiu' ? '700 ' + (s.w * 0.62) + 'px ' + HB_ROUND : '900 ' + (s.w * 0.5) + 'px ' + HB_HEAVY); x.fillText(lab, 0, 0, bh * 0.86); x.restore();
    var isz = s.w * 0.7, iy = s.y + s.h - isz - s.w * 0.3, icon = imgs.icon;
    if (icon) {
      var k = Math.min(isz / icon.naturalWidth, isz / icon.naturalHeight), w = icon.naturalWidth * k, h = icon.naturalHeight * k;
      x.save(); x.imageSmoothingEnabled = icon.naturalWidth >= 96; x.drawImage(icon, s.x + (s.w - w) / 2, iy + (isz - h) / 2, w, h); x.restore();
    } else { hbBadge(x, s.x + s.w * 0.15, iy, s.w * 0.7 / 1.22); }
    var t0 = s.y + bh + s.w * 0.5, t1 = iy - s.w * 0.5;
    x.save(); x.translate(s.x + s.w / 2, (t0 + t1) / 2); x.rotate(Math.PI / 2); x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '900 ' + (s.w * 0.5) + 'px ' + HB_HEAVY; x.fillText(g.t, 0, 0, (t1 - t0) * 0.96); x.restore();
  }
  function hbShots(x, imgs, X, Y, W, H, P) {
    var list = imgs.shots.slice(0, 3);
    if (!list.length) {
      // no screenshots: a framed "screen" showing the app's own picture
      var im = imgs.icon; if (!im) return 0;
      var fh = H, fw = Math.min(W * 0.7, fh * 1.6), fx = X + (W - fw) / 2, bw = Math.max(1.5, fh * 0.025);
      x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = fh * 0.08; x.fillStyle = '#ffffff'; x.fillRect(fx - bw, Y - bw, fw + bw * 2, fh + bw * 2); x.restore();
      var gg = x.createRadialGradient(fx + fw / 2, Y + fh / 2, 0, fx + fw / 2, Y + fh / 2, fw * 0.7); gg.addColorStop(0, P.vivid); gg.addColorStop(1, P.deep);
      x.fillStyle = gg; x.fillRect(fx, Y, fw, fh);
      var k = Math.min(fw * 0.8 / im.naturalWidth, fh * 0.7 / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
      x.save(); x.imageSmoothingEnabled = im.naturalWidth >= 96; x.drawImage(im, fx + (fw - w) / 2, Y + (fh - h) / 2, w, h); x.restore();
      return H;
    }
    var gap = W * 0.045, ws = list.map(function (im) { return im.naturalWidth / im.naturalHeight; }), sum = ws.reduce(function (s, v) { return s + v; }, 0);
    var h2 = Math.min(H, (W - gap * (list.length - 1)) / sum), cx = X + (W - (sum * h2 + gap * (list.length - 1))) / 2;
    list.forEach(function (im, i) {
      var w = ws[i] * h2, yy = Y + (H - h2) / 2, b = Math.max(1.5, h2 * 0.03);
      x.save(); x.translate(cx + w / 2, yy + h2 / 2); x.rotate((i - (list.length - 1) / 2) * 0.035);
      x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = h2 * 0.1; x.shadowOffsetY = h2 * 0.03; x.fillStyle = '#ffffff'; x.fillRect(-w / 2 - b, -h2 / 2 - b, w + b * 2, h2 + b * 2);
      x.shadowColor = 'transparent'; x.drawImage(im, -w / 2, -h2 / 2, w, h2); x.restore();
      cx += w + gap;
    });
    return H;
  }
  function hbPanel(x, X, Y, W, H, g) {
    x.save(); x.fillStyle = '#ffffff'; hbRR(x, X, Y, W, H, H * 0.07); x.fill();
    var pad = H * 0.11, bw = (H - pad * 2) / 1.22; hbBadge(x, X + pad, Y + pad, bw);
    var bc = barcode(), bh = (H - pad * 2) * 0.9, bwid = bh * bc.width / bc.height;
    x.drawImage(bc, X + W - pad - bwid, Y + (H - bh) / 2, bwid, bh);
    var tx = X + pad * 2 + bw, tw = X + W - pad * 2 - bwid - tx, y = Y + pad;
    x.fillStyle = '#111'; x.textAlign = 'left'; x.textBaseline = 'top';
    x.font = '900 ' + (H * 0.12) + 'px ' + HB_HEAVY; x.fillText(('Homebrew for ' + HB_SYS[g.p]).toUpperCase(), tx, y, tw); y += H * 0.17;
    var fs = H * 0.085; x.font = '400 ' + fs + 'px ' + HB_UI; x.fillStyle = '#444';
    var small = 'Free software made by fans. Not made, licensed or endorsed by Nintendo. Needs a ' + HB_SYS[g.p] + ' that can run homebrew. ' +
      (g.src ? 'Details from ' + g.src + '. ' : '') + 'Box made with Cover Grabber.';
    hbLines(x, small, tw, Math.max(1, Math.floor((Y + H - pad - y) / (fs * 1.25)))).forEach(function (l) { x.fillText(l, tx, y); y += fs * 1.25; });
    x.restore();
  }
  function hbBackSide(x, b, g, P, imgs) {
    x.save(); x.beginPath(); x.rect(b.x, b.y, b.w, b.h); x.clip();
    var g0 = x.createLinearGradient(0, b.y, 0, b.y + b.h); g0.addColorStop(0, P.dark); g0.addColorStop(1, P.deep); x.fillStyle = g0; x.fillRect(b.x, b.y, b.w, b.h);
    var bgPic = imgs.shot || (hbIconOk(imgs.icon) ? imgs.icon : null);
    if (bgPic) { x.globalAlpha = 0.25; x.filter = 'blur(' + Math.max(1, Math.round(b.w * 0.02)) + 'px)'; hbCoverImg(x, bgPic, b, 1.2); x.filter = 'none'; x.globalAlpha = 1; }
    x.restore();
    var y = hbBackBand(x, g.p, b) + b.h * 0.035, pad = b.w * 0.075, X = b.x + pad, W = b.w - pad * 2, cx = b.x + b.w / 2;
    // tagline
    var tag = hbClean(g.d) || g.t, tpx = b.w * 0.05;
    x.save(); x.fillStyle = '#ffd23f'; x.textAlign = 'center'; x.textBaseline = 'top'; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = tpx * 0.3;
    x.font = '900 ' + tpx + 'px ' + HB_HEAVY;
    hbLines(x, tag.toUpperCase(), W, 2).forEach(function (l) { x.fillText(l, cx, y); y += tpx * 1.18; });
    x.restore();
    y += b.h * 0.02;
    y += hbShots(x, imgs, X, y, W, b.h * 0.24, P) + b.h * 0.035;
    // bottom: features, then the small-print panel
    var panH = b.h * 0.15, panY = b.y + b.h - panH - b.w * 0.045;
    var feats = hbFeatures(g), fpx = b.w * 0.031, featH = feats.length * fpx * 1.5 + fpx * 1.3, featY = panY - featH - b.h * 0.025;
    // the blurb
    var body = hbClean(g.ld || g.d), bpx = b.w * 0.031;
    if (body.toLowerCase().indexOf(tag.toLowerCase()) === 0 && body.length > tag.length + 20) body = body.slice(tag.length).replace(/^[\s.,;:!-]+/, '');
    var max = Math.floor((featY - y - b.h * 0.01) / (bpx * 1.35));
    if (body && max > 0) {
      x.fillStyle = 'rgba(255,255,255,.92)'; x.textAlign = 'left'; x.textBaseline = 'top'; x.font = '400 ' + bpx + 'px ' + HB_UI;
      hbLines(x, body, W, max).forEach(function (l) { x.fillText(l, X, y); y += bpx * 1.35; });
    }
    // feature list
    x.save(); x.fillStyle = 'rgba(255,255,255,.09)'; x.strokeStyle = P.vivid; x.lineWidth = Math.max(1, b.w * 0.004);
    hbRR(x, X - pad * 0.3, featY, W + pad * 0.6, featH, fpx * 0.6); x.fill(); x.stroke();
    var fy = featY + fpx * 0.65; x.textAlign = 'left'; x.textBaseline = 'top';
    feats.forEach(function (t) {
      x.fillStyle = '#ffd23f'; x.font = '900 ' + fpx + 'px ' + HB_HEAVY; x.fillText('★', X, fy);
      x.fillStyle = '#ffffff'; x.font = '600 ' + fpx + 'px ' + HB_UI; x.fillText(t, X + fpx * 1.5, fy, W - fpx * 1.6);
      fy += fpx * 1.5;
    });
    x.restore();
    hbPanel(x, b.x + b.w * 0.045, panY, b.w * 0.91, panH, g);
  }

  // The whole box as one picture, ppm pixels per millimetre (MM for print, about 2 for a preview).
  async function hbCover(g, ppm) {
    var c = caseOf(HB_CASE[g.p] || 'dvd'), W = Math.round(c.w * ppm), H = Math.round(c.h * ppm), sp = Math.round(c.spine * ppm), pw = Math.round((W - sp) / 2);
    W = pw * 2 + sp;
    var got = await Promise.all([hbImg(g.art), hbImg(g.icon)].concat((g.shots || []).slice(0, 3).map(hbImg)));
    var seed = hbHash(g.p + ':' + g.id);
    var imgs = { icon: got[0] && hbIconOk(got[0]) ? got[0] : (got[1] || got[0]), shots: got.slice(2).filter(Boolean), seed: seed };
    imgs.shot = imgs.shots[0] || null;
    var P = hbPalette(imgs, seed), R = hbRand(seed);
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var x = cv.getContext('2d');
    hbBackSide(x, { x: 0, y: 0, w: pw, h: H }, g, P, imgs);
    hbSpineSide(x, { x: pw, y: 0, w: sp, h: H }, g, P, imgs);
    hbFrontSide(x, { x: pw + sp, y: 0, w: pw, h: H }, g, P, imgs, R);
    return cv;
  }
  async function homebrew(g) {
    open(); D.root.classList.remove('hidden');
    if (D.ready) { try { await D.ready; } catch (e) { } }
    toast('Making the ' + (HB_SYS[g.p] || '') + ' box for ' + g.t + '…');
    var cv = await hbCover(g, MM);
    D.layers = []; D.sel = null; D.bgImg = null; D.grad = false;
    D.frontOnly = false; D.frontChk.checked = false;
    D.autoReal = false; D.realBanner = null;
    setLook(LOOKS.find(function (l) { return l.key === 'none'; }));
    D.allowDrawn = false; if (D.drawnChk) D.drawnChk.checked = false;
    D.caseKey = HB_CASE[g.p] || 'dvd'; D.autoConsole = g.p; renderCases(); resizeCanvas();
    addFitted(await canvasToImg(cv), 'whole');
    D.spineText = ''; D.spineIn.value = '';
    D.sel = null; draw(); showProps(); fitCanvas();
    toast('Box ready: print it, save it, or add your own touches.');
  }

  window.__cgDesigner = { open: open, cutFrom: cutFrom, openWithGame: openWithGame, openWrap: openWrap, homebrew: homebrew, hbCover: hbCover, _t: { cropBanner: cropBanner, consoleLogo: consoleLogo, autoPieces: autoPieces, stripLooksRight: stripLooksRight, LOOKS: LOOKS, addFitted: addFitted, autoCaseFor: autoCaseFor, dims: dims, state: function () { return D; }, setCase: function (k) { D.caseKey = k; renderCases(); resizeCanvas(); draw(); }, setFront: function (v) { D.frontOnly = v; D.frontChk.checked = v; resizeCanvas(); draw(); } } };
})();
