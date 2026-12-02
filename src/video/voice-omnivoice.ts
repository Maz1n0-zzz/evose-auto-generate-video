/**
 * Giọng đọc của `npm run video:voice`: OmniVoice chạy trên máy, clone giọng Nhật Phong
 * từ voices/nhat-phong bằng bản fine-tune tiếng Việt.
 *
 * Quy trình chốt 27/11/2026, sau hai vòng bản xuất bị chê "hụt" và "cà lăm":
 *   1. Tách mỗi dòng thành từng câu, đổi sang chữ đọc (doc-viet.ts).
 *   2. Mỗi câu sinh vài bản (mặc định 4), lưu theo hash chữ đọc nên sửa một câu
 *      không làm lệch file của câu khác.
 *   3. Whisper và CTC nghe từng bản, chấm điểm (scripts/omnivoice/cham.py), lấy bản cao
 *      nhất, cắt chỗ ngắt giữa câu, ghép các câu thành dòng.
 *   4. Gọt lặng, kéo về mức to đích, xuất NN.mp3. Không tăng tốc giọng.
 *   5. Mốc chữ lấy từ mlx-whisper rồi khớp ngược về lời SCRIPT (omnivoice-align.ts).
 *   6. CTC nghe lại bản xuất. Còn chỗ vấp thì báo, kèm lệnh đọc lại.
 */

import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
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
import { alignWords, scriptTokens, type AlignStats } from "../tts/omnivoice-align.js";
import { looksVietnamese, splitSentences, spokenText, unsettledWords } from "../tts/doc-viet.js";
import { planCuts } from "../timing/word-timing.js";
import { stripAudioTags } from "../utils/audio-tags.js";
import { REPO_ROOT, readAudioMeta, writeAudioMeta, type VoiceEntry } from "./lib.js";
import type { Script } from "./parse.js";

/** Mức to từng dòng trước khi ghép, khớp mức các video đã giao (-16,4 tới -16,7 LUFS). */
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
  ctcModel: string;
  steps: number;
  /** Số bản sinh cho mỗi câu để chọn. */
  variants: number;
}

/** Giọng mặc định nằm trong repo. Đổi giọng bằng OMNIVOICE_REF_WAV và OMNIVOICE_REF_TEXT. */
export const DEFAULT_VOICE_DIR = join(REPO_ROOT, "voices", "nhat-phong");

/**
 * Dấu vân tay của giọng: model, số bước, nội dung ref.wav và ref.txt. Đổi một trong các thứ đó
 * là bản đã sinh không còn đúng giọng, nên dấu này vào tên file bản sinh và vào bản ghi từng khung.
 */
export function voiceKey(s: Pick<OmniVoiceSetup, "model" | "steps" | "refWav" | "refText">): string {
  const h = createHash("md5").update(`${s.model}|${s.steps}|`);
  for (const p of [s.refWav, s.refText]) h.update(existsSync(p) ? readFileSync(p) : `thiếu:${p}`).update("|");
  return h.digest("hex").slice(0, 8);
}

export function omnivoiceSetup(env: NodeJS.ProcessEnv = process.env): OmniVoiceSetup {
  const home = env.OMNIVOICE_HOME ?? join(REPO_ROOT, ".omnivoice");
  const s: OmniVoiceSetup = {
    python: env.OMNIVOICE_PYTHON ?? join(home, ".venv", "bin", "python"),
    hfHome: env.OMNIVOICE_HF_HOME ?? join(home, "hf"),
    refWav: env.OMNIVOICE_REF_WAV ?? join(DEFAULT_VOICE_DIR, "ref.wav"),
    refText: env.OMNIVOICE_REF_TEXT ?? join(DEFAULT_VOICE_DIR, "ref.txt"),
    model: env.OMNIVOICE_MODEL ?? "splendor1811/omnivoice-vietnamese",
    asrModel: env.OMNIVOICE_ASR_MODEL ?? "mlx-community/whisper-large-v3-turbo",
    ctcModel: env.OMNIVOICE_CTC_MODEL ?? "nguyenvulebinh/wav2vec2-base-vietnamese-250h",
    steps: Number(env.OMNIVOICE_STEPS ?? 32),
    variants: Number(env.OMNIVOICE_VARIANTS ?? 4),
  };
  if (!Number.isInteger(s.variants) || s.variants < 1) {
    throw new Error(`OMNIVOICE_VARIANTS phải là số nguyên từ 1 trở lên, nhận "${env.OMNIVOICE_VARIANTS}"`);
  }
  for (const [what, p] of [["python của venv OmniVoice", s.python], ["ref.wav", s.refWav], ["ref.txt", s.refText]] as const) {
    if (!existsSync(p)) {
      throw new Error(`OmniVoice: không thấy ${what} ở ${p}. Cài bằng: bash scripts/omnivoice/setup.sh (hoặc đặt OMNIVOICE_HOME)`);
    }
  }
  return s;
}

