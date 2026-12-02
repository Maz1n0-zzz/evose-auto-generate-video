# AI Engineer: bộ nhận diện bài giảng dài

Hồ sơ cho series YouTube "Trở thành AI Engineer từ con số không". Video **NGANG 1920×1080**,
tiếng Việt, nhìn theo Evose: giấy sáng, lưới chấm, một màu nhấn mỗi cảnh.
Dựng ngày 17/11/2026. Bản làm lại từ 22/11/2026 theo `docs/series-ai-engineer/GIAO-TRINH.md`
và `docs/series-ai-engineer/KE-HOACH-LAM-LAI.md`. Lộ trình cũ `LO-TRINH-SERIES.md` chỉ còn để tra.

## Luật dạy từ bản làm lại

| Luật | Cụ thể |
|---|---|
| Người dạy | Video xưng "mình", gọi "các bạn". Evose chỉ ở đầu và cuối tập |
| Nguồn soạn bài | Repo và PDF chỉ để kiểm kiến thức. Lời đọc không nhắc "repo", "bài học này", "theo tài liệu", "tác giả" |
| Ghi công | Mô tả YouTube và một dòng nhỏ ở thẻ kết. Dòng MIT trên khung chỉ khi chiếu code repo ở chương 5 |
| Người xem | Chương 1 tới 4 và 6 cho người vibe code. Chương 5 cho dev |
| Minh hoạ | Tối thiểu ba minh hoạ thật mỗi chương. Không dùng hình do AI tạo. Ghi nguồn vào `SOURCES.md` |
| Video nhúng | y ≤ 880, x 130–1790 |

Chi tiết ở mục "Vai người dạy" và "Minh hoạ thật" của `brand/rules.md`.

## Khác bộ Evose mặc định ở đâu

| | Evose mặc định | AI Engineer |
|---|---|---|
| Khổ | dọc 1080×1920 | ngang 1920×1080 |
| Độ dài một lượt | 80 tới 90 giây | một chương 2 tới 3 phút |
| Lời đọc | cho người lướt TikTok, ít thuật ngữ | bài giảng, được dùng thuật ngữ nhưng phải giải thích lần đầu |
| Câu kêu gọi evose.ai | khung cuối mọi video | chỉ khung cuối của chương cuối mỗi tập |
| Logo | header và footer của lớp phủ dọc | một logo nhỏ góc trên phải |
| Code trên khung | không có | được chiếu, chép từ file thật. Code repo chỉ ở chương 5 |

Bộ `mazino` cũng là khổ ngang nhưng nền tối và tiếng Anh. Bộ này lấy cấu trúc của nó,
đổi sang bảng màu và giọng Evose.

## Có gì trong này

| Đường dẫn | Việc |
|---|---|
| `brand/rules.md` | Luật cứng cho mọi khung và luật lời đọc bài giảng. `video:packets` nhét vào `_dispatch.md`. |
| `brand/frame.md` | Hợp đồng bố cục và token màu. Worker đọc qua `<dir>/frame.md`, phụ đề lấy màu từ đây. |
| `brand/open.html` | Khung mở chương. Chỗ chừa xem bên dưới. |
| `brand/close.html` | Khung kết tập, chỉ thay `__ID__` và `__DURATION__`. Không có logo giữa khung. |
| `brand/code.html` | Khung chiếu code chạy từng dòng. Chép thẳng từ đây, xem mục bên dưới. |
| `brand/video-frame.html` | Khung chiếu một clip (b-roll, bản quay trình duyệt) kèm dòng nguồn. Chép thẳng từ đây, xem mục bên dưới. |
| `overlays/overlay-frame-ai-engineer.png` | Lớp phủ 1920×1080, chỉ có logo Evose ở x 1711–1856, y 44–80. |
| `overlays/overlay-frame-ai-engineer.html` | Bản gốc của lớp phủ, sửa rồi chụp lại. |
| `logo/` | Logo Evose navy, chép từ `evose-brand-kit/logos`. `video:brand` chép sang `assets/brand/`. |
| `fonts/` | Hanken Grotesk VF và JetBrains Mono, cùng bộ với `brands/mazino/fonts`. |

Không có `voice.json` và `caption-skin.html`. Giọng lấy từ `.env.local`, tức giọng tiếng Việt
mặc định. Phụ đề dùng skin mặc định, màu lấy từ `frame.md`.

