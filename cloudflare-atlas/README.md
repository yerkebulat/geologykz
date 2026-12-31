# kzgeology on Cloudflare Workers

One app, two Workers, same code:

- `kzgeology-public`: public site, no login, no paleogeographic / palinspastic reconstruction maps
- `kzgeology-atlas-app`: same app behind the existing password cookie, including those paleo maps

Processed map layers and 1:200,000 PMTiles live in the private R2 bucket `kzgeology-atlas-tiles`. They are not in this repository. Raw TIFF, KMZ and PDF originals are not served.

R2 key prefixes:

- `public/`: public `maps.json` and non-paleo layers
- `paleo/`: atlas-only paleo layers
- `atlas/maps.json`: full atlas catalog
- `200k/`: PMTiles

The `public/` folder in this repo is the site shell only (HTML, CSS, JS, fonts). A CI deploy from git does not need any local data files.

## Deploy

From this folder, after `npm install`:

```bash
npx wrangler deploy
npx wrangler deploy --env atlas
```

The first command updates `kzgeology-public`. The second updates `kzgeology-atlas-app`. Both read layers from R2, so they work from a clean checkout.

Workers Builds should use this `cloudflare-atlas` folder as the root, on the `main` branch:

- Public hook: `npx wrangler deploy`
- Atlas hook (a separate Workers Builds connection on `kzgeology-atlas-app`): `npx wrangler deploy --env atlas`

Do not use `--env atlas` on the public hook. Secrets stay in the dashboard, never in the repo.

To replace processed layers (not part of a normal deploy):

```bash
PUBLIC_ROOT=/path/to/public-assets ATLAS_ROOT=/path/to/atlas-assets node scripts/upload-data.mjs
```

To set the atlas password hash once:

```bash
printf '%s' "$ATLAS_PASSWORD_HASH" | npx wrangler secret put ATLAS_PASSWORD_HASH --env atlas
```

## Credits

Each map should show a short source line in the legend. A site note asks rights holders who object to contact us so the map can be removed. The 1:1,500,000 lithology, faults and deposits layer is credited to Prof. Bespalov. 1:200,000 sheets are Gosgeolkarta scans from Mail.ru and geokniga.org.

## Logins and roles

Atlas logins are per person (name and password). Roles: admin, moderator, downloader. Users, their PBKDF2 hashes and the download log live in the R2 bucket under `users/` (never served). The panel is at `/account` for all roles (downloaders see only Downloads) and the sign-in page is at `/login`. Old `/__admin` and `/__obs/admin` page links redirect to `/account` with 301; the `/__admin/users...` API paths are unchanged. Admins manage users in the Users tab of `/account`. The old shared password (`ATLAS_PASSWORD_HASH`) is disabled and no longer signs in.


## Downloads page

`/account` Downloads (admin, moderator, downloader) lists files from `GET /__obs/files`, built on each request by `src/downloads.js` from R2 and `atlas/maps.json`. No code change is needed to add a file:

- Raster: upload a `.pmtiles` to `200k/`, `geo/` or `usgs/`. If `atlas/maps.json` references it (`/tiles/...`), it shows in that map's group with its title. Otherwise the `FILE_GROUPS` name patterns place it (`k500-*` in 1:500,000 sheets, `K-41-IV` style in 1:200,000 sheets), else in Other rasters. Offered as GeoTIFF (built in the browser) or PMTiles.
- Vector: add the `data/*.json(.gz)` layer to `atlas/maps.json`. Offered as GeoJSON.
- Any other file (a real `.tif`, `.pdf`, `.zip`, `.gpkg`): upload to `downloads/<Group name>/<file>`. It shows in that group and is served as is from `/files/<Group name>/<file>` to signed-in users.
- Documents: public PDFs under `docs/` (the `PUBLIC_DOCS` list in `src/index.js`).

Several files download as one zip (split into parts of about 500 MB). Each download is logged under `users/dl/`.

## Digitized geology 1:200k (beta)

View-only vector layer on the signed-in atlas (atlas.kzgeology.com), under Geology in the layers panel. It shows digitized 1:200,000 sheets whose reader backend is `manual` and whose uniform-point score is at least 90. Polygons use the sheet legend colors, contacts are thin lines and faults are red. Clicking a polygon shows its unit code, age, suite and sheet.

The tiles live in R2 under `digitized/`:

- `digitized/manifest.json`: current version, tile URL and sheet list (served `private, no-cache`)
- `digitized/digitized200k-<version>.pmtiles`: versioned vector tiles (immutable)

The Worker serves `digitized/*` only on the atlas, only to signed-in users, and only as bounded byte ranges, so the archive cannot be pulled as one file. The public site gets 404. The Downloads page does not list this prefix.

Refresh (non-interactive, idempotent, safe to run any time):

```bash
python3 tools/build-digitized-layer.py
```

It reads `/workspace/tomo/audit/digitize-pipeline/outputs` (override with `DIGITIZE_OUTPUTS`), never writes there, rebuilds the tiles, and uploads only when the qualifying sheets or their content changed. Otherwise it prints that nothing changed and exits 0. A lock skips overlapping runs. `--dry-run` builds without uploading, `--force` uploads even if unchanged. Needs `tippecanoe` and one R2 credential: `CLOUDFLARE_API_TOKEN`, a logged-in wrangler, or `R2_ACCESS_KEY_ID` plus `R2_SECRET_ACCESS_KEY`. The app checks the manifest every 5 minutes while the layer is on, so new sheets appear without a code deploy.
