## Luật bài giảng 16:9 cho mọi khung (bắt buộc, đè lên frame.md khi khác nhau)

Bộ này dùng cho series bài giảng YouTube "{{SERIES}}" của kênh {{CHANNEL}}.
Mỗi chương là một lượt dựng riêng, dài 2 tới 3 phút, rồi `npm run video:join`
nối các chương thành một tập 12 tới 18 phút.

### Vai người dạy

- **Video là người dạy.** Lời đọc xưng "mình", gọi người xem là "các bạn". Mọi ví dụ, so sánh,
  câu hỏi là của chính bài giảng.
- **Tên kênh chỉ nhắc ở câu mở đầu tập và ở câu kêu gọi cuối tập.** Không nhắc ở giữa.
- **Lời đọc không bao giờ trích nguồn soạn bài.** Cấm các chữ "repo", "bài học này", "theo tài liệu",
  "PDF", "tác giả" và tên tác giả tài liệu gốc. Không chiếu nguyên văn, không đọc nguyên văn tài liệu soạn bài.
- **Tài liệu gốc chỉ là tư liệu soạn bài**, dùng để kiểm kiến thức, lấy ý bài tập và câu hỏi phỏng vấn.
  Ghi công một lần ở mô tả YouTube và một dòng nhỏ ở thẻ kết. Chiếu code lấy từ một nguồn bên thứ ba
  thì khung đó có một dòng nhỏ ghi tên nguồn và giấy phép.
- **Hai lớp người xem.** Chương 1 tới 4 và chương 6 dành cho người mới. Chương 5 "Mở nắp xem bên trong"
  dành cho người đã biết nghề. Đầu chương 5 có một câu mời người mới chuyển sang chương 6.
- **Khuôn sáu chương cố định:** 1 Câu chuyện mở, 2 Khái niệm bằng ví dụ đời thường, 3 Làm cùng mình,
  4 Lỗi hay gặp và cách kiểm, 5 Mở nắp xem bên trong, 6 Tóm tắt, bài tập, câu hỏi phỏng vấn, kêu gọi.
- **Chương 3 dùng bản quay màn hình thật** trên dự án xuyên suốt của series. Máy quay dùng cấu hình sạch.
  Khung hình không được lộ thông tin máy riêng: tên người dùng, đường dẫn nhà, khoá API, email.
- **Thuật ngữ giải thích ngay lần đầu nhắc**, kèm một so sánh đời thường.

### Minh hoạ thật

- **Mỗi chương tối thiểu ba minh hoạ thật:** bản quay màn hình, ảnh chụp tin tức hoặc bài khoa học
  đã kiểm có ghi nguồn, hoặc clip kho từ Wikimedia Commons, Internet Archive, NASA, Mixkit, Coverr.
  Hiệu ứng dựng bằng code chỉ bổ sung, không thay ba minh hoạ đó.
- **Không dùng hình hay video do AI tạo.** Không dùng Pexels, Pixabay, Videvo. Không dùng clip Mixkit
  gắn nhãn "Restricted".
- Mỗi clip, ảnh tải về ghi URL trang, giấy phép và ngày tải vào `SOURCES.md` của chương.
- **Bản quay màn hình tự làm không ghi nguồn, không ghi ngày trên khung.** Khung `video-frame.html`
  chiếu bản quay thì xoá hẳn dòng nguồn. Chỉ tư liệu bên thứ ba giữ dòng nguồn.
- **Video nhúng nằm trong y ≤ 880 và x 130–1790.** Phụ đề y 900–1080 không được đè lên hình.
- Ảnh chụp tin tức chụp hẹp tiêu đề và đoạn đang bình luận, ghi tên báo và ngày ở góc dưới,
  hiện 3 tới 6 giây đúng lúc lời đọc bình luận đoạn đó. Hình arXiv ghi "Tác giả và cộng sự, năm,
  arXiv:mã" trên khung.

### Khổ hình và vùng an toàn

- **Canvas 1920×1080, khung NGANG.** Captions: enabled. Frontmatter STORYBOARD phải có
  `format: 1920x1080` và `lang: vi`.
- **Dải phụ đề y 900–1080.** `captionBandFor(1080)` trong `src/video/lib.ts` trả về
  `top 900, height 180`. Nội dung không bao giờ được chạm dải này.
- **Logo kênh ở góc trên phải, y 44–80, x từ 1496 tới 1856**, nằm trong lớp phủ `brand/overlay.png`.
  Không khung nào được vẽ nội dung vào vùng đó. Không vẽ thêm logo trong khung giữa, lớp phủ đã lo.
- **Nội dung chính nằm trong y 120–860, x 130–1790 ở MỌI thời điểm**, kể cả khi camera
  đẩy. Nền và lưới chấm được tràn toàn khung.
- Lý do của các con số: camera phóng tối đa 3% quanh tâm (960, 540). Mép dưới 860 bị đẩy
  xuống 869,6, vẫn cách dải phụ đề 30px. Mép trên 120 bị kéo lên 107,4, vẫn dưới logo 27px.
- Khung ngang rộng. Đừng để một nửa khung trống khi lời đọc mới nói tới vế đầu. Dựng cái vỏ
  của cả hai vế trước, để trống ruột, rồi đổ nội dung vào đúng mốc lời đọc.

### Bảng màu và chữ

