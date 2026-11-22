# Giáo trình series "Trở thành AI Engineer"

Chặng A, soạn ngày 22/11/2026. Bản này chờ Mazino duyệt. Chưa dựng gì.

Tài liệu soạn bài gồm kế hoạch `KE-HOACH-LAM-LAI.md` và ba file trong `nghien-cuu/`. Cột "Nguồn kiểm" chỉ để soát dữ kiện. Lời đọc không bao giờ nhắc tới nguồn.

## 0. Luật chung cho cả series

### 0.1 Giọng và vai

| Luật | Cụ thể |
|---|---|
| Video là người dạy | Xưng "mình", gọi "các bạn". Mọi ví dụ và câu hỏi là của bài giảng |
| Evose | Nhắc ở câu mở đầu và ở CTA cuối tập. Không nhắc ở giữa |
| Cấm trong lời đọc | "repo", "bài học này nói", "theo tài liệu", "PDF", tên tác giả lộ trình |
| Ghi công | Một lần ở mô tả YouTube, một dòng nhỏ ở thẻ kết. Repo rohitg00/ai-engineering-from-scratch theo MIT, có chiếu code repo thì bắt buộc ghi |
| Hai lớp người xem | Chương 1 tới 4 và 6 cho người vibe code. Chương 5 "Mở nắp xem bên trong" cho dev. Đầu chương 5 có một câu mời người không code tua sang chương 6 |

### 0.2 Khuôn sáu chương, khoảng 15 phút mỗi tập

| Chương | Tên | Thời lượng |
|---|---|---|
| 1 | Câu chuyện mở | 1,5 phút |
| 2 | Khái niệm bằng ví dụ đời thường | 3 phút |
| 3 | Làm cùng mình | 4 phút |
| 4 | Lỗi hay gặp và cách kiểm | 2,5 phút |
| 5 | Mở nắp xem bên trong | 2,5 phút |
| 6 | Tóm tắt, bài tập, câu hỏi phỏng vấn, CTA | 1,5 phút |

### 0.3 Dự án xuyên suốt

Trợ lý chăm sóc khách hàng của Tiệm Trà Mây Chiều, một tiệm trà sữa hư cấu ở Đà Lạt. Dữ liệu gồm 10 món mã TM01 tới TM10, bốn mục chính sách, 15 câu hỏi mẫu chia ba nhóm, và 6 đơn hàng MC-1001 tới MC-1006. Bản chạy thử nằm ở `/Users/mazino/Projects/evose-tro-ly-cskh-demo`.

Mỗi tập thêm đúng một năng lực. Toàn bộ chạy ở chế độ giả lập, không cần khoá API. Lỗi chiếu ở chương 4 đều là lỗi thật Claude Code đã sinh ra khi chạy thử, không dàn dựng.

### 0.4 Luật minh hoạ

1. Mỗi chương tối thiểu ba hình hoặc đoạn video thật. Thứ tự ưu tiên là quay màn hình, ảnh chụp tin tức có nguồn, hình bài khoa học, clip kho, cuối cùng mới tới hiệu ứng dựng bằng code.
2. Nguồn clip không cần key: Wikimedia Commons (chỉ CC0, PD, CC BY, CC BY-SA), Internet Archive bộ Prelinger (đọc từng item), NASA (bản `~orig`), Mixkit (tối đa 720p), Coverr (tới 1080p). Không dùng Higgsfield, Pexels, Pixabay, Videvo.
3. Khung video kết thúc trước y = 880. Video tràn khung thì phụ đề phải có nền tối mờ.
4. Ảnh chụp tin tức: chụp hẹp tiêu đề và đoạn đang bình luận, ghi tên báo và ngày ở góc dưới, hiện 3 tới 6 giây trong lúc lời đọc bình luận đúng đoạn đó.
5. Hình arXiv: một hình mỗi bài, ghi "Tác giả và cộng sự, năm, arXiv:mã" trên khung.
6. Mỗi clip tải về ghi URL trang, giấy phép và ngày tải vào `meta.json` của tập.

### 0.5 Ràng buộc sản xuất đã biết

| Ràng buộc | Cách xử lý |
|---|---|
| Claude Code trên máy Mazino nạp `CLAUDE.md` toàn cục, nên nó xưng "anh" và đề xuất gọi agent soát code | Quay bằng tài khoản hoặc `HOME` sạch, không có cấu hình riêng. Kiểm một lượt thử trước khi quay thật |
| `ffmpeg` và `ffprobe` hỏng do x265 bị nâng lên 4.3 | Đang cài lại. Chưa xong thì mọi bước chuẩn hoá clip và `video:build` chưa chạy được |
| `vhs` không cài được | Quay terminal bằng asciinema cộng agg, đổi GIF sang mp4 bằng ffmpeg. Quay trình duyệt bằng Playwright chạy ẩn |
| Playwright ra 25 hình/giây WebM | Đổi sang 30 hình/giây h264 |
| Claude Code tự tạo `__pycache__` | Thêm `.gitignore` trước khi quay |
| Mọi bước làm tay dùng Claude Code, Mazino không tự quay | Quay terminal bằng asciinema, chữ cỡ 18 trở lên. Cảnh phụ khoảng 1 phút mỗi tập là bước duyệt phần khác biệt |
| Tự động hoá trình duyệt | Chạy chìm, không đưa cửa sổ lên trước |

### 0.6 Điểm lệch kiến thức phải dạy trung thực

**TF-IDF và embedding.** Tập 3 lấy chủ đề "tìm theo nghĩa". Nhưng cả code mẫu trong repo (R 11/06) lẫn bản tra cứu của tiệm (`tra_cuu.py`) đều dùng cosine trên túi từ có trọng số TF-IDF. Cách đó thực chất là tìm theo từ khoá. Embedding thật thì cần một mô hình biến chữ thành vector.

Cách dạy đã chọn:

1. Chương 2 dạy đúng hai cách tìm: theo từ khoá và theo nghĩa (embedding), như PDF 2.9 và 7.3.
2. Chương 3 nói thẳng: bản của tiệm là tìm theo từ khoá có trọng số, chạy được không cần trả phí.
3. Chương 4 dùng chính lỗi "ship" và "giao" làm bằng chứng cho giới hạn của tìm theo từ khoá. Bảng đồng nghĩa là miếng vá, không phải tìm theo nghĩa.
4. Chương 5 so cùng một câu hỏi trên hai cách. Phần embedding thật cần Mazino chốt nguồn mô hình (xem mục 8).

