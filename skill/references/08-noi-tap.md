# 08. Nối chương thành tập

Đọc phần ghi chú đầu file `src/video/join.ts` trước. Số ở đó là số đang chạy, đừng chép số từ file này.

## 1. Nhạc nền

Chương không có nhạc riêng. Một bản nhạc trải dưới cả tập lúc nối. Gói này không kèm nhạc. Ba cách:

| Cách | Lệnh | Giấy phép |
|---|---|---|
| ElevenLabs Music bằng khoá của bạn | xem cách làm ngay dưới bảng | Theo điều khoản gói ElevenLabs của bạn |
| Nhạc tự có | đưa thẳng đường dẫn file vào `--music` | Bạn tự chịu |
| Kho nhạc miễn phí ghi rõ cho phép YouTube | tải file mp3 về một thư mục mới | Đọc giấy phép từng bài, ghi vào `SOURCES.md` của tập |

Tạo nhạc bằng ElevenLabs Music. `video:music` cần một thư mục đã có giọng, nên làm trên bản chép của một
chương, đừng làm trên chương thật (chương thật phải giữ `bgm: null`):

```bash
cp -R "$DIR_C1" output/nhac-tap-01
# Trong khối --- đầu output/nhac-tap-01/STORYBOARD.md thêm hai dòng:
#   music_prompt: Calm instrumental lo-fi underscore for a Vietnamese tech lecture, no vocals, steady and unobtrusive.
#   music_length: 240
npm run video:music -- output/nhac-tap-01
# File nhạc: output/nhac-tap-01/assets/bgm/bgm.mp3
```

Nhạc dài tối đa 300 giây. Nhạc không lời, nhịp chậm, không át giọng. `video:join` tự lặp bản nhạc bằng
crossfade khi tập dài hơn nhạc.

## 2. Lệnh nối

```bash
npm run video:join -- output/tap-01 \
  "$DIR_C1" "$DIR_C2" "$DIR_C3" "$DIR_C4" "$DIR_C5" "$DIR_C6" \
  --music /đường/dẫn/nhac.mp3 --out tap-01.mp4 \
  --title "Câu chuyện mở" --title "Khái niệm" --title "Làm cùng mình" \
  --title "Lỗi hay gặp" --title "Mở nắp xem bên trong" --title "Tóm tắt và bài tập"
```

1. Đường dẫn chương là thư mục chương cuối cùng (kể cả bản `-sua`, `-v2`), theo đúng thứ tự.
2. `--title` lặp đúng bằng số chương, tiếng Việt có dấu. Bỏ thì lấy `title:` trong STORYBOARD.
3. Lệnh đo từng chương bằng ffprobe. Lệch khổ, fps, codec, tần số lấy mẫu hay số kênh thì dừng và nêu chương lệch.
4. Lệnh chạy lâu (render lại cả tập ở chất lượng cao, rồi từng chương). Chạy nền:
   ```bash
   nohup npm run -s video:join -- output/tap-01 ... > output/tap-01.join.log 2>&1 &
   echo $! > output/tap-01.join.pid
   ```
   Chờ bằng PID, đừng dùng `pgrep -f video:join` vì nó tự khớp chính lệnh tìm.

## 3. Lệnh giao gì

| File | Nội dung |
|---|---|
| `output/tap-01/tap-01.mp4` | cả tập liền một file, nghỉ 0,8 giây giữa hai chương, 2,5 giây đuôi |
| `output/tap-01/chuong-NN-<slug>.mp4` | từng chương thành video riêng, cùng nhạc, cùng chuẩn âm lượng |
| `output/tap-01/chuong.txt` | danh sách tên file từng chương |
| `output/tap-01/chapters.txt` | mốc chương YouTube, dòng đầu `00:00` |
| `output/tap-01/mo-ta.txt` | mốc chương cộng dòng ghi công và tên kênh, dán thẳng vào mô tả YouTube |

Âm lượng: loudnorm hai lượt về −14 LUFS, đỉnh thật −2 dBTP, cho cả tập và từng chương.
YouTube chỉ hiện mốc chương khi có từ 3 chương, mỗi chương từ 10 giây. Lệnh in cảnh báo nếu không đạt.
`--no-split` tắt phần xuất từng chương.

## 4. Kiểm sau khi nối

```bash
ffmpeg -i output/tap-01/tap-01.mp4 -af loudnorm=print_format=summary -f null - 2>&1 | grep -E "Input Integrated|Input True Peak"
cat output/tap-01/mo-ta.txt
```

Đích: khoảng −14 LUFS, đỉnh thật ≤ −1 dBTP. Rồi soát cả tập theo `references/07-qc.md` mục 4.

## 5. Đặt tên và giao

1. Thư mục tập: `output/tap-NN`. Sửa rồi nối lại thì ra thư mục mới `output/tap-NN-v2`, giữ bản cũ.
2. Tên file đăng: `tap-NN.mp4` cho cả tập, `chuong-NN-<slug>.mp4` cho từng chương.
3. Ghi đường dẫn file cuối cùng vào `STATE.md`. Báo người dùng đường dẫn, độ dài, LUFS, và `mo-ta.txt`.
