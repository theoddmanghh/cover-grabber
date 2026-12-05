/* Cover Grabber for Android: gives app.js / designer.js the native helpers via the CGNative bridge. */
(function () {
  if (window.__cgBridge || typeof CGNative === 'undefined') return;
  window.__cgBridge = true;
  window.__CG_LOCAL = 'https://appassets.androidplatform.net/offline.html';
  window.__CG_DIRECT_HOSTS = ['digitaloceanspaces.com'];
  var seq = 1, waiting = {};
  window.__cgDone = function (id, ok, json) {
    var w = waiting[id]; if (!w) return; delete waiting[id];
    var v; try { v = JSON.parse(json); } catch (e) { v = json; }
    if (ok) w[0](v); else w[1](v);
  };
  ['cgSave', 'cgSaveText', 'cgOpenFolder', 'cgOpenURL', 'cgCachePut', 'cgCacheGet', 'cgHttpGet', 'cgGo',
   'cgOfflineStore', 'cgOfflineIndex', 'cgOfflineRead', 'cgOfflineExport',
   'cgLogoSave', 'cgLogoList', 'cgLogoRead', 'cgLogoDelete', 'cgPrint', 'cgPrintPdf'].forEach(function (name) {
    window[name] = function () {
      var args = Array.prototype.slice.call(arguments), id = seq++;
      return new Promise(function (res, rej) { waiting[id] = [res, rej]; CGNative.call(id, name, JSON.stringify(args)); });
    };
  });
})();
