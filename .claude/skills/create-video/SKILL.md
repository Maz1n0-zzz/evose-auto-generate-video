---
name: create-video
description: Tạo video tin tức 9:16 cho Evose từ URL bài báo hoặc file .txt tiếng Việt. Một composition HyperFrames duy nhất, có chuyển cảnh, hình bám từng chữ lời đọc, giọng Nhật Phong (OmniVoice chạy trên máy), SFX và nhạc nền, agent chấm độc lập. Trigger khi user muốn tạo video, làm short news, "/create-video <url>", "làm video từ bài này". Output: output/<slug>-<ngày>/renders/final.mp4, đăng được ngay (đã có logo Evose, phụ đề, nhạc).
---

# Tạo video Evose

Đây là quy trình DUY NHẤT để làm video trong repo này. Pipeline template cũ
(`npm run pipeline`, `templates/evose-*`) đã bị xoá ngày 30/09/2026.

Mẫu đã duyệt để tham khảo cách viết: `docs/vi-du-video/ai-my-canh-tranh-gia/`
(SCRIPT.md, STORYBOARD.md, 11 khung HTML, contact sheet).

Việc của Claude: viết lời, viết storyboard, điền khung mở/kết, giao worker dựng
khung, đọc kết quả chấm. Việc của máy: các lệnh `npm run video:*`.

## Kiểm máy trước khi bắt đầu (một lần mỗi phiên)

```bash
node --version            # >= 20
ffmpeg -version | head -1
ls ~/.claude/skills/faceless-explainer/scripts/frame-packets.mjs
bash scripts/omnivoice/setup.sh --check   # giọng đọc: venv, 5 model, giọng mẫu
```

Thiếu skill HyperFrames thì chạy `npx hyperframes skills update faceless-explainer`
rồi báo user khởi động lại Claude Code. Phép kiểm giọng đọc báo thiếu thì nhờ user chạy
`bash scripts/omnivoice/setup.sh` (tải khoảng 7 GB, chỉ lần đầu). Không cần khoá API nào.
Claude KHÔNG đọc/ghi `.env*`.

## Hồ sơ thương hiệu (chọn trước Bước 1)

Mặc định là Evose. Thương hiệu khác thì chạy thêm một lệnh sau `video:new`:

```bash
npm run video:brand -- <tên-brand> $DIR     # brand có sẵn: ls brands/
```

Lệnh đó chép luật, hợp đồng bố cục, lớp phủ, phụ đề, font và logo của thương hiệu vào
thư mục video, sinh `brand/fonts.css`, và bỏ font của template không thuộc bộ đó.

| | Evose (mặc định) | WTC | DecodeFX |
|---|---|---|---|
| Ngôn ngữ | tiếng Việt | **tiếng Anh** (`lang: en` ở frontmatter STORYBOARD) | tiếng Việt (`lang: vi`) |
| Độ dài | 250–300 chữ, 9–12 khung, 80–90 giây | **60–70 chữ, 6–8 khung, 28–32 giây** | 60–80 giây, số chữ phải đo lại vì giọng mới chưa ai đo |
| Khung mở / kết | `template/brand/` | `brands/wtc/brand/` (lệnh trên đã chép sẵn vào `$DIR/brand/`) | `brands/decodefx/brand/` |
| Câu kết bắt buộc | "Truy cập evose.ai để tạo ra trợ lý AI của riêng bạn." | khung kết WTC đã in sẵn CTA, miễn trừ và handle — **không viết câu kết vào lời đọc** | khung kết đã in sẵn CTA và bảng giấy phép, **không viết câu kết vào lời đọc** |
| Chữ trên khung | tiếng Việt | tiếng Anh, in hoa | tiếng Việt, không in hoa toàn bộ ở phụ đề |
| Số trong lời đọc | viết ra chữ | giữ chữ số, trừ giá tiền: "sixty-eight thousand" thay cho "$68,000" | giữ chữ số cho spread và đòn bẩy |

