# Brief chung cho series "<TÊN SERIES>"

Soạn ngày <ngày>. Dùng cho mọi chương của mọi tập. Luật trong file này đè lên mọi ghi chú khác khi khác nhau.
Series YouTube tiếng Việt, khổ 16:9. Mỗi chương là một thư mục dựng riêng, nối thành tập bằng `video:join`.

## 1. Đọc trước khi làm

1. `<SKILL_DIR>/SKILL.md` và các reference nó trỏ tới ở bước đang làm.
2. `<SKILL_DIR>/brands/<tên brand>/README.md` (khung mở, khung code, khung video).
3. `series/<tên>/GIAO-TRINH.md`, mục 0 và đúng tập đang làm.
4. File tập đang làm: `series/<tên>/tap-0N.md`.
5. Chương mẫu: `<SKILL_DIR>/examples/chuong-mau/`.

## 2. Vai và giọng

| Luật | Cụ thể |
|---|---|
| Người dạy | Video là người dạy. Xưng "mình", gọi "các bạn" |
| Tên kênh | Câu mở chương 1 và câu kêu gọi cuối chương 6. Không nhắc ở chương giữa |
| Câu kêu gọi | Nguyên văn `cta` trong `brand.config.json`: "<CTA>" |
| Cấm trong lời đọc | "repo", "bài học này", "theo tài liệu", "PDF", "tác giả", tên tác giả nguồn |
| Nguồn soạn bài | <liệt kê nguồn và giấy phép>. Chỉ để kiểm kiến thức. Không đọc, không chiếu nguyên văn |
| Ghi công | Mô tả YouTube (`credit` trong brand.config.json) và thẻ kết. Chương 5 chiếu code nguồn thì thêm dòng "<Code: tên nguồn, giấy phép>" cỡ 24px góc dưới trái |
| Thuật ngữ | Giải thích ngay lần đầu, kèm một so sánh đời thường |
| Người xem | Chương 1 tới 4 và 6 cho người mới. Chương 5 cho người biết nghề, câu đầu mời người mới chuyển sang chương 6 |

## 3. Khuôn sáu chương

| Chương | Tên | Thời lượng | Việc chính |
|---|---|---|---|
| 1 | Câu chuyện mở | khoảng 1,5 phút | Một sự việc thật có ảnh chụp tin tức. Tên kênh chào ở câu đầu |
| 2 | Khái niệm | khoảng 3 phút | Giải thích bằng ví dụ đời thường, không code |
| 3 | Làm cùng mình | khoảng 4 phút | Bản quay màn hình thật, tách 3a và 3b nếu vượt 2.900 ký tự |
| 4 | Lỗi hay gặp và cách kiểm | khoảng 2,5 phút | Lỗi thật đã gặp, chỗ nhìn để biết |
| 5 | Mở nắp xem bên trong | khoảng 2,5 phút | Code và cơ chế |
| 6 | Tóm tắt và bài tập | khoảng 1,5 phút | Bài tập, câu hỏi phỏng vấn, câu kêu gọi |

## 4. Luật cứng của pipeline

- Lệnh: `DIR=$(npm run -s video:new -- "Tap 0N chuong M <tên không dấu>")` rồi `npm run video:brand -- <tên brand> "$DIR"`.
- Frontmatter STORYBOARD có `format: 1920x1080`, `lang: vi`, `title:`.
- Chương không chạy `video:music`. Nhạc trải cả tập lúc nối.
- Lời đọc khoảng 3,4 tới 3,7 chữ mỗi giây, mỗi khung 2 tới 3 câu, tối đa 2.900 ký tự một lượt.
- Khung mở dài 4 tới 5 giây, vẽ xong trước giây 0,3, lời khung 1 chỉ một câu ngắn.
- Không mở chương bằng "Chương trước…". Chỉ cuối chương có một câu nhá chương sau.
- Chỉ chương 6 kết bằng câu kêu gọi kèm `**Pad:** 0.5`. `Pad` chỉ đặt ở khung cuối.
- Không bịa sự kiện, số, trích dẫn, code, output. Output trên khung chép từ một lần chạy thật.
- 16:9 cấm chuyển cảnh `push-slide UP`. Camera đẩy tối đa 3%.
- Không ký tự ✓ ✔. Cần dấu đạt thì dùng SVG trong `brand/rules.md`.
- Không SFX trong 0,3 giây đầu chương. SFX cuối kết thúc trước giây cuối chương.
- Không đọc, không ghi `.env*`. Không `rm -rf`. Không cài phần mềm hệ thống. Không sửa `src/`, `template/`, `vendor/`.
- `brands/` chỉ sửa ở bước chuẩn bị series (điền `brand.config.json`, thêm logo). Đang dựng chương thì không sửa `brands/`.
- Script có tách từ theo dấu cách thì chạy bằng `bash`.
- Render và nối tập chạy bằng `nohup`, chờ bằng PID. Tối đa 2 render cùng lúc trên máy.

## 5. Minh hoạ

Tối thiểu ba minh hoạ thật mỗi chương, theo `<SKILL_DIR>/references/03-minh-hoa.md`.
Bản quay tự làm không ghi nguồn trên khung. Tư liệu bên thứ ba giữ dòng nguồn. Mọi file có dòng trong `SOURCES.md`.

## 6. Bản quay

Bản quay của tập ở `series/<tên>/recordings/tap-0N/`, kèm `notes.md`. Chương 3 và 4 chép clip từ đó vào
`$DIR/assets/`. Số trên khung và lời đọc CHỈ lấy từ `notes.md` hoặc output nhìn thấy trong clip.
Brief ghi số khác bản quay thì theo bản quay.

## 7. Kiểm trước khi báo

1. Cổng nghe lại đạt (hoặc ghi rõ "qua tay" kèm lý do).
2. `grep -nE "repo|bài học này|theo tài liệu|PDF|tác giả" "$DIR/SCRIPT.md"` ra 0 dòng.
3. Tự nhìn ảnh trích từ `renders/final.mp4`, một lượt chấm độc lập, sửa BLOCKER, tối đa 2 vòng.

## 8. Báo cáo (dưới 150 chữ)

Đường dẫn `final.mp4`, độ dài, LUFS, số chữ, số minh hoạ thật kèm loại, điểm chấm, MINOR còn lại, lỗi pipeline (file:dòng).
