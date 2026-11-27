/**
 * Phần dùng chung cho quy trình làm video (một composition HyperFrames).
 *
 * Quy trình: Claude viết SCRIPT.md + STORYBOARD.md, các lệnh `npm run video:*`
 * lo phần máy làm (giọng, nhạc, SFX, ghép, render, phủ logo, đo). Quy trình viết ở
 * skill làm video của repo.
 */

import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { z } from "zod";

export const REPO_ROOT = resolve(import.meta.dirname, "..", "..");
export const TEMPLATE_DIR = join(REPO_ROOT, "template");
export const SFX_LIB_DIR = join(REPO_ROOT, "assets", "sfx");
/**
 * Cấu hình mặc định của repo, `video.config.json` ở gốc. Chỉ dùng khi thư mục video CHƯA
 * lắp brand: lớp phủ và luật khung rơi về đây. Bản đóng gói cho người khác để cả hai là
 * `null`, nên chưa lắp brand thì dừng và nhắc chạy `video:brand`.
 */
export const RepoConfigSchema = z
  .object({
    defaultOverlay: z.string().min(1).nullable().default(null),
    defaultRules: z.string().min(1).nullable().default(null),
  })
  .strict();
export type RepoConfig = z.infer<typeof RepoConfigSchema>;

export function readRepoConfig(root: string = REPO_ROOT): RepoConfig {
  const p = join(root, "video.config.json");
  if (!existsSync(p)) return { defaultOverlay: null, defaultRules: null };
  const r = RepoConfigSchema.safeParse(readJsonFile(p));
  if (!r.success) throw new Error(`${p}: sai định dạng — ${r.error.issues.map((i) => `${i.path.join(".") || "(gốc)"}: ${i.message}`).join("; ")}`);
  return r.data;
}

const NEED_BRAND = (dir: string) => `chưa lắp brand. Chạy: npm run video:brand -- <tên-brand> ${dir}`;

/**
 * Overlay phủ lên video. Thư mục video có `brand/overlay.png` riêng thì dùng cái đó,
 * không có thì về lớp phủ mặc định khai trong `video.config.json`.
 */
export function overlayPng(dir: string, root: string = REPO_ROOT): string {
  const own = join(dir, "brand", "overlay.png");
  if (existsSync(own)) return own;
  const def = readRepoConfig(root).defaultOverlay;
  if (!def) throw new Error(`${dir}: không có brand/overlay.png, ${NEED_BRAND(dir)}`);
  const p = join(root, def);
  if (!existsSync(p)) throw new Error(`video.config.json: defaultOverlay trỏ tới ${p} nhưng không có file`);
  return p;
}

/** Luật khung cho worker. Thư mục đã lắp brand dùng `brand/rules.md`, chưa lắp thì về `defaultRules`. */
export function frameRules(dir: string, root: string = REPO_ROOT): string {
  const own = join(dir, "brand", "rules.md");
  if (existsSync(own)) return readFileSync(own, "utf8");
  const def = readRepoConfig(root).defaultRules;
  if (!def) throw new Error(`${dir}: không có brand/rules.md, ${NEED_BRAND(dir)}`);
  const p = join(root, def);
  if (!existsSync(p)) throw new Error(`video.config.json: defaultRules trỏ tới ${p} nhưng không có file`);
  return readFileSync(p, "utf8");
}

/**
 * Thư mục video đã lắp một bộ nhận diện riêng chưa.
 *
 * Mốc nhận biết là `brand/rules.md`, vì đó là file `packets.ts` bắt buộc phải có để
 * không rơi về luật mặc định. Đã lắp brand thì các mảnh còn lại phải đủ — xem
 * `assertBrandComplete`. Chưa lắp thì mọi thứ về bộ mặc định của `video.config.json`.
 */
export function isBranded(dir: string): boolean {
  return existsSync(join(dir, "brand", "rules.md"));
}

