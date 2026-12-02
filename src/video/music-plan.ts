/**
 * Chọn bài nhạc nền từ thư viện và tính độ dài. Phép tính thuần, chỉ đọc tên file.
 *
 * Nhạc lấy từ thư viện `assets/music/` của repo, không sinh qua API. Hai dòng trong STORYBOARD.md:
 *   music_file:   tên bài trong thư viện, mặc định background.mp3
 *   music_length: độ dài tính bằng giây, mặc định tổng giọng cộng 4 giây
 * Bài ngắn hơn video thì lặp lại, cuối bài fade 2 giây.
 */

import { existsSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { REPO_ROOT } from "./lib.js";

export const MUSIC_LIBRARY = join(REPO_ROOT, "assets", "music");
export const DEFAULT_TRACK = "background.mp3";
export const MUSIC_FADE_SEC = 2;
/** Dòng storyboard của bản sinh nhạc bằng API cũ, nay không còn tác dụng. */
const RETIRED_KEYS = ["music_prompt"] as const;

export interface MusicPlan {
  track: string;
  lengthSec: number;
  /** Dòng storyboard không còn tác dụng, để báo người dùng. */
  ignored: string[];
}

const field = (sb: string, key: string) => sb.match(new RegExp(`^${key}:\\s*(.+)$`, "m"))?.[1]?.trim();

export function musicPlan(storyboard: string, voiceTotalSec: number, library = MUSIC_LIBRARY): MusicPlan {
  const name = field(storyboard, "music_file") ?? DEFAULT_TRACK;
  if (basename(name) !== name) {
    throw new Error(`music_file chỉ nhận tên file trong ${library}, nhận "${name}"`);
  }
  const track = join(library, name);
  if (!existsSync(track)) {
    const have = existsSync(library) ? readdirSync(library).filter((f) => /\.(mp3|wav|m4a)$/i.test(f)).sort() : [];
    throw new Error(`không có bài "${name}" trong ${library}. Đang có: ${have.join(", ") || "(trống)"}`);
  }
  const own = Number(field(storyboard, "music_length"));
  return {
    track,
    lengthSec: Math.round((own > 0 ? own : voiceTotalSec + 4) * 1000) / 1000,
    ignored: RETIRED_KEYS.filter((k) => field(storyboard, k) !== undefined),
  };
}

/** Bộ lọc ffmpeg cho đuôi bài: fade MUSIC_FADE_SEC giây, không bao giờ bắt đầu trước giây 0. */
export function musicFilter(lengthSec: number): string {
  const d = Math.min(MUSIC_FADE_SEC, lengthSec);
  return `afade=t=out:st=${Math.max(0, lengthSec - d)}:d=${d}`;
}
