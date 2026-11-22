#!/usr/bin/env node
/**
 * `npm run video:stock -- <url> <out.mp4> --box x,y,w,h --start s --dur s --licence <txt> --author <txt> [--page <url>]`
 *
 * Tải một clip trực tiếp từ kho miễn phí, cắt đoạn, phóng và cắt khít vào khung `w×h`
 * (không viền đen), ra h264 30 hình/giây không tiếng. Ghi kèm `<out>.source.json`
 * (url, giấy phép, tác giả, ngày tải) để tra khi bị khiếu nại bản quyền.
 *
 * Chỉ nhận link https của năm kho đã kiểm trong
 * `docs/series-ai-engineer/nghien-cuu/nguon-minh-hoa.md`: Wikimedia Commons, Internet Archive,
 * NASA, Mixkit, Coverr. `x,y` của khung không đổi hình, chỉ ghi vào source.json và dùng để
 * cảnh báo khi khung ra ngoài vùng nhúng video y ≤ 880, x 130–1790.
 * Khung của `brands/ai-engineer/brand/video-frame.html` là `--box 363,172,1194,672`.
 */

import { createWriteStream, existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { pathToFileURL } from "node:url";
import { durationSec, run } from "./lib.js";

export const FPS = 30;
export const MAX_BYTES = 600 * 1024 * 1024;
/** User-Agent có tên: Wikimedia chặn User-Agent rỗng hoặc mặc định. */
export const USER_AGENT = "AI-auto-generate-video/2.1 (stock clip fetch for lecture videos)";
export const ALLOWED_HOSTS = [
  "upload.wikimedia.org",
  "commons.wikimedia.org",
  "archive.org",
  "images-assets.nasa.gov",
  "images.nasa.gov",
  "assets.mixkit.co",
  "mixkit.co",
  "coverr.co",
] as const;
/** Vùng nhúng video của bộ ai-engineer: phụ đề bắt đầu ở y 900. */
export const BAND = { left: 130, right: 1790, bottom: 880 } as const;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface StockArgs {
  url: string;
  out: string;
  box: Box;
  start: number;
  dur: number;
  licence: string;
  author: string;
  page?: string;
}

/** Host nằm trong danh sách, hoặc là tên miền con của một host trong danh sách. */
export function isAllowedHost(host: string): boolean {
  const h = host.toLowerCase();
  return ALLOWED_HOSTS.some((a) => h === a || h.endsWith(`.${a}`));
}

export function parseBox(s: string): Box {
  const parts = s.split(",").map((p) => p.trim());
  if (parts.length !== 4 || parts.some((p) => !/^\d+$/.test(p))) throw new Error(`--box cần bốn số nguyên x,y,w,h: ${s}`);
  const [x, y, w, h] = parts.map(Number) as [number, number, number, number];
  if (w <= 0 || h <= 0) throw new Error(`--box: rộng và cao phải lớn hơn 0: ${s}`);
  if (w % 2 || h % 2) throw new Error(`--box: h264 cần rộng và cao là số chẵn: ${s}`);
  if (x + w > 1920 || y + h > 1080) throw new Error(`--box ra ngoài khung 1920×1080: ${s}`);
  return { x, y, w, h };
}

export function bandWarnings(b: Box): string[] {
  const w: string[] = [];
  if (b.y + b.h > BAND.bottom) w.push(`khung kết thúc ở y ${b.y + b.h}, quá y ${BAND.bottom}: phụ đề sẽ che mép dưới`);
  if (b.x < BAND.left) w.push(`khung bắt đầu ở x ${b.x}, trước lề trái ${BAND.left}`);
  if (b.x + b.w > BAND.right) w.push(`khung kết thúc ở x ${b.x + b.w}, quá lề phải ${BAND.right}`);
  return w;
}

const VALUE_FLAGS = new Set(["--box", "--start", "--dur", "--licence", "--author", "--page"]);

export function parseStockArgs(argv: readonly string[], cwd: string): StockArgs {
  const pos: string[] = [];
  const v: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a === "--") continue;
    if (!a.startsWith("--")) {
      pos.push(a);
      continue;
    }
    if (!VALUE_FLAGS.has(a)) throw new Error(`cờ không biết: ${a}`);
    const val = argv[i + 1];
    if (val === undefined || VALUE_FLAGS.has(val)) throw new Error(`cờ ${a} thiếu giá trị`);
    v[a] = val;
    i++;
  }
  if (pos.length !== 2) throw new Error("cần đúng hai tham số: <url> <out.mp4>");
  const [url, out] = pos as [string, string];
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    throw new Error(`url hỏng: ${url}`);
  }
  if (u.protocol !== "https:") throw new Error(`chỉ nhận https: ${url}`);
  if (!isAllowedHost(u.hostname)) throw new Error(`host ${u.hostname} không nằm trong danh sách kho đã kiểm: ${ALLOWED_HOSTS.join(", ")}`);
  if (!/\.mp4$/i.test(out)) throw new Error(`file ra phải là .mp4: ${out}`);
  for (const f of ["--box", "--dur", "--licence", "--author"]) if (!v[f]?.trim()) throw new Error(`thiếu ${f}`);
  const start = v["--start"] === undefined ? 0 : Number(v["--start"]);
  const dur = Number(v["--dur"]);
  if (!Number.isFinite(start) || start < 0) throw new Error(`--start phải là số giây ≥ 0: ${v["--start"]}`);
  if (!Number.isFinite(dur) || dur <= 0 || dur > 120) throw new Error(`--dur phải trong (0, 120] giây: ${v["--dur"]}`);
  return {
    url: u.href,
    out: resolve(cwd, out),
    box: parseBox(v["--box"]!),
    start,
    dur,
    licence: v["--licence"]!.trim(),
    author: v["--author"]!.trim(),
    ...(v["--page"] ? { page: v["--page"] } : {}),
  };
}