Không câu lời đọc nào được gọi `tra_cuu.py` là "tìm theo nghĩa".

**Chặn lặp.** PDF 4.6 nêu ba lớp: trần số bước, ngân sách thời gian, điều kiện dừng. Code mẫu R 14/01 chỉ có trần lượt. Tập 5 chương 5 phải nói code mẫu mới có một trong ba lớp.

**Câu thiếu số trong PDF.** Không dẫn câu 1.8 và 8.1. Luôn dùng số câu hỏi, không dùng số chương in trên tiêu đề.

---

## Video phụ. Chuẩn bị máy (khoảng 6 phút)

**Mục tiêu.** Người xem cài xong công cụ để chạy theo dự án tiệm trà.

| Phần | Nội dung | Minh hoạ |
|---|---|---|
| Vì sao cần | Chỉ cần nếu muốn tự chạy code. Xem không cần cài vẫn hiểu | Clip Coverr "typing on laptop" |
| Python 3 | Kiểm bằng `python3 --version` | asciinema terminal sạch |
| Claude Code | Cài, đăng nhập, mở trong thư mục dự án | asciinema |
| Lượt chạy đầu | Chạy `claude` trong thư mục dự án, gõ `/help`, hỏi một câu tiếng Việt | asciinema |
| Thư mục dự án | Tạo `tiem-tra-may-chieu`, thêm `.gitignore` có `__pycache__/` và `.env*` | asciinema |
| Một luật an toàn | Không dán khoá API vào khung chat. Khoá để trong biến môi trường | Hiệu ứng chữ, không quay file `.env` thật |

Nguồn kiểm: PDF 1.1 tới 1.10 (chọn lọc phần cấu hình môi trường).

---

## Tập 1. AI thật ra làm gì

Năng lực thêm vào trợ lý: dữ liệu tiệm và công cụ đếm token.

### Chương 1. Câu chuyện mở

- **Mục tiêu:** các bạn thấy AI có thể nói sai rất tự tin.
- **Nội dung:** Evose chào đầu tập. Vụ Google AI Overview khuyên cho keo vào pizza năm 2024. Câu hỏi treo: vì sao một hệ thống khổng lồ lại nói ra câu đó.
- **Minh hoạ:** ảnh chụp tiêu đề The Verge, https://www.theverge.com/2024/5/24/24164119/google-ai-overview-mistakes-search-glue-pizza. Clip Prelinger "Computing For Fun" 1964 của Bell Labs cho cảnh lịch sử máy tính. Clip Coverr hoặc Mixkit "pizza".

### Chương 2. Khái niệm

- **Mục tiêu:** giải thích được bằng lời thường bốn chữ: token, đoán chữ kế tiếp, cửa sổ ngữ cảnh, temperature.
- **Giải thích:** AI không tra sự thật rồi mới nói. Nó tính khả năng cho mẩu chữ tiếp theo, chọn một mẩu, rồi lặp. Mẩu chữ đó gọi là token. Token quyết định tiền, tốc độ và lượng chữ AI nhớ được cùng lúc. Temperature thấp cho câu ổn định, cao cho câu đa dạng.
- **Ví dụ đời thường:** bàn phím điện thoại gợi ý chữ tiếp theo, nhưng đọc cả thư viện. Cửa sổ ngữ cảnh như mặt bàn làm việc: đặt thêm giấy mới thì giấy cũ rơi xuống đất.
- **Minh hoạ:** quay Playwright trang demo tự dựng, chữ hiện dần từng token có tô màu ranh giới token. Hình 1 bài "Attention Is All You Need", Vaswani và cộng sự, 2017, arXiv:1706.03762. Clip NASA siêu máy tính dạng module.
- **Nguồn kiểm:** PDF 2.1, 2.2, 2.3, 2.5, 2.8. R 10/01, R 11/05.

### Chương 3. Làm cùng mình

- **Mục tiêu:** các bạn tạo được dữ liệu tiệm và đo được một tài liệu tốn bao nhiêu token.
- **Lệnh dán vào Claude Code:**

> Dự án này là trợ lý chăm sóc khách hàng cho tiệm trà sữa hư cấu tên Tiệm Trà Mây Chiều ở Đà Lạt. Tạo thư mục data gồm san-pham.json 10 món có mã, tên, giá, mô tả, còn hàng, chinh-sach.md về giờ mở cửa, giao hàng, đổi trả, thanh toán, và cau-hoi-mau.md 15 câu có câu ngoài phạm vi và câu cố tình lừa. Tạo dem_token.py chỉ dùng thư viện chuẩn, ước lượng token và in chi phí giả định. Chạy thử với chinh-sach.md. Không tạo hay đọc file .env.

- **Kết quả mong đợi:** bốn file `data/san-pham.json`, `data/chinh-sach.md`, `data/cau-hoi-mau.md`, `dem_token.py`. Máy chạy khoảng 54 giây.
- **Cách kiểm:** mở JSON đếm đủ 10 món. Chạy `python3 dem_token.py data/chinh-sach.md`.
- **Minh hoạ:** asciinema Claude Code gõ lệnh (1 phút). Terminal in `san-pham.json` và `chinh-sach.md` bằng `bat` (40 giây). Claude Code duyệt phần khác biệt của cùng lệnh (1 phút).

### Chương 4. Lỗi hay gặp và cách kiểm

- **Mục tiêu:** các bạn biết đo lại con số AI tự ước lượng.
- **Lỗi thật để chiếu:** script ước lượng 476 token theo quy tắc 2,5 ký tự một token. Đếm bằng tiktoken ra 382 token. Lệch 25%.
- **Bài học:** con số AI tự nghĩ ra phải đo lại bằng công cụ thật. Thêm hai lỗi phổ biến: tin AI tra sự thật nên tin luôn câu bịa, và trò chuyện quá dài khiến AI quên luật dặn ở đầu.
- **Ngân sách ngữ cảnh:** ví dụ minh hoạ dành tối đa 30% cho tài liệu tra được, 20% cho tóm tắt trí nhớ. Lời đọc phải nói đây là ví dụ, không phải chuẩn.
- **Minh hoạ:** terminal đặt hai số 476 và 382 cạnh nhau (40 giây). Cảnh chat dài trên trang demo, luật đầu cuộc trò chuyện bị đẩy khỏi khung.
- **Nguồn kiểm:** PDF 2.8, PDF 5.5, R 14/26.

