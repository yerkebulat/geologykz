/* Minimal zero-dependency PMTiles v3 reader for R2 + AWS Terrarium fallback.
   Serves 15 m Google GEM-15 v1.1 + Copernicus GLO-30 Terrarium PNG tiles over
   Kazakhstan from R2 (dem/kz-gem15.pmtiles), and falls back seamlessly to
   Mapzen/Tilezen AWS Terrarium outside Kazakhstan or outside zoom 6..13. */

const DEM_R2_KEY = "dem/kz-gem15.pmtiles";
const AWS_TERRARIUM = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium";
const DEM_CACHE_TTL = 2592000; // 30 days
const MISSING_TTL_MS = 60_000;
const LEAF_CACHE_MAX = 64;

const TZ_OFFSETS = [
  0, 1, 5, 21, 85, 341, 1365, 5461, 21845, 87381, 349525, 1398101,
  5592405, 22369621, 89478485, 357913941, 1431655765,
];

export function zxyToTileId(z, x, y) {
  if (z < 0 || z > 16) return -1;
  const max = 1 << z;
  if (x < 0 || y < 0 || x >= max || y >= max) return -1;
  if (z === 0) return 0;
  let rx, ry, d = 0;
  let tx = x;
  let ty = y;
  for (let s = max >>> 1; s > 0; s >>>= 1) {
    rx = (tx & s) > 0 ? 1 : 0;
    ry = (ty & s) > 0 ? 1 : 0;
    d += s * s * ((3 * rx) ^ ry);
    if (ry === 0) {
      if (rx === 1) {
        tx = s - 1 - tx;
        ty = s - 1 - ty;
      }
      const tmp = tx;
      tx = ty;
      ty = tmp;
    }
  }
  return TZ_OFFSETS[z] + d;
}

function readU64(view, offset) {
  const lo = view.getUint32(offset, true);
  const hi = view.getUint32(offset + 4, true);
  return hi * 4294967296 + lo;
}

function readVarint(buf, state) {
  let val = 0;
  let shift = 1;
  while (state.p < buf.length) {
    const b = buf[state.p++];
    val += (b & 0x7f) * shift;
    if ((b & 0x80) === 0) return val;
    shift *= 128;
  }
  return val;
}

async function gunzip(bytes) {
  const ds = new DecompressionStream("gzip");
  const writer = ds.writable.getWriter();
  writer.write(bytes);
  writer.close();
  const ab = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(ab);
}

async function parseDirectory(rawBytes, compressed) {
  const buf = compressed ? await gunzip(rawBytes) : rawBytes;
  const st = { p: 0 };
  const n = readVarint(buf, st);
  const entries = new Array(n);
  let lastId = 0;
  for (let i = 0; i < n; i++) {
    lastId += readVarint(buf, st);
    entries[i] = { tileId: lastId, offset: 0, length: 0, runLength: 0 };
  }
  for (let i = 0; i < n; i++) entries[i].runLength = readVarint(buf, st);
  for (let i = 0; i < n; i++) entries[i].length = readVarint(buf, st);
  for (let i = 0; i < n; i++) {
    const tmp = readVarint(buf, st);
    if (tmp === 0 && i > 0) {
      entries[i].offset = entries[i - 1].offset + entries[i - 1].length;
    } else {
      entries[i].offset = tmp - 1;
    }
  }
  return entries;
}

function findEntry(entries, tileId) {
  let lo = 0;
  let hi = entries.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const e = entries[mid];
    if (tileId < e.tileId) {
      hi = mid - 1;
    } else if (e.runLength > 0 && tileId >= e.tileId + e.runLength) {
      lo = mid + 1;
    } else if (e.runLength === 0 && mid + 1 < entries.length && tileId >= entries[mid + 1].tileId) {
      lo = mid + 1;
    } else {
      return e;
    }
  }
  return null;
}

async function readRange(bucket, key, offset, length) {
  const obj = await bucket.get(key, { range: { offset, length } });
  if (!obj) return null;
  return new Uint8Array(await obj.arrayBuffer());
}

let cachedIndex = null;
let missingUntil = 0;
const leafCache = new Map();

