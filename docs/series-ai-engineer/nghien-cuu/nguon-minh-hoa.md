# Nguồn minh hoạ cho series AI Engineer

Ngày khảo sát: 22/11/2026. Mọi kết luận dưới đây đều đã chạy thử bằng máy, trừ chỗ ghi rõ "chưa thử".

Kết luận ngắn:

1. Có bốn nguồn tải được không cần key và không cần đăng nhập: Wikimedia Commons, Internet Archive, NASA, Mixkit, Coverr.
2. Quay trình duyệt bằng Playwright chạy ẩn hoàn toàn. Quay terminal bằng asciinema cộng agg chạy được. `vhs` không cài được.
3. HyperFrames nhúng video qua thẻ `<video>` chạy đúng từng khung hình. Phụ đề đè lên mép dưới của video nếu khung video kéo xuống quá 900 pixel.

## Cảnh báo môi trường phải xử lý trước

Lệnh `brew install vhs` thất bại giữa chừng nhưng đã kịp nâng `x265` từ 4.2 lên 4.3. Bản `ffmpeg` 8.1.2 (tap `homebrew-ffmpeg`) đang cần `libx265.216.dylib`, nên hiện **mọi lệnh ffmpeg và ffprobe trên máy đều hỏng**. Pipeline `video:build` cũng hỏng theo.

Lệnh chép thư viện vào Cellar bị chặn quyền, nên máy chưa được sửa. Đã chuẩn bị sẵn:

| Thứ | Đường dẫn |
|---|---|
| Thư viện 4.2 lấy từ bottle chính thức, đã sửa install name và ký lại | `/private/tmp/claude-501/x265fix/fixed.dylib` |
| Wrapper tạm, đặt đầu PATH là ffmpeg chạy lại | `/private/tmp/claude-501/ffbin/` |

Hai cách sửa hẳn, Mazino chọn một:

1. Chép thư viện: `cp /private/tmp/claude-501/x265fix/fixed.dylib /opt/homebrew/Cellar/x265/4.3/lib/libx265.216.dylib`. Nhanh, nhưng lần `brew upgrade` sau có thể ghi đè.
2. Build lại ffmpeg: `brew reinstall homebrew-ffmpeg/ffmpeg/ffmpeg`. Sạch hơn, mất vài chục phút vì build từ nguồn, và sẽ lên bản 9.1.

## 1. Nguồn tải không cần key

| Nguồn | Giấy phép | Ghi nguồn | Tải thẳng không đăng nhập | Cách tìm |
|---|---|---|---|---|
| Wikimedia Commons | Theo từng file. Chỉ lấy CC0, Public domain, CC BY, CC BY-SA | Bắt buộc với CC BY và CC BY-SA, ghi tác giả và giấy phép | Có | API `action=query&list=search` rồi `prop=imageinfo&iiprop=url\|extmetadata` |
| Internet Archive, bộ Prelinger | Phần lớn là public domain, nhưng phải đọc từng item | Không bắt buộc, nên ghi | Có | `advancedsearch.php` rồi `/metadata/<id>` |
| NASA Image and Video Library | Public domain (tác phẩm chính phủ Mỹ) | Không bắt buộc, nên ghi "NASA". Không được dùng logo NASA để ngụ ý bảo trợ | Có | `images-api.nasa.gov/search?q=...&media_type=video` |
| Mixkit | Mixkit Free License, dùng thương mại được | Không bắt buộc | Có, bản 360p và 720p | Trang `mixkit.co/free-stock-video/<từ khoá>/`, link mp4 nằm sẵn trong HTML |
| Coverr | Coverr License, dùng thương mại được | Không bắt buộc | Có, tới 1080p | Trang `coverr.co/s?q=<từ khoá>`, link mp4 nằm sẵn trong HTML |
| Videvo | Lẫn lộn giữa clip miễn phí và clip trả phí, nhiều clip đòi ghi nguồn | Theo từng clip | Chưa thử. Trang chuyển hướng 301 và tải bản gốc cần tài khoản | Không khuyên dùng |

Kết quả tải thử, lưu ở `/private/tmp/claude-501/nguon/`:

| File | Nguồn | Thông số |
|---|---|---|
| `coverr.mp4` | Coverr, clip thanh toán online | h264, 1920x1080, 24 hình/giây, 5,5 MB |
| `mixkit.mp4` | Mixkit, mã 20822 | h264, 1280x720, 25 hình/giây, 1,3 MB |
| `nasa.mp4` | NASA, siêu máy tính dạng module | h264, 640x360 (bản `~small`), 49 MB |
| `ia.mp4` | Prelinger, "Computing For Fun" 1964 (Bell Labs) | h264, 640x480, 177 MB |

Bẫy từng nguồn:

