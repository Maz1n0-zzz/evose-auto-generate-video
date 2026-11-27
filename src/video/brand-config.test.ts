import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { brandTokens, fontFaces, overlayFfmpegArgs, parseBrandConfig, renderTokens, resolveLogo } from "./brand-config.js";
import { plan } from "./brand.js";
import { REPO_ROOT, facelessScriptsDir, frameRules, overlayPng, readRepoConfig } from "./lib.js";

const BASE = {
  channelName: "Kênh A & B",
  seriesName: "Series <thử>",
  logo: null,
  fonts: {
    sans: "Hanken Grotesk",
    mono: "JetBrains Mono",
    files: [{ family: "Hanken Grotesk", file: "fonts/HankenGrotesk-VF.ttf", weight: "100 900" }],
  },
  cta: "Đăng ký kênh để xem tập sau.",
  ctaScreen: "youtube.com/@kenh",
};

/** Rộng và cao của một file PNG, đọc thẳng từ khối IHDR. */
function pngSize(path: string): { w: number; h: number } {
  const b = readFileSync(path);
  expect(b.subarray(1, 4).toString("ascii")).toBe("PNG");
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

/** Giá trị alpha của một điểm ảnh, đọc bằng ffmpeg để khỏi tự giải nén PNG. */
function alphaAt(path: string, x: number, y: number): number {
  const r = spawnSync("ffmpeg", ["-v", "error", "-i", path, "-vf", `crop=1:1:${x}:${y},format=rgba`, "-f", "rawvideo", "-"], {
    maxBuffer: 1 << 20,
  });
  return (r.stdout as Buffer)[3] as number;
}

describe("parseBrandConfig", () => {
  test("điền mặc định cho màu và ghi công", () => {
    const cfg = parseBrandConfig(BASE, "x.json");
    expect(cfg.colors.accent).toBe("#2563eb");
    expect(cfg.credit).toBe("");
  });

  test("từ chối màu sai dạng và khoá lạ, nêu đường dẫn khoá", () => {
    expect(() => parseBrandConfig({ ...BASE, colors: { accent: "blue" } }, "x.json")).toThrow(/colors\.accent/);
    expect(() => parseBrandConfig({ ...BASE, colour: 1 }, "x.json")).toThrow(/x\.json/);
  });

  test("CTA là câu đọc nên cấm URL và ký hiệu TTS đọc sai", () => {
    expect(() => parseBrandConfig({ ...BASE, cta: "Vào https://a.b nhé" }, "x.json")).toThrow(/ctaScreen/);
    expect(() => parseBrandConfig({ ...BASE, cta: "Giảm 50% hôm nay" }, "x.json")).toThrow(/ký hiệu/);
  });

  test("font phải nằm trong fonts/ của brand", () => {
    const bad = { ...BASE, fonts: { ...BASE.fonts, files: [{ family: "X", file: "../X.ttf", weight: "400" }] } };
    expect(() => parseBrandConfig(bad, "x.json")).toThrow(/fonts\//);
  });
});

describe("chỗ chừa", () => {
  test("chữ hiện trên khung được escape, lời đọc giữ nguyên", () => {
    const t = brandTokens(parseBrandConfig(BASE, "x.json"));
    expect(t.CHANNEL).toBe("Kênh A &amp; B");
    expect(t.SERIES).toBe("Series &lt;thử&gt;");
    expect(t.CTA).toBe(BASE.cta);
  });

  test("fontFaces trỏ vào assets/fonts với đúng format", () => {
    expect(fontFaces(parseBrandConfig(BASE, "x.json"))).toBe(
      '@font-face { font-family: "Hanken Grotesk"; src: url("assets/fonts/HankenGrotesk-VF.ttf") format("truetype"); font-weight: 100 900; }',
    );
  });

  test("thay hết chỗ chừa, tên lạ thì ném lỗi kèm tên file", () => {
    expect(renderTokens("a {{X}} b {{X}}", { X: "1" }, "f")).toBe("a 1 b 1");
    expect(() => renderTokens("{{X}} {{Y}}", { X: "1" }, "rules.md")).toThrow(/rules\.md.*\{\{Y\}\}/);
  });

  test("giá trị có $& không bị hiểu là mẫu thay thế", () => {
    expect(renderTokens("{{X}}", { X: "$&$1" }, "f")).toBe("$&$1");
  });
});

describe("logo và lớp phủ", () => {
  let root: string;
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "brand-config-test-"));
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  test("logo SVG bị từ chối kèm cách đổi sang PNG", () => {
    const cfg = parseBrandConfig({ ...BASE, logo: "logo/a.svg" }, "x.json");
    expect(() => resolveLogo(cfg, root, "x.json")).toThrow(/rsvg-convert/);
  });

  test("logo không có file thì nêu đường dẫn", () => {
    const cfg = parseBrandConfig({ ...BASE, logo: "logo/a.png" }, "x.json");
    expect(() => resolveLogo(cfg, root, "x.json")).toThrow(/logo\/a\.png/);
  });

  test("không logo thì lớp phủ chỉ có khung trong suốt", () => {
    expect(overlayFfmpegArgs(null, "o.png")).not.toContain("-filter_complex");
  });
});

