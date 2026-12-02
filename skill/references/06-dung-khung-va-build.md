# 06. Storyboard, khung HTML, build

Video là một composition HyperFrames: mỗi khung là một file HTML có timeline GSAP, máy ghép lại,
thêm phụ đề, chuyển cảnh, render ra mp4 rồi phủ logo. Mẫu đã duyệt: `examples/chuong-mau/`.

## 1. Đọc words.txt trước

Sau `video:voice`, mở `$DIR/.hyperframes/words.txt`. Mỗi dòng là một khung: `Frame 3 (12.4s): Mình@0.00 dán@0.21 ...`.
Mọi mốc Scene trong storyboard lấy từ đây. Thứ gì hiện lên cũng phải hiện đúng lúc giọng nhắc tới nó.

## 2. STORYBOARD.md

### 2.1 Frontmatter

```yaml
---
format: 1920x1080
lang: vi
title: Làm cùng mình
duration: 166s
message: "Một câu nêu chương này để lại gì cho người xem"
arc: story-explainer
mode: autonomous
music: none (chương không có nhạc riêng, nhạc nền trải một lần lúc video:join)
---
```

Thiếu `format` thì máy dựng khung dọc. Thiếu `lang` thì `video:build` dừng. `title` thành tên chương khi nối.

Duration: lệnh `video:voice` điền sẵn bằng độ dài giọng. Hai chỗ phải sửa tay sau đó:
1. Khung 1 (khung mở) ngắn hơn 4 giây thì đặt lên 4 giây. Khung mở vẫn chuyển động, đừng kéo dài câu.
2. Khung cuối của chương đặt dài hơn giọng ít nhất 0,8 giây để chữ cuối không cụt. Đừng trông vào `Pad`.

### 2.2 Video direction

Mục `## Video direction` đứng trước Frame 1. Chép từ `examples/chuong-mau/STORYBOARD.md` rồi sửa phần riêng:
khổ hình và vùng an toàn, palette (lấy từ `$DIR/frame.md`), chữ, bố cục, khung nào là bản quay, luật không
đứng yên, motion grammar, sự thật (chép nguyên output thật được phép hiện), danh sách cấm, đồ vật xuyên suốt.

### 2.3 Từng khung

```markdown
## Frame 2 — Lệnh giao việc

- scene: <tả hình, theo thứ tự hiện>
- voiceover: "<nguyên văn lời khung này>"
- duration: 17.763s
- transition_in: blur-crossfade
- status: outline
- src: compositions/frames/02-lenh-giao-viec.html
- type: setup
- persuasion: Analogy
- beat: setup
- blueprint: prompt-type-submit-generate
- focal: ô lệnh giao việc
- roles: ô lệnh = foreground subject · thẻ tiệm = supporting · lưới = background
- sfx: pop@1.2, click-soft@5.4, typing@10.4

Adapt: <giữ gì, đổi gì so với blueprint>
Scene 1 (0.0–3.1s): <thứ hiện ra, lấy mốc từ words.txt>
Scene 2 (3.1–9.8s): ...
```

1. `blueprint:` ghi đúng id, không thêm chữ. Id hợp lệ là tên file (bỏ `.md`) trong
   `vendor/hyperframes-skills/hyperframes-animation/blueprints/`. Xem nhanh: `ls vendor/hyperframes-skills/hyperframes-animation/blueprints/`.
   `blueprints-index.md` có nhắc cả id không có file, dùng id đó thì `video:packets` báo lỗi.
2. `sfx:` dạng `tên@giây`, tên lấy từ `assets/sfx/manifest.json`. 3 tới 7 tiếng mỗi khung, rơi đúng lúc hình hiện.
   Không SFX trong 0,3 giây đầu chương. SFX cuối kết thúc trước giây cuối chương, vì mối nối sẽ cắt nó.
3. Frame 1 là khung mở (`blueprint: logo-assemble-lockup`, `transition_in: cut`). Khung kết chỉ ở chương cuối tập.
4. Chuyển cảnh khổ ngang chỉ chọn trong `crossfade | blur-crossfade | zoom-through`. Cấm `push-slide UP`:
   nó kéo nội dung qua dải logo và dải phụ đề.

### 2.4 Luật hình

1. Mỗi khung ít nhất 3 trạng thái hình khác hẳn nhau. Không quãng nào quá 1,5 giây đứng yên.
2. Hình chính chiếm 40 tới 60% vùng an toàn. Không dồn mọi thứ hiện ngay giây đầu.
3. Khổ ngang rộng: dựng vỏ cả hai vế trước, đổ ruột đúng mốc. Không để nửa khung trống khi giọng đang nói.
4. Camera đẩy chậm từ 0.97 lên 1.0 (hoặc 1.0 lên 1.03) trên lớp bọc trong, không quá 3%.
5. Không ký tự ✓ ✔. Không logo hãng khác. Không số ngoài lời đọc.

| Vùng | Toạ độ |
|---|---|
| Nội dung | y 120–860, x 130–1790 |
| Dải phụ đề | y 900–1080 |
| Logo kênh | góc trên phải, y 44–80, x 1496–1856 |
| Video nhúng | y ≤ 880, x 130–1790 |

