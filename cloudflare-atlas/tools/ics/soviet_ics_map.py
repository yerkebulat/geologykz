"""
Soviet 1:200k geological notation -> ICS chronostratigraphic unit.

Used by tools/geology_palette.py. Colours themselves live in tools/ics/ics_colors.json.
Each key below is the value written to the tile "age" property; the value is the
ICS chart unit whose official CGMW colour is used.

Level choice: stage if the code names a stage, else epoch/series, else period.
Ranges use the older bound (its stage if named, otherwise its epoch).
Soviet series map to the closest ICS series:
  C1 Lower Carboniferous -> Mississippian, C2 Middle Carboniferous -> Pennsylvanian,
  C3 Upper Carboniferous -> Upper Pennsylvanian, P1 -> Cisuralian,
  P2 Upper Permian -> Guadalupian, Cm1 Lower Cambrian -> Series 2,
  Cm2 Middle Cambrian -> Miaolingian, Cm3 Upper Cambrian -> Furongian.
Soviet Quaternary: Q1 Lower Pleistocene, Q2 Middle Pleistocene, Q3 Upper Pleistocene,
Q4 (QIV) Holocene, undivided Q -> Quaternary.
"Tr" is Tertiary (Paleogene + Neogene) -> Cenozoic, not Triassic.

Mapping table (Soviet code examples -> ics_unit):
  C1t, C1t1, C1t2, C1t-v1, C1t2-v1        Tournaisian
  C1v, C1v1, C1v1-2, C1v2, C1v3, C1v3-n   Visean
  C1s, C1n, C1n1, C1n-C2                  Serpukhovian
  C1n2 (upper Namurian)                   Bashkirian
  C1                                      Mississippian
  C2b / C2m                               Bashkirian / Moscovian
  C2, C2vl, C2-3, C2+C3                   Pennsylvanian
  C3, C3kr                                UpperPennsylvanian
  D1, D1c, D1-2                           LowerDevonian
  D2e / D2gv, D2gv-D3fr                   Eifelian / Givetian
  D2, D2-3, D2-D3fr                       MiddleDevonian
  D3fr / D3fm, D3fm-C1t1                  Frasnian / Famennian
  D3, D3-C1                               UpperDevonian
  S1 / S1w / S2ld                         Llandovery / Wenlock / Ludlow
  O1, O1-2 / O2, O2-3 / O3, O3-S          Lower / Middle / Upper Ordovician
  Cm1 / Cm2, Cm2-3 / Cm3                  LowerCambrian / Miaolingian / Furongian
  P1 / P2 / P-T                           Cisuralian / UpperPermian / Permian
  J1, J1-2 / J2 / J3                      Lower / Middle / Upper Jurassic
  K1ap / K1al / K2cm / K2t / K2cn / K2st / K2cp / K2m   Aptian .. Maastrichtian
  K1 / K2, K2sn                           LowerCretaceous / UpperCretaceous
  Pg1, Pg1-2 / Pg2, Pg2-3 / Pg3           Paleocene / Eocene / Oligocene
  Pg2^1 / Pg2^3 / Pg3^1 / Pg3^3           Ypresian / Priabonian / Rupelian / Chattian
  N1 / N1^1 / N1^2 / N1^3                 Miocene / Lower / Middle / Upper Miocene
  N2, N2^2, N3 / N2^1 / N2^3              Pliocene / Zanclean / Piacenzian
  Q1, Q1-2 / Q2, Q2-3, Q2-4 / Q3, Q3-4 / Q4   Lower / Middle / Upper Pleistocene / Holocene
  Pt1 / Pt2 / Pt3                         Paleoproterozoic / Mesoproterozoic / Neoproterozoic
  Ar                                      Archean

Intrusives keep a distinct red/pink family, graded by age (older deeper):
  gamma #d7191c, pi #e8506b, delta #b5174f, nu #8e2a6b, mixed toward white by age.

To extend: add the rule in the matching _*_unit function (or ics_unit_for), add the
ICS unit to ICS_UNIT_COLOR and ICS_PARENT if new, add names to ICS_UNIT_NAMES, and
add a test case in tools/ics/test_palette.py.
"""
import re


