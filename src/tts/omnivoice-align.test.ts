import { describe, expect, it } from "vitest";
import {
  alignWords,
  expandAsrToken,
  parseLineSelection,
  readNumberVi,
  scriptTokens,
  textForOmniVoice,
} from "./omnivoice-align.js";

describe("textForOmniVoice", () => {
  it("bỏ thẻ cảm xúc OmniVoice không hiểu", () => {
    expect(textForOmniVoice("[warm] Evose chào các bạn.")).toBe("Evose chào các bạn.");
    expect(textForOmniVoice("Vấn đề [serious] không nằm ở chỗ AI xấu [thoughtful].")).toBe(
      "Vấn đề không nằm ở chỗ AI xấu.",
    );
  });
  it("giữ ngoặc vuông chứa tiếng Việt hoặc số", () => {
    expect(textForOmniVoice("Xem [mục 3] nhé")).toBe("Xem [mục 3] nhé");
  });
});

describe("scriptTokens", () => {
  it("giữ dấu câu trong chữ hiển thị, bỏ token không có chữ", () => {
    const t = scriptTokens("[warm] Evose chào các bạn, — tập này.");
    expect(t.map((x) => x.text)).toEqual(["Evose", "chào", "các", "bạn,", "tập", "này."]);
    expect(t[3].key).toBe("bạn");
  });
});

describe("readNumberVi", () => {
  it("đọc số thường gặp", () => {
    expect(readNumberVi(4)).toEqual(["bốn"]);
    expect(readNumberVi(10)).toEqual(["mười"]);
    expect(readNumberVi(15)).toEqual(["mười", "lăm"]);
    expect(readNumberVi(21)).toEqual(["hai", "mươi", "mốt"]);
    expect(readNumberVi(105)).toEqual(["một", "trăm", "linh", "năm"]);
    expect(readNumberVi(1206)).toEqual(["một", "nghìn", "hai", "trăm", "linh", "sáu"]);
    expect(readNumberVi(2025)).toEqual(["hai", "nghìn", "không", "trăm", "hai", "mươi", "lăm"]);
    expect(readNumberVi(0)).toEqual(["không"]);
  });
});

describe("expandAsrToken", () => {
  it("chữ thường thì giữ, bỏ dấu câu", () => {
    expect(expandAsrToken("Bạn,")).toEqual(["bạn"]);
  });
  it("số và dấu chấm phân nghìn kiểu Việt", () => {
    expect(expandAsrToken("1.196")).toEqual(["một", "nghìn", "một", "trăm", "chín", "mươi", "sáu"]);
    expect(expandAsrToken("12")).toEqual(["mười", "hai"]);
  });
  it("phần trăm và số thập phân", () => {
    expect(expandAsrToken("30%")).toEqual(["ba", "mươi", "phần", "trăm"]);
    expect(expandAsrToken("3,5")).toEqual(["ba", "phẩy", "năm"]);
  });
  it("token chỉ có dấu câu thì rỗng", () => {
    expect(expandAsrToken("...")).toEqual([]);
  });
});

const w = (text: string, start: number, end: number) => ({ text, start, end });

