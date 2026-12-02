# Giọng OmniVoice: luật đọc và bẫy đã gặp

Giọng đọc mặc định là giọng Nhật Phong, OmniVoice clone từ `voices/nhat-phong/`. Quy trình chốt
ngày 27/11/2026, sau hai vòng bản xuất bị chê "hụt" và "cà lăm". Mỗi luật dưới đây có gốc từ một
lỗi thật.

Cột "Ai lo" cho biết luật nào code đã tự làm, luật nào người làm video vẫn phải tự giữ.

## Mười hai điều đã chốt

| # | Điều phải làm | Ai lo | Ngày chốt |
|---|---|---|---|
| 1 | Agent đọc là "Ây jần". Không dùng "Ây-gent", vì bị đọc thành "ờ gen" | `doc-viet.ts` | 26/11 |
| 2 | Bio đọc là "bai ô" | `doc-viet.ts` | 25/11 |
| 3 | Chỉ đổi chữ đưa vào model. Kịch bản gốc giữ nguyên | `doc-viet.ts` | 25/11 |
| 4 | Không nuốt chữ. Đọc nhiều câu một lần là mất cả cụm, nên sinh từng câu | `splitSentences` | 25/11 |
| 5 | Không "hụt". File gốc nuốt chữ, hoặc bản dựng tăng tốc giọng, đều gây hụt | chọn bản, không atempo | 26/11 |
| 6 | Không "cà lăm", tức không có chỗ ngắt hơi giữa câu. Phải nghe bằng CTC | `cham.py`, lệnh `check` | 27/11 |
| 7 | Không bỏ tên trong chuỗi tên thương hiệu như "Gemini, ChatGPT hay Claude" | `splitSentences` | 27/11 |
| 8 | Sửa luôn lỗi cố hữu ở mọi lượt: nuốt chữ, đọc méo chữ tiếng Anh, ngắt sai chỗ | máy báo, người xử lý | 26/11 |
| 9 | Mỗi khung một file riêng | `NN.mp3` | 25/11 |
| 10 | Không tăng tốc giọng bằng atempo để vừa hình. Cần ngắn hơn thì cắt chữ | người dựng | 16/11 |
| 11 | Chỉ báo xong khi bản xuất đã được máy nghe lại, và nhờ người nghe bằng tai | lệnh `check`, người giao | 27/11 |
| 12 | Không tự sửa nội dung kịch bản. Chữ gây lặp âm thì báo kèm mốc giây | người làm video | 27/11 |

## Cách viết chữ đọc

`video:voice` tự đổi các chữ dưới đây trước khi đưa vào model. Lời trong `SCRIPT.md` giữ nguyên,
và Whisper chấm điểm bằng lời gốc.

| Trong SCRIPT | Đưa vào model |
|---|---|
| Agent, agents | Ây jần |
| Bio | bai ô |
| 130 | một trăm ba mươi |
| 100% | một trăm phần trăm |
| 24/11 | hai mươi bốn tháng mười một |
| MCP | em xi pi |
| ASML | ây ét em eo |
| EUV | I iu vi |
| CEO | xi i ô |
| evose.ai | Evose chấm ây ai |
| Anthropic (Claude) | Anthropic, Claude, |
| `[curious]` và các thẻ cảm xúc khác | bỏ hẳn, vì model đọc to chúng lên |

Ngoặc đơn đổi thành hai dấu phẩy chứ không thêm chữ nối. Chữ nối nào cũng có lúc làm đổi nghĩa
câu, ví dụ "giá (chưa VAT)".

**Chữ tiếng Anh còn đọc lệch, chưa có cách viết chốt:** lead, deal, Sales, Evose (ra "Evos"),
nháp, model (ra "Modo"), Qwen, GLM, eBPF. Gặp các chữ này, `video:voice` in cảnh báo. Đề xuất
cách phiên âm cho Mazino. Chỉ khi Mazino chốt mới ghi vào `<thư mục video>/phat-am.json`:

```json
{ "Qwen": "Quen", "GLM": "gi eo em" }
```

Bảng này áp trước bảng mặc định, nên dùng được cả để đổi cách đọc mặc định cho riêng một video.

**Tên người** không tự đổi được. Viết sẵn cách đọc vào `phat-am.json`, ví dụ
`{"Jensen Huang": "Jen sần Hoàng"}`.

**Viết tắt không có trong bảng** thì thêm vào `phat-am.json`. Thêm "của" khi model nuốt tên:
"CEO ASML" mất ASML, còn "CEO của ASML" thì đủ.

## Máy chấm một bản thế nào

Mỗi câu sinh 4 bản (đổi bằng `OMNIVOICE_VARIANTS`). Mỗi bản được chấm như sau, bản điểm cao nhất
được giữ. Code ở `scripts/omnivoice/cham.py`.

| Thành phần | Điểm |
|---|---|
| Số chữ Whisper nghe khớp lời gốc | +1 mỗi chữ |
| Có chữ "agent" nghe đúng | +0,5 |
| Mỗi cờ CTC (ngắt giữa câu từ 0,2 giây, âm tiết lặp) | -3 |
| Khoảng lặng trong câu dài hơn 700 ms | -2 |

Bản được chọn còn được cắt phần giữa của chỗ ngắt giữa câu, nối bằng crossfade 10 ms. Sau khi
xuất `NN.mp3`, CTC nghe lại một lần nữa. Kết quả ghi trong `NN.omnivoice.json`, trường `check`.
Rỗng là sạch.

## Bảy bẫy đã gặp

1. **Whisper không bắt được cà lăm.** Nó tự làm sạch chỗ vấp. Lỗi cà lăm thật là chỗ ngắt 0,2 tới
   0,6 giây giữa câu không có dấu phẩy. Chỉ CTC thấy, vì CTC giữ nguyên từng âm tiết.
2. **Có câu cả bảy bản đều ngắt cùng một chỗ.** Sinh lại không cứu được, nên máy cắt khoảng lặng
   đó. Vẫn còn thì báo Mazino kèm mốc giây.
3. **Whisper báo thiếu chữ phần lớn là nhiễu.** Agent nghe thành "Aiden", "Ethan", "ý dần". Claude
   nghe thành "Cloud". Đối chiếu bằng CTC trước khi coi là lỗi.
4. **Whisper bịa câu cuối trên đoạn lặng**, kiểu "Cảm ơn các bạn đã theo dõi". Chữ bịa có thời
   lượng gần bằng 0.
5. **Lặp âm do kịch bản**, không phải do giọng. Ví dụ "đang đăng", hay "AI Agent" đọc thành "ây ai
   ây jần". Báo kèm mốc giây và đề xuất đổi chữ. Không tự sửa.
6. **Giọng mẫu phát âm gi và tr lệch.** "lệch giọng" ra "lệch rộng", "tra cứu" ra "cha cứu" ở mọi
   bản. Đây là giới hạn của giọng mẫu. Sinh lại không sửa được.
7. **Người dựng video không được tăng tốc giọng.** Video sales agent bị chê "hụt" ở 1:10 vì bản
   dựng ép 160 giây tiếng vào 124 giây. Cần ngắn hơn thì cắt chữ.

## Giới hạn

- Chỉ đọc tiếng Việt. Lời tiếng Anh bị chặn từ đầu, vì model, Whisper và CTC đều là bản tiếng Việt.
- Chỉ chạy trên Mac Apple Silicon, vì Whisper đi qua mlx.
- Sinh một bản mất khoảng 20 giây. Video 60 giây mất khoảng 25 phút.
