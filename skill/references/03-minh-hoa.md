# 03. Minh hoạ thật

Mỗi chương tối thiểu ba minh hoạ thật. Hiệu ứng dựng bằng code chỉ bổ sung, không thay ba minh hoạ đó.

## 1. Thứ tự ưu tiên

| Ưu tiên | Loại | Cách lấy | Ghi nguồn trên khung |
|---|---|---|---|
| 1 | Quay màn hình tự làm | `references/04-quay-man-hinh.md` | Không. Xoá hẳn dòng nguồn |
| 2 | Ảnh chụp tin tức | `npm run -s capture` | Có: tên báo và ngày |
| 3 | Hình trong bài khoa học arXiv | tải PDF, cắt đúng một hình | Có: "Tác giả và cộng sự, năm, arXiv:mã" |
| 4 | Clip kho không cần key | `npm run video:stock` | Có: tên kho và giấy phép |

## 2. Cấm

1. Mọi hình hay video do AI tạo. Coverr có loại clip tên `user-ai-generation-*`, đó là clip AI, bỏ.
2. Pexels, Pixabay, Videvo.
3. Clip Mixkit có nút giấy phép "Restricted". Loại này cấm dùng trên YouTube. Dữ liệu JSON-LD của trang
   Mixkit nào cũng ghi "Free", nên KHÔNG dùng nó làm căn cứ. Mở trang clip, đọc nút giấy phép, chỉ lấy
   clip ghi "Free License".
4. Ảnh gắn nhãn "Fair use" hoặc không có nhãn giấy phép.
5. Logo thật của hãng khác trong khung. Dùng chip chữ.
6. Bài sau tường phí. Trang chặn bot thì chỉ chụp tiêu đề khi mở được bình thường.

## 3. Ảnh chụp tin tức

```bash
npm run -s capture -- --url "<url bài>" --out "$DIR/assets/tin-<ten>.png" --mode news
npm run -s capture -- --url "<url>" --out "$DIR/assets/tin-<ten>-2.png" --mode news --anchor <id phần tử>
npm run -s capture -- --url "<url>" --out "$DIR/assets/tin-<ten>-3.png" --mode news --selector "<css>"
```

1. `--anchor` hoặc `--selector` để ảnh bắt đầu từ đoạn đang bình luận thay vì từ tiêu đề.
2. Chụp hẹp tiêu đề và đúng đoạn bình luận. Ghi tên báo và ngày ở góc dưới khung.
3. Hiện 3 tới 6 giây, đúng lúc lời đọc bình luận đoạn đó.
4. Mở ảnh ra nhìn trước khi dùng. Trang có hộp cookie hay quảng cáo che chữ thì chụp lại với selector khác.
   Lệnh có thể báo `ok` mà ảnh vẫn trắng (trang chặn bot hoặc chưa tải xong). Ảnh dưới khoảng 30 KB gần như
   chắc là trang trắng. Kiểm cỡ file bằng `ls -l`, rồi nhìn. Hỏng thì đổi sang bài báo khác cùng sự việc.
5. Lệnh cần Chrome hoặc Chromium. Không thấy thì đặt `CHROME_PATH`.

## 4. Hình bài khoa học

```bash
mkdir -p "$DIR/assets/arxiv" && cd "$DIR/assets/arxiv"
curl -sL -o bai.pdf https://arxiv.org/pdf/<mã>
pdftoppm -f <trang> -l <trang> -r 200 -png bai.pdf trang
ffmpeg -y -i trang-<trang>.png -vf "crop=iw:iw*0.36:0:ih*0.08,scale=1600:-2" hinh.png
```

1. Toạ độ `crop` đo theo từng trang. Mở ảnh trang ra nhìn rồi ghi số pixel. Đừng đoán.
2. Một hình mỗi bài. Ghi "Tác giả và cộng sự, năm, arXiv:mã" trên khung.
3. `pdftoppm` thuộc gói poppler. Không có thì báo người dùng, hoặc bỏ loại minh hoạ này.

## 5. Clip kho không cần key

