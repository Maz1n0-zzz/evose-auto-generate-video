"""Test phần không cần model của omnivoice_lines.py."""
import os
import tempfile
import unittest

from omnivoice_lines import atomic_path, choose, validate_pick_item


class Choose(unittest.TestCase):
    def test_mot_ban_loi_chi_bi_loai(self):
        def scorer(c):
            if c == "hong.wav":
                raise ValueError("vỡ")
            return {"a.wav": 1.0, "b.wav": 3.0}[c], "tieng", {"c": c}
        sc, cand, y, info = choose(["a.wav", "hong.wav", "b.wav"], scorer)
        self.assertEqual((sc, cand), (3.0, "b.wav"))

    def test_moi_ban_deu_loi_thi_bao_ro(self):
        def scorer(c):
            raise ValueError("vỡ")
        with self.assertRaisesRegex(RuntimeError, "mọi bản"):
            choose(["a.wav"], scorer)


class ValidatePick(unittest.TestCase):
    def test_dong_khong_co_phan_nao(self):
        with self.assertRaisesRegex(ValueError, "không có phần"):
            validate_pick_item({"id": "01", "parts": []})

    def test_phan_khong_co_ban_sinh(self):
        with self.assertRaisesRegex(ValueError, "không có bản"):
            validate_pick_item({"id": "01", "parts": [{"cands": [], "pause": 0.2}]})

    def test_quang_nghi_am(self):
        with self.assertRaisesRegex(ValueError, "quãng nghỉ"):
            validate_pick_item({"id": "01", "parts": [{"cands": ["a.wav"], "pause": -1}]})


class AtomicPath(unittest.TestCase):
    def test_loi_giua_chung_khong_de_lai_file_do_dang(self):
        d = tempfile.mkdtemp()
        out = os.path.join(d, "kq.json")
        with open(out, "w") as f:
            f.write("cu")
        with self.assertRaises(RuntimeError):
            with atomic_path(out) as tmp:
                with open(tmp, "w") as f:
                    f.write("do dang")
                raise RuntimeError("hỏng")
        self.assertEqual(open(out).read(), "cu")
        self.assertEqual(os.listdir(d), ["kq.json"])

    def test_xong_thi_thay_file_dich_va_giu_duoi(self):
        d = tempfile.mkdtemp()
        out = os.path.join(d, "a.wav")
        with atomic_path(out) as tmp:
            self.assertTrue(tmp.endswith(".wav"))
            with open(tmp, "w") as f:
                f.write("moi")
        self.assertEqual(open(out).read(), "moi")
        self.assertEqual(os.listdir(d), ["a.wav"])


if __name__ == "__main__":
    unittest.main()
