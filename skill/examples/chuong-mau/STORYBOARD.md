---
format: 1920x1080
lang: vi
title: Làm cùng mình
duration: 166s
message: "Giao việc rõ cho Claude Code để dựng dữ liệu Tiệm Trà Mây Chiều, rồi tự kiểm: mở file đọc lại, tự chạy lại script đếm token (ước lượng 402 token cho file chính sách)."
arc: story-explainer
audience: người Việt vibe code với AI, xem YouTube trên máy tính hoặc điện thoại đặt ngang
mode: autonomous
music: none (chương không có nhạc riêng, nhạc nền trải một lần lúc video:join)
---

## Video direction

- **Khổ hình:** NGANG 1920×1080. Nội dung chính chỉ nằm trong y 120–860, x 130–1790 ở MỌI thời điểm, kể cả khi camera đẩy. Dải phụ đề y 900–1080 không được chạm. Logo kênh ở góc trên phải (y 44–80) thuộc lớp phủ, không vẽ gì vào đó. Nền và lưới chấm tràn toàn khung.
- **Palette:** giấy `#f2f2f0` + lưới chấm `#d6d6d1` (1,35px, bước 26px) trôi chéo nhẹ. Mực `#0a0a0a`, chữ phụ `#4b5563`, chữ mờ `#6b7280`, navy `#0A1532` cho tiêu đề đậm. Một màu nhấn xanh `#2563eb`, nền nhấn nhạt `#dbe6fd`. Đỏ `#d64545` chỉ để gạch bỏ. Không gradient, không bokeh.
- **Type:** Hanken Grotesk cho nhãn và tiêu đề (≥ 28px). JetBrains Mono cho tên file, số, lệnh (≥ 26px), tắt ligature: `font-variant-ligatures: none; font-feature-settings: "liga" 0, "calt" 0;`.
- **Bố cục:** khái niệm trái (x 130, rộng 720) + minh hoạ phải (x 900, rộng 890), hoặc một hình to toàn ngang (x 130, rộng 1660). Dựng vỏ cả hai vế trước, đổ ruột đúng mốc lời đọc. Vỏ chưa tới lượt mang nhãn mờ 30–40%, không để khung rỗng. Không nửa khung nào trống khi giọng đang nói.
- **Bản quay thật:** khung 3, 4, 5, 7, 8, 9, 10 là bản quay màn hình Claude Code thật (asciinema), chiếu bằng `brand/video-frame.html` trong ô cố định x 363–1557, y 172–844, không camera đẩy. Orchestrator tự dựng các khung này, không giao worker.
- **Luật không đứng yên:** mỗi khung ≥ 3 trạng thái hình khác hẳn nhau, đổi đúng lúc giọng nhắc. Không quãng nào > 1,5 giây không chuyển động. Nội dung đã đủ thì camera đẩy chậm tối đa 3% trên lớp bọc trong, lưới trôi.
- **Motion grammar:** `expo.out` hoặc `power3.out`, `back.out(1.6)` chỉ cho pop của chip. Vào đúng mốc Scene (±0.1s). Không front-load. Vật mới vào có chỗ riêng, cách vật cũ ≥ 40px.
- **Sự thật:** mọi số trên khung chép từ output thật của script `dem_token.py`: `Ký tự: 1194 | Từ: 254`, `Token đầu vào ước lượng: ~402`, `Token đầu ra giả định:   300`, `Đơn giá giả định: $3.0/1M vào, $15.0/1M ra`, `Chi phí 1 lượt hỏi: ~$0.00571 (~142,6đ)`, `Chi phí 1.000 lượt: ~$5.71 (~142,650đ)`, `Lưu ý: số liệu chỉ là ước lượng, không phải bảng giá thật.` Không thêm số nào khác. Lệnh giao việc chép nguyên văn ở khung 2.
- **Cấm:** logo bên thứ ba (chỉ chip chữ: "Claude Code"), logo kênh trong khung, emoji, ký tự ✓ ✔ (dùng SVG trong rules.md), đường dẫn `/tmp`, slideshow hiện hết rồi đứng im, câu kêu gọi của kênh.
- **Đồ vật xuyên suốt:** thẻ file trắng viền mực, chữ mono, góc gập nhỏ (`san-pham.json`, `chinh-sach.md`, `cau-hoi-mau.md`, `dem_token.py`). Khung 2 chúng là bốn thẻ mờ chờ tạo, khung 6 thẻ `chinh-sach.md` biến thành con số 402, khung 11 chúng xếp cạnh ba bước kiểm.

