import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { REPO_ROOT } from "./lib.js";
import { DEFAULT_VOICE_DIR, omniLinePath, omnivoiceSetup, planLine, readPronunciations, staleOmniLines } from "./voice-omnivoice.js";

const line = (frame: number, text: string) => ({ frame, text, padSec: 0 });

describe("staleOmniLines", () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "omni-"));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const voiced = (frame: number, text: string, provider = "omnivoice") => {
    writeFileSync(join(dir, `${String(frame).padStart(2, "0")}.mp3`), "x");
    writeFileSync(omniLinePath(dir, frame), JSON.stringify({ provider, text, duration_s: 1, words: [] }));
  };

  test("khung đã đọc đúng lời thì bỏ qua, khung chưa đọc thì đọc", () => {
    voiced(1, "Câu một.");
    expect(staleOmniLines(dir, [line(1, "Câu một."), line(2, "Câu hai.")])).toEqual([2]);
  });

  test("lời đã sửa sau lượt đọc thì đọc lại", () => {
    voiced(1, "Câu một.");
    expect(staleOmniLines(dir, [line(1, "Câu một, đã sửa.")])).toEqual([1]);
  });

  test("có mốc mà mất file mp3 thì đọc lại", () => {
    voiced(1, "Câu một.");
    rmSync(join(dir, "01.mp3"));
    expect(staleOmniLines(dir, [line(1, "Câu một.")])).toEqual([1]);
  });

  test("bản cũ đọc bằng ElevenLabs tính là chưa có, để video không lẫn hai giọng", () => {
    writeFileSync(join(dir, "01.mp3"), "x");
    writeFileSync(join(dir, "01.line.json"), JSON.stringify({ provider: "elevenlabs", text: "Câu một.", duration_s: 1, words: [] }));
    expect(staleOmniLines(dir, [line(1, "Câu một.")])).toEqual([1]);
  });
});

describe("omnivoiceSetup", () => {
  test("mặc định dùng giọng Nhật Phong trong repo và bản cài ở .omnivoice", () => {
    const home = join(REPO_ROOT, ".omnivoice");
    const env = { OMNIVOICE_PYTHON: process.execPath }; // python giả, chỉ để qua phép kiểm tồn tại
    const s = omnivoiceSetup(env);
    expect(s.refWav).toBe(join(DEFAULT_VOICE_DIR, "ref.wav"));
    expect(s.refText).toBe(join(DEFAULT_VOICE_DIR, "ref.txt"));
    expect(s.hfHome).toBe(join(home, "hf"));
  });

  test("thiếu python thì báo cách cài", () => {
    expect(() => omnivoiceSetup({ OMNIVOICE_PYTHON: "/khong/co/python" })).toThrow(/scripts\/omnivoice\/setup\.sh/);
  });
});

describe("planLine", () => {
  test("mỗi câu một phần, chữ gốc giữ nguyên để Whisper so, chữ đọc đã đổi", () => {
    const parts = planLine("Có 8 Agent. Mỗi Agent một việc.", 1.06);
    expect(parts.map((p) => p.orig)).toEqual(["Có 8 Agent.", "Mỗi Agent một việc."]);
    expect(parts.map((p) => p.spoken)).toEqual(["Có tám Ây jần.", "Mỗi Ây jần một việc."]);
  });

  test("sửa một câu không đổi hash của câu kia, nên bản đã sinh của câu kia được dùng lại", () => {
    const a = planLine("Câu giữ nguyên. Câu cũ.", 1.06);
    const b = planLine("Câu giữ nguyên. Câu đã sửa.", 1.06);
    expect(b[0].hash).toBe(a[0].hash);
    expect(b[1].hash).not.toBe(a[1].hash);
  });

  test("lời gốc để Whisper so không còn thẻ cảm xúc, vì thẻ không được đọc lên", () => {
    expect(planLine("[warm] Gemini, ChatGPT hay Claude, đều viết được.", 1.06)[0].orig).toBe("Gemini,");
  });

  test("đổi tốc độ đọc thì sinh lại", () => {
    expect(planLine("Câu một.", 1.0)[0].hash).not.toBe(planLine("Câu một.", 1.06)[0].hash);
  });
});

describe("readPronunciations", () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "phatam-"));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  test("không có file thì bảng rỗng", () => {
    expect(readPronunciations(dir)).toEqual({});
  });

  test("đọc bảng phiên âm của dự án", () => {
    writeFileSync(join(dir, "phat-am.json"), JSON.stringify({ Qwen: "Quen" }));
    expect(readPronunciations(dir)).toEqual({ Qwen: "Quen" });
  });

  test.each([
    ["JSON hỏng", "{nope", /hỏng cú pháp/],
    ["mảng thay vì object", "[]", /phải là một object/],
    ["cách đọc rỗng", JSON.stringify({ Qwen: " " }), /chuỗi khác rỗng/],
  ])("%s thì báo rõ", (_, body, err) => {
    writeFileSync(join(dir, "phat-am.json"), body);
    expect(() => readPronunciations(dir)).toThrow(err);
  });
});
