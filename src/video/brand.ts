#!/usr/bin/env node
/**
 * `npm run video:brand -- <tên-brand> <thư mục video>` — lắp một bộ nhận diện vào video.
 *
 * Thay cho tám lệnh `cp` gõ tay. Chép từ `brands/<tên>/` vào thư mục video đúng chỗ
 * mà từng phần của pipeline đi tìm:
 *
 *   brand/rules.md  → <dir>/brand/rules.md          packets.ts đọc, nhét vào _dispatch.md
 *   brand/frame.md  → <dir>/frame.md                worker đọc, captions.mjs lấy token
 *   (rút từ rules)  → <dir>/brand/fonts.css         build.ts dùng thay bộ font mặc định
 *   overlays/*.png  → <dir>/brand/overlay.png       lib.ts overlayPng() đọc
 *   caption-skin    → <dir>/.hyperframes/caption-skin.html
 *   voice.json      → <dir>/brand/voice.json        voice.ts đè ELEVENLABS_VOICE_ID
 *   fonts/*         → <dir>/assets/fonts/
 *   logo/*-gold.*   → <dir>/assets/brand/       bộ nào không có file -gold. thì chép mọi
 *                                                 file ảnh trong logo/; thư mục đích được
 *                                                 dọn trước khi chép
 *   brand/open|close.html → <dir>/brand/            mẫu để chép tay vào compositions/frames
 *
 * KIỂM HẾT RỒI MỚI GHI. Hỏng nửa chừng là tệ nhất: thư mục còn lại một nửa bộ mặc định
 * một nửa bộ brand, video vẫn render ra và không ai nhìn log.
 *
 * Không có brand nào thì pipeline vẫn chạy bằng bộ mặc định khai ở video.config.json.
 *
 *   brand.config.json → thay chỗ chừa {{...}} trong rules.md, frame.md và các khung HTML,
 *                       dựng brand/overlay.png từ logo khi overlays/ không có PNG nào,
 *                       ghi <dir>/brand/brand.json cho video:join đọc dòng ghi công
 */

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { BrandVoiceSchema, REPO_ROOT, projectDir, readJsonFile } from "./lib.js";
import { brandTokens, parseBrandConfig, renderTokens, resolveLogo, writeOverlay, type BrandConfig } from "./brand-config.js";

const BRANDS_DIR = join(REPO_ROOT, "brands");

/** Skin phụ đề mặc định mà `video:new` chép vào mọi video. Brand không có skin riêng
 *  thì lắp lại bản này: build.ts cần skin để tìm `--cap-band-top`, xoá đi là gãy build. */
export const TEMPLATE_SKIN = join(REPO_ROOT, "template", ".hyperframes", "caption-skin.html");

/** Vùng trong rules.md chứa bộ @font-face chính thức của brand. Phải có mốc, nếu không
 *  một khối @font-face nêu làm ví dụ phản diện cũng bị rút nhầm vào fonts.css. */
export const FONT_REGION = /<!--\s*fonts:start\s*-->([\s\S]*?)<!--\s*fonts:end\s*-->/;

/** Bốn móc build.ts và captions.mjs cần có trong caption skin. */
export const SKIN_HOOKS: [RegExp, string][] = [
  [/^\s*var GROUPS = .*;$/m, "dòng `var GROUPS = ...;`"],
  [/var DURATION = 0;/, "dòng `var DURATION = 0;`"],
  [/<style data-brand-tokens><\/style>/, "chỗ chừa `<style data-brand-tokens></style>`"],
  [/data-composition-id="captions"/, 'thuộc tính `data-composition-id="captions"`'],
  [/__timelines\["captions"\]/, 'khoá `window.__timelines["captions"]`'],
];

/** build.ts vá `font-weight: 400; font-style: normal;` vào captions.html. Chuỗi đó do
 *  captions.mjs sinh ra từ MỘT file font nét 400 (tên chứa book/regular/roman, hoặc không
 *  chứa từ nét nào). Không có file đó thì `npm run video:build` ném lỗi khó truy.
 *  Đây là phỏng đoán theo TÊN FILE, không mở font ra đọc — đủ làm chốt chặn, không phải bằng chứng. */
