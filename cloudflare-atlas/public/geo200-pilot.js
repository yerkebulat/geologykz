/* Off-by-default geological sheet-scan series (1:200k, 1:500k, …).
   Licenses stay on top. Scan sources are added only for sheets intersecting
   the viewport at zoom >= scanMinZoom. Styles and zoom breaks are shared. */
(function () {
  function t(key, vars) { return (window.atlasI18n && window.atlasI18n.t) ? window.atlasI18n.t(key, vars) : key; }

  const SERIES = [
    {
      key: "geo200",
      store: "atlas-geo200-pilot-v1",
      data: "data/geo200-pilot/sheets.json?v=gk10",
      sheetCount: 502,
      credit: "Gosgeolkarta 1:200,000 geological sheets. Scans from Mail.ru and geokniga.org.",
      titleKey: "layer.geo200",
      scanMinZoom: 5,
      padDeg: 0.6,
      cite: ""
    },
    {
      key: "geo500",
      store: "atlas-geo500-v1",
      data: "data/geo500/sheets.json?v=1",
      credit: "Геологическая карта Казахской ССР 1:500 000 (серии Южно-, Центрально- и Восточно-Казахстанская). Мингео СССР, ВНПО «Аэрогеология», 1976-1979. Scans: geokniga.org (via t.me/engeomaps)",
      titleKey: "layer.geo500",
      scanMinZoom: 5,
      padDeg: 0.6,
      cite: "Геологическая карта Казахской ССР 1:500 000 (серии Южно-, Центрально- и Восточно-Казахстанская). Мингео СССР, ВНПО «Аэрогеология», 1976-1979. Scans: geokniga.org (via t.me/engeomaps). Sheet M-43-В not included (scan too damaged to georeference)."
    }
  ];

  function firstOverlayId(map) {
    const layers = (map.getStyle() && map.getStyle().layers) || [];
    const hit = layers.find((l) => {
      const id = l.id || "";
      return id.startsWith("eqazyna-") || id.startsWith("process-") || id.startsWith("atlas-");
    });
    return hit ? hit.id : undefined;
  }

  function intersectsPadded(bounds, pad) {
    const w = bounds.getWest() - pad;
    const s = bounds.getSouth() - pad;
    const e = bounds.getEast() + pad;
    const n = bounds.getNorth() + pad;
    return function (sheet) {
      const b = sheet.bounds || [];
      if (b.length < 4) return false;
      return !(b[2] < w || b[0] > e || b[3] < s || b[1] > n);
    };
  }

  function apiName(key) {
    return "atlas" + key.charAt(0).toUpperCase() + key.slice(1);
  }

  function anyVsegeiOn(except) {
    return SERIES.some(function (s) {
      if (s.key === except) return false;
      const api = window[apiName(s.key)];
      return !!(api && api.isOn && api.isOn());
    });
  }

  function ensureProtocol() {
    if (window.__atlasPmtilesReady) return true;
    try {
      if (!window.pmtiles || !maplibregl.addProtocol) return false;
      const proto = new pmtiles.Protocol();
      maplibregl.addProtocol("pmtiles", proto.tile.bind(proto));
      window.__atlasPmtilesReady = true;
      return true;
    } catch (e) {
      // already registered (this series is not the first, or app.js registered it)
      window.__atlasPmtilesReady = !!(window.pmtiles && maplibregl.addProtocol);
      return window.__atlasPmtilesReady;
    }
  }

  function initSeries(map, hooks, cfg) {
    const hooksSafe = hooks || {};
    const key = cfg.key;
    const p = key + "-";
    let on = false;
    let startWanted = false;
    try { startWanted = localStorage.getItem(cfg.store) === "1"; } catch (e) {}
    let meta = null;
    const loaded = new Set();
    const protocolReady = ensureProtocol();

    const btn = document.getElementById(key + "-toggle");

    function setBtn(v) {
      if (!btn) return;
      btn.classList.toggle("on", v);
      btn.setAttribute("aria-pressed", v ? "true" : "false");
    }

    function currentOpacity() {
      const v = window.atlasLayerOpacity ? Number(window.atlasLayerOpacity(key)) : 0.85;
      return isFinite(v) ? v : 0.85;
    }

    function layerShown() {
      if (!on) return false;
      if (hooksSafe.isVisible) return !!hooksSafe.isVisible(key);
      if (window.atlasLayerVisible) return !!window.atlasLayerVisible(key);
      return true;
    }
    function wantedVis() { return layerShown() ? "visible" : "none"; }
    function applyWantedVis() {
      if (hooksSafe.applyVis) { hooksSafe.applyVis(key); return; }
      if (window.atlasApplyKeyVis) { window.atlasApplyKeyVis(key); return; }
      const vis = wantedVis();
      ((map.getStyle() && map.getStyle().layers) || []).forEach((l) => {
        const id = l && l.id;
        if (!id) return;
        if (id === p + "fill" || id === p + "outline" || id === p + "label" || id === p + "label-hi" || id.startsWith(p + "scan-")) {
          if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", vis);
        }
      });
    }
    function visOutlines() {
      const value = wantedVis();
      [p + "outline", p + "fill", p + "label", p + "label-hi"].forEach((id) => {
        if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", value);
      });
    }

    function addOutlineLayers() {
      if (!meta || !meta.sheets) return;
      const before = firstOverlayId(map);
      if (!map.getSource(p + "outlines")) {
        map.addSource(p + "outlines", {
          type: "geojson",
          data: {
            type: "FeatureCollection",
            features: meta.sheets.map((s) => ({
              type: "Feature",
              properties: { id: s.id, edition: s.edition },
              geometry: s.geometry
            }))
          }
        });
      }
      if (!map.getLayer(p + "fill")) {
        map.addLayer({
          id: p + "fill",
          type: "fill",
          source: p + "outlines",
          maxzoom: 5,
          layout: { visibility: "none" },
          paint: { "fill-color": "#1e3a5f", "fill-opacity": 0.18 }
        }, before);
      }
      if (!map.getLayer(p + "outline")) {
        map.addLayer({
          id: p + "outline",
          type: "line",
          source: p + "outlines",
          maxzoom: 5.2,
          layout: { visibility: "none" },
          paint: { "line-color": "#1e3a5f", "line-width": 1.6, "line-opacity": 1 }
        }, before);
      }
      if (!map.getLayer(p + "label")) {
        map.addLayer({
          id: p + "label",
          type: "symbol",
          source: p + "outlines",
          maxzoom: 5.2,
          layout: {
            visibility: "none",
            "text-field": ["get", "id"],
            "text-size": ["interpolate", ["linear"], ["zoom"], 4, 10, 7, 12],
            "text-font": ["Noto Sans Bold"],
            "text-allow-overlap": false,
            "text-padding": 2
          },
          paint: {
            "text-color": "#0f172a",
            "text-halo-color": "#ffffff",
            "text-halo-width": 1.4
          }
        }, before);
      }
      if (!map.getLayer(p + "label-hi")) {
        map.addLayer({
          id: p + "label-hi",
          type: "symbol",
          source: p + "outlines",
          minzoom: 5.2,
          layout: {
            visibility: wantedVis(),
            "text-field": ["get", "id"],
            "text-size": 11,
            "text-font": ["Noto Sans Bold"],
            "text-allow-overlap": false,
            "text-padding": 4
          },
          paint: {
            "text-color": "#0f172a",
            "text-halo-color": "#ffffff",
            "text-halo-width": 1.5,
            "text-opacity": 0.9
          }
        }, before);
      }
      raiseHi();
    }

    function raiseHi() {
      if (window.atlasOrderLayers) window.atlasOrderLayers();
    }

    function addScan(sheet) {
      if (!protocolReady || !sheet) return;
      const sid = p + "scan-" + sheet.id;
      const before = firstOverlayId(map);
      const origin = window.location.origin;
      if (!map.getSource(sid)) {
        map.addSource(sid, {
          type: "raster",
          url: "pmtiles://" + origin + sheet.url,
          tileSize: 256,
          minzoom: sheet.minzoom || cfg.scanMinZoom,
          maxzoom: sheet.maxzoom || 13,
          bounds: sheet.bounds,
          attribution: (meta && meta.attribution) || cfg.credit
        });
      }
      if (!map.getLayer(sid)) {
        map.addLayer({
          id: sid,
          type: "raster",
          source: sid,
          minzoom: sheet.minzoom || cfg.scanMinZoom,
          layout: { visibility: wantedVis() },
          paint: { "raster-opacity": currentOpacity(), "raster-fade-duration": 0 }
        }, before);
      } else {
        map.setLayoutProperty(sid, "visibility", wantedVis());
      }
      loaded.add(sheet.id);
    }

    function removeScan(id) {
      const sid = p + "scan-" + id;
      if (map.getLayer(sid)) map.removeLayer(sid);
      if (map.getSource(sid)) map.removeSource(sid);
      loaded.delete(id);
    }

    function syncScans() {
      if (!meta || !meta.sheets) return;
      if (!on || !protocolReady || map.getZoom() < cfg.scanMinZoom) {
        Array.from(loaded).forEach(removeScan);
        return;
      }
      const hit = intersectsPadded(map.getBounds(), cfg.padDeg);
      const wanted = new Set();
      meta.sheets.forEach((s) => { if (hit(s)) wanted.add(s.id); });
      Array.from(loaded).forEach((id) => { if (!wanted.has(id)) removeScan(id); });
      meta.sheets.forEach((s) => { if (wanted.has(s.id) && !loaded.has(s.id)) addScan(s); });
      raiseHi();
      applyWantedVis();
      if (window.atlasCompare && window.atlasCompare.sync) window.atlasCompare.sync();
    }

    async function load() {
      const r = await fetch(cfg.data, { credentials: "same-origin" });
      if (!r.ok) throw new Error("sheets " + r.status);
      meta = await r.json();
      addOutlineLayers();
      syncScans();
    }

    function setOn(v) {
      on = !!v;
      setBtn(on);
      if (!on && window.atlasLegend200 && !anyVsegeiOn(key)) window.atlasLegend200.close();
      visOutlines();
      syncScans();
      try { localStorage.setItem(cfg.store, on ? "1" : "0"); } catch (e) {}
      if (hooksSafe.onUpdate) hooksSafe.onUpdate();
    }

    if (btn) btn.addEventListener("click", () => setOn(!on));
    map.on("moveend", syncScans);
    map.on("zoomend", syncScans);

    window[apiName(key)] = {
      isOn: () => on,
      isWanted: () => on || startWanted,
      setOn: (v) => setOn(v),
      refresh: () => { syncScans(); raiseHi(); },
      bbox: function () {
        if (!meta || !meta.sheets || !meta.sheets.length) return null;
        const b = [180, 90, -180, -90];
        meta.sheets.forEach((s) => { const x = s.bounds || []; if (x.length < 4) return; b[0] = Math.min(b[0], x[0]); b[1] = Math.min(b[1], x[1]); b[2] = Math.max(b[2], x[2]); b[3] = Math.max(b[3], x[3]); });
        return b[0] < b[2] ? b : null;
      },
      legendHtml: function () {
        if (!on) return "";
        const n = cfg.sheetCount || (meta && meta.sheets ? meta.sheets.length : 0);
        let h = '<div class="lg-map" data-layer="' + cfg.key + '">' + t(cfg.titleKey) + '</div>' +
          '<div class="lg-row"><span class="sw" style="background:#1e3a5f"></span><span>' +
          t("geo200.sheets", { n: n }) + "</span></div>";
        if (cfg.cite) h += '<div class="lg-note">' + cfg.cite + "</div>";
        h += '<button type="button" class="lg-open200" data-legend200>' + t("legend200.open") + "</button>";
        return h;
      }
    };

    load().then(() => {
      let start = false;
      try { start = localStorage.getItem(cfg.store) === "1"; } catch (e) {}
      startWanted = false;
      if (start) setOn(true);
      else { setBtn(false); visOutlines(); if (hooksSafe.onUpdate) hooksSafe.onUpdate(); }
    }).catch((e) => {
      startWanted = false;
      console.warn(key, e);
    });
  }

  window.initAtlasGeo200 = function (map, hooks) {
    SERIES.forEach((cfg) => initSeries(map, hooks, cfg));
  };
  window.atlasSheetKeys = SERIES.map((s) => s.key);
})();
