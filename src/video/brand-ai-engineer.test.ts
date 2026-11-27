import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { plan } from "./brand.js";
import { REPO_ROOT, captionBandFor } from "./lib.js";

/* Bộ ai-engineer là hồ sơ THẬT trong repo, không phải fixture. Test này chạy đúng
 * `plan()` mà `npm run video:brand -- ai-engineer <dir>` chạy, rồi đọc lại thư mục. */

const BRAND = join(REPO_ROOT, "brands", "ai-engineer");
const read = (...p: string[]) => readFileSync(join(BRAND, ...p), "utf8");

/** Rộng và cao của một file PNG, đọc thẳng từ khối IHDR. */
function pngSize(path: string): { w: number; h: number } {
  const b = readFileSync(path);
  expect(b.subarray(1, 4).toString("ascii")).toBe("PNG");
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

const placeholders = (html: string) => [...new Set(html.match(/__[A-Z_]+__/g) ?? [])].sort();

let root: string;
let dir: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "ai-engineer-brand-test-"));
  dir = join(root, "video");
  mkdirSync(dir, { recursive: true });
  vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  rmSync(root, { recursive: true, force: true });
});

const files = () =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => join(e.parentPath, e.name).slice(dir.length + 1))
    .sort();

describe("video:brand ai-engineer", () => {
  test("chép đủ bộ file vào thư mục video", () => {
    plan(BRAND, "ai-engineer", dir).forEach((op) => op.run());
    expect(files()).toEqual(
      [
        "assets/brand/evose-horizontal-navy.svg",
        "assets/brand/evose-symbol-navy.svg",
        "assets/fonts/HankenGrotesk-VF.ttf",
        "assets/fonts/JetBrainsMono-Bold.ttf",
        "assets/fonts/JetBrainsMono-Regular.ttf",
        "brand/close.html",
        "brand/code.html",
        "brand/fonts.css",
        "brand/open.html",
        "brand/overlay.png",
        "brand/rules.md",
        "brand/video-frame.html",
        "frame.md",
      ].sort(),
    );
  });

  test("không có voice.json: dùng giọng tiếng Việt mặc định trong .env.local", () => {
    plan(BRAND, "ai-engineer", dir).forEach((op) => op.run());
    expect(files()).not.toContain("brand/voice.json");
  });

  test("fonts.css có đủ ba @font-face trỏ vào assets/fonts", () => {
    plan(BRAND, "ai-engineer", dir).forEach((op) => op.run());
    const css = readFileSync(join(dir, "brand", "fonts.css"), "utf8");
    expect(css.match(/@font-face/g)).toHaveLength(3);
    expect(css).toContain('url("assets/fonts/HankenGrotesk-VF.ttf")');
  });
});

describe("hồ sơ ai-engineer khai khổ ngang 1920×1080", () => {
  test("rules.md khai canvas 1920×1080 và dải phụ đề khớp captionBandFor(1080)", () => {
    const rules = read("brand", "rules.md");
    expect(rules).toMatch(/Canvas 1920×1080/);
    expect(rules).toContain("format: 1920x1080");
    const band = captionBandFor(1080);
    expect(rules).toContain(`y ${band.top}–${band.top + band.height}`);
  });

  test("vùng nội dung nằm trên dải phụ đề cả khi camera phóng 3%", () => {
    const rules = read("brand", "rules.md");
    const m = /y (\d+)–(\d+), x (\d+)–(\d+) ở MỌI thời điểm/.exec(rules);
    expect(m).not.toBeNull();
    const [top, bottom] = [Number(m![1]), Number(m![2])];
    const pushed = (y: number) => 540 + (y - 540) * 1.03;
    expect(pushed(bottom)).toBeLessThan(captionBandFor(1080).top);
    // logo của lớp phủ kết thúc ở y 80
    expect(pushed(top)).toBeGreaterThan(80);
  });

  test("lớp phủ là PNG 1920×1080", () => {
    expect(pngSize(join(BRAND, "overlays", "overlay-frame-ai-engineer.png"))).toEqual({ w: 1920, h: 1080 });
  });

  test("khung mở và kết là khổ ngang, đúng bộ chỗ chừa", () => {
    const open = read("brand", "open.html");
    const close = read("brand", "close.html");
    for (const html of [open, close]) {
      expect(html).toContain('data-width="1920" data-height="1080"');
      expect(html.trimStart().startsWith("<template>")).toBe(true);
    }
    expect(placeholders(open)).toEqual(
      ["__CHAPTER__", "__DURATION__", "__EPISODE__", "__HEADLINE__", "__ID__", "__SUB__"].sort(),
    );
    expect(placeholders(close)).toEqual(["__DURATION__", "__ID__"]);
  });

  test("khung kết không đặt logo giữa khung, vì lớp phủ đã có logo góc trên phải", () => {
    const close = read("brand", "close.html");
    expect(close).not.toMatch(/<img/);
    expect(close).not.toMatch(/aec-logo/);
    expect(close).toContain("Trở thành AI Engineer từ con số không");
  });

  test("khung mở vẽ xong mọi phần tử trước giây 0,3", () => {
    const open = read("brand", "open.html");
    expect(open).toMatch(/var READY = 0\.3;/);
    // Mọi tween vào khung bắt đầu ở giây 0 và kéo dài đúng READY.
    const intros = [...open.matchAll(/tl\.fromTo\("\.aeo-(?!bg|stage)[a-z-]+",.*duration: ([^,]+), ease: ease \}, ([\d.]+)\);/g)];
    expect(intros.length).toBe(5);
    for (const m of intros) {
      expect(m[1]).toBe("READY");
      expect(Number(m[2])).toBe(0);
    }
  });

  test("khung mở không còn ba cột xanh trông như biểu đồ", () => {
    expect(read("brand", "open.html")).not.toMatch(/aeo-bar/);
  });

  test("câu kêu gọi evose.ai chỉ ở chương cuối của tập", () => {
    expect(read("brand", "rules.md")).toMatch(/CHỈ có ở khung cuối của\s+chương cuối mỗi tập/);
  });
});

