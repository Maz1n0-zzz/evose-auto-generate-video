# 04. Quay màn hình

Quay mọi cảnh của một tập TRƯỚC khi dựng chương nào. Số trên khung và trong lời đọc chỉ lấy từ bản quay.
Đầu ra của mỗi tập nằm trong `series/<tên>/recordings/tap-NN/`:

| File | Nội dung |
|---|---|
| `QNN-x-<ten-ascii>.mp4` | 1920x1080, 30 hình/giây, h264, không tiếng |
| `cast/` | file `.cast` gốc và kịch bản đã dùng |
| `notes.md` | cấu hình, bảng từng clip, MỌI con số hiện trên màn hình, điểm cắt, chỗ lệch brief |

Mẫu `notes.md` ở cuối file này.

## 1. Luật chung

1. Mọi thao tác "làm cùng mình" đều do agent lập trình chạy thật. Kết quả là lần chạy thật.
   Agent làm sai mà brief muốn chiếu lỗi thì GIỮ cảnh sai. Hỏng hẳn thì chạy lại và ghi là lần thứ mấy.
2. Không lộ thông tin máy: tên người dùng, đường dẫn thư mục nhà, `/tmp`, khoá, email.
   Quay trong một thư mục có tên trung tính, vd `~/quay/tap01`. Bước dọn cast tự đổi đường dẫn nhà thành `~`.
3. Thư mục dự án quay là bản chép của trạng thái `tapNN-ket` của tập trước. Có `.gitignore` chứa
   `__pycache__/` và `.env*` trước khi quay. Không có file `.env` trong thư mục quay.
4. Quay xong lệnh chính thì chép trạng thái ra `tapNN-ket` cho tập sau. Đừng lẫn sửa đổi tạm vào đó.
5. Trình duyệt và terminal đều chạy ẩn. Không mở cửa sổ lên trước, không giành bàn phím của người dùng.
6. Trích vài khung của mỗi mp4 rồi mở ra nhìn: chữ đọc được, không lộ đường dẫn, không lộ thông tin riêng.

## 2. Phiên agent lập trình trên terminal

Công cụ: `asciinema` (ghi), `expect` (gõ phím thay người), `agg` (dựng GIF), `ffmpeg` (ra mp4).
Thiếu một trong bốn thì `setup.sh --check` báo. Không có thì chuyển cảnh đó sang quay trình duyệt
hoặc ảnh chụp output, và ghi vào `notes.md`.

### 2.1 Cấu hình sạch

Phiên quay KHÔNG được nạp cấu hình riêng của máy: file hướng dẫn toàn cục, hook, MCP, cách xưng hô riêng.
Người xem phải thấy đúng thứ họ sẽ thấy trên máy mới cài.

1. `env -i` bỏ hết biến môi trường của phiên đang điều khiển. `tools/quay-terminal/agent.exp` làm sẵn.
2. CLI chạy ở chế độ tắt cấu hình người dùng và giới hạn công cụ. Cờ cụ thể tuỳ CLI. Ví dụ đã dùng thật
   với Claude Code nằm trong `tools/quay-terminal/rc-sach.sh`.
3. Chặn đọc `.env*`, in biến môi trường, đọc khoá ngay trong danh sách quyền của CLI.
4. **Chạy thử một câu trước khi quay thật**, vd "Bạn đang nạp những file cấu hình nào?". Output nhắc
   tới cấu hình riêng, xưng hô lạ, hay gợi ý công cụ riêng của máy thì cấu hình chưa sạch.
5. Muốn chắc hơn thì đặt `QUAY_HOME` là một thư mục nhà riêng chỉ có phiên đăng nhập của CLI.

### 2.2 Kịch bản

```bash
Q=series/<tên>/recordings/tap-01/cast && mkdir -p "$Q"
cp tools/quay-terminal/rc-sach.sh "$Q/rc.sh"          # sửa AGENT_CMD trong file này
printf '%s\n' "<lệnh giao việc nguyên văn từ tap-01.md>" > "$Q/q1-lenh.txt"

AGENT_CMD='<lệnh CLI ở chế độ sạch>' HOLD_MS=3000 \
  asciinema rec -q --window-size 100x28 \
  -c "expect tools/quay-terminal/agent.exp <thư mục dự án quay> $Q/rc.sh $Q/q1-lenh.txt $Q/q1-moc.txt" \
  "$Q/q1.cast"
```

