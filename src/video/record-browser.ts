#!/usr/bin/env node
/**
 * `npm run video:record-browser -- <url> <steps.json> <out.mp4>` — quay một trang web theo kịch bản.
 *
 * Chrome chạy ẩn hoàn toàn (headless, profile tạm riêng), không mở cửa sổ, không giành tiêu điểm.
 * Không quay theo thời gian thật: kịch bản được dịch trước thành danh sách khung hình, mỗi khung
 * chạy thao tác của nó rồi chụp một ảnh. Nhờ vậy file ra luôn đúng 30 hình/giây và đúng số khung,
 * dù máy chụp nhanh hay chậm. Giá phải trả: hoạt hình CSS/JS của chính trang chạy theo đồng hồ
 * thật, nên trong video chúng trông chậm hơn ngoài đời.
 *
 * steps.json là một mảng bước:
 *   { "do": "wait",   "s": 1 }
 *   { "do": "scroll", "by": 1500, "s": 3, "ease": "inOut" }    // hoặc "to": <y tuyệt đối>
 *   { "do": "click",  "selector": "a.mw-logo", "s": 0.5 }      // s = thời gian giữ sau cú bấm
 *   { "do": "type",   "selector": "#searchInput", "text": "agent", "cps": 12 }
 *
 * Cuộn tính y từ 0 ở đầu kịch bản. Trang ngắn hơn đích cuộn thì trình duyệt tự dừng ở đáy.
 * Đặt CHROME_PATH nếu Chrome không nằm ở chỗ cài thường gặp trên macOS hay Linux.
 */

import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { z } from "zod";
// @ts-expect-error file JS thuần, không có khai báo kiểu
import { findChromePath } from "../../scripts/capture-helpers.js";

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const DEFAULT_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

/** Chrome dùng để quay: CHROME_PATH, rồi các chỗ cài thường gặp trên macOS và Linux. */
function chromePath(): string {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const found = findChromePath({ env: process.env, home: homedir(), exists: existsSync });
  if (!found) throw new Error("không thấy Chrome hay Chromium. Cài Chrome hoặc đặt CHROME_PATH trỏ tới file chạy của trình duyệt.");
  return found;
}
/** Giữ màn hình sau cú bấm khi bước click không ghi `s`. */
export const CLICK_HOLD_SEC = 0.5;
export const DEFAULT_CPS = 12;

const sec = z.number().positive().max(600);
export const StepSchema = z.discriminatedUnion("do", [
  z.object({ do: z.literal("wait"), s: sec }).strict(),
  z
    .object({
      do: z.literal("scroll"),
      s: sec,
      by: z.number().optional(),
      to: z.number().min(0).optional(),
      ease: z.enum(["linear", "inOut"]).default("inOut"),
    })
    .strict()
    .refine((v) => (v.by === undefined) !== (v.to === undefined), { message: "scroll cần đúng một trong hai: by hoặc to" }),
  z.object({ do: z.literal("click"), selector: z.string().min(1), s: sec.optional() }).strict(),
  z
    .object({ do: z.literal("type"), selector: z.string().min(1), text: z.string().min(1), cps: z.number().positive().max(100).optional() })
    .strict(),
]);
export const StepsSchema = z.array(StepSchema).min(1);
export type Step = z.infer<typeof StepSchema>;

export type Action =
  | { kind: "scrollTo"; y: number }
  | { kind: "click"; selector: string }
  | { kind: "focus"; selector: string }
  | { kind: "keys"; text: string };

/** Một khung hình của bản quay: các thao tác chạy trước khi chụp khung đó. */
export interface FramePlan {
  actions: Action[];
}

export function parseSteps(raw: unknown): Step[] {
  const r = StepsSchema.safeParse(raw);
  if (!r.success) {
    throw new Error(`steps.json sai định dạng — ${r.error.issues.map((i) => `${i.path.join(".") || "(gốc)"}: ${i.message}`).join("; ")}`);
  }
  return r.data;
}

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const frames = (s: number, fps: number) => Math.max(1, Math.round(s * fps));

/** Dịch kịch bản thành danh sách khung. Hàm thuần, không đụng trình duyệt. */
export function compileSteps(steps: readonly Step[], fps = FPS): FramePlan[] {
  const out: FramePlan[] = [];
  let y = 0;
  for (const st of steps) {
    if (st.do === "wait") {
      for (let i = 0; i < frames(st.s, fps); i++) out.push({ actions: [] });
    } else if (st.do === "scroll") {
      const from = y;
      const to = st.to !== undefined ? st.to : Math.max(0, from + st.by!);
      const n = frames(st.s, fps);
      const ease = st.ease === "linear" ? (t: number) => t : easeInOut;
      for (let i = 1; i <= n; i++) out.push({ actions: [{ kind: "scrollTo", y: Math.round(from + (to - from) * ease(i / n)) }] });
      y = to;
    } else if (st.do === "click") {
      const n = frames(st.s ?? CLICK_HOLD_SEC, fps);
      out.push({ actions: [{ kind: "click", selector: st.selector }] });
      for (let i = 1; i < n; i++) out.push({ actions: [] });
    } else {
      const cps = st.cps ?? DEFAULT_CPS;
      const chars = [...st.text];
      const n = Math.max(1, Math.ceil((chars.length / cps) * fps));
      let typed = 0;
      for (let i = 1; i <= n; i++) {
        const upto = i === n ? chars.length : Math.min(chars.length, Math.floor((i * cps) / fps));
        const actions: Action[] = i === 1 ? [{ kind: "focus", selector: st.selector }] : [];
        if (upto > typed) actions.push({ kind: "keys", text: chars.slice(typed, upto).join("") });
        typed = upto;
        out.push({ actions });
      }
    }
  }
  return out;
}

