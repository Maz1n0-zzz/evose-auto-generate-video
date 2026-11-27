# series-16x9: bộ nhận diện bài giảng ngang trung tính

Bộ này dựng video YouTube NGANG 1920×1080, tiếng Việt, nền giấy sáng, lưới chấm, một màu nhấn
mỗi cảnh. Mọi thứ riêng của kênh nằm trong một file: `brand.config.json`.

## Điền thông tin kênh

Sửa `brand.config.json`, hoặc chép cả thư mục thành bộ mới rồi sửa bản chép:

```bash
cp -R brands/series-16x9 brands/kenh-cua-toi
```

| Khoá | Việc | Ví dụ |
|---|---|---|
| `channelName` | Tên kênh, hiện ở mô tả YouTube | `Kênh Mẫu` |
| `seriesName` | Tên series, in ở khung mở và khung kết | `Học AI từ số không` |
| `logo` | Logo góc trên phải suốt video. PNG nền trong suốt, tính từ thư mục brand. `null` là không logo | `logo/logo.png` |
| `colors` | Mười màu dạng `#rrggbb`. Bỏ khoá nào thì dùng màu mặc định | `"accent": "#2563eb"` |
| `fonts` | Tên font chữ và font số, kèm danh sách file trong `fonts/` | xem file mẫu |
| `cta` | Câu kêu gọi ĐỌC ở cuối chương cuối mỗi tập. Không URL, không ký hiệu | `Đăng ký kênh để xem tập sau.` |
| `ctaScreen` | Dòng chữ hiện trên khung kết | `youtube.com/@kenh` |
| `credit` | Dòng ghi công nhỏ ở khung kết và cuối mô tả YouTube. Rỗng là không có | `Tư liệu: X, giấy phép MIT` |

Logo là SVG thì đổi sang PNG trước, ví dụ `rsvg-convert -h 144 logo.svg -o logo/logo.png`.
Logo được thu về cao 36px, rộng tối đa 360px, đặt cách mép phải 64px và mép trên 44px.

Đổi font: chép file `.ttf`, `.otf` hoặc `.woff2` vào `fonts/`, khai trong `fonts.files`, đổi
`fonts.sans` và `fonts.mono`. Phải có một file nét 400 hoặc file font biến thiên có dải chứa 400.
Font bên thứ ba phải có giấy phép cho phép nhúng vào video.

## Lắp vào một chương

```bash
DIR=$(npm run -s video:new -- "Tap 01 chuong 1 cau chuyen mo")
npm run video:brand -- series-16x9 "$DIR"
```

Lệnh thay các chỗ chừa `{{...}}` bằng thông tin trong `brand.config.json`, dựng
`brand/overlay.png` từ logo, ghi `brand/brand.json`, rồi chép vào `$DIR/brand/`:

| File | Việc |
|---|---|
| `open.html` | Khung mở chương. Chỗ chừa `__ID__ __DURATION__ __EPISODE__ __CHAPTER__ __HEADLINE__ __SUB__` |
| `close.html` | Khung kết tập. Chỉ thay `__ID__ __DURATION__`. Chỉ dùng ở chương cuối của tập |
| `code.html` | Khung chiếu code tối đa 14 dòng. Cách điền ở mục dưới |
| `video-frame.html` | Khung chiếu một clip. Chỗ chừa `__ID__ __DURATION__ __CLIP__ __LABEL__ __CREDIT__` |

## Khung mở

| Chỗ chừa | Giá trị | Giới hạn |
|---|---|---|
| `__ID__` | id khung, trùng tên file, vd `01-mo` | |
| `__DURATION__` | duration của Frame 1, giây | |
| `__EPISODE__` | nhãn tập, vd `TẬP 01` | khoảng 10 ký tự |
| `__CHAPTER__` | nhãn chương, vd `CHƯƠNG 1 / 6` | khoảng 14 ký tự |
| `__HEADLINE__` | tên chương | khoảng 40 ký tự |
| `__SUB__` | một câu tóm ý chương | khoảng 90 ký tự |

## Khung chiếu code

| Chỗ chừa | Giá trị |
|---|---|
| `__FILE__` | nhãn thanh tiêu đề, vd `app.py · tra_loi` |
| `__NUM_A__` tới `__NUM_N__` | số dòng THẬT trong file nguồn |
| `__LINE_A__` tới `__LINE_N__` | dòng code thứ 1 tới 14, đã escape |
| `__AT_A__` tới `__AT_N__` | giây bắt đầu gõ dòng đó, lấy từ `words.txt` |
| `__FOCUS__` | lịch tô sáng, các cặp `[hàng trong khung 1-14, giây]`, vd `[2,4.4],[5,7.2],[0,12]` |

1. Ít hơn 14 dòng thì xoá trọn hàng `<div class="cf-row" ...>...</div>` thừa.
2. Escape theo thứ tự: `&` thành `&amp;`, rồi `<` thành `&lt;`, rồi `>` thành `&gt;`.
3. Chữ dạng `__TEN__` trong code thật thì viết `&#95;TEN__`, vì `video:build` coi `__[A-Z_]+__` là chỗ chưa điền.
4. Một dòng chứa khoảng 85 ký tự. Dài hơn thì xuống dòng như trong nguồn.
5. Số dòng nhảy cóc thì khung tự vẽ dấu ngắt. Đủ 14 dòng chỉ chứa được một dấu ngắt.

## Khung chiếu video

Ô video ở x 363–1557, y 172–844 (1194×672). Đưa clip về đúng cỡ trước:

```bash
npm run video:stock -- <url mp4> "$DIR/assets/broll/x.mp4" --box 363,172,1194,672 --start 2 --dur 6 \
  --licence "<giấy phép>" --author "<tác giả>"
```

Bản quay màn hình tự làm thì xoá hẳn dòng `<div class="vf-credit">`.

## Vùng an toàn

| Vùng | Toạ độ |
|---|---|
| Nội dung | y 120–860, x 130–1790 |
| Dải phụ đề | y 900–1080 |
| Logo lớp phủ | góc trên phải, y 44–80, x 1496–1856 |

## Giấy phép font

Hanken Grotesk và JetBrains Mono dùng SIL Open Font License 1.1, văn bản ở `fonts/OFL-*.txt`.
