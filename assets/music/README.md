# Thư viện nhạc nền

`npm run video:music -- <dir>` lấy bài từ thư mục này. Mặc định là `background.mp3`. Chọn bài khác
bằng dòng `music_file: ten-bai.mp3` trong khối `---` đầu STORYBOARD.md. Chỉ ghi tên file, không ghi
đường dẫn. Nhạc ngắn hơn video thì tự lặp, 2 giây cuối tắt dần.

| File | Nguồn | Giấy phép |
|---|---|---|
| `background.mp3` | YouTube, https://www.youtube.com/watch?v=4hVVsVjgTkU | **Chưa kiểm.** Kiểm trên YouTube Audio Library trước khi đăng video kiếm tiền |
| `background-cu.mp3` | bản cũ của `background.mp3` | như trên |

Thêm bài mới: đặt file mp3 vào đây, ghi thêm một dòng vào bảng trên kèm nguồn và giấy phép.

## Cách dùng

### Option A: Auto-download từ YouTube Audio Library (recommended)

```bash
./download-music.sh
```

Sẽ tải track từ link YouTube bạn đã chọn:
https://www.youtube.com/watch?v=4hVVsVjgTkU

→ Output: `background.mp3` (cùng folder)

### Option B: Dùng nhạc của riêng bạn

Đặt file MP3 (license OK cho commercial) vào folder này, đổi tên thành `background.mp3`.

### Option C: Đổi sang track khác từ YouTube Audio Library

```bash
./download-music.sh "https://www.youtube.com/watch?v=<VIDEO_ID>"
```

## Yêu cầu license
- ✓ YouTube Audio Library tracks (free, no copyright)
- ✓ Pixabay Music (CC0)
- ✓ Tracks bạn đã mua license
- ✗ Tránh: bản nhạc thương mại không license rõ ràng

## Âm lượng

`video:music` ghi nhạc vào `audio_meta.json` với âm lượng 0,14. `video:build` trộn nhạc dưới giọng.