/**
 * Lắp brand thì phải lắp đủ, không được thiếu nửa chừng.
 *
 * Thiếu một mảnh mà vẫn chạy tiếp là kiểu hỏng tệ nhất của pipeline này: video vẫn
 * render ra, vẫn có logo, nhưng font hoặc lớp phủ là của bộ mặc định. Không ai nhìn log,
 * và lỗi chỉ lộ ra khi đã gửi cho khách. Nên dừng hẳn ở đây.
 */
export function assertBrandComplete(dir: string): void {
  if (!isBranded(dir)) return;
  const need: [string, string][] = [
    [join(dir, "brand", "fonts.css"), "bộ @font-face của brand (build.ts cần, nếu không khung bị áp font mặc định)"],
    [join(dir, "brand", "overlay.png"), "lớp phủ của brand (nếu không video bị phủ logo mặc định)"],
  ];
  const missing = need.filter(([f]) => !existsSync(f) || readFileSync(f).length === 0);
  if (missing.length) {
    throw new Error(
      `${dir} đã lắp brand (có brand/rules.md) nhưng thiếu hoặc rỗng:\n` +
        missing.map(([f, why]) => `  · ${f.slice(dir.length + 1)} — ${why}`).join("\n") +
        `\nLắp lại bằng: npm run video:brand -- <tên-brand> ${dir}`,
    );
  }
}

/** Giọng đọc riêng của một thương hiệu, đặt ở `<dir>/brand/voice.json`. */
export const BrandVoiceSchema = z.object({
  voiceId: z.string().min(1),
  modelId: z.string().min(1).optional(),
  note: z.string().optional(),
});
export type BrandVoice = z.infer<typeof BrandVoiceSchema>;

/** Đọc JSON kèm đường dẫn trong thông báo lỗi — SyntaxError trần không nói file nào hỏng. */
export function readJsonFile(p: string): unknown {
  try {
    return JSON.parse(readFileSync(p, "utf8"));
  } catch (e) {
    throw new Error(`${p}: JSON hỏng — ${e instanceof Error ? e.message : e}`);
  }
}

/**
 * Giọng của thương hiệu, nếu thư mục video có `brand/voice.json`.
 *
 * Trước đây `ELEVENLABS_VOICE_ID` trong `.env.local` là giọng duy nhất, nên làm video
 * tiếng Anh phải sửa `.env` rồi nhớ sửa lại — dễ ship nhầm giọng. File này đè lên biến
 * môi trường cho đúng một thư mục video.
 */
export function brandVoice(dir: string): BrandVoice | undefined {
  const p = join(dir, "brand", "voice.json");
  if (!existsSync(p)) return undefined;
  const raw = readJsonFile(p);
  if (typeof raw === "object" && raw !== null && (raw as { voiceId?: unknown }).voiceId === "REPLACE_ME") {
    throw new Error(
      `${p}: chưa điền voiceId thật (đang là "REPLACE_ME"). ` +
        `Lấy ID ở elevenlabs.io → Voices → ⋮ → Copy voice ID, rồi điền vào brands/<brand>/voice.json.`,
    );
  }
  const parsed = BrandVoiceSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`${p}: sai định dạng — ${parsed.error.issues.map((i) => `${i.path.join(".") || "(gốc)"}: ${i.message}`).join("; ")}`);
  }
  return parsed.data;
}

