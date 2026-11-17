import { describe, expect, test } from "vitest";
import {
  buildMixGraph,
  buildRenderArgs,
  loopPlan,
  parseLoudnorm,
  planSegmentLengths,
  segmentLengths,
  slugify,
  splitFileName,
  splitTitlesTxt,
  type MixPlan,
} from "./join-mix.js";

describe("segmentLengths", () => {
  test("mỗi chương cộng quãng nghỉ, chương cuối cộng đuôi thay cho quãng nghỉ", () => {
    expect(segmentLengths([10, 20, 30], 0.8, 2.5)).toEqual([10.8, 20.8, 32.5]);
  });
  test("một chương thì chỉ cộng đuôi", () => {
    expect(segmentLengths([12], 0.8, 2.5)).toEqual([14.5]);
  });
  test("không sửa mảng đầu vào", () => {
    const d = [1, 2];
    segmentLengths(d, 1, 1);
    expect(d).toEqual([1, 2]);
  });
});

describe("planSegmentLengths", () => {
  test("đoạn đuôi nhả tiếng kéo dài chương khi tiếng chạy tới sát cuối hình", () => {
    // tiếng 10 giây, hình 10 giây: nội dung 10.08, cộng nghỉ 0.8
    expect(planSegmentLengths([{ duration: 10, audioDuration: 10 }], 0.8, 2.5, 0.08)).toEqual([12.58]);
    expect(
      planSegmentLengths([{ duration: 10, audioDuration: 10 }, { duration: 20, audioDuration: 19.9 }], 0.8, 2.5, 0.08),
    ).toEqual([10.88, 22.5]);
  });
  test("tiếng ngắn hơn hình đủ chỗ cho đuôi nhả thì giữ nguyên độ dài hình", () => {
    expect(planSegmentLengths([{ duration: 10, audioDuration: 9 }], 0.8, 2.5, 0.08)).toEqual([12.5]);
  });
});

describe("loopPlan", () => {
  test("nhạc dài hơn quãng cần thì một bản, không crossfade", () => {
    expect(loopPlan({ musicDur: 300, trimTail: 4, xfade: 3, need: 100 })).toEqual({ copies: 1, segLen: 296, xfade: 3 });
  });
  test("cắt đuôi tự tắt của nhạc rồi lặp có crossfade, đủ phủ quãng cần", () => {
    // mỗi bản 16 giây, mỗi lần nối mất 3 giây: 16 + 13 + 13 = 42 ≥ 40
    const p = loopPlan({ musicDur: 20, trimTail: 4, xfade: 3, need: 40 });
    expect(p).toEqual({ copies: 3, segLen: 16, xfade: 3 });
    expect(p.copies * p.segLen - (p.copies - 1) * p.xfade).toBeGreaterThanOrEqual(40);
  });
  test("tập 17 phút với nhạc 300 giây cần 4 bản", () => {
    const p = loopPlan({ musicDur: 300, trimTail: 4, xfade: 3, need: 1030 });
    expect(p.copies).toBe(4);
  });
  test("crossfade không được dài quá nửa bản nhạc", () => {
    expect(loopPlan({ musicDur: 6, trimTail: 2, xfade: 3, need: 10 }).xfade).toBe(2);
  });
  test("cắt đuôi hết cả bài thì ném lỗi", () => {
    expect(() => loopPlan({ musicDur: 4, trimTail: 4, xfade: 3, need: 10 })).toThrow(/music-trim-tail/);
  });
});

const ch = (duration: number, audioDuration = duration) => ({ duration, audioDuration });
const basePlan = (over: Partial<MixPlan> = {}): MixPlan => ({
  chapters: [ch(10), ch(20, 19.9)],
  gap: 0.8,
  tail: 2.5,
  release: 0.08,
  sampleRate: 48000,
  ...over,
});

