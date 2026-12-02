# video-series-skill: dựng series bài giảng YouTube 16:9 tiếng Việt

Gói này là một Agent Skill. Agent đọc `SKILL.md` rồi tự làm: lên giáo trình, tìm minh hoạ thật, quay màn hình,
đọc giọng bằng OmniVoice chạy trên máy, dựng khung, render, nối tập, xuất mốc chương YouTube. Mỗi tập sáu chương, 12 tới 18 phút.

## Cài cho grokbot trong ba bước

1. **Giải nén** `video-series-skill.zip` vào thư mục skill của grokbot. Đó là nơi grokbot tìm các thư mục
   có file `SKILL.md` (xem tài liệu grokbot về Agent Skills). Giữ nguyên tên thư mục `video-series-skill`.
2. **Chạy cài đặt** trong terminal, tại thư mục vừa giải nén:
   ```bash
   cd <thư mục skill của grokbot>/video-series-skill
   bash setup.sh
   ```
   Script kiểm máy, chạy `npm ci`, tải Chrome dùng để render, cài giọng OmniVoice (tải khoảng 7 GB model),
   rồi chạy bài tự kiểm. Không cần khoá API nào. Nó không tự cài phần mềm hệ thống. Thiếu gì nó in lệnh cài
   để bạn tự chạy.
3. **Điền thông tin kênh** trong `brands/series-16x9/brand.config.json` (tên kênh, tên series, logo PNG,
   màu nhấn, câu kêu gọi cuối tập). Hoặc để grokbot hỏi bạn ở bước đầu. Rồi nói với grokbot:
   "Làm series video bài giảng về <chủ đề> từ <tài liệu>".

Kiểm lại bất cứ lúc nào: `bash setup.sh --check`.

## Máy tối thiểu

| Mục | Mức |
|---|---|
| Hệ điều hành | macOS trên chip Apple Silicon (M1 trở lên). Giọng đọc chạy qua MLX và MPS nên không chạy trên Linux hay Windows |
| Bộ nhớ | 16 GB. 24 GB nếu chạy hai render cùng lúc |
| Ổ đĩa trống | 10 GB cho một tập (bản render, clip, cache), cộng khoảng 9 GB cho giọng đọc |
| Bắt buộc | Node 20 trở lên, ffmpeg, Python 3.10 tới 3.12, mạng |
| Tuỳ chọn | Google Chrome (chụp trang, quay trình duyệt), asciinema + agg + expect (quay terminal), poppler (hình arXiv), Whisper (cổng nghe lại) |

## Chi phí và thời gian (đo trên series thật sáu tập)

| Hạng mục | Mức |
|---|---|
| Token agent mỗi chương 2 tới 3 phút | khoảng 2 tới 2,5 triệu |
| Token mỗi tập sáu chương, cả quay và ghép | khoảng 15 tới 18 triệu |
| Đọc giọng mỗi tập | khoảng 6 giờ máy, mỗi câu sinh 4 bản rồi nghe lại. Chưa đo trên một tập thật |
| Thời gian một tập | 4 tới 6 giờ chạy song song, 8 tới 12 giờ chạy tuần tự |
| Render một chương | 5 tới 15 phút tuỳ máy |

Số token phụ thuộc agent và model. Hãy dựng một chương thử trước khi chốt cả series.

## Có gì trong gói

| Đường dẫn | Việc |
|---|---|
| `SKILL.md`, `references/` | Quy trình agent làm theo |
| `templates/` | Mẫu brief chung, brief tập, sổ trạng thái |
| `examples/chuong-mau/` | Một chương mẫu đã duyệt |
| `tools/asr-gate.py` | Cổng nghe lại giọng bằng Whisper |
| `tools/quay-terminal/` | Quay phiên agent lập trình ở cấu hình sạch |
| `brands/series-16x9/` | Bộ nhận diện trung tính, điền bằng `brand.config.json` |
| `src/`, `scripts/`, `template/`, `assets/sfx/` | Pipeline (`npm run video:*`) |
| `voices/nhat-phong/` | Giọng mẫu mặc định cho OmniVoice clone |
| `vendor/hyperframes-skills/` | Bản chép skill HyperFrames mà pipeline cần (Apache-2.0) |

## Không có trong gói

Không có khoá API, model giọng, nhạc nền, logo hay tên thương hiệu nào. Model giọng tải lúc cài.
Nhạc nền dùng nhạc bạn có giấy phép (xem `references/08-noi-tap.md`).

**Giấy phép model:** model giọng OmniVoice và model CTC dùng để bắt chỗ vấp mang giấy phép cấm dùng
thương mại (CC-BY-NC). Kênh YouTube có kiếm tiền là dùng thương mại. Đọc `NOTICE` trước khi dùng.

Giấy phép: MIT cho mã của gói. Thành phần bên thứ ba ghi ở `NOTICE`.