/** Thư mục scripts của skill faceless-explainer (HyperFrames). Bản chép ở vendor/hyperframes-skills. */
export function facelessScriptsDir(env: NodeJS.ProcessEnv = process.env, home: string = homedir()): string {
  // Bản chép trong vendor/ đứng trước: upstream đã thôi phát hành faceless-explainer (11/2026), nên
  // máy mới không cài được nữa, và bản cố định thì hai máy dựng ra cùng một kết quả. Sau đó mới tới
  // thư mục skill của các công cụ AI. HF_SKILLS_DIR đặt rõ thì chỉ dùng nó.
  const roots = env.HF_SKILLS_DIR
    ? [env.HF_SKILLS_DIR]
    : [
        join(REPO_ROOT, "vendor", "hyperframes-skills"),
        join(home, ".agents", "skills"),
        join(home, ".claude", "skills"),
        join(home, ".codex", "skills"),
        join(home, ".cursor", "skills"),
      ];
  const dirs = roots.map((r) => join(r, "faceless-explainer", "scripts"));
  const found = dirs.find((d) => existsSync(d));
  if (!found) {
    throw new Error(
      `Không thấy skill faceless-explainer ở: ${dirs.join(", ")}. ` +
        `Bản chép nằm ở vendor/hyperframes-skills. Đặt HF_SKILLS_DIR trỏ tới thư mục chứa faceless-explainer.`,
    );
  }
  return found;
}

export interface TimedWord {
  id: string;
  text: string;
  /** Giây, tính từ đầu khung. */
  start: number;
  end: number;
}

export interface VoiceEntry {
  frame: number;
  path: string;
  duration_s: number;
  words: TimedWord[];
}

export interface SfxEntry {
  frame: number;
  file: string;
  offset_s: number;
  duration_s: number;
  volume: number;
}

export interface AudioMeta {
  bgm: { path: string; volume: number; query?: string | null; duration_s?: number | null } | null;
  bgm_pending: boolean;
  voices: VoiceEntry[];
  sfx: SfxEntry[];
}

export function projectDir(arg: string | undefined, usage: string): string {
  if (!arg) {
    console.error(usage);
    process.exit(2);
  }
  const dir = resolve(arg);
  if (!existsSync(join(dir, "hyperframes.json"))) {
    console.error(`${dir} không phải thư mục video (thiếu hyperframes.json). Tạo bằng: npm run video:new -- <slug>`);
    process.exit(2);
  }
  return dir;
}

export function readAudioMeta(dir: string): AudioMeta {
  const p = join(dir, "audio_meta.json");
  if (!existsSync(p)) return { bgm: null, bgm_pending: false, voices: [], sfx: [] };
  return JSON.parse(readFileSync(p, "utf8")) as AudioMeta;
}

export function writeAudioMeta(dir: string, meta: AudioMeta): void {
  writeFileSync(join(dir, "audio_meta.json"), JSON.stringify(meta, null, 1));
}

/** Chạy lệnh, in thẳng ra màn hình, lỗi thì ném. */
export function run(cmd: string, args: readonly string[], cwd: string): Promise<void> {
  return new Promise((res, rej) => {
    const p = spawn(cmd, args, { cwd, stdio: "inherit" });
    p.on("close", (c) => (c === 0 ? res() : rej(new Error(`${cmd} ${args.join(" ")} thoát mã ${c}`))));
    p.on("error", rej);
  });
}

/** Chạy lệnh và lấy stdout. */
export function capture(cmd: string, args: readonly string[], cwd?: string): Promise<Buffer> {
  return new Promise((res, rej) => {
    const p = spawn(cmd, args, { cwd, stdio: ["ignore", "pipe", "inherit"] });
    const chunks: Buffer[] = [];
    p.stdout.on("data", (c: Buffer) => chunks.push(c));
    p.on("close", (c) => (c === 0 ? res(Buffer.concat(chunks)) : rej(new Error(`${cmd} thoát mã ${c}`))));
    p.on("error", rej);
  });
}

