#!/usr/bin/env python3
"""Rebuild the view-only "Digitized geology 1:200k (beta)" atlas layer.

Reads the digitization outputs (never writes there), keeps sheets whose
reader backend is manual and whose uniform-point score is >= 90, builds
vector tiles with tippecanoe and uploads a versioned PMTiles archive plus a
small manifest to R2 under digitized/. The atlas app reads the manifest, so
new sheets appear without a code deploy.

Non-interactive and idempotent: if the qualifying sheets and their content
are unchanged since the last upload, nothing is uploaded (exit 0).
Safe to call from the digitization loop after every few finished sheets.

Upload credentials (first one found wins):
  CLOUDFLARE_API_TOKEN (+ optional CLOUDFLARE_ACCOUNT_ID) in the environment
  a logged-in wrangler (npx wrangler login)
  R2 S3 keys: R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY (+ optional R2_ACCOUNT_ID)

Usage:
  python3 tools/build-digitized-layer.py            # build and upload if changed
  python3 tools/build-digitized-layer.py --dry-run  # build only, print summary
  python3 tools/build-digitized-layer.py --force    # upload even if unchanged
"""
import argparse
import datetime
import fcntl
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
OUTPUTS = os.environ.get("DIGITIZE_OUTPUTS", "/workspace/tomo/audit/digitize-pipeline/outputs")
WORK = os.environ.get("DIGITIZED_WORK", "/workspace/digitized-layer-state")
BUCKET = os.environ.get("R2_BUCKET", "kzgeology-atlas-tiles")
ACCOUNT = os.environ.get("CLOUDFLARE_ACCOUNT_ID") or os.environ.get("R2_ACCOUNT_ID") or "7f7782b70fdf15f64ae8b7f9bf46b9af"
PREFIX = "digitized/"
MANIFEST_KEY = PREFIX + "manifest.json"
MIN_UNIFORM = 90.0
KEEP_VERSIONS = 3

# Fallback colors by geologic age when a polygon has no stored legend color.
AGE_COLORS = [
    ("Q", "#fef2c0"), ("N", "#ffe619"), ("PG", "#fdb46c"), ("K", "#a6d84a"), ("CR", "#a6d84a"),
    ("J", "#34b2e8"), ("T", "#a376c0"), ("P", "#f04028"), ("C", "#67a599"), ("D", "#cb8c37"),
    ("S", "#b3e1b6"), ("O", "#009270"), ("CM", "#7fa056"), ("PR", "#f7b6a8"), ("AR", "#f0047f"),
]


def log(*a):
    print(*a, flush=True)