## Frame 1 — Mở chương

- scene: Khung mở chương: TẬP 01, CHƯƠNG 3 / 6, tiêu đề "Làm cùng mình"
- voiceover: "Giờ mình cùng làm thật: dựng dữ liệu cho tiệm trà và đo xem nó tốn bao nhiêu token."
- duration: 5.224s
- transition_in: cut
- status: animated
- src: compositions/frames/01-mo.html
- type: hook
- persuasion: Concrete promise
- beat: orientation
- blueprint: logo-assemble-lockup
- focal: tiêu đề chương
- roles: tiêu đề = foreground subject · nhãn tập và chương = supporting · lưới = background
- sfx: whoosh@0.4

Orchestrator tự dựng từ `brand/open.html`.

## Frame 2 — Lệnh giao việc

- scene: Trái: thẻ nhiệm vụ "Tiệm Trà Mây Chiều · Đà Lạt" rồi chip "Claude Code = trợ lý AI trong cửa sổ dòng lệnh". Phải: ô lệnh giao việc (chữ mono nguyên văn), các cụm trong lệnh sáng lên theo lời đọc, bốn thẻ file mờ chờ tạo, cuối cùng cụm "Không tạo hay đọc file .env" khoanh viền và chip "điều cấm" kèm ổ khoá vẽ bằng nét.
- voiceover: "Tiệm của mình là Tiệm Trà Mây Chiều, một tiệm trà sữa tưởng tượng ở Đà Lạt. Mình giao việc cho Claude Code, tức là một trợ lý AI chạy trong cửa sổ dòng lệnh, tự viết file giúp mình. Lệnh viết như dặn nhân viên mới: cần những file nào, mỗi file có gì, và một điều cấm là không đụng vào file chứa khoá bí mật."
- duration: 17.763s
- transition_in: blur-crossfade
- status: animated
- src: compositions/frames/02-lenh-giao-viec.html
- type: setup
- persuasion: Analogy (dặn nhân viên mới)
- beat: setup
- blueprint: prompt-type-submit-generate
- focal: ô lệnh giao việc
- roles: ô lệnh = foreground subject · thẻ tiệm và chip Claude Code = supporting · bốn thẻ file = supporting · lưới = background
- sfx: pop@1.2, click-soft@5.4, typing@10.4, pop@12.1, ping@15.0

Adapt: bỏ phần "generate" ảo, giữ ô lệnh gõ dần. Văn bản lệnh nguyên văn (chép đúng, không sửa chữ): "Dự án này là trợ lý chăm sóc khách hàng cho tiệm trà sữa hư cấu tên Tiệm Trà Mây Chiều ở Đà Lạt. Tạo thư mục data gồm san-pham.json 10 món có mã, tên, giá, mô tả, còn hàng, chinh-sach.md về giờ mở cửa, giao hàng, đổi trả, thanh toán, và cau-hoi-mau.md 15 câu có câu ngoài phạm vi và câu cố tình lừa. Tạo dem_token.py chỉ dùng thư viện chuẩn, ước lượng token và in chi phí giả định. Chạy thử với chinh-sach.md. Không tạo hay đọc file .env." Chữ mono 26px trong ô rộng ~860px, `white-space: pre-wrap`, tự xuống dòng trong ô.

Scene 1 (0–4.3s): thẻ nhiệm vụ trái hiện lúc 0.12 ("Tiệm"), dòng "Tiệm Trà Mây Chiều" 1.1, dòng phụ "trà sữa tưởng tượng · Đà Lạt" 2.5. Vỏ ô lệnh bên phải hiện cùng lúc 0.12 với nhãn mờ "lệnh giao việc".
Scene 2 (4.4–10.2s): chip "Claude Code" pop 5.3; dòng giải thích "trợ lý AI trong cửa sổ dòng lệnh" 6.3–8.6; nhãn nhỏ "tự viết file" 9.3.
Scene 3 (10.3–14.2s): chữ lệnh gõ dần vào ô từ 10.3 tới 12.0 (nhanh). Nhãn trái "như dặn nhân viên mới" 10.9. Lúc 12.0 ("cần những file nào") bốn tên file trong lệnh tô nền xanh nhạt, bốn thẻ file mờ hiện hàng dưới ô. Lúc 13.2 ("mỗi file có gì") các cụm "10 món", "15 câu" tô xanh.
Scene 4 (14.3–17.76s): lúc 15.0 ("điều cấm") câu "Không tạo hay đọc file .env." khoanh viền xanh 3px, chip "điều cấm: không đụng file khoá bí mật" kèm ổ khoá SVG nét hiện 15.7. Camera đẩy 3% trên lớp bọc trong suốt khung.

