/* Public "Observations" field-photo layer. Markers, viewer cards, and the
   shared add-place flow that submits PENDING records to /__obs/upload.
   No looping or pulsing animation. */
(function (global) {
  "use strict";

  // Okabe-Ito / Tol categorical colours: bright, not earth-toned, colour-blind friendlier.
  var TYPES = {
    outcrop: "#0072B2",
    pit: "#E69F00",
    ore: "#D55E00",
    waste: "#6E6E6E",
    fault: "#CC79A7",
    contact: "#009E73",
    fold: "#56B4E9",
    core: "#332288",
    other: "#1A1A1A"
  };
  var TYPE_SHAPE = {
    outcrop: "triangle", pit: "square", ore: "diamond", waste: "invtriangle",
    fault: "strike", contact: "circle", fold: "chevron", core: "bar", other: "cross"
  };
  var ST = ' fill="{c}" stroke="#fff" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/>';
  var SHAPE_PATH = {
    circle: '<circle cx="12" cy="12" r="7.4"' + ST,
    square: '<rect x="5" y="5" width="14" height="14" rx="1.6"' + ST,
    diamond: '<path d="M12 3.5 20.5 12 12 20.5 3.5 12Z"' + ST,
    triangle: '<path d="M12 4.2 19.9 18.8H4.1Z"' + ST,
    invtriangle: '<path d="M12 19.8 19.9 5.2H4.1Z"' + ST,
    chevron: '<path d="M3.8 18.8 12 5 20.2 18.8h-4.3L12 11.2 8.1 18.8Z"' + ST,
    strike: '<path d="M4 9.1h16a1.25 1.25 0 0 1 0 3.6h-6.3V18.7a1.25 1.25 0 0 1-3.4 0v-6H4a1.25 1.25 0 0 1 0-3.6Z"' + ST,
    bar: '<rect x="8.1" y="3.8" width="7.8" height="16.4" rx="3.9"' + ST,
    cross: '<path d="M9.2 3.8h5.6v5.4H20v5.6h-5.2V20.2H9.2v-5.4H4V9.2h5.2Z"' + ST
  };
  function iconInner(typ) {
    var shape = TYPE_SHAPE[typ] || "cross";
    var color = TYPES[typ] || TYPES.other;
    return (SHAPE_PATH[shape] || SHAPE_PATH.cross).split("{c}").join(color);
  }
  function iconSvg(typ) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + iconInner(typ) + "</svg>";
  }
  var CAMERA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7.5h3.2l1.5-2.5h6.6l1.5 2.5H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.2" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>';
  var SHARE_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="18" cy="5.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="6" cy="12" r="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="18" cy="18.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8.2 10.6 15.6 6.8M8.2 13.4l7.4 3.8" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>';
  var CHECK_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.6v10.8c0 .8.9 1.3 1.6.9l8.1-5.4c.6-.4.6-1.4 0-1.8l-8.1-5.4c-.7-.4-1.6.1-1.6.9z" fill="currentColor"/></svg>';

  var SRC = "atlas-ov-observations";
  var CL = "atlas-ov-observations-cl";
  var CL_COUNT = "atlas-ov-observations-cl-count";
  var SYM = "atlas-ov-observations";
  var BADGE = "atlas-ov-observations-badge";
  var THUMB = "atlas-ov-observations-thumb";
  var THUMB_LABEL = "atlas-ov-observations-thumb-label";
  var ALL_LAYERS = [CL_COUNT, CL, SYM, BADGE, THUMB, THUMB_LABEL];

  var MAX_PHOTOS = 20;
  var MAX_PHOTO_BYTES = 60 * 1024 * 1024;
  var MAX_VIDEOS = 2;
  var MAX_VIDEO_BYTES = 80 * 1024 * 1024;

  function initAtlasObs(map, opts) {
    var t = opts.t || function (k) { return k; };
    var esc = opts.esc || function (s) { return String(s); };
    var onUpdate = opts.onUpdate || function () {};
    function capOf(ph) {
      return ph && ph.cap != null ? String(ph.cap) : "";
    }
    function hasAnyCap(photos) {
      return (photos || []).some(function (ph) { return capOf(ph).trim(); });
    }
    // Auto-translated text: show it in the site language, keep the original one tap away.
    var showOrig = {};
    function curLang() {
      return global.atlasI18n && global.atlasI18n.lang ? global.atlasI18n.lang() : "en";
    }
    function trText(orig, tr, id) {
      orig = orig == null ? "" : String(orig);
      var l = curLang();
      var v = !showOrig[id] && tr && typeof tr[l] === "string" && tr[l].trim() ? tr[l] : orig;
      return { text: v, changed: !showOrig[id] && v !== orig, translatable: !!(tr && typeof tr[l] === "string" && tr[l].trim() && tr[l] !== orig) };
    }
    function setLabel(p) {
      var l = curLang();
      var n = (p.n_i18n && typeof p.n_i18n[l] === "string" && p.n_i18n[l].trim()) ? p.n_i18n[l] : (p.n == null ? "" : String(p.n));
      if (n.length > 28) n = n.slice(0, 27) + "\u2026";
      p.nm = n;
    }
    function fullName(p) {
      var l = curLang();
      return (p.n_i18n && typeof p.n_i18n[l] === "string" && p.n_i18n[l].trim()) ? p.n_i18n[l] : (p.n == null ? "" : String(p.n));
    }
    function featTexts(p) {
      var id = p.id;
      var n = trText(p.n, p.n_i18n, id), o = trText(p.obs, p.obs_i18n, id), i = trText(p.interp, p.interp_i18n, id);
      var hasTr = n.translatable || o.translatable || i.translatable;
      (p.photos || []).forEach(function (ph) { if (trText(ph.cap, ph.cap_i18n, id).translatable) hasTr = true; });
      (p.videos || []).forEach(function (v) { if (trText(v.cap, v.cap_i18n, id).translatable) hasTr = true; });
      return { n: n.text, obs: o.text, interp: i.text, hasTr: hasTr };
    }
    function trNoteHtml(id, hasTr) {
      if (!hasTr) return "";
      return '<span class="obs-tr-note">' + esc(t("obs.autoTranslated")) + '</span>' +
        '<button type="button" class="obs-tr-btn" data-obs-orig="' + esc(id) + '">' + esc(showOrig[id] ? t("obs.showTranslation") : t("obs.showOriginal")) + "</button>";
    }

    var on = false;
    var built = false;
    var data = { type: "FeatureCollection", features: [] };
    var dataLoaded = false;
    var hiddenTypes = new Set();
    var dataLoading = null;
    var btn = null;
    var iconsReady = null;
    var pickMode = false;
    var openIds = [];
    var viewer = null;
    var sheet = null;
    var draft = null;
    var step = 0;
    var widgetId = null;
    var videoJob = null;
    var videoToast = null;
    var uploadActive = 0;
    var pickingHint = null;
    var lightbox = null;
    var lbPhotos = [];
    var lbId = "";
    var lbIdx = 0;
    var lbScale = 1, lbTx = 0, lbTy = 0;
    var lbPointers = {}, lbPinch = null, lbLastTap = 0;

    var cacheBust = String(Date.now());

    function isOn() { return on; }

    // ---- toolbar ----------------------------------------------------------
    function buildToolbar() {
      if (btn) return;
      btn = document.createElement("button");
      btn.type = "button";
      btn.id = "obs-btn";
      btn.className = "measure-btn";
      btn.setAttribute("aria-pressed", "false");
      btn.setAttribute("aria-label", t("tool.observations"));
      btn.title = t("tool.observations");
      btn.innerHTML = CAMERA_SVG;
      if (global.atlasPlaceTool) global.atlasPlaceTool(btn);
    }

    function syncBtn() {
      if (!btn) return;
      btn.setAttribute("aria-pressed", String(on));
      btn.title = t("tool.observations");
      btn.setAttribute("aria-label", t("tool.observations"));
    }

    function relabel() {
      syncBtn();
      renderViewer();
      if (sheet && draft) renderStep();
    }

    // ---- data -------------------------------------------------------------
    function ensureData() {
      if (dataLoaded) return Promise.resolve(data);
      if (dataLoading) return dataLoading;
      dataLoading = fetch("/data/observations.json?v=" + cacheBust, { credentials: "same-origin" })
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function (j) {
          var fc = j && Array.isArray(j.features) ? j : { type: "FeatureCollection", features: [] };
          (fc.features || []).forEach(function (f) {
            var p = (f.properties = f.properties || {});
            p.ph = Array.isArray(p.photos) ? p.photos.length : 0;
            setLabel(p);
          });
          data = fc; dataLoaded = true; return data;
        })
        .catch(function () {
          data = { type: "FeatureCollection", features: [] }; dataLoaded = true; return data;
        });
      return dataLoading;
    }

    function putImage(id, img) {
      try { if (map.hasImage(id)) map.removeImage(id); } catch (e) {}
      try { map.addImage(id, img, { pixelRatio: 2 }); } catch (e) {}
    }
    function ensureIcons() {
      if (iconsReady) return iconsReady;
      var jobs = Object.keys(TYPE_SHAPE).map(function (type) {
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24">' + iconInner(type) + "</svg>";
        var url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
        return new Promise(function (resolve) {
          var img = new Image();
          img.onload = function () { putImage("obs-" + type, img); resolve(); };
          img.onerror = function () { resolve(); };
          img.src = url;
        });
      });
      iconsReady = Promise.all(jobs);
      return iconsReady;
    }

    // ---- thumbnails -------------------------------------------------------
    function addCanvasImage(id, canvas) {
      if (typeof createImageBitmap === "function") {
        createImageBitmap(canvas).then(function (bmp) { if (!map.hasImage(id)) map.addImage(id, bmp); }).catch(function () {});
      } else {
        try {
          var ctx = canvas.getContext("2d");
          var imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          if (!map.hasImage(id)) map.addImage(id, imageData);
        } catch (e) {}
      }
    }
    function thumbLoaded(f, img) {
      var id = "obs-thumb-" + f.properties.id;
      if (map.hasImage(id)) { f.properties.thumb = id; refreshSource(); return; }
      var s = 56;
      var canvas = document.createElement("canvas");
      canvas.width = s; canvas.height = s;
      var ctx = canvas.getContext("2d");
      ctx.save();
      ctx.beginPath(); ctx.arc(s / 2, s / 2, s / 2 - 2, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(img, 0, 0, s, s);
      ctx.restore();
      ctx.beginPath(); ctx.arc(s / 2, s / 2, s / 2 - 2, 0, Math.PI * 2);
      ctx.lineWidth = 2; ctx.strokeStyle = "rgba(250,250,249,0.92)"; ctx.stroke();
      addCanvasImage(id, canvas);
      f.properties.thumb = id;
      refreshSource();
    }
    function loadThumb(f, src) {
      var img = new Image();
      img.onload = function () { thumbLoaded(f, img); };
      img.onerror = function () {
        var p = f.properties || {};
        var full = p.photos && p.photos[0] && p.photos[0].src;
        if (full && full !== src) {
          var img2 = new Image();
          img2.onload = function () { thumbLoaded(f, img2); };
          img2.onerror = function () {};
          img2.src = full;
        }
      };
      img.src = src;
    }
    function ensureThumbs() {
      (data.features || []).forEach(function (f) {
        var p = f.properties || {};
        if (!p.ph || p.thumb) return;
        var src = p.th || (p.photos && p.photos[0] && p.photos[0].src);
        if (!src) return;
        loadThumb(f, src);
      });
    }
    function filteredData() {
      var feats = (data.features || []).filter(function (f) {
        var p = f.properties || {};
        var typ = p.typ && TYPES[p.typ] ? p.typ : "other";
        return !hiddenTypes.has(typ);
      });
      return { type: "FeatureCollection", features: feats };
    }
    function refreshSource() {
      var src = map.getSource(SRC);
      if (src) src.setData(filteredData());
    }

    // ---- layers -----------------------------------------------------------
    function addLayer(spec) {
      if (map.getLayer(spec.id)) return;
      spec.metadata = { "atlas:band": "point" };
      map.addLayer(spec);
    }
    function buildLayers() {
      if (!map.getSource(SRC)) {
        map.addSource(SRC, {
          type: "geojson", data: filteredData(), cluster: true, clusterRadius: 50, clusterMinPoints: 2, clusterMaxZoom: 14
        });
      }
      addLayer({ id: CL, type: "circle", source: SRC, filter: ["has", "point_count"],
        paint: { "circle-color": "#334155", "circle-radius": ["step", ["get", "point_count"], 11, 10, 15, 100, 19],
          "circle-stroke-color": "#fafaf9", "circle-stroke-width": 1.2 } });
      addLayer({ id: CL_COUNT, type: "symbol", source: SRC, filter: ["has", "point_count"],
        layout: { "text-field": ["get", "point_count_abbreviated"], "text-size": 11, "text-font": ["Noto Sans Bold"], "text-allow-overlap": true },
        paint: { "text-color": "#fafaf9" } });
      addLayer({ id: SYM, type: "symbol", source: SRC,
        filter: ["all", ["!", ["has", "point_count"]], ["any", ["<", ["zoom"], 14], ["!", ["has", "thumb"]]]],
        layout: { "icon-image": ["match", ["get", "typ"],
          "outcrop", "obs-outcrop", "pit", "obs-pit", "ore", "obs-ore", "waste", "obs-waste",
          "fault", "obs-fault", "contact", "obs-contact", "fold", "obs-fold", "core", "obs-core",
          "obs-other"],
          "icon-size": 0.55, "icon-allow-overlap": true, "icon-ignore-placement": true } });
      addLayer({ id: BADGE, type: "symbol", source: SRC, minzoom: 7,
        filter: ["all", ["!", ["has", "point_count"]], ["any", ["<", ["zoom"], 14], ["!", ["has", "thumb"]]]],
        layout: { "text-field": ["get", "nm"], "text-size": 11, "text-font": ["Noto Sans Bold"],
          "text-anchor": "top", "text-offset": [0, 0.9], "text-max-width": 8, "text-optional": true,
          "text-allow-overlap": false, "text-ignore-placement": false, "text-padding": 2 },
        paint: { "text-color": "#1c1917", "text-halo-color": "#fafaf9", "text-halo-width": 1.5 } });
      addLayer({ id: THUMB, type: "symbol", source: SRC, minzoom: 14,
        filter: ["all", ["!", ["has", "point_count"]], ["has", "thumb"]],
        layout: { "icon-image": ["get", "thumb"], "icon-size": 0.46, "icon-allow-overlap": true, "icon-ignore-placement": true } });
      addLayer({ id: THUMB_LABEL, type: "symbol", source: SRC, minzoom: 14,
        filter: ["all", ["!", ["has", "point_count"]], ["has", "thumb"]],
        layout: { "text-field": ["get", "nm"], "text-size": 11, "text-font": ["Noto Sans Bold"],
          "text-anchor": "top", "text-offset": [0, 1.5], "text-max-width": 8, "text-optional": true,
          "text-allow-overlap": false, "text-ignore-placement": false, "text-padding": 2 },
        paint: { "text-color": "#1c1917", "text-halo-color": "#fafaf9", "text-halo-width": 1.5 } });
      applyZoom();
      built = true;
    }
    function removeLayers() {
      ALL_LAYERS.forEach(function (id) { if (map.getLayer(id)) map.removeLayer(id); });
      if (map.getSource(SRC)) map.removeSource(SRC);
      built = false;
    }
    function applyZoom() {
      if (on && map.getZoom() >= 14) ensureThumbs();
    }

    // ---- set/toggle -------------------------------------------------------
    map.on("style.load", function () {
      iconsReady = null;
      if (!on) return;
      built = false;
      ensureIcons().then(function () { if (on) buildLayers(); });
    });

    function setOn(v) {
      v = !!v;
      if (v === on && built) return;
      on = v;
      syncBtn();
      if (!v) {
        removeLayers();
        openIds = [];
        closeLightbox();
        renderViewer();
        emitChange();
        onUpdate();
        return;
      }
      ensureIcons().then(function () {
        if (!on) return;
        ensureData().then(function () {
          if (!on) return;
          buildLayers();
          onUpdate();
        });
      });
    }
    function toggle() { setOn(!on); }

    // ---- click / long-press ----------------------------------------------
    function otherToolActive() {
      return (global.atlasMeasure && global.atlasMeasure.active && global.atlasMeasure.active()) ||
        (global.atlasProfile && global.atlasProfile.active && global.atlasProfile.active()) ||
        (global.atlasSketch && global.atlasSketch.active && global.atlasSketch.active()) ||
        (global.atlasCompare && global.atlasCompare.active && global.atlasCompare.active());
    }
    function click(e) {
      if (Date.now() < suppressClickUntil) return true;
      if (pickMode) {
        pickMode = false;
        hidePickingHint();
        if (draft) {
          draft.lat = e.lngLat.lat; draft.lon = e.lngLat.lng; draft.locSource = "map";
          renderStep();
          showSheet();
        }
        return true;
      }
      if (!on || !built) return false;
      var feats = map.queryRenderedFeatures(e.point, { layers: [SYM, THUMB, BADGE, CL, CL_COUNT] });
      if (!feats.length) { closeAllCards(); return false; }
      var f = feats[0], p = f.properties || {};
      if (p.cluster) {
        var src = map.getSource(SRC);
        var center = (f.geometry && f.geometry.coordinates) || e.lngLat;
        var go = function (z) { if (z != null) map.easeTo({ center: center, zoom: z }); };
        if (src && src.getClusterExpansionZoom) {
          var z = src.getClusterExpansionZoom(p.cluster_id, function (err, zoom) { if (!err) go(zoom); });
          if (z && typeof z.then === "function") z.then(go);
          else if (typeof z === "number") go(z);
        } else {
          map.easeTo({ center: center, zoom: Math.min((map.getZoom() || 0) + 2, 16) });
        }
        return true;
      }
      if (p.id) { openCard(String(p.id)); return true; }
      return false;
    }

    var longTimer = null;
    var suppressClickUntil = 0;
    function attachLongPress() {
      var canvas = map.getCanvas();
      function down(ev) {
        if (!on || pickMode || otherToolActive()) return;
        if (ev.button != null && ev.button !== 0) return;
        clearLong();
        var rect = canvas.getBoundingClientRect();
        var x0 = ev.clientX, y0 = ev.clientY;
        longTimer = setTimeout(function () {
          longTimer = null;
          suppressClickUntil = Date.now() + 800;
          var pt = map.unproject([x0 - rect.left, y0 - rect.top]);
          openAdd({ lat: pt.lat, lng: pt.lng });
        }, 550);
        function move(mv) {
          if (Math.hypot(mv.clientX - x0, mv.clientY - y0) > 8) clearLong();
        }
        canvas.addEventListener("pointermove", move);
        function up() {
          canvas.removeEventListener("pointermove", move);
          canvas.removeEventListener("pointerup", up);
          canvas.removeEventListener("pointercancel", up);
          clearLong();
        }
        canvas.addEventListener("pointerup", up);
        canvas.addEventListener("pointercancel", up);
      }
      function clearLong() { if (longTimer) { clearTimeout(longTimer); longTimer = null; } }
      canvas.addEventListener("pointerdown", down);
    }

    // ---- viewer cards -----------------------------------------------------
    function featureById(id) {
      return (data.features || []).find(function (f) { return f.properties && String(f.properties.id) === String(id); });
    }
    function emitChange() {
      try { global.dispatchEvent(new CustomEvent("atlas-obs-change")); } catch (e) {}
    }
    function openCard(id) {
      if (openIds.length === 1 && openIds[0] === id && viewer && !viewer.hidden) return;
      openIds = [id];
      renderViewer();
      emitChange();
    }
    function closeCard(id) {
      openIds = openIds.filter(function (x) { return x !== id; });
      closeLightbox();
      renderViewer();
      emitChange();
    }
    function closeAllCards() {
      if (!openIds.length) return;
      openIds = [];
      closeLightbox();
      renderViewer();
      emitChange();
    }
    function currentId() {
      return openIds.length === 1 ? openIds[0] : "";
    }
    function focus(id) {
      id = String(id);
      ensureData().then(function () {
        var f = featureById(id);
        if (!f || !f.geometry) return;
        var g = f.geometry;
        var coords = null;
        if (g.type === "Point") coords = g.coordinates;
        else if (g.type === "MultiPoint" && g.coordinates.length) coords = g.coordinates[0];
        if (!coords) return;
        map.flyTo({ center: coords, zoom: Math.max(map.getZoom() || 0, 12), duration: 1200 });
        openCard(id);
      });
    }
    function search(q) {
      q = String(q || "").trim().toLowerCase();
      if (!q) return [];
      var out = [];
      (data.features || []).forEach(function (f) {
        var p = f.properties || {};
        var names = [p.n];
        var n18 = p.n_i18n || {};
        ["en", "kk", "ru"].forEach(function (l) { if (typeof n18[l] === "string") names.push(n18[l]); });
        var hit = names.some(function (s) { return s != null && String(s).toLowerCase().indexOf(q) >= 0; });
        if (!hit) return;
        out.push({ id: String(p.id), name: fullName(p), type: t("obs.type." + (p.typ && TYPES[p.typ] ? p.typ : "other")) });
      });
      return out.slice(0, 10);
    }
    function toggleType(typ) {
      if (hiddenTypes.has(typ)) hiddenTypes.delete(typ); else hiddenTypes.add(typ);
      refreshSource();
      if (opts.onFilter) opts.onFilter();
    }
    function ensureViewer() {
      if (viewer) return viewer;
      viewer = document.createElement("div");
      viewer.id = "obs-viewer";
      viewer.className = "obs-viewer";
      (document.querySelector(".wrap") || document.body).appendChild(viewer);
      return viewer;
    }
    function cardHtml(f) {
      var p = f.properties || {};
      var photos = Array.isArray(p.photos) ? p.photos : [];
      var videos = Array.isArray(p.videos) ? p.videos : [];
      var date = "";
      try { date = new Date(p.at).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }); } catch (e) { date = String(p.at || ""); }
      var tx = featTexts(p);
      var media = [];
      photos.forEach(function (ph, i) { media.push({ type: "photo", src: ph.src, pi: i }); });
      videos.forEach(function (v, i) { media.push({ type: "video", src: v.src, vi: i, cap: v.cap, cap_i18n: v.cap_i18n }); });
      var hasMedia = media.length > 0;
      var slidesHtml = media.map(function (m, i) {
        if (m.type === "photo") {
          return '<img class="obs-slide obs-slide-img' + (i === 0 ? " on" : "") + '" data-media="' + i + '" src="' + esc(m.src) + '" alt="" draggable="false">';
        }
        var capT = trText(m.cap, m.cap_i18n, p.id);
        return '<div class="obs-slide obs-slide-video' + (i === 0 ? " on" : "") + '" data-media="' + i + '">' +
          '<div class="obs-vstage">' +
          '<video class="obs-slide-video-el" controls playsinline webkit-playsinline preload="metadata" src="' + esc(m.src) + '"></video>' +
          '<button type="button" class="obs-play" aria-label="Play" title="Play">' + PLAY_SVG + "</button>" +
          "</div>" +
          (capT.text.trim() ? '<div class="obs-vcap" data-vcap="' + m.vi + '">' + esc(capT.text) + "</div>" : "") +
          "</div>";
      }).join("");
      var arrows = media.length > 1
        ? '<button type="button" class="obs-prev" data-obs-prev aria-label="' + esc(t("obs.back")) + '">&lsaquo;</button>' +
          '<button type="button" class="obs-next" data-obs-next aria-label="' + esc(t("obs.next")) + '">&rsaquo;</button>'
        : "";
      var dots = media.length > 1 ? media.map(function (m, i) {
        return '<span class="obs-dot' + (i === 0 ? " on" : "") + (m.type === "video" ? " obs-dot-video" : "") + '" data-dot="' + i + '"></span>';
      }).join("") : "";
      return '<div class="obs-card" role="dialog" data-id="' + esc(p.id) + '">' +
        '<div class="obs-head"><h2 class="obs-name">' + esc(tx.n) + "</h2>" +
        '<button type="button" class="obs-x obs-share" data-obs-share aria-label="' + esc(t("obs.share")) + '" title="' + esc(t("obs.share")) + '">' + SHARE_SVG + "</button>" +
        '<button type="button" class="obs-x" data-obs-close aria-label="' + esc(t("obs.close")) + '">&times;</button></div>' +
        '<div class="obs-body"><div class="obs-photo' + (hasMedia ? "" : " none") + '">' +
        slidesHtml +
        arrows +
        (dots ? '<div class="obs-dots">' + dots + "</div>" : "") +
        (hasAnyCap(photos) ? '<button type="button" class="obs-cap-hint" data-i18n-title="obs.captionsHint" data-i18n-aria="obs.captionsHint" title="Captions in full screen" aria-label="Captions in full screen">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M5 6.5h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-6.2L8 20.5v-3H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z"/></svg></button>' : "") +
        "</div>" +
        '<p class="obs-by"><span data-i18n="obs.addedBy"></span> ' + esc(p.by || "") + '<span class="obs-dotsep">&middot;</span>' + esc(date) + '<span class="obs-trbox">' + trNoteHtml(p.id, tx.hasTr) + "</span></p>" +
        '<div class="obs-sec"><h3 data-i18n="obs.step3"></h3><p class="obs-obs">' + esc(tx.obs) + "</p></div>" +
        (p.interp ? '<div class="obs-sec obs-interp"><h3 data-i18n="obs.step4"></h3><p class="obs-interp-text">' + esc(tx.interp) + "</p></div>" : "") +
        "</div></div>";
    }
    function pauseVideos(root) {
      if (!root || !root.querySelectorAll) return;
      root.querySelectorAll("video").forEach(function (v) { try { v.pause(); } catch (e) {} });
    }
    function renderViewer() {
      var el = ensureViewer();
      pauseVideos(el);
      if (!openIds.length) { el.hidden = true; el.innerHTML = ""; return; }
      var html = openIds.map(function (id) {
        var f = featureById(id);
        return f ? cardHtml(f) : "";
      }).join("");
      el.innerHTML = html;
      el.hidden = false;
      if (global.atlasI18n && global.atlasI18n.apply) global.atlasI18n.apply(el);
      el.querySelectorAll(".obs-card").forEach(bindPhotoSwipe);
    }
    var shareTimer = null;
    function buildShareUrl(id) {
      var params = new URLSearchParams(location.hash.replace(/^#/, ""));
      params.set("obs", id);
      return location.origin + location.pathname + location.search + "#" + params.toString();
    }
    function copyText(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
      return new Promise(function (resolve, reject) {
        try {
          var ta = document.createElement("textarea");
          ta.value = text;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.left = "-9999px";
          document.body.appendChild(ta);
          ta.select();
          ta.setSelectionRange(0, text.length);
          var ok = document.execCommand("copy");
          document.body.removeChild(ta);
          if (ok) resolve(); else reject(new Error("copy failed"));
        } catch (e) { reject(e); }
      });
    }
    function shareObs(btn) {
      var card = btn.closest(".obs-card");
      var id = card ? card.getAttribute("data-id") : "";
      var f = id ? featureById(id) : null;
      if (!f) return;
      var url = buildShareUrl(id);
      function done() {
        btn.innerHTML = CHECK_SVG;
        if (shareTimer) clearTimeout(shareTimer);
        shareTimer = setTimeout(function () { btn.innerHTML = SHARE_SVG; shareTimer = null; }, 1500);
      }
      copyText(url).then(done, function () {});
    }
    function toggleOrig(id) {
      showOrig[id] = !showOrig[id];
      var f = featureById(id);
      if (!f) return;
      var tx = featTexts(f.properties || {});
      if (viewer) {
        var card = viewer.querySelector('.obs-card[data-id="' + id + '"]');
        if (card) {
          var setT = function (sel, v) { var el = card.querySelector(sel); if (el) el.textContent = v; };
          setT(".obs-name", tx.n); setT(".obs-obs", tx.obs); setT(".obs-interp-text", tx.interp);
          card.querySelectorAll("[data-vcap]").forEach(function (el) {
            var vi = Number(el.getAttribute("data-vcap"));
            var v = (f.properties.videos || [])[vi];
            if (v) el.textContent = trText(v.cap, v.cap_i18n, id).text;
          });
          var box = card.querySelector(".obs-trbox");
          if (box) box.innerHTML = trNoteHtml(id, tx.hasTr);
        }
      }
      if (lightbox && !lightbox.hidden && lbId === id) lbRender();
    }
    if (global.atlasI18n && global.atlasI18n.onChange) {
      global.atlasI18n.onChange(function () {
        (data.features || []).forEach(function (f) { setLabel(f.properties || {}); });
        refreshSource();
        if (openIds.length) renderViewer();
        if (lightbox && !lightbox.hidden) lbRender();
      });
    }
    function bindPhotoSwipe(card) {
      var f = featureById(card.getAttribute("data-id"));
      if (!f) return;
      var photos = (f.properties && f.properties.photos) || [];
      var videos = (f.properties && f.properties.videos) || [];
      var media = [];
      photos.forEach(function (ph, i) { media.push({ type: "photo", pi: i, src: ph.src }); });
      videos.forEach(function (v, i) { media.push({ type: "video", vi: i, src: v.src }); });
      var slides = card.querySelectorAll(".obs-slide");
      if (!media.length || !slides.length) return;
      var idx = 0, swiped = false;
      var zone = card.querySelector(".obs-photo");
      var hint = card.querySelector(".obs-cap-hint");

      function pauseOthers() {
        card.querySelectorAll(".obs-slide-video video").forEach(function (v) {
          var s = v.closest(".obs-slide");
          if (!s || !s.classList.contains("on")) { try { v.pause(); } catch (e) {} }
        });
      }
      function show(i) {
        idx = (i + media.length) % media.length;
        card.querySelectorAll(".obs-slide").forEach(function (el, j) { el.classList.toggle("on", j === idx); });
        card.querySelectorAll(".obs-dot").forEach(function (d, j) { d.classList.toggle("on", j === idx); });
        if (hint) hint.hidden = media[idx].type !== "photo";
        if (zone) zone.classList.toggle("video-on", media[idx].type === "video");
        pauseOthers();
      }
      function next() { show(idx + 1); }
      function prev() { show(idx - 1); }
      if (hint) hint.hidden = media[0].type !== "photo";
      if (zone) zone.classList.toggle("video-on", media[0].type === "video");
      if (media.length >= 2) {
        card.querySelector("[data-obs-next]") && card.querySelector("[data-obs-next]").addEventListener("click", next);
        card.querySelector("[data-obs-prev]") && card.querySelector("[data-obs-prev]").addEventListener("click", prev);
        card.querySelectorAll(".obs-dot").forEach(function (d) {
          d.addEventListener("click", function () { show(Number(d.getAttribute("data-dot"))); });
        });
        var startX = null, startY = null;
        if (zone) {
          zone.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; startY = e.touches[0].clientY; }, { passive: true });
          zone.addEventListener("touchend", function (e) {
            if (startX == null) return;
            var dx = e.changedTouches[0].clientX - startX, dy = e.changedTouches[0].clientY - startY;
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { swiped = true; dx > 0 ? prev() : next(); }
            startX = null; startY = null;
          }, { passive: true });
        }
      }
      card.querySelectorAll(".obs-slide-img").forEach(function (imgEl) {
        imgEl.addEventListener("click", function () {
          if (swiped) { swiped = false; return; }
          var m = media[Number(imgEl.getAttribute("data-media"))];
          if (m && m.type === "photo") openLightbox(f, m.pi);
        });
      });
      if (hint) {
        hint.addEventListener("click", function (e) {
          e.preventDefault();
          e.stopPropagation();
          var m = media[idx];
          if (m && m.type === "photo") openLightbox(f, m.pi);
        });
      }
      card.querySelectorAll(".obs-slide-video").forEach(function (wrap) {
        var video = wrap.querySelector("video");
        var playBtn = wrap.querySelector(".obs-play");
        if (!video) return;
        if (playBtn) {
          playBtn.addEventListener("click", function (e) {
            e.preventDefault();
            e.stopPropagation();
            try { video.play(); } catch (err) {}
          });
        }
        video.addEventListener("play", function () { wrap.classList.add("playing"); });
        video.addEventListener("pause", function () { wrap.classList.remove("playing"); });
        video.addEventListener("ended", function () { wrap.classList.remove("playing"); });
      });
    }

    // ---- photo lightbox ---------------------------------------------------
    function ensureLightbox() {
      if (lightbox) return lightbox;
      lightbox = document.createElement("div");
      lightbox.className = "obs-lightbox";
      lightbox.hidden = true;
      lightbox.innerHTML =
        '<button type="button" class="obs-lightbox-x" data-lb-close aria-label="' + esc(t("obs.close")) + '">&times;</button>' +
        '<button type="button" class="obs-lightbox-prev" data-lb-prev aria-label="' + esc(t("obs.back")) + '">&lsaquo;</button>' +
        '<button type="button" class="obs-lightbox-next" data-lb-next aria-label="' + esc(t("obs.next")) + '">&rsaquo;</button>' +
        '<div class="obs-lightbox-stage" data-lb-stage><img class="obs-lightbox-img" alt="" draggable="false"></div>' +
        '<div class="obs-lightbox-bar" data-lb-bar>' +
          '<div class="obs-lightbox-cap" data-lb-cap hidden></div>' +
          '<div class="obs-lightbox-count" data-lb-count></div>' +
        "</div>" +
        '<div class="obs-lightbox-dots" data-lb-dots></div>';
      document.body.appendChild(lightbox);
      lightbox.addEventListener("click", function (e) {
        if (e.target === lightbox) { closeLightbox(); return; }
        if (e.target.closest("[data-lb-close]")) { closeLightbox(); return; }
        if (e.target.closest("[data-lb-prev]")) { lbStep(-1); return; }
        if (e.target.closest("[data-lb-next]")) { lbStep(1); return; }
        var dot = e.target.closest("[data-lb-dot]");
        if (dot) { lbStepTo(Number(dot.getAttribute("data-lb-dot"))); return; }
        if (e.target.closest(".obs-lightbox-img")) return;
        if (e.target.closest("[data-lb-bar]")) return;
        if (e.target.closest("[data-lb-dots]")) return;
        if (e.target.closest("[data-lb-stage]")) { closeLightbox(); return; }
      });
      bindLightboxGestures();
      return lightbox;
    }
    function lbApplyTransform() {
      var img = lightbox && lightbox.querySelector(".obs-lightbox-img");
      if (img) img.style.transform = "translate(" + lbTx + "px," + lbTy + "px) scale(" + lbScale + ")";
    }
    function lbReset() { lbScale = 1; lbTx = 0; lbTy = 0; lbApplyTransform(); }
    function lbToggleZoom() {
      if (lbScale > 1) lbReset();
      else { lbScale = 2.5; lbTx = 0; lbTy = 0; lbApplyTransform(); }
    }
    function lbPointerList() {
      var a = []; for (var k in lbPointers) a.push(lbPointers[k]); return a;
    }
    function lbRender() {
      var img = lightbox.querySelector(".obs-lightbox-img");
      var dotsEl = lightbox.querySelector("[data-lb-dots]");
      var capEl = lightbox.querySelector("[data-lb-cap]");
      var countEl = lightbox.querySelector("[data-lb-count]");
      var photo = lbPhotos[lbIdx];
      if (!photo) return;
      lightbox.querySelector("[data-lb-prev]").hidden = lbPhotos.length < 2;
      lightbox.querySelector("[data-lb-next]").hidden = lbPhotos.length < 2;
      dotsEl.innerHTML = lbPhotos.length > 1 ? lbPhotos.map(function (ph, i) {
        return '<span class="obs-lightbox-dot' + (i === lbIdx ? " on" : "") + '" data-lb-dot="' + i + '"></span>';
      }).join("") : "";
      var capT = trText(capOf(photo), photo.cap_i18n, lbId);
      var cap = capT.text.trim();
      if (capEl) {
        if (cap) {
          capEl.hidden = false; capEl.textContent = cap;
          if (capT.translatable || showOrig[lbId]) {
            var nb = document.createElement("div");
            nb.className = "obs-tr-line";
            nb.innerHTML = trNoteHtml(lbId, true);
            capEl.appendChild(nb);
          }
        }
        else { capEl.hidden = true; capEl.textContent = ""; }
      }
      if (countEl) countEl.textContent = (lbIdx + 1) + " / " + lbPhotos.length;
      lbReset();
      img.classList.add("fading");
      setTimeout(function () {
        img.src = photo.src;
        img.onload = function () { img.classList.remove("fading"); };
        img.onerror = function () { img.classList.remove("fading"); };
      }, 120);
    }
    function lbStep(d) { lbStepTo((lbIdx + d + lbPhotos.length) % lbPhotos.length); }
    function lbStepTo(i) { lbIdx = i; lbRender(); }
    function openLightbox(f, idx) {
      var photos = (f && f.properties && f.properties.photos) || [];
      if (!photos.length) return;
      lbPhotos = photos;
      lbId = f.properties.id;
      lbIdx = Math.max(0, Math.min(photos.length - 1, idx || 0));
      ensureLightbox();
      lbRender();
      lightbox.hidden = false;
      if (viewer) { viewer.hidden = true; pauseVideos(viewer); }
    }
    function closeLightbox() {
      if (!lightbox) return;
      lightbox.hidden = true;
      lbReset();
      lbPhotos = [];
      lbIdx = 0;
      if (viewer && openIds.length) viewer.hidden = false;
    }
    function bindLightboxGestures() {
      var stage = lightbox.querySelector("[data-lb-stage]");
      if (!stage) return;
      var swipeStart = null, swiped = false;
      stage.addEventListener("pointerdown", function (e) {
        if (e.button != null && e.button !== 0) return;
        lbPointers[e.pointerId] = { x: e.clientX, y: e.clientY };
        if (Object.keys(lbPointers).length === 1) swipeStart = { x: e.clientX, y: e.clientY };
        if (stage.setPointerCapture) stage.setPointerCapture(e.pointerId);
        var n = Object.keys(lbPointers).length;
        if (n === 1) {
          var now = Date.now();
          if (now - lbLastTap < 300) { lbLastTap = 0; lbToggleZoom(); }
          else lbLastTap = now;
        }
        if (n === 2) {
          var a = lbPointerList();
          lbPinch = { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), s: lbScale };
        }
      });
      stage.addEventListener("pointermove", function (e) {
        if (!lbPointers[e.pointerId]) return;
        var old = lbPointers[e.pointerId];
        var a = lbPointerList();
        if (a.length === 2) {
          lbPointers[e.pointerId] = { x: e.clientX, y: e.clientY };
          a = lbPointerList();
          var d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
          if (lbPinch) { var ns = Math.min(6, Math.max(1, lbPinch.s * d / lbPinch.d)); if (ns !== lbScale) { lbScale = ns; lbApplyTransform(); } }
        } else if (a.length === 1 && lbScale > 1) {
          lbTx += e.clientX - old.x; lbTy += e.clientY - old.y;
          lbPointers[e.pointerId] = { x: e.clientX, y: e.clientY };
          lbApplyTransform();
        }
      });
      function up(e) {
        var start = swipeStart;
        delete lbPointers[e.pointerId];
        lbPinch = null;
        if (lbScale < 1) { lbScale = 1; lbApplyTransform(); }
        if (!Object.keys(lbPointers).length) {
          swipeStart = null;
          if (start && lbScale === 1 && lbPhotos.length > 1) {
            var dx = e.clientX - start.x, dy = e.clientY - start.y;
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
              swiped = true;
              lbStep(dx > 0 ? -1 : 1);
            }
          }
        }
      }
      stage.addEventListener("pointerup", up);
      stage.addEventListener("pointercancel", up);
      stage.addEventListener("click", function (e) {
        if (swiped) { swiped = false; e.stopPropagation(); }
      }, true);
      stage.addEventListener("wheel", function (e) {
        e.preventDefault();
        var factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
        var ns = Math.min(6, Math.max(1, lbScale * factor));
        if (ns !== lbScale) { lbScale = ns; lbApplyTransform(); }
      }, { passive: false });
    }

    // ---- add-place sheet --------------------------------------------------
    function siteKey() { return (global.ATLAS_SITE && global.ATLAS_SITE.turnstileSiteKey) || ""; }
    function ensureSheet() {
      if (sheet) return sheet;
      sheet = document.createElement("div");
      sheet.className = "obs-modal";
      sheet.hidden = true;
      sheet.innerHTML =
        '<div class="obs-sheet" role="dialog" aria-modal="true" aria-labelledby="obs-sheet-title">' +
        '<div class="obs-sheet-head"><h2 id="obs-sheet-title"></h2>' +
        '<button type="button" class="obs-x" data-obs-close data-i18n-aria="obs.close" aria-label="' + esc(t("obs.close")) + '">&times;</button></div>' +
        '<div class="obs-sheet-body" id="obs-sheet-body"></div>' +
        '<div class="obs-sheet-foot">' +
        '<button type="button" class="obs-btn-ghost" data-obs-back data-i18n="obs.back"></button>' +
        '<button type="button" class="obs-btn-main" data-obs-next data-i18n="obs.next"></button>' +
        '<button type="button" class="obs-btn-main" data-obs-submit data-i18n="obs.submit" hidden></button>' +
        "</div>" +
        '<p class="obs-uploading" id="obs-progress" hidden></p>' +
        '<p class="obs-err" id="obs-err" hidden></p>' +
        "</div>";
      document.body.appendChild(sheet);
      sheet.addEventListener("click", function (e) {
        if (e.target === sheet) closeSheet();
        if (e.target.closest("[data-obs-close]")) closeSheet();
        if (e.target.closest("[data-obs-back]")) goStep(-1);
        if (e.target.closest("[data-obs-next]")) goStep(1);
        if (e.target.closest("[data-obs-submit]")) submit();
        var retry = e.target.closest("[data-obs-retry]");
        if (retry) {
          if (videoJob) uploadVideos(videoJob.id, videoJob.vt, videoJob.videos, videoJob.idx || 0);
          return;
        }
        var tap = e.target.closest("[data-obs-tapmap]");
        if (tap) startPicking();
      });
      return sheet;
    }
    function showSheet() {
      ensureSheet();
      sheet.hidden = false;
      document.body.classList.add("obs-open");
    }
    function closeSheet() {
      if (sheet) sheet.hidden = true;
      document.body.classList.remove("obs-open");
      resetWidget();
      if (pickingHint) pickingHint.hidden = true;
      pickMode = false;
    }
    function setErr(msg) {
      var el = document.getElementById("obs-err");
      if (!el) return;
      if (!msg) { el.hidden = true; el.textContent = ""; return; }
      el.hidden = false; el.textContent = msg;
    }
    function goStep(d) {
      if (!validateStep(step, d > 0)) { if (d < 0) { step = Math.max(0, step + d); renderStep(); } return; }
      step = Math.max(0, Math.min(4, step + d));
      renderStep();
    }
    function renderStep() {
      if (!sheet || !draft) return;
      var title = document.getElementById("obs-sheet-title");
      if (title) title.textContent = t("obs.step" + (step + 1));
      var body = document.getElementById("obs-sheet-body");
      body.innerHTML = stepHtml(step);
      var back = sheet.querySelector("[data-obs-back]");
      var next = sheet.querySelector("[data-obs-next]");
      var submit = sheet.querySelector("[data-obs-submit]");
      back.hidden = step === 0;
      next.hidden = step === 4;
      submit.hidden = step !== 4;
      if (global.atlasI18n && global.atlasI18n.apply) global.atlasI18n.apply(sheet);
      if (step === 4) renderWidget();
      setErr("");
    }
    function validateStep(s, forward) {
      if (!forward) return true;
      if (s === 0) {
        if (!String(draft.name || "").trim()) { setErr(t("obs.needName")); return false; }
        if (draft.lat == null || draft.lon == null || !isFinite(draft.lat) || !isFinite(draft.lon) || draft.lat < -90 || draft.lat > 90 || draft.lon < -180 || draft.lon > 180) { setErr(t("obs.needLocation")); return false; }
      }
      if (s === 1 && !draft.photos.length) { setErr(t("obs.needPhoto")); return false; }
      if (s === 2 && !String(draft.observations || "").trim()) { setErr(t("obs.needObs")); return false; }
      if (s === 4) {
        if (!String(draft.person || "").trim()) { setErr(t("obs.needPerson")); return false; }
        if (!draft.rights) { setErr(t("obs.needRights")); return false; }
        if (!token()) { setErr(t("obs.needCheck")); return false; }
      }
      return true;
    }
    function locText() {
      if (draft.lat == null || draft.lon == null || !isFinite(draft.lat) || !isFinite(draft.lon)) return "";
      return Number(draft.lat).toFixed(5) + ", " + Number(draft.lon).toFixed(5);
    }
    function stepHtml(s) {
      var out = "";
      if (s === 0) {
        out += '<label class="obs-field"><span data-i18n="obs.placeName"></span>' +
          '<input type="text" data-obs-name maxlength="120" value="' + esc(draft.name || "") + '"></label>';
        out += '<label class="obs-field"><span data-i18n="obs.type"></span><select data-obs-typ>';
        Object.keys(TYPES).forEach(function (typ) {
          out += '<option value="' + typ + '"' + (draft.typ === typ ? " selected" : "") + '>' + esc(t("obs.type." + typ)) + "</option>";
        });
        out += "</select></label>";
        out += '<div class="obs-field"><span data-i18n="obs.location"></span>' +
          '<div class="obs-loc"><input type="text" data-obs-lat placeholder="' + esc(t("obs.lat")) + '" value="' + (draft.lat != null && isFinite(draft.lat) ? draft.lat : "") + '" inputmode="decimal">' +
          '<input type="text" data-obs-lon placeholder="' + esc(t("obs.lon")) + '" value="' + (draft.lon != null && isFinite(draft.lon) ? draft.lon : "") + '" inputmode="decimal"></div>' +
          '<button type="button" class="obs-btn-ghost" data-obs-tapmap>' + esc(t("obs.tapMap")) + "</button>" +
          (locText() ? '<div class="obs-loc-note">' + (draft.locSource === "photo" ? esc(t("obs.locationFromPhoto")) : esc(t("obs.locationFromMap"))) + " " + esc(locText()) + "</div>" : "") +
          "</div>";
      } else if (s === 1) {
        out += '<label class="obs-file"><span data-i18n="obs.photos"></span>' +
          '<input type="file" accept="image/*" multiple data-obs-files></label>' +
          '<div class="obs-photo-grid">';
        draft.photos.forEach(function (ph, i) {
          out += '<div class="obs-thumb-wrap"><div class="obs-thumb"><img src="' + esc(ph.url) + '" alt="">' +
            '<button type="button" data-obs-rm="' + i + '" aria-label="' + esc(t("obs.remove")) + '">&times;</button></div>' +
            '<input type="text" class="obs-cap" data-obs-cap="' + i + '" maxlength="200" value="' + esc(capOf(ph)) + '" ' +
            'placeholder="Caption, optional" data-i18n-placeholder="obs.caption"></div>';
        });
        out += "</div>";
        out += '<label class="obs-file"><span data-i18n="obs.videos"></span>' +
          '<input type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm" multiple data-obs-videos></label>' +
          '<div class="obs-photo-grid">';
        draft.videos.forEach(function (v, i) {
          out += '<div class="obs-thumb-wrap"><div class="obs-thumb"><video muted playsinline preload="metadata" src="' + esc(v.url) + '"></video>' +
            '<button type="button" data-obs-vrm="' + i + '" aria-label="' + esc(t("obs.remove")) + '">&times;</button></div>' +
            '<input type="text" class="obs-cap" data-obs-vcap="' + i + '" maxlength="200" value="' + esc(v.cap || "") + '" ' +
            'placeholder="' + esc(t("obs.caption")) + '" data-i18n-placeholder="obs.caption"></div>';
        });
        out += "</div>";
      } else if (s === 2) {
        out += '<label class="obs-field"><span data-i18n="obs.obs"></span>' +
          '<textarea data-obs-obs rows="4" maxlength="4000">' + esc(draft.observations || "") + "</textarea></label>";
      } else if (s === 3) {
        out += '<label class="obs-field"><span data-i18n="obs.interp"></span>' +
          '<textarea data-obs-interp rows="4" maxlength="4000">' + esc(draft.interpretation || "") + "</textarea></label>" +
          '<p class="obs-hint" data-i18n="obs.interpHint"></p>';
      } else if (s === 4) {
        out += '<label class="obs-field"><span data-i18n="obs.person"></span>' +
          '<input type="text" data-obs-person maxlength="80" autocomplete="name" value="' + esc(draft.person || "") + '"></label>' +
          '<label class="obs-field"><span data-i18n="obs.contact"></span>' +
          '<input type="text" data-obs-contact maxlength="200" value="' + esc(draft.contact || "") + '"></label>' +
          '<label class="obs-check"><input type="checkbox" data-obs-rights>' +
          '<span data-i18n="obs.rights"></span></label>' +
          '<div class="obs-turnstile" id="obs-turnstile"></div>';
      }
      return out;
    }
    function openAdd(lngLat) {
      draft = {
        name: "", typ: "outcrop", lat: lngLat ? lngLat.lat : null, lon: lngLat ? lngLat.lng : null,
        locSource: lngLat ? "map" : "", photos: [], videos: [], observations: "", interpretation: "",
        person: "", contact: "", rights: false
      };
      videoJob = null;
      step = 0;
      ensureSheet();
      showSheet();
      renderStep();
    }

    // ---- map picking ------------------------------------------------------
    function startPicking() {
      pickMode = true;
      ensureSheet();
      sheet.hidden = true;
      if (!pickingHint) {
        pickingHint = document.createElement("div");
        pickingHint.className = "obs-picking";
        pickingHint.textContent = t("obs.tapMapHint");
        document.body.appendChild(pickingHint);
      }
      pickingHint.textContent = t("obs.tapMapHint");
      pickingHint.hidden = false;
    }
    function hidePickingHint() { if (pickingHint) pickingHint.hidden = true; }

    // ---- photos -----------------------------------------------------------
    function readGps(file) {
      return new Promise(function (resolve) {
        try {
          var reader = new FileReader();
          reader.onload = function () { try { resolve(parseGps(reader.result)); } catch (e) { resolve(null); } };
          reader.onerror = function () { resolve(null); };
          reader.readAsArrayBuffer(file.slice(0, 65536));
        } catch (e) { resolve(null); }
      });
    }
    function parseGps(buf) {
      var dv = new DataView(buf);
      if (dv.byteLength < 4 || dv.getUint16(0) !== 0xFFD8) return null;
      var off = 2;
      while (off + 4 < dv.byteLength) {
        if (dv.getUint8(off) !== 0xFF) break;
        var marker = dv.getUint8(off + 1);
        if (marker === 0xDA || marker === 0xD9) break;
        var len = dv.getUint16(off + 2);
        if (marker === 0xE1) {
          var ascii = "";
          for (var i = 0; i < 6; i++) ascii += String.fromCharCode(dv.getUint8(off + 4 + i));
          if (ascii === "Exif\u0000\u0000") return parseExif(dv, off + 10);
        }
        off += 2 + len;
      }
      return null;
    }
    function parseExif(dv, base) {
      var bo = dv.getUint16(base);
      var little = bo === 0x4949;
      if (bo !== 0x4949 && bo !== 0x4D4D) return null;
      function u16(o) { return dv.getUint16(o, little); }
      function u32(o) { return dv.getUint32(o, little); }
      if (u16(base + 2) !== 42) return null;
      var ifd0 = u32(base + 4);
      var gpsPtr = null;
      var n0 = u16(base + ifd0);
      for (var i = 0; i < n0; i++) {
        var e0 = base + ifd0 + 2 + i * 12;
        if (u16(e0) === 0x8825) gpsPtr = u32(e0 + 8);
      }
      if (gpsPtr == null) return null;
      var gps = base + gpsPtr;
      function ascii(entry, count) {
        var s = "";
        if (count <= 4) { for (var j = 0; j < count && j < 4; j++) s += String.fromCharCode(dv.getUint8(entry + 8 + j)); return s; }
        var o = u32(entry + 8);
        for (var k = 0; k < count; k++) s += String.fromCharCode(dv.getUint8(base + o + k));
        return s;
      }
      function rationals(entry, count) {
        var o = u32(entry + 8), arr = [];
        for (var j = 0; j < count; j++) {
          var b = base + o + j * 8;
          var num = u32(b), den = u32(b + 4);
          arr.push(den ? num / den : 0);
        }
        return arr;
      }
      var latRef = null, lonRef = null, lat = null, lon = null;
      var n = u16(gps);
      for (var m = 0; m < n; m++) {
        var e = gps + 2 + m * 12;
        var tag = u16(e), count = u32(e + 4);
        if (tag === 0x0001) latRef = ascii(e, count);
        else if (tag === 0x0002) lat = rationals(e, count);
        else if (tag === 0x0003) lonRef = ascii(e, count);
        else if (tag === 0x0004) lon = rationals(e, count);
      }
      if (!latRef || !lonRef || !lat || lat.length < 3 || !lon || lon.length < 3) return null;
      var la = lat[0] + lat[1] / 60 + lat[2] / 3600;
      var lo = lon[0] + lon[1] / 60 + lon[2] / 3600;
      if (!isFinite(la) || !isFinite(lo)) return null;
      if (latRef.charAt(0) === "S") la = -la;
      if (lonRef.charAt(0) === "W") lo = -lo;
      return { lat: la, lon: lo };
    }
    function resizePhoto(file) {
      return new Promise(function (resolve, reject) {
        var url = URL.createObjectURL(file);
        var img = new Image();
        img.onload = function () {
          URL.revokeObjectURL(url);
          var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          var max = 2000;
          if (Math.max(w, h) > max) { var s = max / Math.max(w, h); w = Math.round(w * s); h = Math.round(h * s); }
          var canvas = document.createElement("canvas");
          canvas.width = w; canvas.height = h;
          var ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          var mime = "image/jpeg";
          try { if (canvas.toDataURL("image/webp").indexOf("data:image/webp") === 0) mime = "image/webp"; } catch (e) {}
          var LIMIT = 4.8 * 1024 * 1024;
          var q = 0.82;
          var tryEncode = function () {
            canvas.toBlob(function (blob) {
              if (!blob) { reject(new Error("compress")); return; }
              if (blob.size <= LIMIT) { resolve({ blob: blob, w: canvas.width, h: canvas.height, type: mime }); return; }
              if (q > 0.5) { q -= 0.1; tryEncode(); return; }
              if (canvas.width < 600) { reject(new Error("compress")); return; }
              var c2 = document.createElement("canvas");
              c2.width = Math.round(canvas.width * 0.8); c2.height = Math.round(canvas.height * 0.8);
              c2.getContext("2d").drawImage(canvas, 0, 0, c2.width, c2.height);
              canvas = c2; q = 0.82; tryEncode();
            }, mime, q);
          };
          tryEncode();
        };
        img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("bad image")); };
        img.src = url;
      });
    }
    function addFiles(fileList) {
      var files = Array.prototype.slice.call(fileList || []);
      var room = MAX_PHOTOS - draft.photos.length;
      if (files.length > room) files = files.slice(0, room);
      var i = 0;
      function nextFile() {
        if (i >= files.length) { renderStep(); return; }
        var file = files[i++];
        if (file.size > MAX_PHOTO_BYTES) { nextFile(); return; }
        readGps(file).then(function (gps) {
          return resizePhoto(file).then(function (out) {
            out.gps = gps;
            out.url = URL.createObjectURL(out.blob);
            out.cap = "";
            draft.photos.push(out);
            if (gps && draft.lat == null && draft.lon == null) {
              draft.lat = gps.lat; draft.lon = gps.lon; draft.locSource = "photo";
            }
            nextFile();
          }).catch(function () { nextFile(); });
        });
      }
      nextFile();
    }
    function addVideos(fileList) {
      var files = Array.prototype.slice.call(fileList || []);
      var i = 0;
      function nextFile() {
        if (i >= files.length) { renderStep(); return; }
        var file = files[i++];
        if (draft.videos.length >= MAX_VIDEOS) { setErr(t("obs.maxVideos")); renderStep(); return; }
        if (file.size > MAX_VIDEO_BYTES) { setErr(t("obs.needVideoSize")); renderStep(); return; }
        var type = String(file.type || "").toLowerCase();
        var name = String(file.name || "").toLowerCase();
        var okExt = /\.(mp4|mov|webm)$/.test(name);
        var okType = type === "video/mp4" || type === "video/quicktime" || type === "video/webm";
        if (!okExt && !okType) { setErr(t("obs.videoType")); renderStep(); return; }
        var url = URL.createObjectURL(file);
        draft.videos.push({ file: file, url: url, cap: "" });
        nextFile();
      }
      nextFile();
    }

    // ---- turnstile + submit ----------------------------------------------
  // Cloudflare Turnstile is loaded only when a form that needs it is opened,
  // so normal map visits make no request to challenges.cloudflare.com.
  function loadTurnstile() {
    if (global.turnstile && typeof global.turnstile.render === "function") return Promise.resolve(true);
    if (global.__kzgTurnstileLoad) return global.__kzgTurnstileLoad;
    global.__kzgTurnstileLoad = new Promise(function (resolve) {
      var s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.async = true;
      s.defer = true;
      s.onload = function () { resolve(true); };
      s.onerror = function () { global.__kzgTurnstileLoad = null; resolve(false); };
      document.head.appendChild(s);
    });
    return global.__kzgTurnstileLoad;
  }

    function renderWidget() {
      var box = document.getElementById("obs-turnstile");
      if (!box) return;
      box.innerHTML = "";
      widgetId = null;
      var key = siteKey();
      if (!key) return;
      if (!(global.turnstile && typeof global.turnstile.render === "function")) {
        loadTurnstile().then(function (ok) {
          if (ok && global.turnstile && typeof global.turnstile.render === "function" && document.getElementById("obs-turnstile") === box) renderWidget();
        });
        return;
      }
      if (global.turnstile && typeof global.turnstile.render === "function") {
        try { widgetId = global.turnstile.render(box, { sitekey: key, theme: "light" }); } catch (e) {}
        return;
      }
      var d = document.createElement("div");
      d.className = "cf-turnstile";
      d.setAttribute("data-sitekey", key);
      box.appendChild(d);
    }
    function resetWidget() {
      if (global.turnstile && widgetId != null && typeof global.turnstile.reset === "function") {
        try { global.turnstile.reset(widgetId); } catch (e) {}
      }
      widgetId = null;
    }
    function token() {
      if (global.turnstile && typeof global.turnstile.getResponse === "function") {
        try { return global.turnstile.getResponse(widgetId != null ? widgetId : undefined) || ""; } catch (e) { return ""; }
      }
      var inp = document.querySelector("#obs-turnstile [name='cf-turnstile-response']");
      return inp && inp.value ? inp.value : "";
    }
    function setUploadStatus(msg) {
      var el = document.getElementById("obs-progress");
      if (!el) return;
      if (!msg) { el.hidden = true; el.textContent = ""; return; }
      el.hidden = false; el.textContent = msg;
    }
    function ensureVideoToast() {
      if (videoToast) return videoToast;
      videoToast = document.createElement("div");
      videoToast.className = "obs-video-toast";
      videoToast.hidden = true;
      document.body.appendChild(videoToast);
      videoToast.addEventListener("click", function (e) {
        var retry = e.target.closest("[data-obs-retry]");
        if (retry && videoJob) uploadVideos(videoJob.id, videoJob.vt, videoJob.videos, videoJob.idx || 0);
      });
      return videoToast;
    }
    function showVideoToast(html) {
      var el = ensureVideoToast();
      el.innerHTML = html;
      el.hidden = false;
    }
    function hideVideoToast() {
      if (videoToast) { videoToast.hidden = true; videoToast.innerHTML = ""; }
    }
    function thumbBlob(ph) {
      return new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () {
          var s = 160;
          var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          if (!w || !h) { resolve(null); return; }
          var scale = Math.max(s / w, s / h);
          var dw = w * scale, dh = h * scale;
          var dx = (s - dw) / 2, dy = (s - dh) / 2;
          var canvas = document.createElement("canvas");
          canvas.width = s; canvas.height = s;
          canvas.getContext("2d").drawImage(img, dx, dy, dw, dh);
          canvas.toBlob(function (blob) { resolve(blob); }, "image/jpeg", 0.8);
        };
        img.onerror = function () { resolve(null); };
        img.src = ph.url;
      });
    }
    function submit() {
      if (!validateStep(4, true)) return;
      var submitBtn = sheet.querySelector("[data-obs-submit]");
      if (submitBtn) submitBtn.disabled = true;
      setErr("");
      setUploadStatus(t("obs.uploadingPercent", { pct: 0 }));
      var ph0 = draft.photos.length ? draft.photos[0] : null;
      var thumbP = ph0 ? thumbBlob(ph0) : Promise.resolve(null);
      thumbP.then(function (thumb) {
        var fd = new FormData();
        fd.append("name", draft.name.trim());
        fd.append("typ", draft.typ);
        fd.append("lat", String(draft.lat));
        fd.append("lon", String(draft.lon));
        fd.append("observations", draft.observations.trim());
        fd.append("interpretation", String(draft.interpretation || "").trim());
        fd.append("person", draft.person.trim());
        fd.append("contact", String(draft.contact || "").trim());
        fd.append("rights", "1");
        fd.append("cf-turnstile-response", token());
        var dims = [];
        draft.photos.forEach(function (ph, i) {
          var ext = ph.type === "image/webp" ? "webp" : "jpg";
          fd.append("photos", ph.blob, "photo" + i + "." + ext);
          fd.append("caption_" + i, capOf(ph));
          dims.push([ph.w, ph.h]);
        });
        fd.append("dims", JSON.stringify(dims));
        fd.append("captions", JSON.stringify(draft.photos.map(function (ph) { return capOf(ph); })));
        fd.append("videos", String(draft.videos.length));
        fd.append("vcaps", JSON.stringify(draft.videos.map(function (v) { return v.cap || ""; })));
        if (thumb) fd.append("thumb", thumb, "th.jpg");
        uploadActive++;
        var xhr = new XMLHttpRequest();
        xhr.open("POST", "/__obs/upload");
        xhr.withCredentials = true;
        xhr.upload.onprogress = function (ev) {
          if (ev.lengthComputable) setUploadStatus(t("obs.uploadingPercent", { pct: Math.round(ev.loaded / ev.total * 100) }));
        };
        xhr.onload = function () {
          uploadActive--;
          var status = xhr.status, j = null;
          try { j = JSON.parse(xhr.responseText); } catch (e) {}
          var res = { ok: status >= 200 && status < 300, status: status, j: j };
          if (res.ok && res.j && res.j.ok) {
            setUploadStatus("");
            var vId = res.j && res.j.id;
            var vTok = res.j && res.j.vt;
            if (draft.videos.length && vId && vTok) {
              videoJob = { id: vId, vt: vTok, videos: draft.videos };
              uploadVideos(vId, vTok, draft.videos, 0);
              return;
            }
            showThanks();
            return;
          }
          var err = (res.j && res.j.error) || "";
          setUploadStatus("");
          setErr(err || t("obs.errSend"));
          resetWidget();
          renderWidget();
          if (submitBtn) submitBtn.disabled = false;
        };
        xhr.onerror = function () {
          uploadActive--;
          setUploadStatus("");
          setErr(t("obs.errSend"));
          resetWidget();
          renderWidget();
          if (submitBtn) submitBtn.disabled = false;
        };
        xhr.send(fd);
      });
    }
    function showThanks() {
      setErr("");
      var body = document.getElementById("obs-sheet-body");
      if (body) body.innerHTML = '<p class="obs-thanks">' + esc(t("obs.thanks")) + "</p>";
      sheet.querySelector("[data-obs-back]").hidden = true;
      sheet.querySelector("[data-obs-next]").hidden = true;
      sheet.querySelector("[data-obs-submit]").hidden = true;
      setTimeout(closeSheet, 1800);
    }
    function uploadVideos(id, vt, videos, startIdx) {
      var total = videos.length;
      var i = startIdx;
      function next() {
        if (i >= total) { hideVideoToast(); showThanks(); return; }
        var body = document.getElementById("obs-sheet-body");
        if (body && sheet && !sheet.hidden) body.innerHTML = '<p class="obs-uploading">' + esc(t("obs.uploadingVideo", { n: i + 1, total: total })) + "</p>";
        sheet.querySelector("[data-obs-back]").hidden = true;
        sheet.querySelector("[data-obs-next]").hidden = true;
        sheet.querySelector("[data-obs-submit]").hidden = true;
        setErr("");
        setUploadStatus("");
        var v = videos[i];
        uploadActive++;
        var xhr = new XMLHttpRequest();
        xhr.open("POST", "/__obs/upload-video?id=" + encodeURIComponent(id) + "&n=" + encodeURIComponent(String(i)));
        xhr.withCredentials = true;
        xhr.setRequestHeader("X-Obs-Token", vt);
        xhr.upload.onprogress = function (ev) {
          if (ev.lengthComputable) {
            var pct = Math.round(ev.loaded / ev.total * 100);
            setUploadStatus(t("obs.uploadingPercent", { pct: pct }));
            showVideoToast('<span class="obs-vt-text">' + esc(t("obs.uploadingVideo", { n: i + 1, total: total })) + " " + pct + "%</span>");
          }
        };
        xhr.onload = function () {
          uploadActive--;
          var status = xhr.status, j = null;
          try { j = JSON.parse(xhr.responseText); } catch (e) {}
          // 409 means this video was already stored by an earlier try.
          if ((status >= 200 && status < 300 && j && j.ok) || status === 409) { i++; next(); return; }
          videoFailed(id, vt, videos, i);
        };
        xhr.onerror = function () {
          uploadActive--;
          videoFailed(id, vt, videos, i);
        };
        xhr.send(v.file);
      }
      next();
    }
    function videoFailed(id, vt, videos, idx) {
      videoJob = { id: id, vt: vt, videos: videos, idx: idx };
      setUploadStatus("");
      var body = document.getElementById("obs-sheet-body");
      if (body) {
        body.innerHTML = '<p class="obs-thanks">' + esc(t("obs.errVideo")) + '</p>' +
          '<button type="button" class="obs-btn-main" data-obs-retry>' + esc(t("obs.retry")) + "</button>";
      }
      sheet.querySelector("[data-obs-back]").hidden = true;
      sheet.querySelector("[data-obs-next]").hidden = true;
      sheet.querySelector("[data-obs-submit]").hidden = true;
      setErr("");
      showVideoToast('<span class="obs-vt-text">' + esc(t("obs.errVideo")) + "</span>" +
        '<button type="button" class="obs-btn-main" data-obs-retry>' + esc(t("obs.retry")) + "</button>");
    }

    // ---- legend -----------------------------------------------------------
    function legendHtml() {
      var h = "";
      Object.keys(TYPES).forEach(function (typ) {
        var hidden = hiddenTypes.has(typ);
        h += '<button type="button" class="lg-row lg-obs-type" data-obs-type="' + typ + '" aria-pressed="' + (hidden ? "false" : "true") + '"><span class="lg-sym">' + iconSvg(typ) + "</span><span>" + esc(t("obs.type." + typ)) + "</span></button>";
      });
      return h;
    }

    // ---- events -----------------------------------------------------------
    function bindEvents() {
      if (btn) btn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var panelBtn = document.querySelector('button.map-btn[data-id="observations"]');
        if (panelBtn) panelBtn.click();
        else toggle();
      });

      document.addEventListener("click", function (e) {
        var tg = e.target.closest(".lg-obs-type");
        if (tg) { toggleType(tg.getAttribute("data-obs-type")); return; }
        var addBtn = e.target.closest("[data-obs-add]");
        if (addBtn) {
          e.preventDefault(); e.stopPropagation();
          var panelBtn = document.querySelector('button.map-btn[data-id="observations"]');
          if (panelBtn && panelBtn.getAttribute("aria-pressed") !== "true") panelBtn.click();
          else if (!isOn()) setOn(true);
          openAdd();
          return;
        }
        var og = e.target.closest("[data-obs-orig]");
        if (og) { toggleOrig(og.getAttribute("data-obs-orig")); return; }
        var sh = e.target.closest("[data-obs-share]");
        if (sh) { shareObs(sh); return; }
        var x = e.target.closest("[data-obs-close]");
        if (x) {
          var card = x.closest(".obs-card");
          if (card) { closeCard(card.getAttribute("data-id")); return; }
        }
        var rm = e.target.closest("[data-obs-rm]");
        if (rm) {
          var idx = Number(rm.getAttribute("data-obs-rm"));
          if (draft && draft.photos[idx]) {
            try { URL.revokeObjectURL(draft.photos[idx].url); } catch (err) {}
            draft.photos.splice(idx, 1);
            renderStep();
          }
          return;
        }
        var vrm = e.target.closest("[data-obs-vrm]");
        if (vrm) {
          var vi = Number(vrm.getAttribute("data-obs-vrm"));
          if (draft && draft.videos[vi]) {
            try { URL.revokeObjectURL(draft.videos[vi].url); } catch (err) {}
            draft.videos.splice(vi, 1);
            renderStep();
          }
          return;
        }
      });

      document.addEventListener("input", function (e) {
        if (!draft) return;
        var el = e.target;
        if (el.matches("[data-obs-name]")) draft.name = el.value;
        else if (el.matches("[data-obs-typ]")) draft.typ = el.value;
        else if (el.matches("[data-obs-lat]")) draft.lat = parseFloat(el.value);
        else if (el.matches("[data-obs-lon]")) draft.lon = parseFloat(el.value);
        else if (el.matches("[data-obs-obs]")) draft.observations = el.value;
        else if (el.matches("[data-obs-interp]")) draft.interpretation = el.value;
        else if (el.matches("[data-obs-person]")) draft.person = el.value;
        else if (el.matches("[data-obs-contact]")) draft.contact = el.value;
        else if (el.matches("[data-obs-cap]")) {
          var ci = Number(el.getAttribute("data-obs-cap"));
          if (draft.photos[ci]) draft.photos[ci].cap = String(el.value || "").slice(0, 200);
        }
        else if (el.matches("[data-obs-vcap]")) {
          var vi = Number(el.getAttribute("data-obs-vcap"));
          if (draft.videos[vi]) draft.videos[vi].cap = String(el.value || "").slice(0, 200);
        }
      });
      document.addEventListener("change", function (e) {
        if (!draft) return;
        if (e.target.matches("[data-obs-files]")) { addFiles(e.target.files); return; }
        if (e.target.matches("[data-obs-videos]")) { addVideos(e.target.files); return; }
        if (e.target.matches("[data-obs-rights]")) { draft.rights = e.target.checked; return; }
        if (e.target.matches("[data-obs-typ]")) draft.typ = e.target.value;
      });

      document.addEventListener("keydown", function (e) {
        if (e.key !== "Escape") return;
        if (sheet && !sheet.hidden) { closeSheet(); return; }
        if (lightbox && !lightbox.hidden) { closeLightbox(); return; }
        closeAllCards();
      });

      map.on("zoom", applyZoom);
      attachLongPress();
    }

    // ---- init -------------------------------------------------------------
    buildToolbar();
    bindEvents();
    syncBtn();
    window.addEventListener("beforeunload", function (e) {
      if (uploadActive > 0) { e.preventDefault(); e.returnValue = ""; }
    });

    global.atlasObs = {
      isOn: isOn,
      setOn: setOn,
      toggle: toggle,
      relabel: relabel,
      openAdd: openAdd,
      legendHtml: legendHtml,
      click: click,
      openCard: openCard,
      search: search,
      focus: focus,
      currentId: currentId
    };
  }

  global.initAtlasObs = initAtlasObs;
})(window);
