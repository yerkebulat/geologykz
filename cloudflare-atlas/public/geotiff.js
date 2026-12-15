/* PMTiles raster -> georeferenced GeoTIFF (EPSG:3857), in the browser.
   RGBA, 8 bit, Deflate + horizontal predictor, strips. Opens in QGIS, GDAL and ArcGIS Pro.
   Renders one tile row at a time, so country-wide rasters do not need one giant canvas.
   Output is a Blob assembled from compressed strips (no single large buffer). */
(function (root) {
  "use strict";
  var R = 6378137, HALF = Math.PI * R;
  var ROWS_PER_STRIP = 32;

  function lonToPx(lon, world) { return (lon + 180) / 360 * world; }
  function latToPx(lat, world) {
    var s = Math.sin(lat * Math.PI / 180);
    return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * world;
  }

  async function deflate(u8) {
    var cs = new CompressionStream("deflate");
    var stream = new Blob([u8]).stream().pipeThrough(cs);
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  function abortErr() { var e = new Error("Cancelled"); e.name = "AbortError"; return e; }

  // Plan the output raster for bounds at zoom z: tile range, crop window and georeferencing.
  function plan(bounds, z, tileSize) {
    var world = tileSize * Math.pow(2, z);
    var px0 = Math.floor(lonToPx(bounds[0], world)), px1 = Math.ceil(lonToPx(bounds[2], world));
    var py0 = Math.floor(latToPx(bounds[3], world)), py1 = Math.ceil(latToPx(bounds[1], world));
    var res = 2 * HALF / world;
    return {
      z: z, tileSize: tileSize, res: res,
      px0: px0, py0: py0, width: px1 - px0, height: py1 - py0,
      tx0: Math.floor(px0 / tileSize), tx1: Math.floor((px1 - 1) / tileSize),
      ty0: Math.floor(py0 / tileSize), ty1: Math.floor((py1 - 1) / tileSize),
      originX: -HALF + px0 * res, originY: HALF - py0 * res,
    };
  }

  // Predictor 2 (horizontal differencing) on rows of RGBA bytes, then deflate.
  async function packStrip(src, srcOff, rows, rowBytes) {
    var buf = new Uint8Array(rows * rowBytes);
    for (var r = 0; r < rows; r++) {
      var off = srcOff + r * rowBytes, o = r * rowBytes;
      buf[o] = src[off]; buf[o + 1] = src[off + 1]; buf[o + 2] = src[off + 2]; buf[o + 3] = src[off + 3];
      for (var i = 4; i < rowBytes; i++) buf[o + i] = (src[off + i] - src[off + i - 4]) & 255;
    }
    return deflate(buf);
  }

  function tiffWrap(P, strips) {
    var w = P.width, h = P.height, nStrips = strips.length, total = 0;
    strips.forEach(function (z) { total += z.length; });
    var geoKeys = [1, 1, 0, 4, 1024, 0, 1, 1, 1025, 0, 1, 1, 3072, 0, 1, 3857, 3076, 0, 1, 9001];
    var tags = [
      [256, 4, 1, [w]], [257, 4, 1, [h]], [258, 3, 4, [8, 8, 8, 8]], [259, 3, 1, [8]], [262, 3, 1, [2]],
      [273, 4, nStrips, null], [277, 3, 1, [4]], [278, 4, 1, [ROWS_PER_STRIP]],
      [279, 4, nStrips, strips.map(function (x) { return x.length; })],
      [284, 3, 1, [1]], [317, 3, 1, [2]], [338, 3, 1, [2]],
      [33550, 12, 3, [P.res, P.res, 0]],
      [33922, 12, 6, [0, 0, 0, P.originX, P.originY, 0]],
      [34735, 3, geoKeys.length, geoKeys],
    ];
    var tsize = { 3: 2, 4: 4, 12: 8 };
    var ifdOff = 8 + total;
    var pad = ifdOff % 2;
    ifdOff += pad;
    if (ifdOff > 0xFFFFFFF0) throw new Error("TIFF too large");
    var ifdSize = 2 + tags.length * 12 + 4, extOff = ifdOff + ifdSize, ext = 0;
    tags.forEach(function (t) { var n = tsize[t[1]] * t[2]; if (n > 4) { t.ext = extOff + ext; ext += n + (n % 2); } });
    var offsets = [], p = 8;
    strips.forEach(function (z) { offsets.push(p); p += z.length; });
    tags[5][3] = offsets;
    var tail = new Uint8Array(pad + ifdSize + ext), dv = new DataView(tail.buffer), base = ifdOff - pad;
    dv.setUint16(ifdOff - base, tags.length, true);
    tags.forEach(function (t, k) {
      var e = ifdOff - base + 2 + k * 12;
      dv.setUint16(e, t[0], true); dv.setUint16(e + 2, t[1], true); dv.setUint32(e + 4, t[2], true);
      var at = t.ext != null ? t.ext - base : e + 8;
      if (t.ext != null) dv.setUint32(e + 8, t.ext, true);
      t[3].forEach(function (v, j) {
        if (t[1] === 3) dv.setUint16(at + j * 2, v, true);
        else if (t[1] === 4) dv.setUint32(at + j * 4, v, true);
        else dv.setFloat64(at + j * 8, v, true);
      });
    });
    dv.setUint32(ifdOff - base + 2 + tags.length * 12, 0, true);
    var head = new Uint8Array(8), hv = new DataView(head.buffer);
    head[0] = 0x49; head[1] = 0x49; hv.setUint16(2, 42, true); hv.setUint32(4, ifdOff, true);
    return new Blob([head].concat(strips, [tail]), { type: "image/tiff" });
  }

  // pm: pmtiles.PMTiles instance. opts: { zoom (default maxZoom), maxPixels, signal, onProgress(fraction) }
  // Returns { blob, plan }.
  async function pmtilesToGeoTIFF(pm, opts) {
    opts = opts || {};
    var signal = opts.signal;
    var hdr = await pm.getHeader();
    var z = opts.zoom != null ? Math.min(opts.zoom, hdr.maxZoom) : hdr.maxZoom;
    z = Math.max(z, hdr.minZoom);
    var bounds = [hdr.minLon, hdr.minLat, hdr.maxLon, hdr.maxLat];
    var prog = opts.onProgress || function () {};
    function decode(data) { return createImageBitmap(new Blob([data])); }
    // Tile size from the first tile found.
    var first = null, probe = plan(bounds, z, 256);
    var cx = Math.floor((probe.tx0 + probe.tx1) / 2), cy = Math.floor((probe.ty0 + probe.ty1) / 2);
    var tries = [[cx, cy]];
    for (var ty = probe.ty0; ty <= probe.ty1 && tries.length < 64; ty++) for (var tx = probe.tx0; tx <= probe.tx1 && tries.length < 64; tx++) tries.push([tx, ty]);
    for (var q = 0; q < tries.length && !first; q++) {
      var r0 = await pm.getZxy(z, tries[q][0], tries[q][1]);
      if (r0 && r0.data) first = await decode(r0.data);
    }
    if (!first) throw new Error("No tiles at zoom " + z);
    var tileSize = first.width;
    if (first.close) first.close();
    var P = plan(bounds, z, tileSize);
    var maxPx = opts.maxPixels || 400e6;
    while (P.width * P.height > maxPx && z > hdr.minZoom) { z--; P = plan(bounds, z, tileSize); }
    if (P.width > 32000) throw new Error("Raster too wide");
    var W = P.width, H = P.height, rowBytes = W * 4;
    var band = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(W, tileSize) : Object.assign(document.createElement("canvas"), { width: W, height: tileSize });
    var ctx = band.getContext("2d", { willReadFrequently: true });
    var strips = [];
    var carry = new Uint8Array(ROWS_PER_STRIP * rowBytes), carryRows = 0;
    var nRows = P.ty1 - P.ty0 + 1, nCols = P.tx1 - P.tx0 + 1;
    for (var row = P.ty0; row <= P.ty1; row++) {
      if (signal && signal.aborted) throw abortErr();
      ctx.clearRect(0, 0, W, tileSize);
      var cols = [];
      for (var x = P.tx0; x <= P.tx1; x++) cols.push(x);
      var ci = 0;
      var worker = async function () {
        while (ci < cols.length) {
          var tx = cols[ci++];
          if (signal && signal.aborted) return;
          var res = await pm.getZxy(P.z, tx, row);
          if (res && res.data) {
            var bmp = await decode(res.data);
            ctx.drawImage(bmp, tx * tileSize - P.px0, 0, tileSize, tileSize);
            if (bmp.close) bmp.close();
          }
        }
      };
      var ws = [];
      for (var k = 0; k < 6; k++) ws.push(worker());
      await Promise.all(ws);
      if (signal && signal.aborted) throw abortErr();
      // Output rows covered by this tile row.
      var y0 = Math.max(0, row * tileSize - P.py0), y1 = Math.min(H, (row + 1) * tileSize - P.py0);
      var img = ctx.getImageData(0, y0 - (row * tileSize - P.py0), W, y1 - y0).data;
      var have = y1 - y0, used = 0;
      while (used < have) {
        var take = Math.min(ROWS_PER_STRIP - carryRows, have - used);
        carry.set(img.subarray(used * rowBytes, (used + take) * rowBytes), carryRows * rowBytes);
        carryRows += take; used += take;
        if (carryRows === ROWS_PER_STRIP) { strips.push(await packStrip(carry, 0, carryRows, rowBytes)); carryRows = 0; }
      }
      prog((row - P.ty0 + 1) / nRows);
    }
    if (carryRows) strips.push(await packStrip(carry, 0, carryRows, rowBytes));
    void nCols;
    return { blob: tiffWrap(P, strips), plan: P };
  }

  var api = { pmtilesToGeoTIFF: pmtilesToGeoTIFF, plan: plan };
  root.KZGeoTIFF = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
