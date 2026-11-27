# 05. Giọng đọc

Giọng là ElevenLabs bằng khoá và giọng của chính người dùng. `setup.sh` hỏi hai thứ đó và ghi vào
`.env.local`. Agent không đọc, không ghi, không in file `.env*`.

## 1. Đọc một chương

```bash
npm run video:voice -- "$DIR"
```

1. Cả SCRIPT.md đọc MỘT lượt, nên ngữ điệu liền từ khung đầu tới khung cuối. Rồi máy cắt theo khung,
   thu quãng nghỉ dài về 0,3 giây.
2. Ra `assets/voice/NN.mp3`, `audio_meta.json`, `.hyperframes/words.txt` (bảng `chữ@giây` của từng khung).
   Duration của từng khung trong STORYBOARD.md (nếu đã có) đổi theo độ dài giọng.
3. Đã có giọng thì lệnh không gọi lại ElevenLabs. Muốn đọc lại cả chương thì đổi tên thư mục
   `assets/voice` thành `assets/voice-cu` rồi chạy lại.
4. Trần 2.900 ký tự lời mỗi lượt. Vượt thì lệnh dừng và báo, rút gọn SCRIPT.md hoặc tách chương.
5. Thẻ cảm xúc thỉnh thoảng bị đọc to thành tiếng. Lệnh tự phát hiện và đọc lại, vẫn lỗi thì bỏ thẻ.

**Đọc từng chương một.** Không chạy hai `video:voice` cùng lúc. Mỗi lượt tốn ký tự, và giới hạn tốc độ
của ElevenLabs làm lượt thứ hai hỏng giữa chừng. Báo giới hạn tốc độ thì chờ một phút rồi chạy lại.

## 2. Lỗi hay gặp

| Lệnh báo | Nghĩa | Làm gì |
|---|---|---|
| `ELEVENLABS_API_KEY is required` | `.env.local` chưa có khoá | Người dùng chạy lại `bash setup.sh` |
| `ElevenLabs: 401 (sai key hoặc hết quota)` | sai khoá, hoặc hết ký tự trong tháng | Chép nguyên văn cho người dùng. Không tự đổi giọng |
| `Lời dài ... ký tự, quá mức đọc một lần` | vượt 2.900 ký tự | Rút gọn hoặc tách chương 3a, 3b |
| `dòng N có lời khác bản đã đọc` | sửa SCRIPT.md sau khi đọc | Chạy đúng lệnh `--lines` lệnh in ra |

## 3. Cổng nghe lại (bắt buộc trước khi dựng khung)

TTS thỉnh thoảng nuốt một vế câu, nhất là câu liệt kê dài, hoặc đọc sai số. Mắt không thấy được lỗi này
trong `words.txt`. Phải cho máy nghe lại.

```bash
.venv-asr/bin/python -I tools/asr-gate.py "$DIR" --json "$DIR/asr-gate.json"
```

1. Whisper chép lại từng `NN.mp3`, so với lời trong SCRIPT.md sau khi bỏ dấu và dấu câu.
2. Một dòng ĐẠT khi độ phủ chữ từ 0,95 trở lên VÀ không mất chữ số nào (một, mươi, trăm, phần trăm...).
3. Mã thoát 0 là đạt hết. Mã 1 là có dòng trượt, danh sách ở `"fail"`. Mã 2 là thiếu Whisper.
4. Whisper cài tuỳ chọn trong venv riêng `.venv-asr` (`setup.sh` in lệnh cài). Chưa cài thì tự nghe
   bằng cách khác: mở từng NN.mp3 với một công cụ chép lời bạn có, hoặc báo người dùng nghe tay.
   Không được bỏ qua bước này mà không nói.

Đọc kết quả trượt:

| Trường hợp | Dấu hiệu | Làm gì |
|---|---|---|
| Giọng mất chữ thật | `miss` có cụm liền nhau, `asr` thiếu hẳn một vế | Đọc lại dòng đó |
| Whisper nghe nhầm tên riêng | `miss` là tên công cụ, `asr` có chữ na ná | Thêm bí danh vào `$DIR/asr-alias.json`, chạy lại cổng |
| Whisper viết số kiểu khác | `miss_num` mà `asr` có đủ số bằng chữ số | Xem tay. Đúng thì ghi "qua tay" kèm lý do vào STATE.md |

`asr-alias.json`: khoá là chữ Whisper viết (đã bỏ dấu), giá trị là chữ trong lời, vd `{"cot": "code"}`.

## 4. Đọc lại vài dòng

```bash
npm run video:voice -- "$DIR" --lines 5,9
```

1. Chỉ các dòng đó đọc chung một lượt mới. Ghi đè `NN.mp3`, ghi mốc riêng `NN.line.json`.
2. Chỉ duration của các dòng đó đổi trong STORYBOARD.md. Khung khác giữ nguyên file, mốc và duration.
3. Chạy lại cổng nghe lại cho đúng các dòng đó: `--lines 5,9`.
4. Ngữ điệu dòng đọc lại có thể hơi khác dòng bên cạnh. Nghe đoạn quanh chỗ ghép sau khi build.
5. Trượt cổng ba lần liền ở cùng một dòng thì sửa câu: tách câu dài thành câu ngắn, giữ đủ ý và số.
   Lưu bản cũ thành `SCRIPT.md.truoc-sua-khungN` trước khi sửa. Ghi vào STATE.md.
6. Đọc lại sau khi khung đã dựng thì đo lại độ dài khung. Lệch quá 0,1 giây thì dời mốc Scene của khung đó.

## 5. Đuôi chương

Chữ cuối của chương không được cụt. Sau build, đo 3 giây cuối:

```bash
ffmpeg -sseof -3 -i "$DIR/renders/final.mp4" -af volumedetect -f null - 2>&1 | grep -E "mean|max"
```

Muốn chừa lặng sau câu cuối thì để duration khung cuối dài hơn giọng ít nhất 0,8 giây.

## 6. Đường giọng chạy trên máy (nâng cao, tuỳ chọn)

Có thể thay ElevenLabs bằng OmniVoice chạy trên máy: `TTS_PROVIDER=omnivoice npm run video:voice -- "$DIR"`.
Đọc đầu file `src/video/voice-omnivoice.ts` để biết biến môi trường cần đặt.

**Cảnh báo giấy phép:** bản OmniVoice tiếng Việt và giọng mẫu thường mang giấy phép CC-BY-NC, tức cấm
dùng thương mại. Kênh YouTube có kiếm tiền là dùng thương mại. Gói này không kèm model, không kèm giọng
mẫu nào. Người dùng tự tải, tự kiểm giấy phép, tự chịu trách nhiệm. Mỗi dòng đọc riêng nên ngữ điệu kém
liền hơn, và hay nuốt chữ hơn ElevenLabs, nên cổng nghe lại càng bắt buộc.