export function hasWeight400Font(files: string[]): boolean {
  const weightWord = /black|heavy|ultra|extrabold|semibold|demibold|bold|medium|light|thin/i;
  return files.some((f) => {
    const stem = f.replace(/\.(woff2|woff|ttf|otf)$/i, "");
    const m = /(?:^|[^0-9])([1-9]00)(?![0-9a-z])/.exec(stem.toLowerCase());
    if (m) return Number(m[1]) === 400;
    return !weightWord.test(stem);
  });
}

const isFontFile = (f: string) => /\.(woff2|woff|ttf|otf)$/i.test(f);

function listFiles(dir: string, filter?: (f: string) => boolean): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && (!filter || filter(e.name)))
    .map((e) => e.name)
    .sort();
}

function listBrands(): string[] {
  if (!existsSync(BRANDS_DIR)) return [];
  return readdirSync(BRANDS_DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
}

export interface Op {
  label: string;
  run(): void;
}

/** Kiểm toàn bộ bộ nhận diện và dựng danh sách việc. Ném lỗi là chưa ghi gì cả. */
export function plan(brand: string, name: string, dir: string, templateSkin: string = TEMPLATE_SKIN): Op[] {
  const ops: Op[] = [];
  const add = (label: string, run: () => void) => ops.push({ label, run });
  const need = (p: string, why: string) => {
    if (!existsSync(p)) throw new Error(`brands/${name} thiếu ${p.slice(brand.length + 1)} — ${why}`);
    return p;
  };

  // --- thông tin thương hiệu (tuỳ chọn): chỗ chừa {{...}} trong các file chữ ---
  const configPath = join(brand, "brand.config.json");
  const cfg: BrandConfig | null = existsSync(configPath) ? parseBrandConfig(readJsonFile(configPath), configPath) : null;
  const tokens = cfg ? brandTokens(cfg) : null;
  const logo = cfg ? resolveLogo(cfg, brand, configPath) : null;
  /** Đọc một file chữ của brand, đã thay chỗ chừa khi brand có brand.config.json. */
  const readText = (p: string): string => {
    const text = readFileSync(p, "utf8");
    return tokens ? renderTokens(text, tokens, p) : text;
  };

  // --- luật và hợp đồng bố cục ---
  const rulesPath = need(join(brand, "brand", "rules.md"), "packets.ts cần nó, thiếu là rơi về luật mặc định");
  const framePath = need(join(brand, "brand", "frame.md"), "worker và captions.mjs đọc nó");
  const rules = readText(rulesPath);
  const frame = readText(framePath);

  // --- bộ @font-face rút từ rules.md, chỉ trong vùng có mốc ---
  const region = FONT_REGION.exec(rules);
  if (!region?.[1]) {
    throw new Error(
      `brands/${name}/brand/rules.md thiếu mốc <!-- fonts:start --> ... <!-- fonts:end -->. ` +
        `build.ts cần bộ @font-face từ vùng đó, và rút cả file thì một khối nêu làm ví dụ cũng bị lấy nhầm.`,
    );
  }
  const faces = region[1].match(/@font-face\s*\{[^}]*\}/g) ?? [];
  if (!faces.length) throw new Error(`brands/${name}/brand/rules.md: vùng fonts không có khối @font-face nào.`);

  const fontFiles = listFiles(join(brand, "fonts"), isFontFile);
  if (!fontFiles.length) throw new Error(`brands/${name}/fonts không có file font nào.`);
  const facesWithoutUrl = faces.filter((f) => !/url\(\s*["']?assets\/fonts\/[^"')]+["']?\s*\)/.test(f));
  if (facesWithoutUrl.length) {
    throw new Error(
      `brands/${name}/brand/rules.md: ${facesWithoutUrl.length} khối @font-face không trỏ tới assets/fonts/... — ` +
        `không kiểm được file có thật hay không.`,
    );
  }
  const wanted = faces.flatMap((f) =>
    [...f.matchAll(/url\(\s*["']?assets\/fonts\/([^"')]+)["']?\s*\)/g)].map((m) => m[1] as string),
  );
  const missingFonts = [...new Set(wanted)].filter((f) => !fontFiles.includes(f));
  if (missingFonts.length) {
    throw new Error(`brands/${name}/brand/rules.md trỏ tới font không có trong fonts/: ${missingFonts.join(", ")}`);
  }
  if (!hasWeight400Font(fontFiles)) {
    throw new Error(
      `brands/${name}/fonts không có file font nét 400. build.ts vá chuỗi ` +
        `"font-weight: 400; font-style: normal;" vào captions.html, chuỗi đó chỉ sinh ra khi ` +
        `có một file nét 400 (vd AcuminPro-Book.woff2). Thêm file đó rồi chạy lại.`,
    );
  }

  // --- lớp phủ: đúng một .png, không để thứ tự thư mục quyết định ---
  const overlayDir = join(brand, "overlays");
  const pngs = listFiles(overlayDir, (f) => f.toLowerCase().endsWith(".png"));
  // Có brand.config.json mà không có PNG sẵn thì dựng lớp phủ từ logo trong config.
  const buildOverlay = pngs.length === 0 && cfg !== null;
  if (!buildOverlay && pngs.length !== 1) {
    throw new Error(
      pngs.length === 0
        ? `brands/${name}/overlays không có file .png nào — thiếu lớp phủ thì video bị phủ logo mặc định. Thêm brand.config.json để dựng lớp phủ từ logo.`
        : `brands/${name}/overlays có ${pngs.length} file .png (${pngs.join(", ")}) — để đúng một cái thôi.`,
    );
  }

  // --- phụ đề riêng (tuỳ chọn) ---
  const skinSrc = join(brand, "caption-skin.html");
  const skinDest = join(dir, ".hyperframes", "caption-skin.html");
  if (existsSync(skinSrc)) {
    const html = readFileSync(skinSrc, "utf8");
    const miss = SKIN_HOOKS.filter(([re]) => !re.test(html)).map(([, l]) => l);
    if (miss.length) throw new Error(`${skinSrc} thiếu móc: ${miss.join(", ")}`);
  } else if (!existsSync(templateSkin)) {
    throw new Error(
      `brands/${name} không có caption-skin.html và cũng không thấy skin template ở ${templateSkin} — ` +
        `build.ts cần một caption skin để chạy.`,
    );
  }

  // --- giọng riêng (tuỳ chọn) ---
  const voiceSrc = join(brand, "voice.json");
  const voiceDest = join(dir, "brand", "voice.json");
  let voiceNote = "";
  if (existsSync(voiceSrc)) {
    const raw = readJsonFile(voiceSrc) as { voiceId?: unknown };
    if (raw?.voiceId === "REPLACE_ME") {
      voiceNote = "  ⚠ CHƯA ĐIỀN voiceId — npm run video:voice sẽ chặn cho tới khi điền";
    } else {
      const parsed = BrandVoiceSchema.safeParse(raw);
      if (!parsed.success) {
        throw new Error(
          `${voiceSrc}: sai định dạng — ${parsed.error.issues.map((i) => `${i.path.join(".") || "(gốc)"}: ${i.message}`).join("; ")}`,
        );
      }
      voiceNote = ` (${parsed.data.voiceId})`;
    }
  }

  // ===== kiểm xong, từ đây mới ghi =====

  add("brand/rules.md", () => {
    mkdirSync(join(dir, "brand"), { recursive: true });
    writeFileSync(join(dir, "brand", "rules.md"), rules);
  });
  add("frame.md", () => writeFileSync(join(dir, "frame.md"), frame));
  add(`brand/fonts.css (${faces.length} @font-face)`, () =>
    writeFileSync(join(dir, "brand", "fonts.css"), faces.join("\n    ") + "\n"),
  );
  if (buildOverlay) {
    add(`brand/overlay.png (dựng từ ${cfg?.logo ?? "không logo"})`, () => writeOverlay(logo, join(dir, "brand", "overlay.png")));
  } else {
    add("brand/overlay.png", () => copyFileSync(join(overlayDir, pngs[0] as string), join(dir, "brand", "overlay.png")));
  }
  if (cfg) {
    add("brand/brand.json", () => writeFileSync(join(dir, "brand", "brand.json"), JSON.stringify({ name, ...cfg }, null, 2) + "\n"));
  }

  // Font: chép bộ của brand, rồi bỏ font của template không thuộc bộ đó. Bộ font của
  // brand là bộ ĐẦY ĐỦ — để sót font mặc định là worker có thể lỡ tay tham chiếu.
  const destFonts = join(dir, "assets", "fonts");
  add(`assets/fonts/ (${fontFiles.length} file)`, () => {
    mkdirSync(destFonts, { recursive: true });
    for (const f of fontFiles) copyFileSync(join(brand, "fonts", f), join(destFonts, f));
    const keep = new Set(fontFiles);
    const dropped = listFiles(destFonts, isFontFile).filter((f) => !keep.has(f));
    for (const f of dropped) rmSync(join(destFonts, f));
    if (dropped.length) console.log(`  · bỏ ${dropped.length} font không thuộc bộ ${name}: ${dropped.join(", ")}`);
  });

  // WTC và DecodeFX để nhiều màu lockup trong `logo/`, và chỉ bản "-gold" được dùng
  // trên nền tối. Brand nào không có file nào tên như vậy thì trước đây chép RỖNG và
  // chỉ cảnh báo, nên ảnh hay lockup của nó không bao giờ tới `assets/brand/`.
  // Khi đó chép mọi file ẢNH trong thư mục.
  //
  // Đo ngày 22/10/2026: wtc (8 file khớp) và decodefx (2 file khớp) đi nhánh cũ,
  // không đổi gì. `redsun` và `mazino` không có file "-gold." nên ĐỔI hành vi:
  // trước chép 0 file, nay chép đủ. Với redsun đó là sửa một lỗi âm thầm, vì
  // khung mở/kết của nó vốn đang thiếu logo.
  const isImage = (f: string) => !f.startsWith(".") && /\.(png|svg|jpe?g|webp)$/i.test(f);
  // So không phân biệt hoa thường: `Logo-Gold.PNG` mà rơi xuống nhánh dự phòng
  // thì nó chép luôn cả lockup đen trắng bên cạnh, tức ship nhầm bản.
  const golds = listFiles(join(brand, "logo"), (f) => f.toLowerCase().includes("-gold.") && isImage(f));
  const logos = golds.length ? golds : listFiles(join(brand, "logo"), isImage);
  add(`assets/brand/ (${logos.length} file${golds.length ? "" : ", không lọc -gold"})`, () => {
    const d = join(dir, "assets", "brand");
    // Dọn trước khi chép. Lắp đè brand khác mà giữ lại lockup cũ là ship nhầm
    // thương hiệu, và không có cảnh báo nào — cùng loại lỗi mà phần caption-skin
    // bên dưới đã phòng.
    // `force: true` đã bao gồm việc thư mục chưa tồn tại, nên không cần existsSync.
    // Nói ra số file bị xoá: thư mục này chỉ do bước chép dựng nên, nhưng một file
    // ai đó đặt tay vào đây sẽ mất, và mất trong im lặng là thứ phải tránh.
    const stale = existsSync(d) ? listFiles(d, () => true).length : 0;
    rmSync(d, { recursive: true, force: true });
    if (stale) console.log(`  · dọn ${stale} file cũ trong assets/brand/`);
    if (!logos.length) {
      console.log(`  · ⚠ brands/${name}/logo không có file ảnh nào — khung mở/kết sẽ thiếu logo`);
      return;
    }
    mkdirSync(d, { recursive: true });
    for (const f of logos) copyFileSync(join(brand, "logo", f), join(d, f));
  });

  // Phụ đề và giọng là tuỳ chọn. Lắp đè brand khác mà giữ lại skin hay voice.json cũ
  // là ship nhầm giọng, không có cảnh báo nào. voice.json thì xoá được (voice.ts rơi về
  // .env.local), còn skin thì KHÔNG: build.ts cần nó để tìm --cap-band-top, xoá đi là gãy
  // build. Brand không có skin riêng thì chép lại bản template đè lên skin đang có, kể
  // cả skin của brand lắp trước. Thư mục chưa có skin nào (không do video:new dựng) thì
  // để nguyên, đúng như các file template khác mà lệnh này không tự dựng.
  add(existsSync(skinSrc) ? ".hyperframes/caption-skin.html" : ".hyperframes/caption-skin.html (về bản template)", () => {
    if (existsSync(skinSrc)) {
      mkdirSync(join(dir, ".hyperframes"), { recursive: true });
      copyFileSync(skinSrc, skinDest);
    } else if (existsSync(skinDest)) {
      copyFileSync(templateSkin, skinDest);
    }
  });
  add(existsSync(voiceSrc) ? `brand/voice.json${voiceNote}` : "brand/voice.json (không có, dùng .env.local)", () => {
    if (existsSync(voiceSrc)) copyFileSync(voiceSrc, voiceDest);
    else if (existsSync(voiceDest)) rmSync(voiceDest);
  });

  for (const f of ["open.html", "close.html"] as const) {
    const from = join(brand, "brand", f);
    const to = join(dir, "brand", f);
    if (existsSync(from)) {
      const html = readText(from);
      add(`brand/${f}`, () => writeFileSync(to, html));
    } else console.log(`  · ⚠ brands/${name}/brand/${f} không có — phải tự viết khung ${f === "open.html" ? "mở" : "kết"}`);
  }
  // Khung chiếu code và khung chiếu video (bài giảng 16:9). Chép kèm khi brand có, để người
  // dựng chép từ <dir>/brand/ như khung mở và kết, đã thay sẵn màu và font của brand.
  for (const f of ["code.html", "video-frame.html"] as const) {
    const from = join(brand, "brand", f);
    if (!existsSync(from)) continue;
    const html = readText(from);
    add(`brand/${f}`, () => writeFileSync(join(dir, "brand", f), html));
  }

  return ops;
}