def _hex(rgb):
    return "#%02x%02x%02x" % tuple(int(v) for v in rgb)

ICS_UNIT_COLOR = {
    "Holocene": "Holocene",
    "UpperPleistocene": "Upper Pleistocene",
    "MiddlePleistocene": "Middle Pleistocene",
    "LowerPleistocene": "Lower/Early Pleistocene",
    "Pleistocene": "Pleistocene",
    "Quaternary": "Quaternary",
    "Piacenzian": "Piacenzian",
    "Zanclean": "Zanclean",
    "Pliocene": "Pliocene",
    "UpperMiocene": "Upper/Late Miocene",
    "MiddleMiocene": "Middle Miocene",
    "LowerMiocene": "Lower/Early Miocene",
    "Miocene": "Miocene",
    "Neogene": "Neogene",
    "Chattian": "Chattian",
    "Rupelian": "Rupelian",
    "Oligocene": "Oligocene",
    "Priabonian": "Priabonian",
    "Ypresian": "Ypresian",
    "Eocene": "Eocene",
    "Paleocene": "Paleocene",
    "Paleogene": "Paleogene",
    "Cenozoic": "Cenozoic",
    "Maastrichtian": "Maastrichtian",
    "Campanian": "Campanian",
    "Santonian": "Santonian",
    "Coniacian": "Coniacian",
    "Turonian": "Turonian",
    "Cenomanian": "Cenomanian",
    "UpperCretaceous": "Upper Cretaceous",
    "Albian": "Albian",
    "Aptian": "Aptian",
    "LowerCretaceous": "Lower Cretaceous",
    "Cretaceous": "Cretaceous",
    "UpperJurassic": "Upper Jurassic",
    "MiddleJurassic": "Middle Jurassic",
    "LowerJurassic": "Lower Jurassic",
    "Jurassic": "Jurassic",
    "UpperTriassic": "Upper Triassic",
    "MiddleTriassic": "Middle Triassic",
    "LowerTriassic": "Lower Triassic",
    "Triassic": "Triassic",
    "UpperPermian": "Guadalupian",
    "Cisuralian": "Cisuralian",
    "Permian": "Permian",
    "UpperPennsylvanian": "Upper Pennsylvanian",
    "Moscovian": "Moscovian",
    "Bashkirian": "Bashkirian",
    "Pennsylvanian": "Pennsylvanian",
    "Serpukhovian": "Serpukhovian",
    "Visean": "Visean",
    "Tournaisian": "Tournaisian",
    "Mississippian": "Mississippian",
    "Carboniferous": "Carboniferous",
    "Famennian": "Famennian",
    "Frasnian": "Frasnian",
    "UpperDevonian": "Upper Devonian",
    "Givetian": "Givetian",
    "Eifelian": "Eifelian",
    "MiddleDevonian": "Middle Devonian",
    "LowerDevonian": "Lower Devonian",
    "Devonian": "Devonian",
    "Pridoli": "Pridoli",
    "Ludlow": "Ludlow",
    "Wenlock": "Wenlock",
    "Llandovery": "Llandovery",
    "Silurian": "Silurian",
    "UpperOrdovician": "Upper Ordovician",
    "MiddleOrdovician": "Middle Ordovician",
    "LowerOrdovician": "Lower Ordovician",
    "Ordovician": "Ordovician",
    "Furongian": "Furongian",
    "Miaolingian": "Miaolingian",
    "LowerCambrian": "Series 2",
    "Cambrian": "Cambrian",
    "Paleozoic": "Paleozoic",
    "Neoproterozoic": "Neoproterozoic",
    "Mesoproterozoic": "Mesoproterozoic",
    "Paleoproterozoic": "Paleoproterozoic",
    "Proterozoic": "Proterozoic",
    "Archean": "Archean",
}

