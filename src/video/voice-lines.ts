/**
 * Duration nào được ghi lại vào STORYBOARD.md sau một lượt `video:voice`.
 *
 * File này chỉ có phép tính thuần, để test được mà không chạy model.
 */

import type { VoiceEntry } from "./lib.js";

/**
 * Khung nào được ghi lại duration: đúng các khung `--lines`, không thì các khung vừa đọc lại.
 * Khung không đọc lại giữ nguyên duration, vì có thể đã được chỉnh tay.
 */
export function framesToSync(requested: readonly number[] | undefined, stale: readonly number[]): number[] {
  return [...(requested ?? stale)];
}

/**
 * Đọc cả bài thì mọi khung. Đọc lại vài dòng thì CHỈ các dòng đó: khung khác có thể đã được
 * chỉnh tay (khung mở kéo lên 4 tới 5 giây, khung cuối cộng đuôi), ghi đè là mất chỉnh sửa.
 */
export function durationsToSync(voices: readonly VoiceEntry[], only?: readonly number[]): Map<number, number> {
  const pick = only ? voices.filter((v) => only.includes(v.frame)) : voices;
  return new Map(pick.map((v) => [v.frame, v.duration_s]));
}