## Frame 3 — Dán lệnh

- scene: Bản quay thật: mở Claude Code trong thư mục trống, dán lệnh, dòng "accept edits on" bên dưới được khoanh.
- voiceover: "Mình mở Claude Code trong một thư mục trống rồi dán nguyên lệnh vào. Dòng accept edits bên dưới nghĩa là mình cho nó tự ghi file mà không hỏi lại từng lần, giống đưa chìa khoá kho cho người quen. Thư mục trống thì được, còn dự án thật thì nên để nó hỏi trước."
- duration: 14.994s
- transition_in: crossfade
- status: animated
- src: compositions/frames/03-dan-lenh.html
- type: demo
- persuasion: Real footage
- beat: action
- blueprint: video-text-pivot
- focal: ô video
- roles: ô video = foreground subject · nhãn = supporting · lưới = background
- sfx: click-soft@3.1, pop@4.4

Orchestrator tự dựng từ `brand/video-frame.html`, clip `assets/rec/f03.mp4`.

## Frame 4 — Máy tự viết file

- scene: Bản quay thật tua nhanh: Claude Code ghi lần lượt san-pham.json, chinh-sach.md, cau-hoi-mau.md, dem_token.py rồi tự chạy thử.
- voiceover: "Nó tự tạo thư mục data, rồi viết lần lượt từng file: danh sách món, chính sách, câu hỏi mẫu, và một script đếm token. Mỗi ô các bạn thấy là một file vừa được ghi, kèm vài dòng đầu của nó. Đoạn này mình tua nhanh, thời gian máy chạy thật là ba mươi tư giây. Viết xong, nó còn tự chạy thử script với file chính sách."
- duration: 18.416s
- transition_in: crossfade
- status: animated
- src: compositions/frames/04-may-viet-file.html
- type: demo
- persuasion: Real footage
- beat: action
- blueprint: video-text-pivot
- focal: ô video
- roles: ô video = foreground subject · nhãn = supporting · lưới = background
- sfx: whoosh-short@11.6

Orchestrator tự dựng, clip `assets/rec/f04.mp4`.

## Frame 5 — Kết quả máy báo

- scene: Bản quay thật: bản tóm tắt cuối của Claude Code, khối "Kết quả chạy thử với chinh-sach.md" được khoanh, dòng 402 tô nhấn.
- voiceover: "Máy báo lại: file chính sách có một nghìn một trăm chín mươi tư ký tự, ước lượng khoảng bốn trăm linh hai token. Token là những mẩu chữ nhỏ mà AI đọc và tính tiền theo đó, giống đồng hồ taxi nhảy số theo từng đoạn đường."
- duration: 12.487s
- transition_in: crossfade
- status: animated
- src: compositions/frames/05-ket-qua.html
- type: evidence
- persuasion: Real footage
- beat: reveal
- blueprint: video-text-pivot
- focal: khối kết quả
- roles: ô video = foreground subject · khung khoanh = supporting · lưới = background
- sfx: pop@1.0, ping@4.7

Orchestrator tự dựng, clip `assets/rec/f05.mp4`.

## Frame 6 — Từ token ra tiền

- scene: Phép tính tiền một lượt hỏi dựng thành dây tính: 402 token đọc vào × $3/1 triệu, 300 token trả lời × $15/1 triệu, cộng lại ~$0.00571 (~143đ) một lượt, nhân 1.000 lượt ra ~$5.71. Một ẩn dụ đồng hồ taxi nhỏ nhảy số. Cuối khung so hai đơn giá: trả lời gấp năm lần đọc vào.
- voiceover: "Từ số token, script tính ra tiền theo một bảng giá giả định. Một lượt hỏi gồm bốn trăm linh hai token đọc vào và ba trăm token trả lời, tốn khoảng một trăm bốn mươi ba đồng. Một nghìn lượt thì khoảng năm đô bảy mươi mốt. Để ý là mỗi token trả lời đắt gấp năm lần token đọc vào."
- duration: 16.536s
- transition_in: blur-crossfade
- status: animated
- src: compositions/frames/06-token-ra-tien.html
- type: explanation
- persuasion: Show the math
- beat: insight
- blueprint: dataviz-countup
- focal: dây tính
- roles: dây tính = foreground subject · chip "bảng giá giả định" = supporting · thanh so đơn giá = supporting · lưới = background
- sfx: pop@0.9, pop@5.5, pop@7.4, impact-bass-1@9.0, ping@11.7, pop@14.7