/** ffmpeg nhận chuỗi JPEG qua stdin, ra h264 1920×1080 30 hình/giây. */
export function encoderArgs(out: string, fps = FPS): string[] {
  return [
    "-y", "-v", "error",
    "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-",
    "-vf", `scale=${WIDTH}:${HEIGHT}:flags=lanczos:in_range=pc:out_range=tv,setsar=1,format=yuv420p`,
    "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-g", String(fps), "-r", String(fps),
    "-an", "-movflags", "+faststart", out,
  ];
}

export interface RecordArgs {
  url: string;
  steps: string;
  out: string;
}

export function parseRecordArgs(argv: readonly string[], cwd: string): RecordArgs {
  const pos = argv.filter((a) => a !== "--");
  if (pos.length !== 3) throw new Error("cần đúng ba tham số: <url> <steps.json> <out.mp4>");
  const [url, steps, out] = pos as [string, string, string];
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    throw new Error(`url hỏng: ${url}`);
  }
  if (!["http:", "https:", "file:"].includes(u.protocol)) throw new Error(`chỉ nhận http, https hoặc file: ${url}`);
  if (!/\.mp4$/i.test(out)) throw new Error(`file ra phải là .mp4: ${out}`);
  return { url: u.href, steps: resolve(cwd, steps), out: resolve(cwd, out) };
}

async function record(a: RecordArgs, plan: FramePlan[]): Promise<void> {
  const { default: puppeteer } = await import("puppeteer-core");
  const profile = mkdtempSync(join(tmpdir(), "record-browser-"));
  const browser = await puppeteer.launch({
    executablePath: chromePath(),
    headless: true,
    userDataDir: profile,
    defaultViewport: { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 },
    args: ["--hide-scrollbars", "--mute-audio", "--no-first-run", "--no-default-browser-check", `--window-size=${WIDTH},${HEIGHT}`],
  });
  const ff = spawn("ffmpeg", encoderArgs(a.out), { stdio: ["pipe", "inherit", "inherit"] });
  const ffDone = new Promise<void>((res, rej) => {
    ff.on("close", (c) => (c === 0 ? res() : rej(new Error(`ffmpeg thoát mã ${c}`))));
    ff.on("error", rej);
  });
  try {
    const page = await browser.newPage();
    await page.goto(a.url, { waitUntil: "networkidle2", timeout: 60_000 });
    // Cuộn mượt của trang làm vị trí trễ sau lệnh scrollTo, khung chụp ra lệch kịch bản.
    await page.addStyleTag({ content: "html,body{scroll-behavior:auto!important}" });
    const cdp = await page.createCDPSession();
    for (const [i, f] of plan.entries()) {
      for (const act of f.actions) {
        if (act.kind === "scrollTo") await page.evaluate((y) => window.scrollTo(0, y), act.y);
        else if (act.kind === "click") await page.click(act.selector);
        else if (act.kind === "focus") await page.focus(act.selector);
        else await page.keyboard.type(act.text);
      }
      const shot = (await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 92 })) as { data: string };
      if (!ff.stdin.write(Buffer.from(shot.data, "base64"))) await new Promise((r) => ff.stdin.once("drain", r));
      if (i % 30 === 0) process.stdout.write(`\r  khung ${i + 1}/${plan.length}`);
    }
    process.stdout.write(`\r  khung ${plan.length}/${plan.length}\n`);
    ff.stdin.end();
    await ffDone;
  } catch (e) {
    ff.kill("SIGKILL");
    throw e;
  } finally {
    // Chrome ẩn có lúc không tự thoát: đợi tối đa 5 giây rồi giết hẳn.
    const proc = browser.process();
    await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 5000))]);
    if (proc && proc.exitCode === null) proc.kill("SIGKILL");
    rmSync(profile, { recursive: true, force: true });
  }
}

async function main(): Promise<void> {
  const a = parseRecordArgs(process.argv.slice(2), process.env.INIT_CWD ?? process.cwd());
  const plan = compileSteps(parseSteps(JSON.parse(readFileSync(a.steps, "utf8"))));
  console.log(`▶ ${a.url}: ${plan.length} khung, ${(plan.length / FPS).toFixed(2)} giây`);
  await record(a, plan);
  console.log(`✓ ${a.out}`);
}

const entry = process.argv[1] ? pathToFileURL(process.argv[1]).href : "";
if (import.meta.url === entry) {
  main().catch((e) => {
    console.error(`✗ video:record-browser: ${e instanceof Error ? e.message : e}`);
    process.exit(1);
  });
}