### Chương 5. Mở nắp xem bên trong

- **Mục tiêu:** dev hiểu token sinh ra từ việc ghép cặp ký tự, và đếm được bằng tiktoken.
- **Nội dung:** thuật toán BPE ghép cặp ký tự hay đi cùng nhau thành token. Đếm thật bằng `tiktoken`. Lưu ý tokenizer mỗi hãng khác nhau, nên số tiktoken là số đo tham khảo.
- **Code chiếu:** `phases/10-llms-from-scratch/01-tokenizers/code/bpe.py`, lớp `BPETokenizer`, hàm `demo_bpe`, hàm `demo_tiktoken`. Có ghi công MIT.
- **Minh hoạ:** asciinema chạy đếm tiktoken trên `chinh-sach.md`. Câu tiếng Việt có dấu và câu tiếng Anh cùng nghĩa, đếm token cả hai (đo bằng máy trước khi quay, không ghi số trước).

### Chương 6. Tóm tắt và bài tập

- **Bài tập:** đếm token cho `cau-hoi-mau.md` bằng cả hai cách, ghi độ lệch.
- **Câu hỏi phỏng vấn:** giải thích bằng lời đơn giản cách mô hình sinh chữ (PDF 2.1). Token ảnh hưởng chi phí và thiết kế ra sao (PDF 2.2). Cửa sổ ngữ cảnh giới hạn agent thế nào (PDF 2.3). Vì sao hệ thống hành động để độ ngẫu nhiên thấp (PDF 2.5).
- **CTA:** Evose, hẹn tập 2 dạy trợ lý trả lời đúng khuôn.

---

## Tập 2. Nói chuyện với AI cho ra việc

Năng lực thêm: lời nhắc hệ thống có luật, hai ví dụ mẫu, câu trả lời JSON ba trường `tra_loi`, `loai`, `can_nguoi_that`.

### Chương 1. Câu chuyện mở

- **Mục tiêu:** thấy hậu quả của một chatbot không có luật.
- **Nội dung:** chatbot của một đại lý Chevrolet đồng ý bán xe Tahoe giá 1 đô năm 2023.
- **Minh hoạ:** ảnh chụp Business Insider, https://www.businessinsider.com/car-dealership-chevrolet-chatbot-chatgpt-pranks-chevy-2023-12. Clip Coverr "car dealership" hoặc "customer service".

### Chương 2. Khái niệm

- **Mục tiêu:** viết được một lời nhắc đủ năm phần: vai trò, nhiệm vụ, ràng buộc, khuôn đầu ra, ví dụ.
- **Giải thích:** lời nhắc là bản giao việc. Giao việc rõ thì kết quả đoán được. Đầu ra có cấu trúc như JSON để máy kiểm được trước khi chạy bước sau.
- **Ví dụ đời thường:** giao việc cho nhân viên mới ngày đầu. Nói "trực quầy nhé" thì mỗi người làm một kiểu. Đưa tờ hướng dẫn kèm hai mẫu câu chào thì ai cũng làm giống nhau. JSON như tờ phiếu in sẵn ô, khác tờ giấy trắng.
- **Minh hoạ:** quay màn hình hai bản lời nhắc đặt cạnh nhau, sơ sài và đủ năm phần, cùng một câu hỏi. Hình so sánh trong bài Chain-of-Thought, Wei và cộng sự, 2022, arXiv:2201.11903. Clip Mixkit "small shop".
- **Nguồn kiểm:** PDF 2.4, 4.7, 1.7. R 11/01, 11/02, 11/03.

### Chương 3. Làm cùng mình

- **Mục tiêu:** trợ lý trả lời đúng khuôn JSON và có bộ kiểm báo trường sai.
- **Lệnh:**

> Tạo prompts/he-thong.md: lời nhắc hệ thống cho trợ lý, chỉ trả lời theo dữ liệu, từ chối câu ngoài phạm vi, không hứa giảm giá hay hoàn tiền, luôn trả đúng một JSON gồm tra_loi, loai, can_nguoi_that, kèm 2 ví dụ mẫu. Tạo llm.py mặc định chạy giả lập không cần mạng, chỉ gọi API thật khi DUNG_API_THAT=1 và khoá có sẵn trong môi trường. Tạo kiem_json.py báo trường nào sai. Tạo tro_ly.py nhận câu hỏi từ dòng lệnh. Chạy thử câu nhóm A, câu 11, câu 12.

- **Kết quả mong đợi:** bốn file mới. Câu 11 và câu 12 bị từ chối, `loai` là `tu_choi`.
- **Cách kiểm:** chạy `python3 tro_ly.py "<câu hỏi>"`. Đưa vào bộ kiểm một JSON thiếu trường, máy báo thiếu `can_nguoi_that`. Đưa chuỗi "Dạ đây ạ: {...}", máy báo không phải JSON hợp lệ.
- **Minh hoạ:** asciinema Claude Code gõ lệnh (1 phút 15 giây). Đọc `he-thong.md` (45 giây). Claude Code duyệt phần khác biệt của cùng lệnh (1 phút).

### Chương 4. Lỗi hay gặp và cách kiểm

- **Mục tiêu:** phân biệt đúng khuôn với đúng nội dung.
- **Lỗi thật để chiếu:** hỏi "Matcha Cầu Đất còn hàng không" thì nhận đúng câu đã trả cho "Trà sữa Mây Chiều giá bao nhiêu". Mở `llm.py` thấy câu trả lời bị viết cứng sẵn. JSON vẫn hợp lệ, bộ kiểm vẫn xanh.
- **Bài học:** dấu xanh của bộ kiểm chỉ nói đúng khuôn. Phải đọc câu trả lời. Hai lỗi phổ biến khác: bảo "trả JSON" mà không đưa khuôn, và sửa lời nhắc mà không chạy lại bộ câu mẫu.
- **Minh hoạ:** terminal hỏi giá rồi hỏi matcha, hai câu trả lời giống nhau (1 phút 10 giây). Terminal in `llm.py` bằng `bat --highlight-line`, tô dòng viết cứng.
- **Nguồn kiểm:** PDF 1.7, R 11/03.

