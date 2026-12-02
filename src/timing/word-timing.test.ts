import { describe, expect, it } from "vitest";
import { planCuts } from "./word-timing.js";

describe("planCuts", () => {
  it("gọt quãng lặng dài về 0.3s, bỏ qua quãng chạm hai đầu", () => {
    const cuts = planCuts([[0, 0.2], [2.0, 2.9], [5.0, 5.25], [9.9, 10]], 10);
    expect(cuts).toHaveLength(1);
    expect(cuts[0].at).toBeCloseTo(2.15);
    expect(cuts[0].len).toBeCloseTo(0.6);
  });
});
