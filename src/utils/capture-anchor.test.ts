import { describe, it, expect } from "vitest";
// @ts-expect-error — module JS thuần dùng chung với scripts/capture-screenshot.js
import { anchorSelector, computeClip } from "../../scripts/capture-helpers.js";

describe("anchorSelector", () => {
  it("--anchor không có dấu # thì tự thêm", () => {
    expect(anchorSelector({ anchor: "how-tool-use-works" })).toBe("#how-tool-use-works");
    expect(anchorSelector({ anchor: "#intro" })).toBe("#intro");
  });

  it("--selector thắng --anchor, không có cả hai thì null", () => {
    expect(anchorSelector({ selector: "h2.x", anchor: "y" })).toBe("h2.x");
    expect(anchorSelector({})).toBeNull();
  });
});

describe("computeClip có mốc neo", () => {
  const width = 480;
  const box = { y: 56, height: 10000 };

  it("cắt từ đúng mốc neo, bỏ qua tiêu đề và đầu khối bài", () => {
    expect(computeClip({ titleY: 40, box, width, maxH: 1040, anchorY: 946, docH: 10231 })).toEqual({
      x: 0, y: 946, width, height: 1040,
    });
  });

  it("mốc neo sát cuối trang thì không cắt quá đáy trang", () => {
    const clip = computeClip({ titleY: 40, box, width, maxH: 2400, anchorY: 9800, docH: 10231 });
    expect(clip.y + clip.height).toBe(10231);
  });

  it("không có mốc neo thì giữ nguyên cách cắt cũ", () => {
    expect(computeClip({ titleY: 300, box: { y: 350, height: 6000 }, width, maxH: 1040 })).toEqual({
      x: 0, y: 300, width, height: 1040,
    });
  });
});