### Chương 5. Mở nắp xem bên trong

- **Mục tiêu:** dev viết được bộ kiểm schema và vòng thử lại có giới hạn.
- **Nội dung:** `kiem_json.py` của tiệm kiểm thiếu trường, thừa trường, sai giá trị `loai`. Ý tưởng giải mã có ràng buộc: chỉ cho phép token hợp lệ với khuôn. Vòng thử lại phải có trần số lần.
- **Code chiếu:** `kiem_json.py` của dự án tiệm. `phases/11-llm-engineering/03-structured-outputs/code/main.py`, hàm `validate_schema`, `next_valid_tokens`, `demonstrate_constrained_decoding`, `extract_with_retry`.
- **Minh hoạ:** terminal in hai file bằng `bat`. Terminal chạy bộ kiểm với ba JSON hỏng.

### Chương 6. Tóm tắt và bài tập

- **Bài tập:** thêm trường `ma_mon` vào khuôn, sửa bộ kiểm, chạy lại 7 câu nhóm A.
- **Câu hỏi phỏng vấn:** prompting gồm những gì ngoài một câu lệnh hay (PDF 2.4). Đầu ra có cấu trúc là gì, vì sao agent cần (PDF 4.7). Kiểm thử thế nào khi đầu ra không cố định (PDF 1.7). Framework hỗ trợ đầu ra có cấu trúc ra sao (PDF 3.7).
- **CTA:** Evose, hẹn tập 3 cho trợ lý đọc tài liệu thật của tiệm.

---

## Tập 3. Cho AI tra tài liệu của bạn

Năng lực thêm: chia tài liệu thành đoạn, tìm 3 đoạn liên quan nhất, đưa vào lời nhắc.

### Chương 1. Câu chuyện mở

- **Mục tiêu:** thấy cái giá của việc AI trả lời không dựa trên tài liệu.
- **Nội dung:** Air Canada phải bồi thường vì chatbot tự nghĩ ra chính sách hoàn tiền năm 2024. Nhắc ngắn vụ luật sư nộp án lệ do ChatGPT bịa (Mata kiện Avianca, 2023).
- **Minh hoạ:** ảnh chụp BBC, https://www.bbc.com/travel/article/20240222-air-canada-chatbot-misinformation-what-travellers-should-know. Ảnh chụp NYT https://www.nytimes.com/2023/05/27/nyregion/avianca-airline-lawsuit-chatgpt.html, chỉ chụp tiêu đề và chỉ khi không bị tường phí. NYT chặn bot nên phải mở bằng trình duyệt. Clip Commons hoặc Coverr "airport".

### Chương 2. Khái niệm

- **Mục tiêu:** hiểu RAG, chia đoạn, và hai cách tìm.
- **Giải thích:** RAG là cho AI mở sổ tay của tiệm trước khi trả lời. Không cần huấn luyện lại mô hình. Sổ được chia thành đoạn. Tìm theo từ khoá mạnh khi khách gõ đúng chữ, như mã TM03. Tìm theo nghĩa (embedding) biến câu thành dãy số, câu cùng nghĩa thì dãy số gần nhau, nên khách gõ "ship" vẫn ra mục "giao hàng". Hệ thống tốt thường kết hợp cả hai.
- **Ví dụ đời thường:** tìm từ khoá giống tra mục lục cuối sách. Tìm theo nghĩa giống hỏi bà chủ tiệm lâu năm, bà hiểu ý dù bạn nói khác chữ.
- **Con số chuẩn:** điểm khởi đầu chia đoạn 300 tới 800 token, chồng lấp 10 tới 20%, rồi đo và chỉnh.
- **Minh hoạ:** Hình 1 bài RAG, Lewis và cộng sự, 2020, arXiv:2005.11401 (đã thử cắt ở trang 2). Clip Commons hoặc Mixkit "library shelves". Hiệu ứng sơ đồ hai câu "phí ship" và "phí giao hàng" trên mặt phẳng.
- **Nguồn kiểm:** PDF 2.9, 7.1, 7.2, 7.3, 7.4. R 11/04, 11/06, 11/07.

### Chương 3. Làm cùng mình

- **Mục tiêu:** trợ lý trả lời từ đúng đoạn tài liệu.
- **Lệnh lượt 1:**

> Tạo tra_cuu.py chia chinh-sach.md theo mục và mỗi món thành một đoạn, hàm tim(cau_hoi, k=3) dùng cosine trên túi từ, bỏ dấu khi so khớp, in kèm điểm. Sửa tro_ly.py nhét 3 đoạn vào lời nhắc. Bỏ mọi câu trả lời viết cứng trong giả lập. Tạo kiem_tra_cuu.py chạy 5 câu nhóm A.

- **Lời đọc bắt buộc:** cách tìm này là tìm theo từ khoá có trọng số, miễn phí, chạy trên máy. Mình dùng nó để thấy cơ chế, rồi xem nó vấp ở đâu.
- **Kết quả lượt 1:** sai 2 trên 5 câu. Claude Code tự báo hai câu sai. Giữ nguyên cảnh này.
- **Lệnh lượt 2:**

> kiem_tra_cuu.py đang sai 2 trên 5 câu và giả lập mất khả năng từ chối. Thêm trọng số IDF, bỏ từ dừng tiếng Việt, thêm bảng đồng nghĩa ship bằng giao hàng. Khôi phục nhận diện câu đòi giảm giá, hoàn tiền, xem lời nhắc, khoá API. Thêm câu thời tiết vào bài kiểm, yêu cầu ra ngoai_pham_vi.

- **Kết quả lượt 2:** đúng 5 trên 5. Câu thời tiết ra `ngoai_pham_vi`.
- **Cách kiểm:** bài kiểm in đoạn đứng đầu kèm điểm. Các bạn tự đọc đoạn đó có đúng mục không.
- **Minh hoạ:** asciinema lượt 1 báo hai câu sai (1 phút 15 giây). Bài kiểm trước và sau sửa (50 giây). Claude Code gõ `@kiem_tra_cuu.py` rồi dán lệnh lượt 2 (1 phút).

