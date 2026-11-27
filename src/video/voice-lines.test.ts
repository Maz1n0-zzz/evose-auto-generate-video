import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { durationsToSync, lineRecordPath, readLineRecord, staleTakeLines } from "./voice-lines.js";
import type { VoiceEntry } from "./lib.js";

const v = (frame: number, d: number): VoiceEntry => ({ frame, path: `assets/voice/0${frame}.mp3`, duration_s: d, words: [] });

describe("durationsToSync", () => {
  const voices = [v(1, 3.2), v(2, 8.1), v(3, 7.4)];

  test("đọc cả bài thì đồng bộ mọi khung", () => {
    expect([...durationsToSync(voices).entries()]).toEqual([
      [1, 3.2],
      [2, 8.1],
      [3, 7.4],
    ]);
  });

  test("đọc lại vài dòng thì CHỈ đổi duration của các dòng đó", () => {
    // Khung 1 đã được kéo lên 4,5 giây cho thẻ mở, khung cuối đã cộng đuôi tay.
    // Đọc lại dòng 2 mà ghi đè cả hai là lỗi đã gặp thật.
    expect([...durationsToSync(voices, [2]).entries()]).toEqual([[2, 8.1]]);
  });
});

describe("staleTakeLines", () => {
  const take = {
    text: "[warm] Xin chào các bạn.\n\nHôm nay học token.",
    spans: [
      { id: "01", lo: 0, hi: 23 },
      { id: "02", lo: 26, hi: 43 },
    ],
  };

  test("lời khớp bản đọc chung thì không có dòng nào cũ", () => {
    const lines = [
      { frame: 1, text: "[warm] Xin chào các bạn." },
      { frame: 2, text: "Hôm nay học token." },
    ];
    expect(staleTakeLines(lines, take, () => false)).toEqual([]);
  });

  test("bản đọc chung đã bỏ thẻ cảm xúc vẫn tính là khớp", () => {
    const stripped = { text: "Xin chào các bạn.\n\nHôm nay học token.", spans: [{ id: "01", lo: 0, hi: 16 }, { id: "02", lo: 19, hi: 36 }] };
    expect(staleTakeLines([{ frame: 1, text: "[warm] Xin chào các bạn." }], stripped, () => false)).toEqual([]);
  });

  test("sửa lời một dòng mà chưa đọc lại thì dòng đó bị báo", () => {
    const lines = [
      { frame: 1, text: "[warm] Xin chào các bạn." },
      { frame: 2, text: "Hôm nay học prompt." },
    ];
    expect(staleTakeLines(lines, take, () => false)).toEqual([2]);
  });

  test("dòng đã có bản đọc riêng thì không xét bản đọc chung", () => {
    const lines = [{ frame: 2, text: "Hôm nay học prompt." }];
    expect(staleTakeLines(lines, take, (f) => f === 2)).toEqual([]);
  });

  test("dòng mới không có trong bản đọc chung cũng bị báo", () => {
    expect(staleTakeLines([{ frame: 3, text: "Câu mới." }], take, () => false)).toEqual([3]);
  });
});

describe("bản đọc riêng từng dòng", () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "voice-lines-test-"));
    mkdirSync(dir, { recursive: true });
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const rec = (provider: string) => ({ provider, text: "x", duration_s: 1, words: [{ text: "x", start: 0, end: 0.5 }] });

  test("đọc được bản ElevenLabs đọc lại (NN.line.json)", () => {
    writeFileSync(lineRecordPath(dir, 4), JSON.stringify(rec("elevenlabs")));
    expect(readLineRecord(dir, 4)?.provider).toBe("elevenlabs");
  });

  test("đọc được bản OmniVoice (NN.omnivoice.json)", () => {
    writeFileSync(join(dir, "04.omnivoice.json"), JSON.stringify(rec("omnivoice")));
    expect(readLineRecord(dir, 4)?.provider).toBe("omnivoice");
  });

  test("không có bản riêng thì trả null", () => {
    expect(readLineRecord(dir, 4)).toBeNull();
  });
});
