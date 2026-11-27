#!/usr/bin/env bash
# Dựng file .cast đã dọn thành mp4 1920x1080, 30 hình/giây, h264, không tiếng.
#   bash dung-video.sh <vào.cast> <ra.mp4> [cỡ chữ, mặc định 28]
# Cỡ 28 trên khung 100x28 cột cho chữ đọc được khi thu vào ô 1194x672 của khung video.
set -euo pipefail
cast="$1"; out="$2"; size="${3:-28}"
gif="${out%.mp4}.gif"
agg --font-size "$size" --fps-cap 30 "$cast" "$gif"
ffmpeg -y -v error -i "$gif" \
  -vf "fps=30,scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x121314,format=yuv420p" \
  -c:v libx264 -crf 18 -an -movflags +faststart "$out"
echo "$out"
