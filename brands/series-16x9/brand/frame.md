---
version: alpha
name: Bài giảng 16:9 — Frame (video / frame layer)
description: >
  Bộ nhận diện video NGANG cho series bài giảng YouTube "{{SERIES}}" của kênh {{CHANNEL}}.
  Đơn vị là khung 1920×1080. Nền giấy {{C_PAPER}}, lưới chấm {{C_DOT}} trôi nhẹ ở lớp sâu nhất,
  chữ {{C_INK}}, một màu nhấn mỗi cảnh (mặc định {{C_ACCENT}}), {{FONT_SANS}} cho nhãn,
  {{FONT_MONO}} cho số và code. Chuyển động nằm ngoài phạm vi file này.
unit: khung 1920×1080 (16:9)
principle: nguyên tử bất biến · bố cục tự do · mọi con số và mọi dòng code đến từ nguồn thật

colors:
  paper:      "{{C_PAPER}}"
  ink:        "{{C_INK}}"
  navy:       "{{C_TITLE}}"
  accent:     "{{C_ACCENT}}"
  accent-soft: "{{C_ACCENT_SOFT}}"
  dot:        "{{C_DOT}}"
  text-dim:   "{{C_DIM}}"
  text-mute:  "{{C_MUTE}}"
  panel:      "{{C_PANEL}}"
  line:       "{{C_DOT}}"

typography:
  body:         { fontFamily: "{{FONT_SANS}}", px: 34, weight: 500, lineHeight: 1.36 }
  label:        { fontFamily: "{{FONT_SANS}}", px: 28, weight: 700, tracking: "0.10em", upper: true }
  micro:        { fontFamily: "{{FONT_MONO}}", px: 22, weight: 400, tracking: "0.16em", upper: true }
  statement:    { fontFamily: "{{FONT_SANS}}", px: 52, weight: 800, lineHeight: 1.16 }
  title:        { fontFamily: "{{FONT_SANS}}", px: 72, weight: 900, lineHeight: 1.06, tracking: "-0.01em" }
  headline:     { fontFamily: "{{FONT_SANS}}", px: 96, weight: 900, lineHeight: 1.04, tracking: "-0.015em" }
  num-hero:     { fontFamily: "{{FONT_MONO}}", px: 120, weight: 700, tnum: true }
  num:          { fontFamily: "{{FONT_MONO}}", px: 44, weight: 700, tnum: true }
  code:         { fontFamily: "{{FONT_MONO}}", px: 30, weight: 400, lineHeight: 1.5 }
  chip:         { fontFamily: "{{FONT_MONO}}", px: 26, weight: 600, tracking: "0.02em" }

spacing:
  edge: "130px"
  gap-s: "16px"
  gap-m: "32px"
  gap-l: "56px"
  radius: "10px"
  hairline: "2px"

safe:
  top: 120                # logo kenh cua lop phu nam y 44-80 goc tren phai
  bottom: 860             # captionBandFor(1080) = y 900-1080; phong 3% day 860 xuong 869.6
  left: 130
  right: 1790
  logo-zone: "x 1496-1856, y 44-80 — thuoc lop phu, khong khung nao ve vao day"
  caption-band: "y 900-1080, do build.ts tinh bang captionBandFor(1080)"

layout:
  text-col:   { x: 130, w: 720 }
  figure-col: { x: 900, w: 890 }
  full:       { x: 130, w: 1660 }

motifs:
  dot-grid:
    color: "{{C_DOT}}"
    dot: "1.35px"
    pitch: "26px"
    drift: "chéo, khoảng 26px cho cả khung, ease none"
    note: Lớp sâu nhất, luôn dưới mọi nội dung, không bao giờ đứng yên.
  code-card:
    note: >
      Thẻ {{C_PANEL}}, viền 2px {{C_INK}}, bo 10px, thanh tiêu đề mang tên file bằng {{FONT_MONO}}.
      Dòng đang nói tới có nền {{C_ACCENT_SOFT}} và vạch trái {{C_ACCENT}}, các dòng khác mờ còn 35%.
      Dùng khung có sẵn brand/code.html thay vì tự dựng.
  chip:
    note: >
      Tên công nghệ viết đúng như chính chủ viết. Nền {{C_PANEL}}, viền 2px {{C_INK}}, bo 8px,
      chữ {{FONT_MONO}} 26px. Không lấy logo chính chủ.

forbidden:
  - Logo của bên thứ ba
  - Logo kênh vẽ thêm trong khung giữa (lớp phủ đã có)
  - Nội dung trong dải phụ đề y 900-1080 hoặc vùng logo góc trên phải
  - Hai màu nhấn trong cùng một cảnh, gradient nhiều màu
  - Code hay output tự bịa, không có nguồn
---

# Bài giảng 16:9 — Frame

Đọc frontmatter ở trên trước, nó là nguồn đúng. `brand/rules.md` đè lên file này khi khác nhau.

Khung là một trang bài giảng trên giấy sáng. Mỗi khung có một ý chính chiếm 40 tới 60% vùng an
toàn, nhãn tiếng Việt ngắn, và một minh hoạ thật (code, sơ đồ, ảnh chụp tài liệu, clip). Thứ bậc
đến từ cỡ chữ và màu nhấn duy nhất, không đến từ nhiều màu.