async function getIndex(bucket) {
  if (cachedIndex) return cachedIndex;
  if (Date.now() < missingUntil) return null;
  const head = await readRange(bucket, DEM_R2_KEY, 0, 16384);
  if (!head || head.length < 127) {
    missingUntil = Date.now() + MISSING_TTL_MS;
    return null;
  }
  // Check magic "PMTiles" and version 3
  if (head[0] !== 0x50 || head[1] !== 0x4d || head[2] !== 0x54 || head[7] !== 3) {
    missingUntil = Date.now() + MISSING_TTL_MS;
    return null;
  }
  const view = new DataView(head.buffer, head.byteOffset, head.byteLength);
  const rootDirOffset = readU64(view, 8);
  const rootDirLength = readU64(view, 16);
  const leafDirsOffset = readU64(view, 40);
  const tileDataOffset = readU64(view, 56);
  const internalCompression = head[97];
  const minZoom = head[100];
  const maxZoom = head[101];

  let rootBytes;
  if (rootDirOffset + rootDirLength <= head.length) {
    rootBytes = head.subarray(rootDirOffset, rootDirOffset + rootDirLength);
  } else {
    rootBytes = await readRange(bucket, DEM_R2_KEY, rootDirOffset, rootDirLength);
    if (!rootBytes) return null;
  }
  const rootEntries = await parseDirectory(rootBytes, internalCompression === 2);
  cachedIndex = {
    rootEntries,
    leafDirsOffset,
    tileDataOffset,
    internalCompression,
    minZoom,
    maxZoom,
  };
  return cachedIndex;
}

export async function lookupDemTile(bucket, z, x, y) {
  const idx = await getIndex(bucket);
  if (!idx) return null;
  if (z < idx.minZoom || z > idx.maxZoom) return null;
  const tileId = zxyToTileId(z, x, y);
  if (tileId < 0) return null;

  let entries = idx.rootEntries;
  for (let depth = 0; depth < 3; depth++) {
    const e = findEntry(entries, tileId);
    if (!e) return null;
    if (e.runLength > 0) {
      return {
        offset: idx.tileDataOffset + e.offset,
        length: e.length,
      };
    }
    const leafKey = e.offset + ":" + e.length;
    let leaf = leafCache.get(leafKey);
    if (!leaf) {
      const leafBytes = await readRange(bucket, DEM_R2_KEY, idx.leafDirsOffset + e.offset, e.length);
      if (!leafBytes) return null;
      leaf = await parseDirectory(leafBytes, idx.internalCompression === 2);
      if (leafCache.size >= LEAF_CACHE_MAX) {
        const first = leafCache.keys().next().value;
        leafCache.delete(first);
      }
      leafCache.set(leafKey, leaf);
    }
    entries = leaf;
  }
  return null;
}

export async function handleDemTile(request, env, z, x, y, headersOut, ctx) {
  const isHead = request.method === "HEAD";
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const cacheKey = new Request(new URL(request.url).origin + "/tiles/dem/" + z + "/" + x + "/" + y + ".png", { method: "GET" });
  if (cache && !isHead) {
    const hit = await cache.match(cacheKey);
    if (hit) return hit;
  }

  // 1. Try Kazakhstan GEM-15 v1.1 + Copernicus GLO-30 PMTiles in R2
  if (env.TILES && z >= 6 && z <= 13) {
    try {
      const loc = await lookupDemTile(env.TILES, z, x, y);
      if (loc) {
        const obj = await env.TILES.get(DEM_R2_KEY, { range: { offset: loc.offset, length: loc.length } });
        if (obj) {
          const h = new Headers(headersOut);
          h.set("Content-Type", "image/png");
          h.set("Cache-Control", "public, max-age=" + DEM_CACHE_TTL + ", immutable");
          h.set("Content-Length", String(loc.length));
          h.set("X-DEM-Source", "gem15");
          const resp = new Response(isHead ? null : obj.body, { status: 200, headers: h });
          if (cache && !isHead && ctx && ctx.waitUntil) {
            ctx.waitUntil(cache.put(cacheKey, resp.clone()));
          }
          return resp;
        }
      }
    } catch (e) {
      // Fall through cleanly to AWS Terrarium
    }
  }

  // 2. Fallback to AWS Open Data Terrarium (outside Kazakhstan or z < 6 / z > 13)
  const upstream = AWS_TERRARIUM + "/" + z + "/" + x + "/" + y + ".png";
  const res = await fetch(upstream, {
    method: "GET",
    cf: {
      cacheEverything: true,
      cacheTtlByStatus: { "200-299": DEM_CACHE_TTL, "400-599": 300 },
    },
  });
  if (!res.ok) {
    return new Response("Not found", { status: res.status === 404 ? 404 : 502, headers: headersOut });
  }
  const h = new Headers(headersOut);
  h.set("Content-Type", "image/png");
  h.set("Cache-Control", "public, max-age=" + DEM_CACHE_TTL);
  h.set("X-DEM-Source", "aws-terrarium");
  const resp = new Response(isHead ? null : res.body, { status: 200, headers: h });
  if (cache && !isHead && ctx && ctx.waitUntil) {
    ctx.waitUntil(cache.put(cacheKey, resp.clone()));
  }
  return resp;
}