describe("buildMixGraph", () => {
  test("KHÔNG tắt dần đè lên lời đọc: không afade nào đặt mốc bên trong luồng tiếng chương", () => {
    const g = buildMixGraph(basePlan());
    expect(g).not.toMatch(/\[\d+:a\]afade/);
    expect(g).not.toContain("afade=t=out:st=");
  });
  test("cuối chương nối thêm đuôi nhả: 80 ms cuối đảo ngược rồi tắt dần, nối SAU mẫu gốc cuối cùng", () => {
    const g = buildMixGraph(basePlan());
    // cắt bỏ phần đệm của bộ mã hoá AAC (giải mã dài hơn độ dài báo 16 ms, toàn lặng) trước khi tách,
    // không thì đuôi nhả bắt đầu bằng 16 ms lặng và mối nối thành cú cắt cứng cộng tiếng bật lại
    expect(g).toContain("[0:a]atrim=end=10,asetpts=PTS-STARTPTS,asplit=2[s0][r0]");
    expect(g).toContain("[r0]atrim=start=9.92,asetpts=PTS-STARTPTS,areverse,afade=t=out:d=0.08:curve=qsin[t0]");
    expect(g).toContain("[1:a]atrim=end=19.9,asetpts=PTS-STARTPTS,asplit=2[s1][r1]");
    expect(g).toContain("[r1]atrim=start=19.82,");
    expect(g).toContain("[s0][t0]concat=n=2:v=0:a=1,");
  });
  test("tiếng và hình mỗi chương bị đệm rồi cắt đúng độ dài đoạn, tính cả đuôi nhả", () => {
    const g = buildMixGraph(basePlan());
    expect(g).toContain("apad=whole_dur=10.88,atrim=duration=10.88");
    expect(g).toContain("apad=whole_dur=22.5,atrim=duration=22.5");
    expect(g).toContain("[0:v]tpad=stop_mode=clone:stop_duration=1.88,trim=duration=10.88");
    expect(g).toContain("[1:v]tpad=stop_mode=clone:stop_duration=3.5,trim=duration=22.5");
    expect(g).toContain("[v0][a0][v1][a1]concat=n=2:v=1:a=1[vout][voice]");
  });
  test("chế độ chỉ đo tiếng thì không đụng tới hình", () => {
    const g = buildMixGraph(basePlan({ audioOnly: true }));
    expect(g).not.toContain(":v]");
    expect(g).toContain("[a0][a1]concat=n=2:v=0:a=1[voice]");
  });
  test("không nhạc: tiếng chương đi thẳng vào loudnorm", () => {
    const g = buildMixGraph(basePlan());
    expect(g).not.toContain("amix");
    expect(g).toMatch(/\[voice\]loudnorm=I=-14:TP=-2:LRA=11:print_format=json/);
  });
  test("có nhạc: các bản lặp cắt đuôi rồi crossfade nối tiếp nhau", () => {
    const g = buildMixGraph(
      basePlan({ music: { volume: 0.18, copies: 3, segLen: 16, xfade: 3, fadeIn: 0.5 } }),
    );
    expect(g).toContain("[2:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=duration=16,asetpts=PTS-STARTPTS[m0]");
    expect(g).toContain("[4:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=duration=16");
    expect(g).toContain("[m0][m1]acrossfade=d=3:c1=qsin:c2=qsin[mx1]");
    expect(g).toContain("[mx1][m2]acrossfade=d=3:c1=qsin:c2=qsin[bed]");
  });
  test("nhạc nhỏ dưới giọng, vào 0,5 giây, tắt dần đúng bằng đuôi cuối tập", () => {
    const g = buildMixGraph(basePlan({ music: { volume: 0.18, copies: 1, segLen: 296, xfade: 3, fadeIn: 0.5 } }));
    // tổng = 10.88 + 22.5 = 33.38, đuôi 2.5 bắt đầu ở 30.88
    expect(g).toContain("[2:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=duration=296,asetpts=PTS-STARTPTS[bed]");
    expect(g).toContain("[bed]volume=0.18,atrim=duration=33.38,afade=t=in:d=0.5,afade=t=out:st=30.88:d=2.5[mus]");
    expect(g).toContain("[voice][mus]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[mix]");
    expect(g).toMatch(/\[mix\]loudnorm=/);
  });
  test("lượt hai dùng số đo của lượt một, chuẩn hoá tuyến tính rồi trả về tần số gốc", () => {
    const g = buildMixGraph(
      basePlan({ measured: { input_i: "-16.2", input_tp: "-3.1", input_lra: "5.0", input_thresh: "-26.4", target_offset: "0.1" } }),
    );
    expect(g).toContain(
      "loudnorm=I=-14:TP=-2:LRA=11:measured_I=-16.2:measured_TP=-3.1:measured_LRA=5.0:measured_thresh=-26.4:offset=0.1:linear=true,aresample=48000[aout]",
    );
  });
});