/** Phóng cho phủ kín khung rồi cắt phần thừa: không viền đen, kể cả clip dọc hay 4:3. */
export function stockFilter(b: Box): string {
  return `scale=${b.w}:${b.h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${b.w}:${b.h},setsar=1,fps=${FPS},format=yuv420p`;
}

export function stockFfmpegArgs(input: string, a: Pick<StockArgs, "out" | "box" | "start" | "dur">): string[] {
  return [
    "-y", "-v", "error",
    "-ss", String(a.start), "-t", String(a.dur), "-i", input,
    "-vf", stockFilter(a.box),
    "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-g", String(FPS),
    "-an", "-movflags", "+faststart", a.out,
  ];
}

export function sourceJsonPath(out: string): string {
  return out.replace(/\.mp4$/i, "") + ".source.json";
}

export function sourceRecord(a: StockArgs, date: Date): Record<string, unknown> {
  return {
    url: a.url,
    ...(a.page ? { page: a.page } : {}),
    licence: a.licence,
    author: a.author,
    date: date.toISOString().slice(0, 10),
    start: a.start,
    dur: a.dur,
    box: a.box,
    file: basename(a.out),
  };
}

async function download(url: string, dest: string): Promise<number> {
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT }, redirect: "follow" });
  if (!res.ok || !res.body) throw new Error(`tải ${url} lỗi HTTP ${res.status}`);
  const finalHost = new URL(res.url).hostname;
  if (!isAllowedHost(finalHost)) throw new Error(`link chuyển hướng sang host lạ ${finalHost}`);
  const type = res.headers.get("content-type") ?? "";
  if (!/^(video\/|application\/octet-stream)/.test(type)) throw new Error(`không phải file video (content-type ${type || "trống"})`);
  const len = Number(res.headers.get("content-length") ?? 0);
  if (len > MAX_BYTES) throw new Error(`file nặng ${(len / 1e6).toFixed(0)} MB, quá trần ${MAX_BYTES / 1e6} MB. Lấy bản chuyển mã nhỏ hơn`);
  let bytes = 0;
  const cap = new Transform({
    transform(chunk: Buffer, _e, cb) {
      bytes += chunk.length;
      cb(bytes > MAX_BYTES ? new Error(`vượt trần ${MAX_BYTES / 1e6} MB khi đang tải`) : null, chunk);
    },
  });
  await pipeline(Readable.fromWeb(res.body as import("node:stream/web").ReadableStream), cap, createWriteStream(dest));
  return bytes;
}

async function main(): Promise<void> {
  const a = parseStockArgs(process.argv.slice(2), process.env.INIT_CWD ?? process.cwd());
  for (const w of bandWarnings(a.box)) console.log(`  ⚠ ${w}`);
  const tmp = mkdtempSync(join(tmpdir(), "video-stock-"));
  try {
    const src = join(tmp, "source.bin");
    const bytes = await download(a.url, src);
    console.log(`  đã tải ${(bytes / 1e6).toFixed(1)} MB`);
    await run("ffmpeg", stockFfmpegArgs(src, a), tmp);
    const got = await durationSec(a.out);
    if (got < a.dur - 0.1) throw new Error(`clip ra chỉ dài ${got.toFixed(2)} giây, yêu cầu ${a.dur}: nguồn ngắn hơn --start + --dur`);
    const meta = sourceJsonPath(a.out);
    writeFileSync(meta, JSON.stringify(sourceRecord(a, new Date()), null, 2) + "\n");
    console.log(`✓ ${a.out} (${a.box.w}×${a.box.h}, ${got.toFixed(2)} giây)`);
    console.log(`✓ ${meta}`);
  } finally {
    if (existsSync(tmp)) rmSync(tmp, { recursive: true, force: true });
  }
}

const entry = process.argv[1] ? pathToFileURL(process.argv[1]).href : "";
if (import.meta.url === entry) {
  main().catch((e) => {
    console.error(`✗ video:stock: ${e instanceof Error ? e.message : e}`);
    process.exit(1);
  });
}
