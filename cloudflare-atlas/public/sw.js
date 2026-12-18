// Service worker for offline area caching.
// It never caches on its own: it only serves URLs the user saved into the
// kzg-offline-v1 cache through the Save this area action. Everything else is
// passed through to the network untouched.
'use strict';

var CACHE = 'kzg-offline-v1';
var EXCLUDE = /^\/__|^\/(account|login|inbox)(\/|$)|^\/(sitemap\.xml|robots\.txt|sw\.js)$/;

self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});

function parseRange(header, size) {
  var m = /^bytes=(\d*)-(\d*)$/.exec(String(header || '').trim());
  if (!m || size < 0) return null;
  var a = m[1], b = m[2];
  var start, end;
  if (a === '' && b === '') return null;
  if (a === '') {
    var suffix = parseInt(b, 10);
    if (!isFinite(suffix) || suffix <= 0) return null;
    if (suffix >= size) return [0, size - 1];
    return [size - suffix, size - 1];
  }
  start = parseInt(a, 10);
  if (!isFinite(start)) return null;
  if (b === '') {
    if (start >= size) return null;
    return [start, size - 1];
  }
  end = parseInt(b, 10);
  if (!isFinite(end) || start > end || start >= size) return null;
  return [start, Math.min(end, size - 1)];
}

function rangeResponse(buf, cached, range) {
  var slice = buf.slice(range[0], range[1] + 1);
  var headers = new Headers();
  headers.set('Content-Range', 'bytes ' + range[0] + '-' + range[1] + '/' + buf.byteLength);
  headers.set('Content-Length', String(slice.byteLength));
  headers.set('Accept-Ranges', 'bytes');
  var type = cached.headers.get('Content-Type');
  if (type) headers.set('Content-Type', type);
  return new Response(slice, { status: 206, statusText: 'Partial Content', headers: headers });
}

function rangeError(size) {
  var headers = new Headers();
  headers.set('Content-Range', 'bytes */' + size);
  return new Response(null, { status: 416, statusText: 'Range Not Satisfiable', headers: headers });
}

function offlinePage(cache) {
  var candidates = ['/', '/index.html', '/ru/', '/ru/index.html', '/kk/', '/kk/index.html'];
  return candidates.reduce(function (prev, url) {
    return prev.then(function (r) {
      if (r) return r;
      return cache.match(url, { ignoreVary: true }).catch(function () { return null; });
    });
  }, Promise.resolve(null));
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (EXCLUDE.test(url.pathname)) return;

  event.respondWith((async function () {
    var cache = await caches.open(CACHE);

    if (req.headers.has('range')) {
      var full = null;
      try { full = await cache.match(url.href, { ignoreVary: true }); } catch (e) {}
      if (!full) return fetch(req);
      var buf = await full.arrayBuffer();
      var range = parseRange(req.headers.get('range'), buf.byteLength);
      if (!range) return rangeError(buf.byteLength);
      return rangeResponse(buf, full, range);
    }

    var cached = null;
    try { cached = await cache.match(req, { ignoreSearch: false, ignoreVary: true }); } catch (e) {}

    // Pages go network first, so an online visitor always gets the current deploy.
    if (cached && req.mode === 'navigate') {
      try {
        var fresh = await fetch(req);
        if (fresh && (fresh.ok || fresh.status === 404)) return fresh;
      } catch (e) {}
      return cached;
    }
    if (cached) return cached;

    try {
      return await fetch(req);
    } catch (e) {
      if (req.mode === 'navigate') {
        var page = await offlinePage(cache);
        if (page) return page;
      }
      throw e;
    }
  })());
});
