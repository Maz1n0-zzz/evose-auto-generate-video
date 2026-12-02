"""Chấm một bản giọng OmniVoice: Whisper đếm chữ đúng, CTC bắt chỗ vấp.

Chuyển từ skill omnivoice-gen-voice, chốt 27/11/2026 sau hai vòng bị chê "hụt" và "cà lăm".

Whisper tự làm sạch chỗ vấp, nên nó không thấy "cà lăm". Lỗi cà lăm thật là một chỗ ngắt 0,2
tới 0,6 giây giữa câu, ở chỗ không có dấu phẩy. Chỉ CTC thấy, vì CTC không có mô hình ngôn
ngữ nên giữ nguyên từng âm tiết, kể cả âm lặp.

| Thành phần                                     | Điểm          |
|------------------------------------------------|---------------|
| Số chữ Whisper nghe khớp lời gốc               | +1 mỗi chữ    |
| Có chữ "agent" nghe đúng                        | +0,5 mỗi lần  |
| Mỗi cờ CTC (ngắt giữa câu, âm tiết lặp)         | -3            |
| Khoảng lặng trong câu dài hơn 700 ms            | -2            |
"""
import difflib
import re
import unicodedata

import numpy as np

SR = 24000
GAP_SEC = 0.2
LONG_SILENCE_MS = 700
# CTC khớp dưới mức này số âm tiết có dấu thì coi như không nghe ra gì, không kiểm được chỗ vấp.
# Đo trên 464 bản thật ngày 02/12/2026: thấp nhất 0,33, câu ngắn nhiều chữ tiếng Anh. Nên 0,3
# chỉ bắt file rác hay file lặng, không báo nhầm câu thường.
MIN_VI_MATCH = 0.3
MIN_VI_SYLLABLES = 4
# Whisper nghe "Ây jần" thành đủ kiểu. Gộp về một chữ để không trừ điểm oan.
_AGENT = re.compile(r"^(agent|agents|agen|eason|aigen|izen|ezen|ây|jần|ejen|aijen|asian|aiden|ethan)$")


def words(s):
    w = re.findall(r"[a-zà-ỹđ0-9]+", unicodedata.normalize("NFC", s.lower()))
    return ["agent" if _AGENT.match(x) else x for x in w]


def whisper_score(orig, heard):
    """Số chữ khớp giữa lời gốc và lời Whisper nghe, kèm danh sách chữ bị thiếu."""
    ref, hyp = words(orig), words(heard)
    sm = difflib.SequenceMatcher(None, ref, hyp, autojunk=False)
    match = sum(b.size for b in sm.get_matching_blocks())
    miss = [ref[i] for op, i1, i2, _, _ in sm.get_opcodes() if op in ("delete", "replace") for i in range(i1, i2)]
    return match, miss


def ctc_flags(spoken, syl, gap=GAP_SEC):
    """Chỗ ngắt giữa câu ở chỗ không có dấu câu, và âm tiết lặp không có trong lời.

    syl: [[âm tiết, đầu, cuối], ...] của CTC. Trả (cờ, khoảng nên cắt).
    """
    ref, punct = [], []
    for t in unicodedata.normalize("NFC", spoken.lower()).split():
        ws = re.findall(r"[a-zà-ỹđ]+", t)
        for k, w in enumerate(ws):
            ref.append(w)
            punct.append(k == len(ws) - 1 and bool(re.search(r"[,.:;!?…]$", t)))
    hyp = [s[0] for s in syl]
    sm = difflib.SequenceMatcher(None, ref, hyp, autojunk=False)
    m = {}
    for a, b, size in sm.get_matching_blocks():
        for k in range(size):
            m[b + k] = a + k
    flags, cuts = [], []
    vi = [i for i, w in enumerate(ref) if not w.isascii()]
    if len(vi) >= MIN_VI_SYLLABLES:
        ratio = len(set(m.values()) & set(vi)) / len(vi)
        if ratio < MIN_VI_MATCH:
            flags.append(f"CTC chỉ nghe ra {ratio:.0%} âm tiết, không kiểm được chỗ vấp")
    for j in range(1, len(syl)):
        g = syl[j][1] - syl[j - 1][2]
        if g > gap and j in m and j - 1 in m and m[j] == m[j - 1] + 1 and not punct[m[j - 1]]:
            flags.append(f"ngắt {g:.2f}s «{ref[m[j - 1]]} {ref[m[j]]}»")
            cuts.append((syl[j - 1][2] + 0.04, syl[j][1] - 0.04))
        if hyp[j] == hyp[j - 1] and not any(ref[i] == ref[i - 1] == hyp[j] for i in range(1, len(ref))):
            flags.append(f"lặp «{hyp[j]}»")
    return flags, cuts


def rut_ngat(x, cuts, sr=SR):
    """Cắt phần giữa của chỗ ngắt giữa câu, nối bằng crossfade 10 ms.

    Có câu cả bảy bản đều ngắt cùng một chỗ, sinh lại không cứu được, nên phải cắt.
    """
    f = int(sr * 0.01)
    for a, b in sorted(cuts, reverse=True):
        i, j = max(0, int(a * sr)), min(len(x), int(b * sr))
        if j - i < 2 * f:
            continue
        fade = x[i:i + f] * np.linspace(1, 0, f) + x[j - f:j] * np.linspace(0, 1, f)
        x = np.concatenate([x[:i], fade, x[j:]])
    return x


def trim(x, sr=SR):
    """Gọt lặng đầu và đuôi, trả (tiếng đã gọt, khoảng lặng dài nhất bên trong tính bằng ms)."""
    w = int(sr * 0.02)
    n = len(x) // w
    if n == 0:
        return x.copy(), 0
    db = 20 * np.log10(np.array([np.sqrt(np.mean(x[i * w:(i + 1) * w] ** 2)) + 1e-9 for i in range(n)]))
    idx = np.where(db > db.max() - 40)[0]
    s = max(0, idx[0] * w - int(sr * 0.06))
    e = min(len(x), (idx[-1] + 1) * w + int(sr * 0.12))
    y = x[s:e].copy()
    f = int(sr * 0.01)
    if len(y) > 2 * f:
        y[:f] *= np.linspace(0, 1, f)
        y[-f:] *= np.linspace(1, 0, f)
    run = longest = 0
    for quiet in db[idx[0]:idx[-1]] < db.max() - 40:
        run = run + 1 if quiet else 0
        longest = max(longest, run)
    return y, longest * 20


def score(orig, spoken, heard, syl, x, sr=SR):
    """Chấm một bản. Trả (điểm, tiếng đã sửa chỗ ngắt và gọt lặng, chi tiết)."""
    match, miss = whisper_score(orig, heard)
    flags, cuts = ctc_flags(spoken, syl)
    y, longest_ms = trim(rut_ngat(x, cuts, sr), sr)
    literal = len(re.findall(r"\bagents?\b", heard.lower()))
    sc = match + 0.5 * literal - 3 * len(flags) - (2 if longest_ms > LONG_SILENCE_MS else 0)
    return sc, y, {"thieu": miss, "vap": flags, "lang_ms": longest_ms, "nghe": heard}
