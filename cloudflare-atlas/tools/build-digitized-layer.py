#!/usr/bin/env python3
"""Rebuild the view-only "Digitized geology 1:200k (beta)" and
"Digitized faults 1:200k (beta)" atlas layers.

Reads digitization outputs (never writes into per-sheet units.geojson), keeps
sheets whose reader backend is manual and uniform-point score >= 90, applies
any manual_corrections.json polygon_overrides, clips each sheet strictly to
its theoretical neatline (sheet_id_to_bounds), absorbs slivers < 0.05 km2,
fills border/interior gaps with interpolated=true, dissolves same-unit
polygons within sheets and across seams, colors by a unified level1_age
palette, extracts contacts only where units differ, flags true broad-age
seam disagreements as dashed seam_mismatches, builds vector tiles with
tippecanoe, and uploads a versioned PMTiles archive + manifest to R2.

Usage:
  python3 tools/build-digitized-layer.py            # build and upload if changed
  python3 tools/build-digitized-layer.py --dry-run  # build only, print summary
  python3 tools/build-digitized-layer.py --force    # upload even if unchanged
  python3 tools/build-digitized-layer.py --no-faults
"""
import argparse
import datetime
import fcntl
import hashlib
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
from collections import defaultdict

from shapely.geometry import box, shape, mapping, LineString, MultiLineString, Polygon, MultiPolygon
from shapely.ops import unary_union, linemerge
from shapely.strtree import STRtree
from shapely.validation import make_valid

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
OUTPUTS = os.environ.get("DIGITIZE_OUTPUTS", "/workspace/tomo/audit/digitize-pipeline/outputs")
WORK = os.environ.get("DIGITIZED_WORK", "/workspace/digitized-layer-state")
BUCKET = os.environ.get("R2_BUCKET", "kzgeology-atlas-tiles")
ACCOUNT = os.environ.get("CLOUDFLARE_ACCOUNT_ID") or os.environ.get("R2_ACCOUNT_ID") or "7f7782b70fdf15f64ae8b7f9bf46b9af"
PREFIX = "digitized/"
MANIFEST_KEY = PREFIX + "manifest.json"
MIN_UNIFORM = 90.0
MIN_CONTACT = 70.0
KEEP_VERSIONS = 3
SLIVER_KM2 = 0.05

ROMAN_MAP = {
    "I": 1, "II": 2, "III": 3, "IV": 4, "V": 5, "VI": 6,
    "VII": 7, "VIII": 8, "IX": 9, "X": 10, "XI": 11, "XII": 12,
    "XIII": 13, "XIV": 14, "XV": 15, "XVI": 16, "XVII": 17, "XVIII": 18,
    "XIX": 19, "XX": 20, "XXI": 21, "XXII": 22, "XXIII": 23, "XXIV": 24,
    "XXV": 25, "XXVI": 26, "XXVII": 27, "XXVIII": 28, "XXIX": 29, "XXX": 30,
    "XXXI": 31, "XXXII": 32, "XXXIII": 33, "XXXIV": 34, "XXXV": 35, "XXXVI": 36,
}

if HERE not in sys.path:
    sys.path.insert(0, HERE)
from geology_palette import (
    AGE_PALETTE,
    UNKNOWN_COLOR,
    parse_two_level_code,
    broad_system,
    broad_systems,
    ages_compatible,
    unified_age_color,
    is_known_age,
    same_lineage,
    is_ancestor,
    ICS_UNIT_COLOR,
)

def log(*a):
    print(*a, flush=True)


