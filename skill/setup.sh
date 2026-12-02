#!/usr/bin/env bash
# Cài và kiểm máy cho skill dựng series bài giảng 16:9.
#
#   bash setup.sh           cài phần thuộc dự án (npm, Chrome cho render, giọng OmniVoice)
#   bash setup.sh --check   chỉ kiểm, không cài, không hỏi
#
# Script KHÔNG BAO GIỜ tự cài phần mềm hệ thống (brew, apt, choco). Thiếu thì in lệnh để bạn tự cài.
# Giọng đọc chạy trên máy, không cần khoá API. Cần Mac Apple Silicon và khoảng 9 GB ổ trống.

set -uo pipefail
cd "$(dirname "$0")"
ROOT="$(pwd)"
CHECK_ONLY=0
[ "${1:-}" = "--check" ] && CHECK_ONLY=1
HF="hyperframes@0.8.96"
MISS=0

ok()   { printf '  ĐẠT   %s\n' "$1"; }
bad()  { printf '  THIẾU  %s\n' "$1"; [ -n "${2:-}" ] && printf '         %s\n' "$2"; MISS=1; }
opt()  { printf '  (tuỳ chọn) THIẾU %s\n' "$1"; [ -n "${2:-}" ] && printf '         %s\n' "$2"; }
have() { command -v "$1" >/dev/null 2>&1; }

OS="$(uname -s)"
hint() { # hint <tên gói brew> <tên gói apt>
  if [ "$OS" = "Darwin" ]; then echo "Cài: brew install $1"; else echo "Cài: sudo apt install $2 (hoặc trình quản lý gói của bạn)"; fi
}

echo "== Bắt buộc"
if have node; then
  NV="$(node -p 'process.versions.node.split(".")[0]')"
  if [ "$NV" -ge 20 ]; then ok "Node $(node --version)"; else bad "Node >= 20 (đang có $(node --version))" "Cài bản LTS mới từ https://nodejs.org"; fi
else
  bad "Node >= 20" "Cài bản LTS từ https://nodejs.org"
fi
if have ffmpeg && have ffprobe && ffmpeg -version >/dev/null 2>&1; then ok "$(ffmpeg -version | head -1 | cut -c1-40)"; else bad "ffmpeg và ffprobe chạy được" "$(hint ffmpeg ffmpeg)"; fi
have python3 && ok "python3 $(python3 -c 'import sys;print(sys.version.split()[0])')" || bad "python3 (cổng nghe lại và dọn bản quay)" "$(hint python python3)"

if [ "$MISS" = 1 ]; then
  echo "Thiếu phần bắt buộc. Cài xong rồi chạy lại: bash setup.sh"
  exit 1
fi

echo "== Phần của dự án"
if [ "$CHECK_ONLY" = 0 ]; then
  echo "  … npm ci"
  npm ci --no-audit --no-fund >/dev/null 2>npm-ci.log || { bad "npm ci" "xem $ROOT/npm-ci.log"; exit 1; }
  echo "  … tải Chrome dùng để render (một lần)"
  npx --yes "$HF" browser ensure >/dev/null 2>&1 || bad "Chrome cho render" "Chạy tay: npx --yes $HF browser ensure"
fi
[ -d node_modules ] && ok "node_modules" || bad "node_modules" "Chạy: bash setup.sh"
npx --yes "$HF" browser path >/dev/null 2>&1 && ok "Chrome cho render" || bad "Chrome cho render" "Chạy: npx --yes $HF browser ensure"
FE="${HF_SKILLS_DIR:-$ROOT/vendor/hyperframes-skills}"
if [ -f "$FE/faceless-explainer/scripts/frame-packets.mjs" ]; then ok "skill faceless-explainer ở $FE"; else bad "skill faceless-explainer" "Không thấy $FE/faceless-explainer. Giải nén lại gói, hoặc sửa HF_SKILLS_DIR"; fi
if [ -d "$FE/hyperframes-animation/blueprints" ]; then ok "blueprints ở $FE/hyperframes-animation/blueprints"; else bad "blueprints của hyperframes-animation" "Không thấy $FE/hyperframes-animation/blueprints"; fi

echo "== Giọng đọc OmniVoice (chạy trên máy)"
if [ "$CHECK_ONLY" = 0 ] && ! bash scripts/omnivoice/setup.sh --check >/dev/null 2>&1; then
  echo "  … cài OmniVoice, tải model khoảng 7 GB (lần đầu 10 tới 20 phút)"
  bash scripts/omnivoice/setup.sh >omnivoice-setup.log 2>&1 || bad "cài OmniVoice" "xem $ROOT/omnivoice-setup.log"
fi
if bash scripts/omnivoice/setup.sh --check >/dev/null 2>&1; then
  ok "OmniVoice, 5 model và giọng mẫu"
else
  bad "giọng OmniVoice" "Chạy: bash scripts/omnivoice/setup.sh (cần Mac Apple Silicon). Xem chi tiết: bash scripts/omnivoice/setup.sh --check"
fi

echo "== Tuỳ chọn"
have asciinema && ok "asciinema" || opt "asciinema (quay terminal)" "$(hint asciinema asciinema)"
have agg && ok "agg" || opt "agg (dựng GIF từ bản quay)" "Cài: cargo install --git https://github.com/asciinema/agg (hoặc brew install agg trên Mac)"
have expect && ok "expect" || opt "expect (lái phiên agent khi quay)" "$(hint expect expect)"
have pdftoppm && ok "pdftoppm" || opt "pdftoppm (cắt hình bài arXiv)" "$(hint poppler poppler-utils)"
CH="${CHROME_PATH:-}"
for c in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "/Applications/Chromium.app/Contents/MacOS/Chromium" /usr/bin/google-chrome-stable /usr/bin/google-chrome /usr/bin/chromium-browser /usr/bin/chromium; do
  [ -z "$CH" ] && [ -x "$c" ] && CH="$c"
done
[ -n "$CH" ] && ok "Chrome cho chụp trang và quay trình duyệt" || opt "Chrome hoặc Chromium (lệnh capture và video:record-browser)" "Cài Google Chrome, hoặc đặt CHROME_PATH"
if [ -x .venv-asr/bin/python ] && .venv-asr/bin/python -c "import importlib.util as u,sys;sys.exit(0 if any(u.find_spec(m) for m in ('mlx_whisper','faster_whisper','whisper')) else 1)" 2>/dev/null; then
  ok "Whisper trong .venv-asr (cổng nghe lại)"
else
  if [ "$OS" = "Darwin" ] && [ "$(uname -m)" = "arm64" ]; then PKG=mlx-whisper; else PKG=faster-whisper; fi
  opt "Whisper cho cổng nghe lại" "Cài: python3 -m venv .venv-asr && .venv-asr/bin/pip install $PKG (tải model khoảng 1,5 GB ở lần chạy đầu)"
fi

echo "== Bài tự kiểm"
if [ -d node_modules ]; then
  if npx vitest run >vitest.log 2>&1; then ok "vitest: $(sed 's/\x1b\[[0-9;]*m//g' vitest.log | grep -E 'Tests +[0-9]+ passed' | sed 's/^ *//')"; else bad "npx vitest run" "xem $ROOT/vitest.log"; fi
fi
python3 -I tools/asr_gate_test.py >/dev/null 2>&1 && ok "tools/asr_gate_test.py" || bad "tools/asr_gate_test.py" "Chạy: python3 -I tools/asr_gate_test.py"

if [ "$MISS" = 1 ]; then echo "Còn mục THIẾU ở trên."; exit 1; fi
echo "Sẵn sàng. Mở SKILL.md và bắt đầu từ Bước 1."
