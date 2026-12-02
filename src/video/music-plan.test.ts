import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { MUSIC_FADE_SEC, musicFilter, musicPlan } from "./music-plan.js";

describe("musicPlan", () => {
  let lib: string;
  beforeEach(() => {
    lib = mkdtempSync(join(tmpdir(), "nhac-"));
    writeFileSync(join(lib, "background.mp3"), "x");
    writeFileSync(join(lib, "vui.mp3"), "x");
  });
  afterEach(() => rmSync(lib, { recursive: true, force: true }));

  test("mặc định bài background.mp3, dài bằng tổng giọng cộng 4 giây", () => {
    const p = musicPlan("---\nmusic: warm\n---", 30, lib);
    expect(p.track).toBe(join(lib, "background.mp3"));
    expect(p.lengthSec).toBe(34);
    expect(p.ignored).toEqual([]);
  });

  test("music_file chọn bài khác trong thư viện", () => {
    expect(musicPlan("music_file: vui.mp3", 10, lib).track).toBe(join(lib, "vui.mp3"));
  });

  test("music_length thay độ dài", () => {
    expect(musicPlan("music_length: 30", 11.7, lib).lengthSec).toBe(30);
  });

  test("bài không có trong thư viện thì báo kèm danh sách bài đang có", () => {
    expect(() => musicPlan("music_file: khong-co.mp3", 10, lib)).toThrow(/background\.mp3, vui\.mp3/);
  });

  test("tên bài không được trỏ ra ngoài thư viện", () => {
    expect(() => musicPlan("music_file: ../../.env.local", 10, lib)).toThrow(/chỉ nhận tên file/);
  });

  test.each([".", ".."])("music_file %s bị chặn", (n) => {
    expect(() => musicPlan(`music_file: ${n}`, 10, lib)).toThrow(/chỉ nhận tên file/);
  });

  test.each(["30s", "Infinity", "1e9", "601", "0", "-5"])("music_length %s không hợp lệ thì báo, không lặng lẽ bỏ qua", (v) => {
    expect(() => musicPlan(`music_length: ${v}`, 10, lib)).toThrow(/music_length/);
  });

  test("music_length 600 là trần, vẫn nhận", () => {
    expect(musicPlan("music_length: 600", 10, lib).lengthSec).toBe(600);
  });

  test("music_prompt của bản cũ không còn tác dụng thì báo, không im lặng bỏ qua", () => {
    expect(musicPlan("music_prompt: epic trailer", 10, lib).ignored).toEqual(["music_prompt"]);
  });
});

describe("musicFilter", () => {
  test("fade cuối bắt đầu trước điểm kết thúc đúng độ dài fade", () => {
    expect(musicFilter(34)).toBe(`afade=t=out:st=${34 - MUSIC_FADE_SEC}:d=${MUSIC_FADE_SEC}`);
  });

  test("nhạc ngắn hơn độ dài fade thì fade cả bài từ giây 0", () => {
    expect(musicFilter(1)).toBe("afade=t=out:st=0:d=1");
  });
});