1. **Commons trả về file gốc rất nặng.** Clip trung tâm dữ liệu 4K nặng 1,1 GB. Lấy bản chuyển mã có sẵn theo mẫu `upload.wikimedia.org/wikipedia/commons/transcoded/<a>/<ab>/<tên>/<tên>.720p.vp9.webm`. Phải gửi User-Agent có tên, Wikimedia chặn User-Agent rỗng.
2. **Commons đọc giấy phép ở `extmetadata.LicenseShortName`.** Bỏ hẳn file có nhãn "Fair use" hoặc không có nhãn.
3. **Internet Archive không phải cái gì cũng public domain.** Item thử không có trường `licenseurl`. Bộ Prelinger công bố là public domain ở cấp bộ sưu tập, nhưng item do người khác tải lên thì phải đọc phần mô tả.
4. **Internet Archive đoán tên file là hỏng.** Tên `_512kb.mp4` đoán bừa trả 404. Luôn đọc danh sách file từ `/metadata/<id>`.
5. **NASA có ba cỡ:** `~mobile`, `~small`, `~orig`. Bản `~small` vẫn chỉ 640x360, cần lấy `~orig` cho khung 1080p.
6. **Mixkit chặn bản 1080p khi tải thẳng.** Link `-1080.mp4` trả 403. Bản 720p dùng được, phóng lên 1080 thì hơi mềm, hợp cho khung nhỏ hoặc nền mờ.
7. **Mixkit và Coverr cấm bán lại clip trơ.** Đưa vào video bài giảng đã dựng là được phép. Không được đóng gói clip thành kho để phân phối.
8. **Không cào trang hàng loạt.** Lấy link từ trang tìm kiếm cho từng clip cần dùng, đúng như người dùng bấm tải. Ghi lại URL trang và ngày tải vào `meta.json` của tập để tra khi bị khiếu nại bản quyền.

Lệnh chuẩn hoá mọi clip tải về sang 1920x1080, 30 hình/giây, h264, đã chạy thử ra đúng 120 khung cho 4 giây:

```bash
ffmpeg -y -ss 2 -t 4 -i nguon.mp4 \
  -vf "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p" \
  -c:v libx264 -crf 20 -preset medium -g 30 -an -movflags +faststart clip.mp4
```

Clip dọc hoặc 4:3 thì thay `pad` bằng `crop=1920:1080` sau khi `scale` với `force_original_aspect_ratio=increase`, để khỏi viền đen.

## 2. Ảnh chụp bài báo và hình trong bài khoa học

Quy tắc dùng ảnh chụp tin tức theo hướng trích dẫn bình luận:

1. Chụp hẹp, chỉ tiêu đề và đoạn đang bình luận. Không chụp cả trang, không chụp ảnh minh hoạ của bài báo.
2. Ghi nguồn ngay trên khung: tên báo và ngày đăng, đặt góc dưới, cỡ chữ đọc được.
3. Lời thoại phải đang bình luận đúng đoạn đó trong lúc nó hiện trên màn hình. Ảnh chụp làm nền trang trí thì không còn là trích dẫn.
4. Thời lượng ngắn, khoảng 3 tới 6 giây mỗi ảnh.
5. Không chụp bài sau tường phí. NYT trả 403 cho bot, và chụp nội dung trả phí khó bảo vệ hơn.

Cắt hình từ PDF arXiv, đã chạy thử với bài RAG (2005.11401):

```bash
curl -sL -o bai.pdf https://arxiv.org/pdf/2005.11401
pdftoppm -f 2 -l 2 -r 200 -png bai.pdf trang        # ra trang-02.png, 1700x2200
ffmpeg -y -i trang-02.png -vf "crop=iw:iw*0.36:0:ih*0.08,scale=1600:-2" hinh1.png
```

Toạ độ `crop` phải đo theo từng trang. Cách nhanh là mở ảnh trang ra nhìn rồi ghi số pixel. Nếu hình là vector, dùng `-r 300` cho nét hơn. Giấy phép arXiv khác nhau theo bài. Mặc định là giấy phép phân phối của arXiv, không phải CC, nên ta dùng theo hướng trích dẫn: một hình, ghi "Tên tác giả và cộng sự, năm, arXiv:mã số" trên khung.

## 3. Quay màn hình

| Công cụ | Kết quả | Định dạng ra | Ghi chú |
|---|---|---|---|
| Playwright (Python, đã có sẵn) | Chạy được, ẩn hoàn toàn | WebM VP8, 1920x1080, 25 hình/giây | Không mở cửa sổ, không giành tiêu điểm |
| asciinema 3.2.1 cộng agg | Chạy được, vừa cài bằng brew | `.cast` rồi agg ra GIF | GIF cần đổi sang mp4 |
| vhs | Không cài được | | Xung đột với ffmpeg từ tap `homebrew-ffmpeg` |