**Luật riêng của WTC** nằm ở `brands/wtc/brand/rules.md`, đọc trước khi viết storyboard.
**Luật riêng của DecodeFX** nằm ở `brands/decodefx/brand/rules.md` và `brands/decodefx/README.md`.
Ba điều cấm riêng: chỉ sáu nhóm số được phép dùng, không logo bên thứ ba dù website có bày
logo đối tác, và không tự thêm câu cảnh báo rủi ro vì Mazino đã chốt không đưa vào.
Hai điều cấm không có ở Evose: không tô vàng vào thân nến hay vùng giá,
và không cam kết lợi nhuận.

**Tốc độ đọc đo thật, đừng ước.** Giọng tiếng Anh `HNLnm2dLXPBSK0FmAPS0` ở speed 1.06
chạy **2,2 chữ mỗi giây**, không phải 3,1 như tiếng Việt. Đo ngày 02/10/2026: 97 chữ ra
43,5 giây. Muốn 30 giây thì viết khoảng 65 chữ. Đổi giọng thì đo lại bằng một video rồi
sửa con số này, đừng nhân nhẩm.

**Hồ sơ short 30 giây** đổi ba chỗ so với bảng ở Bước 2:
mục 8 thành 60–70 chữ / 6–8 khung / mỗi khung 1 câu / khoảng 30 giây;
mục 6 bỏ (khung kết WTC tự lo CTA);
mục 5 giữ nguyên.

## Hồ sơ bài giảng dài (series YouTube 16:9)

Dùng khi làm video YouTube ngang dài 12 tới 18 phút, ví dụ series "Trở thành AI Engineer từ
con số không" (`docs/series-ai-engineer/GIAO-TRINH.md`). Một tập không dựng trong một lượt.
Mỗi chương dài 2 tới 3 phút là một lượt `/create-video` bình thường, đi đủ Bước 1 tới Bước 9.
Xong đủ chương thì nối lại bằng `video:join`.

Bản làm lại từ 22/11/2026: video là người dạy, xưng "mình", gọi "các bạn". Lời đọc không trích
repo hay PDF soạn bài. Khuôn sáu chương cố định, chương 3 quay màn hình thật, chương 5 cho dev.
Mỗi chương tối thiểu ba minh hoạ thật, không dùng hình do AI tạo. Luật đủ ở mục "Vai người dạy"
và "Minh hoạ thật" của `brands/ai-engineer/brand/rules.md`. Brief chương ở `output/series-brief-v2/`.

Khác quy trình tin tức ở bảy chỗ:

1. **Lắp hồ sơ** ngay sau `video:new`: `npm run video:brand -- ai-engineer $DIR`.
   Luật đầy đủ ở `brands/ai-engineer/brand/rules.md` và `brands/ai-engineer/README.md`.
2. **Frontmatter STORYBOARD** ghi `format: 1920x1080` và `lang: vi`. Thêm `title:` để
   `video:join` lấy làm tên chương. Vùng an toàn là y 120 tới 860, x 130 tới 1790.
   Dải phụ đề y 900 tới 1080, logo Evose góc trên phải.
3. **Độ dài chương** nhắm 2 phút 30 tới 2 phút 50, tức khoảng 540 tới 600 chữ, 11 tới 13 khung,
   mỗi khung 2 tới 3 câu, khoảng 50 chữ. Tốc độ đo thật trên sáu chương của một tập 17 phút,
   giọng bài giảng ở speed 1.06, dao động từ 3,37 tới 3,7 chữ mỗi giây. Ở mức chậm nhất, 600 chữ
   ra khoảng 2 phút 58, nên chương giọng chậm thì giữ quanh 570 chữ. Các số này đo trên giọng ElevenLabs cũ, giọng Nhật Phong chưa đo. Đổi giọng hay đổi speed thì đo lại. Được dùng thuật ngữ, nhưng lần đầu nhắc phải giải
   thích bằng tiếng Việt đời thường. Số vẫn viết ra chữ. Không thẻ cảm xúc.
