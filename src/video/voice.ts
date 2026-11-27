#!/usr/bin/env node
/**
 * `npm run video:voice -- <dự án>` — đọc SCRIPT.md bằng ElevenLabs.
 *
 * Đọc cả bài MỘT LẦN (cách duy nhất giữ ngữ điệu liền với eleven_v3), cắt theo
 * khung, gọt quãng lặng dài, rồi ghi:
 *   assets/voice/NN.mp3            giọng từng khung
 *   audio_meta.json                voices[] kèm mốc từng chữ (giữ nguyên bgm/sfx đã có)
 *   .hyperframes/words.txt         bảng mốc chữ dễ đọc, dùng để viết Scene timing
 *   STORYBOARD.md                  dòng `- duration:` đổi thành độ dài giọng thật
 *
 * Đã có đủ file giọng thì không gọi lại ElevenLabs (tốn tiền). Muốn đọc lại cả bài thì
 * xoá thư mục assets/voice.
 *
 * Đọc lại vài dòng (sau khi sửa lời, hoặc khi cổng nghe lại báo mất chữ):
 *   npm run video:voice -- <dir> --lines 5,6
 * Các dòng đó đọc chung một lượt mới, ghi đè NN.mp3, ghi mốc riêng NN.line.json, và CHỈ đổi
 * duration của các dòng đó trong STORYBOARD.md. Khung khác giữ nguyên file, mốc và duration.
 *
 * Giọng OmniVoice chạy trên máy (khi hết quota ElevenLabs), xem voice-omnivoice.ts:
 *   TTS_PROVIDER=omnivoice npm run video:voice -- <dir>            đọc mọi dòng
 *   npm run video:voice -- <dir> --provider omnivoice --lines 5,6  chỉ đọc lại dòng 5, 6
 */

import { config } from "dotenv";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadConfig } from "../config.js";
import { createTtsClient, type AlignedTake } from "../tts/tts-client.js";
import { findSpokenTags, joinTake, sliceRanges, type TakeRange } from "../tts/single-take.js";
import { cutAudio, detectSilences, getDurationSec, padSilence, removeSpans } from "../assets/audio-tools.js";
import { planCuts, remapWords, wordsOfScene } from "../timing/word-timing.js";
import { stripAudioTags } from "../utils/audio-tags.js";
import {
  REPO_ROOT,
  brandVoice,
  projectDir,
  readAudioMeta,
  syncDurations,
  writeAudioMeta,
  type VoiceEntry,
} from "./lib.js";
import { parseScript, type Script } from "./parse.js";
import { parseLineSelection } from "../tts/omnivoice-align.js";
import { toVoiceEntry, voiceWithOmniVoice, wordsTable } from "./voice-omnivoice.js";
import { durationsToSync, lineRecordPath, readLineRecord, staleTakeLines, type LineRecord } from "./voice-lines.js";

config({ path: join(REPO_ROOT, ".env.local"), quiet: true });

/** eleven_v3 nhận tối đa khoảng 3000 ký tự mỗi lần gọi. */
const MAX_TAKE_CHARS = 2900;
/** Model thỉnh thoảng đọc to thẻ cảm xúc; đọc lại tối đa bấy nhiêu lần trước khi bỏ thẻ. */
const TAKE_ATTEMPTS_WITH_TAGS = 2;

const pad2 = (n: number) => String(n).padStart(2, "0");

