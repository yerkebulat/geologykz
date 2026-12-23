/* Phone AR camera view: drapes active surface geology layers on 3D terrain
   over the live rear camera feed using GPS and device orientation.
   Crust layers are excluded so underground structure is not draped on hills.
   Cookie-free. */
(function () {
  "use strict";

  var DEM_SRC = "atlas-dem";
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
  var overlayOpacity = 0.65;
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

  function setCanvasOpacity(v) {
    overlayOpacity = clamp(v, 0, 1);
    document.documentElement.style.setProperty("--ar-opacity", String(overlayOpacity));
    if (fadeValEl) fadeValEl.textContent = Math.round(overlayOpacity * 100) + "%";
  }

  function setNudge(deg) {
    nudgeDeg = clamp(Math.round(deg), -180, 180);
    if (nudgeInput) nudgeInput.value = String(nudgeDeg);
    if (nudgeValEl) nudgeValEl.textContent = (nudgeDeg > 0 ? "+" : "") + nudgeDeg + "\u00b0";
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
      } else if (isVis && id !== "kz-border" && id.indexOf("atlas-sel-") !== 0) {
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
      '<div class="ar-dock">' +
        '<div class="ar-row">' +
          '<label class="ar-lbl" for="ar-fade">' + t("ar.overlay") + "</label>" +
          '<input id="ar-fade" class="ar-range" type="range" min="0" max="100" step="1" value="' + Math.round(overlayOpacity * 100) + '">' +
          '<span class="ar-val" id="ar-fade-val">' + Math.round(overlayOpacity * 100) + "%</span>" +
        "</div>" +
        '<div class="ar-row ar-nudge-row">' +
          '<label class="ar-lbl" for="ar-nudge">' + t("ar.nudge") + "</label>" +
          '<button type="button" class="ar-step" data-step="-5" aria-label="-5 deg">-5</button>' +
          '<button type="button" class="ar-step" data-step="-1" aria-label="-1 deg">-1</button>' +
          '<input id="ar-nudge" class="ar-range" type="range" min="-180" max="180" step="1" value="0">' +
          '<button type="button" class="ar-step" data-step="1" aria-label="+1 deg">+1</button>' +
          '<button type="button" class="ar-step" data-step="5" aria-label="+5 deg">+5</button>' +
          '<button type="button" class="ar-val ar-nudge-reset" id="ar-nudge-val" title="' + t("ar.resetNudge") + '">0\u00b0</button>' +
        "</div>" +
      "</div>";

    wrap.appendChild(hudEl);

    headingEl = hudEl.querySelector("#ar-heading");
    statusEl = hudEl.querySelector("#ar-status");
    noticeEl = hudEl.querySelector("#ar-notice");
    fadeInput = hudEl.querySelector("#ar-fade");
    fadeValEl = hudEl.querySelector("#ar-fade-val");
    nudgeInput = hudEl.querySelector("#ar-nudge");
    nudgeValEl = hudEl.querySelector("#ar-nudge-val");

    hudEl.querySelector("#ar-exit").addEventListener("click", function () { exit(); });
    fadeInput.addEventListener("input", function () {
      setCanvasOpacity(Number(fadeInput.value) / 100);
    });
    nudgeInput.addEventListener("input", function () {
      setNudge(Number(nudgeInput.value));
    });
    nudgeValEl.addEventListener("click", function () { setNudge(0); });
    hudEl.querySelectorAll(".ar-step").forEach(function (b) {
      b.addEventListener("click", function () {
        setNudge(nudgeDeg + Number(b.getAttribute("data-step")));
      });
    });
  }

  function destroyOverlayDom() {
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
    configureMapForAr();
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
    if (hooks && hooks.closeFeaturePopup) hooks.closeFeaturePopup();
    if (hooks && hooks.clearSel) hooks.clearSel();
    destroyOverlayDom();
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