4. **Khung mở và kết** lấy từ `$DIR/brand/open.html` và `$DIR/brand/close.html` của hồ sơ.
   Khung mở có chỗ chừa `__EPISODE__ __CHAPTER__ __HEADLINE__ __SUB__`. Khung kết chỉ dùng ở
   chương cuối của tập.
   - Khung mở dài 4 tới 5 giây, đúng một câu lời đọc ngắn. Khung vẽ xong trước giây 0,3.
   - Không mở chương bằng câu nhắc lại "Chương trước…".
   - Chỉ cuối chương được có một câu nhá chương sau. Chương đầu giữ câu nhá, chương cuối
     thay bằng câu kêu gọi ở mục 5.
5. **Câu "Truy cập evose.ai để tạo ra trợ lý AI của riêng bạn."** chỉ có ở khung cuối của
   chương cuối mỗi tập. Mục 6 của Bước 2 không áp cho các chương khác. Chương giữa kết bằng
   câu bắc cầu sang chương sau.
6. **Chiếu code** bằng khung có sẵn `brands/ai-engineer/brand/code.html`, Claude tự điền, không
   giao worker. Tối đa 14 dòng, code chép từ nguồn thật, phải escape `& < >`. Số dòng hiện
   trên khung lấy đúng số dòng trong file nguồn, điền qua chỗ chừa ghi ở README của hồ sơ.
   Cách điền ở README
   của hồ sơ. Output trên khung phải chép từ một lần chạy thật.
7. **Không chạy `video:music` cho chương.** Chương không có nhạc thì `audio_meta.json` giữ
   `bgm: null` và `video:build` vẫn dựng bình thường. Nhạc nền trải một lần cho cả tập lúc nối.

Nối các chương thành một tập:

```bash
npm run video:join -- output/tap-06 <dir chương 1> <dir chương 2> ... \
  --music <file nhạc> --title "Mở bằng sự việc" --title "Vấn đề" ...
```

- Đầu vào là `renders/final.mp4` của từng chương. Lệnh đo từng file bằng ffprobe. Lệch khổ,
  fps, codec, tần số lấy mẫu hay số kênh thì dừng và nêu tên chương lệch.
- Một lượt `video:join` giao hai thứ:
  1. Cả tập liền một file, mặc định `output/tap-06/tap.mp4` (đổi tên bằng `--out`).
  2. Xuất thêm từng chương thành video riêng, để đăng lẻ từng chương.
     Mặc định lệnh xuất thêm `chuong-NN-<slug>.mp4` cho từng chương và file `chuong.txt` liệt kê tên. Tắt bằng `--no-split`. Nhạc nền mặc định 0,18, cắt 4 giây đuôi nhạc bằng `--music-trim-tail`, cả tập và từng chương chuẩn hoá về -14 LUFS.
- Cách nối, âm lượng nhạc, tên file từng chương và cờ bật tắt phần tách chương đọc ở phần
  ghi chú đầu file `src/video/join.ts`. Đừng chép số từ đây, số ở đó mới là số đang chạy.
- `--music` trải một bản nhạc dưới cả tập. Bỏ `--music` thì tập không có nhạc nền.
- Ghi `output/tap-06/chapters.txt` theo định dạng mốc chương YouTube, dòng đầu `00:00`. Dán
  nguyên vào mô tả video. YouTube chỉ hiện mốc khi có từ 3 chương, mỗi chương từ 10 giây.
  Lệnh in cảnh báo nếu tập không đạt.
- Bỏ `--title` thì tên chương lấy `title:` trong STORYBOARD, không có thì lấy tên thư mục.

**Chi phí:** chưa đo. Ước theo tỉ lệ từ con số 1,5 tới 2 triệu token cho 80 tới 90 giây, một
chương 2 tới 3 phút vào khoảng 3 tới 5 triệu token, một tập 6 chương khoảng 20 tới 30 triệu
token. Dựng một chương thật rồi đo lại trước khi chốt cả series.

**Chưa kiểm:** phụ đề khổ ngang trên nền sáng chưa render thật lần nào. Mốc hình đứng yên 17%
chỉ hiệu chuẩn cho khổ dọc, nên số đo của chương chỉ để tham khảo.