function parseArgs(argv: readonly string[]): { dir?: string; provider?: string; lines?: number[] } {
  const out: { dir?: string; provider?: string; lines?: number[] } = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const val = (name: string) => {
      const eq = a.indexOf("=");
      if (eq > 0) return a.slice(eq + 1);
      const v = argv[++i];
      if (v === undefined) throw new Error(`${name} cần giá trị`);
      return v;
    };
    if (a === "--provider" || a.startsWith("--provider=")) out.provider = val("--provider");
    else if (a === "--lines" || a.startsWith("--lines=")) out.lines = parseLineSelection(val("--lines"));
    else if (a.startsWith("--")) throw new Error(`không biết cờ ${a}`);
    else out.dir ??= a;
  }
  return out;
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const dir = projectDir(args.dir, "Dùng: npm run video:voice -- <thư mục dự án> [--provider omnivoice] [--lines 5,6]");
  const script = parseScript(readFileSync(join(dir, "SCRIPT.md"), "utf8"));
  const provider = args.provider ?? process.env.TTS_PROVIDER ?? "elevenlabs";
  if (provider === "omnivoice") {
    await voiceWithOmniVoice(dir, script, args.lines);
    syncStoryboard(dir, readAudioMeta(dir).voices, args.lines);
    return;
  }
  const voiceDir = join(dir, "assets", "voice");
  mkdirSync(voiceDir, { recursive: true });
  const takeJson = join(voiceDir, "_take.json");
  const hasRecord = (frame: number) => readLineRecord(voiceDir, frame) !== null;

  if (args.lines) {
    await readLines(script, args.lines, voiceDir, dir);
  } else {
    const have =
      script.lines.every((l) => existsSync(join(voiceDir, `${pad2(l.frame)}.mp3`))) &&
      (existsSync(takeJson) || script.lines.every((l) => hasRecord(l.frame)));
    if (!have) await readTake(script, voiceDir, dir);
    else console.log("✓ đã có giọng, không gọi lại ElevenLabs (xoá assets/voice để đọc lại cả bài, hoặc --lines N để đọc lại vài dòng)");
  }

  // Mốc từng chữ, đổi sang file đã gọt lặng. Dòng đã đọc lại riêng giữ mốc của nó.
  const take = existsSync(takeJson) ? JSON.parse(readFileSync(takeJson, "utf8")) : undefined;
  const stale = take
    ? staleTakeLines(script.lines, take, hasRecord)
    : script.lines.filter((l) => !hasRecord(l.frame)).map((l) => l.frame);
  if (stale.length) {
    throw new Error(
      `dòng ${stale.join(", ")} có lời khác bản đã đọc (sửa SCRIPT.md sau lượt đọc). ` +
        `Đọc lại đúng các dòng đó: npm run video:voice -- ${dir} --lines ${stale.join(",")}`,
    );
  }
  const voices: VoiceEntry[] = [];
  for (const l of script.lines) {
    const id = pad2(l.frame);
    const path = `assets/voice/${id}.mp3`;
    const rec = readLineRecord(voiceDir, l.frame);
    if (rec) {
      voices.push(toVoiceEntry(l.frame, path, rec));
      continue;
    }
    const span = take.spans.find((s: { id: string }) => s.id === id);
    const range = take.ranges.find((r: { id: string }) => r.id === id);
    const cuts = JSON.parse(readFileSync(join(voiceDir, `${id}.cuts.json`), "utf8"));
    const text = take.text.slice(span.lo, span.hi + 1);
    const words = remapWords(wordsOfScene(text, span.lo, take.charStartSec, take.charEndSec, range.startSec), cuts);
    const dur = Number((await getDurationSec(join(dir, path))).toFixed(3));
    voices.push({
      frame: l.frame,
      path,
      duration_s: dur,
      words: words.map((w, i) => ({ id: `w${i}`, text: w.text, start: +w.s.toFixed(3), end: +w.e.toFixed(3) })),
    });
  }

  const meta = readAudioMeta(dir);
  writeAudioMeta(dir, { ...meta, voices });
  mkdirSync(join(dir, ".hyperframes"), { recursive: true });
  writeFileSync(join(dir, ".hyperframes", "words.txt"), wordsTable(voices));
  syncStoryboard(dir, voices, args.lines);
  const total = voices.reduce((a, v) => a + v.duration_s, 0);
  console.log(`✓ ${voices.length} khung, tổng ${total.toFixed(2)}s → audio_meta.json, .hyperframes/words.txt`);
}

