/**
 * Bản đọc riêng từng dòng, dùng khi đọc lại vài dòng (`video:voice --lines`).
 *
 * Đọc cả bài một lần ghi `assets/voice/_take.json` (mốc từng ký tự của cả bài). Đọc lại một
 * dòng thì file giọng của dòng đó đổi, nên mốc trong `_take.json` hết đúng cho dòng ấy. Mỗi dòng
 * đọc lại ghi thêm một file mốc riêng, và mọi lượt `video:voice` sau ưu tiên file riêng đó:
 *   NN.line.json        đọc lại bằng ElevenLabs
 *   NN.omnivoice.json   đọc lại bằng OmniVoice (đường tuỳ chọn, xem voice-omnivoice.ts)
 *
 * File này chỉ có phần tính thuần và đọc file, để test được mà không gọi API.
 */

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { stripAudioTags } from "../utils/audio-tags.js";
import type { VoiceEntry } from "./lib.js";

const pad2 = (n: number) => String(n).padStart(2, "0");

export interface LineRecord {
  provider: string;
  text: string;
  duration_s: number;
  words: { text: string; start: number; end: number }[];
}

export function lineRecordPath(voiceDir: string, frame: number): string {
  return join(voiceDir, `${pad2(frame)}.line.json`);
}

/** Bản đọc riêng của một dòng (ElevenLabs hoặc OmniVoice), không có thì null. */
export function readLineRecord(voiceDir: string, frame: number): LineRecord | null {
  for (const p of [lineRecordPath(voiceDir, frame), join(voiceDir, `${pad2(frame)}.omnivoice.json`)]) {
    if (existsSync(p)) return JSON.parse(readFileSync(p, "utf8")) as LineRecord;
  }
  return null;
}

/**
 * Duration nào được ghi lại vào STORYBOARD.md.
 *
 * Đọc cả bài thì mọi khung. Đọc lại vài dòng thì CHỈ các dòng đó: khung khác có thể đã được
 * chỉnh tay (khung mở kéo lên 4 tới 5 giây, khung cuối cộng đuôi), ghi đè là mất chỉnh sửa.
 */
export function durationsToSync(voices: readonly VoiceEntry[], only?: readonly number[]): Map<number, number> {
  const pick = only ? voices.filter((v) => only.includes(v.frame)) : voices;
  return new Map(pick.map((v) => [v.frame, v.duration_s]));
}

const norm = (s: string) => stripAudioTags(s).replace(/\s+/g, " ").trim();

/**
 * Dòng nào đã sửa lời trong SCRIPT.md mà vẫn đang dùng mốc của bản đọc chung cũ.
 *
 * Dùng mốc cũ cho lời mới là phụ đề và hình lệch chữ, không báo gì. Dòng có bản đọc riêng
 * (`hasRecord`) thì bỏ qua vì mốc của nó đi theo file riêng.
 */
export function staleTakeLines(
  lines: readonly { frame: number; text: string }[],
  take: { text: string; spans: readonly { id: string; lo: number; hi: number }[] },
  hasRecord: (frame: number) => boolean,
): number[] {
  return lines
    .filter((l) => !hasRecord(l.frame))
    .filter((l) => {
      const span = take.spans.find((s) => s.id === pad2(l.frame));
      return !span || norm(take.text.slice(span.lo, span.hi + 1)) !== norm(l.text);
    })
    .map((l) => l.frame);
}