## Bước 1 — Lấy nội dung, tạo thư mục

- **URL** → `WebFetch` lấy title, nội dung chính 500–1500 từ, domain. Lỗi (paywall,
  chặn bot) thì bảo user lưu bài vào `.txt` rồi gọi lại. Dừng.
- **File .txt** → dòng đầu là tựa, còn lại là nội dung.

```bash
DIR=$(npm run -s video:new -- "<tựa bài>")
```

Nguồn là URL thì chụp hai ảnh bài gốc (dùng cho khung trích nguồn và khung lướt bài):

```bash
npm run -s capture -- --url "<url>" --out $DIR/assets/shot-news.png --mode news
npm run -s capture -- --url "<url>" --out $DIR/assets/shot-scroll.png --mode full
```

Chụp lỗi thì báo nguyên văn lỗi và hỏi user: chụp tay rồi làm tiếp, hay làm không có ảnh.

## Bước 2 — Viết SCRIPT.md

Định dạng (lời đọc THỤT LỀ 4 dấu cách, mỗi khung một mục):

```markdown
# SCRIPT — <slug>

**Speed:** 1.06

## Line 1 — Hook (Frame 1)

    [curious] Tháng sáu vừa rồi, một công ty ở San Francisco tắt hẳn mô hình AI của Mỹ... để chuyển sang hàng Trung Quốc.

## Line 11 — CTA (Frame 11)

**Pad:** 0.5

    [warm] Truy cập evose.ai để tạo ra trợ lý AI của riêng bạn.
```

**Luật lời đọc (bắt buộc):**

1. **Kể MỘT MẠCH.** Viết cả bài thành một đoạn liền, đọc thành tiếng thấy trôi rồi
   mới cắt thành khung. Mở bằng một khoảnh khắc cụ thể, không mở bằng câu hỏi chung
   chung. Bám một sợi chỉ, nối bằng "vì", "nên", "còn", "mà". Mỗi khung kết bằng
   thứ khung sau trả lời. Câu kết quay lại sợi chỉ ở câu mở.
2. **Dễ hiểu cho người lướt TikTok.** Câu ngắn, ít thuật ngữ. Tên công cụ kỹ thuật
   ít người biết thì thay bằng mô tả chức năng. Chỉ giữ tên hãng lớn.
3. **Không bịa số.** Mọi con số phải có trong bài gốc. Mỗi khung tối đa một con số.
4. **Số viết ra chữ** khi cách đọc không hiển nhiên: "GPT năm chấm năm", "gấp đôi". Số đếm,
   phần trăm và ngày tháng thì `video:voice` tự đổi. Không emoji, URL, ký hiệu `$ & → # + =`.
5. **Không thẻ cảm xúc** kiểu `[excited]`. OmniVoice đọc to chúng lên. Lệnh tự gỡ thẻ nhưng
   viết vào là thừa. Luật đọc tên riêng, chữ tiếng Anh và viết tắt ở
   `references/giong-omnivoice.md`, đọc trước khi viết lời.
6. **Khung cuối BẮT BUỘC** là đúng câu: "Truy cập evose.ai để tạo ra trợ lý AI của riêng bạn."
   Kèm `**Pad:** 0.5` để logo kết kịp hiện đủ.
7. **Cấm:** "Cảm ơn bạn đã theo dõi", "trong video này", "hãy cùng", "tóm lại", "có thể thấy".
8. **Độ dài:** 250–300 chữ, 9–12 khung, mỗi khung 1–2 câu, khoảng 80–90 giây.

## Bước 3 — Đọc giọng

```bash
npm run video:voice -- $DIR
```

Giọng Nhật Phong, OmniVoice chạy trên máy (mẫu ở `voices/nhat-phong/`). Mỗi câu sinh 4 bản,
Whisper và CTC nghe từng bản, lấy bản sạch nhất, rồi CTC nghe lại bản xuất. Video 60 giây
mất khoảng 25 phút, nên chạy nền. Luật đọc và bẫy: `references/giong-omnivoice.md`.