Tốc độ đọc đo trên sáu chương của một tập 17 phút:

| Mức | Tốc độ |
|---|---|
| Chậm nhất | 3,37 chữ mỗi giây |
| Nhanh nhất | 3,7 chữ mỗi giây |

Một chương 2:30 tới 2:50 vì vậy cần khoảng 540 tới 600 chữ lời đọc, chia 11 tới 13 khung.
Ở mức chậm nhất, 600 chữ ra khoảng 2:58, nên chương giọng chậm thì giữ quanh 570 chữ.
Hai con số trên đo bằng giọng ElevenLabs cũ. Giọng Nhật Phong chưa đo, dựng một chương thật rồi sửa.

## Lắp vào một chương

```bash
DIR=$(npm run -s video:new -- "Tap 06 chuong 3 tu xay agent loop")
npm run video:brand -- ai-engineer "$DIR"
```

Rồi trong `STORYBOARD.md` đặt frontmatter `format: 1920x1080` và `lang: vi`.
Thiếu `format` thì `assemble-index.mjs` dựng khung dọc. Thiếu `lang` thì `video:build`
dừng, vì thư mục đã lắp brand bắt buộc khai ngôn ngữ.

Chương không có nhạc riêng. Đừng chạy `video:music` cho chương. Nhạc nền đặt một lần cho cả tập
lúc nối bằng `video:join`.

## Khung mở: chỗ chừa

Chép `brand/open.html` vào `compositions/frames/01-<tên>.html` rồi thay:

| Chỗ chừa | Giá trị | Giới hạn |
|---|---|---|
| `__ID__` | id khung, trùng tên file, vd `01-mo` | |
| `__DURATION__` | duration của Frame 1, giây | |
| `__EPISODE__` | nhãn tập, vd `TẬP 06` | khoảng 10 ký tự |
| `__CHAPTER__` | nhãn chương, vd `CHƯƠNG 3 / 6` | khoảng 14 ký tự |
| `__HEADLINE__` | tên chương | khoảng 40 ký tự, 2 dòng ở 96px |
| `__SUB__` | một câu tóm ý chương | khoảng 90 ký tự, 2 dòng ở 38px |

Tên series in sẵn ở cột phải. Mọi phần tử vào cùng lúc và vẽ xong trước giây 0,3, vì lời đọc
bắt đầu ngay giây 0. Bản cũ cho từng phần tử nối đuôi nhau tới giây 1,85, nên giây đầu tập chỉ
có thẻ TẬP trên nền trống. Ba cột xanh ở cột phải đã bỏ, vì chúng trông như biểu đồ cột không có số.
Sau khi vẽ xong, con trỏ nhấp nháy bằng `tl.set`, lưới trôi và camera đẩy 3%, nên khung không đứng yên.

### Khung mở trong một tập nối nhiều chương

- Khung mở mỗi chương dài 4 tới 5 giây, đúng một câu lời đọc ngắn.
- Không mở chương bằng câu nhắc lại "Chương trước…".
- Chỉ cuối chương được có một câu nhá chương sau. Chương đầu giữ câu nhá. Chương cuối thay
  câu nhá bằng câu kêu gọi evose.ai.

## Khung kết

Chép `brand/close.html` vào `compositions/frames/NN-ket.html`, thay `__ID__` và `__DURATION__`.
Khung kết chỉ có tên series và `evose.ai`, không có logo giữa khung. Logo Evose đã nằm ở góc trên
phải của lớp phủ suốt video, đặt thêm một logo lớn ở giữa là lặp hai lần trên cùng một hình.
Chỉ dùng ở chương cuối của tập, cùng khung có câu "Truy cập evose.ai để tạo ra trợ lý AI của riêng bạn."
Chương giữa tập kết bằng một khung nội dung có câu bắc cầu sang chương sau.

## Khung chiếu code

Khung 1920×1080 chiếu tối đa 14 dòng code. Từng dòng hiện ra theo kiểu gõ phím, dòng đang nói
tới có nền xanh nhạt và vạch trái màu nhấn, các dòng khác mờ còn 35%. Claude tự điền, không giao
worker. `video:brand` không chép file này, nên chép thẳng từ `brands/ai-engineer/brand/code.html`.