function syncStoryboard(dir: string, voices: readonly VoiceEntry[], only?: readonly number[]): void {
  const sbPath = join(dir, "STORYBOARD.md");
  if (!existsSync(sbPath)) return;
  const { md, updated } = syncDurations(readFileSync(sbPath, "utf8"), durationsToSync(voices, only));
  writeFileSync(sbPath, md);
  console.log(`✓ STORYBOARD.md: cập nhật ${updated} dòng duration`);
}

function ttsFor(dir: string) {
  const base = loadConfig();
  const bv = brandVoice(dir);
  const cfg = bv
    ? { ...base, elevenlabsVoiceId: bv.voiceId, elevenlabsModelId: bv.modelId ?? base.elevenlabsModelId }
    : base;
  console.log(
    bv
      ? `· giọng của brand: ${bv.voiceId}${bv.note ? ` (${bv.note})` : ""}, model ${cfg.elevenlabsModelId}`
      : `· giọng từ .env.local: ${cfg.elevenlabsVoiceId}, model ${cfg.elevenlabsModelId}`,
  );
  const tts = createTtsClient(cfg);
  if (typeof tts.generateAlignedTake !== "function") {
    throw new Error(`TTS "${cfg.ttsProvider}" không hỗ trợ mốc từng chữ. Quy trình làm video cần ElevenLabs (TTS_PROVIDER=elevenlabs).`);
  }
  return { tts, generate: tts.generateAlignedTake.bind(tts), keepTags: tts.supportsAudioTags?.() ?? false };
}

/** Đọc một lượt các dòng đã chọn. Model lỡ đọc to thẻ cảm xúc thì đọc lại, vẫn lỗi thì bỏ thẻ. */
async function alignedTake(
  dir: string,
  lines: Script["lines"],
  speed: number,
): Promise<{ joined: ReturnType<typeof joinTake>; take: AlignedTake }> {
  const { generate, keepTags } = ttsFor(dir);
  const segs = lines.map((l) => ({ id: pad2(l.frame), text: keepTags ? l.text : stripAudioTags(l.text) }));
  let joined = joinTake(segs);
  if (joined.text.length > MAX_TAKE_CHARS) {
    throw new Error(`Lời dài ${joined.text.length} ký tự, quá mức đọc một lần (${MAX_TAKE_CHARS}). Rút gọn SCRIPT.md.`);
  }
  console.log(`… đọc MỘT LẦN ${segs.length} khung, ${joined.text.length} ký tự, tốc độ ${speed}`);

  for (let attempt = 1; attempt <= TAKE_ATTEMPTS_WITH_TAGS; attempt++) {
    const cand = await generate(joined.text, { speed });
    const spoken = findSpokenTags(joined.text, cand.charStartSec, cand.charEndSec);
    if (!spoken.length) return { joined, take: cand };
    console.log(`⚠ model đọc to thẻ cảm xúc (${spoken.map((t) => t.literal).join(", ")}), đọc lại lần ${attempt}`);
  }
  console.log("⚠ bỏ thẻ cảm xúc rồi đọc lại, mất biểu cảm nhưng sạch");
  joined = joinTake(lines.map((l) => ({ id: pad2(l.frame), text: stripAudioTags(l.text) })));
  return { joined, take: await generate(joined.text, { speed }) };
}

/** Cắt một khoảng của bản đọc thành NN.mp3: gọt quãng lặng dài, nối lặng cuối nếu có Pad. */
async function cutLine(takePath: string, r: TakeRange, voiceDir: string, pad: number) {
  const out = join(voiceDir, `${r.id}.mp3`);
  const raw = join(voiceDir, `${r.id}-raw.mp3`);
  await cutAudio(takePath, r.startSec, r.endSec, raw);
  // Quãng nghỉ trên 0.3s thu về 0.3s. Chữ không bị tua nhanh.
  const cuts = planCuts(await detectSilences(raw), await getDurationSec(raw));
  await removeSpans(raw, cuts, out);
  if (pad > 0) {
    const tmp = join(voiceDir, `${r.id}-pad.mp3`);
    await padSilence(out, pad, tmp);
    renameSync(tmp, out);
  }
  console.log(`  khung ${r.id}: ${r.startSec.toFixed(2)}–${r.endSec.toFixed(2)}s, gọt ${cuts.length} quãng lặng${pad ? `, nối ${pad}s lặng` : ""}`);
  return cuts;
}

