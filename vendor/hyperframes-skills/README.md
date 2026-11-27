# Bản chép skill HyperFrames dùng cho pipeline

Ba thư mục này chép nguyên từ bộ skill HyperFrames (HeyGen, https://github.com/heygen-com/hyperframes),
giấy phép Apache-2.0, văn bản ở `LICENSE-Apache-2.0.txt`.

| Thư mục | Pipeline dùng gì |
|---|---|
| `faceless-explainer/scripts/` | `frame-packets.mjs`, `captions.mjs`, `assemble-index.mjs`, `transitions.mjs` (video:packets, video:build) |
| `faceless-explainer/sub-agents/` | hợp đồng người dựng khung, nhét vào `_role.md` |
| `hyperframes-animation/` | blueprint và rule mà gói việc trích dẫn |
| `hyperframes/references/` | phần lõi của hợp đồng người dựng khung |

Vì sao chép: tháng 11/2026 upstream đã thôi phát hành `faceless-explainer` và `hyperframes-animation`.
`npx hyperframes skills update faceless-explainer` không còn cài được hai skill này nữa, kể cả với CLI bản cũ.

Thay đổi so với bản gốc: bỏ các file `*.test.mjs`, đổi `SKILL.md` thành `SKILL.upstream.md` để công cụ
AI không nhận nhầm hai thư mục này là skill riêng. Nội dung còn lại giữ nguyên.

Muốn dùng bản khác thì đặt `HF_SKILLS_DIR` trỏ tới thư mục chứa `faceless-explainer` và `hyperframes-animation`.
