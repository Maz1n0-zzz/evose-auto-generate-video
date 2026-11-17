/**
 * Phần thuần của `video:join`: tính độ dài đoạn, kế hoạch lặp nhạc, dựng filter graph ffmpeg,
 * đọc số đo loudnorm, đặt tên file tách chương. Không chạy lệnh nào, để test được hết.
 *
 * Mỗi chương thành một đoạn: tiếng tắt dần 150 ms ở cuối luồng tiếng (bỏ cú cắt cứng của SFX),
 * rồi đệm lặng và giữ khung cuối thêm một quãng nghỉ. Chương cuối đệm đuôi thay cho quãng nghỉ.
 * Nhạc nền: cắt đoạn đuôi tự tắt của bản nhạc, lặp các bản bằng crossfade, tắt dần trong đuôi.
 * Cuối cùng loudnorm hai lượt về −14 LUFS, đỉnh thật −1,5 dBTP.
 */

export const SEAM_GAP_SEC = 0.8;
export const SEAM_FADE_SEC = 0.15;
export const END_TAIL_SEC = 2.5;
export const MUSIC_FADE_IN_SEC = 0.5;
export const MUSIC_TRIM_TAIL_SEC = 4;
export const MUSIC_XFADE_SEC = 3;
export const TARGET_LUFS = -14;
export const TARGET_TP = -1.5;
export const TARGET_LRA = 11;
/** Cùng mức với build.ts: crf cao hơn làm bẩn vùng gần đen (đo 10/11/2026). */
export const JOIN_CRF = 15;

const r3 = (n: number): number => Number(n.toFixed(3));

/** Độ dài từng đoạn trong tập: chương + quãng nghỉ, chương cuối + đuôi. */
export function segmentLengths(durations: readonly number[], gap: number, tail: number): number[] {
  return durations.map((d, i) => r3(d + (i === durations.length - 1 ? tail : gap)));
}

export interface LoopPlan {
  copies: number;
  segLen: number;
  xfade: number;
}

/** Bao nhiêu bản nhạc (đã cắt đuôi) nối crossfade thì phủ được `need` giây. */
export function loopPlan(o: { musicDur: number; trimTail: number; xfade: number; need: number }): LoopPlan {
  const segLen = r3(o.musicDur - o.trimTail);
  if (!(segLen > 0)) {
    throw new Error(`--music-trim-tail ${o.trimTail} giây cắt hết bản nhạc dài ${o.musicDur.toFixed(2)} giây`);
  }
  const xfade = r3(Math.min(o.xfade, segLen / 2));
  const copies = segLen >= o.need ? 1 : 1 + Math.ceil((o.need - segLen) / (segLen - xfade));
  return { copies, segLen, xfade };
}

export interface LoudnormMeasure {
  input_i: string;
  input_tp: string;
  input_lra: string;
  input_thresh: string;
  target_offset: string;
}

export interface MixPlan {
  /** `audioDuration` là độ dài luồng tiếng, có thể ngắn hơn `duration` của file. */
  chapters: readonly { duration: number; audioDuration: number }[];
  gap: number;
  tail: number;
  seamFade: number;
  sampleRate: number;
  music?: { volume: number; copies: number; segLen: number; xfade: number; fadeIn: number };
  /** Có số đo lượt một thì lượt hai chuẩn hoá tuyến tính; không có thì in số đo ra stderr. */
  measured?: LoudnormMeasure;
  /** Lượt đo chỉ cần tiếng, không giải mã hình. */
  audioOnly?: boolean;
}

function chapterChains(p: MixPlan, lens: readonly number[]): string[] {
  return p.chapters.flatMap((c, i) => {
    const L = lens[i]!;
    const a =
      `[${i}:a]afade=t=out:st=${r3(Math.max(0, c.audioDuration - p.seamFade))}:d=${p.seamFade},` +
      `apad=whole_dur=${L},atrim=duration=${L},asetpts=PTS-STARTPTS[a${i}]`;
    if (p.audioOnly) return [a];
    const v = `[${i}:v]tpad=stop_mode=clone:stop_duration=${r3(L - c.duration + 1)},trim=duration=${L},setpts=PTS-STARTPTS[v${i}]`;
    return [v, a];
  });
}

function concatChain(p: MixPlan): string {
  const n = p.chapters.length;
  if (p.audioOnly) return `${p.chapters.map((_c, i) => `[a${i}]`).join("")}concat=n=${n}:v=0:a=1[voice]`;
  return `${p.chapters.map((_c, i) => `[v${i}][a${i}]`).join("")}concat=n=${n}:v=1:a=1[vout][voice]`;
}

