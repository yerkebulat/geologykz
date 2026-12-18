// Offline area caching for field use. Save the app shell plus every map tile
// and layer the current view has loaded, into Cache Storage, so the map still
// works without a connection. No cookies are used or written.
(function () {
  'use strict';

  var CACHE = 'kzg-offline-v1';
  var PAGE_KEY = 'kzg-offline-page';
  var MAX_TOTAL = 600 * 1024 * 1024;
  var MAX_FILE = 40 * 1024 * 1024;
  var CONCURRENCY = 4;
  var STYLE_URL = '/basemap/styles/positron?v=2';
  var OFM_HOST = 'https://tiles.openfreemap.org';

  function $(id) { return document.getElementById(id); }
  function t(key) { return (window.atlasI18n && window.atlasI18n.t) ? window.atlasI18n.t(key) : key; }

  var modal = null;
  var saving = false;
  var clearing = false;

  // ---- registration ------------------------------------------------------

  function register() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', function () {
      try { navigator.serviceWorker.register('/sw.js').catch(function () {}); } catch (e) {}
    });
  }

  function maybeUpdate() {
    try {
      if (navigator.serviceWorker && !navigator.serviceWorker.controller) {
        navigator.serviceWorker.ready.then(function (reg) { if (reg && reg.update) reg.update(); }).catch(function () {});
      }
    } catch (e) {}
  }

  // ---- URL collection ----------------------------------------------------

  function rewriteHost(u) {
    if (u && u.indexOf(OFM_HOST) === 0) return '/basemap' + u.slice(OFM_HOST.length);
    return u;
  }

  function collectUrls() {
    var urls = {};
    function add(u) {
      try {
        var x = new URL(u, location.origin);
        if (x.origin !== location.origin) return;
        urls[x.href] = 1;
      } catch (e) {}
    }

    add('/');
    add(location.pathname + location.search);
    add('/config.js');
    add('/manifest.json');

    var extRe = /\.(js|css|woff2|png|ico|json|webmanifest)(\?|$)/i;
    var initOk = { script: 1, link: 1, css: 1, font: 1, other: 1 };
    var entries = (typeof performance !== 'undefined' && performance.getEntriesByType) ? performance.getEntriesByType('resource') : [];
    for (var i = 0; i < entries.length; i++) {
      var name = entries[i].name;
      if (!name) continue;
      var u;
      try { u = new URL(name); } catch (err) { continue; }
      if (u.origin !== location.origin) continue;
      var path = u.pathname;
      if (initOk[entries[i].initiatorType] && extRe.test(path)) add(name);
      if (path.indexOf('/basemap/') === 0 || path.indexOf('/data/') === 0 || path.indexOf('/tiles/') === 0 || path === '/maps.json') add(name);
    }
    return urls;
  }

  // Sheet scans are fetched from inside MapLibre's worker or as range requests, so the
  // resource timing list can miss them. Add every scan of a sheet layer that is on and
  // intersects the current view (padded the same way geo200-pilot.js pads it).
  function layerOn(id) {
    var b = $(id + '-toggle');
    return !!(b && b.getAttribute('aria-pressed') === 'true');
  }

  function addSheetScans(urls) {
    var map = window.atlasMap;
    if (!map || !map.getBounds) return Promise.resolve();
    var jobs = [];
    [['geo200', '/data/geo200-pilot/sheets.json?v=gk10'], ['geo500', '/data/geo500/sheets.json?v=1']].forEach(function (pair) {
      if (!layerOn(pair[0])) return;
      jobs.push(fetch(pair[1], { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (!d || !Array.isArray(d.sheets)) return;
        var bnd = map.getBounds();
        var w = bnd.getWest() - 0.6, s = bnd.getSouth() - 0.6, e = bnd.getEast() + 0.6, n = bnd.getNorth() + 0.6;
        d.sheets.forEach(function (sh) {
          var b = sh && sh.bounds;
          if (!Array.isArray(b) || b.length < 4 || !sh.url) return;
          if (b[2] < w || b[0] > e || b[3] < s || b[1] > n) return;
          try { urls[new URL(sh.url, location.origin).href] = 1; } catch (err) {}
        });
        try { urls[new URL(pair[1], location.origin).href] = 1; } catch (err) {}
      }).catch(function () {}));
    });
    return Promise.all(jobs);
  }

  function lngToX(lng, z) { return Math.floor((lng + 180) / 360 * Math.pow(2, z)); }
  function latToY(lat, z) {
    var r = Math.max(-85.05, Math.min(85.05, lat)) * Math.PI / 180;
    return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * Math.pow(2, z));
  }

  // Basemap vector tiles are loaded by MapLibre's worker and do not show up in resource
  // timing. Compute the tiles covering the view from zoom 0 up to the current zoom + 1.
  function addBasemapTiles(urls) {
    var map = window.atlasMap;
    if (!map || !map.getBounds) return Promise.resolve();
    return fetch('/basemap/planet', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (tj) {
      if (!tj || !Array.isArray(tj.tiles) || !tj.tiles.length) return;
      try { urls[new URL('/basemap/planet', location.origin).href] = 1; } catch (e) {}
      var tpl = rewriteHost(tj.tiles[0]);
      var bnd = map.getBounds();
      var maxZ = Math.min(14, Math.ceil(map.getZoom()) + 1, typeof tj.maxzoom === 'number' ? tj.maxzoom : 14);
      var count = 0;
      for (var z = 0; z <= maxZ; z++) {
        var x0 = lngToX(bnd.getWest(), z), x1 = lngToX(bnd.getEast(), z);
        var y0 = latToY(bnd.getNorth(), z), y1 = latToY(bnd.getSouth(), z);
        var lim = Math.pow(2, z) - 1;
        for (var x = Math.max(0, x0 - 1); x <= Math.min(lim, x1 + 1); x++) {
          for (var y = Math.max(0, y0 - 1); y <= Math.min(lim, y1 + 1); y++) {
            if (count++ > 1500) return;
            var u = tpl.replace('{z}', z).replace('{x}', x).replace('{y}', y);
            try { urls[new URL(u, location.origin).href] = 1; } catch (e) {}
          }
        }
      }
    }).catch(function () {});
  }

  function expandStyle(urls) {
    return fetch(STYLE_URL).then(function (res) {
      if (!res.ok) return;
      return res.json().then(function (json) {
        var sources = (json && json.sources) || {};
        Object.keys(sources).forEach(function (id) {
          var s = sources[id];
          if (s && s.url) {
            var u = rewriteHost(s.url);
            try { urls[new URL(u, location.origin).href] = 1; } catch (e) {}
          }
        });
      });
    }).catch(function () {});
  }

  // ---- save --------------------------------------------------------------

  function fmtMb(bytes) {
    return (bytes / 1048576).toFixed(1) + ' MB';
  }

  function cacheSize() {
    return caches.open(CACHE).then(function (cache) {
      return cache.keys().then(function (keys) {
        var chain = Promise.resolve(0);
        keys.forEach(function (k) {
          chain = chain.then(function (total) {
            return cache.match(k, { ignoreVary: true }).then(function (resp) {
              if (!resp) return total;
              var len = Number(resp.headers.get('content-length'));
              if (len > 0) return total + len;
              return resp.blob().then(function (b) { return total + b.size; }, function () { return total; });
            }, function () { return total; });
          });
        });
        return chain;
      });
    }).catch(function () { return 0; });
  }

  function updateStatus() {
    var el = $('offline-status');
    if (!el) return;
    cacheSize().then(function (size) {
      if (!el) return;
      el.textContent = size > 0 ? fmtMb(size) : '';
    });
  }

  function saveArea() {
    if (saving || clearing) return;
    saving = true;
    maybeUpdate();
    var saveBtn = $('offline-save');
    var clearBtn = $('offline-clear');
    var progressEl = $('offline-progress');
    if (saveBtn) saveBtn.disabled = true;
    if (clearBtn) clearBtn.disabled = true;

    var urls = collectUrls();
    try { urls[new URL(STYLE_URL, location.origin).href] = 1; } catch (e) {}
    try { urls[new URL('/kz-border.geojson', location.origin).href] = 1; } catch (e) {}
    expandStyle(urls).then(function () {
      return addSheetScans(urls);
    }).then(function () {
      return addBasemapTiles(urls);
    }).then(function () {
      return caches.open(CACHE);
    }).then(function (cache) {
      // Small files first (shell, basemap, layers), full sheet scans last, so the size
      // cap never drops the basemap or scripts in favour of scans.
      var list = Object.keys(urls).sort(function (a, b) {
        var pa = /\.pmtiles(\?|$)/i.test(a) ? 1 : 0;
        var pb = /\.pmtiles(\?|$)/i.test(b) ? 1 : 0;
        return pa - pb;
      });
      var total = list.length;
      var done = 0;
      var bytes = 0;
      var limitHit = false;
      var idx = 0;
      if (progressEl) { progressEl.hidden = false; progressEl.textContent = done + ' / ' + total; }

      function tick() {
        if (progressEl) progressEl.textContent = done + ' / ' + total;
      }

      function store(url, resp, size) {
        if (!(size > 0)) return;
        if (size > MAX_FILE) return;
        if (bytes + size > MAX_TOTAL) { limitHit = true; return; }
        bytes += size;
        return cache.put(url, resp).catch(function () { bytes -= size; });
      }

      function process(url) {
        if (limitHit) return Promise.resolve();
        return fetch(url).then(function (resp) {
          if (!resp.ok) return;
          var size = Number(resp.headers.get('content-length'));
          if (size > 0) return store(url, resp, size);
          return resp.clone().arrayBuffer().then(function (buf) {
            return store(url, resp, buf.byteLength);
          }).catch(function () {});
        }).catch(function () {});
      }

      function worker() {
        function next() {
          if (limitHit) return Promise.resolve();
          var i = idx++;
          if (i >= list.length) return Promise.resolve();
          return process(list[i]).then(function () {
            done++;
            tick();
            return next();
          });
        }
        return next();
      }

      var pool = [];
      for (var w = 0; w < CONCURRENCY; w++) pool.push(worker());
      return Promise.all(pool);
    }).catch(function () {}).then(function () {
      try { localStorage.setItem(PAGE_KEY, location.pathname + location.search); } catch (e) {}
      if (progressEl) progressEl.hidden = true;
      saving = false;
      if (saveBtn) saveBtn.disabled = false;
      if (clearBtn) clearBtn.disabled = false;
      updateStatus();
    });
  }

  function clearOffline() {
    if (saving || clearing) return;
    clearing = true;
    var saveBtn = $('offline-save');
    var clearBtn = $('offline-clear');
    if (saveBtn) saveBtn.disabled = true;
    if (clearBtn) clearBtn.disabled = true;
    caches.delete(CACHE).catch(function () {}).then(function () {
      try { localStorage.removeItem(PAGE_KEY); } catch (e) {}
      clearing = false;
      if (saveBtn) saveBtn.disabled = false;
      if (clearBtn) clearBtn.disabled = false;
      updateStatus();
    });
  }

  // ---- dialog ------------------------------------------------------------

  function build() {
    if ($('offline-modal')) return;
    var wrap = document.createElement('div');
    wrap.id = 'offline-modal';
    wrap.className = 'print-modal';
    wrap.hidden = true;
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'offline-title');
    wrap.innerHTML =
      '<div class="print-card offline-card">' +
        '<h2 id="offline-title" data-i18n="offline.title">Offline</h2>' +
        '<div class="offline-body">' +
          '<button type="button" class="donate-send offline-wide" id="offline-save" data-i18n="offline.save">Save this area</button>' +
          '<div class="offline-progress" id="offline-progress" hidden></div>' +
          '<button type="button" class="donate-cancel offline-wide" id="offline-clear" data-i18n="offline.clear">Clear offline data</button>' +
          '<div class="offline-status" id="offline-status"></div>' +
        '</div>' +
        '<div class="donate-actions print-actions">' +
          '<button type="button" class="donate-cancel" id="offline-close" data-i18n="obs.close">Close</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(wrap);
    if (window.atlasI18n && window.atlasI18n.apply) window.atlasI18n.apply(wrap);
    modal = wrap;

    wrap.addEventListener('click', function (e) { if (e.target === wrap) closeModal(); });
    $('offline-close').addEventListener('click', closeModal);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !modal || modal.hidden) return;
      closeModal();
    });
    $('offline-save').addEventListener('click', saveArea);
    $('offline-clear').addEventListener('click', clearOffline);
  }

  function openModal() {
    build();
    modal.hidden = false;
    updateStatus();
  }

  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
  }

  // ---- button ------------------------------------------------------------

  var tries = 0;
  function mountButton() {
    var printBtn = $('print-btn');
    if (!printBtn) {
      if (tries++ < 100) setTimeout(mountButton, 150);
      return;
    }
    if ($('offline-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'offline-btn';
    btn.className = 'measure-btn';
    btn.title = t('tool.offline');
    btn.setAttribute('aria-label', t('tool.offline'));
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.style.order = '8';
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 17v2.2A1.8 1.8 0 0 0 5.8 21h12.4a1.8 1.8 0 0 0 1.8-1.8V17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
    btn.addEventListener('click', openModal);
    if (window.atlasI18n && window.atlasI18n.onChange) window.atlasI18n.onChange(function () {
      var b = $('offline-btn');
      if (b) { b.title = t('tool.offline'); b.setAttribute('aria-label', t('tool.offline')); }
      if (modal && !modal.hidden && window.atlasI18n.apply) window.atlasI18n.apply(modal);
    });
    if (window.atlasPlaceTool) window.atlasPlaceTool(btn);
    else {
      var grid = $('tools-grid');
      (grid || printBtn.parentNode).appendChild(btn);
    }
  }

  try { if (performance.setResourceTimingBufferSize) performance.setResourceTimingBufferSize(2000); } catch (e) {}
  register();
  mountButton();
})();