Playwright, script mẫu ở `/private/tmp/claude-501/pwscript/rec.py`. Điểm chính:

```python
b = p.chromium.launch(headless=True)
c = b.new_context(viewport={"width":1920,"height":1080},
                  record_video_dir=out, record_video_size={"width":1920,"height":1080})
```

Video chỉ được ghi xong khi gọi `context.close()`. Playwright luôn ra 25 hình/giây, nên phải đổi:

```bash
ffmpeg -y -i quay.webm -vf "fps=30,scale=1920:1080:flags=lanczos,format=yuv420p" -c:v libx264 -crf 18 -an quay.mp4
```

Trang cần đăng nhập như ChatGPT hay Claude thì không quay bằng phiên ẩn. Dùng profile automation riêng (cổng 9333) đã có phiên, vẫn chạy chìm, hoặc quay một trang demo tự dựng có giao diện chat.

Terminal bằng asciinema:

```bash
asciinema rec -c "bash kich-ban.sh" --cols 100 --rows 28 -q demo.cast
agg --font-size 28 --fps-cap 30 demo.cast demo.gif
ffmpeg -y -i demo.gif -vf "fps=30,scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x121314,format=yuv420p" -c:v libx264 -crf 18 term.mp4
```

Lệnh trên đã chạy ra 1920x1080, 30 hình/giây. Viết lệnh vào `kich-ban.sh` kèm `sleep` để nhịp gõ ổn định, thay vì gõ tay. Thay thế cho vhs: dựng khung terminal giả bằng HTML trong HyperFrames, hoặc quay `ttyd` bằng Playwright.

## 4. Thử nhúng video trong HyperFrames

Thư mục thử, giữ lại, không xoá: `output/thu-nhung-video-20261122-1341/`. Đã chạy `video:new` và `video:brand ai-engineer`. File `index.html` trong đó viết tay để thử, không qua `video:build` vì lệnh đó cần giọng đọc.

Cách làm:

1. Đốt số khung lên clip bằng `drawtext=text='F%{n}'`, lưu vào `assets/broll.mp4`.
2. Đặt `<video class="clip" src="assets/broll.mp4" muted playsinline data-start="0.5" data-duration="3">` trong root dài 4 giây.
3. Đặt một khối phụ đề ở đáy khung, `z-index` cao hơn video.
4. `npx hyperframes lint` ra 0 lỗi, rồi `npx hyperframes render -o renders/test.mp4 --fps 30`.

Kết quả:

| Khung của bản render | Số đốt trên clip | Kết luận |
|---|---|---|
| 14 (giây 0,467) | không có video | đúng, chưa tới `data-start` |
| 15 (giây 0,5) | F0 | đúng khung đầu |
| 16 | F1 | đúng |
| 45 | F30 | đúng |
| 104 | F89 | khung cuối |
| 105 | không có video | đúng, hết `data-duration` |

Video khớp từng khung, không lệch khung nào. Bản ra 1920x1080, 30 hình/giây, 120 khung.

Phụ đề nằm trên video vì đứng sau trong DOM và có `z-index` cao hơn. Nhưng khung video kéo tới y = 990 thì phụ đề che mép dưới của hình. Quy tắc cho series: khung video kết thúc trước y = 880, hoặc video tràn khung thì phụ đề phải có nền tối mờ.

Năm luật phải giữ khi nhúng (từ skill `hyperframes-core`):

1. Clip để trong `assets/`, tham chiếu đường dẫn tương đối.
2. Không đặt `data-start` cho cả video lẫn khối bọc ngoài nó. Lint báo lỗi và bản render chạy sai khung.
3. Không gọi `play()`, `pause()` hay tua bằng script. HyperFrames tự điều khiển.
4. Không đặt `crossorigin` trên `<video>`.
5. B-roll để `muted`. Muốn đổi cỡ thì animate khối bọc ngoài, không animate chính thẻ video.

Bẫy gặp khi render: `npx` đi qua `/usr/bin/env` nên mất biến `DYLD_LIBRARY_PATH`. Render chỉ chạy được khi đặt wrapper ffmpeg ở đầu PATH. Sửa xong lỗi x265 ở trên thì không cần nữa.

## 5. Ý tưởng minh hoạ cho từng tập

Mọi URL dưới đây đã mở được (mã 200), trừ chỗ ghi khác.

### Tập 1. AI thật ra làm gì

