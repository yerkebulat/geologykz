/* Minimal ZIP writer (store, no compression) for in-browser batch downloads.
   Entries are Blobs, so large files stay out of the JS heap. No ZIP64: keep parts under 4 GB. */
(function (root) {
  "use strict";
  var TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  async function crc32(blob, signal) {
    var c = 0xFFFFFFFF, reader = blob.stream().getReader();
    for (;;) {
      if (signal && signal.aborted) { reader.cancel(); var e = new Error("Cancelled"); e.name = "AbortError"; throw e; }
      var r = await reader.read();
      if (r.done) break;
      var u = r.value;
      for (var i = 0; i < u.length; i++) c = TABLE[(c ^ u[i]) & 255] ^ (c >>> 8);
    }
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function dosTime(d) {
    return {
      time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
      date: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
    };
  }
  function ZipWriter() { this.parts = []; this.central = []; this.offset = 0; this.count = 0; this.names = {}; }
  ZipWriter.prototype.uniqueName = function (name) {
    var n = name, i = 1;
    while (this.names[n.toLowerCase()]) { var m = /^(.*?)(\.[^.]*)?$/.exec(name); n = m[1] + "-" + (++i) + (m[2] || ""); }
    this.names[n.toLowerCase()] = 1;
    return n;
  };
  ZipWriter.prototype.add = async function (name, blob, signal) {
    var crc = await crc32(blob, signal), size = blob.size, t = dosTime(new Date());
    name = this.uniqueName(name);
    var nameBytes = new TextEncoder().encode(name);
    var lh = new Uint8Array(30 + nameBytes.length), v = new DataView(lh.buffer);
    v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true); v.setUint16(8, 0, true);
    v.setUint16(10, t.time, true); v.setUint16(12, t.date, true); v.setUint32(14, crc, true);
    v.setUint32(18, size, true); v.setUint32(22, size, true); v.setUint16(26, nameBytes.length, true); v.setUint16(28, 0, true);
    lh.set(nameBytes, 30);
    var ch = new Uint8Array(46 + nameBytes.length), cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true); cv.setUint16(12, t.time, true); cv.setUint16(14, t.date, true); cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true); cv.setUint32(24, size, true); cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, this.offset, true); ch.set(nameBytes, 46);
    this.parts.push(lh, blob);
    this.central.push(ch);
    this.offset += lh.length + size;
    this.count++;
  };
  ZipWriter.prototype.size = function () { return this.offset; };
  ZipWriter.prototype.finish = function () {
    var cdSize = 0;
    this.central.forEach(function (c) { cdSize += c.length; });
    var end = new Uint8Array(22), v = new DataView(end.buffer);
    v.setUint32(0, 0x06054b50, true); v.setUint16(8, this.count, true); v.setUint16(10, this.count, true);
    v.setUint32(12, cdSize, true); v.setUint32(16, this.offset, true);
    return new Blob(this.parts.concat(this.central, [end]), { type: "application/zip" });
  };
  root.KZZip = { ZipWriter: ZipWriter, crc32: crc32 };
})(typeof window !== "undefined" ? window : globalThis);