/* Bộ series-16x9 là bộ trung tính giao cho người khác. Test chạy đúng plan() của video:brand. */
describe("bộ series-16x9", () => {
  let root: string;
  let dir: string;
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "series-16x9-test-"));
    dir = join(root, "video");
    mkdirSync(dir, { recursive: true });
    vi.spyOn(console, "log").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
    rmSync(root, { recursive: true, force: true });
  });

  const allText = () =>
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile() && /\.(md|html|css|json)$/.test(e.name))
      .map((e) => [join(e.parentPath, e.name), readFileSync(join(e.parentPath, e.name), "utf8")] as const);

  test("lắp được, không còn chỗ chừa {{...}}, có brand.json và lớp phủ 1920×1080 mang logo", () => {
    plan(join(REPO_ROOT, "brands", "series-16x9"), "series-16x9", dir).forEach((op) => op.run());
    for (const [p, text] of allText()) expect(text, p).not.toMatch(/\{\{[A-Z_]+\}\}/);
    const brandJson = JSON.parse(readFileSync(join(dir, "brand", "brand.json"), "utf8"));
    expect(brandJson.name).toBe("series-16x9");
    expect(readFileSync(join(dir, "brand", "rules.md"), "utf8")).toContain(brandJson.cta);
    expect(readFileSync(join(dir, "brand", "close.html"), "utf8")).toContain(brandJson.ctaScreen);
    expect(readFileSync(join(dir, "brand", "fonts.css"), "utf8")).toContain("HankenGrotesk-VF.ttf");
    for (const f of ["open.html", "close.html", "code.html", "video-frame.html"]) expect(existsSync(join(dir, "brand", f))).toBe(true);
    const ov = join(dir, "brand", "overlay.png");
    expect(pngSize(ov)).toEqual({ w: 1920, h: 1080 });
    // Logo cao 36px sát mép phải: điểm giữa hộp logo có hình, góc trái trên trong suốt.
    expect(alphaAt(ov, 10, 10)).toBe(0);
    const alphas = [1700, 1750, 1800, 1830].map((x) => alphaAt(ov, x, 62));
    expect(Math.max(...alphas)).toBeGreaterThan(0);
  });

  test("bản lắp không mang dấu của bộ nhận diện mặc định của repo", () => {
    // Tên bộ mặc định lấy từ thư mục đầu của defaultOverlay trong video.config.json, vd "abc-brand-kit"
    // cho ra "abc". Bản đóng gói để defaultOverlay null nên không có gì để so.
    const def = readRepoConfig().defaultOverlay;
    const mark = def?.split("/")[0]?.split("-")[0]?.toLowerCase();
    plan(join(REPO_ROOT, "brands", "series-16x9"), "series-16x9", dir).forEach((op) => op.run());
    if (!mark) return;
    for (const [p, text] of allText()) expect(text.toLowerCase(), p).not.toContain(mark);
  });

  test("đổi màu nhấn trong config thì khung mở đổi theo", () => {
    const brand = join(root, "brands", "x");
    cpSync(join(REPO_ROOT, "brands", "series-16x9"), brand, { recursive: true });
    const cfg = JSON.parse(readFileSync(join(brand, "brand.config.json"), "utf8"));
    writeFileSync(join(brand, "brand.config.json"), JSON.stringify({ ...cfg, colors: { ...cfg.colors, accent: "#ff6600" }, logo: null }));
    plan(brand, "x", dir).forEach((op) => op.run());
    expect(readFileSync(join(dir, "brand", "open.html"), "utf8")).toContain("#ff6600");
    expect(alphaAt(join(dir, "brand", "overlay.png"), 1800, 62)).toBe(0);
  });
});

