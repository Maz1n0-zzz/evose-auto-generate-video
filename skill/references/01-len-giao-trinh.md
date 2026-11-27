# 01. Từ tài liệu nguồn tới giáo trình

Đầu ra của bước này là ba thứ: bản đồ kiến thức, giáo trình nhiều tập, và brief cho từng tập.
Không dựng chương nào trước khi người dùng duyệt bảng tập và chương.

## 1. Vai của tài liệu nguồn

Tài liệu nguồn (repo, PDF, sách, bài viết) là tư liệu soạn bài. Video là người dạy.

| Được | Không được |
|---|---|
| Dùng nguồn để kiểm kiến thức đúng | Đọc nguyên văn hay chiếu nguyên văn nguồn |
| Lấy ý bài tập, câu hỏi phỏng vấn, rồi diễn đạt lại | Nói "repo dạy", "theo tài liệu", "bài học này", tên tác giả |
| Chiếu code của nguồn ở chương 5, kèm dòng giấy phép | Chiếu code nguồn ở chương cho người mới |
| Ghi công một lần ở mô tả YouTube và thẻ kết | Bỏ ghi công khi giấy phép đòi (MIT, CC BY) |

Đọc giấy phép của nguồn trước. Nguồn không có giấy phép rõ thì chỉ dùng để học, không chiếu gì từ nó.

## 2. Bản đồ kiến thức

Viết `series/<tên>/BAN-DO-KIEN-THUC.md` trước giáo trình. Mỗi tập một mục:

| Khái niệm bắt buộc | Chỗ kiểm trong nguồn |
|---|---|
| Mô hình đoán chữ kế tiếp, lặp tới khi dừng | PDF câu 2.1, repo bài 10/01 |

1. Ghi ký hiệu nguồn ngắn ở đầu file, vd `PDF 2.3` là câu 2.3 của PDF, `R 11/06` là bài 11/06 của repo.
2. Mỗi khái niệm có ít nhất một chỗ kiểm. Không có chỗ kiểm thì không dạy.
3. Ghi riêng mục "chỗ nguồn lệch nhau" và "chỗ nguồn đơn giản hoá quá". Đây là chỗ hay dạy sai nhất.
   Ví dụ đã gặp: nguồn gọi một bộ tìm kiếm là "tìm theo nghĩa" nhưng code chỉ đếm từ khoá. Giáo trình
   phải nói thẳng điều đó, không lặp lại chữ của nguồn.
4. Ghi mục "nguồn có mà giáo trình chưa đặt chỗ", để người dùng biết phần bị bỏ.

## 3. Hai lớp người xem

| Lớp | Ai | Chương |
|---|---|---|
| Chính | Người mới, chưa học bài bản. Hiểu qua ví dụ đời thường, biết ra lệnh cho công cụ và biết kiểm kết quả | 1, 2, 3, 4, 6 |
| Sâu | Người đã biết nghề | 5 "Mở nắp xem bên trong" |

Đầu chương 5 có một câu mời người mới chuyển sang chương 6. Người bỏ chương 5 không được mất mạch.

## 4. Dự án xuyên suốt

Người xem cùng dựng một sản phẩm nhỏ qua các tập. Mỗi tập thêm đúng một năng lực.

1. Chọn thứ đời thường, nhỏ, hư cấu: một tiệm trà sữa, một tiệm sách, một phòng khám thú y.
   Hư cấu để khỏi đụng thương hiệu thật và để mọi con số do mình đặt.
2. Viết sẵn dữ liệu cố định trong `series/<tên>/du-an/`: danh mục, chính sách, câu hỏi mẫu chia nhóm
   (trong phạm vi, ngoài phạm vi, cố tình lừa), vài bản ghi giao dịch.
3. Mỗi tập có một trạng thái đầu vào và một trạng thái đầu ra. Tập sau chép trạng thái đầu ra của tập trước.
   Đặt tên `tapNN-ket`. Không sửa thư mục `-ket` sau khi chép.
4. Mặc định chạy giả lập, không cần khoá API. Người xem chạy được ngay mà không tốn tiền.
5. Lỗi chiếu ở chương 4 là lỗi thật công cụ đã sinh ra khi chạy, không dàn dựng.

## 5. Khuôn sáu chương

| Chương | Tên | Thời lượng | Việc chính | Người xem |
|---|---|---|---|---|
| 1 | Câu chuyện mở | khoảng 1,5 phút | Một sự việc thật có ảnh chụp tin tức. Tên kênh chào ở câu đầu | Người mới |
| 2 | Khái niệm | khoảng 3 phút | Giải thích bằng ví dụ đời thường, không code | Người mới |
| 3 | Làm cùng mình | khoảng 4 phút | Bản quay màn hình thật trên dự án xuyên suốt | Người mới |
| 4 | Lỗi hay gặp và cách kiểm | khoảng 2,5 phút | Lỗi thật đã gặp, chỗ nhìn để biết | Người mới |
| 5 | Mở nắp xem bên trong | khoảng 2,5 phút | Code và cơ chế | Người biết nghề |
| 6 | Tóm tắt và bài tập | khoảng 1,5 phút | Bài tập, câu hỏi phỏng vấn, câu kêu gọi | Người mới |

Chương dài hơn 3 phút vượt trần 2.900 ký tự một lượt đọc. Tách thành hai thư mục "chuong 3a" và
"chuong 3b". Lượt "a" không có câu nhá chương sau.

Có thể thêm một video phụ "Chuẩn bị máy" hai chương, đăng trước tập 1, link trong mô tả mọi tập.

## 6. Giáo trình

`series/<tên>/GIAO-TRINH.md` có:

1. Mục 0 luật chung: vai, hai lớp người xem, khuôn sáu chương, dự án xuyên suốt, luật minh hoạ.
2. Bảng tập: tên tập, người xem làm được gì sau tập, phần cho người biết nghề.
3. Mỗi tập một bảng sáu chương: mục tiêu, so sánh đời thường, việc làm cùng, lỗi để chiếu,
   minh hoạ thật dự kiến, chỗ kiểm trong bản đồ kiến thức.
4. Câu hỏi phỏng vấn chương 6, diễn đạt lại, không chép.
5. Mục "điểm lệch kiến thức phải dạy trung thực" lấy từ bản đồ kiến thức.

## 7. Brief

1. Chép `templates/CHUNG.md` thành `series/<tên>/CHUNG.md`. Điền tên series, kênh, dự án, đường dẫn.
   Đây là luật cứng cho mọi người dựng chương.
2. Mỗi tập chép `templates/tap-NN.md` thành `series/<tên>/tap-01.md`... Điền bảng "Việc quay"
   (mã `Q01-1`, công cụ, cảnh, độ dài thô) và bảng sáu chương.
3. Lệnh giao việc cho agent trong cảnh quay viết sẵn nguyên văn trong file tập. Lúc quay dán đúng
   chữ đó. Lệnh tham chiếu dữ liệu không khớp thì sửa theo dữ liệu thật và ghi vào `notes.md`.

## 8. Điểm duyệt

Gửi người dùng: bảng tập, bảng chương của tập 1, dự án xuyên suốt, danh sách cảnh quay của tập 1,
ước tính chi phí (mục cuối SKILL.md). Chờ duyệt rồi mới quay.