Adapt: count-up số, nhưng mọi số cuối khớp đúng output thật trong Video direction. Bố cục: trái (x 130, rộng 720) là thẻ đồng hồ "đồng hồ token" kiểu taxi, số nhảy từ 0 lên 402 rồi cộng 300; phải (x 900, rộng 890) là dây tính 4 dòng mono.

Scene 1 (0–3.9s): chip "bảng giá giả định" và hai đơn giá mono "$3.0 / 1 triệu token vào" và "$15.0 / 1 triệu token ra" hiện 1.7–3.6 (lúc "script tính ra tiền theo một bảng giá giả định"). Vỏ đồng hồ trái hiện 0.12 với số 0.
Scene 2 (4.0–10.5s): đồng hồ đếm 0→402 từ 4.96 tới 5.7, nhãn "đọc vào"; dòng phải "402 token vào" 5.0. Lúc 7.16 dòng "300 token trả lời" + đồng hồ cộng tiếp; lúc 8.54 kết quả "1 lượt ≈ $0.00571 (~143đ)" pop, khoanh xanh.
Scene 3 (10.5–12.8s): dòng "× 1.000 lượt" 10.4, kết quả lớn "≈ $5.71" 11.62, dòng phụ "(~142,650đ)".
Scene 4 (12.8–16.59s): hai thanh ngang so đơn giá: thanh "vào $3" ngắn, thanh "ra $15" dài gấp năm, nhãn "×5" pop 15.2. Dòng nhỏ dưới cùng: "số liệu chỉ là ước lượng, không phải bảng giá thật" (mờ, 26px). Camera đẩy 3%.

## Frame 7 — Mở file món

- scene: Bản quay thật: `ls data` rồi `less data/san-pham.json`, mười dòng món được khoanh dần.
- voiceover: "Máy báo xong chưa có nghĩa là xong, nên mình tự mở file danh sách món ra xem. Đủ mười món, từ trà sữa, trà trái cây, cà phê tới bánh. Món nào cũng có tên, giá, mô tả và cờ còn hàng, có cả món đang hết để sau này thử câu hỏi tồn kho."
- duration: 16.536s
- transition_in: crossfade
- status: animated
- src: compositions/frames/07-file-mon.html
- type: demo
- persuasion: Real footage
- beat: verification
- blueprint: video-text-pivot
- focal: danh sách mười món
- roles: ô video = foreground subject · bộ đếm 1–10 = supporting · lưới = background
- sfx: click-soft@3.0, pop@4.7

Orchestrator tự dựng, clip `assets/rec/f07.mp4`.

## Frame 8 — Mở file chính sách

- scene: Bản quay thật: `less data/chinh-sach.md`, bốn mục lần lượt được khoanh.
- voiceover: "Tiếp theo là file chính sách, đủ bốn mục: giờ mở cửa, giao hàng, đổi trả và thanh toán, có cả chi tiết như miễn phí giao cho đơn từ một trăm năm mươi nghìn đồng. Nhớ rằng mọi con số ở đây do AI tự nghĩ ra cho tiệm tưởng tượng. Làm cho tiệm thật thì các bạn phải thay bằng số thật của tiệm."
- duration: 17.293s
- transition_in: crossfade
- status: animated
- src: compositions/frames/08-file-chinh-sach.html
- type: demo
- persuasion: Real footage
- beat: verification
- blueprint: video-text-pivot
- focal: bốn mục chính sách
- roles: ô video = foreground subject · lưới = background
- sfx: pop@3.0, pop@7.8

Orchestrator tự dựng, clip `assets/rec/f08.mp4`.

## Frame 9 — Tự chạy lại

