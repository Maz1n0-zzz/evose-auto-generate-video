import { describe, expect, test } from "vitest";
import { compileSteps, encoderArgs, parseRecordArgs, parseSteps } from "./record-browser.js";

describe("parseSteps", () => {
  test("nhận đủ bốn loại bước", () => {
    const s = parseSteps([
      { do: "wait", s: 1 },
      { do: "scroll", by: 500, s: 1 },
      { do: "click", selector: "a" },
      { do: "type", selector: "input", text: "hi" },
    ]);
    expect(s.map((x) => x.do)).toEqual(["wait", "scroll", "click", "type"]);
  });

  test("scroll phải có đúng một trong by hoặc to", () => {
    expect(() => parseSteps([{ do: "scroll", s: 1 }])).toThrow(/by hoặc to/);
    expect(() => parseSteps([{ do: "scroll", s: 1, by: 1, to: 2 }])).toThrow(/by hoặc to/);
  });

  test("từ chối bước lạ, khoá lạ và mảng rỗng", () => {
    expect(() => parseSteps([{ do: "hover", selector: "a" }])).toThrow(/steps.json/);
    expect(() => parseSteps([{ do: "wait", s: 1, extra: 1 }])).toThrow(/steps.json/);
    expect(() => parseSteps([])).toThrow(/steps.json/);
    expect(() => parseSteps([{ do: "wait", s: 0 }])).toThrow(/steps.json/);
  });
});

describe("compileSteps", () => {
  test("wait 1 giây ra đúng 30 khung không thao tác", () => {
    const f = compileSteps(parseSteps([{ do: "wait", s: 1 }]));
    expect(f).toHaveLength(30);
    expect(f.every((x) => x.actions.length === 0)).toBe(true);
  });

  test("scroll by cộng dồn từ vị trí trước, khung cuối đúng đích", () => {
    const f = compileSteps(parseSteps([{ do: "scroll", by: 1000, s: 1 }, { do: "scroll", by: 500, s: 0.5, ease: "linear" }]));
    expect(f).toHaveLength(45);
    expect(f[29]!.actions).toEqual([{ kind: "scrollTo", y: 1000 }]);
    expect(f[44]!.actions).toEqual([{ kind: "scrollTo", y: 1500 }]);
    expect(f[30]!.actions).toEqual([{ kind: "scrollTo", y: 1033 }]);
  });

  test("scroll inOut chạy đơn điệu, chậm ở hai đầu", () => {
    const ys = compileSteps(parseSteps([{ do: "scroll", to: 3000, s: 5 }])).map((x) => (x.actions[0] as { y: number }).y);
    expect(ys).toHaveLength(150);
    for (let i = 1; i < ys.length; i++) expect(ys[i]!).toBeGreaterThanOrEqual(ys[i - 1]!);
    expect(ys[1]! - ys[0]!).toBeLessThan(ys[75]! - ys[74]!);
    expect(ys.at(-1)).toBe(3000);
  });

  test("scroll by âm không đi dưới 0", () => {
    const f = compileSteps(parseSteps([{ do: "scroll", by: -500, s: 0.1 }]));
    expect(f.at(-1)!.actions).toEqual([{ kind: "scrollTo", y: 0 }]);
  });

  test("click bấm ở khung đầu rồi giữ đủ thời gian", () => {
    const f = compileSteps(parseSteps([{ do: "click", selector: "#a", s: 1 }]));
    expect(f).toHaveLength(30);
    expect(f[0]!.actions).toEqual([{ kind: "click", selector: "#a" }]);
    expect(f.slice(1).every((x) => x.actions.length === 0)).toBe(true);
  });

  test("type gõ đủ chữ đúng thứ tự, focus một lần ở khung đầu", () => {
    const f = compileSteps(parseSteps([{ do: "type", selector: "#q", text: "xin chào", cps: 10 }]));
    expect(f).toHaveLength(24); // 8 ký tự / 10 cps × 30
    expect(f[0]!.actions[0]).toEqual({ kind: "focus", selector: "#q" });
    const typed = f.flatMap((x) => x.actions).filter((a) => a.kind === "keys").map((a) => (a as { text: string }).text).join("");
    expect(typed).toBe("xin chào");
    expect(f.flatMap((x) => x.actions).filter((a) => a.kind === "focus")).toHaveLength(1);
  });
});

describe("encoderArgs và parseRecordArgs", () => {
  test("ra h264 1920×1080 30 hình/giây, đọc JPEG từ stdin", () => {
    const a = encoderArgs("/x/out.mp4");
    expect(a.join(" ")).toMatch(/-f image2pipe -framerate 30 -c:v mjpeg -i -/);
    expect(a.join(" ")).toContain("scale=1920:1080");
    // mjpeg vào là dải màu đầy (yuvj420p): phải đổi về dải TV, không thì file ra yuvj420p
    expect(a.join(" ")).toMatch(/out_range=tv,setsar=1,format=yuv420p/);
    expect(a.join(" ")).toMatch(/-c:v libx264 .* -r 30/);
    expect(a.at(-1)).toBe("/x/out.mp4");
  });

  test("cần đúng ba tham số, url hợp lệ, file ra .mp4", () => {
    expect(parseRecordArgs(["https://a.org/x", "s.json", "o.mp4"], "/w")).toEqual({ url: "https://a.org/x", steps: "/w/s.json", out: "/w/o.mp4" });
    expect(() => parseRecordArgs(["https://a.org", "s.json"], "/w")).toThrow(/ba tham số/);
    expect(() => parseRecordArgs(["javascript:alert(1)", "s.json", "o.mp4"], "/w")).toThrow(/http/);
    expect(() => parseRecordArgs(["https://a.org", "s.json", "o.webm"], "/w")).toThrow(/mp4/);
  });
});
