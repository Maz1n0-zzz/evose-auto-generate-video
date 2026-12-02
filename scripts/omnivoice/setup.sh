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

# Mỗi model ghim một commit, là đúng bản đã chạy và nghe thử ngày 02/12/2026. Chủ repo có đẩy
# bản mới thì máy vẫn tải bản cũ. Đổi bản thì đổi SHA ở đây, rồi nghe lại trước khi commit.
MODELS=(
  "splendor1811/omnivoice-vietnamese@f70093f90d78a5b790ff0f066b3629ebcc33cb5d"
  "k2-fsa/OmniVoice@3fc979d1cd72492cd679c5ac2611e0d7ac047ba1"
  "eustlb/higgs-audio-v2-tokenizer@0e3a9177c2991016b8e5e17d23aa474ee665bef2"
  "mlx-community/whisper-large-v3-turbo@a4aaeec0636e6fef84abdcbe3544cb2bf7e9f6fb"
  "nguyenvulebinh/wav2vec2-base-vietnamese-250h@69e9000591623e5a4fc2f502407860bcdc0de0b2"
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
  # numpy 2.4 cần Python 3.11 trở lên. Lockfile dựng và kiểm trên 3.11.
  for c in python3.11 python3.12; do command -v "$c" >/dev/null && { BASE="$c"; break; }; done
  [ -z "$BASE" ] && { bad "không có Python 3.11 hoặc 3.12" "Cài: brew install python@3.11"; exit 1; }
  echo "… tạo venv bằng $BASE"
  mkdir -p "$HOME_DIR"
  "$BASE" -m venv "$VENV"
  "$PY" -m pip install -q --upgrade pip
fi
if [ "$CHECK_ONLY" = 0 ]; then
  echo "… cài thư viện (lần đầu mất vài phút)"
  # Cài từ lockfile kèm hash: mọi gói, kể cả gói kéo theo, phải khớp đúng file đã kiểm.
  # Dựng lại lockfile sau khi đổi requirements.txt, xem đầu file requirements.lock.
  REQ="$REPO/scripts/omnivoice/requirements.lock"
  # Venv dựng bằng uv không có pip, nên cài qua uv. Không có uv thì bật pip có sẵn của Python.
  if "$PY" -m pip --version >/dev/null 2>&1; then
    "$PY" -m pip install -q --require-hashes -r "$REQ"
  elif command -v uv >/dev/null; then
    uv pip install -q --require-hashes --python "$PY" -r "$REQ"
  else
    "$PY" -m ensurepip -q && "$PY" -m pip install -q --require-hashes -r "$REQ"
  fi
fi
[ -x "$PY" ] && ok "venv $VENV" || bad "chưa có venv" "Chạy: bash scripts/omnivoice/setup.sh"

if [ -x "$PY" ]; then
  if [ "$CHECK_ONLY" = 0 ]; then
    echo "… tải model vào $HF_HOME (lần đầu khoảng 7 GB)"
    "$PY" - "${MODELS[@]}" <<'EOF'
import os
import sys
from huggingface_hub import snapshot_download
from huggingface_hub.constants import HF_HUB_CACHE

# Chỉ tải file model cần. Bỏ ảnh, file mẫu, và bộ LM 4-gram của wav2vec2 mà pipeline không dùng.
ALLOW = ["*.json", "*.safetensors", "*.bin", "*.txt", "*.jinja", "*.model", "*.md", "*LICENSE*"]
for spec in sys.argv[1:]:
    repo, sha = spec.split("@")
    print(f"  tải {repo}@{sha[:7]}", flush=True)
    snapshot_download(repo, revision=sha, allow_patterns=ALLOW)
    # Lúc chạy model đọc offline qua refs/main, nên trỏ refs/main vào đúng bản đã ghim.
    ref = os.path.join(HF_HUB_CACHE, "models--" + repo.replace("/", "--"), "refs", "main")
    os.makedirs(os.path.dirname(ref), exist_ok=True)
    with open(ref, "w") as f:
        f.write(sha)
EOF
  fi
  for spec in "${MODELS[@]}"; do
    m="${spec%@*}" sha="${spec#*@}"
    d="$HF_HOME/hub/models--${m//\//--}"
    if [ -d "$d/snapshots/$sha" ] && [ "$(cat "$d/refs/main" 2>/dev/null)" = "$sha" ]; then
      ok "model $m@${sha:0:7}"
    else
      bad "thiếu model $m đúng bản ${sha:0:7}" "Chạy: bash scripts/omnivoice/setup.sh"
    fi
  done
fi

if [ "$FAILED" = 0 ] && [ "$CHECK_ONLY" = 0 ]; then
  echo "… đọc thử một câu"
  TMP="$(mktemp -d)"
  trap 'rm -rf "$TMP"' EXIT
  # Dựng JSON bằng json.dumps, để đường dẫn có dấu nháy hay dấu \ không làm hỏng file.
  "$PY" - "$REPO" "$TMP" > "$TMP/job.json" <<'EOF'
import json, os, sys
repo, tmp = sys.argv[1:]
voice = os.path.join(repo, "voices", "nhat-phong")
print(json.dumps({
    "model": "splendor1811/omnivoice-vietnamese",
    "ref_wav": os.path.join(voice, "ref.wav"),
    "ref_text": open(os.path.join(voice, "ref.txt"), encoding="utf-8").read().strip(),
    "steps": 32, "speed": 1.06,
    "items": [{"id": "thu", "text": "Xin chào, đây là giọng đọc thử.", "out": os.path.join(tmp, "thu.wav")}],
}, ensure_ascii=False))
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
