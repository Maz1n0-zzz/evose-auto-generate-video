#!/usr/bin/env node
/**
 * `npm run video:packets -- <thư mục video>` — chia gói việc cho worker dựng khung.
 *
 * Chạy frame-packets.mjs của HyperFrames (một gói mỗi khung + `_role.md`), rồi
 * ghi thêm `_dispatch.md`: phần Video direction của storyboard + luật khung của brand
 * (`brand/rules.md`, hoặc luật mặc định trong video.config.json). Mỗi worker đọc đúng ba file:
 * `_role.md`, gói của khung mình, `_dispatch.md`.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { facelessScriptsDir, frameRules, projectDir, run } from "./lib.js";

async function main(): Promise<void> {
  const dir = projectDir(process.argv[2], "Dùng: npm run video:packets -- <thư mục video>");
  await run("node", [join(facelessScriptsDir(), "frame-packets.mjs"), "--project", dir, "--storyboard", join(dir, "STORYBOARD.md")], dir);
  const sb = readFileSync(join(dir, "STORYBOARD.md"), "utf8");
  const direction = sb.match(/^## Video direction[\s\S]*?(?=^## (?:Frame|Beat|Scene)\b)/m)?.[0] ?? "";
  if (!direction) throw new Error("STORYBOARD.md thiếu mục `## Video direction` (đặt trước Frame 1)");
  const rules = frameRules(dir);
  writeFileSync(join(dir, ".hyperframes", "frame-packets", "_dispatch.md"), `${direction.trim()}\n\n${rules}`);
  console.log("✓ đã ghi .hyperframes/frame-packets/_dispatch.md");
}

main().catch((e) => {
  console.error(`✗ video:packets: ${e instanceof Error ? e.message : e}`);
  process.exit(1);
});
