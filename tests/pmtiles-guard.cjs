// Unit check of the public PMTiles bulk-download guard (cloudflare-atlas/src/pmtiles-guard.js).
const path = require("path"), assert = require("assert");
(async () => {
  const g = await import(path.join(__dirname, "../cloudflare-atlas/src/pmtiles-guard.js"));
  const site = { referer: "https://kzgeology.com/", "sec-fetch-site": "same-origin" };
  const req = (method, headers) => new Request("https://kzgeology.com/tiles/200k/K-42-I.pmtiles", { method, headers });
  const blocked = (r) => g.checkPublicPmtiles(r) !== null;

  // Viewer requests pass.
  assert.equal(blocked(req("GET", { ...site, range: "bytes=0-16383" })), false);
  assert.equal(blocked(req("GET", { referer: "https://kzgeology.com/?geo200=1", range: "bytes=2660-4043" })), false);
  assert.equal(blocked(req("GET", { "sec-fetch-site": "same-origin", range: "bytes=100-200" })), false);
  assert.equal(blocked(req("GET", { origin: "https://kzgeology.com", range: "bytes=0-524287" })), false);

  // Full-file, open-ended, suffix, multi-range, oversized and HEAD requests are refused.
  assert.equal(blocked(req("GET", site)), true);
  assert.equal(blocked(req("HEAD", { ...site, range: "bytes=0-16383" })), true);
  assert.equal(blocked(req("GET", { ...site, range: "bytes=0-" })), true);
  assert.equal(blocked(req("GET", { ...site, range: "bytes=-500" })), true);
  assert.equal(blocked(req("GET", { ...site, range: "bytes=0-100,200-300" })), true);
  assert.equal(blocked(req("GET", { ...site, range: "bytes=0-524288" })), true);
  assert.equal(blocked(req("GET", { ...site, range: "bytes=0-5000000" })), true);

  // Bare script requests without site context are refused even with a valid range.
  assert.equal(blocked(req("GET", { range: "bytes=0-16383" })), true);
  assert.equal(blocked(req("GET", { referer: "https://example.com/", range: "bytes=0-16383" })), true);
  assert.equal(blocked(req("GET", { referer: "https://kzgeology.com.evil.example/", range: "bytes=0-16383" })), true);

  const res = g.checkPublicPmtiles(req("GET", site));
  assert.equal(res.status, 403);
  assert.equal(res.headers.get("content-type"), "text/plain; charset=utf-8");
  assert.equal(res.headers.get("x-robots-tag"), "noindex, noarchive");
  const body = await res.text();
  assert.ok(body.startsWith("Bulk or automated downloading of map archives is not permitted on kzgeology.com."));
  assert.ok(!body.includes("\u2014"));
  console.log("PASS pmtiles guard");
})().catch((e) => { console.error(e); process.exit(1); });
