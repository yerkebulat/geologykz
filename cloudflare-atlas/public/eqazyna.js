/* Solid-mineral licenses and contracts via the kzgeology-eqazyna relay. On by default. */
(function () {
  function creditHtml() {
    return t('kv.source') + ': <a href="https://minerals.e-qazyna.kz/ru/contracts-map" target="_blank" rel="noopener">Unified Subsoil Use Platform, minerals.e-qazyna.kz</a>';
  }
  function t(key, vars) { return (window.atlasI18n && window.atlasI18n.t) ? window.atlasI18n.t(key, vars) : key; }
  const esc = (s) => String(s == null || s === "" ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const cfg = () => window.EQAZYNA_CONFIG || {};
  const worker = () => String(cfg().workerUrl || "").replace(/\/+$/, "");

  const SHORT_KEY = {
    "Exploration license": "lic.exploration",
    "Extraction license": "lic.extraction",
    "Exploration and extraction license": "lic.explExtract",
    "Exploration contract": "lic.explContract",
    "Extraction contract": "lic.extContract",
    "Exploration and extraction contract": "lic.bothContract",
    "Revoked exploration license": "lic.revoked"
  };
  // Display colors grouped by activity. Apply these to relay data as well,
  // including cached responses from the separately deployed relay.
  const PALETTE = {
    "Exploration license": { color: "#1d6fa8", outline: "#1d6fa8", opacity: 0.55 },
    "Extraction license": { color: "#f20d0d", outline: "#b80000", opacity: 0.64 },
    "Exploration and extraction license": { color: "#ffe1f2", outline: "#b83280", opacity: 0.8 },
    "Exploration contract": { color: "#45d0ff", outline: "#075985", opacity: 0.64 },
    "Extraction contract": { color: "#850f30", outline: "#5f0822", opacity: 0.64 },
    "Exploration and extraction contract": { color: "#ed72ae", outline: "#a3196a", opacity: 0.64 }
  };
  function paletteFor(it) {
    if (!it || it.group === "pugfn" || it.group === "revoked") return null;
    return Object.prototype.hasOwnProperty.call(PALETTE, it.label) ? PALETTE[it.label] : null;
  }
  function withPalette(it) {
    const p = paletteFor(it);
    return p ? Object.assign({}, it, { color: p.color }) : it;
  }
  function swatchStyle(it, fallback) {
    const p = paletteFor(it);
    const color = p ? p.color : ((it && it.color) || fallback);
    let style = "background:" + esc(color);
    if (p) {
      style += ";border-color:" + esc(p.outline);
      if (it.group === "contract" || / contract$/.test(it.label || "")) style += ";border-width:2px;border-style:solid";
    }
    return style;
  }

  function shortLabel(label) {
    return SHORT_KEY[label] ? t(SHORT_KEY[label]) : (label || "");
  }
  function licenseNext(it) {
    if (it.group === "revoked") return t("lic.revokedNote");
    return t("lic.notOpen");
  }
  function popupHtml(items, loading, err) {
    const rows = (items || []).map((it) => {
      const links = [];
      if (it.locUrl) links.push('<a href="' + esc(it.locUrl) + '" target="_blank" rel="noopener">' + t('lic.official') + '</a>');
      if (it.applicantUrl) links.push('<a href="' + esc(it.applicantUrl) + '" target="_blank" rel="noopener">' + t('lic.holder') + '</a>');
      const label = shortLabel(it.label);
      return (
        '<div class="eqazyna-item">' +
        '<div class="eqazyna-head"><span class="popup-swatch" style="' + swatchStyle(it, "#888") + '"></span><strong>' +
        esc(it.title || it.company || t("lic.unknown")) + "</strong></div>" +
        (label ? "<div>" + esc(label) + "</div>" : "") +
        '<p class="process-next">' + esc(licenseNext(it)) + "</p>" +
        (it.number ? "<div>" + t("kv.number") + ": " + esc(it.number) + "</div>" : "") +
        (it.status ? "<div>" + t("kv.status") + ": " + esc(it.status) + "</div>" : "") +
        (it.issued ? "<div>" + t("kv.issued") + ": " + esc(it.issued) + "</div>" : "") +
        (links.length ? '<div class="eqazyna-links">' + links.join(" · ") + "</div>" : "") +
        "</div>"
      );
    }).join("");
    return (
      '<div class="eqazyna-pop"><div class="eqazyna-body">' +
      (err ? '<p class="eqazyna-err">' + esc(err) + "</p>" : "") +
      (loading && !rows ? "<p>" + t("loading.details") + "</p>" : "") +
      (loading && rows ? '<p class="eqazyna-loading">' + t('loading.details') + '</p>' : "") +
      (rows || (!loading && !err ? "<p>" + t("loading.noAttrs") + "</p>" : "")) +
      '<p class="eqazyna-credit">' + creditHtml() + "</p></div></div>"
    );
  }

  function legendRows(meta) {
    if (!meta || !meta.layers) return "";
    return meta.layers.map((l) =>
      '<div class="lg-row"><span class="sw" style="' + swatchStyle(l, "#888") + '"></span><span>' + esc(shortLabel(l.label)) + "</span></div>"
    ).join("");
  }

  window.initAtlasEqazyna = function (map, hooks) {
    const tg = document.getElementById("eqazyna-toggle");
    const status = document.getElementById("eqazyna-status");
    const legend = document.getElementById("eqazyna-legend");
    if (!tg || !map) return;

    const hooksSafe = hooks || {};
    const EMPTY = { type: "FeatureCollection", features: [] };
    if (!map.getSource("eqazyna")) {
      map.addSource("eqazyna", {
        type: "geojson",
        data: EMPTY,
        promoteId: "id",
        attribution: "Unified Subsoil Use Platform, minerals.e-qazyna.kz"
      });
    }

    function firstSymbolId() {
      const layers = map.getStyle().layers || [];
      const l = layers.find((x) => x.type === "symbol");
      return l && l.id;
    }

    // Park license fill+outline just under basemap labels, and above every
    // atlas overlay and main-map layer, regardless of the order they were added.
    function beforeId() {
      return firstSymbolId();
    }

    function addLayers() {
      const before = beforeId();
      if (!map.getLayer("eqazyna-fill")) {
        map.addLayer({
          id: "eqazyna-fill",
          type: "fill",
          source: "eqazyna",
          layout: { visibility: "none" },
          paint: {
            "fill-color": ["coalesce", ["get", "color"], "#1d6fa8"],
            "fill-opacity": ["case", ["==", ["get", "group"], "revoked"], 0.3, ["to-number", ["coalesce", ["get", "fillOpacity"], 0.55]]]
          }
        }, before);
      }
      // White casing under the colored outline so block edges stay readable
      // over dark faults and busy lithology.
      if (!map.getLayer("eqazyna-casing")) {
        map.addLayer({
          id: "eqazyna-casing",
          type: "line",
          source: "eqazyna",
          layout: { visibility: "none" },
          paint: {
            "line-color": "#ffffff",
            "line-width": ["interpolate", ["linear"], ["zoom"],
              4, ["case", ["==", ["get", "group"], "contract"], 2.7, 1.6],
              9, ["case", ["==", ["get", "group"], "contract"], 4, 3.2]],
            "line-opacity": 0.85
          }
        }, before);
      }
      if (!map.getLayer("eqazyna-line")) {
        map.addLayer({
          id: "eqazyna-line",
          type: "line",
          source: "eqazyna",
          layout: { visibility: "none" },
          paint: {
            "line-color": ["coalesce", ["get", "outline"], ["get", "color"], "#1d6fa8"],
            "line-width": ["interpolate", ["linear"], ["zoom"],
              4, ["case", ["boolean", ["feature-state", "hover"], false], 2.6, ["==", ["get", "group"], "contract"], 1.5, 0.9],
              9, ["case", ["boolean", ["feature-state", "hover"], false], 3.2, ["==", ["get", "group"], "contract"], 2.5, 1.8]],
            "line-opacity": 1
          }
        }, before);
      }
      syncOrder();
    }

    const LIC_IDS = ["eqazyna-fill", "eqazyna-casing", "eqazyna-line"];

    // Draw order is decided in one place (layer-order.js, run by app.js).
    function syncOrder() {
      if (window.atlasOrderLayers) window.atlasOrderLayers();
    }

    const EQ_STORE = "atlas-eqazyna-v2";
    let loaded = null, hover = null, popup = null, meta = null, on = true, loading = false;
    try {
      const s = localStorage.getItem(EQ_STORE);
      if (s !== null) on = s === "1";
    } catch (e) {}

    function setStatus(text, show) {
      if (!status) return;
      status.hidden = !show;
      status.textContent = text || "";
    }

    function renderPanelLegend() {
      if (hooksSafe.onUpdate) hooksSafe.onUpdate();
    }

    function visible(show) {
      let vis = show ? "visible" : "none";
      if (show && window.atlasLayerVisible && !window.atlasLayerVisible("eq")) vis = "none";
      LIC_IDS.forEach((id) => {
        if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", vis);
      });
    }

    function syncToggle() {
      tg.classList.toggle("on", on);
      tg.setAttribute("aria-pressed", on);
    }

    let doneText = "";
    function load() {
      if (loaded) { if (doneText) setStatus(doneText, true); return loaded; }
      const base = worker();
      if (!base) {
        setStatus(t("loading.relayMissing"), true);
        return Promise.reject(new Error("missing worker url"));
      }
      setStatus(t("loading.licenses"), true);
      loading = true;
      if (hooksSafe.onUpdate) hooksSafe.onUpdate();
      loaded = Promise.all([
        fetch(base + "/").then((r) => r.json()),
        fetch(base + "/layers").then((r) => {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.json();
        })
      ]).then(([info, fc]) => {
        meta = info && Array.isArray(info.layers) ? Object.assign({}, info, { layers: info.layers.map(withPalette) }) : info;
        if (fc && Array.isArray(fc.features)) {
          fc.features = fc.features.map((f) => {
            const p = f && paletteFor(f.properties);
            return p ? Object.assign({}, f, { properties: Object.assign({}, f.properties, { color: p.color, outline: p.outline, fillOpacity: p.opacity }) }) : f;
          });
        }
        renderPanelLegend();
        map.getSource("eqazyna").setData(fc);
        doneText = "";
        if (on) setStatus("", false);
        loading = false;
        if (hooksSafe.onUpdate) hooksSafe.onUpdate();
        return fc;
      }).catch((err) => {
        loaded = null;
        loading = false;
        console.error("e-qazyna layer failed", err);
        setStatus(t("loading.licensesFail"), true);
        if (hooksSafe.onUpdate) hooksSafe.onUpdate();
        throw err;
      });
      return loaded;
    }

    function set(next) {
      on = !!next;
      try { localStorage.setItem(EQ_STORE, on ? "1" : "0"); } catch (e) {}
      syncToggle();
      visible(on);
      renderPanelLegend();
      if (on) {
        syncOrder();
        load();
      }
      else {
        if (popup) { popup.remove(); popup = null; }
        setStatus("", false);
      }
      if (hooksSafe.onUpdate) hooksSafe.onUpdate();
    }

    addLayers();
    tg.addEventListener("click", (e) => { e.stopPropagation(); set(!on); });
    syncToggle();
    if (on) set(true);

    map.on("mousemove", "eqazyna-fill", (e) => {
      const f = e.features && e.features[0];
      if (!f) return;
      if (hover !== null) map.setFeatureState({ source: "eqazyna", id: hover }, { hover: false });
      hover = f.id;
      map.setFeatureState({ source: "eqazyna", id: hover }, { hover: true });
    });
    map.on("mouseleave", "eqazyna-fill", () => {
      if (hover !== null) map.setFeatureState({ source: "eqazyna", id: hover }, { hover: false });
      hover = null;
    });

    function licenseHits(point) {
      if (!on || !map.getLayer("eqazyna-fill")) return [];
      const fs = map.queryRenderedFeatures(point, { layers: ["eqazyna-fill"] });
      const seen = new Set(), out = [];
      fs.forEach((f) => {
        const id = String((f.properties && f.properties.id) || f.id || "");
        if (seen.has(id)) return;
        seen.add(id);
        out.push(f);
      });
      return out;
    }

    window.atlasEqazyna = {
      isOn: () => on,
      hit: (point) => licenseHits(point).length > 0,
      hits: (point) => licenseHits(point),
      popupHtml,
      clickDetails: (lngLat) => {
        const base = worker();
        const q = base + "/click?lng=" + encodeURIComponent(lngLat.lng) + "&lat=" + encodeURIComponent(lngLat.lat);
        return fetch(q).then((r) => {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.json();
        }).then((data) => (data.features && data.features.length ? data.features.map(withPalette) : []));
      },
      closePopup: () => { if (popup) { popup.remove(); popup = null; } },
      syncOrder,
      legendHtml: () => {
        if (!on || !meta) return "";
        return '<div class="lg-map" data-layer="eq">' + t('layer.licenses') + '</div>' + legendRows(meta);
      },
      layers: () => (on ? LIC_IDS.filter((id) => map.getLayer(id)) : []),
      setOn: set,
      isLoading: () => !!loading,
      stack: () => (map.getStyle().layers || []).map((l) => ({ id: l.id, type: l.type }))
    };
  };
})();