```bash
cp brands/ai-engineer/brand/code.html "$DIR/compositions/frames/05-code.html"
```

| Chỗ chừa | Giá trị |
|---|---|
| `__ID__` | id khung, trùng tên file, vd `05-code` |
| `__DURATION__` | duration của khung, giây |
| `__FILE__` | nhãn trên thanh tiêu đề, vd `agent_loop.py · run_agent` |
| `__NUM_A__` tới `__NUM_N__` | số dòng THẬT trong file nguồn của dòng code đó, vd `38` |
| `__LINE_A__` tới `__LINE_N__` | dòng code thứ 1 tới 14, đã escape |
| `__AT_A__` tới `__AT_N__` | giây bắt đầu gõ dòng đó, lấy từ `words.txt` |
| `__FOCUS__` | lịch tô sáng, các cặp `[thứ tự hàng trong khung 1 tới 14, giây]` cách nhau dấu phẩy. Không dùng số dòng của file nguồn |

Ví dụ lịch tô sáng: `[2,4.4],[5,7.2],[0,12]`. Từ giây 4,4 dòng 2 sáng, từ giây 7,2 dòng 5 sáng,
từ giây 12 bỏ tô và mọi dòng sáng đều. Một mục kéo dài tới mục kế tiếp. Dòng chưa gõ tới thì
lịch tô sáng không đụng vào nó.

**Số dòng phải khớp file nguồn.** Người học mở file ra dò theo số trên khung, nên đừng đánh lại
từ 1. Đoạn code có quãng bỏ qua thì cứ điền số thật, vd `38`, `39`, rồi `44`. Khung tự vẽ dấu ngắt
khi số nhảy cóc: dòng `44` lùi xuống 26px, phía trên có dấu ba chấm mờ ở cột số cùng một vạch đứt.
Không cần thêm thẻ nào, cũng không có chỗ chừa riêng cho dấu ngắt. Dấu ngắt hiện cùng lúc với dòng
phía dưới nó.

Mỗi dấu ngắt tốn thêm 26px. Đủ 14 dòng thì chỉ chứa được một dấu ngắt. Từ 13 dòng trở xuống thì
chứa được hai. Nhiều quãng hơn thì tách thành hai khung code.

**Dòng đầu luôn bắt đầu gõ trước giây 0,3**, kể cả khi `__AT_A__` muộn hơn. Lời đọc thường chạm tới
code sau một nhịp, để thẻ trắng tới lúc đó thì nhìn như khung hỏng. Các dòng sau giữ đúng mốc đã điền.

Chỗ chừa dùng chữ cái A tới N chứ không dùng số. `video:build` bắt chỗ chưa điền bằng mẫu
`__[A-Z_]+__`, mẫu đó không khớp chữ số.

**Ít hơn 14 dòng thì xoá trọn hàng** `<div class="cf-row" ...>...</div>` của các dòng thừa. Đừng
để trống chỗ chừa, `video:build` sẽ dừng vì còn chỗ chưa điền.

**Escape trước khi dán code vào.** Code nằm trong HTML, nên thay theo đúng thứ tự:

1. `&` thành `&amp;` (làm trước, nếu không bước sau bị escape hai lần)
2. `<` thành `&lt;`
3. `>` thành `&gt;`

Dấu nháy không cần escape vì code nằm trong thẻ, không nằm trong thuộc tính. Trong Python:
`html.escape(dong, quote=False)`. Thụt đầu dòng giữ nguyên bằng dấu cách, khung dùng
`white-space: pre`. Đổi tab thành dấu cách trước khi dán.

Code có tên viết hoa kẹp giữa hai cặp gạch dưới, như `__ALL__`, sẽ bị `video:build` tưởng là
chỗ chưa điền. Thay một dấu gạch dưới bằng `&#95;` để chữ hiện ra vẫn đúng.

**Giới hạn đo bằng ảnh chụp ngày 17/11/2026.** Chữ 28px, mỗi ký tự rộng 16,8px, nên một dòng chứa
khoảng 85 ký tự. Dòng dài hơn thì bị cắt ở mép thẻ, hãy xuống dòng như trong nguồn hoặc chọn
đoạn code khác. Đủ 14 dòng ở mức camera phóng 3% thì thẻ nằm trong y 133 tới 843, dưới logo và
trên dải phụ đề.