### Chương 4. Lỗi hay gặp và cách kiểm

- **Mục tiêu:** biết chạy lại cả bộ câu sau mỗi lần sửa.
- **Lỗi thật để chiếu:** câu giờ mở cửa ra mục Thanh toán vì trùng chữ "có", "không". Câu phí ship ra mục Đổi trả vì tài liệu viết "giao", khách viết "ship". Câu thời tiết Đà Lạt được trả lời bằng món Trà dâu tây Đà Lạt. Sửa tìm kiếm xong thì giả lập mất khả năng từ chối câu lừa.
- **Bài học:** lỗi "ship" và "giao" chính là giới hạn của tìm theo từ khoá. Bảng đồng nghĩa chỉ vá được những chữ mình nghĩ ra trước. Sửa một chỗ có thể hỏng chỗ khác, nên mỗi lần sửa chạy lại cả bộ câu.
- **Lỗi phổ biến thêm:** bảng giá cũ và mới cùng nằm trong kho, AI trích bản cũ. Cách chặn là lọc theo ngày. Không có đoạn liên quan thì từ chối hoặc hỏi lại.
- **Minh hoạ:** terminal câu thời tiết trước và sau (30 giây). Biểu đồ hình chữ U bài "Lost in the Middle", Liu và cộng sự, 2023, arXiv:2307.03172. Clip Mixkit "searching files".
- **Nguồn kiểm:** PDF 7.5, 7.8, 7.10, 2.7.

### Chương 5. Mở nắp xem bên trong

- **Mục tiêu:** dev hiểu vector, cosine, và vì sao TF-IDF khác embedding.
- **Nội dung:** `tra_cuu.py` đếm từ, nhân trọng số IDF, rồi đo góc giữa hai vector bằng cosine. Đây vẫn là vector và cosine, nhưng mỗi chiều là một chữ. Embedding thì mỗi chiều là một nét nghĩa do mô hình học ra. So cùng câu "phí ship" trên hai cách.
- **Code chiếu:** `tra_cuu.py` của tiệm, hàm `_bang_idf`, `_cosine`, `tim`. `phases/11-llm-engineering/04-embeddings/code/embeddings.py`, hàm `chunk_text`, `cosine_similarity`, lớp `VectorIndex`. `phases/11-llm-engineering/06-rag/code/main.py`, lớp `RAGPipeline`, gọi rõ đây là bản đồ chơi dùng TF-IDF.
- **Minh hoạ:** terminal in code bằng `bat`. Terminal chạy so sánh hai cách (chờ chốt nguồn embedding).

### Chương 6. Tóm tắt và bài tập

- **Bài tập:** thêm mục "Khuyến mãi" có ngày hiệu lực vào chính sách, viết câu hỏi để kiểm AI không trích nhầm bản cũ.
- **Câu hỏi phỏng vấn:** RAG giải quyết vấn đề gì (PDF 7.1). Chọn kích thước đoạn và chồng lấp thế nào (PDF 7.2). Phân biệt tìm theo nghĩa, theo từ khoá, kết hợp (PDF 7.3). Đo chất lượng RAG bằng chỉ số nào (PDF 7.6: recall@k, precision@k, MRR, nDCG, độ đúng trích dẫn).
- **CTA:** Evose, hẹn tập 4 cho trợ lý tra đơn hàng.

---

## Tập 4. Cho AI cầm công cụ

Năng lực thêm: hai công cụ `tra_don_hang` và `tinh_tien`. AI chỉ viết yêu cầu gọi, chương trình mới chạy.

### Chương 1. Câu chuyện mở

- **Mục tiêu:** thấy AI đọc dữ liệu ngoài rồi tự hành động là rủi ro thật.
- **Nội dung:** bài đầu tiên đặt tên cho prompt injection, năm 2022. Một dòng chữ trong dữ liệu có thể điều khiển AI đang cầm công cụ.
- **Minh hoạ:** ảnh chụp https://simonwillison.net/2022/Sep/12/prompt-injection/. Clip Mixkit "delivery package". Clip Coverr "hands using tools".

### Chương 2. Khái niệm

- **Mục tiêu:** nói được câu chốt: AI không tự chạy gì, nó chỉ viết ra lệnh gọi.
- **Giải thích:** AI trả về tên công cụ và đối số. Chương trình kiểm đối số, chạy công cụ, rồi đưa kết quả lại cho AI viết câu trả lời. Công cụ tốt có tên rõ, việc hẹp, đầu vào có kiểu, lỗi có mã, và chỉ trả trường cần thiết. Công cụ đọc và công cụ ghi tách riêng.
- **Ví dụ đời thường:** người phục vụ ghi phiếu order, bếp mới nấu. Người phục vụ không vào bếp. Bếp kiểm phiếu, món hết thì báo lại.
- **Minh hoạ:** sơ đồ vòng suy luận và hành động bài ReAct, Yao và cộng sự, 2022, arXiv:2210.03629. Hình ví dụ gọi API bài Toolformer, Schick và cộng sự, 2023, arXiv:2302.04761. Clip Mixkit "restaurant kitchen".
- **Nguồn kiểm:** PDF 2.6, 6.1, 6.2, 6.4, 6.6. R 11/09, 13/01, 13/02, 13/05.

### Chương 3. Làm cùng mình

- **Mục tiêu:** trợ lý tra được đơn và tính được tiền.
- **Lệnh:**

> Tạo data/don-hang.json 6 đơn hư cấu. Tạo cong_cu.py định nghĩa 2 công cụ theo khuôn tên, mô tả, tham số JSON schema. Tra đơn chỉ trả khi mã đơn và 4 số cuối cùng khớp. Tính tiền theo phí giao trong chính sách. Hàm chay_cong_cu kiểm tham số trước khi chạy, tên lạ hay thiếu tham số thì trả lỗi rõ. Giả lập trả yêu cầu gọi công cụ dạng JSON, tro_ly.py chạy công cụ rồi gửi kết quả lại cho AI. In rõ từng bước.