def read_json(path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def sheet_dirs():
    out = []
    for name in sorted(os.listdir(OUTPUTS)):
        p = os.path.join(OUTPUTS, name)
        if os.path.isdir(p) and os.path.exists(os.path.join(p, "units.geojson")):
            out.append(name)
    return out


def status_of(sheet, queue):
    """Return (backend, uniform_pct) from qc_report.json, falling back to agent_queue.json."""
    backend, uniform = None, None
    qc_path = os.path.join(OUTPUTS, sheet, "qc_report.json")
    if os.path.exists(qc_path):
        try:
            qc = read_json(qc_path)
            backend = qc.get("reader_backend") or qc.get("model")
            up = qc.get("uniform_points")
            if isinstance(up, dict) and up.get("accuracy_pct") is not None:
                uniform = float(up["accuracy_pct"])
        except Exception:
            pass
    q = (queue.get("sheets") or {}).get(sheet) if queue else None
    if q:
        if backend is None:
            backend = q.get("backend")
        if uniform is None and q.get("uniform_pct") is not None:
            uniform = float(q["uniform_pct"])
        if q.get("status") not in (None, "done"):
            return backend, None
    return backend, uniform


def qualifying():
    queue = None
    qp = os.path.join(OUTPUTS, "agent_queue.json")
    if os.path.exists(qp):
        try:
            queue = read_json(qp)
        except Exception:
            queue = None
    keep, report = [], []
    for s in sheet_dirs():
        backend, uniform = status_of(s, queue)
        ok = backend == "manual" and uniform is not None and uniform >= MIN_UNIFORM
        report.append((s, backend, uniform, ok))
        if ok:
            keep.append(s)
    return keep, report


def fallback_color(age):
    a = (age or "").upper()
    for pre, col in AGE_COLORS:
        if a.startswith(pre):
            return col
    return "#d9d9d9"


def mtime(path):
    try:
        return os.path.getmtime(path)
    except OSError:
        return 0


def snapshot(paths, tmp):
    """Copy inputs so a concurrent pipeline write cannot give a half-written file."""
    out = []
    for p in paths:
        dst = os.path.join(tmp, p.replace("/", "__"))
        shutil.copy2(p, dst)
        out.append(dst)
    return out


def collect(keep, tmp):
    st_units = os.path.join(OUTPUTS, "stitched", "kazakhstan_units.geojson")
    st_faults = os.path.join(OUTPUTS, "stitched", "kazakhstan_faults.geojson")
    stitched_units, stitched_faults = {}, {}
    if os.path.exists(st_units) and os.path.exists(st_faults):
        newest_sheet = max(mtime(os.path.join(OUTPUTS, s, "units.geojson")) for s in keep) if keep else 0
        if mtime(st_units) >= newest_sheet:
            try:
                cu, cf = snapshot([st_units, st_faults], tmp)
                for f in read_json(cu)["features"]:
                    stitched_units.setdefault(f["properties"].get("sheet_id"), []).append(f)
                for f in read_json(cf)["features"]:
                    stitched_faults.setdefault(f["properties"].get("sheet_id"), []).append(f)
            except Exception as e:
                log("stitched output unreadable, using per-sheet files:", e)
                stitched_units, stitched_faults = {}, {}
    units, faults, sources = [], [], {}
    for s in keep:
        if s in stitched_units:
            u = stitched_units[s]
            fl = stitched_faults.get(s, [])
            sources[s] = "stitched"
        else:
            cu, cf = snapshot([os.path.join(OUTPUTS, s, "units.geojson"), os.path.join(OUTPUTS, s, "faults.geojson")], tmp)
            u = read_json(cu)["features"]
            fl = read_json(cf)["features"] if os.path.exists(cf) else []
            sources[s] = "sheet"
        for f in u:
            p = f.get("properties") or {}
            code = str(p.get("code") or "")
            age = str(p.get("level1_age") or "")
            suite = str(p.get("level2_suite") or "")
            if suite.startswith("UNK"):
                suite = ""
            col = p.get("hex") or fallback_color(age)
            units.append({
                "type": "Feature",
                "geometry": f["geometry"],
                "properties": {
                    "code": code,
                    "age": age,
                    "suite": suite,
                    "name": str(p.get("name_ru") or ""),
                    "sheet": s,
                    "color": col,
                },
            })
        for f in fl:
            p = f.get("properties") or {}
            faults.append({
                "type": "Feature",
                "geometry": f["geometry"],
                "properties": {"sheet": s, "kind": str(p.get("fault_type") or "")},
            })
    return units, faults, sources


def content_hash(keep, units, faults):
    h = hashlib.sha256()
    h.update(json.dumps(keep).encode())
    h.update(json.dumps(units, sort_keys=True, separators=(",", ":")).encode())
    h.update(json.dumps(faults, sort_keys=True, separators=(",", ":")).encode())
    return h.hexdigest()


# ---------- R2 access ----------

class R2:
    def __init__(self):
        self.mode = None
        if os.environ.get("CLOUDFLARE_API_TOKEN"):
            self.mode = "api"
        elif os.environ.get("R2_ACCESS_KEY_ID") and os.environ.get("R2_SECRET_ACCESS_KEY"):
            self.mode = "s3"
        else:
            try:
                r = subprocess.run(["npx", "wrangler", "whoami"], cwd=APP, capture_output=True, text=True, timeout=60)
                if r.returncode == 0 and "not authenticated" not in (r.stdout + r.stderr):
                    self.mode = "wrangler"
            except Exception:
                pass

    def _api(self, method, key, data=None, ctype=None):
        url = "https://api.cloudflare.com/client/v4/accounts/%s/r2/buckets/%s/objects/%s" % (ACCOUNT, BUCKET, key)
        req = urllib.request.Request(url, data=data, method=method)
        req.add_header("Authorization", "Bearer " + os.environ["CLOUDFLARE_API_TOKEN"])
        if ctype:
            req.add_header("Content-Type", ctype)
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                return r.status, r.read()
        except urllib.error.HTTPError as e:
            return e.code, e.read()

    def _s3(self):
        import boto3  # optional
        from botocore.config import Config
        return boto3.client(
            "s3",
            endpoint_url="https://%s.r2.cloudflarestorage.com" % ACCOUNT,
            aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
            aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
            config=Config(signature_version="s3v4"),
            region_name="auto",
        )

    def get(self, key):
        if self.mode == "api":
            st, body = self._api("GET", key)
            return body if st == 200 else None
        if self.mode == "s3":
            try:
                return self._s3().get_object(Bucket=BUCKET, Key=key)["Body"].read()
            except Exception:
                return None
        if self.mode == "wrangler":
            with tempfile.TemporaryDirectory() as d:
                dst = os.path.join(d, "obj")
                r = subprocess.run(["npx", "wrangler", "r2", "object", "get", BUCKET + "/" + key, "--remote", "--file", dst], cwd=APP, capture_output=True)
                if r.returncode == 0 and os.path.exists(dst):
                    return open(dst, "rb").read()
        return None

    def put(self, key, path, ctype):
        if self.mode == "api":
            st, body = self._api("PUT", key, open(path, "rb").read(), ctype)
            if st not in (200, 201):
                raise RuntimeError("upload failed %s: %s" % (st, body[:200]))
            return
        if self.mode == "s3":
            self._s3().upload_file(path, BUCKET, key, ExtraArgs={"ContentType": ctype})
            return
        if self.mode == "wrangler":
            r = subprocess.run(["npx", "wrangler", "r2", "object", "put", BUCKET + "/" + key, "--remote", "--file", path, "--content-type", ctype], cwd=APP, capture_output=True, text=True)
            if r.returncode != 0:
                raise RuntimeError("wrangler upload failed: " + (r.stderr or r.stdout)[-300:])
            return
        raise RuntimeError("no R2 credentials")

    def delete(self, key):
        if self.mode == "api":
            self._api("DELETE", key)
        elif self.mode == "s3":
            self._s3().delete_object(Bucket=BUCKET, Key=key)
        elif self.mode == "wrangler":
            subprocess.run(["npx", "wrangler", "r2", "object", "delete", BUCKET + "/" + key, "--remote"], cwd=APP, capture_output=True)

    def list(self, prefix):
        if self.mode == "api":
            url = "https://api.cloudflare.com/client/v4/accounts/%s/r2/buckets/%s/objects?prefix=%s&per_page=1000" % (ACCOUNT, BUCKET, prefix)
            req = urllib.request.Request(url)
            req.add_header("Authorization", "Bearer " + os.environ["CLOUDFLARE_API_TOKEN"])
            try:
                with urllib.request.urlopen(req, timeout=60) as r:
                    return [o["key"] for o in json.load(r).get("result", [])]
            except Exception:
                return []
        return []


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dry-run", action="store_true", help="build locally, do not upload")
    ap.add_argument("--force", action="store_true", help="upload even if nothing changed")
    ap.add_argument("--emit-manifest", help="dry run: also write the manifest that would be uploaded here")
    args = ap.parse_args()

    os.makedirs(WORK, exist_ok=True)
    lock = open(os.path.join(WORK, "lock"), "w")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        log("another refresh is running, skipping")
        return 0

    keep, report = qualifying()
    for s, backend, uniform, ok in report:
        log("%-10s backend=%-7s uniform=%-6s %s" % (s, backend, uniform, "INCLUDE" if ok else "skip"))
    if not keep:
        log("no qualifying sheets, nothing to do")
        return 0

    with tempfile.TemporaryDirectory(dir=WORK) as tmp:
        units, faults, sources = collect(keep, tmp)
        digest = content_hash(keep, units, faults)
        version = digest[:12]
        log("sheets:", ", ".join("%s (%s)" % (s, sources[s]) for s in keep))
        log("units: %d  faults: %d  version: %s" % (len(units), len(faults), version))

        r2 = None if args.dry_run else R2()
        remote = None
        if r2 is not None:
            if r2.mode is None:
                log("ERROR: no R2 credentials found (set CLOUDFLARE_API_TOKEN, log in with wrangler, or set R2 S3 keys)")
                return 2
            raw = r2.get(MANIFEST_KEY)
            if raw:
                try:
                    remote = json.loads(raw)
                except Exception:
                    remote = None
            if remote and remote.get("hash") == digest and not args.force:
                log("unchanged since last upload (%s), skipping" % remote.get("version"))
                return 0

        up = os.path.join(tmp, "units.geojson")
        fp = os.path.join(tmp, "faults.geojson")
        json.dump({"type": "FeatureCollection", "features": units}, open(up, "w"), ensure_ascii=False)
        json.dump({"type": "FeatureCollection", "features": faults}, open(fp, "w"), ensure_ascii=False)
        out = os.path.join(WORK, "digitized200k-%s.pmtiles" % version)
        cmd = [
            "tippecanoe", "-o", out, "--force",
            "-Z5", "-z13",
            "--no-feature-limit", "--no-tile-size-limit",
            "--detect-shared-borders", "--coalesce-smallest-as-needed",
            "--simplification=4",
            "--no-tiny-polygon-reduction-at-maximum-zoom",
            "-L", "units:" + up, "-L", "faults:" + fp,
            "--name", "Digitized geology 1:200k",
            "--quiet",
        ]
        subprocess.run(cmd, check=True)
        size = os.path.getsize(out)
        log("pmtiles: %s (%.1f MB)" % (out, size / 1e6))

        key = PREFIX + "digitized200k-%s.pmtiles" % version
        old_versions = list((remote or {}).get("versions") or [])
        versions = [version] + [v for v in old_versions if v != version]
        manifest = {
            "version": version,
            "hash": digest,
            "url": "/tiles/" + key,
            "sheets": keep,
            "units": len(units),
            "faults": len(faults),
            "updated": datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=5))).isoformat(timespec="seconds"),
            "versions": versions[:KEEP_VERSIONS],
        }
        mp = os.path.join(WORK, "manifest.json")
        json.dump(manifest, open(mp, "w"), indent=1)
        if args.emit_manifest:
            shutil.copy2(mp, args.emit_manifest)
        if args.dry_run:
            log("dry run, not uploaded")
            return 0
        r2.put(key, out, "application/vnd.pmtiles")
        r2.put(MANIFEST_KEY, mp, "application/json")
        for v in versions[KEEP_VERSIONS:]:
            r2.delete(PREFIX + "digitized200k-%s.pmtiles" % v)
        log("uploaded %s and %s" % (key, MANIFEST_KEY))
    return 0


if __name__ == "__main__":
    sys.exit(main())