**Ligature đã tắt.** JetBrains Mono mặc định vẽ `>=` thành một ký hiệu duy nhất. Người học gõ lại
theo hình sẽ gõ sai, nên khung tắt `liga` và `calt`. Đã thấy lỗi này trên ảnh chụp đầu tiên.

**Chuyển động.** Lưới trôi chéo và camera đẩy 3% suốt khung, nên khung không bao giờ đứng yên dù
lời đọc dừng lâu ở một dòng. Mọi selector GSAP gắn với `[data-composition-id="__ID__"]`, hai khung
code trong cùng một video không kéo nhau chạy theo.

## Khung chiếu video

Khung 1920×1080 chiếu một clip trong ô 16:9 kèm nhãn ngắn phía trên và dòng nguồn phía dưới.
`video:brand` không chép file này, nên chép thẳng như khung code:

```bash
cp brands/ai-engineer/brand/video-frame.html "$DIR/compositions/frames/04-video.html"
```

| Chỗ chừa | Giá trị |
|---|---|
| `__ID__` | id khung, trùng tên file, vd `04-video` |
| `__DURATION__` | duration của khung, giây. Clip phải dài ít nhất bằng số này |
| `__CLIP__` | đường dẫn tương đối tới clip trong `assets/`, vd `assets/broll/server-room.mp4` |
| `__LABEL__` | nhãn chữ hoa màu nhấn phía trên ô, vd `MINH HOẠ`. Khoảng 40 ký tự |
| `__CREDIT__` | phần sau chữ "Nguồn: ", vd `Mixkit, Mixkit Free License`. Lấy từ `licence` và `author` của file `.source.json`. Khoảng 90 ký tự, dài hơn thì bị cắt bằng dấu ba chấm |

Toạ độ cố định, đo theo CSS của khung:

| Phần | Toạ độ |
|---|---|
| Nhãn | x 130, y 120–156 |
| Ô video | x 363–1557, y 172–844, cỡ 1194×672 |
| Dòng nguồn | y 852–878 |

Mọi thứ kết thúc trước y 880, nên khung **không có camera đẩy 3%**. Lưới vẫn trôi, còn clip tự
chuyển động. Ô video dùng `object-fit: cover`, nhưng nên đưa clip về đúng cỡ trước:

```bash
npm run video:stock -- <url> "$DIR/assets/broll/x.mp4" --box 363,172,1194,672 --start 2 --dur 6 \
  --licence "Mixkit Free License" --author "Mixkit"
```

Bản quay trình duyệt từ `video:record-browser` ra 1920×1080, ô sẽ thu nhỏ còn 62%. Chữ trang web
nhỏ đi tương ứng, nên phóng to trang trước khi quay nếu cần đọc được chữ.

Theo luật nhúng của HyperFrames: thẻ `<video>` không có `crossorigin`, không gọi `play()`, và
`data-start` chỉ đặt trên thẻ video, không đặt trên khối `.vf-box` bọc ngoài.

## Vùng an toàn, đo bằng máy

| Vùng | Toạ độ | Nguồn |
|---|---|---|
| Dải phụ đề | y 900–1080 | `captionBandFor(1080)` trong `src/video/lib.ts` |
| Logo lớp phủ | x 1711–1856, y 44–80 | bbox kênh alpha của PNG, đo bằng Pillow ngày 17/11/2026 |
| Nội dung | y 120–860, x 130–1790 | camera phóng 3% đẩy 860 xuống 869,6 và kéo 120 lên 107,4 |

## Dựng lại lớp phủ

```bash
cd brands/ai-engineer
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu \
  --hide-scrollbars --default-background-color=00000000 --window-size=1920,1080 \
  --screenshot="$PWD/overlays/overlay-frame-ai-engineer.png" \
  "file://$PWD/overlays/overlay-frame-ai-engineer.html"
```

Chrome ẩn có lúc không tự thoát. Chạy xong thì kiểm tiến trình và tắt bản còn sót.

## Chưa kiểm

- Phụ đề trên nền sáng khổ ngang chưa render thật lần nào.
  Lần dựng chương đầu tiên phải nhìn dải y 900–1080 trước khi làm tiếp.
- Mốc hình đứng yên 17% của `stillness.ts` chỉ hiệu chuẩn cho khổ dọc. Số đo khổ ngang
  chỉ để tham khảo.