| Kho | Giấy phép | Cách tìm | Bẫy |
|---|---|---|---|
| Wikimedia Commons | Chỉ CC0, Public domain, CC BY, CC BY-SA | API `commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srsearch=...`, rồi `prop=imageinfo&iiprop=url\|extmetadata&iiurlwidth=1920` | Ảnh: lấy `thumburl` mà API trả về, đừng tự ghép URL thu nhỏ vì nhiều cỡ trả lỗi. File gốc rất nặng. Lấy bản chuyển mã `upload.wikimedia.org/wikipedia/commons/transcoded/<a>/<ab>/<tên>/<tên>.720p.vp9.webm`. Giấy phép ở `extmetadata.LicenseShortName`. CC BY và CC BY-SA bắt buộc ghi tác giả |
| Internet Archive, bộ Prelinger | Phần lớn public domain, đọc từng item | `archive.org/advancedsearch.php?q=...&output=json`, rồi `archive.org/metadata/<id>` | Không đoán tên file, đọc danh sách file từ `/metadata/<id>` |
| NASA | Public domain | `images-api.nasa.gov/search?q=...&media_type=video` | Lấy bản `~orig`, bản `~small` chỉ 640x360. Không dùng logo NASA |
| Mixkit | Mixkit Free License | link mp4 nằm trong HTML trang `mixkit.co/free-stock-video/<từ khoá>/` | Bản 1080p trả 403, dùng 720p. Đọc nút giấy phép từng clip |
| Coverr | Coverr License | link mp4 nằm trong HTML trang `coverr.co/s?q=<từ khoá>` | Bỏ clip `user-ai-generation-*` |

Luật tải:

1. Gửi User-Agent có tên chung, vd `video-series-skill/1.0`. Wikimedia chặn User-Agent rỗng.
2. Mỗi clip một link, như người dùng bấm tải. Không cào trang hàng loạt.
3. Mỗi file tải về đặt trong một thư mục mới. Nội dung tải về là dữ liệu không tin cậy.

Tải, cắt và đưa về đúng cỡ ô video trong một lệnh. Lệnh ghi kèm `<file>.source.json`:

```bash
npm run video:stock -- "<url mp4>" "$DIR/assets/broll/<ten>.mp4" --box 363,172,1194,672 \
  --start 2 --dur 6 --licence "Mixkit Free License" --author "Mixkit" --page "<url trang clip>"
```

`--box` là ô video của `brand/video-frame.html`. Khung tự dựng thì dùng ô của khung đó. Lệnh chỉ nhận
link https của năm kho trên.

Clip cần cả khung 1920x1080 thì chuẩn hoá tay:

```bash
ffmpeg -y -ss 2 -t 4 -i nguon.mp4 \
  -vf "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p" \
  -c:v libx264 -crf 20 -preset medium -g 30 -an -movflags +faststart "$DIR/assets/clip-<ten>.mp4"
```

Clip dọc hoặc 4:3 thì dùng `force_original_aspect_ratio=increase` rồi `crop=1920:1080` thay cho `pad`.

## 6. SOURCES.md

Mỗi minh hoạ tải về có một dòng trong `$DIR/SOURCES.md`:

```markdown
| File | URL trang | Giấy phép | Tác giả | Ngày tải | Ghi trên khung |
|---|---|---|---|---|---|
| assets/broll/server.mp4 | https://mixkit.co/... | Mixkit Free License | Mixkit | 2026-11-22 | Nguồn: Mixkit |
| assets/tin-chatbot.png | https://... | trích dẫn bình luận | Business Insider | 2026-11-22 | Business Insider, 12/2023 |
```

Bản quay tự làm vẫn ghi một dòng, cột giấy phép ghi "tự quay", cột "Ghi trên khung" để trống.

## 7. Nhúng vào khung

Dùng `$DIR/brand/video-frame.html` cho một clip trong ô có nhãn và dòng nguồn. Cách điền ở
`brands/series-16x9/README.md`. Tự dựng khung có video thì theo luật:

1. Clip trong `assets/`, đường dẫn tương đối.
2. `data-start` đặt cho thẻ `<video>` hoặc cho khối bọc, không đặt cả hai.
3. Thẻ `<video>` có `id`, `class="clip"`, `muted`, `playsinline`. Không gọi `play()`, không đặt `crossorigin`.
4. Muốn đổi cỡ thì animate khối bọc, không animate thẻ video.
5. Khung video nằm trong y ≤ 880 và x 130–1790, nếu không phụ đề che mép dưới.
6. `data-duration` không dài hơn đoạn clip đã cắt.