function musicChains(p: MixPlan, total: number): string[] {
  const m = p.music!;
  const first = p.chapters.length;
  const last = m.copies - 1;
  const label = (k: number) => (m.copies === 1 ? "bed" : `m${k}`);
  const segs = Array.from(
    { length: m.copies },
    (_x, k) =>
      `[${first + k}:a]aformat=sample_rates=${p.sampleRate}:channel_layouts=stereo,atrim=duration=${m.segLen},asetpts=PTS-STARTPTS[${label(k)}]`,
  );
  const fades = Array.from({ length: last }, (_x, j) => {
    const k = j + 1;
    const left = k === 1 ? "m0" : `mx${k - 1}`;
    const out = k === last ? "bed" : `mx${k}`;
    return `[${left}][m${k}]acrossfade=d=${m.xfade}:c1=qsin:c2=qsin[${out}]`;
  });
  const fadeIn = m.fadeIn > 0 ? `afade=t=in:d=${m.fadeIn},` : "";
  const shape = `[bed]volume=${m.volume},atrim=duration=${total},${fadeIn}afade=t=out:st=${r3(Math.max(0, total - p.tail))}:d=${p.tail}[mus]`;
  return [...segs, ...fades, shape, "[voice][mus]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[mix]"];
}

function loudnormChain(p: MixPlan, src: string): string {
  const base = `loudnorm=I=${TARGET_LUFS}:TP=${TARGET_TP}:LRA=${TARGET_LRA}`;
  const m = p.measured;
  const tailArgs = m
    ? `:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`
    : ":print_format=json";
  return `[${src}]${base}${tailArgs},aresample=${p.sampleRate}[aout]`;
}

/** Filter graph đầy đủ. Đầu vào: chương 0..N-1, rồi các bản nhạc. Đầu ra: [vout] (trừ lượt đo) và [aout]. */
export function buildMixGraph(p: MixPlan): string {
  const lens = segmentLengths(p.chapters.map((c) => c.duration), p.gap, p.tail);
  const total = r3(lens.reduce((a, b) => a + b, 0));
  const parts = [...chapterChains(p, lens), concatChain(p)];
  if (p.music) parts.push(...musicChains(p, total));
  parts.push(loudnormChain(p, p.music ? "mix" : "voice"));
  return parts.join(";");
}

/** Tham số ffmpeg cho một lượt: đo (`measure`) hoặc dựng ra file. */
export function buildRenderArgs(o: {
  files: readonly string[];
  music?: string;
  musicCopies?: number;
  graph: string;
  total: number;
  measure?: boolean;
  out?: string;
  sampleRate?: number;
}): string[] {
  const inputs = [
    ...o.files.flatMap((f) => ["-i", f]),
    ...(o.music ? Array.from({ length: o.musicCopies ?? 1 }, () => ["-i", o.music!]).flat() : []),
  ];
  const head = ["-y", "-hide_banner", "-nostats", ...inputs, "-filter_complex", o.graph];
  if (o.measure) return [...head, "-map", "[aout]", "-f", "null", "-"];
  if (!o.out) throw new Error("buildRenderArgs: lượt dựng cần out");
  return [
    ...head,
    "-map", "[vout]", "-map", "[aout]",
    "-c:v", "libx264", "-preset", "medium", "-crf", String(JOIN_CRF), "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k", "-ar", String(o.sampleRate ?? 48000),
    "-t", String(r3(o.total)),
    "-movflags", "+faststart", o.out,
  ];
}

/** Khối JSON cuối trong stderr của loudnorm `print_format=json`. */
export function parseLoudnorm(stderr: string): LoudnormMeasure {
  const blocks = stderr.match(/\{[^{}]*"input_i"[^{}]*\}/g);
  if (!blocks?.length) throw new Error("không đọc được số đo loudnorm từ ffmpeg");
  const j = JSON.parse(blocks[blocks.length - 1]!) as Record<string, string>;
  const keys = ["input_i", "input_tp", "input_lra", "input_thresh", "target_offset"] as const;
  const bad = keys.filter((k) => !Number.isFinite(Number(j[k])));
  if (bad.length) throw new Error(`tiếng câm hoặc số đo loudnorm không hữu hạn (${bad.map((k) => `${k}=${j[k]}`).join(", ")})`);
  return Object.fromEntries(keys.map((k) => [k, j[k]!])) as unknown as LoudnormMeasure;
}

const SLUG_MAX = 60;

/** Tên chương thành slug ASCII: bỏ dấu tiếng Việt, đ thành d, chữ thường, gạch nối. */
export function slugify(title: string): string {
  const s = title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX)
    .replace(/-+$/g, "");
  return s || "chuong";
}

/** `chuong-NN-<slug>.mp4`, NN đánh từ 01. */
export function splitFileName(index: number, title: string): string {
  return `chuong-${String(index + 1).padStart(2, "0")}-${slugify(title)}.mp4`;
}

/** Danh sách file tách chương kèm tên đầy đủ, mỗi dòng `file<TAB>tên`. Dùng làm tiêu đề khi đăng. */
export function splitTitlesTxt(titles: readonly string[]): string {
  return titles.map((t, i) => `${splitFileName(i, t)}\t${t}`).join("\n") + "\n";
}
