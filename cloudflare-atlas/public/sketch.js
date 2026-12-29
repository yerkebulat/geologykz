// Drawing studio. Loaded before app.js; app.js calls window.atlasInitSketch(deps) once the map exists.
(function () {
  window.atlasInitSketch = function (deps) {
    const { map, t, $, phone, placeToolBtn, orderLayers, closeFeaturePopup, clearSel } = deps;
      const box = $('measure-box');
      if (!box) return;
      const STORE = 'atlas-sketch-v2';
      const V1 = 'atlas-sketch-v1';
      const SRC = 'atlas-sketch';
      const SELS = 'atlas-sketch-sel';
      const SEL_EMPTY = { type: 'FeatureCollection', features: [] };
      const LIDS = ['atlas-sketch-fill', 'atlas-sketch-fill-pattern', 'atlas-sketch-line', 'atlas-sketch-line-dash', 'atlas-sketch-line-dot', 'atlas-sketch-geo-fault', 'atlas-sketch-geo-thrust', 'atlas-sketch-geo-anticline', 'atlas-sketch-geo-syncline', 'atlas-sketch-symbol'];
      const COLOURS = [
        { id: 'red', hex: '#dc2626', labelKey: 'color.red' },
        { id: 'black', hex: '#1c1917', labelKey: 'color.black' },
        { id: 'blue', hex: '#1d4ed8', labelKey: 'color.blue' },
        { id: 'yellow', hex: '#eab308', labelKey: 'color.yellow' }
      ];
      const QUICK = COLOURS.map(c => c.hex.toLowerCase());
      const SHAPES = ['line', 'arrow', 'rect', 'ellipse', 'polygon'];
      const DASHES = ['solid', 'dash', 'dot'];
      const PATS = ['solid', 'dots', 'hatch', 'crosshatch', 'brick'];
      const LAYER_RANK = { 'atlas-sketch-fill': 0, 'atlas-sketch-fill-pattern': 0, 'atlas-sketch-halo': 1, 'atlas-sketch-line': 2, 'atlas-sketch-line-dash': 3, 'atlas-sketch-line-dot': 4, 'atlas-sketch-geo-fault': 2, 'atlas-sketch-geo-thrust': 2, 'atlas-sketch-geo-anticline': 2, 'atlas-sketch-geo-syncline': 2, 'atlas-sketch-symbol': 6 };
      const ico = {
        hand: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>',
        select: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" d="M6 4l12 8.2-5.6 1.1L9.6 19.5z"/></svg>',
        pencil: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8.2 17.8 4 19l1.2-4.2Z"/><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" d="m14.2 5.8 3 3"/></svg>',
        bezier: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" d="M5 18.5C5 10.5 19 13.5 19 5.5"/><path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" d="M5 18.5V11M19 5.5V13" opacity="0.55"/><circle cx="5" cy="18.5" r="2.2" fill="currentColor"/><circle cx="19" cy="5.5" r="2.2" fill="currentColor"/><circle cx="5" cy="11" r="1.4" fill="currentColor" opacity="0.65"/><circle cx="19" cy="13" r="1.4" fill="currentColor" opacity="0.65"/></svg>',
        fill: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M10.5 3.5 18 11l-6.4 6.4a1.6 1.6 0 0 1-2.2 0L4 12a1.6 1.6 0 0 1 0-2.2z"/><path fill="currentColor" d="M4.6 11h12.6l-5.6 5.6a1.6 1.6 0 0 1-2.2 0z"/><path fill="currentColor" d="M20 14.5s2 2.4 2 3.6a2 2 0 0 1-4 0c0-1.2 2-3.6 2-3.6z"/></svg>',
        eraser: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/></svg>',
        undo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M8 8H4v4"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M5.2 15.2A7 7 0 1 0 6 8.4"/></svg>',
        redo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M16 8h4v4"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M18.8 15.2A7 7 0 1 1 18 8.4"/></svg>',
        clear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M6 7h12M9 7V5.8A1.8 1.8 0 0 1 10.8 4h2.4A1.8 1.8 0 0 1 15 5.8V7m-7.2 0 0.6 11.2A1.8 1.8 0 0 0 10.2 20h3.6a1.8 1.8 0 0 0 1.8-1.8L16.2 7"/></svg>',
        line: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M5 19 19 5"/></svg>',
        arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M5 19 19 5M13 5h6v6"/></svg>',
        rect: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="5.5" width="15" height="13" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
        ellipse: '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="12" rx="8.5" ry="6.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
        polygon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M12 4l7 5-2.6 8h-8.8L5 9z"/></svg>',
        text: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M5 6h14M12 6v12M8 18h8"/></svg>',
        solid: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M4 12h16"/></svg>',
        dash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M4 12h3.5M9.5 12h3.5M15 12h3.5"/></svg>',
        dot: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="18" cy="12" r="1.5" fill="currentColor"/></svg>',
        geoNone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M4 12h16"/></svg>',
        geoFault: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M4 12h16M12 12V6"/></svg>',
        geoThrust: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M4 12h16"/><path fill="currentColor" d="M8 12l2-2.5 2 2.5zM14 12l2-2.5 2 2.5z"/></svg>',
        geoAnticline: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M4 12h16"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M7 10l-2 2 2 2M17 10l2 2-2 2"/></svg>',
        geoSyncline: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M4 12h16"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M5 10l2 2-2 2M19 10l-2 2 2 2"/></svg>',
        geoInferred: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M4 12h7M16 12h4"/></svg>',
        geoConcealed: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="18" cy="12" r="1.5" fill="currentColor"/></svg>',
        geoFlip: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M4 12h16M8 9l-3 3 3 3M16 9l3 3-3 3"/></svg>',
        symStrike: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M3 7h18M12 7v12"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M15 16h5"/></svg>',
        symSample: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6" fill="currentColor"/><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
        symOutcrop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M7 7l10 10M17 7 7 17"/></svg>',
        symWell: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path fill="none" stroke="currentColor" stroke-width="2" d="M12 7.5v9M7.5 12h9"/></svg>',
        delete: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 7h16M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7m3 0-.6 12a2 2 0 0 1-2 1.9H8.6a2 2 0 0 1-2-1.9L6 7"/></svg>',
        panel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="12" r="2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17" cy="17" r="2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
        collapse: '<svg viewBox="0 0 24 24" class="sketch-collapse-ico" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M15 5l-7 7 7 7"/></svg>',
        rename: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8.5 17.5 4 19l1.5-4.5Z"/></svg>',
        layers: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M12 3 3 8l9 5 9-5-9-5z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="m3 13 9 5 9-5"/></svg>',
        eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
        eyeOff: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M3 3l18 18M10.6 5.9A9.5 9.5 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.5 3.4M6.2 6.2A16.5 16.5 0 0 0 2.5 12S6 18.5 12 18.5c1.2 0 2.3-.2 3.3-.6"/></svg>',
        up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 19V5M6 11l6-6 6 6"/></svg>',
        down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 5v14M6 13l6 6 6-6"/></svg>',
        plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 5v14M5 12h14"/></svg>',
        export: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/></svg>',
        import: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 19V8m0 0-4 4m4-4 4 4M5 4h14"/></svg>'
      };
      const GEOS = [
        { id: 'none', icon: ico.geoNone, labelKey: 'sketch.geoNone', shortKey: 'sketch.geoNone' },
        { id: 'fault', icon: ico.geoFault, labelKey: 'sketch.geoFault', shortKey: 'sketch.geoFault' },
        { id: 'thrust', icon: ico.geoThrust, labelKey: 'sketch.geoThrust', shortKey: 'sketch.geoThrust' },
        { id: 'anticline', icon: ico.geoAnticline, labelKey: 'sketch.geoAnticline', shortKey: 'sketch.geoAnticline' },
        { id: 'syncline', icon: ico.geoSyncline, labelKey: 'sketch.geoSyncline', shortKey: 'sketch.geoSyncline' },
        { id: 'inferred', icon: ico.geoInferred, labelKey: 'sketch.geoInferred', shortKey: 'sketch.geoInferred' },
        { id: 'concealed', icon: ico.geoConcealed, labelKey: 'sketch.geoConcealed', shortKey: 'sketch.geoConcealed' }
      ];
      const GEO_SPACING = { fault: 28, thrust: 30, anticline: 140, syncline: 140 };
      const GEO_PR = 6; // geology tick images are drawn large and scaled down, so thick lines stay crisp and the atlas does not bleed
      const SYMS = ['strike', 'sample', 'outcrop', 'well'];
      const SYM_KEYS = { strike: 'sketch.symStrike', sample: 'sketch.symSample', outcrop: 'sketch.symOutcrop', well: 'sketch.symWell' };
      const SYM_SHORT_KEYS = { strike: 'sketch.symStrikeShort', sample: 'sketch.symSample', outcrop: 'sketch.symOutcrop', well: 'sketch.symWell' };
      const TOOL_NAME_KEYS = { hand: 'tool.hand', select: 'tool.select', pencil: 'tool.pencil', bezier: 'tool.bezier', shape: 'tool.shapes', fill: 'tool.fill', erase: 'tool.eraser', text: 'tool.text', symbol: 'tool.symbol' };
      const SYM_ICO = { strike: 'symStrike', sample: 'symSample', outcrop: 'symOutcrop', well: 'symWell' };
      const SYM_RADIUS = { strike: 24, sample: 14, outcrop: 13, well: 13 };
      const VALID_TABS = ['draw', 'shapes', 'text', 'symbols', 'layers', 'export'];
      let on = false, tool = 'pencil', shape = 'line';
      let panelOpen = false, tab = 'draw', panelView = 'tool';
      let clearConfirm = false, clearConfirmTimer = null;
      let colour = COLOURS[0].hex, width = 2.5, dash = 'solid', pat = 'solid', eraser = 22;
      let geo = 'none', geoFlip = false;
      let fontSel = 'serif', textSize = 16, textBold = false, textBg = 'none';
      let symKind = 'strike', symSize = 1, symStrike = 0, symDip = 30;
      let recent = [];
      let features = [], undoStack = [], redoStack = [], nextId = 1;
      let pointers = new Set(), pending = null, live = null, livePts = null, shapeStart = null;
      let polyVerts = null, polyHover = null;
      let bez = null, bezDrag = null, bezHover = null;
      let erasePrevJSON = null, eraseChanged = false, lastErase = null;
      let arrowRaf = 0;
      let selIds = [], drag = null, selRaf = 0, widthPrevJSON = null, lastBendTap = 0;
      let boxSel = null, boxSelTimer = 0, spaceHeld = false, panPtr = null;
      let textEditor = null, textImgProps = new Map(), geoImgProps = new Map(), symImgProps = new Map(), patImgProps = new Map(), textSizePrevJSON = null;
      let symSizePrevJSON = null, symStrikePrevJSON = null, symDipPrevJSON = null;
      let lastTextTap = 0, lastTextTapId = null;
      let altHeld = false;
      let layers = defaultLayers();
      let activeLayer = layers[0].id;
      let layerSeq = 2;
      let layerRename = null, layerDeleteConfirm = null, layerOpPrevJSON = null, lastLayerTap = 0;

      function validFeature(f) {
        return f && f.type === 'Feature' && f.properties && f.geometry &&
          (f.geometry.type === 'LineString' || f.geometry.type === 'Polygon' || f.geometry.type === 'Point') &&
          Array.isArray(f.geometry.coordinates);
      }
      function migrate() {
        try {
          const v1 = JSON.parse(localStorage.getItem(V1) || 'null');
          if (v1 && Array.isArray(v1.features)) {
            features = v1.features
              .filter(f => f && f.geometry && f.geometry.type === 'LineString' && Array.isArray(f.geometry.coordinates) && f.properties)
              .map(f => ({ type: 'Feature', properties: { id: f.properties.id, kind: 'free', colour: f.properties.colour || COLOURS[0].hex, width: f.properties.width || 2.5, dash: 'solid', fill: null }, geometry: f.geometry }));
            features.forEach(f => { const id = Number(f.properties.id); if (isFinite(id) && id >= nextId) nextId = id + 1; });
          }
          if (v1 && COLOURS.some(c => c.hex === v1.colour)) colour = v1.colour;
          if (v1 && (v1.width === 2.5 || v1.width === 6)) width = v1.width;
        } catch (e) {}
      }
      function load() {
        try {
          const raw = JSON.parse(localStorage.getItem(STORE) || 'null');
          if (raw && Array.isArray(raw.features)) {
            features = raw.features.filter(validFeature);
            features.forEach(f => { const id = Number(f.properties.id); if (isFinite(id) && id >= nextId) nextId = id + 1; });
          }
          if (raw) {
            layers = normalizeLayers(raw.layers);
            activeLayer = (raw.activeLayer != null && layers.some(l => String(l.id) === String(raw.activeLayer))) ? raw.activeLayer : layers[0].id;
            if (COLOURS.some(c => c.hex === raw.colour)) colour = raw.colour;
            if (typeof raw.width === 'number' && raw.width >= 1 && raw.width <= 12) width = raw.width;
            if (DASHES.indexOf(raw.dash) >= 0) dash = raw.dash;
            if (PATS.indexOf(raw.pat) >= 0) pat = raw.pat;
            if (typeof raw.eraser === 'number') eraser = Math.max(6, Math.min(60, raw.eraser));
            if (raw.fontSel === 'serif' || raw.fontSel === 'sans') fontSel = raw.fontSel;
            if (typeof raw.textSize === 'number') textSize = Math.max(10, Math.min(48, raw.textSize));
            if (typeof raw.textBold === 'boolean') textBold = raw.textBold;
            if (['none', 'white', 'dark', 'tint'].indexOf(raw.textBg) >= 0) textBg = raw.textBg;
            if (GEOS.some(g => g.id === raw.geo)) geo = raw.geo;
            if (typeof raw.geoFlip === 'boolean') geoFlip = raw.geoFlip;
            if (SYMS.indexOf(raw.sym) >= 0) symKind = raw.sym;
            if (typeof raw.symSize === 'number') symSize = Math.max(0.6, Math.min(2, raw.symSize));
            if (typeof raw.symStrike === 'number') symStrike = ((Math.round(raw.symStrike) % 360) + 360) % 360;
            if (typeof raw.symDip === 'number') symDip = Math.max(0, Math.min(90, Math.round(raw.symDip)));
            if (Array.isArray(raw.recent)) recent = raw.recent.filter(r => /^#[0-9a-f]{6}$/i.test(r) && QUICK.indexOf(r.toLowerCase()) < 0).slice(0, 3);
            if (VALID_TABS.indexOf(raw.tab) >= 0) {
              tab = raw.tab;
              panelView = (tab === 'layers' || tab === 'export') ? tab : 'tool';
            }
          } else {
            migrate();
          }
          normalizeFeatureLayers();
          normalizeSymbols();
        } catch (e) {}
      }
      load();

      let btn = $('sketch-btn');
      if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'sketch-btn';
        btn.className = 'measure-btn';
        btn.setAttribute('aria-pressed', 'false');
        btn.setAttribute('aria-label', t('tool.sketch'));
        btn.title = t('tool.sketch');
        btn.innerHTML = ico.pencil;
        placeToolBtn(btn);
      }

      const bar = document.createElement('div');
      bar.id = 'sketch-bar';
      bar.className = 'sketch-bar';
      bar.hidden = true;
      function makeRow() { const r = document.createElement('div'); r.className = 'sketch-row'; return r; }
      function mkBtn(attrs, html) { const b = document.createElement('button'); b.type = 'button'; for (const k in attrs) b.setAttribute(k, attrs[k]); b.innerHTML = html; return b; }
      // Desktop shortcut letters shown in tooltips.
      const KBD = phone ? {} : { 'tool.pencil': 'B', 'tool.eraser': 'E', 'tool.bezier': 'P', 'tool.select': 'V', 'tool.hand': 'H', 'tool.text': 'T', 'tool.undo': 'Ctrl+Z', 'tool.redo': 'Ctrl+Shift+Z', 'tool.width': '[ ]' };
      function labelEl(el, key) {
        el.setAttribute('data-tkey', key);
        if (KBD[key]) el.setAttribute('data-kbd', KBD[key]);
        el.title = t(key) + (KBD[key] ? ' (' + KBD[key] + ')' : '');
        el.setAttribute('aria-label', t(key));
      }
      const colourInputs = [], recentWraps = [], customLabels = [];
      function bindColourInput(input) {
        input.addEventListener('input', () => { colour = input.value; renderBar(); paint(); });
        input.addEventListener('change', () => {
          const c = input.value;
          colour = c;
          const low = c.toLowerCase();
          if (QUICK.indexOf(low) < 0) {
            recent = recent.filter(r => r.toLowerCase() !== low);
            recent.unshift(c);
            if (recent.length > 3) recent = recent.slice(0, 3);
          }
          recolourSelection(c);
          save(); renderBar(); paint();
        });
      }
      function buildColours() {
        const wrap = document.createElement('div');
        wrap.className = 'sketch-colours';
        const quickWrap = document.createElement('div');
        quickWrap.className = 'sketch-colours-quick';
        COLOURS.forEach(c => {
          const b = mkBtn({ 'data-colour': c.hex, class: 'sketch-color' }, '<span class="sketch-sw" style="background:' + c.hex + '"></span>');
          labelEl(b, c.labelKey);
          quickWrap.appendChild(b);
        });
        const customLabel = document.createElement('label');
        customLabel.className = 'sketch-color-custom';
        labelEl(customLabel, 'tool.customColour');
        const customInput = document.createElement('input');
        customInput.type = 'color';
        customInput.className = 'sketch-color-input';
        customInput.value = colour;
        const rainbow = document.createElement('span'); rainbow.className = 'sketch-sw sketch-sw-rainbow';
        customLabel.appendChild(customInput);
        customLabel.appendChild(rainbow);
        quickWrap.appendChild(customLabel);
        const recentWrap = document.createElement('span'); recentWrap.className = 'sketch-recent';
        wrap.appendChild(quickWrap);
        wrap.appendChild(recentWrap);
        colourInputs.push(customInput);
        recentWraps.push(recentWrap);
        customLabels.push(customLabel);
        bindColourInput(customInput);
        return wrap;
      }

      const quickRow = makeRow();
      const pencilBtn = mkBtn({ 'data-tool': 'pencil' }, ico.pencil); labelEl(pencilBtn, 'tool.pencil');
      const eraseBtn = mkBtn({ 'data-tool': 'erase' }, ico.eraser); labelEl(eraseBtn, 'tool.eraser');
      const handBtn = mkBtn({ 'data-tool': 'hand' }, ico.hand); labelEl(handBtn, 'tool.hand');
      const colourSwatch = mkBtn({ 'data-act': 'colour-open', class: 'sketch-color' }, '<span class="sketch-sw sketch-sw-current"></span>'); labelEl(colourSwatch, 'tool.colour');
      const undoBtn = mkBtn({ 'data-act': 'undo' }, ico.undo); labelEl(undoBtn, 'tool.undo');
      const redoBtn = mkBtn({ 'data-act': 'redo' }, ico.redo); labelEl(redoBtn, 'tool.redo');
      function textLabel(cls, key) {
        const sp = document.createElement('span');
        sp.className = cls;
        sp.setAttribute('data-tkey', key);
        sp.setAttribute('data-tkey-text', '');
        sp.textContent = t(key);
        return sp;
      }
      function sep() {
        const d = document.createElement('span');
        d.className = 'sketch-sep';
        d.setAttribute('aria-hidden', 'true');
        return d;
      }
      const expandBtn = mkBtn({ 'data-act': 'expand', class: 'sketch-more-btn' }, ico.panel);
      expandBtn.appendChild(textLabel('sketch-more-label', 'sketch.more'));
      labelEl(expandBtn, 'sketch.more');
      quickRow.appendChild(pencilBtn); quickRow.appendChild(eraseBtn); quickRow.appendChild(handBtn); quickRow.appendChild(colourSwatch);
      quickRow.appendChild(sep());
      quickRow.appendChild(undoBtn); quickRow.appendChild(redoBtn);
      quickRow.appendChild(sep());
      quickRow.appendChild(expandBtn);
      const barExitBtn = mkBtn({ 'data-act': 'exit', class: 'sketch-exit sketch-exit-bar' }, '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></svg>');
      labelEl(barExitBtn, 'obs.close');
      quickRow.appendChild(barExitBtn);
      bar.appendChild(quickRow);

      const popover = document.createElement('div');
      popover.className = 'sketch-popover';
      popover.hidden = true;
      popover.appendChild(buildColours());
      bar.appendChild(popover);
      box.insertBefore(bar, box.firstChild);

      const panel = document.createElement('div');
      panel.id = 'sketch-panel';
      panel.className = 'sketch-panel';
      panel.hidden = true;
      (document.querySelector('.wrap') || map.getContainer() || document.body).appendChild(panel);
      function syncPanelHeight() {
        const h = panel.hidden ? 0 : Math.round(panel.getBoundingClientRect().height);
        document.documentElement.style.setProperty('--sketch-panel-h', h + 'px');
      }
      if (window.ResizeObserver) new ResizeObserver(syncPanelHeight).observe(panel);

      const head = document.createElement('div');
      head.className = 'sketch-panel-head';
      const tools = document.createElement('div');
      tools.className = 'sketch-tools';
      const panelHand = mkBtn({ 'data-tool': 'hand' }, ico.hand); labelEl(panelHand, 'tool.hand');
      const selectBtn = mkBtn({ 'data-tool': 'select' }, ico.select); labelEl(selectBtn, 'tool.select');
      const panelPencil = mkBtn({ 'data-tool': 'pencil' }, ico.pencil); labelEl(panelPencil, 'tool.pencil');
      const bezierBtn = mkBtn({ 'data-tool': 'bezier' }, ico.bezier); labelEl(bezierBtn, 'tool.bezier');
      const shapeBtn = mkBtn({ 'data-tool': 'shape' }, ico.line); labelEl(shapeBtn, 'tool.shapes');
      const fillBtn = mkBtn({ 'data-tool': 'fill' }, ico.fill); labelEl(fillBtn, 'tool.fill');
      const panelErase = mkBtn({ 'data-tool': 'erase' }, ico.eraser); labelEl(panelErase, 'tool.eraser');
      const textBtn = mkBtn({ 'data-tool': 'text' }, ico.text); labelEl(textBtn, 'tool.text');
      const symbolBtn = mkBtn({ 'data-tool': 'symbol' }, ico.symStrike); labelEl(symbolBtn, 'tool.symbol');
      const moreIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="19" cy="12" r="1.8" fill="currentColor"/></svg>';
      const extraTools = document.createElement('div');
      extraTools.id = 'sketch-extra-tools';
      extraTools.className = 'sketch-extra-tools';
      extraTools.hidden = true;
      const extraToolButtons = { bezier: bezierBtn, fill: fillBtn, text: textBtn, erase: panelErase };
      [panelHand, selectBtn, panelPencil, shapeBtn, symbolBtn, bezierBtn, fillBtn, textBtn, panelErase].forEach(b => {
        const id = b.getAttribute('data-tool');
        labelEl(b, 'tool.short.' + id);
        b.appendChild(textLabel('sketch-tool-label', 'tool.short.' + id));
        (extraToolButtons[id] ? extraTools : tools).appendChild(b);
      });
      const moreToolsBtn = mkBtn({ 'data-act': 'more-tools', class: 'sketch-more-tools', 'aria-expanded': 'false', 'aria-controls': 'sketch-extra-tools', 'aria-pressed': 'false' }, moreIcon);
      labelEl(moreToolsBtn, 'sketch.more');
      moreToolsBtn.appendChild(textLabel('sketch-tool-label', 'sketch.more'));
      tools.appendChild(moreToolsBtn);
      let moreToolsState = '';
      function setMoreTools(open) {
        extraTools.hidden = !open;
        moreToolsBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      }
      head.appendChild(tools);
      const actions = document.createElement('div');
      actions.className = 'sketch-tools-actions';
      const actLeft = document.createElement('div');
      actLeft.className = 'sketch-act-group';
      const panelUndo = mkBtn({ 'data-act': 'undo' }, ico.undo); labelEl(panelUndo, 'tool.undo');
      const panelRedo = mkBtn({ 'data-act': 'redo' }, ico.redo); labelEl(panelRedo, 'tool.redo');
      const clearBtn = mkBtn({ 'data-act': 'clear' }, ico.clear); labelEl(clearBtn, 'tool.clear');
      const deleteBtn = mkBtn({ 'data-act': 'delete' }, ico.delete); labelEl(deleteBtn, 'tool.delete');
      deleteBtn.hidden = true;
      actLeft.appendChild(panelUndo); actLeft.appendChild(panelRedo); actLeft.appendChild(clearBtn); actLeft.appendChild(deleteBtn);
      const actRight = document.createElement('div');
      actRight.className = 'sketch-act-group sketch-act-right';
      const layersViewBtn = mkBtn({ 'data-view': 'layers', class: 'sketch-view-btn' }, ico.layers);
      layersViewBtn.appendChild(textLabel('sketch-view-label', 'sketch.tab.layers'));
      labelEl(layersViewBtn, 'sketch.tab.layers');
      const exportViewBtn = mkBtn({ 'data-view': 'export', class: 'sketch-view-btn' }, ico.export);
      exportViewBtn.appendChild(textLabel('sketch-view-label', 'sketch.tab.export'));
      labelEl(exportViewBtn, 'sketch.tab.export');
      const collapseBtn = mkBtn({ 'data-act': 'collapse', class: 'sketch-collapse' }, ico.collapse); labelEl(collapseBtn, 'sketch.collapse');
      actRight.appendChild(layersViewBtn); actRight.appendChild(exportViewBtn); actRight.appendChild(collapseBtn);
      const activeName = document.createElement('div');
      activeName.className = 'sketch-active-name';
      activeName.setAttribute('aria-live', 'polite');
      actions.appendChild(actLeft); actions.appendChild(actRight);
      head.appendChild(actions);
      head.appendChild(activeName);
      const toolsCloseRow = document.createElement('div');
      toolsCloseRow.className = 'sketch-tools-close-row';
      head.insertBefore(toolsCloseRow, tools);
      toolsCloseRow.appendChild(tools);
      const panelExitBtn = mkBtn({ 'data-act': 'exit', class: 'sketch-exit' }, '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></svg>');
      labelEl(panelExitBtn, 'obs.close');
      toolsCloseRow.appendChild(panelExitBtn);
      head.insertBefore(extraTools, actions);
      panel.appendChild(head);

      function section(titleKey, withValue) {
        const wrap = document.createElement('div');
        wrap.className = 'sketch-section';
        const row = document.createElement('div');
        row.className = 'sketch-sec-head';
        const h = document.createElement('div');
        h.className = 'sketch-section-label';
        h.setAttribute('data-tkey', titleKey);
        h.setAttribute('data-tkey-text', '');
        h.textContent = t(titleKey);
        row.appendChild(h);
        let valEl = null;
        if (withValue) {
          valEl = document.createElement('span');
          valEl.className = 'sketch-val';
          row.appendChild(valEl);
        }
        wrap.appendChild(row);
        wrap._labelEl = h;
        wrap._valEl = valEl;
        return wrap;
      }

      const body = document.createElement('div');
      body.className = 'sketch-tab-body';

      const toolPane = document.createElement('div');
      toolPane.className = 'sketch-tab-pane';
      toolPane.setAttribute('data-view-pane', 'tool');

      // Shape type (two full rows)
      const secShape = section('tool.shapeType');
      const shapeGrid = document.createElement('div');
      shapeGrid.className = 'sketch-grid-shapes';
      const shapeItems = [
        ['line', 'tool.line', 'tool.line'],
        ['arrow', 'tool.arrow', 'tool.arrow'],
        ['ellipse', 'tool.ellipse', 'tool.ellipse'],
        ['rect', 'tool.rect', 'tool.rect'],
        ['polygon', 'tool.polygon', 'tool.polygon']
      ];
      shapeItems.forEach(s => {
        const b = mkBtn({ 'data-shape': s[0], class: 'sketch-tile' }, ico[s[0]]);
        b.appendChild(textLabel('sketch-tile-label', s[2]));
        labelEl(b, s[1]);
        shapeGrid.appendChild(b);
      });
      secShape.appendChild(shapeGrid);
      toolPane.appendChild(secShape);

      // Symbol type (4-col row)
      const secSym = section('sketch.symbol');
      secSym.classList.add('sketch-sec-sym');
      const symRow = document.createElement('div');
      symRow.className = 'sketch-grid-4 sketch-grid-sym';
      SYMS.forEach(sk => {
        const b = mkBtn({ 'data-sym': sk, class: 'sketch-tile' }, ico[SYM_ICO[sk]]);
        b.appendChild(textLabel('sketch-tile-label', SYM_SHORT_KEYS[sk]));
        labelEl(b, SYM_SHORT_KEYS[sk]);
        symRow.appendChild(b);
      });
      secSym.appendChild(symRow);
      toolPane.appendChild(secSym);

      // Strike & dip (right under the symbol picker)
      const secStrike = section('sketch.strike', true);
      secStrike.classList.add('sketch-strike');
      const strikeValEl = secStrike._valEl;
      const strikeDial = document.createElement('input');
      strikeDial.type = 'range';
      strikeDial.id = 'sketch-strike-dial';
      strikeDial.className = 'sketch-slider';
      strikeDial.min = '0'; strikeDial.max = '359'; strikeDial.step = '1';
      strikeDial.value = String(symStrike);
      labelEl(strikeDial, 'sketch.strike');
      const strikeRow = document.createElement('div');
      strikeRow.className = 'sketch-num-row';
      const strikeWrap = document.createElement('label');
      strikeWrap.className = 'sketch-num';
      strikeWrap.appendChild(textLabel('sketch-num-label', 'sketch.strike'));
      const strikeInput = document.createElement('input');
      strikeInput.type = 'number'; strikeInput.id = 'sketch-strike';
      strikeInput.min = '0'; strikeInput.max = '359'; strikeInput.step = '1';
      strikeInput.value = String(symStrike);
      strikeWrap.appendChild(strikeInput);
      const dipWrap = document.createElement('label');
      dipWrap.className = 'sketch-num';
      dipWrap.appendChild(textLabel('sketch-num-label', 'sketch.dip'));
      const dipInput = document.createElement('input');
      dipInput.type = 'number'; dipInput.id = 'sketch-dip';
      dipInput.min = '0'; dipInput.max = '90'; dipInput.step = '1';
      dipInput.value = String(symDip);
      dipWrap.appendChild(dipInput);
      strikeRow.appendChild(strikeWrap); strikeRow.appendChild(dipWrap);
      secStrike.appendChild(strikeRow);
      secStrike.appendChild(strikeDial);
      toolPane.appendChild(secStrike);

      // Colour
      const secColour = section('tool.colour');
      secColour.appendChild(buildColours());
      const lookRow = document.createElement('div');
      lookRow.className = 'sketch-look-row';
      toolPane.appendChild(lookRow);
      lookRow.appendChild(secColour);

      // Width / Eraser size slider with live value
      const secWidth = section('tool.width', true);
      const widthLabelEl = secWidth._labelEl;
      const widthValEl = secWidth._valEl;
      const widthSlider = document.createElement('input');
      widthSlider.id = 'sketch-width';
      widthSlider.type = 'range';
      widthSlider.className = 'sketch-slider';
      widthSlider.min = '1'; widthSlider.max = '12'; widthSlider.step = '0.5';
      widthSlider.value = String(width);
      widthSlider.setAttribute('aria-label', t('tool.width'));
      secWidth.appendChild(widthSlider);
      toolPane.appendChild(secWidth);

      // Line style (3-col row)
      const secDash = section('tool.lineStyle');
      const dashRow = document.createElement('div');
      dashRow.className = 'sketch-grid-3';
      const dashItems = [['solid', ico.solid, 'tool.lineSolid'], ['dash', ico.dash, 'tool.lineDash'], ['dot', ico.dot, 'tool.lineDot']];
      dashItems.forEach(d => {
        const b = mkBtn({ 'data-act': 'dash', 'data-dash': d[0], class: 'sketch-tile sketch-tile-sm' }, d[1]);
        b.appendChild(textLabel('sketch-tile-label', d[2]));
        labelEl(b, d[2]);
        dashRow.appendChild(b);
      });
      secDash.appendChild(dashRow);
      toolPane.appendChild(secDash);

      // Geology line styles (None across the top, then three pairs)
      const secGeo = section('sketch.geology');
      const geoRow = document.createElement('div');
      geoRow.className = 'sketch-grid-4 sketch-grid-geo';
      GEOS.forEach(g => {
        const b = mkBtn({ 'data-geo': g.id, class: 'sketch-tile' }, g.icon);
        b.appendChild(textLabel('sketch-tile-label', g.shortKey));
        labelEl(b, g.labelKey);
        geoRow.appendChild(b);
      });
      const geoFlipBtn = mkBtn({ 'data-act': 'geo-flip', class: 'sketch-geo-flip' }, ico.geoFlip);
      geoFlipBtn.appendChild(textLabel('sketch-tile-label', 'sketch.geoFlip'));
      labelEl(geoFlipBtn, 'sketch.geoFlip');
      secGeo.querySelector('.sketch-sec-head').appendChild(geoFlipBtn);
      secGeo.appendChild(geoRow);
      toolPane.appendChild(secGeo);

      // Fill pattern (3x2 grid)
      const secPat = section('sketch.fill');
      const patRow = document.createElement('div');
      patRow.className = 'sketch-grid-3';
      const patKeys = { solid: 'sketch.patSolid', dots: 'sketch.patDots', hatch: 'sketch.patHatch', crosshatch: 'sketch.patCrosshatch', brick: 'sketch.patBrick' };
      PATS.forEach(p => {
        const b = mkBtn({ 'data-pat': p, class: 'sketch-pat-btn' }, '<span class="sketch-pat-sw sketch-pat-' + p + '"></span>');
        b.appendChild(textLabel('sketch-pat-label', patKeys[p] || p));
        labelEl(b, patKeys[p] || p);
        patRow.appendChild(b);
      });
      const fillNoneBtn = mkBtn({ 'data-fill-none': '1', class: 'sketch-pat-btn' }, '<span class="sketch-pat-sw sketch-fill-none"></span>');
      fillNoneBtn.appendChild(textLabel('sketch-pat-label', 'sketch.fillNone'));
      labelEl(fillNoneBtn, 'sketch.fillNone');
      patRow.appendChild(fillNoneBtn);
      secPat.appendChild(patRow);
      toolPane.appendChild(secPat);

      // Text font & bold
      const secFont = section('sketch.textFont');
      const fontRow = document.createElement('div');
      fontRow.className = 'sketch-font-row';
      const sansBtn = mkBtn({ 'data-act': 'text-font', 'data-font': 'sans', class: 'sketch-text-opt' }, '');
      sansBtn.appendChild(textLabel('sketch-text-opt-label', 'sketch.fontSans'));
      labelEl(sansBtn, 'sketch.fontSans');
      const serifBtn = mkBtn({ 'data-act': 'text-font', 'data-font': 'serif', class: 'sketch-text-opt sketch-font-serif' }, '');
      serifBtn.appendChild(textLabel('sketch-text-opt-label', 'sketch.fontSerif'));
      labelEl(serifBtn, 'sketch.fontSerif');
      const boldBtn = mkBtn({ 'data-act': 'text-bold', class: 'sketch-text-opt sketch-bold-btn' }, 'B');
      labelEl(boldBtn, 'sketch.textBold');
      fontRow.appendChild(sansBtn); fontRow.appendChild(serifBtn); fontRow.appendChild(boldBtn);
      secFont.appendChild(fontRow);
      toolPane.appendChild(secFont);

      // Text size slider with live value
      const secTSize = section('sketch.textSize', true);
      const textSizeValEl = secTSize._valEl;
      const textSizeSlider = document.createElement('input');
      textSizeSlider.type = 'range';
      textSizeSlider.className = 'sketch-slider';
      textSizeSlider.min = '10'; textSizeSlider.max = '48'; textSizeSlider.step = '1';
      textSizeSlider.value = String(textSize);
      textSizeSlider.setAttribute('aria-label', t('sketch.textSize'));
      secTSize.appendChild(textSizeSlider);
      toolPane.appendChild(secTSize);

      // Text background (4-col row)
      const secTBg = section('sketch.textBg');
      const tbgRow = document.createElement('div');
      tbgRow.className = 'sketch-grid-4';
      const bgKeys = { none: 'sketch.bgNone', white: 'sketch.bgWhite', dark: 'sketch.bgDark', tint: 'sketch.bgTint' };
      ['none', 'white', 'dark', 'tint'].forEach(bg => {
        const b = mkBtn({ 'data-act': 'text-bg', 'data-bg': bg, class: 'sketch-bg-btn' }, '<span class="sketch-bg-sw sketch-bg-' + bg + '"></span>');
        b.appendChild(textLabel('sketch-tile-label', bgKeys[bg]));
        labelEl(b, bgKeys[bg]);
        tbgRow.appendChild(b);
      });
      secTBg.appendChild(tbgRow);
      toolPane.appendChild(secTBg);

      // Symbol size slider with live value
      const secSSize = section('sketch.symbolSize', true);
      const symSizeValEl = secSSize._valEl;
      const symSizeSlider = document.createElement('input');
      symSizeSlider.type = 'range';
      symSizeSlider.className = 'sketch-slider';
      symSizeSlider.min = '0.6'; symSizeSlider.max = '2'; symSizeSlider.step = '0.1';
      symSizeSlider.value = String(symSize);
      symSizeSlider.setAttribute('aria-label', t('sketch.symbolSize'));
      secSSize.appendChild(symSizeSlider);
      lookRow.appendChild(secSSize);



      body.appendChild(toolPane);
      const layersPane = document.createElement('div');
      layersPane.className = 'sketch-tab-pane';
      layersPane.setAttribute('data-view-pane', 'layers');
      body.appendChild(layersPane);
      const exportPane = document.createElement('div');
      exportPane.className = 'sketch-tab-pane';
      exportPane.setAttribute('data-view-pane', 'export');
      const onlyVisibleLabel = document.createElement('label');
      onlyVisibleLabel.className = 'sketch-export-check';
      const onlyVisibleInput = document.createElement('input');
      onlyVisibleInput.type = 'checkbox';
      onlyVisibleInput.checked = false;
      onlyVisibleLabel.appendChild(onlyVisibleInput);
      onlyVisibleLabel.appendChild(textLabel('sketch-export-check-label', 'sketch.onlyVisible'));
      exportPane.appendChild(onlyVisibleLabel);
      const exportGeoBtn = mkBtn({ 'data-export': 'geojson', class: 'sketch-export-btn' }, ico.export);
      exportGeoBtn.appendChild(textLabel('sketch-export-label', 'sketch.export.geojson'));
      exportPane.appendChild(exportGeoBtn);
      const exportKmlBtn = mkBtn({ 'data-export': 'kml', class: 'sketch-export-btn' }, ico.export);
      exportKmlBtn.appendChild(textLabel('sketch-export-label', 'sketch.export.kml'));
      exportPane.appendChild(exportKmlBtn);
      const importBtn = mkBtn({ 'data-import': '1', class: 'sketch-export-btn' }, ico.import);
      importBtn.appendChild(textLabel('sketch-export-label', 'sketch.import'));
      exportPane.appendChild(importBtn);
      const importInput = document.createElement('input');
      importInput.type = 'file';
      importInput.accept = '.geojson,.json,.kml';
      importInput.hidden = true;
      exportPane.appendChild(importInput);
      const statusEl = document.createElement('div');
      statusEl.className = 'sketch-export-status';
      statusEl.hidden = true;
      exportPane.appendChild(statusEl);
      body.appendChild(exportPane);
      panel.appendChild(body);

      const eraserRing = document.createElement('div');
      eraserRing.className = 'sketch-eraser-ring';
      eraserRing.hidden = true;
      map.getContainer().appendChild(eraserRing);

      const snapRing = document.createElement('div');
      snapRing.className = 'sketch-snap-ring';
      snapRing.hidden = true;
      map.getContainer().appendChild(snapRing);

      const bezDoneBtn = document.createElement('button');
      bezDoneBtn.type = 'button';
      bezDoneBtn.className = 'sketch-bezier-done';
      bezDoneBtn.hidden = true;
      bezDoneBtn.setAttribute('aria-label', t('tool.done'));
      bezDoneBtn.title = t('tool.done');
      bezDoneBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
      map.getContainer().appendChild(bezDoneBtn);

      function defaultLayers() {
        return [{ id: 1, name: t('sketch.layer') + ' 1', visible: true, opacity: 1 }];
      }
      function normalizeLayers(raw) {
        if (Array.isArray(raw) && raw.length) {
          const out = raw
            .filter(l => l && (typeof l.id === 'number' || typeof l.id === 'string'))
            .map((l, i) => ({
              id: l.id,
              name: (typeof l.name === 'string' && l.name) ? l.name : (t('sketch.layer') + ' ' + (i + 1)),
              visible: l.visible !== false,
              opacity: typeof l.opacity === 'number' ? Math.max(0, Math.min(1, l.opacity)) : 1
            }));
          if (out.length) return out;
        }
        return defaultLayers();
      }
      function recalcLayerSeq() {
        layerSeq = 1;
        layers.forEach(l => { const id = Number(l.id); if (isFinite(id) && id >= layerSeq) layerSeq = id + 1; });
      }
      function layerOf(f) {
        const lid = f && f.properties ? f.properties.layer : null;
        if (lid != null) {
          const l = layers.find(x => String(x.id) === String(lid));
          if (l) return l;
        }
        return layers[0];
      }
      function layerVisible(f) {
        const l = layerOf(f);
        return !l || l.visible !== false;
      }
      function snap() { return JSON.stringify({ features, layers }); }
      function restoreState(json) {
        const s = JSON.parse(json);
        if (Array.isArray(s)) features = s;
        else {
          if (s && Array.isArray(s.features)) features = s.features;
          if (s && Array.isArray(s.layers)) layers = normalizeLayers(s.layers);
        }
        if (!layers.length) layers = defaultLayers();
        recalcLayerSeq();
        if (!layers.some(l => String(l.id) === String(activeLayer))) activeLayer = layers[0].id;
        recalcNextId();
        normalizeFeatureLayers();
        normalizeSymbols();
      }
      function normalizeFeatureLayers() {
        features.forEach(f => {
          if (f.properties.layer == null || !layers.some(l => String(l.id) === String(f.properties.layer))) f.properties.layer = layers[0].id;
        });
      }
      function normalizeSymbols() {
        features.forEach(f => {
          if (f.properties.kind !== 'symbol') return;
          if (SYMS.indexOf(f.properties.sym) < 0) f.properties.sym = 'strike';
          if (typeof f.properties.size !== 'number') f.properties.size = 1;
          else f.properties.size = Math.max(0.6, Math.min(2, f.properties.size));
          if (typeof f.properties.strike !== 'number') f.properties.strike = 0;
          if (typeof f.properties.dip !== 'number') f.properties.dip = 30;
        });
      }
      function save() {
        try {
          let payload = JSON.stringify({ features, layers, activeLayer, colour, width, dash, pat, eraser, recent, tab, fontSel, textSize, textBold, textBg, geo, geoFlip, sym: symKind, symSize, symStrike, symDip });
          if (payload.length > 900000) {
            features = features.slice(Math.floor(features.length / 3));
            payload = JSON.stringify({ features, layers, activeLayer, colour, width, dash, pat, eraser, recent, tab, fontSel, textSize, textBold, textBg, geo, geoFlip, sym: symKind, symSize, symStrike, symDip });
          }
          localStorage.setItem(STORE, payload);
        } catch (e) {}
      }
      function recalcNextId() {
        nextId = 1;
        features.forEach(f => { const id = Number(f.properties.id); if (isFinite(id) && id >= nextId) nextId = id + 1; });
      }
      function renameLayer(id, name) {
        const l = layers.find(x => String(x.id) === String(id));
        if (!l) return;
        const prev = snap();
        l.name = name;
        commit(prev);
      }
      function setActiveLayer(id) {
        const l = layers.find(x => String(x.id) === String(id));
        if (!l) return;
        const now = Date.now();
        if (String(activeLayer) === String(id) && now - lastLayerTap < 350) {
          lastLayerTap = 0;
          layerRename = id;
          renderBar();
          return;
        }
        lastLayerTap = now;
        activeLayer = l.id;
        layerDeleteConfirm = null;
        if (selIds.length) {
          const prev = snap();
          selFeatures().forEach(f => { f.properties.layer = l.id; });
          commit(prev);
          paint();
        }
        save();
        renderBar();
      }
      function addLayer() {
        layerRename = null;
        const prev = snap();
        const id = layerSeq++;
        layers.unshift({ id, name: t('sketch.layer') + ' ' + id, visible: true, opacity: 1 });
        activeLayer = id;
        commit(prev);
      }
      function moveLayer(id, dir) {
        const i = layers.findIndex(x => String(x.id) === String(id));
        if (i < 0) return;
        layerRename = null;
        const j = i + dir;
        if (j < 0 || j >= layers.length) return;
        const prev = snap();
        const arr = layers.slice();
        const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
        layers = arr;
        commit(prev);
        paint();
      }
      function deleteLayer(id) {
        const l = layers.find(x => String(x.id) === String(id));
        if (!l || layers.length <= 1) return;
        if (String(layerDeleteConfirm) !== String(l.id)) { layerDeleteConfirm = l.id; layerRename = null; renderBar(); return; }
        layerDeleteConfirm = null;
        layerRename = null;
        const prev = snap();
        const idx = layers.findIndex(x => String(x.id) === String(id));
        layers.splice(idx, 1);
        if (String(activeLayer) === String(id)) activeLayer = layers[Math.min(idx, layers.length - 1)].id;
        features = features.filter(f => String(f.properties.layer) !== String(id));
        commit(prev);
        deselect();
        paint();
      }
      function toggleLayer(id) {
        const l = layers.find(x => String(x.id) === String(id));
        if (!l) return;
        layerRename = null;
        const prev = snap();
        l.visible = l.visible === false;
        if (l.visible === false && selected() && String(selected().properties.layer) === String(id)) deselect();
        commit(prev);
        paint();
      }
      function renderLayers() {
        if (!layersPane) return;
        layersPane.innerHTML = '';
        const list = document.createElement('div');
        list.className = 'sketch-layers-list';
        layers.forEach(l => {
          const row = document.createElement('div');
          row.className = 'sketch-layer-row' + (String(l.id) === String(activeLayer) ? ' is-active' : '');
          const eye = mkBtn({ 'data-layer-eye': String(l.id) }, l.visible !== false ? ico.eye : ico.eyeOff);
          eye.setAttribute('aria-pressed', l.visible !== false ? 'true' : 'false');
          labelEl(eye, l.visible !== false ? 'sketch.layerHide' : 'sketch.layerShow');
          row.appendChild(eye);
          const nameWrap = document.createElement('div');
          nameWrap.className = 'sketch-layer-name';
          if (String(layerRename) === String(l.id)) {
            const inp = document.createElement('input');
            inp.type = 'text';
            inp.className = 'sketch-layer-name-input';
            inp.maxLength = 60;
            inp.value = l.name;
            inp.addEventListener('keydown', ev => {
              ev.stopPropagation();
              if (ev.key === 'Enter') { const v = inp.value.trim(); layerRename = null; if (v) renameLayer(l.id, v); else renderBar(); }
              else if (ev.key === 'Escape') { layerRename = null; renderBar(); }
            });
            inp.addEventListener('blur', () => {
              if (String(layerRename) !== String(l.id)) return;
              const v = inp.value.trim();
              layerRename = null;
              if (v && v !== l.name) renameLayer(l.id, v); else renderBar();
            });
            nameWrap.appendChild(inp);
            requestAnimationFrame(() => { inp.focus(); inp.select(); });
          } else {
            const nb = mkBtn({ 'data-layer-activate': String(l.id) }, '');
            nb.textContent = l.name;
            nb.title = l.name;
            nameWrap.appendChild(nb);
          }
          row.appendChild(nameWrap);
          const ren = mkBtn({ 'data-layer-rename': String(l.id) }, ico.rename);
          labelEl(ren, 'sketch.layerRename');
          const up = mkBtn({ 'data-layer-up': String(l.id) }, ico.up);
          up.disabled = layers.indexOf(l) === 0;
          labelEl(up, 'sketch.layerMoveUp');
          const down = mkBtn({ 'data-layer-down': String(l.id) }, ico.down);
          down.disabled = layers.indexOf(l) === layers.length - 1;
          labelEl(down, 'sketch.layerMoveDown');
          const del = mkBtn({ 'data-layer-del': String(l.id) }, ico.delete);
          if (layers.length <= 1) {
            del.disabled = true;
            labelEl(del, 'sketch.layerDeleteLast');
          } else if (String(layerDeleteConfirm) === String(l.id)) {
            del.textContent = t('sketch.layerDeleteConfirm');
            del.className += ' sketch-layer-del-confirm';
            labelEl(del, 'sketch.layerDeleteConfirm');
          } else {
            labelEl(del, 'sketch.layerDelete');
          }
          row.appendChild(ren);
          row.appendChild(up);
          row.appendChild(down);
          row.appendChild(del);
          list.appendChild(row);
          if (String(l.id) === String(activeLayer)) {
            const op = document.createElement('div');
            op.className = 'sketch-layer-opacity';
            const opHead = document.createElement('div');
            opHead.className = 'sketch-sec-head';
            opHead.appendChild(textLabel('sketch-section-label', 'sketch.layerOpacity'));
            const opVal = document.createElement('span');
            opVal.className = 'sketch-val';
            const curOp = typeof l.opacity === 'number' ? l.opacity : 1;
            opVal.textContent = Math.round(curOp * 100) + '%';
            opHead.appendChild(opVal);
            op.appendChild(opHead);
            const s = document.createElement('input');
            s.type = 'range';
            s.className = 'sketch-slider';
            s.min = '0'; s.max = '1'; s.step = '0.05';
            s.value = String(curOp);
            s.setAttribute('aria-label', t('sketch.layerOpacity'));
            s.addEventListener('input', () => {
              l.opacity = Number(s.value);
              opVal.textContent = Math.round(l.opacity * 100) + '%';
              if (layerOpPrevJSON == null) layerOpPrevJSON = snap();
              save(); paint();
            });
            s.addEventListener('change', () => {
              if (layerOpPrevJSON != null) { commit(layerOpPrevJSON); layerOpPrevJSON = null; }
            });
            op.appendChild(s);
            list.appendChild(op);
          }
        });
        const add = mkBtn({ 'data-layer-add': '1', class: 'sketch-layer-add' }, ico.plus);
        add.appendChild(textLabel('sketch-layer-add-label', 'sketch.layerAdd'));
        labelEl(add, 'sketch.layerAdd');
        list.appendChild(add);
        layersPane.appendChild(list);
      }
      function renderRecent() {
        recentWraps.forEach(recentWrap => {
          recentWrap.innerHTML = '';
          recent.forEach(c => {
            const b = mkBtn({ 'data-colour': c, class: 'sketch-color' }, '<span class="sketch-sw" style="background:' + c + '"></span>');
            b.title = c; b.setAttribute('aria-label', c);
            recentWrap.appendChild(b);
          });
        });
      }
      function qAll(sel) {
        return Array.prototype.slice.call(bar.querySelectorAll(sel)).concat(Array.prototype.slice.call(panel.querySelectorAll(sel)));
      }
      function resetClearConfirm() {
        if (clearConfirmTimer) { clearTimeout(clearConfirmTimer); clearConfirmTimer = null; }
        clearConfirm = false;
      }
      function renderBar() {
        const isToolView = panelView === 'tool';
        qAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', (isToolView && b.getAttribute('data-tool') === tool) ? 'true' : 'false'));
        qAll('[data-shape]').forEach(b => b.setAttribute('aria-pressed', b.getAttribute('data-shape') === shape ? 'true' : 'false'));
        shapeBtn.innerHTML = ico[shape];
        shapeBtn.appendChild(textLabel('sketch-tool-label', 'tool.short.shape'));
        renderRecent();
        const sfs = selFeatures();
        const stf = selected();
        const cur = (stf && stf.properties && stf.properties.colour ? stf.properties.colour : colour).toLowerCase();
        qAll('[data-colour]').forEach(b => b.setAttribute('aria-pressed', b.getAttribute('data-colour').toLowerCase() === cur ? 'true' : 'false'));
        const isQuick = QUICK.indexOf(cur) >= 0;
        const inRecent = recent.some(r => r.toLowerCase() === cur);
        customLabels.forEach(cl => cl.setAttribute('aria-pressed', (!isQuick && !inRecent) ? 'true' : 'false'));
        colourInputs.forEach(ci => { ci.value = cur; });
        const sw = colourSwatch.querySelector('.sketch-sw');
        if (sw) sw.style.background = colour;
        const noUndo = undoStack.length === 0;
        undoBtn.disabled = noUndo;
        panelUndo.disabled = noUndo;
        redoBtn.disabled = redoStack.length === 0;
        panelRedo.disabled = redoStack.length === 0;

        const eraseMode = tool === 'erase';
        const curW = eraseMode ? eraser : ((stf && typeof stf.properties.width === 'number') ? stf.properties.width : width);
        widthSlider.min = eraseMode ? '6' : '1';
        widthSlider.max = eraseMode ? '60' : '12';
        widthSlider.step = eraseMode ? '1' : '0.5';
        widthSlider.value = String(curW);
        const wKey = eraseMode ? 'tool.eraserSize' : 'tool.width';
        widthLabelEl.setAttribute('data-tkey', wKey);
        widthLabelEl.textContent = t(wKey);
        widthValEl.textContent = eraseMode ? (Math.round(curW) + ' px') : (Number(curW).toFixed(1).replace(/\.0$/, '') + ' px');
        widthSlider.setAttribute('data-tkey', wKey);
        widthSlider.title = t(wKey) + (phone ? '' : ' ([ ])'); if (!phone) widthSlider.setAttribute('data-kbd', '[ ]');
        widthSlider.setAttribute('aria-label', t(wKey));

        const curDash = (stf && stf.properties && stf.properties.dash) ? stf.properties.dash : dash;
        panel.querySelectorAll('[data-dash]').forEach(b => b.setAttribute('aria-pressed', b.getAttribute('data-dash') === curDash ? 'true' : 'false'));

        const polySels = sfs.filter(f => f.geometry && f.geometry.type === 'Polygon');
        const ppp = polySels.length ? polySels[0].properties : null;
        const cpat = ppp ? (PATS.indexOf(ppp.pat) >= 0 ? ppp.pat : 'solid') : pat;
        panel.querySelectorAll('[data-pat]').forEach(b => b.setAttribute('aria-pressed', b.getAttribute('data-pat') === cpat ? 'true' : 'false'));
        const fnb = panel.querySelector('[data-fill-none]');
        if (fnb) {
          const hasFilledPoly = polySels.some(f => f.properties.fill != null);
          fnb.disabled = !hasFilledPoly;
          fnb.setAttribute('aria-pressed', (ppp && ppp.fill == null) ? 'true' : 'false');
        }

        const tp = (stf && stf.properties.kind === 'text') ? stf.properties : { font: fontSel, size: textSize, bold: textBold, bg: textBg };
        panel.querySelectorAll('[data-act="text-font"]').forEach(b => b.setAttribute('aria-pressed', b.getAttribute('data-font') === tp.font ? 'true' : 'false'));
        textSizeSlider.value = String(tp.size);
        textSizeValEl.textContent = Math.round(tp.size) + ' px';
        panel.querySelectorAll('[data-act="text-bold"]').forEach(b => b.setAttribute('aria-pressed', tp.bold ? 'true' : 'false'));
        panel.querySelectorAll('[data-act="text-bg"]').forEach(b => b.setAttribute('aria-pressed', b.getAttribute('data-bg') === tp.bg ? 'true' : 'false'));

        const lineSels = sfs.filter(f => f.geometry && f.geometry.type === 'LineString');
        const gsf = lineSels.length ? lineSels[0].properties : null;
        const ggeo = gsf ? (gsf.geo || 'none') : geo;
        const gflip = gsf ? !!gsf.flip : geoFlip;
        panel.querySelectorAll('[data-geo]').forEach(b => b.setAttribute('aria-pressed', b.getAttribute('data-geo') === ggeo ? 'true' : 'false'));
        const gf = panel.querySelector('[data-act="geo-flip"]');
        if (gf) gf.setAttribute('aria-pressed', gflip ? 'true' : 'false');

        const symf = (stf && stf.properties.kind === 'symbol') ? stf.properties : null;
        const csym = symf ? symf.sym : symKind;
        panel.querySelectorAll('[data-sym]').forEach(b => b.setAttribute('aria-pressed', b.getAttribute('data-sym') === csym ? 'true' : 'false'));
        const cSymSize = symf ? symf.size : symSize;
        symSizeSlider.value = String(cSymSize);
        symSizeValEl.textContent = Number(cSymSize).toFixed(1) + '×';
        const cStrike = symf ? symf.strike : symStrike;
        const cDip = symf ? symf.dip : symDip;
        strikeInput.value = String(cStrike);
        dipInput.value = String(cDip);
        strikeDial.value = String(cStrike);
        strikeValEl.textContent = cStrike + '°';

        const selHasLine = lineSels.length > 0;
        const selHasPoly = polySels.length > 0;
        const selHasText = !!(stf && stf.properties.kind === 'text');
        const selHasSym = !!(stf && stf.properties.kind === 'symbol');
        const selHasStrike = !!(symf && symf.sym === 'strike');
        const isSelect = tool === 'select';
        const isLineTool = tool === 'pencil' || tool === 'bezier';
        const isShapeLine = tool === 'shape' && (shape === 'line' || shape === 'arrow');

        secShape.hidden = tool !== 'shape';
        secSym.hidden = !(tool === 'symbol' || (isSelect && selHasSym));
        secColour.hidden = !(isLineTool || tool === 'shape' || tool === 'fill' || tool === 'text' || tool === 'symbol' || (isSelect && sfs.length > 0));
        secWidth.hidden = !(isLineTool || tool === 'shape' || tool === 'erase' || (isSelect && (selHasLine || selHasPoly)));
        secDash.hidden = !(isLineTool || tool === 'shape' || (isSelect && (selHasLine || selHasPoly)));
        secGeo.hidden = !(isLineTool || isShapeLine || (isSelect && selHasLine));
        secPat.hidden = !(tool === 'fill' || (isSelect && selHasPoly));
        secFont.hidden = !(tool === 'text' || (isSelect && selHasText));
        secTSize.hidden = !(tool === 'text' || (isSelect && selHasText));
        secTBg.hidden = !(tool === 'text' || (isSelect && selHasText));
        secSSize.hidden = !(tool === 'symbol' || (isSelect && selHasSym));
        secStrike.hidden = !((tool === 'symbol' && symKind === 'strike') || (isSelect && selHasStrike));

        deleteBtn.hidden = selIds.length === 0;
        clearBtn.hidden = selIds.length !== 0;
        clearBtn.disabled = features.length === 0;
        if (clearConfirm && features.length > 0) {
          clearBtn.classList.add('sketch-clear-confirm');
          clearBtn.textContent = t('sketch.clearConfirm');
          labelEl(clearBtn, 'sketch.clearConfirm');
        } else {
          clearBtn.classList.remove('sketch-clear-confirm');
          clearBtn.innerHTML = ico.clear;
          labelEl(clearBtn, 'tool.clear');
        }

        const nameKey = panelView === 'layers' ? 'sketch.tab.layers' : (panelView === 'export' ? 'sketch.tab.export' : (TOOL_NAME_KEYS[tool] || 'tool.pencil'));
        activeName.setAttribute('data-tkey', nameKey);
        activeName.setAttribute('data-tkey-text', '');
        activeName.textContent = t(nameKey);
        activeName.hidden = isToolView;
        const extraActive = !!extraToolButtons[tool];
        const nextMoreState = extraActive ? tool : 'more';
        if (nextMoreState !== moreToolsState) {
          moreToolsState = nextMoreState;
          const moreKey = extraActive ? 'tool.short.' + tool : 'sketch.more';
          moreToolsBtn.innerHTML = extraActive ? extraToolButtons[tool].querySelector('svg').outerHTML : moreIcon;
          moreToolsBtn.appendChild(textLabel('sketch-tool-label', moreKey));
          labelEl(moreToolsBtn, moreKey);
        }
        moreToolsBtn.setAttribute('aria-pressed', isToolView && extraActive ? 'true' : 'false');
        if (!on || !panelOpen) setMoreTools(false);
        lookRow.classList.toggle('is-symbol', !secSSize.hidden);
        lookRow.hidden = secColour.hidden && secSSize.hidden;
        layersViewBtn.setAttribute('aria-pressed', panelView === 'layers' ? 'true' : 'false');
        exportViewBtn.setAttribute('aria-pressed', panelView === 'export' ? 'true' : 'false');
        body.querySelectorAll('[data-view-pane]').forEach(p => {
          p.hidden = p.getAttribute('data-view-pane') !== panelView;
        });
        renderLayers();
        bar.hidden = !on || panelOpen;
        panel.hidden = !on || !panelOpen;
        document.body.classList.toggle('sketch-panel-open', on && panelOpen);
        syncPanelHeight();
        updateBezierDone();
      }
      function commit(prevJSON) {
        undoStack.push(prevJSON);
        if (undoStack.length > 60) undoStack.shift();
        redoStack = [];
        save();
        renderBar();
      }
      function undo() {
        if (!undoStack.length) return;
        cancelSelectDrag();
        redoStack.push(snap());
        restoreState(undoStack.pop());
        deselect();
        save(); paint(); renderBar();
      }
      function redo() {
        if (!redoStack.length) return;
        cancelSelectDrag();
        undoStack.push(snap());
        restoreState(redoStack.pop());
        deselect();
        save(); paint(); renderBar();
      }
      function clearAll() {
        if (!features.length) return;
        resetClearConfirm();
        const prev = snap();
        cancelSelectDrag();
        features = [];
        deselect();
        commit(prev);
        paint();
      }

      function toScreen(coords) {
        return coords.map(c => { const p = map.project({ lng: c[0], lat: c[1] }); return { x: p.x, y: p.y }; });
      }
      function toGeo(points) {
        return points.map(pt => { const ll = map.unproject([pt.x, pt.y]); return [ll.lng, ll.lat]; });
      }
      function bboxOf(pts) {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const p of pts) { if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x; if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y; }
        return { minX, minY, maxX, maxY };
      }
      // Text and symbols grow and shrink with the map from the zoom they were placed at, within readable limits.
      const ZS_MIN = 0.5, ZS_MAX = 2.5;
      const ZPR = Math.min(6, Math.max(2, window.devicePixelRatio || 1) * 2); // extra resolution so zoomed-in labels stay sharp
      function zs(f) {
        const z0 = f && f.properties && f.properties.z0;
        if (typeof z0 !== 'number') return 1;
        return Math.max(ZS_MIN, Math.min(ZS_MAX, Math.pow(2, map.getZoom() - z0)));
      }
      function zoomSizeExpr(base) {
        const e = ['interpolate', ['linear'], ['zoom']];
        for (let z = 0; z <= 22; z++) e.push(z, ['*', base, ['case', ['has', 'z0'], ['max', ZS_MIN, ['min', ZS_MAX, ['^', 2, ['-', z, ['get', 'z0']]]]], 1]]);
        return e;
      }
      function featureBBoxPx(f) {
        const g = f.geometry;
        if (f.properties && f.properties.kind === 'text') return textBoxPx(f);
        if (f.properties && f.properties.kind === 'symbol') {
          const c = map.project(g.coordinates);
          const r = (SYM_RADIUS[f.properties.sym] || 14) * (f.properties.size || 1) * zs(f);
          return { minX: c.x - r, minY: c.y - r, maxX: c.x + r, maxY: c.y + r };
        }
        const coords = g.type === 'Polygon' ? g.coordinates[0] : g.coordinates;
        return bboxOf(toScreen(coords));
      }
      const textMeasureCtx = document.createElement('canvas').getContext('2d');
      function textFamilyName(p) {
        return p.font === 'sans' ? 'Inter, system-ui, sans-serif' : '"EB Garamond", serif';
      }
      function textFontString(p) {
        return (p.bold ? '700 ' : '400 ') + (p.size || 16) + 'px ' + textFamilyName(p);
      }
      function textMetrics(p) {
        const size = p.size || 16;
        const padX = Math.round(10 * size / 16);
        const padY = Math.round(6 * size / 16);
        const lineH = Math.round(size * 1.3);
        const lines = String(p.text == null ? '' : p.text).split('\n');
        textMeasureCtx.font = textFontString(p);
        let maxW = 0;
        for (const ln of lines) { const w = textMeasureCtx.measureText(ln).width; if (w > maxW) maxW = w; }
        return { size, padX, padY, lineH, lines, width: Math.ceil(maxW + padX * 2), height: Math.ceil(lines.length * lineH + padY * 2), font: textFontString(p) };
      }
      function textBoxPx(f) {
        const dims = textMetrics(f.properties);
        const k = zs(f), w = dims.width * k / 2, h = dims.height * k / 2;
        const c = map.project({ lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] });
        return { minX: c.x - w, minY: c.y - h, maxX: c.x + w, maxY: c.y + h };
      }
      function hashStr(s) {
        let h = 0;
        for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
        return (h >>> 0).toString(36);
      }
      function textImgId(p) {
        return 'sk-txt-' + hashStr([p.text, p.size, p.bold, p.font, p.colour, p.bg].join('|'));
      }
      function isDarkColour(hex) {
        const c = String(hex || '').replace('#', '');
        if (c.length < 6) return false;
        const r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16);
        return (0.299 * r + 0.587 * g + 0.114 * b) < 140;
      }
      function squirclePath(ctx, x, y, w, h, r) {
        const rw = Math.min(r, w / 2), rh = Math.min(r, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + rw, y);
        ctx.lineTo(x + w - rw, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + rh);
        ctx.lineTo(x + w, y + h - rh);
        ctx.quadraticCurveTo(x + w, y + h, x + w - rw, y + h);
        ctx.lineTo(x + rw, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - rh);
        ctx.lineTo(x, y + rh);
        ctx.quadraticCurveTo(x, y, x + rw, y);
        ctx.closePath();
      }
      function drawTextImage(p) {
        const m = textMetrics(p);
        const dpr = ZPR;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.ceil(m.width * dpr));
        canvas.height = Math.max(1, Math.ceil(m.height * dpr));
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        const radius = Math.round(0.45 * m.lineH);
        const textColour = p.colour || COLOURS[0].hex;
        const bg = p.bg || 'none';
        const drawColour = (bg === 'dark' && isDarkColour(textColour)) ? '#ffffff' : textColour;
        if (bg !== 'none') {
          ctx.save();
          ctx.shadowColor = 'rgba(0,0,0,.18)';
          ctx.shadowBlur = 8;
          ctx.shadowOffsetY = 2;
          squirclePath(ctx, 0.5, 0.5, m.width - 1, m.height - 1, radius);
          ctx.fillStyle = bg === 'white' ? 'rgba(255,255,255,.82)' : bg === 'dark' ? 'rgba(28,25,23,.78)' : 'rgba(255,255,255,.7)';
          ctx.fill();
          ctx.restore();
          if (bg === 'white') {
            ctx.strokeStyle = 'rgba(0,0,0,.06)';
            ctx.lineWidth = 1;
            squirclePath(ctx, 0.5, 0.5, m.width - 1, m.height - 1, radius);
            ctx.stroke();
          } else if (bg === 'tint') {
            ctx.save();
            ctx.globalAlpha = 0.14;
            ctx.fillStyle = textColour;
            squirclePath(ctx, 0.5, 0.5, m.width - 1, m.height - 1, radius);
            ctx.fill();
            ctx.restore();
          }
        }
        ctx.font = m.font;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (bg === 'none') { ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineJoin = 'round'; }
        m.lines.forEach((ln, i) => {
          const cy = m.padY + m.lineH / 2 + i * m.lineH;
          if (bg === 'none') ctx.strokeText(ln, m.width / 2, cy);
          ctx.fillStyle = drawColour;
          ctx.fillText(ln, m.width / 2, cy);
        });
        return canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      }
      function geoImgId(kind, colour, flip) {
        return 'sk-geo-' + kind + '-' + String(colour || '').replace('#', '') + (flip ? '-f' : '');
      }
      function drawGeoImage(kind, colour, flip) {
        const dpr = GEO_PR;
        const S = 32, cx = S / 2, cy = S / 2;
        const canvas = document.createElement('canvas');
        canvas.width = S * dpr;
        canvas.height = S * dpr;
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        ctx.fillStyle = colour || COLOURS[0].hex;
        ctx.strokeStyle = colour || COLOURS[0].hex;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const sd = flip ? 1 : -1;
        if (kind === 'fault') {
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + sd * 9); ctx.stroke();
        } else if (kind === 'thrust') {
          ctx.beginPath(); ctx.moveTo(cx - 5.5, cy); ctx.lineTo(cx + 5.5, cy); ctx.lineTo(cx, cy + sd * 9); ctx.closePath(); ctx.fill();
        } else if (kind === 'anticline' || kind === 'syncline') {
          ctx.lineWidth = 1.8;
          const out = kind === 'anticline';
          [-1, 1].forEach(dir => {
            const a = cy + dir * 2.5, b = cy + dir * 12.5;
            const tip = out ? b : a, base = out ? a : b;
            ctx.beginPath(); ctx.moveTo(cx, base); ctx.lineTo(cx, tip); ctx.stroke();
            const hb = tip - Math.sign(tip - base) * 4.5;
            ctx.beginPath(); ctx.moveTo(cx - 3.5, hb); ctx.lineTo(cx, tip); ctx.lineTo(cx + 3.5, hb); ctx.closePath(); ctx.fill();
          });
        }
        return canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      }
      function symbolImgId(p) {
        const hex = String(p.colour || '').replace('#', '');
        if (p.sym === 'strike') return 'sk-sym-strike-' + hex + '-' + (p.strike || 0) + '-' + (p.dip || 0);
        return 'sk-sym-' + p.sym + '-' + hex;
      }
      function drawSymbolImage(p) {
        const dpr = ZPR;
        const S = 64, c = S / 2;
        const canvas = document.createElement('canvas');
        canvas.width = S * dpr;
        canvas.height = S * dpr;
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        const colour = p.colour || COLOURS[0].hex;
        ctx.strokeStyle = colour;
        ctx.fillStyle = colour;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (p.sym === 'strike') {
          const strike = ((Math.round(p.strike || 0) % 360) + 360) % 360;
          const dip = Math.max(0, Math.min(90, Math.round(p.dip || 0)));
          const rad = strike * Math.PI / 180;
          const L = 20, tick = 14, D = 21;
          ctx.lineWidth = 2.4;
          ctx.save();
          ctx.translate(c, c);
          ctx.rotate(rad);
          ctx.beginPath();
          ctx.moveTo(0, -L); ctx.lineTo(0, L);
          ctx.moveTo(0, 0); ctx.lineTo(tick, 0);
          ctx.stroke();
          ctx.restore();
          const nx = c + D * Math.cos(rad), ny = c + D * Math.sin(rad);
          ctx.font = '600 12px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(255,255,255,.9)';
          ctx.strokeText(String(dip), nx, ny);
          ctx.fillStyle = colour;
          ctx.fillText(String(dip), nx, ny);
        } else if (p.sym === 'sample') {
          ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.arc(c, c, 12, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.arc(c, c, 7, 0, Math.PI * 2); ctx.fill();
        } else if (p.sym === 'outcrop') {
          ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.moveTo(c - 11, c - 11); ctx.lineTo(c + 11, c + 11);
          ctx.moveTo(c + 11, c - 11); ctx.lineTo(c - 11, c + 11); ctx.stroke();
        } else if (p.sym === 'well') {
          ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.arc(c, c, 11, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(c, c - 7); ctx.lineTo(c, c + 7);
          ctx.moveTo(c - 7, c); ctx.lineTo(c + 7, c); ctx.stroke();
        }
        return canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      }
      function patternImgId(pat, hex) {
        return 'sk-pat-' + pat + '-' + String(hex || '').replace('#', '');
      }
      function drawPatternImage(pat, hex) {
        const dpr = Math.max(2, window.devicePixelRatio || 1);
        const S = 20;
        const canvas = document.createElement('canvas');
        canvas.width = S * dpr;
        canvas.height = S * dpr;
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        const c = hex || COLOURS[0].hex;
        ctx.strokeStyle = c;
        ctx.fillStyle = c;
        ctx.lineCap = 'round';
        if (pat === 'dots') {
          const r = 1.4, g = 5;
          for (let y = g / 2; y < S; y += g) {
            for (let x = g / 2; x < S; x += g) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
          }
        } else if (pat === 'hatch') {
          ctx.lineWidth = 1.5;
          const step = 6;
          for (let d = -S; d <= S; d += step) { ctx.beginPath(); ctx.moveTo(d, 0); ctx.lineTo(d + S, S); ctx.stroke(); }
        } else if (pat === 'crosshatch') {
          ctx.lineWidth = 1.3;
          const step = 7;
          for (let d = -S; d <= S; d += step) {
            ctx.beginPath(); ctx.moveTo(d, 0); ctx.lineTo(d + S, S); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(d, S); ctx.lineTo(d + S, 0); ctx.stroke();
          }
        } else if (pat === 'brick') {
          ctx.lineWidth = 1.3;
          const bh = 6, bw = 10;
          for (let y = 0; y <= S; y += bh) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(S, y + 0.5); ctx.stroke(); }
          for (let row = 0; row * bh < S; row++) {
            const y = row * bh;
            const off = (row % 2) * (bw / 2);
            for (let x = -bw + off; x < S; x += bw) { ctx.beginPath(); ctx.moveTo(x + 0.5, y); ctx.lineTo(x + 0.5, y + bh); ctx.stroke(); }
          }
        }
        return canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      }
      function drawHandleSquare() {
        const dpr = Math.max(2, window.devicePixelRatio || 1);
        const S = 14, b = 2;
        const canvas = document.createElement('canvas');
        canvas.width = S * dpr;
        canvas.height = S * dpr;
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = b;
        const pad = b / 2;
        ctx.fillRect(pad, pad, S - b, S - b);
        ctx.strokeRect(pad, pad, S - b, S - b);
        return canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      }
      function syncPatternImages() {
        if (!map.getStyle() || !map.getStyle().layers) return;
        const used = new Set();
        features.forEach(f => {
          if (!f.properties || f.geometry.type !== 'Polygon' || !f.properties.fill) return;
          const p = PATS.indexOf(f.properties.pat) >= 0 ? f.properties.pat : 'solid';
          if (p === 'solid') return;
          if (!layerVisible(f)) return;
          const id = patternImgId(p, f.properties.fill);
          used.add(id);
          if (!map.hasImage(id)) {
            patImgProps.set(id, { pat: p, hex: f.properties.fill });
            try { map.addImage(id, drawPatternImage(p, f.properties.fill), { pixelRatio: Math.max(2, window.devicePixelRatio || 1) }); } catch (e) {}
          }
        });
        patImgProps.forEach((props, id) => {
          if (!used.has(id)) {
            if (map.hasImage(id)) { try { map.removeImage(id); } catch (e) {} }
            patImgProps.delete(id);
          }
        });
      }
      function strikeDirVec(strike) {
        const rad = ((Math.round(strike || 0) % 360) + 360) % 360 * Math.PI / 180;
        return { dx: Math.sin(rad), dy: -Math.cos(rad) };
      }
      function symbolRotHandlePx(f) {
        const c = map.project(f.geometry.coordinates);
        const R = 26 * (f.properties.size || 1);
        const d = strikeDirVec(f.properties.strike);
        return { x: c.x + d.dx * R, y: c.y + d.dy * R };
      }
      function syncSymbolImages() {
        if (!map.getStyle() || !map.getStyle().layers) return;
        const used = new Set();
        features.forEach(f => {
          if (!f.properties || f.properties.kind !== 'symbol') return;
          if (!layerVisible(f)) return;
          const id = symbolImgId(f.properties);
          used.add(id);
          if (!map.hasImage(id)) {
            symImgProps.set(id, JSON.parse(JSON.stringify(f.properties)));
            try { map.addImage(id, drawSymbolImage(f.properties), { pixelRatio: ZPR }); } catch (e) {}
          }
        });
        symImgProps.forEach((props, id) => {
          if (!used.has(id)) {
            if (map.hasImage(id)) { try { map.removeImage(id); } catch (e) {} }
            symImgProps.delete(id);
          }
        });
      }
      function syncGeoImages() {
        if (!map.getStyle() || !map.getStyle().layers) return;
        const used = new Set();
        features.forEach(f => {
          if (!f.properties || f.geometry.type !== 'LineString') return;
          const g = f.properties.geo;
          if (g !== 'fault' && g !== 'thrust' && g !== 'anticline' && g !== 'syncline') return;
          if (!layerVisible(f)) return;
          const id = geoImgId(g, f.properties.colour, !!f.properties.flip);
          used.add(id);
          if (!map.hasImage(id)) {
            geoImgProps.set(id, { kind: g, colour: f.properties.colour, flip: !!f.properties.flip });
            try { map.addImage(id, drawGeoImage(g, f.properties.colour, !!f.properties.flip), { pixelRatio: GEO_PR }); } catch (e) {}
          }
        });
        geoImgProps.forEach((props, id) => {
          if (!used.has(id)) {
            if (map.hasImage(id)) { try { map.removeImage(id); } catch (e) {} }
            geoImgProps.delete(id);
          }
        });
      }
      function syncTextImages() {
        if (!map.getStyle() || !map.getStyle().layers) return;
        const used = new Set();
        features.forEach(f => {
          if (!f.properties || f.properties.kind !== 'text') return;
          if (!layerVisible(f)) return;
          const id = textImgId(f.properties);
          used.add(id);
          if (!map.hasImage(id)) {
            textImgProps.set(id, JSON.parse(JSON.stringify(f.properties)));
            try { map.addImage(id, drawTextImage(f.properties), { pixelRatio: ZPR }); } catch (e) {}
          }
        });
        textImgProps.forEach((props, id) => {
          if (!used.has(id)) {
            if (map.hasImage(id)) { try { map.removeImage(id); } catch (e) {} }
            textImgProps.delete(id);
          }
        });
      }
      function refreshTextImages() {
        textImgProps.forEach((props, id) => {
          if (map.hasImage(id)) { try { map.removeImage(id); } catch (e) {} }
        });
        textImgProps.clear();
        syncTextImages();
        if (map.getSource(SRC)) map.getSource(SRC).setData(fc());
      }
      function pointInPoly(pts, pt) {
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const xi = pts[i].x, yi = pts[i].y, xj = pts[j].x, yj = pts[j].y;
          if (((yi > pt.y) !== (yj > pt.y)) && (pt.x < (xj - xi) * (pt.y - yi) / (yj - yi) + xi)) inside = !inside;
        }
        return inside;
      }
      function hitTest(p) {
        const pad = phone ? 16 : 10;
        let hits = [];
        try { hits = map.queryRenderedFeatures([[p.pt.x - pad, p.pt.y - pad], [p.pt.x + pad, p.pt.y + pad]], { layers: LIDS }) || []; } catch (e) {}
        let best = null, bestRank = -1, bestIdx = -1;
        const seen = new Set();
        for (let i = hits.length - 1; i >= 0; i--) {
          const h = hits[i];
          if (!h || !h.properties || h.properties.id == null) continue;
          const id = String(h.properties.id);
          if (seen.has(id)) continue;
          seen.add(id);
          const rank = LAYER_RANK[h.layer && h.layer.id] || 0;
          const idx = features.findIndex(f => String(f.properties.id) === id);
          if (idx < 0) continue;
          if (rank > bestRank || (rank === bestRank && idx > bestIdx)) { bestRank = rank; bestIdx = idx; best = id; }
        }
        if (best != null) return best;
        for (let i = features.length - 1; i >= 0; i--) {
          const f = features[i];
          if (!layerVisible(f)) continue;
          if (f.properties.kind === 'text') {
            const bb = textBoxPx(f);
            const r = phone ? 8 : 4;
            if (p.pt.x >= bb.minX - r && p.pt.x <= bb.maxX + r && p.pt.y >= bb.minY - r && p.pt.y <= bb.maxY + r) return String(f.properties.id);
          }
          if (f.properties.kind === 'symbol') {
            const c = map.project(f.geometry.coordinates);
            const r = (SYM_RADIUS[f.properties.sym] || 14) * (f.properties.size || 1) * zs(f) + (phone ? 12 : 8);
            if (Math.hypot(p.pt.x - c.x, p.pt.y - c.y) <= r) return String(f.properties.id);
          }
        }
        for (let i = features.length - 1; i >= 0; i--) {
          const f = features[i];
          if (!layerVisible(f)) continue;
          if (f.properties.fill && f.geometry.type === 'Polygon' && pointInPoly(toScreen(f.geometry.coordinates[0]), p.pt)) return String(f.properties.id);
        }
        return null;
      }
      function selFeatures() {
        return features.filter(f => selIds.indexOf(String(f.properties.id)) >= 0);
      }
      function selected() {
        if (selIds.length !== 1) return null;
        return features.find(f => String(f.properties.id) === selIds[0]) || null;
      }
      function geomToScreen(g) {
        if (g.type === 'Point') return { type: 'Point', coordinates: toScreen([g.coordinates])[0] };
        if (g.type === 'Polygon') return { type: 'Polygon', coordinates: g.coordinates.map(ring => toScreen(ring)) };
        return { type: 'LineString', coordinates: toScreen(g.coordinates) };
      }
      function screenGeomToGeo(sg) {
        if (sg.type === 'Point') return { type: 'Point', coordinates: toGeo([sg.coordinates])[0] };
        if (sg.type === 'Polygon') return { type: 'Polygon', coordinates: sg.coordinates.map(ring => toGeo(ring)) };
        return { type: 'LineString', coordinates: toGeo(sg.coordinates) };
      }
      function shiftScreenGeom(sg, dx, dy) {
        const sh = pt => ({ x: pt.x + dx, y: pt.y + dy });
        if (sg.type === 'Point') return { type: 'Point', coordinates: sh(sg.coordinates) };
        if (sg.type === 'Polygon') return { type: 'Polygon', coordinates: sg.coordinates.map(ring => ring.map(sh)) };
        return { type: 'LineString', coordinates: sg.coordinates.map(sh) };
      }
      function handlePositions(f) {
        const p = f.properties;
        const a = map.project(p.pts[0]), b = map.project(p.pts[1]);
        let bend;
        if (p.ctrl) {
          const c = map.project(p.ctrl);
          bend = { x: 0.25 * a.x + 0.5 * c.x + 0.25 * b.x, y: 0.25 * a.y + 0.5 * c.y + 0.25 * b.y };
        } else {
          bend = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        }
        return { a, b, bend };
      }
      function selCorners(f) {
        const bb = featureBBoxPx(f);
        const pad = 6;
        const c = [
          { x: bb.minX - pad, y: bb.minY - pad },
          { x: bb.maxX + pad, y: bb.minY - pad },
          { x: bb.maxX + pad, y: bb.maxY + pad },
          { x: bb.minX - pad, y: bb.maxY + pad }
        ];
        const cx = (bb.minX + bb.maxX) / 2, cy = (bb.minY + bb.maxY) / 2;
        const rot = { x: cx, y: bb.minY - pad - (phone ? 28 : 22) };
        return { c, cx, cy, rot };
      }
      function canRotate(f) {
        return f.properties.kind !== 'symbol';
      }
      function mapScreenGeom(sg, fn) {
        if (sg.type === 'Point') return { type: 'Point', coordinates: fn(sg.coordinates) };
        if (sg.type === 'Polygon') return { type: 'Polygon', coordinates: sg.coordinates.map(ring => ring.map(fn)) };
        return { type: 'LineString', coordinates: sg.coordinates.map(fn) };
      }
      function scaleFn(fixed, sx, sy) {
        return pt => ({ x: fixed.x + (pt.x - fixed.x) * sx, y: fixed.y + (pt.y - fixed.y) * sy });
      }
      function rotFn(center, rad) {
        const cos = Math.cos(rad), sin = Math.sin(rad);
        return pt => ({ x: center.x + (pt.x - center.x) * cos - (pt.y - center.y) * sin, y: center.y + (pt.x - center.x) * sin + (pt.y - center.y) * cos });
      }
      function transformFeature(f, fn) {
        const kind = f.properties.kind;
        if (kind === 'line' || kind === 'arrow') {
          if (f.properties.pts && f.properties.pts.length >= 2) {
            f.properties.pts = toGeo(toScreen(f.properties.pts).map(fn));
            if (f.properties.ctrl) f.properties.ctrl = toGeo([fn(toScreen([f.properties.ctrl])[0])])[0];
            f.geometry = lineGeom(f);
          }
          return;
        }
        if (kind === 'bezier') {
          const scr = bezScrFromFeature(f);
          if (scr) {
            commitBezFromScr(f, {
              anchors: scr.anchors.map(fn),
              ctrl: scr.ctrl.map(c => ({ in: c.in ? fn(c.in) : null, out: c.out ? fn(c.out) : null })),
              closed: scr.closed
            });
          }
          return;
        }
        f.geometry = screenGeomToGeo(mapScreenGeom(geomToScreen(f.geometry), fn));
      }
      function clampSize(kind, v) {
        if (kind === 'text') return Math.max(8, Math.min(160, Math.round(v)));
        return Math.max(0.4, Math.min(6, Math.round(v * 10) / 10));
      }
      function handleAt(p) {
        const f = selected();
        if (!f) return null;
        const sc = selCorners(f);
        const rr = phone ? 14 : 10;
        for (let i = 0; i < 4; i++) {
          if (Math.hypot(p.pt.x - sc.c[i].x, p.pt.y - sc.c[i].y) <= rr) return { kind: 'resize', corner: i };
        }
        if (canRotate(f) && Math.hypot(p.pt.x - sc.rot.x, p.pt.y - sc.rot.y) <= rr) return { kind: 'rotate' };
        if (f.properties.kind === 'symbol' && f.properties.sym === 'strike') {
          const hp = symbolRotHandlePx(f);
          if (Math.hypot(p.pt.x - hp.x, p.pt.y - hp.y) <= (phone ? 12 : 9)) return { kind: 'rot' };
          return null;
        }
        if (f.properties.kind !== 'line' && f.properties.kind !== 'arrow') return null;
        if (!f.properties.pts) return null;
        const h = handlePositions(f);
        const r = phone ? 12 : 9;
        if (Math.hypot(p.pt.x - h.bend.x, p.pt.y - h.bend.y) <= r) return { kind: 'bend' };
        if (Math.hypot(p.pt.x - h.a.x, p.pt.y - h.a.y) <= r) return { kind: 'a' };
        if (Math.hypot(p.pt.x - h.b.x, p.pt.y - h.b.y) <= r) return { kind: 'b' };
        return null;
      }
      function bezScrFromFeature(f) {
        if (!f || !f.properties || f.properties.kind !== 'bezier') return null;
        const b = f.properties.bez;
        if (!b || !Array.isArray(b.anchors)) return null;
        return {
          anchors: b.anchors.map(a => toScreen([a])[0]),
          ctrl: (b.ctrl || []).map(c => ({ in: c && c.in ? toScreen([c.in])[0] : null, out: c && c.out ? toScreen([c.out])[0] : null })),
          closed: f.geometry.type === 'Polygon'
        };
      }
      function bezHandleAt(p) {
        const f = selected();
        if (!f) return null;
        const scr = bezScrFromFeature(f);
        if (!scr) return null;
        const r = phone ? 12 : 9;
        for (let i = 0; i < scr.anchors.length; i++) {
          const c = scr.ctrl[i];
          if (c.in && Math.hypot(p.pt.x - c.in.x, p.pt.y - c.in.y) <= r) return { which: 'in', idx: i };
          if (c.out && Math.hypot(p.pt.x - c.out.x, p.pt.y - c.out.y) <= r) return { which: 'out', idx: i };
        }
        for (let i = 0; i < scr.anchors.length; i++) {
          const a = scr.anchors[i];
          if (Math.hypot(p.pt.x - a.x, p.pt.y - a.y) <= r) return { which: 'anchor', idx: i };
        }
        return null;
      }
      function selData() {
        if (!selIds.length) return SEL_EMPTY;
        if (selIds.length === 1) return singleSelData(selected());
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        selFeatures().forEach(f => {
          const bb = featureBBoxPx(f);
          if (bb.minX < minX) minX = bb.minX;
          if (bb.minY < minY) minY = bb.minY;
          if (bb.maxX > maxX) maxX = bb.maxX;
          if (bb.maxY > maxY) maxY = bb.maxY;
        });
        if (!isFinite(minX)) return SEL_EMPTY;
        const pad = 6;
        const corners = [
          { x: minX - pad, y: minY - pad },
          { x: maxX + pad, y: minY - pad },
          { x: maxX + pad, y: maxY + pad },
          { x: minX - pad, y: maxY + pad },
          { x: minX - pad, y: minY - pad }
        ];
        return { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [toGeo(corners)] } }] };
      }
      function singleSelData(f) {
        const sc = selCorners(f);
        const corners = sc.c.slice();
        corners.push({ x: sc.c[0].x, y: sc.c[0].y });
        const feats = [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [toGeo(corners)] } }];
        sc.c.forEach((p, i) => {
          feats.push({ type: 'Feature', properties: { resize: true, corner: i }, geometry: { type: 'Point', coordinates: toGeo([p])[0] } });
        });
        if (canRotate(f)) {
          feats.push({ type: 'Feature', properties: { rotStem: true }, geometry: { type: 'LineString', coordinates: [toGeo([{ x: sc.cx, y: sc.c[0].y }])[0], toGeo([sc.rot])[0]] } });
          feats.push({ type: 'Feature', properties: { rotateHandle: true }, geometry: { type: 'Point', coordinates: toGeo([sc.rot])[0] } });
        }
        if (f.properties.kind === 'symbol' && f.properties.sym === 'strike') {
          feats.push({ type: 'Feature', properties: { handle: 'rot' }, geometry: { type: 'Point', coordinates: toGeo([symbolRotHandlePx(f)])[0] } });
        }
        if ((f.properties.kind === 'line' || f.properties.kind === 'arrow') && f.properties.pts) {
          const h = handlePositions(f);
          feats.push({ type: 'Feature', properties: { handle: 'a' }, geometry: { type: 'Point', coordinates: toGeo([h.a])[0] } });
          feats.push({ type: 'Feature', properties: { handle: 'b' }, geometry: { type: 'Point', coordinates: toGeo([h.b])[0] } });
          feats.push({ type: 'Feature', properties: { handle: 'bend' }, geometry: { type: 'Point', coordinates: toGeo([h.bend])[0] } });
        }
        if (f.properties.kind === 'bezier') {
          const scr = bezScrFromFeature(f);
          if (scr) feats.push(...bezSelFeatures(scr.anchors, scr.ctrl));
        }
        return { type: 'FeatureCollection', features: feats };
      }
      function paintSelection() {
        if (!map.getSource(SELS)) return;
        map.getSource(SELS).setData(selData());
      }
      function paintBezierSel() {
        if (!map.getSource(SELS) || !bez) return;
        map.getSource(SELS).setData({ type: 'FeatureCollection', features: bezSelFeatures(bez.anchors, bez.ctrl) });
      }
      function updateBezierDone() {
        bezDoneBtn.hidden = !(on && tool === 'bezier' && bez && bez.anchors.length >= 2);
      }
      function deselect() {
        selIds = [];
        widthPrevJSON = null;
        if (map.getSource(SELS)) map.getSource(SELS).setData(SEL_EMPTY);
        renderBar();
      }
      function selectFeature(id) {
        selIds = [id];
        paintSelection();
        renderBar();
      }
      function toggleSelect(id) {
        const s = String(id);
        const i = selIds.indexOf(s);
        if (i >= 0) selIds.splice(i, 1);
        else selIds.push(s);
        paintSelection();
        renderBar();
      }
      function restoreOrig(d) {
        const f = selected();
        if (f && d && d.orig) {
          const idx = features.indexOf(f);
          if (idx >= 0) features[idx] = JSON.parse(JSON.stringify(d.orig));
        }
      }
      function cancelSelectDrag() {
        if (drag) {
          if (drag.mode === 'move' && drag.items) {
            for (const item of drag.items) {
              const idx = features.findIndex(x => String(x.properties.id) === String(item.orig.properties.id));
              if (idx >= 0) features[idx] = JSON.parse(JSON.stringify(item.orig));
            }
          } else {
            restoreOrig(drag);
          }
          drag = null;
          paint();
        }
      }
      function applyMoveToFeature(orig, dx, dy, item) {
        if (orig.properties.kind === 'bezier' && item.bezScr) {
          const scr = item.bezScr;
          commitBezFromScr(orig, {
            anchors: scr.anchors.map(p => ({ x: p.x + dx, y: p.y + dy })),
            ctrl: scr.ctrl.map(c => ({ in: c.in ? { x: c.in.x + dx, y: c.in.y + dy } : null, out: c.out ? { x: c.out.x + dx, y: c.out.y + dy } : null })),
            closed: scr.closed
          });
        } else if (orig.properties.kind === 'line' || orig.properties.kind === 'arrow') {
          if (item.scrPts) orig.properties.pts = toGeo(item.scrPts.map(p => ({ x: p.x + dx, y: p.y + dy })));
          orig.properties.ctrl = item.scrCtrl ? toGeo([{ x: item.scrCtrl.x + dx, y: item.scrCtrl.y + dy }])[0] : null;
          orig.geometry = lineGeom(orig);
        } else {
          orig.geometry = screenGeomToGeo(shiftScreenGeom(item.screenGeom, dx, dy));
        }
      }
      function applySelectDrag(pt, shift) {
        if (!drag) return;
        if (drag.mode === 'move') {
          const dx = pt.x - drag.startPt.x, dy = pt.y - drag.startPt.y;
          for (const item of drag.items) {
            const idx = features.findIndex(x => String(x.properties.id) === String(item.orig.properties.id));
            if (idx < 0) continue;
            const orig = JSON.parse(JSON.stringify(item.orig));
            applyMoveToFeature(orig, dx, dy, item);
            features[idx] = orig;
          }
          paint();
          return;
        }
        const f = selected();
        if (!f) return;
        if (drag.mode === 'endpoint' || drag.mode === 'bend' || drag.mode === 'bez') {
          pt = snapPoint(pt, String(f.properties.id));
        }
        const dx = pt.x - drag.startPt.x, dy = pt.y - drag.startPt.y;
        if (drag.mode === 'bez') {
          const idx = drag.bezIdx, scr = drag.bezScr;
          const a = scr.anchors[idx], c = scr.ctrl[idx];
          const na = { x: a.x + dx, y: a.y + dy };
          let nin = c.in, nout = c.out;
          if (drag.bezWhich === 'anchor') {
            if (c.in) nin = { x: c.in.x + dx, y: c.in.y + dy };
            if (c.out) nout = { x: c.out.x + dx, y: c.out.y + dy };
          } else if (drag.bezWhich === 'in') {
            nin = c.in ? { x: c.in.x + dx, y: c.in.y + dy } : { x: a.x + dx, y: a.y + dy };
          } else if (drag.bezWhich === 'out') {
            nout = c.out ? { x: c.out.x + dx, y: c.out.y + dy } : { x: a.x + dx, y: a.y + dy };
          }
          commitBezFromScr(f, {
            anchors: scr.anchors.map((p, i) => (i === idx ? na : p)),
            ctrl: scr.ctrl.map((cc, i) => (i === idx ? { in: nin, out: nout } : cc)),
            closed: scr.closed
          });
        } else if (drag.mode === 'endpoint') {
          f.properties.pts[drag.which === 'a' ? 0 : 1] = toGeo([pt])[0];
          f.geometry = lineGeom(f);
        } else if (drag.mode === 'bend') {
          const a = map.project(f.properties.pts[0]), b = map.project(f.properties.pts[1]);
          const c = { x: 2 * pt.x - 0.5 * (a.x + b.x), y: 2 * pt.y - 0.5 * (a.y + b.y) };
          f.properties.ctrl = toGeo([c])[0];
          f.geometry = lineGeom(f);
        } else if (drag.mode === 'rot') {
          const c = map.project(f.geometry.coordinates);
          let ang = Math.atan2(pt.x - c.x, -(pt.y - c.y)) * 180 / Math.PI;
          ang = ((Math.round(ang) % 360) + 360) % 360;
          f.properties.strike = ang;
        } else if (drag.mode === 'resize') {
          const idx = features.indexOf(f);
          if (idx < 0) return;
          const fixed = drag.fixed, oc = drag.origCorner;
          let sx = 1, sy = 1;
          if (Math.abs(oc.x - fixed.x) > 1e-3) sx = (pt.x - fixed.x) / (oc.x - fixed.x);
          if (Math.abs(oc.y - fixed.y) > 1e-3) sy = (pt.y - fixed.y) / (oc.y - fixed.y);
          if (shift) { const s = Math.max(sx, sy); sx = s; sy = s; }
          sx = Math.max(0.02, sx); sy = Math.max(0.02, sy);
          const orig = JSON.parse(JSON.stringify(drag.orig));
          if (orig.properties.kind === 'text' || orig.properties.kind === 'symbol') {
            orig.properties.size = clampSize(orig.properties.kind, (drag.origSize || 1) * Math.max(sx, sy));
          } else {
            transformFeature(orig, scaleFn(fixed, sx, sy));
          }
          features[idx] = orig;
          paint();
          return;
        } else if (drag.mode === 'rotate') {
          const idx = features.indexOf(f);
          if (idx < 0) return;
          const center = drag.center;
          const ang = Math.atan2(pt.x - center.x, -(pt.y - center.y));
          const orig = JSON.parse(JSON.stringify(drag.orig));
          if (orig.properties.kind === 'text') {
            orig.properties.rot = ((Math.round((drag.origRot || 0) + ang * 180 / Math.PI) % 360) + 360) % 360;
          } else {
            transformFeature(orig, rotFn(center, ang));
          }
          features[idx] = orig;
          paint();
          return;
        }
        paint();
      }
      function deleteSelected() {
        if (!selIds.length) return;
        const prev = snap();
        const ids = new Set(selIds.map(String));
        features = features.filter(f => !ids.has(String(f.properties.id)));
        selIds = [];
        if (map.getSource(SELS)) map.getSource(SELS).setData(SEL_EMPTY);
        commit(prev);
        paint();
      }
      function recolourSelection(c) {
        if (!selIds.length) return;
        const prev = snap();
        selFeatures().forEach(f => {
          f.properties.colour = c;
          if (f.properties.fill != null) f.properties.fill = c;
        });
        commit(prev);
      }
      function straightenSelected() {
        const f = selected();
        if (!f) return;
        if (!f.properties.ctrl) return;
        const prev = snap();
        f.properties.ctrl = null;
        f.geometry = lineGeom(f);
        commit(prev);
        paint();
        paintSelection();
      }
      function lineGeom(f) {
        const p = f.properties;
        if (!p.pts || p.pts.length < 2) return f.geometry;
        const a = p.pts[0], b = p.pts[1];
        if (!p.ctrl) return { type: 'LineString', coordinates: [a, b] };
        const pa = map.project(a), pb = map.project(b), pc = map.project(p.ctrl);
        const pts = [];
        for (let i = 0; i <= 32; i++) {
          const t = i / 32, u = 1 - t;
          pts.push({ x: u * u * pa.x + 2 * u * t * pc.x + t * t * pb.x, y: u * u * pa.y + 2 * u * t * pc.y + t * t * pb.y });
        }
        return { type: 'LineString', coordinates: toGeo(pts) };
      }
      function makeFeature(geometry, props) {
        const base = { id: nextId++, kind: 'free', colour, width, dash, fill: null, layer: activeLayer };
        if (geometry.type === 'LineString') { base.geo = geo; base.flip = geoFlip; }
        return { type: 'Feature', properties: Object.assign(base, props), geometry };
      }
      function arrowHeads(f) {
        const g = f.geometry;
        if (!g || g.type !== 'LineString' || g.coordinates.length < 2) return [];
        const coords = g.coordinates;
        const a = coords[coords.length - 2], b = coords[coords.length - 1];
        const pa = map.project(a), pb = map.project(b);
        let dx = pb.x - pa.x, dy = pb.y - pa.y;
        const len = Math.hypot(dx, dy);
        if (len < 0.001) return [];
        dx /= len; dy /= len;
        const h = Math.max(10, (f.properties.width || width) * 3.2);
        const ang = 28 * Math.PI / 180, cos = Math.cos(ang), sin = Math.sin(ang);
        const left = { x: pb.x - h * (dx * cos - dy * sin), y: pb.y - h * (dx * sin + dy * cos) };
        const right = { x: pb.x - h * (dx * cos + dy * sin), y: pb.y - h * (dx * sin - dy * cos) };
        return [{ type: 'Feature', properties: { id: f.properties.id, kind: 'free', colour: f.properties.colour, width: f.properties.width, dash: 'solid', fill: null, layer: f.properties.layer }, geometry: { type: 'LineString', coordinates: toGeo([left, pb, right]) } }];
      }
      function polyDerived() {
        const out = [];
        for (let i = 0; i < polyVerts.length; i++) {
          out.push({ type: 'Feature', properties: { vtx: true, first: i === 0, colour }, geometry: { type: 'Point', coordinates: polyVerts[i] } });
        }
        if (polyHover && polyVerts.length) {
          const last = polyVerts[polyVerts.length - 1];
          out.push({ type: 'Feature', properties: { id: -1, kind: 'free', colour, width, dash, fill: null }, geometry: { type: 'LineString', coordinates: [last, toGeo([polyHover])[0]] } });
        }
        return out;
      }
      function fc() {
        const layerIdx = {}, layerOp = {}, visible = new Set();
        layers.forEach((l, i) => {
          layerIdx[String(l.id)] = i;
          layerOp[String(l.id)] = typeof l.opacity === 'number' ? l.opacity : 1;
          if (l.visible !== false) visible.add(String(l.id));
        });
        const visOf = f => {
          const lid = f.properties && f.properties.layer != null ? String(f.properties.layer) : null;
          return lid == null || visible.has(lid);
        };
        const out = [];
        for (const f of features) if (visOf(f)) out.push(f);
        if (live) out.push(live);
        else if (livePts && livePts.length) out.push({ type: 'Feature', properties: { id: -1, kind: 'free', colour, width, dash, fill: null }, geometry: { type: 'LineString', coordinates: toGeo(livePts) } });
        if (polyVerts && polyVerts.length) { for (const d of polyDerived()) out.push(d); }
        if (bez && bez.anchors.length) { const bl = bezierLiveFeature(); if (bl) out.push(bl); }
        for (const f of out.slice()) { if (f.properties && f.properties.kind === 'arrow') out.push(...arrowHeads(f)); }
        const result = out.map(f => {
          const lid = f.properties && f.properties.layer != null ? String(f.properties.layer) : null;
          const idx = (lid != null && layerIdx[lid] != null) ? layerIdx[lid] : -1;
          const np = Object.assign({}, f.properties, { lo: idx >= 0 ? layerOp[lid] : 1, li: idx >= 0 ? (layers.length - idx) : layers.length });
          if (f.properties && f.properties.kind === 'text') np._img = textImgId(f.properties);
          if (f.properties && f.properties.kind === 'symbol') np._sym = symbolImgId(f.properties);
          if (f.properties) {
            const g = f.properties.geo;
            np._geo = null;
            if (f.geometry.type === 'LineString' && (g === 'fault' || g === 'thrust' || g === 'anticline' || g === 'syncline')) {
              np._geo = geoImgId(g, f.properties.colour, !!f.properties.flip);
            }
            np._dash = (g === 'inferred') ? 'dash' : (g === 'concealed') ? 'dot' : (f.properties.dash || 'solid');
          }
          np._pat = null;
          np._patSolid = null;
          if (f.geometry.type === 'Polygon' && f.properties.fill) {
            const pp = PATS.indexOf(f.properties.pat) >= 0 ? f.properties.pat : 'solid';
            np._patSolid = pp === 'solid';
            if (!np._patSolid) np._pat = patternImgId(pp, f.properties.fill);
          }
          return { type: 'Feature', properties: np, geometry: f.geometry };
        });
        return { type: 'FeatureCollection', features: result };
      }
      function raise() { orderLayers(); }
      function ensure() {
        if (!map.getStyle() || !map.getStyle().layers) return;
        if (!map.getSource(SRC)) map.addSource(SRC, { type: 'geojson', data: fc() });
        const layers = (map.getStyle() && map.getStyle().layers) || [];
        const base = layers.find(l => l.type === 'symbol' && !/^(atlas-|eqazyna-|process-|geo\d+-)/.test(l.id));
        const before = base && base.id;
        const np = ['!=', ['geometry-type'], 'Point'];
        const addTo = (id, src, def) => { if (!map.getLayer(id)) map.addLayer(Object.assign({ id, source: src }, def), before); };
        const add = (id, def) => addTo(id, SRC, def);
        add('atlas-sketch-fill', { type: 'fill', filter: ['all', ['==', ['geometry-type'], 'Polygon'], ['==', ['get', '_patSolid'], true]], layout: { 'fill-sort-key': ['get', 'li'] }, paint: { 'fill-color': ['get', 'fill'], 'fill-opacity': ['*', ['get', 'lo'], 0.3] } });
        add('atlas-sketch-fill-pattern', { type: 'fill', filter: ['all', ['==', ['geometry-type'], 'Polygon'], ['==', ['get', '_patSolid'], false], ['!=', ['get', '_pat'], null]], layout: { 'fill-sort-key': ['get', 'li'] }, paint: { 'fill-pattern': ['get', '_pat'], 'fill-opacity': ['*', ['get', 'lo'], 0.85] } });
        add('atlas-sketch-halo', { type: 'line', filter: np, layout: { 'line-join': 'round', 'line-cap': 'round', 'line-sort-key': ['get', 'li'] }, paint: { 'line-color': '#fafaf9', 'line-width': ['+', ['to-number', ['get', 'width']], 2.2], 'line-opacity': ['*', ['get', 'lo'], 0.9] } });
        add('atlas-sketch-line', { type: 'line', filter: ['all', np, ['==', ['get', '_dash'], 'solid']], layout: { 'line-join': 'round', 'line-cap': 'round', 'line-sort-key': ['get', 'li'] }, paint: { 'line-color': ['get', 'colour'], 'line-width': ['to-number', ['get', 'width']], 'line-opacity': ['get', 'lo'] } });
        add('atlas-sketch-line-dash', { type: 'line', filter: ['all', np, ['==', ['get', '_dash'], 'dash']], layout: { 'line-join': 'round', 'line-cap': 'butt', 'line-sort-key': ['get', 'li'] }, paint: { 'line-color': ['get', 'colour'], 'line-width': ['to-number', ['get', 'width']], 'line-dasharray': [2.5, 1.8], 'line-opacity': ['get', 'lo'] } });
        add('atlas-sketch-line-dot', { type: 'line', filter: ['all', np, ['==', ['get', '_dash'], 'dot']], layout: { 'line-join': 'round', 'line-cap': 'round', 'line-sort-key': ['get', 'li'] }, paint: { 'line-color': ['get', 'colour'], 'line-width': ['to-number', ['get', 'width']], 'line-dasharray': [0, 1.9], 'line-opacity': ['get', 'lo'] } });
        add('atlas-sketch-vtx', { type: 'circle', filter: ['==', ['get', 'vtx'], true], paint: { 'circle-radius': ['case', ['get', 'first'], 6, 4], 'circle-color': '#ffffff', 'circle-stroke-color': ['get', 'colour'], 'circle-stroke-width': 1.6 } });
        add('atlas-sketch-text', { type: 'symbol', filter: ['==', ['get', 'kind'], 'text'], layout: { 'icon-image': ['get', '_img'], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-anchor': 'center', 'icon-rotate': ['get', 'rot'], 'icon-size': zoomSizeExpr(1), 'symbol-sort-key': ['get', 'li'] }, paint: { 'icon-opacity': ['get', 'lo'] } });
        add('atlas-sketch-symbol', { type: 'symbol', filter: ['==', ['get', 'kind'], 'symbol'], layout: { 'icon-image': ['get', '_sym'], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-anchor': 'center', 'icon-rotation-alignment': 'map', 'icon-keep-upright': false, 'icon-size': zoomSizeExpr(['to-number', ['get', 'size'], 1]), 'symbol-sort-key': ['get', 'li'] }, paint: { 'icon-opacity': ['get', 'lo'] } });
        ['fault', 'thrust', 'anticline', 'syncline'].forEach(kind => {
          add('atlas-sketch-geo-' + kind, { type: 'symbol', filter: ['all', ['==', ['geometry-type'], 'LineString'], ['==', ['get', 'geo'], kind]], layout: { 'symbol-placement': 'line', 'symbol-spacing': GEO_SPACING[kind], 'icon-image': ['get', '_geo'], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-rotation-alignment': 'map', 'icon-keep-upright': false, 'icon-anchor': 'center', 'icon-size': ['*', ['to-number', ['get', 'width']], 0.4], 'symbol-sort-key': ['get', 'li'] }, paint: { 'icon-opacity': ['get', 'lo'] } });
        });
        if (!map.getSource(SELS)) map.addSource(SELS, { type: 'geojson', data: SEL_EMPTY });
        addTo('atlas-sketch-sel-box', SELS, { type: 'line', filter: ['==', ['geometry-type'], 'Polygon'], layout: { 'line-join': 'round', 'line-cap': 'butt' }, paint: { 'line-color': '#1c1917', 'line-width': 1, 'line-dasharray': [2, 2] } });
        addTo('atlas-sketch-sel-handle', SELS, { type: 'circle', filter: ['all', ['==', ['geometry-type'], 'Point'], ['has', 'handle']], paint: { 'circle-radius': phone ? 7 : 5, 'circle-color': '#ffffff', 'circle-stroke-color': '#1c1917', 'circle-stroke-width': 1.5 } });
        addTo('atlas-sketch-sel-bezline', SELS, { type: 'line', filter: ['==', ['get', 'bezLine'], true], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#1c1917', 'line-width': 1, 'line-dasharray': [2, 2] } });
        addTo('atlas-sketch-sel-bezanchor', SELS, { type: 'circle', filter: ['==', ['get', 'bezAnchor'], true], paint: { 'circle-radius': phone ? 6 : 4.5, 'circle-color': '#ffffff', 'circle-stroke-color': '#1c1917', 'circle-stroke-width': 1.6 } });
        addTo('atlas-sketch-sel-bezhandle', SELS, { type: 'circle', filter: ['==', ['get', 'bezHandle'], true], paint: { 'circle-radius': phone ? 6 : 4.5, 'circle-color': '#1c1917' } });
        if (!map.hasImage('sk-handle-resize')) map.addImage('sk-handle-resize', drawHandleSquare(), { pixelRatio: Math.max(2, window.devicePixelRatio || 1) });
        addTo('atlas-sketch-sel-resize', SELS, { type: 'symbol', filter: ['==', ['get', 'resize'], true], layout: { 'icon-image': 'sk-handle-resize', 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-anchor': 'center' } });
        addTo('atlas-sketch-sel-rotate', SELS, { type: 'circle', filter: ['==', ['get', 'rotateHandle'], true], paint: { 'circle-radius': phone ? 7 : 5, 'circle-color': '#ffffff', 'circle-stroke-color': '#1c1917', 'circle-stroke-width': 1.5 } });
        addTo('atlas-sketch-sel-rotstem', SELS, { type: 'line', filter: ['==', ['get', 'rotStem'], true], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#1c1917', 'line-width': 1.5 } });
        raise();
      }
      function paint() {
        ensure();
        syncTextImages();
        syncGeoImages();
        syncSymbolImages();
        syncPatternImages();
        if (map.getSource(SRC)) map.getSource(SRC).setData(fc());
        if (bez) paintBezierSel();
        else if (selIds.length) paintSelection();
        else if (map.getSource(SELS)) map.getSource(SELS).setData(SEL_EMPTY);
        updateBezierDone();
      }
      function onArrowRepaint() {
        if (!features.some(f => f.properties.kind === 'arrow')) return;
        if (arrowRaf) return;
        arrowRaf = requestAnimationFrame(() => { arrowRaf = 0; paint(); });
      }
      map.on('zoom', onArrowRepaint);
      map.on('rotate', onArrowRepaint);
      map.on('styleimagemissing', e => {
        if (!e || !e.id) return;
        if (e.id === 'sk-handle-resize') {
          try { map.addImage(e.id, drawHandleSquare(), { pixelRatio: Math.max(2, window.devicePixelRatio || 1) }); } catch (err) {}
          return;
        }
        const tprops = textImgProps.get(e.id);
        if (tprops) {
          try { map.addImage(e.id, drawTextImage(tprops), { pixelRatio: ZPR }); } catch (err) {}
          return;
        }
        const gprops = geoImgProps.get(e.id);
        if (gprops) {
          try { map.addImage(e.id, drawGeoImage(gprops.kind, gprops.colour, gprops.flip), { pixelRatio: GEO_PR }); } catch (err) {}
          return;
        }
        const pprops = patImgProps.get(e.id);
        if (pprops) {
          try { map.addImage(e.id, drawPatternImage(pprops.pat, pprops.hex), { pixelRatio: Math.max(2, window.devicePixelRatio || 1) }); } catch (err) {}
          return;
        }
        const sprops = symImgProps.get(e.id);
        if (sprops) {
          try { map.addImage(e.id, drawSymbolImage(sprops), { pixelRatio: ZPR }); } catch (err) {}
        }
      });
      map.on('movestart', () => { if (textEditor) commitTextEditor(); });
      map.on('zoomstart', () => { if (textEditor) commitTextEditor(); });
      function onSelMove() {
        if (!selIds.length) return;
        if (selRaf) return;
        selRaf = requestAnimationFrame(() => { selRaf = 0; paintSelection(); });
      }
      map.on('move', onSelMove);

      function ringSize() { eraserRing.style.width = eraser + 'px'; eraserRing.style.height = eraser + 'px'; }
      function moveRing(pt) { ringSize(); eraserRing.style.transform = 'translate(' + (pt.x - eraser / 2) + 'px,' + (pt.y - eraser / 2) + 'px)'; }
      function showRing(v) { eraserRing.hidden = !v; }

      function simplifyRDP(pts, tol) {
        if (pts.length <= 2) return pts.slice();
        const sq = tol * tol;
        const keep = new Array(pts.length).fill(false);
        keep[0] = keep[pts.length - 1] = true;
        const stack = [[0, pts.length - 1]];
        while (stack.length) {
          const seg = stack.pop();
          let maxD = 0, idx = -1;
          for (let k = seg[0] + 1; k < seg[1]; k++) {
            const d = distToSegSq(pts[k], pts[seg[0]], pts[seg[1]]);
            if (d > maxD) { maxD = d; idx = k; }
          }
          if (maxD > sq) { keep[idx] = true; stack.push([seg[0], idx]); stack.push([idx, seg[1]]); }
        }
        return pts.filter((p, i) => keep[i]);
      }
      function distToSegSq(p, a, b) {
        const dx = b.x - a.x, dy = b.y - a.y;
        const len2 = dx * dx + dy * dy;
        if (len2 < 1e-9) { const ex = p.x - a.x, ey = p.y - a.y; return ex * ex + ey * ey; }
        let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
        t = Math.max(0, Math.min(1, t));
        const qx = a.x + dx * t, qy = a.y + dy * t;
        const ex = p.x - qx, ey = p.y - qy;
        return ex * ex + ey * ey;
      }
      function chaikin(pts, iters) {
        let p = pts.slice();
        for (let it = 0; it < iters; it++) {
          if (p.length < 3) break;
          const out = [p[0]];
          for (let i = 0; i < p.length - 1; i++) {
            const a = p[i], b = p[i + 1];
            out.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 });
            out.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
          }
          out.push(p[p.length - 1]);
          p = out;
        }
        return p;
      }
      function bezSegPts(a, c0, c1, b, n) {
        const out = [];
        for (let i = 0; i <= n; i++) {
          const t = i / n, u = 1 - t;
          const w0 = u * u * u, w1 = 3 * u * u * t, w2 = 3 * u * t * t, w3 = t * t * t;
          out.push({ x: w0 * a.x + w1 * c0.x + w2 * c1.x + w3 * b.x, y: w0 * a.y + w1 * c0.y + w2 * c1.y + w3 * b.y });
        }
        return out;
      }
      function bezSamplePx(anchors, ctrl, closed) {
        const n = anchors.length;
        const segCount = closed ? n : n - 1;
        const pts = [];
        for (let i = 0; i < segCount; i++) {
          const a = anchors[i];
          const b = anchors[(i + 1) % n];
          const c0 = (ctrl[i] && ctrl[i].out) || a;
          const c1 = (ctrl[(i + 1) % n] && ctrl[(i + 1) % n].in) || b;
          const seg = bezSegPts(a, c0, c1, b, 24);
          if (pts.length) seg.shift();
          for (const q of seg) pts.push(q);
        }
        return pts;
      }
      function startPencil(p) { livePts = [snapPoint(p.pt, null)]; paint(); }
      function addPencil(p) {
        if (!livePts) return;
        hideSnap();
        const last = livePts[livePts.length - 1];
        if (Math.hypot(p.pt.x - last.x, p.pt.y - last.y) < 2) return;
        livePts.push(p.pt);
        paint();
      }
      function endPencil() {
        if (!livePts || !livePts.length) return;
        livePts[livePts.length - 1] = snapPoint(livePts[livePts.length - 1], null);
        let pts = simplifyRDP(livePts, 1.1);
        pts = chaikin(pts, 2);
        let pathLen = 0;
        for (let i = 0; i < livePts.length - 1; i++) pathLen += Math.hypot(livePts[i + 1].x - livePts[i].x, livePts[i + 1].y - livePts[i].y);
        let closed = false;
        if (pathLen >= 60 && pts.length >= 2) {
          const first = pts[0], last = pts[pts.length - 1];
          if (Math.hypot(last.x - first.x, last.y - first.y) <= Math.max(14, width * 2)) {
            closed = true;
            pts[pts.length - 1] = { x: first.x, y: first.y };
          }
        }
        const coords = toGeo(pts);
        if (coords.length === 1) coords.push([coords[0][0] + 1e-7, coords[0][1] + 1e-7]);
        const prev = snap();
        if (closed) {
          const ring = coords.slice();
          if (ring[0][0] !== ring[ring.length - 1][0] || ring[0][1] !== ring[ring.length - 1][1]) ring.push(ring[0]);
          features.push(makeFeature({ type: 'Polygon', coordinates: [ring] }, { kind: 'free', fill: null }));
        } else {
          features.push(makeFeature({ type: 'LineString', coordinates: coords }, { kind: 'free', fill: null }));
        }
        commit(prev);
        livePts = null;
        paint();
      }
      function constrain(a, b, shift) {
        if (!shift) return b;
        if (shape === 'rect' || shape === 'ellipse') {
          const dx = b.x - a.x, dy = b.y - a.y;
          const s = Math.max(Math.abs(dx), Math.abs(dy));
          return { x: a.x + (dx < 0 ? -s : s), y: a.y + (dy < 0 ? -s : s) };
        }
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        const step = 15 * Math.PI / 180;
        const a2 = Math.round(ang / step) * step;
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        return { x: a.x + Math.cos(a2) * len, y: a.y + Math.sin(a2) * len };
      }
      function ellipseScreenPts(a, b, n) {
        const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
        const rx = Math.abs(b.x - a.x) / 2, ry = Math.abs(b.y - a.y) / 2;
        const pts = [];
        for (let i = 0; i < n; i++) {
          const t = (i / n) * Math.PI * 2;
          pts.push({ x: cx + Math.cos(t) * rx, y: cy + Math.sin(t) * ry });
        }
        pts.push({ x: cx + rx, y: cy });
        return pts;
      }
      function shapeLiveFeature(p, shift) {
        const a = shapeStart, b = constrain(a, snapPoint(p.pt, null), shift);
        if (shape === 'line' || shape === 'arrow') {
          return { type: 'Feature', properties: { id: -1, kind: shape, colour, width, dash, fill: null }, geometry: { type: 'LineString', coordinates: [toGeo([a])[0], toGeo([b])[0]] } };
        }
        if (shape === 'rect') {
          const corners = [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }, a];
          return { type: 'Feature', properties: { id: -1, kind: 'rect', colour, width, dash, fill: null }, geometry: { type: 'Polygon', coordinates: [toGeo(corners)] } };
        }
        const pts = ellipseScreenPts(a, b, 72);
        return { type: 'Feature', properties: { id: -1, kind: 'ellipse', colour, width, dash, fill: null }, geometry: { type: 'Polygon', coordinates: [toGeo(pts)] } };
      }
      function commitShape(endPt, shift) {
        const a = shapeStart, b = constrain(a, snapPoint(endPt, null), shift);
        const prev = snap();
        if (shape === 'line' || shape === 'arrow') {
          const ga = toGeo([a])[0], gb = toGeo([b])[0];
          const f = makeFeature({ type: 'LineString', coordinates: [ga, gb] }, { kind: shape, fill: null, pts: [ga, gb] });
          f.geometry = lineGeom(f);
          features.push(f);
        } else if (shape === 'rect') {
          const corners = [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }, a];
          features.push(makeFeature({ type: 'Polygon', coordinates: [toGeo(corners)] }, { kind: 'rect', fill: null }));
        } else {
          const pts = ellipseScreenPts(a, b, 72);
          features.push(makeFeature({ type: 'Polygon', coordinates: [toGeo(pts)] }, { kind: 'ellipse', fill: null }));
        }
        commit(prev);
        live = null; shapeStart = null;
        paint();
      }
      function finishPolygon(commitIt) {
        if (!polyVerts) return;
        const v = polyVerts;
        polyVerts = null; polyHover = null;
        if (commitIt && v.length >= 3) {
          const coords = v.slice();
          if (coords[0][0] !== coords[coords.length - 1][0] || coords[0][1] !== coords[coords.length - 1][1]) coords.push(coords[0]);
          const prev = snap();
          features.push(makeFeature({ type: 'Polygon', coordinates: [coords] }, { kind: 'polygon', fill: null }));
          commit(prev);
        }
        paint();
      }
      function polygonTap(p) {
        const sp = snapPoint(p.pt, null);
        if (!polyVerts) { polyVerts = [toGeo([sp])[0]]; polyHover = sp; paint(); return; }
        const firstPx = toScreen([polyVerts[0]])[0];
        const closePx = phone ? 22 : 14;
        if (polyVerts.length >= 3 && Math.hypot(sp.x - firstPx.x, sp.y - firstPx.y) <= closePx) {
          finishPolygon(true);
          return;
        }
        polyVerts.push(toGeo([sp])[0]);
        polyHover = sp;
        paint();
      }
      function bezSelFeatures(anchors, ctrl) {
        const out = [];
        for (let i = 0; i < anchors.length; i++) {
          const c = ctrl[i];
          if (c && c.in) out.push({ type: 'Feature', properties: { bezLine: true }, geometry: { type: 'LineString', coordinates: toGeo([anchors[i], c.in]) } });
          if (c && c.out) out.push({ type: 'Feature', properties: { bezLine: true }, geometry: { type: 'LineString', coordinates: toGeo([anchors[i], c.out]) } });
        }
        for (let i = 0; i < anchors.length; i++) {
          const c = ctrl[i];
          if (c && c.in) out.push({ type: 'Feature', properties: { bezHandle: true }, geometry: { type: 'Point', coordinates: toGeo([c.in])[0] } });
          if (c && c.out) out.push({ type: 'Feature', properties: { bezHandle: true }, geometry: { type: 'Point', coordinates: toGeo([c.out])[0] } });
          out.push({ type: 'Feature', properties: { bezAnchor: true, first: i === 0 }, geometry: { type: 'Point', coordinates: toGeo([anchors[i]])[0] } });
        }
        return out;
      }
      function bezierLiveFeature() {
        if (!bez || !bez.anchors.length) return null;
        const anchors = bez.anchors.slice();
        const ctrl = bez.ctrl.slice();
        if (bezHover) {
          anchors.push({ x: bezHover.x, y: bezHover.y });
          ctrl.push({ in: null, out: null });
        }
        const pts = bezSamplePx(anchors, ctrl, false);
        if (pts.length < 2) return null;
        return { type: 'Feature', properties: { id: -1, kind: 'bezier', colour, width, dash, fill: null, geo, flip: geoFlip }, geometry: { type: 'LineString', coordinates: toGeo(pts) } };
      }
      function commitBezFromScr(f, scr) {
        const pts = bezSamplePx(scr.anchors, scr.ctrl, scr.closed);
        if (pts.length < 2) return;
        const geoPts = toGeo(pts);
        f.properties.bez = {
          anchors: scr.anchors.map(a => toGeo([a])[0]),
          ctrl: scr.ctrl.map(c => ({ in: c.in ? toGeo([c.in])[0] : null, out: c.out ? toGeo([c.out])[0] : null }))
        };
        if (scr.closed) {
          const ring = geoPts.slice();
          if (ring[0][0] !== ring[ring.length - 1][0] || ring[0][1] !== ring[ring.length - 1][1]) ring.push(ring[0]);
          f.geometry = { type: 'Polygon', coordinates: [ring] };
        } else {
          f.geometry = { type: 'LineString', coordinates: geoPts };
        }
      }
      function finishBezier(closed) {
        if (!bez) return;
        const b = bez;
        bez = null; bezDrag = null; bezHover = null;
        const n = b.anchors.length;
        if ((closed && n < 3) || (!closed && n < 2)) { paint(); return; }
        const pts = bezSamplePx(b.anchors, b.ctrl, closed);
        if (pts.length < 2) { paint(); return; }
        const prev = snap();
        const bz = {
          anchors: b.anchors.map(a => toGeo([a])[0]),
          ctrl: b.ctrl.map(c => ({ in: c.in ? toGeo([c.in])[0] : null, out: c.out ? toGeo([c.out])[0] : null }))
        };
        if (closed) {
          const ring = toGeo(pts).slice();
          if (ring[0][0] !== ring[ring.length - 1][0] || ring[0][1] !== ring[ring.length - 1][1]) ring.push(ring[0]);
          features.push(makeFeature({ type: 'Polygon', coordinates: [ring] }, { kind: 'bezier', fill: null, bez: bz }));
        } else {
          features.push(makeFeature({ type: 'LineString', coordinates: toGeo(pts) }, { kind: 'bezier', fill: null, bez: bz }));
        }
        commit(prev);
        paint();
      }
      function cancelBezier() {
        bez = null; bezDrag = null; bezHover = null;
        paint();
      }
      function doFill(p) {
        for (let i = features.length - 1; i >= 0; i--) {
          const f = features[i];
          if (!layerVisible(f)) continue;
          if (f.geometry.type !== 'Polygon') continue;
          const ring = f.geometry.coordinates[0];
          if (!ring || ring.length < 3) continue;
          if (pointInPoly(toScreen(ring), p.pt)) {
            const prev = snap();
            const curPat = PATS.indexOf(f.properties.pat) >= 0 ? f.properties.pat : 'solid';
            if (f.properties.fill === colour && curPat === pat) {
              f.properties.fill = null;
            } else {
              f.properties.fill = colour;
              f.properties.pat = pat;
            }
            commit(prev);
            paint();
            return;
          }
        }
      }
      function placeSymbol(p) {
        const prev = snap();
        features.push(makeFeature({ type: 'Point', coordinates: p.ll }, { kind: 'symbol', sym: symKind, size: symSize, strike: symStrike, dip: symDip, fill: null, z0: Math.round(map.getZoom() * 100) / 100 }));
        commit(prev);
        paint();
      }
      function segDist(a, b, p) {
        const dx = b.x - a.x, dy = b.y - a.y;
        const len2 = dx * dx + dy * dy;
        if (len2 < 1e-9) return Math.hypot(p.x - a.x, p.y - a.y);
        let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
        t = Math.max(0, Math.min(1, t));
        return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
      }
      function touches(pts, c, r) {
        for (let i = 0; i < pts.length - 1; i++) { if (segDist(pts[i], pts[i + 1], c) < r) return true; }
        return false;
      }
      function circleCutSegment(a, b, c, r) {
        const dx = b.x - a.x, dy = b.y - a.y;
        const fx = a.x - c.x, fy = a.y - c.y;
        const A = dx * dx + dy * dy;
        if (A < 1e-9) return [];
        const B = 2 * (fx * dx + fy * dy);
        const C = fx * fx + fy * fy - r * r;
        let disc = B * B - 4 * A * C;
        if (disc < 0) {
          const mx = a.x + dx * 0.5, my = a.y + dy * 0.5;
          if (Math.hypot(mx - c.x, my - c.y) >= r) return [[{ x: a.x, y: a.y }, { x: b.x, y: b.y }]];
          return [];
        }
        disc = Math.sqrt(disc);
        const t1 = (-B - disc) / (2 * A), t2 = (-B + disc) / (2 * A);
        const ts = [0];
        if (t1 > 0 && t1 < 1) ts.push(t1);
        if (t2 > 0 && t2 < 1) ts.push(t2);
        ts.push(1);
        ts.sort((x, y) => x - y);
        const out = [];
        for (let i = 0; i < ts.length - 1; i++) {
          const ta = ts[i], tb = ts[i + 1];
          const tm = (ta + tb) / 2;
          const mx = a.x + dx * tm, my = a.y + dy * tm;
          if (Math.hypot(mx - c.x, my - c.y) >= r) {
            out.push([{ x: a.x + dx * ta, y: a.y + dy * ta }, { x: a.x + dx * tb, y: a.y + dy * tb }]);
          }
        }
        return out;
      }
      function cutPolyline(pts, c, r) {
        const lines = [];
        let cur = null;
        for (let i = 0; i < pts.length - 1; i++) {
          const subs = circleCutSegment(pts[i], pts[i + 1], c, r);
          for (const sub of subs) {
            if (!cur) { cur = [sub[0], sub[1]]; continue; }
            const last = cur[cur.length - 1];
            if (Math.hypot(last.x - sub[0].x, last.y - sub[0].y) < 1e-6) cur.push(sub[1]);
            else { lines.push(cur); cur = [sub[0], sub[1]]; }
          }
        }
        if (cur && cur.length >= 2) lines.push(cur);
        return lines;
      }
      function eraseAt(pt) {
        const c = pt, r = eraser / 2;
        const newFeats = [];
        let changed = false;
        for (const f of features) {
          if (!layerVisible(f)) { newFeats.push(f); continue; }
          if (f.properties && f.properties.kind === 'text') {
            const bb = textBoxPx(f);
            if (c.x >= bb.minX - r && c.x <= bb.maxX + r && c.y >= bb.minY - r && c.y <= bb.maxY + r) changed = true;
            else newFeats.push(f);
            continue;
          }
          if (f.properties && f.properties.kind === 'symbol') {
            const cp = map.project(f.geometry.coordinates);
            const rr = (SYM_RADIUS[f.properties.sym] || 14) * (f.properties.size || 1) * zs(f);
            if (Math.hypot(cp.x - c.x, cp.y - c.y) <= rr + r) changed = true;
            else newFeats.push(f);
            continue;
          }
          const g = f.geometry;
          let pts, isPoly = false;
          if (g.type === 'Polygon') { pts = toScreen(g.coordinates[0]); isPoly = true; }
          else if (g.type === 'LineString') { pts = toScreen(g.coordinates); }
          else { newFeats.push(f); continue; }
          const bb = bboxOf(pts);
          if (bb.maxX + r < c.x || bb.minX - r > c.x || bb.maxY + r < c.y || bb.minY - r > c.y) { newFeats.push(f); continue; }
          if (!touches(pts, c, r)) { newFeats.push(f); continue; }
          const lines = cutPolyline(pts, c, r);
          const pieces = [];
          for (const line of lines) {
            if (line.length < 2) continue;
            let len = 0;
            for (let i = 0; i < line.length - 1; i++) len += Math.hypot(line[i + 1].x - line[i].x, line[i + 1].y - line[i].y);
            if (len < 1.5) continue;
            pieces.push(line);
          }
          if (isPoly) {
            for (const line of pieces) {
              const coords = toGeo(line);
              if (coords.length < 2) continue;
              newFeats.push(makeFeature({ type: 'LineString', coordinates: coords }, { kind: 'free', fill: null, colour: f.properties.colour, width: f.properties.width, dash: f.properties.dash, geo: f.properties.geo || 'none', flip: !!f.properties.flip, layer: f.properties.layer }));
            }
            changed = true;
          } else {
            if (pieces.length === 1 && pieces[0].length === pts.length) { newFeats.push(f); continue; }
            for (const line of pieces) {
              const coords = toGeo(line);
              if (coords.length < 2) continue;
              const kind = (f.properties.kind === 'line' || f.properties.kind === 'arrow' || f.properties.kind === 'bezier') ? 'free' : f.properties.kind;
              newFeats.push(makeFeature({ type: 'LineString', coordinates: coords }, { kind: kind, fill: null, colour: f.properties.colour, width: f.properties.width, dash: f.properties.dash, geo: f.properties.geo || 'none', flip: !!f.properties.flip, layer: f.properties.layer }));
            }
            changed = true;
          }
        }
        if (changed) { features = newFeats; eraseChanged = true; paint(); }
      }
      function finishErase() {
        if (erasePrevJSON != null && eraseChanged) commit(erasePrevJSON);
        erasePrevJSON = null; eraseChanged = false; lastErase = null;
      }
      function cancelLive() {
        if (erasePrevJSON != null) { restoreState(erasePrevJSON); erasePrevJSON = null; eraseChanged = false; lastErase = null; showRing(false); }
        live = null; livePts = null; shapeStart = null;
        paint();
      }
      function isPoly() { return tool === 'shape' && shape === 'polygon'; }
      function setTool(t) {
        setMoreTools(false);
        if (isPoly()) finishPolygon(true);
        if (tool === 'bezier' && t !== 'bezier') cancelBezier();
        if (tool === 'erase' && t !== 'erase') { finishErase(); showRing(false); }
        if (tool === 'text' && t !== 'text') commitTextEditor();
        cancelSelectDrag();
        hideSnap();
        if (t !== 'select') deselect();
        tool = t;
        panelView = 'tool';
        tab = t === 'shape' ? 'shapes' : (t === 'text' ? 'text' : (t === 'symbol' ? 'symbols' : 'draw'));
        resetClearConfirm();
        if (t === 'hand') { try { map.dragPan.enable(); } catch (err) {} }
        renderBar();
        syncPanCursor();
      }
      // Grab cursor while the hand tool is active or Space is held over the map.
      function syncPanCursor() {
        document.body.classList.toggle('sketch-pan', !!on && (tool === 'hand' || spaceHeld));
        if (panPtr == null) document.body.classList.remove('sketch-panning');
      }
      function setOn(v) {
        on = !!v;
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        document.body.classList.toggle('sketch-on', on);
        syncPanCursor();
        if (on) {
          const savedView = panelView;
          const savedTab = tab;
          setTool('pencil');
          if (savedTab === 'shapes') setTool('shape');
          else if (savedTab === 'text') setTool('text');
          else if (savedTab === 'symbols') setTool('symbol');
          if (savedView === 'layers' || savedView === 'export') {
            panelView = savedView;
            tab = savedView;
            renderBar();
          }
          ensure();
          paint();
          closeFeaturePopup();
          clearSel();
          try { map.doubleClickZoom.disable(); } catch (e) {}
          try { map.boxZoom.disable(); } catch (e) {}
          if (window.atlasMeasure && window.atlasMeasure.active && window.atlasMeasure.active()) window.atlasMeasure.setOn(false);
          if (window.atlasProfile && window.atlasProfile.active && window.atlasProfile.active()) window.atlasProfile.setOn(false);
          if (window.atlasCompare && window.atlasCompare.active && window.atlasCompare.active()) window.atlasCompare.setOn(false);
        } else {
          finishPolygon(true);
          cancelBezier();
          finishErase();
          commitTextEditor();
          cancelSelectDrag();
          deselect();
          live = null; livePts = null; shapeStart = null;
          pending = null;
          pointers.clear();
          showRing(false);
          hideSnap();
          try { map.dragPan.enable(); } catch (e) {}
          if (!(window.atlasMeasure && window.atlasMeasure.active && window.atlasMeasure.active())) {
            try { map.doubleClickZoom.enable(); } catch (e) {}
          }
          try { map.boxZoom.enable(); } catch (e) {}
          map.getCanvas().style.cursor = '';
        }
        renderBar();
      }
      function eventPoint(e) {
        const el = map.getCanvas();
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        const ll = map.unproject([x, y]);
        return { pt: { x, y }, ll: [ll.lng, ll.lat] };
      }
      function showSnap(pt) {
        snapRing.hidden = false;
        snapRing.style.transform = 'translate(' + (pt.x - 8) + 'px,' + (pt.y - 8) + 'px)';
      }
      function hideSnap() { snapRing.hidden = true; }
      function snapTargets(excludeId) {
        const pts = [];
        for (const f of features) {
          if (!layerVisible(f)) continue;
          if (excludeId != null && String(f.properties.id) === excludeId) continue;
          const g = f.geometry;
          if (!g) continue;
          if (g.type === 'Point') {
            pts.push(map.project(g.coordinates));
          } else if (g.type === 'LineString') {
            const c = g.coordinates;
            if (c.length) { pts.push(map.project(c[0])); if (c.length > 1) pts.push(map.project(c[c.length - 1])); }
          } else if (g.type === 'Polygon') {
            const ring = g.coordinates[0];
            if (Array.isArray(ring)) for (const c of ring) pts.push(map.project(c));
          }
        }
        return pts;
      }
      function snapPoint(pt, excludeId) {
        hideSnap();
        if (altHeld) return pt;
        const r = phone ? 14 : 10;
        let best = null, bestD = r;
        for (const c of snapTargets(excludeId)) {
          const d = Math.hypot(pt.x - c.x, pt.y - c.y);
          if (d <= bestD) { bestD = d; best = c; }
        }
        if (best) { showSnap(best); return { x: best.x, y: best.y }; }
        return pt;
      }
      function styleTextEditor(el, p) {
        const family = p.font === 'sans' ? 'Inter, system-ui, sans-serif' : '"EB Garamond", serif';
        el.style.fontFamily = family;
        el.style.fontSize = (p.size || 16) + 'px';
        el.style.fontWeight = p.bold ? '700' : '400';
        el.style.lineHeight = '1.3';
        const tc = p.colour || COLOURS[0].hex;
        el.style.color = (p.bg === 'dark' && isDarkColour(tc)) ? '#ffffff' : tc;
        if (p.bg === 'white') el.style.background = 'rgba(255,255,255,.82)';
        else if (p.bg === 'dark') el.style.background = 'rgba(28,25,23,.78)';
        else if (p.bg === 'tint') el.style.background = 'rgba(255,255,255,.7)';
        else el.style.background = 'transparent';
      }
      function openTextEditor(p, existing) {
        commitTextEditor();
        const el = document.createElement('textarea');
        el.className = 'sketch-text-editor';
        el.rows = 1;
        el.setAttribute('aria-label', t('tool.text'));
        const props = existing ? existing.properties : { font: fontSel, size: textSize, bold: textBold, bg: textBg, colour };
        el.value = existing ? (existing.properties.text || '') : '';
        styleTextEditor(el, props);
        textEditor = { el, ll: existing ? existing.geometry.coordinates : p.ll, existingId: existing ? existing.properties.id : null };
        el.addEventListener('keydown', ev => {
          ev.stopPropagation();
          if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); commitTextEditor(); }
          else if (ev.key === 'Escape') { ev.preventDefault(); cancelTextEditor(); }
        });
        el.addEventListener('pointerdown', ev => ev.stopPropagation());
        el.addEventListener('blur', () => commitTextEditor());
        map.getContainer().appendChild(el);
        const c = existing ? map.project({ lng: existing.geometry.coordinates[0], lat: existing.geometry.coordinates[1] }) : p.pt;
        el.style.left = c.x + 'px';
        el.style.top = c.y + 'px';
        requestAnimationFrame(() => {
          el.focus();
          const grow = () => { el.style.height = 'auto'; el.style.height = (el.scrollHeight) + 'px'; };
          grow();
          el.addEventListener('input', grow);
        });
      }
      function commitTextEditor() {
        if (!textEditor) return;
        const ed = textEditor;
        textEditor = null;
        const value = ed.el ? ed.el.value : '';
        if (ed.el && ed.el.parentNode) ed.el.parentNode.removeChild(ed.el);
        const text = value.trim();
        if (!text) return;
        if (ed.existingId != null) {
          const f = features.find(x => String(x.properties.id) === String(ed.existingId));
          if (f && f.properties.text !== text) {
            const prev = snap();
            f.properties.text = text;
            commit(prev);
            paint();
          }
        } else {
          const prev = snap();
          features.push(makeFeature({ type: 'Point', coordinates: ed.ll }, { kind: 'text', text, size: textSize, bold: textBold, font: fontSel, bg: textBg, rot: 0, fill: null, z0: Math.round(map.getZoom() * 100) / 100 }));
          commit(prev);
          paint();
        }
      }
      function cancelTextEditor() {
        if (!textEditor) return;
        const ed = textEditor;
        textEditor = null;
        if (ed.el && ed.el.parentNode) ed.el.parentNode.removeChild(ed.el);
      }
      function startMoveDrag(p, pointerId) {
        drag = {
          mode: 'move',
          pointerId,
          startPt: p.pt,
          prevJSON: snap(),
          items: selFeatures().map(f => ({
            orig: JSON.parse(JSON.stringify(f)),
            screenGeom: geomToScreen(f.geometry),
            scrPts: f.properties.pts ? toScreen(f.properties.pts) : null,
            scrCtrl: f.properties.ctrl ? toScreen([f.properties.ctrl])[0] : null,
            bezScr: f.properties.kind === 'bezier' ? bezScrFromFeature(f) : null
          })),
          moved: false
        };
        try { map.dragPan.disable(); } catch (err) {}
      }
      function boxSelData(a, b) {
        const corners = [
          { x: a.x, y: a.y },
          { x: b.x, y: a.y },
          { x: b.x, y: b.y },
          { x: a.x, y: b.y },
          { x: a.x, y: a.y }
        ];
        return { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [toGeo(corners)] } }] };
      }
      function finishBoxSel(pt, shiftKey) {
        if (!boxSel) return;
        const a = boxSel.startPt, b = pt.pt;
        const ids = [];
        for (const f of features) {
          if (!layerVisible(f)) continue;
          const bb = featureBBoxPx(f);
          if (bb.maxX >= Math.min(a.x, b.x) && bb.minX <= Math.max(a.x, b.x) && bb.maxY >= Math.min(a.y, b.y) && bb.minY <= Math.max(a.y, b.y)) ids.push(String(f.properties.id));
        }
        if (shiftKey) {
          ids.forEach(id => { if (selIds.indexOf(id) < 0) selIds.push(id); });
        } else {
          selIds = ids;
        }
        boxSel = null;
        paintSelection();
        renderBar();
      }
      // A second finger means the user wants to move the map: drop the stroke in progress and let the map take the gesture.
      function abortTouchDraw() {
        if (live || livePts || shapeStart || erasePrevJSON != null) cancelLive();
        cancelSelectDrag();
        clearTimeout(boxSelTimer); boxSel = null;
        if (tool === 'bezier' && bezDrag) {
          if (bez && !bezDrag.moved && bez.anchors.length > bezDrag.idx) { bez.anchors.splice(bezDrag.idx, 1); bez.ctrl.splice(bezDrag.idx, 1); }
          bezDrag = null;
          paint();
        }
        pending = null;
        try { map.dragPan.enable(); } catch (err) {}
      }
      function onDown(e) {
        if (!on) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        pointers.add(e.pointerId);
        if (e.pointerType === 'touch' && pointers.size >= 2) {
          abortTouchDraw();
          return;
        }
        // Hand tool, or Space held with the mouse: the map pans and nothing is drawn.
        if (tool === 'hand' || (spaceHeld && e.pointerType === 'mouse')) {
          panPtr = e.pointerId;
          document.body.classList.add('sketch-panning');
          try { map.dragPan.enable(); } catch (err) {}
          return;
        }
        const p = eventPoint(e);
        if (tool === 'text') {
          e.preventDefault();
          openTextEditor(p, null);
          return;
        }
        pending = { id: e.pointerId, start: p, moved: false };
        if (tool === 'select') {
          const handle = handleAt(p);
          if (handle) {
            const sf = selected();
            if (handle.kind === 'resize') {
              const sc = selCorners(sf);
              drag = { mode: 'resize', corner: handle.corner, pointerId: e.pointerId, startPt: p.pt, prevJSON: snap(), orig: JSON.parse(JSON.stringify(sf)), fixed: sc.c[(handle.corner + 2) % 4], origCorner: sc.c[handle.corner], origSize: sf.properties.size, moved: false };
            } else if (handle.kind === 'rotate') {
              const sc = selCorners(sf);
              drag = { mode: 'rotate', pointerId: e.pointerId, startPt: p.pt, prevJSON: snap(), orig: JSON.parse(JSON.stringify(sf)), center: { x: sc.cx, y: sc.cy }, origRot: sf.properties.rot || 0, moved: false };
            } else {
              drag = { mode: handle.kind === 'rot' ? 'rot' : (handle.kind === 'bend' ? 'bend' : 'endpoint'), which: handle.kind, pointerId: e.pointerId, startPt: p.pt, prevJSON: snap(), orig: JSON.parse(JSON.stringify(sf)), moved: false };
            }
            try { map.dragPan.disable(); } catch (err) {}
            e.preventDefault();
            return;
          }
          const bezH = bezHandleAt(p);
          if (bezH) {
            drag = { mode: 'bez', bezWhich: bezH.which, bezIdx: bezH.idx, pointerId: e.pointerId, startPt: p.pt, prevJSON: snap(), orig: JSON.parse(JSON.stringify(selected())), bezScr: bezScrFromFeature(selected()), moved: false };
            try { map.dragPan.disable(); } catch (err) {}
            e.preventDefault();
            return;
          }
          const id = hitTest(p);
          if (id != null) {
            if (e.shiftKey) {
              toggleSelect(id);
              e.preventDefault();
              return;
            }
            if (selIds.indexOf(String(id)) < 0) selectFeature(id);
            startMoveDrag(p, e.pointerId);
            e.preventDefault();
            return;
          }
          const sf = selected();
          if (sf) {
            const bb = featureBBoxPx(sf);
            const pad = 6;
            if (p.pt.x >= bb.minX - pad && p.pt.x <= bb.maxX + pad && p.pt.y >= bb.minY - pad && p.pt.y <= bb.maxY + pad) {
              startMoveDrag(p, e.pointerId);
              e.preventDefault();
              return;
            }
          }
          if (phone) {
            boxSel = { pointerId: e.pointerId, startPt: p.pt, armed: false, moved: false };
            boxSelTimer = setTimeout(() => {
              if (boxSel && boxSel.pointerId === e.pointerId && !boxSel.armed) {
                boxSel.armed = true;
                try { map.dragPan.disable(); } catch (err) {}
              }
            }, 350);
          } else if (!spaceHeld) {
            boxSel = { pointerId: e.pointerId, startPt: p.pt, armed: true, moved: false };
            try { map.dragPan.disable(); } catch (err) {}
          }
          pending.selectEmpty = true;
          return;
        }
        if (tool === 'erase') {
          try { map.dragPan.disable(); } catch (err) {}
          e.preventDefault();
          erasePrevJSON = snap();
          eraseChanged = false;
          lastErase = p.pt;
          eraseAt(p.pt);
          moveRing(p.pt);
          showRing(true);
          return;
        }
        if (tool === 'bezier') {
          try { map.dragPan.disable(); } catch (err) {}
          e.preventDefault();
          if (!bez) bez = { anchors: [], ctrl: [], closed: false };
          if (bez.anchors.length >= 3) {
            const first = bez.anchors[0];
            const cp = phone ? 22 : 14;
            if (Math.hypot(p.pt.x - first.x, p.pt.y - first.y) <= cp) { finishBezier(true); return; }
          }
          const sp = snapPoint(p.pt, null);
          const idx = bez.anchors.length;
          bez.anchors.push({ x: sp.x, y: sp.y });
          bez.ctrl.push({ in: null, out: null });
          bezDrag = { pointerId: e.pointerId, idx, startPt: sp, moved: false };
          bezHover = null;
          paint();
          return;
        }
        if ((tool === 'shape' && shape !== 'polygon')) { shapeStart = snapPoint(p.pt, null); }
      }
      function onMove(e) {
        if (!on) return;
        if (tool === 'erase' && e.pointerType === 'mouse' && !spaceHeld && panPtr == null) { const hp = eventPoint(e); moveRing(hp.pt); }
        if (!pointers.has(e.pointerId)) {
          if (isPoly() && polyVerts && polyVerts.length) { const hp = eventPoint(e); polyHover = snapPoint(hp.pt, null); paint(); }
          if (tool === 'bezier' && bez && bez.anchors.length) { const hp = eventPoint(e); bezHover = snapPoint(hp.pt, null); paint(); }
          return;
        }
        if (e.pointerType === 'touch' && pointers.size >= 2) {
          abortTouchDraw();
          return;
        }
        if (panPtr === e.pointerId) return;
        const p = eventPoint(e);
        if (tool === 'erase' && pending && pending.id === e.pointerId) {
          e.preventDefault();
          const from = lastErase || p.pt;
          const r = eraser / 2, step = Math.max(1, r / 2);
          const dist = Math.hypot(p.pt.x - from.x, p.pt.y - from.y);
          const n = Math.max(1, Math.ceil(dist / step));
          for (let i = 1; i <= n; i++) eraseAt({ x: from.x + (p.pt.x - from.x) * i / n, y: from.y + (p.pt.y - from.y) * i / n });
          lastErase = p.pt;
          moveRing(p.pt);
          return;
        }
        if (tool === 'bezier' && bezDrag && bezDrag.pointerId === e.pointerId) {
          e.preventDefault();
          const dx = p.pt.x - bezDrag.startPt.x, dy = p.pt.y - bezDrag.startPt.y;
          if (!bezDrag.moved && Math.hypot(dx, dy) >= 3) bezDrag.moved = true;
          if (bezDrag.moved) {
            const a = bez.anchors[bezDrag.idx];
            bez.ctrl[bezDrag.idx].out = { x: a.x + dx, y: a.y + dy };
            bez.ctrl[bezDrag.idx].in = { x: a.x - dx, y: a.y - dy };
            paint();
          }
          return;
        }
        if (tool === 'bezier' && bez && bez.anchors.length) { bezHover = snapPoint(p.pt, null); paint(); return; }
        if (tool === 'select') {
          if (drag && drag.pointerId === e.pointerId) {
            e.preventDefault();
            const dx = p.pt.x - drag.startPt.x, dy = p.pt.y - drag.startPt.y;
            const dist = Math.hypot(dx, dy);
            if (!drag.moved && dist >= 2) drag.moved = true;
            if (drag.moved) applySelectDrag(p.pt, e.shiftKey);
          } else if (boxSel && boxSel.pointerId === e.pointerId) {
            const d = Math.hypot(p.pt.x - boxSel.startPt.x, p.pt.y - boxSel.startPt.y);
            if (!boxSel.armed) {
              if (d >= 8) {
                clearTimeout(boxSelTimer);
                boxSel = null;
                if (pending && pending.id === e.pointerId) pending.moved = true;
                try { map.dragPan.enable(); } catch (err) {}
              }
              return;
            }
            if (!boxSel.moved && d >= 3) { boxSel.moved = true; e.preventDefault(); }
            if (boxSel.moved && map.getSource(SELS)) map.getSource(SELS).setData(boxSelData(boxSel.startPt, p.pt));
          } else if (pending && pending.id === e.pointerId && pending.selectEmpty) {
            const d = Math.hypot(p.pt.x - pending.start.pt.x, p.pt.y - pending.start.pt.y);
            if (d >= 4) pending.moved = true;
          }
          return;
        }
        if (tool === 'pencil' && pending && pending.id === e.pointerId) {
          const d = Math.hypot(p.pt.x - pending.start.pt.x, p.pt.y - pending.start.pt.y);
          if (d >= 3) {
            pending.moved = true;
            try { map.dragPan.disable(); } catch (err) {}
            e.preventDefault();
            if (!livePts) startPencil(pending.start);
            addPencil(p);
          }
          return;
        }
        if ((tool === 'shape' && shape !== 'polygon') && pending && pending.id === e.pointerId) {
          const d = Math.hypot(p.pt.x - pending.start.pt.x, p.pt.y - pending.start.pt.y);
          if (!pending.moved && d >= 4) { pending.moved = true; try { map.dragPan.disable(); } catch (err) {} e.preventDefault(); }
          if (pending.moved) { live = shapeLiveFeature(p, e.shiftKey); paint(); }
          return;
        }
        if (tool === 'fill' && pending && pending.id === e.pointerId) {
          const d = Math.hypot(p.pt.x - pending.start.pt.x, p.pt.y - pending.start.pt.y);
          if (d >= 6) pending.moved = true;
          return;
        }
        if (tool === 'symbol' && pending && pending.id === e.pointerId) {
          const d = Math.hypot(p.pt.x - pending.start.pt.x, p.pt.y - pending.start.pt.y);
          if (d >= 6) pending.moved = true;
          return;
        }
        if (isPoly() && polyVerts && polyVerts.length) { polyHover = snapPoint(p.pt, null); paint(); }
      }
      function onUp(e) {
        pointers.delete(e.pointerId);
        if (panPtr === e.pointerId) { panPtr = null; syncPanCursor(); }
        hideSnap();
        if (tool === 'erase' && erasePrevJSON != null) {
          finishErase();
          if (e.pointerType === 'touch') showRing(false);
        }
        if (tool === 'bezier' && bezDrag && bezDrag.pointerId === e.pointerId) bezDrag = null;
        if (tool === 'select' && drag && drag.pointerId === e.pointerId) {
          if (drag.moved) commit(drag.prevJSON);
          else if (drag.mode === 'bend') {
            const now = Date.now();
            if (now - lastBendTap < 350) { lastBendTap = 0; straightenSelected(); }
            else lastBendTap = now;
          } else {
            const df = selected();
            if (df && df.properties.kind === 'text') {
              const now = Date.now();
              if (now - lastTextTap < 400 && lastTextTapId === String(df.properties.id)) {
                lastTextTap = 0; lastTextTapId = null;
                openTextEditor(eventPoint(e), df);
              } else { lastTextTap = now; lastTextTapId = String(df.properties.id); }
            }
          }
          drag = null;
        }
        if (tool === 'select' && boxSel && boxSel.pointerId === e.pointerId) {
          clearTimeout(boxSelTimer);
          if (boxSel.armed && boxSel.moved) {
            finishBoxSel(eventPoint(e), e.shiftKey);
            if (pending && pending.id === e.pointerId) pending.selectEmpty = false;
          } else {
            boxSel = null;
          }
        }
        if (pending && pending.id === e.pointerId) {
          const p = eventPoint(e);
          if (tool === 'pencil') {
            if (!pending.moved) { startPencil(pending.start); endPencil(); }
            else if (livePts) endPencil();
          } else if ((tool === 'shape' && shape !== 'polygon')) {
            if (pending.moved) commitShape(p.pt, e.shiftKey);
            else { live = null; shapeStart = null; }
          } else if (tool === 'fill') {
            if (!pending.moved) doFill(p);
          } else if (tool === 'symbol') {
            if (!pending.moved) placeSymbol(p);
          } else if (tool === 'select') {
            if (pending.selectEmpty && !pending.moved) deselect();
          } else if (isPoly()) {
            const d = Math.hypot(p.pt.x - pending.start.pt.x, p.pt.y - pending.start.pt.y);
            if (d < 6) polygonTap(p);
          }
        }
        pending = null;
        if (pointers.size === 0) { try { map.dragPan.enable(); } catch (err) {} }
      }
      const canvas = map.getCanvas();
      canvas.addEventListener('pointerdown', onDown);
      canvas.addEventListener('pointermove', onMove);
      canvas.addEventListener('pointerup', onUp);
      canvas.addEventListener('pointercancel', onUp);
      canvas.addEventListener('contextmenu', ev => { if (on) ev.preventDefault(); });
      canvas.addEventListener('dblclick', ev => {
        if (!on) return;
        if (tool === 'select') {
          const p = eventPoint(ev);
          const hh = handleAt(p);
          if (hh && hh.kind === 'bend') { ev.preventDefault(); straightenSelected(); return; }
        }
        if (tool === 'bezier' && bez) {
          ev.preventDefault();
          if (bez.anchors.length >= 3) { bez.anchors.pop(); bez.ctrl.pop(); }
          finishBezier(false);
          return;
        }
        if (isPoly() && polyVerts) { ev.preventDefault(); if (polyVerts.length >= 4) polyVerts.pop(); finishPolygon(true); }
      });
      canvas.addEventListener('mouseleave', () => { if (tool === 'erase') showRing(false); });
      bezDoneBtn.addEventListener('click', ev => { ev.stopPropagation(); if (tool === 'bezier' && bez) finishBezier(false); });

      btn.addEventListener('click', ev => { ev.stopPropagation(); setOn(!on); });
      function setView(v) {
        setMoreTools(false);
        resetClearConfirm();
        if (v === 'layers' || v === 'export') {
          panelView = (panelView === v) ? 'tool' : v;
          tab = panelView === 'tool' ? (tool === 'shape' ? 'shapes' : (tool === 'text' ? 'text' : (tool === 'symbol' ? 'symbols' : 'draw'))) : panelView;
        } else {
          panelView = 'tool';
        }
        save();
        renderBar();
      }
      function setPanelOpen(v) {
        resetClearConfirm();
        panelOpen = !!v;
        if (panelOpen) popover.hidden = true;
        renderBar();
      }
      function onUiClick(ev) {
        ev.stopPropagation();
        const b = ev.target.closest('button');
        if (!b) return;
        const actEarly = b.getAttribute('data-act');
        if (actEarly !== 'clear' && clearConfirm) resetClearConfirm();
        if (b.getAttribute('data-tool')) {
          const fromExtra = extraTools.contains(b);
          setTool(b.getAttribute('data-tool')); save();
          if (fromExtra) moreToolsBtn.focus({ preventScroll: true });
          return;
        }
        if (b.getAttribute('data-view')) { setView(b.getAttribute('data-view')); return; }
        if (b.getAttribute('data-shape')) {
          const ns = b.getAttribute('data-shape');
          if (isPoly() && ns !== 'polygon') finishPolygon(true);
          shape = ns;
          if (tool !== 'shape') setTool('shape');
          renderBar();
          return;
        }
        if (b.getAttribute('data-colour')) { colour = b.getAttribute('data-colour'); recolourSelection(colour); save(); renderBar(); paint(); return; }
        if (b.getAttribute('data-pat')) {
          const np = b.getAttribute('data-pat');
          if (PATS.indexOf(np) >= 0) {
            pat = np;
            const pfs = selFeatures().filter(f => f.geometry.type === 'Polygon');
            if (pfs.length) {
              const dp = snap();
              pfs.forEach(pf => {
                pf.properties.pat = np;
                if (pf.properties.fill == null) pf.properties.fill = pf.properties.colour || colour;
              });
              commit(dp);
            }
            save(); renderBar(); paint();
          }
          return;
        }
        if (b.getAttribute('data-fill-none')) {
          const pfs = selFeatures().filter(f => f.geometry.type === 'Polygon' && f.properties.fill != null);
          if (pfs.length) {
            const dp = snap();
            pfs.forEach(pf => { pf.properties.fill = null; });
            commit(dp);
            paint();
          }
          renderBar();
          return;
        }
        if (b.getAttribute('data-layer-eye')) { toggleLayer(b.getAttribute('data-layer-eye')); return; }
        if (b.getAttribute('data-layer-rename')) { layerRename = b.getAttribute('data-layer-rename'); renderBar(); return; }
        if (b.getAttribute('data-layer-up')) { moveLayer(b.getAttribute('data-layer-up'), -1); return; }
        if (b.getAttribute('data-layer-down')) { moveLayer(b.getAttribute('data-layer-down'), 1); return; }
        if (b.getAttribute('data-layer-del')) { deleteLayer(b.getAttribute('data-layer-del')); return; }
        if (b.getAttribute('data-layer-add')) { addLayer(); return; }
        if (b.getAttribute('data-layer-activate')) { setActiveLayer(b.getAttribute('data-layer-activate')); return; }
        if (b.getAttribute('data-export')) { exportFile(b.getAttribute('data-export')); return; }
        if (b.getAttribute('data-import')) { importInput.value = ''; importInput.click(); return; }
        if (b.getAttribute('data-sym')) {
          const ns = b.getAttribute('data-sym');
          if (SYMS.indexOf(ns) >= 0) {
            symKind = ns;
            const sf = selected();
            if (sf && sf.properties.kind === 'symbol') { const dp = snap(); sf.properties.sym = ns; commit(dp); }
            save(); renderBar(); paint();
          }
          return;
        }
        if (b.getAttribute('data-geo')) {
          const ng = b.getAttribute('data-geo');
          if (GEOS.some(g => g.id === ng)) {
            geo = ng;
            const dfs = selFeatures().filter(f => f.geometry.type === 'LineString');
            if (dfs.length) { const dp = snap(); dfs.forEach(f => { f.properties.geo = ng; }); commit(dp); }
            save(); renderBar(); paint();
          }
          return;
        }
        const act = b.getAttribute('data-act');
        if (act === 'geo-flip') {
          const dfs = selFeatures().filter(f => f.geometry.type === 'LineString');
          const cur = dfs.length ? !!dfs[0].properties.flip : geoFlip;
          const nv = !cur;
          geoFlip = nv;
          if (dfs.length) { const dp = snap(); dfs.forEach(f => { f.properties.flip = nv; }); commit(dp); }
          save(); renderBar(); paint();
          return;
        }
        if (act === 'dash') {
          const nd = b.getAttribute('data-dash');
          if (nd && DASHES.indexOf(nd) >= 0) {
            dash = nd;
            const dfs = selFeatures();
            if (dfs.length) { const dp = snap(); dfs.forEach(f => { f.properties.dash = dash; }); commit(dp); }
            save(); renderBar(); paint();
          }
          return;
        }
        if (act === 'text-font') {
          const nf = b.getAttribute('data-font');
          if (nf === 'serif' || nf === 'sans') {
            fontSel = nf;
            const tf = selected();
            if (tf && tf.properties.kind === 'text') { const dp = snap(); tf.properties.font = nf; commit(dp); }
            save(); renderBar(); paint();
          }
          return;
        }
        if (act === 'text-bold') {
          textBold = !textBold;
          const tf = selected();
          if (tf && tf.properties.kind === 'text') { const dp = snap(); tf.properties.bold = textBold; commit(dp); }
          save(); renderBar(); paint();
          return;
        }
        if (act === 'text-bg') {
          const nb = b.getAttribute('data-bg');
          if (['none', 'white', 'dark', 'tint'].indexOf(nb) >= 0) {
            textBg = nb;
            const tf = selected();
            if (tf && tf.properties.kind === 'text') { const dp = snap(); tf.properties.bg = nb; commit(dp); }
            save(); renderBar(); paint();
          }
          return;
        }
        if (act === 'undo') { undo(); return; }
        if (act === 'redo') { redo(); return; }
        if (act === 'clear') {
          if (!features.length) return;
          if (!clearConfirm) {
            clearConfirm = true;
            if (clearConfirmTimer) clearTimeout(clearConfirmTimer);
            clearConfirmTimer = setTimeout(() => { clearConfirm = false; clearConfirmTimer = null; renderBar(); }, 4000);
            renderBar();
            return;
          }
          clearAll();
          return;
        }
        if (act === 'delete') { deleteSelected(); return; }
        if (act === 'colour-open') { popover.hidden = !popover.hidden; return; }
        if (act === 'expand') { setPanelOpen(true); return; }
        if (act === 'more-tools') { setMoreTools(extraTools.hidden); return; }
        if (act === 'collapse') { setPanelOpen(false); return; }
        if (act === 'exit') { popover.hidden = true; setOn(false); save(); return; }
      }
      bar.addEventListener('click', onUiClick);
      panel.addEventListener('click', onUiClick);
      document.addEventListener('click', ev => {
        if (!extraTools.hidden && !extraTools.contains(ev.target) && !moreToolsBtn.contains(ev.target)) setMoreTools(false);
      }, true);
      document.addEventListener('keydown', ev => {
        if (ev.key === 'Escape' && !extraTools.hidden) {
          ev.preventDefault(); ev.stopImmediatePropagation();
          setMoreTools(false);
          moreToolsBtn.focus({ preventScroll: true });
        }
      }, true);
      importInput.addEventListener('change', () => {
        const file = importInput.files && importInput.files[0];
        if (file) handleImportFile(file);
        importInput.value = '';
      });
      document.addEventListener('click', ev => { if (!popover.hidden && !bar.contains(ev.target)) popover.hidden = true; });
      widthSlider.addEventListener('input', () => {
        const v = Number(widthSlider.value);
        if (tool === 'erase') {
          eraser = v;
          widthValEl.textContent = Math.round(v) + ' px';
          ringSize(); save(); return;
        }
        width = v;
        widthValEl.textContent = Number(v).toFixed(1).replace(/\.0$/, '') + ' px';
        const fs = selFeatures();
        if (fs.length) {
          if (widthPrevJSON == null) widthPrevJSON = snap();
          fs.forEach(f => { f.properties.width = v; });
        }
        save(); paint();
      });
      widthSlider.addEventListener('change', () => {
        if (widthPrevJSON != null) { commit(widthPrevJSON); widthPrevJSON = null; }
      });
      textSizeSlider.addEventListener('input', () => {
        const v = Number(textSizeSlider.value);
        textSize = v;
        textSizeValEl.textContent = Math.round(v) + ' px';
        const tf = selected();
        if (tf && tf.properties.kind === 'text') {
          if (textSizePrevJSON == null) textSizePrevJSON = snap();
          tf.properties.size = v;
        }
        save(); paint();
      });
      textSizeSlider.addEventListener('change', () => {
        if (textSizePrevJSON != null) { commit(textSizePrevJSON); textSizePrevJSON = null; }
      });
      function selectedSymbolStrike() {
        const sf = selected();
        return (sf && sf.properties.kind === 'symbol' && sf.properties.sym === 'strike') ? sf : null;
      }
      symSizeSlider.addEventListener('input', () => {
        const v = Number(symSizeSlider.value);
        symSize = Math.max(0.6, Math.min(2, v));
        symSizeValEl.textContent = symSize.toFixed(1) + '×';
        const sf = selected();
        if (sf && sf.properties.kind === 'symbol') {
          if (symSizePrevJSON == null) symSizePrevJSON = snap();
          sf.properties.size = symSize;
        }
        save(); paint();
      });
      symSizeSlider.addEventListener('change', () => {
        if (symSizePrevJSON != null) { commit(symSizePrevJSON); symSizePrevJSON = null; }
      });
      function applySymStrike(v) {
        const nv = ((Math.round(v || 0) % 360) + 360) % 360;
        symStrike = nv;
        const sf = selectedSymbolStrike();
        if (sf) {
          if (symStrikePrevJSON == null) symStrikePrevJSON = snap();
          sf.properties.strike = nv;
        }
        strikeDial.value = String(nv);
        strikeValEl.textContent = nv + '°';
        if (document.activeElement !== strikeInput) strikeInput.value = String(nv);
        save(); paint();
      }
      function endSymStrike() {
        if (symStrikePrevJSON != null) { commit(symStrikePrevJSON); symStrikePrevJSON = null; }
      }
      strikeInput.addEventListener('input', () => applySymStrike(parseInt(strikeInput.value, 10)));
      strikeInput.addEventListener('change', endSymStrike);
      strikeDial.addEventListener('input', () => applySymStrike(parseInt(strikeDial.value, 10)));
      strikeDial.addEventListener('change', endSymStrike);
      function applySymDip(v) {
        const nv = Math.max(0, Math.min(90, Math.round(v || 0)));
        symDip = nv;
        const sf = selectedSymbolStrike();
        if (sf) {
          if (symDipPrevJSON == null) symDipPrevJSON = snap();
          sf.properties.dip = nv;
        }
        save(); paint();
      }
      function endSymDip() {
        if (symDipPrevJSON != null) { commit(symDipPrevJSON); symDipPrevJSON = null; }
      }
      dipInput.addEventListener('input', () => applySymDip(parseInt(dipInput.value, 10)));
      dipInput.addEventListener('change', endSymDip);
      function typingIn(tgt) {
        return !!(tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.tagName === 'SELECT' || tgt.isContentEditable));
      }
      document.addEventListener('keydown', e => {
        if (e.key === 'Alt') { altHeld = true; hideSnap(); }
        if ((e.code === 'Space' || e.key === ' ') && on && !typingIn(e.target) && !e.ctrlKey && !e.metaKey && !e.altKey) {
          // Space is the pan key while drawing, so it must not scroll the page or press a focused button.
          e.preventDefault();
          spaceHeld = true;
          if (tool === 'erase') showRing(false);
          syncPanCursor();
        }
      });
      document.addEventListener('keyup', e => {
        if (e.key === 'Alt') altHeld = false;
        if (e.code === 'Space' || e.key === ' ') {
          if (spaceHeld && on && !typingIn(e.target)) e.preventDefault();
          spaceHeld = false;
          syncPanCursor();
        }
      });
      window.addEventListener('blur', () => { altHeld = false; spaceHeld = false; syncPanCursor(); });
      document.addEventListener('keydown', e => {
        if (!on) return;
        const tgt = e.target;
        if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.tagName === 'SELECT' || tgt.isContentEditable)) return;
        const mod = e.ctrlKey || e.metaKey;
        if (mod && !e.shiftKey && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); undo(); return; }
        if (mod && e.shiftKey && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); redo(); return; }
        if (mod && (e.key === 'y' || e.key === 'Y')) { e.preventDefault(); redo(); return; }
        if (e.key === 'Backspace' && tool === 'bezier' && bez && bez.anchors.length) {
          e.preventDefault();
          bez.anchors.pop();
          bez.ctrl.pop();
          paint();
          return;
        }
        if (e.key === 'Delete' || e.key === 'Backspace') {
          if (selIds.length) { e.preventDefault(); deleteSelected(); return; }
          if (panelView === 'layers' && layers.length > 1 && !textEditor) { e.preventDefault(); deleteLayer(activeLayer); return; }
        }
        if (e.key === 'Escape') {
          if (tool === 'bezier' && bez) { e.preventDefault(); cancelBezier(); return; }
          if (selIds.length) { e.preventDefault(); cancelSelectDrag(); deselect(); return; }
        }
        if (e.key === 'Enter' && tool === 'bezier' && bez) { e.preventDefault(); finishBezier(false); return; }
        if (!mod && !e.altKey && !phone && !textEditor && !isPoly() && !(tool === 'bezier' && bez)) {
          const k = (e.key || '').toLowerCase();
          const map1 = { b: 'pencil', e: 'erase', p: 'bezier', v: 'select', t: 'text', h: 'hand' };
          if (map1[k]) { e.preventDefault(); setTool(map1[k]); return; }
          if (e.key === '[' || e.key === ']') {
            const sl = document.getElementById('sketch-width');
            if (sl) {
              e.preventDefault();
              const st = parseFloat(sl.step) || 1;
              const v = Math.max(parseFloat(sl.min), Math.min(parseFloat(sl.max), parseFloat(sl.value) + (e.key === ']' ? st * 2 : -st * 2)));
              sl.value = String(v);
              sl.dispatchEvent(new Event('input', { bubbles: true }));
              sl.dispatchEvent(new Event('change', { bubbles: true }));
            }
            return;
          }
        }
        if (isPoly()) {
          if (e.key === 'Enter') { e.preventDefault(); finishPolygon(true); }
          else if (e.key === 'Escape') { e.preventDefault(); finishPolygon(false); }
        }
      });
      function pad2(n) { return (n < 10 ? '0' : '') + n; }
      function dateStamp() {
        const d = new Date();
        return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
      }
      function downloadBlob(data, name, type) {
        const blob = new Blob([data], { type: type || 'application/octet-stream' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      }
      function exportStatus(msg) {
        statusEl.textContent = msg || '';
        statusEl.hidden = !msg;
        if (msg) {
          if (exportStatusTimer) clearTimeout(exportStatusTimer);
          exportStatusTimer = setTimeout(function () { statusEl.hidden = true; }, 5000);
        }
      }
      let exportStatusTimer = 0;
      function onlyVisibleChecked() { return !!onlyVisibleInput.checked; }
      function exportProps(f) {
        const p = f.properties || {};
        const out = {};
        ['kind', 'colour', 'width', 'dash', 'fill', 'pat', 'geo', 'flip', 'text', 'size', 'bold', 'font', 'bg', 'rot', 'sym', 'strike', 'dip'].forEach(function (k) {
          if (p[k] !== undefined && p[k] !== null) out[k] = p[k];
        });
        out.layerName = (layerOf(f) || layers[0]).name;
        return out;
      }
      function exportFile(kind) {
        const only = onlyVisibleChecked();
        if (kind === 'kml') { exportKML(only); } else { exportGeoJSON(only); }
      }
      function exportGeoJSON(only) {
        const out = [];
        features.forEach(function (f) {
          if (only && !layerVisible(f)) return;
          if (!f.geometry || !f.geometry.coordinates) return;
          out.push({ type: 'Feature', properties: exportProps(f), geometry: f.geometry });
        });
        if (!out.length) { exportStatus(t('sketch.exportEmpty')); return; }
        downloadBlob(JSON.stringify({ type: 'FeatureCollection', features: out }), 'kzgeology-sketch-' + dateStamp() + '.geojson', 'application/geo+json');
      }
      function kmlColour(hex) {
        const c = String(hex || '').replace('#', '');
        if (c.length < 6) return 'ff000000';
        return 'ff' + c.slice(4, 6) + c.slice(2, 4) + c.slice(0, 2);
      }
      function kmlEscape(s) {
        return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      }
      function kmlCoordsString(coords) {
        return coords.map(function (c) { return c[0] + ',' + c[1] + ',0'; }).join(' ');
      }
      function kmlPlacemark(f) {
        const p = f.properties;
        const g = f.geometry;
        let name = '';
        let geom;
        if (g.type === 'Point') {
          name = p.kind === 'text' ? (p.text || '') : (p.sym || '');
          geom = '<Point><coordinates>' + kmlCoordsString([g.coordinates]) + '</coordinates></Point>';
        } else if (g.type === 'LineString') {
          geom = '<LineString><coordinates>' + kmlCoordsString(g.coordinates) + '</coordinates></LineString>';
        } else if (g.type === 'Polygon') {
          geom = '<Polygon><outerBoundaryIs><LinearRing><coordinates>' + kmlCoordsString(g.coordinates[0]) + '</coordinates></LinearRing></outerBoundaryIs></Polygon>';
        } else {
          return '';
        }
        const style = '<Style>' +
          '<LineStyle><color>' + kmlColour(p.colour) + '</color><width>' + (p.width || 2.5) + '</width></LineStyle>' +
          '<PolyStyle><color>' + (p.fill ? kmlColour(p.fill) : '00000000') + '</color></PolyStyle>' +
          '</Style>';
        return '<Placemark><name>' + kmlEscape(name) + '</name>' + style + geom + '</Placemark>';
      }
      function exportKML(only) {
        const folders = [];
        let any = false;
        layers.forEach(function (l) {
          const marks = [];
          features.forEach(function (f) {
            if (String(f.properties.layer) !== String(l.id)) return;
            if (only && l.visible === false) return;
            const pm = kmlPlacemark(f);
            if (pm) { marks.push(pm); any = true; }
          });
          if (marks.length) folders.push('<Folder><name>' + kmlEscape(l.name) + '</name>' + marks.join('') + '</Folder>');
        });
        if (!any) { exportStatus(t('sketch.exportEmpty')); return; }
        const kml = '<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2">\n<Document>\n<name>kzgeology sketch</name>\n' +
          folders.join('\n') + '\n</Document>\n</kml>';
        downloadBlob(kml, 'kzgeology-sketch-' + dateStamp() + '.kml', 'application/vnd.google-earth.kml+xml');
      }
      function splitGeom(g) {
        const t = g && g.type;
        if (t === 'Point' || t === 'LineString' || t === 'Polygon') return [g];
        if (t === 'MultiPoint') return (g.coordinates || []).map(function (c) { return { type: 'Point', coordinates: c }; });
        if (t === 'MultiLineString') return (g.coordinates || []).map(function (c) { return { type: 'LineString', coordinates: c }; });
        if (t === 'MultiPolygon') return (g.coordinates || []).map(function (c) { return { type: 'Polygon', coordinates: c }; });
        if (t === 'GeometryCollection') {
          const out = [];
          (g.geometries || []).forEach(function (sub) { out.push.apply(out, splitGeom(sub)); });
          return out;
        }
        return [];
      }
      function parseGeoJSON(text) {
        const obj = JSON.parse(text);
        const feats = [];
        const push = function (f) { if (f && f.type === 'Feature' && f.geometry) feats.push(f); };
        if (obj.type === 'FeatureCollection' && Array.isArray(obj.features)) obj.features.forEach(push);
        else push(obj);
        const out = [];
        feats.forEach(function (f) {
          splitGeom(f.geometry).forEach(function (g) { out.push({ geometry: g, properties: f.properties || {} }); });
        });
        return out;
      }
      function kmlTextOf(el, tag) {
        const nodes = el.getElementsByTagNameNS('*', tag);
        return nodes && nodes.length ? (nodes[0].textContent || '') : '';
      }
      function kmlCoordTuples(text) {
        return String(text || '').trim().split(/\s+/).filter(Boolean).map(function (s) {
          const p = s.split(',');
          return [parseFloat(p[0]), parseFloat(p[1])];
        }).filter(function (c) { return isFinite(c[0]) && isFinite(c[1]); });
      }
      function kmlParseColour(v) {
        v = String(v || '').trim();
        if (v.length < 6) return null;
        return '#' + v.slice(6, 8) + v.slice(4, 6) + v.slice(2, 4);
      }
      function parseKml(text) {
        const doc = new DOMParser().parseFromString(text, 'application/xml');
        if (doc.getElementsByTagName('parsererror').length) throw new Error('bad kml');
        const places = doc.getElementsByTagNameNS('*', 'Placemark');
        const out = [];
        for (let i = 0; i < places.length; i++) {
          const pm = places[i];
          const name = kmlTextOf(pm, 'name').trim();
          let colour = null;
          const styles = pm.getElementsByTagNameNS('*', 'Style');
          if (styles.length) {
            const ls = styles[0].getElementsByTagNameNS('*', 'LineStyle');
            if (ls.length) colour = kmlParseColour(kmlTextOf(ls[0], 'color'));
          }
          const pts = pm.getElementsByTagNameNS('*', 'Point');
          if (pts.length) {
            const tuples = kmlCoordTuples(kmlTextOf(pts[0], 'coordinates'));
            if (tuples.length) out.push({ geometry: { type: 'Point', coordinates: tuples[0] }, properties: { name: name, colour: colour } });
          }
          const lines = pm.getElementsByTagNameNS('*', 'LineString');
          if (lines.length) {
            const tuples = kmlCoordTuples(kmlTextOf(lines[0], 'coordinates'));
            if (tuples.length >= 2) out.push({ geometry: { type: 'LineString', coordinates: tuples }, properties: { name: name, colour: colour } });
          }
          const polys = pm.getElementsByTagNameNS('*', 'Polygon');
          for (let j = 0; j < polys.length; j++) {
            const outer = polys[j].getElementsByTagNameNS('*', 'outerBoundaryIs');
            const rings = polys[j].getElementsByTagNameNS('*', 'LinearRing');
            const ringEl = outer.length ? outer[0].getElementsByTagNameNS('*', 'LinearRing')[0] : rings[0];
            if (!ringEl) continue;
            const tuples = kmlCoordTuples(kmlTextOf(ringEl, 'coordinates'));
            if (tuples.length >= 3) {
              const ring = tuples.slice();
              if (ring[0][0] !== ring[ring.length - 1][0] || ring[0][1] !== ring[ring.length - 1][1]) ring.push(ring[0]);
              out.push({ geometry: { type: 'Polygon', coordinates: [ring] }, properties: { name: name, colour: colour } });
            }
          }
        }
        return out;
      }
      function importNum(v, min, max, dflt) {
        const n = Number(v);
        return (isFinite(n) && n >= min && n <= max) ? n : dflt;
      }
      function importColour(v) {
        return (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) ? v : COLOURS[0].hex;
      }
      function importFeature(g, props, lid) {
        const p = {
          id: nextId++,
          kind: 'free',
          colour: importColour(props.colour),
          width: importNum(props.width, 1, 12, 2.5),
          dash: DASHES.indexOf(props.dash) >= 0 ? props.dash : 'solid',
          fill: null,
          layer: lid
        };
        if (g.type === 'Point') {
          const text = (typeof props.text === 'string' && props.text) ? props.text : (typeof props.name === 'string' && props.name ? props.name : '');
          if (text) {
            p.kind = 'text';
            p.text = text;
            p.size = importNum(props.size, 10, 48, 16);
            p.bold = !!props.bold;
            p.font = props.font === 'sans' ? 'sans' : 'serif';
            p.bg = ['none', 'white', 'dark', 'tint'].indexOf(props.bg) >= 0 ? props.bg : 'none';
            p.rot = importNum(props.rot, 0, 360, 0);
          } else {
            p.kind = 'symbol';
            p.sym = SYMS.indexOf(props.sym) >= 0 ? props.sym : 'sample';
            p.size = importNum(props.size, 0.6, 2, 1);
            p.strike = importNum(props.strike, 0, 360, 0);
            p.dip = importNum(props.dip, 0, 90, 30);
          }
        } else if (g.type === 'Polygon') {
          p.kind = 'free';
          if (typeof props.fill === 'string' && /^#[0-9a-f]{6}$/i.test(props.fill)) p.fill = props.fill;
          p.pat = PATS.indexOf(props.pat) >= 0 ? props.pat : 'solid';
        } else {
          p.geo = GEOS.some(function (gg) { return gg.id === props.geo; }) ? props.geo : 'none';
          p.flip = !!props.flip;
        }
        return { type: 'Feature', properties: p, geometry: g };
      }
      function collectBounds(g, out) {
        if (g.type === 'Point') out.push(g.coordinates);
        else if (g.type === 'LineString') g.coordinates.forEach(function (c) { out.push(c); });
        else if (g.type === 'Polygon') (g.coordinates[0] || []).forEach(function (c) { out.push(c); });
      }
      function fitImportedBounds(bounds) {
        let minLng = Infinity, minLat = Infinity, maxLng = -Infinity, maxLat = -Infinity;
        bounds.forEach(function (c) {
          if (c[0] < minLng) minLng = c[0];
          if (c[0] > maxLng) maxLng = c[0];
          if (c[1] < minLat) minLat = c[1];
          if (c[1] > maxLat) maxLat = c[1];
        });
        if (!isFinite(minLng)) return;
        if (maxLng - minLng < 0.001 && maxLat - minLat < 0.001) {
          minLng -= 0.001; maxLng += 0.001; minLat -= 0.001; maxLat += 0.001;
        }
        map.fitBounds([[minLng, minLat], [maxLng, maxLat]], { padding: 40, maxZoom: 15 });
      }
      function handleImportFile(file) {
        const baseName = String(file.name || '').replace(/\.(geojson|json|kml)$/i, '') || t('sketch.layer');
        const isKml = /\.kml$/i.test(file.name || '');
        const reader = new FileReader();
        reader.onload = function () {
          try {
            const text = String(reader.result);
            let items;
            if (isKml || (text.charAt(0) === '<' && /<kml|<Placemark/i.test(text))) items = parseKml(text);
            else items = parseGeoJSON(text);
            if (!items.length) { exportStatus(t('sketch.importError')); return; }
            const prev = snap();
            const id = layerSeq++;
            layers.unshift({ id: id, name: baseName || (t('sketch.layer') + ' ' + id), visible: true, opacity: 1 });
            activeLayer = id;
            const bounds = [];
            items.forEach(function (item) {
              features.push(importFeature(item.geometry, item.properties, id));
              collectBounds(item.geometry, bounds);
            });
            recalcNextId();
            commit(prev);
            deselect();
            paint();
            if (bounds.length) fitImportedBounds(bounds);
            exportStatus(t('sketch.importCount', { n: items.length }));
          } catch (e) {
            exportStatus(t('sketch.importError'));
          }
        };
        reader.onerror = function () { exportStatus(t('sketch.importError')); };
        reader.readAsText(file);
      }
      function whenStyleReady(fn) {
        if (map.isStyleLoaded()) fn();
        else map.once('styledata', function wait() {
          if (map.isStyleLoaded()) fn();
          else map.once('styledata', wait);
        });
      }
      function cursorAt(point) {
        if (tool !== 'select') return '';
        if (selIds.length) {
          for (const f of selFeatures()) {
            const bb = featureBBoxPx(f);
            const pad = 6;
            if (point.x >= bb.minX - pad && point.x <= bb.maxX + pad && point.y >= bb.minY - pad && point.y <= bb.maxY + pad) return 'move';
          }
          if (selIds.length === 1) {
            if (handleAt({ pt: point }) != null) return 'pointer';
            if (bezHandleAt({ pt: point }) != null) return 'pointer';
          }
        }
        if (hitTest({ pt: point }) != null) return 'pointer';
        return '';
      }
      whenStyleReady(() => { ensure(); paint(); if (window.atlasMeasure && window.atlasMeasure.place) window.atlasMeasure.place(); });
      if (document.fonts && document.fonts.load) {
        ['400 16px "EB Garamond"', '700 16px "EB Garamond"'].forEach(f => {
          document.fonts.load(f).then(() => {
            if (features.some(x => x.properties && x.properties.kind === 'text')) refreshTextImages();
          }).catch(() => {});
        });
      }
      renderBar();
      window.atlasSketch = { setOn, active: () => on, redraw: paint, tool: () => tool, cursorAt, hideUi: () => { try { cancelSelectDrag(); deselect(); paint(); } catch (e) {} } };
  };
})();
