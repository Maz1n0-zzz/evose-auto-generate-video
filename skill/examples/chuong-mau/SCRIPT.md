# SCRIPT — tap-01-chuong-3-lam-cung-minh

**Speed:** 1.06

## Line 1 — Mở chương (Frame 1)

    [warm] Giờ mình cùng làm thật: dựng dữ liệu cho tiệm trà và đo xem nó tốn bao nhiêu token.

## Line 2 — Lệnh giao việc (Frame 2)

    Tiệm của mình là Tiệm Trà Mây Chiều, một tiệm trà sữa tưởng tượng ở Đà Lạt. Mình giao việc cho Claude Code, tức là một trợ lý AI chạy trong cửa sổ dòng lệnh, tự viết file giúp mình. Lệnh viết như dặn nhân viên mới: cần những file nào, mỗi file có gì, và một điều cấm là không đụng vào file chứa khoá bí mật.

## Line 3 — Dán lệnh (Frame 3)

    Mình mở Claude Code trong một thư mục trống rồi dán nguyên lệnh vào. Dòng accept edits bên dưới nghĩa là mình cho nó tự ghi file mà không hỏi lại từng lần, giống đưa chìa khoá kho cho người quen. Thư mục trống thì được, còn dự án thật thì nên để nó hỏi trước.

## Line 4 — Máy tự viết file (Frame 4)

    Nó tự tạo thư mục data, rồi viết lần lượt từng file: danh sách món, chính sách, câu hỏi mẫu, và một script đếm token. Mỗi ô các bạn thấy là một file vừa được ghi, kèm vài dòng đầu của nó. Đoạn này mình tua nhanh, thời gian máy chạy thật là ba mươi tư giây. Viết xong, nó còn tự chạy thử script với file chính sách.

## Line 5 — Kết quả máy báo (Frame 5)

    [curious] Máy báo lại: file chính sách có một nghìn một trăm chín mươi tư ký tự, ước lượng khoảng bốn trăm linh hai token. Token là những mẩu chữ nhỏ mà AI đọc và tính tiền theo đó, giống đồng hồ taxi nhảy số theo từng đoạn đường.

## Line 6 — Từ token ra tiền (Frame 6)

    Từ số token, script tính ra tiền theo một bảng giá giả định. Một lượt hỏi gồm bốn trăm linh hai token đọc vào và ba trăm token trả lời, tốn khoảng một trăm bốn mươi ba đồng. Một nghìn lượt thì khoảng năm đô bảy mươi mốt. Để ý là mỗi token trả lời đắt gấp năm lần token đọc vào.

## Line 7 — Mở file món (Frame 7)

    Máy báo xong chưa có nghĩa là xong, nên mình tự mở file danh sách món ra xem. Đủ mười món, từ trà sữa, trà trái cây, cà phê tới bánh. Món nào cũng có tên, giá, mô tả và cờ còn hàng, có cả món đang hết để sau này thử câu hỏi tồn kho.

## Line 8 — Mở file chính sách (Frame 8)

    [thoughtful] Tiếp theo là file chính sách, đủ bốn mục: giờ mở cửa, giao hàng, đổi trả và thanh toán, có cả chi tiết như miễn phí giao cho đơn từ một trăm năm mươi nghìn đồng. Nhớ rằng mọi con số ở đây do AI tự nghĩ ra cho tiệm tưởng tượng. Làm cho tiệm thật thì các bạn phải thay bằng số thật của tiệm.

## Line 9 — Tự chạy lại (Frame 9)

    Bước kiểm cuối là tự chạy lại script bằng tay. Mình gõ python ba, tên script, rồi tên file chính sách. Kết quả vẫn là bốn trăm linh hai token và năm đô bảy mươi mốt cho một nghìn lượt, khớp với lời máy báo. Giờ con số này là thứ mình tận mắt thấy, không còn là lời kể.

## Line 10 — Lần chạy thứ hai (Frame 10)

    [curious] Còn một chuyện thú vị. Mình dán đúng lệnh đó vào một thư mục mới, và lần này nó viết ra bộ file khác: tên món khác, giá khác, ước lượng bốn trăm ba mươi hai token. AI không chép lại bài cũ mà mỗi lần viết mới, nên bản nào vừa ý thì các bạn lưu lại ngay.

## Line 11 — Ba bước kiểm (Frame 11)

    Vậy là các bạn đã đi đủ ba bước: giao việc rõ ràng, mở file ra đọc lại, và tự chạy lại để thấy số. Nhưng bốn trăm linh hai token kia chỉ là con số ước lượng, nên chương sau mình đếm lại bằng công cụ thật xem lệch bao nhiêu.
