/* Digitized geology 1:200k (beta): view-only vector layer, atlas only.
   Reads /tiles/digitized/manifest.json (signed-in atlas) and loads the versioned
   PMTiles it points at, so refreshed data shows up without a code deploy. */
(function () {
  'use strict';
  var SITE = window.ATLAS_SITE || { mode: 'atlas' };
  if (SITE.mode === 'public') return;

  var SRC = 'digitized200k';
  var FILL = 'digitized200k-fill';
  var CONTACT = 'digitized200k-contact';
  var FAULT = 'digitized200k-fault';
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

  function ensureProtocol() {
    if (window.__pmtilesReg || !window.pmtiles || !window.maplibregl || !maplibregl.addProtocol) return;
    try {
      var proto = new pmtiles.Protocol();
      maplibregl.addProtocol('pmtiles', proto.tile.bind(proto));
    } catch (e) {}
    window.__pmtilesReg = true;
  }

  function addLayers(url) {
    var m = map();
    if (!m) return;
    ensureProtocol();
    if (m.getSource(SRC)) {
      [FAULT, CONTACT, FILL].forEach(function (id) { if (m.getLayer(id)) m.removeLayer(id); });
      m.removeSource(SRC);
    }
    m.addSource(SRC, { type: 'vector', url: 'pmtiles://' + location.origin + url });
    var vis = on ? 'visible' : 'none';
    m.addLayer({
      id: FILL, type: 'fill', source: SRC, 'source-layer': 'units',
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
      layout: { visibility: vis, 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': '#d7191c',
        'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.7, 10, 1.3, 13, 2],
      }
    });
    loadedUrl = url;
    if (window.atlasLayerOrder && window.atlasLayerOrder.apply) { try { window.atlasLayerOrder.apply(m); } catch (e) {} }
  }

  function setVisible(v) {
    var m = map();
    on = v;
    if (btn) { btn.classList.toggle('on', v); btn.setAttribute('aria-pressed', v ? 'true' : 'false'); }
    if (!m) return;
    [FILL, CONTACT, FAULT].forEach(function (id) { if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', v ? 'visible' : 'none'); });
    if (!v) closePopup();
  }

  function checkManifest(force) {
    var now = Date.now();
    if (!force && now - lastCheck < REFRESH_MS) return Promise.resolve(manifest);
    lastCheck = now;
    return fetch(MANIFEST, { credentials: 'same-origin', cache: 'no-cache' }).then(function (r) {
      if (!r.ok) return null;
      return r.json();
    }).then(function (mf) {
      if (!mf || !mf.url) return manifest;
      manifest = mf;
      if (mf.url !== loadedUrl && (on || loadedUrl)) addLayers(mf.url);
      if (btn) btn.hidden = false;
      return mf;
    }).catch(function () { return manifest; });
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
  function showPopup(lngLat, p) {
    var m = map();
    closePopup();
    lastProps = p; lastLngLat = lngLat;
    var box = document.createElement('div');
    box.innerHTML = popupHtml(p);
    popup = new maplibregl.Popup({ maxWidth: '320px', className: 'atlas-pop digitized200k-pop' }).setLngLat(lngLat).setDOMContent(box).addTo(m);
    var me = popup;
    popup.on('close', function () { if (popup === me) popup = null; });
  }

  function onMapClick(e) {
    var m = map();
    if (!on || !m || !m.getLayer(FILL)) return false;
    var hits = m.queryRenderedFeatures(e.point, { layers: [FILL] });
    if (!hits.length) { closePopup(); return false; }
    showPopup(e.lngLat, hits[0].properties || {});
    return true;
  }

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
    var label = btn.querySelector('[data-i18n]');
    label.textContent = t('layer.digitized200k');
    btn.classList.toggle('on', on);
    btn.addEventListener('click', function () {
      var next = !on;
      if (next && !loadedUrl) {
        checkManifest(true).then(function (mf) { if (mf && mf.url) { if (!loadedUrl) addLayers(mf.url); setVisible(true); } });
        return;
      }
      setVisible(next);
      if (next) checkManifest(false);
    });
  }

  function start() {
    var tries = 0;
    (function wait() {
      if (map() && document.getElementById('geo200-toggle')) {
        insertButton();
        checkManifest(true);
        var m = map();
        m.on('styledata', function () { if (loadedUrl && !m.getSource(SRC) && m.isStyleLoaded()) { var u = loadedUrl; loadedUrl = null; addLayers(u); } });
        setInterval(function () { if (on) checkManifest(false); }, REFRESH_MS);
        if (window.atlasI18n && window.atlasI18n.onChange) window.atlasI18n.onChange(function () {
          if (btn) btn.querySelector('[data-i18n]').textContent = t('layer.digitized200k');
          if (popup && lastProps) showPopup(lastLngLat, lastProps);
        });
        window.atlasDigitized200k = { onMapClick: onMapClick, refresh: function () { return checkManifest(true); }, active: function () { return on; } };
        return;
      }
      if (++tries < 200) setTimeout(wait, 150);
    })();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
