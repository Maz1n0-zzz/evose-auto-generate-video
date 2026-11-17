/**
 * Phần thuần của `video:join`: tính độ dài đoạn, kế hoạch lặp nhạc, dựng filter graph ffmpeg,
 * đọc số đo loudnorm, đặt tên file tách chương. Không chạy lệnh nào, để test được hết.
 *
 * Mỗi chương thành một đoạn: giữ nguyên tiếng tới hết, chỉ tắt dần 35 ms cuối của PHẦN CÓ TIẾNG
 * (đủ xoá tiếng click khi bản đọc dừng giữa chữ ở −15 dBFS, gần như không chạm vào chữ), rồi đệm
 * lặng 80 ms, đệm tiếp một quãng nghỉ và giữ khung cuối. Chương cuối đệm đuôi thay cho quãng nghỉ.
 * Mốc tắt dần tính bằng MẪU trên PCM đã giải mã (`soundEndSample`): file chương hay kết thúc bằng
 * 10–50 ms lặng số sau một cú cắt cứng, tắt dần ở cuối file thì chỉ làm mờ khoảng lặng đó.
 * Bản trước nối đuôi nhả là 80 ms cuối đảo ngược: đoạn đảo ngược mở đầu bằng chính khoảng lặng số
 * đó, nên mối nối thành một lỗ 30–40 ms rồi tiếng bật lại (đo tập 6, chương 3 và 4).
 * Nhạc nền: cắt đoạn đuôi tự tắt của bản nhạc, lặp các bản bằng crossfade, tắt dần trong đuôi.
 * Cuối cùng loudnorm hai lượt về −14 LUFS, đỉnh thật −2 dBTP: mã hoá AAC đẩy đỉnh thật lên
 * thêm vài phần mười dB (đo 18/11/2026: −1,5 trước mã hoá thành −1,3 sau), nên đặt −2 để bản
 * xuất còn dưới −1,5.
 */

export const SEAM_GAP_SEC = 0.8;
/** Lặng đệm sau mẫu cuối của mỗi chương, trước quãng nghỉ. */
export const SEAM_RELEASE_SEC = 0.08;
/** Tắt dần kết thúc ở mẫu có tiếng cuối cùng, đủ xoá click mà không nuốt chữ. */
export const SEAM_FADE_SEC = 0.035;
/** Biên độ dưới mức này (≈ −80 dBFS) coi là lặng khi tìm mẫu có tiếng cuối cùng. */
export const SILENCE_THRESHOLD = 1e-4;
export const END_TAIL_SEC = 2.5;
export const MUSIC_FADE_IN_SEC = 0.5;
export const MUSIC_TRIM_TAIL_SEC = 4;
export const MUSIC_XFADE_SEC = 3;
export const TARGET_LUFS = -14;
export const TARGET_TP = -2;
export const TARGET_LRA = 11;
/** Cùng mức với build.ts: crf cao hơn làm bẩn vùng gần đen (đo 10/11/2026). */
export const JOIN_CRF = 15;

const r3 = (n: number): number => Number(n.toFixed(3));

/** Độ dài từng đoạn trong tập: chương + quãng nghỉ, chương cuối + đuôi. */
export function segmentLengths(durations: readonly number[], gap: number, tail: number): number[] {
  return durations.map((d, i) => r3(d + (i === durations.length - 1 ? tail : gap)));
}

/** Độ dài đoạn của từng chương: phần nội dung là hình hoặc tiếng cộng lặng đệm,
 *  lấy cái dài hơn, rồi cộng quãng nghỉ (chương cuối cộng đuôi). Mốc chapters.txt tính từ đây. */
export function planSegmentLengths(
  chapters: readonly { duration: number; audioDuration: number }[],
  gap: number,
  tail: number,
  release: number,
): number[] {
  return segmentLengths(chapters.map((c) => r3(Math.max(c.duration, c.audioDuration + release))), gap, tail);
}

export interface SoundEnd {
  /** Tổng số khung (mẫu mỗi kênh) đã giải mã. */
  frames: number;
  /** Chỉ số khung ngay sau khung có tiếng cuối cùng; 0 nếu cả luồng lặng. */
  soundEnd: number;
}

/** Quét PCM float32 little-endian xen kênh (đầu ra `ffmpeg -f f32le`) theo từng khối, tìm khung
 *  có tiếng cuối cùng. Khối được cắt ở bất cứ byte nào, phần dư giữ lại cho khối sau. */
export function createSoundEndScanner(
  channels: number,
  threshold: number = SILENCE_THRESHOLD,
): { push(chunk: Buffer): void; result(): SoundEnd } {
  const frameBytes = 4 * channels;
  let frames = 0;
  let soundEnd = 0;
  let rest: Buffer = Buffer.alloc(0);
  return {
    push(chunk) {
      const buf = rest.length ? Buffer.concat([rest, chunk]) : chunk;
      const n = Math.floor(buf.length / frameBytes);
      for (let f = 0; f < n; f++) {
        for (let c = 0; c < channels; c++) {
          if (Math.abs(buf.readFloatLE((f * channels + c) * 4)) > threshold) {
            soundEnd = frames + f + 1;
            break;
          }
        }
      }
      frames += n;
      rest = Buffer.from(buf.subarray(n * frameBytes));
    },
    result: () => ({ frames, soundEnd }),
  };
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
  /** `audioDuration` là độ dài luồng tiếng, có thể ngắn hơn `duration` của file.
   *  `soundEndSample` là khung ngay sau khung có tiếng cuối cùng, đếm trên PCM đã giải mã. */
  chapters: readonly { duration: number; audioDuration: number; soundEndSample: number }[];
  gap: number;
  tail: number;
  /** Độ dài lặng đệm sau mẫu tiếng cuối mỗi chương. */
  release: number;
  /** Độ dài tắt dần kết thúc ở mẫu có tiếng cuối cùng. */
  fade: number;
  sampleRate: number;
  music?: { volume: number; copies: number; segLen: number; xfade: number; fadeIn: number };
  /** Có số đo lượt một thì lượt hai chuẩn hoá tuyến tính; không có thì in số đo ra stderr. */
  measured?: LoudnormMeasure;
  /** Lượt đo chỉ cần tiếng, không giải mã hình. */
  audioOnly?: boolean;
}

function chapterChains(p: MixPlan, lens: readonly number[]): string[] {
  const fadeLen = Math.round(p.fade * p.sampleRate);
  return p.chapters.flatMap((c, i) => {
    const L = lens[i]!;
    const segSamples = Math.round(L * p.sampleRate);
    const fadeStart = Math.max(0, c.soundEndSample - fadeLen);
    const nb = Math.max(1, c.soundEndSample - fadeStart);
    // asetpts=N/SR/TB: mốc thời gian là đúng số mẫu đã giải mã, nên start_sample và end_sample
    // trỏ đúng khung đã đo khi quét PCM. afade kiểu out làm lặng mọi mẫu sau khi tắt xong.
    const a =
      `[${i}:a]asetpts=N/SR/TB,afade=t=out:start_sample=${fadeStart}:nb_samples=${nb}:curve=qsin,` +
      `apad=whole_len=${segSamples},atrim=end_sample=${segSamples},asetpts=PTS-STARTPTS[a${i}]`;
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
  const lens = planSegmentLengths(p.chapters, p.gap, p.tail, p.release);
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
