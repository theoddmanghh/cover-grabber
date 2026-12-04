/* Cover Grabber browser extension: gives app.js / designer.js the same helpers the
   Windows app provides (saving, storage, offline library, logos), using extension APIs. */
(function () {
  var isPage = location.protocol === 'chrome-extension:' || location.protocol === 'moz-extension:';
  if (isPage) window.__CG_LOCAL = location.origin + '/offline.html';
  else window.__CG_LOCAL = chrome.runtime.getURL('offline.html');
  var S = chrome.storage.local;
  function get(k) { return new Promise(function (res) { S.get(k, function (o) { res(o[k]); }); }); }
  function set(k, v) { return new Promise(function (res) { var o = {}; o[k] = v; S.set(o, res); }); }
  function del(k) { return new Promise(function (res) { S.remove(k, res); }); }
  function bg(msg) {
    return new Promise(function (res, rej) {
      chrome.runtime.sendMessage(msg, function (r) {
        if (chrome.runtime.lastError) return rej(chrome.runtime.lastError.message);
        if (!r || r.error) return rej(r ? r.error : 'no answer');
        res(r.result);
      });
    });
  }
  var mimes = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', pdf: 'application/pdf', txt: 'text/plain' };
  function clean(s) { return String(s || '').replace(/[<>:"\/\\|?*\u0000-\u001f]/g, '').trim().replace(/[. ]+$/, '') || 'cover'; }

  window.cgSave = function (folder, name, b64) {
    var ext = (name.split('.').pop() || 'jpg').toLowerCase();
    return bg({ t: 'download', filename: 'Game Covers/' + clean(folder) + '/' + clean(name), url: 'data:' + (mimes[ext] || 'application/octet-stream') + ';base64,' + b64 });
  };
  window.cgSaveText = function (name, text) { return window.cgSave('', name, btoa(unescape(encodeURIComponent(text)))); };
  window.cgOpenFolder = function () { return bg({ t: 'showFolder' }); };
  window.cgOpenURL = function (u) { window.open(u, '_blank', 'noopener'); return Promise.resolve(); };
  window.cgCachePut = function (k, v) { return set('cache_' + k, v); };
  window.cgCacheGet = function (k) { return get('cache_' + k).then(function (v) { return v || ''; }); };
  window.cgHttpGet = function (u) { return bg({ t: 'http', url: u }); };
  window.cgGo = function (where) {
    if (where === 'offline') location.href = window.__CG_LOCAL; else location.href = 'https://www.thecoverproject.net/';
    return Promise.resolve();
  };
  // offline library
  window.cgOfflineIndex = function () { return get('offline_index').then(function (v) { return v || '{}'; }); };
  window.cgOfflineStore = function (platform, gameId, title, label, idx, ext, b64) {
    var file = clean(platform) + '/' + clean(gameId) + '_' + clean(idx) + '.' + ext;
    return set('offline_file_' + file, b64).then(function () { return get('offline_index'); }).then(function (raw) {
      var ix = raw ? JSON.parse(raw) : {}, key = clean(platform) + ':' + gameId;
      var g = ix[key] || (ix[key] = { t: title, p: platform, covers: [] });
      if (!g.covers.some(function (c) { return c.file === file; })) g.covers.push({ file: file, label: label });
      return set('offline_index', JSON.stringify(ix));
    }).then(function () { return file; });
  };
  window.cgOfflineRead = function (file) { return get('offline_file_' + file).then(function (v) { if (!v) throw new Error('not saved'); return v; }); };
  window.cgOfflineExport = function (file, folder, name) {
    return window.cgOfflineRead(file).then(function (b64) { return window.cgSave(folder, clean(name) + '.' + file.split('.').pop(), b64); });
  };
  // "My logos"
  window.cgLogoList = function () { return get('logo_list').then(function (v) { return v ? JSON.parse(v) : []; }); };
  window.cgLogoSave = function (label, b64) {
    var name = Date.now() + '_' + clean(label) + '.png';
    return set('logo_' + name, b64).then(window.cgLogoList).then(function (l) { l.unshift(name); return set('logo_list', JSON.stringify(l)); }).then(function () { return name; });
  };
  window.cgLogoRead = function (name) { return get('logo_' + name); };
  window.cgLogoDelete = function (name) {
    return del('logo_' + name).then(window.cgLogoList).then(function (l) { return set('logo_list', JSON.stringify(l.filter(function (n) { return n !== name; }))); });
  };
})();
