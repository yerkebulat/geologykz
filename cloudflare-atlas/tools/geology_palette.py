"""
Shared geologic age parser and ICS color palette for Kazakhstan 1:200k maps.
Single source of truth imported by both:
  - cloudflare-atlas/tools/build-digitized-layer.py
  - /workspace/tomo/audit/digitize-pipeline/pipeline/palette.py

Layout (durable, see tools/ics/README.md):
  tools/ics/ics_colors.json   versioned official CGMW/ICS colour table (RGB)
  tools/ics/soviet_ics_map.py documented Soviet notation -> ICS unit mapping
  tools/geology_palette.py    this facade: series parser + ICS mapping + colours

Rules:
  1. Scan/legend hex colours are never used; colour comes only from the unit code.
  2. The same geologic age gets the same colour on every sheet.
  3. Colour is the official CGMW RGB of the most specific ICS unit the code
     supports: stage > epoch/series > period.
  4. Unknown ages get UNKNOWN_COLOR and are flagged by QC for review.
"""
import json
import os
import re
import sys

UNKNOWN_COLOR = "#d4d4d4"

HERE = os.path.dirname(os.path.abspath(__file__))
ICS_DIR = os.path.join(HERE, "ics")
if ICS_DIR not in sys.path:
    sys.path.insert(0, ICS_DIR)

# Graded unified stratigraphic palette keyed on normalized level1_age.
# Matched exact-first, then longest-prefix-first with boundary check so
# Pt != P, Cm != C, Pg != P, Kz != K.
AGE_PALETTE = [
    # Quaternary (pale yellows, youngest lightest)
    ("Q4", "#fff9d2"),
    ("Q3-4", "#fff4b5"),
    ("Q3", "#fff1a8"),
    ("Q2-4", "#ffef9e"),
    ("Q2-3", "#ffed96"),
    ("Q2", "#ffe885"),
    ("Q1-2", "#ffe578"),
    ("Q1", "#ffe066"),
    ("Q", "#fff3b0"),

    # Undivided Cenozoic (warm light yellow)
    ("Kz", "#ffe67a"),

    # Neogene & Plio-Pleistocene (yellows)
    ("N2-Q2", "#ffe45e"),
    ("N2-Q1", "#ffe152"),
    ("N3", "#ffdf48"),
    ("N2", "#ffdc3c"),
    ("N1-2", "#ffd328"),
    ("N1", "#ffca18"),
    ("N", "#ffd42a"),

    # Paleogene (orange-yellows to warm orange)
    ("Pg3", "#fdc06d"),
    ("Pg2-3", "#f9ab52"),
    ("Pg2", "#f5973b"),
    ("Pg1-2", "#f0892e"),
    ("Pg1", "#eb7e24"),
    ("Pg", "#f9ab52"),

    # Cretaceous (greens)
    ("K-Kz", "#b4d95c"),
    ("K2-Pg1", "#aed556"),
    ("K2", "#92cc4c"),
    ("K1-2", "#82c244"),
    ("K1", "#73b83e"),
    ("K", "#92cc4c"),

    # Jurassic (blues)
    ("J3", "#5bc0eb"),
    ("J2", "#3ea8dc"),
    ("J1-2", "#309ad1"),
    ("J1", "#2690c9"),
    ("J", "#3ea8dc"),

    # Triassic (purples)
    ("T3", "#a56dc0"),
    ("T2", "#945cb0"),
    ("T1", "#834c9f"),
    ("T", "#945cb0"),

    # Permian (orange-browns / terracottas)
    ("P-T", "#ef7f5c"),
    ("P2", "#ea6d47"),
    ("P1", "#dc5835"),
    ("P", "#e5643e"),

    # Carboniferous (grey-blues / blue-teals)
    ("C3", "#83b5ab"),
    ("C2-3", "#74aaa0"),
    ("C2", "#679f95"),
    ("C1", "#528a80"),
    ("C", "#679f95"),

    # Devonian (browns / ochres)
    ("D3-C1", "#dca352"),
    ("D3", "#d49845"),
    ("D2-3", "#c88b38"),
    ("D2", "#be812f"),
    ("D1-2", "#b37627"),
    ("D1", "#a66b20"),
    ("D", "#c48633"),

    # Silurian (pale green-blues / mints)
    ("S2", "#b0e2bc"),
    ("S1-2", "#a2d9af"),
    ("S1", "#8ecf9f"),
    ("S", "#a8ddb5"),

    # Ordovician (green-blues / teals)
    ("O3-S", "#34ab8f"),
    ("O3", "#269e82"),
    ("O2-3", "#189276"),
    ("O2", "#0f886d"),
    ("O1-2", "#077d63"),
    ("O1", "#007259"),
    ("O", "#108e72"),

    # Cambrian (olives)
    ("Cm3", "#94b166"),
    ("Cm2-3", "#88a65a"),
    ("Cm2", "#7c9b4f"),
    ("Cm1", "#6b8a40"),
    ("Cm", "#7c9b4f"),

    # Undivided Paleozoic (muted sage)
    ("Pz3", "#a3b597"),
    ("Pz1-2", "#91a685"),
    ("Pz1-S", "#95aa8a"),
    ("Pz1", "#899e7d"),
    ("Pz", "#99ac8d"),

    # Proterozoic & Archean (pinks / rose)
    ("Pt3", "#f6afc1"),
    ("Pt2-Cm1", "#f4a4b8"),
    ("Pt2", "#f199b0"),
    ("Pt1", "#e8829d"),
    ("Pt", "#f199b0"),
    ("PR", "#f199b0"),
    ("R", "#f199b0"),
    ("V", "#f199b0"),
    ("Ar", "#de6b8b"),
    ("AR", "#de6b8b"),

    # Intrusives (reds / crimson / rose-violet by rock family)
    ("gamma", "#e6556b"),
    ("pi", "#ec7389"),
    ("delta", "#cf5c78"),
    ("nu", "#9c568c"),
]

