# 05. Giọng đọc

Giọng là OmniVoice chạy trên máy, clone giọng mẫu Nhật Phong trong `voices/nhat-phong/`. Không cần khoá
API. Cài một lần bằng `bash scripts/omnivoice/setup.sh` (Mac Apple Silicon, tải khoảng 7 GB).

## 1. Đọc một chương

```bash
npm run video:voice -- "$DIR"
```

1. Mỗi câu sinh 4 bản. Whisper và CTC nghe từng bản, chọn bản sạch nhất, rồi CTC nghe lại file xuất.
2. Ra `assets/voice/NN.mp3`, `NN.omnivoice.json`, `audio_meta.json`, `.hyperframes/words.txt` (bảng
   `chữ@giây` của từng khung). Duration từng khung trong STORYBOARD.md (nếu đã có) đổi theo độ dài giọng.
3. Khung đã đọc đúng lời hiện tại thì lệnh bỏ qua. Sửa lời rồi chạy lại là chỉ khung đổi lời được đọc lại.
4. Chậm: một bản mất khoảng 20 giây, chương 2 phút 30 mất khoảng một giờ. Chạy nền và chờ bằng PID.
5. Lời không phải tiếng Việt thì lệnh dừng ngay. Giọng mẫu, Whisper và CTC đều là bản tiếng Việt.
6. Không viết thẻ cảm xúc kiểu `[excited]`. Model đọc to chúng lên. Lệnh tự gỡ nhưng viết vào là thừa.

**Đọc từng chương một.** Không chạy hai `video:voice` cùng lúc. Mỗi lượt chiếm GPU và vài GB bộ nhớ.

## 2. Đọc phần báo cuối lệnh

| Lệnh báo | Nghĩa | Làm gì |
|---|---|---|
| `OmniVoice: không thấy ...` | thiếu venv, model hoặc giọng mẫu | Người dùng chạy `bash scripts/omnivoice/setup.sh` |
| `bản xuất còn chỗ vấp ở khung N` | CTC nghe thấy chỗ ngắt hơi giữa câu | Chạy đúng lệnh `--lines` lệnh in ra. Vẫn vấp ở cùng chỗ thì báo người dùng kèm mốc giây |
| `chữ tiếng Anh model còn đọc lệch` | chữ chưa có cách phiên âm chốt | Đề xuất cách viết cho người dùng. Người dùng chốt thì ghi vào `$DIR/phat-am.json` |
| `Whisper báo thiếu` mà CTC sạch | Whisper nghe sai mặt chữ, vd Agent thành "Aiden" | Đối chiếu trước khi coi là lỗi |

`phat-am.json` là bảng phiên âm riêng của chương, dạng `{"Qwen": "Quen", "_chua_chot": ["GLM"]}`. Khoá
`_chua_chot` thêm chữ vào danh sách cảnh báo. Lệnh tự đọc số, phần trăm, ngày tháng và vài viết tắt
(MCP, CEO). Không tự sửa lời trong SCRIPT.md khi một chữ gây lặp âm: báo người dùng kèm mốc giây.

**Không tăng tốc giọng (atempo) cho vừa hình.** Cần ngắn hơn thì cắt chữ trong SCRIPT.md.

## 3. Cổng nghe lại thứ hai (tuỳ chọn)

`video:voice` đã nghe lại bằng Whisper và CTC. Muốn đối chiếu thêm độ phủ chữ và chữ số:

```bash
.venv-asr/bin/python -I tools/asr-gate.py "$DIR" --json "$DIR/asr-gate.json"
```

Một dòng ĐẠT khi độ phủ chữ từ 0,95 trở lên VÀ không mất chữ số nào. Mã thoát 0 là đạt hết, 1 là có dòng
trượt, 2 là thiếu Whisper. Whisper nghe nhầm tên riêng thì thêm bí danh vào `$DIR/asr-alias.json`, dạng
`{"cot": "code"}` (khoá là chữ Whisper viết, đã bỏ dấu).

Máy nghe không thay được tai người. Trước khi giao chương, nhắc người dùng nghe lại giọng bằng tai.

## 4. Đọc lại vài dòng

```bash
npm run video:voice -- "$DIR" --lines 5,9
```

1. Chỉ các dòng đó sinh lại từ đầu. Ghi đè `NN.mp3` và `NN.omnivoice.json`.
2. Chỉ duration của các dòng đó đổi trong STORYBOARD.md. Khung khác giữ nguyên file, mốc và duration.
3. Vấp ba lần liền ở cùng một chỗ thì báo người dùng kèm mốc giây. Sửa câu chỉ khi người dùng đồng ý,
   lưu bản cũ thành `SCRIPT.md.truoc-sua-khungN` trước khi sửa, ghi vào STATE.md.
4. Đọc lại sau khi khung đã dựng thì đo lại độ dài khung. Lệch quá 0,1 giây thì dời mốc Scene của khung đó.

## 5. Đuôi chương

Chữ cuối của chương không được cụt. Sau build, đo 3 giây cuối:

```bash
ffmpeg -sseof -3 -i "$DIR/renders/final.mp4" -af volumedetect -f null - 2>&1 | grep -E "mean|max"
```

Muốn chừa lặng sau câu cuối thì để duration khung cuối dài hơn giọng ít nhất 0,8 giây.

## 6. Giọng mẫu và giấy phép

Giọng mẫu trong `voices/nhat-phong/` là giọng thật của một người. Không dùng để mạo danh, hay để đọc nội
dung mà người đó không đứng tên. Đổi giọng: đặt `OMNIVOICE_REF_WAV` và `OMNIVOICE_REF_TEXT` (hai file phải
khớp nhau từng chữ), dùng giọng bạn có quyền dùng.

Model giọng và model CTC mang giấy phép cấm dùng thương mại. Đọc `NOTICE` trước khi dùng cho kênh có kiếm
tiền.
