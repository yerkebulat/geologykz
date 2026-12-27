/* Kazakhstan crust-structure layers:
   - Fused Moho depth (CRUST1.0 + SeisCRUST / EARS)
   - Moho measurement coverage (distance to nearest seismic point)
   - Sediment thickness / basement top (GST-1)
   - Crustal Vs shear-wave velocity depth slices (CSEM Europe 2019, west of 85E)
   Includes tap crust-column readout and interactive crustal cross-section. */
(function () {
  "use strict";

  var COORDS = [[46.0, 56.0], [88.0, 56.0], [88.0, 40.0], [46.0, 40.0]];
  var BBOX = [46.0, 40.0, 88.0, 56.0];
  var KEYS = ["crust:moho", "crust:cov", "crust:sed", "crust:vs"];
  var SHORT = { "crust:moho": "cmoho", "crust:cov": "ccov", "crust:sed": "csed", "crust:vs": "cvs" };
  var SWATCH = {
    "crust:moho": { c: "#387594", g: "" },
    "crust:cov":  { c: "#4c8f8c", g: "" },
    "crust:sed":  { c: "#ab5b32", g: "" },
    "crust:vs":   { c: "#3e7196", g: "" }
  };
  var TITLE_KEY = {
    "crust:moho": "layer.crustMoho",
    "crust:cov":  "layer.crustCov",
    "crust:sed":  "layer.crustSed",
    "crust:vs":   "layer.crustVs"
  };
  var IMG_SRC = {
    "crust:moho": "atlas-crust-moho",
    "crust:cov":  "atlas-crust-cov",
    "crust:sed":  "atlas-crust-sed",
    "crust:vs":   "atlas-crust-vs"
  };
  var PTS_SRC = "atlas-crust-seis-pts";
  var XSEC_SRC = "atlas-crust-xsec";
  var DEPTHS = [0, 10, 20, 30, 40, 50, 60, 70, 80];

  var map = null;
  var hooks = null;
  var onSet = new Set();
  var vsDepth = 40;
  var gridData = null;
  var gridPromise = null;
  var ptsData = null;
  var ptsPromise = null;

  // UI elements
  var barEl = null;
  var depthWrapEl = null;
  var depthInp = null;
  var depthValEl = null;
  var xsecBtn = null;
  var xsecHintEl = null;
  var xsecFinishBtn = null;
  var xsecPanelEl = null;

  // Cross-section drawing state
  var xsecMode = false;
  var xsecVerts = [];
  var xsecSamples = [];

  // Faults on crust: major faults (Detailed faults) and named active faults, drawn over crust rasters
  var faultsBtn = null;
  var crustFaultsOn = false;
  var faultData = null;
  var faultPromise = null;
  var xsecFaultHits = [];
  var FAULT_MAJOR_SRC = "atlas-crust-faults-major";
  var FAULT_NAMED_SRC = "atlas-crust-faults-named";
  var FAULT_LAYERS = ["atlas-crust-faults-major-halo", "atlas-crust-faults-major", "atlas-crust-faults-major-cov", "atlas-crust-faults-named-halo", "atlas-crust-faults-named", "atlas-crust-faults-named-lb"];
  var NAMED_COLOR = "#7e22ce";

  function t(k, vars) {
    if (window.atlasI18n && window.atlasI18n.t) return window.atlasI18n.t(k, vars);
    return k;
  }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function ensureGrid() {
    if (gridData) return Promise.resolve(gridData);
    if (!gridPromise) {
      gridPromise = fetch("/crust/crust-grid.json?v=2")
        .then(function (r) { if (!r.ok) throw new Error("grid " + r.status); return r.json(); })
        .then(function (d) { gridData = d; return d; })
        .catch(function () { gridPromise = null; return null; });
    }
    return gridPromise;
  }

  function ensurePts() {
    if (ptsData) return Promise.resolve(ptsData);
    if (!ptsPromise) {
      ptsPromise = fetch("/crust/seismic-points.json?v=1")
        .then(function (r) { if (!r.ok) throw new Error("pts " + r.status); return r.json(); })
        .then(function (d) { ptsData = d; return d; })
        .catch(function () { ptsPromise = null; return null; });
    }
    return ptsPromise;
  }

  function haversineKm(lon1, lat1, lon2, lat2) {
    var R = 6371.0;
    var p1 = lat1 * Math.PI / 180, p2 = lat2 * Math.PI / 180;
    var dp = (lat2 - lat1) * Math.PI / 180, dl = (lon2 - lon1) * Math.PI / 180;
    var a = Math.sin(dp / 2) * Math.sin(dp / 2) +
            Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
  }

  function bilinear(arr, nx, ny, lon0, lat0, step, scale, lon, lat) {
    var fx = (lon - lon0) / step;
    var fy = (lat - lat0) / step;
    if (fx < 0 || fy < 0 || fx > nx - 1 || fy > ny - 1) return null;
    var ix = Math.min(Math.floor(fx), nx - 2);
    var iy = Math.min(Math.floor(fy), ny - 2);
    var tx = fx - ix, ty = fy - iy;
    var v00 = arr[iy * nx + ix];
    var v10 = arr[iy * nx + ix + 1];
    var v01 = arr[(iy + 1) * nx + ix];
    var v11 = arr[(iy + 1) * nx + ix + 1];
    var vals = [v00, v10, v01, v11];
    var wts  = [(1 - tx) * (1 - ty), tx * (1 - ty), (1 - tx) * ty, tx * ty];
    var sum = 0, wsum = 0;
    for (var i = 0; i < 4; i++) {
      if (vals[i] != null && vals[i] >= 0) {
        sum += vals[i] * wts[i];
        wsum += wts[i];
      }
    }
    if (wsum < 0.25) return null;
    return (sum / wsum) / scale;
  }

  function samplePoint(lon, lat, depthKm) {
    if (!gridData) return null;
    var g = gridData;
    var lon0 = g.bbox[0], lat0 = g.bbox[1];
    var moho = bilinear(g.moho, g.nx, g.ny, lon0, lat0, g.step, g.scale, lon, lat);
    if (moho == null) return null;
    var crust1 = bilinear(g.crust1, g.nx, g.ny, lon0, lat0, g.step, g.scale, lon, lat);
    var sed = bilinear(g.sed, g.nx, g.ny, lon0, lat0, g.step, g.scale, lon, lat);
    var dmin = bilinear(g.dmin, g.nx, g.ny, lon0, lat0, g.step, 1, lon, lat);
    var vs = null;
    var dep = depthKm != null ? depthKm : vsDepth;
    if (g.csem && lon <= g.csem.lonMax + 1e-6 && lon >= g.csem.lon0 - 1e-6) {
      var vsArr = g.csem.vs[String(dep)];
      if (vsArr) {
        vs = bilinear(vsArr, g.csem.nx, g.csem.ny, g.csem.lon0, g.csem.lat0, g.csem.step, g.csem.scale, lon, lat);
      }
    }
    var inKz = true;
    if (g.inKz) {
      var kx = Math.round((lon - lon0) / g.step);
      var ky = Math.round((lat - lat0) / g.step);
      inKz = kx >= 0 && ky >= 0 && kx < g.nx && ky < g.ny && g.inKz.charAt(ky * g.nx + kx) === "1";
    }
    return { moho: moho, crust1: crust1, sed: sed, dmin: dmin, vs: vs, depth: dep, eastOfCsem: lon > 85.0, inKz: inKz };
  }

  function nearestSeismic(lon, lat) {
    if (!ptsData || !ptsData.features) return null;
    var best = null, bestD = 1e9;
    var fs = ptsData.features;
    for (var i = 0; i < fs.length; i++) {
      var c = fs[i].geometry.coordinates;
      var d = haversineKm(lon, lat, c[0], c[1]);
      if (d < bestD) { bestD = d; best = fs[i]; }
    }
    return best ? { dist: bestD, props: best.properties, coords: best.geometry.coordinates } : null;
  }

  function imageUrlFor(k) {
    if (k === "crust:moho") return "/crust/moho-fused.png?v=2";
    if (k === "crust:cov")  return "/crust/moho-coverage.png?v=2";
    if (k === "crust:sed")  return "/crust/sediment-gst1.png?v=2";
    if (k === "crust:vs")   return "/crust/csem-vs-" + vsDepth + ".png?v=3";
    return "";
  }

  function opOf(k) {
    return (hooks && hooks.opOf) ? hooks.opOf(k) : 0.85;
  }

  function isVisibleKey(k) {
    if (!onSet.has(k)) return false;
    if (hooks && hooks.isVisible) return hooks.isVisible(k);
    return true;
  }

  function ensureSeismicPointsLayer(k) {
    var lid = IMG_SRC[k] + "-pts";
    ensurePts().then(function (data) {
      if (!data || !onSet.has(k) || !map) return;
      if (!map.getSource(PTS_SRC)) {
        map.addSource(PTS_SRC, { type: "geojson", data: data });
      }
      if (!map.getLayer(lid)) {
        map.addLayer({
          id: lid,
          type: "circle",
          source: PTS_SRC,
          paint: {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 3, 2.5, 7, 4.5],
            "circle-color": ["match", ["get", "s"], "EARS", "#dc2626", "#111827"],
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 1.1,
            "circle-opacity": opOf(k),
            "circle-stroke-opacity": opOf(k)
          }
        });
      }
      if (hooks && hooks.applyKeyVis) hooks.applyKeyVis(k);
      if (hooks && hooks.order) hooks.order();
    });
  }

  function addLayerToMap(k) {
    if (!map) return;
    ensureGrid();
    var id = IMG_SRC[k];
    var url = imageUrlFor(k);
    if (!map.getSource(id)) {
      map.addSource(id, { type: "image", url: url, coordinates: COORDS });
    }
    if (!map.getLayer(id)) {
      map.addLayer({
        id: id,
        type: "raster",
        source: id,
        paint: { "raster-opacity": opOf(k), "raster-fade-duration": 0 }
      });
    }
    if (k === "crust:moho" || k === "crust:cov") {
      ensureSeismicPointsLayer(k);
    }
    if (hooks && hooks.applyKeyVis) hooks.applyKeyVis(k);
    if (hooks && hooks.order) hooks.order();
  }

  function removeLayerFromMap(k) {
    if (!map) return;
    var id = IMG_SRC[k];
    if (map.getLayer(id + "-pts")) map.removeLayer(id + "-pts");
    if (map.getLayer(id)) map.removeLayer(id);
    if (map.getSource(id)) map.removeSource(id);
    // Remove shared seismic source if neither moho nor cov is on
    if (!onSet.has("crust:moho") && !onSet.has("crust:cov") && map.getSource(PTS_SRC)) {
      map.removeSource(PTS_SRC);
    }
  }

  function setDepth(dep) {
    var d = Math.max(0, Math.min(80, Math.round(Number(dep) / 10) * 10));
    if (!isFinite(d)) d = 40;
    vsDepth = d;
    if (depthInp) depthInp.value = String(d);
    if (depthValEl) depthValEl.textContent = d + " " + t("unit.km");
    if (map && onSet.has("crust:vs")) {
      var id = IMG_SRC["crust:vs"];
      var src = map.getSource(id);
      var url = imageUrlFor("crust:vs");
      if (src && typeof src.updateImage === "function") {
        src.updateImage({ url: url, coordinates: COORDS });
      } else if (src) {
        removeLayerFromMap("crust:vs");
        addLayerToMap("crust:vs");
      }
    }
    if (hooks && hooks.renderLegend) hooks.renderLegend();
  }

  function syncBar() {
    if (!barEl) return;
    var anyOn = onSet.size > 0;
    var vsVisible = isVisibleKey("crust:vs");
    barEl.hidden = !anyOn && !xsecMode;
    if (depthWrapEl) depthWrapEl.hidden = !vsVisible;
    if (xsecBtn) {
      xsecBtn.classList.toggle("on", xsecMode);
      xsecBtn.setAttribute("aria-pressed", String(xsecMode));
    }
    if (xsecHintEl) xsecHintEl.hidden = !xsecMode;
    if (xsecFinishBtn) xsecFinishBtn.hidden = !(xsecMode && xsecVerts.length >= 2);
    syncCrustFaultVis();
  }

  function setOn(k, on) {
    if (KEYS.indexOf(k) < 0) return;
    if (on) {
      onSet.add(k);
      addLayerToMap(k);
    } else {
      onSet.delete(k);
      removeLayerFromMap(k);
    }
    var btn = document.getElementById(k.replace(":", "-") + "-toggle");
    if (btn) {
      btn.classList.toggle("on", on);
      btn.setAttribute("aria-pressed", String(on));
    }
    if (!onSet.size && xsecMode) stopXsec(true);
    syncBar();
    if (hooks && hooks.sync) hooks.sync();
  }

  function toggle(k) { setOn(k, !onSet.has(k)); }

  function readdAll() {
    onSet.forEach(function (k) { addLayerToMap(k); });
    if (crustFaultsOn && faultData) addCrustFaultLayers();

    if (xsecVerts.length) updateXsecGeo();
  }

  function layersFor(k) {
    if (!map) return [];
    var id = IMG_SRC[k];
    if (!id) return [];
    var out = [];
    if (map.getLayer(id)) out.push(id);
    if (map.getLayer(id + "-pts")) out.push(id + "-pts");
    return out;
  }

  // ---- Legend HTML ----
  function gradBar(colors, ticks, unit, cite, extra, explainKey) {
    var grad = "linear-gradient(90deg," + colors.join(",") + ")";
    var h = '<div class="crust-lg-bar" style="background:' + grad + '"></div>';
    h += '<div class="crust-lg-ticks">';
    ticks.forEach(function (tk) { h += '<span>' + esc(tk) + '</span>'; });
    h += '</div>';
    if (extra) h += extra;
    h += '<div class="crust-lg-cite">' + esc(unit ? unit + " · " : "") + esc(cite) + '</div>';
    if (explainKey) h += explainHtml(explainKey);
    return h;
  }

  function legendHtml(k, solo) {
    var h = solo ? "" : '<div class="lg-map">' + esc(t(TITLE_KEY[k])) + '</div>';
    if (k === "crust:moho") {
      var ptsNote = '<div class="lg-row"><span class="sw point" style="background:#111827"></span><span>' + esc(t("crust.seiscrustPts")) + '</span></div>' +
                    '<div class="lg-row"><span class="sw point" style="background:#dc2626"></span><span>' + esc(t("crust.earsPts")) + '</span></div>';
      h += gradBar(
        ["#f2e6c9", "#c8d6a8", "#6da69e", "#387594", "#244775", "#162447"],
        ["30", "40", "50", "60 km"],
        t("crust.mohoDepth"),
        "CRUST1.0; SeisCRUST; EARS",
        ptsNote,
        "crust.aboutMoho"
      );
    } else if (k === "crust:cov") {
      h += gradBar(
        ["#1f5c63", "#4c8f8c", "#a9c7be", "#e7d8b1", "#d4945a", "#a64538"],
        ["0", "100", "200", "350+ km"],
        t("crust.distToSeis"),
        "SeisCRUST; EARS",
        undefined,
        "crust.aboutCov"
      );
    } else if (k === "crust:sed") {
      h += gradBar(
        ["#f5f1e6", "#e5d2a4", "#cf9954", "#ab5b32", "#5c261c"],
        ["0", "2", "5", "10", "20 km"],
        t("crust.sedThick"),
        "GST-1 (0.125 deg)",
        undefined,
        "crust.aboutSed"
      );
    } else if (k === "crust:vs") {
      h += gradBar(
        ["#7f1d1d", "#b8432e", "#d98254", "#efe5cf", "#8cb3be", "#3e7196", "#1b365d"],
        ["3.0", "3.6", "4.2", "4.75 km/s"],
        t("crust.vsAtDepth", { d: vsDepth }),
        "CSEM Europe 2019 (west of 85E)",
        undefined,
        "crust.aboutVs"
      );
    }
    if (crustFaultsOn && KEYS.filter(isVisibleKey)[0] === k) h += crustFaultsLegendHtml();
    return h;
  }

  function crustFaultsLegendHtml() {
    return '<div class="lg-map">' + esc(t("crust.faultsBtn")) + '</div>' +
      '<div class="lg-row"><span class="sw line" style="background:#1c1917"></span><span>' + esc(t("crust.faultsMajor")) + '</span></div>' +
      '<div class="lg-row"><span class="sw line" style="background:' + NAMED_COLOR + '"></span><span>' + esc(t("crust.faultsNamed")) + '</span></div>';
  }

  // ---- Faults on crust ----
  function loadGz(url) {
    return fetch(url, { credentials: "same-origin" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      var ds = r.body.pipeThrough(new DecompressionStream("gzip"));
      return new Response(ds).json();
    });
  }

  function lineParts(g) {
    if (!g) return [];
    if (g.type === "LineString") return [g.coordinates];
    if (g.type === "MultiLineString") return g.coordinates;
    return [];
  }

  function cleanFaultName(n) {
    n = String(n || "").replace(/\s*\([^)]*\)\s*/g, " ").trim();
    if (!n || /^unnamed/i.test(n)) return "";
    return n;
  }

  function ensureFaultData() {
    if (faultData) return Promise.resolve(faultData);
    if (!faultPromise) {
      faultPromise = Promise.all([
        loadGz("/data/mineral-kz-faults.json.gz").catch(function () { return null; }),
        loadGz("/data/active-faults.json.gz").catch(function () { return null; })
      ]).then(function (res) {
        var major = [], named = [];
        if (res[0] && res[0].features) {
          res[0].features.forEach(function (f) {
            var p = f.properties || {};
            if (/^Major fault/.test(String(p.l || ""))) {
              major.push({ type: "Feature", geometry: f.geometry, properties: { covered: /covered/.test(p.l) ? 1 : 0 } });
            }
          });
        }
        if (res[1] && res[1].features) {
          res[1].features.forEach(function (f) {
            var nm = cleanFaultName((f.properties || {}).n);
            if (nm) named.push({ type: "Feature", geometry: f.geometry, properties: { name: nm, dash: (f.properties || {}).d === 1 ? 1 : 0 } });
          });
        }
        if (!res[0] && !res[1]) { faultPromise = null; return null; }
        faultData = { major: { type: "FeatureCollection", features: major }, named: { type: "FeatureCollection", features: named } };
        return faultData;
      });
    }
    return faultPromise;
  }

  function crustShown() {
    return onSet.size > 0 && anyVisible();
  }

  function addCrustFaultLayers() {
    if (!map || !faultData) return;
    if (!map.getSource(FAULT_MAJOR_SRC)) map.addSource(FAULT_MAJOR_SRC, { type: "geojson", data: faultData.major });
    if (!map.getSource(FAULT_NAMED_SRC)) map.addSource(FAULT_NAMED_SRC, { type: "geojson", data: faultData.named });
    var cap = { "line-cap": "round", "line-join": "round" };
    var band = { "atlas:band": "line" };
    if (!map.getLayer("atlas-crust-faults-major-halo")) {
      map.addLayer({ id: "atlas-crust-faults-major-halo", type: "line", source: FAULT_MAJOR_SRC, layout: cap, metadata: band,
        paint: { "line-color": "#ffffff", "line-opacity": 0.85,
          "line-width": ["interpolate", ["linear"], ["zoom"], 3, 3.2, 8, 5.2] } });
    }
    var majorW = ["interpolate", ["linear"], ["zoom"], 3, 1.5, 8, 3];
    if (!map.getLayer("atlas-crust-faults-major")) {
      map.addLayer({ id: "atlas-crust-faults-major", type: "line", source: FAULT_MAJOR_SRC, layout: cap, metadata: band,
        filter: ["!=", ["get", "covered"], 1],
        paint: { "line-color": "#1c1917", "line-width": majorW } });
    }
    if (!map.getLayer("atlas-crust-faults-major-cov")) {
      map.addLayer({ id: "atlas-crust-faults-major-cov", type: "line", source: FAULT_MAJOR_SRC, layout: cap, metadata: band,
        filter: ["==", ["get", "covered"], 1],
        paint: { "line-color": "#1c1917", "line-width": majorW, "line-dasharray": [2.2, 1.6] } });
    }
    if (!map.getLayer("atlas-crust-faults-named-halo")) {
      map.addLayer({ id: "atlas-crust-faults-named-halo", type: "line", source: FAULT_NAMED_SRC, layout: cap, metadata: band,
        paint: { "line-color": "#ffffff", "line-opacity": 0.9,
          "line-width": ["interpolate", ["linear"], ["zoom"], 3, 4, 8, 6.4] } });
    }
    if (!map.getLayer("atlas-crust-faults-named")) {
      map.addLayer({ id: "atlas-crust-faults-named", type: "line", source: FAULT_NAMED_SRC, layout: cap, metadata: band,
        paint: { "line-color": NAMED_COLOR,
          "line-width": ["interpolate", ["linear"], ["zoom"], 3, 2.2, 8, 4] } });
    }
    if (!map.getLayer("atlas-crust-faults-named-lb")) {
      map.addLayer({ id: "atlas-crust-faults-named-lb", type: "symbol", source: FAULT_NAMED_SRC,
        layout: { "symbol-placement": "line", "text-field": ["get", "name"], "text-font": ["Noto Sans Bold"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 3, 10.5, 8, 13], "text-max-angle": 40, "symbol-spacing": 320 },
        paint: { "text-color": NAMED_COLOR, "text-halo-color": "rgba(255,255,255,0.95)", "text-halo-width": 1.6 } });
    }
    syncCrustFaultVis();
    if (hooks && hooks.order) hooks.order();
  }

  function syncCrustFaultVis() {
    if (!map) return;
    var vis = crustFaultsOn && crustShown() ? "visible" : "none";
    FAULT_LAYERS.forEach(function (id) {
      if (map.getLayer(id)) { try { map.setLayoutProperty(id, "visibility", vis); } catch (e) {} }
    });
  }

  function setCrustFaults(on) {
    crustFaultsOn = !!on;
    if (faultsBtn) {
      faultsBtn.classList.toggle("on", crustFaultsOn);
      faultsBtn.setAttribute("aria-pressed", String(crustFaultsOn));
    }
    if (crustFaultsOn) {
      ensureFaultData().then(function (d) {
        if (!d || !crustFaultsOn) return;
        addCrustFaultLayers();
        if (hooks && hooks.renderLegend) hooks.renderLegend();
        if (xsecPanelEl && !xsecPanelEl.hidden && xsecVerts.length >= 2) renderXsecPanel();
      });
    } else {
      syncCrustFaultVis();
    }
    if (hooks && hooks.renderLegend) hooks.renderLegend();
    if (xsecPanelEl && !xsecPanelEl.hidden && xsecVerts.length >= 2 && gridData) renderXsecPanel();
  }

  // Crossings of the profile with major and named faults.
  function faultCrossings(verts, totalKm) {
    if (!faultData || verts.length < 2) return [];
    var cum = [0];
    for (var i = 1; i < verts.length; i++) cum.push(cum[i - 1] + haversineKm(verts[i - 1][0], verts[i - 1][1], verts[i][0], verts[i][1]));
    var hits = [];
    function scan(fc, named) {
      fc.features.forEach(function (f) {
        lineParts(f.geometry).forEach(function (cs) {
          for (var j = 0; j < cs.length - 1; j++) {
            var c = cs[j], d = cs[j + 1];
            for (var s = 0; s < verts.length - 1; s++) {
              var a = verts[s], b = verts[s + 1];
              var k = Math.cos(((a[1] + b[1]) / 2) * Math.PI / 180);
              var rx = (b[0] - a[0]) * k, ry = b[1] - a[1];
              var sx = (d[0] - c[0]) * k, sy = d[1] - c[1];
              var den = rx * sy - ry * sx;
              if (Math.abs(den) < 1e-12) continue;
              var qx = (c[0] - a[0]) * k, qy = c[1] - a[1];
              var tt = (qx * sy - qy * sx) / den;
              var uu = (qx * ry - qy * rx) / den;
              if (tt < 0 || tt > 1 || uu < 0 || uu > 1) continue;
              var rl = Math.hypot(rx, ry), sl = Math.hypot(sx, sy);
              var sinA = rl > 0 && sl > 0 ? Math.abs(den) / (rl * sl) : 0;
              if (sinA < 0.17) continue; // nearly parallel: crossing position is not reliable
              hits.push({ dist: cum[s] + tt * (cum[s + 1] - cum[s]), name: named ? f.properties.name : "", named: named });
            }
          }
        });
      });
    }
    scan(faultData.major, false);
    scan(faultData.named, true);
    hits.sort(function (x, y) { return x.dist - y.dist; });
    // Merge hits within 12 km along the profile (the same structure mapped in both sources,
    // or several strands of one zone). A named hit gives the group its name and position.
    var out = [], grp = [];
    function flush() {
      if (!grp.length) return;
      var named = grp.filter(function (h) { return h.named; });
      var names = [];
      named.forEach(function (h) { if (names.indexOf(h.name) < 0) names.push(h.name); });
      var pos = named.length ? named : grp;
      var dist = pos.reduce(function (a, h) { return a + h.dist; }, 0) / pos.length;
      out.push({ dist: dist, named: named.length > 0, name: names.join(" / ") });
      grp = [];
    }
    hits.forEach(function (h) {
      if (grp.length && h.dist - grp[grp.length - 1].dist > 12) flush();
      grp.push(h);
    });
    flush();
    return out;
  }

  // ---- Tap Crust Column Popup ----
  function anyVisible() {
    for (var i = 0; i < KEYS.length; i++) {
      if (isVisibleKey(KEYS[i])) return true;
    }
    return false;
  }

  function popupHtml(lngLat) {
    if (!anyVisible() || !gridData) return "";
    var s = samplePoint(lngLat.lng, lngLat.lat, vsDepth);
    if (!s || !s.inKz) return "";
    var near = nearestSeismic(lngLat.lng, lngLat.lat);
    var maxDepth = Math.max(60, Math.ceil(s.moho / 5) * 5 + 5);
    var sedPct = Math.max(0, Math.min(100, (s.sed / maxDepth) * 100));
    var crustPct = Math.max(0, Math.min(100 - sedPct, ((s.moho - s.sed) / maxDepth) * 100));
    var mantlePct = Math.max(0, 100 - sedPct - crustPct);

    var h = '<div class="pp crust-pp">';
    h += '<div class="pp-theme">' + esc(t("crust.columnTitle")) + '</div>';
    // Mini 1D depth column bar
    h += '<div class="crust-col-bar" title="0 to ' + maxDepth + ' km">' +
         '<span class="crust-seg-sed" style="width:' + sedPct.toFixed(1) + '%"></span>' +
         '<span class="crust-seg-cr" style="width:' + crustPct.toFixed(1) + '%"></span>' +
         '<span class="crust-seg-mn" style="width:' + mantlePct.toFixed(1) + '%"></span>' +
         '</div>';
    h += '<div class="crust-col-scale"><span>0 km</span><span>' + esc(t("crust.sedLabel")) + '</span><span>Moho ' + s.moho.toFixed(1) + ' km</span><span>' + maxDepth + ' km</span></div>';

    h += '<div class="pp-kv"><span>' + esc(t("crust.sedRow")) + '</span><b>' + s.sed.toFixed(1) + ' km <small>(GST-1)</small></b></div>';
    h += '<div class="pp-kv"><span>' + esc(t("crust.mohoRow")) + '</span><b>' + s.moho.toFixed(1) + ' km <small>(CRUST1.0 + SeisCRUST/EARS)</small></b></div>';
    if (s.crust1 != null) {
      h += '<div class="pp-kv"><span>' + esc(t("crust.c1Row")) + '</span><b>' + s.crust1.toFixed(1) + ' km <small>(CRUST1.0)</small></b></div>';
    }
    if (s.dmin != null) {
      var nearTxt = Math.round(s.dmin) + " km";
      if (near && near.dist <= 200) {
        nearTxt += " (" + near.props.m.toFixed(1) + " km, " + near.props.s + ")";
      }
      h += '<div class="pp-kv"><span>' + esc(t("crust.nearRow")) + '</span><b>' + esc(nearTxt) + '</b></div>';
    }
    if (s.eastOfCsem) {
      h += '<div class="pp-kv"><span>' + esc(t("crust.vsRow", { d: s.depth })) + '</span><b>' + esc(t("crust.noCsemEast")) + '</b></div>';
    } else if (s.vs != null) {
      h += '<div class="pp-kv"><span>' + esc(t("crust.vsRow", { d: s.depth })) + '</span><b>' + s.vs.toFixed(2) + ' km/s <small>(CSEM 2019)</small></b></div>';
    }
    h += '</div>';
    return h;
  }

  // ---- Interactive Cross-Section Tool ----
  function ensureXsecLayers() {
    if (!map) return;
    if (!map.getSource(XSEC_SRC)) {
      map.addSource(XSEC_SRC, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    }
    if (!map.getSource(XSEC_SRC + "-pts")) {
      map.addSource(XSEC_SRC + "-pts", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    }
    if (!map.getSource(XSEC_SRC + "-hover")) {
      map.addSource(XSEC_SRC + "-hover", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    }
    if (!map.getLayer(XSEC_SRC + "-line")) {
      map.addLayer({
        id: XSEC_SRC + "-line",
        type: "line",
        source: XSEC_SRC,
        metadata: { "atlas:band": "tool" },
        paint: { "line-color": "#1c1917", "line-width": 2.6, "line-dasharray": [3, 2] }
      });
    }
    if (!map.getLayer(XSEC_SRC + "-pts")) {
      map.addLayer({
        id: XSEC_SRC + "-pts",
        type: "circle",
        source: XSEC_SRC + "-pts",
        metadata: { "atlas:band": "tool" },
        paint: { "circle-radius": 4.5, "circle-color": "#ffffff", "circle-stroke-color": "#1c1917", "circle-stroke-width": 2 }
      });
    }
    if (!map.getLayer(XSEC_SRC + "-hover")) {
      map.addLayer({
        id: XSEC_SRC + "-hover",
        type: "circle",
        source: XSEC_SRC + "-hover",
        metadata: { "atlas:band": "tool" },
        paint: { "circle-radius": 6, "circle-color": "#dc2626", "circle-stroke-color": "#ffffff", "circle-stroke-width": 2 }
      });
    }
  }

  function updateXsecGeo() {
    if (!map) return;
    ensureXsecLayers();
    var lineFeat = xsecVerts.length >= 2 ? [{
      type: "Feature",
      geometry: { type: "LineString", coordinates: xsecVerts },
      properties: {}
    }] : [];
    var ptFeats = xsecVerts.map(function (c, i) {
      return { type: "Feature", geometry: { type: "Point", coordinates: c }, properties: { i: i } };
    });
    map.getSource(XSEC_SRC).setData({ type: "FeatureCollection", features: lineFeat });
    map.getSource(XSEC_SRC + "-pts").setData({ type: "FeatureCollection", features: ptFeats });
  }

  function setHoverPt(coord) {
    if (!map || !map.getSource(XSEC_SRC + "-hover")) return;
    var feats = coord ? [{ type: "Feature", geometry: { type: "Point", coordinates: coord }, properties: {} }] : [];
    map.getSource(XSEC_SRC + "-hover").setData({ type: "FeatureCollection", features: feats });
  }

  function startXsec() {
    ensureGrid();
    ensurePts();
    xsecMode = true;
    xsecVerts = [];
    if (xsecPanelEl) xsecPanelEl.hidden = true;
    updateXsecGeo();
    setHoverPt(null);
    if (map && map.getCanvas) map.getCanvas().style.cursor = "crosshair";
    syncBar();
  }

  function stopXsec(clearLine) {
    xsecMode = false;
    if (map && map.getCanvas) map.getCanvas().style.cursor = "";
    if (clearLine) {
      xsecVerts = [];
      xsecSamples = [];
      if (map && map.getSource(XSEC_SRC)) {
        map.getSource(XSEC_SRC).setData({ type: "FeatureCollection", features: [] });
        map.getSource(XSEC_SRC + "-pts").setData({ type: "FeatureCollection", features: [] });
      }
      setHoverPt(null);
      if (xsecPanelEl) xsecPanelEl.hidden = true;
    }
    syncBar();
  }

  function samplePolyline(verts, nSamples) {
    var cum = [0];
    for (var i = 1; i < verts.length; i++) {
      cum.push(cum[i - 1] + haversineKm(verts[i - 1][0], verts[i - 1][1], verts[i][0], verts[i][1]));
    }
    var total = cum[cum.length - 1];
    if (total <= 0) return { total: 0, samples: [] };
    var out = [];
    for (var k = 0; k <= nSamples; k++) {
      var target = (k / nSamples) * total;
      var seg = 0;
      while (seg < cum.length - 2 && cum[seg + 1] < target) seg++;
      var segLen = cum[seg + 1] - cum[seg];
      var frac = segLen > 0 ? (target - cum[seg]) / segLen : 0;
      var lon = verts[seg][0] + frac * (verts[seg + 1][0] - verts[seg][0]);
      var lat = verts[seg][1] + frac * (verts[seg + 1][1] - verts[seg][1]);
      var s = samplePoint(lon, lat, vsDepth);
      out.push({ dist: target, lon: lon, lat: lat, s: s });
    }
    return { total: total, samples: out };
  }

  function projectSeismicOnLine(verts, totalKm) {
    if (!ptsData || !ptsData.features || verts.length < 2) return [];
    var projected = [];
    var cum = [0];
    for (var i = 1; i < verts.length; i++) {
      cum.push(cum[i - 1] + haversineKm(verts[i - 1][0], verts[i - 1][1], verts[i][0], verts[i][1]));
    }
    ptsData.features.forEach(function (f) {
      var p = f.geometry.coordinates;
      var bestPerp = 1e9, bestAlong = 0;
      for (var i = 0; i < verts.length - 1; i++) {
        var a = verts[i], b = verts[i + 1];
        var abx = b[0] - a[0], aby = b[1] - a[1];
        var ab2 = abx * abx + aby * aby;
        var tProj = ab2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * abx + (p[1] - a[1]) * aby) / ab2)) : 0;
        var qx = a[0] + tProj * abx, qy = a[1] + tProj * aby;
        var perp = haversineKm(p[0], p[1], qx, qy);
        if (perp < bestPerp) {
          bestPerp = perp;
          bestAlong = cum[i] + tProj * (cum[i + 1] - cum[i]);
        }
      }
      if (bestPerp <= 60 && bestAlong >= 0 && bestAlong <= totalKm) {
        projected.push({ dist: bestAlong, moho: f.properties.m, src: f.properties.s, perp: bestPerp });
      }
    });
    return projected;
  }

  function renderXsecPanel() {
    if (!xsecPanelEl || xsecVerts.length < 2 || !gridData) return;
    var res = samplePolyline(xsecVerts, 140);
    xsecSamples = res.samples;
    var total = res.total;
    var valid = xsecSamples.filter(function (x) { return x.s != null; });
    if (!valid.length) {
      xsecPanelEl.hidden = false;
      xsecPanelEl.querySelector(".crust-xsec-body").innerHTML = '<div class="crust-xsec-empty">' + esc(t("crust.xsecNoData")) + '</div>';
      var legElEmpty = xsecPanelEl.querySelector(".crust-xsec-legend");
      if (legElEmpty) legElEmpty.innerHTML = "";
      return;
    }

    // Compute fault crossings BEFORE layout so top padding is exact
    xsecFaultHits = crustFaultsOn && faultData ? faultCrossings(xsecVerts, total) : [];

    var W = 680, H = 204, padL = 48, padR = 16, padT = 18, padB = 26;
    var pw = W - padL - padR, ph = H - padT - padB;
    var maxZ = 65;
    function xOf(d) { return padL + (d / total) * pw; }
    function yOf(z) { return padT + (Math.min(maxZ, Math.max(0, z)) / maxZ) * ph; }

    // Build contiguous segments where regional sample is valid
    var segs = [], cur = [];
    xsecSamples.forEach(function (pt) {
      if (pt.s) cur.push(pt);
      else if (cur.length) { segs.push(cur); cur = []; }
    });
    if (cur.length) segs.push(cur);

    var svgParts = [];
    svgParts.push('<svg viewBox="0 0 ' + W + ' ' + H + '" class="crust-xsec-svg" role="img" aria-label="' + esc(t("crust.xsecTitle")) + '">');
    // Plot background
    svgParts.push('<rect x="' + padL + '" y="' + padT + '" width="' + pw + '" height="' + ph + '" fill="#fafaf9"/>');

    // Geological layers
    segs.forEach(function (seg) {
      if (seg.length < 2) return;
      var mTop = seg.map(function (p) { return xOf(p.dist).toFixed(1) + "," + yOf(p.s.moho).toFixed(1); });
      var mBot = seg.slice().reverse().map(function (p) { return xOf(p.dist).toFixed(1) + "," + yOf(maxZ).toFixed(1); });
      // Upper mantle (Moho to maxZ)
      svgParts.push('<polygon points="' + mTop.concat(mBot).join(" ") + '" fill="#94a3b8" fill-opacity="0.42"/>');

      // Crystalline crust (sediment base to Moho)
      var cTop = seg.map(function (p) { return xOf(p.dist).toFixed(1) + "," + yOf(p.s.sed).toFixed(1); });
      var cBot = seg.slice().reverse().map(function (p) { return xOf(p.dist).toFixed(1) + "," + yOf(p.s.moho).toFixed(1); });
      svgParts.push('<polygon points="' + cTop.concat(cBot).join(" ") + '" fill="#cbd5e1" fill-opacity="0.62"/>');

      // Sediments (0 to sed)
      var sTop = seg.map(function (p) { return xOf(p.dist).toFixed(1) + "," + yOf(0).toFixed(1); });
      var sBot = seg.slice().reverse().map(function (p) { return xOf(p.dist).toFixed(1) + "," + yOf(p.s.sed).toFixed(1); });
      svgParts.push('<polygon points="' + sTop.concat(sBot).join(" ") + '" fill="#d49a5a" fill-opacity="0.86"/>');
    });

    // Subtle depth grid lines on top of fills for crisp readability
    [10, 20, 30, 40, 50, 60].forEach(function (z) {
      var y = yOf(z).toFixed(1);
      svgParts.push('<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="#57534e" stroke-opacity="0.14" stroke-width="1"/>');
    });

    // Kazakhstan border crossings along profile (subtle marker only if line crosses border)
    for (var bi = 1; bi < xsecSamples.length; bi++) {
      var prev = xsecSamples[bi - 1], curr = xsecSamples[bi];
      if (prev.s && curr.s && prev.s.inKz !== curr.s.inKz) {
        var bx = xOf((prev.dist + curr.dist) * 0.5).toFixed(1);
        svgParts.push('<line x1="' + bx + '" y1="' + padT + '" x2="' + bx + '" y2="' + (H - padB) + '" stroke="#78716c" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="2,3"/>');
        svgParts.push('<text x="' + (Number(bx) + 3).toFixed(1) + '" y="' + (H - padB - 4) + '" font-size="8.5" fill="#57534e">' + esc(t("crust.kzBorder")) + '</text>');
      }
    }

    // Horizon curves on top of gridlines
    segs.forEach(function (seg) {
      if (seg.length < 2) return;
      var mTop = seg.map(function (p) { return xOf(p.dist).toFixed(1) + "," + yOf(p.s.moho).toFixed(1); });
      var cTop = seg.map(function (p) { return xOf(p.dist).toFixed(1) + "," + yOf(p.s.sed).toFixed(1); });
      var c1Pts = seg.map(function (p) { return xOf(p.dist).toFixed(1) + "," + yOf(p.s.crust1).toFixed(1); }).join(" ");
      svgParts.push('<polyline points="' + cTop.join(" ") + '" fill="none" stroke="#92400e" stroke-width="1.2"/>');
      svgParts.push('<polyline points="' + c1Pts + '" fill="none" stroke="#475569" stroke-width="1.2" stroke-dasharray="4,3"/>');
      svgParts.push('<polyline points="' + mTop.join(" ") + '" fill="none" stroke="#0f172a" stroke-width="2.2"/>');
    });

    // Plot frame border
    svgParts.push('<rect x="' + padL + '" y="' + padT + '" width="' + pw + '" height="' + ph + '" fill="none" stroke="#d6d3d1" stroke-width="1"/>');

    // Y-axis ticks & rotated label
    [0, 10, 20, 30, 40, 50, 60].forEach(function (z) {
      var y = yOf(z).toFixed(1);
      svgParts.push('<line x1="' + (padL - 3) + '" y1="' + y + '" x2="' + padL + '" y2="' + y + '" stroke="#a8a29e" stroke-width="1"/>');
      svgParts.push('<text x="' + (padL - 6) + '" y="' + (Number(y) + 3.2) + '" text-anchor="end" font-size="9.5" fill="#57534e">' + z + '</text>');
    });
    svgParts.push('<text x="13" y="' + (padT + ph * 0.5).toFixed(1) + '" text-anchor="middle" font-size="9.5" font-weight="600" fill="#57534e" transform="rotate(-90 13 ' + (padT + ph * 0.5).toFixed(1) + ')">' + esc(t("crust.xsecDepthAxis")) + '</text>');

    // X-axis distance ticks
    for (var ti = 0; ti <= 4; ti++) {
      var dk = (ti / 4) * total;
      var tx = xOf(dk).toFixed(1);
      svgParts.push('<line x1="' + tx + '" y1="' + (H - padB) + '" x2="' + tx + '" y2="' + (H - padB + 3) + '" stroke="#a8a29e" stroke-width="1"/>');
      svgParts.push('<text x="' + tx + '" y="' + (H - 8) + '" text-anchor="' + (ti === 0 ? "start" : ti === 4 ? "end" : "middle") + '" font-size="9.5" fill="#57534e">' + Math.round(dk) + ' km</text>');
    }

    // Surface fault crossings: crisp pins at 0 km surface ONLY (never vertical lines through crust/Moho)
    xsecFaultHits.forEach(function (fh) {
      var fx = xOf(fh.dist).toFixed(1);
      var col = fh.named ? NAMED_COLOR : "#1c1917";
      svgParts.push('<line x1="' + fx + '" y1="' + padT + '" x2="' + fx + '" y2="' + (padT + 6) + '" stroke="' + col + '" stroke-width="' + (fh.named ? 1.5 : 1.1) + '"/>');
      svgParts.push('<path d="M' + (Number(fx) - 4).toFixed(1) + ' ' + (padT - 8) + ' L' + (Number(fx) + 4).toFixed(1) + ' ' + (padT - 8) + ' L' + fx + ' ' + (padT - 1) + ' Z" fill="' + col + '"/>');
    });

    // Projected seismic points within 60 km
    var proj = projectSeismicOnLine(xsecVerts, total);
    proj.forEach(function (pp) {
      var px = xOf(pp.dist).toFixed(1), py = yOf(pp.moho).toFixed(1);
      svgParts.push('<circle cx="' + px + '" cy="' + py + '" r="3.2" fill="' + (pp.src === "EARS" ? "#dc2626" : "#111827") + '" stroke="#ffffff" stroke-width="1"/>');
    });

    // Hover crosshair line
    svgParts.push('<line class="crust-xsec-cursor" x1="0" y1="' + padT + '" x2="0" y2="' + (H - padB) + '" stroke="#dc2626" stroke-width="1.2" style="display:none"/>');
    svgParts.push('</svg>');

    var body = xsecPanelEl.querySelector(".crust-xsec-body");
    body.innerHTML = svgParts.join("");
    xsecPanelEl.querySelector(".crust-xsec-meta").textContent = Math.round(total) + " km";

    // Compact inline legend for all plotted elements
    var legEl = xsecPanelEl.querySelector(".crust-xsec-legend");
    if (legEl) {
      var lh =
        '<span><i class="sw-box" style="background:#d49a5a"></i>' + esc(t("crust.xsecSedShort")) + '</span>' +
        '<span><i class="sw-box" style="background:#cbd5e1"></i>' + esc(t("crust.xsecCrustShort")) + '</span>' +
        '<span><i class="sw-box" style="background:#94a3b8"></i>' + esc(t("crust.xsecMantleShort")) + '</span>' +
        '<span><i class="sw-ln" style="border-top:2px solid #0f172a"></i>' + esc(t("crust.xsecMohoShort")) + '</span>' +
        '<span><i class="sw-ln" style="border-top:1.5px dashed #475569"></i>' + esc(t("crust.xsecC1Short")) + '</span>' +
        '<span><i class="sw-dot" style="background:#111827"></i>SeisCRUST</span>' +
        '<span><i class="sw-dot" style="background:#dc2626"></i>EARS</span>';
      if (crustFaultsOn && faultData) {
        lh += '<span><i class="sw-tri"></i>' + esc(t("crust.xsecFaultPin")) + '</span>';
      }
      legEl.innerHTML = lh;
    }

    xsecPanelEl.querySelector(".crust-xsec-readout").textContent = t("crust.xsecHoverHint");
    renderXsecFaultList();
    xsecPanelEl.hidden = false;

    var svg = body.querySelector("svg");
    var cursorLine = body.querySelector(".crust-xsec-cursor");
    var readout = xsecPanelEl.querySelector(".crust-xsec-readout");
    svg.addEventListener("mousemove", function (ev) {
      var rect = svg.getBoundingClientRect();
      var relX = ((ev.clientX - rect.left) / rect.width) * W;
      var frac = Math.max(0, Math.min(1, (relX - padL) / pw));
      var idx = Math.round(frac * (xsecSamples.length - 1));
      var pt = xsecSamples[idx];
      if (!pt) return;
      var sx = xOf(pt.dist);
      cursorLine.setAttribute("x1", sx.toFixed(1));
      cursorLine.setAttribute("x2", sx.toFixed(1));
      cursorLine.style.display = "";
      setHoverPt([pt.lon, pt.lat]);
      if (pt.s) {
        var vsTxt = pt.s.eastOfCsem ? "no CSEM (>85E)" : (pt.s.vs != null ? "Vs(" + pt.s.depth + "km) " + pt.s.vs.toFixed(2) + " km/s" : "");
        var nearFault = "";
        for (var fi = 0; fi < xsecFaultHits.length; fi++) {
          if (Math.abs(xsecFaultHits[fi].dist - pt.dist) <= 14) {
            nearFault = " · " + (xsecFaultHits[fi].named ? xsecFaultHits[fi].name : t("crust.faultsMajorShort"));
            break;
          }
        }
        readout.textContent = Math.round(pt.dist) + " km · Sed " + pt.s.sed.toFixed(1) + " km · Moho " + pt.s.moho.toFixed(1) + " km (CRUST1.0 " + pt.s.crust1.toFixed(1) + " km)" + (vsTxt ? " · " + vsTxt : "") + nearFault;
      } else {
        readout.textContent = Math.round(pt.dist) + " km · " + t("crust.outsideKz");
      }
    });
    svg.addEventListener("mouseleave", function () {
      cursorLine.style.display = "none";
      setHoverPt(null);
    });
  }

  function renderXsecFaultList() {
    if (!xsecPanelEl) return;
    var el = xsecPanelEl.querySelector(".crust-xsec-faults");
    if (!el) return;
    if (!crustFaultsOn || !faultData) { el.hidden = true; el.innerHTML = ""; return; }
    var h = '<span class="crust-xsec-faults-lbl">' + esc(t("crust.xsecFaults")) + '</span> ';
    if (!xsecFaultHits.length) {
      h += '<span class="crust-xsec-fault-none">' + esc(t("crust.xsecNoFaults")) + '</span>';
    } else {
      // Group duplicate crossings of the same fault name while preserving first-seen order
      var groups = [], byKey = {};
      xsecFaultHits.forEach(function (fh) {
        var label = fh.named ? fh.name : t("crust.faultsMajorShort");
        var key = (fh.named ? "N:" : "M:") + label;
        if (!byKey[key]) {
          byKey[key] = { named: fh.named, label: label, dists: [] };
          groups.push(byKey[key]);
        }
        byKey[key].dists.push(Math.round(fh.dist));
      });
      groups.forEach(function (g) {
        h += '<span class="crust-xsec-fault' + (g.named ? " named" : "") + '"><i></i>' +
          esc(g.label) + ' <small>(' + g.dists.join(", ") + ' km)</small></span>';
      });
    }
    el.innerHTML = h;
    el.hidden = false;
  }

  function xsecStamp() {
    var d = new Date();
    function p2(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + "-" + p2(d.getHours()) + p2(d.getMinutes());
  }

  function fmtCoordShort(lat, lon) {
    return Math.abs(lat).toFixed(2) + (lat >= 0 ? "N" : "S") + ", " + Math.abs(lon).toFixed(2) + (lon >= 0 ? "E" : "W");
  }

  function xsecGroupedFaults() {
    var groups = [], byKey = {};
    xsecFaultHits.forEach(function (fh) {
      var label = fh.named ? fh.name : t("crust.faultsMajorShort");
      var key = (fh.named ? "N:" : "M:") + label;
      if (!byKey[key]) {
        byKey[key] = { named: fh.named, label: label, dists: [] };
        groups.push(byKey[key]);
      }
      byKey[key].dists.push(Math.round(fh.dist));
    });
    return groups;
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      a.remove();
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function csvCell(v) {
    var s = v == null ? "" : String(v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function buildXsecCsv() {
    if (!xsecSamples.length || xsecVerts.length < 2) return null;
    var total = xsecSamples[xsecSamples.length - 1].dist;
    var a = xsecVerts[0], b = xsecVerts[xsecVerts.length - 1];
    var lines = [];
    lines.push(csvCell(t("crust.xsecTitle")));
    lines.push([csvCell(t("profile.totalLength")), total.toFixed(2) + " km"].join(","));
    lines.push([csvCell(t("profile.start")), csvCell(fmtCoordShort(a[1], a[0]))].join(","));
    lines.push([csvCell(t("profile.end")), csvCell(fmtCoordShort(b[1], b[0]))].join(","));
    lines.push([csvCell(t("profile.source")), csvCell("kzgeology.com (CRUST1.0, SeisCRUST, EARS, GST-1, CSEM Europe 2019)")].join(","));
    if (crustFaultsOn && xsecFaultHits.length) {
      lines.push("");
      lines.push([csvCell(t("crust.xsecFaults")), "distance_km"].join(","));
      xsecGroupedFaults().forEach(function (g) {
        lines.push([csvCell(g.label), csvCell(g.dists.join("; "))].join(","));
      });
    }
    lines.push("");
    lines.push(["distance_km", "lat", "lon", "in_kz", "sediment_km", "moho_fused_km", "moho_crust1_km", "vs_km_s", "vs_depth_km"].join(","));
    xsecSamples.forEach(function (pt) {
      var s = pt.s;
      lines.push([
        pt.dist.toFixed(2),
        pt.lat.toFixed(5),
        pt.lon.toFixed(5),
        s ? (s.inKz ? "1" : "0") : "",
        s ? s.sed.toFixed(2) : "",
        s ? s.moho.toFixed(2) : "",
        s && s.crust1 != null ? s.crust1.toFixed(2) : "",
        s && s.vs != null ? s.vs.toFixed(3) : "",
        s ? String(s.depth) : ""
      ].join(","));
    });
    return new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  }

  function buildExportSvgString() {
    var bodySvg = xsecPanelEl && xsecPanelEl.querySelector(".crust-xsec-body svg");
    if (!bodySvg || !xsecSamples.length || xsecVerts.length < 2) return null;
    var total = xsecSamples[xsecSamples.length - 1].dist;
    var a = xsecVerts[0], b = xsecVerts[xsecVerts.length - 1];
    var groups = (crustFaultsOn && faultData) ? xsecGroupedFaults() : [];

    var W = 740;
    var headerH = 44;
    var chartH = 204;
    var legendH = 28;
    // Wrap fault text into lines of ~96 chars
    var faultLines = [];
    if (crustFaultsOn && faultData) {
      var fStr = t("crust.xsecFaults") + " " + (groups.length
        ? groups.map(function (g) { return g.label + " (" + g.dists.join(", ") + " km)"; }).join("  |  ")
        : t("crust.xsecNoFaults"));
      var words = fStr.split(" "), cur = "";
      words.forEach(function (w) {
        if ((cur + " " + w).trim().length > 102 && cur) { faultLines.push(cur); cur = w; }
        else cur = (cur + " " + w).trim();
      });
      if (cur) faultLines.push(cur);
    }
    var faultH = faultLines.length ? (faultLines.length * 15 + 8) : 0;
    var footerH = 24;
    var H = headerH + chartH + legendH + faultH + footerH + 14;

    var innerChart = bodySvg.innerHTML.replace(/<line class="crust-xsec-cursor"[^/]*\/>/, "");
    var parts = [];
    parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">');
    parts.push('<style>text{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;}</style>');
    parts.push('<rect width="' + W + '" height="' + H + '" fill="#ffffff"/>');
    // Header
    parts.push('<text x="24" y="25" font-size="14" font-weight="700" fill="#1c1917">' + esc(t("crust.xsecTitle")) + '</text>');
    parts.push('<text x="' + (W - 24) + '" y="25" text-anchor="end" font-size="11" fill="#57534e">' +
      Math.round(total) + ' km  ·  ' + esc(fmtCoordShort(a[1], a[0])) + ' -> ' + esc(fmtCoordShort(b[1], b[0])) + '</text>');
    parts.push('<line x1="24" y1="36" x2="' + (W - 24) + '" y2="36" stroke="#e7e5e4" stroke-width="1"/>');

    // Embedded chart shifted nicely
    parts.push('<g transform="translate(24,' + headerH + ') scale(' + ((W - 48) / 680).toFixed(4) + ')">' + innerChart + '</g>');

    // Legend row
    var ly = headerH + chartH + 14;
    var lx = 24;
    function addBox(col, lbl) {
      parts.push('<rect x="' + lx + '" y="' + (ly - 8) + '" width="10" height="10" rx="2" fill="' + col + '" stroke="#d6d3d1" stroke-width="0.8"/>');
      parts.push('<text x="' + (lx + 14) + '" y="' + (ly + 1) + '" font-size="10.5" fill="#44403c">' + esc(lbl) + '</text>');
      lx += 22 + lbl.length * 5.8;
    }
    function addLine(col, dash, lbl) {
      parts.push('<line x1="' + lx + '" y1="' + (ly - 3) + '" x2="' + (lx + 14) + '" y2="' + (ly - 3) + '" stroke="' + col + '" stroke-width="' + (dash ? 1.4 : 2) + '"' + (dash ? ' stroke-dasharray="3,2"' : '') + '/>');
      parts.push('<text x="' + (lx + 18) + '" y="' + (ly + 1) + '" font-size="10.5" fill="#44403c">' + esc(lbl) + '</text>');
      lx += 26 + lbl.length * 5.8;
    }
    function addDot(col, lbl) {
      parts.push('<circle cx="' + (lx + 4) + '" cy="' + (ly - 3) + '" r="3.2" fill="' + col + '"/>');
      parts.push('<text x="' + (lx + 11) + '" y="' + (ly + 1) + '" font-size="10.5" fill="#44403c">' + esc(lbl) + '</text>');
      lx += 19 + lbl.length * 5.8;
    }
    addBox("#d49a5a", t("crust.xsecSedShort"));
    addBox("#cbd5e1", t("crust.xsecCrustShort"));
    addBox("#94a3b8", t("crust.xsecMantleShort"));
    addLine("#0f172a", false, t("crust.xsecMohoShort"));
    addLine("#475569", true, t("crust.xsecC1Short"));
    addDot("#111827", "SeisCRUST");
    addDot("#dc2626", "EARS");
    if (crustFaultsOn && faultData) {
      parts.push('<path d="M' + lx + ' ' + (ly - 6) + ' L' + (lx + 8) + ' ' + (ly - 6) + ' L' + (lx + 4) + ' ' + (ly + 1) + ' Z" fill="#7e22ce"/>');
      parts.push('<text x="' + (lx + 12) + '" y="' + (ly + 1) + '" font-size="10.5" fill="#44403c">' + esc(t("crust.xsecFaultPin")) + '</text>');
    }

    // Surface fault crossings text
    var fy = ly + 20;
    faultLines.forEach(function (ln, i) {
      parts.push('<text x="24" y="' + (fy + i * 15) + '" font-size="10.5" fill="#44403c">' + esc(ln) + '</text>');
    });

    // Source credit footer
    parts.push('<line x1="24" y1="' + (H - 26) + '" x2="' + (W - 24) + '" y2="' + (H - 26) + '" stroke="#e7e5e4" stroke-width="1"/>');
    parts.push('<text x="24" y="' + (H - 11) + '" font-size="9.5" fill="#78716c">kzgeology.com  ·  CRUST1.0, SeisCRUST, EARS, GST-1, CSEM Europe 2019</text>');
    parts.push('</svg>');
    return { svg: parts.join(""), width: W, height: H };
  }

  function exportXsec(fmt) {
    var base = "kzgeology-crust-section-" + xsecStamp();
    if (fmt === "csv") {
      var blob = buildXsecCsv();
      if (blob) downloadBlob(blob, base + ".csv");
      return;
    }
    var exp = buildExportSvgString();
    if (!exp) return;
    if (fmt === "svg") {
      downloadBlob(new Blob([exp.svg], { type: "image/svg+xml;charset=utf-8" }), base + ".svg");
      return;
    }
    if (fmt === "png") {
      var scale = 2;
      var img = new Image();
      var svgBlob = new Blob([exp.svg], { type: "image/svg+xml;charset=utf-8" });
      var url = URL.createObjectURL(svgBlob);
      img.onload = function () {
        var cv = document.createElement("canvas");
        cv.width = exp.width * scale;
        cv.height = exp.height * scale;
        var cx = cv.getContext("2d");
        cx.fillStyle = "#ffffff";
        cx.fillRect(0, 0, cv.width, cv.height);
        cx.scale(scale, scale);
        cx.drawImage(img, 0, 0, exp.width, exp.height);
        URL.revokeObjectURL(url);
        cv.toBlob(function (pngBlob) {
          if (pngBlob) downloadBlob(pngBlob, base + ".png");
        }, "image/png");
      };
      img.onerror = function () { URL.revokeObjectURL(url); };
      img.src = url;
    }
  }

  function finishXsec() {
    if (xsecVerts.length < 2) { stopXsec(true); return; }
    xsecMode = false;
    if (map && map.getCanvas) map.getCanvas().style.cursor = "";
    syncBar();
    Promise.all([ensureGrid(), crustFaultsOn ? ensureFaultData() : null]).then(function () { renderXsecPanel(); });
  }

  function onMapClick(e) {
    if (!xsecMode) return false;
    xsecVerts.push([e.lngLat.lng, e.lngLat.lat]);
    updateXsecGeo();
    syncBar();
    return true;
  }

  function onMapDblClick(e) {
    if (!xsecMode) return false;
    if (e && e.preventDefault) e.preventDefault();
    finishXsec();
    return true;
  }

  // ---- Build floating UI inside .wrap ----
  function buildUi() {
    if (barEl) return;
    var host = document.querySelector(".wrap") || document.body;

    barEl = document.createElement("div");
    barEl.id = "crust-bar";
    barEl.className = "crust-bar";
    barEl.hidden = true;
    barEl.innerHTML =
      '<div class="crust-depth-wrap" id="crust-depth-wrap" hidden>' +
        '<div class="crust-depth-head">' +
          '<span class="crust-depth-lbl" data-crust-i18n="crust.depthLabel">' + esc(t("crust.depthLabel")) + '</span>' +
          '<strong class="crust-depth-val" id="crust-depth-val">' + vsDepth + ' ' + esc(t("unit.km")) + '</strong>' +
        '</div>' +
        '<input type="range" id="crust-depth-inp" class="crust-depth-inp" min="0" max="80" step="10" value="' + vsDepth + '" aria-label="Depth (km)">' +
        '<div class="crust-depth-ticks"><span>0</span><span>20</span><span>40</span><span>60</span><span>80 km</span></div>' +
        '<div class="crust-depth-note" data-crust-i18n="crust.csemNote">' + esc(t("crust.csemNote")) + '</div>' +
      '</div>' +
      '<div class="crust-bar-actions">' +
        '<button type="button" id="crust-faults-btn" class="crust-xsec-btn crust-faults-btn" aria-pressed="false" data-crust-i18n="crust.faultsBtn">' + esc(t("crust.faultsBtn")) + '</button>' +
        '<button type="button" id="crust-xsec-btn" class="crust-xsec-btn" aria-pressed="false" data-crust-i18n="crust.xsecBtn">' + esc(t("crust.xsecBtn")) + '</button>' +
        '<button type="button" id="crust-xsec-finish" class="crust-xsec-finish" hidden data-crust-i18n="crust.xsecFinish">' + esc(t("crust.xsecFinish")) + '</button>' +
        '<span id="crust-xsec-hint" class="crust-xsec-hint" hidden data-crust-i18n="crust.xsecHint">' + esc(t("crust.xsecHint")) + '</span>' +
      '</div>';
    host.appendChild(barEl);

    depthWrapEl = document.getElementById("crust-depth-wrap");
    depthInp = document.getElementById("crust-depth-inp");
    depthValEl = document.getElementById("crust-depth-val");
    xsecBtn = document.getElementById("crust-xsec-btn");
    xsecFinishBtn = document.getElementById("crust-xsec-finish");
    xsecHintEl = document.getElementById("crust-xsec-hint");
    faultsBtn = document.getElementById("crust-faults-btn");
    if (faultsBtn) faultsBtn.addEventListener("click", function () { setCrustFaults(!crustFaultsOn); });

    depthInp.addEventListener("input", function () { setDepth(depthInp.value); });
    xsecBtn.addEventListener("click", function () {
      if (xsecMode) stopXsec(true);
      else startXsec();
    });
    xsecFinishBtn.addEventListener("click", function () { finishXsec(); });

    // Cross-section result drawer
    xsecPanelEl = document.createElement("div");
    xsecPanelEl.id = "crust-xsec-panel";
    xsecPanelEl.className = "crust-xsec-panel";
    xsecPanelEl.hidden = true;
    xsecPanelEl.innerHTML =
      '<div class="crust-xsec-head">' +
        '<strong data-crust-i18n="crust.xsecTitle">' + esc(t("crust.xsecTitle")) + '</strong>' +
        '<span class="crust-xsec-meta"></span>' +
        '<div class="crust-xsec-actions">' +
          '<button type="button" id="crust-xsec-dl" class="profile-dl crust-xsec-dl" aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(t("profile.download")) + '" title="' + esc(t("profile.download")) + '">' + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M8 11.5 12 15.5l4-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 19.2h14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>' + '</button>' +
          '<div id="crust-xsec-dl-menu" class="profile-dl-menu" role="menu" hidden>' +
            '<button type="button" role="menuitem" data-fmt="png" data-crust-i18n="profile.png">' + esc(t("profile.png")) + '</button>' +
            '<button type="button" role="menuitem" data-fmt="svg">SVG</button>' +
            '<button type="button" role="menuitem" data-fmt="csv" data-crust-i18n="profile.csv">' + esc(t("profile.csv")) + '</button>' +
          '</div>' +
          '<button type="button" class="crust-xsec-close" aria-label="Close">×</button>' +
        '</div>' +
      '</div>' +
      '<div class="crust-xsec-body"></div>' +
      '<div class="crust-xsec-legend"></div>' +
      '<div class="crust-xsec-faults" hidden></div>' +
      '<div class="crust-xsec-readout"></div>';
    host.appendChild(xsecPanelEl);

    xsecPanelEl.querySelector(".crust-xsec-close").addEventListener("click", function () {
      stopXsec(true);
    });

    var dlBtn = xsecPanelEl.querySelector("#crust-xsec-dl");
    var dlMenu = xsecPanelEl.querySelector("#crust-xsec-dl-menu");
    var dlActions = xsecPanelEl.querySelector(".crust-xsec-actions");
    function closeDlMenu() {
      if (!dlMenu || !dlBtn) return;
      dlMenu.hidden = true;
      dlBtn.setAttribute("aria-expanded", "false");
    }
    if (dlBtn && dlMenu) {
      dlBtn.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        var next = dlMenu.hidden;
        dlMenu.hidden = !next;
        dlBtn.setAttribute("aria-expanded", String(next));
      });
      dlMenu.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var b = ev.target.closest("button[data-fmt]");
        if (!b) return;
        closeDlMenu();
        exportXsec(b.getAttribute("data-fmt"));
      });
      document.addEventListener("click", function (ev) {
        if (dlActions && !dlActions.contains(ev.target)) closeDlMenu();
      });
      document.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape") closeDlMenu();
      });
    }

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && xsecMode) stopXsec(true);
    });
  }


  // ---- Short explanations for crust layers and tools (info buttons) ----
  var EXPLAIN_LAYER = {
    "crust:moho": { btn: "crust-moho-toggle", key: "crust.aboutMoho" },
    "crust:cov":  { btn: "crust-cov-toggle",  key: "crust.aboutCov" },
    "crust:sed":  { btn: "crust-sed-toggle",  key: "crust.aboutSed" },
    "crust:vs":   { btn: "crust-vs-toggle",   key: "crust.aboutVs" }
  };
  var explainOpen = {};
  var explainSeq = 0;

  function injectExplainCss() {
    if (document.getElementById("crust-explain-css")) return;
    var css =
      ".crust-lg-info{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;margin:2px 0 0 6px;padding:0;border:1px solid #d6d3d1;border-radius:999px;background:#fff;color:#78716c;font:inherit;line-height:1;vertical-align:middle;cursor:pointer;flex:0 0 auto;transition:background .12s,color .12s,border-color .12s;-webkit-tap-highlight-color:transparent}" +
      ".crust-lg-info:hover{background:#f5f5f4;color:#1c1917;border-color:#a8a29e}" +
      ".crust-lg-info[aria-expanded=\"true\"]{background:#1c1917;color:#fff;border-color:#1c1917}" +
      ".crust-lg-info:focus{outline:none}.crust-lg-info:focus-visible{outline:2px solid #1c1917;outline-offset:1px}" +
      ".crust-lg-explain{display:flex;align-items:flex-start;gap:4px}" +
      ".crust-lg-explain .crust-lg-cite{flex:1;min-width:0}" +
      ".crust-lg-note{margin:4px 0 2px;padding:4px 8px;border-left:2px solid #d6d3d1;color:#57534e;font-size:11px;line-height:1.45;background:#f5f5f4;border-radius:0 6px 6px 0}" +
      ".crust-lg-note[hidden]{display:none}" +
      ".crust-xsec-info{margin:0 0 0 auto}" +
      ".crust-xsec-note{margin:0 0 6px;padding:5px 9px;border-left:2px solid #d6d3d1;color:#57534e;font-size:11.5px;line-height:1.45;background:#f5f5f4;border-radius:0 6px 6px 0}" +
      ".crust-xsec-note[hidden]{display:none}";
    var st = document.createElement("style");
    st.id = "crust-explain-css";
    st.textContent = css;
    document.head.appendChild(st);
  }

  function infoButtonHtml(cls, key, labelKey, targetId) {
    var open = !!explainOpen[key];
    var label = t(labelKey) + ": " + t(key === "crust.aboutTap" ? "crust.tapName" : key === "crust.aboutXsec" ? "crust.xsecBtn" : labelForExplain(key));
    return '<button type="button" class="' + cls + '" data-crust-explain="' + key + '" aria-expanded="' + open + '" aria-controls="' + targetId + '" aria-label="' + esc(label) + '" title="' + esc(t(labelKey)) + '"><svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="4.4" r="1.15" fill="currentColor"/><path d="M8 7.2v4.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>';
  }
  function labelForExplain(key) {
    for (var k in EXPLAIN_LAYER) if (EXPLAIN_LAYER[k].key === key) return t(TITLE_KEY[k]);
    return "";
  }

  function explainHtml(key) {
    var id = "crust-lg-note-" + (explainSeq++);
    return '<span class="crust-lg-explain-slot" hidden></span>' +
      '<div class="crust-lg-note" id="' + id + '" data-crust-explain-body="' + key + '"' + (explainOpen[key] ? "" : " hidden") + '>' + esc(t(key)) + '</div>';
  }

  function setExplain(key, open) {
    explainOpen[key] = open;
    document.querySelectorAll('[data-crust-explain="' + key + '"]').forEach(function (b) {
      b.setAttribute("aria-expanded", String(open));
    });
    document.querySelectorAll('[data-crust-explain-body="' + key + '"]').forEach(function (n) {
      n.hidden = !open;
    });
  }

  function onExplainClick(ev) {
    var b = ev.target.closest("[data-crust-explain]");
    if (!b) return;
    ev.preventDefault();
    ev.stopPropagation();
    var key = b.getAttribute("data-crust-explain");
    setExplain(key, !explainOpen[key]);
  }

  function decorateLegend() {
    var body = document.getElementById("legend-body");
    if (!body) return;
    body.querySelectorAll(".crust-lg-explain-slot").forEach(function (slot) {
      var cite = slot.previousElementSibling;
      var note = slot.nextElementSibling;
      if (!cite || !note || !cite.classList.contains("crust-lg-cite")) { slot.remove(); return; }
      var key = note.getAttribute("data-crust-explain-body");
      var wrap = document.createElement("div");
      wrap.className = "crust-lg-explain";
      cite.parentNode.insertBefore(wrap, cite);
      wrap.appendChild(cite);
      wrap.insertAdjacentHTML("beforeend", infoButtonHtml("crust-lg-info", key, "crust.aboutLayer", note.id));
      slot.remove();
    });
  }

  function buildListInfo() {
    var last = null;
    KEYS.forEach(function (k) {
      var info = EXPLAIN_LAYER[k];
      var btn = document.getElementById(info.btn);
      if (!btn || btn.parentNode.classList.contains("crust-info-row")) return;
      var block = btn.closest(".layer-block") || btn.parentNode;
      var row = document.createElement("div");
      row.className = "crust-info-row";
      btn.parentNode.insertBefore(row, btn);
      row.appendChild(btn);
      var id = "crust-note-" + SHORT[k];
      row.insertAdjacentHTML("beforeend", infoButtonHtml("crust-info-btn", info.key, "crust.aboutLayer", id));
      var note = document.createElement("div");
      note.className = "crust-explain";
      note.id = id;
      note.setAttribute("data-crust-explain-body", info.key);
      note.hidden = !explainOpen[info.key];
      note.textContent = t(info.key);
      block.appendChild(note);
      last = block;
    });
    if (last && !document.getElementById("crust-tools-info")) {
      var tools = document.createElement("div");
      tools.id = "crust-tools-info";
      tools.className = "layer-block crust-tools";
      var h = '<div class="crust-tools-head" data-crust-explain-label="crust.toolsLabel">' + esc(t("crust.toolsLabel")) + '</div>';
      [["crust.aboutTap", "crust.tapName", "tap"], ["crust.aboutXsec", "crust.xsecBtn", "xsec"]].forEach(function (it) {
        h += '<div class="crust-info-row"><span class="crust-tool-name" data-crust-explain-label="' + it[1] + '">' + esc(t(it[1])) + '</span>' +
          infoButtonHtml("crust-info-btn", it[0], "crust.aboutTool", "crust-note-" + it[2]) + '</div>' +
          '<div class="crust-explain" id="crust-note-' + it[2] + '" data-crust-explain-body="' + it[0] + '" hidden>' + esc(t(it[0])) + '</div>';
      });
      tools.innerHTML = h;
      last.parentNode.insertBefore(tools, last.nextSibling);
    }
  }

  function decorateXsec() {
    if (!xsecPanelEl || xsecPanelEl.querySelector(".crust-xsec-info")) return;
    var head = xsecPanelEl.querySelector(".crust-xsec-head");
    var actions = xsecPanelEl.querySelector(".crust-xsec-actions");
    var dl = actions && actions.querySelector("#crust-xsec-dl");
    if (!head || !actions) return;
    var tmp = document.createElement("span");
    tmp.innerHTML = infoButtonHtml("crust-lg-info crust-xsec-info", "crust.aboutXsec", "crust.aboutTool", "crust-xsec-note");
    actions.insertBefore(tmp.firstChild, dl || actions.firstChild);
    var note = document.createElement("div");
    note.className = "crust-xsec-note";
    note.id = "crust-xsec-note";
    note.setAttribute("data-crust-explain-body", "crust.aboutXsec");
    note.hidden = !explainOpen["crust.aboutXsec"];
    note.textContent = t("crust.aboutXsec");
    head.after(note);
  }

  function refreshExplainI18n() {
    document.querySelectorAll("[data-crust-explain-body]").forEach(function (n) {
      n.textContent = t(n.getAttribute("data-crust-explain-body"));
    });
    document.querySelectorAll("[data-crust-explain-label]").forEach(function (n) {
      n.textContent = t(n.getAttribute("data-crust-explain-label"));
    });
    document.querySelectorAll("[data-crust-explain]").forEach(function (b) {
      var key = b.getAttribute("data-crust-explain");
      var tool = key === "crust.aboutTap" || key === "crust.aboutXsec";
      var name = key === "crust.aboutTap" ? t("crust.tapName") : key === "crust.aboutXsec" ? t("crust.xsecBtn") : labelForExplain(key);
      var label = t(tool ? "crust.aboutTool" : "crust.aboutLayer") + ": " + name;
      b.setAttribute("aria-label", label);
      b.setAttribute("title", t(tool ? "crust.aboutTool" : "crust.aboutLayer"));
      b.setAttribute("aria-expanded", String(!!explainOpen[key]));
    });
  }

  function refreshI18n() {
    refreshExplainI18n();
    decorateLegend();
    if (!barEl) return;
    barEl.querySelectorAll("[data-crust-i18n]").forEach(function (el) {
      el.textContent = t(el.getAttribute("data-crust-i18n"));
    });
    if (xsecPanelEl) {
      xsecPanelEl.querySelectorAll("[data-crust-i18n]").forEach(function (el) {
        el.textContent = t(el.getAttribute("data-crust-i18n"));
      });
      var dl = xsecPanelEl.querySelector("#crust-xsec-dl");
      if (dl) { dl.title = t("profile.download"); dl.setAttribute("aria-label", t("profile.download")); }
    }
    if (depthValEl) depthValEl.textContent = vsDepth + " " + t("unit.km");
    if (xsecPanelEl && !xsecPanelEl.hidden && xsecVerts.length >= 2 && gridData) renderXsecPanel();
    else renderXsecFaultList();
  }

  function init(m, h) {
    map = m;
    hooks = h || {};
    buildUi();
    injectExplainCss();
    decorateXsec();
    document.addEventListener("click", onExplainClick);
    syncBar();
  }

  window.atlasCrust = {
    KEYS: KEYS,
    SHORT: SHORT,
    BBOX: BBOX,
    init: init,
    isKey: function (k) { return KEYS.indexOf(k) >= 0; },
    isOn: function (k) { return onSet.has(k); },
    setOn: setOn,
    toggle: toggle,
    readdAll: readdAll,
    layersFor: layersFor,
    titleFor: function (k) { return t(TITLE_KEY[k] || k); },
    swatchFor: function (k) { return SWATCH[k] || { c: "#2a788e", g: "" }; },
    legendHtml: function (k, solo) { var h = legendHtml(k, solo); setTimeout(decorateLegend, 0); return h; },
    popupHtml: popupHtml,
    syncBar: syncBar,
    setDepth: setDepth,
    getDepth: function () { return vsDepth; },
    onMapClick: onMapClick,
    onMapDblClick: onMapDblClick,
    isDrawing: function () { return xsecMode; },
    refreshI18n: refreshI18n,
    setFaultsOn: setCrustFaults,
    faultsOn: function () { return crustFaultsOn; },
    activeShorts: function () {
      var out = [];
      KEYS.forEach(function (k) { if (onSet.has(k)) out.push(SHORT[k]); });
      return out;
    },
    applyShorts: function (arr) {
      if (!Array.isArray(arr)) return;
      KEYS.forEach(function (k) {
        if (arr.indexOf(SHORT[k]) >= 0) setOn(k, true);
      });
    }
  };
})();
