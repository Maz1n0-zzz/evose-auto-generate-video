import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { REPO_ROOT } from "./lib.js";
import { DEFAULT_VOICE_DIR, REPO_PHAT_AM, assertSpeakable, needResult, omniLinePath, readPyResult, omnivoiceSetup, planLine, readPronunciations, staleOmniLines } from "./voice-omnivoice.js";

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

  const voicedWith = (frame: number, text: string, extra: object) => {
    writeFileSync(join(dir, `${String(frame).padStart(2, "0")}.mp3`), "x");
    writeFileSync(omniLinePath(dir, frame), JSON.stringify({ provider: "omnivoice", text, duration_s: 1, words: [], ...extra }));
  };

  test("đổi tốc độ đọc hay đổi giọng thì khung tính là cũ", () => {
    voicedWith(1, "Một.", { speed: 1.0, voice: "g1" });
    voicedWith(2, "Hai.", { speed: 1.06, voice: "g0" });
    voicedWith(3, "Ba.", { speed: 1.06, voice: "g1" });
    const lines = [{ frame: 1, text: "Một.", padSec: 0 }, { frame: 2, text: "Hai.", padSec: 0 }, { frame: 3, text: "Ba.", padSec: 0 }];
    expect(staleOmniLines(dir, lines, { speed: 1.06, voice: "g1" })).toEqual([1, 2]);
  });

  test("bản ghi cũ không có tốc độ và giọng thì không bắt đọc lại", () => {
    voiced(1, "Một.");
    expect(staleOmniLines(dir, [{ frame: 1, text: "Một.", padSec: 0 }], { speed: 1.06, voice: "g1" })).toEqual([]);
  });

  test("bản ghi hỏng JSON thì báo rõ khung nào", () => {
    writeFileSync(join(dir, "01.mp3"), "x");
    writeFileSync(omniLinePath(dir, 1), "{hỏng");
    expect(() => staleOmniLines(dir, [{ frame: 1, text: "Một.", padSec: 0 }])).toThrow(/01\.omnivoice\.json/);
  });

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

  test("đổi giọng mẫu hay model thì hash đổi, nên không dùng lại bản sinh bằng giọng cũ", () => {
    expect(planLine("Một câu.", 1.06, {}, "giongA")[0]!.hash).not.toBe(planLine("Một câu.", 1.06, {}, "giongB")[0]!.hash);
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
  let base: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "phatam-"));
    base = join(dir, "repo-phat-am.json");
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  test("không có file nào thì bảng rỗng", () => {
    expect(readPronunciations(dir, base)).toEqual({ rules: {}, unsettled: [] });
  });

  test("đọc bảng phiên âm của dự án", () => {
    writeFileSync(join(dir, "phat-am.json"), JSON.stringify({ Qwen: "Quen" }));
    expect(readPronunciations(dir, base)).toEqual({ rules: { Qwen: "Quen" }, unsettled: [] });
  });

  test("bảng của repo làm nền, bảng của video thắng khi trùng chữ", () => {
    writeFileSync(base, JSON.stringify({ "acme.io": "ác mi chấm i ô", Qwen: "Quen", _chua_chot: ["Acme"] }));
    writeFileSync(join(dir, "phat-am.json"), JSON.stringify({ Qwen: "Quơn", _chua_chot: ["GLM", "Acme"] }));
    expect(readPronunciations(dir, base)).toEqual({
      rules: { "acme.io": "ác mi chấm i ô", Qwen: "Quơn" },
      unsettled: ["Acme", "GLM"],
    });
  });

  test.each([
    ["JSON hỏng", "{nope", /hỏng cú pháp/],
    ["mảng thay vì object", "[]", /phải là một object/],
    ["cách đọc rỗng", JSON.stringify({ Qwen: " " }), /chuỗi khác rỗng/],
    ["_chua_chot không phải mảng chữ", JSON.stringify({ _chua_chot: "Qwen" }), /phải là mảng chữ/],
  ])("%s thì báo rõ", (_, body, err) => {
    writeFileSync(join(dir, "phat-am.json"), body);
    expect(() => readPronunciations(dir, base)).toThrow(err);
  });

  test.skipIf(!existsSync(REPO_PHAT_AM))("bảng của repo đọc được và áp vào chữ đưa vào model", () => {
    const { rules } = readPronunciations(dir);
    const [word, spoken] = Object.entries(rules)[0]!;
    expect(planLine(`Xem ${word} nhé.`, 1)[0]!.spoken).not.toContain(spoken);
    expect(planLine(`Xem ${word} nhé.`, 1, rules)[0]!.spoken).toContain(spoken);
  });
});

describe("kết quả Python thiếu hay hỏng thì báo rõ, không lặng lẽ dùng giá trị rỗng", () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "pyres-"));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  test("thoát mã khác 0 hay bị giết bằng tín hiệu", () => {
    expect(() => readPyResult("pick", join(dir, "x.json"), 1, null)).toThrow(/pick thoát mã 1/);
    expect(() => readPyResult("gen", join(dir, "x.json"), null, "SIGKILL")).toThrow(/gen bị dừng bởi SIGKILL/);
  });

  test("thoát mã 0 mà không có file kết quả hay file hỏng", () => {
    expect(() => readPyResult("asr", join(dir, "x.json"), 0, null)).toThrow(/asr.*không đọc được kết quả/);
    writeFileSync(join(dir, "y.json"), "{cụt");
    expect(() => readPyResult("asr", join(dir, "y.json"), 0, null)).toThrow(/asr.*không đọc được kết quả/);
  });

  test("thiếu kết quả của một khung", () => {
    expect(needResult({ "01": 1 }, "01", "asr")).toBe(1);
    expect(() => needResult({ "01": 1 }, "02", "asr")).toThrow(/asr không trả kết quả cho khung 02/);
  });

  test("dòng không có chữ nào để đọc thì dừng từ đầu", () => {
    expect(() => assertSpeakable(3, planLine("...", 1))).toThrow(/khung 3/);
    expect(() => assertSpeakable(3, planLine("Có chữ.", 1))).not.toThrow();
  });
});
