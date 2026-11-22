import { describe, expect, test } from "vitest";
import { bandWarnings, isAllowedHost, parseBox, parseStockArgs, sourceJsonPath, sourceRecord, stockFfmpegArgs, stockFilter } from "./stock.js";

const base = ["--box", "363,172,1194,672", "--dur", "4", "--licence", "Mixkit Free License", "--author", "Mixkit"];

describe("isAllowedHost", () => {
  test("nhận năm kho và tên miền con của chúng", () => {
    for (const h of ["upload.wikimedia.org", "ia800300.us.archive.org", "archive.org", "images-assets.nasa.gov", "assets.mixkit.co", "cdn.coverr.co"]) {
      expect(isAllowedHost(h), h).toBe(true);
    }
  });
  test("từ chối host lạ và host giả đuôi", () => {
    for (const h of ["example.com", "evilarchive.org", "mixkit.co.evil.com", "videvo.net"]) expect(isAllowedHost(h), h).toBe(false);
  });
});

describe("parseBox và bandWarnings", () => {
  test("đọc bốn số", () => expect(parseBox("363,172,1194,672")).toEqual({ x: 363, y: 172, w: 1194, h: 672 }));
  test("từ chối số lẻ, số âm, thiếu số, ra ngoài khung", () => {
    expect(() => parseBox("0,0,1195,672")).toThrow(/chẵn/);
    expect(() => parseBox("0,0,100")).toThrow(/bốn số/);
    expect(() => parseBox("-1,0,100,100")).toThrow(/bốn số/);
    expect(() => parseBox("1000,0,1000,100")).toThrow(/ngoài khung/);
    expect(() => parseBox("0,0,0,100")).toThrow(/lớn hơn 0/);
  });
  test("khung của video-frame.html nằm trong vùng nhúng, khung tràn thì cảnh báo", () => {
    expect(bandWarnings(parseBox("363,172,1194,672"))).toEqual([]);
    expect(bandWarnings(parseBox("100,90,1720,900")).length).toBe(3);
  });
});

describe("parseStockArgs", () => {
  test("đủ cờ thì ra cấu hình, --start mặc định 0", () => {
    const a = parseStockArgs(["https://assets.mixkit.co/videos/1/1-720.mp4", "c.mp4", ...base], "/w");
    expect(a).toMatchObject({ out: "/w/c.mp4", start: 0, dur: 4, licence: "Mixkit Free License", author: "Mixkit" });
  });
  test("thiếu cờ bắt buộc thì dừng", () => {
    for (const drop of ["--box", "--dur", "--licence", "--author"]) {
      const i = base.indexOf(drop);
      const argv = [...base.slice(0, i), ...base.slice(i + 2)];
      expect(() => parseStockArgs(["https://assets.mixkit.co/a.mp4", "c.mp4", ...argv], "/w"), drop).toThrow(new RegExp(`thiếu ${drop}`));
    }
  });
  test("từ chối http, host lạ, cờ lạ, --dur ngoài khoảng", () => {
    expect(() => parseStockArgs(["http://assets.mixkit.co/a.mp4", "c.mp4", ...base], "/w")).toThrow(/https/);
    expect(() => parseStockArgs(["https://example.com/a.mp4", "c.mp4", ...base], "/w")).toThrow(/danh sách/);
    expect(() => parseStockArgs(["https://assets.mixkit.co/a.mp4", "c.mp4", ...base, "--x", "1"], "/w")).toThrow(/cờ không biết/);
    expect(() => parseStockArgs(["https://assets.mixkit.co/a.mp4", "c.mp4", ...base, "--dur", "0"], "/w")).toThrow(/--dur/);
    expect(() => parseStockArgs(["https://assets.mixkit.co/a.mp4", "c.mp4", ...base, "--start", "-2"], "/w")).toThrow(/thiếu giá trị|--start/);
  });
});

describe("lệnh ffmpeg và source.json", () => {
  test("phóng phủ kín rồi cắt, không viền đen, 30 hình/giây", () => {
    expect(stockFilter({ x: 0, y: 0, w: 1194, h: 672 })).toBe(
      "scale=1194:672:force_original_aspect_ratio=increase:flags=lanczos,crop=1194:672,setsar=1,fps=30,format=yuv420p",
    );
    const a = stockFfmpegArgs("/t/in", { out: "/o.mp4", box: { x: 0, y: 0, w: 2, h: 2 }, start: 2.5, dur: 4 }).join(" ");
    expect(a).toMatch(/-ss 2\.5 -t 4 -i \/t\/in/);
    expect(a).toMatch(/-c:v libx264 .* -an/);
  });
  test("source.json đặt cạnh clip và ghi đủ trường", () => {
    expect(sourceJsonPath("/o/clip.mp4")).toBe("/o/clip.source.json");
    const a = parseStockArgs(["https://assets.mixkit.co/a.mp4", "clip.mp4", ...base, "--page", "https://mixkit.co/x/"], "/o");
    expect(sourceRecord(a, new Date("2026-11-22T10:00:00Z"))).toEqual({
      url: "https://assets.mixkit.co/a.mp4",
      page: "https://mixkit.co/x/",
      licence: "Mixkit Free License",
      author: "Mixkit",
      date: "2026-11-22",
      start: 0,
      dur: 4,
      box: { x: 363, y: 172, w: 1194, h: 672 },
      file: "clip.mp4",
    });
  });
});