def read_json(path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def sheet_id_to_bounds(sheet_id):
    if "_" in sheet_id:
        ids, prefix = [], None
        for x in sheet_id.split("_"):
            m2 = re.match(r"^([A-Z]-[0-9]{1,2})-", x)
            if m2:
                prefix = m2.group(1)
            else:
                x = "%s-%s" % (prefix, x)
            ids.append(x)
        parts = [sheet_id_to_bounds(x) for x in ids]
        return (min(b[0] for b in parts), min(b[1] for b in parts),
                max(b[2] for b in parts), max(b[3] for b in parts))
    m = re.match(r"^([A-Z])-([0-9]{1,2})-([IVX]+)$", sheet_id.strip().upper())
    if not m:
        raise ValueError("Invalid Soviet 1:200k sheet ID: %s" % sheet_id)
    letter, zone_s, roman = m.group(1), m.group(2), m.group(3)
    idx = ROMAN_MAP[roman] - 1
    row, col = idx // 6, idx % 6
    lon_min = (int(zone_s) - 31) * 6.0 + col * 1.0
    lon_max = lon_min + 1.0
    lat_max = (ord(letter) - ord("A") + 1) * 4.0 - row * (2.0 / 3.0)
    lat_min = lat_max - (2.0 / 3.0)
    return (lon_min, lat_min, lon_max, lat_max)



def line_km(ln):
    coords = list(ln.coords)
    tot = 0.0
    for (x1, y1), (x2, y2) in zip(coords, coords[1:]):
        lat = math.radians(0.5 * (y1 + y2))
        dx = (x2 - x1) * 111.320 * math.cos(lat)
        dy = (y2 - y1) * 111.132
        tot += math.hypot(dx, dy)
    return tot


_BEDROCK_SYS = {"K", "J", "T", "P", "C", "D", "S", "O", "CM", "PZ", "PT"}
_CENOZOIC_SYS = {"Q", "N", "PG", "KZ"}
_ADJACENT_PERIODS = {
    ("C", "P"), ("C", "D"), ("D", "S"), ("O", "S"), ("CM", "O"),
    ("CM", "PT"), ("K", "PG"), ("J", "K"), ("J", "T"), ("P", "T"),
}


def seam_harmonize_rule(age_a, age_b):
    """Return (priority, rule_name, max_loser_area_km2) if (age_a, age_b) is a plausible
    edition/generalization difference across a sheet neatline, else None.
    Never reconciles non-adjacent bedrock periods or intrusive contacts."""
    if age_a == "UNKNOWN" and age_b == "UNKNOWN":
        return None
    if age_a == "UNKNOWN" or age_b == "UNKNOWN":
        return (1, "unknown_to_named_neighbor", 1e9)
    if ages_compatible(age_a, age_b):
        # Keep real stage/series differences (e.g. Tournaisian vs Visean). Only a
        # coarser label and a finer label of the same ground may be reconciled.
        if age_a in ICS_UNIT_COLOR and age_b in ICS_UNIT_COLOR and not same_lineage(age_a, age_b):
            return None
        return (2, "same_system_subdivision", 1e9)
    sa, sb = broad_system(age_a), broad_system(age_b)
    pair = tuple(sorted([sa, sb]))
    if sa in _CENOZOIC_SYS and sb in _CENOZOIC_SYS:
        return (3, "cenozoic_cover_adjacent", 2500.0)
    if ("Q" in pair) and (pair[0] in _BEDROCK_SYS or pair[1] in _BEDROCK_SYS):
        return (4, "quaternary_cover_over_bedrock", 500.0)
    if ("N" in pair) and (pair[0] in _BEDROCK_SYS or pair[1] in _BEDROCK_SYS):
        return (5, "neogene_cover_over_bedrock", 400.0)
    if pair in _ADJACENT_PERIODS:
        return (6, "adjacent_stratigraphic_period", 400.0)
    return None


def _load_sheet_scores():
    scores = {}
    bp = os.path.join(OUTPUTS, "blind_audit.json")
    if not os.path.exists(bp):
        return scores
    try:
        data = read_json(bp)
        entries = data.get("sheets") if isinstance(data, dict) and "sheets" in data else data
        if isinstance(entries, dict):
            for sh, info in entries.items():
                if not isinstance(info, dict):
                    continue
                sc = info.get("score")
                if isinstance(sc, (int, float)):
                    scores[sh] = float(sc)
                elif isinstance(sc, str):
                    nums = [float(x) for x in re.findall(r"(\d+(?:\.\d+)?)\s*/\s*10", sc)]
                    if nums:
                        scores[sh] = sum(nums) / len(nums)
    except Exception:
        pass
    return scores


def _build_seam_adjacency(polys):
    """Build cross-sheet seam adjacency list: adj[i] = list of (j, shared_km)."""
    geoms = [it["geom"] for it in polys]
    tree = STRtree(geoms)
    adj = defaultdict(list)
    edges = []
    for i, it_i in enumerate(polys):
        gi = geoms[i]
        for j in tree.query(_bbox_pad(gi, 0.0002)):
            j = int(j)
            if j <= i:
                continue
            it_j = polys[j]
            if it_i["sheet"] == it_j["sheet"]:
                continue
            shared = gi.boundary.intersection(geoms[j].boundary)
            lns = extract_lines(shared)
            if not lns:
                continue
            km = sum(line_km(ln) for ln in lns)
            if km < 0.01:
                continue
            adj[i].append((j, km))
            adj[j].append((i, km))
            edges.append((i, j, km))
    return adj, edges


def _measure_from_edges(polys, edges):
    color_km = 0.0
    broad_km = 0.0
    by_pair = defaultdict(float)
    for i, j, km in edges:
        ai, aj = polys[i]["age"], polys[j]["age"]
        if unified_age_color(ai) == unified_age_color(aj):
            continue
        color_km += km
        if not ages_compatible(ai, aj):
            broad_km += km
        pair = tuple(sorted([broad_system(ai), broad_system(aj)]))
        by_pair["%s<->%s" % pair] += km
    return color_km, broad_km, by_pair


def _harmonize_seams(all_polys, sheet_scores):
    """Greedy, winner-locked, net-reduction seam harmonization for edition/generalization
    differences. Never chains beyond 1 hop from original age and only applies a change
    when it strictly reduces total cross-sheet color-jump km across all of that polygon's
    seam neighbors. Writes WORK/seam_harmonization_report.json."""
    adj, edges = _build_seam_adjacency(all_polys)
    before_color_km, before_broad_km, before_pairs = _measure_from_edges(all_polys, edges)

    orig_ages = [it["age"] for it in all_polys]
    # Build candidate list: (priority, -km, i, j, km, rule_name, max_loser_area)
    cands = []
    for i, j, km in edges:
        if km < 0.05:
            continue
        if unified_age_color(orig_ages[i]) == unified_age_color(orig_ages[j]):
            continue
        res = seam_harmonize_rule(orig_ages[i], orig_ages[j])
        if res is None:
            continue
        prio, rname, max_area = res
        cands.append((prio, -km, i, j, km, rname, max_area))

    cands.sort()

    changed = set()
    locked_winners = set()
    rule_counts = defaultdict(int)
    rule_km = defaultdict(float)

    def jump_km_for(idx, test_age):
        tc = unified_age_color(test_age)
        tot = 0.0
        for nb, skm in adj[idx]:
            if unified_age_color(all_polys[nb]["age"]) != tc:
                tot += skm
        return tot

    for prio, _nkm, i, j, km, rname, max_area in cands:
        cur_i, cur_j = all_polys[i]["age"], all_polys[j]["age"]
        if unified_age_color(cur_i) == unified_age_color(cur_j):
            continue
        # Re-verify compatibility against current ages (no multi-hop drift)
        if seam_harmonize_rule(cur_i, cur_j) is None:
            continue

        # Decide preferred (winner, loser) order
        if rname == "unknown_to_named_neighbor":
            order = [(i, j)] if cur_i != "UNKNOWN" else [(j, i)]
        elif rname == "same_system_subdivision" and cur_i in ICS_UNIT_COLOR and cur_j in ICS_UNIT_COLOR and cur_i != cur_j:
            # Keep the finer ICS unit so stage detail is not lost at the seam.
            order = [(i, j)] if is_ancestor(cur_j, cur_i) else [(j, i)]
        else:
            si = sheet_scores.get(all_polys[i]["sheet"], 8.0)
            sj = sheet_scores.get(all_polys[j]["sheet"], 8.0)
            if abs(si - sj) >= 1.0:
                w, l = (i, j) if si > sj else (j, i)
            else:
                w, l = (i, j) if all_polys[i]["area"] >= all_polys[j]["area"] else (j, i)
            order = [(w, l), (l, w)]

        for w, l in order:
            if l in changed or l in locked_winners:
                continue
            if all_polys[l]["area"] > max_area:
                continue
            target_age = all_polys[w]["age"]
            # Must remain compatible with l's ORIGINAL age (strictly 1-hop)
            if seam_harmonize_rule(orig_ages[l], target_age) is None:
                continue
            old_jkm = jump_km_for(l, all_polys[l]["age"])
            new_jkm = jump_km_for(l, target_age)
            if new_jkm + 0.05 < old_jkm:
                all_polys[l]["orig_age"] = orig_ages[l]
                all_polys[l]["age"] = target_age
                all_polys[l]["harmonized_rule"] = rname
                changed.add(l)
                locked_winners.add(w)
                rule_counts[rname] += 1
                rule_km[rname] += (old_jkm - new_jkm)
                break

    after_color_km, after_broad_km, after_pairs = _measure_from_edges(all_polys, edges)
    harmonized_n = len(changed)
    log("seam harmonization: color-jump seam %.1f km -> %.1f km (%.1f%% reduction); broad-age %.1f km -> %.1f km (%.1f%% reduction); polygons reconciled: %d" % (
        before_color_km, after_color_km,
        (100.0 * (before_color_km - after_color_km) / before_color_km) if before_color_km > 0 else 0.0,
        before_broad_km, after_broad_km,
        (100.0 * (before_broad_km - after_broad_km) / before_broad_km) if before_broad_km > 0 else 0.0,
        harmonized_n
    ))
    for rname in sorted(rule_counts):
        log("  rule %-32s: %4d polygons (%.1f km net reduction)" % (rname, rule_counts[rname], rule_km[rname]))

    try:
        os.makedirs(WORK, exist_ok=True)
        report = {
            "before_color_jump_km": round(before_color_km, 2),
            "after_color_jump_km": round(after_color_km, 2),
            "reduction_pct": round((100.0 * (before_color_km - after_color_km) / before_color_km) if before_color_km > 0 else 0.0, 2),
            "before_broad_mismatch_km": round(before_broad_km, 2),
            "after_broad_mismatch_km": round(after_broad_km, 2),
            "broad_reduction_pct": round((100.0 * (before_broad_km - after_broad_km) / before_broad_km) if before_broad_km > 0 else 0.0, 2),
            "polygons_reconciled": harmonized_n,
            "rules": {k: {"polygons": rule_counts[k], "net_reduction_km": round(rule_km[k], 2)} for k in sorted(rule_counts)},
            "top_before_pairs_km": dict(sorted(before_pairs.items(), key=lambda kv: -kv[1])[:15]),
            "top_after_pairs_km": dict(sorted(after_pairs.items(), key=lambda kv: -kv[1])[:15]),
        }
        with open(os.path.join(WORK, "seam_harmonization_report.json"), "w", encoding="utf-8") as rf:
            json.dump(report, rf, indent=2)
    except Exception as e:
        log("warn: could not write seam_harmonization_report.json:", e)


def poly_area_km2(geom):
    if geom.is_empty:
        return 0.0
    lat = geom.centroid.y
    return geom.area * 111.132 * 111.320 * math.cos(math.radians(lat))


def extract_polys(geom):
    if geom.is_empty:
        return []
    if isinstance(geom, Polygon):
        return [geom]
    if isinstance(geom, MultiPolygon):
        return list(geom.geoms)
    out = []
    if hasattr(geom, "geoms"):
        for g in geom.geoms:
            out.extend(extract_polys(g))
    return out


def extract_lines(geom):
    if geom.is_empty:
        return []
    if isinstance(geom, LineString):
        return [geom] if geom.length > 1e-6 else []
    if isinstance(geom, MultiLineString):
        return [g for g in geom.geoms if g.length > 1e-6]
    out = []
    if hasattr(geom, "geoms"):
        for g in geom.geoms:
            out.extend(extract_lines(g))
    return out


def sheet_dirs():
    out = []
    for name in sorted(os.listdir(OUTPUTS)):
        p = os.path.join(OUTPUTS, name)
        if os.path.isdir(p) and os.path.exists(os.path.join(p, "units.geojson")):
            out.append(name)
    return out


def status_of(sheet, queue):
    backend, uniform, contact = None, None, None
    qc_path = os.path.join(OUTPUTS, sheet, "qc_report.json")
    if os.path.exists(qc_path):
        try:
            qc = read_json(qc_path)
            backend = qc.get("reader_backend") or qc.get("model")
            up = qc.get("uniform_points")
            if isinstance(up, dict) and up.get("accuracy_pct") is not None:
                uniform = float(up["accuracy_pct"])
            cp = qc.get("contact_points_within_100m")
            if isinstance(cp, dict) and cp.get("accuracy_pct") is not None:
                contact = float(cp["accuracy_pct"])
        except Exception:
            pass
    q = (queue.get("sheets") or {}).get(sheet) if queue else None
    if q:
        if backend is None:
            backend = q.get("backend")
        if uniform is None and q.get("uniform_pct") is not None:
            uniform = float(q["uniform_pct"])
        if contact is None and q.get("contact_pct") is not None:
            contact = float(q["contact_pct"])
        if q.get("status") not in (None, "done"):
            return backend, None, None
    return backend, uniform, contact


def qualifying():
    queue = None
    qp = os.path.join(OUTPUTS, "agent_queue.json")
    if os.path.exists(qp):
        try:
            queue = read_json(qp)
        except Exception:
            queue = None
    blind = None
    bp = os.path.join(OUTPUTS, "blind_audit.json")
    if os.path.exists(bp):
        try:
            blind = (read_json(bp) or {}).get("sheets") or {}
        except Exception:
            blind = None
    keep, report = [], []
    for s in sheet_dirs():
        backend, uniform, contact = status_of(s, queue)
        b = blind.get(s) if blind else None
        if b is not None:
            ok = (b.get("status") == "pass")
        else:
            ok = (
                backend == "manual"
                and uniform is not None and uniform >= MIN_UNIFORM
                and contact is not None and contact >= MIN_CONTACT
            )
        report.append((s, backend, uniform, contact, ok))
        if ok:
            keep.append(s)
    return keep, report


def snapshot(paths, tmp):
    out = []
    for p in paths:
        if os.path.exists(p):
            dst = os.path.join(tmp, p.replace("/", "__"))
            shutil.copy2(p, dst)
            out.append(dst)
        else:
            out.append(None)
    return out


def _bbox_pad(g, eps):
    x0, y0, x1, y1 = g.bounds
    return box(x0 - eps, y0 - eps, x1 + eps, y1 + eps)


def _slice_gap_2d(gp, step=0.008):
    """Binary divide-and-conquer split of any gap polygon (including L/U/O-shaped
    Pulkovo border rings) into <= step cells. O(N log(1/step)) instead of O(N/step)."""
    stack = [gp]
    out = []
    while stack:
        p = stack.pop()
        if p.is_empty:
            continue
        x0, y0, x1, y1 = p.bounds
        dx, dy = x1 - x0, y1 - y0
        if dx <= step * 1.4 and dy <= step * 1.4:
            out.append(p)
            continue
        if dx >= dy:
            xm = 0.5 * (x0 + x1)
            a = make_valid(p.intersection(box(x0 - 1e-6, y0 - 1e-6, xm, y1 + 1e-6)))
            b = make_valid(p.intersection(box(xm, y0 - 1e-6, x1 + 1e-6, y1 + 1e-6)))
        else:
            ym = 0.5 * (y0 + y1)
            a = make_valid(p.intersection(box(x0 - 1e-6, y0 - 1e-6, x1 + 1e-6, ym)))
            b = make_valid(p.intersection(box(x0 - 1e-6, ym, x1 + 1e-6, y1 + 1e-6)))
        stack.extend(extract_polys(a))
        stack.extend(extract_polys(b))
    return out

def _prepare_sheet_raw(sid, u_feats, overrides):
    """Clip strictly to neatline, absorb slivers < 0.05 km2 and UNKNOWN patches < 1.0 km2."""
    bounds = sheet_id_to_bounds(sid)
    neat = box(*bounds)
    items = []
    for f in u_feats:
        p = dict(f.get("properties") or {})
        fid = p.get("face_id")
        if fid and fid in overrides:
            ov = overrides[fid]; p["code"] = ov if isinstance(ov, str) else ov.get("code", p.get("code", ""))
        code = str(p.get("code") or "")
        age, suite = parse_two_level_code(code)
        if age == "UNKNOWN" or suite.startswith("UNK") or (suite.startswith("U") and suite[1:].isdigit()):
            suite = ""
        g = make_valid(shape(f["geometry"])).intersection(neat)
        for poly in extract_polys(g):
            a = poly_area_km2(poly)
            if a < 1e-4:
                continue
            items.append({
                "geom": poly,
                "area": a,
                "code": code,
                "age": age,
                "suite": suite,
                "name": str(p.get("name_ru") or ""),
                "sheet": sid,
                "interpolated": False,
            })

    if not items:
        return [], neat

    # 1. Absorb tiny slivers (< SLIVER_KM2) and small UNKNOWN/SKIP patches (< 1.0 km2)
    keep_items = []
    slivers = []
    for it in items:
        is_sliver = (it["area"] < SLIVER_KM2) or (it["age"] == "UNKNOWN" and it["area"] < 1.0)
        if is_sliver:
            slivers.append(it)
        else:
            keep_items.append(it)

    if slivers and keep_items:
        geoms = [it["geom"] for it in keep_items]
        tree = STRtree(geoms)
        for sl in slivers:
            cands = tree.query(_bbox_pad(sl["geom"], 0.0005))
            best_i, best_len = -1, -1.0
            for ci in cands:
                inter = sl["geom"].boundary.intersection(geoms[ci].boundary)
                l = inter.length if not inter.is_empty else 0.0
                if l > best_len:
                    best_len = l
                    best_i = int(ci)
            if best_i < 0:
                best_i = int(tree.nearest(sl["geom"]))
            geoms[best_i] = make_valid(geoms[best_i].union(sl["geom"]))
            keep_items[best_i]["geom"] = geoms[best_i]
            keep_items[best_i]["area"] += sl["area"]
        flat = []
        for it in keep_items:
            for poly in extract_polys(it["geom"]):
                flat.append({**it, "geom": poly, "area": poly_area_km2(poly)})
        keep_items = flat

    return keep_items, neat


def _fill_sheet_gaps(sid, keep_items, neat, neighbor_trees):
    """Fill border rings and interior holes with 2D-sliced local pieces,
    preferring an own-sheet touching polygon that matches the neighbor sheet's age across a seam
    (smoothly bridging ~150-250 m Pulkovo contact offsets without inventing geology)."""
    if not keep_items:
        return []
    covered = make_valid(unary_union([it["geom"] for it in keep_items]))
    gap_geom = make_valid(neat.difference(covered))
    gap_polys = extract_polys(gap_geom)
    if gap_polys:
        geoms = [it["geom"] for it in keep_items]
        tree = STRtree(geoms)
        sliced_gaps = []
        for gp in gap_polys:
            if poly_area_km2(gp) < 1e-4:
                continue
            sliced_gaps.extend(_slice_gap_2d(gp, step=0.008))

        for gp in sliced_gaps:
            a = poly_area_km2(gp)
            if a < 1e-4:
                continue
            cands = tree.query(_bbox_pad(gp, 0.001))
            scored = []
            for ci in cands:
                ci = int(ci)
                inter = gp.boundary.intersection(geoms[ci].boundary)
                l = inter.length if not inter.is_empty else 0.0
                if l > 0:
                    scored.append((l, ci))
            if not scored:
                best_i = int(tree.nearest(gp))
            else:
                scored.sort(reverse=True)
                best_len, best_i = scored[0]
                # If multiple own-sheet polygons touch this border slice, check if a neighbor sheet
                # across the neatline (within ~250 m) matches one of our touching candidates' age
                if len(scored) > 1 and neighbor_trees:
                    qbox = _bbox_pad(gp, 0.0025)
                    nb_ages = set()
                    for n_tree, n_items in neighbor_trees:
                        for ni in n_tree.query(qbox):
                            nb_age = n_items[int(ni)]["age"]
                            if nb_age and nb_age != "UNKNOWN":
                                nb_ages.add(nb_age)
                    if nb_ages and keep_items[best_i]["age"] not in nb_ages:
                        for l, ci in scored[1:]:
                            if l >= 0.25 * best_len and keep_items[ci]["age"] in nb_ages:
                                best_i = ci
                                break
            src = keep_items[best_i]
            keep_items.append({
                "geom": gp,
                "area": a,
                "code": src["code"],
                "age": src["age"],
                "suite": src["suite"],
                "name": src["name"],
                "sheet": sid,
                "interpolated": True,
            })

    # Dissolve adjacent polygons with same (code, age, suite) within sheet
    # (merges Pulkovo border-gap extensions seamlessly into their parent polygon)
    groups = defaultdict(list)
    for it in keep_items:
        groups[(it["code"], it["age"], it["suite"], it["name"], it["sheet"])].append(it)

    dissolved = []
    for (code, age, suite, name, sheet), ilist in groups.items():
        merged = make_valid(unary_union([x["geom"] for x in ilist]))
        all_interp = all(x["interpolated"] for x in ilist)
        for poly in extract_polys(merged):
            a = poly_area_km2(poly)
            if a < 1e-4:
                continue
            dissolved.append({
                "geom": poly,
                "area": a,
                "code": code,
                "age": age,
                "suite": suite,
                "name": name,
                "sheet": sheet,
                "interpolated": all_interp,
            })
    return dissolved



def _dist_m(lon1, lat1, lon2, lat2):
    latm = math.radians(0.5 * (lat1 + lat2))
    return math.hypot((lon2 - lon1) * 111320.0 * math.cos(latm), (lat2 - lat1) * 110574.0)


def _end_vec_m(coords, at_end):
    if len(coords) < 2:
        return (1.0, 0.0)
    if at_end:
        p1, p0 = coords[-1], coords[max(0, len(coords) - 4)]
    else:
        p1, p0 = coords[0], coords[min(len(coords) - 1, 3)]
    latm = math.radians(0.5 * (p0[1] + p1[1]))
    dx = (p1[0] - p0[0]) * 111320.0 * math.cos(latm)
    dy = (p1[1] - p0[1]) * 110574.0
    n = math.hypot(dx, dy) + 1e-9
    return (dx / n, dy / n)


def _line_len_m(coords):
    return sum(_dist_m(coords[i][0], coords[i][1], coords[i + 1][0], coords[i + 1][1]) for i in range(len(coords) - 1))


def join_seam_faults(faults, sheet_boxes, max_gap_m=300.0, max_ang_deg=24.0):
    # Join faults from adjacent sheets whose endpoints near a neatline match within max_gap_m.
    if len(faults) < 2:
        return faults, 0
    items = []
    for f in faults:
        coords = list(f["geometry"]["coordinates"])
        if len(coords) < 2:
            continue
        lm = _line_len_m(coords)
        kind = f["properties"].get("kind", "")
        sh = f["properties"].get("sheet", "")
        items.append({
            "coords": coords,
            "sheets": {sh} if sh else set(),
            "proven_m": lm if kind != "inferred" else 0.0,
            "total_m": lm,
        })

    # Pre-check which endpoints lie within ~400 m of any sheet neatline
    bounds = [b.bounds for b in sheet_boxes.values()]
    def near_seam(pt):
        lon, lat = pt
        for w, so, e, n in bounds:
            if (w - 0.005) <= lon <= (e + 0.005) and (so - 0.005) <= lat <= (n + 0.005):
                if min(abs(lon - w), abs(lon - e)) <= 0.005 or min(abs(lat - so), abs(lat - n)) <= 0.004:
                    return True
        return False

    cos_min = math.cos(math.radians(max_ang_deg))
    joins = 0
    merged = True
    while merged:
        merged = False
        seam_flags = [(near_seam(it["coords"][0]), near_seam(it["coords"][-1])) for it in items]
        best = None
        best_d = max_gap_m
        for i in range(len(items)):
            if not (seam_flags[i][0] or seam_flags[i][1]):
                continue
            ci = items[i]["coords"]
            for j in range(i + 1, len(items)):
                if not (seam_flags[j][0] or seam_flags[j][1]):
                    continue
                if items[i]["sheets"] & items[j]["sheets"]:
                    continue
                cj = items[j]["coords"]
                for ei, pi_end in ((0, ci[0]), (1, ci[-1])):
                    if not seam_flags[i][ei]:
                        continue
                    for ej, pj_end in ((0, cj[0]), (1, cj[-1])):
                        if not seam_flags[j][ej]:
                            continue
                        if abs(pi_end[0] - pj_end[0]) > 0.006 or abs(pi_end[1] - pj_end[1]) > 0.004:
                            continue
                        d = _dist_m(pi_end[0], pi_end[1], pj_end[0], pj_end[1])
                        if d > best_d or d < 1e-6:
                            continue
                        di = _end_vec_m(ci, ei == 1)
                        dj = _end_vec_m(cj, ej == 1)
                        # Direction alignment between the two cross-seam continuations
                        if (di[0] * (-dj[0]) + di[1] * (-dj[1])) < cos_min:
                            continue
                        best_d = d
                        best = (i, ei, j, ej, d)
        if best is not None:
            i, ei, j, ej, d = best
            ci, cj = items[i]["coords"], items[j]["coords"]
            if ei == 0:
                ci = ci[::-1]
            if ej == 1:
                cj = cj[::-1]
            items[i]["coords"] = ci + cj
            items[i]["sheets"] |= items[j]["sheets"]
            items[i]["proven_m"] += items[j]["proven_m"]
            items[i]["total_m"] += items[j]["total_m"] + d
            items.pop(j)
            joins += 1
            merged = True

    out = []
    for it in items:
        kind = "proven" if (it["proven_m"] / max(1e-6, it["total_m"])) > 0.50 else "inferred"
        out.append({
            "type": "Feature",
            "geometry": {"type": "LineString", "coordinates": it["coords"]},
            "properties": {"sheet": ",".join(sorted(it["sheets"]))[:40], "kind": kind},
        })
    return out, joins

def collect_seamless(keep, tmp, include_faults=True):
    raw_by_sheet = {}
    neat_by_sheet = {}
    raw_trees = {}
    faults = []
    sources = {}

    # Pass 1: load and clean each sheet (sliver absorption)
    for s in keep:
        cu, cf, cmc = snapshot([
            os.path.join(OUTPUTS, s, "units.geojson"),
            os.path.join(OUTPUTS, s, "faults.geojson"),
            os.path.join(OUTPUTS, s, "manual_corrections.json"),
        ], tmp)
        u_feats = read_json(cu)["features"] if cu else []
        overrides = (read_json(cmc).get("polygon_overrides") or {}) if cmc else {}
        items, neat = _prepare_sheet_raw(s, u_feats, overrides)
        raw_by_sheet[s] = items
        neat_by_sheet[s] = neat
        if items:
            raw_trees[s] = STRtree([it["geom"] for it in items])
        sources[s] = "seamless"

        if include_faults and cf:
            for f in read_json(cf)["features"]:
                g = shape(f["geometry"]).intersection(neat)
                for ln in extract_lines(g):
                    p = f.get("properties") or {}
                    faults.append({
                        "type": "Feature",
                        "geometry": mapping(ln),
                        "properties": {"sheet": s, "kind": str(p.get("fault_type") or "")},
                    })

    # Build neighbor map of touching sheets
    neighbors = defaultdict(list)
    for i, sa in enumerate(keep):
        ba = neat_by_sheet[sa]
        for sb in keep[i + 1:]:
            bb = neat_by_sheet[sb]
            inter = ba.boundary.intersection(bb.boundary)
            if any(ln.length > 0.05 for ln in extract_lines(inter)):
                neighbors[sa].append(sb)
                neighbors[sb].append(sa)

    # Pass 2: 2D-sliced neighbor-aware border gap fill + within-sheet dissolve
    all_polys = []
    for s in keep:
        nb_trees = [(raw_trees[nb], raw_by_sheet[nb]) for nb in neighbors[s] if nb in raw_trees]
        sheet_polys = _fill_sheet_gaps(s, list(raw_by_sheet[s]), neat_by_sheet[s], nb_trees)
        all_polys.extend(sheet_polys)

    # Pass 2.5: Harmonize edition/generalization seam color jumps (recorded rules, single pass)
    sheet_scores = _load_sheet_scores()
    _harmonize_seams(all_polys, sheet_scores)

    # Pass 3: Cross-seam dissolve for touching polygons from DIFFERENT sheets sharing the same level1_age
    # (preserves distinct local suites inside a single sheet while erasing fake sheet seams)
    n_all = len(all_polys)
    parent = list(range(n_all))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(x, y):
        rx, ry = find(x), find(y)
        if rx != ry:
            parent[rx] = ry

    all_geoms = [it["geom"] for it in all_polys]
    all_tree = STRtree(all_geoms)
    for i, it_i in enumerate(all_polys):
        if it_i["age"] == "UNKNOWN":
            continue
        gi = all_geoms[i]
        for j in all_tree.query(_bbox_pad(gi, 0.0002)):
            j = int(j)
            if j <= i:
                continue
            it_j = all_polys[j]
            if it_i["sheet"] == it_j["sheet"]:
                continue
            if not (ages_compatible(it_i["age"], it_j["age"]) and unified_age_color(it_i["age"]) == unified_age_color(it_j["age"])):
                continue
            shared = gi.boundary.intersection(all_geoms[j].boundary)
            if any(ln.length > 1e-5 for ln in extract_lines(shared)):
                union(i, j)

    comps = defaultdict(list)
    for i in range(n_all):
        comps[find(i)].append(all_polys[i])

    final_polys = []
    # Keep the corrected attribution of manually verified sheets when joining sheets.
    preserve_sheets = {"M-42-IX", "M-42-X"}
    for s in keep:
        mc_p = os.path.join(OUTPUTS, s, "manual_corrections.json")
        if os.path.exists(mc_p):
            try:
                if read_json(mc_p).get("preserve_attribution"):
                    preserve_sheets.add(s)
            except Exception:
                pass
    groups = []
    for items in comps.values():
        if len(items) > 1 and any(it["sheet"] in preserve_sheets for it in items):
            preserved = defaultdict(list)
            rest = []
            for it in items:
                if it["sheet"] in preserve_sheets:
                    preserved[(it["code"], it["age"], it["suite"], it["name"])].append(it)
                else:
                    rest.append(it)
            for group in preserved.values():
                groups.append((group, None))
            if rest:
                # Neighboring sheets retain the attribution they had before this split.
                groups.append((rest, max(items, key=lambda x: x["area"])))
        else:
            groups.append((items, None))

    for items, preserved_rep in groups:
        if len(items) == 1 and preserved_rep is None:
            final_polys.append(items[0])
            continue
        merged = make_valid(unary_union([it["geom"] for it in items]))
        rep = preserved_rep if preserved_rep is not None else max(items, key=lambda x: x["area"])
        sheets_set = sorted(set(it["sheet"] for it in items))
        sheet_lbl = sheets_set[0] if len(sheets_set) == 1 else ",".join(sheets_set[:3])
        all_interp = all(it["interpolated"] for it in items)
        for poly in extract_polys(merged):
            a = poly_area_km2(poly)
            if a < 1e-4:
                continue
            final_polys.append({
                "geom": poly,
                "area": a,
                "code": rep["code"],
                "age": rep["age"],
                "suite": rep["suite"],
                "name": rep["name"],
                "sheet": sheet_lbl,
                "interpolated": all_interp,
            })

    # Pass 4: Extract contacts ONLY where adjacent units actually differ, and flag broad-age seam disagreements
    geoms = [it["geom"] for it in final_polys]
    tree = STRtree(geoms)
    contact_lines = []
    mismatch_groups = defaultdict(list)
    mismatch_feats = []
    mismatch_log = []

    neat_edges = []
    for i, sa in enumerate(keep):
        ba = neat_by_sheet[sa]
        for sb in keep[i + 1:]:
            bb = neat_by_sheet[sb]
            inter = ba.boundary.intersection(bb.boundary)
            for ln in extract_lines(inter):
                if ln.length > 0.05:
                    neat_edges.append((sa, sb, ln.buffer(0.0004)))

    for i, it_i in enumerate(final_polys):
        gi = geoms[i]
        for j in tree.query(_bbox_pad(gi, 0.0002)):
            j = int(j)
            if j <= i:
                continue
            it_j = final_polys[j]
            if it_i["code"] == it_j["code"] and it_i["age"] == it_j["age"]:
                continue
            shared = gi.boundary.intersection(geoms[j].boundary)
            lines = extract_lines(shared)
            if not lines:
                continue
            for ln in lines:
                on_seam = None
                for sa, sb, ebuf in neat_edges:
                    if ln.within(ebuf) or ln.intersection(ebuf).length > 0.7 * ln.length:
                        on_seam = (sa, sb)
                        break
                if on_seam is not None:
                    if ages_compatible(it_i["age"], it_j["age"]):
                        continue
                    if it_i["age"] != "UNKNOWN" and it_j["age"] != "UNKNOWN":
                        mismatch_groups[(on_seam[0] + "__" + on_seam[1], it_i["age"], it_j["age"], it_i["code"], it_j["code"])].append(ln)
                        continue
                contact_lines.append(ln)

    for (seam_id, age_a, age_b, code_a, code_b), lns in mismatch_groups.items():
        u_m = unary_union(lns)
        merged_m = linemerge(u_m) if isinstance(u_m, MultiLineString) else u_m
        mlines = extract_lines(merged_m)
        tot_deg = sum(l.length for l in mlines)
        if tot_deg < 0.002:
            continue
        for ln in mlines:
            mismatch_feats.append({
                "type": "Feature",
                "geometry": mapping(ln),
                "properties": {"seam": seam_id, "age_a": age_a, "age_b": age_b, "code_a": code_a, "code_b": code_b},
            })
        mismatch_log.append({
            "seam": seam_id, "age_a": age_a, "code_a": code_a,
            "age_b": age_b, "code_b": code_b, "length_deg": round(tot_deg, 5),
        })

    contacts = []
    if contact_lines:
        buckets = defaultdict(list)
        for ln in contact_lines:
            b = ln.bounds
            buckets[(int(math.floor(b[0] * 2)), int(math.floor(b[1] * 2)))].append(ln)
        for b_lns in buckets.values():
            merged_c = linemerge(MultiLineString(b_lns)) if len(b_lns) > 1 else b_lns[0]
            for ln in extract_lines(merged_c):
                contacts.append({
                    "type": "Feature",
                    "geometry": mapping(ln),
                    "properties": {},
                })

    try:
        st_dir = os.path.join(OUTPUTS, "stitched")
        os.makedirs(st_dir, exist_ok=True)
        with open(os.path.join(st_dir, "seam_mismatches.json"), "w", encoding="utf-8") as f:
            json.dump({"count": len(mismatch_log), "mismatches": mismatch_log}, f, indent=2, ensure_ascii=False)
    except Exception as e:
        log("warn: could not write seam_mismatches.json:", e)

    units = []
    for it in final_polys:
        units.append({
            "type": "Feature",
            "geometry": mapping(it["geom"]),
            "properties": {
                "code": it["code"],
                "age": it["age"],
                "suite": it["suite"],
                "name": it["name"],
                "sheet": it["sheet"],
                "color": unified_age_color(it["age"]),
                "interpolated": bool(it["interpolated"]),
            },
        })

    sheet_boxes = neat_by_sheet
    faults, seam_joins = join_seam_faults(faults, sheet_boxes, max_gap_m=300.0, max_ang_deg=24.0)
    print(f'  joined {seam_joins} fault pairs across sheet seams ({len(faults)} final faults)')
    return units, contacts, mismatch_feats, faults, sources


def overview_units(units, keep, step=0.02):
    """Continuous, generalized colored units for zooms below 5."""
    import cv2
    import numpy as np
    import shapely

    geoms = [shape(u["geometry"]) for u in units]
    if not geoms:
        return []
    bounds = shapely.total_bounds(geoms)
    # Limit memory if the digitized area grows.
    width_deg = max(bounds[2] - bounds[0], step)
    height_deg = max(bounds[3] - bounds[1], step)
    step = max(step, math.sqrt(width_deg * height_deg / 6000000.0))
    x0 = (math.floor(bounds[0] / step) - 2) * step
    y1 = (math.ceil(bounds[3] / step) + 2) * step
    w = int(math.ceil((bounds[2] - x0) / step)) + 2
    h = int(math.ceil((y1 - bounds[1]) / step)) + 2

    colors = {}
    unit_colors = [0]
    for u in units:
        c = u["properties"].get("color") or "#d9d9d9"
        unit_colors.append(colors.setdefault(c, len(colors) + 1))
    footprint = unary_union([box(*sheet_id_to_bounds(sid)) for sid in keep])
    shapely.prepare(footprint)
    ids = np.zeros((h, w), dtype=np.int32)
    shift = 4

    def pts(coords):
        a = np.asarray(coords, dtype=np.float64)
        p = np.empty((len(a), 2), dtype=np.float64)
        p[:, 0] = (a[:, 0] - x0) / step - 0.5
        p[:, 1] = (y1 - a[:, 1]) / step - 0.5
        return np.rint(p * (1 << shift)).astype(np.int32)

    order = np.argsort(-shapely.area(geoms), kind="stable")
    for idx in order:
        i = int(idx)
        for p in extract_polys(geoms[i]):
            ext = pts(p.exterior.coords)
            if not p.interiors:
                cv2.fillPoly(ids, [ext], i + 1, lineType=cv2.LINE_8, shift=shift)
                continue
            xs = ext[:, 0] >> shift
            ys = ext[:, 1] >> shift
            a = max(0, int(xs.min()) - 1)
            b = min(w, int(xs.max()) + 2)
            d = max(0, int(ys.min()) - 1)
            e = min(h, int(ys.max()) + 2)
            if b <= a or e <= d:
                continue
            mask = np.zeros((e - d, b - a), dtype=np.uint8)
            off = np.array([a << shift, d << shift], dtype=np.int32)
            cv2.fillPoly(mask, [ext - off], 1, lineType=cv2.LINE_8, shift=shift)
            for ring in p.interiors:
                cv2.fillPoly(mask, [pts(ring.coords) - off], 0, lineType=cv2.LINE_8, shift=shift)
            ids[d:e, a:b][mask.astype(bool)] = i + 1

    color_raster = np.asarray(unit_colors, dtype=np.int32)[ids]
    out = []
    for color, cid in colors.items():
        mask = (color_raster == cid).astype(np.uint8)
        n, labels, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=4)
        if n <= 1:
            continue
        left, top, ww, hh = cv2.boundingRect(mask)
        runs = defaultdict(list)
        for row in range(top, top + hh):
            arr = labels[row, left:left + ww]
            change = np.flatnonzero(np.diff(np.concatenate(([0], arr, [0]))))
            if len(change) < 2:
                continue
            values = arr[change[:-1]]
            for j in np.flatnonzero(values):
                a = int(change[j]) + left
                b = int(change[j + 1]) + left
                runs[int(values[j])].append((a, row, b, row + 1))
        for comp, rs in runs.items():
            a = np.asarray(rs, dtype=np.float64)
            boxes = shapely.box(x0 + a[:, 0] * step, y1 - a[:, 3] * step,
                                x0 + a[:, 2] * step, y1 - a[:, 1] * step)
            merged = shapely.union_all(boxes).simplify(step * 0.65, preserve_topology=True)
            if not footprint.covers(merged):
                merged = merged.intersection(footprint)
            polys = extract_polys(merged)
            if not polys:
                continue
            longest = max(rs, key=lambda r: r[2] - r[0])
            rep = int(ids[longest[1], (longest[0] + longest[2] - 1) // 2]) - 1
            props = dict(units[rep]["properties"])
            props["color"] = color
            geom = polys[0] if len(polys) == 1 else MultiPolygon(polys)
            out.append({"type": "Feature", "geometry": mapping(geom), "properties": props})
    return out


def build_overview(units, faults, keep, tmp):
    ov = overview_units(units, keep)
    up = os.path.join(tmp, "overview_units.geojson")
    fp = os.path.join(tmp, "overview_faults.geojson")
    with open(up, "w") as f:
        json.dump({"type": "FeatureCollection", "features": ov}, f, ensure_ascii=False)
    simple_faults = []
    for fault in faults:
        g = shape(fault["geometry"]).simplify(0.01, preserve_topology=True)
        if not g.is_empty:
            simple_faults.append({"type": "Feature", "geometry": mapping(g), "properties": fault["properties"]})
    with open(fp, "w") as f:
        json.dump({"type": "FeatureCollection", "features": simple_faults}, f, ensure_ascii=False)
    path = os.path.join(tmp, "overview.pmtiles")
    subprocess.run([
        "tippecanoe", "-o", path, "--force",
        "-Z0", "-z4",
        "--no-feature-limit", "--no-tile-size-limit",
        "--detect-shared-borders",
        "--simplification=2",
        "--full-detail=12", "--low-detail=12", "--minimum-detail=12",
        "--no-tiny-polygon-reduction",
        "-L", "units:" + up,
        "-L", "faults:" + fp,
        "--name", "Digitized geology 1:200k",
        "--quiet",
    ], check=True)
    log("overview units: %d (%.2f MB)" % (len(ov), os.path.getsize(path) / 1e6))
    return path


def content_hash(keep, units, contacts, mismatches, faults):
    h = hashlib.sha256()
    h.update(b"v5-low-zoom-overview")
    h.update(json.dumps(keep).encode())
    h.update(json.dumps(units, sort_keys=True, separators=(",", ":")).encode())
    h.update(json.dumps(contacts, sort_keys=True, separators=(",", ":")).encode())
    h.update(json.dumps(mismatches, sort_keys=True, separators=(",", ":")).encode())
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
        import boto3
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


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dry-run", action="store_true", help="build locally, do not upload")
    ap.add_argument("--force", action="store_true", help="upload even if nothing changed")
    ap.add_argument("--emit-manifest", help="dry run: also write the manifest that would be uploaded here")
    ap.add_argument("--no-faults", action="store_true", help="omit faults from the built layer (also via DIGITIZED_NO_FAULTS=1)")
    ap.add_argument("--dump-dir", help="optional: save built GeoJSONs here for QC inspection")
    args = ap.parse_args()

    os.makedirs(WORK, exist_ok=True)
    lock = open(os.path.join(WORK, "lock"), "w")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        log("another refresh is running, skipping")
        return 0

    keep, report = qualifying()
    for s, backend, uniform, contact, ok in report:
        log("%-10s backend=%-7s uniform=%-6s contact=%-6s %s" % (s, backend, uniform, contact, "INCLUDE" if ok else "skip"))
    if not keep:
        log("no qualifying sheets, nothing to do")
        return 0

    no_faults = args.no_faults or os.environ.get("DIGITIZED_NO_FAULTS") in ("1", "true", "yes")
    with tempfile.TemporaryDirectory(dir=WORK) as tmp:
        units, contacts, mismatches, faults, sources = collect_seamless(keep, tmp, include_faults=not no_faults)
        n_interp = sum(1 for u in units if u["properties"].get("interpolated"))
        digest = content_hash(keep, units, contacts, mismatches, faults)
        version = digest[:12]
        log("sheets (%d): %s" % (len(keep), ", ".join(keep)))
        log("units: %d (interpolated: %d)  contacts: %d  seam_mismatches: %d  faults: %d  version: %s" % (
            len(units), n_interp, len(contacts), len(mismatches), len(faults), version
        ))

        if args.dump_dir:
            os.makedirs(args.dump_dir, exist_ok=True)
            json.dump({"type": "FeatureCollection", "features": units}, open(os.path.join(args.dump_dir, "units.geojson"), "w"), ensure_ascii=False)
            json.dump({"type": "FeatureCollection", "features": contacts}, open(os.path.join(args.dump_dir, "contacts.geojson"), "w"), ensure_ascii=False)
            json.dump({"type": "FeatureCollection", "features": mismatches}, open(os.path.join(args.dump_dir, "seam_mismatches.geojson"), "w"), ensure_ascii=False)
            json.dump({"type": "FeatureCollection", "features": faults}, open(os.path.join(args.dump_dir, "faults.geojson"), "w"), ensure_ascii=False)

        r2 = None if args.dry_run else R2()
        remote = None
        if r2 is not None:
            if r2.mode is None:
                log("ERROR: no R2 credentials found")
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
        cp = os.path.join(tmp, "contacts.geojson")
        smp = os.path.join(tmp, "seam_mismatches.geojson")
        fp = os.path.join(tmp, "faults.geojson")
        json.dump({"type": "FeatureCollection", "features": units}, open(up, "w"), ensure_ascii=False)
        json.dump({"type": "FeatureCollection", "features": contacts}, open(cp, "w"), ensure_ascii=False)
        json.dump({"type": "FeatureCollection", "features": mismatches}, open(smp, "w"), ensure_ascii=False)
        json.dump({"type": "FeatureCollection", "features": faults}, open(fp, "w"), ensure_ascii=False)
        out = os.path.join(WORK, "digitized200k-%s.pmtiles" % version)
        detail = os.path.join(tmp, "detail.pmtiles")
        cmd = [
            "tippecanoe", "-o", detail, "--force",
            "-Z5", "-z13",
            "--no-feature-limit", "--no-tile-size-limit",
            "--detect-shared-borders", "--coalesce-smallest-as-needed",
            "--simplification=4",
            "--no-tiny-polygon-reduction-at-maximum-zoom",
            "-L", "units:" + up,
            "-L", "contacts:" + cp,
            "-L", "seam_mismatches:" + smp,
            "-L", "faults:" + fp,
            "--name", "Digitized geology 1:200k",
            "--quiet",
        ]
        subprocess.run(cmd, check=True)
        overview = build_overview(units, faults, keep, tmp)
        combined = os.path.join(tmp, "combined.pmtiles")
        subprocess.run(["pmtiles", "merge", "-q", detail, overview, combined], check=True)
        metadata_path = os.path.join(tmp, "metadata.json")
        metadata = json.loads(subprocess.run(
            ["pmtiles", "show", combined, "--metadata"], check=True, capture_output=True, text=True
        ).stdout)
        for layer in metadata.get("vector_layers", []):
            if layer.get("id") in ("units", "faults"):
                layer["minzoom"] = 0
        with open(metadata_path, "w") as f:
            json.dump(metadata, f)
        subprocess.run(["pmtiles", "edit", "-q", combined, "--metadata", metadata_path], check=True)
        shutil.move(combined, out)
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
            "contacts": len(contacts),
            "seam_mismatches": len(mismatches),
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