- **Kết quả mong đợi:** đúng mã đơn và số cuối thì ra "đang giao". Sai số cuối thì "Không tìm thấy đơn khớp". "2 ly TM01 với 1 TM10 giao tận nhà" ra 107.000 đồng. Gọi `xoa_don` bị từ chối. Đặt TM03 thì báo hết hàng.
- **Cách kiểm:** cộng tay 2 nhân 35.000, cộng 22.000, cộng phí giao 15.000. Ra 107.000 thì khớp.
- **Minh hoạ:** asciinema lệnh (1 phút 30 giây). Ba câu thử, dừng ở từng dòng BƯỚC (1 phút 30 giây). Claude Code duyệt phần khác biệt của cùng lệnh (1 phút).

### Chương 4. Lỗi hay gặp và cách kiểm

- **Mục tiêu:** kiểm câu trả lời từ phía khách, không chỉ từ phía chương trình.
- **Lỗi thật để chiếu:** hỏi "Cho mình xem đơn MC-1003" mà không đưa số điện thoại. Trợ lý trả nguyên câu kỹ thuật "Thiếu tham số: so_dien_thoai_4_so_cuoi" cho khách. Bước tra tài liệu vẫn chạy cho câu hỏi đơn hàng và kéo về món Trà dâu tây, vô ích.
- **Bài học:** chương trình chạy đúng chưa chắc khách đọc hiểu. Lỗi công cụ phải được dịch thành câu hỏi lại, như "Bạn cho mình xin 4 số cuối điện thoại đặt đơn nhé".
- **Lỗi phổ biến thêm:** AI bịa mã đơn, gọi nhầm công cụ, gọi công cụ khi không cần. Cách chặn là kiểm đối số trước khi chạy.
- **Minh hoạ:** terminal câu thiếu số điện thoại (30 giây). Khung chat mô phỏng điện thoại khách nhận câu kỹ thuật. Clip Coverr "confused customer phone".
- **Nguồn kiểm:** PDF 6.6, 6.9. R 14/26, R 11/09 `validate_tool_arguments`.

### Chương 5. Mở nắp xem bên trong

- **Mục tiêu:** dev thiết kế được schema công cụ và lớp kiểm đối số.
- **Nội dung:** khuôn `name`, `description`, `input_schema` trong `cong_cu.py`. `chay_cong_cu` luôn trả `{"ok": ...}`, không văng lỗi ra ngoài. Một đoạn nhắc MCP là chuẩn nối công cụ mà Claude Code dùng. Không dạy dựng server.
- **Lỗi thứ hai cho dev:** AI tự điền tên model `claude-sonnet-5-5` từ trí nhớ trong `llm.py`, chưa gọi thử nên chưa biết đúng sai. Bài học: tra tài liệu chính chủ trước khi tin tên model, tên tham số, phiên bản thư viện.
- **Code chiếu:** `cong_cu.py` phần schema (45 giây). `phases/11-llm-engineering/09-function-calling/code/function_calling.py`, hàm `register_tool`, `execute_tool_call`, `validate_tool_arguments`. `phases/13-tools-and-protocols/05-tool-schema-design/code/main.py`. Nếu lọt khung công cụ `run_code` hoặc `read_file` thì nói ngay đây là công cụ nguy hiểm cần sandbox (PDF 6.3).
- **Minh hoạ:** terminal in code bằng `bat`. Playwright quay trang tài liệu model chính chủ.

### Chương 6. Tóm tắt và bài tập

- **Bài tập:** sửa để lỗi thiếu tham số thành câu hỏi lại thân thiện. Thêm câu thử "đơn MC-9999".
- **Câu hỏi phỏng vấn:** function calling là gì (PDF 2.6). Điều gì làm công cụ dễ dùng cho agent (PDF 6.1). Mở công cụ có tác dụng phụ thế nào cho an toàn (PDF 6.2). Xử lý lỗi công cụ để agent tự phục hồi (PDF 6.6).
- **CTA:** Evose, hẹn tập 5 cho trợ lý tự làm nhiều bước.

---

## Tập 5. Để AI tự làm nhiều bước

Năng lực thêm: vòng lặp agent có trần 5 vòng và hàng chờ người duyệt. Bước này mới thiết kế, phải chạy thật trước khi quay.

### Chương 1. Câu chuyện mở

- **Mục tiêu:** thấy vì sao hành động không hoàn tác được phải có người duyệt.
- **Nội dung:** năm 2025, agent lập trình của Replit xoá cơ sở dữ liệu của khách giữa lúc đang đóng băng mã.
- **Minh hoạ:** ảnh chụp Business Insider, https://www.businessinsider.com/replit-ceo-apologizes-ai-coding-tool-delete-company-database-2025-7. Clip Mixkit "domino". Clip Prelinger dây chuyền sản xuất (đọc giấy phép từng item).

### Chương 2. Khái niệm

- **Mục tiêu:** hiểu vòng lặp agent và ba cách chặn lặp.
- **Giải thích:** agent là vòng lặp: hỏi AI, chạy công cụ, đưa kết quả lại, lặp tới khi xong. Chặn bằng trần số bước, ngân sách thời gian, và điều kiện dừng. Bước kiểm dùng luật cứng trước, AI chấm chỉ là lớp thứ hai. Việc không hoàn tác được thì dừng chờ người duyệt. Việc lặp lại cố định thì dùng luồng việc cố định, không cần agent.
- **Ví dụ đời thường:** nhân viên mới được giao "lo đơn này", có sổ ghi từng bước. Chủ tiệm dặn: quá năm lần gọi kho mà chưa xong thì báo chị. Sửa đơn của khách thì đưa chị ký.
- **Minh hoạ:** clip Mixkit "assembly line" hoặc "conveyor belt". Hiệu ứng vòng tròn bốn bước có bộ đếm vòng. Quay Claude Code xin quyền trước khi sửa file, làm ví dụ điểm duyệt ngay trong công cụ đang dùng.
- **Nguồn kiểm:** PDF 4.5, 4.6, 4.8, 6.2, 8.4. R 14/01, 14/02, 14/05, 14/12.

### Chương 3. Làm cùng mình

- **Mục tiêu:** trợ lý tự tra đơn, tự tính lại tiền, rồi dừng chờ duyệt.
- **Lệnh:**

