import { describe, expect, test } from "vitest";
import { durationsToSync } from "./voice-lines.js";
import type { VoiceEntry } from "./lib.js";

const v = (frame: number, d: number): VoiceEntry => ({ frame, path: `assets/voice/0${frame}.mp3`, duration_s: d, words: [] });

describe("durationsToSync", () => {
  const voices = [v(1, 3.2), v(2, 8.1), v(3, 7.4)];

  test("đọc cả bài thì đồng bộ mọi khung", () => {
    expect([...durationsToSync(voices).entries()]).toEqual([
      [1, 3.2],
      [2, 8.1],
      [3, 7.4],
    ]);
  });

  test("đọc lại vài dòng thì CHỈ đổi duration của các dòng đó", () => {
    // Khung 1 đã được kéo lên 4,5 giây cho thẻ mở, khung cuối đã cộng đuôi tay.
    // Đọc lại dòng 2 mà ghi đè cả hai là lỗi đã gặp thật.
    expect([...durationsToSync(voices, [2]).entries()]).toEqual([[2, 8.1]]);
  });
});
