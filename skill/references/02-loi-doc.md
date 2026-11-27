# 02. Viết lời đọc (SCRIPT.md)

Lời đọc là bài giảng của một người dạy, đọc thành tiếng bằng giọng TTS. Viết cho tai nghe, không cho mắt đọc.

## 1. Định dạng

Lời thụt lề đúng 4 dấu cách. Mỗi khung một mục. Số `Frame` khớp số khung trong storyboard.

```markdown
# SCRIPT — tap-01-chuong-3-lam-cung-minh

**Speed:** 1.06

## Line 1 — Mở chương (Frame 1)

    [warm] Giờ mình cùng làm thật: dựng dữ liệu cho tiệm trà và đo xem nó tốn bao nhiêu token.

## Line 2 — Lệnh giao việc (Frame 2)

    Tiệm của mình là một tiệm trà sữa tưởng tượng ở Đà Lạt. Mình giao việc cho một trợ lý AI chạy
    trong cửa sổ dòng lệnh, tự viết file giúp mình.
```

Khung cuối của chương cuối mỗi tập thêm dòng `**Pad:** 0.5` ngay dưới tiêu đề khung. Không đặt `Pad`
ở khung giữa, nó làm lệch mốc phụ đề.

Mẫu đầy đủ đã duyệt: `examples/chuong-mau/SCRIPT.md`.

## 2. Vai người dạy

1. Xưng "mình", gọi "các bạn". Một giọng từ đầu tới cuối series.
2. Mọi ví dụ, so sánh, câu hỏi là của bài giảng. Không trích nguồn soạn bài.
3. Cấm trong lời đọc: "repo", "bài học này", "theo tài liệu", "PDF", "tác giả", tên tác giả nguồn.
   Kiểm bằng máy, phải ra 0 dòng:
   ```bash
   grep -nE "repo|bài học này|theo tài liệu|PDF|tác giả" "$DIR/SCRIPT.md"
   ```
4. Tên kênh chỉ ở câu đầu chương 1 và câu kêu gọi cuối chương 6. Không nhắc ở chương giữa.
5. Thuật ngữ được dùng, nhưng lần đầu nhắc thì giải thích ngay bằng tiếng Việt đời thường kèm một so sánh.
   Ví dụ: "token, tức là những mẩu chữ nhỏ AI đọc và tính tiền theo đó, giống đồng hồ taxi nhảy số".

## 3. Mạch kể

1. Viết cả chương thành một đoạn liền, đọc thầm thấy trôi rồi mới cắt thành khung.
2. Nối câu bằng "vì", "nên", "còn", "mà". Mỗi khung kết bằng thứ khung sau trả lời.
3. Chương 1 mở bằng một khoảnh khắc cụ thể có thật, không mở bằng câu hỏi chung chung.
4. Khung 1 mỗi chương dài 4 tới 5 giây, đúng một câu ngắn nêu chương làm gì. Chương 1 cũng vậy: câu khung 1
   chào bằng tên kênh và nêu chủ đề, sự việc thật bắt đầu từ khung 2.
   Chương vừa là chương 1 vừa là chương cuối (tập một chương, chương thử) thì có cả lời chào ở khung 1
   và câu kêu gọi ở khung cuối.
5. Không mở chương bằng "Chương trước…". Người xem tập liền vừa nghe chương trước xong.
6. Chỉ cuối chương có một câu nhá chương sau. Câu nhá phải khớp đúng nội dung chương sau thật.
7. Chương cuối của tập kết bằng câu kêu gọi lấy NGUYÊN VĂN từ `cta` trong `brand.config.json`.
   Câu này đã có sẵn trong `$DIR/brand/rules.md` sau khi lắp nhận diện. Câu kêu gọi đứng riêng một dòng,
   là lời của khung cuối (khung kết `close.html`), không ghép với câu nào khác. Câu chốt nội dung nằm ở khung trước đó.
8. Không lặp ví dụ giữa hai chương liền nhau. Đọc SCRIPT.md của chương trước trước khi viết.

## 4. Giới hạn độ dài

"Chữ" ở đây là một âm tiết, đúng như `wc -w` đếm: "bầu trời" là hai chữ.

| Mục | Mức |
|---|---|
| Tốc độ đọc đo thật (speed 1.06) | 3,37 tới 3,7 chữ mỗi giây |
| Chương 1 phút | khoảng 210 chữ, 5 tới 6 khung |
| Chương 2 phút 30 tới 2 phút 50 | 540 tới 600 chữ, 11 tới 13 khung |
| Chương 1,5 phút | khoảng 300 chữ, 7 tới 8 khung |
| Mỗi khung | 2 tới 3 câu, khoảng 50 chữ |
| Trần cứng một lượt `video:voice` | 2.900 ký tự lời (khoảng 630 chữ) |

Đổi giọng hay đổi speed thì tốc độ đổi theo. Đo lại bằng chương đầu tiên rồi sửa con số trong `CHUNG.md`.

Đếm nhanh:

```bash
grep -E '^    ' "$DIR/SCRIPT.md" | sed 's/\[[a-z]*\]//g' | wc -w      # số chữ
grep -E '^    ' "$DIR/SCRIPT.md" | sed 's/\[[a-z]*\]//g' | wc -m      # số ký tự, phải dưới 2900
```

## 5. Viết cho TTS

1. **Số viết ra chữ.** "tám mươi phần trăm", "một nghìn một trăm chín mươi tư", "GPT năm chấm năm".
2. Không emoji, URL, ký hiệu `% $ & # + = → @` trong lời đọc.
3. Tên hàm, tên biến đọc thành lời: "hàm tra lời", không đọc dấu gạch dưới.
4. Câu liệt kê dài dễ bị giọng nuốt mất một vế. Tách thành câu ngắn: "Nó biết tra tài liệu. Nó biết gọi công cụ."
5. Thẻ cảm xúc chỉ dùng bảy thẻ: `[curious] [excited] [thoughtful] [serious] [warm] [sighs] [laughs]`.
   Tối đa một thẻ mỗi khung, khoảng một nửa số khung không có thẻ. Khung đầu và khung cuối nên có.

## 6. Không bịa

1. Mọi con số trong lời có trong nguồn, trong `notes.md` của bản quay, hoặc trong output thật.
2. Brief ghi một số mà bản quay ra số khác thì theo bản quay.
3. Tin tức: diễn đạt đúng điều bài báo nói. Không phóng đại, không đơn giản hoá tới mức sai.
   Ví dụ đã bị bắt lỗi: bài báo nói "một mẹo học thuật", lời đọc viết "không phải trò đùa".
4. Mỗi khung tối đa một con số chính.

## 7. Cấm

"Cảm ơn bạn đã theo dõi", "trong video này", "hãy cùng", "tóm lại", "có thể thấy".
