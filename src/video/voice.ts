#!/usr/bin/env node
/**
 * `npm run video:voice -- <dự án>` — đọc SCRIPT.md bằng OmniVoice, giọng Nhật Phong.
 *
 * Chạy trên máy, không gọi API trả tiền. Cài một lần: `bash scripts/omnivoice/setup.sh`.
 * Ghi:
 *   assets/voice/NN.mp3            giọng từng khung
 *   assets/voice/NN.omnivoice.json mốc từng chữ của khung đó
 *   audio_meta.json                voices[] kèm mốc từng chữ (giữ nguyên bgm/sfx đã có)
 *   .hyperframes/words.txt         bảng mốc chữ dễ đọc, dùng để viết Scene timing
 *   STORYBOARD.md                  dòng `- duration:` đổi thành độ dài giọng thật
 *
 * Khung đã đọc bằng OmniVoice với đúng lời hiện tại thì giữ nguyên, không đọc lại.
 * Đọc lại vài dòng (sau khi sửa lời, hoặc khi bản xuất bị báo vấp):
 *   npm run video:voice -- <dir> --lines 5,6
 */

import { config } from "dotenv";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT, syncDurations, projectDir, readAudioMeta, type VoiceEntry } from "./lib.js";
import { parseScript } from "./parse.js";
import { parseLineSelection } from "../tts/omnivoice-align.js";
import { omnivoiceSetup, staleOmniLines, voiceKey, voiceWithOmniVoice } from "./voice-omnivoice.js";
import { durationsToSync, framesToSync } from "./voice-lines.js";

// Biến tuỳ chọn OMNIVOICE_* (vd OMNIVOICE_HOME trỏ về bản cài sẵn) đặt được trong file env của repo.
config({ path: join(REPO_ROOT, ".env.local"), quiet: true });

function parseArgs(argv: readonly string[]): { dir?: string; lines?: number[] } {
  const out: { dir?: string; lines?: number[] } = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--lines" || a.startsWith("--lines=")) {
      const eq = a.indexOf("=");
      const v = eq > 0 ? a.slice(eq + 1) : argv[++i];
      if (v === undefined) throw new Error("--lines cần giá trị");
      out.lines = parseLineSelection(v);
    } else if (a.startsWith("--")) {
      throw new Error(`không biết cờ ${a}`);
    } else out.dir ??= a;
  }
  return out;
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const dir = projectDir(args.dir, "Dùng: npm run video:voice -- <thư mục dự án> [--lines 5,6]");
  const script = parseScript(readFileSync(join(dir, "SCRIPT.md"), "utf8"));
  const voiceDir = join(dir, "assets", "voice");
  const stale = staleOmniLines(voiceDir, script.lines, { speed: script.speed, voice: voiceKey(omnivoiceSetup()) });
  const lines = args.lines ?? stale;
  if (!lines.length) {
    console.log("✓ mọi khung đã có giọng OmniVoice đúng lời, tốc độ và giọng hiện tại, không đọc lại (--lines N để đọc lại)");
    return;
  }
  await voiceWithOmniVoice(dir, script, lines, { fresh: args.lines !== undefined });
  syncStoryboard(dir, readAudioMeta(dir).voices, framesToSync(args.lines, stale));
}

function syncStoryboard(dir: string, voices: readonly VoiceEntry[], only?: readonly number[]): void {
  const sbPath = join(dir, "STORYBOARD.md");
  if (!existsSync(sbPath)) return;
  const { md, updated } = syncDurations(readFileSync(sbPath, "utf8"), durationsToSync(voices, only));
  writeFileSync(sbPath, md);
  console.log(`✓ STORYBOARD.md: cập nhật ${updated} dòng duration`);
}

main().catch((e) => {
  console.error(`✗ video:voice: ${e instanceof Error ? e.message : e}`);
  process.exit(1);
});
