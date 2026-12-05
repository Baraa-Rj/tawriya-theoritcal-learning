"""Unit tests for the question extractor's parser, using made-up lines only.

Run: python3 -m unittest discover -s scripts -p "test_*.py"
"""
from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import extract_questions as eq  # noqa: E402


class MatchTests(unittest.TestCase):
    def test_header_at_start_or_end(self) -> None:
        self.assertEqual(eq.match_header("سؤال 7 نص تجريبي"), (7, "نص تجريبي"))
        self.assertEqual(eq.match_header("نص تجريبي: سؤال 12"), (12, "نص تجريبي:"))
        self.assertIsNone(eq.match_header("نص بلا رقم"))

    def test_label_at_start_or_end(self) -> None:
        self.assertEqual(eq.match_label("أ- خيار تجريبي"), ("أ", "خيار تجريبي"))
        self.assertEqual(eq.match_label("خيار تجريبي. ب -"), ("ب", "خيار تجريبي."))
        self.assertIsNone(eq.match_label("نص عادي"))


class ParseTests(unittest.TestCase):
    def test_parses_both_layouts_the_same(self) -> None:
        start_layout = ["سؤال 1 نص تجريبي أول", "أ- خيار 1", "ب- خيار 2", "ج- خيار 3", "د- خيار 4"]
        end_layout = ["نص تجريبي أول سؤال 1", "خيار 1 أ -", "خيار 2 ب -", "خيار 3 ج -", "خيار 4 د -"]
        for layout in (start_layout, end_layout):
            with self.subTest(layout=layout[0]):
                original = eq.logical_line
                eq.logical_line = lambda line: line  # lines above are already logical
                try:
                    [q] = eq.parse(layout)
                finally:
                    eq.logical_line = original
                self.assertEqual(q["n"], 1)
                self.assertEqual(q["q"].strip(), "نص تجريبي أول")
                self.assertEqual([q["opts"][k].strip() for k in eq.LABELS], ["خيار 1", "خيار 2", "خيار 3", "خيار 4"])

    def test_continuation_lines_join_the_current_field(self) -> None:
        original = eq.logical_line
        eq.logical_line = lambda line: line
        try:
            [q] = eq.parse(["سؤال 2 بداية", "تكملة", "أ- خيار", "يكمل", "ب- ب", "ج- ج", "د- د"])
        finally:
            eq.logical_line = original
        self.assertEqual(q["q"], "بداية تكملة")
        self.assertEqual(q["opts"]["أ"], "خيار يكمل")


if __name__ == "__main__":
    unittest.main()
