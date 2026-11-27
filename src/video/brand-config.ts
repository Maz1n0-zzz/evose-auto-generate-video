/**
 * `brands/<tên>/brand.config.json` — thông tin thương hiệu điền một lần, dùng cho mọi chương.
 *
 * Bộ nhận diện viết sẵn chỗ chừa dạng `{{TÊN}}` trong rules.md, frame.md và các khung HTML.
 * `video:brand` đọc file này, thay chỗ chừa rồi mới chép vào thư mục video. Lớp phủ logo
 * (`brand/overlay.png`) cũng dựng từ đây khi bộ nhận diện không có sẵn file PNG nào.
 *
 * Chỗ chừa dùng `{{...}}` chứ không dùng `__...__`: `video:build` coi `__[A-Z_]+__` là chỗ
 * người dựng khung chưa điền, còn `{{...}}` là việc của máy và phải hết trước khi chép.
 */

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { extname, join } from "node:path";
import { z } from "zod";

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "màu phải dạng #rrggbb");

export const FontFileSchema = z
  .object({
    family: z.string().min(1),
    /** Đường dẫn tính từ thư mục brand, phải nằm trong `fonts/`. */
    file: z.string().regex(/^fonts\/[^/]+\.(ttf|otf|woff2?)$/i, "font phải nằm trong fonts/ của brand"),
    weight: z.string().regex(/^\d{3}( \d{3})?$/, 'weight dạng "400" hoặc "100 900"'),
  })
  .strict();

export const BrandConfigSchema = z
  .object({
    /** Tên kênh, hiện ở khung kết và trong mô tả YouTube. */
    channelName: z.string().min(1),
    /** Tên series, in ở cột phải khung mở và giữa khung kết. */
    seriesName: z.string().min(1),
    /** Logo góc trên phải suốt video. PNG, JPG hoặc WebP, tính từ thư mục brand. `null` là không logo. */
    logo: z.string().min(1).nullable().default(null),
    colors: z
      .object({
        paper: hex.default("#f2f2f0"),
        ink: hex.default("#0a0a0a"),
        title: hex.default("#0a1532"),
        accent: hex.default("#2563eb"),
        accentSoft: hex.default("#dbe6fd"),
        dot: hex.default("#d6d6d1"),
        dim: hex.default("#4b5563"),
        mute: hex.default("#6b7280"),
        panel: hex.default("#ffffff"),
        alert: hex.default("#d64545"),
      })
      .strict()
      .default({
        paper: "#f2f2f0",
        ink: "#0a0a0a",
        title: "#0a1532",
        accent: "#2563eb",
        accentSoft: "#dbe6fd",
        dot: "#d6d6d1",
        dim: "#4b5563",
        mute: "#6b7280",
        panel: "#ffffff",
        alert: "#d64545",
      }),
    fonts: z
      .object({
        sans: z.string().min(1),
        mono: z.string().min(1),
        files: z.array(FontFileSchema).min(1),
      })
      .strict(),
    /** Câu kêu gọi đọc ở khung cuối của chương cuối mỗi tập. Không URL, không ký hiệu. */
    cta: z.string().min(1),
    /** Dòng chữ hiện trên khung kết, vd handle kênh hoặc tên miền. */
    ctaScreen: z.string().min(1),
    /** Dòng ghi công nhỏ trên khung kết và cuối mô tả YouTube. Rỗng là không có. */
    credit: z.string().default(""),
  })
  .strict();

export type BrandConfig = z.infer<typeof BrandConfigSchema>;

