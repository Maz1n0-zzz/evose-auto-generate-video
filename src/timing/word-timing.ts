/**
 * Gọt quãng lặng dài trong file giọng.
 *
 * Mốc từng chữ không còn tính ở đây: OmniVoice không trả mốc ký tự, nên mốc chữ lấy từ
 * Whisper chạy trên chính file đã gọt (xem tts/omnivoice-align.ts).
 *
 * File này chỉ có phép tính thuần, không đụng file hay ffmpeg.
 */

/** Một đoạn bị gọt khỏi file giọng: bắt đầu ở `at` (giây, bản gốc), dài `len`. */
export interface Cut {
  at: number;
  len: number;
}

/**
 * Quãng lặng dài hơn `maxPause` thì gọt phần giữa, chỉ giữ `maxPause`.
 *
 * Lấy từ cách GitDiagram cắt bản dọc: mọi quãng nghỉ trên 0.3 giây thu về
 * 0.3 giây, giữ nửa đầu và nửa cuối để hơi thở vẫn tự nhiên. Chữ không bao
 * giờ bị tua nhanh, chỉ khoảng lặng bị rút ngắn.
 *
 * `silences` là các quãng [start, end] do ffmpeg silencedetect báo. Quãng
 * chạm hai đầu file bị bỏ qua — đầu và đuôi đã được gọt ở bước cắt cảnh.
 */
export function planCuts(
  silences: readonly [number, number][],
  durationSec: number,
  maxPause = 0.3,
  edge = 0.05,
): Cut[] {
  const cuts: Cut[] = [];
  for (const [a, b] of silences) {
    if (a <= edge || b >= durationSec - edge) continue;
    const len = b - a - maxPause;
    if (len <= 0.02) continue;
    cuts.push({ at: a + maxPause / 2, len });
  }
  return cuts;
}