_AGE_PALETTE_EXACT = {k.lower(): v for k, v in AGE_PALETTE}
_AGE_PALETTE_SORTED = sorted(AGE_PALETTE, key=lambda kv: -len(kv[0]))

_ROMAN_Q = {"IV": "4", "III": "3", "II": "2", "I": "1"}


def _canon_sys(s):
    if not s:
        return s
    su = s.upper()
    if su == "CR":
        return "K"
    if su in ("PR", "PT"):
        return "Pt"
    if su in ("AR", "A"):
        return "Ar"
    if su == "PZ":
        return "Pz"
    if su == "KZ":
        return "Kz"
    if su == "PG":
        return "Pg"
    if su == "CM":
        return "Cm"
    return s


def _norm_num_range(num_s, sys_s):
    if not num_s:
        return ""
    s = num_s.strip("-+").replace("+", "-")
    if sys_s == "Q" and any(ch in "IVX" for ch in s):
        s = "-".join(_ROMAN_Q.get(part, part) for part in s.split("-"))
    parts = [p for p in s.split("-") if p]
    if len(parts) == 2 and parts[0].isdigit() and parts[1].isdigit():
        a, b = int(parts[0]), int(parts[1])
        if a > b:
            return "%d-%d" % (b, a)
        if a == b:
            return str(a)
        return "%d-%d" % (a, b)
    return "-".join(parts)


