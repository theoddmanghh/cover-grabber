// Homebrew box maker: builds a finished box (back | spine | front) for each app from that app's
// real logo, store banner and screenshots, so the boxes can be checked by eye and shipped as pictures.
// Open compose.html next to an assets/ folder made by gather.py (see README.md here).
(function () {
  var L = window.HBL;
  var CASES = { wii: [273, 183, 14], wiiu: [272, 170, 14], sw: [215, 166, 11], '3ds': [259, 125, 11], ds: [259, 125, 13] };
  var DPI = 200, PPM = DPI / 25.4;

  function load(src) { return new Promise(function (res) { var i = new Image(), t = setTimeout(function () { res(null); }, 15000); i.onload = function () { clearTimeout(t); res(i); }; i.onerror = function () { clearTimeout(t); res(null); }; i.src = src; }); }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function W(im) { return im.naturalWidth || im.width; }
  function H(im) { return im.naturalHeight || im.height; }

  // what the edge of a picture looks like: see-through, one flat colour, or busy (a photo/screenshot)
  function edges(im) {
    var s = Math.min(1, 300 / Math.max(W(im), H(im))), c = canvas(W(im) * s, H(im) * s), x = c.getContext('2d');
    x.drawImage(im, 0, 0, c.width, c.height);
    var d = x.getImageData(0, 0, c.width, c.height).data, px = [], cw = c.width, ch = c.height;
    function at(i, j) { var k = (j * cw + i) * 4; px.push([d[k], d[k + 1], d[k + 2], d[k + 3]]); }
    for (var i = 0; i < cw; i++) { at(i, 0); at(i, ch - 1); }
    for (var j = 0; j < ch; j++) { at(0, j); at(cw - 1, j); }
    var clear = px.filter(function (p) { return p[3] < 40; }).length / px.length;
    var op = px.filter(function (p) { return p[3] >= 40; });
    var med = [0, 1, 2].map(function (n) { var v = op.map(function (p) { return p[n]; }).sort(function (a, b) { return a - b; }); return v[v.length >> 1] || 0; });
    var flat = op.length ? op.filter(function (p) { return Math.abs(p[0] - med[0]) + Math.abs(p[1] - med[1]) + Math.abs(p[2] - med[2]) < 60; }).length / op.length : 0;
    return { clear: clear, flat: flat, bg: med };
  }
  // cut a logo out of a flat background, keeping soft edges
  function cutout(im, e) {
    var c = canvas(W(im), H(im)), x = c.getContext('2d'); x.drawImage(im, 0, 0);
    if (e.clear > 0.2) return c; // already see-through
    var id = x.getImageData(0, 0, c.width, c.height), d = id.data, w = c.width, h = c.height, bg = e.bg, seen = new Uint8Array(w * h), stack = [];
    function dist(k) { return Math.abs(d[k] - bg[0]) + Math.abs(d[k + 1] - bg[1]) + Math.abs(d[k + 2] - bg[2]); }
    for (var i = 0; i < w; i++) { stack.push(i, (h - 1) * w + i); }
    for (var j = 0; j < h; j++) { stack.push(j * w, j * w + w - 1); }
    while (stack.length) {
      var p = stack.pop(); if (seen[p]) continue; seen[p] = 1;
      var k = p * 4, dd = dist(k);
      if (dd > 110) continue;
      d[k + 3] = Math.round(d[k + 3] * Math.max(0, Math.min(1, (dd - 45) / 65)));
      var px = p % w, py = (p / w) | 0;
      if (px > 0) stack.push(p - 1); if (px < w - 1) stack.push(p + 1); if (py > 0) stack.push(p - w); if (py < h - 1) stack.push(p + w);
    }
    x.putImageData(id, 0, 0);
    return c;
  }
  // trim see-through space around a logo
  function trim(c) {
    var x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height).data, w = c.width, h = c.height, x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 24) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
    if (x1 < 0) return null; // nothing left
    var o = canvas(x1 - x0 + 1, y1 - y0 + 1); o.getContext('2d').drawImage(c, -x0, -y0); return o;
  }
  // a smoother, larger copy of a small logo (two-step scaling looks better than one big jump)
  function upscale(c, target) {
    var cur = c;
    while (W(cur) * 2 <= target) { var n = canvas(W(cur) * 2, H(cur) * 2), x = n.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(cur, 0, 0, n.width, n.height); cur = n; }
    return cur;
  }
  function blurred(im, r, k) { // cheap strong blur: shrink a lot, then stretch back
    var s = canvas(Math.max(4, r.w / k), Math.max(4, r.h / k)), sx = s.getContext('2d');
    var sc = Math.max(s.width / W(im), s.height / H(im)), w = W(im) * sc, h = H(im) * sc;
    sx.drawImage(im, (s.width - w) / 2, (s.height - h) / 2, w, h);
    return s;
  }
  function blank(im) {
    var t = canvas(32, 32), x = t.getContext('2d'); x.drawImage(im, 0, 0, 32, 32);
    var d = x.getImageData(0, 0, 32, 32).data, v = [], m = 0;
    for (var i = 0; i < d.length; i += 4) { var l = d[i + 3] < 60 ? 0 : 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; v.push(l); m += l; }
    m /= v.length; var sd = Math.sqrt(v.reduce(function (s, l) { return s + (l - m) * (l - m); }, 0) / v.length);
    return sd < 14 || m < 14;
  }
  function luma(c) {
    if (c._luma != null) return c._luma;
    var k = Math.min(1, 200 / Math.max(W(c), H(c))), t = canvas(W(c) * k, H(c) * k), x = t.getContext('2d'); x.drawImage(c, 0, 0, t.width, t.height);
    var d = x.getImageData(0, 0, t.width, t.height).data, s = 0, n = 0;
    for (var i = 0; i < d.length; i += 4) { var al = d[i + 3] / 255; if (al > 0.1) { s += al * (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]); n += al; } }
    return (c._luma = n ? s / n : 128);
  }

  // Look at every picture the app has and decide which is the logo, which is the key art and which are screenshots.
  async function plan(a, over) {
    over = over || {};
    var files = [];
    for (var i = 0; i < a.files.length; i++) {
      if (/download|button|get[-_]?it|donate|sponsor|license|screenshot[-_]?button|qr/i.test(a.files[i].url.split('/').pop()) && /^readme/.test(a.files[i].f)) continue;
      var f = a.files[i], im = await load((window.HB_DIR || 'assets') + '/' + a.key + '/' + f.f);
      if (!im || W(im) < 16) continue;
      var e; try { e = edges(im); } catch (err) { continue; } // pictures the browser won't let us read are skipped
      var r = W(im) / H(im), kind = 'other';
      var isStoreBanner = f.f.indexOf('art') === 0 && r > 2.5 && W(im) >= 120; // store/Universal-DB title banner
      if (isStoreBanner) kind = 'banner';
      else if ((e.clear > 0.2 || (e.flat > 0.8 && (r > 2.2 || r < 1.3))) && r >= 0.9 && !/^shot/.test(f.f)) kind = 'logo'; // a wide flat-backed picture is a logo; a screen-shaped one is a screen
      else if (W(im) >= 240 && r > 1.1 && r < 2.2) kind = 'shot';
      if (kind !== 'logo' && f.f !== 'icon.png' && blank(im)) continue;
      files.push({ f: f.f, url: f.url || '', im: im, e: e, r: r, kind: kind });
    }
    function byName(n) { return files.find(function (x) { return x.f.replace(/\..*/, '') === n; }); }
    var logo = over.logo === 'none' ? null : over.logo ? byName(over.logo) : null;
    if (!logo && over.logo !== 'none') {
      var cands = files.filter(function (x) { return x.kind === 'logo' && x.r > 1.6 && /^readme/.test(x.f) && W(x.im) >= 160 && (x.e.clear > 0.2 || /logo|banner|title|header/i.test(x.url.split('/').pop())); });
      logo = cands[0] || null;
      if (!logo && (a.p === 'wii' || a.p === 'sw' || a.p === 'wiiu')) logo = byName('icon') || null; // Homebrew Channel banners / store icon tiles are the apps' own logos
      if (!logo) logo = files.find(function (x) { return x.kind === 'logo' && x.r > 1.4 && W(x.im) >= 120; }) || null;
    }
    var art = over.art === 'none' ? null : over.art ? byName(over.art) : (files.find(function (x) { return x.kind === 'banner'; }) ||
      files.find(function (x) { return /^shot/.test(x.f); }) || files.find(function (x) { return x.kind === 'shot' && x !== logo; }) || null);
    var shots = over.shots ? over.shots.map(byName).filter(Boolean) : files.filter(function (x) { return (/^shot/.test(x.f) || x.kind === 'shot') && x !== art && x !== logo; });
    if (!shots.length && art && art.kind !== 'banner') shots = [art];
    var icon = byName('icon');
    if (!logo && art && art.kind === 'banner' && !over.art && a.p !== 'sw' && a.p !== 'wiiu') { // the store banner is the app's title art: use it as the title plate
      logo = art; logo.forcePlate = true;
      art = files.find(function (x) { return /^shot/.test(x.f); }) || null;
      shots = shots.filter(function (x) { return x !== art; });
      if (!shots.length && art) shots = [art];
    }
    var logoC = null;
    if (logo) {
      var cut = over.cut === false || logo.forcePlate ? null : cutout(logo.im, logo.e);
      logoC = cut ? trim(cut) : null;
      if (logoC && (W(logoC) < W(logo.im) * 0.3 || H(logoC) < H(logo.im) * 0.3)) logoC = null; // the cut ate the logo: use it as it is
      if (!logoC) { logoC = canvas(W(logo.im), H(logo.im)); logoC.getContext('2d').drawImage(logo.im, 0, 0); logoC.plate = true; }
    }
    return { logo: logoC, logoFile: logo && logo.f, art: art && art.im, artFile: art && art.f, artBanner: !!(art && art.kind === 'banner'), shots: shots.slice(0, 3).map(function (x) { return x.im; }), shotFiles: shots.slice(0, 3).map(function (x) { return x.f; }), icon: icon && icon.im };
  }

  function palette(pl, seed) {
    var src = pl.logo || pl.art || pl.icon, hsl = src ? L.toHsl(L.mainColour(src)) : [0, 0, 0];
    var h = hsl[1] < 0.2 ? (seed % 360) : hsl[0];
    return { h: h, vivid: L.hc(h, 0.8, 0.5), base: L.hc(h, 0.7, 0.36), light: L.hc(h, 1, 0.82), dark: L.hc(h, 0.55, 0.18), deep: L.hc(h, 0.55, 0.07) };
  }
  function drawLogo(x, c, box, P) {
    if (!c) return null;
    var s = Math.min(box.w / W(c), box.h / H(c)), w = W(c) * s, h = H(c) * s, X = box.x + (box.w - w) / 2, Y = box.y + (box.h - h) / 2;
    var big = upscale(c, w);
    x.save(); x.imageSmoothingQuality = 'high';
    if (c.plate) { // a logo with a busy background goes on a neat plate, like a title card
      var b = Math.max(2, h * 0.04), R = h * 0.12;
      x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = h * 0.18; x.shadowOffsetY = h * 0.05; x.fillStyle = '#fff'; L.hbRR(x, X - b, Y - b, w + b * 2, h + b * 2, R + b); x.fill();
      x.shadowColor = 'transparent'; L.hbRR(x, X, Y, w, h, R); x.clip(); x.drawImage(big, X, Y, w, h);
    } else {
      var dark = luma(c) < 90;
      if (dark) { // a dark logo sits on a light card so it can be read on a dark box
        var pd = Math.min(w, h) * 0.16;
        x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = h * 0.2; x.shadowOffsetY = h * 0.05;
        var lg = x.createLinearGradient(0, Y - pd, 0, Y + h + pd); lg.addColorStop(0, '#ffffff'); lg.addColorStop(1, '#e4e7ec'); x.fillStyle = lg;
        L.hbRR(x, X - pd, Y - pd, w + pd * 2, h + pd * 2, pd * 0.9); x.fill(); x.shadowColor = 'transparent';
      } else { x.shadowColor = 'rgba(0,0,0,.75)'; x.shadowBlur = h * 0.1; x.shadowOffsetY = h * 0.03; }
      x.drawImage(big, X, Y, w, h);
      x.shadowColor = 'transparent'; x.drawImage(big, X, Y, w, h);
    }
    x.restore();
    return { x: X, y: Y, w: w, h: h };
  }
  function nameLogo(x, t, box) { // only when an app has no logo anywhere: its name, plainly, like a publisher would
    var px = box.h * 0.42; x.save(); x.font = '900 ' + px + 'px ' + L.HB_HEAVY; var tw = x.measureText(t).width; if (tw > box.w) { px *= box.w / tw; x.font = '900 ' + px + 'px ' + L.HB_HEAVY; }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = px * 0.2; x.fillStyle = '#fff'; x.fillText(t, box.x + box.w / 2, box.y + box.h / 2); x.restore();
  }
  function reflect(x, c, r) { // a shiny floor reflection under the logo
    var t = canvas(r.w, r.h), tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high';
    tx.translate(0, r.h); tx.scale(1, -1); tx.drawImage(upscale(c, r.w), 0, 0, r.w, r.h);
    tx.setTransform(1, 0, 0, 1, 0, 0); tx.globalCompositeOperation = 'destination-in';
    var g = tx.createLinearGradient(0, 0, 0, r.h * 0.6); g.addColorStop(0, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); tx.fillStyle = g; tx.fillRect(0, 0, r.w, r.h);
    x.drawImage(t, r.x, r.y + r.h + r.h * 0.06);
  }
  function framed(x, im, X, Y, w, h, rot) {
    x.save(); x.translate(X + w / 2, Y + h / 2); x.rotate(rot || 0);
    var b = Math.max(2, Math.min(w, h) * 0.025);
    x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = h * 0.1; x.shadowOffsetY = h * 0.03; x.fillStyle = '#fff'; x.fillRect(-w / 2 - b, -h / 2 - b, w + b * 2, h + b * 2);
    x.shadowColor = 'transparent'; x.imageSmoothingQuality = 'high'; x.drawImage(im, -w / 2, -h / 2, w, h); x.restore();
  }
  function background(x, r, pl, P, R) {
    x.save(); x.beginPath(); x.rect(r.x, r.y, r.w, r.h); x.clip();
    var g = x.createLinearGradient(0, r.y, 0, r.y + r.h); g.addColorStop(0, P.base); g.addColorStop(0.55, P.dark); g.addColorStop(1, P.deep);
    x.fillStyle = g; x.fillRect(r.x, r.y, r.w, r.h);
    var pic = pl.art || pl.shots[0];
    if (pic) { x.globalAlpha = 0.35; x.imageSmoothingQuality = 'high'; x.drawImage(blurred(pic, r, 90), r.x, r.y, r.w, r.h); x.globalAlpha = 1; }
    // soft spotlight behind the logo and art
    var sg = x.createRadialGradient(r.x + r.w / 2, r.y + r.h * 0.35, 0, r.x + r.w / 2, r.y + r.h * 0.35, r.w * 0.8);
    sg.addColorStop(0, 'rgba(255,255,255,.22)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = sg; x.fillRect(r.x, r.y, r.w, r.h);
    var v = x.createLinearGradient(0, r.y + r.h * 0.75, 0, r.y + r.h); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); x.fillStyle = v; x.fillRect(r.x, r.y + r.h * 0.75, r.w, r.h * 0.25);
    x.restore();
  }

  function front(x, f, a, pl, P, R) {
    var ar = L.hbArtRect(a.p, f);
    background(x, ar, pl, P, R);
    var top = ar.y + ar.top + ar.h * 0.05, hero = pl.art;
    if (hero) {
      drawLogo(x, pl.logo, { x: ar.x + ar.w * 0.08, y: top, w: ar.w * 0.84, h: ar.h * 0.3 }, P) || nameLogo(x, a.t, { x: ar.x + ar.w * 0.06, y: top, w: ar.w * 0.88, h: ar.h * 0.3 });
      var mw = ar.w * 0.86, mh = ar.h * 0.36, s = Math.min(mw / W(hero), mh / H(hero)), w = W(hero) * s, h = H(hero) * s;
      framed(x, hero, ar.x + (ar.w - w) / 2, ar.y + ar.h * 0.62 - h / 2, w, h, 0);
    } else {
      var lr = drawLogo(x, pl.logo, { x: ar.x + ar.w * 0.08, y: ar.y + ar.h * 0.25, w: ar.w * 0.84, h: ar.h * 0.34 }, P);
      if (lr && !pl.logo.plate && luma(pl.logo) >= 90) reflect(x, pl.logo, lr);
      if (!lr && pl.icon) { // only a small icon: show it big, like a game's emblem, with the name under it
        var sz = ar.w * 0.4, ix = ar.x + (ar.w - sz) / 2, iy = ar.y + ar.h * 0.2;
        x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = sz * 0.12; x.shadowOffsetY = sz * 0.03; x.fillStyle = '#fff';
        L.hbRR(x, ix - sz * 0.05, iy - sz * 0.05, sz * 1.1, sz * 1.1, sz * 0.16); x.fill(); x.shadowColor = 'transparent';
        L.hbRR(x, ix, iy, sz, sz, sz * 0.12); x.clip(); x.imageSmoothingEnabled = W(pl.icon) >= 96;
        x.drawImage(pl.icon, ix, iy, sz, sz); x.restore();
        nameLogo(x, a.t, { x: ar.x + ar.w * 0.06, y: iy + sz * 1.15, w: ar.w * 0.88, h: ar.h * 0.2 });
        lr = true;
      }
      lr || nameLogo(x, a.t, { x: ar.x + ar.w * 0.06, y: ar.y + ar.h * 0.3, w: ar.w * 0.88, h: ar.h * 0.3 });
    }
    var bw = ar.w * 0.12, bh = bw * 1.22, by = ar.y + ar.h - bh - ar.w * 0.045;
    L.hbBadge(x, ar.x + ar.w * 0.045, by, bw);
    if (a.a) {
      x.save(); x.fillStyle = '#fff'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = ar.w * 0.012;
      x.font = '900 ' + (ar.w * 0.032) + 'px ' + L.HB_HEAVY; x.fillText(String(a.a).toUpperCase(), ar.x + ar.w * 0.955, by + bh * 0.62, ar.w * 0.6);
      x.font = '600 ' + (ar.w * 0.021) + 'px ' + L.HB_UI; x.globalAlpha = 0.85; x.fillText('PRESENTS', ar.x + ar.w * 0.955, by + bh * 0.62 - ar.w * 0.034);
      x.restore();
    }
    L.hbFrontStrip(x, a.p, f, ar);
  }
  function spine(x, s, a, pl, P) {
    var gr = x.createLinearGradient(s.x, 0, s.x + s.w, 0); gr.addColorStop(0, P.deep); gr.addColorStop(0.5, P.dark); gr.addColorStop(1, P.deep);
    x.fillStyle = gr; x.fillRect(s.x, s.y, s.w, s.h);
    var B = L.HB_BAND[a.p], lab = L.HB_SPINE[a.p], bh = s.w * (lab.length > 3 ? 3.4 : 2.4);
    x.fillStyle = B.bg; x.fillRect(s.x, s.y, s.w, bh);
    x.save(); x.fillStyle = B.fg; x.translate(s.x + s.w / 2, s.y + bh / 2); x.rotate(Math.PI / 2); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = (a.p === 'wii' || a.p === 'wiiu' ? '700 ' + (s.w * 0.62) + 'px ' + L.HB_ROUND : '900 ' + (s.w * 0.5) + 'px ' + L.HB_HEAVY); x.fillText(lab, 0, 0, bh * 0.86); x.restore();
    var t0 = s.y + bh + s.w * 0.6, t1 = s.y + s.h - s.w * 2.4, len = t1 - t0;
    x.save(); x.translate(s.x + s.w / 2, (t0 + t1) / 2); x.rotate(Math.PI / 2);
    var c = pl.logo;
    if (c && !c.plate && W(c) / H(c) > 2.2) { // the real logo along the spine
      var sc = Math.min(len * 0.9 / W(c), s.w * 0.72 / H(c)), w = W(c) * sc, h = H(c) * sc, big = upscale(c, w);
      x.shadowColor = luma(c) < 90 ? 'rgba(255,255,255,.8)' : 'rgba(0,0,0,.6)'; x.shadowBlur = h * 0.15; x.imageSmoothingQuality = 'high'; x.drawImage(big, -w / 2, -h / 2, w, h);
    } else {
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 ' + (s.w * 0.5) + 'px ' + L.HB_HEAVY; x.fillText(a.t, 0, 0, len * 0.96);
    }
    x.restore();
    L.hbBadge(x, s.x + s.w * 0.15, s.y + s.h - s.w * 1.9, s.w * 0.7 / 1.22 * 1.0);
  }
  function back(x, b, a, pl, P) {
    x.save(); x.beginPath(); x.rect(b.x, b.y, b.w, b.h); x.clip();
    var g0 = x.createLinearGradient(0, b.y, 0, b.y + b.h); g0.addColorStop(0, P.dark); g0.addColorStop(1, P.deep); x.fillStyle = g0; x.fillRect(b.x, b.y, b.w, b.h);
    var pic = pl.shots[0] || pl.art; if (pic) { x.globalAlpha = 0.3; x.drawImage(blurred(pic, b, 50), b.x, b.y, b.w, b.h); x.globalAlpha = 1; }
    x.restore();
    var y = L.hbBackBand(x, a.p, b) + b.h * 0.03, pad = b.w * 0.075, X = b.x + pad, Wd = b.w - pad * 2, cx = b.x + b.w / 2;
    var lb = drawLogo(x, pl.logo, { x: b.x + b.w * 0.2, y: y, w: b.w * 0.6, h: b.h * 0.09 }, P);
    y += lb ? b.h * 0.105 : 0;
    var tag = L.hbClean(a.d) || a.t, tpx = b.w * 0.045;
    x.save(); x.fillStyle = '#ffd23f'; x.textAlign = 'center'; x.textBaseline = 'top'; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = tpx * 0.3; x.font = '900 ' + tpx + 'px ' + L.HB_HEAVY;
    L.hbLines(x, tag.toUpperCase(), Wd, 2).forEach(function (l) { x.fillText(l, cx, y); y += tpx * 1.18; }); x.restore();
    y += b.h * 0.018;
    // real screenshots, framed
    var list = pl.shots.length ? pl.shots : (pl.art ? [pl.art] : []), sh = b.h * 0.22;
    if (list.length) {
      var gap = Wd * 0.045, rs = list.map(function (im) { return W(im) / H(im); }), sum = rs.reduce(function (s, v) { return s + v; }, 0);
      var h2 = Math.min(sh, (Wd - gap * (list.length - 1)) / sum), sx = X + (Wd - (sum * h2 + gap * (list.length - 1))) / 2;
      list.forEach(function (im, i) { var w = rs[i] * h2; framed(x, im, sx, y + (sh - h2) / 2, w, h2, (i - (list.length - 1) / 2) * 0.035); sx += w + gap; });
      y += sh + b.h * 0.035;
    }
    var panH = b.h * 0.15, panY = b.y + b.h - panH - b.w * 0.045;
    var seen = {}, ctl = (a.ctl || []).filter(function (n) { if (!n || /sd/i.test(n) || seen[n]) return false; seen[n] = 1; return true; });
    var feats = L.hbFeatures(Object.assign({}, a, { ctl: ctl })), fpx = b.w * 0.03, featH = feats.length * fpx * 1.5 + fpx * 1.3, featY = panY - featH - b.h * 0.025;
    var body = L.hbClean(a.ld || a.d), bpx = b.w * 0.03;
    if (body.toLowerCase().indexOf(tag.toLowerCase()) === 0 && body.length > tag.length + 20) body = body.slice(tag.length).replace(/^[\s.,;:!-]+/, '');
    var max = Math.floor((featY - y - b.h * 0.01) / (bpx * 1.35));
    if (body && max > 0) { x.fillStyle = 'rgba(255,255,255,.92)'; x.textAlign = 'left'; x.textBaseline = 'top'; x.font = '400 ' + bpx + 'px ' + L.HB_UI; L.hbLines(x, body, Wd, max).forEach(function (l) { x.fillText(l, X, y); y += bpx * 1.35; }); }
    x.save(); x.fillStyle = 'rgba(255,255,255,.09)'; x.strokeStyle = P.vivid; x.lineWidth = Math.max(1, b.w * 0.004); L.hbRR(x, X - pad * 0.3, featY, Wd + pad * 0.6, featH, fpx * 0.6); x.fill(); x.stroke();
    var fy = featY + fpx * 0.65; x.textAlign = 'left'; x.textBaseline = 'top';
    feats.forEach(function (t) { x.fillStyle = '#ffd23f'; x.font = '900 ' + fpx + 'px ' + L.HB_HEAVY; x.fillText('★', X, fy); x.fillStyle = '#fff'; x.font = '600 ' + fpx + 'px ' + L.HB_UI; x.fillText(t, X + fpx * 1.5, fy, Wd - fpx * 1.6); fy += fpx * 1.5; });
    x.restore();
    L.hbPanel(x, b.x + b.w * 0.045, panY, b.w * 0.91, panH, a);
  }

  async function makeBox(a, over) {
    var pl = await plan(a, over), cs = CASES[a.p], Wt = Math.round(cs[0] * PPM), Ht = Math.round(cs[1] * PPM), sp = Math.round(cs[2] * PPM), pw = Math.round((Wt - sp) / 2);
    var c = canvas(pw * 2 + sp, Ht), x = c.getContext('2d'), seed = L.hbHash(a.p + ':' + a.id), P = palette(pl, seed), R = L.hbRand(seed);
    back(x, { x: 0, y: 0, w: pw, h: Ht }, a, pl, P);
    spine(x, { x: pw, y: 0, w: sp, h: Ht }, a, pl, P);
    front(x, { x: pw + sp, y: 0, w: pw, h: Ht }, a, pl, P, R);
    return { canvas: c, plan: { logo: pl.logoFile, plate: !!(pl.logo && pl.logo.plate), art: pl.artFile, shots: pl.shotFiles } };
  }
  window.HBBOX = { makeBox: makeBox, setDpi: function (d) { DPI = d; PPM = d / 25.4; } };
})();