describe("khung chiếu code brand/code.html", () => {
  const code = read("brand", "code.html");
  // Chữ cái A tới N, không phải số: build.ts bắt chỗ chưa điền bằng /__[A-Z_]+__/,
  // chỗ chừa có chữ số sẽ lọt qua và khung render ra chữ "__L05__".
  const ROWS = "ABCDEFGHIJKLMN".split("");

  test("khổ ngang, bắt đầu bằng <template>", () => {
    expect(code.trimStart().startsWith("<template>")).toBe(true);
    expect(code).toContain('data-width="1920" data-height="1080"');
  });

  test("đúng bộ chỗ chừa: 14 dòng code, 14 số dòng, 14 mốc hiện, lịch tô sáng", () => {
    const want = ["__DURATION__", "__FILE__", "__FOCUS__", "__ID__"];
    for (const r of ROWS) want.push(`__LINE_${r}__`, `__AT_${r}__`, `__NUM_${r}__`);
    expect(placeholders(code)).toEqual(want.sort());
    expect(code.match(/class="cf-row"/g)).toHaveLength(14);
    expect(code).not.toMatch(/__[A-Z_]*\d[A-Z_\d]*__/);
  });

  test("mỗi dòng code nằm trong một hàng có data-reveal riêng, xoá được trọn hàng", () => {
    for (const r of ROWS) {
      expect(code).toMatch(
        new RegExp(`<div class="cf-row" data-reveal="__AT_${r}__">.*<span class="cf-no">__NUM_${r}__</span>.*__LINE_${r}__.*</div>`),
      );
    }
  });

  test("số dòng không còn đánh cứng 1 tới 14", () => {
    expect(code).not.toMatch(/<span class="cf-no">\d+<\/span>/);
  });

  test("mọi chỗ chừa đều khớp mẫu build.ts và có trong README", () => {
    const readme = read("README.md");
    const all = code.match(/__[A-Za-z0-9_]+__/g) ?? [];
    expect(all.length).toBeGreaterThan(0);
    for (const p of all) expect(p).toMatch(/^__[A-Z_]+__$/);
    // README gom dải bằng "__X_A__ tới __X_N__", nên dòng nào cũng phải thấy được ở dạng đó hoặc đứng riêng.
    for (const p of placeholders(code)) {
      const m = /^(__[A-Z]+_)([A-N])__$/.exec(p);
      const documented = readme.includes(`\`${p}\``) || (m !== null && readme.includes(`\`${m[1]}A__\` tới \`${m[1]}N__\``));
      expect(documented, `${p} chưa có trong README`).toBe(true);
    }
  });

  test("dòng đầu bắt đầu gõ trước giây 0,3 để thẻ code không trắng lâu", () => {
    expect(code).toMatch(/var FIRST_AT = 0\.3;/);
    expect(code).toMatch(/i === 0 \? Math\.min\(at, FIRST_AT\) : at/);
  });

  test("số dòng nhảy cóc thì vẽ dấu ngắt, và dấu ngắt có kiểu riêng", () => {
    expect(code).toMatch(/cur !== prev \+ 1\) row\.classList\.add\("cf-jump"\)/);
    expect(code).toMatch(/\.cf-row\.cf-jump::before \{ content: "\\22EF"/);
  });

  test("tắt ligature để >= không bị vẽ thành một ký hiệu", () => {
    expect(code).toMatch(/font-variant-ligatures:\s*none/);
  });

  test("selector GSAP đều gắn vào khung này, không selector trần", () => {
    // Hai khung code trong một video dùng chung tên class. Selector trần kéo cả khung kia.
    expect(code).not.toMatch(/tl\.(?:to|from|fromTo|set)\(\s*["']\./);
    expect(code).toContain(`var S = '[data-composition-id="__ID__"] '`);
  });

  test("tất định: không Math.random, không Date, không repeat vô hạn", () => {
    expect(code).not.toMatch(/Math\.random|Date\.|new Date|repeat:\s*-1/);
  });

  test("có chuyển động suốt khung: camera đẩy và lưới trôi theo __DURATION__", () => {
    expect(code).toMatch(/\.cf-stage", \{ scale: 1 \}, \{ scale: 1\.03, duration: D/);
    expect(code).toMatch(/\.cf-bg", \{ x: 0, y: 0 \}, \{ x: -26, y: -26, duration: D/);
  });
});

describe("khung chiếu video brand/video-frame.html", () => {
  const vf = read("brand", "video-frame.html");
  const px = (sel: string, prop: string) => {
    const block = new RegExp(`\\${sel} \\{([^}]*)\\}`).exec(vf);
    expect(block, sel).not.toBeNull();
    const m = new RegExp(`(?:^|[;\\s])${prop}: (\\d+)px`).exec(block![1]!);
    expect(m, `${sel} ${prop}`).not.toBeNull();
    return Number(m![1]);
  };

  test("khổ ngang, bắt đầu bằng <template>", () => {
    expect(vf.trimStart().startsWith("<template>")).toBe(true);
    expect(vf).toContain('data-width="1920" data-height="1080"');
  });

  test("đúng bộ chỗ chừa, mọi chỗ chừa khớp mẫu build.ts và có trong README", () => {
    expect(placeholders(vf)).toEqual(["__CLIP__", "__CREDIT__", "__DURATION__", "__ID__", "__LABEL__"]);
    const readme = read("README.md");
    const all = vf.match(/__[A-Za-z0-9_]+__/g) ?? [];
    for (const p of all) expect(p).toMatch(/^__[A-Z_]+__$/);
    for (const p of placeholders(vf)) expect(readme.includes(`\`${p}\``), `${p} chưa có trong README`).toBe(true);
  });

  test("ô video, nhãn và dòng nguồn nằm trong vùng nhúng y ≤ 880, x 130–1790", () => {
    for (const sel of [".vf-label", ".vf-box", ".vf-credit"]) {
      const left = px(sel, "left");
      const top = px(sel, "top");
      const h = px(sel, "height");
      expect(left).toBeGreaterThanOrEqual(130);
      expect(top).toBeGreaterThanOrEqual(120);
      expect(top + h).toBeLessThanOrEqual(880);
      if (sel !== ".vf-label") expect(left + px(sel, "width")).toBeLessThanOrEqual(1790);
    }
    // Không có camera đẩy: phóng 3% sẽ kéo mép dưới quá 880.
    expect(vf).not.toMatch(/scale:/);
  });

  test("ô video khớp lệnh video:stock ghi trong README", () => {
    const box = `${px(".vf-box", "left")},${px(".vf-box", "top")},${px(".vf-box", "width")},${px(".vf-box", "height")}`;
    expect(box).toBe("363,172,1194,672");
    expect(read("README.md")).toContain(`--box ${box}`);
  });

  test("theo luật nhúng video: muted, không crossorigin, không điều khiển video bằng script", () => {
    expect(vf).toMatch(/<video id="__ID__-clip" class="vf-video clip" src="__CLIP__" muted playsinline data-start="0" data-duration="__DURATION__"/);
    expect(vf).not.toMatch(/crossorigin|\.play\(|\.pause\(|currentTime/);
    expect(vf).toMatch(/<div class="vf-box">/);
  });

  test("tất định và selector gắn vào khung này", () => {
    expect(vf).not.toMatch(/Math\.random|Date\.|repeat:\s*-1/);
    expect(vf).not.toMatch(/tl\.(?:to|from|fromTo|set)\(\s*["']\./);
  });
});