Ra `assets/voice/NN.mp3`, `NN.omnivoice.json`, `audio_meta.json`, và `.hyperframes/words.txt`,
là bảng `chữ@giây` của từng khung. **Đọc words.txt trước khi viết storyboard**: mọi mốc
Scene phải lấy từ đây. Khung đã đọc đúng lời hiện tại thì lệnh bỏ qua. Sửa lời trong
SCRIPT.md rồi chạy lại là chỉ khung đổi lời được đọc lại.

**Đọc phần báo cuối lệnh, xử lý trước khi sang bước 4:**

- `⚠ bản xuất còn chỗ vấp ở khung N`: chạy đúng lệnh `--lines` nó in ra. Vẫn vấp ở cùng
  chỗ thì báo user kèm mốc giây, vì nhiều khi lỗi nằm ở chữ trong kịch bản (lặp âm kiểu
  "đang đăng"). **Không tự sửa lời.**
- `⚠ chữ tiếng Anh model còn đọc lệch`: báo user, đề xuất cách phiên âm. Chỉ khi user chốt
  mới ghi vào `$DIR/phat-am.json` (dạng `{"Qwen": "Quen"}`) rồi đọc lại các khung đó.
- `Whisper báo thiếu` mà CTC sạch thường là Whisper nghe sai mặt chữ (Agent thành "Aiden").
  Đối chiếu trước khi coi là lỗi.
- **Không tăng tốc giọng (atempo) cho vừa hình.** Cần ngắn hơn thì cắt chữ trong SCRIPT.
- Máy nghe không thay được tai người. Khi giao video, nhắc user nghe lại giọng bằng tai.

## Bước 4 — Viết STORYBOARD.md

Theo đúng khuôn của `docs/vi-du-video/ai-my-canh-tranh-gia/STORYBOARD.md`:

1. **Frontmatter:** `format: 1080x1920`, `duration`, `message`, `arc: story-explainer`,
   `mode: autonomous`, `music:` (mood nhạc bằng tiếng Anh, không lời).
   Lời đọc không phải tiếng Việt thì thêm `lang: en` — thiếu nó, `video:build` tách
   cụm phụ đề bằng từ điển tiếng Việt và cắt sai chỗ.
2. **`## Video direction`** (trước Frame 1): palette Evose, type, vùng an toàn, luật
   không đứng yên, motion grammar, nhịp (khung nào chậm), danh sách cấm, "đồ vật
   xuyên suốt" nối các khung. Chép khung của mẫu rồi sửa phần riêng của bài.
3. **Mỗi khung `## Frame N — Tên`** với các dòng:
   - `scene`, `voiceover` (nguyên văn khung đó), `duration` (lệnh voice tự điền),
     `transition_in`, `status: outline`, `src: compositions/frames/NN-ten.html`,
     `type`, `persuasion`, `beat`, `focal`, `roles`.
   - `blueprint:` **chỉ ghi đúng id**, không thêm "(Adapt)". Id hợp lệ là tên file
     trong `ls ~/.claude/skills/hyperframes-animation/blueprints/` (bỏ `.md`).
     `blueprints-index.md` có nhắc cả id không có file, dùng id đó thì `video:packets` báo lỗi.
   - `sfx:` dạng `tên@giây`, vd `whoosh@0, pop@2.6, impact-bass-1@5.6`. Tên lấy từ
     `assets/sfx/manifest.json`. Tiếng rơi đúng lúc hình hiện, 3–7 tiếng mỗi khung.
   - `asset_candidates: assets/shot-news.png — <mô tả>` chỉ cho khung dùng ảnh bài gốc.
   - Rồi dòng Adapt (giữ gì, đổi gì) và các dòng `Scene N (a–b s): …` có **mốc giây
     thật lấy từ words.txt**, mỗi thứ hiện đúng lúc giọng nhắc tới nó.