type PyMode = "gen" | "pick" | "asr" | "check";

/** Đọc kết quả của một lượt omnivoice_lines.py. Thoát lỗi, bị giết, hay file kết quả thiếu đều ném lỗi rõ. */
export function readPyResult(mode: string, outPath: string, code: number | null, signal: NodeJS.Signals | null): unknown {
  if (signal) throw new Error(`omnivoice_lines.py ${mode} bị dừng bởi ${signal} (thường do hết bộ nhớ)`);
  if (code !== 0) throw new Error(`omnivoice_lines.py ${mode} thoát mã ${code}`);
  try {
    return JSON.parse(readFileSync(outPath, "utf8"));
  } catch (e) {
    throw new Error(`omnivoice_lines.py ${mode}: không đọc được kết quả ${outPath} (${e instanceof Error ? e.message : e})`);
  }
}

/** Kết quả của một khung trong bảng Python trả về. Thiếu thì ném lỗi, không dùng giá trị rỗng thay. */
export function needResult<T>(table: Readonly<Record<string, T>>, id: string, mode: string): T {
  if (!Object.hasOwn(table, id)) throw new Error(`omnivoice_lines.py ${mode} không trả kết quả cho khung ${id}`);
  return table[id]!;
}

/** Dòng nào cũng phải có chữ để đọc. Dòng chỉ có dấu câu làm lượt chọn bản hỏng ở cuối với lỗi khó hiểu. */
export function assertSpeakable(frame: number, parts: readonly PlannedPart[]): void {
  if (!parts.length || parts.some((p) => !/[\p{L}\p{N}]/u.test(p.spoken))) {
    throw new Error(`khung ${frame}: lời không có chữ nào để đọc. Sửa SCRIPT.md trước khi chạy video:voice`);
  }
}

