/* Off-by-default geological sheet-scan series (1:200k, 1:500k, …).
   Licenses stay on top. Scan sources are added only for sheets intersecting
   the viewport at zoom >= scanMinZoom. Styles and zoom breaks are shared. */
(function () {
  function t(key, vars) { return (window.atlasI18n && window.atlasI18n.t) ? window.atlasI18n.t(key, vars) : key; }

  const SERIES = [
    {
      key: "geo200",
      store: "atlas-geo200-pilot-v1",
      data: "data/geo200-pilot/sheets.json?v=gk11",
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
        if (id === p + "fill" || id === p + "outline" || id === p + "note-outline" || id === p + "label" || id === p + "label-hi" || id.startsWith(p + "scan-")) {
          if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", vis);
        }
      });
    }
    function visOutlines() {
      const value = wantedVis();
      [p + "outline", p + "note-outline", p + "fill", p + "label", p + "label-hi"].forEach((id) => {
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
              properties: { id: s.id, edition: s.edition, note: Array.isArray(s.notes) && s.notes.length ? 1 : 0 },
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

      if (key === "geo200" && !map.getLayer(p + "note-outline")) {
        map.addLayer({
          id: p + "note-outline",
          type: "line",
          source: p + "outlines",
          filter: ["==", ["get", "note"], 1],
          maxzoom: 5.2,
          layout: { visibility: "none" },
          paint: { "line-color": "#78716c", "line-width": 2.4, "line-opacity": 0.9 }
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
            "text-field": ["case", ["==", ["get", "note"], 1], ["concat", ["get", "id"], " *"], ["get", "id"]],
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
            "text-field": ["case", ["==", ["get", "note"], 1], ["concat", ["get", "id"], " *"], ["get", "id"]],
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


    // Explanatory notes (1:200,000 only): a small warm-stone card for the sheet
    // under the map centre, or for a sheet the user taps.
    const notesOn = key === "geo200";
    let noteCard = null;
    let pinnedId = null;
    let dismissedId = null;

    function sheetNotes(s) {
      return s && Array.isArray(s.notes) ? s.notes.filter((n) => n && typeof n.url === "string" && n.url.startsWith("/data/notes-200k/")) : [];
    }
    function inRing(x, y, ring) {
      let inside = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    }
    function inSheet(s, lng, lat) {
      const b = s.bounds || [];
      if (b.length < 4 || lng < b[0] || lng > b[2] || lat < b[1] || lat > b[3]) return false;
      const g = s.geometry;
      if (!g) return true;
      const polys = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
      if (!polys.length) return true;
      return polys.some((poly) => inRing(lng, lat, poly[0]) && !poly.slice(1).some((hole) => inRing(lng, lat, hole)));
    }
    function sheetAt(lngLat) {
      if (!meta || !meta.sheets) return null;
      let lng = lngLat.lng;
      const lat = lngLat.lat;
      while (lng > 180) lng -= 360;
      while (lng < -180) lng += 360;
      return meta.sheets.find((s) => inSheet(s, lng, lat)) || null;
    }
    function kindLabel(n) {
      if (n.kind === "hydro") return t("note200.hydro");
      if (n.kind === "forecast") return t("note200.forecast");
      return t("note200.geo");
    }
    const noteMobile = window.matchMedia("(max-width: 700px)");
    let noteExpanded = false;
    let noteSheet = null;
    let noteFrame = 0;

    function noteVisibleRect(el) {
      if (!el || !el.getClientRects().length) return null;
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") return null;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 ? r : null;
    }
    function placeNoteCard() {
      if (!noteCard) return;
      const card = noteCard;
      const props = ["--g200-left", "--g200-width", "--g200-bottom", "--g200-max-height"];
      if (!noteMobile.matches) {
        props.forEach((prop) => card.style.removeProperty(prop));
        if (card.getAttribute("style") === "") card.removeAttribute("style");
        return;
      }
      if (card.hidden) return;
      const host = card.offsetParent || card.parentElement;
      if (!host) return;
      const hr = host.getBoundingClientRect();
      const ox = hr.left + host.clientLeft;
      const oy = hr.top + host.clientTop;
      const hostRight = ox + host.clientWidth;
      const hostBottom = oy + host.clientHeight;
      let left = ox + 72;
      let right = hostRight - 104;
      const north = document.querySelector(".north-tools");
      const nr = noteVisibleRect(north);
      if (nr) {
        left = nr.right + 8;
        north.querySelectorAll("button").forEach((el) => {
          const r = noteVisibleRect(el);
          if (r) left = Math.max(left, r.right + 8);
        });
      }
      const tools = document.getElementById("measure-box") || document.querySelector(".measure-box");
      if (noteVisibleRect(tools)) {
        let toolLeft = hostRight;
        tools.querySelectorAll("button, .measure-label, .sketch-bar, .gps-bar").forEach((el) => {
          const r = noteVisibleRect(el);
          if (r && r.left > ox + host.clientWidth / 2) toolLeft = Math.min(toolLeft, r.left);
        });
        const info = noteVisibleRect(document.querySelector(".maplibregl-ctrl-attrib"));
        if (info && info.left > ox + host.clientWidth / 2) toolLeft = Math.min(toolLeft, info.left);
        right = Math.min(toolLeft, hostRight) - 8;
      } else {
        right = hostRight - 10;
      }

      let bottom = hostBottom - 50;
      const scale = noteVisibleRect(document.getElementById("scalebar"));
      if (scale) bottom = scale.top - 8;
      else if (nr) bottom = nr.bottom - 8;

      // Keep the notes clear of other bottom panels in the same free space.
      [".crust-bar", ".profile-panel", "#gps-bar", ".compare-bar"].forEach((sel) => {
        document.querySelectorAll(sel).forEach((el) => {
          const r = noteVisibleRect(el);
          if (r && r.left < right && r.right > left && r.top < bottom && r.bottom > bottom - 2) {
            bottom = Math.min(bottom, r.top - 8);
          }
        });
      });

      let top = oy + 8;
      const layers = noteVisibleRect(document.getElementById("layers-btn"));
      if (layers) top = Math.max(top, layers.bottom + 8);
      const legend = noteVisibleRect(document.getElementById("legend"));
      if (legend && legend.left < right && legend.right > left && !document.getElementById("legend").classList.contains("min")) {
        top = Math.max(top, legend.bottom + 8);
      }

      const values = {
        "--g200-left": Math.ceil(left - ox) + "px",
        "--g200-width": Math.max(0, Math.floor(right - ox) - Math.ceil(left - ox)) + "px",
        "--g200-bottom": Math.ceil(hostBottom - bottom) + "px",
        "--g200-max-height": Math.max(88, Math.floor(bottom - top)) + "px"
      };
      Object.keys(values).forEach((prop) => {
        if (card.style.getPropertyValue(prop) !== values[prop]) card.style.setProperty(prop, values[prop]);
      });
    }
    function scheduleNotePlace() {
      if (noteFrame || !noteCard) return;
      noteFrame = requestAnimationFrame(() => {
        noteFrame = 0;
        placeNoteCard();
      });
    }
    function syncNoteState() {
      if (!noteCard) return;
      noteCard.classList.toggle("is-expanded", noteExpanded);
      const pill = noteCard.querySelector(".g200-note-pill");
      if (pill) pill.setAttribute("aria-expanded", String(noteExpanded));
      placeNoteCard();
    }
    function resetNoteExpansion() {
      noteExpanded = false;
      noteSheet = null;
      if (noteCard) {
        noteCard.classList.remove("is-expanded");
        const pill = noteCard.querySelector(".g200-note-pill");
        if (pill) pill.setAttribute("aria-expanded", "false");
      }
    }
    function ensureCard() {
      if (noteCard) return noteCard;
      const host = document.getElementById("mapview") || document.body;
      noteCard = document.createElement("div");
      noteCard.className = "g200-note";
      noteCard.id = "geo200-note";
      noteCard.hidden = true;
      noteCard.setAttribute("role", "region");
      host.appendChild(noteCard);
      function collapseNote() {
        noteExpanded = false;
        syncNoteState();
        const pill = noteCard.querySelector(".g200-note-pill");
        if (pill) pill.focus({ preventScroll: true });
      }
      noteCard.addEventListener("click", (ev) => {
        const target = ev.target;
        if (!target || !target.closest) return;
        if (noteMobile.matches) {
          ev.stopPropagation();
          if (target.closest(".g200-note-pill")) {
            noteExpanded = true;
            noteCard.classList.add("g200-note-was-toggled");
            syncNoteState();
            const close = noteCard.querySelector(".g200-note-x");
            if (close) close.focus({ preventScroll: true });
            return;
          }
          if (target.closest(".g200-note-x")) {
            collapseNote();
            return;
          }
          return;
        }
        const x = target.closest(".g200-note-x");
        if (!x) return;
        dismissedId = noteCard.dataset.sheet || null;
        pinnedId = null;
        noteCard.hidden = true;
      });
      noteCard.addEventListener("keydown", (ev) => {
        if (noteMobile.matches && noteExpanded && ev.key === "Escape") {
          ev.stopPropagation();
          collapseNote();
        }
      });

      const controls = [document.getElementById("map-scale"), document.getElementById("measure-box") || document.querySelector(".measure-box"), document.getElementById("legend"), document.getElementById("right-stack")].filter(Boolean);
      const mutations = new MutationObserver(scheduleNotePlace);
      mutations.observe(document.body, { attributes: true, attributeFilter: ["class", "style"] });
      controls.forEach((el) => mutations.observe(el, { attributes: true, childList: true, subtree: true, attributeFilter: ["class", "style", "hidden"] }));
      if (window.ResizeObserver) {
        const sizes = new ResizeObserver(scheduleNotePlace);
        [host, ...controls, document.getElementById("scalebar")].filter(Boolean).forEach((el) => sizes.observe(el));
      }
      window.addEventListener("resize", scheduleNotePlace);
      if (window.visualViewport) window.visualViewport.addEventListener("resize", scheduleNotePlace);
      document.addEventListener("transitionend", (ev) => {
        if (noteMobile.matches && controls.some((el) => el === ev.target || el.contains(ev.target))) scheduleNotePlace();
      });
      document.addEventListener("animationend", (ev) => {
        if (noteMobile.matches && controls.some((el) => el === ev.target || el.contains(ev.target))) scheduleNotePlace();
      });
      map.on("move", scheduleNotePlace);
      const changed = () => updateNoteCard();
      if (noteMobile.addEventListener) noteMobile.addEventListener("change", changed);
      else if (noteMobile.addListener) noteMobile.addListener(changed);
      return noteCard;
    }
    function shortKindLabel(n) {
      if (n.kind === "hydro") return t("note200.hydro");
      if (n.kind === "forecast") return t("note200.forecastShort");
      return t("note200.geo");
    }
    function renderCard(sheet) {
      if (map.getZoom() < 7) return;
      const card = ensureCard();
      const notes = sheetNotes(sheet);
      if (noteSheet !== sheet.id) {
        noteExpanded = false;
        noteSheet = sheet.id;
      }
      card.dataset.sheet = sheet.id;
      const esc = (v) => String(v == null ? "" : v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
      const multi = notes.length > 1;
      const links = notes.map((n) => {
        const label = multi ? kindLabel(n) : t("note200.title");
        const sub = multi ? t("note200.title") : kindLabel(n);
        return '<a class="g200-note-btn" href="' + esc(n.url) + '" target="_blank" rel="noopener">' +
          '<span class="g200-note-btn-t">' + esc(label) + '</span>' +
          '<span class="g200-note-btn-s">' + esc(sub) + (n.pages ? ", " + esc(t("note200.pages", { n: n.pages })) : "") + "</span></a>";
      }).join("");
      const mobileLinks = notes.map((n) =>
        '<a class="g200-note-btn g200-note-row" href="' + esc(n.url) + '" target="_blank" rel="noopener">' +
        '<span class="g200-note-btn-t">' + esc(shortKindLabel(n)) + '</span>' +
        (n.pages ? '<span class="g200-note-btn-s">' + esc(t("note200.pages", { n: n.pages })) + "</span>" : "") +
        "</a>"
      ).join("");
      const pillLabel = multi ? t("note200.pillMulti", { n: notes.length }) : t("note200.pill");
      const html = '<button type="button" class="g200-note-pill" aria-expanded="false" aria-controls="geo200-note-mobile">' +
        '<span class="g200-note-icon" aria-hidden="true">📄</span><span class="g200-note-pill-text"><strong>' +
        esc(sheet.id).replace(/_/g, "_<wbr>") + '</strong> · ' + esc(pillLabel) + '</span></button>' +
        '<div class="g200-note-head"><span class="g200-note-id">' + esc(sheet.id).replace(/_/g, "_<wbr>") + '</span>' +
        '<span class="g200-note-scale">1:200 000</span>' +
        '<button type="button" class="g200-note-x" aria-label="' + esc(t("note200.close")) + '">&times;</button></div>' +
        '<div class="g200-note-links g200-note-desktop">' + links + "</div>" +
        '<div class="g200-note-links g200-note-mobile" id="geo200-note-mobile">' + mobileLinks + "</div>";
      if (card.dataset.rendered !== html) {
        const active = document.activeElement;
        const focused = active && card.contains(active) ? active.className : "";
        const focusedHref = active && card.contains(active) ? active.getAttribute("href") : null;
        card.innerHTML = html;
        card.dataset.rendered = html;
        if (focused && noteMobile.matches) {
          const candidates = Array.from(card.querySelectorAll("button, a"));
          const next = candidates.find((el) => el.className === focused && el.getAttribute("href") === focusedHref);
          if (next) next.focus({ preventScroll: true });
        }
      }
      card.hidden = false;
      syncNoteState();
    }
    function updateNoteCard() {
      if (!notesOn) return;
      if (!on || !layerShown() || !meta || map.getZoom() < 7) {
        if (noteCard) noteCard.hidden = true;
        pinnedId = null;
        resetNoteExpansion();
        return;
      }
      let sheet = null;
      if (pinnedId) sheet = meta.sheets.find((s) => s.id === pinnedId) || null;
      if (!sheet || !sheetNotes(sheet).length) {
        pinnedId = null;
        sheet = sheetAt(map.getCenter());
      }
      if (!sheet || !sheetNotes(sheet).length) {
        if (noteCard) noteCard.hidden = true;
        dismissedId = null;
        resetNoteExpansion();
        return;
      }
      if (noteMobile.matches) dismissedId = null;
      if (dismissedId === sheet.id && !pinnedId) {
        if (noteCard) noteCard.hidden = true;
        return;
      }
      if (dismissedId && dismissedId !== sheet.id) dismissedId = null;
      renderCard(sheet);
    }
    if (notesOn) {
      map.on("moveend", updateNoteCard);
      let noteZoomAllowed = map.getZoom() >= 7;
      map.on("zoom", () => {
        const allowed = map.getZoom() >= 7;
        if (allowed === noteZoomAllowed) return;
        noteZoomAllowed = allowed;
        updateNoteCard();
      });
      map.on("zoomend", () => {
        noteZoomAllowed = map.getZoom() >= 7;
        updateNoteCard();
      });
      map.on("click", (e) => {
        if (!on || !layerShown() || !meta) return;
        if (map.getZoom() < 7) {
          pinnedId = null;
          updateNoteCard();
          return;
        }
        if (e.originalEvent && e.originalEvent.defaultPrevented) return;
        const s = sheetAt(e.lngLat);
        if (s && sheetNotes(s).length) {
          pinnedId = s.id;
          dismissedId = null;
          renderCard(s);
        } else if (pinnedId) {
          pinnedId = null;
          updateNoteCard();
        }
      });
      if (window.atlasI18n && window.atlasI18n.onChange) window.atlasI18n.onChange(() => updateNoteCard());
    }

    async function load() {
      const r = await fetch(cfg.data, { credentials: "same-origin" });
      if (!r.ok) throw new Error("sheets " + r.status);
      meta = await r.json();
      addOutlineLayers();
      syncScans();
      updateNoteCard();
    }

    function setOn(v) {
      on = !!v;
      setBtn(on);
      if (!on && window.atlasLegend200 && !anyVsegeiOn(key)) window.atlasLegend200.close();
      visOutlines();
      syncScans();
      updateNoteCard();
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
