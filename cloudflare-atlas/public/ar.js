/* Phone AR camera view: drapes active surface geology layers on 3D terrain
   over the live rear camera feed using GPS and device orientation.
   Crust layers are excluded so underground structure is not draped on hills.
   Cookie-free. */
(function () {
  "use strict";

  var DEM_SRC = "atlas-dem";
  var GEO_ID = "mineral-kz-lithology";
  var DEM = {
    type: "raster-dem",
    tiles: ["/tiles/dem/{z}/{x}/{y}.png"],
    tileSize: 256,
    maxzoom: 13,
    encoding: "terrarium",
    attribution: "Terrain: GEM-15 v1.1 (This dataset is produced by Google, CC BY 4.0); Copernicus DEM GLO-30; Mapzen/AWS Open Data"
  };

  // Distinct viewfinder + ridge silhouette icon (not the observations camera body).
  var ICON_AR =
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M3.5 8V5.5a2 2 0 0 1 2-2H8M16 3.5h2.5a2 2 0 0 1 2 2V8M20.5 16v2.5a2 2 0 0 1-2 2H16M8 20.5H5.5a2 2 0 0 1-2-2V16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
    '<path d="M6.2 16.2 10.4 10.6l2.8 3.2 2-2.2 2.6 4.6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' +
    "</svg>";

  var EYE_HEIGHT = 5; // meters above DEM surface to avoid 30m DEM clipping on slopes
  var LOOK_DIST = 900; // meters ahead for calculateCameraOptionsFromTo

  var map = null;
  var hooks = null;
  var btn = null;

  var isActive = false;
  var videoEl = null;
  var hudEl = null;
  var statusEl = null;
  var headingEl = null;
  var noticeEl = null;
  var fadeInput = null;
  var fadeValEl = null;
  var nudgeInput = null;
  var nudgeValEl = null;
  var dragAlign = null;
  var dragAlignBound = null;
  var suppressClickUntil = 0;

  var mediaStream = null;
  var geoWatchId = null;
  var orientBound = null;
  var orientAbsBound = null;
  var resizeBound = null;
  var keyBound = null;
  var rafId = 0;

  // Sensor & control state
  var userPos = null; // { lng, lat, alt, accuracy, fromGps }
  var rawHeading = 0;
  var smoothHeading = 0;
  var hasHeading = false;
  var rawPitch = 82; // MapLibre pitch: 0 down, 90 horizon, >90 up
  var smoothPitch = 82;
  var hasOrient = false;
  var nudgeDeg = 0;
  var AR_DEFAULT_OPACITY = 0.88;
  var overlayOpacity = AR_DEFAULT_OPACITY; // camera view default: geology clearly visible, camera still shows through
  var savedPaint = [];
  var tempGeoAdded = false;
  var boostToken = 0;
  var fadePanelOpen = false;
  var cameraError = "";
  var gpsError = "";
  var orientError = "";
  var crustHiddenCount = 0;
  var hasSurfaceLayers = true;

  // Saved map state for clean restore on exit
  var saved = null;
  var hiddenLayers = [];

  function t(k, vars) {
    if (hooks && hooks.t) return hooks.t(k, vars);
    if (window.atlasI18n && window.atlasI18n.t) return window.atlasI18n.t(k, vars);
    return k;
  }

  function normDeg(d) {
    var r = d % 360;
    return r < 0 ? r + 360 : r;
  }

  function angleDiff(target, current) {
    var d = ((target - current + 540) % 360) - 180;
    return d;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function cardinal(deg) {
    var dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    return dirs[Math.round(normDeg(deg) / 45) % 8];
  }

  function screenAngle() {
    if (window.screen && window.screen.orientation && typeof window.screen.orientation.angle === "number") {
      return window.screen.orientation.angle;
    }
    if (typeof window.orientation === "number") return window.orientation;
    return 0;
  }

  // Convert W3C DeviceOrientation (alpha, beta, gamma) to camera heading and MapLibre pitch.
  // Rear camera looks along device -Z: (0, 0, -1).
  function orientationFromEvent(e) {
    var hasAngles = typeof e.beta === "number" && isFinite(e.beta) && typeof e.gamma === "number" && isFinite(e.gamma);
    if (!hasAngles) return null;
    var rad = Math.PI / 180;
    var a = (typeof e.alpha === "number" && isFinite(e.alpha)) ? e.alpha * rad : 0;
    var b = e.beta * rad;
    var g = e.gamma * rad;

    var ca = Math.cos(a), sa = Math.sin(a);
    var cb = Math.cos(b), sb = Math.sin(b);
    var cg = Math.cos(g), sg = Math.sin(g);

    // Rear camera forward vector in ENU world frame: R_z(a) R_x(b) R_y(g) * (0, 0, -1)^T
    var fE = -ca * sg - sa * sb * cg;
    var fN = -sa * sg + ca * sb * cg;
    var fU = clamp(-cb * cg, -1, 1);

    var elevDeg = Math.asin(fU) * (180 / Math.PI); // 0 = horizon, - = down, + = up
    var pitch = clamp(90 + elevDeg, 15, 112);

    var heading = null;
    if (typeof e.webkitCompassHeading === "number" && isFinite(e.webkitCompassHeading) && e.webkitCompassHeading >= 0) {
      heading = normDeg(e.webkitCompassHeading + screenAngle());
    } else if (typeof e.alpha === "number" && isFinite(e.alpha)) {
      if (Math.hypot(fE, fN) > 0.05) {
        heading = normDeg(Math.atan2(fE, fN) * (180 / Math.PI));
      }
    }

    return { heading: heading, pitch: pitch };
  }

  // Camera view only: make unit fills solid, and contacts and fault lines darker and thicker.
  var AR_BOOST_PROPS = ["fill-opacity", "raster-opacity", "line-opacity", "line-width", "line-color"];
  function boostLayer(id, prop, value) {
    if (!map.getLayer(id)) return;
    var cur;
    try { cur = map.getPaintProperty(id, prop); } catch (e) { return; }
    if (savedPaint.some(function (s) { return s.id === id && s.prop === prop; })) return;
    savedPaint.push({ id: id, prop: prop, value: cur === undefined ? undefined : cur });
    try { map.setPaintProperty(id, prop, value); } catch (e) {}
  }
  // Zoom expressions must stay at the top level, so scale their stop outputs instead of wrapping them.
  function scaleWidth(w, k, add) {
    var f = function (x) { return ["+", ["*", k, x], add]; };
    if (typeof w === "number") return w * k + add;
    if (w == null) return 1 * k + add;
    if (Array.isArray(w) && w[0] === "interpolate" && typeof w[2] === "string" && w[2] === "zoom" ||
        Array.isArray(w) && w[0] === "interpolate" && Array.isArray(w[2]) && w[2][0] === "zoom") {
      var out = w.slice(0, 3);
      for (var i = 3; i < w.length; i += 2) { out.push(w[i]); out.push(f(w[i + 1])); }
      return out;
    }
    if (Array.isArray(w) && w[0] === "step" && Array.isArray(w[1]) && w[1][0] === "zoom") {
      var o2 = [w[0], w[1], f(w[2])];
      for (var j = 3; j < w.length; j += 2) { o2.push(w[j]); o2.push(f(w[j + 1])); }
      return o2;
    }
    return f(w);
  }
  function boostForAr() {
    if (!map || !map.getStyle()) return;
    (map.getStyle().layers || []).forEach(function (l) {
      var id = l.id;
      if (id.indexOf("atlas-sel-") === 0) return;
      if (map.getLayoutProperty(id, "visibility") === "none") return;
      var isOv = id.indexOf("atlas-ov-") === 0 || /^geo\d+-/.test(id);
      if (!isOv) return;
      if (l.type === "fill") {
        if (/^geo\d+-fill$/.test(id)) boostLayer(id, "fill-opacity", 0.85);
        else boostLayer(id, "fill-opacity", 0.96);
      } else if (l.type === "raster") {
        boostLayer(id, "raster-opacity", 1);
      } else if (l.type === "line") {
        var w = null;
        try { w = map.getPaintProperty(id, "line-width"); } catch (e) {}
        var isContact = /-ol$/.test(id);
        boostLayer(id, "line-opacity", 1);
        if (isContact) {
          boostLayer(id, "line-color", "rgba(28, 25, 23, 0.95)");
          boostLayer(id, "line-width", scaleWidth(w, 1.6, 0.7));
        } else {
          boostLayer(id, "line-width", scaleWidth(w, 1.5, 0.8));
        }
      }
    });
  }
  function restoreBoost() {
    savedPaint.forEach(function (s) {
      if (!map.getLayer(s.id)) return;
      try { map.setPaintProperty(s.id, s.prop, s.value === undefined ? null : s.value); } catch (e) {}
    });
    savedPaint = [];
  }

  function setCanvasOpacity(v) {
    overlayOpacity = clamp(v, 0, 1);
    var pct = Math.round(overlayOpacity * 100);
    document.documentElement.style.setProperty("--ar-opacity", String(overlayOpacity));
    if (fadeValEl) fadeValEl.textContent = pct + "%";
    if (fadeInput) {
      fadeInput.setAttribute("aria-valuenow", String(pct));
      fadeInput.style.setProperty("--ar-pct", pct + "%");
    }
  }

  function setNudge(deg) {
    nudgeDeg = clamp(Math.round(deg), -180, 180);
    // Positive nudge turns the view right, so the overlay moves left on screen.
    // The slider runs the other way: right means the overlay moves right.
    if (nudgeInput) nudgeInput.value = String(-nudgeDeg);
    if (nudgeValEl) {
      if (nudgeDeg > 0) nudgeValEl.textContent = "\u2190 " + nudgeDeg + "\u00b0";
      else if (nudgeDeg < 0) nudgeValEl.textContent = (-nudgeDeg) + "\u00b0 \u2192";
      else nudgeValEl.textContent = "0\u00b0";
    }
    updateHudReadout();
    scheduleCameraUpdate();
  }

  function updateHudReadout() {
    if (!isActive) return;
    var effHeading = normDeg((hasHeading ? smoothHeading : 0) + nudgeDeg);
    if (headingEl) {
      var hStr = String(Math.round(effHeading)).padStart(3, "0") + "\u00b0 " + cardinal(effHeading);
      headingEl.textContent = hStr;
    }
    if (statusEl) {
      if (userPos && userPos.fromGps) {
        var acc = isFinite(userPos.accuracy) ? " \u00b1" + Math.round(userPos.accuracy) + "m" : "";
        statusEl.textContent = "GPS " + userPos.lat.toFixed(4) + ", " + userPos.lng.toFixed(4) + acc;
      } else if (gpsError) {
        statusEl.textContent = gpsError;
      } else {
        statusEl.textContent = t("ar.locating");
      }
    }
    if (noticeEl) {
      var notes = [];
      if (cameraError) notes.push(cameraError);
      if (orientError) notes.push(orientError);
      if (crustHiddenCount > 0) notes.push(t("ar.crustHidden"));
      if (!hasSurfaceLayers) notes.push(t("ar.noSurface"));
      if (notes.length) {
        noticeEl.textContent = notes.join(" · ");
        noticeEl.hidden = false;
      } else {
        noticeEl.hidden = true;
      }
    }
  }

  function applyCameraFrame() {
    rafId = 0;
    if (!isActive || !map || !userPos) return;

    var lng = userPos.lng;
    var lat = userPos.lat;
    var groundElev = null;
    try {
      if (typeof map.queryTerrainElevation === "function") {
        groundElev = map.queryTerrainElevation([lng, lat]);
      }
    } catch (e) {}

    if (typeof groundElev !== "number" || !isFinite(groundElev)) {
      groundElev = (typeof userPos.alt === "number" && isFinite(userPos.alt)) ? userPos.alt : 300;
    }

    var altFrom = groundElev + EYE_HEIGHT;
    var effHeading = normDeg((hasHeading ? smoothHeading : 0) + nudgeDeg);
    var pitchDeg = clamp(hasOrient ? smoothPitch : 82, 15, 112);

    var rad = Math.PI / 180;
    var pRad = pitchDeg * rad;
    var bRad = effHeading * rad;

    var dHoriz = LOOK_DIST * Math.sin(pRad);
    var dAlt = -LOOK_DIST * Math.cos(pRad);
    var cosLat = Math.max(0.1, Math.cos(lat * rad));
    var toLat = lat + (dHoriz * Math.cos(bRad)) / 111320;
    var toLng = lng + (dHoriz * Math.sin(bRad)) / (111320 * cosLat);
    var altTo = altFrom + dAlt;

    try {
      if (typeof map.calculateCameraOptionsFromTo === "function") {
        var opts = map.calculateCameraOptionsFromTo([lng, lat], altFrom, [toLng, toLat], altTo);
        if (opts && isFinite(opts.zoom) && isFinite(opts.pitch) && isFinite(opts.bearing)) {
          opts.roll = 0;
          map.jumpTo(opts);
        }
      } else {
        map.jumpTo({ center: [lng, lat], zoom: 14, bearing: effHeading, pitch: Math.min(85, pitchDeg) });
      }
    } catch (e) {}
  }

  function scheduleCameraUpdate() {
    if (!isActive || rafId) return;
    rafId = requestAnimationFrame(applyCameraFrame);
  }

  function onOrientEvent(e) {
    if (!isActive) return;
    var parsed = orientationFromEvent(e);
    if (!parsed) return;
    orientError = "";
    hasOrient = true;
    rawPitch = parsed.pitch;
    smoothPitch = smoothPitch + 0.22 * (rawPitch - smoothPitch);

    if (parsed.heading !== null) {
      rawHeading = parsed.heading;
      if (!hasHeading) {
        smoothHeading = rawHeading;
        hasHeading = true;
      } else {
        smoothHeading = normDeg(smoothHeading + 0.22 * angleDiff(rawHeading, smoothHeading));
      }
    }
    updateHudReadout();
    scheduleCameraUpdate();
  }

  function startSensors(orientPermPromise) {
    // 1. Geolocation
    if (navigator.geolocation) {
      try {
        geoWatchId = navigator.geolocation.watchPosition(
          function (pos) {
            if (!isActive) return;
            gpsError = "";
            userPos = {
              lng: pos.coords.longitude,
              lat: pos.coords.latitude,
              alt: typeof pos.coords.altitude === "number" ? pos.coords.altitude : null,
              accuracy: pos.coords.accuracy,
              fromGps: true
            };
            updateHudReadout();
            scheduleCameraUpdate();
          },
          function (err) {
            if (!isActive) return;
            gpsError = (err && err.code === 1) ? t("ar.gpsDenied") : t("ar.gpsUnavailable");
            updateHudReadout();
          },
          { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
        );
      } catch (e) {
        gpsError = t("ar.gpsUnavailable");
      }
    } else {
      gpsError = t("ar.gpsUnavailable");
    }

    // 2. Device orientation
    function attachOrient() {
      if (!isActive) return;
      if ("ondeviceorientationabsolute" in window) {
        orientAbsBound = function (e) {
          if (e.absolute || typeof e.webkitCompassHeading === "number") onOrientEvent(e);
        };
        window.addEventListener("deviceorientationabsolute", orientAbsBound, true);
      }
      orientBound = function (e) {
        if (orientAbsBound && hasHeading && !e.webkitCompassHeading) return;
        onOrientEvent(e);
      };
      window.addEventListener("deviceorientation", orientBound, true);
    }

    if (orientPermPromise) {
      orientPermPromise.then(
        function (state) {
          if (!isActive) return;
          if (state === "granted") attachOrient();
          else {
            orientError = t("ar.motionDenied");
            updateHudReadout();
          }
        },
        function () {
          if (!isActive) return;
          orientError = t("ar.motionDenied");
          updateHudReadout();
        }
      );
    } else if (typeof DeviceOrientationEvent !== "undefined") {
      attachOrient();
    } else {
      orientError = t("ar.motionUnavailable");
      updateHudReadout();
    }
  }

  function startCamera() {
    if (!window.isSecureContext) {
      cameraError = t("ar.httpsRequired");
      updateHudReadout();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      cameraError = t("ar.cameraUnavailable");
      updateHudReadout();
      return;
    }
    navigator.mediaDevices
      .getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      })
      .then(function (stream) {
        if (!isActive) {
          stream.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e) {} });
          return;
        }
        mediaStream = stream;
        if (videoEl) {
          videoEl.srcObject = stream;
          var p = videoEl.play();
          if (p && p.catch) p.catch(function () {});
        }
        cameraError = "";
        updateHudReadout();
      })
      .catch(function (err) {
        if (!isActive) return;
        var denied = err && (err.name === "NotAllowedError" || err.name === "PermissionDeniedError");
        cameraError = denied ? t("ar.cameraDenied") : t("ar.cameraUnavailable");
        updateHudReadout();
      });
  }

  function stopCameraAndSensors() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e) {} });
      mediaStream = null;
    }
    if (videoEl) {
      try { videoEl.pause(); videoEl.srcObject = null; } catch (e) {}
    }
    if (geoWatchId !== null && navigator.geolocation) {
      try { navigator.geolocation.clearWatch(geoWatchId); } catch (e) {}
      geoWatchId = null;
    }
    if (orientAbsBound) {
      window.removeEventListener("deviceorientationabsolute", orientAbsBound, true);
      orientAbsBound = null;
    }
    if (orientBound) {
      window.removeEventListener("deviceorientation", orientBound, true);
      orientBound = null;
    }
    if (resizeBound) {
      window.removeEventListener("resize", resizeBound);
      resizeBound = null;
    }
    if (keyBound) {
      window.removeEventListener("keydown", keyBound);
      keyBound = null;
    }
  }

  function configureMapForAr() {
    if (!map || !map.getStyle()) return;

    var curTerrain = typeof map.getTerrain === "function" ? map.getTerrain() : null;
    var curProj = typeof map.getProjection === "function" ? map.getProjection() : null;
    var curSky = typeof map.getSky === "function" ? map.getSky() : null;
    var curFov = typeof map.getVerticalFieldOfView === "function" ? map.getVerticalFieldOfView() : 36.87;
    var curMaxPitch = typeof map.getMaxPitch === "function" ? map.getMaxPitch() : 60;
    var curRoll = typeof map.getRoll === "function" ? map.getRoll() : 0;

    saved = {
      center: map.getCenter(),
      zoom: map.getZoom(),
      bearing: map.getBearing(),
      pitch: map.getPitch(),
      roll: curRoll,
      fov: curFov,
      maxPitch: curMaxPitch,
      projection: curProj,
      terrain: curTerrain ? { source: curTerrain.source, exaggeration: curTerrain.exaggeration } : null,
      sky: curSky,
      dragPan: map.dragPan && map.dragPan.isEnabled(),
      scrollZoom: map.scrollZoom && map.scrollZoom.isEnabled(),
      touchZoomRotate: map.touchZoomRotate && map.touchZoomRotate.isEnabled(),
      dragRotate: map.dragRotate && map.dragRotate.isEnabled(),
      doubleClickZoom: map.doubleClickZoom && map.doubleClickZoom.isEnabled(),
      touchPitch: map.touchPitch && map.touchPitch.isEnabled()
    };

    // Hide crust layers (never drape underground layers on hills), hillshade, and opaque basemap/sat layers.
    hiddenLayers = [];
    crustHiddenCount = 0;
    hasSurfaceLayers = false;
    var layers = (map.getStyle().layers || []);
    layers.forEach(function (l) {
      var id = l.id;
      var vis = map.getLayoutProperty(id, "visibility");
      var isVis = vis !== "none";
      var isCrust = id.indexOf("atlas-crust-") === 0;
      var isBm = id === "sat" || id === "atlas-hillshade" || l.type === "background" || (hooks && hooks.isBasemapLayer && hooks.isBasemapLayer(id));

      if (isCrust) {
        if (isVis) {
          crustHiddenCount += 1;
          hiddenLayers.push({ id: id, vis: vis });
          try { map.setLayoutProperty(id, "visibility", "none"); } catch (e) {}
        }
      } else if (isBm) {
        if (isVis) {
          hiddenLayers.push({ id: id, vis: vis });
          try { map.setLayoutProperty(id, "visibility", "none"); } catch (e) {}
        }
      } else if (isVis && id !== "kz-border" && !/^(atlas-sel-|atlas-measure-|atlas-gps-|atlas-sketch-|atlas-profile-|atlas-compare-|eqazyna-|process-)/.test(id) && l.type !== "symbol") {
        hasSurfaceLayers = true;
      }
    });

    // Clear sky so space above terrain horizon is transparent over the camera feed.
    try { if (typeof map.setSky === "function") map.setSky(undefined); } catch (e) {}
    try { if (typeof map.setProjection === "function") map.setProjection({ type: "mercator" }); } catch (e) {}

    // Enable 1.0x terrain so virtual ridges match real hills.
    if (!map.getSource(DEM_SRC)) {
      try { map.addSource(DEM_SRC, DEM); } catch (e) {}
    }
    try { map.setTerrain({ source: DEM_SRC, exaggeration: 1.0 }); } catch (e) {}
    try { map.setMaxPitch(115); } catch (e) {}
    try {
      if (typeof map.setVerticalFieldOfView === "function") {
        map.setVerticalFieldOfView(window.innerHeight >= window.innerWidth ? 60 : 45);
      }
    } catch (e) {}

    // Lock pan/zoom/rotate so touch gestures do not fight GPS/compass; tap-to-identify still fires click.
    try {
      if (map.dragPan) map.dragPan.disable();
      if (map.scrollZoom) map.scrollZoom.disable();
      if (map.touchZoomRotate) map.touchZoomRotate.disable();
      if (map.dragRotate) map.dragRotate.disable();
      if (map.doubleClickZoom) map.doubleClickZoom.disable();
      if (map.touchPitch) map.touchPitch.disable();
    } catch (e) {}
  }

  function restoreMapFromAr() {
    if (!map || !saved) return;
    var s = saved;
    saved = null;

    hiddenLayers.forEach(function (item) {
      if (map.getLayer(item.id)) {
        try { map.setLayoutProperty(item.id, "visibility", item.vis || "visible"); } catch (e) {}
      }
    });
    hiddenLayers = [];

    try {
      if (s.terrain) map.setTerrain(s.terrain);
      else if (typeof map.setTerrain === "function") map.setTerrain(null);
    } catch (e) {}
    try { if (s.projection && typeof map.setProjection === "function") map.setProjection(s.projection); } catch (e) {}
    try { if (typeof map.setSky === "function") map.setSky(s.sky || undefined); } catch (e) {}
    try { map.setMaxPitch(s.maxPitch); } catch (e) {}
    try { if (typeof map.setVerticalFieldOfView === "function") map.setVerticalFieldOfView(s.fov); } catch (e) {}

    try {
      map.jumpTo({
        center: s.center,
        zoom: s.zoom,
        bearing: s.bearing,
        pitch: Math.min(s.maxPitch, s.pitch),
        roll: s.roll || 0
      });
    } catch (e) {}

    try {
      if (s.dragPan && map.dragPan) map.dragPan.enable();
      if (s.scrollZoom && map.scrollZoom) map.scrollZoom.enable();
      if (s.touchZoomRotate && map.touchZoomRotate) map.touchZoomRotate.enable();
      if (s.dragRotate && map.dragRotate) map.dragRotate.enable();
      if (s.doubleClickZoom && map.doubleClickZoom) map.doubleClickZoom.enable();
      if (s.touchPitch && map.touchPitch) map.touchPitch.enable();
    } catch (e) {}

    try { map.resize(); } catch (e) {}
  }

  var ARROW_L = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ARROW_R = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // Drag sideways on the camera view to align: the overlay follows the finger.
  function horizDegPerPx() {
    var w = window.innerWidth || 390;
    var h = window.innerHeight || 844;
    var vfov = 60;
    try {
      if (map && typeof map.getVerticalFieldOfView === "function") vfov = map.getVerticalFieldOfView() || vfov;
    } catch (e) {}
    var hfov = 2 * Math.atan(Math.tan(vfov * Math.PI / 360) * (w / h)) * 180 / Math.PI;
    return hfov / w;
  }

  function prepareGeologyForAr() {
    var token = ++boostToken;
    var temp = hooks && hooks.tempOverlay;
    var done = function () {
      if (!isActive || token !== boostToken) return;
      // Layers added after entry (temporary geology) must not cover the camera: hide basemaps again.
      hideBasemapsForAr();
      boostForAr();
      updateHudReadout();
      if (legendOpen) fillLegend();
    };
    if (!hasSurfaceLayers && temp && !temp.isOn(GEO_ID)) {
      tempGeoAdded = true;
      Promise.resolve(temp.show(GEO_ID)).then(function () {
        if (!isActive || token !== boostToken) {
          if (tempGeoAdded && !isActive) { temp.hide(GEO_ID); tempGeoAdded = false; }
          return;
        }
        hasSurfaceLayers = true;
        done();
      }, function () { tempGeoAdded = false; done(); });
    } else {
      done();
    }
    // Late-loading tiles or layers: boost again once the map settles.
    try { map.once("idle", done); } catch (e) {}
  }

  function hideBasemapsForAr() {
    if (!map || !map.getStyle()) return;
    (map.getStyle().layers || []).forEach(function (l) {
      var id = l.id;
      var isBm = id === "sat" || id === "atlas-hillshade" || l.type === "background" || (hooks && hooks.isBasemapLayer && hooks.isBasemapLayer(id));
      if (!isBm) return;
      var vis = map.getLayoutProperty(id, "visibility");
      if (vis === "none") return;
      if (hiddenLayers.some(function (h) { return h.id === id; })) return;
      hiddenLayers.push({ id: id, vis: vis });
      try { map.setLayoutProperty(id, "visibility", "none"); } catch (e) {}
    });
  }

  function bindDragAlign() {
    var el = document.getElementById("mapview");
    if (!el || dragAlignBound) return;
    var onDown = function (ev) {
      if (!isActive || dragAlign) return;
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      if (ev.target && ev.target.closest && ev.target.closest(".maplibregl-popup")) return;
      dragAlign = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, start: nudgeDeg, active: false };
    };
    var onMove = function (ev) {
      if (!dragAlign || ev.pointerId !== dragAlign.id) return;
      var dx = ev.clientX - dragAlign.x;
      var dy = ev.clientY - dragAlign.y;
      if (!dragAlign.active) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
        dragAlign.active = true;
        try { el.setPointerCapture(ev.pointerId); } catch (e) {}
      }
      // Finger right moves the overlay right, which lowers the nudge.
      setNudge(dragAlign.start - dx * horizDegPerPx());
      ev.preventDefault();
    };
    var onUp = function (ev) {
      if (!dragAlign || ev.pointerId !== dragAlign.id) return;
      if (dragAlign.active) suppressClickUntil = Date.now() + 400;
      else if (Date.now() >= suppressClickUntil) suppressClickUntil = 0;
      dragAlign = null;
    };
    var onClick = function (ev) {
      if (Date.now() < suppressClickUntil) {
        suppressClickUntil = 0;
        ev.stopPropagation();
        ev.preventDefault();
      }
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("click", onClick, true);
    dragAlignBound = { el: el, onDown: onDown, onMove: onMove, onUp: onUp, onClick: onClick };
  }

  function unbindDragAlign() {
    if (!dragAlignBound) return;
    var b = dragAlignBound;
    b.el.removeEventListener("pointerdown", b.onDown);
    b.el.removeEventListener("pointermove", b.onMove);
    b.el.removeEventListener("pointerup", b.onUp);
    b.el.removeEventListener("pointercancel", b.onUp);
    b.el.removeEventListener("click", b.onClick, true);
    dragAlignBound = null;
    dragAlign = null;
  }

  function buildOverlayDom() {
    var wrap = document.querySelector(".wrap") || document.body;

    videoEl = document.createElement("video");
    videoEl.id = "ar-video";
    videoEl.className = "ar-video";
    videoEl.setAttribute("autoplay", "");
    videoEl.setAttribute("playsinline", "");
    videoEl.setAttribute("muted", "");
    videoEl.muted = true;
    wrap.insertBefore(videoEl, wrap.firstChild);

    hudEl = document.createElement("div");
    hudEl.id = "ar-hud";
    hudEl.className = "ar-hud";
    hudEl.setAttribute("role", "region");
    hudEl.setAttribute("aria-label", t("tool.ar"));

    hudEl.innerHTML =
      '<div class="ar-top">' +
        '<div class="ar-pill">' +
          '<span class="ar-heading" id="ar-heading">000\u00b0 N</span>' +
          '<span class="ar-sep" aria-hidden="true">·</span>' +
          '<span class="ar-status" id="ar-status"></span>' +
        "</div>" +
        '<button type="button" class="ar-exit" id="ar-exit" aria-label="' + t("ar.exit") + '" title="' + t("ar.exit") + '">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
        "</button>" +
      "</div>" +
      '<div class="ar-notice" id="ar-notice" hidden></div>' +
      '<div class="ar-side" id="ar-side">' +
        '<div class="ar-ov-pop" id="ar-ov-pop">' +
          '<span class="ar-ov-lbl" id="ar-ov-lbl">' + t("ar.overlay") + "</span>" +
          '<div id="ar-fade" class="ar-vslider" role="slider" tabindex="0" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(overlayOpacity * 100) + '" aria-labelledby="ar-ov-lbl" style="--ar-pct:' + Math.round(overlayOpacity * 100) + '%">' +
            '<div class="ar-vslider-track"><div class="ar-vslider-fill"></div><div class="ar-vslider-thumb"></div></div>' +
          "</div>" +
          '<span class="ar-val ar-ov-val" id="ar-fade-val">' + Math.round(overlayOpacity * 100) + "%</span>" +
        "</div>" +
        '<button type="button" class="ar-side-btn" id="ar-align-btn" aria-expanded="false" aria-controls="ar-dock">' + t("ar.align") + "</button>" +
        '<button type="button" class="ar-side-btn ar-legend-btn" id="ar-legend-btn" aria-expanded="false" aria-controls="ar-legend" aria-label="' + t("legend.title") + '" title="' + t("legend.title") + '">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="6" height="4" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="3.5" y="10" width="6" height="4" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="3.5" y="15.5" width="6" height="4" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12.5 6.5h8M12.5 12h8M12.5 17.5h8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
          "<span>" + t("legend.title") + "</span>" +
        "</button>" +
      "</div>" +
      '<div class="ar-legend" id="ar-legend" hidden>' +
        '<div class="legend-head"><strong id="ar-legend-title">' + t("legend.title") + '</strong><button type="button" id="ar-legend-close">' + t("legend.hide") + "</button></div>" +
        '<div class="ar-legend-body" id="ar-legend-body"></div>' +
      "</div>" +
      '<div class="ar-dock" id="ar-dock" hidden>' +
        '<div class="ar-align-head">' +
          '<span class="ar-lbl" id="ar-align-lbl">' + t("ar.align") + "</span>" +
          '<span class="ar-val ar-align-val" id="ar-nudge-val" aria-live="polite">0\u00b0</span>' +
          '<button type="button" class="ar-reset" id="ar-nudge-reset">' + t("ar.reset") + "</button>" +
          '<button type="button" class="ar-align-close" id="ar-align-close" aria-label="' + t("ar.closeAlign") + '" title="' + t("ar.closeAlign") + '">' +
            '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="#1c1917" stroke-width="2.2" stroke-linecap="round"/></svg>' +
          "</button>" +
        "</div>" +
        '<div class="ar-row ar-nudge-row" role="group" aria-labelledby="ar-align-lbl">' +
          '<button type="button" class="ar-step" data-step="5" aria-label="' + t("ar.moveLeft") + ' 5\u00b0">' + ARROW_L + "<span>5\u00b0</span></button>" +
          '<button type="button" class="ar-step" data-step="1" aria-label="' + t("ar.moveLeft") + ' 1\u00b0">' + ARROW_L + "<span>1\u00b0</span></button>" +
          '<input id="ar-nudge" class="ar-range" type="range" min="-180" max="180" step="1" value="0" aria-labelledby="ar-align-lbl">' +
          '<button type="button" class="ar-step" data-step="-1" aria-label="' + t("ar.moveRight") + ' 1\u00b0"><span>1\u00b0</span>' + ARROW_R + "</button>" +
          '<button type="button" class="ar-step" data-step="-5" aria-label="' + t("ar.moveRight") + ' 5\u00b0"><span>5\u00b0</span>' + ARROW_R + "</button>" +
        "</div>" +
        '<div class="ar-hint">' + t("ar.alignHint") + "</div>" +
      "</div>";

    wrap.appendChild(hudEl);

    headingEl = hudEl.querySelector("#ar-heading");
    statusEl = hudEl.querySelector("#ar-status");
    noticeEl = hudEl.querySelector("#ar-notice");
    fadeInput = hudEl.querySelector("#ar-fade");
    fadeValEl = hudEl.querySelector("#ar-fade-val");
    nudgeInput = hudEl.querySelector("#ar-nudge");
    nudgeValEl = hudEl.querySelector("#ar-nudge-val");

    // Touch taps occasionally end without a click, so act on pointerup and ignore the click that follows.
    bindTap(hudEl.querySelector("#ar-exit"), function () { exit(); });
    (function bindVerticalSlider(el) {
      var dragging = false;
      function updateFromClientY(clientY) {
        var track = el.querySelector(".ar-vslider-track") || el;
        var rect = track.getBoundingClientRect();
        if (!rect.height) return;
        var ratio = (rect.bottom - clientY) / rect.height;
        setCanvasOpacity(clamp(ratio, 0, 1));
      }
      el.addEventListener("pointerdown", function (e) {
        dragging = true;
        try { el.setPointerCapture(e.pointerId); } catch (err) {}
        e.preventDefault();
        e.stopPropagation();
        updateFromClientY(e.clientY);
      });
      el.addEventListener("pointermove", function (e) {
        if (!dragging) return;
        e.preventDefault();
        e.stopPropagation();
        updateFromClientY(e.clientY);
      });
      function endDrag(e) {
        if (!dragging) return;
        dragging = false;
        try { el.releasePointerCapture(e.pointerId); } catch (err) {}
      }
      el.addEventListener("pointerup", endDrag);
      el.addEventListener("pointercancel", endDrag);
      el.addEventListener("keydown", function (e) {
        var step = (e.key === "PageUp" || e.key === "PageDown") ? 0.1 : 0.02;
        if (e.key === "ArrowUp" || e.key === "ArrowRight" || e.key === "PageUp") {
          e.preventDefault(); setCanvasOpacity(overlayOpacity + step);
        } else if (e.key === "ArrowDown" || e.key === "ArrowLeft" || e.key === "PageDown") {
          e.preventDefault(); setCanvasOpacity(overlayOpacity - step);
        } else if (e.key === "Home") {
          e.preventDefault(); setCanvasOpacity(0);
        } else if (e.key === "End") {
          e.preventDefault(); setCanvasOpacity(1);
        }
      });
    })(fadeInput);
    bindTap(hudEl.querySelector("#ar-align-btn"), function () { setAlignOpen(!alignOpen); });
    bindTap(hudEl.querySelector("#ar-align-close"), function () { setAlignOpen(false); });
    bindTap(hudEl.querySelector("#ar-legend-btn"), function () { setLegendOpen(!legendOpen); });
    bindTap(hudEl.querySelector("#ar-legend-close"), function () { setLegendOpen(false); });
    setAlignOpen(false);
    setLegendOpen(false);
    nudgeInput.addEventListener("input", function () {
      setNudge(-Number(nudgeInput.value));
    });
    hudEl.querySelector("#ar-nudge-reset").addEventListener("click", function () { setNudge(0); });
    hudEl.querySelectorAll(".ar-step").forEach(function (b) {
      b.addEventListener("click", function () {
        setNudge(nudgeDeg + Number(b.getAttribute("data-step")));
      });
    });
  }

  var alignOpen = false;
  var legendOpen = false;
  function setAlignOpen(open) {
    alignOpen = !!open;
    if (!hudEl) return;
    var dock = hudEl.querySelector("#ar-dock");
    var btn = hudEl.querySelector("#ar-align-btn");
    if (dock) dock.hidden = !alignOpen;
    if (btn) {
      btn.setAttribute("aria-expanded", String(alignOpen));
      btn.classList.toggle("on", alignOpen);
    }
  }
  function setLegendOpen(open) {
    legendOpen = !!open;
    if (!hudEl) return;
    var panel = hudEl.querySelector("#ar-legend");
    var btn = hudEl.querySelector("#ar-legend-btn");
    if (legendOpen) fillLegend();
    if (panel) panel.hidden = !legendOpen;
    if (btn) {
      btn.setAttribute("aria-expanded", String(legendOpen));
      btn.classList.toggle("on", legendOpen);
    }
  }
  // Copy the site legend of the layers that are on. Crust layers are hidden in camera view, so drop their sections.
  function fillLegend() {
    var body = hudEl && hudEl.querySelector("#ar-legend-body");
    var src = document.getElementById("legend-body");
    if (!body) return;
    var tmp = document.createElement("div");
    tmp.innerHTML = src ? src.innerHTML : "";
    var crust = window.atlasCrust;
    if (crust && crust.KEYS && crust.titleFor) {
      var titles = crust.KEYS.map(function (k) { try { return crust.titleFor(k); } catch (e) { return null; } });
      var kids = Array.prototype.slice.call(tmp.children);
      var dropping = false;
      var sawHeading = false;
      kids.forEach(function (el) {
        if (el.classList.contains("lg-map")) {
          sawHeading = true;
          dropping = titles.indexOf(el.textContent.trim()) >= 0;
        }
        if (dropping) el.remove();
      });
      if (!sawHeading && crustHiddenCount > 0 && !hasSurfaceLayers) tmp.innerHTML = "";
    }
    // Legend buttons (for example the 1:200k legend sheet) do nothing useful over the camera, so drop them.
    tmp.querySelectorAll("button").forEach(function (b) { var row = b.closest(".lg-row") || b; row.remove(); });
    addLegendToggles(tmp);
    body.innerHTML = tmp.innerHTML.trim() ? tmp.innerHTML : '<div class="ar-legend-empty">' + t("ar.noSurface") + "</div>";
    bindLegendToggles(body);
    var title = document.getElementById("legend-title");
    var tt = hudEl.querySelector("#ar-legend-title");
    if (tt) tt.textContent = (title && title.textContent && tmp.innerHTML.trim()) ? title.textContent : t("legend.title");
  }

  // Camera-only hide/show of layers from the in-camera legend. Original visibility is restored on exit.
  var camLayerState = {}; // key -> [{ id, vis }]
  var legendToggleAt = 0;
  var EYE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 5C7 5 2.8 8.2 1 12c1.8 3.8 6 7 11 7s9.2-3.2 11-7c-1.8-3.8-6-7-11-7zm0 11.2A4.2 4.2 0 1 1 12 7.8a4.2 4.2 0 0 1 0 8.4zm0-2.4a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z"/></svg>';
  var EYE_OFF_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 5C7 5 2.8 8.2 1 12c1.8 3.8 6 7 11 7s9.2-3.2 11-7c-1.8-3.8-6-7-11-7zm0 11.2A4.2 4.2 0 1 1 12 7.8a4.2 4.2 0 0 1 0 8.4zm0-2.4a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z"/><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M4.2 4.2l15.6 15.6"/></svg>';

  function legendLayerList() {
    var temp = hooks && hooks.tempOverlay;
    var list = [];
    try { if (temp && temp.list) list = temp.list() || []; } catch (e) { list = []; }
    return list.filter(function (l) { return l.key.indexOf("crust:") !== 0; });
  }
  function keysForTag(tag, list) {
    if (tag === "pr") return list.filter(function (l) { return l.key.indexOf("pr:") === 0; }).map(function (l) { return l.key; });
    return list.some(function (l) { return l.key === tag; }) ? [tag] : [];
  }
  function isCamHidden(keys) {
    return keys.length > 0 && keys.every(function (k) { return !!camLayerState[k]; });
  }
  function eyeButton(keys, title) {
    var off = isCamHidden(keys);
    var label = (off ? t("act.show") : t("act.hide")) + ": " + title;
    return '<button type="button" class="ar-lg-eye" data-keys="' + keys.join(",") + '" aria-pressed="' + (off ? "true" : "false") + '" aria-label="' + escAttr(label) + '" title="' + escAttr(label) + '">' + (off ? EYE_OFF_SVG : EYE_SVG) + "</button>";
  }
  function escAttr(s) {
    return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  }
  function addLegendToggles(tmp) {
    var list = legendLayerList();
    if (!list.length) return;
    var heads = Array.prototype.slice.call(tmp.querySelectorAll(".lg-map"));
    if (!heads.length) {
      // Single layer: the legend has no heading, so add one with the layer name and its eye.
      var only = list[0];
      var head = document.createElement("div");
      head.className = "lg-map";
      head.setAttribute("data-layer", only.key);
      head.textContent = only.title;
      tmp.insertBefore(head, tmp.firstChild);
      heads = [head];
    }
    heads.forEach(function (h) {
      var tag = h.getAttribute("data-layer");
      if (!tag) return;
      var keys = keysForTag(tag, list);
      if (!keys.length) return;
      h.classList.add("ar-lg-head");
      var span = document.createElement("span");
      span.className = "ar-lg-name";
      while (h.firstChild) span.appendChild(h.firstChild);
      h.appendChild(span);
      h.insertAdjacentHTML("beforeend", eyeButton(keys, span.textContent.trim()));
      if (isCamHidden(keys)) {
        h.classList.add("ar-lg-off");
        var n = h.nextElementSibling;
        while (n && !n.classList.contains("lg-map")) { n.classList.add("ar-lg-off"); n = n.nextElementSibling; }
      }
    });
  }
  function bindLegendToggles(body) {
    body.querySelectorAll(".ar-lg-eye").forEach(function (b) {
      bindTap(b, function () {
        // Acting on pointerup re-renders the legend, so the click that follows can land on the new eye.
        // Ignore any second activation that arrives right after the first.
        if (Date.now() - legendToggleAt < 700) return;
        legendToggleAt = Date.now();
        var keys = (b.getAttribute("data-keys") || "").split(",").filter(Boolean);
        var hide = !isCamHidden(keys);
        keys.forEach(function (k) { setCamLayerHidden(k, hide); });
        fillLegend();
      });
    });
  }
  function setCamLayerHidden(key, hide) {
    var info = legendLayerList().filter(function (l) { return l.key === key; })[0];
    if (!info || !map) return;
    if (hide) {
      if (camLayerState[key]) return;
      var saved = [];
      info.layers.forEach(function (id) {
        if (!map.getLayer(id)) return;
        var vis = map.getLayoutProperty(id, "visibility");
        saved.push({ id: id, vis: vis === undefined ? "visible" : vis });
        try { map.setLayoutProperty(id, "visibility", "none"); } catch (e) {}
      });
      camLayerState[key] = saved;
    } else {
      var prev = camLayerState[key];
      if (!prev) return;
      prev.forEach(function (s) {
        if (!map.getLayer(s.id)) return;
        try { map.setLayoutProperty(s.id, "visibility", s.vis || "visible"); } catch (e) {}
      });
      delete camLayerState[key];
    }
  }
  function restoreCamLayers() {
    Object.keys(camLayerState).forEach(function (k) {
      (camLayerState[k] || []).forEach(function (s) {
        if (!map.getLayer(s.id)) return;
        try { map.setLayoutProperty(s.id, "visibility", s.vis || "visible"); } catch (e) {}
      });
    });
    camLayerState = {};
  }

  function bindTap(el, fn) {
    if (!el) return;
    var handledAt = 0;
    el.addEventListener("pointerup", function (ev) {
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      handledAt = Date.now();
      fn();
    });
    el.addEventListener("click", function (ev) {
      ev.stopPropagation();
      if (Date.now() - handledAt < 700) return;
      fn();
    });
  }

  function destroyOverlayDom() {
    alignOpen = false;
    legendOpen = false;
    if (videoEl) { videoEl.remove(); videoEl = null; }
    if (hudEl) { hudEl.remove(); hudEl = null; }
    headingEl = statusEl = noticeEl = fadeInput = fadeValEl = nudgeInput = nudgeValEl = null;
  }

  function enter() {
    if (isActive || !map) return;

    // Request iOS motion permission synchronously inside the user gesture before anything async.
    var orientPermPromise = null;
    if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
      try { orientPermPromise = DeviceOrientationEvent.requestPermission(); } catch (e) {}
    }

    // Close conflicting tools and sheets cleanly.
    if (hooks && hooks.closeFeaturePopup) hooks.closeFeaturePopup();
    if (hooks && hooks.clearSel) hooks.clearSel();
    if (window.atlasSketch && window.atlasSketch.active && window.atlasSketch.active()) window.atlasSketch.setOn(false);
    if (window.atlasMeasure && window.atlasMeasure.active && window.atlasMeasure.active()) window.atlasMeasure.setOn(false);
    if (window.atlasProfile && window.atlasProfile.active && window.atlasProfile.active()) window.atlasProfile.setOn(false);
    if (window.atlasCompare && window.atlasCompare.active && window.atlasCompare.active()) window.atlasCompare.setOn(false);
    if (hooks && hooks.setPanel) hooks.setPanel(false);
    if (hooks && hooks.setLegend) hooks.setLegend(false);

    isActive = true;
    cameraError = "";
    gpsError = "";
    orientError = "";
    hasHeading = false;
    hasOrient = false;
    nudgeDeg = 0;
    overlayOpacity = AR_DEFAULT_OPACITY;

    // Seed position from current map center until GPS lock arrives.
    var c = map.getCenter();
    userPos = { lng: c.lng, lat: c.lat, alt: null, accuracy: null, fromGps: false };
    smoothHeading = normDeg(map.getBearing());
    rawHeading = smoothHeading;
    smoothPitch = 82;
    rawPitch = 82;

    if (btn) btn.setAttribute("aria-pressed", "true");
    document.body.classList.add("ar-on");
    setCanvasOpacity(overlayOpacity);

    buildOverlayDom();
    bindDragAlign();
    configureMapForAr();
    prepareGeologyForAr();
    try { map.resize(); } catch (e) {}

    updateHudReadout();
    scheduleCameraUpdate();

    resizeBound = function () {
      if (!isActive || !map) return;
      try {
        if (typeof map.setVerticalFieldOfView === "function") {
          map.setVerticalFieldOfView(window.innerHeight >= window.innerWidth ? 60 : 45);
        }
        map.resize();
      } catch (e) {}
      scheduleCameraUpdate();
    };
    window.addEventListener("resize", resizeBound);

    keyBound = function (ev) {
      if (ev.key === "Escape") exit();
    };
    window.addEventListener("keydown", keyBound);

    startCamera();
    startSensors(orientPermPromise);
  }

  function exit() {
    if (!isActive) return;
    isActive = false;
    stopCameraAndSensors();
    unbindDragAlign();
    if (hooks && hooks.closeFeaturePopup) hooks.closeFeaturePopup();
    if (hooks && hooks.clearSel) hooks.clearSel();
    destroyOverlayDom();
    restoreCamLayers();
    boostToken++;
    restoreBoost();
    if (tempGeoAdded && hooks && hooks.tempOverlay) {
      try { hooks.tempOverlay.hide(GEO_ID); } catch (e) {}
    }
    tempGeoAdded = false;
    document.body.classList.remove("ar-on");
    document.documentElement.style.removeProperty("--ar-opacity");
    if (btn) btn.setAttribute("aria-pressed", "false");
    restoreMapFromAr();
  }

  function syncLabels() {
    if (btn) {
      btn.setAttribute("aria-label", t("tool.ar"));
      btn.title = t("tool.ar");
    }
  }

  function init(h) {
    hooks = h || {};
    map = hooks.map;
    if (!map) return;

    btn = document.createElement("button");
    btn.type = "button";
    btn.id = "ar-btn";
    btn.className = "measure-btn topview-btn ar-btn";
    btn.setAttribute("aria-pressed", "false");
    btn.setAttribute("aria-label", t("tool.ar"));
    btn.title = t("tool.ar");
    btn.innerHTML = ICON_AR;
    btn.addEventListener("click", function () {
      if (isActive) exit();
      else enter();
    });

    // Place in bottom-left column (.north-tools) between location (#gps-btn) and 3D globe (#globe-toggle).
    var left = document.querySelector(".north-tools");
    var globeBtn = document.getElementById("globe-toggle");
    if (left && globeBtn) left.insertBefore(btn, globeBtn);
    else if (left) left.appendChild(btn);

    if (window.atlasI18n && window.atlasI18n.onChange) {
      window.atlasI18n.onChange(syncLabels);
    }
  }

  window.atlasAr = {
    init: init,
    active: function () { return isActive; },
    enter: enter,
    exit: exit
  };
})();
