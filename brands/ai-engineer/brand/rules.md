## Luật AI Engineer cho mọi khung (bắt buộc, đè lên frame.md khi khác nhau)

Bộ này dùng cho series bài giảng YouTube "Trở thành AI Engineer từ con số không".
Mỗi chương là một lượt `/create-video` riêng, dài 2 tới 3 phút, rồi `npm run video:join`
nối các chương thành một tập 12 tới 18 phút.

### Vai người dạy (chốt 22/11/2026, đè lên mọi luật cũ khi khác nhau)

- **Video là người dạy.** Lời đọc xưng "mình", gọi người xem là "các bạn". Mọi ví dụ, so sánh,
  câu hỏi là của chính bài giảng.
- **Evose chỉ nhắc ở câu mở đầu tập và ở câu kêu gọi cuối tập.** Không nhắc ở giữa.
- **Lời đọc không bao giờ trích nguồn soạn bài.** Cấm các chữ "repo", "bài học này", "theo tài liệu",
  "PDF", "tác giả" và tên tác giả lộ trình. Không chiếu nguyên văn, không đọc nguyên văn tài liệu soạn bài.
- **Repo và PDF chỉ là tư liệu soạn bài**, dùng để kiểm kiến thức, lấy ý bài tập và câu hỏi phỏng vấn.
  Ghi công một lần ở mô tả YouTube và một dòng nhỏ ở thẻ kết. Chỉ chương 5 được chiếu code repo,
  và khung đó phải có dòng nhỏ "Code: ai-engineering-from-scratch, giấy phép MIT".
- **Hai lớp người xem.** Chương 1 tới 4 và chương 6 dành cho người vibe code, chưa học lập trình
  bài bản. Chương 5 "Mở nắp xem bên trong" dành cho dev. Đầu chương 5 có một câu mời người không
  code chuyển sang chương 6.
- **Khuôn sáu chương cố định:** 1 Câu chuyện mở, 2 Khái niệm bằng ví dụ đời thường, 3 Làm cùng mình,
  4 Lỗi hay gặp và cách kiểm, 5 Mở nắp xem bên trong, 6 Tóm tắt, bài tập, câu hỏi phỏng vấn, kêu gọi.
- **Chương 3 dùng bản quay màn hình thật** Claude Code hoặc Cursor làm trên dự án Tiệm Trà Mây Chiều.
  Máy quay dùng cấu hình sạch, không nạp `CLAUDE.md` toàn cục. Khung hình không được lộ output của
  cấu hình riêng như cách xưng "anh" hay lời đề xuất gọi agent soát code.
- **Thuật ngữ giải thích ngay lần đầu nhắc**, kèm một so sánh đời thường.

### Minh hoạ thật

- **Mỗi chương tối thiểu ba minh hoạ thật:** bản quay màn hình, ảnh chụp tin tức hoặc bài khoa học
  đã kiểm có ghi nguồn, hoặc clip kho từ Wikimedia Commons, Internet Archive, NASA, Mixkit, Coverr.
  Hiệu ứng dựng bằng code chỉ bổ sung, không thay ba minh hoạ đó.
- **Không dùng Higgsfield hay bất kỳ hình, video nào do AI tạo.** Không dùng Pexels, Pixabay, Videvo.
- Mỗi clip, ảnh tải về ghi URL trang, giấy phép và ngày tải vào `SOURCES.md` của chương.
- **Bản quay màn hình làm trên máy này không ghi nguồn, không ghi ngày trên khung** (phiên Claude Code,
  bản quay trình duyệt trang demo tự dựng). Chỉ tư liệu bên thứ ba giữ dòng nguồn: tin tức, bài khoa học,
  clip kho, code repo ở chương 5. Khung `video-frame.html` chiếu bản quay thì xoá hẳn dòng nguồn. Chốt 22/11/2026.
- **Video nhúng nằm trong y ≤ 880 và x 130–1790.** Phụ đề y 900–1080 không được đè lên hình.
- Ảnh chụp tin tức chụp hẹp tiêu đề và đoạn đang bình luận, ghi tên báo và ngày ở góc dưới,
  hiện 3 tới 6 giây đúng lúc lời đọc bình luận đoạn đó. Hình arXiv ghi "Tác giả và cộng sự, năm,
  arXiv:mã" trên khung.

### Khổ hình và vùng an toàn