function main(): void {
  const usage = "Dùng: npm run video:brand -- <tên-brand> <thư mục video>";
  const name = process.argv[2];
  if (!name) {
    console.error(usage);
    console.error(`Brand có sẵn: ${listBrands().join(", ") || "(chưa có)"}`);
    process.exit(2);
  }
  const brand = join(BRANDS_DIR, name);
  if (!existsSync(brand)) {
    console.error(`✗ Không có brand "${name}" trong ${BRANDS_DIR}`);
    console.error(`Brand có sẵn: ${listBrands().join(", ") || "(chưa có)"}`);
    process.exit(2);
  }
  const dir = projectDir(process.argv[3], usage);

  const ops = plan(brand, name, dir);
  console.log(`✓ đã lắp brand "${name}" vào ${dir}`);
  for (const op of ops) {
    op.run();
    console.log(`  · ${op.label}`);
  }
  console.log(`\nCòn lại (bước 6 của skill): chép brand/open.html và brand/close.html vào`);
  console.log(`compositions/frames/ rồi thay các chỗ chừa __ID__ __DURATION__ ...`);
}

// Chỉ chạy khi gọi thẳng file này. Có vậy brand.test.ts mới import được `plan`
// mà không bị main() chạy rồi process.exit giữa lúc test.
const entry = process.argv[1] ? pathToFileURL(process.argv[1]).href : "";
if (import.meta.url === entry) {
  try {
    main();
  } catch (e) {
    console.error(`✗ video:brand: ${e instanceof Error ? e.message : e}`);
    process.exit(1);
  }
}
