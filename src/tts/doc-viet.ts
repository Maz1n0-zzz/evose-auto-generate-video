/**
 * Lời SCRIPT thành chữ đọc cho OmniVoice, giọng Nhật Phong.
 *
 * Mỗi luật ở đây đến từ một lần bản xuất bị chê, ghi lại trong
 * `.claude/skills/create-video/references/giong-omnivoice.md`. Chỉ đổi chữ đưa vào model,
 * lời trong SCRIPT.md giữ nguyên, và Whisper vẫn so với lời gốc.
 */

import { stripAudioTags } from "../utils/audio-tags.js";
import { readNumberVi, readNumeral } from "./omnivoice-align.js";

/** Khoảng lặng chèn sau mỗi phần khi ghép các câu của một dòng. */
export const PAUSE_SEC = { comma: 0.2, sentence: 0.35 } as const;

/**
 * Cách đọc đã chốt. "Ây-gent" bị đọc thành "ờ gen", nên Agent viết là "Ây jần" (chốt 26/11/2026).
 * Cách đọc riêng của một thương hiệu (tên miền, tên sản phẩm) nằm ở `phat-am.json` gốc repo,
 * không nằm ở đây.
 */
const DEFAULT_RULES: readonly [RegExp, string][] = [
  [/\bagents?\b/gi, "Ây jần"],
  [/\bbio\b/gi, "bai ô"],
  [/\bMCP\b/g, "em xi pi"],
  [/\bASML\b/g, "ây ét em eo"],
  [/\bEUV\b/g, "I iu vi"],
  [/\bCEO\b/g, "xi i ô"],
];

/**
 * Chữ tiếng Anh model còn đọc lệch mà chưa có cách viết chốt (model ra "Modo"). Chữ riêng
 * của thương hiệu thì liệt kê ở khoá `_chua_chot` của phat-am.json. Gặp thì báo người làm video, để họ chốt cách đọc trong phat-am.json.
 */