/** Lời kêu gọi đi qua TTS nên không được chứa thứ TTS đọc sai. */
const CTA_FORBIDDEN = /https?:\/\/|www\.|[%$&#+=@→]/;

export function parseBrandConfig(raw: unknown, source: string): BrandConfig {
  const r = BrandConfigSchema.safeParse(raw);
  if (!r.success) {
    throw new Error(`${source}: sai định dạng — ${r.error.issues.map((i) => `${i.path.join(".") || "(gốc)"}: ${i.message}`).join("; ")}`);
  }
  if (CTA_FORBIDDEN.test(r.data.cta)) {
    throw new Error(`${source}: cta là câu ĐỌC thành tiếng, không được có URL hay ký hiệu % $ & # + = @. Đưa URL vào ctaScreen.`);
  }
  return r.data;
}

const escapeHtml = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Bộ @font-face sinh từ `fonts.files`, cùng khuôn mà `video:brand` rút ra từ rules.md. */
export function fontFaces(cfg: BrandConfig): string {
  return cfg.fonts.files
    .map((f) => {
      const ext = extname(f.file).slice(1).toLowerCase();
      const format = ext === "ttf" ? "truetype" : ext === "otf" ? "opentype" : ext;
      return `@font-face { font-family: "${f.family}"; src: url("assets/${f.file}") format("${format}"); font-weight: ${f.weight}; }`;
    })
    .join("\n    ");
}

/** Bảng chỗ chừa. Chữ hiện trên khung đã escape HTML, chữ đọc (CTA) giữ nguyên. */
export function brandTokens(cfg: BrandConfig): Record<string, string> {
  const c = cfg.colors;
  return {
    CHANNEL: escapeHtml(cfg.channelName),
    SERIES: escapeHtml(cfg.seriesName),
    CTA: cfg.cta,
    CTA_SCREEN: escapeHtml(cfg.ctaScreen),
    CREDIT: escapeHtml(cfg.credit),
    FONT_SANS: cfg.fonts.sans,
    FONT_MONO: cfg.fonts.mono,
    FONT_FACES: fontFaces(cfg),
    C_PAPER: c.paper,
    C_INK: c.ink,
    C_TITLE: c.title,
    C_ACCENT: c.accent,
    C_ACCENT_SOFT: c.accentSoft,
    C_DOT: c.dot,
    C_DIM: c.dim,
    C_MUTE: c.mute,
    C_PANEL: c.panel,
    C_ALERT: c.alert,
  };
}

const TOKEN = /\{\{([A-Z_]+)\}\}/g;

/** Thay mọi `{{TÊN}}`. Gặp tên không có trong bảng thì ném lỗi, vì để sót là chữ `{{X}}` lên hình. */
export function renderTokens(text: string, tokens: Readonly<Record<string, string>>, source: string): string {
  const unknown = [...new Set([...text.matchAll(TOKEN)].map((m) => m[1] as string))].filter((k) => !(k in tokens));
  if (unknown.length) throw new Error(`${source}: chỗ chừa không có trong brand.config.json: ${unknown.map((k) => `{{${k}}}`).join(", ")}`);
  return text.replace(TOKEN, (_m, k: string) => tokens[k] as string);
}

const LOGO_EXT = new Set([".png", ".jpg", ".jpeg", ".webp"]);

/** Hộp logo trên lớp phủ 1920×1080: cao tối đa 36px, rộng tối đa 360px, cách mép phải 64px, mép trên 44px. */
export const LOGO_BOX = { maxW: 360, maxH: 36, right: 64, top: 44 } as const;

/** Kiểm logo trong config trỏ tới file ảnh có thật. Trả về đường dẫn tuyệt đối, hoặc null khi không dùng logo. */
export function resolveLogo(cfg: BrandConfig, brandDir: string, source: string): string | null {
  if (cfg.logo === null) return null;
  const ext = extname(cfg.logo).toLowerCase();
  if (!LOGO_EXT.has(ext)) {
    throw new Error(
      `${source}: logo "${cfg.logo}" phải là PNG, JPG hoặc WebP. SVG thì đổi sang PNG nền trong suốt trước, ` +
        `vd: rsvg-convert -h 144 logo.svg -o logo.png`,
    );
  }
  const p = join(brandDir, cfg.logo);
  if (!existsSync(p)) throw new Error(`${source}: không thấy file logo ${p}`);
  return p;
}

/** Tham số ffmpeg dựng lớp phủ trong suốt khổ w×h, logo (nếu có) ở góc trên phải. */
export function overlayFfmpegArgs(logo: string | null, out: string, w = 1920, h = 1080): string[] {
  const base = ["-y", "-v", "error", "-f", "lavfi", "-i", `color=c=black@0.0:s=${w}x${h},format=rgba`];
  if (!logo) return [...base, "-frames:v", "1", out];
  const { maxW, maxH, right, top } = LOGO_BOX;
  return [
    ...base,
    "-i", logo,
    "-filter_complex",
    `[1:v]scale=${maxW}:${maxH}:force_original_aspect_ratio=decrease,format=rgba[l];[0:v][l]overlay=W-w-${right}:${top}:format=auto,format=rgba[o]`,
    "-map", "[o]", "-frames:v", "1", out,
  ];
}

/** Dựng lớp phủ bằng ffmpeg. Chạy đồng bộ vì `video:brand` chạy từng bước theo thứ tự. */
export function writeOverlay(logo: string | null, out: string): void {
  const r = spawnSync("ffmpeg", overlayFfmpegArgs(logo, out), { encoding: "utf8" });
  if (r.error) throw new Error(`không chạy được ffmpeg để dựng lớp phủ: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`ffmpeg dựng lớp phủ thất bại (mã ${r.status}): ${r.stderr.trim()}`);
}