`agent.exp` mở agent, qua hộp thoại tin thư mục, dán lệnh bằng bracketed paste, giữ mỗi hộp thoại duyệt
`HOLD_MS` mili giây cho người xem kịp đọc rồi bấm đồng ý. Lệnh nào đọc khoá, in biến môi trường hay đọc
`.env` thì nó bấm Esc và nhắc agent làm tiếp phần còn lại. Nó dừng khi thấy chữ báo xong, hoặc im lặng
quá `IDLE_SEC` giây. `q1-moc.txt` ghi giây của từng sự kiện để biết chỗ cắt.

Đổi `APPROVE_RE`, `DONE_RE`, `TRUST_RE` cho khớp chữ của CLI bạn dùng. Đọc đầu file `agent.exp`.

Cảnh "duyệt từng thay đổi" (người xem thấy phần khác biệt rồi mới chấp nhận): chạy CLI ở chế độ hỏi
trước mỗi lần sửa file, và đặt `HOLD_MS=6000` để phần khác biệt nằm trên màn hình đủ lâu.

### 2.3 Dọn và dựng

```bash
python3 -I tools/quay-terminal/lam-sach-cast.py "$Q/q1.cast" "$Q/q1-sach.cast" <giây cắt cuối> "<a>:<b>:2"
bash tools/quay-terminal/dung-video.sh "$Q/q1-sach.cast" series/<tên>/recordings/tap-01/Q01-1-<ten>.mp4
```

1. Quãng lặng chặn tối đa 2 giây.
2. Đoạn máy chạy lâu tua nhanh 2 lần (`a:b:2`), giữ khoảng 5 giây đầu ở tốc độ thật để người xem thấy
   máy đang làm. Ghi thời gian chạy thật vào `notes.md`, lời đọc nói "đoạn này mình tua nhanh".
3. Cắt bỏ đoạn thoát (Ctrl-C) ở cuối.
4. Chữ cỡ 28 trên khung 100x28 cột đọc được khi thu vào ô 1194x672 của khung video.

## 3. Trình duyệt

Quay một trang theo kịch bản, Chrome chạy ẩn, file ra luôn đúng 30 hình/giây:

```bash
npm run video:record-browser -- "<url hoặc file://...>" steps.json series/<tên>/recordings/tap-01/Q01-5-<ten>.mp4
```

`steps.json` là mảng bước:

```json
[
  { "do": "wait", "s": 1 },
  { "do": "scroll", "by": 1200, "s": 3, "ease": "inOut" },
  { "do": "click", "selector": "button.run", "s": 0.5 },
  { "do": "type", "selector": "#q", "text": "giá trà sữa", "cps": 12 }
]
```

1. Trang demo tự dựng (HTML tĩnh minh hoạ một khái niệm) đặt trong thư mục quay. Số trên trang phải
   tính bằng code thật, vd đếm token bằng thư viện thật, không gõ tay.
2. Chữ trên trang đủ to: thu vào ô 1194x672 còn 62%, nên chữ trang tối thiểu 30px.
3. Hoạt cảnh CSS hay JS của chính trang chạy theo đồng hồ thật, nên trong video trông chậm hơn.
   Muốn đúng nhịp thì cho trang tự chuyển bước theo `steps.json`, không dựa vào hẹn giờ.
4. Không quay trang cần đăng nhập bằng tài khoản thật của người dùng.

## 4. Mẫu notes.md

```markdown
# Bản quay tập 01 (<ngày>)

Cỡ chữ agg 28, khung 100x28. MP4 1920x1080, 30 hình/giây, h264, không tiếng.
Dự án quay: `~/quay/tap01`, chép từ `tap00-ket`. Trạng thái sau tập: `~/quay/tap01-ket`.

## Cấu hình sạch
<lệnh CLI đã dùng, cờ tắt cấu hình, câu chạy thử và kết quả>

## Lệnh đã dán
<nguyên văn, ghi rõ chỗ đã đổi so với brief và vì sao>

## Từng clip
| File | Độ dài | Đã gõ | Diễn biến và MỌI số đo hiện trên màn hình |
|---|---|---|---|

## Điểm cắt
<giây gốc tua 2x, giây cắt cuối>

## Lưu ý cho chương
<số nào lệch brief, cảnh nào lộ gì cần che>
```