## 3. Khung bạn tự điền (không giao người dựng khung)

Sau `video:brand`, bốn mẫu nằm trong `$DIR/brand/`, đã thay màu, font, tên series, câu kêu gọi:

```bash
cp "$DIR/brand/open.html"        "$DIR/compositions/frames/01-mo.html"
cp "$DIR/brand/video-frame.html" "$DIR/compositions/frames/04-quay.html"
cp "$DIR/brand/code.html"        "$DIR/compositions/frames/09-code.html"
cp "$DIR/brand/close.html"       "$DIR/compositions/frames/13-ket.html"    # chỉ chương cuối tập
```

Rồi thay chỗ chừa `__ID__`, `__DURATION__`... theo `brands/series-16x9/README.md`.
`__ID__` trùng tên file không đuôi, vd `04-quay`. Mọi id phần tử bắt đầu bằng chữ cái.

1. Khung chiếu bản quay tự làm: xoá hẳn dòng `<div class="vf-credit">`.
2. Khung code: code chép từ file thật, số dòng thật, tối đa 14 dòng, escape `&` rồi `<` rồi `>`.
   Chữ dạng `__TEN__` trong code thì viết `&#95;TEN__`.
3. Khung kết không có câu nào khác ngoài câu kêu gọi ở lời đọc.

## 4. Khung giao người dựng

```bash
npm run video:sfx -- "$DIR"
npm run video:packets -- "$DIR"
```

`video:packets` ghi `.hyperframes/frame-packets/`: `_role.md` (hợp đồng), một gói mỗi khung, `_dispatch.md`
(video direction cộng luật của bộ nhận diện). Mỗi khung giữa là một việc độc lập.

**Agent có subagent:** mỗi khung giao một subagent, tối đa 2 cùng lúc. Lời giao, thay `<DIR>` và `<ID>`:

```
You are a HyperFrames frame worker. Read these files in full, in order, and follow them exactly:
1. <DIR>/.hyperframes/frame-packets/_role.md  (your contract)
2. <DIR>/.hyperframes/frame-packets/<ID>.md   (your frame)
3. <DIR>/.hyperframes/frame-packets/_dispatch.md  (video direction + brand rules, binding)
4. <DIR>/frame.md  (look)
PROJECT_DIR: <DIR>. frame_id: <ID>. Output: compositions/frames/<ID>.html. Confirmed sketch: none.
Do not run any CLI command. Writing the file, after the self-check your rules require, is your terminal action.
Reply with one line: path and size.
```

Chờ đủ file trên đĩa, đừng tin thông báo. Thiếu file nào thì giao lại đúng khung đó.

**Agent không có subagent:** tự dựng từng khung, lần lượt, đọc đúng bốn file trên cho mỗi khung.
Viết xong một khung thì đọc lại chính file đó và soát vùng an toàn trước khi sang khung sau.

## 5. Ghép, chụp, render

```bash
npm run video:build -- "$DIR" --no-render
(cd "$DIR" && ../../node_modules/.bin/hyperframes snapshot --at <3 mốc giây mỗi khung, cách nhau dấu phẩy> --no-end --timeout 15000)
```

Lệnh in thư mục chứa ảnh. Bản 0.8.96 ghi vào `$DIR/snapshots/`, bản khác có thể ghi vào
`$DIR/.hyperframes/artifacts/snapshots/<id>/`. Mở từng ảnh ra nhìn.

Lệnh snapshot chạy trong ngoặc tròn để thư mục làm việc quay về `SKILL_DIR`. Gọi `npm run video:*` khi đang
đứng trong thư mục chương thì npm đọc `package.json` của chương và không chạy gì cả. Lỗi rõ (chữ bị cắt, đè nhau,
chạm dải phụ đề, chạm logo, nửa khung trống) thì sửa khung đó, hoặc giao lại kèm mô tả lỗi và mốc giây.

`--no-render` báo "còn chỗ chưa điền" là còn `__X__` trong một khung. Báo lỗi lint thì đọc dòng lỗi, sửa đúng chỗ.

Render bản thật. Lệnh chạy lâu (5 tới 15 phút), chạy nền để không chết khi phiên agent kết thúc:

```bash
nohup npm run -s video:build -- "$DIR" > "$DIR/build.log" 2>&1 &
echo $! > "$DIR/build.pid"
```

Kiểm còn chạy: `kill -0 $(cat "$DIR/build.pid") 2>/dev/null && echo đang chạy`. Xong thì đọc đuôi `build.log`.
Không chạy quá 2 render cùng lúc trên một máy.

Ra `renders/final.mp4` (đã phủ logo, có phụ đề), `renders/stillness.json` (tỉ lệ hình đứng yên, khổ ngang
chỉ để tham khảo), `renders/contact-sheet.jpg`.

## 6. Sửa một khung sau khi đã render

1. Sửa file khung, hoặc giao lại người dựng khung kèm mô tả lỗi và mốc giây.
2. Muốn giữ bản cũ thì chép cả thư mục chương thành `<dir>-sua` (`cp -R`) và sửa trên bản chép.
3. Build lại. Nhìn lại đúng chỗ đã sửa.
