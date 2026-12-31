/* Digitized geology 1:200k (beta): view-only vector layer, atlas only.
   Reads /tiles/digitized/manifest.json (signed-in atlas) and loads the versioned
   PMTiles it points at, so refreshed data shows up without a code deploy. */
(function () {
  'use strict';
  var SITE = window.ATLAS_SITE || { mode: 'atlas' };
  if (SITE.mode === 'public') return;

  var SRC = 'digitized200k';
  var FILL = 'atlas-ov-digitized200k';
  var CONTACT = 'atlas-ov-digitized200k-contact';
  var FAULT = 'atlas-ov-digitized200k-fault';
  var MANIFEST = '/tiles/digitized/manifest.json';
  var REFRESH_MS = 5 * 60 * 1000;

  var on = false;
  var manifest = null;
  var loadedUrl = null;
  var popup = null;
  var lastCheck = 0;
  var btn = null;

  function lang() { return (window.atlasI18n && window.atlasI18n.lang) ? window.atlasI18n.lang() : 'en'; }
  function t(k) { return (window.atlasI18n && window.atlasI18n.t) ? window.atlasI18n.t(k) : k; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var PERIODS = [
    ['PG', { en: 'Paleogene', ru: 'Палеоген', kk: 'Палеоген' }],
    ['CM', { en: 'Cambrian', ru: 'Кембрий', kk: 'Кембрий' }],
    ['CR', { en: 'Cretaceous', ru: 'Мел', kk: 'Бор' }],
    ['PT', { en: 'Proterozoic', ru: 'Протерозой', kk: 'Протерозой' }],
    ['PR', { en: 'Proterozoic', ru: 'Протерозой', kk: 'Протерозой' }],
    ['AR', { en: 'Archean', ru: 'Архей', kk: 'Архей' }],
    ['Q', { en: 'Quaternary', ru: 'Четвертичный', kk: 'Төрттік' }],
    ['N', { en: 'Neogene', ru: 'Неоген', kk: 'Неоген' }],
    ['K', { en: 'Cretaceous', ru: 'Мел', kk: 'Бор' }],
    ['J', { en: 'Jurassic', ru: 'Юра', kk: 'Юра' }],
    ['T', { en: 'Triassic', ru: 'Триас', kk: 'Триас' }],
    ['P', { en: 'Permian', ru: 'Пермь', kk: 'Пермь' }],
    ['C', { en: 'Carboniferous', ru: 'Карбон', kk: 'Тас көмір' }],
    ['D', { en: 'Devonian', ru: 'Девон', kk: 'Девон' }],
    ['S', { en: 'Silurian', ru: 'Силур', kk: 'Силур' }],
    ['O', { en: 'Ordovician', ru: 'Ордовик', kk: 'Ордовик' }]
  ];
  var INTRUSIVE = {
    gamma: { en: 'granite', ru: 'граниты', kk: 'граниттер' },
    delta: { en: 'diorite', ru: 'диориты', kk: 'диориттер' },
    gabbro: { en: 'gabbro', ru: 'габбро', kk: 'габбро' }
  };
  var UNKNOWN = { en: 'Not determined', ru: 'Не определён', kk: 'Анықталмаған' };

  function ageName(age) {
    var a = String(age || '').trim();
    var L = lang();
    if (!a || /^unknown$/i.test(a)) return UNKNOWN[L] || UNKNOWN.en;
    var parts = a.split('_');
    var rock = '';
    var code = parts[parts.length - 1];
    if (parts.length > 1 && INTRUSIVE[parts[0]]) rock = INTRUSIVE[parts[0]][L] || INTRUSIVE[parts[0]].en;
    var up = code.toUpperCase();
    for (var i = 0; i < PERIODS.length; i++) {
      if (up.indexOf(PERIODS[i][0]) === 0) {
        var nm = PERIODS[i][1][L] || PERIODS[i][1].en;
        return (rock ? rock + ', ' : '') + nm + ' (' + a + ')';
      }
    }
    return a;
  }

  function map() { return window.atlasMap; }

  var opts = null;
  var bounds = null;
  var pending = null;
  var legendRows = [];
  var legendSig = '';
  var boundsUrl = null;

  var TEXT = {
    intrusive: { en: 'Intrusive rocks', ru: 'Интрузивные породы', kk: 'Интрузивті жыныстар' },
    contacts: { en: 'Geological contacts', ru: 'Геологические контакты', kk: 'Геологиялық шекаралар' },
    faults: { en: 'Faults', ru: 'Разломы', kk: 'Жарылымдар' }
  };
  function entry(c, names, g) { return { t: 0, c: c, l: names.en, l_ru: names.ru, l_kk: names.kk, g: g }; }

  function periodOf(age) {
    var a = String(age || '').trim();
    if (!a || /^unknown$/i.test(a)) return null;
    var parts = a.split('_');
    if (parts.length > 1 && (INTRUSIVE[parts[0]] || parts[0] === 'nu' || parts[0] === 'sigma')) return 'intrusive';
    if (INTRUSIVE[a]) return 'intrusive';
    var up = parts[parts.length - 1].toUpperCase();
    for (var i = 0; i < PERIODS.length; i++) {
      if (up.indexOf(PERIODS[i][0]) === 0) return PERIODS[i][1].en === 'Proterozoic' ? 'PR' : PERIODS[i][0];
    }
    return null;
  }

  function namesOf(key) {
    if (key === 'intrusive') return TEXT.intrusive;
    if (!key) return UNKNOWN;
    if (key === 'CR') key = 'K';
    for (var i = 0; i < PERIODS.length; i++) if (PERIODS[i][0] === key) return PERIODS[i][1];
    return UNKNOWN;
  }

  function updateLegend() {
    var m = map();
    if (!on || !m || !m.getLayer(FILL)) return;
    if (m.getLayoutProperty(FILL, 'visibility') === 'none') return;
    var groups = {};
    m.queryRenderedFeatures({ layers: [FILL] }).forEach(function (f) {
      var p = f.properties || {};
      var k = periodOf(p.age) || 'unknown';
      if (k === 'CR') k = 'K';
      if (!groups[k]) groups[k] = {};
      var c = /^#[0-9a-f]{6}$/i.test(p.color || '') ? p.color : '#d9d9d9';
      groups[k][c] = (groups[k][c] || 0) + 1;
    });
    var sequence = ['Q', 'N', 'PG', 'K', 'J', 'T', 'P', 'C', 'D', 'S', 'O', 'CM', 'PR', 'AR', 'intrusive', 'unknown'];
    var rows = [];
    sequence.forEach(function (k) {
      if (!groups[k]) return;
      var c = Object.keys(groups[k]).sort(function (a, b) { return groups[k][b] - groups[k][a] || a.localeCompare(b); })[0];
      rows.push(entry(c, namesOf(k === 'unknown' ? null : k), 'fill'));
    });
    rows.push(entry('#75695e', TEXT.contacts, 'line'));
    rows.push(entry('#d7191c', TEXT.faults, 'line'));
    var sig = JSON.stringify(rows);
    if (sig === legendSig) return;
    legendSig = sig;
    legendRows = rows;
    if (opts) opts('legend');
  }

  function ensureProtocol() {
    if (window.__pmtilesReg || !window.pmtiles || !window.maplibregl || !maplibregl.addProtocol) return;
    try {
      var proto = new pmtiles.Protocol();
      maplibregl.addProtocol('pmtiles', proto.tile.bind(proto));
    } catch (e) {}
    window.__pmtilesReg = true;
  }

  function loadBounds(url) {
    if (!url || boundsUrl === url) return Promise.resolve(bounds);
    boundsUrl = url;
    return fetch(url, { credentials: 'same-origin', headers: { Range: 'bytes=0-126' } }).then(function (r) {
      if (!r.ok) throw new Error('header');
      return r.arrayBuffer();
    }).then(function (buf) {
      if (buf.byteLength < 127) throw new Error('header');
      var v = new DataView(buf);
      if (v.getUint8(7) !== 3) throw new Error('version');
      bounds = [v.getInt32(102, true) / 1e7, v.getInt32(106, true) / 1e7, v.getInt32(110, true) / 1e7, v.getInt32(114, true) / 1e7];
      if (on && opts) opts('bounds');
      return bounds;
    }).catch(function () { boundsUrl = null; return bounds; });
  }

  function removeLayers() {
    var m = map();
    if (!m) return;
    try {
      [FAULT, CONTACT, FILL].forEach(function (id) { if (m.getLayer(id)) m.removeLayer(id); });
      if (m.getSource(SRC)) m.removeSource(SRC);
    } catch (e) {}
    loadedUrl = null;
  }

  function addLayers(url) {
    var m = map();
    if (!m || !on) return;
    ensureProtocol();
    removeLayers();
    var hidden = window.atlasLayerVisible ? !window.atlasLayerVisible('ov:digitized200k') : false;
    var vis = hidden ? 'none' : 'visible';
    m.addSource(SRC, { type: 'vector', url: 'pmtiles://' + location.origin + url });
    m.addLayer({
      id: FILL, type: 'fill', source: SRC, 'source-layer': 'units',
      metadata: { 'atlas:band': 'raster' },
      layout: { visibility: vis },
      paint: { 'fill-color': ['coalesce', ['get', 'color'], '#d9d9d9'], 'fill-opacity': 0.85 }
    });
    m.addLayer({
      id: CONTACT, type: 'line', source: SRC, 'source-layer': 'units',
      metadata: { 'atlas:band': 'line' },
      layout: { visibility: vis, 'line-join': 'round' },
      paint: { 'line-color': 'rgba(60,50,40,0.55)', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.3, 10, 0.6, 13, 0.9] }
    });
    m.addLayer({
      id: FAULT, type: 'line', source: SRC, 'source-layer': 'faults',
      metadata: { 'atlas:band': 'line' },
      layout: { visibility: vis, 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': '#d7191c',
        'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.7, 10, 1.3, 13, 2]
      }
    });
    loadedUrl = url;
    if (window.atlasSyncDigitized200k) window.atlasSyncDigitized200k();
    loadBounds(url);
  }

  function syncButton() {
    if (!btn) return;
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.hidden = !manifest && !on;
  }

  function checkManifest(force) {
    var now = Date.now();
    if (pending) return pending;
    if (!force && now - lastCheck < REFRESH_MS) return Promise.resolve(manifest);
    lastCheck = now;
    pending = fetch(MANIFEST, { credentials: 'same-origin', cache: 'no-cache' }).then(function (r) {
      if (!r.ok) return null;
      return r.json();
    }).then(function (mf) {
      if (mf && mf.url) {
        manifest = mf;
        if (on && map() && (mf.url !== loadedUrl || !map().getSource(SRC))) addLayers(mf.url);
        syncButton();
      }
      pending = null;
      return manifest;
    }).catch(function () { pending = null; return manifest; });
    return pending;
  }

  function setOn(v, changed) {
    on = !!v;
    if (changed) opts = changed;
    syncButton();
    if (!on) {
      closePopup();
      removeLayers();
      legendSig = '';
      return Promise.resolve(false);
    }
    if (!legendRows.length) legendRows = [entry('#75695e', TEXT.contacts, 'line'), entry('#d7191c', TEXT.faults, 'line')];
    return checkManifest(true).then(function (mf) {
      if (!on || !mf || !mf.url) return false;
      var m = map();
      if (m && !m.getSource(SRC)) addLayers(mf.url);
      return !!(m && m.getSource(SRC));
    });
  }

  function closePopup() { if (popup) { popup.remove(); popup = null; } }

  function row(label, value, mono) {
    if (!value) return '';
    return '<div class="pp-kv"><span class="pp-k">' + esc(label) + '</span> ' + (mono ? '<span class="pp-k" style="color:inherit">' : '') + esc(value) + (mono ? '</span>' : '') + '</div>';
  }

  function popupHtml(p) {
    var h = '<div class="pp"><div class="pp-theme">' + esc(t('layer.digitized200k')) + '</div>';
    h += '<div class="pp-l"><span class="digitized200k-swatch" style="display:inline-block;width:12px;height:12px;border-radius:3px;border:1px solid rgba(0,0,0,.25);margin-right:6px;vertical-align:-1px;background:' + esc(p.color || '#d9d9d9') + '"></span>' + esc(p.code || '') + '</div>';
    h += row(t('digitized200k.age'), ageName(p.age));
    h += row(t('digitized200k.suite'), p.suite, true);
    if (p.name) h += '<div class="pp-kv" style="margin-top:3px">' + esc(p.name) + '</div>';
    h += row(t('digitized200k.sheet'), p.sheet, true);
    return h + '</div>';
  }

  var lastProps = null, lastLngLat = null;

  function shownRect(el) {
    if (!el || el.hidden) return null;
    var cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return null;
    var r = el.getBoundingClientRect();
    return r.width && r.height ? r : null;
  }

  function fitPopup() {
    if (!popup) return;
    var el = popup.getElement();
    if (!el) return;
    el.style.translate = '';
    if (window.matchMedia('(max-width:700px)').matches) return;
    var m = map();
    var c = m.getContainer().getBoundingClientRect();
    var r = el.getBoundingClientRect();
    var left = Math.max(0, c.left) + 8;
    var right = Math.min(window.innerWidth, c.right) - 8;
    var top = Math.max(0, c.top) + 8;
    var bottom = Math.min(window.innerHeight, c.bottom) - 8;
    var panel = document.body.classList.contains('panel-closed') ? null : shownRect(document.getElementById('panel'));
    if (panel && panel.right > left) left = panel.right + 8;
    var legend = shownRect(document.getElementById('legend'));
    var x = r.left;
    x = Math.max(x, left);
    if (x + r.width > right) x = Math.max(left, right - r.width);
    var y = r.top;
    if (y + r.height > bottom) y = Math.max(top, bottom - r.height);
    if (y < top) y = top;
    if (legend && x + r.width > legend.left && x < legend.right && y + r.height > legend.top && y < legend.bottom) {
      var alt = legend.left - 8 - r.width;
      if (alt >= left) x = alt;
    }
    var hide = shownRect(document.getElementById('layers-btn'));
    if (hide && x < hide.right && x + r.width > hide.left && y < hide.bottom && y + r.height > hide.top) {
      var below = hide.bottom + 8;
      if (below + r.height <= bottom) y = below;
    }
    var dx = Math.round(x - r.left), dy = Math.round(y - r.top);
    if (dx || dy) el.style.translate = dx + 'px ' + dy + 'px';
  }

  function showPopup(lngLat, p) {
    var m = map();
    closePopup();
    lastProps = p; lastLngLat = lngLat;
    var box = document.createElement('div');
    box.innerHTML = popupHtml(p);
    popup = new maplibregl.Popup({ maxWidth: '320px', className: 'atlas-pop digitized200k-pop' }).setLngLat(lngLat).setDOMContent(box).addTo(m);
    var me = popup;
    popup.on('close', function () { if (popup === me) popup = null; });
    fitPopup();
  }

  function onMapClick(e) {
    var m = map();
    if (!on || !m || !m.getLayer(FILL)) return false;
    if (m.getLayoutProperty(FILL, 'visibility') === 'none') { closePopup(); return false; }
    var hits = m.queryRenderedFeatures(e.point, { layers: [FILL] });
    if (!hits.length) { closePopup(); return false; }
    showPopup(e.lngLat, hits[0].properties || {});
    return true;
  }

  var toggle = null;
  function insertButton() {
    if (btn && document.body.contains(btn)) return;
    var anchor = document.getElementById('geo200-toggle');
    if (!anchor) return;
    var block = anchor.closest('.layer-block') || anchor;
    var wrap = document.createElement('div');
    wrap.className = 'layer-block';
    wrap.innerHTML = '<button type="button" class="map-btn ov-btn" id="digitized200k-toggle" aria-pressed="false"' + (manifest ? '' : ' hidden') + ' style="-webkit-tap-highlight-color:transparent"><span class="ov-box"></span><span data-i18n="layer.digitized200k"></span></button>';
    block.after(wrap);
    btn = wrap.querySelector('button');
    btn.querySelector('[data-i18n]').textContent = t('layer.digitized200k');
    syncButton();
    btn.addEventListener('click', function () { if (toggle) toggle(); });
  }

  function start() {
    var tries = 0;
    (function wait() {
      if (map() && document.getElementById('geo200-toggle')) {
        insertButton();
        if (!manifest && !pending) checkManifest(true);
        var m = map();
        m.on('styledata', function () {
          if (on && loadedUrl && !m.getSource(SRC) && m.isStyleLoaded()) { var u = loadedUrl; loadedUrl = null; addLayers(u); }
        });
        m.on('idle', updateLegend);
        m.on('move', fitPopup);
        m.on('resize', fitPopup);
        var panelToggle = document.getElementById('layers-btn');
        if (panelToggle) panelToggle.addEventListener('click', function () { setTimeout(fitPopup, 350); });
        setInterval(function () { if (on) checkManifest(false); }, REFRESH_MS);
        return;
      }
      if (++tries < 200) setTimeout(wait, 150);
    })();
  }

  if (window.atlasI18n && window.atlasI18n.onChange) window.atlasI18n.onChange(function () {
    if (btn) btn.querySelector('[data-i18n]').textContent = t('layer.digitized200k');
    if (popup && lastProps) showPopup(lastProps && lastLngLat, lastProps);
  });

  window.atlasDigitized200k = {
    onMapClick: onMapClick,
    closePopup: closePopup,
    refresh: function () { return checkManifest(true); },
    active: function () { return on; },
    setOn: setOn,
    setToggle: function (fn) { toggle = fn; },
    legend: function () { return legendRows; },
    bbox: function () { return bounds; }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