- **Canvas 1920×1080, khung NGANG.** Captions: enabled. Frontmatter STORYBOARD phải có
  `format: 1920x1080` và `lang: vi`. Mọi con số toạ độ dưới đây tính theo khung ngang.
  Đừng chép số của bộ Evose dọc (y 290–1520) sang.
- **Dải phụ đề y 900–1080.** `captionBandFor(1080)` trong `src/video/lib.ts` trả về
  `top 900, height 180`. Nội dung không bao giờ được chạm dải này.
- **Logo Evose y 44–80, x 1711–1856**, góc trên phải, nằm trong lớp phủ
  `brand/overlay.png`. Không khung nào được vẽ nội dung vào vùng đó. Không vẽ thêm logo
  Evose trong khung giữa, lớp phủ đã lo.
- **Nội dung chính nằm trong y 120–860, x 130–1790 ở MỌI thời điểm**, kể cả khi camera
  đẩy. Nền và lưới chấm được tràn toàn khung.
- Lý do của các con số: camera phóng tối đa 3% quanh tâm (960, 540). Mép dưới 860 bị đẩy
  xuống 869,6, vẫn cách dải phụ đề 30px. Mép trên 120 bị kéo lên 107,4, vẫn dưới logo 27px.
  Lề trái 130 co lại còn 105,1. Muốn phóng 4% thì phải thu vùng nội dung lại, đừng chỉ đổi số phóng.
- Khung ngang rộng gấp đôi khung dọc. Đừng để một nửa khung trống khi lời đọc mới nói tới
  vế đầu. Dựng cái vỏ của cả hai vế trước, để trống ruột, rồi đổ nội dung vào đúng mốc lời đọc.

### Bảng màu và chữ

- Nền giấy `#f2f2f0` cộng lưới chấm `#d6d6d1`, chấm 1,35px, bước 26px. Lưới trôi chéo
  nhẹ, quãng trôi tính theo độ dài khung.
- Chữ `#0a0a0a`. Chữ phụ `#4b5563`. Chữ mờ `#6b7280`. Logo và tiêu đề đậm có thể dùng navy `#0A1532`.
- **Một màu nhấn mỗi cảnh**, mặc định xanh `#2563eb`. Không trộn hai màu nhấn trong một cảnh.
  Đỏ `#d64545` chỉ dùng để gạch bỏ hoặc báo lỗi thật trong output.
- Hanken Grotesk cho nhãn và tiêu đề. JetBrains Mono cho số, mã lệnh, tên file, output.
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

### Nội dung trên khung

- Chữ trên màn hình: tiếng Việt, ngắn (nhãn, số, tên khái niệm). Không in nguyên câu lời đọc.
  Thuật ngữ tiếng Anh giữ nguyên dạng gốc (agent, token, prompt, API) kèm nhãn tiếng Việt ngắn
  ở lần đầu xuất hiện.
- Không bịa số ngoài lời đọc. Không dùng logo thật của hãng khác, chỉ chip chữ.
  Không tiếng Việt trong hiệu ứng xáo chữ ngẫu nhiên.
- **Được chiếu code.** Code phải ngắn, tối đa khoảng 14 dòng một khung, và chép từ file thật
  (code dự án tiệm, tài liệu chính chủ, code repo chỉ ở chương 5 kèm dòng ghi công MIT). Không tự viết code "cho đẹp" rồi gán là của nguồn.
  Output hiện trên khung phải là output chép từ một lần chạy thật. Không bịa output.
- Chiếu code thì dùng khung có sẵn `brands/ai-engineer/brand/code.html`. Claude tự điền,
  không giao worker. Code hiện từng dòng, dòng đang nói tới sáng lên bằng màu nhấn, các dòng
  khác mờ đi. Cách điền và cách escape ký tự `< > &` xem README của bộ.
- Ảnh và clip thật nằm trong `assets/`, tham chiếu đường dẫn tương đối dạng assets/<file>, có dòng tương ứng trong `SOURCES.md`.
- **Không dùng ký tự ✓ (U+2713) hay ✔ (U+2714).** Cả Hanken Grotesk lẫn JetBrains Mono đều
  không có hai glyph này, trình duyệt sẽ vẽ bằng font hệ thống lệch nét hoặc ra ô trống.
  Cần dấu đạt thì viết chữ "Đạt" trong chip, hoặc dùng SVG nội tuyến:
  `<svg width="32" height="32" viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="#2563eb" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`.

### Lời đọc kiểu bài giảng (đè lên luật lời đọc TikTok của skill)

