"""Unit tests for the ICS palette: colour table, Soviet code parser and mapping.

Run: python3 -m unittest tools/ics/test_palette.py   (from cloudflare-atlas/)
"""
import json
import os
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import geology_palette as gp  # noqa: E402

FIXTURE = os.path.join(HERE, "fixtures_sheet_codes.json")

# Common Soviet notations, including ones not present on the current 59 sheets.
COMMON = {
    "C1t": "Tournaisian", "C1t2": "Tournaisian", "C1v": "Visean", "C1v3": "Visean",
    "C1v3-n": "Visean", "C1s": "Serpukhovian", "C1n": "Serpukhovian", "C1": "Mississippian",
    "C2b": "Bashkirian", "C2m": "Moscovian", "C2": "Pennsylvanian", "C3": "UpperPennsylvanian",
    "C3k": "UpperPennsylvanian", "C3g": "UpperPennsylvanian", "C": "Carboniferous",
    "D1": "LowerDevonian", "D2e": "Eifelian", "D2gv": "Givetian", "D3fr": "Frasnian",
    "D3fm": "Famennian", "D3": "UpperDevonian", "D": "Devonian",
    "S1": "Llandovery", "S2ld": "Ludlow", "S": "Silurian",
    "O1": "LowerOrdovician", "O2": "MiddleOrdovician", "O3": "UpperOrdovician",
    "Cm1": "LowerCambrian", "Cm2": "Miaolingian", "Cm3": "Furongian",
    "P1": "Cisuralian", "P2": "UpperPermian", "P1a": "Cisuralian", "P1s": "Cisuralian",
    "T1": "LowerTriassic", "T2": "MiddleTriassic", "T3": "UpperTriassic",
    "J1": "LowerJurassic", "J2": "MiddleJurassic", "J3": "UpperJurassic",
    "K1": "LowerCretaceous", "K2": "UpperCretaceous", "K2m": "Maastrichtian", "Cr2cm": "Cenomanian",
    "Pg1": "Paleocene", "Pg2": "Eocene", "Pg3": "Oligocene", "Pg3^3": "Chattian",
    "N1": "Miocene", "N2": "Pliocene", "N2^3": "Piacenzian",
    "Q1": "LowerPleistocene", "Q2": "MiddlePleistocene", "Q3": "UpperPleistocene",
    "Q4": "Holocene", "QIV": "Holocene", "QIII": "UpperPleistocene", "QI-II": "LowerPleistocene",
    "Pt1": "Paleoproterozoic", "Pt2": "Mesoproterozoic", "Pt3": "Neoproterozoic", "Ar": "Archean",
}


class ColorTableTest(unittest.TestCase):
    def test_table_metadata(self):
        t = gp.ICS_TABLE
        self.assertEqual(t["schema_version"], 1)
        self.assertTrue(t["source_url"].startswith("https://"))
        self.assertIn("chart_version", t)
        self.assertGreaterEqual(len(t["units"]), 190)

    def test_known_cgmw_values(self):
        self.assertEqual(gp.ics_color("Tournaisian"), "#8cb06c")
        self.assertEqual(gp.ics_color("Visean"), "#a6b96c")
        self.assertEqual(gp.ics_color("Serpukhovian"), "#bfc26b")
        self.assertEqual(gp.ics_color("Carboniferous"), "#67a599")

    def test_every_mapped_unit_has_color(self):
        for unit, name in gp.ICS_UNIT_COLOR.items():
            self.assertIn(name, gp.ICS_RGB, unit)


class SheetCodesTest(unittest.TestCase):
    def test_every_code_on_59_sheets(self):
        with open(FIXTURE, encoding="utf-8") as f:
            expected = json.load(f)
        self.assertGreaterEqual(len(expected), 400)
        for code, (unit, suite, color, reason) in expected.items():
            got_unit, got_suite = gp.parse_two_level_code(code)
            self.assertEqual(got_unit, unit, code)
            self.assertEqual(got_suite, suite, code)
            self.assertEqual(gp.unified_age_color(got_unit), color, code)
            self.assertEqual(gp.review_reason(code), reason, code)


class CommonNotationTest(unittest.TestCase):
    def test_common(self):
        for code, unit in COMMON.items():
            self.assertEqual(gp.parse_two_level_code(code)[0], unit, code)

    def test_same_stage_same_color(self):
        cols = {gp.unified_age_color(gp.parse_two_level_code(c)[0]) for c in ("C1t", "C1t1", "C1t2", "C1t2rs")}
        self.assertEqual(len(cols), 1)

    def test_carboniferous_stages_differ(self):
        cols = [gp.unified_age_color(gp.parse_two_level_code(c)[0]) for c in ("C1t", "C1v", "C1n", "C2", "C3")]
        self.assertEqual(len(set(cols)), 5)


class ReviewTest(unittest.TestCase):
    def test_unknown_flagged(self):
        for code in ("UNK_1", "SKIP", "", "Zz9"):
            self.assertIsNotNone(gp.review_reason(code), code)

    def test_known_not_flagged(self):
        for code in ("C1t1", "Q4", "gD2", "N2^3-Q1zn"):
            self.assertIsNone(gp.review_reason(code), code)

    def test_lineage(self):
        self.assertTrue(gp.same_lineage("Mississippian", "Tournaisian"))
        self.assertFalse(gp.same_lineage("Tournaisian", "Visean"))


if __name__ == "__main__":
    unittest.main()
