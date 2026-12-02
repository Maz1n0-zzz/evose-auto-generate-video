#!/usr/bin/env node
/**
 * `npm run video:music -- <dự án>` — nhạc nền từ thư viện evose-brand-kit/music.
 *
 * Bài và độ dài theo music_file và music_length trong STORYBOARD.md (xem music-plan.ts).
 * Bài ngắn hơn video thì lặp lại. Ghi assets/bgm/bgm.mp3 và gắn vào audio_meta.json
 * (âm lượng 0.14, nằm dưới giọng đọc). Đã có file thì bỏ qua, muốn làm lại thì xoá file.
 */

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { durationSec, projectDir, readAudioMeta, writeAudioMeta } from "./lib.js";
import { musicFilter, musicPlan } from "./music-plan.js";

const BGM_VOLUME = 0.14;

function ffmpeg(args: string[]): Promise<void> {
  return new Promise((res, rej) => {
    const p = spawn("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...args], { stdio: ["ignore", "ignore", "inherit"] });
    p.on("error", rej);
    p.on("close", (c) => (c === 0 ? res() : rej(new Error(`ffmpeg thoát mã ${c}`))));
  });
}

async function main(): Promise<void> {
  const dir = projectDir(process.argv[2], "Dùng: npm run video:music -- <thư mục dự án>");
  const out = join(dir, "assets", "bgm", "bgm.mp3");
  const meta = readAudioMeta(dir);
  const voiceTotal = meta.voices.reduce((a, v) => a + v.duration_s, 0);
  if (!voiceTotal) throw new Error("chưa có giọng đọc, chạy npm run video:voice trước");

  const sbPath = join(dir, "STORYBOARD.md");
  const plan = musicPlan(existsSync(sbPath) ? readFileSync(sbPath, "utf8") : "", voiceTotal);
  for (const k of plan.ignored) console.log(`⚠ STORYBOARD.md có ${k}: không còn tác dụng, nhạc lấy từ thư viện. Chọn bài bằng music_file:`);
  if (!existsSync(out)) {
    console.log(`… nhạc nền ${plan.lengthSec}s từ ${basename(plan.track)}`);
    mkdirSync(join(dir, "assets", "bgm"), { recursive: true });
    await ffmpeg([
      "-stream_loop", "-1", "-i", plan.track,
      "-t", String(plan.lengthSec),
      "-af", musicFilter(plan.lengthSec),
      "-c:a", "libmp3lame", "-b:a", "192k", "-ar", "44100", out,
    ]);
  } else {
    console.log("✓ đã có assets/bgm/bgm.mp3, không làm lại");
  }
  const dur = await durationSec(out);
  writeAudioMeta(dir, {
    ...readAudioMeta(dir),
    bgm: { path: "assets/bgm/bgm.mp3", volume: BGM_VOLUME, query: `thư viện: ${basename(plan.track)}`, duration_s: +dur.toFixed(3) },
    bgm_pending: false,
  });
  console.log(`✓ nhạc nền ${dur.toFixed(1)}s → audio_meta.json`);
}

main().catch((e) => {
  console.error(`✗ video:music: ${e instanceof Error ? e.message : e}`);
  process.exit(1);
});
