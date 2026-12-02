/**
 * Giọng đọc của `npm run video:voice`: OmniVoice chạy trên máy, clone giọng Nhật Phong
 * từ voices/nhat-phong bằng bản fine-tune tiếng Việt.
 *
 * Mỗi dòng SCRIPT đọc riêng (OmniVoice không nối ngữ điệu giữa các lần gọi). Mốc chữ lấy
 * từ mlx-whisper rồi khớp ngược về lời SCRIPT (omnivoice-align.ts). Ghi assets/voice/NN.mp3,
 * NN.omnivoice.json, audio_meta.json voices[] và .hyperframes/words.txt.
 */

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  detectSilences,
  gainForTarget,
  getDurationSec,
  levelSteps,
  measureLoudness,
  removeSpans,
} from "../assets/audio-tools.js";
import { alignWords, scriptTokens, textForOmniVoice, type AlignStats } from "../tts/omnivoice-align.js";
import { planCuts } from "../timing/word-timing.js";
import { REPO_ROOT, readAudioMeta, writeAudioMeta, type VoiceEntry } from "./lib.js";
import type { Script } from "./parse.js";

/** Mức to từng dòng trước khi ghép. Đo trên các chương ElevenLabs tập 5: -16,4 tới -16,7 LUFS. */
export const OMNIVOICE_TARGET_LUFS = -16.5;
/** Lặng nối cuối mỗi dòng, để chữ cuối không bị cắt khi ghép cảnh. */
const TAIL_SILENCE_SEC = 0.2;
const FADE_OUT_SEC = 0.03;

const pad2 = (n: number) => String(n).padStart(2, "0");

export interface OmniVoiceSetup {
  python: string;
  hfHome: string;
  refWav: string;
  refText: string;
  model: string;
  asrModel: string;
  steps: number;
}

/** Giọng mặc định nằm trong repo. Đổi giọng bằng OMNIVOICE_REF_WAV và OMNIVOICE_REF_TEXT. */
export const DEFAULT_VOICE_DIR = join(REPO_ROOT, "voices", "nhat-phong");

export function omnivoiceSetup(env: NodeJS.ProcessEnv = process.env): OmniVoiceSetup {
  const home = env.OMNIVOICE_HOME ?? join(REPO_ROOT, ".omnivoice");
  const s: OmniVoiceSetup = {
    python: env.OMNIVOICE_PYTHON ?? join(home, ".venv", "bin", "python"),
    hfHome: env.OMNIVOICE_HF_HOME ?? join(home, "hf"),
    refWav: env.OMNIVOICE_REF_WAV ?? join(DEFAULT_VOICE_DIR, "ref.wav"),
    refText: env.OMNIVOICE_REF_TEXT ?? join(DEFAULT_VOICE_DIR, "ref.txt"),
    model: env.OMNIVOICE_MODEL ?? "splendor1811/omnivoice-vietnamese",
    asrModel: env.OMNIVOICE_ASR_MODEL ?? "mlx-community/whisper-large-v3-turbo",
    steps: Number(env.OMNIVOICE_STEPS ?? 32),
  };
  for (const [what, p] of [["python của venv OmniVoice", s.python], ["ref.wav", s.refWav], ["ref.txt", s.refText]] as const) {
    if (!existsSync(p)) {
      throw new Error(`OmniVoice: không thấy ${what} ở ${p}. Cài bằng: bash scripts/omnivoice/setup.sh (hoặc đặt OMNIVOICE_HOME)`);
    }
  }
  return s;
}

function runPy(setup: OmniVoiceSetup, mode: "gen" | "asr", job: object, workDir: string): Promise<unknown> {
  const jobPath = join(workDir, `_omni-${mode}-job.json`);
  const outPath = join(workDir, `_omni-${mode}-result.json`);
  writeFileSync(jobPath, JSON.stringify(job));
  const script = join(REPO_ROOT, "scripts", "omnivoice", "omnivoice_lines.py");
  return new Promise((res, rej) => {
    const p = spawn(setup.python, [script, mode, jobPath, outPath], {
      stdio: ["ignore", "inherit", "inherit"],
      env: { ...process.env, HF_HOME: setup.hfHome, HF_HUB_OFFLINE: "1", PYTHONWARNINGS: "ignore" },
    });
    p.on("error", rej);
    p.on("close", (c) => {
      if (c !== 0) return rej(new Error(`omnivoice_lines.py ${mode} thoát mã ${c}`));
      const out = JSON.parse(readFileSync(outPath, "utf8"));
      rmSync(jobPath, { force: true });
      rmSync(outPath, { force: true });
      res(out);
    });
  });
}

