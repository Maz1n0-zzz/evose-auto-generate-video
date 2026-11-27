"""Bài tự kiểm cho asr-gate.py. Chạy: python3 -I tools/asr_gate_test.py"""

import importlib.util
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location("asr_gate", Path(__file__).with_name("asr-gate.py"))
g = importlib.util.module_from_spec(spec)
spec.loader.exec_module(g)


class NumTest(unittest.TestCase):
    def test_doc_so(self):
        self.assertEqual(" ".join(g.num_to_words(15)), "mười lăm")
        self.assertEqual(" ".join(g.num_to_words(21)), "hai mươi mốt")
        self.assertEqual(" ".join(g.num_to_words(105)), "một trăm linh năm")
        self.assertEqual(" ".join(g.num_to_words(1194)), "một nghìn một trăm chín mươi bốn")
        self.assertEqual(" ".join(g.num_to_words(2022)), "hai nghìn không trăm hai mươi hai")
        self.assertEqual(" ".join(g.num_to_words(150000)), "một trăm năm mươi nghìn")

    def test_chu_so_trong_loi_whisper(self):
        self.assertIn("phần trăm", g.expand_numbers("giảm 50%"))
        self.assertIn("một nghìn một trăm", g.expand_numbers("có 1.194 ký tự"))
        self.assertIn("phẩy", g.expand_numbers("5,71 đô"))


class ScoreTest(unittest.TestCase):
    def test_du_chu_thi_dat(self):
        r = g.score("[warm] Có mười lăm câu, khoá bí mật.", "Có 15 câu, khóa bí mật")
        self.assertEqual(r["cov"], 1.0)
        self.assertTrue(g.passes(r, 0.95))

    def test_mat_chu_so_thi_truot_du_do_phu_cao(self):
        ref = " ".join(["chữ"] * 40) + " mười lăm giây"
        r = g.score(ref, " ".join(["chữ"] * 40) + " lăm giây")
        self.assertGreater(r["cov"], 0.95)
        self.assertIn("muoi", r["miss_num"])
        self.assertFalse(g.passes(r, 0.95))

    def test_nuot_ca_ve_thi_truot(self):
        r = g.score("Mình mở file, đọc lại, rồi chạy thử từng câu một.", "Mình mở file rồi chạy thử")
        self.assertLess(r["cov"], 0.95)
        self.assertIn("doc", r["miss"])

    def test_hai_cach_doc_so(self):
        r = g.score("một nghìn một trăm chín mươi tư ký tự", "1.194 ký tự")
        self.assertEqual(r["cov"], 1.0)

    def test_bi_danh(self):
        r = g.score("Claude Code viết file.", "Cờ lốt cốt viết file", {"co": "claude", "lot": "", "cot": "code"})
        self.assertIn("claude", [w for w in g.tokens("Cờ lốt", {"co": "claude"})])
        self.assertGreaterEqual(r["cov"], 0.75)


class ScriptTest(unittest.TestCase):
    def test_doc_loi_tung_khung(self):
        md = "# SCRIPT\n\n**Speed:** 1.06\n\n## Line 1 — Mở (Frame 1)\n\n    [warm] Câu một.\n\n## Line 2 — Kết (Frame 2)\n\n**Pad:** 0.5\n\n    Câu hai.\n"
        self.assertEqual(g.script_lines(md), {1: "[warm] Câu một.", 2: "Câu hai."})


if __name__ == "__main__":
    unittest.main()