const UNSETTLED = ["lead", "deal", "Sales", "nháp", "model", "Qwen", "GLM", "eBPF"];

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Ranh giới chữ có tính cả chữ cái tiếng Việt, vì \b của JS chỉ hiểu chữ ASCII. */
const wordRe = (w: string, flags: string) => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(w)}(?![\\p{L}\\p{N}])`, flags + "u");

const say = (parts: string[]) => parts.join(" ");

/**
 * Lời của một dòng SCRIPT thành chữ đưa vào model.
 * @param extra bảng phiên âm riêng của dự án (`phat-am.json`), áp trước bảng mặc định.
 */
export function spokenText(text: string, extra: Readonly<Record<string, string>> = {}): string {
  let s = stripAudioTags(text);
  // Hàm thay thế, để ký tự $ trong cách đọc không bị hiểu là mẫu thay thế của replace.
  for (const [from, to] of Object.entries(extra)) s = s.replace(wordRe(from, "g"), () => to);
  for (const [re, to] of DEFAULT_RULES) s = s.replace(re, to);
  // Ngoặc đơn thành hai dấu phẩy. Không thêm chữ nối, vì chữ nào cũng có lúc đổi nghĩa câu.
  s = s.replace(/\s*\(([^)]*)\)\s*([.!?…])/g, ", $1$2").replace(/\s*\(([^)]*)\)/g, ", $1,");
  // Số dính chữ (GPT-4o, H100) tách ra, không thì chữ số đổi thành chữ dính vào "Hmột trăm".
  s = s.replace(/(\p{L})-?(\d)/gu, "$1 $2").replace(/(\d)(\p{L})/gu, "$1 $2");
  s = s.replace(/\b24\/7\b/g, "hai mươi bốn trên bảy");
  s = s.replace(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/g, (all, d, m, y) => {
    const [dd, mm] = [Number(d), Number(m)];
    if (dd < 1 || dd > 31 || mm < 1 || mm > 12) return all;
    return say([...readNumberVi(dd), "tháng", ...readNumberVi(mm), ...(y ? ["năm", ...readNumberVi(Number(y))] : [])]);
  });
  s = s.replace(/\b(\d+)\/(\d+)\b/g, (_, a, b) => say([...readNumeral(a), "trên", ...readNumeral(b)]));
  s = s.replace(/(\d+(?:[.,]\d+)*)\s?%/g, (_, n) => say([...readNumeral(n), "phần", "trăm"]));
  s = s.replace(/\d+(?:[.,]\d+)*/g, (n) => say(readNumeral(n)));
  return s.replace(/,\s*,/g, ",").replace(/[ \t]{2,}/g, " ").trim();
}

export interface SentencePart {
  text: string;
  /** Lặng chèn sau phần này khi ghép lại thành dòng. */
  pauseSec: number;
}

/** Chữ nối được phép đứng giữa các tên trong một chuỗi tên. */
const NAME_JOINERS = new Set(["và", "hay", "hoặc", "với", "cùng"]);

/**
 * Đoạn ngắn trước dấu phẩy chỉ gồm tên kiểu tiếng Anh: "Gemini", "ChatGPT hay Claude".
 * Mọi chữ phải là chữ Latin không dấu hoặc chữ nối, nên "Tuy nhiên", "Sau đó" không bị tách.
 */
const isNameLike = (seg: string) => {
  const words = stripAudioTags(seg).trim().split(/\s+/).filter(Boolean);
  if (!words.length || words.length > 3) return false;
  if (!words.every((w) => NAME_JOINERS.has(w.toLowerCase()) || /^[A-Za-z0-9.+-]+$/.test(w))) return false;
  return words.some((w) => /^[A-Z]/.test(w));
};

/**
 * Tách một dòng thành từng phần để sinh riêng. Đọc nhiều câu một lần thì model nuốt cả cụm
 * (chốt 25/11). Chuỗi tên thương hiệu cũng tách mỗi tên một phần, vì đọc liền
 * "Gemini, ChatGPT hay Claude" thì model bỏ hẳn Gemini ở cả ba bản (chốt 27/11).
 */
export function splitSentences(text: string): SentencePart[] {
  const sentences = text.trim().split(/(?<=[.!?…])\s+/).filter((s) => s.trim());
  const out: SentencePart[] = [];
  for (const sentence of sentences) {
    const segs = sentence.split(/(?<=,)\s+/);
    let cur = "";
    segs.forEach((seg, i) => {
      cur = cur ? `${cur} ${seg}` : seg;
      const last = i === segs.length - 1;
      if (last) out.push({ text: cur.trim(), pauseSec: PAUSE_SEC.sentence });
      else if (isNameLike(seg.replace(/,$/, ""))) {
        out.push({ text: cur.trim(), pauseSec: PAUSE_SEC.comma });
        cur = "";
      }
    });
  }
  return out;
}

/**
 * Chữ trong lời mà model còn đọc lệch và dự án chưa chốt cách đọc. Mỗi chữ báo một lần.
 * @param more chữ chưa chốt thêm vào danh sách mặc định (khoá `_chua_chot` của phat-am.json)
 */
export function unsettledWords(
  text: string,
  extra: Readonly<Record<string, string>> = {},
  more: readonly string[] = [],
): string[] {
  const settled = new Set(Object.keys(extra).map((k) => k.toLowerCase()));
  const found: { word: string; at: number }[] = [];
  for (const w of new Set([...UNSETTLED, ...more])) {
    if (settled.has(w.toLowerCase())) continue;
    const m = wordRe(w, "i").exec(text);
    if (m) found.push({ word: w, at: m.index });
  }
  return found.sort((a, b) => a.at - b.at).map((f) => f.word);
}

/** Dấu tiếng Việt. Câu tiếng Việt thật có dấu ở phần lớn âm tiết. */
const VI_MARK = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

/**
 * Lời có phải tiếng Việt không. Model đọc, Whisper và CTC đều là bản tiếng Việt, nên lời tiếng
 * Anh vẫn ra file mà giọng hỏng, không phép kiểm nào báo. Dưới 8 âm tiết thì không đủ căn cứ.
 */
export function looksVietnamese(text: string): boolean {
  const syl = stripAudioTags(text).toLowerCase().match(/[\p{L}]+/gu) ?? [];
  if (syl.length < 8) return true;
  return syl.filter((w) => VI_MARK.test(w)).length / syl.length >= 0.2;
}