1. **Được dùng thuật ngữ**, nhưng lần đầu nhắc thì giải thích ngay bằng tiếng Việt đời thường
   kèm một so sánh. Ví dụ: "agent, tức là một chương trình tự quyết bước tiếp theo, giống nhân viên
   mới được giao trọn một đơn".
2. **Mỗi khung 2 tới 3 câu.** Vẫn kể một mạch, nối bằng "vì", "nên", "còn", "mà".
3. **Một chương nhắm 2 phút 30 tới 2 phút 50**, tức khoảng 540 tới 600 chữ, chia 11 tới 13 khung.
   Mỗi khung khoảng 50 chữ. Tốc độ đo thật trên sáu chương của một tập 17 phút dao động từ
   3,37 tới 3,7 chữ mỗi giây. Ở mức chậm nhất, 600 chữ ra khoảng 2 phút 58, nên chương nào
   giọng đọc chậm thì giữ quanh 570 chữ. Con số này đo trên giọng ElevenLabs cũ. Giọng Nhật Phong chưa đo, dựng một video thật rồi sửa.
4. **Số viết ra chữ** vì TTS đọc nghĩa đen: "tám mươi phần trăm", "GPT năm chấm năm".
   Không emoji, URL, ký hiệu `% $ & # + =` trong lời đọc. Tên hàm hay tên biến thì đọc
   thành lời: "hàm run agent", không đọc dấu gạch dưới.
5. **Không thẻ cảm xúc** kiểu `[excited]`. Giọng OmniVoice đọc to chúng lên. Luật đọc tên riêng
   và chữ tiếng Anh ở `.claude/skills/create-video/references/giong-omnivoice.md`.
6. **Câu "Truy cập evose.ai để tạo ra trợ lý AI của riêng bạn." CHỈ có ở khung cuối của
   chương cuối mỗi tập**, kèm `**Pad:** 0.5`. Các chương khác kết bằng câu bắc cầu sang
   chương sau, không có câu kêu gọi.
   - **Khung mở mỗi chương dài 4 tới 5 giây**, đúng một câu lời đọc ngắn nêu chương này
     làm gì. Khung mở vẽ xong trước giây 0,3, nên lời đọc vào ngay giây đầu được.
   - **Không mở chương bằng câu nhắc lại** kiểu "Chương trước…". Nối nhiều chương thành
     một tập thì người xem vừa nghe chương trước xong, nhắc lại là thừa.
   - **Chỉ cuối chương được có một câu nhá chương sau.** Chương đầu tập giữ câu nhá này.
     Chương cuối tập thay câu nhá bằng câu kêu gọi ở trên.
7. Cấm: "Cảm ơn bạn đã theo dõi", "trong video này", "hãy cùng", "tóm lại", "có thể thấy".

### Kiểm sau khi viết khung

- Worker không chạy lệnh CLI nào, kể cả `hyperframes snapshot`. Lúc worker viết khung,
  `index.html` chưa được ghép nên lệnh chụp không có gì đúng để chụp.
- Viết file xong, đọc lại chính file HTML của mình và soát theo luật trong file này: toạ độ
  mọi phần tử nằm trong y 120–860 và x 130–1790, không chạm vùng logo, chữ không đè nhau,
  cỡ chữ không dưới mức tối thiểu, không vế nào trống khi lời đọc đã nói tới.
- Chụp ảnh để kiểm là việc của Claude ở Bước 8 của skill `create-video`, chạy sau
  `video:build --no-render`. Ảnh nằm ở `.hyperframes/artifacts/snapshots/<id>/`. Khung nào lỗi thì Claude giao lại kèm mô tả lỗi và mốc giây.

### Font

Chỉ dùng đúng khối này, đường dẫn tính từ gốc dự án:

<!-- fonts:start -->
    @font-face { font-family: "Hanken Grotesk"; src: url("assets/fonts/HankenGrotesk-VF.ttf") format("truetype"); font-weight: 100 900; }
    @font-face { font-family: "JetBrains Mono"; src: url("assets/fonts/JetBrainsMono-Regular.ttf") format("truetype"); font-weight: 100 599; }
    @font-face { font-family: "JetBrains Mono"; src: url("assets/fonts/JetBrainsMono-Bold.ttf") format("truetype"); font-weight: 600 900; }
<!-- fonts:end -->

Không tải font từ Google Fonts hay CDN. `video:brand` rút đúng vùng giữa hai mốc để sinh
`brand/fonts.css`.