def parse_two_level_code(code):
    """Parse any Soviet 1:200k geologic map unit code into (level1_age, level2_suite)."""
    c = str(code or "").strip()
    c_clean = re.sub(r"_\d+$", "", c).strip().rstrip("?")
    ocr_map = {
        "Posk": ("Pg2", "sk"),
        "Pcgr": ("Pg3", "cgr"),
        "P_3g": ("Pg3", ""),
        "Pai-Paia": ("Pg2-3", ""),
        "Paget": ("Pg3", ""),
        "Pg-Pal": ("Pg2-3", ""),
        "Pg1+2": ("Pg1-2", ""),
        "05": ("O1-2", ""),
        "04p": ("O1-2", ""),
        "O39r": ("Q3-4", ""),
        "Aar": ("Ar", "ar"),
        "NV": ("N", ""),
        "Qui": ("Q", ""),
        "Nott": ("N", "ott"),
        "Ny2ar": ("N1", "ar"),
        "PgsSts": ("Pg2", "ts"),
        "7D": ("gamma_D", ""),
        "FaD": ("gamma_D", "a"),
        "Fae": ("gamma", "ae"),
        "yaD": ("gamma_D", "a"),
        "My": ("UNKNOWN", "My"),
        "Cr+Kz": ("K-Kz", ""),
        "Kz": ("Kz", ""),
        # Verified single-letter and rare intrusive/map codes from 59-sheet audit
        "a": ("Q", "a"),
        "s": ("nu", "s"),
        "v": ("nu", "v"),
        "mbD3": ("nu_D3", "mb"),
        "vaD1": ("nu_D1", "va"),
        "Pz1+S": ("Pz1-S", ""),
        "Pt2Cm1": ("Pt2-Cm1", ""),
        "C2+C3": ("C2-3", ""),
        "Pg2-Pg3^chg": ("Pg2-3", "chg"),
        "d1O3-S1": ("delta_O3-S1", ""),
        # "Tr" on these sheets is Tertiary (Paleogene + Neogene), not Triassic
        "Tr": ("Kz", "Tr"),
    }
    if c_clean in ocr_map:
        return ocr_map[c_clean]
    if (
        not c_clean
        or c_clean.upper() in ("SKIP", "UNKNOWN", "UNK", "NONE", "NULL")
        or (c_clean.startswith("U") and c_clean[1:].isdigit())
        or c_clean.startswith("UNK_")
        or c_clean.isdigit()
    ):
        return ("UNKNOWN", c)

    # Sinian (Snlk1, Snlk2 = Upper Proterozoic Lakbay suite)
    if re.match(r"^Sn[a-z]", c_clean):
        return ("Pt2", c_clean[2:])

    # Ultramafic sigmaO / Sigma_O
    m_sig = re.match(r"^[Ss]igma_?([A-Z][a-z]?[0-9\-]*)$", c_clean)
    if m_sig:
        return ("nu_" + _canon_sys(m_sig.group(1)), "")

    # Marine/sedimentary prefix like mPg2-3, sPz1
    m_pref = re.match(r"^[ms](Pg|Pz|PZ|K|Cr|N|Q|J|T|P|C|D|S|O|Cm)([0-9\-+]*)(.*)$", c_clean)
    if m_pref:
        sys_s = _canon_sys(m_pref.group(1))
        num_s = _norm_num_range(m_pref.group(2) or "", sys_s)
        return ("%s%s" % (sys_s, num_s), (m_pref.group(3) or "").strip("_-"))

    # Archean shorthand: Abk, Abk1, Abk2, Abk3, A
    m_ar = re.match(r"^A([a-z][a-zA-Z0-9]*)$", c_clean)
    if m_ar and not c_clean.startswith("Ar"):
        return ("Ar", m_ar.group(1))
    if c_clean == "A":
        return ("Ar", "")

    # Full intrusive names: gamma, gammadelta, gammapi, delta, pi_, iota_, nu_, nuO, nuA, sigma
    if any(c_clean.startswith(p) for p in ("gamma", "delta", "pi_", "iota_", "nu_", "nu", "Gamma_", "sigma")):
        # Match prefix + optional intermediate letters/underscores/dashes + geological system era
        m = re.match(
            r"^(gammadelta|gammapi|gamma|delta|pi|iota|nu|sigma)(?:[_\-a-z]*?)?(Pz|PZ|Pt|PR|Ar|AR|Cm|Pg|Cr|A|D|C|S|O|P|T|J|K)([0-9\-?]*)(.*)$",
            c_clean,
            re.IGNORECASE if c_clean.startswith("Gamma") else 0,
        )
        if m:
            raw_pref = m.group(1).lower()
            if raw_pref in ("sigma", "nu"):
                pref = "nu"
            elif raw_pref in ("gammadelta", "gammapi", "gamma"):
                pref = "gamma"
            elif raw_pref == "iota":
                pref = "pi"
            else:
                pref = raw_pref
            era_sys = _canon_sys(m.group(2))
            era_num = (m.group(3) or "").strip("-?")
            rest = (m.group(4) or "").strip("_-?")
            return ("%s_%s%s" % (pref, era_sys, era_num), rest)
        m2 = re.match(r"^(gamma|delta|pi|iota|nu|sigma)(.*)$", c_clean, re.IGNORECASE)
        if m2:
            pref = m2.group(1).lower()
            if pref == "sigma":
                pref = "nu"
            elif pref == "iota":
                pref = "pi"
            return (pref, m2.group(2).strip("_-?"))

    # Soviet intrusive shorthand: g-gd1O3-S1, gd1D2, gdaD1, gaD1, g1D2, kdD2, daD1, dmpC1, dpD2, d1O3-S1, dO3-S1, vmpC1, vO3, nO, pS-D1, plPz3, xS-D1, xiD2, rhoPt2, iP
    m_ish = re.match(
        r"^(g-?gd[0-9]*|g-?d[0-9]*|gd[0-9]*|g[0-9]?[a-z]*|kd|da|dmp|dp|d[0-9]*|vmp|va|v[0-9]*|mb|n|pl|p|xi|x|rho|i)(Pz|PZ|Pt|PR|Ar|AR|Cm|Pg|Cr|A|D|C|S|O|P|T|J|K)([0-9\-?]*)(.*)$",
        c_clean,
    )
    if m_ish:
        tok = m_ish.group(1)
        era_sys = _canon_sys(m_ish.group(2))
        era_num = (m_ish.group(3) or "").strip("-?")
        rest = (m_ish.group(4) or "").strip("_-?")
        if tok in ("v", "n", "vmp", "va", "mb") or tok.startswith("v"):
            pref = "nu"
        elif tok.startswith(("d", "kd")):
            pref = "delta"
        elif tok in ("p", "pl", "x", "xi", "rho"):
            pref = "pi"
        else:
            pref = "gamma"
        return ("%s_%s%s" % (pref, era_sys, era_num), rest)

    # Compound ranges like Pg2-Pg3^chg, D2-D3fr, N2^3-Q1zn, D1c-D2e, D2gv-D3fr, S1w-S2ld, K1al-K2cm, C2+C3
    m_comp = re.match(
        r"^(Pg|Cr|Cm|Pt|PR|Ar|AR|Pz|PZ|Q|N|K|J|T|P|C|D|S|O)([0-9]+)?(?:\^[0-9\-]+)?(?:[a-z]{1,3})?[-+](Pg|Cr|Cm|Pt|PR|Ar|AR|Pz|PZ|Q|N|K|J|T|P|C|D|S|O)([0-9]+)?(?:\^[0-9\-]+)?([a-zA-Z0-9_+^]*)$",
        c_clean,
    )
    if m_comp:
        s1 = _canon_sys(m_comp.group(1))
        n1 = m_comp.group(2) or ""
        s2 = _canon_sys(m_comp.group(3))
        n2 = m_comp.group(4) or ""
        suite = (m_comp.group(5) or "").lstrip("^-")
        if s1 == s2 and n1 and n2:
            return ("%s%s" % (s1, _norm_num_range("%s-%s" % (n1, n2), s1)), suite)
        if s1 == s2 and not n1 and not n2:
            return (s1, suite)
        return ("%s%s-%s%s" % (s1, n1, s2, n2), suite)

    # Standard codes: 2-letter prefixes MUST come before 1-letter
    m_std = re.match(
        r"^(Pg|Cr|Cm|Pt|PR|Ar|AR|Pz|PZ|Kz|KZ|Q|N|K|J|T|P|C|D|S|O)([0-9IVX\-+]+)?(?:\^[0-9\-+a-zA-Z]*)?([a-z][a-zA-Z0-9_+\-]*)?$",
        c_clean,
    )
    if m_std:
        sys_s = _canon_sys(m_std.group(1))
        num_s = _norm_num_range(m_std.group(2) or "", sys_s)
        suite_s = (m_std.group(3) or "").strip("-")
        if not suite_s and "^" in c_clean:
            tail = c_clean.split("^", 1)[1]
            m_tail = re.search(r"([a-z][a-zA-Z0-9_+\-]*)$", tail)
            if m_tail:
                suite_s = m_tail.group(1)
        return ("%s%s" % (sys_s, num_s), suite_s)

    return (c_clean, "")



