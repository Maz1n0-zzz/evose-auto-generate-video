# Kế hoạch làm lại series "Trở thành AI Engineer"

Soạn ngày 22/11/2026, sau khi Mazino xem bản dựng ngày 18/11/2026 và trả lại. Kế hoạch này chờ duyệt, chưa làm gì.

## 1. Ba lỗi của bản cũ

| Lỗi | Biểu hiện | Gốc |
|---|---|---|
| Sai vai người dạy | Lời đọc nói "repo dạy", "bài học nói", chiếu ảnh chụp repo và PDF làm nội dung chính | Brief coi repo và PDF là thứ để trích dẫn, không coi là tư liệu để tự soạn bài |
| Hẹp người xem | Chỉ người làm IT, dev theo được. Code chiếm phần lớn khung hình | Dàn ý bám thứ tự bài học của repo, viết cho người đã biết lập trình |
| Minh hoạ nghèo | Gần như toàn hiệu ứng dựng bằng code, ít hình thật | Brief chỉ cho chụp trang web, không có bước tìm hình, video thật |

Bản cũ không sửa vá được. Phải soạn lại giáo trình và lời đọc từ đầu, dựng lại toàn bộ.

## 2. Nguyên tắc mới

1. **Video là người dạy.** Ngôi thứ nhất "mình", nói thay Evose. Lời đọc không nhắc repo, PDF, "bài học này". Mọi ví dụ, so sánh, câu hỏi là của chính bài giảng.
2. **Repo và PDF là tư liệu soạn bài.** Dùng để kiểm kiến thức đúng, lấy ý bài tập, câu hỏi phỏng vấn. Không chiếu nguyên văn, không đọc nguyên văn. Ghi công một lần ở mô tả YouTube và một dòng nhỏ ở thẻ kết (MIT bắt buộc ghi công với code repo nếu chiếu code).
3. **Hai lớp người xem trong cùng một video.**
   - Lớp chính: người vibe code bằng AI, chưa học lập trình bài bản. Hiểu khái niệm qua ví dụ đời thường, biết ra lệnh cho AI làm và biết kiểm AI làm đúng chưa.
   - Lớp sâu: dev. Mỗi tập có một chương "Mở nắp xem bên trong" chiếu code, người không code có thể bỏ qua mà không mất mạch.
4. **Một dự án xuyên suốt.** Người xem cùng dựng một trợ lý AI thật qua các tập (đề xuất: trợ lý chăm sóc khách hàng cho một cửa hàng nhỏ). Mỗi tập thêm một năng lực: hiểu câu hỏi, trả lời đúng định dạng, tra tài liệu, gọi công cụ, tự chạy nhiều bước. Cuối series ai cũng có một sản phẩm chạy được.
5. **Minh hoạ thật trước, hiệu ứng sau.** Mỗi chương tối thiểu ba hình hoặc đoạn video thật, theo thứ tự ưu tiên ở mục 4.

## 3. Giáo trình mới (đề xuất, chờ chốt)

Sáu tập, sắp lại cho người vibe code. Mỗi tập khoảng 15 phút, 6 chương.

| Tập | Tên | Người xem làm được gì sau tập | Phần cho dev |
|---|---|---|---|
| 1 | AI thật ra làm gì | Hiểu mô hình đoán chữ, token, ngữ cảnh, vì sao AI bịa. Đo chi phí một cuộc trò chuyện | Đếm token bằng tiktoken |
| 2 | Nói chuyện với AI cho ra việc | Viết lệnh rõ, cho ví dụ mẫu, bắt AI trả về dạng bảng hoặc JSON để máy đọc được | Kiểm JSON bằng schema |
| 3 | Cho AI tra tài liệu của bạn | Hiểu tìm theo nghĩa, nạp tài liệu cửa hàng vào trợ lý | Vector và cosine |
| 4 | Cho AI cầm công cụ | Hiểu AI chỉ "viết lệnh gọi", chương trình mới chạy. Thêm công cụ tra đơn hàng | Thiết kế schema công cụ |
| 5 | Để AI tự làm nhiều bước | Hiểu vòng lặp agent, chặn lặp vô hạn, khi nào cần người duyệt | Tự viết agent loop |
| 6 | Đưa trợ lý ra dùng thật | An toàn, chống bị lừa (prompt injection), đo chất lượng, chi phí | Trace, eval |

Tập dựng máy Python cũ bỏ khỏi mạch chính, chuyển thành video phụ ngắn "Chuẩn bị máy" cho ai muốn chạy code.

Khuôn 6 chương mỗi tập:
1. Câu chuyện mở: một sự việc thật hoặc một cảnh đời thường.
2. Khái niệm: giải thích bằng so sánh đời thường, không code.
3. Làm cùng mình: dùng công cụ AI thật (ChatGPT, Claude, Claude Code, Cursor) quay màn hình làm từng bước trên dự án xuyên suốt.
4. Lỗi hay gặp và cách kiểm: AI sai ở đâu, nhìn vào đâu để biết.
5. Mở nắp xem bên trong: code và cơ chế, cho dev.
6. Tóm tắt, bài tập, câu hỏi phỏng vấn, CTA Evose.

## 4. Nguồn minh hoạ, theo thứ tự ưu tiên