describe("video.config.json", () => {
  let root: string;
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "repo-config-test-"));
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  test("không có file thì mặc định là chưa có gì, chưa lắp brand thì dừng và nhắc video:brand", () => {
    expect(readRepoConfig(root)).toEqual({ defaultOverlay: null, defaultRules: null });
    expect(() => overlayPng(join(root, "v"), root)).toThrow(/video:brand/);
    expect(() => frameRules(join(root, "v"), root)).toThrow(/video:brand/);
  });

  test("có mặc định thì thư mục chưa lắp brand rơi về đó", () => {
    writeFileSync(join(root, "ov.png"), "x");
    writeFileSync(join(root, "rules.md"), "luật");
    writeFileSync(join(root, "video.config.json"), JSON.stringify({ defaultOverlay: "ov.png", defaultRules: "rules.md" }));
    expect(overlayPng(join(root, "v"), root)).toBe(join(root, "ov.png"));
    expect(frameRules(join(root, "v"), root)).toBe("luật");
  });

  test("thư mục đã lắp brand luôn dùng file của brand", () => {
    const v = join(root, "v");
    mkdirSync(join(v, "brand"), { recursive: true });
    writeFileSync(join(v, "brand", "overlay.png"), "x");
    writeFileSync(join(v, "brand", "rules.md"), "của brand");
    expect(overlayPng(v, root)).toBe(join(v, "brand", "overlay.png"));
    expect(frameRules(v, root)).toBe("của brand");
  });

  test("mặc định trỏ tới file không có thì báo rõ", () => {
    writeFileSync(join(root, "video.config.json"), JSON.stringify({ defaultOverlay: "khong-co.png" }));
    expect(() => overlayPng(join(root, "v"), root)).toThrow(/khong-co\.png/);
  });
});

describe("facelessScriptsDir", () => {
  let home: string;
  beforeEach(() => {
    home = mkdtempSync(join(tmpdir(), "faceless-home-"));
  });
  afterEach(() => rmSync(home, { recursive: true, force: true }));

  test("máy chưa cài skill nào vẫn chạy được nhờ bản chép trong vendor/", () => {
    expect(facelessScriptsDir({}, home)).toBe(join(REPO_ROOT, "vendor", "hyperframes-skills", "faceless-explainer", "scripts"));
    expect(existsSync(join(facelessScriptsDir({}, home), "frame-packets.mjs"))).toBe(true);
  });

  test("HF_SKILLS_DIR thắng bản chép, sai đường dẫn thì báo rõ", () => {
    const own = join(home, "skills");
    mkdirSync(join(own, "faceless-explainer", "scripts"), { recursive: true });
    expect(facelessScriptsDir({ HF_SKILLS_DIR: own }, home)).toBe(join(own, "faceless-explainer", "scripts"));
    expect(() => facelessScriptsDir({ HF_SKILLS_DIR: join(home, "khong-co") }, home)).toThrow(/HF_SKILLS_DIR/);
  });
});