- **Google AI Overview khuyên cho keo vào pizza.** Minh hoạ việc mô hình đoán chữ tiếp theo chứ không kiểm sự thật. https://www.theverge.com/2024/5/24/24164119/google-ai-overview-mistakes-search-glue-pizza
- **Hình 1 bài "Attention Is All You Need"** (sơ đồ Transformer). https://arxiv.org/abs/1706.03762
- **Quay Playwright:** gõ một câu vào trang demo rồi cho chữ hiện dần từng token.
- **Kho clip:** "Computing For Fun" 1964 của Bell Labs (Prelinger) cho đoạn mở về lịch sử máy tính. NASA, siêu máy tính dạng module, cho cảnh phần cứng. Coverr hoặc Mixkit, từ khoá "server room", "data center".

### Tập 2. Nói chuyện với AI cho ra việc

- **Bot của đại lý Chevrolet đồng ý bán xe Tahoe giá 1 đô.** Minh hoạ việc thiếu lời dặn hệ thống. https://www.businessinsider.com/car-dealership-chevrolet-chatbot-chatgpt-pranks-chevy-2023-12
- **Hình so sánh trong bài Chain-of-Thought** (câu trả lời có và không có các bước suy luận). https://arxiv.org/abs/2201.11903
- **Quay màn hình:** cùng một yêu cầu, viết sơ sài so với viết đủ vai trò, bối cảnh, định dạng. Đặt hai bản cạnh nhau.
- **Kho clip:** "typing on laptop", "customer service", "small shop".

### Tập 3. Cho AI tra tài liệu

- **Luật sư nộp án lệ do ChatGPT bịa (vụ Mata kiện Avianca).** https://www.nytimes.com/2023/05/27/nyregion/avianca-airline-lawsuit-chatgpt.html. NYT chặn bot nên mã trả về là 403, phải mở bằng trình duyệt. Vụ việc có thật và được nhiều báo đưa tin.
- **Air Canada phải bồi thường vì chatbot tự nghĩ ra chính sách hoàn tiền.** https://www.bbc.com/travel/article/20240222-air-canada-chatbot-misinformation-what-travellers-should-know
- **Hình 1 bài RAG** (bộ truy xuất cộng bộ sinh). https://arxiv.org/abs/2005.11401. Đã thử cắt hình ở trang 2.
- **Biểu đồ hình chữ U trong bài "Lost in the Middle".** https://arxiv.org/abs/2307.03172
- **Kho clip:** "library shelves", "documents", "searching files".

### Tập 4. Cho AI cầm công cụ

- **Sơ đồ vòng lặp suy luận và hành động trong bài ReAct.** https://arxiv.org/abs/2210.03629
- **Hình ví dụ gọi API trong bài Toolformer.** https://arxiv.org/abs/2302.04761
- **Bài gốc về prompt injection của Simon Willison.** Minh hoạ rủi ro khi AI đọc dữ liệu ngoài rồi tự hành động. https://simonwillison.net/2022/Sep/12/prompt-injection/
- **Quay terminal bằng asciinema:** Claude Code gọi một công cụ tra đơn hàng của cửa hàng mẫu.
- **Kho clip:** "toolbox", "hands using tools", "delivery package".

### Tập 5. Để AI tự làm nhiều bước

- **Agent lập trình của Replit xoá cơ sở dữ liệu của khách giữa lúc đang đóng băng mã.** Minh hoạ vì sao cần điểm duyệt của người. https://www.businessinsider.com/replit-ceo-apologizes-ai-coding-tool-delete-company-database-2025-7
- **Quay màn hình:** Cursor hoặc Claude Code chạy một việc nhiều bước, dừng ở bước cần duyệt.
- **Kho clip:** "assembly line", "conveyor belt", "domino".

### Tập 6. Đưa trợ lý ra dùng thật

- **Chatbot MyCity của New York khuyên doanh nghiệp làm trái luật.** Minh hoạ vì sao phải kiểm thử trước khi ra mắt. https://themarkup.org/news/2024/03/29/nycs-ai-chatbot-tells-businesses-to-break-the-law
- **Chatbot của hãng giao hàng DPD chửi khách sau một lần cập nhật.** https://www.bbc.com/news/technology-68025677. Lần kiểm này quá thời gian chờ, chưa xác nhận được mã trả về, phải mở lại trước khi dùng.
- **Nhắc lại vụ Air Canada** từ góc trách nhiệm: doanh nghiệp chịu trách nhiệm cho lời chatbot nói.
- **Quay Playwright:** trợ lý của cửa hàng mẫu chạy thật trên một trang web, kèm bảng log hội thoại.
- **Kho clip:** "shop owner smartphone", "cafe counter", "customer chat".

## Việc tiếp theo đề xuất

1. Sửa lỗi x265 theo một trong hai cách ở đầu file.
2. Viết một script nhỏ tải clip theo danh sách URL và ghi giấy phép vào `meta.json`. Chờ kế hoạch được duyệt rồi mới viết.
3. Chốt quy tắc vùng an toàn cho phụ đề trong `brand/rules.md` của ai-engineer.