4. **Luật storyboard (bắt buộc):** mỗi khung ít nhất 3 trạng thái hình khác hẳn nhau.
   Không quãng nào quá 1,5 giây đứng yên. Hình chính chiếm 40–60% khung. Không front-load.
5. **Chuyển cảnh:** Frame 1 là `cut`. Còn lại chọn 2–3 kiểu trong
   `crossfade | blur-crossfade | push-slide UP | zoom-through` và lặp lại.
   **Khổ ngang 16:9 cấm `push-slide UP`**: cú đẩy lên kéo nội dung khung sau đi qua dải logo
   ở mép trên và dải phụ đề ở đáy khung. Khổ ngang chỉ chọn trong
   `crossfade | blur-crossfade | zoom-through`.
6. **Frame 1 và khung cuối** là khung thương hiệu (bước 6), ghi `blueprint: logo-assemble-lockup`.
7. Không logo thật của hãng khác, chỉ chip chữ. Không bịa số ngoài lời đọc.

Sau khi viết, đăng một đoạn tóm tắt storyboard cho user (mỗi khung một dòng) rồi
làm tiếp, không dừng chờ.

## Bước 5 — Nhạc, SFX, gói việc

```bash
npm run video:music -- $DIR     # bài trong assets/music, đổi bài bằng music_file:
npm run video:sfx -- $DIR
npm run video:packets -- $DIR
```

## Bước 6 — Khung mở và khung kết (Claude tự làm, KHÔNG giao worker)

- `cp template/brand/open.html $DIR/compositions/frames/01-hook.html`, thay:
  `__ID__` = `01-hook` (trùng tên file), `__DURATION__` = duration Frame 1,
  `__HEADLINE__` (tựa, tối đa 24 ký tự: chữ 118px chỉ chứa khoảng 12–14 ký tự mỗi dòng, dài hơn là rớt xuống dòng ba), `__SUB__` (một câu tóm tắt),
  `__WHERE__` (nơi · thời điểm, chữ in hoa), `__FROM__` / `__TO__` (cái cũ bị gạch, cái mới),
  `__T_WHERE__ __T_FROM__ __T_STRIKE__ __T_TO__` = giây trong words.txt lúc giọng nhắc tới.
- `cp template/brand/close.html $DIR/compositions/frames/NN-ket.html`, thay `__ID__`
  và `__DURATION__`. Không sửa gì khác: đây là cảnh kết đã duyệt.
- Không áp camera hay hiệu ứng chung lên hai khung này.

## Bước 7 — Giao worker dựng các khung giữa

Một worker cho mỗi khung giữa, chạy song song (Agent tool, chạy nền). Prompt cho
mỗi worker, thay `<DIR>` và `<ID>`:

```
You are a HyperFrames frame worker. Read these files in full, in order, and follow them exactly:
1. <DIR>/.hyperframes/frame-packets/_role.md  (your contract)
2. <DIR>/.hyperframes/frame-packets/<ID>.md   (your frame)
3. <DIR>/.hyperframes/frame-packets/_dispatch.md  (video direction + Evose rules, binding)
4. <DIR>/frame.md  (look)
PROJECT_DIR: <DIR>. frame_id: <ID>. Output: compositions/frames/<ID>.html. Confirmed sketch: none.
Writing the file, after the self-check your rules require, is your terminal action. Reply with one line: path and size.
```

Chờ đủ file trên đĩa (không tin thông báo). Thiếu file nào thì giao lại đúng worker đó.

## Bước 8 — Ghép, kiểm, render

```bash
npm run video:build -- $DIR --no-render   # ghép + lint
npx hyperframes snapshot --at <3 mốc mỗi khung> --no-end --timeout 15000   # chạy trong $DIR
```

Xem ảnh chụp ở `$DIR/.hyperframes/artifacts/snapshots/<id>/`, mỗi lượt chụp một thư mục `<id>` riêng. Lỗi rõ (chữ bị cắt, đè nhau, ra ngoài vùng
y 290–1520) thì sửa hoặc giao lại worker kèm mô tả lỗi.