function runPy(setup: OmniVoiceSetup, mode: PyMode, job: object, workDir: string): Promise<unknown> {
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
    p.on("close", (code, signal) => {
      try {
        res(readPyResult(mode, outPath, code, signal));
      } catch (e) {
        rej(e);
      } finally {
        rmSync(jobPath, { force: true });
        rmSync(outPath, { force: true });
      }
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
 * Wav đã ghép thành NN.mp3: gọt lặng đầu và đuôi (ngưỡng -50 dB để giữ phần tắt dần của
 * chữ cuối), fade 30 ms ở đuôi tiếng, thu quãng nghỉ dài về 0,3 s, kéo về mức to đích,
 * rồi nối lặng cuối dòng. Xuất 44,1 kHz, vì loudnorm tự đẩy file lên 96 kHz nếu để mặc.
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

/** Kết quả chấm của một câu, do cham.py trả về. */
export interface PartReport {
  chon: string;
  diem: number;
  thieu: string[];
  vap: string[];
  lang_ms: number;
  nghe: string;
}

export interface OmniLineFile {
  provider: "omnivoice";
  model: string;
  text: string;
  duration_s: number;
  words: { text: string; start: number; end: number }[];
  stats: AlignStats;
  asr_text: string;
  /** Chữ thật sự đưa vào model, từng câu. */
  spoken?: string[];
  /** Bản được chọn và điểm của từng câu. */
  parts?: PartReport[];
  /** Cờ vấp CTC nghe được trên chính bản xuất NN.mp3. Rỗng là sạch. */
  check?: string[];
  /** Tốc độ đọc lúc sinh. */
  speed?: number;
  /** Dấu vân tay giọng lúc sinh, xem voiceKey. */
  voice?: string;
}

export function omniLinePath(voiceDir: string, frame: number): string {
  return join(voiceDir, `${pad2(frame)}.omnivoice.json`);
}

/**
 * Khung cần đọc: chưa có NN.mp3, chưa có bản OmniVoice, hoặc lời đã sửa sau lượt đọc.
 * Bản đọc cũ bằng ElevenLabs (NN.line.json, _take.json) tính là chưa có, để một video
 * không lẫn hai giọng.
 */
export function staleOmniLines(
  voiceDir: string,
  lines: Script["lines"],
  current: { speed?: number; voice?: string } = {},
): number[] {
  return lines
    .filter((l) => {
      const p = omniLinePath(voiceDir, l.frame);
      if (!existsSync(p) || !existsSync(join(voiceDir, `${pad2(l.frame)}.mp3`))) return true;
      let rec: Partial<OmniLineFile>;
      try {
        rec = JSON.parse(readFileSync(p, "utf8")) as Partial<OmniLineFile>;
      } catch (e) {
        throw new Error(`${p} hỏng (${e instanceof Error ? e.message : e}). Xoá file đó để đọc lại khung này.`);
      }
      if (rec.provider !== "omnivoice" || rec.text !== l.text) return true;
      // Bản ghi cũ chưa có hai trường này thì không bắt đọc lại.
      if (rec.speed !== undefined && current.speed !== undefined && rec.speed !== current.speed) return true;
      return rec.voice !== undefined && current.voice !== undefined && rec.voice !== current.voice;
    })
    .map((l) => l.frame);
}

/** Bảng phiên âm của thương hiệu, nằm ở gốc repo. Gói skill xuất ra không mang file này. */
export const REPO_PHAT_AM = join(REPO_ROOT, "phat-am.json");
const UNSETTLED_KEY = "_chua_chot";

export interface Pronunciations {
  /** Chữ trong lời và chữ đưa vào model, áp trước bảng mặc định. */
  rules: Record<string, string>;
  /** Chữ còn đọc lệch mà chưa chốt cách đọc, thêm vào danh sách cảnh báo mặc định. */
  unsettled: string[];
}

function readPhatAm(p: string): Pronunciations {
  if (!existsSync(p)) return { rules: {}, unsettled: [] };
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(p, "utf8"));
  } catch (e) {
    throw new Error(`${p} hỏng cú pháp JSON: ${e instanceof Error ? e.message : e}`);
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error(`${p} phải là một object, ví dụ {"Qwen": "Quen"}`);
  const { [UNSETTLED_KEY]: more = [], ...rules } = raw as Record<string, unknown>;
  if (!Array.isArray(more) || more.some((w) => typeof w !== "string" || !w.trim())) {
    throw new Error(`${p}: "${UNSETTLED_KEY}" phải là mảng chữ, ví dụ ["Qwen"]`);
  }
  for (const [k, v] of Object.entries(rules)) {
    if (typeof v !== "string" || !v.trim()) throw new Error(`${p}: cách đọc của "${k}" phải là chuỗi khác rỗng`);
  }
  return { rules: rules as Record<string, string>, unsettled: more as string[] };
}

/**
 * Bảng phiên âm cho một video: bảng của repo (`base`) rồi bảng riêng `<dir>/phat-am.json`.
 * Hai bảng trùng chữ thì bảng của video thắng. Dạng file: {"Qwen": "Quen", "_chua_chot": ["GLM"]}.
 */
export function readPronunciations(dir: string, base: string = REPO_PHAT_AM): Pronunciations {
  const b = readPhatAm(base);
  const d = readPhatAm(join(dir, "phat-am.json"));
  return { rules: { ...b.rules, ...d.rules }, unsettled: [...new Set([...b.unsettled, ...d.unsettled])] };
}

export interface PlannedPart {
  orig: string;
  spoken: string;
  pauseSec: number;
  /** Tên file theo hash chữ đọc và tốc độ, nên sửa một câu không làm lệch file câu khác. */
  hash: string;
}

/** Một dòng SCRIPT thành các câu sẽ sinh riêng. Phép tính thuần, không chạm file. */
export function planLine(
  text: string,
  speed: number,
  extra: Readonly<Record<string, string>> = {},
  voice = "",
): PlannedPart[] {
  return splitSentences(text).map((p) => {
    const spoken = spokenText(p.text, extra);
    const hash = "t" + createHash("md5").update(`${spoken}|${speed}|${voice}`).digest("hex").slice(0, 8);
    // Whisper so với lời gốc, nhưng thẻ cảm xúc không được đọc lên nên phải bỏ khỏi lời gốc.
    return { orig: stripAudioTags(p.text), spoken, pauseSec: p.pauseSec, hash };
  });
}

export interface VoiceOptions {
  /** Bỏ các bản câu đã sinh trước, sinh mới hết. Bật khi đọc lại bằng --lines. */
  fresh?: boolean;
}

export async function voiceWithOmniVoice(dir: string, script: Script, only: readonly number[], opts: VoiceOptions = {}): Promise<void> {
  if (!looksVietnamese(script.lines.map((l) => l.text).join(" "))) {
    throw new Error(
      "lời đọc trong SCRIPT.md không phải tiếng Việt. Giọng Nhật Phong chỉ đọc tiếng Việt " +
        "(model, Whisper và CTC đều là bản tiếng Việt), đọc tiếng Anh sẽ ra giọng hỏng mà không phép kiểm nào báo.",
    );
  }
  const setup = omnivoiceSetup();
  const vkey = voiceKey(setup);
  const voiceDir = join(dir, "assets", "voice");
  const cauDir = join(voiceDir, "_cau");
  mkdirSync(cauDir, { recursive: true });
  const frames = new Set(script.lines.map((l) => l.frame));
  const bad = only.filter((f) => !frames.has(f));
  if (bad.length) throw new Error(`--lines: SCRIPT.md không có khung ${bad.join(", ")}`);
  const lines = script.lines.filter((l) => only.includes(l.frame));
  const { rules: extra, unsettled: moreUnsettled } = readPronunciations(dir);
  const t0 = Date.now();

  const plans = new Map(lines.map((l) => [l.frame, planLine(l.text, script.speed, extra, vkey)]));
  for (const [frame, parts] of plans) assertSpeakable(frame, parts);
  const unsettled = [...new Set(lines.flatMap((l) => unsettledWords(l.text, extra, moreUnsettled)))];
  const variant = (h: string, v: number) => join(cauDir, `${h}_v${v}.wav`);
  const genItems: { id: string; text: string; out: string }[] = [];
  const seen = new Set<string>();
  for (const part of [...plans.values()].flat()) {
    if (seen.has(part.hash)) continue;
    seen.add(part.hash);
    for (let v = 0; v < setup.variants; v++) {
      if (opts.fresh) rmSync(variant(part.hash, v), { force: true });
      if (!existsSync(variant(part.hash, v))) genItems.push({ id: `${part.hash}_v${v}`, text: part.spoken, out: variant(part.hash, v) });
    }
  }
  console.log(
    `… OmniVoice (${setup.model}, ${setup.steps} bước) đọc ${lines.length} dòng, ${seen.size} câu, ` +
      `${setup.variants} bản mỗi câu, cần sinh ${genItems.length} bản`,
  );
  if (genItems.length) {
    await runPy(setup, "gen", {
      model: setup.model,
      ref_wav: setup.refWav,
      ref_text: readFileSync(setup.refText, "utf8").trim(),
      steps: setup.steps,
      speed: script.speed,
      items: genItems,
    }, voiceDir);
  }

  console.log("… nghe từng bản bằng Whisper và CTC, chọn bản tốt nhất mỗi câu");
  const picked = (await runPy(setup, "pick", {
    asr_model: setup.asrModel,
    ctc_model: setup.ctcModel,
    items: lines.map((l) => ({
      id: pad2(l.frame),
      out: join(voiceDir, `${pad2(l.frame)}-omni.wav`),
      parts: plans.get(l.frame)!.map((p) => ({
        orig: p.orig,
        spoken: p.spoken,
        pause: p.pauseSec,
        cands: Array.from({ length: setup.variants }, (_, v) => variant(p.hash, v)),
      })),
    })),
  }, voiceDir)) as Record<string, PartReport[]>;

  const fin = new Map<number, { lufs: number; speechEnd: number }>();
  for (const l of lines) {
    const id = pad2(l.frame);
    const raw = join(voiceDir, `${id}-omni.wav`);
    fin.set(l.frame, await finishLine(raw, join(voiceDir, `${id}.mp3`), l.padSec, join(voiceDir, `_${id}`)));
    rmSync(raw, { force: true });
  }

  const asrRes = (await runPy(setup, "asr", {
    asr_model: setup.asrModel,
    items: lines.map((l) => ({ id: pad2(l.frame), path: join(voiceDir, `${pad2(l.frame)}.mp3`) })),
  }, voiceDir)) as Record<string, { text: string; words: [string, number, number][] }>;

  console.log("… CTC nghe lại bản xuất");
  const checked = (await runPy(setup, "check", {
    ctc_model: setup.ctcModel,
    items: lines.map((l) => ({
      id: pad2(l.frame),
      spoken: plans.get(l.frame)!.map((p) => p.spoken).join(" "),
      path: join(voiceDir, `${pad2(l.frame)}.mp3`),
    })),
  }, voiceDir)) as Record<string, string[]>;

  const meta = readAudioMeta(dir);
  const byFrame = new Map(meta.voices.map((v) => [v.frame, v]));
  const problems: string[] = [];
  for (const l of lines) {
    const id = pad2(l.frame);
    const path = `assets/voice/${id}.mp3`;
    const dur = Number((await getDurationSec(join(dir, path))).toFixed(3));
    const asr = needResult(asrRes, id, "asr");
    const f = fin.get(l.frame)!;
    const firstAsr = asr.words[0]?.[1] ?? 0;
    const { words, stats } = alignWords(
      scriptTokens(l.text),
      asr.words.map(([text, start, end]) => ({ text, start, end })),
      { start: Math.min(firstAsr, 0.1), end: f.speechEnd },
    );
    const parts = needResult(picked, id, "pick");
    const check = needResult(checked, id, "check");
    const rec: OmniLineFile = {
      provider: "omnivoice",
      model: setup.model,
      text: l.text,
      duration_s: dur,
      words: words.map((w) => ({ text: w.text, start: +w.s.toFixed(3), end: +w.e.toFixed(3) })),
      stats,
      asr_text: asr.text,
      spoken: plans.get(l.frame)!.map((p) => p.spoken),
      parts,
      check,
      speed: script.speed,
      voice: vkey,
    };
    writeFileSync(omniLinePath(voiceDir, l.frame), JSON.stringify(rec, null, 1));
    // Dọn mốc của bản đọc cũ bằng ElevenLabs, nếu video này từng đọc bằng nó.
    rmSync(join(voiceDir, `${id}.line.json`), { force: true });
    byFrame.set(l.frame, toVoiceEntry(l.frame, path, rec));
    const missing = parts.flatMap((p) => p.thieu);
    console.log(
      `  khung ${id}: ${dur}s, ${f.lufs.toFixed(1)} LUFS, ${parts.length} câu` +
        (check.length ? `, VẤP: ${check.join("; ")}` : ", CTC sạch") +
        (missing.length > 1 ? `, Whisper báo thiếu: ${missing.join(" ")}` : ""),
    );
    if (check.length) problems.push(id);
  }
  const voices = [...byFrame.values()].sort((a, b) => a.frame - b.frame);
  writeAudioMeta(dir, { ...meta, voices });
  writeWordsTable(dir, voices);
  rmSync(join(voiceDir, "_take.json"), { force: true });

  console.log(`✓ OmniVoice xong ${lines.length} dòng trong ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  if (unsettled.length) {
    console.log(
      `⚠ chữ tiếng Anh model còn đọc lệch: ${unsettled.join(", ")}. ` +
        `Chốt cách đọc trong ${join(dir, "phat-am.json")} (ví dụ {"Qwen": "Quen"}) rồi đọc lại các dòng đó.`,
    );
  }
  if (problems.length) {
    console.log(`⚠ bản xuất còn chỗ vấp ở khung ${problems.join(", ")}. Đọc lại: npm run video:voice -- ${dir} --lines ${problems.map(Number).join(",")}`);
  }
  console.log("· Máy đã nghe bằng Whisper và CTC. Người làm video vẫn phải nghe lại bằng tai trước khi giao.");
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
