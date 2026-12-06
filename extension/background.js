// Cover Grabber extension: things content scripts can't do themselves.
chrome.action.onClicked.addListener(function () { chrome.tabs.create({ url: 'https://www.thecoverproject.net/' }); });

chrome.runtime.onMessage.addListener(function (msg, sender, reply) {
  (async function () {
    try {
      if (msg.t === 'download') {
        var id = await chrome.downloads.download({ url: msg.url, filename: msg.filename, conflictAction: 'uniquify', saveAs: false });
        return reply({ result: 'Downloads/' + msg.filename, id: id });
      }
      if (msg.t === 'showFolder') { chrome.downloads.showDefaultFolder(); return reply({ result: true }); }
      if (msg.t === 'http') {
        var page = /#cgpage$/.test(msg.url), u = msg.url.replace(/#cgpage$/, '');
        var r = await fetch(u, { referrer: 'https://www.thecoverproject.net/' });
        if (!r.ok) return reply({ error: 'HTTP ' + r.status });
        var type = r.headers.get('content-type') || '';
        if (type.indexOf('text/html') >= 0 && !page) return reply({ error: 'not a file' });
        var buf = new Uint8Array(await r.arrayBuffer()), bin = '', CH = 0x8000;
        for (var i = 0; i < buf.length; i += CH) bin += String.fromCharCode.apply(null, buf.subarray(i, i + CH));
        return reply({ result: { b64: btoa(bin), type: type, final: r.url } });
      }
      reply({ error: 'unknown request' });
    } catch (e) { reply({ error: String(e && e.message || e) }); }
  })();
  return true;
});