def _ics_system(unit):
    u = unit
    while u in ICS_PARENT and ICS_PARENT[u] not in ("Paleozoic", "Cenozoic", "Proterozoic"):
        u = ICS_PARENT[u]
    return {
        "Quaternary": "Q", "Neogene": "N", "Paleogene": "PG", "Cenozoic": "KZ",
        "Cretaceous": "K", "Jurassic": "J", "Triassic": "T", "Permian": "P",
        "Carboniferous": "C", "Devonian": "D", "Silurian": "S", "Ordovician": "O",
        "Cambrian": "CM", "Paleozoic": "PZ", "Proterozoic": "PT",
        "Neoproterozoic": "PT", "Mesoproterozoic": "PT", "Paleoproterozoic": "PT",
        "Archean": "PT",
    }.get(u)


def broad_system(age):
    a = (age or "").upper()
    if not a or a == "UNKNOWN":
        return "UNKNOWN"
    if age in ICS_UNIT_COLOR:
        sys_ = _ics_system(age)
        if sys_:
            return sys_
    for pre in ("KZ", "PG", "CR", "CM", "PT", "PR", "AR", "PZ", "GAMMA", "DELTA", "NU", "PI"):
        if a.startswith(pre):
            if pre == "CR":
                return "K"
            if pre in ("PR", "AR"):
                return "PT"
            return pre
    return a[:1]


