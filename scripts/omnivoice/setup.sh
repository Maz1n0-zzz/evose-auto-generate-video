#!/usr/bin/env bash
# Cài giọng OmniVoice cho `npm run video:voice`.
#
#   bash scripts/omnivoice/setup.sh           cài venv, tải model, đọc thử một câu
#   bash scripts/omnivoice/setup.sh --check   chỉ kiểm, không cài gì
#
# Mọi thứ nằm trong <repo>/.omnivoice (đã gitignore): venv khoảng 1,2 GB, model khoảng 7 GB.
# Đã có sẵn bản cài ở chỗ khác thì đặt OMNIVOICE_HOME trỏ tới đó, script dùng lại.
#
# Chỉ chạy trên Mac Apple Silicon. Whisper đi qua mlx, mà mlx chỉ có trên Apple Silicon.
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
HOME_DIR="${OMNIVOICE_HOME:-$REPO/.omnivoice}"
VENV="$HOME_DIR/.venv"
PY="$VENV/bin/python"
export HF_HOME="${OMNIVOICE_HF_HOME:-$HOME_DIR/hf}"
CHECK_ONLY=0
[ "${1:-}" = "--check" ] && CHECK_ONLY=1

MODELS=(
  "splendor1811/omnivoice-vietnamese"
  "k2-fsa/OmniVoice"
  "eustlb/higgs-audio-v2-tokenizer"
  "mlx-community/whisper-large-v3-turbo"
  "nguyenvulebinh/wav2vec2-base-vietnamese-250h"
)

ok()  { printf '  \033[32m✓\033[0m %s\n' "$1"; }
bad() { printf '  \033[31m✗\033[0m %s. %s\n' "$1" "$2"; FAILED=1; }
FAILED=0

echo "OmniVoice: $HOME_DIR"

if [ "$(uname -s)" != "Darwin" ] || [ "$(uname -m)" != "arm64" ]; then
  bad "máy không phải Mac Apple Silicon" "Giọng OmniVoice cần mlx-whisper, chỉ chạy trên Mac M1 trở lên"
  exit 1
fi
command -v ffmpeg >/dev/null && ok "ffmpeg" || bad "thiếu ffmpeg" "Cài: brew install ffmpeg"
for f in ref.wav ref.txt; do
  [ -s "$REPO/voices/nhat-phong/$f" ] && ok "giọng mẫu $f" || bad "thiếu voices/nhat-phong/$f" "Lấy lại từ repo hoặc gói gốc"
done

if [ "$CHECK_ONLY" = 0 ] && [ ! -x "$PY" ]; then
  BASE=""
  for c in python3.11 python3.12 python3.10; do command -v "$c" >/dev/null && { BASE="$c"; break; }; done
  [ -z "$BASE" ] && { bad "không có Python 3.10 tới 3.12" "Cài: brew install python@3.11"; exit 1; }
  echo "… tạo venv bằng $BASE"
  mkdir -p "$HOME_DIR"
  "$BASE" -m venv "$VENV"
  "$PY" -m pip install -q --upgrade pip
fi
if [ "$CHECK_ONLY" = 0 ]; then
  echo "… cài thư viện (lần đầu mất vài phút)"
  REQ="$REPO/scripts/omnivoice/requirements.txt"
  # Venv dựng bằng uv không có pip, nên cài qua uv. Không có uv thì bật pip có sẵn của Python.
  if "$PY" -m pip --version >/dev/null 2>&1; then
    "$PY" -m pip install -q -r "$REQ"
  elif command -v uv >/dev/null; then
    uv pip install -q --python "$PY" -r "$REQ"
  else
    "$PY" -m ensurepip -q && "$PY" -m pip install -q -r "$REQ"
  fi
fi
[ -x "$PY" ] && ok "venv $VENV" || bad "chưa có venv" "Chạy: bash scripts/omnivoice/setup.sh"

if [ -x "$PY" ]; then
  if [ "$CHECK_ONLY" = 0 ]; then
    echo "… tải model vào $HF_HOME (lần đầu khoảng 7 GB)"
    "$PY" - "${MODELS[@]}" <<'EOF'
import sys
from huggingface_hub import snapshot_download
for m in sys.argv[1:]:
    print(f"  tải {m}", flush=True)
    snapshot_download(m)
EOF
  fi
  for m in "${MODELS[@]}"; do
    d="$HF_HOME/hub/models--${m//\//--}"
    [ -d "$d/snapshots" ] && ok "model $m" || bad "thiếu model $m" "Chạy: bash scripts/omnivoice/setup.sh"
  done
fi

if [ "$FAILED" = 0 ] && [ "$CHECK_ONLY" = 0 ]; then
  echo "… đọc thử một câu"
  TMP="$(mktemp -d)"
  trap 'rm -rf "$TMP"' EXIT
  cat > "$TMP/job.json" <<EOF
{"model": "splendor1811/omnivoice-vietnamese",
 "ref_wav": "$REPO/voices/nhat-phong/ref.wav",
 "ref_text": $("$PY" -c 'import json,sys; print(json.dumps(open(sys.argv[1]).read().strip()))' "$REPO/voices/nhat-phong/ref.txt"),
 "steps": 32, "speed": 1.06,
 "items": [{"id": "thu", "text": "Xin chào, đây là giọng đọc thử.", "out": "$TMP/thu.wav"}]}
EOF
  HF_HUB_OFFLINE=1 "$PY" "$REPO/scripts/omnivoice/omnivoice_lines.py" gen "$TMP/job.json" "$TMP/res.json" 2>/dev/null
  [ -s "$TMP/thu.wav" ] && ok "đọc thử được một câu" || bad "đọc thử không ra tiếng" "Xem log bằng cách chạy lại không có 2>/dev/null"
fi

if [ "$FAILED" = 0 ]; then
  echo "Xong. Làm giọng: npm run video:voice -- <thư mục video>"
else
  echo "Còn lỗi ở trên, sửa xong chạy lại."
  exit 1
fi