function ffmpeg(args: string[]): Promise<void> {
  return new Promise((res, rej) => {
    const p = spawn("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...args], { stdio: ["ignore", "ignore", "inherit"] });
    p.on("error", rej);
    p.on("close", (c) => (c === 0 ? res() : rej(new Error(`ffmpeg thoát mã ${c}`))));
  });
}

/**
 * Wav thô của OmniVoice thành NN.mp3: gọt lặng đầu và đuôi (ngưỡng -50 dB để giữ
 * phần tắt dần của chữ cuối), fade 30 ms ở đuôi tiếng, thu quãng nghỉ dài về
 * 0,3 s như đường ElevenLabs, kéo về mức to đích, rồi nối lặng cuối dòng.
 */
async function finishLine(rawWav: string, out: string, padSec: number, tmp: string): Promise<{ lufs: number; speechEnd: number }> {
  const trimmed = `${tmp}-trim.wav`;
  const cut = `${tmp}-cut.mp3`;
  const trim = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.08";
  await ffmpeg([
    "-i", rawWav,
    "-af", `${trim},areverse,${trim.replace("0.08", "0.06")},afade=t=in:d=${FADE_OUT_SEC},areverse`,
    "-ar", "44100", "-ac", "1", trimmed,
  ]);
  const dur = await getDurationSec(trimmed);
  await removeSpans(trimmed, planCuts(await detectSilences(trimmed), dur), cut);
  const info = await measureLoudness(cut);
  const steps = levelSteps(gainForTarget(info, OMNIVOICE_TARGET_LUFS));
  const speechEnd = await getDurationSec(cut);
  await ffmpeg([
    "-i", cut,
    "-af", `${steps}apad=pad_dur=${(TAIL_SILENCE_SEC + padSec).toFixed(3)}`,
    "-c:a", "libmp3lame", "-b:a", "192k", "-ar", "44100", "-ac", "1", out,
  ]);
  rmSync(trimmed, { force: true });
  rmSync(cut, { force: true });
  return { lufs: (await measureLoudness(out)).integratedLufs, speechEnd };
}

export interface OmniLineFile {
  provider: "omnivoice";
  model: string;
  text: string;
  duration_s: number;
  words: { text: string; start: number; end: number }[];
  stats: AlignStats;
  asr_text: string;
}

export function omniLinePath(voiceDir: string, frame: number): string {
  return join(voiceDir, `${pad2(frame)}.omnivoice.json`);
}

/**
 * Khung cần đọc: chưa có NN.mp3, chưa có bản OmniVoice, hoặc lời đã sửa sau lượt đọc.
 * Bản đọc cũ bằng ElevenLabs (NN.line.json, _take.json) tính là chưa có, để một video
 * không lẫn hai giọng.
 */
export function staleOmniLines(voiceDir: string, lines: Script["lines"]): number[] {
  return lines
    .filter((l) => {
      const p = omniLinePath(voiceDir, l.frame);
      if (!existsSync(p) || !existsSync(join(voiceDir, `${pad2(l.frame)}.mp3`))) return true;
      const rec = JSON.parse(readFileSync(p, "utf8")) as Partial<OmniLineFile>;
      return rec.provider !== "omnivoice" || rec.text !== l.text;
    })
    .map((l) => l.frame);
}

export interface VoiceOptions {
  /** Bỏ các bản câu đã sinh trước, sinh mới hết. Bật khi đọc lại bằng --lines. */
  fresh?: boolean;
}

export async function voiceWithOmniVoice(dir: string, script: Script, only: readonly number[], _opts: VoiceOptions = {}): Promise<void> {
  const setup = omnivoiceSetup();
  const voiceDir = join(dir, "assets", "voice");
  mkdirSync(voiceDir, { recursive: true });
  const frames = new Set(script.lines.map((l) => l.frame));
  const bad = only.filter((f) => !frames.has(f));
  if (bad.length) throw new Error(`--lines: SCRIPT.md không có khung ${bad.join(", ")}`);
  const lines = script.lines.filter((l) => only.includes(l.frame));
  const t0 = Date.now();
  console.log(`… OmniVoice (${setup.model}, ${setup.steps} bước) đọc ${lines.length} dòng: ${lines.map((l) => l.frame).join(", ")}`);

  const genRes = (await runPy(setup, "gen", {
    model: setup.model,
    ref_wav: setup.refWav,
    ref_text: readFileSync(setup.refText, "utf8").trim(),
    steps: setup.steps,
    speed: script.speed,
    items: lines.map((l) => ({ id: pad2(l.frame), text: textForOmniVoice(l.text), out: join(voiceDir, `${pad2(l.frame)}-omni.wav`) })),
  }, voiceDir)) as { load_s: number; items: Record<string, { gen_s: number; audio_s: number }> };

  const fin = new Map<number, { lufs: number; speechEnd: number }>();
  for (const l of lines) {
    const id = pad2(l.frame);
    fin.set(l.frame, await finishLine(join(voiceDir, `${id}-omni.wav`), join(voiceDir, `${id}.mp3`), l.padSec, join(voiceDir, `_${id}`)));
  }

  const asrRes = (await runPy(setup, "asr", {
    asr_model: setup.asrModel,
    items: lines.map((l) => ({ id: pad2(l.frame), path: join(voiceDir, `${pad2(l.frame)}.mp3`) })),
  }, voiceDir)) as Record<string, { text: string; words: [string, number, number][] }>;

  const meta = readAudioMeta(dir);
  const byFrame = new Map(meta.voices.map((v) => [v.frame, v]));
  for (const l of lines) {
    const id = pad2(l.frame);
    const path = `assets/voice/${id}.mp3`;
    const dur = Number((await getDurationSec(join(dir, path))).toFixed(3));
    const asr = asrRes[id] ?? { text: "", words: [] };
    const f = fin.get(l.frame)!;
    const firstAsr = asr.words[0]?.[1] ?? 0;
    const { words, stats } = alignWords(
      scriptTokens(l.text),
      asr.words.map(([text, start, end]) => ({ text, start, end })),
      { start: Math.min(firstAsr, 0.1), end: f.speechEnd },
    );
    const rec: OmniLineFile = {
      provider: "omnivoice",
      model: setup.model,
      text: l.text,
      duration_s: dur,
      words: words.map((w) => ({ text: w.text, start: +w.s.toFixed(3), end: +w.e.toFixed(3) })),
      stats,
      asr_text: asr.text,
    };
    writeFileSync(omniLinePath(voiceDir, l.frame), JSON.stringify(rec, null, 1));
    // Mốc của bản đọc cũ (ElevenLabs) hết đúng, và readLineRecord ưu tiên nó nên phải xoá.
    rmSync(join(voiceDir, `${id}.line.json`), { force: true });
    byFrame.set(l.frame, toVoiceEntry(l.frame, path, rec));
    const g = genRes.items[id];
    console.log(
      `  khung ${id}: ${dur}s, sinh ${g?.gen_s ?? "?"}s, ${f.lufs.toFixed(1)} LUFS, mốc chữ khớp ${stats.matched}` +
        ` / sai mặt chữ ${stats.substituted} / chia đều ${stats.interpolated}`,
    );
  }
  const voices = [...byFrame.values()].sort((a, b) => a.frame - b.frame);
  writeAudioMeta(dir, { ...meta, voices });
  writeWordsTable(dir, voices);
  console.log(`✓ OmniVoice xong ${lines.length} dòng trong ${((Date.now() - t0) / 1000).toFixed(1)}s (nạp model ${genRes.load_s}s)`);
}

export function toVoiceEntry(frame: number, path: string, rec: Pick<OmniLineFile, "duration_s" | "words">): VoiceEntry {
  return {
    frame,
    path,
    duration_s: rec.duration_s,
    words: rec.words.map((w, i) => ({ id: `w${i}`, text: w.text, start: w.start, end: w.end })),
  };
}

/** Bảng mốc chữ dễ đọc, mỗi khung một đoạn. */
export function wordsTable(voices: readonly VoiceEntry[]): string {
  return (
    voices
      .map((v) => `Frame ${v.frame} (${v.duration_s}s): ${v.words.map((w) => `${w.text}@${w.start.toFixed(2)}`).join(" ")}`)
      .join("\n\n") + "\n"
  );
}

function writeWordsTable(dir: string, voices: readonly VoiceEntry[]): void {
  mkdirSync(join(dir, ".hyperframes"), { recursive: true });
  writeFileSync(join(dir, ".hyperframes", "words.txt"), wordsTable(voices));
}