def broad_systems(age):
    a = (age or "").strip()
    if not a or a == "UNKNOWN":
        return set()
    out = {broad_system(a)}
    if "-" in a:
        parts = a.split("-")
        for pt in parts:
            if pt and pt[0].isalpha():
                out.add(broad_system(pt))
    if "KZ" in out:
        out.update({"Q", "N", "PG"})
    return out


def ages_compatible(a, b):
    if a == b:
        return True
    sa, sb = broad_systems(a), broad_systems(b)
    return bool(sa and sb and (sa & sb))


def unified_age_color(age):
    a = (age or "").strip()
    if not a or a == "UNKNOWN":
        return UNKNOWN_COLOR
    al = a.lower()
    if al in _AGE_PALETTE_EXACT:
        return _AGE_PALETTE_EXACT[al]
    for pre, col in _AGE_PALETTE_SORTED:
        pl = pre.lower()
        if al.startswith(pl):
            nxt = al[len(pl):len(pl) + 1]
            if not nxt or not nxt.isalpha() or pl in ("gamma", "delta", "nu", "pi"):
                return col
    return UNKNOWN_COLOR


def is_known_age(age):
    a = (age or "").strip()
    if not a or a == "UNKNOWN":
        return False
    return unified_age_color(a) != UNKNOWN_COLOR



# Official CGMW/ICS colours, loaded from the versioned data file.
with open(os.path.join(ICS_DIR, "ics_colors.json"), encoding="utf-8") as _f:
    ICS_TABLE = json.load(_f)
ICS_RGB = {u["name"]: tuple(u["rgb"]) for u in ICS_TABLE["units"]}
ICS_RANK = {u["name"]: u["rank"] for u in ICS_TABLE["units"]}


def _hex(rgb):
    return "#%02x%02x%02x" % tuple(int(v) for v in rgb)


def ics_color(name):
    return _hex(ICS_RGB[name])




from soviet_ics_map import (  # noqa: E402
    ICS_UNIT_COLOR,
    ICS_PARENT,
    ics_unit_for,
    is_ancestor,
    same_lineage,
    intrusive_color as _intrusive_color,
)

_missing = sorted({v for v in ICS_UNIT_COLOR.values()} - set(ICS_RGB))
if _missing:
    raise RuntimeError("ICS units missing from tools/ics/ics_colors.json: %s" % ", ".join(_missing))

_parse_series_level = parse_two_level_code


def parse_series_age(code):
    """Series-level (age, suite) from the original Soviet parser, before ICS refinement."""
    return _parse_series_level(code)


def parse_two_level_code(code):
    """(ics_unit, suite). The first value is the most specific ICS unit the code supports."""
    age, suite = _parse_series_level(code)
    return ics_unit_for(code, age), suite


def unified_age_color(age):
    a = (age or "").strip()
    if not a or a == "UNKNOWN":
        return UNKNOWN_COLOR
    if a in ICS_UNIT_COLOR:
        return ics_color(ICS_UNIT_COLOR[a])
    if a.lower().startswith(("gamma", "delta", "nu", "pi")):
        return _intrusive_color(a)
    # Legacy series-level ages (older data) still resolve through the same mapping.
    u = ics_unit_for(a, _parse_series_level(a)[0])
    if u in ICS_UNIT_COLOR:
        return ics_color(ICS_UNIT_COLOR[u])
    return UNKNOWN_COLOR


def is_known_age(age):
    a = (age or "").strip()
    if not a or a == "UNKNOWN":
        return False
    return unified_age_color(a) != UNKNOWN_COLOR


def review_reason(code):
    """None if the code maps to a known ICS unit or intrusive family, else a reason for QC review."""
    c = str(code or "").strip()
    age, _suite = _parse_series_level(c)
    if not c:
        return "empty_code"
    if age == "UNKNOWN":
        return "unknown_code"
    unit = ics_unit_for(c, age)
    if unit in ICS_UNIT_COLOR or unit.lower().startswith(("gamma", "delta", "nu", "pi")):
        return None
    return "unmapped_code"