describe("buildRenderArgs", () => {
  const files = ["/c1.mp4", "/c2.mp4"];
  test("lượt đo: chỉ tiếng, ra null, nhạc nạp đủ số bản", () => {
    const a = buildRenderArgs({ files, music: "/m.mp3", musicCopies: 2, graph: "G", total: 33.3, measure: true });
    const s = a.join(" ");
    expect(s).toContain("-i /c1.mp4 -i /c2.mp4 -i /m.mp3 -i /m.mp3");
    expect(s).toContain("-filter_complex G -map [aout] -f null -");
    expect(s).not.toContain("libx264");
  });
  test("lượt dựng: mã hoá lại hình ở crf 15, tiếng aac, cắt đúng tổng", () => {
    const s = buildRenderArgs({ files, graph: "G", total: 33.3, out: "/o.mp4", sampleRate: 48000 }).join(" ");
    expect(s).toContain("-map [vout] -map [aout]");
    expect(s).toContain("-c:v libx264 -preset medium -crf 15 -pix_fmt yuv420p");
    expect(s).toContain("-c:a aac -b:a 192k -ar 48000");
    expect(s).toContain("-t 33.3");
    expect(s.endsWith("/o.mp4")).toBe(true);
  });
  test("lượt dựng thiếu tên file ra thì ném lỗi", () => {
    expect(() => buildRenderArgs({ files, graph: "G", total: 1 })).toThrow(/out/);
  });
});

describe("parseLoudnorm", () => {
  test("lấy khối JSON cuối cùng trong stderr của ffmpeg", () => {
    const err = `junk\n[Parsed_loudnorm_9 @ 0x1]\n{\n\t"input_i" : "-16.20",\n\t"input_tp" : "-3.10",\n\t"input_lra" : "5.00",\n\t"input_thresh" : "-26.40",\n\t"output_i" : "-14.0",\n\t"target_offset" : "0.10"\n}\n`;
    expect(parseLoudnorm(err)).toEqual({
      input_i: "-16.20",
      input_tp: "-3.10",
      input_lra: "5.00",
      input_thresh: "-26.40",
      target_offset: "0.10",
    });
  });
  test("không có JSON thì ném lỗi", () => {
    expect(() => parseLoudnorm("không có gì")).toThrow(/loudnorm/);
  });
  test("tiếng câm (-inf) thì ném lỗi, không đưa -inf vào lượt hai", () => {
    const err = `{"input_i":"-inf","input_tp":"-inf","input_lra":"0.00","input_thresh":"-inf","target_offset":"inf"}`;
    expect(() => parseLoudnorm(err)).toThrow(/câm|inf/);
  });
});

describe("tên file tách chương", () => {
  test("slugify bỏ dấu tiếng Việt, đ thành d, chữ thường, gạch nối", () => {
    expect(slugify("Tự xây Agent loop: Đường đi!")).toBe("tu-xay-agent-loop-duong-di");
  });
  test("tên rỗng sau khi lọc thì về 'chuong'", () => {
    expect(slugify("???")).toBe("chuong");
  });
  test("tên quá dài bị cắt, không để gạch nối ở cuối", () => {
    const s = slugify("a ".repeat(60));
    expect(s.length).toBeLessThanOrEqual(60);
    expect(s.endsWith("-")).toBe(false);
  });
  test("chuong-NN-slug.mp4, đánh số hai chữ số từ 01", () => {
    expect(splitFileName(0, "Mở đầu")).toBe("chuong-01-mo-dau.mp4");
    expect(splitFileName(11, "Kết")).toBe("chuong-12-ket.mp4");
  });
  test("danh sách tiêu đề: mỗi dòng tên file, tab, tên chương", () => {
    expect(splitTitlesTxt(["Mở đầu", "Hai"])).toBe("chuong-01-mo-dau.mp4\tMở đầu\nchuong-02-hai.mp4\tHai\n");
  });
});