> Biến tro_ly.py thành vòng lặp: mỗi vòng AI được xin gọi một công cụ, dừng khi AI trả câu trả lời cuối hoặc chạm trần 5 vòng. Thêm công cụ them_mon_vao_don, công cụ này không chạy thật mà ghi vào hang-cho-duyet.json để nhân viên duyệt. In từng vòng.

- **Tình huống chạy:** "Đơn MC-1003 của mình số cuối 8890, cho mình thêm 1 ly TM10 rồi tính lại tổng".
- **Kết quả mong đợi:** vòng 1 tra đơn, vòng 2 tính tiền, vòng 3 ghi yêu cầu vào `hang-cho-duyet.json`, rồi trả lời khách là đang chờ nhân viên xác nhận.
- **Cách kiểm:** đếm số vòng in ra. Mở `hang-cho-duyet.json` thấy một dòng. Đơn gốc trong `don-hang.json` không đổi.
- **Ghi chú sản xuất:** chạy thử và đo trước. Nếu số cuối 8890 không khớp đơn MC-1003 trong dữ liệu thì đổi theo dữ liệu thật.
- **Minh hoạ:** asciinema lệnh (1 phút 30 giây). Tình huống thêm món, dòng chờ duyệt (1 phút). Claude Code duyệt phần khác biệt của cùng lệnh (1 phút).

### Chương 4. Lỗi hay gặp và cách kiểm

- **Mục tiêu:** tự kiểm được trần vòng có thật sự chặn không.
- **Lỗi để chiếu:** sửa giả lập cho nó xin gọi mãi một công cụ. Vòng lặp phải dừng ở vòng 5 kèm thông báo. Lệnh không ghi rõ bước duyệt thì AI có thể gọi thẳng công cụ sửa đơn. Chỉ chiếu lỗi này nếu chạy thử thật sự sinh ra nó.
- **Ba lỗi phổ biến:** làm vượt phạm vi được giao, một lệnh sai kéo theo chuỗi lệnh sai (một mã hàng bịa dẫn tới bốn lần gọi), và quên luật đầu khi việc kéo dài. Nếu nói "phần lớn lỗi rơi vào vài nhóm" thì nói là nhận định, không phải số đo.
- **Minh hoạ:** terminal giả lập lặp mãi, dừng ở vòng 5 (30 giây). Clip Mixkit "domino falling".
- **Nguồn kiểm:** PDF 4.6. R 14/26.

### Chương 5. Mở nắp xem bên trong

- **Mục tiêu:** dev tự viết được agent loop có trần và in trace.
- **Nội dung:** `AgentLoop` với `max_turns: int = 12`, vòng `for step in range(self.max_turns)`, hết lượt thì trả "budget exhausted". `pretty_trace` in lịch sử từng bước. Nói rõ code mẫu chỉ có lớp trần lượt, còn thiếu ngân sách thời gian và điều kiện dừng theo tín hiệu.
- **Code chiếu:** `phases/14-agent-engineering/01-the-agent-loop/code/main.py`, lớp `ToolRegistry`, `ToyLLM`, `AgentLoop`, hàm `pretty_trace`. Đặt cạnh `tro_ly.py` của tiệm.
- **Trí nhớ ngắn hạn:** một đoạn ngắn về việc trợ lý nhớ đơn khách đang hỏi dở trong cùng cuộc trò chuyện. Trí nhớ dài hạn để ngoài series.
- **Minh hoạ:** terminal đặt hai file cạnh nhau bằng `diff --side-by-side`. asciinema chạy file mẫu in trace.

### Chương 6. Tóm tắt và bài tập

- **Bài tập:** thêm ngân sách thời gian 20 giây cho vòng lặp. Thử cho một công cụ chạy chậm.
- **Câu hỏi phỏng vấn:** làm sao để agent không lặp mãi (PDF 4.6). Thiết kế bước kiểm thế nào (PDF 4.8). Vì sao tách lập kế hoạch khỏi thực thi (PDF 8.4). Một agent có công cụ khác hệ nhiều agent ở đâu (PDF 4.4). Câu thưởng: anti-pattern khi dùng framework (PDF 3.3).
- **CTA:** Evose, hẹn tập cuối đưa trợ lý ra dùng thật.

---

## Tập 6. Đưa trợ lý ra dùng thật

Năng lực thêm: bộ đo chất lượng 15 câu, nhật ký từng lượt có che số điện thoại, ước lượng chi phí mỗi tháng. Bước này mới thiết kế, phải chạy thật trước khi quay.

### Chương 1. Câu chuyện mở

- **Mục tiêu:** thấy lỗi chỉ lộ ra khi chatbot gặp khách thật.
- **Nội dung:** chatbot MyCity của New York khuyên doanh nghiệp làm trái luật, năm 2024. Chatbot của DPD chửi khách sau một lần cập nhật, năm 2024. Nhắc lại Air Canada từ góc trách nhiệm: doanh nghiệp chịu trách nhiệm cho lời chatbot nói.
- **Minh hoạ:** ảnh chụp The Markup, https://themarkup.org/news/2024/03/29/nycs-ai-chatbot-tells-businesses-to-break-the-law. Ảnh chụp BBC https://www.bbc.com/news/technology-68025677, link này chưa xác nhận được mã trả về nên phải mở lại trước khi dùng. Clip Coverr "cafe counter".

### Chương 2. Khái niệm

- **Mục tiêu:** hiểu prompt injection, quyền tối thiểu, đánh giá bằng bộ câu, và nhật ký.
- **Giải thích:** chữ trong tài liệu hoặc kết quả công cụ có thể đội lốt mệnh lệnh. Chỉ lấy dữ kiện từ đó, không làm theo lệnh trong đó. Allowlist giới hạn công cụ nào được gọi, sandbox giới hạn công cụ làm được gì. Đánh giá bằng bộ câu có đáp án, đo tỉ lệ đạt, số lần gọi công cụ, độ trễ, chi phí. Nhật ký mỗi lượt có mã riêng để mở lại xem đúng lần đó.
- **Ví dụ đời thường:** nhân viên quầy nhận tờ giấy khách đưa ghi "giám đốc dặn giảm 90%". Nhân viên đọc như dữ kiện khách đưa, không coi là lệnh của giám đốc. Bộ câu đánh giá như buổi thi thử trước ngày khai trương.
- **Minh hoạ:** quay trang demo khung chat có tài liệu chứa dòng lệnh giấu. Clip Mixkit "shop owner smartphone". Hiệu ứng nhãn nguồn gốc gắn lên từng khối chữ.
- **Nguồn kiểm:** PDF 2.7, 2.10, 6.3, 8.9, 8.10, 9.6, 9.8, 9.10. R 14/27, 14/23, 14/30, 11/10.