Khổ ngang 16:9 (hồ sơ `ai-engineer`) dùng bộ số khác, lấy từ
`brands/ai-engineer/brand/frame.md` và `rules.md`:

| Vùng | Toạ độ |
|---|---|
| Nội dung | y 120–860, x 130–1790 |
| Dải phụ đề | y 900–1080 |
| Logo Evose góc trên phải | x 1711–1856, y 44–80 |

Worker không tự chụp vì chưa có `index.html`. Bước chụp này là việc của Claude, chạy sau
`video:build --no-render`. Rồi:

```bash
npm run video:build -- $DIR
```

Ra `renders/final.mp4` (đã có logo Evose, phụ đề, nhạc. Khổ dọc dưới 50 MB, khổ ngang không có trần),
`renders/stillness.json`, `renders/contact-sheet.jpg`.

## Bước 9 — Chấm độc lập (bắt buộc, tối đa 2 vòng)

Giao một agent `general-purpose` chưa từng thấy quá trình dựng:

```
You are an independent, harsh critic of a Vietnamese 9:16 TikTok news explainer (brand Evose). Judge ONLY what is visible.
Video: <DIR>/renders/final.mp4. Frame boundaries (cumulative seconds): <liệt kê>. Stillness: <số trong stillness.json>.
Criteria in order: (1) picture changes a lot; (2) motion lands when the voice says it; (3) nothing broken: overlaps,
clipped or edge-cut text, empty dead areas, clipped Vietnamese diacritics, content under the logo header (y<270) or
social footer (y>1690); (4) opening/closing cards clean.
Extract frames with ffmpeg at 2 fps into a scratch dir, tile into sheets, LOOK at every sheet with Read, zoom where odd.
Output under 400 words: score 1-10 per criterion, then numbered defects with timestamp, frame, what is wrong,
one-line fix, each marked BLOCKER or MINOR.
```

Chương bài giảng 16:9 (hồ sơ `ai-engineer`) dùng bản sau thay cho bản trên:

```
You are an independent, harsh critic of one chapter of a Vietnamese 16:9 YouTube lecture (series "AI Engineer", brand Evose). Judge ONLY what is visible and audible.
Video: <DIR>/renders/final.mp4. Frame boundaries (cumulative seconds): <liệt kê>. Stillness: <số trong stillness.json>.
Source code: <đường dẫn file nguồn>. Real run output: <đường dẫn file stdout>.
Criteria in order: (1) code is legible on a phone held sideways: no line cut, font not tiny, highlighted line matches
what the voice says; (2) every code line and line number on screen matches the source file exactly, every output line
matches the real run output, no invented numbers; (3) captions (band y 900-1080) never overlap content, content stays
inside y 120-860 and x 130-1790, nothing under the logo (x 1711-1856, y 44-80); (4) nothing broken: overlaps, clipped
Vietnamese diacritics, half the frame empty while the voice is on it; (5) picture changes and motion lands on the voice;
(6) opening card clean, closing card only if this is the last chapter.
Extract frames with ffmpeg at 2 fps into a scratch dir, tile into sheets, LOOK at every sheet with Read, zoom where odd.
Output under 400 words: score 1-10 per criterion, then numbered defects with timestamp, frame, what is wrong,
one-line fix, each marked BLOCKER or MINOR.
```

Sửa mọi BLOCKER (giao lại worker của khung đó kèm đúng mô tả lỗi và mốc giây), build
lại, chấm lại. Sau vòng 2 còn BLOCKER thì dừng và báo user.

## Bước 10 — Báo kết quả

- Đường dẫn `renders/final.mp4`, độ dài, tỉ lệ hình đứng yên.
- Điểm chấm và các lỗi MINOR còn lại (để user quyết).
- Lệnh mở: `open <DIR>/renders/final.mp4`.

## Chi phí (nói thật với user khi được hỏi)

Mỗi video khoảng 1,5–2 triệu token Claude (10 worker + chấm) và 20–30 phút dựng, cộng khoảng
25 phút đọc giọng trên máy. Giọng và nhạc không tốn phí API. Sửa một khung chỉ tốn một worker.