- scene: Bản quay thật: gõ `python3 dem_token.py data/chinh-sach.md`, output hiện, dòng ~402 và ~$5.71 được khoanh.
- voiceover: "Bước kiểm cuối là tự chạy lại script bằng tay. Mình gõ python ba, tên script, rồi tên file chính sách. Kết quả vẫn là bốn trăm linh hai token và năm đô bảy mươi mốt cho một nghìn lượt, khớp với lời máy báo. Giờ con số này là thứ mình tận mắt thấy, không còn là lời kể."
- duration: 16.039s
- transition_in: crossfade
- status: animated
- src: compositions/frames/09-chay-lai.html
- type: evidence
- persuasion: Real footage
- beat: verification
- blueprint: video-text-pivot
- focal: output của script
- roles: ô video = foreground subject · khung khoanh = supporting · lưới = background
- sfx: key-press@3.2, pop@7.4, pop@9.2, chime@11.3

Orchestrator tự dựng, clip `assets/rec/f09.mp4`.

## Frame 10 — Lần chạy thứ hai

- scene: Bản quay thật lần hai trong thư mục mới: tên món khác, rồi bản tóm tắt có ~432 token được khoanh.
- voiceover: "Còn một chuyện thú vị. Mình dán đúng lệnh đó vào một thư mục mới, và lần này nó viết ra bộ file khác: tên món khác, giá khác, ước lượng bốn trăm ba mươi hai token. AI không chép lại bài cũ mà mỗi lần viết mới, nên bản nào vừa ý thì các bạn lưu lại ngay."
- duration: 16.222s
- transition_in: crossfade
- status: animated
- src: compositions/frames/10-lan-hai.html
- type: twist
- persuasion: Real footage
- beat: insight
- blueprint: video-text-pivot
- focal: dòng 432 token
- roles: ô video = foreground subject · khung khoanh = supporting · lưới = background
- sfx: whoosh-short@1.8, pop@8.5

Orchestrator tự dựng, clip `assets/rec/f10.mp4`.

## Frame 11 — Ba bước kiểm

- scene: Ba thẻ bước xếp ngang hiện lần lượt: 1 "Giao việc rõ ràng", 2 "Mở file đọc lại", 3 "Tự chạy lại để thấy số", mỗi thẻ có dấu đạt SVG. Rồi con số "~402 token" lớn với nhãn "ước lượng" và dấu hỏi, chip nhá "Chương 4: đếm bằng công cụ thật".
- voiceover: "Vậy là các bạn đã đi đủ ba bước: giao việc rõ ràng, mở file ra đọc lại, và tự chạy lại để thấy số. Nhưng bốn trăm linh hai token kia chỉ là con số ước lượng, nên chương sau mình đếm lại bằng công cụ thật xem lệch bao nhiêu."
- duration: 14.08s
- transition_in: blur-crossfade
- status: animated
- src: compositions/frames/11-ba-buoc.html
- type: recap-bridge
- persuasion: Checklist + open loop
- beat: bridge
- blueprint: grid-card-assemble
- focal: ba thẻ bước rồi con số 402
- roles: ba thẻ bước = foreground subject · số 402 = foreground · chip chương 4 = supporting · lưới = background
- sfx: pop@2.8, pop@4.2, pop@5.7, whoosh-short@7.3, ping@11.0

Adapt: grid 3 thẻ ngang ở nửa trên (y 160–470, mỗi thẻ rộng ~520, khoảng cách 50), sau đó nửa dưới là dải "402".

Scene 1 (0–2.7s): vỏ ba thẻ hiện mờ 35% lúc 0.12 với số 1, 2, 3; tiêu đề nhỏ "ba bước kiểm" 0.5.
Scene 2 (2.7–7.2s): thẻ 1 sáng + chữ "Giao việc rõ ràng" + dấu đạt lúc 2.78; thẻ 2 "Mở file đọc lại" 4.17; thẻ 3 "Tự chạy lại để thấy số" 5.66.
Scene 3 (7.2–10.6s): ba thẻ thu nhỏ lên trên (giữ trong y ≥ 120), dải dưới hiện "~402 token" mono lớn lúc 7.56, chip "ước lượng" 9.96 kèm dấu hỏi.
Scene 4 (10.6–14.08s): chip "Chương 4 · đếm bằng công cụ thật" trượt vào 10.82, viền xanh nét đứt quanh 402 lúc 12.67 ("công cụ thật"). Camera đẩy 3%.
