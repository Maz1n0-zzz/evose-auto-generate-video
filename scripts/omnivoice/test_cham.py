"""Test bộ chấm giọng. Chạy bằng python của venv OmniVoice:

    .omnivoice/.venv/bin/python -m unittest discover -s scripts/omnivoice -p 'test_*.py'
"""
import unittest

import numpy as np

from cham import SR, ctc_flags, rut_ngat, score, trim, whisper_score


def syl(*items):
    """("chữ", đầu, cuối), ... thành định dạng CTC."""
    return [list(i) for i in items]


class WhisperScore(unittest.TestCase):
    def test_dem_chu_khop_va_chu_thieu(self):
        match, miss = whisper_score("Gemini, ChatGPT hay Claude", "ChatGPT hay Claude")
        self.assertEqual(match, 3)
        self.assertEqual(miss, ["gemini"])

    def test_agent_nghe_sai_mat_chu_van_tinh_la_dung(self):
        match, miss = whisper_score("Một Agent mới", "Một Aiden mới")
        self.assertEqual((match, miss), (3, []))


class CtcFlags(unittest.TestCase):
    def test_ngat_giua_cau_khong_co_dau_phay_la_ca_lam(self):
        flags, cuts = ctc_flags("tra cứu dữ liệu", syl(("tra", 0, .2), ("cứu", .2, .4), ("dữ", .8, 1.0), ("liệu", 1.0, 1.2)))
        self.assertEqual(len(flags), 1)
        self.assertIn("cứu dữ", flags[0])
        self.assertEqual(len(cuts), 1)

    def test_ngat_sau_dau_phay_thi_dung(self):
        flags, _ = ctc_flags("tra cứu, dữ liệu", syl(("tra", 0, .2), ("cứu", .2, .4), ("dữ", .8, 1.0), ("liệu", 1.0, 1.2)))
        self.assertEqual(flags, [])

    def test_ngat_ngan_duoi_nguong_thi_bo_qua(self):
        flags, _ = ctc_flags("tra cứu dữ liệu", syl(("tra", 0, .2), ("cứu", .2, .4), ("dữ", .55, .7), ("liệu", .7, .9)))
        self.assertEqual(flags, [])

    def test_am_tiet_lap_khong_co_trong_loi(self):
        flags, _ = ctc_flags("đang làm", syl(("đang", 0, .2), ("đang", .2, .4), ("làm", .4, .6)))
        self.assertEqual(flags, ["lặp «đang»"])

    def test_lap_co_trong_loi_thi_khong_bao(self):
        flags, _ = ctc_flags("từ từ thôi", syl(("từ", 0, .2), ("từ", .2, .4), ("thôi", .4, .6)))
        self.assertEqual(flags, [])


def tone(sec, sr=SR):
    t = np.arange(int(sr * sec)) / sr
    return (0.3 * np.sin(2 * np.pi * 220 * t)).astype(np.float32)


def silence(sec, sr=SR):
    return np.zeros(int(sr * sec), dtype=np.float32)


class Audio(unittest.TestCase):
    def test_rut_ngat_cat_dung_do_dai(self):
        x = np.concatenate([tone(.5), silence(.4), tone(.5)])
        y = rut_ngat(x, [(0.54, 0.86)])
        self.assertAlmostEqual(len(y) / SR, 1.4 - 0.32 + 0.01, places=2)

    def test_trim_got_lang_dau_duoi_va_do_lang_trong(self):
        x = np.concatenate([silence(.5), tone(.3), silence(.8), tone(.3), silence(.5)])
        y, longest = trim(x)
        self.assertLess(len(y) / SR, 1.4 + 0.2)
        self.assertGreaterEqual(longest, 700)

    def test_ban_vap_thua_ban_sach(self):
        x = np.concatenate([tone(.4), tone(.4)])
        sach = syl(("tra", 0, .2), ("cứu", .2, .4), ("dữ", .45, .6), ("liệu", .6, .8))
        vap = syl(("tra", 0, .2), ("cứu", .2, .4), ("dữ", .8, 1.0), ("liệu", 1.0, 1.2))
        a, _, _ = score("tra cứu dữ liệu", "tra cứu dữ liệu", "tra cứu dữ liệu", sach, x)
        b, _, info = score("tra cứu dữ liệu", "tra cứu dữ liệu", "tra cứu dữ liệu", vap, x)
        self.assertEqual(a - b, 3)
        self.assertEqual(len(info["vap"]), 1)


if __name__ == "__main__":
    unittest.main()


class ReviewFixes(unittest.TestCase):
    def test_rut_ngat_doan_cat_vuot_cuoi_file_khong_sap(self):
        x = np.ones(SR, dtype=np.float32)
        y = rut_ngat(x, [(0.9, 1.5)])
        self.assertLess(len(y), len(x))

    def test_ctc_khong_nghe_ra_gi_thi_bao_khong_kiem_duoc(self):
        flags, _ = ctc_flags("tôi đang đọc một câu tiếng việt rất dài",
                             syl(("ờ", 0, .2), ("ạ", .3, .5)))
        self.assertTrue(any("không kiểm được" in f for f in flags), flags)

    def test_cau_nhieu_chu_tieng_anh_khong_bi_bao_nham(self):
        flags, _ = ctc_flags("bước ba, vào workflow, nối hai node",
                             syl(("bước", 0, .2), ("ba", .2, .4), ("vào", .5, .7), ("uốc", .7, .9),
                                 ("phlâu", .9, 1.1), ("nối", 1.2, 1.4), ("hai", 1.4, 1.6), ("nốt", 1.6, 1.8)))
        self.assertEqual(flags, [])