# Parent ICS unit of each unit, used to tell "same ground, coarser label"
# (e.g. Mississippian vs Tournaisian) from a real difference (Tournaisian vs Visean).
ICS_PARENT = {
    "Holocene": "Quaternary", "Pleistocene": "Quaternary",
    "UpperPleistocene": "Pleistocene", "MiddlePleistocene": "Pleistocene", "LowerPleistocene": "Pleistocene",
    "Quaternary": "Cenozoic",
    "Piacenzian": "Pliocene", "Zanclean": "Pliocene", "Pliocene": "Neogene",
    "UpperMiocene": "Miocene", "MiddleMiocene": "Miocene", "LowerMiocene": "Miocene", "Miocene": "Neogene",
    "Neogene": "Cenozoic",
    "Chattian": "Oligocene", "Rupelian": "Oligocene", "Oligocene": "Paleogene",
    "Priabonian": "Eocene", "Ypresian": "Eocene", "Eocene": "Paleogene", "Paleocene": "Paleogene",
    "Paleogene": "Cenozoic",
    "Maastrichtian": "UpperCretaceous", "Campanian": "UpperCretaceous", "Santonian": "UpperCretaceous",
    "Coniacian": "UpperCretaceous", "Turonian": "UpperCretaceous", "Cenomanian": "UpperCretaceous",
    "UpperCretaceous": "Cretaceous", "Albian": "LowerCretaceous", "Aptian": "LowerCretaceous",
    "LowerCretaceous": "Cretaceous",
    "UpperJurassic": "Jurassic", "MiddleJurassic": "Jurassic", "LowerJurassic": "Jurassic",
    "UpperTriassic": "Triassic", "MiddleTriassic": "Triassic", "LowerTriassic": "Triassic",
    "UpperPermian": "Permian", "Cisuralian": "Permian",
    "UpperPennsylvanian": "Pennsylvanian", "Moscovian": "Pennsylvanian", "Bashkirian": "Pennsylvanian",
    "Pennsylvanian": "Carboniferous",
    "Serpukhovian": "Mississippian", "Visean": "Mississippian", "Tournaisian": "Mississippian",
    "Mississippian": "Carboniferous",
    "Famennian": "UpperDevonian", "Frasnian": "UpperDevonian", "UpperDevonian": "Devonian",
    "Givetian": "MiddleDevonian", "Eifelian": "MiddleDevonian", "MiddleDevonian": "Devonian",
    "LowerDevonian": "Devonian",
    "Pridoli": "Silurian", "Ludlow": "Silurian", "Wenlock": "Silurian", "Llandovery": "Silurian",
    "UpperOrdovician": "Ordovician", "MiddleOrdovician": "Ordovician", "LowerOrdovician": "Ordovician",
    "Furongian": "Cambrian", "Miaolingian": "Cambrian", "LowerCambrian": "Cambrian",
    "Carboniferous": "Paleozoic", "Devonian": "Paleozoic", "Silurian": "Paleozoic",
    "Ordovician": "Paleozoic", "Cambrian": "Paleozoic", "Permian": "Paleozoic",
    "Neoproterozoic": "Proterozoic", "Mesoproterozoic": "Proterozoic", "Paleoproterozoic": "Proterozoic",
}

_INTRUSIVE_BASE = {"gamma": (215, 25, 28), "pi": (232, 80, 107), "delta": (181, 23, 79), "nu": (142, 42, 107)}
_INTRUSIVE_GRADE = {
    "AR": 0.00, "PT": 0.08, "PT1": 0.06, "PT2": 0.09, "PT3": 0.12, "PZ": 0.14, "PZ1": 0.14, "PZ3": 0.20,
    "CM": 0.18, "O": 0.24, "S": 0.30, "D": 0.36, "C": 0.44, "P": 0.52, "T": 0.58, "J": 0.64,
    "K": 0.70, "PG": 0.76, "N": 0.80,
}


def intrusive_color(age):
    parts = age.split("_", 1)
    fam = parts[0].lower()
    base = _INTRUSIVE_BASE.get(fam, _INTRUSIVE_BASE["gamma"])
    era = parts[1].upper() if len(parts) > 1 else ""
    m = re.match(r"^(PT[123]?|PZ[13]?|PG|AR|CM|[OSDCJKTNP])", era)
    key = m.group(1) if m else ""
    t = _INTRUSIVE_GRADE.get(key, 0.30)
    return _hex(tuple(round(c + (255 - c) * t) for c in base))


def _older_chunk(c):
    """Older bound of a range code: text before the first '-' or '+' that starts a new bound."""
    return c