- Nền giấy `{{C_PAPER}}` cộng lưới chấm `{{C_DOT}}`, chấm 1,35px, bước 26px. Lưới trôi chéo nhẹ.
- Chữ `{{C_INK}}`. Chữ phụ `{{C_DIM}}`. Chữ mờ `{{C_MUTE}}`. Tiêu đề đậm dùng `{{C_TITLE}}`.
- **Một màu nhấn mỗi cảnh**, mặc định `{{C_ACCENT}}`, nền nhạt của màu nhấn `{{C_ACCENT_SOFT}}`.
  Không trộn hai màu nhấn trong một cảnh. `{{C_ALERT}}` chỉ dùng để gạch bỏ hoặc báo lỗi thật.
- {{FONT_SANS}} cho nhãn và tiêu đề. {{FONT_MONO}} cho số, mã lệnh, tên file, output.
- Cỡ chữ tối thiểu 28px cho nhãn, 26px cho code. Người xem YouTube hay xem trên điện thoại
  đặt ngang, chữ nhỏ hơn mức này không đọc được.

### Chuyển động

- Mốc Scene trong gói là giây thật khớp lời đọc, bám đúng ±0.1s.
- Không thứ gì đứng yên: không quãng nào quá 1,5 giây mà không có chuyển động nhìn thấy được.
  Nội dung đã hiện đủ thì camera vẫn đẩy chậm (tối đa 3%) trên một lớp bọc bên trong, và
  lưới nền trôi nhẹ.
- Tất định: không `repeat:-1`, không CSS transition, không tween letterSpacing/width/height,
  không `onUpdate` để đổi chữ (dùng `tl.set`). Không `Math.random`, không `Date`.
- id phần tử bắt đầu bằng chữ cái (vd "f07-bar"), không bắt đầu bằng số.
- Khổ ngang cấm chuyển cảnh `push-slide UP`. Chỉ dùng `crossfade`, `blur-crossfade`, `zoom-through`.

### Nội dung trên khung

- Chữ trên màn hình: tiếng Việt, ngắn (nhãn, số, tên khái niệm). Không in nguyên câu lời đọc.
  Thuật ngữ tiếng Anh giữ nguyên dạng gốc kèm nhãn tiếng Việt ngắn ở lần đầu xuất hiện.
- Không bịa số ngoài lời đọc. Không dùng logo thật của hãng khác, chỉ chip chữ.
  Không tiếng Việt trong hiệu ứng xáo chữ ngẫu nhiên.
- **Được chiếu code.** Code ngắn, tối đa 14 dòng một khung, chép từ file thật. Output hiện trên
  khung phải chép từ một lần chạy thật. Không bịa code, không bịa output.
- Chiếu code thì dùng khung có sẵn `brand/code.html` trong thư mục video. Người điều phối tự điền,
  không giao worker.
- Ảnh và clip thật nằm trong `assets/`, tham chiếu đường dẫn tương đối dạng assets/<file>, có dòng
  tương ứng trong `SOURCES.md`.
- **Không dùng ký tự ✓ (U+2713) hay ✔ (U+2714).** Font của bộ không có hai glyph này. Cần dấu đạt
  thì viết chữ "Đạt" trong chip, hoặc dùng SVG nội tuyến:
  `<svg width="32" height="32" viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="{{C_ACCENT}}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`.

### Lời đọc kiểu bài giảng

1. **Được dùng thuật ngữ**, nhưng lần đầu nhắc thì giải thích ngay bằng tiếng Việt đời thường
   kèm một so sánh.
2. **Mỗi khung 2 tới 3 câu.** Kể một mạch, nối bằng "vì", "nên", "còn", "mà".
3. **Một chương nhắm 2 phút 30 tới 2 phút 50**, tức khoảng 540 tới 600 chữ, chia 11 tới 13 khung.
   Trần cứng: cả SCRIPT.md tối đa 2900 ký tự lời đọc mỗi lượt `video:voice`.
4. **Số viết ra chữ** vì TTS đọc nghĩa đen. Không emoji, URL, ký hiệu `% $ & # + =` trong lời đọc.
5. **Thẻ cảm xúc eleven_v3**, chỉ dùng: `[curious] [excited] [thoughtful] [serious] [warm]
   [sighs] [laughs]`. Tối đa 1 thẻ mỗi khung, khoảng một nửa số khung không có thẻ.
6. **Câu kêu gọi "{{CTA}}" CHỈ có ở khung cuối của chương cuối mỗi tập**, kèm `**Pad:** 0.5`.
   Các chương khác kết bằng câu bắc cầu sang chương sau.
   - Khung mở mỗi chương dài 4 tới 5 giây, đúng một câu lời đọc ngắn. Khung mở vẽ xong trước giây 0,3.
   - Không mở chương bằng câu nhắc lại kiểu "Chương trước…".
   - Chỉ cuối chương được có một câu nhá chương sau. Chương cuối tập thay câu nhá bằng câu kêu gọi.
7. Cấm: "Cảm ơn bạn đã theo dõi", "trong video này", "hãy cùng", "tóm lại", "có thể thấy".

### Kiểm sau khi viết khung

- Worker không chạy lệnh CLI nào, kể cả `hyperframes snapshot`. Lúc worker viết khung,
  `index.html` chưa được ghép nên lệnh chụp không có gì đúng để chụp.
- Viết file xong, đọc lại chính file HTML của mình và soát theo luật trong file này: toạ độ
  mọi phần tử nằm trong y 120–860 và x 130–1790, không chạm vùng logo, chữ không đè nhau,
  cỡ chữ không dưới mức tối thiểu, không vế nào trống khi lời đọc đã nói tới.

### Font

Chỉ dùng đúng khối này, đường dẫn tính từ gốc dự án:

<!-- fonts:start -->
    {{FONT_FACES}}
<!-- fonts:end -->

Không tải font từ Google Fonts hay CDN. `video:brand` rút đúng vùng giữa hai mốc để sinh
`brand/fonts.css`.