async function readTake(script: Script, voiceDir: string, dir: string): Promise<void> {
  const { joined, take } = await alignedTake(dir, script.lines, script.speed);
  const takePath = join(voiceDir, "_take.mp3");
  writeFileSync(takePath, take.audio);
  const ranges = sliceRanges(joined.spans, take.charStartSec, take.charEndSec, undefined, await getDurationSec(takePath));
  writeFileSync(
    join(voiceDir, "_take.json"),
    JSON.stringify({ text: joined.text, spans: joined.spans, ranges, charStartSec: take.charStartSec, charEndSec: take.charEndSec }),
  );
  const padBy = new Map(script.lines.map((l) => [pad2(l.frame), l.padSec]));
  for (const r of ranges) {
    // Bản đọc chung mới đè file giọng, nên mốc đọc lại riêng cũ của dòng này hết đúng.
    rmSync(join(voiceDir, `${r.id}.omnivoice.json`), { force: true });
    rmSync(lineRecordPath(voiceDir, Number(r.id)), { force: true });
    const cuts = await cutLine(takePath, r, voiceDir, padBy.get(r.id) ?? 0);
    writeFileSync(join(voiceDir, `${r.id}.cuts.json`), JSON.stringify(cuts));
  }
}

/** Đọc lại vài dòng bằng ElevenLabs, chung một lượt. Ghi NN.mp3 và mốc riêng NN.line.json. */
async function readLines(script: Script, only: readonly number[], voiceDir: string, dir: string): Promise<void> {
  const frames = new Set(script.lines.map((l) => l.frame));
  const bad = only.filter((f) => !frames.has(f));
  if (bad.length) throw new Error(`--lines: SCRIPT.md không có khung ${bad.join(", ")}`);
  const lines = script.lines.filter((l) => only.includes(l.frame));
  const { joined, take } = await alignedTake(dir, lines, script.speed);
  const takePath = join(voiceDir, "_lines.mp3");
  writeFileSync(takePath, take.audio);
  const ranges = sliceRanges(joined.spans, take.charStartSec, take.charEndSec, undefined, await getDurationSec(takePath));
  for (const l of lines) {
    const id = pad2(l.frame);
    const r = ranges.find((x) => x.id === id)!;
    const span = joined.spans.find((x) => x.id === id)!;
    const cuts = await cutLine(takePath, r, voiceDir, l.padSec);
    rmSync(join(voiceDir, `${id}-raw.mp3`), { force: true });
    const text = joined.text.slice(span.lo, span.hi + 1);
    const words = remapWords(wordsOfScene(text, span.lo, take.charStartSec, take.charEndSec, r.startSec), cuts);
    const rec: LineRecord = {
      provider: "elevenlabs",
      text: l.text,
      duration_s: Number((await getDurationSec(join(voiceDir, `${id}.mp3`))).toFixed(3)),
      words: words.map((w) => ({ text: w.text, start: +w.s.toFixed(3), end: +w.e.toFixed(3) })),
    };
    rmSync(join(voiceDir, `${id}.omnivoice.json`), { force: true });
    writeFileSync(lineRecordPath(voiceDir, l.frame), JSON.stringify(rec, null, 1));
  }
  rmSync(takePath, { force: true });
}

main().catch((e) => {
  console.error(`✗ video:voice: ${e instanceof Error ? e.message : e}`);
  process.exit(1);
});