def _carb_unit(c):
    # c like C1t1, C1v3-n, C1n-C2kr, C2vl, C3kr, Cyv3
    s = c[1:]
    m = re.match(r"^([123])?", s)
    series = m.group(1) or ""
    rest = s[m.end():]
    if series == "1":
        if rest.startswith("t"):
            return "Tournaisian"
        if rest.startswith("v"):
            return "Visean"
        if re.match(r"^n2", rest):
            return "Bashkirian"
        if rest.startswith("n") or rest.startswith("s"):
            return "Serpukhovian"
        return "Mississippian"
    if series == "2":
        if rest.startswith("b"):
            return "Bashkirian"
        if rest.startswith("m"):
            return "Moscovian"
        if re.match(r"^[-+]C?3", rest):
            return "Pennsylvanian"
        return "Pennsylvanian"
    if series == "3":
        return "UpperPennsylvanian"
    if rest.startswith("yv"):
        return "Visean"  # Cyv3: OCR of C1v3
    return "Carboniferous"


def _dev_unit(c):
    m = re.match(r"^D([123])?", c)
    series = m.group(1) or ""
    rest = c[m.end():]
    rng = re.match(r"^[-+]D?([123])?(.*)$", rest)
    if series == "1":
        return "LowerDevonian"
    if series == "2":
        if rest.startswith("gv"):
            return "Givetian"
        if rest.startswith("e") and not rest.startswith("e-"):
            return "Eifelian"
        return "MiddleDevonian"
    if series == "3":
        if rest.startswith("fm"):
            return "Famennian"
        if rest.startswith("fr"):
            return "Frasnian"
        return "UpperDevonian"
    return "Devonian"


_K_STAGE = [
    ("ap", "Aptian"), ("al", "Albian"), ("cm", "Cenomanian"), ("cn", "Coniacian"),
    ("st", "Santonian"), ("cp", "Campanian"),
]


def _cret_unit(c):
    s = c
    if s.startswith("Cr"):
        s = "K" + s[2:]
    m = re.match(r"^K([12])?", s)
    series = m.group(1) or ""
    rest = s[m.end():]
    if rest.startswith("ot"):
        return "Turonian"
    for tok, unit in _K_STAGE:
        if rest.startswith(tok):
            return unit
    if series == "2":
        if re.match(r"^m(?![a-z])", rest) or rest.startswith("m"):
            return "Maastrichtian"
        if re.match(r"^t", rest):
            return "Turonian"
        return "UpperCretaceous"
    if series == "1":
        return "LowerCretaceous"
    return "Cretaceous"


def _pg_unit(c):
    m = re.match(r"^Pg([123])?", c)
    series = m.group(1) or ""
    rest = c[m.end():]
    sub = re.match(r"^\^([123])", rest)
    sd = sub.group(1) if sub else ""
    if series == "1":
        return "Paleocene"
    if series == "2":
        if sd == "1":
            return "Ypresian"
        if sd == "3":
            return "Priabonian"
        return "Eocene"
    if series == "3":
        if sd == "1":
            return "Rupelian"
        if sd == "3":
            return "Chattian"
        return "Oligocene"
    return "Paleogene"


def _neo_unit(c):
    m = re.match(r"^N([123])?", c)
    series = m.group(1) or ""
    rest = c[m.end():]
    sub = re.match(r"^\^([123])", rest)
    sd = sub.group(1) if sub else ""
    if series == "1":
        if sd == "1":
            return "LowerMiocene"
        if sd == "2":
            return "MiddleMiocene"
        if sd == "3":
            return "UpperMiocene"
        return "Miocene"
    if series == "2":
        if sd == "3":
            return "Piacenzian"
        if sd == "1":
            return "Zanclean"
        return "Pliocene"
    if series == "3":
        return "Pliocene"
    return "Neogene"


def _quat_unit(age):
    a = age
    if a.startswith("Q4"):
        return "Holocene"
    if a.startswith("Q3"):
        return "UpperPleistocene"
    if a.startswith("Q2"):
        return "MiddlePleistocene"
    if a.startswith("Q1"):
        return "LowerPleistocene"
    return "Quaternary"