describe("alignWords", () => {
  it("khớp thẳng từng chữ", () => {
    const toks = scriptTokens("Vòng lặp này.");
    const r = alignWords(toks, [w("Vòng", 0.1, 0.4), w("lặp", 0.4, 0.6), w("này.", 0.6, 0.9)], { start: 0, end: 1 });
    expect(r.words.map((x) => [x.text, x.s, x.e])).toEqual([
      ["Vòng", 0.1, 0.4],
      ["lặp", 0.4, 0.6],
      ["này.", 0.6, 0.9],
    ]);
    expect(r.stats.matched).toBe(3);
    expect(r.stats.interpolated).toBe(0);
  });

  it("số viết bằng chữ trong SCRIPT khớp với chữ số của Whisper, thời gian chia đều", () => {
    const toks = scriptTokens("chỉ có bốn bước");
    const r = alignWords(toks, [w("chỉ", 0, 0.2), w("có", 0.2, 0.4), w("4", 0.4, 0.6), w("bước", 0.6, 0.9)], {
      start: 0,
      end: 1,
    });
    expect(r.words[2]).toMatchObject({ text: "bốn", s: 0.4, e: 0.6 });
    expect(r.words[3]).toMatchObject({ text: "bước", s: 0.6, e: 0.9 });
  });

  it("một token số của Whisper trải ra nhiều chữ SCRIPT", () => {
    const toks = scriptTokens("năm hai nghìn không trăm hai mươi lăm, nhà");
    const r = alignWords(toks, [w("năm", 0, 0.2), w("2025,", 0.2, 1.6), w("nhà", 1.6, 1.8)], { start: 0, end: 2 });
    const texts = r.words.map((x) => x.text);
    expect(texts).toEqual(["năm", "hai", "nghìn", "không", "trăm", "hai", "mươi", "lăm,", "nhà"]);
    expect(r.words[1].s).toBeCloseTo(0.2, 5);
    expect(r.words[7].e).toBeCloseTo(1.6, 5);
    for (let i = 1; i < r.words.length; i++) expect(r.words[i].s).toBeGreaterThanOrEqual(r.words[i - 1].s);
    expect(r.stats.interpolated).toBe(0);
  });

  it("biến thể đọc số (lẻ/linh, ngàn/nghìn) vẫn khớp", () => {
    const toks = scriptTokens("một nghìn hai trăm linh sáu người");
    const r = alignWords(toks, [w("một", 0, 0.1), w("ngàn", 0.1, 0.3), w("hai", 0.3, 0.4), w("trăm", 0.4, 0.5), w("lẻ", 0.5, 0.6), w("sáu", 0.6, 0.7), w("người", 0.7, 0.9)], { start: 0, end: 1 });
    expect(r.stats.interpolated).toBe(0);
    expect(r.words[4]).toMatchObject({ s: 0.5, e: 0.6 });
  });

  it("Whisper nghe sai một chữ thì vẫn lấy mốc của chữ cùng vị trí", () => {
    const toks = scriptTokens("agent của Replit dựng");
    const r = alignWords(toks, [w("agent", 0, 0.3), w("của", 0.3, 0.5), w("Rếp-lít", 0.5, 0.9), w("dựng", 0.9, 1.1)], {
      start: 0,
      end: 1.2,
    });
    expect(r.words[2]).toMatchObject({ text: "Replit", s: 0.5, e: 0.9 });
  });

  it("chữ Whisper bỏ sót thì chia theo độ dài giữa hai mốc kề", () => {
    const toks = scriptTokens("một hai ba bốn");
    const r = alignWords(toks, [w("một", 0, 0.2), w("bốn", 1.0, 1.2)], { start: 0, end: 1.3 });
    expect(r.stats.interpolated).toBe(2);
    expect(r.words[1].s).toBeCloseTo(0.2, 5);
    expect(r.words[2].e).toBeCloseTo(1.0, 5);
    expect(r.words[1].e).toBeLessThanOrEqual(r.words[2].s + 1e-9);
  });

  it("Whisper không trả chữ nào thì chia đều cả dòng theo độ dài chữ", () => {
    const toks = scriptTokens("aa bbbb");
    const r = alignWords(toks, [], { start: 0.1, end: 0.7 });
    expect(r.stats.interpolated).toBe(2);
    expect(r.words[0].s).toBeCloseTo(0.1, 5);
    expect(r.words[0].e).toBeCloseTo(0.3, 5);
    expect(r.words[1].e).toBeCloseTo(0.7, 5);
  });

  it("chữ thừa của Whisper (ảo giác) không kéo lệch chữ sau", () => {
    const toks = scriptTokens("xin chào");
    const r = alignWords(toks, [w("ờ", 0, 0.1), w("xin", 0.1, 0.3), w("chào", 0.3, 0.6), w("nhé", 0.6, 0.8)], {
      start: 0,
      end: 1,
    });
    expect(r.words.map((x) => [x.s, x.e])).toEqual([
      [0.1, 0.3],
      [0.3, 0.6],
    ]);
  });
});

describe("parseLineSelection", () => {
  it("đọc danh sách và khoảng", () => {
    expect(parseLineSelection("5,6")).toEqual([5, 6]);
    expect(parseLineSelection("2-4, 7")).toEqual([2, 3, 4, 7]);
  });
  it("báo lỗi cú pháp sai", () => {
    expect(() => parseLineSelection("a")).toThrow();
    expect(() => parseLineSelection("")).toThrow();
  });
});
