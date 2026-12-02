# 09. Điều phối nhiều chương

Một tập là sáu chương cộng một đợt quay. Một series là vài chục việc. Việc điều phối giữ ba thứ:
máy không quá tải, không ai làm lại việc người khác đã làm, và trạng thái sống sót khi phiên agent kết thúc.

## 1. Sổ trạng thái

`series/<tên>/STATE.md` (mẫu ở `templates/STATE.md`) là nguồn đúng duy nhất. Ghi ngay sau mỗi việc xong,
không ghi dồn cuối buổi. Phiên mới bắt đầu bằng việc đọc STATE.md, không đoán.

```markdown
## Đang chạy
- t01c3 dựng khung (bắt đầu 14:05)

## Xong
- quay t01 XONG: recordings/tap-01 (7 clip)
- t01c1 XONG: output/tap-01-chuong-1-...-1801 (77,7s, -13,9 LUFS) MINOR: chữ lướt khung 6

## Hàng đợi
- t01c4, t01c5, t01c6, ghép t01

## Lỗi pipeline
- <file:dòng, mô tả>
```

## 2. Thứ tự bắt buộc

1. Giáo trình và brief được duyệt.
2. Quay tập N xong (có `notes.md` và `tapNN-ket`) mới dựng chương 3 và 4 của tập N.
   Chương 1, 2, 5, 6 không cần bản quay có thể dựng trước.
3. Quay tập N+1 chép từ `tapNN-ket`, nên quay theo thứ tự tập.
4. Đủ sáu chương của một tập thì nối. Soát cả tập. Sửa BLOCKER. Nối lại nếu cần.

## 3. Giới hạn tài nguyên (đo thật trên một máy 24 GB)

| Việc | Tối đa cùng lúc | Lý do |
|---|---|---|
| `video:build` có render | 2 | Mỗi render mở một Chrome ẩn và ffmpeg. Ba render làm máy chậm hẳn |
| `video:voice` | 1 | Mỗi lượt chiếm GPU và vài GB bộ nhớ, hai lượt cùng lúc làm cả hai chậm hẳn |
| Người dựng khung | 2 mỗi chương | Nhiều hơn thì khó soát, và mỗi người dựng tốn token riêng |
| Chương đang dựng | khoảng 6 | Trần số agent con chạy cùng lúc của nhiều công cụ AI |

Trước khi render, chờ chỗ trống:

```bash
until [ "$(pgrep -f 'hyperframes.*render' | wc -l)" -lt 2 ]; do sleep 30; done
```

Kiểm bộ nhớ trước mỗi lượt render. Máy bắt đầu dùng swap nhiều thì chờ.

## 4. Việc chạy lâu phải sống sót

Render, nối tập, quay terminal có thể chạy 5 tới 30 phút. Phiên agent có thể kết thúc giữa chừng.

1. Chạy bằng `nohup ... > <file>.log 2>&1 &` và ghi PID ra file.
2. Chờ bằng PID trong cùng một lệnh, có trần thời gian. macOS không có sẵn lệnh `timeout`, nên dùng vòng lặp:
   `for i in $(seq 1 60); do kill -0 $(cat x.pid) 2>/dev/null || break; sleep 30; done`
3. Xong thì đọc đuôi log, kiểm file ra có thật, rồi mới ghi STATE.md.
4. Phiên mới thấy STATE.md ghi "đang chạy" thì kiểm PID còn sống không trước khi chạy lại.

## 5. Chế độ song song (agent có subagent)

Bạn là người điều phối. Mỗi chương giao một subagent dựng chương. Lời giao:

```
Bạn dựng ĐÚNG MỘT chương của series. Thư mục skill: <SKILL_DIR>. Mọi lệnh npm chạy từ đó.
Đọc trước, theo thứ tự: <SKILL_DIR>/SKILL.md, <series>/CHUNG.md, <series>/tap-NN.md (dòng chương M),
<series>/recordings/tap-NN/notes.md, <SKILL_DIR>/examples/chuong-mau/.
Làm Bước 4 của SKILL.md, việc 1 tới 7. Luật tài nguyên: KHÔNG tự chạy video:voice, khi SCRIPT.md xong thì
dừng và báo "CẦN GIỌNG <DIR>". Render bằng nohup, chờ bằng PID, tối đa 1 render của bạn cùng lúc, tối đa
2 người dựng khung. Không đọc .env*, không rm -rf, không cài phần mềm, không sửa src/ brands/ template/ vendor/.
Lỗi pipeline thì ghi file:dòng vào báo cáo, không tự sửa.
Báo cáo dưới 150 chữ: đường dẫn final.mp4, độ dài, LUFS, số minh hoạ thật kèm loại, BLOCKER đã sửa,
MINOR còn lại, lỗi pipeline.
```

Người điều phối giữ hàng giọng: nhận "CẦN GIỌNG", chạy `video:voice` và cổng nghe lại từng chương một,
rồi giao lại cho đúng subagent đó (nối tiếp nếu công cụ cho phép, không thì giao mới kèm đường dẫn `DIR`).

Không tin thông báo "xong" của subagent. Kiểm file có thật trên đĩa, mở vài ảnh trích ra.

## 6. Chế độ tuần tự (agent không có subagent)

Làm từng việc một, theo đúng thứ tự mục 2. Mọi chỗ trong skill nói "giao subagent" thì tự làm:

1. Khung giữa: tự dựng từng khung, mỗi khung đọc đúng bốn file của gói việc.
2. Lượt chấm độc lập: tự chấm theo đúng lời chấm, chỉ dựa vào ảnh trích từ bản xuất và file nguồn,
   không dựa vào trí nhớ lúc dựng.
3. Trong lúc một render chạy nền, làm việc không cần máy: viết lời chương sau, tìm minh hoạ, viết khung.
   Không chạy render thứ ba.
4. Ghi STATE.md sau mỗi việc. Hết lượt làm việc giữa chừng thì phiên sau đọc STATE.md và làm tiếp.

Tuần tự chậm hơn khoảng gấp đôi nhưng tốn token gần bằng, vì tổng việc như nhau.

## 7. Lỗi đã gặp khi chạy nhiều chương

| Lỗi | Cách tránh |
|---|---|
| Hai lượt giọng song song, một lượt hỏng | Một hàng giọng duy nhất |
| Render chết khi agent kết thúc lượt | nohup và chờ bằng PID |
| `pgrep -f video:join` tự khớp chính nó | Chờ bằng PID |
| zsh không tách biến thành nhiều tham số | Script tách từ chạy bằng `bash` |
| Hai agent sửa cùng một thư mục chương | Sửa trên bản chép `-sua`, ghi tên bản cuối vào STATE.md |
| Ví dụ lặp giữa hai chương liền nhau | Người dựng chương đọc SCRIPT.md của chương liền trước |
