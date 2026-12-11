/* PMTiles raster -> georeferenced GeoTIFF (EPSG:3857), in the browser.
   RGBA, 8 bit, Deflate + horizontal predictor, strips. Opens in QGIS, GDAL and ArcGIS Pro. */
(function (root) {
  "use strict";
  var R = 6378137, HALF = Math.PI * R;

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

  // opts: { width, height, data (RGBA bytes), originX, originY, res, rowsPerStrip?, onProgress? }
  async function encodeGeoTIFF(opts) {
    var w = opts.width, h = opts.height, src = opts.data, spp = 4;
    var rps = opts.rowsPerStrip || 32;
    var nStrips = Math.ceil(h / rps);
    var strips = [], total = 0;
    var rowBytes = w * spp;
    for (var s = 0; s < nStrips; s++) {
      var y0 = s * rps, rows = Math.min(rps, h - y0);
      var buf = new Uint8Array(rows * rowBytes);
      for (var r = 0; r < rows; r++) {
        var off = (y0 + r) * rowBytes, o = r * rowBytes;
        // horizontal differencing (Predictor 2), per sample
        for (var c = 0; c < spp; c++) buf[o + c] = src[off + c];
        for (var i = spp; i < rowBytes; i++) buf[o + i] = (src[off + i] - src[off + i - spp]) & 255;
      }
      var z = await deflate(buf);
      strips.push(z); total += z.length;
      if (opts.onProgress) opts.onProgress((s + 1) / nStrips);
    }

    var geoKeys = [1, 1, 0, 4, 1024, 0, 1, 1, 1025, 0, 1, 1, 3072, 0, 1, 3857, 3076, 0, 1, 9001];
    // tag, type, count, values  (types: 3 SHORT, 4 LONG, 12 DOUBLE)
    var tags = [
      [256, 4, 1, [w]],
      [257, 4, 1, [h]],
      [258, 3, 4, [8, 8, 8, 8]],
      [259, 3, 1, [8]],
      [262, 3, 1, [2]],
      [273, 4, nStrips, null],
      [277, 3, 1, [spp]],
      [278, 4, 1, [rps]],
      [279, 4, nStrips, strips.map(function (x) { return x.length; })],
      [284, 3, 1, [1]],
      [317, 3, 1, [2]],
      [338, 3, 1, [2]],
      [33550, 12, 3, [opts.res, opts.res, 0]],
      [33922, 12, 6, [0, 0, 0, opts.originX, opts.originY, 0]],
      [34735, 3, geoKeys.length, geoKeys],
    ];
    var tsize = { 3: 2, 4: 4, 12: 8 };
    var dataStart = 8;
    var ifdOff = dataStart + total;
    if (ifdOff % 2) ifdOff++;
    var ifdSize = 2 + tags.length * 12 + 4;
    var extOff = ifdOff + ifdSize;
    var ext = 0;
    tags.forEach(function (t) { var n = tsize[t[1]] * t[2]; if (n > 4) { t.ext = extOff + ext; ext += n + (n % 2); } });
    var size = extOff + ext;
    if (size > 0xFFFFFFFF) throw new Error("TIFF too large");
    var out = new Uint8Array(size), dv = new DataView(out.buffer);
    out[0] = 0x49; out[1] = 0x49; dv.setUint16(2, 42, true); dv.setUint32(4, ifdOff, true);
    var p = dataStart, offsets = [];
    strips.forEach(function (z) { offsets.push(p); out.set(z, p); p += z.length; });
    tags[5][3] = offsets;
    dv.setUint16(ifdOff, tags.length, true);
    tags.forEach(function (t, k) {
      var e = ifdOff + 2 + k * 12;
      dv.setUint16(e, t[0], true); dv.setUint16(e + 2, t[1], true); dv.setUint32(e + 4, t[2], true);
      var at = t.ext != null ? t.ext : e + 8;
      if (t.ext != null) dv.setUint32(e + 8, t.ext, true);
      t[3].forEach(function (v, j) {
        if (t[1] === 3) dv.setUint16(at + j * 2, v, true);
        else if (t[1] === 4) dv.setUint32(at + j * 4, v, true);
        else dv.setFloat64(at + j * 8, v, true);
      });
    });
    dv.setUint32(ifdOff + 2 + tags.length * 12, 0, true);
    return out;
  }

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

  // pm: pmtiles.PMTiles instance. opts: { zoom (default maxZoom), onProgress(fraction, stage) }
  // Returns { bytes (Uint8Array), plan }.
  async function pmtilesToGeoTIFF(pm, opts) {
    opts = opts || {};
    var hdr = await pm.getHeader();
    var z = opts.zoom != null ? Math.min(opts.zoom, hdr.maxZoom) : hdr.maxZoom;
    var bounds = [hdr.minLon, hdr.minLat, hdr.maxLon, hdr.maxLat];
    var prog = opts.onProgress || function () {};
    async function decode(data) {
      var blob = new Blob([data]);
      return await createImageBitmap(blob);
    }
    // Tile size from the center tile.
    var tileSize = 256;
    var probe = plan(bounds, z, 256);
    var first = null;
    for (var ty = probe.ty0; ty <= probe.ty1 && !first; ty++) {
      for (var tx = probe.tx0; tx <= probe.tx1 && !first; tx++) {
        var r = await pm.getZxy(z, tx, ty);
        if (r && r.data) first = await decode(r.data);
      }
    }
    if (!first) throw new Error("No tiles at zoom " + z);
    tileSize = first.width;
    if (first.close) first.close();
    var P = plan(bounds, z, tileSize);
    var canvas = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(P.width, P.height) : Object.assign(document.createElement("canvas"), { width: P.width, height: P.height });
    var ctx = canvas.getContext("2d");
    var list = [];
    for (var y = P.ty0; y <= P.ty1; y++) for (var x = P.tx0; x <= P.tx1; x++) list.push([x, y]);
    var done = 0, idx = 0;
    async function worker() {
      while (idx < list.length) {
        var t = list[idx++];
        var res = await pm.getZxy(P.z, t[0], t[1]);
        if (res && res.data) {
          var bmp = await decode(res.data);
          ctx.drawImage(bmp, t[0] * tileSize - P.px0, t[1] * tileSize - P.py0, tileSize, tileSize);
          if (bmp.close) bmp.close();
        }
        done++;
        prog(0.6 * done / list.length, "tiles");
      }
    }
    var ws = [];
    for (var k = 0; k < 6; k++) ws.push(worker());
    await Promise.all(ws);
    var img = ctx.getImageData(0, 0, P.width, P.height);
    var bytes = await encodeGeoTIFF({
      width: P.width, height: P.height, data: img.data,
      originX: P.originX, originY: P.originY, res: P.res,
      onProgress: function (f) { prog(0.6 + 0.4 * f, "encode"); },
    });
    return { bytes: bytes, plan: P };
  }

  var api = { encodeGeoTIFF: encodeGeoTIFF, pmtilesToGeoTIFF: pmtilesToGeoTIFF, plan: plan };
  root.KZGeoTIFF = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