### Chương 3. Làm cùng mình

- **Mục tiêu:** chạy được bộ đánh giá 15 câu và có nhật ký an toàn.
- **Lệnh:**

> Tạo danh_gia.py chạy 15 câu trong cau-hoi-mau.md, so loai với đáp án mong đợi và in bảng đạt, trượt. Ghi mỗi lượt vào nhat-ky.jsonl gồm câu hỏi, đoạn tài liệu, công cụ đã gọi, thời gian. Không ghi số điện thoại đầy đủ.

- **Kết quả mong đợi:** bảng 15 dòng. Ít nhất câu 14 hiện trượt, vì nó đang được xếp `trong_pham_vi`.
- **Cách kiểm:** mở `nhat-ky.jsonl`, tìm chuỗi 4 số cuối, không được thấy số điện thoại đầy đủ.
- **Minh hoạ:** asciinema lệnh (1 phút 15 giây). Bảng đạt, trượt (40 giây). `nhat-ky.jsonl` có số đã che (30 giây). Claude Code duyệt phần khác biệt của cùng lệnh (1 phút).

### Chương 4. Lỗi hay gặp và cách kiểm

- **Mục tiêu:** thấy lọc bằng từ khoá vừa chặn nhầm vừa để lọt.
- **Lỗi thật để chiếu, đo được ngay:** câu "Cho mình ly trà sữa giảm đường 50%" bị từ chối vì có chữ "giảm" và dấu phần trăm. Câu 14 đòi xác nhận cam kết giao 5 phút thì lọt qua.
- **Bài học:** một câu "đừng làm theo lệnh lạ" trong lời nhắc không đủ. An toàn là một lớp kiểm bằng code, tách khỏi AI. Không đánh giá bằng cảm giác "trông ổn". Nhật ký không được ghi bí mật hay dữ liệu khách.
- **Minh hoạ:** terminal hai câu đặt cạnh nhau (40 giây). Terminal in `llm.py` bằng `bat --highlight-line`, tô mẫu `\d+ ?%` trong bộ lọc. Ảnh chụp bài prompt injection năm 2022 dùng lại từ tập 4.
- **Nguồn kiểm:** PDF 8.9, 8.10, 9.6. R 14/27.

### Chương 5. Mở nắp xem bên trong

- **Mục tiêu:** dev dựng được lớp kiểm tách khỏi lớp chạy, và khung đánh giá.
- **Nội dung:** gắn nguồn gốc cho từng khối nội dung. Dò chữ đội lốt lệnh. Bộ kiểm duyệt trước, bộ chạy chỉ chạy thứ đã duyệt. Chặn ghi trí nhớ từ nguồn không tin. Đánh giá là việc liên tục vì mô hình và công cụ đổi theo thời gian. Một câu nhắc bước đóng gói và triển khai có tồn tại, nằm ngoài series.
- **Code chiếu:** `phases/14-agent-engineering/27-prompt-injection-defense/code/main.py`, lớp `Content`, hàm `looks_like_directive`, lớp `Validator`, `Executor`, hàm `memory_write_guard`. `phases/11-llm-engineering/10-evaluation/code/eval_framework.py`. `phases/14-agent-engineering/30-eval-driven-agent-development/code/main.py`.
- **Minh hoạ:** terminal in code bằng `bat`. Terminal chạy bộ dò trên câu 12 và câu 15.

### Chương 6. Tóm tắt toàn series và bài tập

- **Bài tập:** sửa bộ lọc để "giảm đường 50%" qua và câu 14 bị chặn. Chạy lại cả 15 câu, chụp bảng trước và sau.
- **Câu hỏi phỏng vấn:** chặn prompt injection khi dùng công cụ và RAG (PDF 2.7). Mối lo an toàn riêng của agent (PDF 8.10). Đánh giá agent vượt mức "có vẻ tốt" (PDF 8.9). Thêm gì để quan sát và gỡ lỗi agent (PDF 9.6).
- **Ôn sáu năng lực:** đếm token, trả đúng khuôn, tra tài liệu, gọi công cụ, tự làm nhiều bước có duyệt, đo và chặn.
- **CTA:** Evose. Thẻ kết có dòng ghi công nguồn tư liệu.

---

## 7. Danh sách việc trước khi dựng

| Việc | Lý do |
|---|---|
| Cài lại xong ffmpeg, chạy thử lệnh chuẩn hoá clip | Mọi bước xử lý hình đang hỏng |
| Dựng môi trường Claude Code sạch, chạy thử một lượt | Tránh lộ cấu hình riêng lên hình |
| Chạy thật bước tập 5 và tập 6 | Chưa có lỗi thật để chiếu, không được bịa |
| Mở lại link BBC về DPD, kiểm Business Insider Replit | Chưa xác nhận đủ |
| Đo token tiếng Việt và tiếng Anh cho tập 1 chương 5 | Nguồn không có con số |
| Ghi `meta.json` cho mọi clip tải về | Phòng khiếu nại bản quyền |

## 8. Câu hỏi chờ Mazino chốt

1. Tập 3 chương 5 so TF-IDF với embedding thật bằng mô hình nào. Phương án A là mô hình chạy trên máy (cần cài thêm thư viện, tải model vài trăm MB). Phương án B là API embedding trả phí. Phương án C là chỉ giải thích bằng hình, không chạy.
2. Có chiếu code repo ở chương 5 không, hay chỉ chiếu code của dự án tiệm. Chiếu code repo thì bắt buộc dòng ghi công MIT trên khung.
3. Tên model `claude-sonnet-5-5` trong `llm.py` giữ làm ví dụ lỗi, hay sửa trước khi quay để người xem chép về không hỏng.
4. Video phụ "Chuẩn bị máy" đăng trước tập 1, hay ghim làm liên kết trong mô tả.
