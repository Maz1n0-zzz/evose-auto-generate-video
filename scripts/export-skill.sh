#!/usr/bin/env bash
# Đóng gói skill dựng series bài giảng thành dist/video-series-skill/ và dist/video-series-skill.zip.
#
#   bash scripts/export-skill.sh
#
# Lấy file từ commit HEAD (git archive), không lấy từ cây làm việc: file chưa commit, output/, node_modules,
# .env* và mọi thứ chưa được git theo dõi không bao giờ lọt vào gói.
# Bản đóng gói trước (nếu có) được dời sang dist/.cu-<giờ>/, không xoá.
# Cuối cùng là lưới chặn: gói chứa tên thương hiệu của repo, đường dẫn máy riêng, chuỗi giống khoá API
# hay file .env thì script dừng với mã 1 và không tạo zip.

set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
NAME="video-series-skill"
OUT="dist/$NAME"
ZIP="dist/$NAME.zip"

if ! git diff --quiet HEAD -- skill src scripts template brands/series-16x9 assets/sfx voices vendor package.json; then
  echo "⚠ có thay đổi chưa commit trong các thư mục được đóng gói. Gói lấy từ HEAD, thay đổi đó KHÔNG vào gói."
fi

mkdir -p dist
STAMP="$(date +%Y%m%d-%H%M%S)"
if [ -e "$OUT" ] || [ -e "$ZIP" ]; then
  mkdir -p "dist/.cu-$STAMP"
  [ -e "$OUT" ] && mv "$OUT" "dist/.cu-$STAMP/"
  [ -e "$ZIP" ] && mv "$ZIP" "dist/.cu-$STAMP/"
fi
mkdir -p "$OUT"

# 1. Pipeline. Chỉ những gì cần để dựng chương 16:9 bằng bộ nhận diện trung tính.
git archive --format=tar HEAD -- \
  src scripts/capture-screenshot.js scripts/capture-helpers.js scripts/omnivoice \
  template brands/series-16x9 assets/sfx tests/fixtures vendor/hyperframes-skills \
  voices/nhat-phong/ref.wav voices/nhat-phong/ref.txt \
  package.json package-lock.json tsconfig.json vitest.config.ts LICENSE \
  ':(exclude)template/brand' \
  ':(exclude)src/video/brand-ai-engineer.test.ts' \
  ':(exclude)src/**/*.truoc-*' \
  | tar -x -C "$OUT"

# 2. Skill: SKILL.md, references, templates, tools, examples, setup.sh, README, NOTICE nằm ở gốc gói.
git archive --format=tar HEAD:skill | tar -x -C "$OUT"
mv "$OUT/gitignore" "$OUT/.gitignore"
chmod +x "$OUT/setup.sh" "$OUT/tools/quay-terminal/"*.sh "$OUT/tools/quay-terminal/agent.exp"

# 3. package.json trung tính: tên, mô tả, từ khoá. Giữ nguyên dependency và lệnh.
node -e '
  const fs = require("fs");
  const p = process.argv[1];
  const j = JSON.parse(fs.readFileSync(p, "utf8"));
  j.name = "video-series-skill";
  j.description = "Agent skill: dựng series bài giảng YouTube 16:9 tiếng Việt bằng HyperFrames và giọng OmniVoice chạy trên máy";
  j.keywords = ["video", "lecture", "youtube", "vietnamese", "hyperframes", "agent-skill"];
  delete j.author;
  fs.writeFileSync(p, JSON.stringify(j, null, 2) + "\n");
' "$OUT/package.json"
node -e '
  const fs = require("fs");
  const p = process.argv[1];
  const j = JSON.parse(fs.readFileSync(p, "utf8"));
  j.name = "video-series-skill";
  if (j.packages && j.packages[""]) j.packages[""].name = "video-series-skill";
  fs.writeFileSync(p, JSON.stringify(j, null, 2) + "\n");
' "$OUT/package-lock.json"

# 4. Lưới chặn. Mỗi mục in tên file vi phạm.
FAIL=0
check() { # check <mô tả> <lệnh in danh sách vi phạm>
  local hits
  hits="$(eval "$2" || true)"
  if [ -n "$hits" ]; then echo "✗ $1:"; echo "$hits" | head -20 | sed 's/^/    /'; FAIL=1; else echo "✓ không có $1"; fi
}
cd "$OUT"
check "tên thương hiệu của repo (evose)" "grep -rIil 'evose' . --exclude=LICENSE"
check "đường dẫn máy riêng" "grep -rIl -e '/Users/[a-z]' -e '/home/[a-z][a-z]*/' -e 'mazino' -i ."
check "script gửi tin nội bộ (lark)" "grep -rIil -e 'bao-lark' -e 'larksuite' ."
check "chuỗi giống khoá API" "grep -rIEl -e 'sk_[A-Za-z0-9]{24,}' -e 'sk-[A-Za-z0-9_-]{20,}' -e 'AKIA[0-9A-Z]{16}' -e 'gh[pousr]_[A-Za-z0-9]{30,}' -e 'xi-api-key: *[0-9a-f]{20,}' -e 'ELEVENLABS_API_KEY=[A-Za-z0-9_]{8,}' -e 'hf_[A-Za-z0-9]{30,}' -e 'AIza[0-9A-Za-z_-]{35}' -e 'BEGIN [A-Z ]*PRIVATE KEY' ."
check "file .env" "find . -name '.env*' -not -name '.env.example'"
check "thư mục output hay node_modules" "find . -maxdepth 2 \( -name output -o -name node_modules \) -type d"
check "file lớn hơn 20 MB" "find . -type f -size +20M"
cd "$ROOT"

if [ "$FAIL" = 1 ]; then
  echo "✗ lưới chặn báo lỗi. Gói ở $OUT chưa được nén. Sửa nguồn, commit, rồi chạy lại."
  exit 1
fi

(cd dist && zip -qr "$NAME.zip" "$NAME")
echo "✓ $ZIP ($(du -h "$ZIP" | cut -f1), $(find "$OUT" -type f | wc -l | tr -d ' ') file)"