export async function durationSec(path: string): Promise<number> {
  const out = await capture("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]);
  return Number(out.toString().trim());
}

/** Khung storyboard: số thứ tự và khối dòng `- key: value`. */
export interface StoryFrame {
  number: number;
  fields: Record<string, string>;
}

const FRAME_RE = /^#{2,3}\s+(?:frame|beat|scene)\b.*?(\d+)/i;

export function parseStoryboard(md: string): StoryFrame[] {
  const frames: StoryFrame[] = [];
  let cur: StoryFrame | null = null;
  for (const line of md.split(/\r?\n/)) {
    const h = line.match(FRAME_RE);
    if (h) {
      cur = { number: Number(h[1]), fields: {} };
      frames.push(cur);
      continue;
    }
    const kv = cur && line.match(/^\s*[-*]\s+([a-z_]+)\s*:\s*(.*)$/i);
    if (cur && kv && !(kv[1].toLowerCase() in cur.fields)) cur.fields[kv[1].toLowerCase()] = kv[2].trim();
  }
  return frames;
}

/** Ghi độ dài giọng thật vào dòng `- duration:` của từng khung. */
export function syncDurations(md: string, durByFrame: ReadonlyMap<number, number>): { md: string; updated: number } {
  const lines = md.split(/\r?\n/);
  let cur: number | null = null;
  const done = new Set<number>();
  for (let i = 0; i < lines.length; i++) {
    const h = lines[i].match(FRAME_RE);
    if (h) {
      cur = Number(h[1]);
      continue;
    }
    if (cur == null || done.has(cur) || !durByFrame.has(cur)) continue;
    const m = lines[i].match(/^(\s*[-*]\s+duration\s*:\s*).*/i);
    if (m) {
      lines[i] = `${m[1]}${durByFrame.get(cur)}s`;
      done.add(cur);
    }
  }
  return { md: lines.join("\n"), updated: done.size };
}

/** Dải phụ đề của khổ DỌC 1080×1920: footer của lớp phủ dọc phủ từ y 1690, phụ đề phải
 *  nằm trên nó, nên dải mỏng 150px đặt ở 1530 chứ không lấy mốc tự tính. */
const CAPTION_BAND_PORTRAIT = { top: 1530, height: 150 };
/** Phần chiều cao khung dành cho phụ đề, đúng bằng `CAPTION_BAND_FRACTION`
 *  của `lib/dimensions.mjs` trong skill. */
const CAPTION_BAND_FRACTION = 0.1667;

/** Khổ khung lấy từ frontmatter `format:` của storyboard, mặc định ngang 1920×1080
 *  giống `parseFormat` của skill. Thiếu dòng này thì cả video sai khổ, nên không
 *  đoán theo tên thư mục. */
export function readFormat(sbPath: string): { w: number; h: number } {
  const fm = readFileSync(sbPath, "utf8").match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const raw = fm?.[1]?.match(/^format:\s*(.+)$/m)?.[1]?.replace(/\s+#.*$/, "").trim().toLowerCase() ?? "";
  const named: Record<string, { w: number; h: number }> = {
    landscape: { w: 1920, h: 1080 }, portrait: { w: 1080, h: 1920 }, square: { w: 1080, h: 1080 },
  };
  if (named[raw]) return named[raw]!;
  const m = /^(\d+)\s*[x×]\s*(\d+)$/.exec(raw);
  if (m) {
    const w = Number(m[1]);
    const h = Number(m[2]);
    if (w >= 240 && h >= 240 && w <= 8192 && h <= 8192) return { w, h };
  }
  return { w: 1920, h: 1080 };
}

/** Dải phụ đề cho một chiều cao khung.
 *
 *  Trước đây hàm này là hai hằng số cứng 1530 và 150. Khung ngang 1080 cao thì
 *  1530 nằm DƯỚI mép dưới 450px, nên phụ đề biến mất hoàn toàn khỏi bản render
 *  mà không node nào báo đỏ. Đã dính thật ngày 22/10/2026 ở một video hồ sơ khổ ngang.
 *  Khổ dọc 1080×1920 giữ nguyên cặp số đã duyệt, để các bộ dọc đã có
 *  không đổi một pixel nào. */
export function captionBandFor(h: number): { top: number; height: number } {
  if (h === 1920) return CAPTION_BAND_PORTRAIT;
  const height = Math.round(h * CAPTION_BAND_FRACTION);
  return { top: h - height, height };
}
