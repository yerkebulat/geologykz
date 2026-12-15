/* Downloads catalog for the atlas Downloads page, built from data on every request.

   Rules (no per-map code):
   - Rasters: every *.pmtiles in the tile folders below. A file referenced by atlas/maps.json
     goes in that map's group with its title. Otherwise the first matching FILE_GROUPS pattern
     decides the group, else "Other rasters". Sheet names come from the SHEET_CATALOGS lists.
     Offered as GeoTIFF (built in the browser) or PMTiles.
   - Vectors: every data/*.json(.gz) or *.geojson file referenced by atlas/maps.json, in its group.
     Offered as GeoJSON.
   - Extra files: anything under R2 downloads/<Group>/<file> appears in <Group> as is
     (.tif, .pdf, .zip, .gpkg ...); .pmtiles and .json there follow the raster and vector rules.
   - Documents: the public PDFs under docs/ (served at /docs/).
*/

const TILE_FOLDERS = ["200k/", "geo/", "usgs/"];
const FILE_GROUPS = [
  [/^200k\/[A-Z]-\d{1,2}-[IVXL]+\.pmtiles$/i, "1:200,000 sheets"],
  [/^200k\/k500-[^/]+\.pmtiles$/i, "1:500,000 sheets"],
];
const SHEET_CATALOGS = ["public/data/geo200-pilot/sheets.json", "public/data/geo500/sheets.json"];
const EXTRA_PREFIX = "downloads/";

async function listAll(env, prefix) {
  const out = [];
  let cursor;
  for (let i = 0; i < 20; i++) {
    const l = await env.TILES.list({ prefix, cursor, limit: 1000 });
    for (const o of l.objects) out.push({ key: o.key, size: o.size });
    if (!l.truncated) break;
    cursor = l.cursor;
  }
  return out;
}

async function getJson(env, key) {
  try {
    const o = await env.TILES.get(key);
    return o ? JSON.parse(await o.text()) : null;
  } catch (e) {
    return null;
  }
}

function stripQuery(u) {
  return String(u || "").split("#")[0].split("?")[0].replace(/^\/+/, "");
}
function baseName(p) {
  return String(p).split("/").pop() || "";
}
function stem(p) {
  return baseName(p).replace(/\.gz$/i, "").replace(/\.[^.]+$/, "");
}
export function fileType(path) {
  const p = String(path).toLowerCase();
  if (p.endsWith(".pmtiles")) return "raster";
  if (/\.(geojson|json)(\.gz)?$/.test(p)) return "vector";
  if (/\.tiff?$/.test(p)) return "tiff";
  if (p.endsWith(".pdf")) return "doc";
  return "file";
}
function encPath(p) {
  return String(p).split("/").map(encodeURIComponent).join("/");
}

export async function buildDownloads(env, opts = {}) {
  const publicDocs = opts.publicDocs || new Set();
  const [maps, rasterLists, extra, docs, ...catalogs] = await Promise.all([
    getJson(env, "atlas/maps.json"),
    Promise.all(TILE_FOLDERS.map((p) => listAll(env, p))),
    listAll(env, EXTRA_PREFIX),
    listAll(env, "docs/"),
    ...SHEET_CATALOGS.map((k) => getJson(env, k)),
  ]);
  const sizes = new Map();
  rasterLists.flat().forEach((o) => sizes.set(o.key, o.size));
  const sheetNames = new Map();
  catalogs.forEach((c) => {
    ((c && c.sheets) || []).forEach((s) => {
      if (s && s.id && s.url) sheetNames.set(stripQuery(s.url).replace(/^tiles\//, ""), String(s.id));
    });
  });

  const groups = [];
  const byTitle = new Map();
  const group = (title) => {
    if (!byTitle.has(title)) {
      const g = { title, items: [] };
      byTitle.set(title, g);
      groups.push(g);
    }
    return byTitle.get(title);
  };
  const claimed = new Set();

  // 1. maps.json layers, in catalog order (collected first so their rasters are claimed).
  const mapGroups = ((maps && maps.groups) || []).map((g) => {
    const title = String(g.name || g.title || "Other");
    const items = [];
    for (const m of g.maps || []) {
      const files = Array.isArray(m.files) && m.files.length ? m.files.map((f) => (f && f.file) || f) : [m.file];
      files.forEach((f) => {
        const p = stripQuery(f);
        if (!p) return;
        const name = String(m.title || m.id || stem(p)) + (files.length > 1 ? " (" + stem(p) + ")" : "");
        if (p.startsWith("tiles/") && fileType(p) === "raster") {
          const key = p.slice(6);
          if (!sizes.has(key) || claimed.has(key)) return;
          claimed.add(key);
          items.push({ name, file: baseName(key), url: "/" + p, bytes: sizes.get(key), type: "raster" });
        } else if (p.startsWith("data/") && fileType(p) === "vector") {
          items.push({ name, file: baseName(p), url: "/" + p, bytes: files.length > 1 ? null : Number(m.size) || null, type: "vector" });
        }
      });
    }
    return { title, items };
  });
  const addMapGroup = (mg) => mg.items.forEach((it) => group(mg.title).items.push(it));
  if (mapGroups.length) addMapGroup(mapGroups[0]);

  // 2. Rasters not in maps.json, by file name pattern.
  const rest = [];
  const patterned = [];
  rasterLists.flat().forEach((o) => {
    if (fileType(o.key) !== "raster" || claimed.has(o.key)) return;
    const hit = FILE_GROUPS.find((r) => r[0].test(o.key));
    const item = { name: sheetNames.get(o.key) || stem(o.key), file: baseName(o.key), url: "/tiles/" + o.key, bytes: o.size, type: "raster" };
    if (hit) patterned.push([hit[1], item]);
    else rest.push(item);
  });
  patterned.sort((x, y) => x[1].name.localeCompare(y[1].name, "en", { numeric: true }));
  FILE_GROUPS.forEach((r) => patterned.forEach((p) => { if (p[0] === r[1]) group(r[1]).items.push(p[1]); }));
  mapGroups.slice(1).forEach(addMapGroup);
  rest.forEach((it) => group("Other rasters").items.push(it));

  // 3. Extra files under downloads/<Group>/.
  extra.forEach((o) => {
    const rel = o.key.slice(EXTRA_PREFIX.length);
    if (!rel || rel.endsWith("/")) return;
    const parts = rel.split("/");
    const title = parts.length > 1 ? parts[0] : "Other files";
    group(title).items.push({ name: stem(rel), file: baseName(rel), url: "/files/" + encPath(rel), bytes: o.size, type: fileType(rel) });
  });

  // 4. Public documents.
  docs.forEach((o) => {
    if (!publicDocs.has(o.key)) return;
    group("Documents").items.push({ name: stem(o.key).replace(/_/g, " "), file: baseName(o.key), url: "/" + o.key, bytes: o.size, type: "doc" });
  });

  return { groups: groups.filter((g) => g.items.length) };
}

// /files/<path> serves R2 downloads/<path> to signed-in atlas users.
export function extraKey(path) {
  let rel;
  try {
    rel = decodeURIComponent(path.slice("/files/".length));
  } catch (e) {
    return null;
  }
  if (!rel || rel.includes("..") || rel.startsWith("/") || /[\u0000-\u001f\\]/.test(rel)) return null;
  return EXTRA_PREFIX + rel;
}