| Loại | Cách lấy | Giấy phép |
|---|---|---|
| Quay màn hình thao tác thật | Playwright quay trình duyệt (ChatGPT, Claude, trang tài liệu), `vhs` hoặc asciinema quay terminal, chạy dự án xuyên suốt thật | Của mình |
| Ảnh chụp bài báo, tin tức thật | Lệnh `capture` đã có, chụp tiêu đề và đoạn cần dẫn, ghi nguồn trên khung | Trích dẫn bình luận, chụp hẹp, có nguồn |
| Hình trong bài báo khoa học | Tải PDF arXiv, cắt đúng hình cần | Ghi tác giả trên khung |
| Video và ảnh kho miễn phí | Pexels, Pixabay (API miễn phí, cần key do Mazino tạo) | Giấy phép cho dùng thương mại |
| Ảnh Wikimedia Commons | API công khai | Theo từng ảnh, chỉ lấy ảnh CC hoặc public domain |
| Video AI tạo (b-roll minh hoạ) | Higgsfield đã nối sẵn, chỉ dùng khi không có hình thật | Tốn tiền, hỏi trước mỗi đợt |

Cần kiểm trước khi làm: HyperFrames nhúng được video ngoài vào khung chưa, và phụ đề có đè lên video không.

## 5. Các chặng, mỗi chặng dừng chờ duyệt

| Chặng | Việc | Đầu ra |
|---|---|---|
| A | Viết giáo trình chi tiết: mục tiêu từng chương, ví dụ, dự án xuyên suốt, danh sách minh hoạ cần tìm | `GIAO-TRINH.md` |
| B | Sửa luật: `brands/ai-engineer/brand/rules.md` thêm vai người dạy, hai lớp người xem, cấm trích nguồn trong lời đọc, khung "làm cùng mình". Viết `CHUNG.md` mới | Luật mới |
| C | Dựng công cụ minh hoạ: quay màn hình Playwright, quay terminal, tải kho Pexels/Pixabay, nhúng video vào khung HyperFrames | Lệnh mới, có test |
| D | Dựng thử 1 chương mẫu (Tập 1 chương 3 "Làm cùng mình") | Chương mẫu để Mazino duyệt giọng và hình |
| E | Dựng 6 tập, chạy song song như đợt trước | 6 tập, 36 chương |
| F | QC: nội dung, hình, tiếng, và Mazino nghe thử | Bản đăng |

## 6. Chi phí ước tính (chưa đo, đợt trước khoảng 2,3 triệu token mỗi chương)

| Hạng mục | Ước tính |
|---|---|
| Token Claude cho 36 chương | 90 tới 120 triệu, cao hơn đợt trước do thêm bước tìm và quay minh hoạ |
| ElevenLabs | khoảng 100 nghìn ký tự |
| Higgsfield | chỉ khi duyệt, báo giá trước |
| Thời gian | chặng A tới D khoảng nửa ngày, chặng E khoảng 4 tới 5 giờ |

## 7. Mazino đã chốt ngày 22/11/2026

1. Dự án xuyên suốt: trợ lý chăm sóc khách hàng cho cửa hàng nhỏ.
2. Giáo trình 6 tập ở mục 3 đúng hướng. Kiến thức phải bám đúng PDF lộ trình và repo.
3. Công cụ "làm cùng mình": Claude Code và Cursor.
4. Không dùng Higgsfield. Không có key Pexels, Pixabay. Minh hoạ lấy bằng cách tải video về rồi xử lý bằng ffmpeg, ưu tiên quay màn hình thật và nguồn tải không cần key, giấy phép cho dùng thương mại.
5. Xưng "mình" và "các bạn", nhắc Evose ở đầu và cuối tập.

Chốt thêm sau chặng A:
6. Chương 5 tập 3 dùng embedding chạy trên máy (sentence-transformers), không tốn phí.
7. Chỉ chiếu code repo ở chương 5 (dev), có dòng ghi công MIT nhỏ trên khung. Chương khác dùng code dự án tiệm.
8. Giữ tên model `claude-sonnet-5-5`, đó là ID đúng của Sonnet 5.5.
9. Video "Chuẩn bị máy" đăng trước tập 1, link trong mô tả mọi tập.

## 7b. Câu hỏi đã chốt (giữ lại để tra)

1. Dự án xuyên suốt: trợ lý chăm sóc khách hàng cửa hàng nhỏ, hay chủ đề khác?
2. Giáo trình 6 tập ở mục 3 có đúng hướng không?
3. Công cụ "làm cùng mình": dùng ChatGPT và Claude bản web, hay Claude Code, Cursor?
4. Có tạo key Pexels hoặc Pixabay không. Có cho dùng Higgsfield làm b-roll không.
5. Xưng hô: "mình" và "các bạn", nhắc Evose ở đầu và cuối tập?

10. Chốt 22/11/2026: bỏ Cursor, toàn bộ phần "làm cùng mình" quay bằng Claude Code. Mazino không tự quay.

11. Chốt 22/11/2026 21:xx: ElevenLabs hết quota. Phần giọng còn lại (tập 5 ch5-6, tập 6 ch2-6, các câu sửa lỗi) dùng OmniVoice chạy trên máy, clone giọng Nhật Phong. Mazino chấp nhận rủi ro giấy phép CC-BY-NC.