def ics_unit_for(code, age):
    """Map a Soviet unit code and its parsed series-level age to an ICS unit key."""
    c = re.sub(r"_\d+$", "", str(code or "").strip()).strip().rstrip("?")
    a = (age or "").strip()
    if not a or a == "UNKNOWN":
        return "UNKNOWN"
    al = a.lower()
    if al.startswith(("gamma", "delta", "nu", "pi")):
        return a
    if c == "Tr":
        return "Cenozoic"
    au = a.upper()
    if au.startswith("Q"):
        return _quat_unit(a)
    if au.startswith("KZ"):
        return "Cenozoic"
    if au.startswith("N"):
        return _neo_unit(c if c.startswith("N") else "N" + a[1:])
    if au.startswith("PG"):
        return _pg_unit(c if c.startswith("Pg") else "Pg" + a[2:])
    if au.startswith("K-KZ") or au.startswith("K2-PG"):
        return "UpperCretaceous" if au.startswith("K2") else "Cretaceous"
    if au.startswith("K"):
        cc = c
        if cc.startswith(("m", "s")) and len(cc) > 1 and cc[1] in "KCr":
            cc = cc[1:]
        if not cc.startswith(("K", "Cr")):
            cc = a.replace("Cr", "K")
        return _cret_unit(cc)
    if au.startswith("J"):
        if a.startswith("J3"):
            return "UpperJurassic"
        if a.startswith("J2"):
            return "MiddleJurassic"
        if a.startswith("J1"):
            return "LowerJurassic"
        return "Jurassic"
    if au.startswith("T"):
        if a.startswith("T3"):
            return "UpperTriassic"
        if a.startswith("T2"):
            return "MiddleTriassic"
        if a.startswith("T1"):
            return "LowerTriassic"
        return "Triassic"
    if au.startswith("P-T"):
        return "Permian"
    if au.startswith("PZ"):
        return "Paleozoic"
    if au.startswith("PT") or au.startswith("PR"):
        if a.startswith(("Pt3", "PR3")):
            return "Neoproterozoic"
        if a.startswith(("Pt2", "PR2")):
            return "Mesoproterozoic"
        if a.startswith(("Pt1", "PR1")):
            return "Paleoproterozoic"
        return "Proterozoic"
    if au.startswith("P"):
        if a.startswith("P1"):
            return "Cisuralian"
        if a.startswith("P2"):
            return "UpperPermian"
        return "Permian"
    if au.startswith("CM"):
        if a.startswith("Cm3"):
            return "Furongian"
        if a.startswith("Cm2"):
            return "Miaolingian"
        if a.startswith("Cm1"):
            return "LowerCambrian"
        return "Cambrian"
    if au.startswith("C"):
        cc = c
        if cc.startswith(("m", "s")) and len(cc) > 1 and cc[1] == "C":
            cc = cc[1:]
        if not cc.startswith("C") or cc.startswith("Cm"):
            cc = "C" + a[1:]
        return _carb_unit(cc)
    if au.startswith("D"):
        cc = c
        if not cc.startswith("D"):
            cc = "D" + a[1:]
        # OCR code D2_2 is a granitoid unit on M-44-IX; keep it Middle Devonian
        return _dev_unit(cc)
    if au.startswith("S"):
        if c.startswith("S1w") or a.startswith("S1w"):
            return "Wenlock"
        if "S2ld" in c or c.startswith("S2ld"):
            return "Ludlow"
        if a.startswith("S1-2"):
            return "Silurian"
        if a.startswith("S1"):
            return "Llandovery"
        return "Silurian"
    if au.startswith("O"):
        if a.startswith("O3"):
            return "UpperOrdovician"
        if a.startswith("O2"):
            return "MiddleOrdovician"
        if a.startswith("O1"):
            return "LowerOrdovician"
        return "Ordovician"
    if au.startswith("AR") or au == "A":
        return "Archean"
    if au in ("R", "V"):
        return "Neoproterozoic" if au == "V" else "Mesoproterozoic"
    return a


def is_ancestor(coarse, fine):
    """True if coarse is a strict ancestor of fine in the ICS hierarchy."""
    p = ICS_PARENT.get(fine)
    while p:
        if p == coarse:
            return True
        p = ICS_PARENT.get(p)
    return False


def same_lineage(a, b):
    return a == b or is_ancestor(a, b) or is_ancestor(b, a)


