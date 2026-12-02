import { describe, expect, test } from "vitest";
import { PAUSE_SEC, looksVietnamese, splitSentences, spokenText, unsettledWords } from "./doc-viet.js";

describe("spokenText: chỉ đổi chữ đưa vào model", () => {
  test("Agent đọc là Ây jần, không phải Ây-gent (bị đọc thành 'ờ gen')", () => {
    expect(spokenText("Một Agent, hai Agents, agent thường.")).toBe("Một Ây jần, hai Ây jần, Ây jần thường.");
  });

  test("Bio đọc là bai ô, không phân biệt hoa thường", () => {
    expect(spokenText("Sửa Bio và bio trang cá nhân.")).toBe("Sửa bai ô và bai ô trang cá nhân.");
  });

  test("không đụng chữ có Agent nằm bên trong", () => {
    expect(spokenText("Agentic workflow")).toBe("Agentic workflow");
  });

  test("số viết thành chữ", () => {
    expect(spokenText("hơn 130 công cụ")).toBe("hơn một trăm ba mươi công cụ");
    expect(spokenText("đạt 100%")).toBe("đạt một trăm phần trăm");
    expect(spokenText("tốc độ 2,61 chữ")).toBe("tốc độ hai phẩy sáu mươi mốt chữ");
  });

  test("ngày tháng viết thành chữ", () => {
    expect(spokenText("ngày 24/11")).toBe("ngày hai mươi bốn tháng mười một");
    expect(spokenText("ngày 5/1/2026")).toBe("ngày năm tháng một năm hai nghìn không trăm hai mươi sáu");
  });

  test("viết tắt phiên âm", () => {
    expect(spokenText("MCP, CEO của ASML nói về EUV")).toBe("em xi pi, xi i ô của ây ét em eo nói về I iu vi");
  });

  test("bỏ thẻ cảm xúc vì model đọc to chúng lên", () => {
    expect(spokenText("[curious] Bạn có biết?")).toBe("Bạn có biết?");
  });

  test("ngoặc đơn thành ngắt dấu phẩy, không thêm chữ làm đổi nghĩa", () => {
    expect(spokenText("Anthropic (Claude) ra mắt")).toBe("Anthropic, Claude, ra mắt");
    expect(spokenText("giá (chưa VAT).")).toBe("giá, chưa VAT.");
  });

  test("bảng phiên âm riêng của dự án được áp trước và thắng bảng mặc định", () => {
    expect(spokenText("Qwen và Agent", { Qwen: "Quen", Agent: "Ê jần" })).toBe("Quen và Ê jần");
  });
});

describe("splitSentences: chữ nối tiếng Việt đầu câu không bị tách", () => {
  test.each(["Tuy nhiên, chúng ta cần làm.", "Sau đó, mọi việc xong.", "Khi đó, đội mới biết."])("%s", (t) => {
    expect(splitSentences(t).map((p) => p.text)).toEqual([t]);
  });

  test("chuỗi tên có chữ nối tiếng Việt vẫn tách", () => {
    expect(splitSentences("ChatGPT và Claude, đều viết tốt.").map((p) => p.text)).toEqual(["ChatGPT và Claude,", "đều viết tốt."]);
  });
});

describe("spokenText: số dính chữ và phân số", () => {
  test("số dính chữ được tách ra để model không đọc liền", () => {
    expect(spokenText("GPT-4o và H100")).toBe("GPT bốn o và H một trăm");
  });

  test("24/7 không đọc thành ngày", () => {
    expect(spokenText("Hỗ trợ 24/7.")).toBe("Hỗ trợ hai mươi bốn trên bảy.");
  });

  test("tỉ số ngoài dải ngày tháng đọc là 'trên'", () => {
    expect(spokenText("tỉ số 40/50")).toBe("tỉ số bốn mươi trên năm mươi");
  });

  test("cách đọc trong phat-am.json có ký tự $ vẫn giữ nguyên", () => {
    expect(spokenText("Giá A", { A: "đô $& x" })).toBe("Giá đô $& x");
  });
});

describe("splitSentences: sinh từng câu một để không nuốt chữ", () => {
  test("tách theo dấu hết câu, ngắt hết câu 0,35s", () => {
    expect(splitSentences("Câu một. Câu hai! Câu ba?")).toEqual([
      { text: "Câu một.", pauseSec: PAUSE_SEC.sentence },
      { text: "Câu hai!", pauseSec: PAUSE_SEC.sentence },
      { text: "Câu ba?", pauseSec: PAUSE_SEC.sentence },
    ]);
  });

  test("chuỗi tên thương hiệu tách mỗi tên một lần đọc, vì đọc liền thì model bỏ hẳn Gemini", () => {
    const parts = splitSentences("Gemini, ChatGPT hay Claude, đều dư sức hỗ trợ viết bài.");
    expect(parts.map((p) => p.text)).toEqual(["Gemini,", "ChatGPT hay Claude,", "đều dư sức hỗ trợ viết bài."]);
    expect(parts.map((p) => p.pauseSec)).toEqual([PAUSE_SEC.comma, PAUSE_SEC.comma, PAUSE_SEC.sentence]);
  });

  test("dấu phẩy trong câu thường thì giữ nguyên câu", () => {
    expect(splitSentences("Đến cuối tháng nhìn lại, vẫn chưa rõ bài nào ra đơn.")).toHaveLength(1);
  });

  test("dòng rỗng ra mảng rỗng", () => {
    expect(splitSentences("   ")).toEqual([]);
  });
});

describe("unsettledWords: chữ tiếng Anh chưa có cách phiên âm chốt", () => {
  test("liệt kê chữ đang bị đọc lệch, mỗi chữ một lần", () => {
    expect(unsettledWords("Lead và deal, rồi lead nữa. Model Qwen.")).toEqual(["lead", "deal", "model", "Qwen"]);
  });

  test("chữ đã có trong bảng phiên âm của dự án thì không báo", () => {
    expect(unsettledWords("Qwen và GLM", { Qwen: "Quen" })).toEqual(["GLM"]);
  });

  test("chữ chưa chốt thêm từ phat-am.json cũng được báo", () => {
    expect(unsettledWords("Ra mắt Acme và Qwen", {}, ["Acme"])).toEqual(["Acme", "Qwen"]);
  });
});

describe("looksVietnamese: giọng Nhật Phong chỉ đọc tiếng Việt", () => {
  test("lời tiếng Việt, kể cả có tên tiếng Anh xen vào", () => {
    expect(looksVietnamese("Nền tảng hỗ trợ đa model AI như Claude, ChatGPT và Gemini cho doanh nghiệp.")).toBe(true);
  });

  test("lời tiếng Anh của video WTC thì không", () => {
    expect(looksVietnamese("Bitcoin broke above the weekly supply zone and buyers are now in control of the trend.")).toBe(false);
  });

  test("lời quá ngắn thì không đủ căn cứ, cho qua", () => {
    expect(looksVietnamese("OK.")).toBe(true);
  });
});
