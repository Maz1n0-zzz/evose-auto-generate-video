#!/usr/bin/env python3
"""
Cổng nghe lại giọng đọc: Whisper chép lại từng NN.mp3 rồi so với lời trong SCRIPT.md.

    python3 -I tools/asr-gate.py <thư mục chương> [--lines 3,5] [--min 0.95] [--model <tên>] [--json <file>]

Một dòng ĐẠT khi:
  1. độ phủ chữ >= --min (mặc định 0.95): tỉ lệ chữ trong lời được Whisper nghe thấy, đúng thứ tự,
  2. không mất chữ số nào (một, hai, mươi, trăm, nghìn, phần trăm...).

So khớp sau khi bỏ dấu và dấu câu, nên "khoá" với "khóa" là một. Whisper viết số bằng chữ số
("15", "1.194", "50%") thì đổi sang chữ trước khi so. Whisper nghe nhầm tên riêng ("Claude Code"
thành "Cờ lốt cốt") thì thêm bí danh vào <thư mục chương>/asr-alias.json:
    {"cot": "code", "lot": "claude"}
khoá là chữ Whisper viết (đã bỏ dấu), giá trị là chữ trong lời.

Mã thoát: 0 khi mọi dòng đạt, 1 khi có dòng trượt, 2 khi thiếu Whisper hay sai tham số.
In JSON: {"fail": [3, 7], "detail": {"3": {"cov": 0.91, "miss": [...], "miss_num": [...], "asr": "..."}}}

Cần MỘT trong ba gói Python, cài trong venv riêng (setup.sh in cách cài):
  mlx-whisper     máy Mac chip Apple, nhanh nhất
  faster-whisper  mọi máy, chạy CPU được
  openai-whisper  bản gốc, chậm hơn
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import unicodedata
from pathlib import Path

DIGITS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"]

# Chữ chỉ số, sau khi bỏ dấu. Mất một chữ trong nhóm này là đổi nghĩa câu, nên trượt ngay.
NUM_WORDS = {
    "khong", "mot", "hai", "ba", "bon", "nam", "sau", "bay", "tam", "chin", "muoi", "muoi",
    "mot", "lam", "tu", "tram", "linh", "nghin", "trieu", "ty", "phan", "phay", "nua",
}
# "năm" (số 5) và "năm" (năm 2022) bỏ dấu ra cùng một chữ. Chấp nhận báo dư hơn bỏ sót.

# Hai cách viết cùng một chữ, quy về một (đã bỏ dấu).
CANON = {"le": "linh", "ngan": "nghin", "ti": "ty", "okay": "ok", "oke": "ok"}


def fold(s: str) -> str:
    """Chữ thường, bỏ dấu, đ thành d. Giữ chữ cái và chữ số."""
    s = unicodedata.normalize("NFD", s.lower().replace("đ", "d").replace("Đ", "d"))
    return "".join(c for c in s if unicodedata.category(c) != "Mn")


def read_three(n: int, full: bool) -> list[str]:
    """Đọc một nhóm ba chữ số. `full` = phải đọc cả hàng trăm dù bằng 0 (nhóm không đứng đầu)."""
    h, t, u = n // 100, (n // 10) % 10, n % 10
    out: list[str] = []
    if h or full:
        out += [DIGITS[h], "trăm"]
    if t == 0:
        if u:
            if out:
                out.append("linh")
            out.append(DIGITS[u])
    elif t == 1:
        out.append("mười")
        if u:
            out.append("lăm" if u == 5 else DIGITS[u])
    else:
        out += [DIGITS[t], "mươi"]
        if u:
            out.append({1: "mốt", 5: "lăm"}.get(u, DIGITS[u]))
    return out


def num_to_words(n: int) -> list[str]:
    """Số nguyên không âm sang chữ tiếng Việt, tới hàng tỷ."""
    if n == 0:
        return ["không"]
    units = ["", "nghìn", "triệu", "tỷ"]
    groups = []
    while n:
        groups.append(n % 1000)
        n //= 1000
    if len(groups) > len(units):
        return [str(x) for x in groups]
    out: list[str] = []
    for i in range(len(groups) - 1, -1, -1):
        g = groups[i]
        if g == 0:
            continue
        out += read_three(g, full=bool(out))
        if units[i]:
            out.append(units[i])
    return out


NUM_RE = re.compile(r"\d+(?:[.,]\d+)*%?")


def expand_numbers(text: str) -> str:
    """'1.194' -> 'một nghìn một trăm chín mươi tư', '5,71' -> 'năm phẩy bảy mươi mốt', '50%' -> '... phần trăm'."""

    def one(m: re.Match[str]) -> str:
        tok = m.group(0)
        pct = tok.endswith("%")
        tok = tok.rstrip("%")
        words: list[str] = []
        parts = re.split(r"[.,]", tok)
        # Dấu chấm ngăn nghìn (1.194) khi mọi nhóm sau đủ ba chữ số. Dấu phẩy là thập phân.
        if "." in tok and all(len(p) == 3 for p in parts[1:]) and "," not in tok:
            words = num_to_words(int("".join(parts)))
        elif "," in tok or "." in tok:
            a, b = re.split(r"[.,]", tok, maxsplit=1)
            words = num_to_words(int(a)) + ["phẩy"] + num_to_words(int(re.sub(r"\D", "", b) or "0"))
        else:
            words = num_to_words(int(tok))
        if pct:
            words += ["phần", "trăm"]
        return " " + " ".join(words) + " "

    return NUM_RE.sub(one, text)


def tokens(text: str, alias: dict[str, str] | None = None) -> list[str]:
    text = re.sub(r"\[[a-z ]+\]", " ", text)  # thẻ cảm xúc
    text = expand_numbers(text)
    out = []
    for w in re.findall(r"[^\W_]+", fold(text)):
        w = CANON.get(w, w)
        if alias:
            w = alias.get(w, w)
        out.append(w)
    return out


# Cặp chữ số đọc hai kiểu đều đúng: "chín mươi tư" và "chín mươi bốn", "mười lăm" và "mười năm".
SAME = {frozenset(("tu", "bon")), frozenset(("lam", "nam"))}


def same(x: str, y: str) -> bool:
    return x == y or frozenset((x, y)) in SAME


def lcs_matched(a: list[str], b: list[str]) -> list[bool]:
    """Chữ nào của `a` khớp được với `b` theo đúng thứ tự (dãy con chung dài nhất)."""
    n, m = len(a), len(b)
    dp = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n - 1, -1, -1):
        for j in range(m - 1, -1, -1):
            dp[i][j] = dp[i + 1][j + 1] + 1 if same(a[i], b[j]) else max(dp[i + 1][j], dp[i][j + 1])
    hit = [False] * n
    i = j = 0
    while i < n and j < m:
        if same(a[i], b[j]) and dp[i][j] == dp[i + 1][j + 1] + 1:
            hit[i] = True
            i += 1
            j += 1
        elif dp[i + 1][j] >= dp[i][j + 1]:
            i += 1
        else:
            j += 1
    return hit


def score(script_text: str, asr_text: str, alias: dict[str, str] | None = None) -> dict:
    ref = tokens(script_text, alias)
    hyp = tokens(asr_text, alias)
    hit = lcs_matched(ref, hyp)
    miss = [w for w, h in zip(ref, hit) if not h]
    return {
        "cov": round(sum(hit) / len(ref), 3) if ref else 1.0,
        "miss": miss,
        "miss_num": [w for w in miss if w in NUM_WORDS],
    }


def passes(r: dict, min_cov: float) -> bool:
    return r["cov"] >= min_cov and not r["miss_num"]


LINE_RE = re.compile(r"^##\s+Line\s+\d+.*\(Frame\s+(\d+)\)", re.I)


def script_lines(md: str) -> dict[int, str]:
    """Lời từng khung trong SCRIPT.md: các dòng thụt 4 dấu cách dưới tiêu đề `## Line N — ... (Frame F)`."""
    out: dict[int, list[str]] = {}
    cur: int | None = None
    for line in md.splitlines():
        m = LINE_RE.match(line)
        if m:
            cur = int(m.group(1))
            out[cur] = []
        elif line.startswith("## "):
            cur = None
        elif cur is not None and line.startswith("    ") and line.strip():
            out[cur].append(line.strip())
    return {k: " ".join(v) for k, v in out.items() if v}


def transcriber(model: str | None):
    """Trả về hàm path -> chữ, dùng gói Whisper đầu tiên có trên máy."""
    try:
        import mlx_whisper  # type: ignore

        name = model or "mlx-community/whisper-large-v3-turbo"
        return lambda p: mlx_whisper.transcribe(p, path_or_hf_repo=name, language="vi")["text"]
    except ImportError:
        pass
    try:
        from faster_whisper import WhisperModel  # type: ignore

        wm = WhisperModel(model or "large-v3-turbo", device="auto", compute_type="auto")
        return lambda p: " ".join(s.text for s in wm.transcribe(p, language="vi", beam_size=5)[0])
    except ImportError:
        pass
    try:
        import whisper  # type: ignore

        wm = whisper.load_model(model or "turbo")
        return lambda p: wm.transcribe(p, language="vi")["text"]
    except ImportError:
        pass
    return None


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description="Cổng nghe lại giọng đọc bằng Whisper")
    ap.add_argument("dir")
    ap.add_argument("--lines", help="chỉ soát các khung này, vd 3,5")
    ap.add_argument("--min", type=float, default=0.95)
    ap.add_argument("--model")
    ap.add_argument("--json", help="ghi kết quả ra file này")
    a = ap.parse_args(argv)

    d = Path(a.dir)
    sp = d / "SCRIPT.md"
    if not sp.exists():
        print(f"không thấy {sp}", file=sys.stderr)
        return 2
    lines = script_lines(sp.read_text(encoding="utf-8"))
    want = [int(x) for x in a.lines.split(",")] if a.lines else sorted(lines)
    bad = [f for f in want if f not in lines]
    if bad:
        print(f"SCRIPT.md không có khung {bad}", file=sys.stderr)
        return 2
    alias_p = d / "asr-alias.json"
    alias = {fold(k): fold(v) for k, v in json.loads(alias_p.read_text(encoding="utf-8")).items()} if alias_p.exists() else None

    tr = transcriber(a.model)
    if tr is None:
        print(
            "chưa có Whisper. Cài một trong ba vào venv riêng rồi chạy lại bằng python của venv đó:\n"
            "  python3 -m venv .venv-asr && .venv-asr/bin/pip install faster-whisper\n"
            "  (Mac chip Apple: .venv-asr/bin/pip install mlx-whisper)",
            file=sys.stderr,
        )
        return 2

    detail = {}
    for f in want:
        mp3 = d / "assets" / "voice" / f"{f:02d}.mp3"
        if not mp3.exists():
            print(f"không thấy {mp3}", file=sys.stderr)
            return 2
        asr = tr(str(mp3)).strip()
        r = score(lines[f], asr, alias)
        detail[str(f)] = {**r, "asr": asr}
        print(f"khung {f}: phủ {r['cov']:.3f}{' ĐẠT' if passes(r, a.min) else ' TRƯỢT'}  thiếu: {' '.join(r['miss']) or '-'}", file=sys.stderr)
    fail = [int(k) for k, v in detail.items() if not passes(v, a.min)]
    out = json.dumps({"fail": fail, "detail": detail}, ensure_ascii=False, indent=1)
    if a.json:
        Path(a.json).write_text(out, encoding="utf-8")
    print(out)
    return 1 if fail else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
