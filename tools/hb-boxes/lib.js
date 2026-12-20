// Helpers shared with the homebrew box maker (copied from designer.js 1.8.9).
(function () {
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

  window.HBL = { HB_SYS: HB_SYS, HB_BAND: HB_BAND, HB_SPINE: HB_SPINE, HB_HEAVY: HB_HEAVY, HB_UI: HB_UI, HB_ROUND: HB_ROUND, barcode: barcode, mainColour: mainColour,
    toHsl: toHsl, hc: hc, hbRR: hbRR, hbClean: hbClean, hbLines: hbLines, hbFeatures: hbFeatures, hbBadge: hbBadge, hbArtRect: hbArtRect, hbFrontStrip: hbFrontStrip,
    hbBackBand: hbBackBand, hbPanel: hbPanel, hbShots: hbShots, hbHash: hbHash, hbRand: hbRand, hbCoverImg: hbCoverImg, hbSpacing: hbSpacing };
})();
